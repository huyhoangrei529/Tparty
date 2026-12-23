import * as T from 'three';
import {TEMPLE_BELL,TEMPLE_DRUM,TEMPLE_DRUMSTICK_RESTS,TEMPLE_RIBBON_SLOTS,TEMPLE_POND,templeGround,templeIncenseSite} from './temple-layout.js?v=20261221-01';
import {templeProgress as ease,templeSweepStroke,templeBellAngle} from './temple-activities.js?v=20261220-02';
import {TEMPLE_BELL_IMPACT,TEMPLE_DRUM_STRIKES,TEMPLE_FISH_CAST_MS,TEMPLE_RIBBON_ATTACH,TEMPLE_INCENSE_IGNITE,TEMPLE_INCENSE_PLACE,
  TEMPLE_SWEEP_READY,TEMPLE_SWEEP_RETURN,TEMPLE_PATRIARCH_START,TEMPLE_PATRIARCH_CYCLE,TEMPLE_PATRIARCH_BOW_TIMING,templeFishingPhase} from './temple-rules.js?v=20261221-01';

const vector=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const scale=T.MathUtils.lerp;
const up=vector(0,1,0),forward=vector(0,0,1);
const planted=[[-.15,0,.04],[.15,0,-.035]];
const sides=[-1,1];
const pressed={curl:[.025,.028,.031,.038,.11],spread:[0,0,0,0,0],depth:.064};
const bow=(age,start,down,hold,rise)=>ease(start,start+down,age)*(1-ease(start+down+hold,start+down+hold+rise,age));
const frame=(x,y,z,dir=forward,toolAxis=forward)=>({position:vector(x,y,z),rotation:new T.Quaternion().setFromUnitVectors(toolAxis,dir.clone().normalize())});
const sample=(age,keys)=>{
  const i=keys.findIndex(([time])=>time>=age);
  if(i===0)return keys[0][1].clone();
  if(i<0)return keys.at(-1)[1].clone();
  return keys[i-1][1].clone().lerp(keys[i][1],ease(keys[i-1][0],keys[i][0],age));
};
const marker=(object,x,y,z)=>vector(x,y,z).applyQuaternion(object.rotation).add(object.position);
const actorYaw=actor=>actor.rotation?.y??actor.rotation??0;
const actorPoint=actor=>actor.position??actor;
const local=(actor,x,y,z)=>{
  const p=actorPoint(actor);
  return vector(x-p.x,y-p.y,z-p.z).applyAxisAngle(up,-actorYaw(actor));
};
const world=(actor,point)=>point.clone().applyAxisAngle(up,actorYaw(actor)).add(actorPoint(actor));
const hand=(point,aim,normal,grip)=>[...point,...aim,...normal,grip];
function grip(object,markerPosition,side,{strength=.86,toolAxis=forward,palm=up}={}){
  const direction=toolAxis.clone().applyQuaternion(object.rotation);
  const aim=vector(-side*.13,0,1);aim.addScaledVector(direction,-aim.dot(direction));
  if(aim.lengthSq()<.1)aim.set(0,1,0);
  aim.normalize();
  const normal=palm.clone().addScaledVector(aim,-aim.dot(palm)).normalize();
  return hand(marker(object,...markerPosition).addScaledVector(aim,-.067).addScaledVector(normal,-.034),aim,normal,strength);
}
const fixed=pose=>({...pose,fixedHands:[true,true],elbowPoles:[[-1,-.88,-.18],[1,-.88,-.18]]});

