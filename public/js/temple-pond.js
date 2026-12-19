import * as T from 'three';
import {TEMPLE_POND} from './temple-layout.js?v=20261218-07';
import {KOI_COUNT,sampleTempleKoi} from './temple-koi-motion.js?v=20261218-07';

const TAU=2*Math.PI;
const koiColors=['#f04f2b','#f58425','#bd301f','#db4f32','#d06826','#fcf3dd'];
export {KOI_COUNT,sampleTempleKoi};

function poseKoi(index,swing,place){
  place(0,0,0,0,0,1);
  place(1,swing*.10,-.636,.76*swing,.11*swing,index%4===0?1.18:.84,0,.49+swing*.24);
  place(2,0,-.056,0,0,.91,.151,swing*.15);
  for(const [j,side] of [-1,1].entries()){
    place(3+j,side*.151,.20,side*(-1.16+.31*swing),-.15*side,.64,-.045);
    place(5+j,side*.117,.476,0,0,.033,.035);
    place(7+j,side*.112,-.13,side*(-.63+.16*swing),.13*side,.38,-.091);
  }
  place(9,0,-.32,0,Math.PI,.37,-.091);
}

function koiBody(){
  const profile=[[-.67,0,0],[-.63,.052,.05],[-.50,.077,.078],[-.34,.132,.123],[-.15,.195,.176],
    [.09,.228,.188],[.30,.196,.166],[.46,.151,.127],[.57,.110,.087],[.628,.059,.042],[.649,0,0]];
  const points=[],uv=[],indices=[],sides=20;
  for(const [i,[z,width,height]] of profile.entries())for(let j=0;j<=sides;j++){
    const a=j*TAU/sides;
    points.push(Math.sin(a)*width,-.022*(z+.2)+Math.cos(a)*height,z);
    uv.push((z+.67)/1.32,j/sides);
    if(i<profile.length-1&&j<sides){const k=i*(sides+1)+j;indices.push(k,k+sides+1,k+1,k+1,k+sides+1,k+sides+2);}
  }
  const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(points,3));
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geometry.setIndex(indices);geometry.computeVertexNormals();return geometry;
}

