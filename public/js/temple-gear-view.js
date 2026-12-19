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
const backTilt=new T.Quaternion().setFromEuler(new T.Euler(0,.08,-1.02));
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

function updateWeapon(avatar,item,hold,quality,time,pose,groundPlacement){
  const u=avatar.userData,haloKey=item?.id;
  if(u.weaponVisual?.key!==haloKey){
    release(u.weaponVisual);u.weaponVisual=null;
    if(item){
      const model=cached(weapons,item.id,()=>buildTempleWeapon(item));
      const halo=item.premium?cached(halos,haloKey,()=>buildWeaponHalo(item,false)):null;
      const effects=halo&&gearEffects(model,item);
      const bounds=new T.Box3().setFromObject(model);
      avatar.add(model);
      if(halo)avatar.add(halo);
      u.weaponVisual={key:haloKey,model,halo,effects,bounds,carry:0,lastTime:time,haloEffects:halo&&gearEffects(halo,item,{halo:true}),
        ringA:model.getObjectByName('staff-ring-outer'),ringB:model.getObjectByName('staff-ring-inner')};
    }
  }
  if(!u.weaponVisual)return;
  const visual=u.weaponVisual,{model,halo,effects,ringA,ringB,bounds}=visual;
  model.visible=true;
  if(halo)halo.visible=true;
  const dt=Math.max(0,Math.min(.1,time-visual.lastTime));visual.lastTime=time;
  visual.carry=T.MathUtils.damp(visual.carry,hold?0:1,13,dt);
  if(visual.carry<.002)visual.carry=0;
  if(visual.carry>.998)visual.carry=1;
  if(hold){
    pose({weight:0,handWeight:1-visual.carry,hands:grip,elbowPoles:[null,[1,-.65,-.38]],thumbGrip:.69});
    u.actionPoseApplied=true;
  }
  const wrist=u.armJoints[1].wrist;
  avatar.getWorldQuaternion(orientation).invert();
  handPoint.set(.006,-.086,.048);
  avatar.worldToLocal(wrist.localToWorld(handPoint));
  handRotation.copy(staffTilt);
  const torso=u.upperBodyRig;
  torso.getWorldQuaternion(bodyRotation);
  backRotation.copy(orientation).multiply(bodyRotation).multiply(backTilt);
  backPoint.set(-.18,1.12,-.36);
  avatar.worldToLocal(torso.localToWorld(backPoint));
  // Keep the full weapon above the local floor even when the torso bows.
  let minimum=Infinity;
  for(const x of [bounds.min.x,bounds.max.x])for(const y of [bounds.min.y,bounds.max.y])for(const z of [bounds.min.z,bounds.max.z]){
    minimum=Math.min(minimum,corner.set(x,y,z).applyQuaternion(backRotation).y+backPoint.y);
  }
  backPoint.y+=Math.max(0,.065-minimum);
  if(groundPlacement&&!visual.groundPoint)visual.groundPoint=new T.Vector3(groundPlacement.x,groundPlacement.y-bounds.min.y,groundPlacement.z);
  const keepGround=!!groundPlacement||hold&&!!visual.groundPoint;
  visual.groundBlend=T.MathUtils.damp(visual.groundBlend??0,keepGround?1:0,11,dt);
  if(visual.groundPoint){
    const localGround=avatar.worldToLocal(corner.copy(visual.groundPoint));
    backPoint.lerp(localGround,visual.groundBlend);backRotation.slerp(orientation,visual.groundBlend);
    if(hold&&visual.carry===0||!keepGround&&visual.groundBlend<.002){visual.groundPoint=null;visual.groundBlend=0;}
  }
  model.position.copy(handPoint).lerp(backPoint,visual.carry);
  model.quaternion.copy(handRotation).slerp(backRotation,visual.carry);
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

export function updateTempleGear(avatar,{weaponId,ride,time,clock,quality=3,busy=false,pose,groundPlacement}){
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
  updateWeapon(avatar,weapon?.kind==='weapon'?weapon:null,!busy,quality,time,pose,groundPlacement);
}