export function joinedPrayer(age,{patriarch=false,returnAt,endAt}={}){
  const cycle=(age-3700)%6300;
  const amount=patriarch?(age<TEMPLE_PATRIARCH_START?0:bow((age-TEMPLE_PATRIARCH_START)%TEMPLE_PATRIARCH_CYCLE,0,...TEMPLE_PATRIARCH_BOW_TIMING)):
    age<3700?0:bow(cycle,0,900,1250,1050);
  const recovering=returnAt!=null,stop=recovering?Math.max(0,age-returnAt):0;
  const join=ease(0,1000,age)*(1-(recovering?ease(650,endAt-returnAt,stop):0));
  const lean=(patriarch?.44:.26)*amount*(recovering?1-ease(0,720,stop):1);
  return {weight:1,handWeight:join,leanX:lean,drop:.025*join,feet:patriarch?[[-.115,0,0],[.115,0,0]]:planted,
    head:[.125*join+.24*lean,0,0],face:{squint:.47*join},shoulderIn:[.095,.095],
    hands:sides.map(side=>hand(vector(side*.099,patriarch?1.16:1.36,patriarch?.265:.29),up,vector(-side,0,0),.036)),
    fingerPoses:[pressed,pressed],elbowPoles:[[-1,-.76,-.20],[1,-.76,-.20]]};
}

function recovery(action,now,start,duration){
  return action.returnAt!=null?ease(action.returnAt,action.endAt,now):ease(start,start+duration,now-action.performAt);
}

function sweeping(action,actor,now,age){
  const returned=recovery(action,now,action.endAt-action.performAt-TEMPLE_SWEEP_RETURN,TEMPLE_SWEEP_RETURN);
  const origin=local(actor,action.x+Math.cos(action.rotation)*.27+Math.sin(action.rotation)*.21,
    templeGround(action.x,action.z)+.024,action.z-Math.sin(action.rotation)*.27+Math.cos(action.rotation)*.21);
  const root=actorPoint(actor);
  const stroke=templeSweepStroke(action,Math.min(now,action.returnAt??action.endAt-TEMPLE_SWEEP_RETURN),
    {x:root.x,z:root.z,rotation:actorYaw(actor)});
  const ready=ease(860,TEMPLE_SWEEP_READY,age),picked=ease(530,880,age);
  const brush=vector(stroke.lateral,templeGround(stroke.x,stroke.z)-root.y+.031,stroke.forward);
  const storage=vector(.27,.031,.29);
  const point=origin.clone().lerp(brush,ready).lerp(ready>.5?storage:origin,returned);
  point.y+=.15*Math.sin(Math.PI*returned)+.11*Math.sin(Math.PI*ready);
  const working=vector(.225,1.32,.40).sub(brush).normalize();
  const direction=vector(.05,.98,.17).lerp(working,ready).lerp(up,ease(0,.48,returned))
    .lerp(vector(.05,.98,.17),ease(.48,1,returned));
  const prop=frame(...point,direction,up);
  const underside=Math.hypot(vector(.23,0,0).applyQuaternion(prop.rotation).y,vector(0,0,.093).applyQuaternion(prop.rotation).y);
  prop.position.y+=underside;
  const moving=actor.userData?.templeMoving;
  const waist=ease(0,530,age)*(1-ease(600,1750,age));
  const pose=fixed({weight:1,handWeight:ease(65,550,age)*(1-ease(.75,1,returned)),
    handWeights:[ease(470,980,age),1],leanX:(.13+.23*waist)*(1-returned),twist:stroke.lateral*.13*ready,
    drop:(.052+.07*waist)*(1-returned),shiftZ:.065*(1-returned),feet:moving?undefined:planted,shoulderIn:[.144,.065],
    hands:[grip(prop,[0,1.16,0],-1,{toolAxis:up}),grip(prop,[0,1.52,0],1,{toolAxis:up,strength:.90})],head:[.16*ready,0,0],face:{}});
  if(!picked)pose.hands[0]=null;
  return {pose,prop,stroke};
}

