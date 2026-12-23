import * as T from 'three';
import {templeRobeLayers,templeRobeOrnament,templeRobeTier} from './temple-cosmetic-design.js?v=20261216-08';
import {createTempleRobeHalo} from './temple-robe-halo.js?v=20261215-03';
import {bodiceDepth,bodiceFront,bodiceNeckDrop,bodiceWidth,createTempleChestPanel,createTempleUnderRobe} from './temple-robe-layers.js?v=20261215-04';

const skirtProfile=[
  [0,.280,.169],[.17,.328,.206],[.39,.357,.257],[.59,.376,.280],
  [.79,.397,.302],[.95,.412,.317],[1,.416,.320]
];
const sleeveProfile=[
  [-.10,0,0],[-.038,.138,.149],[.25,.136,.151],[.49,.151,.165],[.64,.161,.178],[.79,.174,.193],
  [.91,.183,.205],[.977,.188,.212],[.998,.185,.207],[.998,.157,.175],[.865,.147,.160]
];
// Inner hem, raised fold, three outer cloth courses and the tucked return.
const sashProfile=[
  [-.073,.278,.181],[-.076,.311,.211],[-.052,.339,.234],
  [-.010,.345,.239],[.036,.338,.238],[.066,.324,.229],
  [.075,.306,.222],[.068,.282,.182],[-.073,.278,.181]
];
const skirtSides=24,sleeveSides=12;
const TAU=Math.PI*2,up=new T.Vector3(0,1,0),forward=new T.Vector3(0,0,1);
const mix=T.MathUtils.lerp,clamp=T.MathUtils.clamp;
const right=new T.Vector3(1,0,0);
function shell(index,uv,col,start,profile,sides,part){
  for(let i=0;i<profile.length;i++)for(let j=0;j<=sides;j++){
    const angle=j/sides*TAU,d=1+.092*Math.sin(angle*6+i*.32)+.039*Math.cos(angle*3);
    const t=i/(profile.length-1);
    const v=part==='sash'?.87+(1-t)*.125:part==='sleeve'?
      .855-T.MathUtils.smoothstep(profile[i][0],-.1,1)*.855:(1-profile[i][0])*.855;
    uv.push(j/sides,v);col.push(d,d,d);
    if(i===profile.length-1||j===sides)continue;
    const a=start+i*(sides+1)+j,b=a+sides+1;
    index.push(a,b,a+1,a+1,b,b+1);
  }
  return start+profile.length*(sides+1);
}

export function createTempleRobeCloth(map,item,bodiceMap=map){
  const tier=templeRobeTier(item);
  const geo=new T.BufferGeometry(),uv=[],colors=[],indices=[];
  let count=shell(indices,uv,colors,0,skirtProfile,skirtSides);
  for(let i=0;i<2;i++)count=shell(indices,uv,colors,count,sleeveProfile,sleeveSides,'sleeve');
  count=shell(indices,uv,colors,count,sashProfile,skirtSides,'sash');
  geo.setIndex(indices);
  geo.setAttribute('position',new T.BufferAttribute(new Float32Array(count*3),3).setUsage(T.DynamicDrawUsage));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  const cloth=new T.Mesh(geo,new T.MeshStandardMaterial({map,roughness:tier==='luxury'?.68:tier==='premium'?.78:.89,
    side:T.DoubleSide,vertexColors:true}));
  cloth.name='temple-ceremonial-robe';cloth.frustumCulled=false;cloth.raycast=()=>{};
  cloth.userData.cut=item.cut;
  cloth.add(createRobeDetails(item,tier,bodiceMap));
  return cloth;
}

const colorValue=color=>new T.Color(color);
function fabric(color,roughness=.78){return new T.MeshStandardMaterial({color,roughness,side:T.DoubleSide});}
function detail(parent,geometry,material){
  const mesh=new T.Mesh(geometry,material);parent.add(mesh);return mesh;
}

