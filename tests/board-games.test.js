import test from 'node:test';
import assert from 'node:assert/strict';
import {initialBoard,applyBoardMove,legalBoardMoves,scoreBoard} from '../board-game-rules.js';
import {createBoardGames} from '../board-game-system.js';
import {BOARD_TABLES,nearbyBoardTable} from '../public/js/board-game-layout.js';
import {templeBlocked,templeGround} from '../public/js/temple-layout.js';
import {requestBoardMove} from '../board-game-ai.js';
test('six distinct tables on Guanyin side with four stone seats and accessible approaches',()=>{
  assert.equal(BOARD_TABLES.length,6);
  for(const t of BOARD_TABLES){
    assert.ok(t.z>40);assert.equal(t.seats.length,4);assert.equal(templeGround(t.x,t.z),0);
    assert.ok(templeBlocked(t.x,t.z));assert.ok(!templeBlocked(t.x,t.z-2.95));assert.equal(nearbyBoardTable({x:t.x,z:t.z-2.95}).id,t.id);
  }
});
test('chess legal moves, en passant, castling and mate',()=>{
  let s=initialBoard('chess');assert.equal(legalBoardMoves(s).length,20);
  assert.equal(applyBoardMove(s,{from:52,to:28}),null);
  for(const [from,to] of [[52,36],[8,16],[36,28],[11,27],[28,19]])s=applyBoardMove(s,{from,to});
  assert.ok(s);assert.equal(s.board[27],null);assert.equal(s.board[19],'0p');
  s=initialBoard('chess');for(const [from,to] of [[53,45],[12,28],[54,38],[3,39]])s=applyBoardMove(s,{from,to});
  assert.equal(s.result.reason,'checkmate');assert.equal(s.result.winner,1);
  s=initialBoard('chess');for(const [from,to] of [[52,36],[12,28],[62,45],[1,18],[61,34],[6,21],[60,62]])s=applyBoardMove(s,{from,to});
  assert.equal(s.board[62],'0k');assert.equal(s.board[61],'0r');
});
test('xiangqi correct start, horse leg, cannon screen and flying general',()=>{
  let s=initialBoard('xiangqi');assert.equal(s.board.filter(Boolean).length,32);assert.equal(legalBoardMoves(s).length,44);
  const blocked=s.board.slice();blocked[73]='0s';assert.equal(applyBoardMove({...s,board:blocked},{from:82,to:63}),null);
  assert.ok(applyBoardMove(s,{from:64,to:1})); // cannon captures through one intervening cannon
  const b=Array(90).fill(null);b[4]='1k';b[85]='0k';b[49]='0r';s={...s,board:b};
  assert.equal(applyBoardMove(s,{from:49,to:48}),null);
});
test('freestyle Gomoku wins with five and occupied point is rejected',()=>{
  let s=initialBoard('gomoku');
  for(let i=0;i<4;i++){s=applyBoardMove(s,{to:105+i});assert.equal(applyBoardMove(s,{to:105+i}),null);s=applyBoardMove(s,{to:i});}
  s=applyBoardMove(s,{to:109});assert.equal(s.result.winner,0);assert.equal(s.result.line.length,5);
});
test('Go captures, suicide restriction, passes and area score confirmation',()=>{
  let s=initialBoard('go');
  for(const to of [1,20,19,100,21,101,39])s=applyBoardMove(s,{to});
  assert.equal(s.board[20],null);assert.equal(s.captures[0],1);assert.equal(applyBoardMove(s,{to:20}),null);
  s=applyBoardMove(s,{pass:true});s=applyBoardMove(s,{pass:true});assert.equal(s.phase,'scoring');
  s=scoreBoard(s,0,{confirm:true});assert.equal(s.result,null);s=scoreBoard(s,1,{confirm:true});assert.equal(s.result.reason,'score');
});
test('table reservations, atomic acceptance, private hints, clocks, spectators and rematch',async()=>{
  let now=1000;const seats=new Map(),games=createBoardGames({now:()=>now,seat:(id,t,i)=>seats.set(id,[t,i]),unseat:id=>seats.delete(id),ai:()=>({promise:Promise.resolve({to:112}),cancel(){}})});
  const p=id=>({id,name:id});
  for(let i=1;i<=6;i++)assert.ok(games.create(p('a'+i),i,{game:'gomoku',mode:'human',minutes:3}).ok);
  assert.equal(games.create(p('duplicate'),1,{game:'go',mode:'human'}).ok,false);
  const id=games.view('a1').match.sessionId;
  assert.ok(games.accept(p('b'),id).ok);assert.equal(games.accept(p('c'),id).ok,false);
  assert.ok(games.watch(p('spectator'),1).ok);
  const action=(who,action,extra={})=>games.action(who,{sessionId:id,version:games.view(who).match.version,action,...extra});
  assert.equal((await action('spectator','move',{move:{to:1}})).ok,false);
  assert.equal((await action('b','move',{move:{to:1}})).ok,false);
  assert.ok((await action('a1','hint')).ok);assert.equal(games.view('b').match.usedHint,false);
  assert.equal((await action('a1','hint')).ok,false);
  now+=1000;assert.ok((await action('a1','move',{move:{to:112}})).ok);assert.equal(games.view('b').match.clocks[0],179000);
  assert.equal(games.view('spectator').match.board.board[112],'0');
  games.disconnect('b');games.reconnect('b');assert.ok(games.view('b').match);
  now+=180001;games.tick();assert.equal(games.view('a1').match.board.result.winner,0);
  assert.ok((await action('a1','rematch')).ok);assert.ok((await action('b','rematch')).ok);
  assert.equal(games.view('a1').match.usedHint,false);assert.equal(games.view('a1').match.board.board[112],null);
  assert.ok((await action('a1','leave')).ok);assert.equal(games.view('b').match.board.result.winner,1);
  assert.ok((await action('b','leave')).ok);assert.equal(games.view('spectator').match,null);
  assert.equal(games.summaries().filter(t=>t.status==='empty').length,6);
});
test('worker returns legal moves in all four games, and cancellation releases queued work',async()=>{
  for(const game of ['chess','xiangqi','gomoku','go']){
    const s=initialBoard(game);const move=await requestBoardMove(s,0).promise;assert.ok(applyBoardMove(s,move),game);
  }
  const request=requestBoardMove(initialBoard('go'),3);request.cancel();assert.equal(await request.promise,null);
});


