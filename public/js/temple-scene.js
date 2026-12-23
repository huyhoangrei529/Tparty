import {buildTempleLotusView} from './temple-lotus-view.js';
import {buildTempleBoardTables} from './temple-board-tables.js';
import * as T from 'three';
import {buildTempleArchitecture,templeBatch,setTempleInstance,templeCanvas,templeNoise,templeMesh} from './temple-architecture.js?v=20261223-lamp-height';
import {TEMPLE_ALTAR_OFFERINGS,TEMPLE_BELL,TEMPLE_BANYAN,TEMPLE_POND,TEMPLE_TREE,TEMPLE_INCENSE,TEMPLE_STATIONS,TEMPLE_GATE_COLUMNS,TEMPLE_GATE_X,
  TEMPLE_HALL,TEMPLE_GARDEN_TREES,templeIncenseSite,templeOfferingBlocked,templeIncenseReserved} from './temple-layout.js?v=20261222-garden2';
import {buildTemplePilgrims} from './temple-pilgrims.js?v=20261222-npc-robe';
import {sampleTempleAction,templeBellAngle,templeKneelingPrayer} from './temple-activities.js?v=20261220-02';
import {buildTempleActivityView,templeEquipmentPose} from './temple-activity-view.js?v=20261222-garden2';
import {sampleTemplePerformance} from './temple-performance.js?v=20261220-02';
import {TEMPLE_BELL_IMPACT} from './temple-rules.js?v=20261221-01';
import {sampleTempleAtmosphere} from './temple-atmosphere.js?v=20261213-01';
import {buildTempleSky} from './temple-sky.js?v=20261213-01';
import {makeFloatingLantern,makeTempleProduct} from './temple-merch-models.js?v=20261221-01';
import {templeProduct} from './temple-merchandise.js?v=20261216-08';
import {sampleAltarOffering} from './temple-altar-offering.js?v=20261215-02';
import {sampleFloatingTempleLantern,sampleTempleLanternPlacement} from './temple-lantern.js?v=20261218-07';
import {buildTempleCushionSparks,occupiedPremiumCushion} from './temple-cushion-sparks.js?v=20261220-02';

const palettes=[
  [-15,'#14243e','#040b25','#18243e','#111a2d','#c5d5f0','#182239'],
  [-9, '#253858','#131a43','#5d557c','#322e54','#bacaf0','#273047'],
  [-5, '#b97694','#4b4c83','#da95b2','#825c87','#ffbb98','#635873'],
  [-1, '#e8784d','#8176a0','#ffc185','#9a687a','#ffad77','#9e7e82'],
  [6,  '#f2cf99','#6f9dce','#ffe4c4','#9aacc4','#ffcb97','#bfae9a'],
  [23, '#badcf1','#629aca','#faf3e6','#a5b8c9','#fff0d6','#adc1c6'],
  [65, '#a8d1f0','#4d93cd','#ffffff','#a9b9cc','#fff6e8','#aac5ce']
].map(([elevation,...colors])=>({elevation,colors:colors.map(hex=>new T.Color(hex))}));
const atmosphereColors=['horizon','zenith','cloudTint','cloudShade','sunTint'];
const moonColor=new T.Color('#c5d5f0');

