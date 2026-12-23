import {randomUUID,randomInt} from 'node:crypto';
import {TEMPLE_ALTAR_OFFERINGS,templePlantDisplayPlot,templeGardenNear,assignTempleGardenPlots,TEMPLE_SWEEP_RADIUS,TEMPLE_RIBBON_SLOTS,TEMPLE_STATIONS,TEMPLE_PLANT_GARDENS,TEMPLE_PLOTS,
  TEMPLE_WALK_BOUNDS,TEMPLE_OUTDOOR_INCENSE,templePad,templeBlocked,templeGround,templeIncenseReserved,templeIncenseSite,templeLeaves,templeNearRibbon,templeOfferingBlocked,templeReserved,templeStation} from './public/js/temple-layout.js';
import {TEMPLE_ACTIVITY_LENGTH,TEMPLE_BEAT,TEMPLE_FORTUNES,TEMPLE_RHYTHM_MS,sampleTempleAction,templeEase,templeRhythm,templeRitualTargets,templeSweepStroke} from './public/js/temple-activities.js';
import {TEMPLE_SWEEP_PLAYERS,TEMPLE_SWEEP_MS,TEMPLE_LEAF_COOLDOWN,TEMPLE_TOOL_COOLDOWN,
  TEMPLE_SHAKE_TARGET,TEMPLE_FISH_CAST_MS,TEMPLE_BELL_IMPACT,TEMPLE_DRUM_IMPACT,TEMPLE_DRUM_STRIKES,TEMPLE_RIBBON_ATTACH,TEMPLE_INCENSE_PLACE,
  TEMPLE_RIBBON_LIFETIME,TEMPLE_LANTERN_CONTACT,DEFAULT_TEMPLE_LANTERN_LIFETIME,ALTAR_OFFERING_CONTACT,
  TEMPLE_SWEEP_READY,TEMPLE_SWEEP_RETURN,TEMPLE_FISH_HOOK_MS,TEMPLE_FISH_FIGHT_MS,TEMPLE_PATRIARCH_START,TEMPLE_PATRIARCH_CYCLE,templeFishingPhase,templeAdvanceFishing} from './public/js/temple-rules.js';
import {planTapRoute} from './public/js/scene-touch.js';
import {TEMPLE_POND_ACTIONS,templePondEdge,templeLanternEdge,templePondReserved,templeWeaponPlacement} from './public/js/temple-layout.js';
import {templeLanternLaunch} from './public/js/temple-lantern.js';
import {TEMPLE_SHEDDING_TREES,TEMPLE_PLANTED_SWEEP_TREES} from './public/js/temple-layout.js';
import {KOI_COUNT,sampleTempleKoi} from './public/js/temple-koi-motion.js';

const fail=error=>({ok:false,error});
const wishes=new Set(['ribbon','lotus']);
const consumables={lotus:'temple_lotus_lantern',incense:'temple_incense',hallIncense:'temple_incense',
  candle:'temple_beeswax',flowers:'temple_patriarch_flowers'};
