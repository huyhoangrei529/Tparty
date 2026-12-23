import {Chess} from 'chess.js';
import {performance} from 'node:perf_hooks';
import {spawn} from 'node:child_process';
import {createInterface} from 'node:readline';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {chessBoardFromFen,applyBoardMove} from '../board-game-rules.js';
import {requestBoardMove} from '../board-game-ai.js';

// Evenly spaced samples from the corrected WAC and BT2630 EPD suites
// published at https://github.com/jdart1/arasan-chess/tree/master/tests.
// The sample was fixed before any engine results were obtained.
const positions=[
  ['WAC.019','r1b2rk1/ppbn1ppp/4p3/1QP4q/3P4/N4N2/5PPP/R1B2RK1 w - -','c6'],
  ['WAC.057','r3q1kr/ppp5/3p2pQ/8/3PP1b1/5R2/PPP3P1/5RK1 w - -','Rf8+'],
  ['WAC.094','8/k7/p7/3Qp2P/n1P5/3KP3/1q6/8 b - -','e4+'],
  ['WAC.132','4r1k1/5bpp/2p5/3pr3/8/1B3pPq/PPR2P2/2R2QK1 b - -','Re1'],
  ['WAC.169','5rk1/1pp3bp/3p2p1/2PPp3/1P2P3/2Q1B3/4q1PP/R5K1 b - -','Bh6'],
  ['WAC.207','r1bq2kr/p1pp1ppp/1pn1p3/4P3/2Pb2Q1/BR6/P4PPP/3K1BNR w - -','Qxg7+'],
  ['WAC.244','r6r/pp3ppp/3k1b2/2pb4/B4Pq1/2P1Q3/P5PP/1RBR2K1 w - -','Qxc5+'],
  ['WAC.282','6k1/2p3p1/1p1p1nN1/1B1P4/4PK2/8/2r3b1/7R w - -','Rh8+'],
  ['BT2630.04','5r1k/1P4pp/3P1p2/4p3/1P5P/3q2P1/Q2b2K1/B3R3 w - -','Qf7'],
  ['BT2630.12','8/pp3k2/2p1qp2/2P5/5P2/1R2p1rp/PP2R3/4K2Q b - -','Qe4'],
  ['BT2630.19','3r2k1/pp4B1/6pp/PP1Np2n/2Pp1p2/3P2Pq/3QPPbP/R4RK1 b - -','f3'],
  ['BT2630.27','3r2k1/p2r2p1/1p1B2Pp/4PQ1P/2b1p3/P3P3/7K/8 w - -','Bb4'],
];
const square=i=>'abcdefgh'[i%8]+(8-Math.floor(i/8));
function reference(fen,move){
  return new Promise((resolve,reject)=>{
    const engine=fileURLToPath(new URL('../node_modules/stockfish/bin/stockfish-19-single.js',import.meta.url));
    const child=spawn(process.execPath,[engine],{stdio:['pipe','pipe','ignore'],windowsHide:true});
    const reader=createInterface({input:child.stdout});
    let last=null,finished=false;
    const finish=(error,value)=>{if(finished)return;finished=true;clearTimeout(timer);reader.close();child.kill();error?reject(error):resolve(value);};
    const timer=setTimeout(()=>finish(new Error('Chess reference timeout')),30000);
    child.on('error',error=>finish(error));child.on('exit',()=>finish(new Error('Chess reference exited')));child.stdin.on('error',error=>finish(error));
    reader.on('line',line=>{
      if(line==='uciok')child.stdin.write('setoption name Hash value 32\nisready\n');
      else if(line==='readyok')child.stdin.write('position fen '+fen+'\ngo movetime 6000 searchmoves '+move+'\n');
      else if(line.startsWith('info depth ')){
        const m=line.match(/depth (\d+).* score (cp|mate) (-?\d+)/);
        if(m)last={depth:Number(m[1]),unit:m[2],score:Number(m[3])};
      }else if(line.startsWith('bestmove '))finish(null,last);
    });
    child.stdin.write('uci\n');
  });
}

// Re-evaluate only disputed Hard/Grandmaster selections from a saved run.
// This avoids rerunning the actual application benchmark.
const previousLog=process.env.BOARD_BENCHMARK_REFERENCE_LOG;
if(previousLog){
  const rows=readFileSync(previousLog,'utf8').replace(/^\uFEFF/,'').trim().split(/\r?\n/).map(line=>JSON.parse(line));
  for(const [id,epd] of positions){
    const selected=rows.filter(row=>row.id===id&&row.level>=2);
    if(selected.length!==2||selected.every(row=>row.match))continue;
    const candidates=[...new Set(selected.flatMap(row=>[row.expected,row.actual]))];
    for(const move of candidates)console.log(JSON.stringify({id,move,reference:await reference(epd+' 0 1',move)}));
  }
  process.exit(0);
}
const levels=(process.env.BOARD_EVAL_LEVELS??'0,1,2,3').split(',').map(Number);
const results=[];
for(const [id,epd,san] of positions){
  const fen=epd+' 0 1';
  const state=chessBoardFromFen(fen);
  const solution=new Chess(fen).move(san);
  const expected=solution.from+solution.to+(solution.promotion??'');
  for(const level of levels){
    const start=performance.now();
    const request=requestBoardMove(state,level),move=await request.promise;
    const legal=Boolean(move&&applyBoardMove(state,move));
    const actual=legal?square(move.from)+square(move.to)+(move.promotion??''):null;
    const row={id,level,expected,actual,legal,match:actual===expected,elapsedMs:Math.round(performance.now()-start),model:request.diagnostic.model};
    results.push(row);console.log(JSON.stringify(row));
  }
}
console.log(JSON.stringify({summary:levels.map(level=>{
  const rows=results.filter(row=>row.level===level);
  return {level,total:rows.length,legal:rows.filter(row=>row.legal).length,wac:rows.filter(row=>row.id.startsWith('WAC')&&row.match).length,bt2630:rows.filter(row=>row.id.startsWith('BT2630')&&row.match).length,matched:rows.filter(row=>row.match).length};
})}));
if(results.some(row=>!row.legal))process.exitCode=1;