// Each band has a front, a folded back and a bound edge.
function weave(length,rows=3,threadColors){
  const geometry=new T.BufferGeometry(),indices=[],colors=[];
  const perimeter=rows*2+2;
  for(let i=0;i<length-1;i++)for(let j=0;j<perimeter;j++){
    const a=i*perimeter+j,b=i*perimeter+(j+1)%perimeter;
    indices.push(a,b,a+perimeter,b,b+perimeter,a+perimeter);
  }
  for(const start of [0,(length-1)*perimeter])for(let j=1;j<perimeter-1;j++)indices.push(start,start+j,start+j+1);
  geometry.setIndex(indices);
  geometry.setAttribute('position',new T.BufferAttribute(new Float32Array(length*perimeter*3),3).setUsage(T.DynamicDrawUsage));
  if(threadColors)for(let i=0;i<length;i++)for(let j=0;j<perimeter;j++){
    const across=j<=rows?j:perimeter-1-j;
    const color=across===0||across===rows?threadColors[1]:i%5===1&&across===1||i%5===2&&across===2?
      threadColors[2]:threadColors[0];
    colors.push(color.r,color.g,color.b);
  }
  if(colors.length)geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  return geometry;
}
function fitBand(geometry,path,width,thickness=.007,rows=3,twist=0){
  const {position}=geometry.attributes;
  let index=0;
  for(let i=0;i<path.length;i++){
    const [x,y,z]=path[i],before=path[Math.max(i-1,0)],after=path[Math.min(i+1,path.length-1)];
    const angle=Math.atan2(after[0]-before[0],before[1]-after[1]),dx=Math.cos(angle),dy=Math.sin(angle);
    const tAlong=i/(path.length-1),half=width(tAlong),swivel=twist*tAlong*tAlong;
    for(const face of [1,-1])for(let j=0;j<=rows;j++){
      const t=(face===1?j:rows-j)/rows*2-1;
      position.setXYZ(index++,x+dx*t*half*Math.cos(swivel),y+dy*t*half*Math.cos(swivel),
        z+face*thickness+t*half*Math.sin(swivel)+half*.22*(1-t*t));
    }
  }
  position.needsUpdate=true;geometry.computeVertexNormals();geometry.computeBoundingSphere();
}
function accessories(root,item,tier){
  if(tier==='ordinary')return;
  const luxury=tier==='luxury',ornament=templeRobeOrnament(item);
  const shape=[...item.key].reduce((id,char)=>id+char.charCodeAt(0),0);
  const ribbon=root.ribbon=new T.Group(),halo=root.halo=createTempleRobeHalo(ornament,tier,shape);
  ribbon.name='temple-robe-silk';
  root.add(ribbon,halo);
  const silk=fabric('#ffffff',luxury?.49:.65);silk.vertexColors=true;
  const gold=colorValue(item.trim),hue=colorValue(ornament.tint),cloth=colorValue(item.color);
  ribbon.userData.ribbons=Array.from({length:luxury?ornament.ribbons:2},(_,i)=>{
    const side=i%2?1:-1,layer=Math.floor(i/2),length=21;
    const palette=[gold.clone().lerp(layer?hue:cloth,layer?.44:.14),gold.clone().multiplyScalar(1.24),hue];
    const mesh=detail(ribbon,weave(length,3,palette),silk);
    return {side,layer,shape,length,mesh,segments:Array.from({length},()=>new T.Vector3()),
      path:Array.from({length},()=>[0,0,0]),fitted:false};
  });
  const count=luxury?ornament.tassels:2;
  const tassels=new T.InstancedMesh(tasselGeometry(),fabric(gold,.70),count);
  tassels.name='temple-robe-tassels';tassels.frustumCulled=false;
  ribbon.add(tassels);ribbon.userData.tassels=tassels;
  ribbon.userData.luxury=luxury;
}

function tasselGeometry(){
  const vertices=[],indices=[];
  const thread=(x,z,r,length)=>{
    const base=vertices.length/3;
    for(let i=0;i<3;i++){
      const a=i*TAU/3,dx=Math.cos(a)*r,dz=Math.sin(a)*r;
      vertices.push(x*.48+dx,-.025,z*.48+dz,x+dx*.60,-length,z+dz*.60);
      const from=base+i*2,next=base+(i+1)%3*2;
      indices.push(from,next,from+1,from+1,next,next+1);
    }
  };
  for(let i=0;i<10;i++)thread(.023*Math.cos(i*2.4),.016*Math.sin(i*2.4),.0035,.100+(i%4)*.010);
  thread(0,0,.022,.047);
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geometry.setIndex(indices);
  geometry.computeVertexNormals();return geometry;
}