function fishing(action,actor,now,age){
  const lost=action.lostAt==null?0:ease(action.lostAt,action.lostAt+560,now);
  const idle=action.fishReady||lost>=1;
  const cast=idle?0:ease(2300,TEMPLE_FISH_CAST_MS,age);
  const result=action.resultAt??Infinity,since=now-result,win=Number.isFinite(result);
  const returning=action.returnAt!=null?ease(action.returnAt,action.endAt,now):win?ease(result+2100,result+2400,now):0;
  const phase=templeFishingPhase(action,now);
  const reel=win?1:action.fight?.progress??0;
  const bite=phase==='bite'||phase==='fight',nibble=phase==='nibble';
  const twitch=bite?Math.sin((now-action.biteAt)*.030)*Math.exp(-Math.max(0,now-action.biteAt-500)/900):0;
  const pull=action.inputAt==null?0:Math.sin(Math.PI*ease(action.inputAt,action.inputAt+260,now));
  const lift=win?ease(0,830,since):0;
  const position=idle?vector(.15,.95,.29):sample(age,[[0,vector(.20,.54,-.13)],[480,vector(.20,.54,-.13)],[1020,vector(.135,1.15,.28)],
    [2110,vector(.14,.99,.22)],[2490,vector(.105,1.22,.14)],[2850,vector(.083,1.03,.38)],[3400,vector(.11,.85,.28)]]);
  position.y+=.25*lift+.12*pull+.012*Math.sin(age*.003);
  position.z-=.09*lift;position.lerp(vector(.20,.54,-.13),ease(.6,1,returning));
  const orientation=idle?vector(0,.65,.76):sample(age,[[0,vector(.17,0,-1)],[500,vector(.17,0,-1)],[1050,vector(.06,.15,1)],
    [2030,vector(.06,.24,1)],[2480,vector(0,.99,-.28)],[2850,vector(0,.18,1)],[3400,vector(0,.087,1)]]);
  orientation.y+=.75*lift+.25*pull+.06*twitch;orientation.lerp(vector(.17,0,-1),ease(.56,1,returning));
  const prop=frame(...position,orientation);
  const reelAngle=action.hookedAt==null?0:(now-action.hookedAt)*(.01+.012*reel);
  const reelHand=marker(prop,-.114,.052*Math.cos(reelAngle)-.057,.19+.052*Math.sin(reelAngle));
  const unhook=win?ease(715,1050,since)*(1-ease(1540,1810,since)):0;
  const catchPoint=vector(.07,.99,.51);
  const left=hand(reelHand.add(vector(0,-.04,-.024)).lerp(catchPoint,unhook),up,vector(1,0,0),.65-.39*unhook);
  const pose=fixed({weight:1,handWeight:ease(0,520,age)*(1-ease(.77,1,returning)),hands:[left,grip(prop,[.018,0,.035],1)],
    head:[.15-.17*lift,0,0],face:{},shoulderIn:[.143,.055],
    leanX:.52*ease(0,450,age)*(1-ease(530,1135,age))+.16*pull,
    drop:.13*ease(0,490,age)*(1-ease(570,930,age)),feet:planted});
  const waterY=TEMPLE_POND.waterY;
  const landing=world(actor,vector(.13,0,4.55));landing.y=waterY;
  const edge=world(actor,vector(.12,0,1.06));edge.y=waterY;
  const lakeProgress=win?Math.min(.84,.67+lift*.17):.67*reel;
  const destination=landing.clone().lerp(edge,lakeProgress);
  destination.y+=bite?-.21+.025*twitch:nibble?.066*Math.sin(age*.031):.016*Math.sin(age*.0045);
  if(win)destination.lerp(world(actor,catchPoint).add(vector(0,.19,0)),lift);
  if(win&&since>1530){
    const release=ease(1530,2160,since);destination.lerp(edge,release);destination.y+=Math.sin(release*Math.PI)*.24;
  }
  const released=win&&since>=1530;
  const fishPoint=released?destination.clone():null;
  if(released)fishPoint.y-=.22+ease(1920,2220,since)*.37;
  return {pose,prop,cast,returning:Math.max(returning,lost),landing,destination,win,since,reelAngle,fishPoint,tension:win?.45+.39*lift:bite?.23+.59*reel+.16*pull:.051,
    splashAge:age-TEMPLE_FISH_CAST_MS,floating:cast>0&&Math.max(returning,lost)<.87};
}