export function buildTemplePond(root,batch,setInstance,noise,stone){
  const p=TEMPLE_POND,mesh=(geometry,material,y)=>{
    const object=new T.Mesh(geometry,material);object.position.set(p.x,y,p.z);root.add(object);return object;
  };
  const lathe=points=>new T.LatheGeometry(points.map(([r,y])=>new T.Vector2(r,y)),96);
  const copings=lathe([[p.radius-.66,p.bottomY],[p.radius-.66,.18],[p.radius-.61,.33],[p.radius-.46,.42],
    [p.radius-.10,.42],[p.radius,.30],[p.radius,-.12],[p.radius-.1,-.26]]);
  const basinStone=stone.clone();basinStone.side=T.DoubleSide;basinStone.color.set('#757976');
  mesh(copings,basinStone,0);
  const bottom=mesh(new T.CircleGeometry(p.radius-.61,80),new T.MeshStandardMaterial({color:'#416268',roughness:.92}),p.bottomY);
  bottom.rotation.x=-Math.PI/2;
  const pebbles=Array.from({length:62},(_,i)=>{
    const a=TAU*noise(i+675),r=2.3+5.95*noise(i+80),s=.13+.27*noise(i+114);
    return {x:p.x+Math.cos(a)*r,z:p.z+Math.sin(a)*r,y:p.bottomY+.023,sx:s,sy:s*.41,sz:s*.85,
      color:['#5f766b','#79908b','#7c8178'][i%3]};
  });
  batch(root,new T.IcosahedronGeometry(1,1),new T.MeshStandardMaterial({roughness:.94}),pebbles);
  const seams=Array.from({length:96},(_,i)=>{
    const a=i*TAU/96,r=p.radius-.34;
    return {x:p.x+Math.cos(a)*r,z:p.z+Math.sin(a)*r,y:.422,ry:-a,sx:.40,sy:.004,sz:.021};
  });
  batch(root,new T.BoxGeometry(1,1,1),new T.MeshStandardMaterial({color:'#625f54',roughness:1}),seams);

  const wave={value:0},moonDirection={value:new T.Vector3(0,1,0)},moonStrength={value:0};
  const waterMat=new T.MeshStandardMaterial({color:'#3c8189',roughness:.31,metalness:.16,transparent:true,opacity:.48,depthWrite:false});
  waterMat.onBeforeCompile=shader=>{
    shader.uniforms.pondTime=wave;
    shader.uniforms.pondMoonDirection=moonDirection;shader.uniforms.pondMoonStrength=moonStrength;
    shader.vertexShader='varying vec2 pondUV; varying vec3 pondWorld;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n pondUV=position.xy;pondWorld=(modelMatrix*vec4(position,1.0)).xyz;');
    shader.fragmentShader='uniform float pondTime,pondMoonStrength; uniform vec3 pondMoonDirection; varying vec2 pondUV; varying vec3 pondWorld;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec2 p=pondUV;
      float waveA=sin(dot(p,vec2(3.8,2.1))+pondTime*1.72);
      float waveB=sin(dot(p,vec2(-1.35,4.35))-pondTime*1.28+waveA*.42);
      float rim=smoothstep(4.5,9.3,length(p));
      float glint=pow(max(0.0,(waveA*.55+waveB*.45)),8.0);
      diffuseColor.rgb*=.88+.12*waveA+.055*waveB;
      diffuseColor.rgb+=vec3(.09,.115,.12)*glint;
      diffuseColor.a+=rim*.17;`).replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      if(pondMoonStrength>.001){
        vec3 ripple=normalize(vec3(waveA*.105+waveB*.046,1.0,waveB*.13));
        vec3 halfway=normalize(pondMoonDirection+normalize(cameraPosition-pondWorld));
        float reflection=max(0.0,dot(ripple,halfway));
        float streak=pow(reflection,90.0)*(.42+.58*glint)+.23*pow(reflection,27.0);
        totalEmissiveRadiance+=vec3(.29,.39,.62)*streak*pondMoonStrength*.24;
      }`);
  };
  const water=mesh(new T.CircleGeometry(p.radius-.65,96),waterMat,p.waterY);
  water.rotation.x=-Math.PI/2;

  const bodyGeo=koiBody(),swimming=bodyGeo.clone();
  swimming.setAttribute('fishIndex',new T.InstancedBufferAttribute(Float32Array.from({length:KOI_COUNT},(_,i)=>i),1));
  const bodyMat=new T.MeshStandardMaterial({roughness:.46,color:'#ffffff',side:T.DoubleSide});
  bodyMat.onBeforeCompile=shader=>{
    shader.uniforms.fishTime=wave;
    shader.vertexShader='attribute float fishIndex; uniform float fishTime; varying vec3 koiP; varying vec2 koiUV; varying float koiId;\n'+
      shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      koiP=position;koiUV=uv;koiId=fishIndex;
      float flex=smoothstep(.10,.79,.14-position.z);
      transformed.x+=sin(fishTime*6.5+fishIndex*1.43-(position.z+.67)*4.2)*.10*flex;`);
    shader.fragmentShader='varying vec3 koiP; varying vec2 koiUV; varying float koiId;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      float dorsal=smoothstep(-.105,.06,koiP.y),seed=koiId*.83;
      float blotch=sin(koiP.z*14.0+seed+sin(koiP.x*16.0+seed))+.38*sin(koiP.z*27.0+koiP.x*22.0+seed);
      float red=smoothstep(.17,.43,blotch)*dorsal;
      float black=smoothstep(.78,1.15,sin(koiP.z*21.0+seed*2.0)*sin(koiP.x*34.0-seed))*dorsal*step(1.5,mod(koiId,4.0));
      float row=floor(koiUV.x*35.0);
      vec2 cells=vec2(fract(koiUV.x*35.0),fract(koiUV.y*22.0+mod(row,2.0)*.5))-.5;
      float scales=smoothstep(.38,.53,length(cells))*.045*smoothstep(.14,.25,koiUV.x)*(1.0-smoothstep(.81,.91,koiUV.x));
      float gillArc=abs(koiP.z-(.347+.22*abs(koiP.y)+1.9*koiP.y*koiP.y));
      float gills=(1.0-smoothstep(.010,.022+fwidth(gillArc),gillArc))*smoothstep(.09,.149,abs(koiP.x))
        *(1.0-smoothstep(.081,.130,abs(koiP.y)));
      float lipArc=abs(koiP.y-(-.037+.23*abs(koiP.x)));
      float mouth=(1.0-smoothstep(.006,.015+fwidth(lipArc),lipArc))*smoothstep(.567,.648,koiP.z);
      diffuseColor.rgb=mix(vec3(.89,.87,.76),diffuseColor.rgb,red);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.043,.039,.037),black*.86)*(1.0-scales-.22*gills-.60*mouth);`);
  };
  const finShape=new T.Shape();
  finShape.moveTo(0,.028);finShape.bezierCurveTo(.14,-.07,.30,-.24,.32,-.48);
  finShape.bezierCurveTo(.18,-.52,.08,-.43,0,-.29);finShape.bezierCurveTo(-.09,-.39,-.18,-.54,-.31,-.49);
  finShape.bezierCurveTo(-.30,-.27,-.14,-.055,0,.028);
  const finGeo=new T.ShapeGeometry(finShape,6).rotateX(-Math.PI/2);
  const finMat=new T.MeshStandardMaterial({color:'#e2d8b7',roughness:.64,side:T.DoubleSide,transparent:true,opacity:.82,depthWrite:false});
  const dorsalGeo=new T.ShapeGeometry(new T.Shape([new T.Vector2(-.26,0),new T.Vector2(.37,0),new T.Vector2(.14,.130),new T.Vector2(-.08,.153)]),5).rotateY(-Math.PI/2);
  const eyeGeo=new T.SphereGeometry(1,8,6),eyeMat=new T.MeshStandardMaterial({color:'#1d2020',roughness:.34});
  const initial=Array.from({length:KOI_COUNT},(_,i)=>({x:p.x,y:-.45,z:p.z,color:koiColors[i%koiColors.length]}));
  const silent=initial.map(({x,y,z})=>({x,y,z}));
  const parts=[[swimming,bodyMat],[finGeo,finMat],[dorsalGeo,finMat],[finGeo,finMat],[finGeo,finMat],
    [eyeGeo,eyeMat],[eyeGeo,eyeMat],[finGeo,finMat],[finGeo,finMat],[dorsalGeo,finMat]];
  const moving=parts.map(([geometry,material],i)=>batch(root,geometry,material,i===0?initial:silent));
  for(const part of moving){
    part.boundingSphere=new T.Sphere(new T.Vector3(p.x,-.35,p.z),p.radius+1);
    part.instanceMatrix.setUsage(T.DynamicDrawUsage);
  }
  const positions=[],released=new Map(),caughtLast=new Map(),hide={sx:0,sy:0,sz:0};
  let lastFrame=-Infinity,hiddenFish=0;
  function update(seconds,camera,light,performanceMode,caught){
    wave.value=seconds;waterMat.color.setRGB(.076+.025*light,.246-.078*light,.288-.052*light);
    const distance=(camera.x-p.x)**2+(camera.z-p.z)**2;
    const interval=distance>43**2?.072:performanceMode?.046:.029;
    let mask=0;
    for(const id of caught?.keys()??[])mask|=1<<id;
    if(mask===hiddenFish&&(distance>67**2||seconds-lastFrame<interval))return;
    lastFrame=seconds;hiddenFish=mask;
    for(let i=0;i<KOI_COUNT;i++){
      if(caught?.has(i)){
        positions[i]=null;caughtLast.set(i,caught.get(i));
        released.delete(i);
        for(const part of moving)setInstance(part,i,hide);
        continue;
      }
      if(caughtLast.has(i)){
        released.set(i,{at:seconds,point:caughtLast.get(i).clone()});
        caughtLast.delete(i);
      }
      let {x,y,z,yaw,tail:swing,size}=sampleTempleKoi(i,seconds);
      const release=released.get(i);
      if(release){
        const mix=T.MathUtils.smoothstep(seconds-release.at,0,3.4);
        if(mix===1)released.delete(i);
        const recoveryYaw=Math.atan2(x-release.point.x,z-release.point.z);
        const turn=Math.atan2(Math.sin(yaw-recoveryYaw),Math.cos(yaw-recoveryYaw));
        yaw=recoveryYaw+turn*mix;
        x=T.MathUtils.lerp(release.point.x,x,mix);z=T.MathUtils.lerp(release.point.z,z,mix);
        y=T.MathUtils.lerp(Math.min(p.waterY-.10,release.point.y),y,mix);
      }
      positions[i]={x,y,z};
      const cos=Math.cos(yaw),sin=Math.sin(yaw);
      poseKoi(i,swing,(part,side,forward,ry,rx,scale,height=0,rz=0)=>setInstance(moving[part],i,{
        x:x+size*(cos*side+sin*forward),y:y+size*height,z:z+size*(-sin*side+cos*forward),
        ry:yaw+ry,rx,rz,sx:size*scale,sy:size*scale,sz:size*scale}));
    }
    for(const part of moving)part.instanceMatrix.needsUpdate=true;
  }
  function makeCaughtFish(){
    const fish=new T.Group(),geometry=bodyGeo.clone(),skin=bodyMat.clone();
    skin.onBeforeCompile=bodyMat.onBeforeCompile;
    const index=new T.Float32BufferAttribute(new Float32Array(geometry.attributes.position.count),1);
    geometry.setAttribute('fishIndex',index);
    fish.add(...parts.map(([geo,material],i)=>new T.Mesh(i===0?geometry:geo,i===0?skin:material)));
    fish.userData.pose=(id,seconds,struggle)=>{
      if(fish.userData.fishIndex!==id){
        index.array.fill(id);index.needsUpdate=true;
        skin.color.set(koiColors[id%koiColors.length]);fish.userData.fishIndex=id;
      }
      const sample=sampleTempleKoi(id,seconds);
      fish.scale.setScalar(sample.size);
      poseKoi(id,T.MathUtils.lerp(sample.tail,Math.sin(seconds*15+id),struggle),(i,x,z,ry,rx,scale,y=0,rz=0)=>{
        const part=fish.children[i];part.position.set(x,y,z);part.rotation.set(rx,ry,rz);part.scale.setScalar(scale);
      });
      return sample;
    };
    return fish;
  }
  return {water,positions,update,makeCaughtFish,setMoonlight(direction,strength){
    moonDirection.value.copy(direction);moonStrength.value=strength;
    waterMat.roughness=.31+.21*strength;waterMat.metalness=.16-.10*strength;
  }};
}
