import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createTempleSystem} from '../temple-system.js';
import {createShop} from '../shop.js';
import {TEMPLE_POND,TEMPLE_STATIONS,TEMPLE_SHEDDING_TREES,TEMPLE_PLOTS,templeBlocked,templeLeaves} from '../public/js/temple-layout.js';
import {DEFAULT_TEMPLE_LANTERN_LIFETIME,TEMPLE_LANTERN_CONTACT} from '../public/js/temple-rules.js';
import {sampleFloatingTempleLantern} from '../public/js/temple-lantern.js';

const owner={profileId:'owner'};
function fixture(){
  let now=100_000,saved;
  const storage={wallets:{owner:{balances:{copper:1000,silver:1000}}}};
  const persist=()=>{saved=structuredClone(storage);};
  const shop=createShop({state:storage,persist,isPrivileged:()=>false});
  const player={id:'player',x:TEMPLE_POND.x,z:TEMPLE_POND.radius+.65,rotation:0};
  const room={players:new Map([[player.id,player]])};
  const options={room,storage,shop,persist,clock:()=>now,emit:()=>{},notify:()=>{},filter:text=>text,accountFor:()=>owner};
  const temple=createTempleSystem(options);
  return {temple,shop,storage,player,options,now:()=>now,saved:()=>saved,tick(ms){now+=ms;temple.tick(now,()=>{});}};
}

test('pond release approaches the nearest edge point, starts at hand contact, drifts for a full persistent day',()=>{
  const f=fixture(),{temple,player,shop}=f;
  assert.ok(shop.purchaseTemple(owner,'temple_lotus_lantern','new-lantern-24h').ok);
  assert.ok(temple.begin(player,{id:'pond-lotus',wish:'Binh an'}).ok);
  const action=temple.snapshot().actions[0];
  assert.ok(Math.hypot(action.target.x-player.x,action.target.z-player.z)<.3);
  assert.ok(action.route?.length);
  f.tick(500+TEMPLE_LANTERN_CONTACT);
  const record=temple.snapshot().lanterns[0];
  assert.equal(record.expiresAt-record.at,DEFAULT_TEMPLE_LANTERN_LIFETIME);
  assert.equal(DEFAULT_TEMPLE_LANTERN_LIFETIME,86_400_000);
  const start=sampleFloatingTempleLantern(record,record.at);
  assert.ok(Math.hypot(start.x-record.launch.x,start.z-record.launch.z)<1e-6);
  const restored=createTempleSystem({...f.options,storage:f.saved()});
  assert.deepEqual(restored.snapshot().lanterns,[record]);
  for(let dt=0;dt<86_400_000;dt+=123_456){
    const point=sampleFloatingTempleLantern(record,record.at+dt);
    assert.ok(point&&Math.hypot(point.x-TEMPLE_POND.x,point.z-TEMPLE_POND.z)<TEMPLE_POND.radius-.25);
  }
  assert.notDeepEqual(sampleFloatingTempleLantern(record,record.at+60_000),start);
  assert.equal(sampleFloatingTempleLantern(record,record.expiresAt),null);
  f.tick(86_400_000);assert.deepEqual(temple.snapshot().lanterns,[]);
});

test('each static tree has accessible debris and planted flowering trees generate matching petals',()=>{
  for(const tree of TEMPLE_SHEDDING_TREES){
    const leaves=templeLeaves(tree);assert.ok(leaves.length>0,tree.id);
    for(const leaf of leaves){assert.ok(!templeBlocked(leaf.x,leaf.z,.11),tree.id);assert.ok(Math.hypot(leaf.x-tree.x,leaf.z-tree.z)<=(tree.leafRadius??7));}
  }
  const f=fixture(),plot=TEMPLE_PLOTS[0],id='sweep-plant-'+plot.id;
  assert.equal(f.temple.snapshot().sweeps[id],undefined);
  assert.ok(f.shop.purchaseSeed(owner,'peach','new-flowering-seed').ok);
  assert.ok(f.shop.plantSeed(owner,'peach',plot.id,f.now()).ok);
  const state=f.temple.snapshot().sweeps[id];assert.ok(state);
  assert.equal(state.tree.petalColor,'#dc729b');assert.ok(state.leaves.some(leaf=>leaf.petal));
  assert.ok(state.leaves.every(leaf=>leaf.fallAt>f.now()));
  f.tick(86_400_000);assert.equal(f.temple.snapshot().sweeps[id],undefined);
});
