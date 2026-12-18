import test from 'node:test';
import assert from 'node:assert/strict';
import {createShop} from '../shop.js';
import {createMissions,missionPeriod,weeklyPeriod,getRequiredXP,cumulativeXp,progression} from '../missions.js';
import {MISSIONS} from '../mission-config.js';

const account={profileId:'google_mission_test'};
const date=Date.parse('2026-12-13T16:50:00Z');
function fixture(state={wallets:{}}){
  let now=date,saved,fail=false,writes=0;
  const persist=()=>{if(fail)throw Error('Write failed');saved=structuredClone(state);writes++;};
  const shop=createShop({state,persist,isPrivileged:()=>false});
  shop.start(account);
  const missions=createMissions({state,shop,persist,clock:()=>now});
  return {missions,shop,state,saved:()=>saved,writes:()=>writes,fail:value=>{fail=value;},
    now:()=>now,advance:ms=>{now+=ms;return now;},read:()=>missions.snapshot(account)};
}
const card=(f,category,id)=>f.read().groups[category].find(m=>m.id===id&&!m.period);
const totals=category=>MISSIONS.filter(m=>m.category===category).reduce((result,m)=>{
  for(const key of ['xp','copper','silver'])result[key]=(result[key]??0)+m[key];
  for(const item of m.items)result[item.itemId]=(result[item.itemId]??0)+item.quantity;
  return result;
},{});

test('exact level curve, XP carryover, and maximum level',()=>{
  const values={1:100,5:1000,9:2700,10:3300,15:7800,20:14800,30:36300,40:67800,50:109300,60:160800,70:222300,75:256800,80:293800,90:375300,100:466800};
  for(const [level,xp] of Object.entries(values))assert.equal(cumulativeXp(Number(level)),xp);
  assert.equal(getRequiredXP(99),9600);
  assert.throws(()=>getRequiredXP(101),RangeError);
  assert.deepEqual(progression(27000),{level:2,levelXp:20,xpPerLevel:200});
  assert.deepEqual(progression(999999999),{level:100,levelXp:0,xpPerLevel:0});
});

test('all fixed mission definitions and reward verification totals',()=>{
  const counts=Object.fromEntries(['daily','weekly','achievements'].map(k=>[k,MISSIONS.filter(m=>m.category===k).length]));
  assert.deepEqual(counts,{daily:14,weekly:6,achievements:15});
  assert.deepEqual(totals('daily'),{xp:135,copper:45,silver:10,temple_lotus_lantern:1});
  assert.deepEqual(totals('weekly'),{xp:160,copper:105,silver:14,temple_patriarch_flowers:4,temple_beeswax:2,temple_incense:5,temple_lotus_lantern:1});
  assert.deepEqual(totals('achievements'),{xp:300,copper:900,silver:385,temple_incense:125,
    temple_patriarch_flowers:55,temple_beeswax:35,temple_lotus_lantern:30,temple_lotus_pot:5,
    temple_plant_parasol:5,temple_plant_pine:15,temple_patience_cushion:1,temple_sala_robe:1,temple_thien_ton_robe:1});
});

test('sweeping, planting and media unlock exact claimable rewards once',()=>{
  const f=fixture();
  for(const [event,amount] of [['media',30],['plant',20],['sweep',15]]){
    for(let i=0;i<amount;i++){
      assert.equal(f.missions.record(account,event,event+i),true);
      assert.equal(f.missions.record(account,event,event+i),false);
    }
  }
  const ids=[card(f,'daily','sweep').claimId,...['media','plant','sweep'].map(event=>card(f,'weekly','weekly_'+event).claimId)];
  assert.equal(f.read().level,0);assert.equal(f.read().totalXp,0);
  for(const id of ids){
    assert.equal(f.missions.claim(account,id).ok,true);
    assert.equal(f.missions.claim(account,id).error,'MILESTONE_CLAIMED');
  }
  assert.equal(f.read().totalXp,68);
  assert.deepEqual(f.read().balances,{copper:65,silver:7});
  assert.equal(f.shop.offeringQuantity(account,'temple_lotus_lantern'),1);
  assert.equal(f.shop.offeringQuantity(account,'temple_patriarch_flowers'),1);
  const resumed=fixture(f.saved());
  assert.equal(resumed.missions.claim(account,ids.at(-1)).error,'MILESTONE_CLAIMED');
  assert.ok(resumed.shop.useOffering(account,'temple_lotus_lantern',{id:'pond-release',at:resumed.now()}).ok);
  assert.equal(resumed.shop.offeringQuantity(account,'temple_lotus_lantern'),0);
});

test('Vietnam Monday midnight separates days and weeks while preserving claim entitlements and union of tabs',()=>{
  const f=fixture();
  assert.equal(missionPeriod(f.now()).key,'2026-12-13');
  assert.equal(weeklyPeriod(f.now()).key,'2026-12-07');
  f.missions.record(account,'login');
  const id=card(f,'daily','login').claimId;
  f.missions.record(account,'media','last-day');
  f.advance(590000);f.missions.setPresence(account,'A',true);
  f.advance(5000);f.missions.setPresence(account,'B',true);
  f.advance(20000);f.missions.checkpoint();
  assert.equal(weeklyPeriod(f.now()).key,'2026-12-14');
  assert.equal(card(f,'daily','attendance').progress,15000);
  assert.equal(card(f,'weekly','weekly_media').progress,0);
  assert.equal(f.read().groups.daily.find(m=>m.claimId===id).period,'2026-12-13');
  assert.ok(f.missions.claim(account,id).ok);
  f.missions.removePresence('A');f.missions.removePresence('B');
});

