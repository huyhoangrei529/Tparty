import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createShop} from '../shop.js';
import {createMissions,configureMilestones} from '../missions.js';
import {createTempleSystem} from '../temple-system.js';
import {TEMPLE_STATIONS,TEMPLE_SPAWN,TEMPLE_PLOTS} from '../public/js/temple-layout.js';
import {ALTAR_OFFERING_CONTACT} from '../public/js/temple-rules.js';
import {TEMPLE_MERCHANDISE} from '../public/js/temple-merchandise.js';
import {templeRobeTier,templeCushionTier} from '../public/js/temple-cosmetic-design.js';

const account={profileId:'profile-part19',accountId:'part19'};
const candle='temple_beeswax',incense='temple_incense',flowers='temple_patriarch_flowers',gift='temple_patience_cushion';
const time=Date.parse('2026-12-15T16:40:00Z');
function fixture(){
  let now=time,failed=false,administrator=false,saved;
  const state={wallets:{[account.profileId]:{coins:120,balances:{copper:220,silver:170},ownedItems:['formal_tie']}}};
  const wallet=()=>state.wallets[account.profileId];
  const persist=()=>{if(failed)throw Error('disk');saved=structuredClone(state);};
  const shop=createShop({state,persist,isPrivileged:()=>administrator});
  const missions=createMissions({state,shop,persist,clock:()=>now});
  const player={id:'p',...TEMPLE_SPAWN,rotation:0},room={players:new Map([[player.id,player]])};
  const temple=createTempleSystem({room,shop,storage:state,persist,clock:()=>now,filter:text=>text,emit(){},notify(){},
    stageActivity:missions.stageActivity,accountFor:()=>account});
  return {state,wallet,shop,missions,temple,player,persist,saved:()=>saved,
    fail:value=>{failed=value;},admin:value=>{administrator=value;},clock:()=>now,
    advance(ms){now+=ms;temple.tick(now,()=>{});}};
}

test('the temple catalogue has two temple currencies and five gift cosmetics',()=>{
  const {shop}=fixture();
  const products=shop.viewTemple(account).items;
  assert.equal(products.length,98);
  assert.deepEqual(products.filter(p=>p.kind==='offering').map(({price,xp})=>[price,xp]),[[20,10],[10,5],[10,15],[30,0]]);
  assert.deepEqual(products.filter(p=>p.kind==='garden').map(p=>p.fruits),[50,100,150,0,0,0,0,0,0,0]);
  assert.equal(products.filter(p=>p.acquisition==='gift').length,5);
  assert.ok(products.filter(p=>p.available).every(p=>['copper','silver'].includes(p.currency)));
  assert.equal(configureMilestones([{milestoneId:'legacy',requiredLevel:2,rewardType:'coins',rewardAmount:50}],products).length,0);
  const reward=configureMilestones([{milestoneId:'earned',requiredLevel:1,rewardType:'item',rewardItemId:gift}],products);
  assert.equal(reward[0].itemId,gift);
});

test('each purchasable cosmetic receives one increase and retains its original visual tier',()=>{
  const {shop}=fixture();
  const catalog=shop.viewTemple(account).items;
  const cosmetics=catalog.filter(item=>item.kind==='robe'||item.kind==='cushion');
  assert.equal(cosmetics.filter(item=>item.price!=null&&item.kind==='robe').length,29);
  assert.equal(cosmetics.filter(item=>item.price!=null&&item.kind==='cushion').length,26);
  for(const item of cosmetics){
    assert.equal(item.price,item.basePrice==null?null:item.basePrice+100,item.id);
    const tier=item.kind==='robe'?templeRobeTier:templeCushionTier;
    assert.equal(tier(item),tier({currency:item.currency,price:item.basePrice}),item.id);
  }
  const prices=new Map(catalog.map(item=>[item.id,item.price]));
  assert.equal(prices.get('temple_patience_cushion'),null);
  assert.equal(prices.get('temple_incense'),20);
  assert.equal(prices.get('temple_lotus_pot'),40);
  assert.deepEqual(catalog.filter(item=>item.kind==='garden').map(item=>item.price),[40,80,120,20,40,70,120,120,180,250]);
  assert.deepEqual(shop.viewTemple(account).items.map(item=>item.price),TEMPLE_MERCHANDISE.map(item=>item.price));
});

test('outdoor offerings reserve stock through cancellation and consume exactly one stick at contact',()=>{
  const f=fixture(),{temple,player,shop,missions}=f;
  Object.assign(player,TEMPLE_STATIONS.incense);
  assert.equal(temple.begin(player,{id:'incense'}).error,'TEMPLE_NO_INCENSE');
  assert.equal(shop.purchaseTemple(account,incense,'part19-stock-01',{price:120,currency:'copper'}).error,'PRICE_CHANGED');
  for(const id of ['part19-stock-01','part19-stock-02','part19-stock-03']){
    assert.ok(shop.purchaseTemple(account,incense,id,{price:20,currency:'copper'}).ok);
  }
  assert.equal(shop.view(account).balances.copper,160);
  assert.ok(temple.begin(player,{id:'incense'}).ok);
  f.advance(1800);assert.ok(temple.cancel(player).ok);f.advance(1300);
  assert.equal(shop.offeringQuantity(account,incense),3);
  assert.equal(missions.snapshot(account).totalXp,0);
  assert.ok(!missions.snapshot(account).groups.daily.find(m=>m.id==='incense')?.completed);
  Object.assign(player,TEMPLE_STATIONS.incense);
  assert.ok(temple.begin(player,{id:'incense'}).ok);
  const [action]=temple.snapshot().actions;
  f.advance(action.contactAt-f.clock()-1);
  assert.equal(shop.offeringQuantity(account,incense),3);
  f.advance(1);
  assert.equal(shop.offeringQuantity(account,incense),2);
  assert.equal(missions.snapshot(account).totalXp,10);
  assert.ok(missions.snapshot(account).groups.daily.find(m=>m.id==='incense')?.completed);
  assert.equal(f.wallet().templeXpEffect.expiresAt,f.clock()+300000);
  f.advance(430);f.advance(1970);
  assert.equal(shop.offeringQuantity(account,incense),2);
  assert.equal(player.templeAction,null);
});

