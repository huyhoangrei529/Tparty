import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {MarchingCubes} from 'three/addons/objects/MarchingCubes.js';
import {templeSparkAge,templeSparkFade} from './temple-spark-motion.js?v=20261217-02';

const tau=Math.PI*2;
const cloudVolumes=new Map();
const premiumColors=['#d55066','#8765c6','#46af98','#459cd8','#d871a5'];
const gold='#efc35e';
const vector=point=>new T.Vector3(...point);
const metal=(color,metalness=.67,roughness=.27)=>new T.MeshStandardMaterial({color,metalness,roughness});
const glow=(color,intensity)=>new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:intensity,roughness:.33,metalness:.24});
const effect=(color,opacity)=>new T.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false,side:T.DoubleSide,toneMapped:false});

function mesh(parent,geometry,material,x=0,y=0,z=0){
  const object=new T.Mesh(geometry,material);
  parent.add(object);
  object.position.set(x,y,z);
  return object;
}
function batchStaticModel(root){
  root.updateMatrixWorld(true);
  const inverse=root.matrixWorld.clone().invert();
  const batches=new Map();
  root.traverse(object=>{
    if(!object.isMesh)return;
    for(let parent=object.parent;parent&&parent!==root;parent=parent.parent)if(parent.userData.rotatingRing)return;
    const geometries=batches.get(object.material)??[];
    const geometry=object.geometry.index?object.geometry.toNonIndexed():object.geometry.clone();
    geometries.push(geometry.applyMatrix4(new T.Matrix4().multiplyMatrices(inverse,object.matrixWorld)));
    batches.set(object.material,geometries);
    object.geometry.dispose();
  });
  for(const child of [...root.children]){
    let animated=false;
    child.traverse(object=>{if(object.userData.rotatingRing)animated=true;});
    if(!animated)child.removeFromParent();
    else if(!child.userData.rotatingRing){
      for(const part of [...child.children])if(!part.userData.rotatingRing)part.removeFromParent();
    }
  }
  for(const [material,geometries] of batches){
    mesh(root,mergeGeometries(geometries),material);
    for(const geometry of geometries)geometry.dispose();
  }
  return root;
}
function joint(parent,radius,thickness,material,x,y,z=0){
  return mesh(parent,new T.TorusGeometry(radius,thickness,7,36),material,x,y,z);
}
function wire(parent,points,radius,material,steps=22){
  const path=new T.CatmullRomCurve3(points.map(vector));
  return mesh(parent,new T.TubeGeometry(path,steps,radius,7,false),material);
}
function ribbon(parent,points,material){
  const position=[],uv=[],indices=[];
  points.forEach(([x,y,z],i)=>{
    const f=i/(points.length-1),width=.054*Math.sin(Math.PI*f)**.63;
    const tilt=f*tau*1.6;
    for(const side of [-1,1]){
      position.push(x+width*side*Math.cos(tilt),y+width*side*.36,z+width*side*Math.sin(tilt));
      uv.push(f,(side+1)/2);
    }
    if(i){const a=i*2;indices.push(a-2,a,a-1,a-1,a,a+1);}
  });
  const geometry=new T.BufferGeometry();
  geometry.setIndex(indices);
  geometry.setAttribute('position',new T.Float32BufferAttribute(position,3));
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geometry.computeVertexNormals();
  mesh(parent,geometry,material);
}
function spindle(parent,shape,material,x=0,y=0,z=0){
  return mesh(parent,new T.LatheGeometry(shape.map(point=>new T.Vector2(...point)),20),material,x,y,z);
}
function band(parent,radius,y,material){
  const ring=joint(parent,radius,.009,material,0,y);
  ring.rotation.x=Math.PI/2;
  return ring;
}
function verticalBands(parent,levels,radius,material){
  for(const level of levels)band(parent,radius,level,material);
}
function stamp(parent,points,depth,material,x,y,z=0){
  const shape=new T.Shape();
  points.forEach(([px,py],i)=>i?shape.lineTo(px,py):shape.moveTo(px,py));
  shape.closePath();
  return mesh(parent,new T.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelThickness:.008,bevelSize:.006,bevelSegments:2}),material,x,y,z-depth/2);
}
function lotusCrown(root,item,ornament,shaft,gems){
  const crown=new T.Group();
  root.add(crown);crown.position.y=1.04;
  const ringA=new T.Group(),ringB=new T.Group();
  ringA.name='staff-ring-outer';ringB.name='staff-ring-inner';
  ringA.userData.rotatingRing=ringB.userData.rotatingRing=true;
  ringA.position.y=.115;ringB.position.y=.135;
  crown.add(ringA,ringB);
  const rose=joint(ringA,.243,.010,ornament,0,0);
  rose.scale.y=1.13;
  joint(ringB,.211,.006,shaft,0,0,.012);
  for(let i=0;i<5;i++){
    const angle=i*tau/5;
    mesh(ringA,new T.OctahedronGeometry(.020),gems,.243*Math.cos(angle),.274*Math.sin(angle));
  }
  const petalShape=[[0,0],[-.073,.044],[-.105,.127],[-.073,.20],[0,.27],[.073,.20],[.105,.127],[.073,.044]];
  for(let layer=0;layer<2;layer++){
    const count=layer?6:9;
    for(let i=0;i<count;i++){
      const a=(i+(layer?.5:0))*tau/count;
      const pivot=new T.Group();
      pivot.position.set(Math.cos(a)*.069,layer*.068,Math.sin(a)*.069);
      pivot.rotation.y=-a+Math.PI/2;
      crown.add(pivot);
      const edge=stamp(pivot,petalShape,.015,ornament,0,0);
      edge.rotation.x=.55-layer*.30;
      const flower=stamp(pivot,petalShape,.017,gems,0,.017,.013);
      flower.rotation.x=edge.rotation.x;flower.scale.set(.78,.84,.8);
    }
  }
  const core=glow(new T.Color(item.color).lerp(new T.Color(item.accent),.54),.78);
  const crystal=mesh(crown,new T.IcosahedronGeometry(.119,1),core,0,.192,0);
  crystal.scale.y=1.30;
  for(const side of [-1,1]){
    for(let i=0;i<2;i++){
      const x=side*(.19+i*.059);
      joint(crown,.045-i*.009,.008,ornament,x,-.019-i*.040,.028*i);
      wire(crown,[[x,-.06,0],[x+side*.021,-.16,.018],[x-side*.026,-.27-i*.066,.020]],.006,ornament);
      spindle(crown,[[0,0],[.024,.009],[.016,.085],[.008,.11],[0,.12]],shaft,x-side*.026,-.375-i*.066,.020);
    }
  }
  const streamer=effect(item.accent,.25);
  for(let i=0;i<2;i++){
    const points=Array.from({length:34},(_,j)=>{
      const f=j/33,angle=f*tau*1.35+i*Math.PI,r=.15+Math.sin(Math.PI*f)*.10;
      return [Math.sin(angle)*r,.97-f*1.58,Math.cos(angle)*r];
    });
    ribbon(root,points,streamer);
  }
}

