import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createShop} from '../shop.js';
import {createTempleSystem} from '../temple-system.js';
import {TEMPLE_POND,TEMPLE_PLOTS,TEMPLE_STATIONS,templeBlocked,templeNearby} from '../public/js/temple-layout.js';
import {TEMPLE_LANTERN_CONTACT} from '../public/js/temple-rules.js';
import {sampleFloatingTempleLantern,templeLanternPath,TEMPLE_POND_LILIES} from '../public/js/temple-lantern.js';
import {templeCushionStyles} from '../public/js/temple-cushion-skins.js';

const item='temple_lotus_lantern',owner={profileId:'profile-owner'},visitor={profileId:'profile-visitor'};
const jade='temple_jade_lotus_cushion',blue='temple_blue_cloud_cushion';
function setup(){
  const state={wallets:{[owner.profileId]:{coins:20,balances:{copper:200,silver:200}},[visitor.profileId]:{coins:20}}};
  let now=5000,failed=false,saved;
  const persist=()=>{if(failed)throw Error('disk error');saved=structuredClone(state);};
  const shop=createShop({state,persist,isPrivileged:()=>false});
  const a={id:'a',rotation:0,...TEMPLE_STATIONS.lotus},b={id:'b',rotation:0,...TEMPLE_STATIONS['lotus-2']};
  const room={players:new Map([[a.id,a],[b.id,b]])},messages=[];
  const options={room,clock:()=>now,filter:text=>text.replace('bad','•••'),lanternLifetime:8000,
    notify:(id,event)=>messages.push({id,event}),emit:()=>{},shop,storage:state,persist,accountFor:()=>owner};
  const temple=createTempleSystem(options);
  return {shop,state,temple,options,messages,a,b,saved:()=>saved,fail:value=>{failed=value;},
    tick(ms){now+=ms;temple.tick(now,()=>{});},now:()=>now};
}

test('floating lantern consumes only at contact, protects private wishes and survives a restart until expiry',()=>{
  const s=setup(),{shop,temple,a,state}=s,command={id:'lotus',wish:'Bình an bad'};
  assert.equal(temple.begin(a,command).error,'TEMPLE_NO_LANTERN');
  assert.equal(shop.purchaseTemple(owner,item,'part18-lantern-purchase').ok,true);
  assert.equal(shop.purchaseTemple(owner,item,'part18-lantern-purchase').ok,true);
  assert.equal(temple.lanternStock(a,'lotus').quantity,1);
  assert.equal(temple.begin(a,{...command,wish:' \n'}).error,'TEMPLE_WISH');
  assert.equal(temple.begin(a,command).ok,true);
  s.tick(500+TEMPLE_LANTERN_CONTACT-1);temple.cancel(a);s.tick(900);
  assert.equal(shop.offeringQuantity(owner,item),1);
  assert.equal(temple.snapshot().lanterns.length,0);
  assert.equal(temple.begin(a,command).ok,true);
  s.tick(500+TEMPLE_LANTERN_CONTACT);
  assert.equal(shop.offeringQuantity(owner,item),0);
  const [lamp]=temple.snapshot().lanterns;
  assert.deepEqual(Object.keys(lamp).sort(),['at','characterName','expiresAt','id','launch','releasedAt','station']);
  assert.equal(lamp.expiresAt-lamp.at,8000);
  assert.equal(state.templeLanterns[0].wish,'Bình an •••');
  assert.equal(state.templeLanterns[0].ownerProfileId,owner.profileId);
  assert.deepEqual(createTempleSystem({...s.options,storage:s.saved()}).snapshot().lanterns,[lamp]);
  temple.cancel(a);s.tick(900);
  assert.equal(s.messages.at(-1).event.wish,'Bình an •••');
  assert.equal(temple.snapshot().lanterns.length,1);
  s.tick(8000);
  assert.deepEqual(temple.snapshot().lanterns,[]);assert.deepEqual(s.saved().templeLanterns,[]);
  assert.equal(s.saved().wallets[owner.profileId].transactions.find(tx=>tx.id===lamp.id).wish,'Bình an •••');
});

