import {Worker} from 'node:worker_threads';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {dirname} from 'node:path';
import {applyBoardMove} from './board-game-rules.js';
import {boardAiProfiles,resolveBoardEngines,kataGoAvailable,kataModelForLevel,rapfiAvailable,pikafishAvailable,describeBoardAi,boardAiRandom,chooseGoCandidate} from './board-game-ai-profiles.js';
import {xiangqiUciPosition,parseXiangqiUciMove} from './board-game-xiangqi-uci.js';
export {kataGoAvailable,rapfiAvailable,describeBoardAi};
let running=0;
const queue=[];
const squareIndex=s=>'abcdefgh'.indexOf(s[0])+8*(8-Number(s[1]));
function stockfish(task,end){
  const full=task.data.level===3&&task.paths.fullChess;
  const profile=boardAiProfiles.chess[task.data.level];
  const engine=fileURLToPath(new URL('./node_modules/stockfish/bin/stockfish-19-'+(full?'':'lite-')+'single.js',import.meta.url));
  const child=spawn(process.execPath,[engine],{stdio:['pipe','pipe','ignore'],windowsHide:true});
  let buffer='',ready=false,lastInfo=null;
  child.stdout.setEncoding('utf8');
  child.stdout.on('data',chunk=>{
    buffer+=chunk;let newline;
    while((newline=buffer.indexOf('\n'))!==-1){
      const line=buffer.slice(0,newline).trim();buffer=buffer.slice(newline+1);
      if(line==='uciok'){
        child.stdin.write('setoption name Hash value '+profile.hash+'\nsetoption name UCI_LimitStrength value false\nsetoption name Skill Level value '+profile.skill+'\nisready\n');
      }else if(line==='readyok'&&!ready){
        ready=true;
        const {state,budget}=task.data;
        const moves=state.moves.map(m=>m.from+m.to+(m.promotion??'')).join(' ');
        child.stdin.write('position fen '+(state.startFen??state.fen)+(moves?' moves '+moves:'')+'\ngo movetime '+budget+'\n');
      }else if(line.startsWith('info depth '))lastInfo=line;
      else if(line.startsWith('bestmove ')){
        if(process.env.BOARD_AI_TRACE==='1')console.info('[board-ai-search]',task.data.state.game,task.data.level,lastInfo??'');
        const move=line.split(' ')[1];
        end(/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(move)?{from:squareIndex(move.slice(0,2)),to:squareIndex(move.slice(2,4)),...(move[4]?{promotion:move[4]}:{})}:null);
      }
    }
  });
  child.stdin.on('error',()=>end(null));child.on('error',()=>end(null));child.on('exit',()=>end(null));child.stdin.write('uci\n');
  return ()=>child.kill();
}
function pikafish(task,end){
  const {state,budget,level}=task.data,paths=task.paths;
  const child=spawn(paths.pikafish,[],{cwd:dirname(paths.pikafish),stdio:['pipe','pipe','ignore'],windowsHide:true});
  let buffer='',ready=false,lastInfo=null;
  child.stdout.setEncoding('utf8');child.stdout.on('data',chunk=>{
    buffer+=chunk;let newline;
    while((newline=buffer.indexOf('\n'))>=0){
      const line=buffer.slice(0,newline).trim();buffer=buffer.slice(newline+1);
      if(line==='uciok')child.stdin.write('setoption name Threads value 1\nsetoption name Hash value '+boardAiProfiles.xiangqi[level].hash+'\nsetoption name EvalFile value '+paths.pikaModel+'\nisready\n');
      else if(line==='readyok'&&!ready){ready=true;child.stdin.write(xiangqiUciPosition(state)+'\ngo movetime '+budget+'\n');}
      else if(line.startsWith('info depth '))lastInfo=line;
      else if(line.startsWith('bestmove ')){if(process.env.BOARD_AI_TRACE==='1')console.info('[board-ai-search]','xiangqi',level,lastInfo??'');const move=parseXiangqiUciMove(line.split(' ')[1]);return end(move&&applyBoardMove(state,move)?move:null);}
    }
  });
  child.stdin.on('error',()=>end(null));child.on('error',()=>end(null));child.on('exit',()=>end(null));child.stdin.write('uci\n');
  return ()=>child.kill();
}
function kataGo(task,end){
  const {state,level,budget,kind}=task.data;
  const {kataGo,kataConfig}=task.paths;
  const profile=boardAiProfiles.go[kind==='dead'?3:level];
  const model=kataModelForLevel(task.paths,level,kind);
  const cols='ABCDEFGHJKLMNOPQRST';
  const point=to=>cols[to%19]+(19-Math.floor(to/19));
  const parseMove=vertex=>vertex==='PASS'?{pass:true}: /^[A-HJ-T](?:[1-9]|1[0-9])$/.test(vertex)?{to:(19-Number(vertex.slice(1)))*19+cols.indexOf(vertex[0])}:null;
  const limit='maxVisits='+profile.visits+',maxTime='+Math.max(.1,budget/1000)+',numSearchThreads=1';
  if(level<2&&kind==='move'){
    const child=spawn(kataGo,['analysis','-model',model,'-config',kataConfig,'-override-config','maxVisits='+profile.visits+',maxTime='+Math.max(.1,budget/1000)+',numAnalysisThreads=1,numSearchThreadsPerAnalysisThread=1,reportAnalysisWinratesAs=SIDETOMOVE,logToStderr=false'],{stdio:['pipe','pipe','ignore'],windowsHide:true});
    const random=boardAiRandom(state,level);let buffer='';
    child.stdout.setEncoding('utf8');child.stdout.on('data',chunk=>{
      buffer+=chunk;let split;
      while((split=buffer.indexOf('\n'))>=0){
        const line=buffer.slice(0,split).trim();buffer=buffer.slice(split+1);
        let result;try{result=JSON.parse(line);}catch{continue;}
        if(result.error)return end(null);
        if(result.id!=='move'||result.isDuringSearch||!Array.isArray(result.moveInfos))continue;
        const candidates=result.moveInfos.slice().sort((a,b)=>a.order-b.order).map(c=>({...c,parsed:parseMove(c.move.toUpperCase())})).filter(c=>c.parsed&&applyBoardMove(state,c.parsed));
        const chosen=chooseGoCandidate(candidates,profile,random);
        if(process.env.BOARD_AI_TRACE==='1')console.info('[board-ai-trace]',JSON.stringify({game:'go',level,best:candidates[0]?.move,chosen:chosen?.move,candidates:candidates.map(({move,scoreLead,winrate,visits})=>({move,scoreLead,winrate,visits}))}));
        return end(chosen?.parsed??null);
      }
    });
    child.stdin.on('error',()=>end(null));child.on('error',()=>end(null));child.on('exit',()=>end(null));
    child.stdin.write(JSON.stringify({id:'move',boardXSize:19,boardYSize:19,rules:'chinese',komi:7.5,moves:state.trail.map(m=>[m.side?'W':'B',m.pass?'pass':point(m.to)]),maxVisits:profile.visits,overrideSettings:{rootPolicyTemperature:profile.rootPolicyTemperature,rootFpuReductionMax:profile.rootFpuReductionMax}})+'\n');
    return ()=>child.kill();
  }
  const child=spawn(kataGo,['gtp','-model',model,'-config',kataConfig,'-override-config',limit],{stdio:['pipe','pipe','ignore'],windowsHide:true});
  const commands=['boardsize 19','clear_board','komi 7.5','kata-set-rules chinese'];
  for(const move of state.trail)commands.push('play '+(move.side===0?'B':'W')+' '+(move.pass?'pass':point(move.to)));
  commands.push(task.data.kind==='dead'?'final_status_list dead':'genmove '+(state.turn===0?'B':'W'));
  const id=commands.length;
  let buffer='';
  child.stdout.setEncoding('utf8');
  child.stdout.on('data',chunk=>{
    buffer+=chunk.replaceAll('\r','');let split;
    while((split=buffer.indexOf('\n\n'))>=0){
      const line=buffer.slice(0,split).trim();buffer=buffer.slice(split+2);
      if(line.startsWith('?'))return end(null);
      const m=line.match(/^=(\d+)\s*([\s\S]*)$/);if(!m||Number(m[1])!==id)continue;
      if(task.data.kind==='dead'){const points=m[2].trim().split(/\s+/).map(v=>v.toUpperCase()).filter(v=>/^[A-HJ-T](?:[1-9]|1[0-9])$/.test(v)).map(v=>(19-Number(v.slice(1)))*19+cols.indexOf(v[0]));return end(points);}
      const vertex=m[2].split(/\s+/)[0].toUpperCase();
      const move=parseMove(vertex);
      return end(move&&applyBoardMove(state,move)?move:null);
    }
  });
  child.stdin.on('error',()=>end(null));child.on('error',()=>end(null));child.on('exit',()=>end(null));child.stdin.write(commands.map((c,i)=>(i+1)+' '+c).join('\n')+'\n');
  return ()=>child.kill();
}
function rapfi(task,end){
  const {state,budget,level}=task.data;
  const rapfiExe=task.paths.rapfi,profile=boardAiProfiles.gomoku[level];
  const child=spawn(rapfiExe,[],{cwd:dirname(rapfiExe),stdio:['pipe','pipe','ignore'],windowsHide:true});
  let buffer='',ready=false,lastSearch=null;
  child.stdout.setEncoding('utf8');child.stdout.on('data',chunk=>{
    buffer+=chunk;let split;
    while((split=buffer.indexOf('\n'))>=0){
      const line=buffer.slice(0,split).trim();buffer=buffer.slice(split+1);
      if(line==='OK'&&!ready){
        ready=true;const remaining=Number.isFinite(task.deadline)?Math.max(1,task.deadline-Date.now()):180000;
        const commands=['INFO rule 0','INFO strength '+profile.rapfiStrength,'INFO max_depth '+profile.rapfiDepth,'INFO thread_num 1','INFO timeout_turn '+budget,'INFO timeout_match '+Math.max(180000,remaining),'INFO time_left '+remaining,'INFO max_memory '+profile.hash*1048576];
        if(state.trail.length){
          commands.push('BOARD',...state.trail.map(m=>[m.to%15,Math.floor(m.to/15),m.side===state.turn?1:2].join(',')),'DONE');
        }else commands.push('BEGIN');
        child.stdin.write(commands.join('\n')+'\n');
      }else if(/^MESSAGE (?:Depth|Speed) /.test(line))lastSearch=line;
      else if(/^\d+,\d+$/.test(line)){
        if(process.env.BOARD_AI_TRACE==='1')console.info('[board-ai-search]',state.game,level,lastSearch??'');
        const [x,y]=line.split(',').map(Number);const move={to:y*15+x};return end(x<15&&y<15&&applyBoardMove(state,move)?move:null);
      }else if(line.startsWith('ERROR'))return end(null);
    }
  });
  child.stdin.on('error',()=>end(null));child.on('error',()=>end(null));child.on('exit',()=>end(null));child.stdin.write('START 15\n');
  return ()=>child.kill();
}
function pump(){
  while(running<2&&queue.length){
    const task=queue.shift();
    if(task.cancelled)continue;
    if(Number.isFinite(task.deadline)){
      const remaining=task.deadline-Date.now();
      if(remaining<=0){task.resolve(null);continue;}
      task.data.budget=Math.max(40,Math.min(task.data.budget,remaining-100));
    }
    running++;
    let done=false,dispose=()=>{};
    const end=move=>{
      if(done)return;done=true;clearTimeout(timeout);running--;dispose();task.resolve(move);pump();
    };
    task.stop=()=>end(null);
    const timeout=setTimeout(()=>end(null),task.data.kind==='adjudicate'?5000:Math.min(task.data.budget+15000,Number.isFinite(task.deadline)?Math.max(1,task.deadline-Date.now()):Infinity));
    try{
    if(task.data.kind==='adjudicate'){
      const worker=new Worker(new URL('./board-game-chess-adjudication-worker.js',import.meta.url),{workerData:task.data,execArgv:[]});
      dispose=()=>worker.terminate();
      worker.once('message',end);worker.once('error',()=>end(null));worker.once('exit',()=>end(null));
    }
    else if(task.data.state.game==='chess')dispose=stockfish(task,end);
    else if(task.data.state.game==='xiangqi'&&task.data.level===3&&pikafishAvailable(task.paths))dispose=pikafish(task,end);
    else if(!describeBoardAi(task.data.state.game,task.data.level,task.paths,task.data.kind)?.available)end(null);
    else if(task.data.state.game==='go'&&kataGoAvailable(task.paths,task.data.level,task.data.kind))dispose=kataGo(task,end);
    else if(task.data.state.game==='gomoku'&&task.data.level>=2&&rapfiAvailable(task.paths))dispose=rapfi(task,end);
    else{
      const worker=new Worker(new URL(task.data.state.game==='xiangqi'?'./board-game-xiangqi-worker.js':'./board-game-worker.js',import.meta.url),{workerData:task.data,execArgv:[]});
      dispose=()=>worker.terminate();
      worker.once('message',result=>{
        if(task.data.state.game==='xiangqi'){
          if(result?.trace)console.info('[board-ai-trace]',JSON.stringify(result.trace));
          end(result?.move??null);
        }else end(result);
      });worker.once('error',()=>end(null));worker.once('exit',()=>end(null));
    }
    }catch{end(null);}
  }
}
export function requestBoardMove(state,level,remaining=Infinity,kind='move'){
  let task;
  const promise=new Promise(resolve=>{
    const budget=boardAiProfiles[state.game]?.[state.game==='go'&&kind==='dead'?3:level]?.budget;
    if(!budget){resolve(null);return;}
    task={data:{state,level,kind,budget:Math.max(40,Math.min(budget,remaining-100))},paths:resolveBoardEngines(),deadline:Number.isFinite(remaining)?Date.now()+remaining:Infinity,resolve,cancelled:false};queue.push(task);pump();
  });
  return {promise,diagnostic:task?describeBoardAi(state.game,level,task.paths,kind):null,cancel(){if(!task)return;task.cancelled=true;if(task.stop)task.stop();else task.resolve(null);}};
}
export function requestChessAdjudication(state,loser){
  let task;
  const promise=new Promise(resolve=>{
    task={data:{state,loser,kind:'adjudicate'},resolve,cancelled:false};queue.unshift(task);pump();
  });
  return {promise,cancel(){task.cancelled=true;if(task.stop)task.stop();else task.resolve(null);}};
}
