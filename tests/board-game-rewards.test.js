import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {settleBoardReward} from '../board-game-rewards.js';
import {createBoardGames} from '../board-game-system.js';
import {createShop} from '../shop.js';

const player=id=>({id,profileId:'google_'+id,name:id});
const monday=Date.parse('2026-12-21T00:00:00+07:00');
const day=86400000;
function fixture(){
  let state={wallets:{}},saved,fail=false;
  const persist=()=>{if(fail)throw Error('disk');saved=JSON.stringify(state);};
  const shop=()=>createShop({state,persist,isPrivileged:()=>false});
  const add=id=>{const p=player(id);shop().start({accountId:p.id,profileId:p.profileId});return p;};
  const settle=match=>settleBoardReward({state,shop:shop(),persist},match);
  const match=(players,{mode='human',level=0,winner=0,reason='five',endedAt=monday,game='gomoku',status='ended'}={})=>({matchId:randomUUID(),players,mode,level,endedAt,game,status,board:{result:{winner,reason}}});
  return {add,settle,match,balance:p=>state.wallets[p.profileId].balances.copper,restart:()=>{state=JSON.parse(saved);},fail:value=>{fail=value;}};
}
test('PvP win, draw, defeat; symmetric daily and weekly opponent limits; persisted duplicate settlement',()=>{
  const f=fixture(),a=f.add('a'),b=f.add('b');
  const first=f.match([a,b]);f.settle(first);f.restart();f.settle(first);
  assert.equal(f.balance(a),60);assert.equal(f.balance(b),0);
  f.settle(f.match([b,a],{winner:null,game:'chess'}));assert.equal(f.balance(a),80);assert.equal(f.balance(b),20);
  assert.deepEqual(f.settle(f.match([a,b],{game:'go'})),[]);
  for(const [offset,game] of [[1,'xiangqi'],[1,'chess'],[2,'go']])f.settle(f.match([b,a],{endedAt:monday+offset*day,game}));
  assert.equal(f.balance(b),200);assert.deepEqual(f.settle(f.match([a,b],{endedAt:monday+3*day})),[]);
  f.settle(f.match([a,b],{endedAt:monday+7*day}));assert.equal(f.balance(a),140);
});
test('daily PvP caps shared across games; AI levels and independent cap; no reward for excluded results',()=>{
  const f=fixture(),a=f.add('a'),games=['chess','xiangqi','gomoku','go'];
  for(let i=0;i<11;i++){const b=f.add('b'+i);f.settle(f.match([a,b],{game:games[i%4]}));}
  assert.equal(f.balance(a),600);
  for(const [level,winner] of [[0,0],[1,1],[2,null],[1,0],[2,0],[3,0],[2,0],[1,0],[3,0]])f.settle(f.match([a,{id:null}],{mode:'ai',level,winner,game:games[level]}));
  assert.equal(f.balance(a),740);
  for(const reason of ['engine-error','adjudication-required','cancelled','invalid'])assert.deepEqual(f.settle(f.match([a,{id:null}],{mode:'ai',level:3,reason,endedAt:monday+day})),[]);
  assert.deepEqual(f.settle(f.match([a,{id:null}],{mode:'ai',level:3,status:'active',endedAt:monday+day})),[]);
  f.settle(f.match([a,{id:null}],{mode:'ai',level:3,endedAt:monday+day}));assert.equal(f.balance(a),790);
});
test('atomic rollback and retry of both draw grants',()=>{
  const f=fixture(),a=f.add('a'),b=f.add('b'),match=f.match([a,b],{winner:null});
  f.fail(true);assert.throws(()=>f.settle(match));assert.equal(f.balance(a),0);assert.equal(f.balance(b),0);
  f.fail(false);f.settle(match);f.restart();f.settle(match);assert.equal(f.balance(a),20);assert.equal(f.balance(b),20);
});
test('authoritative match finish and rematch settle once with unique match IDs',async()=>{
  const f=fixture(),a=f.add('a'),b=f.add('b'),ids=[];
  const games=createBoardGames({now:()=>monday,settle:match=>{ids.push(match.matchId);f.settle(match);}});
  assert.ok(games.create(a,1,{game:'gomoku',mode:'human'}).ok);
  const id=games.view(a.id).match.sessionId;assert.ok(games.accept(b,id).ok);
  const action=(p,action)=>games.action(p.id,{sessionId:id,version:games.view(p.id).match.version,action});
  assert.ok((await action(b,'resign')).ok);assert.equal(f.balance(a),60);
  assert.ok((await action(a,'rematch')).ok);assert.ok((await action(b,'rematch')).ok);
  assert.ok((await action(a,'resign')).ok);assert.equal(f.balance(b),60);assert.equal(new Set(ids).size,2);
  assert.ok((await action(a,'rematch')).ok);assert.ok((await action(b,'rematch')).ok);
  assert.ok((await action(b,'resign')).ok);assert.equal(f.balance(a),60);
});
test('AI timeout uses authoritative difficulty and continues after daily reward cap',async()=>{
  const f=fixture(),a=f.add('a');let now=monday;
  const games=createBoardGames({now:()=>now,settle:f.settle,ai:()=>({promise:new Promise(()=>{}),cancel(){}})});
  assert.ok(games.create(a,1,{game:'gomoku',mode:'ai',level:2,minutes:1}).ok);
  const id=games.view(a.id).match.sessionId;
  const action=(action,extra={})=>games.action(a.id,{sessionId:id,version:games.view(a.id).match.version,action,...extra});
  for(let i=0;i<6;i++){
    assert.ok((await action('move',{move:{to:112}})).ok);
    now+=61000;games.tick();assert.equal(games.view(a.id).match.board.result.winner,0);
    assert.ok((await action('rematch')).ok);
  }
  assert.equal(f.balance(a),150);
});
