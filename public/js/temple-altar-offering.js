import {TEMPLE_ALTAR_OFFERINGS} from './temple-layout.js?v=20261221-01';
import {ALTAR_OFFERING_CONTACT} from './temple-rules.js?v=20261221-01';

const ease=(a,b,x)=>{
  const t=Math.max(0,Math.min(1,(x-a)/(b-a)));
  return t*t*(3-2*t);
};
const mix=(a,b,t)=>a+(b-a)*t;

export function sampleAltarOffering(action,actor,now){
  const spot=TEMPLE_ALTAR_OFFERINGS[action.id];
  if(!spot)return null;
  const candle=action.kind==='candle',contact=ALTAR_OFFERING_CONTACT[action.kind],age=now-action.performAt;
  const elapsed=Math.min(age,(action.returnAt??Infinity)-action.performAt);
  const walk=age<0,support=candle?1920:contact;
  const reach=ease(490,1520,elapsed),lower=ease(1520,support,elapsed);
  const retrieve=ease(0,740,now-(action.returnAt??Infinity));
  const after=ease(contact+80,contact+870,age);
  const target=spot.groundPlacement?.23:spot.tier===2?.85:.63;
  const position={x:0,y:mix(.83,target+.10,reach)-.10*lower,z:mix(.415,.535,reach)};
  if(retrieve&&!action.placedAt){
    position.y=mix(position.y,.86,retrieve);position.z=mix(position.z,.40,retrieve);
  }
  const turn=actor.rotation,prop={x:actor.x+Math.sin(turn)*position.z,y:actor.y+position.y,
    z:actor.z+Math.cos(turn)*position.z,rotation:turn};
  const retreat=Math.max(after,retrieve);
  const hand=side=>{
    const flare=candle?.123:.177,h=position.y+(candle?.17:.29);
    const igniting=candle&&side===1?ease(support,contact-140,elapsed)*(1-after):0;
    return [side*mix(flare,.105,igniting),mix(h,position.y+.61,igniting),mix(position.z-.095,.48,retreat),
      -side*.33,-.08,.94,side*.94,.20,.30,.53];
  };
  return {prop,visible:!action.placedAt&&retrieve<.97,pose:{weight:walk?0:1,
    leanX:(.12*ease(80,630,elapsed)+reach*(spot.groundPlacement?.33:.19))*(1-retreat),
    drop:(spot.groundPlacement?.26:.07)*reach*(1-retreat),
    shiftZ:.105*reach*(1-retreat),handWeight:(1-retreat)*(walk?ease(0,300,now-action.startedAt):1),
    fixedHands:[true,true],hands:[hand(-1),hand(1)],elbowPoles:[[-1,-.7,-.13],[1,-.7,-.13]],
    head:[.14*reach*(1-retreat),0,0],face:{}}};
}