function drum(action,actor,now,age){
  const stop=action.returnAt==null?Infinity:action.returnAt-action.performAt;
  const eligible=TEMPLE_DRUM_STRIKES.filter(hit=>hit.at<=stop||hit.at===action.stopContactAt);
  const returning=action.returnAt!=null?ease(Math.max(stop,action.stopContactAt??stop)+90,action.endAt-action.performAt,age):ease(5490,6970,age);
  const pickup=ease(400,1120,Math.min(age,stop))*(1-returning);
  const props=[],hands=[];
  let load=0,twist=0;
  for(const [i,side] of sides.entries()){
    const hit=eligible.find(h=>h.sides.includes(i)&&age>=h.at-380&&age<h.at+300);
    const swing=hit?bow(age,hit.at-210,210,8,200):0;
    const raise=hit?bow(age,hit.at-385,165,20,186):0;
    const rest=TEMPLE_DRUMSTICK_RESTS[i],rack=local(actor,rest.x,rest.y,rest.z);
    const rackVector=forward.clone().applyAxisAngle(up,-actorYaw(actor));
    const p=rack.clone().lerp(vector(side*.265,1.28+.22*raise,.20),pickup);
    const direction=rackVector.lerp(vector(side*.09,.68+raise,.62),pickup).normalize();
    const surface=local(actor,TEMPLE_DRUM.x+.660,1.72+TEMPLE_DRUM.rise+side*.13,TEMPLE_DRUM.z+side*.24);
    const strike=vector(side*.14,.15,.97).normalize();
    p.lerp(surface.addScaledVector(strike,-.805),swing);
    direction.lerp(strike,swing);
    const prop=frame(...p,direction);
    props.push(prop);hands.push(grip(prop,[0,0,.065],side,{strength:.82}));
    load=Math.max(load,swing*(hit?.accent??0));twist+=side*raise;
  }
  const release=action.returnAt==null?ease(6970,7140,age):ease(action.endAt-action.performAt-120,action.endAt-action.performAt,age);
  return {props,pose:fixed({weight:1,handWeight:ease(0,390,age)*(1-release),hands,
    leanX:.69*bow(age,0,510,180,490)+.20*load,drop:.12*bow(age,50,440,190,490)+.052*pickup,
    twist:.15*twist,shiftZ:.075*load,shoulderLift:[.04,.04],feet:[[-.22,0,0],[.22,0,-.05]],head:[.09,0,0],face:{}}),hits:eligible};
}

function bell(action,actor,now,age){
  const angle=templeBellAngle(action,now),impact=age-TEMPLE_BELL_IMPACT;
  const gestureTime=action.returnAt<action.performAt+TEMPLE_BELL_IMPACT?action.returnAt-action.performAt:age;
  const pull=ease(1500,3000,gestureTime)*(1-ease(3400,4000,gestureTime)),push=bow(gestureTime,3400,600,25,760);
  const back=action.returnAt!=null&&action.returnAt<action.performAt+TEMPLE_BELL_IMPACT?ease(action.returnAt,action.endAt,now):
    ease(action.returnAt!=null?Math.max(5500,action.returnAt-action.performAt):5500,
      action.returnAt==null?7000:action.endAt-action.performAt,age);
  const center=local(actor,TEMPLE_BELL.x+2.63+2.16*Math.sin(angle),4.16+TEMPLE_BELL.rise-2.16*Math.cos(angle)-.08,TEMPLE_BELL.z+.34);
  const hands=sides.map(side=>hand(center.clone().add(vector(side*.153,-.11,-.089)),up,vector(-side,0,0),.87*(1-back)));
  return {angle,impact,pose:fixed({weight:1,handWeight:ease(250,1490,age)*(1-ease(0,.85,back)),hands,head:[-.09,0,0],face:{},
    shoulderLift:.25,shoulderIn:[.072,.072],leanX:(.16-.13*pull+.06*push)*(1-back),drop:(.043+.047*pull+.03*push)*(1-back),
    shiftZ:(-.105*pull+.105*push)*(1-back),feet:[[-.20,0,.19*(1-back)],[.22,0,-.18*(1-back)]]})};
}

