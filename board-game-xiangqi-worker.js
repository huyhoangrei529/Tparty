import {parentPort,workerData} from 'node:worker_threads';
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {applyBoardMove} from './board-game-rules.js';
import {boardAiProfiles,boardAiRandom,chooseBoundedCandidate} from './board-game-ai-profiles.js';
import {xiangqiUciPosition,parseXiangqiUciMove} from './board-game-xiangqi-uci.js';
const require=createRequire(import.meta.url);
const load=require('xiaokuihua-engine-xiangqi/kuihuafish.js');
const {state,level,budget}=workerData;
const profile=boardAiProfiles.xiangqi[level],random=boardAiRandom(state,level);
const engine=await load();
engine.FS.writeFile('/xiangqi-c07e94a5c7cb.nnue',gunzipSync(readFileSync(require.resolve('xiaokuihua-engine-xiangqi/xiangqi-net.data'))));
const iterations=new Map();
let lastInfo=null;
engine.addMessageListener(line=>{
  if(line==='uciok'){
    engine.postMessage('setoption name EvalFile value /xiangqi-c07e94a5c7cb.nnue');
    engine.postMessage('setoption name Hash value '+profile.hash);
    engine.postMessage('setoption name MultiPV value '+profile.multiPV);
    engine.postMessage('isready');
  }else if(line==='readyok'){
    engine.postMessage(xiangqiUciPosition(state));
    engine.postMessage(profile.depth?'go depth '+profile.depth+' movetime '+budget:'go movetime '+budget);
  }else if(line.startsWith('info depth ')){
    lastInfo=line;
    const depth=line.match(/\bdepth (\d+)/),rank=line.match(/\bmultipv (\d+)/),score=line.match(/\bscore (cp|mate) (-?\d+)/),pv=line.match(/\bpv ([a-i][0-9][a-i][0-9])/);
    if(level<2&&depth&&rank&&score&&pv&&!/\b(?:upperbound|lowerbound)\b/.test(line)){
      const d=Number(depth[1]),r=Number(rank[1]);
      if(!iterations.has(d))iterations.set(d,new Map());
      iterations.get(d).set(r,{move:pv[1],score:score[1]==='cp'?Number(score[2]):null});
    }
  }else if(line.startsWith('bestmove ')){
    const raw=line.split(' ')[1];
    const legal=value=>{const move=parseXiangqiUciMove(value);return move&&applyBoardMove(state,move)?move:null;};
    let move=legal(raw),trace=null;
    if(level<2&&move){
      // Never combine scores from different search depths or use an incomplete
      // final iteration. A verified mate score is deliberately not weakened.
      const complete=[...iterations.entries()].sort((a,b)=>b[0]-a[0]).find(([,rows])=>rows.size===profile.multiPV&&rows.get(1)?.move===raw);
      if(complete){
        const candidates=[...complete[1].values()].filter(c=>legal(c.move));
        const choice=chooseBoundedCandidate(candidates,complete[1].get(1),profile,random);
        trace={game:'xiangqi',level,depth:complete[0],best:raw,chosen:choice.move,candidates};
        move=legal(choice.move)??move;
      }
      else trace={game:'xiangqi',level,best:raw,chosen:raw,reason:'no-complete-iteration',depths:[...iterations].map(([depth,rows])=>({depth,rows:rows.size,first:rows.get(1)?.move}))};
    }
    parentPort.postMessage({move,trace:process.env.BOARD_AI_TRACE==='1'?(trace??{game:'xiangqi',level,lastInfo}):null});
  }
});
engine.postMessage('uci');
