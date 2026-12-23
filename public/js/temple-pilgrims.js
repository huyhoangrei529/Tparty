import * as T from 'three';
import {templeGround} from './temple-layout.js?v=20261221-01';
import {TEMPLE_NPC_COUNT,TEMPLE_NPC_INTERVAL,TEMPLE_PILGRIM_ROUTES,createTempleNpcIndex,sampleTempleNpc,templeNpcId} from './temple-npc-motion.js?v=20261218-07';
import {buildTempleBroom} from './temple-broom.js';

export {TEMPLE_PILGRIM_ROUTES} from './temple-npc-motion.js?v=20261218-07';

const clothing={
  monk:{shirt:'#735039',trousers:'#604130',robe:true,robeTextureStyle:'plain',label:'Tăng sĩ'},
  novice:{shirt:'#896952',trousers:'#6f5748',robe:true,robeTextureStyle:'plain',label:'Sa-di'},
  nun:{shirt:'#7e8a98',trousers:'#687482',robe:true,female:true,label:'Ni cô'},
  lay:{shirt:'#a1aab1',trousers:'#687481',robe:true,female:true,label:'Phật tử'},
  visitor:{shirt:'#a3a79a',trousers:'#515861',label:'Khách viếng chùa'}
};
function visitorRole(action,index){
  if(action==='sweep')return index%2?clothing.nun:clothing.novice;
  if(action==='sit'||action==='prostrate')return index%2?clothing.lay:clothing.monk;
  return index%3?clothing.visitor:clothing.lay;
}
const visitorColors=['#ad8e79','#809397','#a4959f','#788579','#bbb2a0'];
const complexions=['#d6a17c','#bd8d70','#deaf8d','#e3b68d'];
const hemGeo=new T.CylinderGeometry(.105,.120,.28,10,2,true);
const stickGeo=new T.CylinderGeometry(.012,.016,.38,7);
const fittingsGeo=new T.BoxGeometry(.12,.015,.025);

function createDistantVisitors(root,world,count,roundedBoxGeometry){
  const source=world.createAvatar('temple-npc-template','', '#ffffff',false,{npc:true});
  world.remote.delete('temple-npc-template');root.add(source);source.updateMatrixWorld(true);source.visible=false;
  const u=source.userData,material=new T.MeshStandardMaterial({roughness:.87});
  const pieces=[],staticGeometries=new Map(),size=new T.Vector3(),center=new T.Vector3();
  function add(mesh,shade,joint,side=0){
    const geometry=mesh.geometry;
    if(!staticGeometries.has(geometry)){
      geometry.computeBoundingBox();geometry.boundingBox.getSize(size);geometry.boundingBox.getCenter(center);
      const radius=Math.min(size.x,size.y,size.z)*(mesh===u.head?.29:.19);
      const rigid=roundedBoxGeometry(size.x,size.y,size.z,radius,mesh===u.head?3:2).translate(center.x,center.y,center.z);
      staticGeometries.set(geometry,rigid);
    }
    const instances=new T.InstancedMesh(staticGeometries.get(geometry),material,count);
    instances.instanceMatrix.setUsage(T.DynamicDrawUsage);instances.frustumCulled=false;instances.count=0;
    root.add(instances);
    pieces.push({instances,bind:mesh.matrixWorld.clone(),shade,pivot:joint?.getWorldPosition(new T.Vector3()),side});
  }
  add(u.head,'skin');add(u.neck,'skin');add(u.hair,'hair');add(u.torso,'shirt');
  for(const [i,s] of [-1,1].entries()){
    add(u.legClothes[i*2],'legs',u.legs[i],s);add(u.legClothes[i*2+1],'legs',u.legs[i],s);add(u.shoes[i],'shoes',u.legs[i],s);
    add(u.armJoints[i].upper,'shirt',u.arms[i],-s);add(u.armJoints[i].lower,'shirt',u.arms[i],-s);
    add(u.armJoints[i].wrist.children.find(part=>part.isMesh),'skin',u.arms[i],-s);
  }
  const transform=new T.Object3D(),rotation=new T.Matrix4(),offset=new T.Matrix4(),jointMatrix=new T.Matrix4(),worldMatrix=new T.Matrix4();
  const color=new T.Color(),invisible=new T.Matrix4().makeScale(0,0,0);
  return function renderDistant(people,seconds){
    for(const piece of pieces){
      const {instances,bind,shade,pivot,side}=piece;
      instances.count=people.length;
      for(let i=0;i<people.length;i++){
        const {x,y,z,heading,sitting,bow,resting,person}=people[i];
        if(shade==='hair'&&person.shaved){instances.setMatrixAt(i,invisible);continue;}
        transform.position.set(x,y-(sitting?.48:0),z);transform.rotation.set(.82*bow,heading,0,'YXZ');transform.updateMatrix();
        const stride=resting?0:Math.sin(seconds*6+person.i)*side*.25;
        if(pivot){
          rotation.makeRotationX(stride+(sitting&&shade==='legs'?-.33:0));
          jointMatrix.makeTranslation(pivot).multiply(rotation).multiply(offset.makeTranslation(-pivot.x,-pivot.y,-pivot.z));
          worldMatrix.multiplyMatrices(transform.matrix,jointMatrix).multiply(bind);
        }else worldMatrix.multiplyMatrices(transform.matrix,bind);
        instances.setMatrixAt(i,worldMatrix);instances.setColorAt(i,color.set(person.colors[shade]));
      }
      instances.instanceMatrix.needsUpdate=true;if(instances.instanceColor)instances.instanceColor.needsUpdate=true;
    }
  };
}

