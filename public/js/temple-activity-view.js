import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {TEMPLE_FORTUNE_CUPS,TEMPLE_DRUM,TEMPLE_DRUMSTICK_MODEL,TEMPLE_DRUMSTICK_RESTS,TEMPLE_POND,templePlantDisplayPlot,TEMPLE_PLOTS,TEMPLE_GARDEN_GRID,TEMPLE_RIBBON_SLOTS,TEMPLE_DECOR_RIBBONS,
  templeIncenseSite,templeLeaves,templeGardenDisplayPlants,TEMPLE_SHEDDING_TREES,TEMPLE_PLANTED_SWEEP_TREES} from './temple-layout.js?v=20261221-01';
import {templeEase as ease,templeSweepStroke} from './temple-activities.js?v=20261220-02';
import {TEMPLE_FISH_CAST_MS,TEMPLE_INCENSE_IGNITE,TEMPLE_INCENSE_PLACE,TEMPLE_RIBBON_ATTACH,TEMPLE_SWEEP_READY,templePlantVisualGrowth,templePlantGrowthStage} from './temple-rules.js?v=20261222-garden2';
import {sampleTemplePerformance} from './temple-performance.js?v=20261220-02';
import {buildTempleBroom} from './temple-broom.js';
import {makeTemplePlantStage} from './temple-merch-models.js?v=20261221-01';

const clamp=T.MathUtils.clamp,lerp=T.MathUtils.lerp,pi=Math.PI;
const hand=(x,y,z,grip=.83)=>[x,y,z,0,1,0,0,0,1,grip];
const progress=(a,b,t)=>Number.isFinite(a)&&b>a&&Number.isFinite(b)?ease((t-a)/(b-a)):0;
const mat=(color,roughness=.9)=>new T.MeshStandardMaterial({color,roughness});

export function templeEquipmentPose(action,now){
  if(!action||now<action.arriveAt)return null;
  const age=now-action.performAt;
  const returning=action.returnAt?progress(action.returnAt,action.endAt,now):0;
  const fade=1-returning;
  if(action.kind==='fortune'){
    const reach=progress(0,490,age),lift=progress(530,1040,age),result=action.resultAt??Infinity;
    const back=Math.max(returning,progress(result+1590,action.endAt??Infinity,now));
    const shake=action.inputAt?Math.sin((now-action.inputAt)*.041)*Math.exp(-(now-action.inputAt)/143):0;
    const liftAmount=lift*(1-back),depth=lerp(.29,.79,reach)-.37*liftAmount;
    return {weight:Math.min(reach,1-progress(.87,1,back)),leanX:.16*(1-liftAmount),
      hands:[hand(-.225,1.06+.24*liftAmount+.065*shake,depth),hand(.225,1.06+.24*liftAmount+.065*shake,depth)],
      carry:liftAmount,shake};
  }
  if(action.kind==='planting'){
    const kneel=progress(130,1230,age)*(1-progress(3330,4300,age))*fade;
    const pat=Math.sin(age*.016)*progress(1100,1370,age)*(1-progress(2800,3320,age));
    return {weight:kneel,drop:.55,feet:[[-.19,0,-.32],[.21,0,.25]],leanX:.52,
      hands:[hand(-.15,.40+.053*pat,.44,.25),hand(.15,.38-.041*pat,.47,.22)]};
  }
  return null;
}