function controlExteriorLanterns(root,{materials,spots}){
  const slots=Array.from({length:4},()=>{
    const lamp=new T.PointLight('#ffbe77',0,8,2);
    lamp.name='temple-exterior-lantern-light';root.add(lamp);
    return {lamp,spot:null,weight:0};
  });
  let initialized=false;
  return function updateLanterns(dark,camera){
    for(const [material,intensity] of materials)material.emissiveIntensity=dark*intensity;
    if(!dark){
      for(const slot of slots){slot.lamp.intensity=0;slot.spot=null;slot.weight=0;}
      initialized=true;
      return;
    }
    const nearby=spots.map(spot=>({spot,distance:Math.hypot(camera.x-spot.x,camera.y-spot.y,camera.z-spot.z)}))
      .filter(({distance})=>distance<30).sort((a,b)=>a.distance-b.distance).slice(0,slots.length);
    for(const slot of slots){
      if(slot.spot&&!nearby.some(({spot})=>spot===slot.spot)){
        slot.weight=Math.max(0,slot.weight-.26);
        if(!slot.weight)slot.spot=null;
      }
    }
    for(const {spot,distance} of nearby){
      const slot=slots.find(slot=>slot.spot===spot)??slots.find(slot=>!slot.spot);
      if(!slot)continue;
      if(slot.spot!==spot){slot.spot=spot;slot.lamp.position.set(spot.x,spot.y-.38,spot.z);}
      const target=1-T.MathUtils.smoothstep(distance,15,30);
      slot.weight=initialized?T.MathUtils.lerp(slot.weight,target,.45):target;
    }
    for(const {lamp,weight} of slots)lamp.intensity=dark*weight*11;
    initialized=true;
  };
}
export function buildTempleScene(world,roundedBoxGeometry){
  const root=new T.Group();world.scene.add(root);
  for(const object of [...world.scene.children])if(object.isLight)world.scene.remove(object);
  const ambient=new T.HemisphereLight('#ffe9d2','#61505c',1.75),celestial=new T.DirectionalLight('#ffca91',2.25);
  celestial.name='temple-celestial-light';root.add(ambient,celestial);
  const fill=new T.PointLight('#ffc687',75,33,1.45);fill.position.set(TEMPLE_HALL.back+10,6.8,0);root.add(fill);
  const lanternLight=new T.PointLight('#ffd099',29,18,1.55);lanternLight.position.set(TEMPLE_TREE.x,3.4,TEMPLE_TREE.z);root.add(lanternLight);
  const mobile=matchMedia('(any-pointer: coarse)').matches;
  const cushionSparks=buildTempleCushionSparks(root,{mobile});
  world.scene.background=new T.Color();world.scene.fog=new T.Fog('#aac5ce',89,173);
  const sky=buildTempleSky(root,{mobile});
  const architecture=buildTempleArchitecture(root,world);
  const boardTables=buildTempleBoardTables(root,architecture.materials.stone);
  const collectibleLotuses=buildTempleLotusView(root);
  const altarProps=new Map(),propPools=new Map(),visibleProps=new Set(),replacedCandles=new Set();
  const offeringModels=Object.fromEntries(['temple_beeswax','temple_patriarch_flowers'].map(id=>{
    const model=makeTempleProduct(templeProduct(id));model.visible=false;root.add(model);return [id,model];
  }));
  function renderAltarOfferings(now){
    visibleProps.clear();replacedCandles.clear();
    function place(id,itemId,point,lit=false){
      visibleProps.add(id);
      let object=altarProps.get(id);
      if(!object){
        object=propPools.get(itemId)?.pop()??offeringModels[itemId].clone();
        object.visible=true;root.add(object);altarProps.set(id,object);
        object.name='temple-altar-offering';object.userData.itemId=itemId;
      }
      object.position.set(point.x,point.y,point.z);object.rotation.y=point.rotation;
      const flame=object.getObjectByName('offering-flame');
      if(flame){
        flame.visible=lit;flame.scale.y=.114*(.94+.06*Math.sin(now*.012+point.z));
      }
    }
    for(const record of state.offerings??[]){
      const spot=TEMPLE_ALTAR_OFFERINGS[record.station];
      if(!spot||record.expiresAt<=now||!offeringModels[record.itemId])continue;
      const [x,y,z]=spot.place;place(record.id,record.itemId,{x,y,z,rotation:spot.face},true);
      if(spot.replacement!=null)replacedCandles.add(spot.replacement);
    }
    for(const action of actions.values()){
      if(!TEMPLE_ALTAR_OFFERINGS[action.id]||visibleProps.has(action.token))continue;
      const point=sampleTempleAction(action,now),motion=sampleAltarOffering(action,point,now);
      if(motion.visible)place(action.token,action.kind==='candle'?'temple_beeswax':'temple_patriarch_flowers',motion.prop);
    }
    for(const [id,object] of altarProps){
      if(visibleProps.has(id))continue;
      object.removeFromParent();altarProps.delete(id);
      const {itemId}=object.userData;
      if(!propPools.has(itemId))propPools.set(itemId,[]);
      propPools.get(itemId).push(object);
    }
    return replacedCandles;
  }
  const updateLanterns=controlExteriorLanterns(root,architecture.exteriorLanterns);
  const interactions=buildTempleActivityView(root,world,architecture,{batch:templeBatch,setInstance:setTempleInstance,mesh:templeMesh,noise:templeNoise});
  const visitors=buildTemplePilgrims(root,world,{noise:templeNoise,roundedBoxGeometry});
  const colorMesh=(geometry,color,count)=>{
    const mesh=templeBatch(root,geometry,new T.MeshBasicMaterial({color,side:T.DoubleSide}),Array.from({length:count},()=>({sx:0,sy:0,sz:0})));
    mesh.frustumCulled=false;return mesh;
  };
  const lanternModel=makeFloatingLantern();
  lanternModel.children.forEach(part=>{part.updateMatrix();part.geometry.applyMatrix4(part.matrix);});
  const glowGeometry=new T.PlaneGeometry(1,1);
  const glowMaterial=new T.MeshBasicMaterial({color:'#ffe28b',transparent:true,opacity:.17,depthWrite:false,blending:T.AdditiveBlending});
  let lanterns=[],reflections,lanternCapacity=0;
  const pondLabels=new Map();
  function updatePondNames(now){
    const observer=world.local?.position;if(!observer)return;
    const candidates=[];
    for(const item of state.lanterns??[]){const pos=sampleFloatingTempleLantern(item,now);if(pos&&item.characterName)candidates.push({id:'lantern:'+item.id,name:item.characterName,pos});}
    for(const item of state.releasedFish??[]){const pos=architecture.koi.positions?.[item.fishIndex];if(pos&&item.characterName)candidates.push({id:'fish:'+item.fishIndex,name:item.characterName,pos});}
    const nearby=candidates.map(item=>({...item,distance:Math.hypot(item.pos.x-observer.x,item.pos.z-observer.z)})).filter(item=>item.distance<9).sort((a,b)=>a.distance-b.distance).slice(0,24),visible=new Set();
    for(const item of nearby){
      visible.add(item.id);let label=pondLabels.get(item.id);
      if(label?.name!==item.name){if(label){label.sprite.removeFromParent();label.sprite.material.map.dispose();label.sprite.material.dispose();}
        const canvas=document.createElement('canvas');canvas.width=256;canvas.height=64;const ctx=canvas.getContext('2d');ctx.fillStyle='rgba(38,29,15,.82)';ctx.beginPath();ctx.roundRect(3,6,250,52,20);ctx.fill();ctx.font='bold 25px sans-serif';ctx.fillStyle='#fff0be';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(item.name,128,33,235);
        const sprite=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(canvas),transparent:true,depthWrite:false}));sprite.name='temple-pond-name-label';sprite.scale.set(1.5,.375,1);root.add(sprite);label={sprite,name:item.name};pondLabels.set(item.id,label);
      }
      label.sprite.position.set(item.pos.x,Math.max(TEMPLE_POND.waterY,item.pos.y)+.34,item.pos.z);label.sprite.material.opacity=1-T.MathUtils.smoothstep(item.distance,6,9);
    }
    for(const [id,label] of pondLabels)if(!visible.has(id)){label.sprite.removeFromParent();label.sprite.material.map.dispose();label.sprite.material.dispose();pondLabels.delete(id);}
  }
  function renderLanterns(now){
    const positions=[];
    for(const record of state.lanterns??[]){
      const pose=sampleFloatingTempleLantern(record,now);
      if(pose)positions.push(pose);
    }
    const floatingCount=positions.length;
    for(const action of actions.values()){
      if(action.kind!=='lotus')continue;
      const motion=sampleTempleLanternPlacement(action,now);
      if(!motion?.held)continue;
      const point=sampleTempleAction(action,now),spot=action.target??TEMPLE_STATIONS[action.id];
      positions.push({x:point.x+Math.sin(spot.face)*motion.depth,y:point.y+motion.height,
        z:point.z+Math.cos(spot.face)*motion.depth,ry:spot.face,sx:.52,sy:.52,sz:.52});
    }
    if(positions.length>lanternCapacity){
      for(const mesh of lanterns){mesh.removeFromParent();mesh.dispose();}
      if(reflections){reflections.removeFromParent();reflections.dispose();}
      lanternCapacity=Math.max(8,2**Math.ceil(Math.log2(positions.length)));
      lanterns=lanternModel.children.map(part=>{
        const mesh=new T.InstancedMesh(part.geometry,part.material,lanternCapacity);
        mesh.frustumCulled=false;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
        mesh.raycast=()=>{};mesh.name='temple-floating-lanterns';root.add(mesh);return mesh;
      });
      reflections=new T.InstancedMesh(glowGeometry,glowMaterial,lanternCapacity);
      reflections.frustumCulled=false;reflections.instanceMatrix.setUsage(T.DynamicDrawUsage);
      reflections.raycast=()=>{};reflections.renderOrder=4;root.add(reflections);
    }
    for(const mesh of lanterns){
      positions.forEach((pose,index)=>setTempleInstance(mesh,index,pose));
      mesh.count=positions.length;mesh.visible=positions.length>0;
      if(positions.length)mesh.instanceMatrix.needsUpdate=true;
    }
    if(reflections){
      reflections.count=floatingCount;reflections.visible=floatingCount>0&&(world.templeDetailLevel??2)>0;
      for(let i=0;i<floatingCount;i++){
        const {x,z,sx,ry}=positions[i];
        setTempleInstance(reflections,i,{x,y:TEMPLE_POND.waterY+.012,z,rx:-Math.PI/2,rz:ry,sx:sx*1.52,sy:sx*1.15});
      }
      if(floatingCount)reflections.instanceMatrix.needsUpdate=true;
      glowMaterial.opacity=.07+.17*(atmosphere?.night??0);
    }
  }
  const sticks=colorMesh(new T.CylinderGeometry(.013,.018,.54,6),'#803826',75);
  const embers=colorMesh(new T.SphereGeometry(.025,6,4),'#ff9b60',75);
  const gradient=templeCanvas(64,64,(ctx,w,h)=>{const g=ctx.createRadialGradient(32,32,2,32,32,32);g.addColorStop(0,'#ffffff');g.addColorStop(.34,'#ffffff80');g.addColorStop(1,'#ffffff00');ctx.fillStyle=g;ctx.fillRect(0,0,w,h);});
  glowMaterial.map=gradient;
  const shade=new T.MeshBasicMaterial({map:gradient,color:'#462f3b',transparent:true,opacity:.24,depthWrite:false});
  const shadeAnchors=[...TEMPLE_GATE_COLUMNS.map(z=>[TEMPLE_GATE_X,z,3.1,.96]),[TEMPLE_TREE.x,TEMPLE_TREE.z,3.8,2.0],
    [TEMPLE_INCENSE.x,TEMPLE_INCENSE.z,2.2,1.02],[TEMPLE_BANYAN.x,TEMPLE_BANYAN.z,10.4,8.8],
    ...TEMPLE_GARDEN_TREES.map(([x,z,h])=>[x,z,h*.31,1.56])];
  const shadows=templeBatch(root,new T.PlaneGeometry(1,1),shade,shadeAnchors.map(([x,z,length,width])=>
    ({x:x-length*.29,y:.026,z:z+length*.24,rx:-Math.PI/2,rz:-.64,sx:length*2,sy:width*2})));
  shadows.raycast=()=>{};
  let atmosphere,lastAtmosphere=-Infinity;
  const lightDirection=new T.Vector3();
  function updateSky(now,level){
    const u=sky.uniforms;
    u.cloudLayers.value=level>=2?2:1;
    u.cloudMipBias.value=level===0?1.30:level===1?.57:0;
    u.cloudDrift.value.set((now%15_000_000)/15_000_000,(now%23_000_000)/23_000_000);
    sky.starUniforms.skyTime.value=(now%65_536_000)/65_536_000;
    sky.starUniforms.pixelRatio.value=world.renderer.getPixelRatio();
    if(Math.abs(now-lastAtmosphere)<950)return;
    atmosphere=sampleTempleAtmosphere(now);lastAtmosphere=now;
    const {elevation,night,moonlight,daylight,stars,cloudOpacity,sun,moon}=atmosphere;
    const upper=palettes.findIndex(p=>p.elevation>elevation);
    const a=palettes[upper<0?palettes.length-1:Math.max(0,upper-1)],b=palettes[upper<0?palettes.length-1:upper];
    const t=a===b?0:T.MathUtils.smoothstep(elevation,a.elevation,b.elevation);
    atmosphereColors.forEach((name,i)=>u[name].value.copy(a.colors[i]).lerp(b.colors[i],t));
    u.sunDirection.value.fromArray(sun);u.moonDirection.value.fromArray(moon);
    u.cloudOpacity.value=cloudOpacity;u.moonlight.value=moonlight;u.daylight.value=1-night;
    u.twilight.value=T.MathUtils.smoothstep(elevation,-14,-3)*(1-T.MathUtils.smoothstep(elevation,3,16));
    sky.starUniforms.starVisibility.value=stars;sky.field.visible=stars>.002;
    world.scene.background.copy(u.horizon.value);
    world.scene.fog.color.copy(a.colors[5]).lerp(b.colors[5],t);
    ambient.color.copy(u.cloudTint.value).lerp(moonColor,night*.83);
    ambient.intensity=.76+1.07*daylight;
    celestial.color.copy(u.sunTint.value).lerp(moonColor,moonlight);
    celestial.intensity=2.05*T.MathUtils.smoothstep(elevation,-2,29)+.79*moonlight;
    lightDirection.copy(u.sunDirection.value);lightDirection.y=Math.max(.08,lightDirection.y);
    lightDirection.lerp(u.moonDirection.value,moonlight).normalize();celestial.position.copy(lightDirection).multiplyScalar(60);
    fill.intensity=54+33*night;lanternLight.intensity=19+20*night;
    shade.opacity=.24-.12*night;
    const angle=Math.atan2(lightDirection.z,-lightDirection.x);
    shadeAnchors.forEach(([x,z,length,width],i)=>setTempleInstance(shadows,i,
      {x:x-lightDirection.x*length*.37,y:.026,z:z-lightDirection.z*length*.37,rx:-Math.PI/2,rz:angle,sx:length*2,sy:width*2}));
    shadows.instanceMatrix.needsUpdate=true;
    architecture.koi.setMoonlight(u.moonDirection.value,moonlight);
  }
  function points(count,color,size,opacity){
    const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.BufferAttribute(new Float32Array(count*3),3));
    const object=new T.Points(geometry,new T.PointsMaterial({map:gradient,color,size,transparent:true,opacity,depthWrite:false}));
    object.frustumCulled=false;root.add(object);return object;
  }
  const smoke=points(17,'#d7c7bf',.72,.27),fireflies=points(49,'#ffe5a6',.133,.65);
  const actions=new Map();let state={epoch:Date.now(),stations:{},effects:[]},reservations={},frame=-Infinity,lastBellToken=null;
  function sync(next){
    if(!next)return;
    state=next;reservations={...next.stations,...next.standingPads};actions.clear();
    for(const action of next.actions??[]){
      actions.set(action.playerId,action);
      if(action.padId)reservations[action.padId]=action.playerId;
    }
  }
  function actor(avatar,now){const action=avatar&&actions.get(avatar.userData.id);return action?sampleTempleAction(action,now):null;}
  function pose(avatar,now,apply,kneel){
    const action=actions.get(avatar.userData.id);
    if(!action)return;
    if(!avatar.userData.local&&avatar.position.distanceToSquared(world.camera.position)>75**2)return;
    if(TEMPLE_ALTAR_OFFERINGS[action.id]){
      const motion=sampleAltarOffering(action,sampleTempleAction(action,now),now);
      apply(avatar,motion.pose,1);avatar.userData.actionPoseApplied=true;return;
    }
    if(action.kind==='prayer'&&action.padId&&now>=action.performAt){
      const frame=templeKneelingPrayer(action,now);
      avatar.userData.templePrayerFrame=frame; kneel(avatar,frame);return;
    }
    const next=sampleTemplePerformance(action,avatar,now);
    avatar.userData.templePerformance=next?{token:action.token,at:now,value:next}:null;
    if(next){
      apply(avatar,next.pose,1);
      const {skirtRig}=avatar.userData;
      if(next.pose.sitMix!=null&&skirtRig.visible)for(const part of skirtRig.children)part.morphTargetInfluences[0]=next.pose.sitMix;
      avatar.userData.actionPoseApplied=true;return;
    }
    const equipment=templeEquipmentPose(action,now);
    if(equipment){apply(avatar,equipment,1);avatar.userData.actionPoseApplied=true;return;}
    const motion=action.kind==='lotus'?sampleTempleLanternPlacement(action,now):null;
    if(!motion)return;
    const hand=side=>[side*.219,motion.height+.174,motion.depth-.104,-side*.24,-.56,.79,side*.95,.18,.32,.58];
    apply(avatar,{weight:1,leanX:motion.lean,drop:motion.drop,shiftZ:.25*motion.reach,
      upperBodyBob:.095*motion.reach,shoulderBounce:[-.16*motion.reach,-.16*motion.reach],
      feet:[[-.16-.05*motion.stance,0,-.06*motion.stance],[.16+.04*motion.stance,0,-.18*motion.stance]],
      fixedHands:[true,true],handWeight:motion.handWeight,
      elbowPoles:[[-1,-.77,-.17],[1,-.77,-.17]],hands:[hand(-1),hand(1)],head:[.24*motion.weight,0,0],face:{}},1);
    avatar.userData.actionPoseApplied=true;
  }
  function update(now,camera){
    collectibleLotuses.update(now);
    const action=[...actions.values()].find(a=>a.id==='bell');
    if(action){const age=now-action.performAt,hit=TEMPLE_BELL_IMPACT,after=age-hit;
      const contacted=after>=0&&!(action.returnAt<action.performAt+hit);
      architecture.setStrikerAngle(templeBellAngle(action,now));
      architecture.bellGroup.rotation.z=contacted?.022*Math.exp(-after/580)*Math.sin(after/56):0;
      if(contacted&&after<210&&lastBellToken!==action.token){lastBellToken=action.token;world.onTempleSound?.('bell',TEMPLE_BELL);}
    }else{architecture.setStrikerAngle(0);architecture.bellGroup.rotation.z=0;}
    const seconds=Math.max(0,(now-state.epoch)/1000);
    const caught=interactions.toolState(actions,now,camera,seconds);
    const level=world.templeDetailLevel??2,lightweight=level<=1;
    updateSky(now,level);
    const light=atmosphere.night;
    architecture.koi.update(seconds,camera,light,lightweight,caught);
    renderLanterns(now);updatePondNames(now);
    architecture.animateAltar(now,camera,renderAltarOfferings(now));
    const seated=[],occupied={...world.meditationOccupancy};
    for(const activity of actions.values())if(activity.padId)occupied[activity.padId]=activity.playerId;
    for(const [pad,owner] of Object.entries(occupied)){
      const avatar=owner===world.local?.userData.id?world.local:world.remote.get(owner);
      const source=occupiedPremiumCushion(pad,owner,avatar,now,actions.get(owner));
      if(source)seated.push(source);
    }
    cushionSparks.update(seated,now,camera,world.renderer.domElement.height,level);
    if(Math.abs(now-frame)<65)return;frame=now;
    architecture.hangingLanterns.position.z=.027*Math.sin(seconds*1.53);
    updateLanterns(atmosphere.lanterns,camera);
    architecture.updateEquippedCushions(actions,camera);
    architecture.updateDetail(camera,level);architecture.animateGarden(seconds,camera,lightweight);
    architecture.gardens.fronds.position.x=.044*Math.sin(seconds*1.33);
    architecture.gardens.leaves.position.z=.035*Math.sin(seconds*1.12);
    visitors.update(seconds,camera,now);
    interactions.sceneState(state,seconds,now);
    const incense=(state.effects??[]).filter(e=>e.kind==='incense');
    let j=0;
    for(const event of incense)for(let n=0;n<(event.count??1)&&j<sticks.count;n++){
      const i=j++,site=templeIncenseSite(event.station),[x,y,z]=event.point??site?.ash??[TEMPLE_INCENSE.x,1.668,TEMPLE_INCENSE.z];
      const height=1-Math.min(.78,(now-event.at)/700_000);
      const point={x,y:y+.27*height,z:z+(n-((event.count??1)-1)/2)*.041};
      setTempleInstance(sticks,i,{...point,sy:height});setTempleInstance(embers,i,{...point,y:point.y+.27*height,sy:1.25});
    }
    const hide={sx:0,sy:0,sz:0};
    for(;j<sticks.count;j++){setTempleInstance(sticks,j,hide);setTempleInstance(embers,j,hide);}
    for(const mesh of [sticks,embers]){
      mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
    }
    const smokePosition=smoke.geometry.attributes.position;
    for(let i=0;i<smokePosition.count;i++){
      const fraction=(seconds*.38+i*.197)%1;
      smokePosition.setXYZ(i,TEMPLE_INCENSE.x+fraction*.78+Math.sin(i+seconds)*.20,1.91+fraction*2.34,TEMPLE_INCENSE.z+Math.cos(i+seconds)*.24);
    }
    const air=fireflies.geometry.attributes.position;
    for(let i=0;i<air.count;i++)air.setXYZ(i,(i%2?TEMPLE_POND.x:TEMPLE_TREE.x)+Math.sin(i*15+seconds*.41)*(i%7+.5),.31+templeNoise(i)*2.7+Math.sin(i+seconds)*.24,(i%2?TEMPLE_POND.z:TEMPLE_TREE.z)+Math.cos(i*12+seconds*.19)*(i%8+.5));
    smokePosition.needsUpdate=true;air.needsUpdate=true;fireflies.visible=light>.20&&level>0;fireflies.material.opacity=.23+.49*light;
  }
  return {root,boardTables,collectibleLotuses,mokugyo:architecture.mokugyo,sync,actor,pose,update,syncNpcs:visitors.sync,npcBlocked:visitors.blocked,highlightRibbon:interactions.highlightRibbon,
    offeringBlocked:(x,z,r,now,from)=>templeIncenseReserved(x,z,r,reservations.incense,world.local?.userData.id,from)||
      templeOfferingBlocked(state.offerings,x,z,r,from,now),dispose(){
    if(!lanternCapacity){
      lanternModel.children.forEach(part=>{part.geometry.dispose();part.material.dispose();});
      glowGeometry.dispose();glowMaterial.dispose();
    }
    collectibleLotuses.dispose();boardTables.dispose();cushionSparks.dispose();interactions.disposePlants();visitors.dispose();architecture.disposeCushionStyles();architecture.dispose();sky.dispose();
  },
    get standingPads(){return state.standingPads??{};},get stations(){return reservations;},get sweeps(){return state.sweeps??{};},get cooldowns(){return state.cooldowns??{};},get actions(){return actions;}};
}
