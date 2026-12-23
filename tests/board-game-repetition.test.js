import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {initialBoard,applyBoardMove,chessBoardFromFen,chessDrawClaim,timeoutBoardWinner,xiangqiBoardFromFen,xiangqiCycleAssessment} from '../board-game-rules.js';
import {createBoardGames} from '../board-game-system.js';
import {chessMatePossible} from '../board-game-chess-adjudicator.js';

const chessMove=(from,to,promotion)=>({from:'abcdefgh'.indexOf(from[0])+(8-Number(from[1]))*8,to:'abcdefgh'.indexOf(to[0])+(8-Number(to[1]))*8,...(promotion?{promotion}:{})});
const xqIndex=s=>'abcdefghi'.indexOf(s[0])+(9-Number(s[1]))*9;
const xqMove=s=>({from:xqIndex(s.slice(0,2)),to:xqIndex(s.slice(2))});

test('FIDE threefold claim, intended move and automatic fivefold draw',()=>{
  let state=initialBoard('chess');
  const cycle=[chessMove('g1','f3'),chessMove('g8','f6'),chessMove('f3','g1'),chessMove('f6','g8')];
  for(let i=0;i<16;i++){
    if(i===7){assert.equal(chessDrawClaim(state,cycle[3]).valid,true);assert.equal(chessDrawClaim(state).valid,false);}
    state=applyBoardMove(state,cycle[i%4]);
    if(i===7){assert.equal(state.claimDraw,true);assert.equal(state.result,null);}
  }
  assert.equal(state.result.reason,'automatic-draw');
});

test('FIDE fifty/seventy-five move rules and checkmate precedence',()=>{
  let state=chessBoardFromFen('7k/8/8/8/8/8/R7/K7 w - - 99 50');
  const move=chessMove('a2','b2');
  assert.equal(chessDrawClaim(state,move).valid,true);
  state=applyBoardMove(state,move);assert.equal(state.claimDraw,true);assert.equal(state.result,null);
  state=chessBoardFromFen('7k/8/8/8/8/8/R7/K7 w - - 149 75');
  assert.equal(applyBoardMove(state,move).result.reason,'automatic-draw');
  state=chessBoardFromFen('7k/5Q2/6K1/8/8/8/8/8 w - - 149 75');
  assert.equal(applyBoardMove(state,chessMove('f7','g7')).result.reason,'checkmate');
});

test('FIDE invalid intended claim commits the move and credits opponent two minutes',async()=>{
  const games=createBoardGames({now:()=>1000});
  assert.ok(games.create({id:'a',name:'A'},1,{game:'chess',mode:'human',minutes:3}).ok);
  const sessionId=games.view('a').match.sessionId;
  assert.ok(games.accept({id:'b',name:'B'},sessionId).ok);
  const move=chessMove('e2','e4');
  const result=await games.action('a',{sessionId,version:games.view('a').match.version,action:'claim',move});
  assert.equal(result.error,'INVALID_DRAW_CLAIM');
  const match=games.view('b').match;
  assert.equal(match.clocks[1],300000);assert.equal(match.board.board[move.to],'0p');assert.equal(match.board.turn,1);
});

test('FIDE agreement requires both players to have moved; offer survives offering side move',async()=>{
  const games=createBoardGames({now:()=>1000});
  games.create({id:'a',name:'A'},1,{game:'chess',mode:'human',minutes:3});
  const sessionId=games.view('a').match.sessionId;
  games.accept({id:'b',name:'B'},sessionId);
  const action=(id,action,move)=>games.action(id,{sessionId,version:games.view(id).match.version,action,move});
  assert.equal((await action('a','draw')).error,'DRAW_TOO_EARLY');
  assert.ok((await action('a','move',chessMove('e2','e4'))).ok);
  assert.equal((await action('b','draw')).error,'DRAW_TOO_EARLY');
  assert.ok((await action('b','move',chessMove('e7','e5'))).ok);
  assert.ok((await action('a','draw')).ok);
  assert.ok((await action('a','move',chessMove('g1','f3'))).ok);
  assert.equal(games.view('b').match.drawOffer,0);
  assert.ok((await action('b','draw')).ok);
  assert.deepEqual(games.view('b').match.board.result,{winner:null,reason:'draw'});
});

test('WXF published repetition classification corpus (173 positions)',()=>{
  const {cases}=JSON.parse(readFileSync(new URL('./fixtures/wxf-repetition-positions.json',import.meta.url),'utf8').replace(/^\uFEFF/,''));
  assert.equal(cases.length,173);
  const mismatches=[];
  for(const [i,fixture] of cases.entries()){
    let state=xiangqiBoardFromFen(fixture.fen);
    for(const move of fixture.moves){
      state=applyBoardMove({...state,result:null},xqMove(move));
      assert.ok(state,`case ${i+1}: ${move}`);
    }
    const assessment=xiangqiCycleAssessment(state);
    const outcome=!assessment?'Undecided':assessment.responsible===null?'Draw':assessment.responsible===state.turn?'Loss':'Win';
    if(outcome!==fixture.outcome)mismatches.push({case:i+1,outcome,expected:fixture.outcome});
  }
  assert.deepEqual(mismatches,[]);
});