test('an incense welcome claim is account-scoped and the fractional XP effect expires at the exact boundary',()=>{
  const f=fixture(),{shop,missions,state}=f;
  state.wallets[account.profileId]=shop.stageTempleWelcome(account);
  assert.equal(shop.stageTempleWelcome(account),f.wallet());
  assert.equal(shop.offeringQuantity(account,incense),15);
  shop.purchaseTemple(account,candle,'buy-part19-candle');
  const apply=(item,token,ts)=>shop.useOffering(account,item,{id:token,station:'fixture',at:ts,grantedAt:ts},missions.stageActivity);
  assert.equal(apply(incense,'offering-a',time).xp,10);
  assert.equal(f.wallet().templeXpEffect.expiresAt,time+300_000);
  f.fail(true);assert.equal(apply(candle,'offering-b',time+1).error,'PERSISTENCE_FAILED');f.fail(false);
  assert.equal(missions.snapshot(account).totalXp,10);
  assert.equal(shop.offeringQuantity(account,candle),1);
  assert.equal(apply(candle,'offering-b',time+1).xp,5.5);
  assert.equal(apply(incense,'offering-c',time+300_000).xp,10);
  assert.equal(missions.snapshot(account).totalXp,25.5);
  assert.equal(f.wallet().templeXpEffect.expiresAt,time+600_000);
  assert.equal(apply(incense,'offering-c',time+300_001).error,'TEMPLE_BUSY');
  assert.equal(state.wallets[account.profileId].coins,120);
});

test('a full administrator does not acquire paid ownership and still obeys the combined daily limit',()=>{
  const f=fixture(),{shop,missions}=f;
  shop.purchaseTemple(account,'temple_brown_robe','part19-paid-robe');
  f.admin(true);
  assert.ok(shop.templeOwned(account).includes(gift));
  assert.equal(shop.purchaseTemple(account,gift,'part19-admin-gift').ok,true);
  assert.equal(f.wallet().ownedItems.includes(gift),false);
  assert.equal(shop.useOffering(account,incense,{id:'part19-admin-use',station:'incense',at:time},missions.stageActivity).ok,true);
  for(let i=0;i<3;i++){
    const plot=TEMPLE_PLOTS[i===1?65:i].id;
    assert.equal(shop.plantSeed(account,'sapling',plot,time+i+1,missions.stageActivity).ok,true);
  }
  assert.equal(shop.plantSeed(account,'sapling','garden-2-9',time+1500).error,'TEMPLE_PLANT_LIMIT');
  assert.equal(shop.viewGarden(account,time+1_200_000).planting.count,0);
  assert.deepEqual(shop.view(account).balances,{copper:70,silver:170});
  assert.equal(missions.snapshot(account).totalXp,10);
  const plant=missions.snapshot(account).groups.daily.find(mission=>mission.id==='plant');
  assert.equal(plant.completed,true);
  assert.equal(missions.claim(account,plant.claimId).ok,true);
  assert.deepEqual(shop.view(account).balances,{copper:80,silver:170});
  assert.equal(missions.snapshot(account).totalXp,21);
  f.admin(false);
  assert.ok(shop.templeOwned(account).includes('temple_brown_robe'));
  assert.ok(!shop.templeOwned(account).includes(gift));
  assert.equal(shop.useOffering(account,incense,{id:'part19-revoked',at:time}).error,'TEMPLE_NO_INCENSE');
  assert.equal(shop.purchaseTemple(account,gift,'part19-cannot-buy').error,'ITEM_UNAVAILABLE');
});

test('flowers reserve a routed main or selected secondary position and candles expire without losing the reward',()=>{
  const f=fixture(),{shop,temple,player,missions}=f;
  shop.purchaseTemple(account,flowers,'part19-two-flowers');
  assert.equal(temple.useFromInventory(player,'flowers').ok,true);
  const [travel]=temple.snapshot().actions;
  assert.match(travel.id,/^flowers-0-/);
  assert.ok(travel.route.at(-1).distance>100);
  temple.cancel(player);
  assert.equal(shop.offeringQuantity(account,flowers),1);
  Object.assign(player,TEMPLE_STATIONS['flowers-1-0']);
  assert.equal(temple.begin(player,{id:'flowers-1-0'}).ok,true);
  f.advance(500+ALTAR_OFFERING_CONTACT.flowers);
  assert.equal(temple.snapshot().offerings[0].station,'flowers-1-0');
  assert.equal(shop.offeringQuantity(account,flowers),0);
  f.advance(1800);
  shop.purchaseTemple(account,candle,'part19-at-altar');
  Object.assign(player,TEMPLE_STATIONS['candle-1-0']);
  assert.equal(temple.begin(player,{id:'candle-1-0'}).ok,true);
  f.advance(500+ALTAR_OFFERING_CONTACT.candle-1);
  assert.equal(shop.offeringQuantity(account,candle),1);
  f.advance(1);
  const record=temple.snapshot().offerings.find(item=>item.itemId===candle);
  assert.equal(record.expiresAt-record.at,300_000);
  f.advance(300_000);
  assert.equal(temple.snapshot().offerings.some(item=>item.itemId===candle),false);
  assert.equal(missions.snapshot(account).totalXp,20);
});

