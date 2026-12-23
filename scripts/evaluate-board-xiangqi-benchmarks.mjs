import {performance} from 'node:perf_hooks';
import {xiangqiBoardFromFen,applyBoardMove,legalBoardMoves} from '../board-game-rules.js';
import {requestBoardMove} from '../board-game-ai.js';

// Four evenly spaced positions per mating distance, from the verified
// Wukong Xiangqi collection of historical master-game positions.
// https://github.com/maksimKorzh/wukong-xiangqi/blob/main/puzzle_generator/puzzles_verified_sorted.json
const positions=[
  ['puzzle_132',1,'4k3C/4a4/4ba3/p3n4/9/2N4C1/P3P4/4BK3/2c1A4/3A5 w - - 0 1'],
  ['puzzle_397',1,'5ab2/3ka1c2/3rb4/1R6p/4p4/2P3P2/P3c3P/N3C4/4A2n1/R1BCK1B2 b - - 0 1'],
  ['puzzle_663',1,'3k3r1/2N1a4/3a2n2/C3p3p/9/3R1np2/P1c1c3P/4B4/4A4/2B1KA2R w - - 0 1'],
  ['puzzle_928',1,'5a3/1N1k5/8b/3P5/2b6/9/9/4K4/4A4/2BA2B2 w - - 0 1'],
  ['puzzle_1188',2,'2ba4R/4ak1r1/4b4/p2N5/4P4/P8/9/5C2B/9/2rAKA3 w - - 0 1'],
  ['puzzle_1442',2,'2bak4/4a4/2C1b4/p3C3p/6p2/9/5r3/5R3/4A4/1cBA1K3 w - - 0 1'],
  ['puzzle_1697',2,'3akabr1/3Pnn3/4b4/C3c3p/2r3p2/4P4/P3N1P1P/N3C4/4A2c1/R1B1KABR1 w - - 0 1'],
  ['puzzle_1951',2,'5R3/3k5/6N2/9/P8/9/9/4B4/4A4/3AK1B2 w - - 0 1'],
  ['puzzle_2174',3,'3k1ab2/1r2a4/4br1c1/2R1C4/4p4/5RP2/4P3P/4B4/9/3AKAB2 w - - 0 1'],
  ['puzzle_2364',3,'3a1k1C1/4a1R2/b3b4/p3p3p/5cp2/2P3B2/P1Nn1r2P/N8/4A4/2BAK2R1 w - - 0 1'],
  ['puzzle_2555',3,'3rkabr1/4a4/1Cc1b4/pN6p/2n1Cnp2/2p1P4/P5PcP/4B1N2/9/1R1AKABR1 w - - 0 1'],
  ['puzzle_2745',3,'2b2ab2/2Nka4/9/5N3/3C4p/2P1P4/3p4c/8B/2n1A4/4KA3 w - - 0 1'],
  ['puzzle_2886',4,'2N1k4/4a4/4P4/5c1C1/p5p2/9/4P1c1P/4B4/5K3/3A1A3 w - - 0 1'],
  ['puzzle_2976',4,'4kab2/4a4/4b4/9/4c4/4C4/9/3NBn3/4A4/2BA1KR1r b - - 0 1'],
  ['puzzle_3066',4,'2bk1ab2/4a3r/n3c4/p3C3p/3N5/2R6/P3n3P/7C1/4A4/2BAK1B2 w - - 0 1'],
  ['puzzle_3156',4,'9/3R2R2/4k2r1/p3p3p/2p4P1/9/P1n1P4/2N1r4/9/2BAKA3 w - - 0 1'],
];

// Verify a forced win independently of NNUE using the authoritative move
// generator and result rules. All defense replies must permit a win within
// the remaining plies. A cap yields unknown, never an incorrect failure.
function verifyForcedWin(state,attacker,plies){
  let nodes=0;
  const deadline=performance.now()+10000;
  const limit=20000;
  function visit(board,remaining){
    if(board.result)return board.result.winner===attacker;
    if(!remaining)return false;
    if(++nodes>limit||performance.now()>deadline)return null;
    const attacking=board.turn===attacker;
    let unknown=false;
    for(const move of legalBoardMoves(board)){
      const next=applyBoardMove(board,move);
      if(!next)throw new Error('Xiangqi move generator returned an invalid move');
      const result=visit(next,remaining-1);
      if(result===attacking)return result;
      if(result===null)unknown=true;
    }
    return unknown?null:!attacking;
  }
  return {forced:visit(state,plies),nodes};
}

const levels=(process.env.BOARD_EVAL_LEVELS??'0,1,2,3').split(',').map(Number);
const results=[];
for(const [id,mate,fen] of positions){
  if(process.env.BOARD_XQ_MATE&&mate!==Number(process.env.BOARD_XQ_MATE))continue;
  const state=xiangqiBoardFromFen(fen),verified=new Map();
  for(const level of levels){
    const start=performance.now(),request=requestBoardMove(state,level),move=await request.promise;
    const elapsedMs=Math.round(performance.now()-start);
    const next=move&&applyBoardMove(state,move);
    const key=move?`${move.from}:${move.to}`:null;
    if(next&&!verified.has(key))verified.set(key,verifyForcedWin(next,state.turn,mate*2-2));
    const row={id,mate,level,move,legal:Boolean(next),...verified.get(key),elapsedMs,engine:request.diagnostic.engine};
    results.push(row);console.log(JSON.stringify(row));
  }
}
console.log(JSON.stringify({summary:levels.map(level=>{
  const rows=results.filter(row=>row.level===level);
  return {level,total:rows.length,legal:rows.filter(row=>row.legal).length,forced:rows.filter(row=>row.forced===true).length,unknown:rows.filter(row=>row.forced===null).length,byMate:[1,2,3,4].map(mate=>rows.filter(row=>row.mate===mate&&row.forced===true).length)};
})}));
if(results.some(row=>!row.legal))process.exitCode=1;