export function buildTempleWeapon(item){
  const root=new T.Group(),shaft=metal(item.color,.38,.37);
  const ornament=metal(item.key==='lotus_black'?'#a391b4':gold,.58),accent=metal(item.accent);
  if(item.premium){ornament.emissive.copy(ornament.color);ornament.emissiveIntensity=.17;}
  const short=item.key==='nine_tooth'||item.key==='crescent';
  const end=short?.98:1.14,bottom=-.70;
  const grip=metal(item.premium?item.color:'#503426',.12,.48);
  root.name=item.id;
  if(item.key==='spirit'){
    wire(root,[[0,bottom,0],[.06,-.44,-.04],[0,-.06,0],[-.055,.33,.02],[.06,.72,.01],[.14,1.04,0],[.044,1.19,.05]],.042,shaft,38);
    wire(root,[[.06,.61,.01],[-.10,.91,.02],[-.083,1.16,.052],[0,1.19,.03]],.026,shaft);
    mesh(root,new T.IcosahedronGeometry(.103,2),glow(item.accent,.7),.027,1.13,.04);
    joint(root,.141,.010,ornament,.027,1.13,.04).rotation.z=.3;
  }else{
    spindle(root,[[0,bottom],[.043,bottom+.015],[.044,-.2],[.038,0],[.033,.55],[.039,end],[0,end+.02]],shaft);
  }
  spindle(root,[[0,-.123],[.052,-.12],[.047,.10],[.050,.12],[0,.127]],grip);
  verticalBands(root,[-.66,-.13,.13],.044,ornament);
  if(item.premium){
    const jewel=glow(item.color,.46);
    verticalBands(root,[-.61,-.54,.24,.53,.88],.041,ornament);
    lotusCrown(root,item,ornament,accent,jewel);
  }else if(item.key==='nine_ring'){
    const frame=joint(root,.154,.017,ornament,0,end+.021);frame.scale.y=1.12;
    spindle(root,[[0,-.05],[.041,0],[.024,.17],[0,.20]],ornament,0,end+.018);
    for(let i=0;i<9;i++){
      const a=Math.PI+i*Math.PI/8;
      const link=joint(root,.040,.009,accent,.174*Math.cos(a),end+.021+.175*Math.sin(a),.032*(i%2));
      link.rotation.y=(i%2?.8:-.65);
    }
  }else if(item.key==='gold_cudgel'){
    for(const y of [-.62,1.09]){
      spindle(root,[[0,-.085],[.053,-.079],[.052,.079],[0,.093]],ornament,0,y);
      verticalBands(root,[y-.06,y-.03,y+.03,y+.06],.052,accent);
    }
    verticalBands(root,[-.45,-.41,.77,.81],.040,ornament);
  }else if(item.key==='nine_tooth'){
    wire(root,[[-.29,end+.02,0],[-.19,end+.08,0],[0,end+.104,0],[.19,end+.08,0],[.29,end+.02,0]],.036,ornament);
    for(let i=-4;i<=4;i++){
      const x=i*.064,y=end+.07-Math.abs(i)*.010;
      wire(root,[[x,y,0],[x,y-.081,.035],[x,y-.172,.031],[x,y-.210,.086]],.016,accent,13);
      const point=mesh(root,new T.ConeGeometry(.017,.048,7),accent,x,y-.219,.093);point.rotation.x=-.83;
    }
  }else if(item.key==='crescent'){
    stamp(root,[[-.27,.04],[-.20,.16],[-.09,.213],[.06,.21],[.225,.14],[.255,.048],[.19,.077],[.079,.082],[-.044,.067],[-.146,.04],[-.21,-.016]],.028,accent,0,end);
    wire(root,[[0,end-.12,0],[.034,end+.029,0],[.06,end+.137,0]],.035,ornament);
    stamp(root,[[0,-.15],[-.085,-.032],[-.071,.052],[.073,.052],[.079,-.032]],.032,accent,0,bottom+.050);
  }else{
    const count=item.key==='hundred_bamboo'?24:8;
    for(let i=0;i<count;i++){
      const y=bottom+.038+i*(end-bottom-.015)/count;
      band(root,.043+Math.sin(i*1.45)*.003,y,accent);
    }
    for(const side of [-1,1]){
      const leaf=mesh(root,new T.SphereGeometry(1,12,7),accent,side*.13,.76+side*.19,.032);
      leaf.scale.set(.13,.029,.055);leaf.rotation.z=side*.41;
    }
    if(item.key==='ivory_bamboo')wire(root,[[0,.98,0],[.071,.92,.021],[.082,.79,.031],[.125,.72,0]],.009,metal('#b23640'));
  }
  return batchStaticModel(root);
}