function bodiceGeometry(){
  const y=[-.310,-.275,-.222,-.12,0,.12,.20,.23,.26,.28,.30,.322];
  const geometry=new T.LatheGeometry(y.map((v,i)=>new T.Vector2(i===0||i===y.length-1?0:1,v)),32);
  const p=geometry.attributes.position,uv=geometry.attributes.uv;
  for(let i=0;i<p.count;i++){
    const h=p.getY(i),s=p.getX(i),c=p.getZ(i);
    const x=Math.sign(s)*Math.abs(s)**.64*bodiceWidth(h);
    const z=Math.sign(c)*Math.abs(c)**.55*bodiceDepth(h);
    p.setXYZ(i,x,h-bodiceNeckDrop(x,h,c),z);
    uv.setXY(i,x/.68+.5,(h+.31)/.632);
  }
  geometry.computeVertexNormals();return geometry;
}

function frontPanel(side,trim,tier){
  const count=24,columns=[-1,-.90,-.70,-.30,.15,.60,1],perimeter=columns.length*2;
  const geometry=new T.BufferGeometry(),pos=[],uv=[],colors=[],indices=[],binding=[];
  for(let row=0;row<=count;row++){
    const t=row/count,y=.305-.590*t;
    const x=side===1?mix(.158,-.167,t):mix(-.154,.066,t)-.233*T.MathUtils.smoothstep(t,.54,1);
    const half=(.026+.069*Math.sin(Math.PI*t*.91))*(side===-1?.89:1);
    for(const face of [1,-1])for(const u of (face===1?columns:[...columns].reverse())){
      const px=x+half*u;
      const depth=bodiceFront(px,y),sash=T.MathUtils.smoothstep(t,.77,.90);
      // The inner panel and both seams are embedded in the body at the neck and waist.
      const overlap=side===1?.014:.005;
      const z=depth+(overlap+.003*(1-u*u)+face*.0038)*(1-sash)-.008*sash;
      const shade=side===1?.81:.66;
      const band=u<=-.70&&u>=-.90&&face===1?tier==='luxury'?.75:.51:0;
      pos.push(px,y,z);uv.push(px/.68+.5,(y+.31)/.632);
      colors.push(mix(shade,trim.r+.45,band),mix(shade,trim.g+.37,band),mix(shade,trim.b+.34,band));
    }
    if(row===count)continue;
    for(let col=0;col<perimeter;col++){
      const a=row*perimeter+col,b=row*perimeter+(col+1)%perimeter;
      // Woven binding shares the geometry of the exposed edge and continues into the sash.
      (col===(side===1?1:4)?binding:indices).push(a,b,a+perimeter,b,b+perimeter,a+perimeter);
    }
  }
  geometry.setIndex(indices.concat(binding));
  geometry.addGroup(0,indices.length,0);geometry.addGroup(indices.length,binding.length,1);
  geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geometry.computeVertexNormals();return geometry;
}

function createRobeDetails(item,tier,map){
  const root=new T.Group(),collar=root.collar=new T.Group(),sash=root.sash=new T.Group();
  root.name='temple-robe-panels';root.add(collar,sash);
  const wrap=fabric('#ffffff',tier==='luxury'?.74:.89);wrap.map=map;
  const panel=wrap.clone();panel.vertexColors=true;
  const layers=templeRobeLayers(item);
  collar.add(createTempleUnderRobe(layers.inner));
  const body=detail(collar,bodiceGeometry(),wrap);body.name='temple-robe-bodice';
  const trim=colorValue(item.trim),edge=fabric(item.trim);
  const binding=fabric(colorValue(item.color).lerp(trim,tier==='luxury'?.66:.47));
  for(const side of [-1,1]){
    const front=detail(collar,frontPanel(side,trim,tier),[panel,binding]);
    front.name=side===1?'temple-robe-outer-panel':'temple-robe-inner-panel';
  }
  if(layers.chest)collar.add(createTempleChestPanel(layers.chest));
  const knot=detail(sash,new T.SphereGeometry(1,12,8),edge);
  knot.position.set(.103,.012,.253);knot.scale.set(.052,.041,.033);
  for(const side of [-1,1]){
    const loop=detail(sash,new T.TorusGeometry(.049,.013,6,13),edge);
    loop.position.set(.103+side*.044,.020,.243);loop.scale.set(1,.56,.84);loop.rotation.z=side*.27;
  }
  root.tails=[-.032,.031].map(offset=>{
    const mesh=detail(sash,weave(6),edge);
    return {mesh,offset};
  });
  accessories(root,item,tier);
  return root;
}

