import {TEMPLE_BELL,TEMPLE_DRUM,TEMPLE_FISH,TEMPLE_GATE_X,TEMPLE_GUANYIN,TEMPLE_INCENSE,TEMPLE_OUTDOOR_PADS,TEMPLE_STATIONS,
  TEMPLE_PLANT_GARDENS,TEMPLE_PADS,TEMPLE_POND,TEMPLE_TOWER,templePavilionEntrance} from './temple-layout.js?v=20261218-07';
import {sampleMeditation} from './meditation-session.js?v=20261211-02';

const pi=Math.PI;
const pond=TEMPLE_POND,pondClearance=pond.radius+2.75;
const arc=(side,angles)=>angles.map(a=>[pond.x+pondClearance*Math.cos(a),side*pondClearance*Math.sin(a)]);
const cushion=(pad,action)=>({action,pad,points:[[pad.x+6,pad.z],[pad.x+1.02,pad.z]]});
export const TEMPLE_PILGRIM_ROUTES=[
  ...[-1,1].map(side=>({action:'pray',points:[[TEMPLE_GATE_X+5,side*1.1],[36,side*1.15],
    ...arc(side,[.12,.52,.93,1.4,1.8,2.27,2.70,3.0]),[-8.1,side*3],[-32,side*2.85],[-55,side*2.85]]})),
  {action:'sweep',points:[[41,8.1],[34,8.1],[27,8.2],[23.4,8.6]]},
  {action:'sweep',points:[[41,-8.1],[34,-8.1],[27,-8.2],[23.4,-8.6]]},
  ...[[TEMPLE_GUANYIN,1,'bow'],[TEMPLE_TOWER,-1,'pause']].map(([site,side,action])=>({action,points:[
    ...arc(side,[.14,.52,.93,1.30,pi/2]),[pond.x,side*20],[pond.x,site.z-side*(site.radius+1.4)]]})),
  ...[-1,1].map(s=>({action:'pause',points:[[57,s*47],[55,s*53],[45,s*54],[43,s*53]]})),
  ...TEMPLE_PLANT_GARDENS.map(g=>({action:'pause',points:[[-17.9,g.side*47.5],[-17.9,g.side*51.8],
    [g.x,g.side*51.8],[g.x,g.z-g.side*(g.halfZ-.66)]]})),
  {action:'pray',points:[[17.6,38.0],[20.1,42.5],[21.15,48.8],[22.7,51.6]]},
  ...[[TEMPLE_BELL,1,'bow'],[TEMPLE_DRUM,-1,'pause']].map(([site,side,action])=>({action,points:[
    ...arc(side,[2.20,2.47,2.75]),[-1.55,side*17],[-1.55,site.z],[templePavilionEntrance(site).x+.52,site.z]]})),
  cushion(TEMPLE_OUTDOOR_PADS[36],'sit'),cushion(TEMPLE_OUTDOOR_PADS[42],'prostrate'),
  cushion(TEMPLE_PADS[28],'sit'),cushion(TEMPLE_PADS[85],'prostrate'),
  {action:'incense',points:[[-5.6,2.8],[TEMPLE_INCENSE.x+2.2,1.54],[TEMPLE_STATIONS.incense.x,0]]},
  {action:'bow',points:[[-52,1.4],[-68,1.4],[-83,1.4],[TEMPLE_FISH.x+2.2,1.2]]}
];

export const TEMPLE_NPC_COUNT=36;
export const TEMPLE_NPC_INTERVAL=160;
export const templeNpcId=i=>'temple-npc-'+i;

export const sampleTempleNpc=(npc,now)=>npc.session?sampleMeditation(npc.session,now):npc;

function capsule(npc,now){
  const frame=sampleTempleNpc(npc,now);
  const entry=frame.entry??0,bow=frame.prostration?.bow??0;
  const dx=Math.sin(frame.rotation),dz=Math.cos(frame.rotation);
  const front=entry*(frame.prostration?.15+.95*bow:.21);
  return {x:frame.x-entry*.16*dx,z:frame.z-entry*.16*dz,
    endX:frame.x+front*dx,endZ:frame.z+front*dz,radius:.33+entry*(frame.prostration?.025:.055)};
}
function distance(shape,x,z){
  const dx=shape.endX-shape.x,dz=shape.endZ-shape.z,len=dx*dx+dz*dz;
  const t=len?Math.min(1,Math.max(0,((x-shape.x)*dx+(z-shape.z)*dz)/len)):0;
  return (x-shape.x-t*dx)**2+(z-shape.z-t*dz)**2;
}

export function createTempleNpcIndex(){
  const size=3,buckets=new Map();
  const key=(i,j)=>i*512+j;
  function update(actors){
    buckets.clear();
    for(const actor of actors){
      const {x,z,id}=actor,reach=actor.session?2.05:.92;
      const item={actor,id};
      for(let i=Math.floor((x-reach)/size);i<=Math.floor((x+reach)/size);i++){
        for(let j=Math.floor((z-reach)/size);j<=Math.floor((z+reach)/size);j++){
          const k=key(i,j);
          if(!buckets.has(k))buckets.set(k,[]);
          buckets.get(k).push(item);
        }
      }
    }
  }
  function blocked(x,z,r,now,from,ignore){
    const candidates=buckets.get(key(Math.floor(x/size),Math.floor(z/size)));
    return candidates?.some(({actor,id})=>{
      if(id===ignore)return false;
      const shape=capsule(actor,now),next=distance(shape,x,z);
      if(next>=(shape.radius+r)**2)return false;
      return !from||next<distance(shape,from.x,from.z)+1e-7;
    })??false;
  }
  return {update,blocked};
}