test('simultaneous releases cannot spend the same lantern and failed persistence keeps both stock and pond consistent',()=>{
  const s=setup(),{shop,temple,a,b}=s;
  shop.purchaseTemple(owner,item,'part18-lantern-stock');
  assert.equal(temple.begin(a,{id:'lotus',wish:'An'}).ok,true);
  s.fail(true);s.tick(500+TEMPLE_LANTERN_CONTACT);
  assert.equal(shop.offeringQuantity(owner,item),1);assert.equal(temple.snapshot().lanterns.length,0);
  s.fail(false);s.tick(1100);
  assert.equal(s.messages.at(-1).event.error,'PERSISTENCE_FAILED');
  assert.equal(temple.begin(a,{id:'lotus',wish:'An'}).ok,true);
  assert.equal(temple.begin(b,{id:'lotus-2',wish:'Lạc'}).ok,true);
  s.tick(4200);
  assert.equal(shop.offeringQuantity(owner,item),0);
  assert.equal(temple.snapshot().lanterns.length,1);
  assert.equal(s.messages.at(-1).event.error,'TEMPLE_NO_LANTERN');
});

test('each release stands on dry ground and drifts inside the pond clear of water plants',()=>{
  for(const [station,point] of Object.entries(TEMPLE_STATIONS).filter(([,spot])=>spot.kind==='lotus')){
    assert.equal(templeBlocked(point.x,point.z),false);assert.equal(templeNearby(point,{}),station);
    assert.ok(Math.hypot(point.x-TEMPLE_POND.x,point.z)>TEMPLE_POND.radius);
    const record={station,at:1000,expiresAt:60_000},path=templeLanternPath(station);
    assert.ok(Math.hypot(path.launch.x-path.end.x,path.launch.z-path.end.z)>.24,station);
    for(let time=record.at;time<record.expiresAt;time+=210){
      const lamp=sampleFloatingTempleLantern(record,time);
      assert.ok(Math.hypot(lamp.x-TEMPLE_POND.x,lamp.z)+.30<TEMPLE_POND.radius-.65);
      assert.ok(TEMPLE_POND_LILIES.every(leaf=>Math.hypot(lamp.x-leaf.x,lamp.z-leaf.z)>leaf.size+.31),station);
    }
    assert.equal(sampleFloatingTempleLantern(record,record.expiresAt),null);
  }
});

test('player reservations override cushion cosmetics while NPC reservations retain the observer appearance',()=>{
  const appearance=id=>({a:{templeCushion:jade},b:{templeCushion:blue},c:{}}[id]);
  const active=templeCushionStyles({pad1:'a',pad2:'temple-npc-2',pad3:'c',pad4:'a'},
    [{padId:'pad4',playerId:'b'},{padId:'pad5',playerId:'b'}],appearance);
  assert.deepEqual(Object.fromEntries(active),{pad1:jade,pad3:null,pad4:blue,pad5:blue});
  assert.equal(active.has('pad2'),false);
  assert.equal(active.has('vacant'),false);
});

test('fruits are reconciled atomically and exchanged only once',()=>{
  const s=setup(),{shop,state}=s,plot=TEMPLE_PLOTS[0].id;
  assert.equal(shop.purchaseSeed(owner,'lotus','part19-buy-silver').ok,true);
  assert.equal(shop.purchaseSeed(owner,'peach','part19-buy-copper').ok,true);
  assert.deepEqual(shop.viewGarden(owner).balances,{copper:80,silver:160});
  assert.equal(shop.plantSeed(owner,'lotus',plot,s.now()).ok,true);
  assert.deepEqual(shop.reconcileHarvest(s.now()+86_399_999),[]);
  s.fail(true);assert.equal(shop.reconcileHarvest(s.now()+86_400_000),null);assert.ok(state.templePlants[plot]);
  s.fail(false);assert.equal(shop.reconcileHarvest(s.now()+86_400_000)[0].amount,50);
  const restored=createShop({state:s.saved(),persist:()=>{},isPrivileged:()=>false});
  assert.deepEqual(restored.reconcileHarvest(s.now()+86_400_001),[]);
  assert.equal(restored.exchangeFruit(visitor,'lotus',1,'part19-wrong-owner').error,'TEMPLE_NO_FRUIT');
  assert.equal(restored.exchangeFruit(owner,'lotus',30,'part19-exchange').ok,true);
  assert.equal(restored.exchangeFruit(owner,'lotus',30,'part19-exchange').alreadyExchanged,true);
  assert.deepEqual(restored.viewGarden(owner).balances,{copper:80,silver:190});
  assert.equal(restored.viewGarden(owner).fruits[0].quantity,20);
});
