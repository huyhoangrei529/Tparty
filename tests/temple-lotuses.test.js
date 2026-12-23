import test from 'node:test';
import assert from 'node:assert/strict';
import {createTempleLotuses,lotusSpawnLocations} from '../temple-lotuses.js';
import {TEMPLE_PLOTS,TEMPLE_WALLS,templeBlocked,templeGround,templeGardenDisplayPlants} from '../public/js/temple-layout.js';
import {nearbyTempleLotus} from '../public/js/temple-lotus-layout.js';
import {createShop} from '../shop.js';
const base=Date.parse('2026-12-22T00:00:00+07:00'),minute=60000,hour=60*minute;
function fixture(){
  let state={wallets:{}},saved,fail=false,now=base,sequence=0;
  const account={accountId:'a',profileId:'google_a'},other={accountId:'b',profileId:'google_b'};
  const locations=Array.from({length:40},(_,i)=>({x:i%8*22,z:Math.floor(i/8)*22,y:0}));
  const persist=()=>{if(fail)throw Error('disk');saved=JSON.stringify(state);};
  const shop=()=>createShop({state,persist,isPrivileged:()=>false});
  for(const a of [account,other])shop().start(a);
  const random=(min,max)=>min===10||min===2?min+(sequence++%(max-min)):max-1;
  const make=()=>createTempleLotuses({state,shop:shop(),persist,clock:()=>now,random,locations,goldInterval:[minute,2*minute]});
  let lotuses=make();
  const collect=(flower,a=account,extra={})=>lotuses.collect(a,{accountId:a.accountId,templeEntered:true,x:flower.x,z:flower.z,...extra},flower.id);
  return {account,other,collect,advance:t=>{now=t;lotuses.tick();},flowers:()=>lotuses.snapshot(),balance:(a=account)=>state.wallets[a.profileId].balances,
    restart:()=>{state=JSON.parse(saved);lotuses=make();lotuses.tick();},fail:v=>{fail=v;},next:()=>state.templeCollectibleLotuses.nextGoldAt,ledger:()=>state.boardRewards};
}
test('all 130 planting plots traversable, perimeter plants yield to player plants, walls remain solid',()=>{
  assert.equal(TEMPLE_PLOTS.length,130);
  assert.ok(TEMPLE_PLOTS.every(p=>!templeBlocked(p.x,p.z,.31)));
  assert.ok(TEMPLE_WALLS.every(p=>templeBlocked(p.x,p.z,.31)));
  const defaults=templeGardenDisplayPlants([]);assert.equal(defaults.length,12);
  const original={plotId:defaults[0].plotId,seedId:'lotus',plantedAt:base};
  const combined=templeGardenDisplayPlants([original]);assert.equal(combined.length,12);assert.equal(combined.filter(p=>p.plotId===original.plotId).length,1);assert.equal(combined[0],original);
});
test('real temple spawn points are spread and on accessible ground',()=>{
  const points=lotusSpawnLocations();assert.ok(points.length>1000);
  assert.ok(points.every(p=>!templeBlocked(p.x,p.z,.45)&&templeGround(p.x,p.z)===0));
  assert.ok(points.some(p=>p.z>50)&&points.some(p=>p.z<-50)&&points.some(p=>p.x<-90)&&points.some(p=>p.x>40));
});
test('gold randomized interval, cap, repeated collections with independent rewards and restart persistence',()=>{
  const f=fixture();f.advance(base);assert.equal(f.flowers().length,0);assert.equal(f.next(),base+2*minute);
  f.advance(f.next());const first=f.flowers();assert.equal(first.length,10);
  f.advance(f.next());assert.equal(f.flowers().length,10);
  const rewards=first.map(flower=>f.collect(flower).amount);assert.equal(new Set(rewards).size,10);assert.ok(rewards.every(n=>n>=10&&n<=30));
  assert.equal(f.balance().copper,rewards.reduce((a,b)=>a+b,0));assert.equal(f.flowers().length,0);
  f.restart();assert.equal(f.flowers().length,0);assert.equal(f.collect(first[0]).ok,false);
  f.advance(f.next());assert.equal(f.flowers().length,10);
  f.collect(f.flowers()[0]);f.advance(f.next());assert.equal(f.flowers().length,10);
  assert.equal(f.ledger(),undefined);
});
test('five Vietnam-time red events: no replacements, expiration, late join and server restart',()=>{
  const f=fixture();f.advance(base);
  for(const h of [3,9,15,18,21]){
    const start=base+h*hour;f.advance(start-1);assert.equal(f.flowers().filter(x=>x.type==='red').length,0);
    f.advance(start);const flowers=f.flowers().filter(x=>x.type==='red');assert.equal(flowers.length,5);assert.ok(flowers.every(x=>x.expiresAt===start+15*minute));
    const first=f.collect(flowers[0]);assert.ok(first.ok&&first.amount>=2&&first.amount<=8);f.restart();assert.equal(f.flowers().filter(x=>x.type==='red').length,4);
    for(const flower of flowers.slice(1))assert.ok(f.collect(flower).ok);
    f.advance(start+5*minute);f.restart();assert.equal(f.flowers().filter(x=>x.type==='red').length,0);
    assert.equal(f.collect(flowers[0],f.other).ok,false);
  }
  f.advance(base+24*hour+3*hour);const left=f.flowers().filter(x=>x.type==='red');assert.equal(left.length,5);
  f.advance(base+27*hour+15*minute);assert.equal(f.flowers().filter(x=>x.type==='red').length,0);assert.equal(f.collect(left[0]).ok,false);
  assert.ok(f.balance().silver>=50&&f.balance().silver<=200);assert.equal(f.ledger(),undefined);
});
test('distance, auth, duplicate, atomic failure rollback, proximity helper',()=>{
  const f=fixture();f.advance(base+3*hour);const flower=f.flowers()[0];
  assert.equal(f.collect(flower,f.account,{x:flower.x+20}).error,'LOTUS_DISTANCE');assert.equal(f.collect(flower,f.account,{accountId:'wrong'}).ok,false);
  assert.equal(nearbyTempleLotus(f.flowers(),flower,base+3*hour).id,flower.id);
  f.fail(true);assert.throws(()=>f.collect(flower));assert.equal(f.balance().silver,0);assert.ok(f.flowers().some(p=>p.id===flower.id));
  f.fail(false);assert.ok(f.collect(flower).ok);assert.equal(f.collect(flower,f.other).ok,false);assert.equal(f.balance(f.other).silver,0);f.restart();assert.equal(f.collect(flower).ok,false);
});

