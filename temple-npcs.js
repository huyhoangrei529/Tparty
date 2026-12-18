import {findWalkPath} from './public/js/shared.js';
import {TEMPLE_PADS,TEMPLE_OUTDOOR_PADS,TEMPLE_WALK_BOUNDS,templeBlocked,templeGround,templeReserved} from './public/js/temple-layout.js';
import {createMeditationSession,meditationPhase,updateMeditationSession} from './public/js/meditation-session.js';
import {TEMPLE_NPC_COUNT,TEMPLE_NPC_INTERVAL,TEMPLE_PILGRIM_ROUTES,createTempleNpcIndex,sampleTempleNpc,templeNpcId} from './public/js/temple-npc-motion.js';

const heading=-Math.PI/2,stanceOffset=1.02;
const nearbyCushions=new Map(TEMPLE_PILGRIM_ROUTES.filter(route=>route.pad).map(({pad})=>[
  pad.id,(pad.outdoor?TEMPLE_OUTDOOR_PADS:TEMPLE_PADS)
    .filter(p=>p.area===pad.area&&Math.hypot(p.x-pad.x,p.z-pad.z)<8)
    .sort((a,b)=>Math.hypot(a.x-pad.x,a.z-pad.z)-Math.hypot(b.x-pad.x,b.z-pad.z))
]));
const precision=n=>Math.round(n*1000)/1000;