test('Go superko rejects an immediate recapture',()=>{
  const s=initialBoard('go'),board=s.board.slice();
  // White at 20 has one liberty at 21, while the new black stone has one liberty at 20.
  for(const i of [1,19,39])board[i]='0';
  for(const i of [20,2,22,40])board[i]='1';
  const state={...s,board,history:[board.map(p=>p??'.').join(',')]};
  const captured=applyBoardMove(state,{to:21});assert.ok(captured);assert.equal(captured.board[20],null);
  assert.equal(applyBoardMove(captured,{to:20}),null);
});
test('invitation reservation is atomic and cancellation expires without recording loss',()=>{
  let time=0;const games=createBoardGames({now:()=>time});
  assert.ok(games.create({id:'host',name:'host'},1,{game:'chess',mode:'human'}).ok);
  const id=games.view('host').match.sessionId;
  assert.ok(games.reserve('first',id).ok);
  assert.equal(games.reserve('second',id).ok,false);
  assert.equal(games.accept({id:'second',name:'second'},id).ok,false);
  time+=31000;assert.ok(games.reserve('second',id).ok);
  games.leave('host');assert.equal(games.summaries()[0].status,'empty');
  assert.equal(games.accept({id:'second',name:'second'},id).ok,false);
});

test('six simultaneously active tables keep independent boards and clocks',async()=>{
  let t=100;const games=createBoardGames({now:()=>t});
  const types=['chess','xiangqi','gomoku','go','chess','gomoku'];
  const moves=[{from:52,to:36},{from:54,to:45},{to:112},{to:60},{from:51,to:35},{to:113}];
  for(let i=0;i<6;i++){
    const first={id:'p'+i,name:'P'+i},second={id:'q'+i,name:'Q'+i};
    assert.ok(games.create(first,i+1,{mode:'human',game:types[i],minutes:i+1}).ok);
    assert.ok(games.accept(second,games.view(first.id).match.sessionId).ok);
  }
  t+=50;
  for(let i=0;i<6;i++){
    const m=games.view('p'+i).match;
    assert.ok((await games.action('p'+i,{sessionId:m.sessionId,version:m.version,action:'move',move:moves[i]})).ok);
  }
  for(let i=0;i<6;i++){
    const m=games.view('q'+i).match;assert.equal(m.board.last.to,moves[i].to);
    assert.equal(m.clocks[0],(i+1)*60000-50);assert.equal(m.clocks[1],(i+1)*60000);
  }
  assert.equal(games.summaries().filter(x=>x.status==='active').length,6);
});
