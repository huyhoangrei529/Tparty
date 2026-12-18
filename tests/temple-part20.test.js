import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createShop} from '../shop.js';
import {createTempleSystem} from '../temple-system.js';
import {TEMPLE_ALTAR_OFFERINGS,TEMPLE_OFFERING_CARPETS,TEMPLE_ALTARS,TEMPLE_PADS,TEMPLE_OUTDOOR_PADS,TEMPLE_STATIONS,
  templeBlocked,templeIncenseSite,templeOfferingBlocked} from '../public/js/temple-layout.js';
import {TEMPLE_MERCHANDISE} from '../public/js/temple-merchandise.js';
import {createTempleRobeCloth,disposeTempleRobe,fitDisplayTempleRobe} from '../public/js/temple-robe.js';
import {ALTAR_OFFERING_CONTACT,TEMPLE_INCENSE_PLACE} from '../public/js/temple-rules.js';

const candle='temple_beeswax',flowers='temple_patriarch_flowers',incense='temple_incense';
function ceremony(){
  const makePlayer=id=>({id});
  const a=makePlayer('a'),b=makePlayer('b'),room={players:new Map([[a.id,a],[b.id,b]])};
  let now=50_000,xp=0,admin=false;
  const state={wallets:Object.fromEntries([a,b].map(({id})=>[id,{balances:{copper:300,silver:1000},ownedItems:[],
    templeMerchStock:{[candle]:10,[flowers]:10,[incense]:10}}]))};
  const accountFor=player=>({profileId:player.id});
  const shop=createShop({state,persist(){},isPrivileged:()=>admin});
  const temple=createTempleSystem({room,storage:state,shop,accountFor,clock:()=>now,emit(){},notify(){},
    stageActivity:(_account,wallet,{xp:amount})=>({wallet,xp:amount,publish(){xp+=amount;},rollback(){}})});
  const stock=(player,sku)=>shop.offeringQuantity(accountFor(player),sku);
  function start(player,id){
    Object.assign(player,TEMPLE_STATIONS[id]);
    return temple.begin(player,{id,count:3});
  }
  function tick(at){now=at;temple.tick(now,()=>{});}
  function complete(player){
    const action=temple.snapshot().actions.find(a=>a.playerId===player.id);
    const contact=action.kind==='hallIncense'?TEMPLE_INCENSE_PLACE:ALTAR_OFFERING_CONTACT[action.kind];
    tick(action.performAt+contact);tick(now+20_000);
    Object.assign(player,{x:-20,z:0});
    return action;
  }
  return {a,b,room,shop,stock,start,complete,tick,temple,state,accountFor,
    admin:()=>{admin=true;},get xp(){return xp;},get now(){return now;}};
}

test('thirteen cushion IDs follow the old products and a permanent purchase debits 1,080 Bạc once',()=>{
  const f=ceremony(),cushions=TEMPLE_MERCHANDISE.filter(item=>item.kind==='cushion');
  assert.equal(cushions.length,27);
  assert.equal(cushions[13].id,'temple_snow_pine_cushion');
  assert.deepEqual(cushions.slice(14).map(p=>p.key),['ruby','jade','clear_sky','violet_jade','pink_lotus_premium','silver',
    'imperial_gold','dark_jade','divine','white_jade','war','non_tan','dragon_scale']);
  assert.ok(cushions.slice(14).every(p=>p.price===1080&&p.currency==='silver'));
  assert.equal(TEMPLE_MERCHANDISE.filter(p=>p.kind==='robe'&&p.currency==='silver'&&p.basePrice>=980).length,13);
  assert.deepEqual([TEMPLE_PADS.length,TEMPLE_OUTDOOR_PADS.length],[160,240]);
  const account=f.accountFor(f.a),sku=cushions.at(-1).id;
  f.state.wallets[account.profileId].balances.silver=1100;
  for(let i=0;i<2;i++)assert.equal(f.shop.purchaseTemple(account,sku,'part20-cushion-purchase').ok,true);
  assert.equal(f.shop.view(account).balances.silver,20);
  assert.ok(f.shop.templeOwned(account).includes(sku));
});

test('altars expose 15 walkable anchors and only four grounded objects per secondary altar',()=>{
  const entries=Object.entries(TEMPLE_ALTAR_OFFERINGS);
  assert.equal(entries.length,15);
  assert.ok(entries.every(([,p])=>!templeBlocked(p.x,p.z)));
  for(const [i,carpet] of TEMPLE_OFFERING_CARPETS.entries()){
    assert.equal(carpet.width,TEMPLE_ALTARS.secondary[i].tiers[0].width);
    assert.equal(carpet.depth,1.24);
    const records=entries.filter(([,p])=>p.altar===i+1);
    assert.equal(records.length,4);
    for(const [id,p] of records){
      const [x,y,z]=p.place;
      assert.equal(x,carpet.front+carpet.depth/2);
      assert.equal(y,carpet.y);
      assert.ok(Math.abs(z-carpet.z)<carpet.width/2);
      const live=[{station:id,expiresAt:100}];
      assert.equal(templeOfferingBlocked(live,x,z,.31,p,99),true);
      assert.equal(templeOfferingBlocked(live,x,z,.31,p,100),false);
      assert.equal(templeOfferingBlocked(live,p.x,p.z,.31,{x,z},99),false);
    }
  }
});