test('WXF no attacking pieces and natural-move count',()=>{
  let state=xiangqiBoardFromFen('4k4/9/9/9/9/9/9/9/4A4/4K4 w - - 0 1');
  assert.equal(applyBoardMove(state,xqMove('e0d0')).result.reason,'dead-position');
  state=xiangqiBoardFromFen('4k4/9/9/9/9/4P4/9/9/R8/4K4 w - - 0 1');
  assert.equal(applyBoardMove({...state,naturalCount:99},xqMove('a1b1')).result.reason,'natural-draw');
});

test('WXF perpetual check warns then awards opponent the win',()=>{
  let state=xiangqiBoardFromFen('c2a1k3/2c1a2R1/b6P1/8p/9/9/9/9/4K4/9 w - - 0 1');
  const cycle=['h8h9','f9f8','h9h8','f8f9'];
  for(let i=0;i<12;i++){
    state=applyBoardMove(state,xqMove(cycle[i%4]));
    assert.ok(state);
    if(i===7){assert.equal(state.repetitionWarning.responsible,0);assert.equal(state.result,null);}
  }
  assert.equal(state.result.winner,1);assert.equal(state.result.reason,'repetition');
});

test('WXF live perpetual chase differs from permissible repetition',()=>{
  const cases=[
    {fen:'2ba1k3/4a4/b8/7R1/9/9/1r2p4/9/4A4/2B1KAB1c w',cycle:['h6i6','i0h0','i6h6','h0i0'],responsible:0,winner:1},
    {fen:'3ak1b2/4a4/4b4/r3C2R1/p8/9/P8/4p4/4p4/5K3 w',cycle:['h6g6','g9i7','g6h6','i7g9'],responsible:null,winner:null},
  ];
  for(const fixture of cases){
    let state=xiangqiBoardFromFen(fixture.fen);
    for(let i=0;i<12;i++){
      state=applyBoardMove(state,xqMove(fixture.cycle[i%4]));assert.ok(state);
      if(i===7)assert.equal(state.repetitionWarning.responsible,fixture.responsible);
    }
    assert.equal(state.result.winner,fixture.winner);assert.equal(state.result.reason,'repetition');
  }
});

test('FIDE time expiration with insufficient mating material',()=>{
  const state=chessBoardFromFen('7k/8/8/8/8/8/R7/K7 w - - 0 1');
  assert.equal(timeoutBoardWinner(state,0),null);assert.equal(timeoutBoardWinner(state,1),0);
});

test('FIDE dead positions and asymmetric helpmate possibility, including blocked pawns',()=>{
  const rows=readFileSync(new URL('./fixtures/fide-helpmate-positions.txt',import.meta.url),'utf8').replace(/^\uFEFF/,'').trim().split(/\r?\n/);
  assert.equal(rows.length,25);
  for(const row of rows){
    const [classification,...parts]=row.split(' ');
    const fen=parts.join(' ')+' 0 1';
    for(const side of [0,1]){
      const expected=classification[side]!=='-';
      assert.equal(chessMatePossible(fen,side,true),expected,`${classification} side ${side}: ${fen}`);
    }
  }
  const locked=chessBoardFromFen('2b1k3/8/8/1p1p1p1p/1P1P1P1P/8/8/2B1K3 w - - 0 1');
  assert.equal(locked.result.reason,'dead-position');
  const asymmetric=chessBoardFromFen('Bb1k1b2/bKp1p1p1/1pP1P1P1/pP6/6P1/P7/8/8 w - - 0 1');
  assert.equal(timeoutBoardWinner(asymmetric,0),null);
  assert.equal(timeoutBoardWinner(asymmetric,1),0);
});

test('FIDE timeout adjudication freezes clocks without blocking other tables',async()=>{
  let now=1000;
  const games=createBoardGames({now:()=>now});
  for(const [id,tableId,game] of [['a',1,'chess'],['c',2,'gomoku']]){
    assert.ok(games.create({id,name:id},tableId,{game,mode:'human',minutes:3}).ok);
    assert.ok(games.accept({id:id==='a'?'b':'d',name:'Opponent'},games.view(id).match.sessionId).ok);
  }
  games.current('a').session.board=chessBoardFromFen('Bb1k1b2/bKp1p1p1/1pP1P1P1/pP6/6P1/P7/8/8 w - - 0 1');
  games.current('a').session.clocks[0]=5;
  now+=10;games.tick();
  assert.equal(games.view('a').match.status,'adjudicating');
  assert.equal(games.view('a').match.clocks[0],0);
  const c=games.view('c').match;
  assert.ok((await games.action('c',{sessionId:c.sessionId,version:c.version,action:'move',move:{to:112}})).ok);
  for(let i=0;i<100&&games.view('a').match.status!=='ended';i++)await new Promise(resolve=>setTimeout(resolve,50));
  const result=games.view('a').match.board.result;
  assert.deepEqual(result,{winner:null,reason:'timeout'});
});
