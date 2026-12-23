import {spawn} from 'node:child_process';
import {createInterface} from 'node:readline';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {performance} from 'node:perf_hooks';
import {initialBoard,applyBoardMove} from '../board-game-rules.js';
import {resolveBoardEngines} from '../board-game-ai-profiles.js';

// Experiment with the official Human SL network without changing live AI.
const paths=resolveBoardEngines();
const model=process.env.KATAGO_HUMAN_MODEL||fileURLToPath(new URL('../.board-engines/katago/experimental-humanv0.bin.gz',import.meta.url));
const moves=JSON.parse(readFileSync(new URL('../tests/fixtures/go-alphago-kejie-2017-moves.json',import.meta.url),'utf8').replace(/^\uFEFF/,'')).moves;
const cols='ABCDEFGHJKLMNOPQRST';
const point=to=>cols[to%19]+(19-Math.floor(to/19));
const profiles=['rank_10k','rank_3k'];
const positions=[8,40,140];
const start=performance.now();
const child=spawn(paths.kataGo,['analysis','-model',model,'-config',paths.kataConfig,'-override-config','maxVisits=1,maxTime=1,numAnalysisThreads=1,numSearchThreadsPerAnalysisThread=1,reportAnalysisWinratesAs=SIDETOMOVE,logToStderr=false'],{stdio:['pipe','pipe','inherit'],windowsHide:true});
const reader=createInterface({input:child.stdout});
const replies=reader[Symbol.asyncIterator]();
const timeout=setTimeout(()=>child.kill(),120000);
let previous=start;
try{
  for(const ply of positions){
    const state=moves.slice(0,ply).reduce((board,move)=>applyBoardMove(board,move),initialBoard('go'));
    const policies=[];
    for(const profile of profiles){
      const id=`${ply}:${profile}`;
      child.stdin.write(JSON.stringify({id,boardXSize:19,boardYSize:19,rules:'chinese',komi:7.5,moves:state.trail.map(m=>[m.side?'W':'B',m.pass?'pass':point(m.to)]),maxVisits:1,includePolicy:true,overrideSettings:{humanSLProfile:profile}})+'\n');
      while(true){
        const next=await replies.next();
        if(next.done)throw new Error('KataGo exited before result');
        let result;try{result=JSON.parse(next.value);}catch{continue;}
        if(result.error)throw new Error(result.error);
        if(result.id!==id||result.isDuringSearch)continue;
        const policy=result.humanPolicy??result.policy;
        if(!Array.isArray(policy)||policy.length!==362)throw new Error('Human SL policy unavailable');
        const legal=policy.map((p,to)=>({to,p,legal:to===361||Boolean(applyBoardMove(state,{to}))})).filter(row=>row.p>0&&row.legal);
        const total=legal.reduce((sum,row)=>sum+row.p,0);
        const normalized=policy.map((p,to)=>legal.some(row=>row.to===to)?p/total:0);
        policies.push(normalized);
        const top=legal.sort((a,b)=>b.p-a.p).slice(0,5).map(row=>({move:row.to===361?'pass':point(row.to),probability:row.p/total}));
        console.log(JSON.stringify({id,elapsedMs:Math.round(performance.now()-previous),legalPolicyMass:total,top,policyField:result.humanPolicy?'humanPolicy':'policy'}));
        previous=performance.now();break;
      }
    }
    console.log(JSON.stringify({ply,totalVariation:policies[0].reduce((sum,p,i)=>sum+Math.abs(p-policies[1][i]),0)/2}));
  }
}finally{
  clearTimeout(timeout);reader.close();child.kill();
}
