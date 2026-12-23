import {performance} from 'node:perf_hooks';
import {fileURLToPath} from 'node:url';
import {existsSync} from 'node:fs';
import {initialBoard,applyBoardMove} from '../board-game-rules.js';
import {requestBoardMove} from '../board-game-ai.js';

const game=process.argv[2],option=process.argv[3];
if(!['chess','go','xiangqi'].includes(game))throw new Error('Use chess lite/full, xiangqi wasm/native or go b10/b15/b10bin/b15bin');
if(game==='chess'){
  if(!['lite','full'].includes(option))throw new Error('Use lite or full');
  process.env.BOARD_CHESS_FULL_NNUE=option==='full'?'1':'0';
}else if(game==='xiangqi'){
  if(!['wasm','native'].includes(option))throw new Error('Use wasm or native');
  process.env.BOARD_XIANGQI_NATIVE=option==='native'?'1':'0';
}else{
  const files={b10:'strong-model.txt.gz',b15:'experimental-b15.txt.gz',b10bin:'experimental-strong-b10.bin.gz',b15bin:'experimental-strong-b15.bin.gz'};
  if(!files[option])throw new Error('Use b10, b15, b10bin or b15bin');
  process.env.KATAGO_STRONG_MODEL=fileURLToPath(new URL('../.board-engines/katago/'+files[option],import.meta.url));
  if(!existsSync(process.env.KATAGO_STRONG_MODEL))throw new Error('Missing optional model');
}
const setups=game==='chess'?[
  [[52,36],[12,28],[62,45],[11,19],[51,35],[6,21],[57,42],[28,35]],
  [[51,35],[11,27],[50,34],[12,20],[62,45],[6,21],[57,42],[5,33]],
].map(list=>list.map(([from,to])=>({from,to}))):game==='xiangqi'?[
  [[64,67],[7,24],[82,65],[8,7],[81,82],[1,20],[56,47],[3,13]],
  [[70,67],[7,24],[56,47],[33,42],[82,65],[19,20],[65,48],[5,13]],
].map(list=>list.map(([from,to])=>({from,to}))):[
  [73,59,319,287,71,289,60,41],[60,300,72,288,65,295,43,313],
].map(list=>list.map(to=>({to})));
for(const [index,setup] of setups.entries()){
  const state=setup.reduce((s,m)=>applyBoardMove(s,m),initialBoard(game));
  const start=performance.now(),request=requestBoardMove(state,3),move=await request.promise;
  const legal=Boolean(move&&applyBoardMove(state,move));
  console.log(JSON.stringify({game,option,index,setup,move,legal,elapsedMs:Math.round(performance.now()-start),diagnostic:request.diagnostic}));
  if(!legal)process.exitCode=1;
}