const emptyStock={lotus:'TEMPLE_NO_LANTERN',incense:'TEMPLE_NO_INCENSE',hallIncense:'TEMPLE_NO_INCENSE'};
const expires=ribbon=>(ribbon.createdAt??ribbon.at)+TEMPLE_RIBBON_LIFETIME;
// Giữ chỗ cho từng nghi thức và phát trạng thái dùng chung theo đồng hồ máy chủ.
export function createTempleSystem({room,emit,notify,filter,npcBlocked=()=>false,occupancy={},clock=Date.now,epoch=clock(),
  storage={},persist=()=>{},shop,accountFor=()=>null,random=randomInt,fishWait=[3200,8500],lanternLifetime,
  flowerLifetime,stageActivity,onProgress=()=>{},onInventory=()=>{},harvestNotice=()=>{}}){
  const lanternLife=Number.isSafeInteger(lanternLifetime)&&lanternLifetime>0?lanternLifetime:DEFAULT_TEMPLE_LANTERN_LIFETIME;
  const flowerLife=Number.isSafeInteger(flowerLifetime)&&flowerLifetime>0?flowerLifetime:600_000;
  const stations=Object.create(null),actions=new Map(),effects=[],cooldowns=Object.create(null);
  const standingPads=Object.create(null);
  const rhythm=new Map(),privateActions=new Map(),guestRibbons=new Map();
  const sweeping=new Map(TEMPLE_SHEDDING_TREES.map(tree=>[tree.id,
    {tree,players:new Set(),cycle:1,closed:false,cooldownUntil:0,leaves:templeLeaves(tree).map((leaf,i,all)=>i>=all.length-3?{...leaf,fallAt:epoch+5500+(i-all.length+3)*9000+tree.seed%4300}:leaf),moves:{}}]));
  const sweepSamples=new Map(),placements=new Map();
  const activeRibbons=now=>(storage.templeRibbons??[]).filter(r=>expires(r)>now);
  let nextRibbonExpiry=Infinity;
  function updateRibbonExpiry(){nextRibbonExpiry=Math.min(Infinity,...(storage.templeRibbons??[]).map(expires).filter(Number.isFinite));}
  updateRibbonExpiry();
  let nextLanternExpiry=Infinity;
  const activeLanterns=now=>(storage.templeLanterns??[]).filter(entry=>entry.expiresAt>now);
  function updateLanternExpiry(){
    nextLanternExpiry=(storage.templeLanterns??[]).reduce((at,entry)=>Math.min(at,entry.expiresAt),Infinity);
  }
  updateLanternExpiry();
  const activeOfferings=now=>(storage.templeOfferings??[]).filter(entry=>entry.expiresAt>now);
  const activeIndoorIncense=now=>(storage.templeIndoorIncense??[]).filter(entry=>entry.expiresAt>now);
  let nextOfferingExpiry=Infinity;
  const offeringExpiry=()=>{nextOfferingExpiry=[...(storage.templeOfferings??[]),...(storage.templeIndoorIncense??[])]
    .reduce((at,entry)=>Math.min(at,entry.expiresAt),Infinity);};
  offeringExpiry();
  let nextHarvest=Infinity;
  let indexedPlants,visiblePlants=[],gardenCounts=new Map(),profilePlants=new Map();
  const publicPlant=plant=>({plotId:plant.plotId,displayPlotId:templePlantDisplayPlot(plant)?.id??null,seedId:plant.seedId,plantedAt:plant.plantedAt,
    growthMs:plant.growthMs??86_400_000,expiresAt:plant.expiresAt??plant.plantedAt+(plant.growthMs??86_400_000)});
  function indexPlants(){
    if(indexedPlants===storage.templePlants)return;
    if(shop&&!shop.reassignGardenPlots())return;
    indexedPlants=storage.templePlants;
    const records=shop?indexedPlants:assignTempleGardenPlots(indexedPlants);
    nextHarvest=Infinity;
    const visibleByPlot=new Map();gardenCounts=new Map();profilePlants=new Map();
    for(const plant of Object.values(records??{})){
      if(shop)nextHarvest=Math.min(nextHarvest,shop.plantExpiry(plant));
      const plot=templePlantDisplayPlot(plant),garden=plot?.garden??templePlantDisplayPlot(plant.plotId)?.garden;
      if(!garden)continue;
      if(plot)visibleByPlot.set(plot.id,plant);
      gardenCounts.set(garden,(gardenCounts.get(garden)??0)+1);
      const ownerKey=plant.ownerProfileId+'/'+garden;
      if(!profilePlants.has(ownerKey))profilePlants.set(ownerKey,[]);
      profilePlants.get(ownerKey).push(plant);
    }
    visiblePlants=TEMPLE_PLOTS.flatMap(plot=>{
      const plant=visibleByPlot.get(plot.id);
      return plant?[publicPlant(plant)]:[];
    });
    const flowerColors={sala:'#df947e',bougainvillea:'#dc588a',apricot:'#edb932',peach:'#dc729b',frangipani:'#f2ebd3'};
    for(const template of TEMPLE_PLANTED_SWEEP_TREES){
      const plant=visibleByPlot.get(template.plotId),existing=sweeping.get(template.id);
      if(existing&&existing.plantId!==`${plant?.plotId}:${plant?.plantedAt}`){
        for(const playerId of existing.players)release(room.players.get(playerId)??{id:playerId},false);
        sweeping.delete(template.id);
      }
      if(!plant||plant.seedId==='lotus'||sweeping.has(template.id))continue;
      const heights={sapling:.90,bamboo:1.71,pine:1.83,bougainvillea:.71,parasol:2.56,sala:2.26,apricot:1.99,peach:1.99,frangipani:1.99};
      const tree={...template,trunkHeight:heights[plant.seedId]??1.7,growthAt:plant.plantedAt,growthMs:plant.growthMs,style:plant.seedId,petalColor:flowerColors[plant.seedId]};
      sweeping.set(tree.id,{tree,plantId:`${plant.plotId}:${plant.plantedAt}`,players:new Set(),cycle:1,closed:false,cooldownUntil:0,
        leaves:templeLeaves(tree).map((leaf,i)=>({...leaf,fallAt:clock()+2500+i*220})),moves:{}});
    }
  }
  const snapshot=(now=clock())=>{indexPlants();return {epoch,serverTime:now,stations:{...stations},standingPads:{...standingPads},cooldowns:{...cooldowns},
    actions:[...actions.values()].map(a=>({...a})),effects:[...effects,
      ...activeIndoorIncense(now).map(({id,at,station,point})=>({kind:'incense',id,at,station,point,count:1}))],
    sweeps:Object.fromEntries([...sweeping].map(([id,b])=>[id,{cycle:b.cycle,closed:b.closed,cooldownUntil:b.cooldownUntil,participants:b.players.size,tree:b.tree.plotId?b.tree:undefined,leaves:b.leaves,moves:{...b.moves}}])),
    plants:visiblePlants,lanterns:activeLanterns(now).map(({id,at,expiresAt,station,launch,releasedAt,characterName})=>({id,at,expiresAt,station,launch,releasedAt,characterName})),releasedFish:Object.values(storage.templeReleasedFish??{}).map(({fishIndex,characterName,at})=>({fishIndex,characterName,at})),
    offerings:activeOfferings(now).map(({id,at,expiresAt,station,itemId})=>({id,at,expiresAt,station,itemId})),
    ribbons:activeRibbons(now).map(r=>({id:r.id,slot:r.slot,at:r.createdAt??r.at,expiresAt:expires(r)}))};};
  const publish=()=>emit(snapshot());
  const near=(player,spot,pad=.12)=>spot&&Math.hypot(player.x-spot.x,player.z-spot.z)<=spot.radius+pad;
  const busy=player=>clock()<(player.templeWeaponRecoveryUntil??0)||player.templeAction||player.meditation||player.seated||player.wheelchairId||player.icuBed||
    player.seatAction||player.doorAction||player.meditationFootwear&&!player.meditationFootwear.bare;
  function lanternStock(player,id){
    const spot=Object.hasOwn(TEMPLE_STATIONS,id)?TEMPLE_STATIONS[id]:null;
    if((id!=='pond-lotus'&&spot?.kind!=='lotus')||!templeLanternEdge(player))return fail('TEMPLE_POND_EDGE');
    const account=accountFor(player);
    return {ok:true,quantity:shop?.offeringQuantity(account,consumables.lotus)??0,free:shop?.templeAdmin(account)??false};
  }
  function sweepDone(batch,now){
    if(batch.closed&&!batch.players.size&&batch.cooldownUntil===0)batch.cooldownUntil=now+TEMPLE_LEAF_COOLDOWN;
  }
  function release(player,broadcast=true){
    const action=actions.get(player?.id);
    if(!action)return false;
    if(player.templeGear?.weapon&&action.weaponGround&&clock()>=action.arriveAt)player.templeWeaponRecoveryUntil=clock()+950;
    if(room.players.has(player.id)&&!TEMPLE_ALTAR_OFFERINGS[action.id]&&!['incense','hallIncense'].includes(action.kind))placeOffering(player,action,clock());
    if(action.kind==='sweep'){
      const batch=sweeping.get(action.id);batch.players.delete(player.id);sweepDone(batch,clock());
      sweepSamples.delete(player.id);
    }else if(stations[action.id]===player.id)delete stations[action.id];
    if(action.padId&&occupancy[action.padId]===player.id){
      if(room.players.has(player.id)&&clock()>=action.arriveAt&&Math.hypot(player.x-action.target.x,player.z-action.target.z)<.25)
        standingPads[action.padId]=player.id;
      else delete occupancy[action.padId];
    }
    const elapsed=action.performAt==null?-Infinity:clock()-action.performAt;
    const drumContact=elapsed>=TEMPLE_DRUM_IMPACT&&
      (!(action.returnAt<action.performAt+TEMPLE_DRUM_IMPACT)||action.stopContactAt===TEMPLE_DRUM_IMPACT);
    if(!cooldowns[action.id]&&(action.kind==='bell'&&elapsed>=TEMPLE_BELL_IMPACT&&!(action.returnAt<action.performAt+TEMPLE_BELL_IMPACT)||action.kind==='drum'&&drumContact||
      action.kind==='fortune'&&action.resultAt))cooldowns[action.id]=clock()+TEMPLE_TOOL_COOLDOWN;
    actions.delete(player.id);privateActions.delete(player.id);placements.delete(player.id);player.templeAction=null;
    if(broadcast)publish();
    return true;
  }
  function begin(player,data){
    const id=data?.id;
    const pondKind=TEMPLE_POND_ACTIONS[id]??(['fishing','lotus'].includes(TEMPLE_STATIONS[id]?.kind)?TEMPLE_STATIONS[id].kind:null);
    if(pondKind){
      const target=pondKind==='lotus'?templeLanternEdge(player):templePondEdge(player,pondKind);
      if(!target)return fail('TEMPLE_POND_EDGE');
      return beginAt(player,{...data,id:'pond-'+player.id},pondKind==='lotus',target);
    }
    const spot=typeof id==='string'&&Object.hasOwn(TEMPLE_ALTAR_OFFERINGS,id)?TEMPLE_ALTAR_OFFERINGS[id]:null;
    if(!spot)return beginAt(player,data);
    return near(player,spot)?beginAltar(player,spot.kind,spot.altar):fail('TEMPLE_DISTANCE');
  }
  function beginAt(player,data,travel=false,dynamic=null){
    const id=data?.id,spot=dynamic??(typeof id==='string'&&Object.hasOwn(TEMPLE_STATIONS,id)?TEMPLE_STATIONS[id]:null);
    if(busy(player))return fail('TEMPLE_BUSY');
    if(id==='prayer'||id==='patriarch')return beginStanding(player,id);
    if(!spot||spot.kind==='garden')return fail('TEMPLE_BUSY');
    const kind=spot.kind??id,now=clock();
    if(!travel&&!near(player,spot,kind==='sweep'?0:.12))return fail('TEMPLE_DISTANCE');
    const itemId=consumables[kind],owner=itemId?accountFor(player):null;
    if(itemId&&shop){
      if(!shop.canUseOffering(owner,itemId))return fail(emptyStock[kind]??'TEMPLE_NO_OFFERING');
      if(itemId==='temple_incense'&&!shop.templeAdmin(owner)){
        const reserved=[...privateActions].filter(([id,draft])=>draft.itemId===itemId&&
          draft.profileId===owner.profileId&&!draft.free&&!placements.has(id)).length;
        if(shop.offeringQuantity(owner,itemId)<=reserved)return fail('TEMPLE_NO_INCENSE');
      }
    }
    if(kind==='sweep'){
      indexPlants();
      const batch=sweeping.get(id);
      if(!batch)return fail('TEMPLE_DISTANCE');
      if(batch.closed||batch.cooldownUntil)return {...fail('TEMPLE_COOLDOWN'),readyAt:batch.cooldownUntil};
      if(batch.players.size>=TEMPLE_SWEEP_PLAYERS)return fail('TEMPLE_SWEEP_FULL');
      if(!batch.leaves.some((leaf,i)=>!batch.moves[i]?.collected&&Math.hypot(player.x-leaf.x,player.z-leaf.z)<2.05&&
        (leaf.fallAt??0)<=now))return fail('TEMPLE_DISTANCE');
      const action={id,kind,token:randomUUID(),playerId:player.id,x:player.x,z:player.z,rotation:player.rotation??0,
        startedAt:now,arriveAt:now,performAt:now,endAt:now+TEMPLE_SWEEP_MS};
      batch.players.add(player.id);actions.set(player.id,action);player.templeAction=action.token;publish();
      return {ok:true,token:action.token};
    }
    if(cooldowns[id]>now)return {...fail('TEMPLE_COOLDOWN'),readyAt:cooldowns[id]};
    if(stations[id])return fail('TEMPLE_OCCUPIED');
    if(spot.place&&activeOfferings(now).some(entry=>entry.station===id))return fail('TEMPLE_OCCUPIED');
    if([...room.players.values()].some(p=>p!==player&&Math.hypot(p.x-spot.x,p.z-spot.z)<.67))return fail('TEMPLE_OCCUPIED');
    const incenseSite=templeIncenseSite(id);
    const incenseSteps=incenseSite?.outdoor?TEMPLE_OUTDOOR_INCENSE:null;
    const target=incenseSteps?.pray??spot;
    let route,distance=0;
    if(travel||incenseSteps){
      const blocked=(x,z)=>templeBlocked(x,z)||npcBlocked(x,z,.31,player)||
        templeOfferingBlocked(storage.templeOfferings,x,z,.31,player,now)||
        templeReserved(x,z,.31,stations,player.id,player)||templeReserved(x,z,.31,occupancy,player.id,player)||
        [...room.players.values()].some(p=>p!==player&&Math.hypot(p.x-x,p.z-z)<.66);
      if(incenseSteps&&(blocked(incenseSteps.pray.x,incenseSteps.pray.z)||blocked(incenseSteps.stand.x,incenseSteps.stand.z)))
        return fail('TEMPLE_OCCUPIED');
      const points=planTapRoute(player,target,blocked,TEMPLE_WALK_BOUNDS);
      if(!points)return fail('TEMPLE_DISTANCE');
      route=points.map(({x,z},i)=>{
        const from=points[i-1]??player;distance+=Math.hypot(x-from.x,z-from.z);return {x,z,distance};
      });
    }
    for(let i=1;!travel&&!incenseSteps&&i<=12;i++){
      const x=player.x+(spot.x-player.x)*i/12,z=player.z+(spot.z-player.z)*i/12;
      if(templeBlocked(x,z)||npcBlocked(x,z,.31,player)||templeReserved(x,z,.31,stations,player.id,player))return fail('TEMPLE_DISTANCE');
    }
    let wish;
    if(wishes.has(kind)){
      if(typeof data.wish!=='string')return fail('TEMPLE_WISH');
      wish=data.wish.normalize('NFC').replace(/[\x00-\x1f\x7f]/g,' ').trim();
      if(!wish||[...wish].length>120)return fail('TEMPLE_WISH');
      wish=filter(wish);
    }
    const count=incenseSite?1:undefined;
    let ribbonSlot;
    if(kind==='ribbon'){
      const busySlots=new Set([...activeRibbons(now).map(r=>r.slot),...[...actions.values()].filter(a=>a.kind==='ribbon').map(a=>a.ribbonSlot)]);
      const reachable=TEMPLE_RIBBON_SLOTS.map((p,i)=>({i,d:Math.hypot(p.x-spot.x,(p.z-spot.z)*1.6)}))
        .filter(({i,d})=>d<1.47&&!busySlots.has(i)).sort((a,b)=>a.d-b.d).map(({i})=>i);
      ribbonSlot=reachable[0];
      if(ribbonSlot==null)return fail('TEMPLE_OCCUPIED');
    }
    const arriveAt=now+Math.max(500,Math.ceil(distance*230));
    const action={id,kind,token:randomUUID(),playerId:player.id,x:player.x,z:player.z,rotation:player.rotation??spot.face,
      startedAt:now,arriveAt,performAt:arriveAt,count,ribbonSlot,route};
    if(dynamic)action.target=dynamic;
    if(incenseSite){
      const [x,y,z]=incenseSite.ash;
      const index=(incenseSite.outdoor?effects:activeIndoorIncense(now)).filter(e=>e.station===id).length;
      action.incensePoint=[x-.042*(index%3),y,z+((index%9)-4)*(incenseSite.outdoor?.022:.039)];
      if(incenseSteps){
        action.target=target;action.incenseSteps=incenseSteps;
        action.contactAt=arriveAt+8530;
      }else{
        const to={x:spot.x-.36,z:spot.z,face:spot.face};
        if(templeBlocked(to.x,to.z,.31)||npcBlocked(to.x,to.z,.31,player)||
          templeReserved(to.x,to.z,.31,occupancy,player.id,player)||
          [...room.players.values()].some(p=>p!==player&&Math.hypot(p.x-to.x,p.z-to.z)<.66))return fail('TEMPLE_OCCUPIED');
        action.indoorIncenseApproach={from:spot,to};
      }
    }
    if(Number.isInteger(ribbonSlot)){
      const slot=TEMPLE_RIBBON_SLOTS[ribbonSlot];
      action.target={...spot,x:slot.x-.39,z:slot.z};
    }
    if(kind==='fishing')castFishing(action,spot,arriveAt);
    if(kind==='fortune')action.expiresAt=arriveAt+29_000;
    if(wish||itemId)privateActions.set(player.id,{wish,itemId,profileId:owner?.profileId,free:shop?.templeAdmin(owner)});
    activate(player,action);
    return {ok:true,token:action.token,wish};
  }
  function useFromInventory(player,kind){
    if(!['flowers','candle'].includes(kind))return fail('INVALID_ITEM');
    return beginAltar(player,kind,0);
  }
  function beginAltar(player,kind,altar){
    if(busy(player))return fail('TEMPLE_BUSY');
    if(shop&&!shop.canUseOffering(accountFor(player),consumables[kind]))return fail('TEMPLE_NO_OFFERING');
    const occupied=new Set(activeOfferings(clock()).map(entry=>entry.station));
    const free=Object.entries(TEMPLE_ALTAR_OFFERINGS).find(([id,spot])=>
      spot.kind===kind&&spot.altar===altar&&!stations[id]&&!occupied.has(id));
    return free?beginAt(player,{id:free[0]},true):fail(kind==='candle'?'TEMPLE_CANDLE_FULL':'TEMPLE_FLOWER_FULL');
  }
  function activate(player,action){
    actions.set(player.id,action);
    if(action.kind!=='prayer'&&action.kind!=='patriarch')stations[action.id]=player.id;
    if(action.padId){
      delete standingPads[action.padId];
      occupancy[action.padId]=player.id;
    }
    player.templeAction=action.token;publish();
  }
  function beginStanding(player,kind,validateOnly=false){
    const {incense,prayer,cushions,face,standingPrayer}=templeRitualTargets(player),now=clock();
    if(kind==='prayer'&&(!prayer||incense))return fail('TEMPLE_DISTANCE');
    const blocked=(x,z)=>templeBlocked(x,z)||npcBlocked(x,z,.31,player)||templeReserved(x,z,.31,occupancy,player.id,player)||
      templeReserved(x,z,.31,stations,player.id,player)||templeOfferingBlocked(storage.templeOfferings,x,z,.31,player,now)||
      [...room.players.values()].some(p=>p!==player&&Math.hypot(p.x-x,p.z-z)<.69);
    let pad,path,length=Infinity;
    for(const candidate of cushions){
      const direct=Math.hypot(player.x-candidate.x,player.z-candidate.z);
      if(direct>=length||occupancy[candidate.id]&&occupancy[candidate.id]!==player.id||blocked(candidate.x,candidate.z))continue;
      const route=direct<.04?[]:planTapRoute(player,candidate,blocked,TEMPLE_WALK_BOUNDS);
      if(!route)continue;
      let travel=0,previous=player;
      const points=route.map(point=>{
        travel+=Math.hypot(point.x-previous.x,point.z-previous.z);previous=point;
        return {...point,distance:travel};
      });
      if(travel<length){pad=candidate;path=points;length=travel;}
    }
    if(cushions.length&&!pad&&(kind==='patriarch'||!standingPrayer))return fail('TEMPLE_OCCUPIED');
    const target={x:pad?.x??player.x,z:pad?.z??player.z,face:pad?.rotation??face};
    if(!pad)length=0;
    const arriveAt=now+Math.max(350,length*640);
    const action={id:pad?.id??kind,kind,token:randomUUID(),playerId:player.id,x:player.x,z:player.z,rotation:player.rotation??face,
      target,route:path,padId:pad?.id,weaponGround:templeWeaponPlacement(target,target.face,occupancy,player.id,null,blocked),startedAt:now,arriveAt,performAt:arriveAt+(player.templeGear?.weapon?950:0)};
    if(player.templeGear?.weapon&&!action.weaponGround)return fail('TEMPLE_OCCUPIED');
    if(validateOnly)return {ok:true};
    activate(player,action);return {ok:true,token:action.token};
  }
  function reshapeRibbon(player,action,at){
    const record={id:action.token,slot:action.ribbonSlot,at,wish:privateActions.get(player.id)?.wish};
    const owner=player.accountId,previous=storage.templeRibbons,recent=storage.templePrayerLast;
    record.createdAt=at;record.expiresAt=expires(record);
    storage.templeRibbons=[...activeRibbons(at),{id:record.id,slot:record.slot,at,createdAt:at,expiresAt:record.expiresAt,
      ...(owner?{accountId:owner}:{})}];
    if(owner)storage.templePrayerLast={...recent,[owner]:record};
    try{persist();}catch{storage.templeRibbons=previous;storage.templePrayerLast=recent;return null;}
    updateRibbonExpiry();
    if(!owner)guestRibbons.set(player.id,record);
    return record;
  }
  function placeOffering(player,action,now){
    if(placements.has(player.id))return false;
    const kind=action.kind==='hallIncense'?'incense':action.kind;
    const offset=kind==='ribbon'?TEMPLE_RIBBON_ATTACH:kind==='incense'?TEMPLE_INCENSE_PLACE:kind==='lotus'?TEMPLE_LANTERN_CONTACT:ALTAR_OFFERING_CONTACT[kind];
    if(offset==null)return false;
    const at=action.contactAt??(action.performAt+offset);
    if(now<at||action.returnAt<at)return false;
    const altarSpot=TEMPLE_ALTAR_OFFERINGS[action.id];
    if(altarSpot&&(stations[action.id]!==player.id||activeOfferings(now).some(entry=>entry.station===action.id)||
      Math.hypot(player.x-altarSpot.x,player.z-altarSpot.z)>.06)){
      placements.set(player.id,{error:'TEMPLE_OCCUPIED'});return true;
    }
    if(kind==='ribbon'){
      const ribbon=reshapeRibbon(player,action,at);
      placements.set(player.id,ribbon?{ribbon}:{error:'PERSISTENCE_FAILED'});
      action.placedAt=ribbon?at:null;
    }else if(shop&&consumables[kind]){
      const owner=accountFor(player),draft=privateActions.get(player.id);
      const indoorIncense=action.kind==='hallIncense';
      const result=owner&&owner.profileId===draft?.profileId&&(!draft.free||shop.templeAdmin(owner))?
        shop.useOffering(owner,consumables[kind],{id:action.token,station:action.id,wish:draft.wish,at,grantedAt:now,
          ...(indoorIncense?{point:action.incensePoint,expiresAt:at+600_000}:{
            expiresAt:kind==='lotus'?at+lanternLife:kind==='candle'?at+300_000:kind==='flowers'?at+flowerLife:undefined,
            ...(kind==='lotus'?{releasedAt:at,characterName:player.name??null,ownerAccountId:player.accountId??null,launch:templeLanternLaunch(action.target??action.id)}:{})
          })},stageActivity):
        fail(emptyStock[kind]??'TEMPLE_NO_OFFERING');
      placements.set(player.id,result.ok?{wish:draft.wish,at,xp:result.xp,baseXp:result.baseXp}:{error:result.error});
      action.placedAt=result.ok?at:null;
      if(result.ok){
        onInventory(owner);
        if(kind==='lotus')updateLanternExpiry();
        else if(kind==='incense'&&!indoorIncense){
          effects.push({kind,id:action.token,at,count:action.count,station:action.id,point:action.incensePoint});
          if(effects.length>42)effects.shift();
        }else offeringExpiry();
      }
    }else{
      effects.push({kind,id:action.token,at,count:action.count,station:action.id,point:action.incensePoint});
      if(effects.length>42)effects.shift();
      placements.set(player.id,{});action.placedAt=at;
    }
    return true;
  }
  function latestRibbon(player){
    if(!templeNearRibbon(player.x,player.z))return fail('TEMPLE_DISTANCE');
    const ribbon=player.accountId?storage.templePrayerLast?.[player.accountId]:guestRibbons.get(player.id);
    if(!ribbon)return fail('TEMPLE_NO_RIBBON');
    const now=clock(),expired=expires(ribbon)<=now;
    return {ok:true,ribbon,expired,visible:!expired&&activeRibbons(now).some(r=>r.id===ribbon.id)};
  }
  function castFishing(action,spot,at){
    for(const key of ['fishIndex','hookedAt','fight','fishReady','resultAt','endAt','fishNoticeAt','lostAt','inputAt'])delete action[key];
    action.performAt=at;action.earlyHooks=0;
    action.biteAt=at+TEMPLE_FISH_CAST_MS+random(fishWait[0],fishWait[1]+1);
    action.expiresAt=action.biteAt+TEMPLE_FISH_HOOK_MS;
    const reserved=new Set([...actions.values()].filter(a=>a!==action&&a.kind==='fishing').map(a=>a.fishIndex));
    const x=spot.x+Math.sin(spot.face)*4.55,z=spot.z+Math.cos(spot.face)*4.55;
    let nearest=Infinity;
    for(let index=0;index<KOI_COUNT;index++){
      if(reserved.has(index))continue;
      const fish=sampleTempleKoi(index,(action.biteAt-epoch)/1000),distance=(fish.x-x)**2+(fish.z-z)**2;
      if(distance<nearest){nearest=distance;action.fishIndex=index;}
    }
  }
  function finishFishing(player,action,result,now){
    delete action.fight;delete action.hookedAt;
    if(result==='caught'){
      action.resultAt=now;
      action.fishNoticeAt=now+2400;
    }else{
      action.lostAt=now;
      notify(player.id,{kind:'fishing',id:action.token,at:now,success:false});
    }
  }
  function advanceFishing(player,action,now){
    action.fight=templeAdvanceFishing(action.fight,action.hookedAt,Math.min(now,action.expiresAt),action.fishIndex??0);
    if(action.fight.progress>=1)finishFishing(player,action,'caught',now);
    else if(action.fight.tension>=1||now>=action.expiresAt)finishFishing(player,action,'lost',now);
  }
  function handleInput(player,command,data={}){
    const a=actions.get(player.id),now=clock();
    if(!a||a.returnAt!=null)return fail('TEMPLE_BUSY');
    if(a.kind==='fishing'){
      const phase=templeFishingPhase(a,now);
      if(command==='fishAgain'&&['lost','ready'].includes(phase)){
        castFishing(a,a.target??templeStation(a.id),now);publish();return {ok:true};
      }
      if(command==='fishHold'&&phase==='fight'&&typeof data.held==='boolean'){
        if(a.fight.held===data.held)return {ok:true};
        advanceFishing(player,a,now);
        if(a.fight)a.fight.held=data.held;
        publish();return {ok:true};
      }
      if(command!=='fishHook'||now<(a.inputAt??0)+170||phase==='cast')return fail('TEMPLE_BUSY');
      if(phase==='bite'&&now<a.expiresAt){
        a.inputAt=now;a.hookedAt=now;a.expiresAt=now+TEMPLE_FISH_FIGHT_MS;
        a.fight={cursor:.5,progress:.26,tension:0,held:false,at:now};
      }else if(phase==='nibble'||phase==='wait'){
        a.inputAt=now;
        if(++a.earlyHooks>=3)finishFishing(player,a,'lost',now);
        else if(phase==='nibble'){a.biteAt+=1200;a.expiresAt=a.biteAt+TEMPLE_FISH_HOOK_MS;}
      }else return fail('TEMPLE_BUSY');
      publish();return {ok:true};
    }
    if(a.kind!=='fortune'||command!=='shake'||a.resultAt||now<a.performAt+1050||now-(a.inputAt??0)<210)return fail('TEMPLE_BUSY');
    a.progress=Math.min(1,(a.progress??0)+.17);
    a.inputAt=now;
    if(a.progress>=TEMPLE_SHAKE_TARGET){
      a.resultAt=now;a.endAt=now+3250;
      privateActions.set(player.id,{text:TEMPLE_FORTUNES[random(TEMPLE_FORTUNES.length)]});
    }
    publish();return {ok:true};
  }
  function cancel(player){
    const a=actions.get(player.id),now=clock();
    if(!a)return fail('TEMPLE_BUSY');
    if(a.returnAt)return {ok:true};
    if(a.incenseSteps){
      if(now<a.arriveAt){release(player);return {ok:true};}
      // Capture the last validated root so Q never jumps across the burner.
      a.returnAt=now;
      beginIncenseRetreat(player,a,now);
      publish();return {ok:true};
    }
    if(now>=a.arriveAt){
      const age=now-a.performAt;
      const stop={sweep:480,fishing:900,fortune:900,planting:900,ribbon:1250,lotus:850,candle:900,flowers:900,prayer:a.padId?2100:1350,patriarch:1350,
        incense:1550,hallIncense:1550,bell:age<TEMPLE_BELL_IMPACT?1450:Math.max(1500,5500-age+850),
        drum:970};
      if(Object.hasOwn(stop,a.kind)){
        const nextStrike=a.kind==='drum'&&TEMPLE_DRUM_STRIKES.find(hit=>hit.at>=age&&hit.at-age<=210);
        a.stopContactAt=nextStrike?.at;
        a.returnAt=now;a.endAt=now+stop[a.kind]+(nextStrike?nextStrike.at-age:0);
        if(a.kind==='sweep')a.cancelled=true;
        publish();return {ok:true};
      }
    }
    release(player);return {ok:true};
  }
  function incenseBlocked(x,z,r,from){
    return templeIncenseReserved(x,z,r,stations.incense,from?.id,from);
  }
  function pathClear(player,point,now){
    return !templeBlocked(point.x,point.z)&&!npcBlocked(point.x,point.z,.31,player)&&
      !templeReserved(point.x,point.z,.31,occupancy,player.id,player)&&!templeReserved(point.x,point.z,.31,stations,player.id,player)&&
      !templeOfferingBlocked(storage.templeOfferings,point.x,point.z,.31,player,now)&&
      ![...room.players.values()].some(other=>other!==player&&Math.hypot(other.x-point.x,other.z-point.z)<.64);
  }
  function beginIncenseRetreat(player,action,now){
    const {pray}=action.incenseSteps,from={x:player.x,z:player.z};
    const points=[pray,{x:from.x+.73,z:from.z},{x:from.x+.61,z:from.z-1.08},{x:from.x+.61,z:from.z+1.08}];
    const to=points.find(point=>Math.hypot(point.x-from.x,point.z-from.z)>.22&&
      Array.from({length:9},(_,i)=>({x:from.x+(point.x-from.x)*(i+1)/9,z:from.z+(point.z-from.z)*(i+1)/9}))
        .every(sample=>pathClear(player,sample,now)))??from;
    const at=now+140;action.endAt=at+(to===from?350:900);action.retreat={at,end:action.endAt,from,to,face:player.rotation??action.incenseSteps.stand.face};
  }
  function sweepContact(batch,action,player,now){
    const current=templeSweepStroke(action,now,player),previous=sweepSamples.get(player.id);
    if(previous&&now-previous.at<95)return false;
    sweepSamples.set(player.id,{...current,at:now});
    if(!previous?.contact||!current.contact||previous.cycle!==current.cycle)return false;
    const dx=current.x-previous.x,dz=current.z-previous.z,distance=Math.hypot(dx,dz);
    if(distance<.011||distance>.78)return false;
    let changed=false;
    for(const [i,initial] of batch.leaves.entries()){
      const move=batch.moves[i],blend=move?templeEase((now-move.at)/330):0;
      if(move?.collected||(initial.fallAt??0)>now)continue;
      const prior=move?Object.fromEntries(['x','z','angle'].map(key=>[key,move.from[key]+(move.to[key]-move.from[key])*blend])):initial;
      const fraction=Math.max(0,Math.min(1,((prior.x-previous.x)*dx+(prior.z-previous.z)*dz)/distance**2));
      if(Math.hypot(prior.x-previous.x-fraction*dx,prior.z-previous.z-fraction*dz)>.28+initial.size*.48)continue;
      const slide=Math.min(.36,.10+distance*1.22);
      const x=prior.x+dx/distance*slide+(current.x-prior.x)*.20;
      const z=prior.z+dz/distance*slide+(current.z-prior.z)*.20;
      if(templeBlocked(x,z,.06)||templeGround(x,z)>.08||Math.hypot(x-batch.tree.x,z-batch.tree.z)>(batch.tree.leafRadius??TEMPLE_SWEEP_RADIUS))continue;
      batch.moves[i]={from:prior,to:{x,z,angle:prior.angle+current.side*.37},at:now,collected:true};action.collected=(action.collected??0)+1;changed=true;
    }
    return changed;
  }
  function stepSweeper(batch,action,player,now){
    if(action.step&&now>=action.step.end){
      Object.assign(player,{x:action.step.toX,z:action.step.toZ});
      delete action.step;return true;
    }
    if(action.step){
      const {x,y,z,rotation}=sampleTempleAction(action,now);
      Object.assign(player,{x,y,z,rotation,lastMoveAt:now});return false;
    }
    if(action.returnAt||now>=action.endAt-TEMPLE_SWEEP_RETURN)return false;
    const stroke=templeSweepStroke(action,now,player);
    if(stroke.cycle%2!==1||stroke.phase<1350||stroke.phase>1520||action.stepCycle===stroke.cycle)return false;
    action.stepCycle=stroke.cycle;
    const rotation=player.rotation??0,x=player.x+Math.sin(rotation)*.23,z=player.z+Math.cos(rotation)*.23;
    if(Math.hypot(x-batch.tree.x,z-batch.tree.z)>(batch.tree.leafRadius??TEMPLE_SWEEP_RADIUS)-.46||templeBlocked(x,z)||npcBlocked(x,z,.33,player)||
      templeReserved(x,z,.31,occupancy,player.id,player)||templeReserved(x,z,.31,stations,player.id,player)||
      [...room.players.values()].some(p=>p!==player&&Math.hypot(p.x-x,p.z-z)<.71))return false;
    action.step={x:player.x,z:player.z,toX:x,toZ:z,rotation,at:now,end:now+290};return true;
  }
  function gardenInRange(player,id){
    const garden=TEMPLE_PLANT_GARDENS.find(g=>g.id===id);
    return garden&&(near(player,TEMPLE_STATIONS[id],.1)||templeGardenNear(garden,player))?garden:null;
  }
  function garden(player,data){
    if(!shop||!gardenInRange(player,data.id))return fail('TEMPLE_DISTANCE');
    const account=accountFor(player);
    indexPlants();
    if(indexedPlants!==storage.templePlants)return fail('PERSISTENCE_FAILED');
    const shown=new Set(visiblePlants.map(plant=>templePlantDisplayPlot(plant)?.id));
    const plots=TEMPLE_PLOTS.filter(p=>p.garden===data.id).map(p=>({...p,
      state:stations[p.id]?'reserved':shown.has(p.id)?'planted':'available'}));
    function view(){
      const list=(profilePlants.get(account?.profileId+'/'+data.id)??[]).slice().sort((a,b)=>b.plantedAt-a.plantedAt||b.plotId.localeCompare(a.plotId));
      const size=8,lastPage=Math.max(0,Math.ceil(list.length/size)-1);
      const page=Math.max(0,Math.min(lastPage,Number.isSafeInteger(data.page)?data.page:0));
      return {plots,totalPlants:gardenCounts.get(data.id)??0,overflowCount:Math.max(0,(gardenCounts.get(data.id)??0)-plots.filter(p=>p.state==='planted').length),ownedPlants:list.slice(page*size,(page+1)*size)
        .map(plant=>({...publicPlant(plant),owner:storage.profiles?.[account?.profileId]?.templeName??player.name})),
        page,lastPage,serverTime:clock()};
    }
    if(data.command==='seedBuy'){
      if(busy(player))return fail('TEMPLE_BUSY');
      const result=shop.purchaseSeed(account,data.seedId,data.requestId);
      return result.ok?{...result,...view()}:result;
    }
    if(data.command!=='plant')return {ok:true,...shop.viewGarden(account,clock()),...view()};
    if(busy(player))return fail('TEMPLE_BUSY');
    if(!account)return fail('AUTH_REQUIRED');
    const plot=plots.find(p=>p.id===data.plotId&&p.state==='available');
    if(!plot)return fail('TEMPLE_OCCUPIED');
    const {inventory,seeds,planting,administrator}=shop.viewGarden(account,clock()),seedId=data.seedId;
    if(planting.count>=planting.limit)return fail('TEMPLE_PLANT_LIMIT');
    const reserved=Array.from(privateActions.values()).filter(record=>record.seedId===seedId&&record.profileId===account.profileId).length;
    if(typeof seedId!=='string'||!administrator&&(!Object.hasOwn(inventory,seedId)||inventory[seedId]<=reserved))return fail('TEMPLE_NO_SEED');
    if(!seeds.some(seed=>seed.id===seedId&&seed.growthMs))return fail('ITEM_UNAVAILABLE');
    const point=templeStation(plot.id);
    const blocked=(x,z)=>templeBlocked(x,z)||npcBlocked(x,z,.31,player)||templeReserved(x,z,.31,stations,player.id,player)||
      [...room.players.values()].some(p=>p!==player&&Math.hypot(p.x-x,p.z-z)<.52);
    const route=planTapRoute(player,{x:point.x,z:point.z},blocked,TEMPLE_WALK_BOUNDS);
    if(!route)return fail('TEMPLE_DISTANCE');
    let distance=0;
    const path=route.map((p,i)=>{const prev=route[i-1]??player;distance+=Math.hypot(p.x-prev.x,p.z-prev.z);return {...p,distance};});
    const now=clock(),arriveAt=now+Math.max(500,Math.ceil(distance*275));
    const action={id:plot.id,kind:'planting',token:randomUUID(),playerId:player.id,x:player.x,z:player.z,
      rotation:player.rotation,startedAt:now,arriveAt,performAt:arriveAt,route:path,seedId};
    // Reserve a unique record without reusing an occupied physical plot.
    const plantId=storage.templePlants?.[plot.id]?plot.id+'~'+action.token:plot.id;
    privateActions.set(player.id,{profileId:account.profileId,seedId,plantId,free:administrator});
    activate(player,action);return {ok:true,token:action.token};
  }
  function startRhythm(player,session){
    rhythm.set(player.id,{start:session.action.activeAt,taps:new Set(),points:0,lastAt:0});
    session.action={...session.action,manual:true};
  }
  function tapRhythm(player){
    const round=rhythm.get(player.id),now=clock(),session=player.meditation;
    if(!round||session?.kind!=='fish'||session.action.stopAt!=null||now<round.start||now>=round.start+TEMPLE_RHYTHM_MS||now-round.lastAt<280)
      return fail('TEMPLE_BUSY');
    const beat=templeRhythm(round.start,now);
    round.lastAt=now;
    if(beat.index<TEMPLE_RHYTHM_MS/TEMPLE_BEAT&&!round.taps.has(beat.index)){
      round.taps.add(beat.index);round.points+=beat.points;
    }
    session.action={...session.action,hitAt:now};
    emit(null,{playerId:player.id,hitAt:now});
    return {ok:true,feedback:beat.label};
  }
  function stopRhythm(player,done=false){
    const round=rhythm.get(player?.id);
    if(!round)return;
    rhythm.delete(player.id);
    if(done){
      const now=clock(),token=`rhythm-${round.start}`;
      onProgress(player,'rhythm',token,now);
      notify(player.id,{kind:'rhythm',id:token,at:now,score:Math.round(round.points/(TEMPLE_RHYTHM_MS/TEMPLE_BEAT))});
    }
  }
  function tick(now,stopFish){
    let changed=false;
    indexPlants();
    if(now>=nextHarvest&&shop){
      const previous=storage.templePlants,result=shop.reconcileHarvest(now);
      if(result)for(const entry of result)harvestNotice(entry);
      if(previous!==storage.templePlants){indexPlants();changed=true;}
      if(now>=nextHarvest)nextHarvest=now+30_000;
    }
    if(now>=nextRibbonExpiry){
      storage.templeRibbons=activeRibbons(now);updateRibbonExpiry();changed=true;
      // Creation timestamps are persisted, so a failed cleanup write cannot restore an expired ribbon.
      try{persist();}catch{}
    }
    for(const [id,at] of Object.entries(cooldowns))if(at<=now){delete cooldowns[id];changed=true;}
    for(const batch of sweeping.values())if(batch.cooldownUntil&&batch.cooldownUntil<=now){
      batch.cooldownUntil=0;batch.closed=false;batch.cycle++;
      const fresh=templeLeaves(batch.tree,batch.cycle);
      batch.leaves=batch.leaves.map((leaf,i)=>batch.moves[i]?.collected&&fresh[i]?{...fresh[i],fallAt:now+2500+i*170}:leaf);
      batch.moves={};changed=true;
    }
    for(const [id,round] of rhythm){
      if(now<round.start+TEMPLE_RHYTHM_MS)continue;
      const player=room.players.get(id);
      if(player){stopRhythm(player,true);stopFish(player);}
      else rhythm.delete(id);
    }
    for(const [padId,id] of Object.entries(standingPads)){
      const player=room.players.get(id),pad=templePad(padId);
      if(player&&Math.hypot(player.x-pad.x,player.z-pad.z)<.61)continue;
      if(occupancy[padId]===id)delete occupancy[padId];
      delete standingPads[padId];changed=true;
    }
    for(const [id,action] of actions){
      const player=room.players.get(id);
      if(!player){release({id},false);guestRibbons.delete(id);changed=true;continue;}
      if(action.kind==='sweep'){
        const batch=sweeping.get(action.id);
        if(Math.hypot(player.x-batch.tree.x,player.z-batch.tree.z)>(batch.tree.leafRadius??TEMPLE_SWEEP_RADIUS)){release(player,false);changed=true;continue;}
        if(stepSweeper(batch,action,player,now))changed=true;
        if(sweepContact(batch,action,player,now))changed=true;
        if(now<action.endAt)continue;
        if(!action.cancelled)batch.closed=true;
        if(!action.cancelled&&action.collected&&onProgress(player,'sweep',action.token,action.endAt)===null)continue;
        release(player,false);if(!action.cancelled)notify(id,{kind:'sweep',id:action.token,at:now});
        changed=true;continue;
      }
      const point=sampleTempleAction(action,now);
      const {x,y,z,rotation}=point;
      if(TEMPLE_ALTAR_OFFERINGS[action.id]&&point.walking&&(npcBlocked(x,z,.31,player)||
        templeOfferingBlocked(storage.templeOfferings,x,z,.31,player,now)||
        templeReserved(x,z,.31,occupancy,id,player)||[...room.players.values()].some(other=>
          other!==player&&Math.hypot(other.x-x,other.z-z)<.57&&
          Math.hypot(other.x-player.x,other.z-player.z)>Math.hypot(other.x-x,other.z-z)))){
        release(player,false);notify(id,{kind:action.kind,id:action.token,error:'TEMPLE_DISTANCE'});changed=true;continue;
      }
      const incenseContact=action.incenseSteps&&!action.retreat&&now>=action.contactAt;
      if((action.padId||action.incenseSteps||action.indoorIncenseApproach)&&
        (point.walking||incenseContact)&&!pathClear(player,point,now)){
        if(action.incenseSteps&&action.retreat){
          const safe={x:player.x,z:player.z};action.retreat={...action.retreat,from:safe,to:safe};
        }else if(action.incenseSteps&&now>=action.arriveAt){
          action.returnAt=now;beginIncenseRetreat(player,action,now);
        }else release(player,false);
        changed=true;continue;
      }
      Object.assign(player,{x,y,z,rotation,lastMoveAt:now});
      if(action.incenseSteps&&!action.retreat&&now>=action.contactAt+430){
        const placed=placeOffering(player,action,now);
        if(placed)changed=true;
        beginIncenseRetreat(player,action,now);changed=true;
      }
      const kind=action.kind==='hallIncense'?'incense':action.kind;
      const activeUntil=Math.min(now,action.returnAt??now);
      if(kind==='patriarch'){
        for(let index=action.bowsCompleted??0;;index++){
          const at=action.performAt+TEMPLE_PATRIARCH_START+(index+1)*TEMPLE_PATRIARCH_CYCLE;
          if(activeUntil<at||onProgress(player,'bow',action.token+':'+index,at)===null)break;
          action.bowsCompleted=index+1;
        }
      }
      if(['bell','drum','prayer'].includes(kind)&&!action.cultivationCredited){
        const at=action.performAt+({bell:TEMPLE_BELL_IMPACT,drum:TEMPLE_DRUM_IMPACT,prayer:6900}[kind]);
        if(activeUntil>=at)action.cultivationCredited=onProgress(player,kind,action.token,at)!==null;
      }
      if(placeOffering(player,action,now))changed=true;
      if(kind==='fishing'&&!action.returnAt){
        if(action.fight){
          if(now-action.fight.at>=90||now>=action.expiresAt){advanceFishing(player,action,now);changed=true;}
        }else if(action.fishNoticeAt&&now>=action.fishNoticeAt){
          if(onProgress(player,'fish',action.token+':'+action.resultAt,action.fishNoticeAt)===null)continue;
          storage.templeReleasedFish??={};storage.templeReleasedFish[action.fishIndex]={fishIndex:action.fishIndex,characterName:player.name??'Khách viếng chùa',ownerAccountId:player.accountId??null,ownerPlayerId:player.id,at:now};
          try{persist();}catch{}
          delete action.fishNoticeAt;action.fishReady='ready';
          notify(id,{kind,id:action.token,at:now,success:true,fishIndex:action.fishIndex});changed=true;
        }else if(!action.fishReady&&!action.resultAt&&!action.lostAt&&now>=action.expiresAt){
          finishFishing(player,action,'lost',now);changed=true;
        }
        continue;
      }
      const timedInput=kind==='fortune';
      if(timedInput&&!action.endAt&&now>=action.expiresAt){action.returnAt=now;action.endAt=now+900;changed=true;continue;}
      if(timedInput&&!action.endAt||now<(action.endAt??(action.performAt+TEMPLE_ACTIVITY_LENGTH[action.kind])))continue;
      if(['drum','bell','fortune'].includes(kind)&&(!action.returnAt||kind==='fortune'))cooldowns[action.id]=now+TEMPLE_TOOL_COOLDOWN;
      if(action.returnAt&&!placements.has(id)){release(player,false);changed=true;continue;}
      const event={kind,id:action.token,at:now,count:action.count,...placements.get(id)};
      if(kind==='fortune')event.text=privateActions.get(id)?.text;
      else if(kind==='planting'){
        const record=privateActions.get(id);
        const owner=accountFor(player);
        const result=owner?.profileId===record.profileId&&(!record.free||shop.templeAdmin(owner))?
          shop.plantSeed(owner,action.seedId,record.plantId,now,stageActivity,action.token):fail('AUTH_REQUIRED');
        if(!result.ok)event.error=result.error;else{event.plant=publicPlant(result.plant);event.inventory=result.inventory;onInventory(owner);}
      }
      release(player,false);if(kind!=='prayer'&&kind!=='patriarch')notify(id,event);changed=true;
    }
    while(effects.length&&now-effects[0].at>600_000){effects.shift();changed=true;}
    if(now>=nextLanternExpiry){
      const previous=storage.templeLanterns;
      storage.templeLanterns=activeLanterns(now);changed=true;
      try{persist();updateLanternExpiry();}catch{storage.templeLanterns=previous;nextLanternExpiry=now+5000;}
    }
    if(now>=nextOfferingExpiry){
      const previous=storage.templeOfferings,oldIncense=storage.templeIndoorIncense;
      storage.templeOfferings=activeOfferings(now);changed=true;
      storage.templeIndoorIncense=activeIndoorIncense(now);
      try{persist();offeringExpiry();}catch{
        storage.templeOfferings=previous;storage.templeIndoorIncense=oldIncense;nextOfferingExpiry=now+5000;
      }
    }
    if(changed)publish();
  }
  const isSweeping=player=>actions.get(player?.id)?.kind==='sweep';
  const canMove=(player,x,z)=>{
    if(!isSweeping(player))return !player.templeAction;
    const action=actions.get(player.id),{tree}=sweeping.get(action.id);
    const elapsed=clock()-action.performAt;
    if(Math.hypot(player.x-x,player.z-z)>.004&&(elapsed<TEMPLE_SWEEP_READY||action.returnAt||action.step||clock()>action.endAt-TEMPLE_SWEEP_RETURN))return false;
    return Math.hypot(x-tree.x,z-tree.z)<=(tree.leafRadius??TEMPLE_SWEEP_RADIUS);
  };
  return {snapshot,begin,cancel,handleInput,garden,incenseBlocked,validateStanding:(player,kind)=>beginStanding(player,kind,true),
    claimStandingPad(player,id){if(standingPads[id]===player.id){delete standingPads[id];publish();}},lanternStock,useFromInventory,latestRibbon,isSweeping,canMove,release,
    forget(player){
      let changed=release(player,false);
      for(const [padId,id] of Object.entries(standingPads))if(id===player.id){
        if(occupancy[padId]===id)delete occupancy[padId];
        delete standingPads[padId];changed=true;
      }
      if(changed)publish();
      guestRibbons.delete(player.id);
    },startRhythm,tapRhythm,stopRhythm,tick,
    blocked:(x,z,r,player)=>templePondReserved(x,z,r,actions,player.id,player)||incenseBlocked(x,z,r,player)||templeReserved(x,z,r,stations,player.id,player)||
      templeOfferingBlocked(storage.templeOfferings,x,z,r,player,clock())};
}
