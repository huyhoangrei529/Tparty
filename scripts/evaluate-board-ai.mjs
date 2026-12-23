import {performance} from 'node:perf_hooks';
import {initialBoard,applyBoardMove,legalBoardMoves,chessBoardFromFen,xiangqiBoardFromFen} from '../board-game-rules.js';
import {requestBoardMove,kataGoAvailable,rapfiAvailable} from '../board-game-ai.js';

const play=(game,moves)=>moves.reduce((state,to)=>applyBoardMove(state,{to}),initialBoard(game));
const mate=(state,move)=>applyBoardMove(state,move)?.result?.winner===state.turn;
const corner=point=>Number.isInteger(point)&&[point%19,Math.floor(point/19)].every(v=>Math.min(v,18-v)>=2&&Math.min(v,18-v)<=4);
const cases=[
  ['Chess: mate in one',chessBoardFromFen('7k/5Q2/6K1/8/8/8/8/8 w - - 0 1'),mate],
  ['Chess: capture exposed queen',chessBoardFromFen('4k3/8/8/8/3q4/8/3R4/4K3 w - - 0 1'),(s,m)=>s.board[m.to]==='1q'],
  ['Chess: black mate in one',chessBoardFromFen('8/8/8/8/8/6k1/5q2/7K b - - 0 1'),mate],
  ['Chess: unique mate in two',chessBoardFromFen('8/4Q3/8/8/1K6/8/8/3k4 w - - 0 1'),(s,m)=>m.from===33&&m.to===42],
  ['Xiangqi: exposed rook',xiangqiBoardFromFen('4k4/9/9/9/9/4P4/9/9/r8/R3K4 w - - 0 1'),(s,m)=>s.board[m.to]==='1r'],
  ['Xiangqi: immediate win',xiangqiBoardFromFen('4k4/3P5/3R1R3/9/4P4/9/9/9/9/4K4 w - - 0 1'),mate],
  ['Gomoku: win immediately',play('gomoku',[105,0,106,1,107,2,108,16]),mate],
  ['Gomoku: block only winning point',play('gomoku',[105,0,106,1,120,2,135,3]),(s,m)=>m.to===4],
  ['Gomoku: create double threat',play('gomoku',[111,0,113,15,97,2,127,17]),(s,m)=>m.to===112],
  ['Go: corner capture',play('go',[1,0,60,180]),(s,m)=>applyBoardMove(s,m)?.captures[0]>s.captures[0]],
  ['Go: edge capture',play('go',[1,2,3,180,40,200]),(s,m)=>applyBoardMove(s,m)?.captures[0]>s.captures[0]],
  ['Go: save own atari stone',play('go',[0,1]),(s,m)=>m.to===19],
  ['Go: capture seven connected stones',play('go',[19,0,20,1,21,2,22,3,23,4,24,5,25,6]),(s,m)=>applyBoardMove(s,m)?.captures[0]-s.captures[0]===7],
  ['Go: extend seven connected stones in atari',play('go',[0,19,1,20,2,21,3,22,4,23,5,24,6,25]),(s,m)=>m.to===7],
  ['Go: opening corner development',initialBoard('go'),(s,m)=>corner(m.to)],
  ['Go: develop a different corner',play('go',[60]),(s,m)=>corner(m.to)&&(m.to%19>9||Math.floor(m.to/19)>9)],
];
const rows=[];
const levels=process.env.BOARD_EVAL_LEVELS?.split(',').map(Number)??[0,1,2,3];
for(const [name,state,criterion] of cases){
  if(process.argv[2]&&state.game!==process.argv[2])continue;
  if(process.env.BOARD_EVAL_FILTER&&!name.includes(process.env.BOARD_EVAL_FILTER))continue;
  if(!state||state.result||!legalBoardMoves(state).some(m=>criterion(state,m)))throw new Error('Invalid evaluation case: '+name);
  for(const level of levels){
    const start=performance.now();
    const move=await requestBoardMove(state,level).promise;
    const legal=Boolean(move&&applyBoardMove(state,move));
    const row={name,game:state.game,level,move,legal,passed:legal&&criterion(state,move),ms:Math.round(performance.now()-start)};
    rows.push(row);console.log(JSON.stringify(row));
  }
}
console.log(JSON.stringify({engines:{katago:kataGoAvailable(),rapfi:rapfiAvailable()},summary:Object.fromEntries([...new Set(rows.map(r=>r.game))].map(game=>[game,levels.map(level=>{const selected=rows.filter(r=>r.game===game&&r.level===level);return {level,passed:selected.filter(r=>r.passed).length,total:selected.length,maxMs:Math.max(...selected.map(r=>r.ms))};})]))}));