function cloudVolume(tier,radius,material){
  if(cloudVolumes.has(tier))return cloudVolumes.get(tier).clone();
  const resolution=[28,34,40][tier],baseY=.23;
  const domain=[radius*1.32,.43,radius*1.01];
  const volume=new MarchingCubes(resolution, material,false,false,22000);
  const shapes=[[0,baseY,0,radius*.67,.244,radius*.52]];
  const count=[6,11,17][tier];
  for(let i=0;i<count;i++){
    const a=i*tau/count,r=(.58+.13*Math.sin(i*4.7))*radius;
    const size=radius*(.29+.044*Math.cos(i*3.1));
    shapes.push([Math.cos(a)*r,.204+.049*Math.sin(i*2),Math.sin(a)*r*.72,size,.162+.052*Math.cos(i*1.9),size*.91]);
  }
  const blend=.045;
  for(let z=1;z<resolution-1;z++)for(let y=1;y<resolution-1;y++)for(let x=1;x<resolution-1;x++){
    const px=(2*x/resolution-1)*domain[0],py=(2*y/resolution-1)*domain[1]+baseY,pz=(2*z/resolution-1)*domain[2];
    let distance=10;
    for(const [cx,cy,cz,rx,ry,rz] of shapes){
      const d=(Math.sqrt(((px-cx)/rx)**2+((py-cy)/ry)**2+((pz-cz)/rz)**2)-1)*.16;
      const h=Math.max(0,blend-Math.abs(distance-d))/blend;
      distance=Math.min(distance,d)-h*h*blend*.25;
    }
    volume.setCell(x,y,z,.5-distance);
  }
  volume.isolation=.5;volume.update();
  const geometry=new T.BufferGeometry();
  for(const name of ['position','normal']){
    const data=volume.geometry.attributes[name].array.slice(0,volume.count*3);
    geometry.setAttribute(name,new T.BufferAttribute(data,3));
  }
  volume.geometry.dispose();
  geometry.scale(...domain);
  geometry.translate(0,baseY,0);
  geometry.normalizeNormals();
  cloudVolumes.set(tier,geometry);
  return geometry.clone();
}

