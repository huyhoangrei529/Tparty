import {spawn} from 'node:child_process';
import {createInterface} from 'node:readline';
import {fileURLToPath} from 'node:url';
import {initialBoard,applyBoardMove} from '../board-game-rules.js';
import {requestBoardMove} from '../board-game-ai.js';

const square=i=>'abcdefgh'[i%8]+(8-Math.floor(i/8));
const setup=[[52,36],[12,28],[62,45],[11,19],[51,35],[6,21],[57,42],[28,35]];
const state=setup.reduce((s,[from,to])=>applyBoardMove(s,{from,to}),initialBoard('chess'));
const selections=[];
for(let level=0;level<4;level++){
  const move=await requestBoardMove(state,level).promise;
  if(!move||!applyBoardMove(state,move))throw new Error('Illegal selection at '+level);
  selections.push({level,move:square(move.from)+square(move.to)+(move.promotion??'')});
}
const engine=fileURLToPath(new URL('../node_modules/stockfish/bin/stockfish-19-single.js',import.meta.url));
const child=spawn(process.execPath,[engine],{stdio:['pipe','pipe','ignore'],windowsHide:true});
const readline=createInterface({input:child.stdout});
const candidates=[...new Set(selections.map(x=>x.move))],scores=new Map();
let current=null,last=null;
const next=()=>{
  current=candidates.shift();last=null;
  if(current)child.stdin.write('position fen '+state.fen+'\ngo movetime 700 searchmoves '+current+'\n');
};
try{
  await new Promise((resolve,reject)=>{
    const timeout=setTimeout(()=>reject(new Error('Stockfish reference timed out')),60000);
    child.once('error',reject);child.once('exit',code=>{if(scores.size!==new Set(selections.map(x=>x.move)).size)reject(new Error('Reference exited '+code));});
    readline.on('line',line=>{
      if(line==='uciok')child.stdin.write('setoption name Hash value 16\nisready\n');
      else if(line==='readyok')next();
      else if(line.startsWith('info ')){
        const match=line.match(/depth (\d+).* score (cp|mate) (-?\d+)/);
        if(match)last={depth:Number(match[1]),unit:match[2],score:Number(match[3])};
      }else if(line.startsWith('bestmove ')){
        scores.set(current,last);
        if(candidates.length)next();else{clearTimeout(timeout);resolve();}
      }
    });
    child.stdin.write('uci\n');
  });
  console.log(JSON.stringify({setup,reference:'Stockfish 19 full NNUE, 700ms per candidate',selections:selections.map(entry=>({...entry,...scores.get(entry.move)}))}));
}finally{readline.close();child.kill();}