test('lotus spawn interval and quantity use both bounds and preserve occupied capacity',()=>{
  let state={wallets:{}},now=base,upper=false;
  const locations=Array.from({length:20},(_,i)=>({x:i*20,z:0,y:0}));
  const system=createTempleLotuses({state,shop:null,persist:()=>{},clock:()=>now,locations,goldInterval:[1000,3000],random:(min,max)=>upper?max-1:min});
  system.tick();assert.equal(state.templeCollectibleLotuses.nextGoldAt,base+1000);
  now+=1000;system.tick();assert.equal(system.snapshot().length,1);
  upper=true;now+=1000;system.tick();assert.equal(system.snapshot().length,10);assert.equal(state.templeCollectibleLotuses.nextGoldAt,now+3000);
});
import * as T from 'three';
import {buildTempleLotusView} from '../public/js/temple-lotus-view.js';
test('shared lotus model uses four batches, identical geometry, distinct palette, removal and expiry',()=>{
  const root=new T.Group(),view=buildTempleLotusView(root);
  const gold={id:'g',type:'gold',x:0,z:0,y:0,expiresAt:null},red={id:'r',type:'red',x:2,z:0,y:0,expiresAt:base+minute};
  view.sync([gold,red],base);assert.equal(root.children.length,4);
  assert.deepEqual(root.children.map(m=>m.count),[7,1,7,1]);assert.ok(root.children.every(m=>m.geometry===root.children[0].geometry));
  assert.notEqual(root.children[0].material.color.getHex(),root.children[2].material.color.getHex());
  view.update(base+minute);assert.deepEqual(root.children.map(m=>m.count),[7,1,0,0]);
  view.sync([],base+minute);assert.deepEqual(root.children.map(m=>m.count),[0,0,0,0]);view.dispose();assert.equal(root.children.length,0);
});