export function createTempleNpcs(occupancy,clock=Date.now){
  const npcIndex=createTempleNpcIndex(),bodyIndex=createTempleNpcIndex(),placed=[];
  const actors=Array.from({length:TEMPLE_NPC_COUNT},(_,i)=>{
    const route=TEMPLE_PILGRIM_ROUTES[i%TEMPLE_PILGRIM_ROUTES.length];
    const point=i%2?0:Math.min(1,route.points.length-1);
    const [x,z]=route.points[point];
    const options=Array.from({length:40},(_,j)=>{
      const gap=j===0?0:.65+.075*j,angle=(i+j)*2.399963;
      return {x:x+gap*Math.cos(angle),z:z+gap*Math.sin(angle)};
    });
    const start=options.find(p=>!templeBlocked(p.x,p.z,.39)&&placed.every(q=>Math.hypot(p.x-q.x,p.z-q.z)>.85));
    if(!start)throw new Error('Invalid temple visitor spawn '+i);
    placed.push(start);
    return {id:templeNpcId(i),i,...start,rotation:heading,route,point:Math.min(point+1,route.points.length-1),direction:1,activity:'walk',activityAt:clock(),
      speed:1.31+(i*23%37)/85,retryAt:0};
  });
  let last=clock(),frame;
  const blocked=(x,z,r,from,ignore)=>npcIndex.blocked(x,z,r,clock(),from,ignore);
  function snapshot(now=clock()){
    return {at:now,actors:actors.map(a=>{
      const pose=sampleTempleNpc(a,now);
      const posture=!a.session||pose.phase==='approach'?'standing':pose.prostration?
        (pose.prostration.bow>.1?'prostrating':'kneeling'):'seated';
      return {id:a.id,x:precision(pose.x),z:precision(pose.z),y:precision(pose.y??templeGround(pose.x,pose.z)),
        rotation:precision(pose.rotation),activity:a.activity,activityAt:a.activityAt,posture,session:a.session??null};
    })};
  }
  function tick(players,now=clock(),activityBlocked=()=>false){
    const dt=Math.min(.23,Math.max(0,(now-last)/1000));last=now;
    const humans=[...players].map(p=>{
      const pose=p.meditation?sampleTempleNpc({session:p.meditation},now):p;
      return {id:p.id,x:pose.x,z:pose.z,rotation:pose.rotation,session:p.meditation};
    });
    bodyIndex.update([...actors,...humans]);
    let occupancyChanged=false,planned=false;
    for(const actor of actors){
      const {route}=actor;
      if(actor.session){
        let phase=meditationPhase(actor.session,now);
        if(phase==='standing'){
          if(occupancy[actor.session.id]===actor.id){delete occupancy[actor.session.id];occupancyChanged=true;}
          const pose=sampleTempleNpc(actor,now);
          actor.x=pose.x;actor.z=pose.z;actor.rotation=pose.rotation;actor.session=null;
          actor.activity='walk';actor.activityAt=now;actor.direction=-1;actor.point=route.points.length-2;
          bodyIndex.update([...actors,...humans]);
        }else{
          if(now>=actor.until){
            if(phase==='prostrate')actor.session=updateMeditationSession(actor.session,'stop',now);
            phase=meditationPhase(actor.session,now);
            if(phase==='idle')actor.session=updateMeditationSession(actor.session,'stand',now);
          }
          const pose=sampleTempleNpc(actor,now);
          actor.x=pose.x;actor.z=pose.z;actor.rotation=pose.rotation;
        }
        continue;
      }
      if(actor.activity!=='walk'){
        if(now<actor.until)continue;
        actor.activity='walk';actor.activityAt=now;actor.direction=-1;actor.point=route.points.length-2;
      }
      const routeEnd=route.points.length-1;
      const wantsPad=route.pad&&actor.point===routeEnd&&actor.direction===1;
      if(wantsPad&&(!actor.pad||occupancy[actor.pad.id])){
        actor.pad=nearbyCushions.get(route.pad.id).find(p=>!occupancy[p.id]&&!templeBlocked(p.x+stanceOffset,p.z,.34));
        actor.detour=null;
      }
      const [tx,tz]=wantsPad&&actor.pad?[actor.pad.x+stanceOffset,actor.pad.z]:route.points[actor.point];
      const goal={x:tx,z:tz},target=actor.detour?.[0]??goal;
      const dx=target.x-actor.x,dz=target.z-actor.z,gap=Math.hypot(dx,dz);
      if(gap<.13){
        if(actor.detour?.length){actor.detour.shift();continue;}
        if(actor.point===routeEnd&&actor.direction===1){
          const pad=actor.pad;
          if(wantsPad){
            const available=pad&&!occupancy[pad.id]&&[-.30,.16,.65,1.02].every(offset=>
              !bodyIndex.blocked(pad.x+offset,pad.z,.37,now,null,actor.id));
            if(!available){actor.pad=null;actor.direction=-1;actor.point=routeEnd-1;continue;}
            actor.rotation=heading;
            const stance={x:pad.x+stanceOffset,z:pad.z,rotation:heading};
            let session=createMeditationSession(pad,actor,now,route.action==='prostrate'?[stance]:null,true);
            if(route.action==='sit')session=updateMeditationSession(session,'start',session.seatedAt);
            actor.session=session;actor.until=route.action==='prostrate'?session.seatedAt+22_000:session.action.endAt+3200;
            occupancy[pad.id]=actor.id;occupancyChanged=true;
          }else{
            if(route.action!=='pause'&&route.action!=='sweep')actor.rotation=heading;
            actor.until=now+5200+(actor.i%8)*390;
          }
          actor.activity=route.action;actor.activityAt=now;continue;
        }
        if(actor.point===0)actor.direction=1;
        actor.point+=actor.direction;continue;
      }
      const angle=Math.atan2(dx,dz),travel=Math.min(gap,actor.speed*dt);
      const staticBlocked=(x,z)=>templeBlocked(x,z,.34)||activityBlocked(x,z,.34,actor)||templeReserved(x,z,.33,occupancy,actor.id,actor);
      const clear=(x,z)=>!staticBlocked(x,z)&&!bodyIndex.blocked(x,z,.34,now,actor,actor.id);
      const ahead=Math.min(gap,.61);
      for(const turn of [0,.60,-.60,1.07,-1.07]){
        const rotation=angle+turn,sin=Math.sin(rotation),cos=Math.cos(rotation);
        const x=actor.x+sin*travel,z=actor.z+cos*travel;
        if(travel>.001&&clear(x,z)&&clear(actor.x+sin*ahead,actor.z+cos*ahead)){
          actor.x=x;actor.z=z;actor.rotation=rotation;actor.lastMoved=now;break;
        }
      }
      if(actor.lastMoved!==now&&now-(actor.lastMoved??actor.activityAt)>700&&now>=actor.retryAt&&!planned){
        actor.retryAt=now+1900+(actor.i%5)*220;planned=true;
        const margin=7;
        const bounds={...TEMPLE_WALK_BOUNDS,step:.54,maxNodes:3900,
          minX:Math.max(TEMPLE_WALK_BOUNDS.minX,Math.min(actor.x,tx)-margin),maxX:Math.min(TEMPLE_WALK_BOUNDS.maxX,Math.max(actor.x,tx)+margin),
          minZ:Math.max(TEMPLE_WALK_BOUNDS.minZ,Math.min(actor.z,tz)-margin),maxZ:Math.min(TEMPLE_WALK_BOUNDS.maxZ,Math.max(actor.z,tz)+margin)};
        actor.detour=findWalkPath(actor,goal,(x,z)=>!clear(x,z),bounds);
      }
    }
    frame=snapshot(now);npcIndex.update(frame.actors);
    return {frame,occupancyChanged};
  }
  frame=snapshot();npcIndex.update(frame.actors);
  return {blocked,tick,snapshot:()=>frame};
}

