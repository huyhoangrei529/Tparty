import {TEMPLE_POND,TEMPLE_STATIONS,templeGround} from './temple-layout.js?v=20261221-01';
import {TEMPLE_LANTERN_CONTACT} from './temple-rules.js?v=20261221-01';

const pond=TEMPLE_POND;
const noise=i=>{const n=Math.sin(i*12.9898+78.233)*43758.5453;return n-Math.floor(n);};
const ease=(start,end,t)=>{
  const p=Math.max(0,Math.min(1,(t-start)/(end-start)));
  return p*p*(3-2*p);
};
const mix=(a,b,t)=>a+(b-a)*t;
export const TEMPLE_LANTERN_REACH=1.30;
export const TEMPLE_LANTERN_WATER=pond.waterY+.008;
export const TEMPLE_POND_LILIES=Array.from({length:24},(_,i)=>{
  const angle=.36+i*2.399,r=pond.radius*(.59+.27*noise(i+98));
  return {x:pond.x+r*Math.cos(angle),z:pond.z+r*Math.sin(angle),angle,size:.48+.32*noise(i+57)};
});

export function templeLanternLaunch(station){
  const spot=typeof station==='string'?TEMPLE_STATIONS[station]:station;
  if(spot?.kind!=='lotus')return null;
  return {x:spot.x+Math.sin(spot.face)*TEMPLE_LANTERN_REACH,z:spot.z+Math.cos(spot.face)*TEMPLE_LANTERN_REACH,face:spot.face};
}

// Each path is a short inward segment with room for the full tray and its petals.
const paths=new Map();
export function templeLanternPath(station){
  if(paths.has(station))return paths.get(station);
  const launch=templeLanternLaunch(station);
  if(!launch)return null;
  let end=launch;
  search: for(const distance of [1.8,1.35,.92,.56,.25]){
    for(const turn of [0,.29,-.29,.57,-.57,.88,-.88]){
      const angle=launch.face+turn,dx=Math.sin(angle)*distance,dz=Math.cos(angle)*distance;
      const safe=TEMPLE_POND_LILIES.every(lily=>{
        const t=Math.max(0,Math.min(1,((lily.x-launch.x)*dx+(lily.z-launch.z)*dz)/(distance*distance)));
        return Math.hypot(launch.x+dx*t-lily.x,launch.z+dz*t-lily.z)>lily.size+.35;
      });
      if(safe){end={x:launch.x+dx,z:launch.z+dz};break search;}
    }
  }
  const path={launch,end};paths.set(station,path);return path;
}

export function sampleFloatingTempleLantern(record,now){
  const launch=record.launch??templeLanternLaunch(record.station);
  if(!launch||now<record.at||now>=record.expiresAt)return null;
  const age=now-record.at,identity=Array.from(record.id??'').reduce((hash,c)=>Math.imul(hash,31)+c.charCodeAt(0)|0,0),seed=noise((record.at%997)+identity),phase=Math.atan2(launch.z-pond.z,launch.x-pond.x);
  const t=age/1000,angle=phase+t*(.012+seed*.014)*(seed>.5?1:-1)+.23*Math.sin(t*.017+seed*6)-.23*Math.sin(seed*6);
  const startRadius=Math.hypot(launch.x-pond.x,launch.z-pond.z);
  const radius=mix(startRadius,pond.radius*(.66+seed*.22+.055*Math.sin(t*.019+seed*9)),ease(0,17000,age));
  let x=pond.x+radius*Math.cos(angle),z=pond.z+radius*Math.sin(angle);
  const releaseBlend=ease(0,1200,age);
  for(let pass=0;pass<6;pass++)for(const lily of TEMPLE_POND_LILIES){
    const dx=x-lily.x,dz=z-lily.z,d=Math.hypot(dx,dz),limit=lily.size+.44;
    if(d<limit&&d>.001){const shift=(limit-d)/d*releaseBlend;x+=dx*shift;z+=dz*shift;}
  }
  const distance=Math.hypot(x-pond.x,z-pond.z),max=mix(pond.radius-.33,pond.radius-1.0,ease(0,17000,age));
  if(distance>max){x=pond.x+(x-pond.x)*max/distance;z=pond.z+(z-pond.z)*max/distance;}
  const float=ease(0,950,age),fade=ease(0,Math.min(1600,(record.expiresAt-record.at)*.2),record.expiresAt-now);
  return {x,z,
    y:TEMPLE_LANTERN_WATER+float*.012*Math.sin(age*.0018+seed*6),
    ry:launch.face+float*(.28*Math.sin(t*.021)+.045*Math.sin(age*.0013)),sx:.52*fade,sy:.52*fade,sz:.52*fade};
}

export function sampleTempleLanternPlacement(action,now){
  const spot=action.target??TEMPLE_STATIONS[action.id];
  if(spot?.kind!=='lotus'||now<action.arriveAt)return null;
  const age=now-action.performAt,cut=action.returnAt==null?Infinity:action.returnAt-action.performAt;
  const t=Math.min(age,cut),reach=ease(430,1840,t),lower=ease(1840,TEMPLE_LANTERN_CONTACT,t);
  const released=action.placedAt!=null;
  const withdraw=released?ease(TEMPLE_LANTERN_CONTACT,TEMPLE_LANTERN_CONTACT+430,age):0;
  const stand=released?ease(TEMPLE_LANTERN_CONTACT+150,TEMPLE_LANTERN_CONTACT+950,age):0;
  const cancelled=cut<TEMPLE_LANTERN_CONTACT||action.placedAt===null;
  const back=cancelled?ease(0,780,age-(Number.isFinite(cut)?cut:TEMPLE_LANTERN_CONTACT)):0;
  const weight=(1-stand)*(1-back),floor=templeGround(spot.x,spot.z);
  const depth=mix(mix(.52,TEMPLE_LANTERN_REACH,reach),.58,Math.max(withdraw,back));
  const height=mix(mix(.96,.51,reach),TEMPLE_LANTERN_WATER-floor,lower)+.37*withdraw+.57*back;
  return {depth,height,weight,stance:ease(0,400,age)*weight,reach:reach*weight,lean:.99*reach*weight,drop:.565*reach*weight,
    handWeight:ease(0,470,age)*(1-stand)*(1-back),held:!released&&back<.98};
}