const anchorMatrix=new T.Matrix4();
const tasselPose=new T.Object3D(),ribbonInverse=new T.Quaternion();
const ribbonOrigin=new T.Vector3(),ribbonTarget=new T.Vector3(),ribbonLocal=new T.Vector3();
const armAxis=new T.Vector3(),armPoint=new T.Vector3();
const still={dt:0,drift:0,turn:0,x:0,y:0,z:0,step:0};
function keepRibbonBehindArms(point,arms){
  for(const arm of arms){
    for(let i=0;i<2;i++){
      const start=arm[i],end=arm[i+1];
      armAxis.copy(end).sub(start);
      const t=clamp(armPoint.copy(point).sub(start).dot(armAxis)/Math.max(.001,armAxis.lengthSq()),0,1);
      armPoint.copy(start).addScaledVector(armAxis,t);
      const cross=(point.x-armPoint.x)**2+(point.y-armPoint.y)**2;
      const radius=i===0?.202:.182;
      if(cross<radius*radius&&Math.abs(point.z-armPoint.z)<radius+.050){
        point.z=Math.min(point.z,armPoint.z-Math.sqrt(radius*radius-cross)-.034);
      }
    }
  }
}
function fitDetails(root,head,seated,time,motion=still,ground=.02,arms=[]){
  const {drift:moving,turn,x:sideMotion,y:lift,z:travel,step,dt}=motion;
  for(const {mesh,offset} of root.tails){
    const path=Array.from({length:6},(_,i)=>{
      const t=i/5,sway=(Math.sin(time*.003+t*1.4)*moving+turn)*.024;
      return [.106+offset*(1+t*.55)+sway*t,Math.max(ground+.07-root.sash.position.y,
        -.012-t*(.327+offset)*(1-seated*.45)),.246+t*(.070+seated*.16)];
    });
    fitBand(mesh.geometry,path,t=>.021+(1-t)*.004);
  }
  if(!root.halo)return;
  const halo=root.halo,streamers=root.ribbon,ribbons=streamers.userData.ribbons;
  const aura=halo.getObjectByName('temple-robe-halo-aura');
  halo.position.set(head.x,Math.max(ground+halo.userData.clearance,head.y),
    Math.min(head.z-.418,root.collar.position.z-.375));
  if(aura)aura.material.uniforms.intensity.value=.85+.074*Math.sin(time*.00165);
  ribbonInverse.copy(streamers.quaternion).invert();
  for(const ribbon of ribbons){
    const {side,layer,shape,length,mesh,path,segments}=ribbon;
    ribbonOrigin.set(side*(.252-layer*.050),.196+layer*.024,-.124+layer*.024)
      .applyQuaternion(streamers.quaternion).add(streamers.position);
    const hang=(.90+shape%6*.015-layer*.082)*(1-seated*.44);
    const reach=.096+shape%5*.010+layer*.054;
    for(let i=0;i<length;i++){
      const t=i/(length-1),bend=Math.sin(t*2.23),tip=t*t;
      const air=(Math.sin(time*.0021-t*4.4+shape+layer)*.016+
        Math.sin(step*TAU-t*3.2+side)*moving*.041)*tip;
      const floor=ground+.078+.083*tip;
      ribbonTarget.set(ribbonOrigin.x+side*(reach+seated*.080)*bend+air+(turn*.10-sideMotion*.11)*tip,
        Math.max(floor,ribbonOrigin.y-hang*t+air*.29+lift*.11*tip),
        ribbonOrigin.z-(.15-layer*.026)*bend-travel*.24*tip+air*.48);
      if(t>.12&&Math.abs(ribbonTarget.x-root.collar.position.x)<.36){
        ribbonTarget.z=Math.min(ribbonTarget.z,root.collar.position.z-.215);
      }
      const segment=segments[i];
      const blend=!ribbon.fitted||i===0?1:1-Math.exp(-(19-13*t)*dt);
      segment.lerp(ribbonTarget,blend);
      if(i>0){
        if(t>.17)keepRibbonBehindArms(segment,arms);
        const previous=segments[i-1];
        armAxis.copy(segment).sub(previous).clampLength(0,.070+(reach+moving*.11)/(length-1));
        segment.copy(previous).add(armAxis);
        segment.y=Math.max(floor,segment.y);
      }
      ribbonLocal.copy(segment).sub(streamers.position).applyQuaternion(ribbonInverse);
      ribbonLocal.toArray(path[i]);
    }
    ribbon.fitted=true;
    fitBand(mesh.geometry,path,t=>(.026+.031*Math.sin(Math.PI*t))*(1-layer*.12),.0027,3,
      .14*Math.sin(time*.002+shape)+turn*.25+sideMotion*.22);
  }
  const tassels=streamers.userData.tassels;
  for(let i=0;i<tassels.count;i++){
    const waist=streamers.userData.luxury&&i<2,side=i%2?1:-1;
    const [x,y,z]=waist?ribbonLocal.set(side*.215+turn*.015,root.sash.position.y+.026,root.sash.position.z+.244)
      .sub(streamers.position).applyQuaternion(ribbonInverse).toArray():ribbons[i%ribbons.length].path.at(-1);
    const scale=.72+i%3*.13,second=i>=ribbons.length;
    tasselPose.position.set(x+(second?.032:0),y+.017,z);
    tasselPose.rotation.set(.04+moving*.12,0,turn*.27+.09*Math.sin(time*.0032+i));
    tasselPose.scale.setScalar(scale);
    tasselPose.updateMatrix();tassels.setMatrixAt(i,tasselPose.matrix);
  }
  tassels.instanceMatrix.needsUpdate=true;
}

