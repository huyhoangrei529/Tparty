import * as T from 'three';
import {templeProduct} from './temple-merchandise.js?v=20261216-08';
import {templePad} from './temple-layout.js?v=20261218-07';
import {isTempleNpc} from './temple-cushion-skins.js?v=20261215-04';
import {templeSparkAge,templeSparkFade} from './temple-spark-motion.js?v=20261217-02';

export function occupiedPremiumCushion(padId,owner,avatar,now){
  const pad=templePad(padId),session=avatar?.userData.meditation;
  if(isTempleNpc(owner)||!pad||pad.kind==='fish'||avatar?.userData.id!==owner||session?.id!==padId||session.kind!=='meditation'||
    !Number.isFinite(session.seatedAt)||now<session.seatedAt||session.exit||
    templeProduct(avatar.userData.avatarAppearance?.templeCushion)?.currency!=='silver')return null;
  const item=templeProduct(avatar.userData.avatarAppearance?.templeCushion);
  return {key:owner+'/'+padId,x:pad.x,y:pad.ground+pad.padTop,z:pad.z,rotation:pad.rotation,item};
}

function seed(key){
  let value=2166136261;
  for(let i=0;i<key.length;i++)value=Math.imul(value^key.charCodeAt(i),16777619);
  return value>>>0;
}
function random(n){return ((Math.imul(n^(n>>>16),0x45d9f3b)>>>0)%65521)/65521;}
const tau=2*Math.PI;
export const TEMPLE_SPARK_BUDGETS={preview:56,mobile:240,desktop:540};