export function buildTempleCloud(item){
  const root=new T.Group(),tier=item.tier;
  root.name=item.id;
  const color=new T.Color(item.color),highlight=new T.Color(item.accent);
  const palette=tier===2?premiumColors.map(value=>new T.Color(value)):[color];
  const radius=[.63,.80,1.04][tier];
  const stone=new T.MeshStandardMaterial({vertexColors:true,color:0xffffff,roughness:1,transparent:true,opacity:.89,depthWrite:true,emissive:item.accent,emissiveIntensity:.22});
  stone.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`float rim=abs(dot(normalize(normal),normalize(vViewPosition))); diffuseColor.a*=mix(.42,1.,smoothstep(0.,.65,rim)); outgoingLight=mix(outgoingLight,diffuseColor.rgb,.38);
#include <opaque_fragment>`);
  };
  const core=cloudVolume(tier,radius,stone);
  tintCloud(core,palette,highlight);
  const volume=mesh(root,core,stone);
  const layers=new T.Group();layers.name='cloud-formations';root.add(layers);
  const puffGeometry=new T.SphereGeometry(1,18,12);
  const puffCount=[6,11,17][tier];
  for(let i=0;i<puffCount;i++){
    const a=i*tau/puffCount,rad=radius*(.79+.12*Math.sin(i*4.7)),size=radius*(.27+.055*Math.sin(i*3.1));
    const hue=palette[i%palette.length].clone().lerp(highlight,.46);
    const m=new T.MeshStandardMaterial({color:hue,roughness:1,transparent:true,opacity:.43,depthWrite:false,emissive:hue,emissiveIntensity:.28});
    m.onBeforeCompile=shader=>{shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`float rim=abs(dot(normalize(normal),normalize(vViewPosition))); diffuseColor.a*=smoothstep(0.,.85,rim); outgoingLight=mix(outgoingLight,diffuseColor.rgb,.45);
#include <opaque_fragment>`);};
    const puff=mesh(layers,puffGeometry,m,Math.cos(a)*rad,.17+.045*Math.sin(i*2),Math.sin(a)*rad*.72);
    puff.scale.set(size,.13+size*.24,size*.88);puff.userData.restY=puff.position.y;puff.userData.puffScale=puff.scale.toArray();puff.userData.restPosition=puff.position.toArray();
    puff.renderOrder=2;
  }
  const curls=[1,4,8][tier];
  for(let i=0;i<curls;i++){
    const a=i*tau/curls,points=Array.from({length:13},(_,j)=>{
      const f=j/12,r=radius*(.70+.24*f),phase=a+f*.79;
      return [Math.cos(phase)*r,.16+.053*Math.sin(Math.PI*f),Math.sin(phase)*r*.70];
    });
    const hue=palette[i%palette.length].clone().lerp(highlight,.55);
    wire(layers,points,.016+tier*.003,effect(hue,.20),24).userData.restY=0;
  }
  const ray=new T.Raycaster(new T.Vector3(0,1,0),new T.Vector3(0,-1,0));
  root.userData.surface=ray.intersectObject(volume,false)[0]?.point.y??.43;
  return root;
}

