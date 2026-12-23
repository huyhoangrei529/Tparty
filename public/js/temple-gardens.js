import * as T from 'three';
import {TEMPLE_GARDENS,TEMPLE_GARDEN_TREES,TEMPLE_BAMBOO,templeBambooOriginalHeight,TEMPLE_DRUM,TEMPLE_DRUM_HOLDER,TEMPLE_DRUM_HANDLE_REST_HEIGHT,TEMPLE_DRUMSTICK_RESTS,TEMPLE_FORTUNE_STAND,TEMPLE_FORTUNE_CUPS} from './temple-layout.js?v=20261221-01';

const pi=Math.PI;
const lathe=(profile,n=24)=>new T.LatheGeometry(profile.map(([x,y])=>new T.Vector2(x,y)),n);
const mat=(color,roughness=.85)=>new T.MeshStandardMaterial({color,roughness});

export function buildTempleGardens(root,{mesh,batch,box,rod,pavilionStructure,noise,materials}){
  const {red,gold,wood,warm,leaf}=materials;
  const edging=mat('#eee6d3',.96),dirt=mat('#634639'),ivory=mat('#d9d6c6',.72);
  const lowPolyLeaf=new T.IcosahedronGeometry(1,1),buds=new T.IcosahedronGeometry(1,0);
  const blossoms=[],crowns=[],shrubs=[];
  for(const [j,plot] of TEMPLE_GARDENS.entries()){
    const {x,z,w,d}=plot;
    box(root,dirt,x,.12,z,w-.36,.24,d-.36);
    for(const s of [-1,1]){
      box(root,edging,x+s*(w/2-.09),.155,z,.18,.31,d);
      box(root,edging,x,.155,z+s*(d/2-.09),w-.36,.31,.18);
    }
    for(let i=0;i<14;i++){
      const px=x+(noise(i+26*j)-.5)*(w-.62),pz=z+(noise(i+57*j+192)-.5)*(d-.60),s=.21+.30*noise(i+9*j);
      if(Math.hypot(px-x,pz-z)<.67)continue;
      shrubs.push({x:px,y:.37+s*.42,z:pz,sx:s*.85,sy:s,sz:s,color:i%2?'#617648':'#788349'});
      if(i%2===0)blossoms.push({x:px+.07,y:.48+s*.8,z:pz, sx:.09,sy:.10,sz:.11,color:j%2?'#e6c08e':'#cd827e'});
    }
  }
  const palms=[],palmRings=[],petalSources=[];
  const stemGeometry=new T.CylinderGeometry(1,1,1,8),ringGeometry=new T.CylinderGeometry(1,1,1,10);
  for(const [i,[x,z,h,style,base=0]] of TEMPLE_GARDEN_TREES.entries()){
    const palm=style==='coconut'||style==='areca',slender=style==='areca';
    const bend=(.30+noise(i+91)*.62)*(slender?.42:1),orientation=i*2.399963;
    const offset=(t,phase)=>t*t*bend*phase;
    const shaft=t=>[x+offset(t,Math.sin(orientation)),base+h*t,z+offset(t,Math.cos(orientation))];
    const top=palm?shaft(1):[x+.52,base+h,z-.37];
    if(palm){
      const radius=slender?.111:.224,steps=5;
      for(let j=0;j<steps;j++)rod(root,wood,shaft(j/steps),shaft((j+1)/steps),radius*(1-.28*j/steps));
      for(let j=1;j<13;j++){
        const t=j/14,[a,y,b]=shaft(t),r=radius*(1-.28*t)+.01;
        palmRings.push({x:a,y,z:b,sx:r,sy:.039,sz:r,color:slender?'#83876a':'#988168'});
      }
      for(let k=0;k<(slender?11:9);k++){
        const angle=k*(slender?2.399963:2*pi/9)+orientation;
        const size=slender?.52+noise(i+k)*.18:.88+noise(i+k)*.25;
        palms.push({x:top[0],y:top[1],z:top[2],ry:angle,rx:-.19+noise(k+i*7)*.52,sx:size,sy:size,sz:size,
          color:k%2?'#44734a':'#628856'});
      }
      continue;
    }
    rod(root,wood,[x,base,z],[x+.10,base+h*.48,z-.09],.34);
    rod(root,wood,[x+.10,base+h*.48,z-.09],top,.22);
    if(style==='bloom')petalSources.push({x:top[0],z:top[2],height:top[1],base,seed:i,color:i%3?'#e9a2a9':'#f1cd83'});
    for(let j=0;j<12;j++){
      const a=j*2.4+i,d=1.0+1.9*noise(j+59*i),px=top[0]+Math.cos(a)*d,pz=top[2]+Math.sin(a)*d;
      const y=base+h-.68+1.22*noise(100+j+i*13),s=(style==='bloom'?.93:1.28)+noise(j+15)*.63;
      if(j<6)rod(root,wood,[top[0]-.18,base+h*.68,top[2]],[px,y-.16,pz],.11);
      crowns.push({x:px,y,z:pz,sx:s*1.13,sy:s*.67,sz:s,color:j%4===0?'#49684a':j%3===0?'#77905a':'#5c8050'});
      if(style==='bloom')for(let k=0;k<5;k++)blossoms.push({x:px+(noise(k+i*7)-.5)*s*1.72,y:y+s*.46+noise(k+j)*.3,
        z:pz+(noise(k+7+j*4)-.5)*s*1.82,sx:.24,sy:.19,sz:.26,color:i%3?(k%2?'#dc95a5':'#e7b5af'):(k%2?'#e5a546':'#f1cb74')});
    }
  }
  batch(root,lowPolyLeaf,leaf,shrubs);
  batch(root,buds,leaf,blossoms);
  const leaves=new T.Group(),quadrants=new Map();root.add(leaves);
  for(const pose of crowns){
    const sector=[Math.floor(pose.x/23),Math.floor(pose.z/22)].join('|');
    if(!quadrants.has(sector))quadrants.set(sector,[]);
    quadrants.get(sector).push(pose);
  }
  for(const poses of quadrants.values())batch(leaves,lowPolyLeaf,leaf,poses);
  batch(root,ringGeometry,mat('#ffffff'),palmRings);
  const fernPositions=[],fernIndices=[];
  for(let i=0;i<15;i++){
    const s=(i+.55)/15,long=s*4.25,y=Math.sin(s*pi)*.98-s*.96,width=Math.sin(s*pi)*1.06+.045;
    for(const side of [-1,1]){
      const j=fernPositions.length/3;
      fernPositions.push(side*.018,y,long,side*width,y-.29,long+.42,side*width*.69,y-.19,long+.56,side*.018,y,long+.23);
      fernIndices.push(j,j+1,j+2,j,j+2,j+3);
    }
    {
      const j=fernPositions.length/3;
      const start=i===0?0:long,startY=i===0?0:y;
      fernPositions.push(-.025,startY,start,.025,startY,start,.022,y-.05,long+.33,-.022,y-.05,long+.33);
      fernIndices.push(j,j+1,j+2,j,j+2,j+3);
    }
  }
  const frond=new T.BufferGeometry();frond.setAttribute('position',new T.Float32BufferAttribute(fernPositions,3));
  frond.setIndex(fernIndices);frond.computeVertexNormals();
  const frondMat=mat('#ffffff');frondMat.side=T.DoubleSide;
  const fronds=batch(root,frond,frondMat,palms);
  const bambooStems=[],bambooLeaves=[],jointNodes=[];
  for(const [i,{x,z}] of TEMPLE_BAMBOO.entries()){
    for(let j=0;j<6;j++){
      const theta=j*2.399963+i,spread=.10+noise(i*23+j)*.45;
      const px=x+Math.cos(theta)*spread,pz=z+Math.sin(theta)*spread,h=2*templeBambooOriginalHeight(i,j);
      const r=.035+noise(j+39+i)*.044,color=['#557542','#76934c','#8b9e62'][j%3];
      bambooStems.push({x:px,y:h/2,z:pz,sx:r,sy:h,sz:r,color});
      for(let k=1;k<16;k++)jointNodes.push({x:px,y:k*h/16,z:pz,sx:r*1.18,sy:.032,sz:r*1.18,color:'#536a3c'});
      for(let k=0;k<7;k++){
        const a=theta+k*2.399963,t=.49+k*.066,scale=.30+noise(i+j+k*22)*.34;
        bambooLeaves.push({x:px,y:h*t,z:pz,ry:a,rx:.20+k*.04,
          sx:scale*.60,sy:scale*.70,sz:scale*.68,color:k%3?'#547b42':'#72985a'});
      }
    }
  }
  const bambooMaterial=mat('#ffffff',.93);
  batch(root,stemGeometry,bambooMaterial,bambooStems);batch(root,ringGeometry,bambooMaterial,jointNodes);
  batch(root,frond,frondMat,bambooLeaves);

  const petalGeo=new T.SphereGeometry(1,7,4),petalMaterial=mat('#ffffff',.86);
  const petalBatch=new T.InstancedMesh(petalGeo,petalMaterial,petalSources.length*8);
  petalBatch.name='temple-falling-petals';petalBatch.frustumCulled=false;root.add(petalBatch);
  const dummy=new T.Object3D(),petalColor=new T.Color();
  function updatePetals(seconds,camera,lightweight){
    let count=0;
    for(const {x,z,height,base,seed,color} of petalSources){
      if((x-camera.x)**2+(z-camera.z)**2>(lightweight?24:40)**2)continue;
      for(let i=0;i<(lightweight?4:8);i++){
        const key=seed*8+i,angle=key*2.39996,t=(seconds*(.09+noise(key+12)*.10)+noise(key+41))%1;
        const r=.24+1.8*noise(key+306),wind=Math.sin(seconds*.62+angle+t*5)*t*.48;
        dummy.position.set(x+Math.cos(angle)*r+wind,base+.08+(height-base-.48)*(1-t),
          z+Math.sin(angle)*r+Math.cos(seconds*.41+t*4+angle)*t*.61);
        dummy.rotation.set(t*9+angle,angle+t*11,t*7);
        dummy.scale.set(.10+noise(key)*.05,.028,.076);dummy.updateMatrix();
        petalBatch.setMatrixAt(count,dummy.matrix);petalBatch.setColorAt(count++,petalColor.set(color));
      }
    }
    petalBatch.count=count;petalBatch.instanceMatrix.needsUpdate=true;
    if(petalBatch.instanceColor)petalBatch.instanceColor.needsUpdate=true;
  }

  const cylinderBase=(radius,height,segments)=>new T.CylinderGeometry(radius,radius,height,segments);
  const drum=TEMPLE_DRUM;
  pavilionStructure(drum);
  const drumBody=mesh(lathe([[.85,-.62],[1.09,-.44],[1.20,0],[1.09,.44],[.85,.62]],30),red,drum.x,1.72+drum.rise,drum.z);
  drumBody.rotation.z=pi/2;
  let drumFace;
  for(const s of [-1,1]){
    const skin=mesh(cylinderBase(.87,.08,32),ivory,drum.x+s*.62,1.72+drum.rise,drum.z);skin.rotation.z=pi/2;
    if(s===1)drumFace=skin;
    box(root,wood,drum.x+s*.46,.60+drum.rise,drum.z,.32,1.06,1.57);
  }
  const rack=TEMPLE_DRUM_HOLDER,restHeight=TEMPLE_DRUM_HANDLE_REST_HEIGHT;
  box(root,wood,rack.x,rack.y,rack.z,rack.width,rack.height,rack.depth);
  box(root,wood,rack.x,rack.y+(rack.height+restHeight)/2,TEMPLE_DRUMSTICK_RESTS[0].z+.19,.40,restHeight,.065);
  const f=TEMPLE_FORTUNE_STAND;
  pavilionStructure(f);
  for(const side of [-1,1]){
    box(root,wood,f.x-1.94,.67+f.rise,f.z+side*1.8,.49,.89,.49);
  }
  box(root,wood,f.x-1.94,1.025+f.rise,f.z,1.02,.17,5.42);
  box(root,gold,f.x-1.415,1.041+f.rise,f.z,.037,.047,5.37);
  const fortuneCups=new Map(),cupWood=wood.clone();cupWood.color.set('#946139');
  const cupGeometry=lathe([[0,0],[.20,0],[.225,.043],[.224,.31],[.258,.42],[.244,.47],[.199,.47],[.184,.34],[.177,.07],[0,.07]],28);
  const stickGeo=new T.CylinderGeometry(.012,.014,.44,7),cupBand=new T.TorusGeometry(.228,.014,5,24).rotateX(pi/2);
  for(const p of TEMPLE_FORTUNE_CUPS){
    const cup=new T.Group();cup.position.set(p.x,p.y,p.z);cup.name='Ống quẻ '+p.id;root.add(cup);
    cup.add(new T.Mesh(cupGeometry,cupWood));
    for(const h of [.083,.33]){const rim=new T.Mesh(cupBand,gold);rim.position.y=h;cup.add(rim);}
    const sticks=batch(cup,stickGeo,warm,Array.from({length:15},(_,i)=>({x:(noise(i+12)-.5)*.29,y:.36+noise(i*7+15)*.14,
      z:(noise(i+47)-.5)*.29,rx:(noise(i+3)-.5)*.20,rz:(noise(i+89)-.5)*.20})));
    fortuneCups.set(p.id,cup);cup.userData.sticks=sticks;
  }
  return {leaves,fronds,drumFace,fortuneCups,updatePetals};
}