export function disposeTempleRobe(cloth){
  if(!cloth)return;
  const materials=new Set();
  cloth.traverse(object=>{
    if(object.isMesh){
      object.geometry.dispose();
      for(const material of Array.isArray(object.material)?object.material:[object.material])materials.add(material);
      if(object.isInstancedMesh)object.dispose();
    }
  });
  materials.forEach(material=>material.dispose());cloth.removeFromParent();
}

const rigPoints=Array.from({length:7},()=>new T.Vector3());
const base=new T.Vector3(),knee=new T.Vector3(),foot=new T.Vector3(),point=new T.Vector3(),center=new T.Vector3();
const anchor=new T.Vector3(),direction=new T.Vector3(),sideAxis=new T.Vector3(),upAxis=new T.Vector3(),waist=new T.Vector3();
const inverse=new T.Matrix4();
const waistFrame=new T.Matrix4();

function fitCloth(cloth,p,time){
  const geo=cloth.geometry,positions=geo.attributes.position;
  const variation=cloth.userData.cut==='court'?1.09:cloth.userData.cut==='brocade'?1.04:1;
  const [belt,hipLeft,hipRight,kneeLeft,kneeRight,footLeft,footRight]=p;
  const hips=base.copy(hipLeft).lerp(hipRight,.5);
  const seated=clamp((.83-hips.y)*1.55+.25*Math.abs(kneeLeft.z-hips.z+kneeRight.z-hips.z),0,1);
  knee.copy(kneeLeft).lerp(kneeRight,.5);
  foot.copy(footLeft).lerp(footRight,.5);
  const trailing=seated*T.MathUtils.smoothstep(hips.z-foot.z,.17,.38);
  waist.copy(belt);
  let index=0;
  for(const [t,wide,deep] of skirtProfile){
    const lower=t>.55;
    const tail=(t-.55)/.45;
    center.copy(lower?knee:waist).lerp(lower?foot:knee,lower?tail*(1-.78*trailing):t/.55);
    if(lower)center.y=mix(knee.y,foot.y,tail);
    const spread=T.MathUtils.smoothstep(t,.12,.64);
    const stride=t<.55?Math.abs(kneeLeft.z-kneeRight.z):Math.abs(footLeft.z-footRight.z);
    const cross=t<.55?Math.abs(kneeLeft.x-kneeRight.x):Math.abs(footLeft.x-footRight.x);
    const width=wide*variation+spread*Math.max(0,cross-.30)*.34;
    const depth=deep*(1-.26*trailing*spread)+spread*(stride*.41+seated*.085);
    const floor=.08+seated*.036;
    const hemOffset=t<.73?0:(t-.73)*.13;
    const drape=T.MathUtils.smoothstep(t,0,.44);
    for(let j=0;j<=skirtSides;j++){
      const a=j/skirtSides*TAU,sin=Math.sin(a),cos=Math.cos(a);
      const fold=t*(.025*Math.sin(a*6+t*1.15)+.010*Math.cos(a*11-t*1.6));
      const hem=t**4*(.017*Math.cos(a*6)+Math.sin(time*.004+a+t)*.004);
      const sx=sin*(width+fold),sz=cos*(depth+fold);
      point.copy(center).addScaledVector(p.waistRight??right,sx).addScaledVector(p.waistForward??forward,sz);
      const x=mix(point.x,center.x+sx,drape),z=mix(point.z,center.z+sz,drape);
      const hang=center.y+(.12-.12*t)*drape+hem+seated*cos*t*.056;
      let y=mix(point.y,hang,drape);
      if(t>.73&&seated>.38)for(const shoe of [footLeft,footRight]){
        const clearance=1-T.MathUtils.smoothstep(Math.hypot((x-shoe.x)*1.6,z-shoe.z-.042),.085,.21);
        y=mix(y,Math.max(y,shoe.y+.13),clearance);
      }
      positions.setXYZ(index++,x,Math.max(floor+hemOffset,y),z);
    }
  }
  for(const [side,arm] of p.sleeves.entries()){
    for(const [t,width,rise] of sleeveProfile){
      const proximal=t<.5;
      anchor.copy(proximal?arm[0]:arm[1]).lerp(proximal?arm[1]:arm[2],proximal?t*2:(t-.5)*2);
      if(t<.25){
        const tucked=t===sleeveProfile[0][0]?.18:.034*(1-t/.25);
        anchor.addScaledVector(p.waistRight??right,(side===0?1:-1)*tucked);
      }
      direction.copy(arm[1]).sub(arm[0]).normalize();
      direction.lerp(point.copy(arm[2]).sub(arm[1]).normalize(),T.MathUtils.smoothstep(t,.23,.76)).normalize();
      sideAxis.crossVectors(direction,up);
      if(sideAxis.lengthSq()<.035)sideAxis.crossVectors(direction,forward);
      sideAxis.normalize();upAxis.crossVectors(sideAxis,direction).normalize();
      const sag=Math.sin(t*Math.PI)*.043*(1-Math.abs(direction.y));
      anchor.y-=sag;
      for(let i=0;i<=sleeveSides;i++){
        const angle=i/sleeveSides*TAU,fold=1+.077*Math.sin(angle*4+t*3);
        point.copy(anchor).addScaledVector(sideAxis,width*fold*Math.cos(angle)*variation)
          .addScaledVector(upAxis,rise*fold*Math.sin(angle)*variation);
        point.y=Math.max(.032,point.y);
        positions.setXYZ(index++,point.x,point.y,point.z);
      }
    }
  }
  const torsoRight=p.waistRight??right,torsoForward=p.waistForward??forward;
  const beltUp=upAxis.crossVectors(torsoForward,torsoRight).normalize();
  for(const [height,width,depth] of sashProfile){
    for(let j=0;j<=skirtSides;j++){
      const a=j/skirtSides*TAU,fold=.006*Math.cos(a*5)+.003*Math.sin(a*9+height*16);
      const drift=.012*Math.cos(a*3)+.006*Math.sin(a*7);
      const s=Math.sin(a),c=Math.cos(a),roundedSide=Math.sign(s)*Math.abs(s)**.57;
      const roundedFront=Math.sign(c)*Math.abs(c)**.57;
      point.copy(waist).addScaledVector(torsoRight,roundedSide*(width+fold))
        .addScaledVector(torsoForward,roundedFront*(depth+fold)).addScaledVector(beltUp,height+drift);
      positions.setXYZ(index++,point.x,Math.max(.045,point.y),point.z);
    }
  }
  positions.needsUpdate=true;geo.computeVertexNormals();
  return seated;
}
const leftArm=[new T.Vector3(),new T.Vector3(),new T.Vector3()];
const rightArm=[new T.Vector3(),new T.Vector3(),new T.Vector3()];
rigPoints.sleeves=[leftArm,rightArm];
rigPoints.waistRight=new T.Vector3();rigPoints.waistForward=new T.Vector3();
function getPosition(out,object,offset=0){
  object.updateWorldMatrix(true,false);
  out.set(0,offset,0).applyMatrix4(object.matrixWorld).applyMatrix4(inverse);
}

