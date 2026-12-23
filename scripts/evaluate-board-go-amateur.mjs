import {spawn} from 'node:child_process';
import {createInterface} from 'node:readline';
import {readFileSync,existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {performance} from 'node:perf_hooks';
import {initialBoard,applyBoardMove} from '../board-game-rules.js';
import {requestBoardMove} from '../board-game-ai.js';
import {resolveBoardEngines} from '../board-game-ai-profiles.js';

// Three public OGS game records, with only relevant rank/rule metadata and
// move coordinates retained. Compare the actual application's four levels
// and the recorded human move on six fixed opening/middlegame positions.
const records=JSON.parse(readFileSync(new URL('../tests/fixtures/go-amateur-ogs-moves.json',import.meta.url),'utf8').replace(/^\uFEFF/,'')).map(record=>({...record,id:record.source.split('/').pop()}));
const paths=resolveBoardEngines();
const b15=fileURLToPath(new URL('../.board-engines/katago/experimental-b15.txt.gz',import.meta.url));
const model=process.env.BOARD_GO_REFERENCE_MODEL||(existsSync(b15)?b15:paths.kataStrongModel);
const compareModel=process.env.BOARD_GO_COMPARE_MODEL;
const referenceVisits=Number(process.env.BOARD_GO_REFERENCE_VISITS??80);
const referenceTime=Number(process.env.BOARD_GO_REFERENCE_TIME??5);
if(!Number.isInteger(referenceVisits)||referenceVisits<1||!Number.isFinite(referenceTime)||referenceTime<=0)throw new Error('Invalid reference limits');
const cols='ABCDEFGHJKLMNOPQRST';
const point=move=>move.pass?'pass':cols[move.to%19]+(19-Math.floor(move.to/19));
const levels=(process.env.BOARD_EVAL_LEVELS??'0,1,2,3').split(',').map(Number);
const positions=(process.env.BOARD_GO_AMATEUR_PLIES??'20,101').split(',').map(Number);
if(positions.some(ply=>!Number.isInteger(ply)||ply<0||records.some(record=>ply>=record.moves.length)))throw new Error('Invalid BOARD_GO_AMATEUR_PLIES');
const selections=[];
for(const record of records){
  for(const ply of positions){
    const state=record.moves.slice(0,ply).reduce((board,move)=>applyBoardMove(board,move),initialBoard('go'));
    if(!state||state.result||state.phase!=='play')throw new Error('Invalid reference position '+record.id+':'+ply);
    const human=record.moves[ply];
    if(!applyBoardMove(state,human))throw new Error('Human move is illegal in application rules');
    const choices=[];
    for(const level of levels){
      const start=performance.now(),request=requestBoardMove(state,level),move=await request.promise;
      if(!move||!applyBoardMove(state,move))throw new Error('Illegal AI move '+record.id+':'+ply+':'+level);
      choices.push({level,move:point(move),elapsedMs:Math.round(performance.now()-start),engine:request.diagnostic.engine,model:request.diagnostic.model});
    }
    if(compareModel){
      const previous=process.env.KATAGO_STRONG_MODEL,start=performance.now();
      try{
        process.env.KATAGO_STRONG_MODEL=compareModel;
        const request=requestBoardMove(state,3),move=await request.promise;
        if(!move||!applyBoardMove(state,move))throw new Error('Illegal alternative GM move '+record.id+':'+ply);
        choices.push({level:'gm-alt',move:point(move),elapsedMs:Math.round(performance.now()-start),engine:request.diagnostic.engine,model:request.diagnostic.model});
      }finally{if(previous===undefined)delete process.env.KATAGO_STRONG_MODEL;else process.env.KATAGO_STRONG_MODEL=previous;}
    }
    const row={id:record.id,ply,state,choices,human:{move:point(human),rank:state.turn===0?record.blackRank:record.whiteRank},originalRules:record.rules,originalKomi:record.komi};
    selections.push(row);
    console.log(JSON.stringify({type:'choices',id:row.id,ply,choices,human:row.human,originalRules:row.originalRules,originalKomi:row.originalKomi}));
  }
}

// Reuse a single reference analysis process for all candidate evaluations.
// All candidate scores use the same application rules and reference model.
const child=spawn(paths.kataGo,['analysis','-model',model,'-config',paths.kataConfig,'-override-config',`maxVisits=${referenceVisits},maxTime=${referenceTime},numAnalysisThreads=1,numSearchThreadsPerAnalysisThread=1,reportAnalysisWinratesAs=SIDETOMOVE,logToStderr=false`],{stdio:['pipe','pipe','ignore'],windowsHide:true});
const reader=createInterface({input:child.stdout});
const replies=reader[Symbol.asyncIterator]();
const results=[];
let queryId=0;
async function evaluate(state,move){
  const id=String(++queryId),start=performance.now();
  const timeout=setTimeout(()=>child.kill(),30000);
  try{
    const query={id,boardXSize:19,boardYSize:19,rules:'chinese',komi:7.5,moves:state.trail.map(m=>[m.side?'W':'B',point(m)]),maxVisits:referenceVisits,allowMoves:[{player:state.turn?'W':'B',moves:[move],untilDepth:1}]};
    child.stdin.write(JSON.stringify(query)+'\n');
    while(true){
      const next=await replies.next();
      if(next.done)throw new Error('Reference engine exited before evaluation');
      let result;try{result=JSON.parse(next.value);}catch{continue;}
      if(result.error)throw new Error(result.error);
      if(result.id!==id||result.isDuringSearch)continue;
      const candidate=result.moveInfos?.find(row=>row.move.toLowerCase()===move.toLowerCase());
      if(!candidate||!Number.isFinite(candidate.scoreLead)||!Number.isFinite(candidate.winrate))throw new Error('Reference candidate not evaluated: '+move);
      return {scoreLead:candidate.scoreLead,winrate:candidate.winrate,visits:candidate.visits,elapsedMs:Math.round(performance.now()-start)};
    }
  }finally{clearTimeout(timeout);}
}
try{
  for(const row of selections){
    const unique=[...new Set([...row.choices.map(choice=>choice.move),row.human.move])];
    const evaluations=new Map();
    for(const move of unique)evaluations.set(move,await evaluate(row.state,move));
    const bestScore=Math.max(...[...evaluations.values()].map(result=>result.scoreLead));
    const bestWinrate=Math.max(...[...evaluations.values()].map(result=>result.winrate));
    const evaluated=[...row.choices,{level:'human',...row.human}].map(choice=>{
      const reference=evaluations.get(choice.move);
      return {...choice,reference,scoreLoss:bestScore-reference.scoreLead,winrateLoss:bestWinrate-reference.winrate};
    });
    const result={type:'quality',id:row.id,ply:row.ply,referenceModel:model.split(/[\\/]/).pop(),evaluated};
    results.push(result);console.log(JSON.stringify(result));
  }
}finally{reader.close();child.kill();}

console.log(JSON.stringify({type:'summary',referenceModel:model.split(/[\\/]/).pop(),referenceVisits,referenceTime,summary:[...levels,...(compareModel?['gm-alt']:[]),'human'].map(level=>{
  const rows=results.flatMap(row=>row.evaluated.filter(choice=>choice.level===level));
  return {level,positions:rows.length,meanScoreLoss:rows.reduce((sum,row)=>sum+row.scoreLoss,0)/rows.length,meanWinrateLoss:rows.reduce((sum,row)=>sum+row.winrateLoss,0)/rows.length,bestScore:rows.filter(row=>row.scoreLoss<1e-6).length};
})}));
