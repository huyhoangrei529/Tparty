import {spawn} from 'node:child_process';
import {createInterface} from 'node:readline';
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {initialBoard,applyBoardMove} from '../board-game-rules.js';
import {requestBoardMove} from '../board-game-ai.js';
import {resolveBoardEngines} from '../board-game-ai-profiles.js';
import {xiangqiUciPosition,parseXiangqiUciMove} from '../board-game-xiangqi-uci.js';

const pairs=moves=>moves.map(([from,to])=>({from,to}));
const placements=moves=>moves.map(to=>({to}));
const scenarios={
  chess:[pairs([[52,36],[12,28],[62,45],[11,19],[51,35],[6,21],[57,42],[28,35]]),pairs([[51,35],[11,27],[50,34],[12,20],[62,45],[6,21],[57,42],[5,33]])],
  xiangqi:[pairs([[64,67],[7,24],[82,65],[8,7],[81,82],[1,20],[56,47],[3,13]]),pairs([[70,67],[7,24],[56,47],[33,42],[82,65],[19,20],[65,48],[5,13]])],
  gomoku:[placements([112,82,96,80,98,126,83,113]),placements([112,80,97,64,98,48,96,32])],
  go:[placements([73,59,319,287,71,289,60,41]),placements([60,300,72,288,65,295,43,313])],
};
const proGo=JSON.parse(readFileSync(new URL('../tests/fixtures/go-alphago-kejie-2017-moves.json',import.meta.url),'utf8').replace(/^\uFEFF/,'')).moves;
if(process.env.BOARD_QUALITY_PRO_GO==='1')scenarios.go=[proGo.slice(0,40),proGo.slice(0,140),proGo.slice(0,270)];
const tournamentGomoku=process.env.BOARD_QUALITY_GOMOCUP==='1'?JSON.parse(readFileSync(new URL('../tests/fixtures/gomoku-gomocup-2026-sample.json',import.meta.url),'utf8')):null;
if(tournamentGomoku)scenarios.gomoku=tournamentGomoku.map(row=>row.moves);
const masterXiangqi=process.env.BOARD_QUALITY_XQ_MASTERS==='1'?JSON.parse(readFileSync(new URL('../tests/fixtures/xiangqi-master-games-sample.json',import.meta.url),'utf8').replace(/^\uFEFF/,'')).flatMap(row=>[21,60].map(ply=>({event:row.event,ply,moves:row.moves.slice(0,ply).map(parseXiangqiUciMove),recordedMove:parseXiangqiUciMove(row.moves[ply])}))):null;
if(masterXiangqi)scenarios.xiangqi=masterXiangqi.map(row=>row.moves);
const chessSquare=i=>'abcdefgh'[i%8]+(8-Math.floor(i/8));
const xqSquare=i=>'abcdefghi'[i%9]+(9-Math.floor(i/9));
const goSquare=i=>'ABCDEFGHJKLMNOPQRST'[i%19]+(19-Math.floor(i/19));
const xqMove=m=>xqSquare(m.from)+xqSquare(m.to);
const chessMove=m=>chessSquare(m.from)+chessSquare(m.to)+(m.promotion??'');
const goMove=m=>m.pass?'pass':goSquare(m.to);
const paths=resolveBoardEngines();
const levels=process.env.BOARD_QUALITY_LEVELS?.split(',').map(Number)??[0,1,2,3];
if(levels.some(level=>!Number.isInteger(level)||level<0||level>3))throw new Error('Invalid BOARD_QUALITY_LEVELS');
const positionFilter=process.env.BOARD_QUALITY_POSITIONS?.split(',').map(Number);

