import {spawn} from 'node:child_process';
import {createInterface} from 'node:readline';
import {fileURLToPath} from 'node:url';
import {initialBoard,applyBoardMove} from '../board-game-rules.js';
import {requestBoardMove} from '../board-game-ai.js';
import {resolveBoardEngines} from '../board-game-ai-profiles.js';

const local=name=>fileURLToPath(new URL('../.board-engines/katago/'+name,import.meta.url));
const point=to=>'ABCDEFGHJKLMNOPQRST'[to%19]+(19-Math.floor(to/19));
const setup=[73,59,319,287,71,289,60,41];
const state=setup.reduce((s,to)=>applyBoardMove(s,{to}),initialBoard('go'));
const selections=[];
for(let level=0;level<4;level++){
  const move=await requestBoardMove(state,level).promise;
  if(!move||!applyBoardMove(state,move))throw new Error(`Go level ${level} did not play a legal move`);
  selections.push({level,move:move.pass?'pass':point(move.to)});
}
const paths=resolveBoardEngines();
const child=spawn(paths.kataGo,[
  'analysis','-model',paths.kataStrongModel,'-config',local('analysis_example.cfg'),
  '-override-config','numAnalysisThreads=1,numSearchThreadsPerAnalysisThread=1,nnCacheSizePowerOfTwo=15,reportAnalysisWinratesAs=SIDETOMOVE,logToStderr=false',
],{cwd:local(''),stdio:['pipe','pipe','ignore'],windowsHide:true});
const readline=createInterface({input:child.stdout});
const results=new Map();
const candidates=[...new Set(selections.map(x=>x.move))];
const complete=new Promise((resolve,reject)=>{
  const timeout=setTimeout(()=>reject(new Error('Reference analysis timed out')),90000);
  child.once('error',reject);child.once('exit',code=>{if(results.size!==candidates.length)reject(new Error('Reference analysis exited: '+code));});
  readline.on('line',line=>{
    let response;try{response=JSON.parse(line);}catch{return;}
    if(response.error){clearTimeout(timeout);reject(new Error(response.error));return;}
    const move=response.moveInfos?.find(m=>m.move===response.id);
    if(!move)return;
    results.set(response.id,{winrate:move.winrate,scoreLead:move.scoreLead,visits:move.visits});
    if(results.size===candidates.length){clearTimeout(timeout);resolve();}
  });
});
try{
  const common={boardXSize:19,boardYSize:19,rules:'chinese',komi:7.5,moves:state.trail.map(m=>[m.side?'W':'B',point(m.to)]),maxVisits:20,maxTime:3};
  for(const move of candidates)child.stdin.write(JSON.stringify({...common,id:move,allowMoves:[{player:'B',moves:[move],untilDepth:1}]})+'\n');
  await complete;
  console.log(JSON.stringify({setup,reference:'KataGo b10c128 limited to 20 visits / 3 seconds per candidate',selections:selections.map(entry=>({...entry,...results.get(entry.move)}))}));
}finally{readline.close();child.kill();}