test('every robe has finite cloth and fitted panel geometry with exactly one accessory set on premium items',()=>{
  for(const item of TEMPLE_MERCHANDISE.filter(p=>p.kind==='robe')){
    const cloth=createTempleRobeCloth(null,item);
    fitDisplayTempleRobe(cloth);
    try{
      const counts={halo:0,silk:0,panels:0};
      cloth.traverse(part=>{
        const name=part.name.replace('temple-robe-','');
        if(Object.hasOwn(counts,name))counts[name]++;
        if(part.isMesh)assert.ok(part.geometry.attributes.position.array.every(Number.isFinite),item.id);
        assert.equal(part.castShadow,false,item.id);
      });
      const premium=item.currency==='silver'&&item.price>=980?1:0;
      assert.deepEqual(counts,{halo:premium,silk:premium,panels:1},item.id);
    }finally{disposeTempleRobe(cloth);}
  }
});

test('shared reservations prioritize lower candles, replace two middle candles and charge only on contact',()=>{
  const f=ceremony(),{a,b,temple}=f;
  assert.equal(f.start(a,'candle-0-0').ok,true);
  assert.equal(f.start(b,'candle-0-1').ok,true);
  assert.deepEqual(Object.keys(temple.snapshot().stations),['candle-0-0','candle-0-1']);
  assert.equal(temple.cancel(b).ok,true);
  Object.assign(b,{x:-20,z:0});
  assert.equal(f.stock(a,candle),10);
  assert.equal(f.stock(b,candle),10);
  assert.equal(f.xp,0);
  f.complete(a);
  for(let i=1;i<4;i++){
    assert.equal(f.start(a,'candle-0-0').ok,true);
    const action=f.complete(a);
    assert.equal(action.id,'candle-0-'+i);
  }
  assert.equal(f.stock(a,candle),6);assert.equal(f.xp,20);
  f.admin();
  assert.equal(f.start(a,'candle-0-0').error,'TEMPLE_CANDLE_FULL');
  const live=temple.snapshot().offerings;
  assert.deepEqual(live.map(p=>TEMPLE_ALTAR_OFFERINGS[p.station].replacement),[undefined,undefined,0,1]);
  assert.ok(live.every(p=>p.expiresAt-p.at===300_000));
  f.tick(live[2].expiresAt-1);
  assert.ok(temple.snapshot().offerings.some(p=>p.id===live[2].id));
  f.tick(live[2].expiresAt);
  assert.ok(!temple.snapshot().offerings.some(p=>p.id===live[2].id));
  assert.equal(f.xp,20);
});

test('flower capacity is independent per altar, and indoor incense persists as one stick in the ash',()=>{
  const f=ceremony(),{a,temple}=f;
  for(const altar of [0,1,2]){
    const capacity=altar===0?3:2;
    for(let i=0;i<capacity;i++){
      assert.equal(f.start(a,`flowers-${altar}-0`).ok,true);
      assert.equal(f.complete(a).id,`flowers-${altar}-${i}`);
    }
    assert.equal(f.start(a,`flowers-${altar}-0`).error,'TEMPLE_FLOWER_FULL');
  }
  assert.equal(f.stock(a,flowers),3);assert.equal(f.xp,105);
  assert.equal(f.start(a,'hallIncense-0').ok,true);
  const action=f.complete(a);
  assert.equal(action.count,1);
  const [effect]=temple.snapshot().effects;
  assert.deepEqual(effect.point,action.incensePoint);
  assert.equal(effect.point[1],templeIncenseSite('hallIncense-0').ash[1]);
  assert.equal(f.state.templeIndoorIncense[0].station,'hallIncense-0');
  assert.equal(f.stock(a,incense),9);assert.equal(f.xp,115);
});

test('disconnect before a contact leaves inventory and XP untouched',()=>{
  const f=ceremony(),{a,b,temple,room}=f;
  assert.equal(f.start(a,'candle-2-0').ok,true);
  const [action]=temple.snapshot().actions;
  f.tick(action.performAt+ALTAR_OFFERING_CONTACT.candle-1);
  temple.forget(a);room.players.delete(a.id);
  assert.equal(temple.snapshot().stations[action.id],undefined);
  assert.equal(f.start(b,'candle-2-0').ok,true);
  assert.equal(f.complete(b).id,action.id);
  assert.equal(f.stock(a,candle),10);
  assert.equal(f.stock(b,candle),9);
  assert.equal(f.xp,5);
});


test('outdoor incense consumes one item at physical contact and cancellation before contact does not grant XP',()=>{
  const f=ceremony();
  const sample=()=>f.temple.snapshot().actions[0];
  function advanceTo(target){
    while(f.now<target)f.tick(Math.min(f.now+85,target));
  }
  assert.ok(f.start(f.a,'incense').ok);
  const first=sample();
  advanceTo(first.performAt+4500);
  assert.ok(f.temple.cancel(f.a).ok);
  advanceTo(f.now+1400);
  assert.equal(f.stock(f.a,incense),10);
  assert.equal(f.xp,0);
  assert.ok(f.start(f.a,'incense').ok);
  const action=sample();
  advanceTo(action.contactAt);
  assert.ok(sample().placedAt);
  assert.equal(f.stock(f.a,incense),9);
  assert.equal(f.xp,10);
  assert.ok(f.temple.cancel(f.a).ok);
  advanceTo(f.now+1400);
  assert.equal(f.temple.snapshot().effects.filter(entry=>entry.station==='incense').length,1);
  assert.equal(f.stock(f.a,incense),9);
  assert.equal(f.xp,10);
  assert.equal(f.temple.canMove(f.a,f.a.x+.3,f.a.z),true);
});