function lineProcess(executable,args,commands,accept,cwd){
  return new Promise((resolve,reject)=>{
    const child=spawn(executable,args,{cwd,stdio:['pipe','pipe','ignore'],windowsHide:true});
    const reader=createInterface({input:child.stdout});
    let settled=false;
    const finish=(error,value)=>{if(settled)return;settled=true;clearTimeout(timer);reader.close();child.kill();error?reject(error):resolve(value);};
    const timer=setTimeout(()=>finish(new Error('reference timeout')),30000);
    child.on('error',e=>finish(e));child.on('exit',code=>finish(new Error('reference exit '+code)));
    child.stdin.on('error',e=>finish(e));
    reader.on('line',line=>{try{const value=accept(line,command=>child.stdin.write(command+'\n'));if(value!==undefined)finish(null,value);}catch(e){finish(e);}});
    child.stdin.write(commands+'\n');
  });
}
function chessReference(state,move){
  let last=null;
  const engine=fileURLToPath(new URL('../node_modules/stockfish/bin/stockfish-19-single.js',import.meta.url));
  return lineProcess(process.execPath,[engine],'uci',(line,send)=>{
    if(line==='uciok')send('setoption name Hash value 16\nisready');
    else if(line==='readyok')send('position fen '+state.fen+'\ngo movetime 900 searchmoves '+chessMove(move));
    else if(line.startsWith('info depth ')){const m=line.match(/depth (\d+).* score (cp|mate) (-?\d+)/);if(m)last={depth:Number(m[1]),unit:m[2],score:Number(m[3])};}
    else if(line.startsWith('bestmove '))return last;
  });
}
function nativeXiangqiReference(state,move){
  let last=null;
  return lineProcess(paths.pikafish,[],'uci',(line,send)=>{
    if(line==='uciok')send('setoption name Threads value 1\nsetoption name Hash value 32\nsetoption name EvalFile value '+paths.pikaModel+'\nisready');
    else if(line==='readyok')send(xiangqiUciPosition(state)+'\ngo movetime '+(masterXiangqi?5000:2000)+' searchmoves '+xqMove(move));
    else if(line.startsWith('info depth ')){const m=line.match(/depth (\d+).* score (cp|mate) (-?\d+)/);if(m)last={depth:Number(m[1]),unit:m[2],score:Number(m[3])};}
    else if(line.startsWith('bestmove '))return last;
  },dirname(paths.pikafish));
}
async function xiangqiReferences(state,candidates){
  const require=createRequire(import.meta.url),load=require('xiaokuihua-engine-xiangqi/kuihuafish.js');
  const engine=await load();engine.FS.writeFile('/xiangqi-c07e94a5c7cb.nnue',gunzipSync(readFileSync(require.resolve('xiaokuihua-engine-xiangqi/xiangqi-net.data'))));
  const scores=new Map(),remaining=candidates.slice();let current,last;
  const next=()=>{current=remaining.shift();last=null;if(current)engine.postMessage('position startpos moves '+state.trail.map(xqMove).join(' ')),engine.postMessage('go movetime 1700 searchmoves '+current.key);};
  await new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>reject(new Error('Xiangqi reference timeout')),35000);
    engine.addMessageListener(line=>{
      if(line==='uciok'){engine.postMessage('setoption name EvalFile value /xiangqi-c07e94a5c7cb.nnue');engine.postMessage('setoption name Hash value 32');engine.postMessage('isready');}
      else if(line==='readyok')next();
      else if(line.startsWith('info depth ')){const m=line.match(/depth (\d+).* score (cp|mate) (-?\d+)/);if(m)last={depth:Number(m[1]),unit:m[2],score:Number(m[3])};}
      else if(line.startsWith('bestmove ')){scores.set(current.key,last);if(remaining.length)next();else{clearTimeout(timer);resolve();}}
    });engine.postMessage('uci');
  });
  return scores;
}
function gomokuReference(state,move){
  const next=applyBoardMove(state,move);
  if(next.result)return Promise.resolve({proven:next.result.winner===state.turn?'win':next.result.winner===null?'draw':'loss'});
  let last=null;
  const commands=['START 15','INFO rule 0','INFO strength 100','INFO max_depth 200','INFO thread_num 1','INFO timeout_turn '+(tournamentGomoku?6000:3000),'INFO timeout_match 180000','INFO time_left 180000','INFO max_memory 67108864','BOARD',...next.trail.map(m=>[m.to%15,Math.floor(m.to/15),m.side===next.turn?1:2].join(',')),'DONE'].join('\n');
  return lineProcess(paths.rapfi,[],commands,line=>{
    const m=line.match(/\bEval ([+-]?)(M?)(\d+)\b/);if(m)last={unit:m[2]?'rapfi-mate':'rapfi-eval',score:-Number((m[1]||'+')+m[3])};
    if(/^\d+,\d+$/.test(line.trim()))return last;
  },dirname(paths.rapfi));
}
function goReference(state,move){
  const key=goMove(move);
  const query={id:key,boardXSize:19,boardYSize:19,rules:'chinese',komi:7.5,moves:state.trail.map(m=>[m.side?'W':'B',goMove(m)]),maxVisits:36,allowMoves:[{player:state.turn?'W':'B',moves:[key],untilDepth:1}]};
  return lineProcess(paths.kataGo,['analysis','-model',paths.kataStrongModel,'-config',paths.kataConfig,'-override-config','maxTime=4,numAnalysisThreads=1,numSearchThreadsPerAnalysisThread=1,reportAnalysisWinratesAs=SIDETOMOVE,logToStderr=false'],JSON.stringify(query),line=>{
    let result;try{result=JSON.parse(line);}catch{return;}
    if(result.error)throw new Error(result.error);
    if(result.id===key&&!result.isDuringSearch){const m=result.moveInfos?.find(row=>row.move===key);if(m)return {winrate:m.winrate,scoreLead:m.scoreLead,visits:m.visits};}
  });
}
const previousGomoku=process.env.BOARD_GOMOKU_REFERENCE_LOG;
if(previousGomoku){
  // Recover mate-formatted answers from previously saved selections without
  // rerunning any AI moves or numeric reference results.
  const rows=readFileSync(previousGomoku,'utf8').replace(/^\uFEFF/,'').trim().split(/\r?\n/).map(line=>JSON.parse(line));
  for(const row of rows){
    if(row.game!=='gomoku')continue;
    const state=row.setup.reduce((s,m)=>applyBoardMove(s,m),initialBoard('gomoku'));
    const missing=[...new Map(row.selections.filter(s=>s.reference===null).map(s=>[s.key,s])).values()];
    const recovered=new Map();
    for(const s of missing)recovered.set(s.key,await gomokuReference(state,s.move));
    console.log(JSON.stringify({...row,selections:row.selections.map(s=>s.reference===null?{...s,reference:recovered.get(s.key)}:s)}));
  }
}else for(const game of Object.keys(scenarios)){
  if(process.argv[2]&&game!==process.argv[2])continue;
  for(const [position,setup] of scenarios[game].entries()){
    if(process.argv[3]!==undefined&&position!==Number(process.argv[3]))continue;
    if(positionFilter&&!positionFilter.includes(position))continue;
    const state=setup.reduce((s,m)=>{const next=applyBoardMove(s,m);if(!next)throw new Error('Invalid setup '+game);return next;},initialBoard(game));
    const keyOf=game==='chess'?chessMove:game==='xiangqi'?xqMove:game==='go'?goMove:m=>String(m.to);
    const selections=[];
    for(const level of levels){
      const request=requestBoardMove(state,level),move=await request.promise;
      if(!move||!applyBoardMove(state,move))throw new Error(`Illegal ${game} level ${level}`);
      selections.push({level,move,key:keyOf(move),engine:request.diagnostic?.engine,model:request.diagnostic?.model});
    }
    if(game==='gomoku'&&tournamentGomoku){
      const move={to:tournamentGomoku[position].recordedMove};
      if(!applyBoardMove(state,move))throw new Error('Invalid tournament move');
      selections.push({level:'recorded',move,key:keyOf(move),engine:'Gomocup record'});
    }
    if(game==='xiangqi'&&masterXiangqi){
      const move=masterXiangqi[position].recordedMove;
      if(!applyBoardMove(state,move))throw new Error('Invalid master-game move');
      selections.push({level:'recorded',move,key:keyOf(move),engine:'Historical master game'});
    }
    const candidates=[...new Map(selections.map(s=>[s.key,s])).values()];
    let scores;
    const nativeReference=game==='xiangqi'&&process.env.BOARD_XQ_REFERENCE_WASM!=='1';
    if(game==='xiangqi'&&!nativeReference)scores=await xiangqiReferences(state,candidates);
    else{
      scores=new Map();const reference=game==='chess'?chessReference:game==='go'?goReference:game==='xiangqi'?nativeXiangqiReference:gomokuReference;
      for(const c of candidates)scores.set(c.key,await reference(state,c.move));
    }
    console.log(JSON.stringify({game,position,setup,...(game==='gomoku'&&tournamentGomoku?{tournamentGameId:tournamentGomoku[position].gameId,recordedOutcome:tournamentGomoku[position].recordedOutcome}:{}),...(game==='xiangqi'&&masterXiangqi?{event:masterXiangqi[position].event,ply:masterXiangqi[position].ply}:{}),reference:game==='chess'?'Full NNUE 900ms/root move':game==='xiangqi'?(nativeReference?`Pikafish native ${masterXiangqi?5000:2000}ms/root move`:'KuihuaFish 1700ms/root move'):game==='gomoku'?`Rapfi NNUE ${tournamentGomoku?6000:3000}ms after candidate (negated)`:'KataGo b10c128 36 visits/4s per candidate',selections:selections.map(s=>({...s,reference:scores.get(s.key)}))}));
  }
}