export function buildTempleCushionSparks(parent,{mobile=false,preview=false}={}){
  const capacity=TEMPLE_SPARK_BUDGETS[preview?'preview':mobile?'mobile':'desktop'],emitters=new Map();
  const geometry=new T.BufferGeometry();
  const position=new T.BufferAttribute(new Float32Array(capacity*3),3).setUsage(T.DynamicDrawUsage);
  const brightness=new T.BufferAttribute(new Float32Array(capacity),1).setUsage(T.DynamicDrawUsage);
  const diameter=new T.BufferAttribute(new Float32Array(capacity),1).setUsage(T.DynamicDrawUsage);
  const tint=new T.BufferAttribute(new Float32Array(capacity*3),3).setUsage(T.DynamicDrawUsage);geometry.setAttribute('sparkColor',tint);
  geometry.setAttribute('position',position);geometry.setAttribute('brightness',brightness);geometry.setAttribute('diameter',diameter);
  geometry.setDrawRange(0,0);
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false,
    uniforms:{screenHeight:{value:440}},
    vertexShader:`
      uniform float screenHeight;
      attribute float brightness;
      attribute float diameter;
      varying float intensity;
      attribute vec3 sparkColor; varying vec3 vColor;
      void main(){
        vec4 point=modelViewMatrix*vec4(position,1.0);
        gl_Position=projectionMatrix*point;
        gl_PointSize=clamp(diameter*screenHeight*projectionMatrix[1][1]/max(1.0,-2.0*point.z),1.0,12.0);
        intensity=brightness;vColor=sparkColor;
      }
    `,
    fragmentShader:`
      varying float intensity; varying vec3 vColor;
      void main(){
        float radius=length(gl_PointCoord*2.0-1.0);
        if(radius>1.0)discard;
        float edge=1.0-smoothstep(.04,1.0,radius);
        float core=1.0-smoothstep(.08,.34,radius);
        gl_FragColor=vec4(mix(vColor,vec3(1.),core*.35),min(1.0,intensity*1.65)*(.66*core+.55*edge*edge));
      }
    `
  });
  const ringGeometry=new T.RingGeometry(.84,1,64).rotateX(-Math.PI/2);
  const ringMaterial=new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.78,depthWrite:false,side:T.DoubleSide,toneMapped:false});
  ringMaterial.onBeforeCompile=shader=>{
    shader.vertexShader='varying float auraRadius;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nauraRadius=length(position.xz);');
    shader.fragmentShader='varying float auraRadius;\n'+shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.a*=smoothstep(.84,.89,auraRadius)*(1.-smoothstep(.96,1.,auraRadius));');
  };
  const auraGeometry=new T.CylinderGeometry(1,1,1,48,1,true);
  const auraMaterial=new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.18,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,toneMapped:false});
  auraMaterial.onBeforeCompile=shader=>{
    shader.vertexShader='varying float auraHeight; varying float auraFacing;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nauraHeight=position.y+.5; vec3 av=(modelViewMatrix*instanceMatrix*vec4(position,1.)).xyz; auraFacing=abs(dot(normalize(mat3(modelViewMatrix)*mat3(instanceMatrix)*normal),normalize(-av)));');
    shader.fragmentShader='varying float auraHeight; varying float auraFacing;\n'+shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.a*=smoothstep(0.,.14,auraHeight)*pow(1.-auraHeight,2.)*smoothstep(0.,.62,auraFacing);');
  };
  const aura=new T.InstancedMesh(auraGeometry,auraMaterial,64);aura.count=0;aura.frustumCulled=false;
  const rings=new T.InstancedMesh(ringGeometry,ringMaterial,64);rings.count=0;rings.frustumCulled=false;const transform=new T.Object3D();
  const points=new T.Points(geometry,material);points.name='temple-cushion-fireflies';
  points.frustumCulled=false;points.visible=false;points.raycast=()=>{};parent.add(points,rings,aura);

  function update(sources,now,camera,screenHeight,level=3){
    const live=new Set();
    for(const source of sources){
      const {key,x,y,z}=source,distance=Math.hypot(x-camera.x,y-camera.y,z-camera.z);
      if(!preview&&distance>(mobile?16:24))continue;
      live.add(key);
      if(!emitters.has(key))emitters.set(key,{...source,distance,seed:seed(key),start:now});
      const origin=emitters.get(key);Object.assign(origin,source);
      origin.distance=distance;delete origin.stop;
    }
    for(const [key,emitter] of emitters){
      if(live.has(key))continue;
      emitter.stop??=now;
      if(now-emitter.stop>=340)emitters.delete(key);
    }
    let stored=0,active=0,ringCount=0;
    for(const emitter of [...emitters.values()].sort((a,b)=>a.distance-b.distance)){
      const {x,y,z,rotation=0,distance,start,stop,seed}=emitter;
      const strength=Math.min(1,.18+Math.max(0,now-start)/380)*(stop==null?1:Math.max(0,1-(now-stop)/340));
      const price=emitter.item?.price??1080,grade=price>=1080?1:price>=980?.88:Math.min(.65,.27+price/900);
      const hue=new T.Color(emitter.item?.color??'#ffffff').lerp(new T.Color('#ffffff'),.25);
      const fullDensity=distance<7?(mobile?32:56):distance<13?(mobile?19:30):12;
      const density=preview?Math.ceil(56*grade):Math.max(5,Math.round(fullDensity*grade*[.30,.50,.76,1][level]));
      if(stop==null)active++;
      if(ringCount<64&&strength>.01){
        const radius=(price>=980?.85:.68)+.02*Math.sin(now*.002+seed);
        transform.position.set(x,y-.16+.025,z);transform.scale.setScalar(radius*strength);transform.updateMatrix();
        rings.setMatrixAt(ringCount,transform.matrix);rings.setColorAt(ringCount,hue.clone().multiplyScalar(strength));
        transform.position.set(x,y+.35,z);transform.scale.set(radius*.94,price>=980?1.35:.88,radius*.94);transform.updateMatrix();
        aura.setMatrixAt(ringCount,transform.matrix);aura.setColorAt(ringCount,hue.clone().multiplyScalar(strength*grade));ringCount++;
      }
      for(let i=0;i<density&&stored<capacity;i++){
        const identity=(seed+Math.imul(i+1,1597334677))>>>0;
        const t=now*.001,duration=3.3+random(identity+79)*3.0;
        const age=templeSparkAge(t,random(identity+161),duration);
        const band=i%6,upper=band>=4;
        const angle=upper?rotation+Math.PI/2+random(identity+273)*Math.PI:
          rotation+random(identity+273)*tau;
        const radius=(upper?.42:.33)+random(identity+397)*.48+Math.sin(t*.43+angle)*.095;
        const horizon=angle+Math.sin(t*.47+identity)*.24;
        const slope=.32+random(identity+465)*.27,drifting=i%4===0?1-age:age;
        const lift=.035+band*.182+drifting*slope+.069*Math.sin(t*.82+angle);
        position.setXYZ(stored,x+Math.sin(horizon)*radius,y+Math.max(.025,lift),z+Math.cos(horizon)*radius);
        tint.setXYZ(stored,hue.r,hue.g,hue.b);
        brightness.setX(stored,strength*grade*templeSparkFade(age)*(.62+.38*Math.sin(t*1.5+angle)**2)*(upper?.75:1));
        diameter.setX(stored,.047+random(identity+551)*.055);
        stored++;
      }
    }
    for(const mesh of [rings,aura]){mesh.count=ringCount;mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;}
    points.userData.activeCushions=active;
    points.visible=stored>0;geometry.setDrawRange(0,stored);
    if(!stored)return;
    material.uniforms.screenHeight.value=screenHeight;
    position.needsUpdate=brightness.needsUpdate=diameter.needsUpdate=tint.needsUpdate=true;
  }
  return {update,dispose(){
    emitters.clear();points.removeFromParent();geometry.dispose();material.dispose();rings.removeFromParent();rings.dispose();ringGeometry.dispose();ringMaterial.dispose();aura.removeFromParent();aura.dispose();auraGeometry.dispose();auraMaterial.dispose();
  }};
}