function ribbon(action,actor,now,age){
  const place=TEMPLE_RIBBON_ATTACH,slot=TEMPLE_RIBBON_SLOTS[action.ribbonSlot],knot=local(actor,slot.x,slot.y,slot.z);
  const prep=ease(0,720,age),raise=ease(1320,2860,age),cross=ease(2900,3590,age),tight=ease(3600,place,age);
  const cancelled=action.returnAt!=null&&action.returnAt-action.performAt<place;
  const stow=cancelled?ease(action.returnAt,action.endAt,now):0;
  const rest=vector(0,.75,.43);
  const center=rest.clone().lerp(vector(0,1.30,.39),prep).lerp(knot,raise).lerp(rest,stow);
  const width=scale(.24,.043,cross)+.08*tight;
  const ends=sides.map(side=>center.clone().add(vector(side*width*(1-2*Math.sin(cross*Math.PI*.67)),side*cross*.072,
    -.025-.15*cross+side*.035*cross)));
  const prayer=joinedPrayer(age-place-680,{returnAt:action.returnAt==null?null:action.returnAt-action.performAt-place-680,
    endAt:action.endAt-action.performAt-place-680});
  if(age>place+600&&!cancelled)return {pose:{...prayer,handWeight:prayer.handWeight*(1-ease(7250,8400,age))}};
  const gripWeight=ease(0,510,age)*(1-ease(place+70,place+610,age))*(1-ease(.77,1,stow));
  return {ends,center,release:age>=place&&!cancelled,pose:fixed({weight:1,handWeight:gripWeight,hands:ends.map((end,i)=>
    hand(end.clone().add(vector(sides[i]*.03,-.07,-.035)),up,vector(-sides[i],0,0),.58)),
    head:[-.25*raise,0,0],face:{},shoulderLift:.29*raise,shoulderIn:[.071,.071],
    upperBodyBob:.07*raise,leanX:.51*bow(age,0,440,120,480)+.13*raise,drop:.17*bow(age,0,510,160,430),feet:planted})};
}

function outdoorIncense(action,actor,now,age){
  const pocket=vector(.19,.88,.10),ash=local(actor,...action.incensePoint);
  const carrying=vector(.18,1.08,.29),prayer=vector(0,1.49,.32);
  const progressAge=Math.min(age,(action.returnAt??Infinity)-action.performAt);
  const position=sample(progressAge,[[0,pocket],[450,pocket],[1120,carrying],[2680,carrying],[3270,vector(.13,1.27,.35)],
    [3620,prayer],[5630,prayer],[6460,carrying],[7530,carrying],[8180,ash.clone().add(vector(0,.52,0))],
    [8530,ash.clone().add(vector(0,.27,0))]]);
  const stopping=action.returnAt!=null?ease(action.returnAt,action.endAt,now):0;
  if(action.returnAt!=null&&!action.placedAt)position.lerp(pocket,stopping);
  const placing=ease(7540,8520,age)*(1-ease(8530,8900,age))*(1-stopping);
  const walking=(action.returnAt==null&&age>=6670&&age<7530)||action.retreat&&now>=action.retreat.at;
  const weight=ease(80,690,age)*(1-ease(8540,8930,age))*(1-stopping);
  const dip=.35*bow(age,4180,640,630,650)+.22*bow(age,5550,540,125,450);
  return {prop:frame(...position,up,up),lit:age>=3410&&!action.returnAt,placed:action.placedAt!=null,
    pose:{weight:walking?0:1,fixedHands:[true,true],handWeight:weight,
      handWeights:[ease(3020,3570,age)*(1-ease(6250,6600,age)),1],
      hands:sides.map(side=>{
        const lighting=side<0?bow(age,2870,340,320,300):0;
        return hand(position.clone().add(vector(side*.059,-.17+.45*lighting,-.027+.04*lighting)),up,vector(-side,0,0),.50);
      }),
      leanX:(dip+.56*placing)*(1-stopping),drop:.03*placing,shiftZ:.16*placing,
      ...(!walking&&{feet:planted}),head:[.40*dip+.18*placing,0,0],face:{squint:.32*weight}}};
}