export function buildTemplePilgrims(root,world,{noise,roundedBoxGeometry}){
  const visitors=new T.Group();
  root.add(visitors);
  root=visitors;
  const materials=new Map();
  const material=color=>{
    if(!materials.has(color))materials.set(color,new T.MeshStandardMaterial({color,roughness:.91,side:T.DoubleSide}));
    return materials.get(color);
  };
  const people=Array.from({length:TEMPLE_NPC_COUNT},(_,i)=>{
    const route=TEMPLE_PILGRIM_ROUTES[i%TEMPLE_PILGRIM_ROUTES.length],role=visitorRole(route.action,i);
    const colors={shirt:role===clothing.visitor?visitorColors[i%visitorColors.length]:role.shirt,
      legs:role.trousers,skin:complexions[i%4],hair:i%3?'#302b29':'#49372e',shoes:'#574941'};
    return {i,route,role,colors,shaved:role===clothing.monk||role===clothing.novice||role===clothing.nun};
  });
  const renderDistant=createDistantVisitors(root,world,people.length,roundedBoxGeometry);
  function create(person){
    const {i,route,role,colors,shaved}=person,color=colors.shirt;
    const id=templeNpcId(i),avatar=world.createAvatar(id,role.label,color,false,{npc:true});
    world.remote.delete(id);root.add(avatar);avatar.name=role.label;
    const female=role.female??(role===clothing.visitor&&i%2===0);
    world.setAvatarAppearance(avatar,{gender:female?'female':'male',hairstyle:shaved?'none':undefined,
      femaleHairStyle:i%3?'neck':'long',femaleLowerOutfit:'shorts',templeRobe:role.robe,templeRobeTextureStyle:role.robeTextureStyle,
      shirtColor:color,pantsColor:colors.legs,hairColor:colors.hair,skin:colors.skin,shoeColor:colors.shoes,marking:''});
    const u=avatar.userData;
    if(shaved)for(const hair of [u.hair,u.maleHair,u.longHair,u.neckBackHair,...u.neckSideHair,u.bangs])hair.visible=false;
    u.skirtRig.visible=false;
    u.shorts.forEach(mesh=>mesh.visible=false);
    u.legClothes.forEach(mesh=>{mesh.visible=true;mesh.material.color.set(role.trousers);});
    if(role.robe){
      u.formalSleeveButtons.forEach(mesh=>mesh.visible=false);
      for(const [j,leg] of u.legs.entries()){
        const hem=new T.Mesh(hemGeo,material(color));hem.position.set(j===0?-.027:.027,-.135,0);
        hem.rotation.z=j===0?-.075:.075;hem.scale.set(1,1,1.52);leg.add(hem);
      }
      const collar=new T.Mesh(fittingsGeo,material(role.trousers));
      collar.position.set(.144,.20,.209);collar.rotation.z=-.47;u.torsoAnchor.add(collar);
    }
    if(['sweep','incense'].includes(route.action)){
      const sweeping=route.action==='sweep',tool=new T.Group();u.armJoints[1].wrist.add(tool);
      tool.rotation.z=sweeping?-.43:.16;tool.visible=false;
      if(sweeping){const broom=buildTempleBroom(tool);broom.position.y=-.94;}
      else{const handle=new T.Mesh(stickGeo,material('#835c3f'));handle.position.y=.14;tool.add(handle);}
      person.tool=tool;
    }
    avatar.traverse(object=>{if(object.isMesh)object.castShadow=false;});
    person.avatar=avatar;
  }
  const collider=createTempleNpcIndex();
  let snapshot=null,previous=null;
  function sync(next){
    if(!next||snapshot&&next.at<=snapshot.at)return;
    previous=snapshot??next;snapshot=next;collider.update(next.actors);
  }
  function update(seconds,camera,now){
    root.visible=world.templePreferences?.npcs!==false;
    if(!root.visible)return;
    if(!snapshot)return;
    const distant=[],detailDistance=world.graphicsQuality==='performance'?17:30;
    const t=Math.max(0,Math.min(1,(now-previous.at-TEMPLE_NPC_INTERVAL)/Math.max(1,snapshot.at-previous.at)));
    let created=0;
    for(const person of people){
      const {i}=person,npc=snapshot.actors[i],last=previous.actors[i]??npc;
      const frame=npc.session?sampleTempleNpc(npc,now):null;
      const blend=(a,b)=>a+(b-a)*t;
      const x=frame?.x??blend(last.x,npc.x),z=frame?.z??blend(last.z,npc.z);
      const y=frame?.y??templeGround(x,z),motion=npc.activity,resting=motion!=='walk';
      const d=npc.rotation-last.rotation;
      const heading=frame?.rotation??(last.rotation+Math.atan2(Math.sin(d),Math.cos(d))*t);
      const dist=(camera.x-x)**2+(camera.z-z)**2;
      const sitting=(frame?.entry??0)>.5;
      if(dist>(detailDistance+(person.avatar?.parent?2:0))**2||(!person.avatar&&created>=1)){
        if(person.avatar)person.avatar.removeFromParent();
        distant.push({x,y,z,heading,sitting,bow:frame?.prostration?.bow??0,resting,person});
        continue;
      }
      if(!person.avatar){create(person);created++;}
      const avatar=person.avatar,u=avatar.userData,wasVisible=Boolean(avatar.parent);
      if(!avatar.parent)root.add(avatar);
      const poseSeconds=seconds-(person.lastPose??seconds-.065),dt=Math.max(.065,Math.min(.23,poseSeconds));
      if(wasVisible&&poseSeconds<(dist>28**2?.14:.058))continue;
      person.lastPose=seconds;
      u.meditationFrame=frame;
      u.templeGesture=null;
      const gesture=['bow','pray','sweep','incense'].includes(motion)&&!frame;
      if(gesture){
        const age=Math.max(0,now-npc.activityAt)/1000,q=Math.sin(age*2.45+i),sweep=motion==='sweep';
        const width=sweep?.16:.066,height=sweep?.93:1.32,depth=sweep?.38+q*.16:.43;
        u.templeGesture={weight:1,leanX:sweep?.21:motion==='bow'?.24+.18*Math.max(0,Math.sin(age*1.7+i))**3:.08,
          hands:[[-width,height,depth,0,1,0,0,0,1,.45],[width,height,depth,0,1,0,0,0,1,.45]]};
      }
      if(person.tool)person.tool.visible=gesture;
      const px=avatar.position.x,pz=avatar.position.z;
      avatar.position.set(x,y,z);
      avatar.rotation.y=heading;
      world.poseAvatar(avatar,wasVisible&&!resting?x-px:0,wasVisible&&!resting?z-pz:0,dt,now);
    }
    renderDistant(distant,seconds);
  }
  return {update,sync,blocked:(x,z,r,now,from)=>collider.blocked(x,z,r,now,from),
    dispose(){for(const person of people)if(person.avatar&&!person.avatar.parent)root.add(person.avatar);}};
}
