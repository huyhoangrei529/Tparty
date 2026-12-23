import * as T from 'three';
import {templeProduct} from './temple-merchandise.js?v=20261217-01';
import {cloudLift,cloudIsMounted} from './temple-ride.js?v=20261217-01';
import {buildTempleWeapon,buildTempleCloud,buildWeaponHalo,gearEffects} from './temple-gear-models.js?v=20261218-06';

const weapons=new Map(),clouds=new Map(),halos=new Map();
const orientation=new T.Quaternion(),wristOrientation=new T.Quaternion();
const haloCenter=new T.Vector3(),haloNormal=new T.Vector3();
const staffTilt=new T.Quaternion().setFromEuler(new T.Euler(.035,0,-.115));
const grip=[null,[.51,.99,.265,0,-1,0,0,0,1,.83]];
const footSpace=.31;
const handPoint=new T.Vector3(),backPoint=new T.Vector3(),backRotation=new T.Quaternion(),bodyRotation=new T.Quaternion();

const corner=new T.Vector3(),handRotation=new T.Quaternion();

function cached(map,id,build){
  if(!map.has(id))map.set(id,build());
  return map.get(id).clone();
}

function release(visual){
  if(!visual)return;
  visual.effects?.dispose();
  visual.haloEffects?.dispose();
  visual.model.removeFromParent();
  visual.halo?.removeFromParent();
}

export function disposeTempleGear(avatar){
  const u=avatar?.userData;
  if(!u)return;
  release(u.weaponVisual);release(u.cloudVisual);
  u.robeSparks?.effect.dispose();u.robeSparks=null;
  u.weaponVisual=u.cloudVisual=null;
}