export function buildTempleActivityView(root,world,architecture,{batch,setInstance,mesh,noise}){
  const dry=mat('#945e36'),wheat=mat('#ac875a'),wood=mat('#513b2b'),bronze=mat('#b99250'),red=mat('#bc483b');
  const leafGeo=new T.BufferGeometry();
  leafGeo.setAttribute('position',new T.Float32BufferAttribute([0,.026,-1,-.65,0,-.12,-.42,.01,.52,0,.055,.92,.47,.013,.48,.66,.011,-.21,0,.12,.09],3));
  leafGeo.setIndex([0,1,6,1,2,6,2,3,6,3,4,6,4,5,6,5,0,6]);leafGeo.computeVertexNormals();
  const leafMat=mat('#ffffff');leafMat.side=T.DoubleSide;
  const hidden={sx:0,sy:0,sz:0};
  let leafCapacity=0;
  const leafBatches=[...TEMPLE_SHEDDING_TREES,...TEMPLE_PLANTED_SWEEP_TREES].map(tree=>{
    const count=tree.leafRadius?15:82,offset=leafCapacity;leafCapacity+=count;
    return {tree,cycle:0,count,offset};
  });
  const leafMesh=batch(root,leafGeo,leafMat,Array(leafCapacity).fill(hidden));
  leafMesh.frustumCulled=false;
  const plantStyles=new Map(),growthRoot=new T.Group();growthRoot.name='temple-growing-plants';root.add(growthRoot);
  const leaves=new T.SphereGeometry(1,9,7);
  const makePart=(parent,geo,material,x,y,z,sx=1,sy=1,sz=1)=>{const p=mesh(parent,geo,material,x,y,z);p.scale.set(sx,sy,sz);return p;};
  const treeMatrix=new T.Matrix4(),treeInstance=new T.Matrix4(),treeTransform=new T.Object3D();
  function plantStyle(seedId,stage){
    const key=seedId+'/'+stage;
    if(plantStyles.has(key))return plantStyles.get(key);
    const prototype=makeTemplePlantStage(seedId,stage).root;
    prototype.updateMatrixWorld(true);
    const bounds=new T.Box3().setFromObject(prototype),size=bounds.getSize(new T.Vector3());
    const groups=new Map(),geometries=new Set(),materials=new Set();
    prototype.traverse(part=>{
      if(!part.isMesh)return;
      geometries.add(part.geometry);materials.add(part.material);
      if(!part.visible)return;
      if(!groups.has(part.material))groups.set(part.material,[]);
      for(let i=0;i<(part.isInstancedMesh?part.count:1);i++){
        const geometry=part.geometry.index?part.geometry.toNonIndexed():part.geometry.clone();
        if(part.isInstancedMesh){part.getMatrixAt(i,treeInstance);treeMatrix.multiplyMatrices(part.matrixWorld,treeInstance);}
        else treeMatrix.copy(part.matrixWorld);
        groups.get(part.material).push(geometry.applyMatrix4(treeMatrix));
      }
      if(part.isInstancedMesh)part.dispose();
    });
    geometries.forEach(g=>g.dispose());
    for(const material of materials)if(!groups.has(material))material.dispose();
    const parts=[...groups].map(([material,shapes])=>{
      const geometry=mergeGeometries(shapes);shapes.forEach(shape=>shape.dispose());
      return {geometry,material,mesh:null};
    });
    const style={seedId,stage,bounds,size,parts,capacity:0,signature:''};plantStyles.set(key,style);return style;
  }
  function updatePlants(records,now,camera){
    const groups=new Map();
    for(const plant of templeGardenDisplayPlants(records)){
      const plot=templePlantDisplayPlot(plant);
      if(!plot||Math.hypot(plot.x-camera.x,plot.z-camera.z)>130)continue;
      const t=templePlantVisualGrowth(plant,now),stage=templePlantGrowthStage(t);
      const progress=Math.floor(t*1000)/1000;
      const style=plantStyle(plant.seedId,stage);
      if(!groups.has(style))groups.set(style,[]);
      groups.get(style).push({plant,plot,progress});
    }
    for(const style of plantStyles.values()){
      const group=groups.get(style)??[];
      const signature=group.map(({plant,plot,progress})=>plant.plotId+':'+plot.id+':'+progress).join('|');
      if(style.signature===signature)continue;
      style.signature=signature;
      if(group.length>style.capacity){
        style.capacity=Math.max(group.length,Math.min(65,Math.max(4,style.capacity*2)));
        for(const [index,part] of style.parts.entries()){
          if(part.mesh){part.mesh.removeFromParent();part.mesh.dispose();}
          part.mesh=new T.InstancedMesh(part.geometry,part.material,style.capacity);
          part.mesh.name='temple-plant-'+style.seedId+'-stage-'+style.stage+'-'+index;
          part.mesh.receiveShadow=true;part.mesh.castShadow=style.stage>=2;
          part.mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);growthRoot.add(part.mesh);
        }
      }
      const mature=group.length?plantStyle(style.seedId,3):null;
      for(const [index,{plant,plot,progress}] of group.entries()){
        const size=.26+.74*progress,width=Math.min(1.66,Math.max(mature.size.x,mature.size.z))*size;
        const sy=mature.size.y*size/Math.max(.01,style.size.y),sx=width/Math.max(.01,style.size.x,style.size.z);
        if(plant.seedId==='lotus')treeTransform.scale.setScalar(1);
        else treeTransform.scale.set(sx,sy,sx);
        treeTransform.position.set(plot.x,TEMPLE_GARDEN_GRID.soilTop-style.bounds.min.y*treeTransform.scale.y,plot.z);
        treeTransform.rotation.set(0,0,0);treeTransform.updateMatrix();
        for(const part of style.parts)part.mesh.setMatrixAt(index,treeTransform.matrix);
      }
      for(const part of style.parts)if(part.mesh){
        part.mesh.count=group.length;part.mesh.instanceMatrix.needsUpdate=true;part.mesh.computeBoundingSphere();
      }
    }
    growthRoot.userData.plantCount=[...groups.values()].reduce((total,group)=>total+group.length,0);
  }
  function disposePlants(){
    for(const style of plantStyles.values())for(const part of style.parts){
      part.mesh?.removeFromParent();part.mesh?.dispose();part.geometry.dispose();part.material.dispose();
    }
    growthRoot.removeFromParent();plantStyles.clear();
  }
  const ribbonGeo=new T.PlaneGeometry(.24,1,3,7);ribbonGeo.translate(0,-.5,0);
  const ribbonMat=mat('#ffffff',.99);ribbonMat.side=T.DoubleSide;
  const wind={value:0};ribbonMat.onBeforeCompile=shader=>{
    shader.uniforms.ribbonTime=wind;
    shader.vertexShader='uniform float ribbonTime;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n transformed.z+=position.y*position.y*(.12*sin(ribbonTime*2.2+instanceMatrix[3].z*.75-position.y*5.0)+.065*sin(uv.x*18.0));');
  };
  const ribbons=batch(root,ribbonGeo,ribbonMat,Array(TEMPLE_RIBBON_SLOTS.length*2).fill(hidden));
  const knots=batch(root,new T.TorusGeometry(.076,.014,5,12),mat('#b44056'),Array(TEMPLE_RIBBON_SLOTS.length).fill(hidden));
  ribbons.frustumCulled=knots.frustumCulled=false;
  const halo=mesh(root,new T.TorusGeometry(.23,.023,5,18),new T.MeshBasicMaterial({color:'#ffe380'}),0,0,0);halo.visible=false;
  let highlighted=null,highlightUntil=0,ribbonSignature='';
  const ribbonColors=['#b02b36','#d43845','#9d2530','#d97279','#f0d4bc'];
  const decorative=batch(root,ribbonGeo,ribbonMat,TEMPLE_DECOR_RIBBONS.map((p,i)=>({...p,sy:p.length,ry:p.angle,
    rz:.15*Math.sin(i),sx:.78+(i%5)*.09,color:ribbonColors[i%ribbonColors.length]})));
  decorative.name='Dải lụa trang trí thường trực';
  function sceneState(state,seconds,now){
    wind.value=seconds;
    let leavesDirty=false;
    for(const item of leafBatches){
      const status=state.sweeps?.[item.tree.id];
      if(!status){
        if(item.cycle){for(let i=0;i<item.count;i++)setInstance(leafMesh,item.offset+i,hidden);leavesDirty=true;}
        item.cycle=0;continue;
      }
      if(status.tree)item.tree=status.tree;
      const changed=status.cycle!==item.cycle||status.tree?.growthAt!==item.growthAt;
      if(changed){item.cycle=status.cycle;item.growthAt=status.tree?.growthAt;item.fallen=status.leaves??templeLeaves(item.tree,item.cycle);item.finished={};item.landed={};}
      const moves=status.moves??{};
      const growth=item.tree.growthAt!=null?templePlantVisualGrowth({plantedAt:item.tree.growthAt,growthMs:item.tree.growthMs??86_400_000},now):1;
      const height=item.tree.trunkHeight*(.26+.74*growth),leafSize=.55+.45*growth;
      if(!changed&&!Object.keys(moves).length&&!item.fallen?.some((p,i)=>p.fallAt&&!item.landed[i]))continue;
      for(let i=0;i<item.count;i++){
        const p=item.fallen[i],m=moves[i];
        if(!changed&&!m&&(!p?.fallAt||item.landed[i]))continue;
        const t=m?ease((now-m.at)/330):1;
        if(!changed&&m&&t===1&&item.finished?.[i]===m.at)continue;
        if(m&&t===1)(item.finished??={})[i]=m.at;
        const fall=p?.fallAt?clamp((p.fallAt-now)/(2500+(i%5)*400),0,1):0;
        if(p?.fallAt&&fall===0)item.landed[i]=true;
        leavesDirty=true;
        setInstance(leafMesh,item.offset+i,p&&fall<1&&!(m?.collected&&t===1)?{x:m?lerp(m.from.x,m.to.x,t):lerp(p.x,item.tree.x,fall)+Math.sin(fall*9+i)*fall*(1-fall)*.7,y:.025+.018*Math.sin(t*pi)+fall*height,z:m?lerp(m.from.z,m.to.z,t):lerp(p.z,item.tree.z,fall)+Math.cos(fall*11+i)*fall*(1-fall)*.7,
          ry:m?lerp(m.from.angle,m.to.angle,t):p.angle,sx:p.size*leafSize*(p.petal&&growth>=.5?.8:['bamboo','areca','coconut','pine'].includes(item.tree.style)?.38:1),sz:p.size*leafSize,sy:p.size*leafSize,
          color:p.petal&&growth>=.5?(item.tree.petalColor??'#ed9fc2'):item.tree.style==='bamboo'?'#71984f':['#a28342','#73553c','#9c6f44','#82794d'][i%4],rx:fall*Math.sin(seconds*4+i),rz:fall*Math.cos(seconds*3+i)}:hidden);
      }
    }
    if(leavesDirty){leafMesh.instanceMatrix.needsUpdate=true;if(leafMesh.instanceColor)leafMesh.instanceColor.needsUpdate=true;}
    updatePlants(state.plants??[],now,world.camera.position);
    const records=state.ribbons??[],signature=records.map(r=>r.id).join('|');
    if(signature!==ribbonSignature){
      ribbonSignature=signature;
      for(let i=0;i<knots.count;i++){
        const p=TEMPLE_RIBBON_SLOTS[records[i]?.slot];
        setInstance(knots,i,p?{...p,y:p.y+.031,ry:pi/2,rz:-.15}:hidden);
        for(const [j,side] of [-1,1].entries())setInstance(ribbons,i*2+j,p?{...p,x:p.x+side*.045,z:p.z+side*.044,
          sy:p.length*(j?.82:1),sx:.47,ry:.35*Math.sin(i)+j*.42,rz:side*.10,color:ribbonColors[i%5]}:hidden);
      }
      ribbons.instanceMatrix.needsUpdate=true;if(ribbons.instanceColor)ribbons.instanceColor.needsUpdate=true;
      knots.instanceMatrix.needsUpdate=true;
    }
    const slot=TEMPLE_RIBBON_SLOTS[records.find(r=>r.id===highlighted)?.slot];
    halo.visible=!!slot&&performance.now()<highlightUntil;
    if(halo.visible){halo.position.set(slot.x,slot.y-slot.length*.42,slot.z);halo.quaternion.copy(world.camera.quaternion);}
  }

  const sets=new Map(),pools=new Map(),impact=new Map();
  const from=new T.Vector3(),target=new T.Vector3(),right=new T.Vector3(),left=new T.Vector3();
  const up=new T.Vector3(0,1,0),axis=new T.Vector3(),yaw=new T.Quaternion();
  const rodMatrix=new T.Matrix4(),rodRotation=new T.Quaternion(),rodCenter=new T.Vector3(),rodScale=new T.Vector3();
  const shaft=new T.CylinderGeometry(.027,.041,1,8),handle=new T.CylinderGeometry(.040,.041,1,10);
  const rodMaterial=mat('#ffffff'),rodColors=[wood.color,dry.color,dry.color];
  const emberMaterial=new T.MeshBasicMaterial({color:'#ffa354'});
  const smokeMaterial=new T.PointsMaterial({color:'#d6ccc3',size:.052,opacity:.36,transparent:true,depthWrite:false});
  const dynamicPositions=(count)=>new T.BufferAttribute(new Float32Array(count*3),3).setUsage(T.DynamicDrawUsage);
  const wireMaterial=new T.LineBasicMaterial({color:'#e2ddc3',transparent:true,opacity:.77});
  const clothMaterial=mat('#a62e43');clothMaterial.side=T.DoubleSide;
  const splashMaterial=new T.MeshBasicMaterial({color:'#bedddf',transparent:true,opacity:.65,depthWrite:false,side:T.DoubleSide});
  const stickModel=(object)=>{
    const {shaftScale,tipRadius,tipDepth}=TEMPLE_DRUMSTICK_MODEL;
    makePart(object,handle,dry,0,0,.34,shaftScale,.72,shaftScale).rotation.x=pi/2;
    makePart(object,leaves,dry,0,0,.68,tipRadius,tipRadius,tipDepth);
  };
  function addTool(kind){
    const object=new T.Group();object.name='temple-prop-'+kind;root.add(object);object.visible=false;
    const item={object};
    if(kind==='sweep'){
      buildTempleBroom(object);
    }else if(kind==='fishing'){
      item.sections=new T.InstancedMesh(shaft,rodMaterial,12);item.sections.frustumCulled=false;
      item.sections.instanceMatrix.setUsage(T.DynamicDrawUsage);
      for(let i=0;i<item.sections.count;i++)item.sections.setColorAt(i,rodColors[i%3]);
      object.add(item.sections);
      item.reel=makePart(object,new T.CylinderGeometry(.095,.095,.09,12),bronze,-.054,-.045,.19);
      item.reel.rotation.z=pi/2;
      item.crank=new T.Group();item.crank.position.set(-.114,-.057,.19);object.add(item.crank);
      makePart(item.crank,handle,wood,0,.027,0,.61,.066,.61);
      makePart(item.crank,leaves,wood,-.016,.052,0,.040,.027,.028);
      const wire=new T.BufferGeometry().setAttribute('position',dynamicPositions(19));
      item.line=new T.Line(wire,wireMaterial);item.line.frustumCulled=false;
      item.float=mesh(root,new T.CapsuleGeometry(.053,.13,4,8),red,0,0,0);
      item.hook=mesh(root,new T.TorusGeometry(.043,.009,4,11,pi*1.48),bronze,0,0,0);
      item.ripple=mesh(root,new T.RingGeometry(.86,1,32),splashMaterial.clone(),0,0,0);
      item.ripple.rotation.x=-pi/2;
      item.fish=architecture.koi.makeCaughtFish();root.add(item.line,item.fish);
      item.extra=[item.line,item.float,item.hook,item.ripple,item.fish];
    }else if(kind==='planting'){
      makePart(object,leaves,dry,0,0,0,.047,.025,.035);
    }else if(kind==='ribbon'){
      const geo=new T.PlaneGeometry(1,1,1,14);
      geo.setAttribute('position',dynamicPositions(30));
      geo.boundingSphere=new T.Sphere(new T.Vector3(),1.4);
      item.cloth=mesh(object,geo,clothMaterial,0,0,0);
    }else if(kind==='incense'||kind==='hallIncense'){
      item.sticks=Array.from({length:3},(_,i)=>{
        const stick=new T.Group();stick.position.z=(i-1)*.041;object.add(stick);
        makePart(stick,shaft,dry,0,0,0,.36,.54,.36);
        const ember=makePart(stick,leaves,emberMaterial,0,.27,0,.021,.028,.021);
        return {stick,ember};
      });
      item.smoke=new T.Points(new T.BufferGeometry().setAttribute('position',dynamicPositions(8)),smokeMaterial);
      item.smoke.frustumCulled=false;object.add(item.smoke);
    }else if(kind==='fortune'){
      makePart(object,shaft,wheat,0,0,0,.51,.37,.51);
    }
    return item;
  }
  const drumsticks=[-1,1].map(side=>{
    const p=new T.Group();p.name='temple-drumstick-'+side;root.add(p);stickModel(p);return p;
  });
  function restDrumsticks(){
    for(const [i,object] of drumsticks.entries()){
      const {x,y,z}=TEMPLE_DRUMSTICK_RESTS[i];
      object.position.set(x,y,z);
      object.rotation.set(0,0,0);
    }
  }
  restDrumsticks();
  function place(object,prop,avatar){
    yaw.setFromAxisAngle(up,avatar.rotation.y);
    object.position.copy(prop.position).applyQuaternion(yaw).add(avatar.position);
    object.quaternion.copy(yaw).multiply(prop.rotation);
  }
  function contact(token,label,at,now,point,meta={},suffix=label){
    if(now<at||now-at>180)return;
    const id=token+'/'+suffix+'/'+at;
    if(impact.has(id))return;
    impact.set(id,now);world.onTempleSound?.(label,point,{...meta,token});
  }
  function flexRod(item,performance){
    from.set(0,0,0);
    for(let i=0;i<item.sections.count;i++){
      const t=(i+1)/item.sections.count;
      target.set(0,-performance.tension*.97*t**2.4,2.38*t);
      axis.copy(target).sub(from);
      const radius=lerp(.84,.19,t);
      rodCenter.copy(from).lerp(target,.5);rodScale.set(radius,axis.length()+.014,radius);
      rodRotation.setFromUnitVectors(up,axis.normalize());
      item.sections.setMatrixAt(i,rodMatrix.compose(rodCenter,rodRotation,rodScale));from.copy(target);
    }
    item.sections.instanceMatrix.needsUpdate=true;
    return from;
  }
  function fishingView(item,performance,now,action,seconds){
    item.crank.rotation.x=performance.reelAngle;
    const tip=flexRod(item,performance).clone();
    item.object.updateWorldMatrix(true,false);item.object.localToWorld(tip);
    const {cast,returning,landing,destination,win,since,tension,splashAge}=performance;
    const end=destination.clone().lerp(tip,1-cast*(1-returning));
    end.y+=Math.sin(cast*pi)*1.13;
    const wire=item.line.geometry.attributes.position;
    for(let i=0;i<wire.count;i++){
      const t=i/(wire.count-1);
      const sag=.28*(1-clamp(tension,0,1))*Math.sin(t*pi)*cast;
      wire.setXYZ(i,lerp(tip.x,end.x,t),Math.max(TEMPLE_POND.waterY-.15,lerp(tip.y,end.y,t)-sag),lerp(tip.z,end.z,t));
    }
    wire.needsUpdate=true;item.line.visible=performance.floating;
    item.float.position.copy(end);item.float.visible=performance.floating;
    item.hook.position.copy(end);item.hook.position.y-=.17;item.hook.visible=performance.floating;
    item.float.rotation.z=.13*Math.sin(now*.009)*cast;
    const release=win&&since>=2150&&since<2780;
    const splash=splashAge>=0&&splashAge<850||release;
    if(splash){
      const age=release?since-2150:splashAge,point=release?destination:landing;
      item.ripple.visible=true;item.ripple.position.set(point.x,TEMPLE_POND.waterY+.019,point.z);
      item.ripple.scale.setScalar(.095+age*.00079);
      item.ripple.material.opacity=.53*(1-age/(release?630:850));
    }
    contact(action.token,'splash',action.performAt+TEMPLE_FISH_CAST_MS,now,landing);
    if(action.inputAt)contact(action.token,'reel',action.inputAt,now,item.object.position);
    if(Number.isInteger(action.fishIndex)&&(win?since<2220:action.hookedAt!=null&&cast>.99&&returning<.72)){
      item.fish.visible=true;
      const struggle=win?1-progress(1600,2200,since):.48+.52*clamp(tension,0,1);
      const shoal=item.fish.userData.pose(action.fishIndex,seconds,struggle);
      const engage=win?1:progress(action.biteAt,action.biteAt+480,now);
      if(performance.fishPoint)item.fish.position.copy(performance.fishPoint);
      else{item.fish.position.copy(end);item.fish.position.y-=win?.22:.34;}
      if(!win){
        item.fish.position.set(lerp(shoal.x,item.fish.position.x,engage),lerp(shoal.y,item.fish.position.y,engage),lerp(shoal.z,item.fish.position.z,engage));
        item.fish.position.y=Math.min(item.fish.position.y,TEMPLE_POND.waterY-.07);
      }
      const caughtYaw=Math.atan2(end.x-tip.x,end.z-tip.z);
      const turn=Math.atan2(Math.sin(caughtYaw-shoal.yaw),Math.cos(caughtYaw-shoal.yaw));
      item.fish.rotation.set((win?.83:.17)*engage,shoal.yaw+turn*engage,.26*struggle*Math.sin(now*.024),'YXZ');
      caught.set(action.fishIndex,item.fish.position);
    }
  }
  function ribbonView(item,performance,avatar,age){
    const positions=item.cloth.geometry.attributes.position;
    const a=performance.ends[0],b=performance.ends[1],knot=performance.center;
    item.object.position.copy(avatar.position);item.object.rotation.y=avatar.rotation.y;
    const knotWeight=ease((age-2890)/800);
    for(let row=0;row<=14;row++){
      const t=row/14,mid=Math.sin(t*pi),p=from.copy(a).lerp(b,t).lerp(knot,mid*knotWeight);
      p.y-=mid*.14*(1-knotWeight);p.z+=Math.sin(t*10+age*.006)*.014*mid;
      const width=.064*(.84+.16*mid);
      positions.setXYZ(2*row,p.x,p.y-width,p.z);
      positions.setXYZ(2*row+1,p.x,p.y+width,p.z);
    }
    positions.needsUpdate=true;item.cloth.geometry.computeVertexNormals();
  }
  let previouslyActive=false;
  const caught=new Map();
  function toolState(actions,now,camera,seconds){
    caught.clear();
    if(!actions.size&&!previouslyActive)return caught;
    previouslyActive=actions.size>0;
    for(const [id,item] of sets)if(actions.get(id)?.kind!==item.kind){
      if(item.kind==='sweep'&&item.token)world.onTempleStopSound?.(item.token,'sweep');
      if(item.kind==='fortune'&&item.token)world.onTempleStopSound?.(item.token,'fortune');
      item.object.visible=false;for(const part of item.extra??[])part.visible=false;
      pools.get(item.kind).push(item);sets.delete(id);
    }
    for(const cupInfo of TEMPLE_FORTUNE_CUPS){
      const cup=architecture.gardens.fortuneCups.get(cupInfo.id);
      cup.position.set(cupInfo.x,cupInfo.y,cupInfo.z);cup.rotation.set(0,0,0);cup.userData.sticks.rotation.x=0;cup.userData.sticks.count=15;
    }
    restDrumsticks();const skin=architecture.gardens.drumFace;skin.position.x=TEMPLE_DRUM.x+.62;
    for(const [id,action] of actions){
      const avatar=id===world.local?.userData.id?world.local:world.remote.get(id),kind=action.kind;
      if(!avatar||!['drum','sweep','fishing','fortune','planting','ribbon','incense','hallIncense'].includes(kind))continue;
      if(kind==='sweep'){
        const point=templeSweepStroke(action,now,{x:avatar.position.x,z:avatar.position.z,rotation:avatar.rotation.y});
        if(point.contact){
          const at=action.performAt+TEMPLE_SWEEP_READY+point.cycle*1760;
          for(const offset of [440,810,1130])contact(action.token,'sweep',at+offset,now,point,
            {accent:.70+.13*Math.sin(point.cycle*3+offset)});
        }else world.onTempleStopSound?.(action.token,'sweep');
      }else if(kind==='fortune'){
        if(!action.returnAt&&action.inputAt){
          const yaw=avatar.rotation.y;
          contact(action.token,'fortuneShake',action.inputAt+36,now,
            {x:avatar.position.x+Math.sin(yaw)*.41,z:avatar.position.z+Math.cos(yaw)*.41});
        }
        if(action.returnAt&&action.returnAt<(action.resultAt??Infinity)+1230)world.onTempleStopSound?.(action.token,'fortune');
        if(action.resultAt&&!(action.returnAt<action.resultAt+1230)){
          const landing=TEMPLE_FORTUNE_CUPS.find(c=>c.id===action.id);
          contact(action.token,'fortuneLand',action.resultAt+1230,now,{x:landing.x+.26,z:landing.z+.51});
        }
      }
      const near=camera.distanceToSquared(avatar.position)<75**2,age=now-action.performAt;
      const hiddenPlayer=id!==world.local?.userData.id&&world.templePreferences?.players===false;
      if((!near||hiddenPlayer&&kind!=='fishing')&&kind!=='drum'){
        const hiddenItem=sets.get(id);
        if(hiddenItem){hiddenItem.object.visible=false;for(const part of hiddenItem.extra??[])part.visible=false;}
        continue;
      }
      const cached=avatar.userData.templePerformance;
      const pose=cached?.token===action.token&&Math.abs(cached.at-now)<4?cached.value:sampleTemplePerformance(action,avatar,now);
      if(kind==='drum'){
        if(!pose)continue;
        for(const [i,object] of drumsticks.entries())place(object,pose.props[i],avatar);
        for(const hit of pose.hits){
          const elapsed=age-hit.at;
          if(elapsed>=0&&elapsed<520)skin.position.x+=.021*hit.accent*Math.sin(elapsed*.095)*Math.exp(-elapsed/130);
          for(const side of hit.sides)contact(action.token,'drum',action.performAt+hit.at,now,
            {x:TEMPLE_DRUM.x+.62,z:TEMPLE_DRUM.z+(side?1:-1)*.21},{side:side?1:-1,accent:hit.accent*(hit.sides.length>1?.78:1)},'drum'+side);
        }
        continue;
      }
      if(!pools.has(kind))pools.set(kind,[]);
      if(!sets.has(id)){const item=pools.get(kind).pop()??addTool(kind);item.kind=kind;sets.set(id,item);}
      const item=sets.get(id),object=item.object;item.token=action.token;
      for(const part of item.extra??[])part.visible=false;
      if(pose?.prop)place(object,pose.prop,avatar);
      object.visible=Boolean(pose?.prop||kind==='ribbon'&&pose?.ends&&!pose.release)&&!pose?.placed;
      if(kind==='fishing'&&pose){
        fishingView(item,pose,now,action,seconds);
        if(hiddenPlayer){object.visible=false;for(const part of item.extra)part.visible=false;}
      }else if(kind==='ribbon'&&pose){
        if(object.visible)ribbonView(item,pose,avatar,age);
        if(!(action.returnAt<action.performAt+TEMPLE_RIBBON_ATTACH)){
          contact(action.token,'cloth',action.performAt+TEMPLE_RIBBON_ATTACH,now,avatar.position);
        }
      }else if((kind==='incense'||kind==='hallIncense')&&pose){
        for(const [i,{stick,ember}] of item.sticks.entries()){
          stick.visible=i<(action.count??1);stick.position.z=(i-((action.count??1)-1)/2)*.041;ember.visible=pose.lit;
        }
        item.smoke.visible=!!pose.lit&&camera.distanceToSquared(avatar.position)<31**2;
        if(item.smoke.visible){
          const attr=item.smoke.geometry.attributes.position;
          for(let i=0;i<attr.count;i++){
            const lift=(now*.00052+i*.127)%1;
            attr.setXYZ(i,.047*Math.sin(lift*6+i),.29+lift*.46,.033*Math.cos(lift*4+i));
          }
          attr.needsUpdate=true;
        }
        const site=templeIncenseSite(action.id);
        const ignite=action.performAt+(site.outdoor?3410:TEMPLE_INCENSE_IGNITE);
        if(!(action.returnAt<ignite))
          contact(action.token,'ignite',ignite,now,site.outdoor?avatar.position:{x:site.flame[0],z:site.flame[2]});
        if(action.placedAt)contact(action.token,'ash',action.placedAt,now,{x:site.ash[0],z:site.ash[2]});
      }else if(kind==='fortune'||kind==='planting'){
        const equipment=templeEquipmentPose(action,now);
        if(!equipment)continue;
        avatar.userData.armJoints[1].wrist.getWorldPosition(right);
        avatar.userData.armJoints[0].wrist.getWorldPosition(left);
        if(kind==='fortune'){
          const cup=architecture.gardens.fortuneCups.get(action.id),p=TEMPLE_FORTUNE_CUPS.find(c=>c.id===action.id);
          from.copy(right).lerp(left,.5);from.y-=.15;
          cup.position.lerp(from,equipment.carry);cup.rotation.z=equipment.shake*.17*equipment.carry;cup.userData.sticks.rotation.x=equipment.shake*.115;
          const elapsed=(now-(action.resultAt??Infinity))*.001;object.visible=elapsed>=0&&elapsed<=3.31&&!(action.returnAt<action.resultAt+1230);
          if(object.visible){
            cup.userData.sticks.count=14;
            const t=Math.min(1,elapsed/1.23);
            object.position.set(lerp(from.x,p.x+.26,t),lerp(from.y+.47,p.y+.03,t)+Math.sin(t*pi)*.80,lerp(from.z,p.z+.51,t));
            object.rotation.z=-t*pi/2;object.rotation.y=t*.67;
          }
        }else{
          const plot=TEMPLE_PLOTS.find(p=>p.id===action.id);
          if(plot)object.position.copy(right).lerp(target.set(plot.x,TEMPLE_GARDEN_GRID.soilTop,plot.z),progress(1880,2520,age));
          object.visible=age>1460&&age<2660&&!action.returnAt;
        }
      }
    }
    for(const [key,at] of impact)if(now-at>1500)impact.delete(key);
    return caught;
  }
  return {sceneState,toolState,disposePlants,highlightRibbon(id){highlighted=id;highlightUntil=performance.now()+11_000;}};
}
