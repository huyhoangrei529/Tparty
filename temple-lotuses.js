import {randomInt,randomUUID} from 'node:crypto';
import {missionPeriod} from './missions.js';
import {TEMPLE_BOUNDS,TEMPLE_GATE_X,TEMPLE_SPAWN,TEMPLE_PLANT_GARDENS,templeBlocked,templeGround,templeOutdoorWorship} from './public/js/temple-layout.js';
import {LOTUS_REACH} from './public/js/temple-lotus-layout.js';
import {BOARD_TABLES} from './public/js/board-game-layout.js';

const MINUTE=60_000,RED_HOURS=[3,9,15,18,21];
const cap={gold:10,red:5};
let reachable;
// Traverse connected outdoor ground from the entrance; sample each connecting edge.
export function lotusSpawnLocations(){
  if(reachable)return reachable;
  const step=2, origin=TEMPLE_SPAWN, queue=[[0,0]],visited=new Set(['0,0']);
  const points=[];
  const open=(x,z)=>!templeBlocked(x,z,.45)&&templeGround(x,z)===0;
  for(let index=0;index<queue.length;index++){
    const [a,b]=queue[index],x=origin.x+a*step,z=origin.z+b*step;
    if(x<TEMPLE_GATE_X-2&&x>TEMPLE_BOUNDS.minX+2&&Math.abs(z)<TEMPLE_BOUNDS.maxZ-2&&!templeOutdoorWorship(x,z)&&
      !TEMPLE_PLANT_GARDENS.some(g=>Math.hypot(x-g.x,z-g.z)<g.radius+1)&&!BOARD_TABLES.some(t=>Math.hypot(x-t.x,z-t.z)<5.1))points.push({x,z,y:0});
    for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
      const key=`${a+dx},${b+dz}`;if(visited.has(key))continue;
      if(![.25,.5,.75,1].every(t=>open(x+dx*step*t,z+dz*step*t)))continue;
      visited.add(key);queue.push([a+dx,b+dz]);
    }
  }
  reachable=points;return points;
}
export function createTempleLotuses({state,shop,persist,clock=Date.now,random=randomInt,locations=lotusSpawnLocations(),goldInterval=[3*MINUTE,8*MINUTE]}){
  const [min,max]=goldInterval;
  const interval=()=>random(min,max+1);
  const read=()=>state.templeCollectibleLotuses??{flowers:[],nextGoldAt:null,lastRedEvent:null};
  const snapshot=(now=clock())=>read().flowers.filter(f=>f.expiresAt==null||f.expiresAt>now);
  function commit(next,profileId,wallet){
    const previous=state.templeCollectibleLotuses,oldWallet=state.wallets?.[profileId];
    state.templeCollectibleLotuses=next;
    if(profileId)state.wallets[profileId]=wallet;
    try{persist();}catch(error){if(previous===undefined)delete state.templeCollectibleLotuses;else state.templeCollectibleLotuses=previous;
      if(profileId)state.wallets[profileId]=oldWallet;throw error;}
  }
  function spawn(flowers,type,count,expiresAt,eventId){
    for(let i=0;i<count;i++){
      let candidates=locations.filter(p=>flowers.every(f=>Math.hypot(p.x-f.x,p.z-f.z)>=6));
      // Favor different regions of the grounds within each wave.
      const spread=candidates.filter(p=>flowers.filter(f=>f.eventId===eventId).every(f=>Math.hypot(p.x-f.x,p.z-f.z)>=20));
      if(spread.length)candidates=spread;
      if(!candidates.length)break;
      flowers.push({...candidates[random(0,candidates.length)],id:randomUUID(),type,expiresAt,eventId});
    }
  }
  function tick(now=clock()){
    const previous=read(),flowers=snapshot(now).slice(),next={...previous,flowers};
    let changed=flowers.length!==previous.flowers.length;
    if(next.nextGoldAt==null||next.nextGoldAt<=now){
      if(next.nextGoldAt!=null){const space=cap.gold-flowers.filter(f=>f.type==='gold').length;if(space>0)spawn(flowers,'gold',random(1,space+1),null,randomUUID());}
      next.nextGoldAt=now+interval();changed=true;
    }
    const day=missionPeriod(now).start;
    const event=RED_HOURS.map(h=>day+h*60*MINUTE).find(at=>now>=at&&now<at+15*MINUTE);
    if(event!==undefined&&(next.lastRedEvent==null||event>next.lastRedEvent)){
      next.lastRedEvent=event;spawn(flowers,'red',random(1,cap.red+1),event+15*MINUTE,event);changed=true;
    }
    if(changed)commit(next);
    return changed;
  }
  function collect(account,player,id,now=clock()){
    if(!account||!player||player.accountId!==account.accountId||!player.templeEntered)return {ok:false,error:'AUTH_REQUIRED'};
    const previous=read(),flower=previous.flowers.find(f=>f.id===id);
    if(!flower||flower.expiresAt!=null&&flower.expiresAt<=now)return {ok:false,error:'LOTUS_UNAVAILABLE'};
    if(!Number.isFinite(player.x)||!Number.isFinite(player.z)||Math.hypot(player.x-flower.x,player.z-flower.z)>LOTUS_REACH)return {ok:false,error:'LOTUS_DISTANCE'};
    const currency=flower.type==='gold'?'copper':'silver',amount=flower.type==='gold'?random(10,31):random(2,9);
    const wallet=shop.stageRewards(account,[{id:'lotus:'+flower.id,currency,amount,reason:'temple-lotus',createdAt:now}]);
    commit({...previous,flowers:previous.flowers.filter(f=>f.id!==id)},account.profileId,wallet);
    return {ok:true,type:flower.type,currency,amount};
  }
  return {tick,snapshot,collect};
}
