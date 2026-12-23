import {performance} from 'node:perf_hooks';
import {initialBoard,applyBoardMove,scoreBoard,chessBoardFromFen,xiangqiBoardFromFen} from '../board-game-rules.js';
import {readFileSync} from 'node:fs';
import {requestBoardMove} from '../board-game-ai.js';

// Short, color-swapped engine sparring games with bounded development cost.
// An unfinished game is recorded as unfinished, never as a win or draw.
const maxPlies=Number(process.env.BOARD_MATCH_MAX_PLIES??8);
if(!Number.isInteger(maxPlies)||maxPlies<1||maxPlies>400)throw new Error('Invalid BOARD_MATCH_MAX_PLIES');
const pairs=(process.env.BOARD_MATCH_PAIRS??'0-1,1-2,2-3').split(',').map(p=>p.split('-').map(Number));
if(pairs.some(p=>p.length!==2||p.some(n=>!Number.isInteger(n)||n<0||n>3)||p[0]===p[1]))throw new Error('Invalid BOARD_MATCH_PAIRS');
const setups={
  chess:[[52,36],[12,28],[62,45],[11,19],[51,35],[6,21],[57,42],[28,35]].map(([from,to])=>({from,to})),
  xiangqi:[[64,67],[7,24],[82,65],[8,7],[81,82],[1,20],[56,47],[3,13]].map(([from,to])=>({from,to})),
  gomoku:[112,82,96,80,98,126,83,113].map(to=>({to})),
  go:[73,59,319,287,71,289,60,41].map(to=>({to})),
};
const setupName=['mid','late','endgame','amateur-endgame'].includes(process.env.BOARD_MATCH_SETUP)?process.env.BOARD_MATCH_SETUP:'initial';
const readFixture=name=>JSON.parse(readFileSync(new URL('../tests/fixtures/'+name,import.meta.url),'utf8').replace(/^\uFEFF/,''));
const lateGo=setupName==='late'?readFixture('go-alphago-kejie-2017-moves.json').moves.slice(0,284):setupName==='amateur-endgame'?readFixture('go-amateur-ogs-moves.json').find(record=>record.source.endsWith('/46889359')).moves.slice(0,-2):null;
for(const game of ['chess','xiangqi','gomoku','go']){
  if(process.argv[2]&&game!==process.argv[2])continue;
  if(lateGo&&game!=='go')continue;
  if(setupName==='endgame'&&!['chess','xiangqi'].includes(game))continue;
  for(const pair of pairs){
    for(const levels of [pair,pair.slice().reverse()]){
      let state=initialBoard(game);const moves=[],start=performance.now();let failure=null;
      if(setupName==='endgame')state=game==='chess'
        ?chessBoardFromFen('8/4Q3/8/8/1K6/8/8/3k4 w - - 0 1')
        :xiangqiBoardFromFen('4k4/9/9/9/9/4P4/9/9/R8/4K4 w - - 0 1');
      else if(setupName!=='initial')for(const move of lateGo??setups[game]){state=applyBoardMove(state,move);if(!state)throw new Error('Invalid setup for '+game);}
      for(let ply=0;ply<maxPlies&&!state.result&&state.phase==='play';ply++){
        const move=await requestBoardMove(state,levels[state.turn]).promise;
        const next=move&&applyBoardMove(state,move);
        if(!next){failure={level:levels[state.turn],ply,move};break;}
        moves.push(move);state=next;
      }
      if(game==='go'&&state.phase==='scoring'){
        const dead=await requestBoardMove(state,3,Infinity,'dead').promise;
        if(Array.isArray(dead)){
          state={...state,dead};state=scoreBoard(state,0,{confirm:true});state=scoreBoard(state,1,{confirm:true});
        }else failure={stage:'dead-group-adjudication'};
      }
      console.log(JSON.stringify({game,levels,setup:setupName,moves,result:state.result??(failure?'engine-failure':'unfinished'),failure,ms:Math.round(performance.now()-start)}));
    }
  }
}