function incense(action,actor,now,age){
  const site=templeIncenseSite(action.id);
  const ash=local(actor,...(action.incensePoint??site.ash)),tray=local(actor,...site.tray),flame=local(actor,...site.flame);
  const offering=vector(0,1.51,.31);
  const ignite=TEMPLE_INCENSE_IGNITE,place=TEMPLE_INCENSE_PLACE;
  const position=sample(age,[[0,tray],[790,tray],[1450,vector(.10,1.23,.29)],[1960,flame.clone().add(vector(0,-.27,0))],
    [ignite+240,flame],[2810,offering],[5120,offering],[5650,vector(0,1.21,.34)],[place-380,ash.clone().add(vector(0,.39,0))],
    [place,ash.clone().add(vector(0,.27,0))]]);
  const cancelled=action.returnAt!=null&&action.returnAt-action.performAt<place;
  const stow=cancelled?ease(action.returnAt,action.endAt,now):0;
  position.lerp(tray,stow);
  const prop=frame(...position,up,up);
  if(age>=place+820&&!cancelled){
    const stop=action.returnAt==null?null:action.returnAt-action.performAt-place-820;
    const prayer=joinedPrayer(age-place-820,{returnAt:stop,endAt:action.endAt-action.performAt-place-820});
    const time=age-place-820;
    const dip=Math.max(bow(time,4000,660,1020,630),bow(time,6770,630,990,570));
    return {pose:{...prayer,leanX:.26*dip*(stop==null?1:1-ease(stop,stop+750,time)),
      handWeight:prayer.handWeight*(1-ease(15650,17000,age))}};
  }
  const forwardLean=.52*bow(age,0,530,240,600)+.32*bow(age,1420,510,460,410)+.48*bow(age,5440,620,510,620);
  const walking=action.indoorIncenseApproach&&((age>=5650&&age<6100)||(age>=place+180&&age<place+820));
  return {prop,lit:age>=ignite&&stow<.94,placed:action.placedAt!=null,
    pose:fixed({weight:walking?0:1,handWeight:ease(0,720,age)*(1-ease(place+130,place+830,age))*(1-ease(.77,1,stow)),
      handWeights:[ease(850,1480,age),1],hands:sides.map(side=>hand(position.clone().add(vector(side*.071,-.18,-.04)),
        up,vector(-side,0,0),.45)),shoulderLift:.16,shoulderIn:[.085,.085],leanX:forwardLean*(1-stow),
      drop:.11*bow(age,0,660,280,490),shiftZ:.15*ease(5650,place,age)*(1-ease(place,place+820,age)),feet:planted,head:[.19*bow(age,2460,400,2100,520),0,0],face:{squint:.38}})};
}

export function sampleTemplePerformance(action,actor,now){
  if(!action||!actor||now<action.performAt)return null;
  const age=now-action.performAt,time=Math.min(now,action.returnAt??Infinity)-action.performAt;
  switch(action.kind){
    case 'prayer':case 'patriarch':{
      const pose=joinedPrayer(time,{patriarch:action.kind==='patriarch'});
      if(action.returnAt!=null){
        const upright=1-ease(action.returnAt,action.returnAt+730,now);
        const release=1-ease(action.returnAt+610,action.endAt,now);
        pose.leanX*=upright;
        pose.handWeight*=release;
        pose.head[0]*=.35*upright+.65*release;
        pose.face.squint*=release;pose.drop*=release;
      }
      return {pose};
    }
    case 'sweep':return sweeping(action,actor,now,age);
    case 'fishing':return fishing(action,actor,now,age);
    case 'drum':return drum(action,actor,now,age);
    case 'bell':return bell(action,actor,now,age);
    case 'ribbon':return ribbon(action,actor,now,age);
    case 'incense':return outdoorIncense(action,actor,now,age);
    case 'hallIncense':return incense(action,actor,now,age);
    default:return null;
  }
}