test('viewing and seated time stay separate and a failed disconnect excludes the offline interval',()=>{
  const f=fixture();
  f.missions.setPresence(account,'cinema',true);
  f.missions.setPresence(account,'cinema',true,f.now(),'watch');
  f.advance(12000);f.fail(true);
  assert.throws(()=>f.missions.removePresence('cinema'),/Write failed/);
  f.advance(90000);f.fail(false);
  f.missions.setPresence(account,'temple',true,f.now(),'templeSit');
  f.advance(18000);f.missions.checkpoint();
  assert.equal(card(f,'daily','attendance').progress,12000);
  assert.equal(card(f,'weekly','weekly_watch').progress,12000);
  assert.equal(card(f,'daily','templeSit').progress,18000);
  assert.equal(card(f,'weekly','weekly_templeSit').progress,18000);
  assert.equal(card(f,'achievements','achievement_templeSit_60000000').progress,18000);
});

test('one duration checkpoint commits all active counters and rolls back their clocks on failure',()=>{
  const f=fixture(),before=f.writes();
  f.missions.setPresence(account,'screen',true);
  f.missions.setPresence(account,'screen',true,f.now(),'watch');
  f.missions.setPresence(account,'temple',true,f.now(),'templeSit');
  f.advance(20000);
  f.fail(true);
  assert.throws(()=>f.missions.checkpoint(),/Write failed/);
  assert.equal(f.state.missions[account.profileId],undefined);
  assert.equal(f.writes(),before);
  f.fail(false);
  f.missions.checkpoint();
  assert.equal(f.writes(),before+1);
  assert.equal(card(f,'daily','attendance').progress,20000);
  assert.equal(card(f,'weekly','weekly_watch').progress,20000);
  assert.equal(card(f,'achievements','achievement_templeSit_60000000').progress,20000);
});

test('progress migration preserves previous level, rewards, purchases and partial progress',()=>{
  const key=account.profileId;
  const f=fixture({wallets:{[key]:{coins:123,balances:{copper:40,silver:5},ownedItems:['formal_tie']}},
    missions:{[key]:{totalXp:151.3,day:{key:'2026-12-13',progress:{chat:2,login:1},chatIds:[]}}}});
  assert.equal(f.read().level,4);
  assert.equal(f.read().levelXp,1.3);
  assert.equal(card(f,'daily','chat').progress,2);
  const login=card(f,'daily','login');
  assert.equal(login.claimed,true);
  assert.equal(f.missions.claim(account,login.claimId).error,'MILESTONE_CLAIMED');
  assert.equal(f.state.wallets[key].coins,123);
  assert.deepEqual(f.shop.view(account).purchasedItems,['formal_tie']);
});

test('failed multi-component claim leaves everything unchanged and incense bonuses are fixed point',()=>{
  const f=fixture();
  f.state.wallets[account.profileId].templeXpEffect={activatedAt:date-1000,expiresAt:date+15000};
  f.missions.record(account,'sweep','session',f.now(),15);
  const id=card(f,'weekly','weekly_sweep').claimId;
  f.fail(true);
  assert.throws(()=>f.missions.claim(account,id),/Write failed/);
  assert.equal(f.read().totalXp,0);
  assert.equal(f.shop.offeringQuantity(account,'temple_lotus_lantern'),0);
  assert.deepEqual(f.read().balances,{copper:0,silver:0});
  f.fail(false);assert.ok(f.missions.claim(account,id).ok);
  assert.equal(f.read().totalXp,27.5);
  assert.equal(f.shop.offeringQuantity(account,'temple_lotus_lantern'),1);
  f.advance(16000);assert.ok(f.missions.claim(account,card(f,'daily','sweep').claimId).ok);
  assert.equal(f.read().totalXp,35.5);
});

test('shared lifetime milestones retain completion and deliver existing consumables, seeds and cosmetics',()=>{
  const f=fixture();
  f.missions.record(account,'plant','plant-last',f.now(),200);
  const achievement=card(f,'achievements','achievement_plant_200');
  assert.equal(achievement.completed,true);
  assert.ok(f.missions.claim(account,achievement.claimId).ok);
  assert.ok(f.shop.view(account).purchasedItems.includes('temple_sala_robe'));
  assert.equal(f.shop.viewGarden(account).inventory.parasol,5);
  for(let day=0;day<15;day++){
    if(day)f.advance(86400000);
    f.missions.record(account,'bell','bell-'+day);
  }
  assert.equal(card(f,'achievements','achievement_streak_15').completed,true);
  f.advance(2*86400000);f.missions.record(account,'bell','bell-later');
  assert.equal(card(f,'achievements','achievement_streak_15').completed,true);
  assert.equal(card(f,'achievements','achievement_streak_30').progress,1);
  assert.equal(f.state.missions[account.profileId].streak.longest,15);
});