function tintCloud(geo,palette,highlight){
  const position=geo.attributes.position,colors=[];
  const tint=new T.Color();
  for(let i=0;i<position.count;i++){
    const x=position.getX(i),y=position.getY(i),z=position.getZ(i);
    const angle=Math.atan2(z,x)+1.45*(y-.21)*Math.sin(x*2.4+z*2.1);
    const phase=(angle+tau*2)%tau/tau*palette.length,index=Math.floor(phase);
    tint.copy(palette[index]).lerp(palette[(index+1)%palette.length],phase-index);
    const brightness=Math.pow(T.MathUtils.clamp(y/.48,0,1),1.3);
    tint.lerp(highlight,palette.length>1?.05+.28*brightness:.23+.46*brightness);
    colors.push(tint.r,tint.g,tint.b);
  }
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
}

export function buildWeaponHalo(item,robeHalo){
  const root=new T.Group(),dark=item.key==='lotus_black',scale=robeHalo?1.21:1;
  root.name='temple-weapon-halo';
  const base=effect(item.color,dark?.77:.65),edge=effect(item.accent,dark?.70:.45);
  joint(root,.63,.021,base,0,0);joint(root,.693,.008,edge,0,0,-.006);
  joint(root,.57,.006,edge,0,0,.012);
  for(let i=0;i<16;i++){
    const a=i*tau/16,pivot=new T.Group();
    pivot.rotation.z=a;root.add(pivot);
    const relief=stamp(pivot,[[0,.617],[-.027,.664],[0,.745],[.027,.664]],.009,i%2?edge:base,0,0);
    relief.rotation.y=.14;
  }
  batchStaticModel(root);
  root.position.set(0,1.40,robeHalo?-.50:-.37);
  root.scale.setScalar(scale);
  return root;
}