export function fitTempleRobe(avatar,now=0,vx=0,vz=0){
  const u=avatar.userData,cloth=u.templeRobeCloth;
  if(!cloth?.visible)return;
  avatar.updateWorldMatrix(true,false);
  inverse.copy(avatar.matrixWorld).invert();
  getPosition(rigPoints[0],u.torsoAnchor,-.242);
  waistFrame.multiplyMatrices(inverse,u.torsoAnchor.matrixWorld);
  rigPoints.waistRight.setFromMatrixColumn(waistFrame,0).normalize();
  rigPoints.waistForward.setFromMatrixColumn(waistFrame,2).normalize();
  for(let i=0;i<2;i++){
    getPosition(rigPoints[1+i],u.legs[i]);getPosition(rigPoints[3+i],u.knees[i]);getPosition(rigPoints[5+i],u.ankles[i]);
    const {shoulder,elbow,wrist}=u.armJoints[i],points=rigPoints.sleeves[i];
    getPosition(points[0],shoulder,.012);getPosition(points[1],elbow);getPosition(points[2],wrist);
  }
  const seated=fitCloth(cloth,rigPoints,now);
  const root=cloth.children[0];
  if(root){
    waistFrame.decompose(root.collar.position,root.collar.quaternion,root.collar.scale);
    anchorMatrix.copy(waistFrame).setPosition(rigPoints[0]);
    anchorMatrix.decompose(root.sash.position,root.sash.quaternion,root.sash.scale);
    if(root.ribbon){
      root.ribbon.position.copy(root.collar.position);
      root.ribbon.quaternion.copy(root.collar.quaternion);
    }
    getPosition(point,u.head);
    const height=avatar.position.y+root.collar.position.y;
    const motion=root.userData.motion??={...still,at:now,yaw:avatar.rotation.y,height};
    const dt=clamp((now-motion.at)/1000,.001,.1),yaw=avatar.rotation.y;
    const delta=Math.atan2(Math.sin(yaw-motion.yaw),Math.cos(yaw-motion.yaw));
    const c=Math.cos(yaw),s=Math.sin(yaw);
    motion.x=T.MathUtils.damp(motion.x,clamp((vx*c-vz*s)/5,-1,1),6,dt);
    motion.z=T.MathUtils.damp(motion.z,clamp((vx*s+vz*c)/6,-1,1),6,dt);
    motion.y=T.MathUtils.damp(motion.y,clamp((height-motion.height)/dt*.32,-1,1),8,dt);
    motion.drift=T.MathUtils.damp(motion.drift,clamp(Math.hypot(vx,vz)/7,0,1),5.5,dt);
    motion.turn=T.MathUtils.damp(motion.turn,clamp(delta/dt*.20,-1,1),5,dt);
    Object.assign(motion,{at:now,yaw,height,dt,step:u.walkPhase??0});
    const frame=u.meditationFrame??u.templePrayerFrame;
    const pad=frame?.entry>=.85?frame.padTop??0:0;
    fitDetails(root,point,seated,now,motion,Math.max(.025,pad),rigPoints.sleeves);
  }
}

export function fitDisplayTempleRobe(cloth){
  const points=[[0,.925,0],[-.15,.88,0],[.15,.88,0],[-.16,.48,.03],[.16,.48,.03],[-.17,.04,0],[.17,.04,0]]
    .map(p=>new T.Vector3(...p));
  points.sleeves=[-1,1].map(side=>[[side*.34,1.35,0],[side*.42,1.12,.035],[side*.49,.86,.055]].map(p=>new T.Vector3(...p)));
  fitCloth(cloth,points,0);
  const root=cloth.children[0];
  root.collar.position.y=1.157;root.sash.position.y=.925;
  if(root.ribbon)root.ribbon.position.y=1.157;
  fitDetails(root,new T.Vector3(0,1.63,0),0,0,still,.025,points.sleeves);
}