function updateWeapon(avatar,item,hold,quality,time,pose,groundPlacement,groundAt){
  const u=avatar.userData,haloKey=item?.id;
  if(u.weaponVisual?.key!==haloKey){
    release(u.weaponVisual);u.weaponVisual=null;
    if(item){
      const model=cached(weapons,item.id,()=>buildTempleWeapon(item));
      const halo=item.premium?cached(halos,haloKey,()=>buildWeaponHalo(item,false)):null;
      const bounds=new T.Box3().setFromObject(model);
      const length=bounds.max.y-bounds.min.y;
      const tilt=-T.MathUtils.clamp(.88+(length-1.7)*.27,.86,1.13);
      const backTilt=new T.Quaternion().setFromEuler(new T.Euler(0,.08,tilt));
      const backOffset=new T.Vector3(-.18,1.16-(bounds.max.y+bounds.min.y)*.5*Math.cos(tilt),
        -.30-Math.min(.18,Math.max(.05,bounds.max.z)));
      const effects=halo&&gearEffects(model,item);
      avatar.add(model);
      if(halo)avatar.add(halo);
      u.weaponVisual={key:haloKey,model,halo,effects,bounds,backOffset,backTilt,carry:0,lastTime:time,haloEffects:halo&&gearEffects(halo,item,{halo:true}),
        ringA:model.getObjectByName('staff-ring-outer'),ringB:model.getObjectByName('staff-ring-inner')};
    }
  }
  if(!u.weaponVisual)return;
  const visual=u.weaponVisual,{model,halo,effects,ringA,ringB,bounds,backOffset,backTilt}=visual;
  model.visible=true;
  if(halo)halo.visible=true;
  const dt=Math.max(0,Math.min(.1,time-visual.lastTime));visual.lastTime=time;
  const wrist=u.armJoints[1].wrist,torso=u.upperBodyRig;
  if(groundPlacement&&!visual.groundPoint){
    visual.groundPoint=new T.Vector3(groundPlacement.x,groundPlacement.y-bounds.min.y,groundPlacement.z);
    visual.placeTime=groundAt/1000;visual.retrieveTime=null;visual.placeAmount=0;
  }
  if(!groundPlacement&&visual.groundPoint&&visual.retrieveTime==null){
    visual.retrieveTime=time;visual.retrieveFrom=visual.placeAmount;
  }
  const smooth=t=>T.MathUtils.smoothstep(t,0,1);
  const ground=visual.groundPoint;
  if(ground){
    if(model.parent!==avatar)avatar.attach(model);
    const placing=visual.retrieveTime==null;
    const age=time-(placing?visual.placeTime:visual.retrieveTime);
    const amount=placing?smooth(age/.70):visual.retrieveFrom*(1-smooth((age-.25)/.70));
    if(placing)visual.placeAmount=amount;
    const reach=placing?1-smooth((age-.70)/.25):visual.retrieveFrom<.999?1:smooth(age/.25);
    const localGround=avatar.worldToLocal(corner.copy(ground));
    avatar.getWorldQuaternion(orientation).invert();
    handRotation.copy(staffTilt).slerp(orientation,amount);
    // Bend the body toward the grip while the planted legs support it.
    if(reach>.001){
      const bend=amount*reach;
      const side=Math.sign(localGround.x)||1;
      pose({weight:bend,handWeight:0,drop:.27,sway:side*.17,leanZ:-side*.23,
        leanX:Math.max(-.15,Math.min(.20,localGround.z*.27)),feet:[[-.15,0,.04],[.15,0,-.035]]});
      pose({weight:0,handWeight:1,hands:grip,elbowPoles:[null,[1,-.65,-.38]],thumbGrip:.69});
    }
    handPoint.set(.006,-.086,.048);
    avatar.worldToLocal(wrist.localToWorld(handPoint));
    const desired=handPoint.clone().lerp(localGround,amount);
    if(reach>.001){
      const wristTarget=desired.clone().add(new T.Vector3(-.006,.086,-.048));
      pose({weight:0,handWeight:reach,hands:[null,[...wristTarget,0,-1,0,0,0,1,.83]],
        fixedHands:[false,true],elbowPoles:[null,[1,-.65,-.38]],thumbGrip:.69});
      u.actionPoseApplied=true;
      if(amount<.999&&reach>.99){
        handPoint.set(.006,-.086,.048);
        avatar.worldToLocal(wrist.localToWorld(handPoint));
        desired.copy(handPoint);
      }
    }
    model.position.copy(desired);model.quaternion.copy(handRotation);
    visual.carry=0;
    if(!placing&&age>=.95){visual.groundPoint=null;visual.retrieveTime=null;}
  }else{
    visual.carry=T.MathUtils.damp(visual.carry,hold?0:1,13,dt);
    if(visual.carry<.002)visual.carry=0;
    if(visual.carry>.998)visual.carry=1;
    // The settled back attachment is a child of the animated torso. No world
    // height adjustment can detach it from the torso during a bow.
    if(visual.carry===1&&!hold){
      if(model.parent!==torso)torso.attach(model);
      model.position.copy(backOffset);model.quaternion.copy(backTilt);
    }else{
      if(model.parent!==avatar)avatar.attach(model);
      if(hold){
        pose({weight:0,handWeight:1-visual.carry,hands:grip,elbowPoles:[null,[1,-.65,-.38]],thumbGrip:.69});
        u.actionPoseApplied=true;
      }
      avatar.getWorldQuaternion(orientation).invert();
      handPoint.set(.006,-.086,.048);avatar.worldToLocal(wrist.localToWorld(handPoint));
      torso.getWorldQuaternion(bodyRotation);
      backRotation.copy(orientation).multiply(bodyRotation).multiply(backTilt);
      backPoint.copy(backOffset);avatar.worldToLocal(torso.localToWorld(backPoint));
      model.position.copy(handPoint).lerp(backPoint,visual.carry);
      model.quaternion.copy(staffTilt).slerp(backRotation,visual.carry);
    }
  }
  if(ringA){ringA.rotation.y=time*.82;ringB.rotation.x=-time*.64;}
  effects?.update(time,quality);
}