const gemstoneShape=new T.OctahedronGeometry(1,0);
const sparkleShape=new T.IcosahedronGeometry(1,0);
const particleMaterial=new T.MeshBasicMaterial({color:0xffffff,toneMapped:false,transparent:true,depthWrite:false});
particleMaterial.onBeforeCompile=shader=>{
  shader.vertexShader='attribute float sparkAlpha; varying float vSparkAlpha; varying float vFacet;\n'+shader.vertexShader
    .replace('#include <begin_vertex>','#include <begin_vertex>\nvSparkAlpha=sparkAlpha; vFacet=abs(normalize(mat3(modelViewMatrix)*mat3(instanceMatrix)*normal).z);');
  shader.fragmentShader='varying float vSparkAlpha; varying float vFacet;\n'+shader.fragmentShader
    .replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb=mix(diffuseColor.rgb*.55, mix(diffuseColor.rgb,vec3(1.),.60),vFacet); diffuseColor.a*=vSparkAlpha;');
};
const dummy=new T.Object3D();
const waveShape=new T.RingGeometry(.86,1,64).rotateX(-Math.PI/2);
function waveMaterial(color){
  const material=effect(color,0);
  material.onBeforeCompile=shader=>{
    shader.vertexShader='varying float waveRadius;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nwaveRadius=length(position.xz);');
    shader.fragmentShader='varying float waveRadius;\n'+shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.a*=smoothstep(.86,.90,waveRadius)*(1.-smoothstep(.96,1.,waveRadius));');
  };
  return material;
}

export function gearEffects(root,item,{halo=false}={}){
  const cloud=item.kind==='cloud',tier=item.tier??0,gem=cloud&&tier>0;
  const colors=cloud?(tier===2?premiumColors:[new T.Color(item.color).lerp(new T.Color(item.accent),.40)]):item.kind==='weapon'?['#f0b64a','#ffe9a0']:[item.accent];
  const count=cloud?[5,13,24][tier]:halo?9:11;
  const geometry=(gem?gemstoneShape:sparkleShape).clone(),alpha=new T.InstancedBufferAttribute(new Float32Array(count),1);
  geometry.setAttribute('sparkAlpha',alpha);
  const sparks=new T.InstancedMesh(geometry,particleMaterial,count),waves=[];
  sparks.frustumCulled=false;root.add(sparks);
  for(let i=0;i<count;i++)sparks.setColorAt(i,new T.Color(colors[i%colors.length]));
  if(cloud){
    for(let i=0;i<[0,3,5][tier];i++)waves.push(mesh(root,waveShape,waveMaterial(colors[i%colors.length]),0,-.026-i*.008));
  }
  return {
    update(time,quality){
      sparks.count=Math.min(count,quality===0?(cloud?Math.ceil(count*.18):0):quality===1?Math.ceil(count*.45):quality===2?Math.ceil(count*.70):count);
      for(let i=0;i<sparks.count;i++){
        const age=templeSparkAge(time,i*.618%1,(gem?3.2:1.9)+(i%4)*.41),a=i*2.399+time*.38+age*(gem?3.4:.8);
        const r=cloud?[.61,.80,1.06][tier]*(.63+age*.30):halo?.56+age*.13:.12+age*.23;
        const baseSize=gem||halo ? .016 : .011;
        const size=(baseSize+.013*Math.sin(i*2.1)**2)*(.45+.55*Math.sin(Math.PI*age));
        if(halo)dummy.position.set(Math.sin(a)*r,Math.cos(a)*r,(i%3-1)*.032);
        else dummy.position.set(Math.sin(a)*r,(cloud?.20:1.14)+age*(gem?2.08:.32),Math.cos(a)*r*.72);
        dummy.rotation.set(a,a*.56,a*.22);
        dummy.scale.set(size*(gem?.74:1),size*(gem?1.65:1),size*.68);
        dummy.updateMatrix();sparks.setMatrixAt(i,dummy.matrix);
        alpha.setX(i,templeSparkFade(age));
      }
      sparks.instanceMatrix.needsUpdate=true;alpha.needsUpdate=true;
      for(const [i,wave] of waves.entries()){
        const age=(time*.65+i/waves.length)%1;
        wave.visible=quality>0||tier===2||i===0;
        wave.scale.setScalar((.36+age*(tier===2?1.17:.90)));
        wave.material.opacity=(.82-.18*age)*T.MathUtils.smoothstep(1-age,0,.28)*T.MathUtils.smoothstep(age,0,.07);
      }
    },
    dispose(){sparks.removeFromParent();sparks.dispose();geometry.dispose();for(const wave of waves){wave.material.dispose();wave.removeFromParent();}}
  };
}