export function fitTempleGearHalos(avatar,time,quality=3){
  const u=avatar.userData,robe=u.templeRobeCloth?.visible?u.templeRobeCloth.children[0]?.halo:null;
  if(u.robeSparks?.halo!==robe){
    u.robeSparks?.effect.dispose();u.robeSparks=null;
    if(robe){
      const item=templeProduct(u.avatarAppearance?.templeRobeVariant);
      u.robeSparks={halo:robe,effect:gearEffects(robe,{kind:'robe',accent:item?.accent??item?.trim??'#ffe7ad'},{halo:true})};
    }
  }
  if(robe){robe.rotation.z=time*.39;u.robeSparks.effect.update(time,quality);}
  const outer=u.weaponVisual?.halo;
  if(!outer?.visible)return;
  if(robe){
    avatar.worldToLocal(robe.getWorldPosition(haloCenter));
    avatar.getWorldQuaternion(orientation).invert();
    robe.parent.getWorldQuaternion(wristOrientation);
    outer.quaternion.copy(orientation).multiply(wristOrientation);
    outer.position.copy(haloCenter).add(haloNormal.set(0,0,-.04).applyQuaternion(outer.quaternion));
    outer.scale.setScalar(Math.max(1.18,(robe.userData.clearance+.13)/.73));
  }else{
    avatar.worldToLocal(u.head.getWorldPosition(haloCenter));
    avatar.getWorldQuaternion(orientation).invert();
    u.upperBodyRig.getWorldQuaternion(wristOrientation);
    outer.quaternion.copy(orientation).multiply(wristOrientation);
    outer.position.copy(haloCenter).add(haloNormal.set(0,0,-.37).applyQuaternion(outer.quaternion));outer.scale.setScalar(1);
  }
  outer.rotateZ(-time*.53);
  u.weaponVisual.haloEffects.update(time,quality);
}

export function updateTempleGear(avatar,{weaponId,ride,time,clock,quality=3,busy=false,pose,groundPlacement,groundAt}){
  const u=avatar.userData,weapon=templeProduct(weaponId);
  const lift=cloudLift(ride,clock);
  const show=cloudIsMounted(ride)||lift>0;
  const cloud=show?templeProduct(ride.id):null;
  if(u.cloudVisual?.id!==cloud?.id){
    release(u.cloudVisual);u.cloudVisual=null;
    if(cloud){
      const model=cached(clouds,cloud.id,()=>buildTempleCloud(cloud));
      avatar.add(model);
      u.cloudVisual={id:cloud.id,model,formations:model.getObjectByName('cloud-formations'),effects:gearEffects(model,cloud)};
    }
  }
  const view=u.cloudVisual;
  if(view){
    const bob=Math.sin(time*2.45)*.039*lift;
    // Keep the contact height tied to the same lift and bob used for the cloud.
    const elevation=(view.model.userData.surface+.22)*lift+bob;
    u.body.position.y=busy?u.body.position.y+elevation:elevation;
    view.model.position.y=elevation-view.model.userData.surface*lift;
    view.model.scale.set(1-.14*(1-lift),Math.max(.001,lift),1-.14*(1-lift));
    view.formations.rotation.y=time*[.23,.38,.54][cloud.tier];
    const breath=1+Math.sin(time*2.2)*[.024,.048,.067][cloud.tier];
    view.formations.scale.set(breath,1+.04*Math.sin(time*1.47),breath);
    for(const [index,formation] of view.formations.children.entries()){
      const y=formation.userData.restY;
      if(y!=null)formation.position.y=y+Math.sin(time*1.8+index*1.43)*(.008+.010*cloud.tier);
      if(formation.userData.puffScale){
        const [x,sy,z]=formation.userData.puffScale,phase=time*.8+index*1.43,grow=1+.10*Math.sin(phase);
        formation.scale.set(x*grow,sy*(1+.08*Math.cos(phase)),z*grow);
        const [px,,pz]=formation.userData.restPosition;
        formation.position.x=px+.025*Math.sin(phase);formation.position.z=pz+.025*Math.cos(phase);
      }
    }
    if(!busy){
      for(const [index,leg] of u.legs.entries()){
        leg.rotation.set(-.035,0,(index===0?-1:1)*footSpace*.10);
        u.knees[index].rotation.x=.073;
        u.ankles[index].rotation.x=-.038;
      }
    }
    view.effects.update(time,quality);
  }
  updateWeapon(avatar,weapon?.kind==='weapon'?weapon:null,!busy,quality,time,pose,groundPlacement,groundAt);
}
