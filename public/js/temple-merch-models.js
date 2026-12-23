import * as T from 'three';
import {templePlantProduct,templeProduct} from './temple-merchandise.js?v=20261216-08';
import {createTempleRobeCloth,fitDisplayTempleRobe} from './temple-robe.js?v=20261220-01';
import {templeCushionTier,templeRobeOrnament,templeRobeTier} from './temple-cosmetic-design.js?v=20261216-08';
import {buildTempleWeapon,buildTempleCloud} from './temple-gear-models.js?v=20261218-06';

const mat=(color,roughness=.85,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness});
const round=(points,sides=32)=>new T.LatheGeometry(points.map(([r,y])=>new T.Vector2(r,y)),sides);
function add(parent,geometry,material,x=0,y=0,z=0){
  const mesh=new T.Mesh(geometry,material);mesh.position.set(x,y,z);parent.add(mesh);return mesh;
}
function stroke(parent,points,radius,material){
  const curve=new T.CatmullRomCurve3(points.map(point=>new T.Vector3(...point)));
  return add(parent,new T.TubeGeometry(curve,Math.max(6,points.length*3),radius,5,false),material);
}
function ring(parent,radius,width,y,material){
  const edge=add(parent,new T.TorusGeometry(radius,width,6,32),material,0,y);
  edge.rotation.x=Math.PI/2;return edge;
}
function instances(root,material,poses,geometry=new T.SphereGeometry(1,9,6)){
  if(!poses.length){geometry.dispose();return;}
  const mesh=new T.InstancedMesh(geometry,material,poses.length),dummy=new T.Object3D();
  poses.forEach(({x=0,y=0,z=0,sx=1,sy=1,sz=1,rx=0,ry=0,rz=0},i)=>{
    dummy.position.set(x,y,z);dummy.scale.set(sx,sy,sz);dummy.rotation.set(rx,ry,rz,'YXZ');
    dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);
  });
  mesh.computeBoundingSphere();root.add(mesh);return mesh;
}

export function makeLotusPot(){
  const root=new T.Group(),canopy=new T.Group();
  root.add(canopy);
  const glaze=mat('#e1ebec',.30),blue=mat('#426b91',.39),mud=mat('#524238'),green=mat('#56823d'),leaf=mat('#568d3a');
  add(root,round([[0,0],[.30,0],[.35,.05],[.49,.45],[.51,.49],[.46,.50],[.44,.45],[0,.445]]),glaze);
  ring(root,.488,.024,.469,blue);ring(root,.337,.021,.051,blue);
  add(root,new T.CylinderGeometry(.448,.448,.017,24),mud,0,.443);
  for(const [height,start,arc] of [[.16,-.8,1.44],[.22,-.7,1.51],[.32,-1.3,2.30]]){
    const radius=.339+(height-.05)*.353;
    const points=Array.from({length:12},(_,i)=>{
      const a=start+arc*i/11;
      return [Math.sin(a)*radius,height-.044*Math.sin(Math.PI*i/11),Math.cos(a)*radius];
    });
    stroke(root,points,.012,blue);
  }
  const sphere=new T.SphereGeometry(1,12,8);
  for(const side of [-1,1]){
    stroke(canopy,[[0,.45,0],[side*.14,.56,.01],[side*.34,.72,.01]],.014,green);
    const pad=add(canopy,sphere,leaf,side*.34,.72,.01);
    pad.scale.set(.237,.041,.121);pad.rotation.z=side*.20;
  }
  stroke(canopy,[[0,.44,0],[-.034,.78,0],[.023,1.06,.02]],.021,green);
  const petals=[mat('#d97198'),mat('#f199b2'),mat('#ed87a4')],center=mat('#edbf54');
  add(canopy,sphere,center,.023,1.096,.024).scale.set(.062,.042,.062);
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4,part=add(canopy,sphere,petals[i%3],.023+Math.sin(a)*.095,1.145,.024+Math.cos(a)*.095);
    part.scale.set(.068,.147,.038);part.rotation.set(.63,a,0,'YXZ');
  }
  return {root,canopy};
}

const oldCushionMotifs={brown:'seams',gold:'wheat',lotus_seat:'lotus',blue_cloud:'cloud',snow_lotus:'snow',
  jade_lotus:'jade',gold_lotus:'flame',deep_lotus:'deep',mai_rua:'shell',patience:'amethyst',
  yellow_apricot:'apricot',pink_lotus:'peach',night_cloud:'moon',snow_pine:'pine'};
const embroidery={
  ruby:[[-1,0],[-.40,.6],[.40,.6],[1,0],[0,-1],[-1,0]],
  jade:[[-1,0],[0,.64],[1,0],[0,-.64],[-1,0],[0,0],[1,0]],
  cloud:[[-1,-.28],[-.86,.28],[-.55,.45],[-.24,.23],[0,.64],[.41,.66],[.62,.28],[.95,.22],[1,-.28],[-1,-.28]],
  amethyst:[[0,1],[-.78,.25],[-.56,-.68],[.56,-.68],[.78,.25],[0,1],[-.56,-.68],[.78,.25],[-.78,.25],[.56,-.68]],
  lotus:[[-1,-.37],[-.92,.48],[-.26,.12],[0,.92],[.26,.12],[.92,.48],[1,-.37],[0,-.63],[-1,-.37]],
  snow:[[-.88,-.5],[.88,.5],[0,0],[0,-1],[0,1],[0,0],[-.88,.5],[.88,-.5]],
  sun:[[-1,-.24],[-.74,0],[-.56,.54],[-.18,.49],[0,1],[.18,.49],[.56,.54],[.74,0],[1,-.24],[0,-.6],[-1,-.24]],
  moon:[[-.66,.71],[-.2,.36],[.21,.16],[.91,.19],[.59,-.33],[.08,-.61],[-.49,-.40],[-.76,.1],[-.66,.71]],
  flame:[[-.56,-.60],[-.84,-.07],[-.44,.47],[-.31,.06],[.04,.97],[.63,.31],[.81,-.19],[.55,-.60],[-.56,-.60]],
  pearl:[[-1,0],[-.71,.61],[0,.83],[.71,.61],[1,0],[.71,-.61],[0,-.83],[-.71,-.61],[-1,0]],
  lattice:[[-.88,.68],[.88,.68],[.88,-.68],[-.88,-.68],[-.88,.68],[.88,-.68],[.88,.68],[-.88,-.68]],
  mountain:[[-1,-.41],[-.47,.37],[-.21,.10],[.24,.93],[1,-.41],[-1,-.41]],
  scales:[[-1,.52],[-.6,-.16],[0,-.49],[.6,-.16],[1,.52],[.38,.48],[0,.02],[-.38,.48],[-1,.52]],
  deep:[[-1,.17],[-.61,.52],[-.28,.10],[0,.92],[.28,.10],[.61,.52],[1,.17],[.58,-.43],[0,-.68],[-.58,-.43],[-1,.17]],
  apricot:[[-1,.22],[-.59,.51],[-.24,.31],[0,.91],[.39,.62],[.39,.29],[.97,.18],[.84,-.39],[.33,-.40],[0,-.85],[-.39,-.47],[-.36,-.27],[-.94,-.33],[-1,.22]],
  peach:[[-.9,.02],[-.60,.58],[-.24,.36],[0,.77],[.32,.36],[.65,.61],[.95,.03],[.50,-.36],[0,-.76],[-.57,-.39],[-.9,.02]],
  pine:[[-.97,-.58],[0,.85],[.97,-.58],[.02,-.15],[-.97,-.58]],
  seams:[[0,-.94],[.13,-.48],[0,.94]],
  wheat:[[-.24,-.65],[0,.63],[.24,-.65]]
};
function cushionEmbroidery(root,material,motif,radius,grade,scene){
  const stitch=[],fine=[];
  const pattern=embroidery[motif]??embroidery.lattice,rows=grade>=3?3:grade>=2?2:1,count=(scene?5:6)+grade*2;
  for(let row=0;row<rows;row++)for(let i=0;i<count;i++){
    const angle=i/count*Math.PI*2+row*.19,spin=Math.cos(angle),turn=Math.sin(angle);
    const distance=radius*[.72,.46,.26][row],wide=[.070,.040,.026][row];
    const x=spin*distance,z=turn*distance,y=row===0?.175:.178;
    for(let j=1;j<pattern.length;j++){
      const [ax,az]=pattern[j-1],[bx,bz]=pattern[j];
      const dx=(bx-ax)*wide,dz=(bz-az)*wide;
      const u=(ax+bx)*wide/2,v=(az+bz)*wide/2;
      (row?fine:stitch).push({x:x+u*spin-v*turn,y,z:z+u*turn+v*spin,ry:-angle-Math.atan2(dz,dx),
        sx:Math.hypot(dx,dz)+.004,sy:.004,sz:scene?.009:.007});
    }
  }
  const geometry=scene?new T.PlaneGeometry(1,1).rotateX(-Math.PI/2):new T.BoxGeometry(1,1,1);
  if(fine.length)instances(root,material,fine,geometry.clone()).userData.cushionFineDetail=true;
  instances(root,material,stitch,geometry);
}
function cushionPetal(scene,shape,layer,shell){
  const geometry=new T.SphereGeometry(1,scene?6:12,scene?4:8),{position}=geometry.attributes;
  for(let i=0;i<position.count;i++){
    const z=position.getZ(i);
    const tip=Math.max(0,z);
    const taper=shell?.22:.41+(shape%5)*.061;
    position.setX(i,position.getX(i)*(.91+.25*z)*(1-taper*tip**2));
    position.setY(i,position.getY(i)*(.79+.24*z)+(.36+layer*.075)*tip**2-.05*z);
  }
  geometry.computeVertexNormals();
  return geometry;
}
export function makeTempleCushion(item=templeProduct('temple_brown_cushion'),{scene=false}={}){
  const tier=templeCushionTier(item),premium=tier==='premium',embroidered=tier==='embroidered',luminous=item.currency==='silver'&&(item.price>=980||item.basePrice>=980);
  const grade=premium?4:embroidered?3:item.price===null||item.currency==='silver'&&(item.basePrice??item.price)>=105?2:item.currency==='copper'?0:1;
  const root=new T.Group(),cloth=mat(item.color,premium?.75:embroidered?.83:.92),edge=mat(item.trim,.81),
    tuft=mat(new T.Color(item.color).multiplyScalar(.62),.94);
  const accent=premium||embroidered?mat(item.accent??new T.Color(item.trim).lerp(new T.Color(item.color),.38),.74):edge;
  if(luminous)for(const material of new Set([cloth,edge,accent])){material.emissive.copy(material.color);material.emissiveIntensity=.22;}
  const motif=item.motif??oldCushionMotifs[item.key]??'seams';
  const lotus=['petals','double'].includes(item.cut),radius=lotus?.49:.61;
  const profile=[[0,.006],[.49,.006],[.56,.024],[.61,.068],[.607,.107],[.568,.149],[.44,.175],[.16,.177],[.055,.151],[0,.148]];
  add(root,round(profile.map(([r,y])=>[r*radius/.61,y]),scene?18:24),cloth);
  for(const [r,w,y] of [[radius*.976,.009,.057],[radius*.923,.007,.144]]){
    if(!scene)ring(root,r,w,y,edge);
    else add(root,new T.TorusGeometry(r,w,4,18),edge,0,y).rotation.x=Math.PI/2;
  }
  add(root,new T.SphereGeometry(1,scene?7:12,scene?4:8),tuft,0,.152).scale.set(.047,.012,.047);
  if(lotus||premium){
    const rows=premium?4:item.cut==='double'?2:1,shell=item.cut==='shell';
    const shape=[...motif].reduce((id,char)=>id+char.charCodeAt(0),0);
    for(let row=0;row<rows;row++){
      const count=premium?(shell?18:16+shape%3):12+shape%3,petals=[],veins=[];
      const size=((shell?.088:.135)+shape%6*.006-row*.015)*(luminous&&row>0?1.45:1);
      for(let i=0;i<count;i++){
        const a=i*Math.PI*2/count+row*Math.PI/count,r=(shell?.625:.535)-row*(shell?.025:.043)+(luminous&&row>0?.065:0);
        const y=.030+row*.018,rx=(shell?-.13:-.19)-row*(luminous?.135:.10);
        const pose={x:Math.sin(a)*r,y,z:Math.cos(a)*r,
          sx:(shell?.073:.089)+shape%4*.005-row*.006,sy:.026+row*.005,sz:size,ry:a,rx};
        petals.push(pose);
        if(premium&&row>0)veins.push({...pose,y:y+pose.sy*.83,sx:.0045,sy:.006,sz:size*.66});
      }
      const layer=instances(root,row%2?accent:edge,petals,cushionPetal(scene,shape,row,shell));
      layer.name='temple-cushion-leaf-layer';layer.userData.cushionFineDetail=row===3;
      if(luminous&&row>0){const max=new T.Box3().setFromObject(layer).max.y;layer.position.y-=Math.max(0,max-.1765);}
      if(veins.length)instances(root,cloth,veins,new T.SphereGeometry(1,6,4)).userData.cushionFineDetail=true;
    }
  }
  if(item.cut==='shell'){
    const points=Array.from({length:7},(_,i)=>[.247*Math.cos(i*Math.PI/3),.178,.247*Math.sin(i*Math.PI/3)]);
    stroke(root,points,.008,tuft);
    for(const [x,y,z] of points.slice(0,6))stroke(root,[[x,y,z],[x*1.45,.176,z*1.45],[x*2,.166,z*2]],.006,tuft);
  }
  cushionEmbroidery(root,accent,motif,radius,grade,scene);
  if(grade>=2){
    add(root,new T.TorusGeometry(radius*.82,.008,5,scene?18:28),accent,0,.174).rotation.x=Math.PI/2;
    const count=premium?18:embroidered||item.price===null?14:8;
    const knots=Array.from({length:count},(_,i)=>{
      const a=i*Math.PI*2/count;
      return {x:Math.cos(a)*radius*.955,y:.136,z:Math.sin(a)*radius*.955,ry:-a,sx:.022,sy:.018,sz:.016};
    });
    instances(root,accent,knots,new T.OctahedronGeometry(1)).userData.cushionFineDetail=true;
  }
  return root;
}

export const TEMPLE_ROBE_CUTS={
  wrap:{width:.72,length:.93,sleeve:.49,flare:.17,torso:1.16,arm:1},
  brocade:{width:.75,length:1.04,sleeve:.54,flare:.208,torso:1.23,arm:1.12},
  court:{width:.78,length:1.15,sleeve:.58,flare:.236,torso:1.28,arm:1.2}
};

export function templeRobeFabric(ctx,item){
  const tier=templeRobeTier(item),luxury=tier==='luxury',premium=tier==='premium';
  ctx.fillStyle=item.color;ctx.fillRect(0,0,512,512);
  ctx.strokeStyle=item.trim+'24';ctx.lineWidth=1;
  for(let y=2;y<512;y+=5){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(512,y);ctx.stroke();}
  drawMotif(ctx,item);
  const hemDepth=luxury?63:premium?47:28;
  const dark=new T.Color(item.color).multiplyScalar(.59).getStyle();
  ctx.fillStyle=dark;ctx.fillRect(0,512-hemDepth,512,hemDepth);
  ctx.fillStyle=item.trim;
  ctx.fillRect(0,513-hemDepth,512,luxury?4:2);ctx.fillRect(0,505,512,luxury?4:2);
  if(luxury){
    const ornament=templeRobeOrnament(item);
    drawHem(ctx,ornament.points,ornament.repeats,475,15,17,item.trim,ornament.tint);
    drawHem(ctx,ornament.points,ornament.repeats*2,498,6,3,item.trim);
  }else if(premium){
    const motif=({scales:embroidery.scales,lattice:embroidery.lattice,dragon:embroidery.flame,cloud:embroidery.cloud})[item.motif]??embroidery.jade;
    drawHem(ctx,motif,14,484,13,10,item.trim);
  }else{
    const motif=embroidery[item.motif]??embroidery.wheat;
    drawHem(ctx,motif,18,495,8,5,item.trim);
  }
  const cloth=ctx.createLinearGradient(0,0,0,67),accent=new T.Color(item.trim);
  cloth.addColorStop(0,accent.clone().multiplyScalar(.69).getStyle());
  cloth.addColorStop(.35,accent.clone().multiplyScalar(1.12).getStyle());
  cloth.addColorStop(.67,accent.getStyle());
  cloth.addColorStop(1,accent.clone().multiplyScalar(.73).getStyle());
  ctx.fillStyle=cloth;ctx.fillRect(0,0,512,68);
  ctx.strokeStyle=item.color;ctx.globalAlpha=.50;
  for(const y of [10,17,49,56]){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(512,y);ctx.stroke();}
  if(item.currency==='silver'||item.price===null){
    const charsum=[...item.key].reduce((total,c)=>total+c.charCodeAt(0),0);
    const span=luxury?16:premium?22:36;
    ctx.lineWidth=luxury?3.1:premium?2.8:1.6;
    ctx.beginPath();
    for(let x=-5;x<520;x+=span){
      const rise=5+charsum%8;
      ctx.moveTo(x-span*.24,32);ctx.quadraticCurveTo(x,32-rise,x+span*.24,32);
      ctx.quadraticCurveTo(x,32+rise,x-span*.24,32);
      if(premium||luxury){ctx.moveTo(x,20);ctx.lineTo(x,44);}
    }
    ctx.stroke();
  }
  ctx.globalAlpha=1;
}

function drawHem(ctx,points,count,y,width,height,thread,accent){
  ctx.strokeStyle=thread;ctx.lineWidth=accent?2.4:1.7;ctx.lineJoin='round';ctx.beginPath();
  for(let i=0;i<count;i++){
    const center=(i+.5)*512/count;
    points.forEach(([x,p],index)=>index?ctx.lineTo(center+x*width,y+p*height):ctx.moveTo(center+x*width,y+p*height));
  }
  ctx.stroke();
  if(!accent)return;
  ctx.fillStyle=accent;ctx.beginPath();
  for(let i=0;i<count;i++){const x=(i+.5)*512/count;ctx.moveTo(x+2.3,y);ctx.arc(x,y,2.3,0,Math.PI*2);}
  ctx.fill();
}

export function templeRobeWeave(ctx,item){
  const fold=ctx.createLinearGradient(0,0,512,0);
  for(const [offset,intensity] of [[0,.78],[.23,1.18],[.43,.94],[.67,1.08],[1,.69]]){
    fold.addColorStop(offset,new T.Color(item.color).multiplyScalar(intensity).getStyle());
  }
  ctx.fillStyle=fold;ctx.fillRect(0,0,512,512);
  ctx.strokeStyle=item.trim+'28';ctx.lineWidth=1;
  for(let y=5;y<512;y+=5){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(512,y);ctx.stroke();}
  drawMotif(ctx,item);
  ctx.strokeStyle=item.trim;ctx.lineCap='round';ctx.lineWidth=17;
  if(item.cut==='court'){
    ctx.fillStyle=item.trim;
    ctx.fillRect(0,464,512,48);
    ctx.fillStyle=item.color;
    for(let x=22;x<512;x+=37){ctx.beginPath();ctx.arc(x,484,7,0,Math.PI*2);ctx.fill();}
  }else if(item.cut==='brocade'){ctx.beginPath();ctx.moveTo(0,484);ctx.lineTo(512,484);ctx.stroke();}
}

function drawMotif(ctx,item){
  const identity=[...item.key].reduce((value,c)=>(value*31+c.charCodeAt(0))>>>0,0);
  const tier=templeRobeTier(item),luxury=tier==='luxury',premium=tier==='premium';
  if(item.motif==='plain'){
    const step=38+identity%19,tilt=4+identity%9;
    ctx.strokeStyle=item.trim+'54';ctx.lineWidth=2;ctx.beginPath();
    for(let y=58;y<476;y+=step)for(let x=9;x<515;x+=step){
      ctx.moveTo(x-tilt,y+4);ctx.quadraticCurveTo(x,y-tilt,x+tilt,y+4);
    }
    ctx.stroke();return;
  }
  ctx.strokeStyle=item.trim+(item.cut==='wrap'?'68':'90');ctx.fillStyle=item.trim+'85';ctx.lineWidth=3.3;
  const gap=luxury?55+identity%9:premium?69+identity%11:93+identity%18;
  const luxuryMotif=luxury?templeRobeOrnament(item).points:null;
  for(let y=42,row=0;y<466;y+=gap,row++)for(let x=row%2?5:32;x<530;x+=gap){
    ctx.save();ctx.translate(x+(row%3)*((identity%13)-6),y);ctx.rotate(((identity%17)-8)*.027);ctx.beginPath();
    if(luxuryMotif){
      luxuryMotif.forEach(([x,y],i)=>i?ctx.lineTo(x*23,y*23):ctx.moveTo(x*23,y*23));
    }else switch(item.motif){
      case 'lattice': ctx.moveTo(0,-23);ctx.lineTo(20,0);ctx.lineTo(0,23);ctx.lineTo(-20,0);ctx.closePath();break;
      case 'scales': ctx.arc(0,-9,23,.08,Math.PI-.08);ctx.moveTo(-23,12);ctx.quadraticCurveTo(0,32,25,12);break;
      case 'moon': ctx.arc(0,0,17,-1.1,4.4);ctx.quadraticCurveTo(-5,1,8,-15);break;
      case 'bamboo': ctx.moveTo(-14,22);ctx.lineTo(12,-19);ctx.moveTo(-3,3);ctx.quadraticCurveTo(-21,-7,-22,-14);
        ctx.moveTo(5,-9);ctx.quadraticCurveTo(21,-9,24,-19);break;
      case 'cloud':ctx.moveTo(-22,5);ctx.bezierCurveTo(-30,-9,-11,-16,-6,-5);ctx.bezierCurveTo(3,-25,24,-14,20,0);ctx.quadraticCurveTo(29,10,13,11);ctx.lineTo(-18,11);break;
      case 'lotus':ctx.moveTo(0,15);ctx.quadraticCurveTo(-26,5,-19,-13);ctx.quadraticCurveTo(-4,-8,0,10);ctx.quadraticCurveTo(5,-13,20,-15);ctx.quadraticCurveTo(24,8,0,15);break;
      case 'flower':
        for(let i=0;i<5;i++){ctx.rotate(Math.PI*2/5);ctx.moveTo(0,0);ctx.bezierCurveTo(-16,-28,16,-28,0,0);}break;
      case 'dragon':ctx.moveTo(-20,13);ctx.bezierCurveTo(-28,-17,22,-18,19,6);ctx.bezierCurveTo(8,25,-16,8,0,-2);ctx.lineTo(14,-14);break;
      default:ctx.moveTo(0,-14);ctx.lineTo(12,0);ctx.lineTo(0,14);ctx.lineTo(-12,0);ctx.closePath();ctx.fill();break;
    }
    ctx.stroke();
    if(premium||luxury||item.price===null){
      ctx.beginPath();ctx.moveTo(-8,26);ctx.quadraticCurveTo(0,16+(identity%9),8,26);
      ctx.quadraticCurveTo(0,37,-8,26);ctx.stroke();
    }
    ctx.restore();
  }
}

function madeRobe(item){
  const root=new T.Group();
  const panelCanvas=document.createElement('canvas');panelCanvas.width=panelCanvas.height=512;
  templeRobeWeave(panelCanvas.getContext('2d'),item);
  const panelMap=new T.CanvasTexture(panelCanvas);panelMap.colorSpace=T.SRGBColorSpace;
  const canvas=document.createElement('canvas');canvas.width=canvas.height=512;
  templeRobeFabric(canvas.getContext('2d'),item);
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
  const cloth=createTempleRobeCloth(map,item,panelMap);root.add(cloth);fitDisplayTempleRobe(cloth);
  return root;
}

function madeIncense(){
  const root=new T.Group(),brass=mat('#b08638',.37,.57),rim=mat('#deb65a',.33,.6),ash=mat('#d7c9a8');
  const stick=mat('#a14b2c'),tip=mat('#fa8d3e');
  add(root,round([[0,.16],[.24,.16],[.37,.235],[.50,.393],[.495,.449],[.455,.465],[.423,.414],[0,.395]]),brass);
  ring(root,.480,.027,.439,rim);ring(root,.317,.018,.193,rim);
  add(root,new T.CylinderGeometry(.427,.427,.026,24),ash,0,.418);
  for(let i=0;i<3;i++){
    const a=i*Math.PI*2/3;
    const foot=add(root,new T.CylinderGeometry(.032,.046,.19,10),brass,.29*Math.sin(a),.094,.29*Math.cos(a));
    foot.rotation.set(Math.cos(a)*.20,0,-Math.sin(a)*.20);
    const x=(i-1)*.123,height=.48+(i%2)*.10;
    add(root,new T.CylinderGeometry(.012,.015,height,8),stick,x,.42+height/2,.04*(i%2));
    add(root,new T.SphereGeometry(.020,9,5),tip,x,.42+height,.04*(i%2));
  }
  for(const side of [-1,1])stroke(root,[[side*.405,.28,0],[side*.565,.32,0],[side*.596,.43,0],[side*.54,.52,0]],.025,rim);
  return root;
}

function flame(root,y,scale=1){
  const lit=add(root,new T.SphereGeometry(1,10,7),new T.MeshBasicMaterial({color:'#ffc871'}),0,y);
  lit.name='offering-flame';
  lit.scale.set(.07*scale,.15*scale,.055*scale);
}
function beeswax(){
  const root=new T.Group(),gold=mat('#aa7836',.37,.45),wax=mat('#e2b850',.64);
  add(root,round([[0,0],[.23,0],[.29,.045],[.27,.117],[.21,.127],[0,.115]],24),gold);
  add(root,round([[0,.112],[.127,.112],[.135,.65],[.12,.70],[.087,.716],[.06,.68],[0,.69]],24),wax);
  for(const y of [.22,.34,.46,.58])ring(root,.132,.006,y,mat('#d9a847'));
  stroke(root,[[0,.684,0],[0,.736,0],[-.025,.765,0]],.011,mat('#493222'));
  flame(root,.85,.76);return root;
}

function flowerOffering(){
  const {root:lotus,canopy}=makeLotusPot(),root=new T.Group(),glaze=mat('#648f85',.34);
  lotus.remove(canopy);
  add(root,round([[0,0],[.205,0],[.262,.084],[.26,.30],[.18,.455],[.144,.52],[.19,.59],[.16,.605],[.115,.58],[.105,.515],[0,.515]],26),glaze);
  ring(root,.19,.013,.573,mat('#a8ba9b'));
  // The flowers in the preview are the same sculpted petals used for the planted lotus.
  lotus.traverse(object=>{object.geometry?.dispose();object.material?.dispose();});
  canopy.position.y=.145;root.add(canopy);return root;
}

export function makeFloatingLantern(){
  const root=new T.Group(),tray=mat('#618376'),pink=mat('#e88a9e',.79),rose=mat('#c56583',.89);
  add(root,round([[0,0],[.37,0],[.48,.045],[.55,.102],[.39,.125],[0,.125]],22),tray);
  const petalLayer=(count,radius,y,scale)=>Array.from({length:count},(_,i)=>{
    const a=i*Math.PI*2/count;
    return {x:Math.sin(a)*radius,y,z:Math.cos(a)*radius,sx:.105*scale,sy:.047*scale,sz:.215*scale,ry:a,rx:-.36};
  });
  add(root,lanternPetals(petalLayer(10,.339,.102,1.12)),rose);
  add(root,lanternPetals(petalLayer(8,.237,.18,.91)),pink);
  add(root,new T.CylinderGeometry(.10,.12,.085,12),mat('#ead5a1'),0,.18);
  flame(root,.315,.79);
  return root;
}

function lanternPetals(poses){
  const reference=new T.SphereGeometry(1,8,6),model=reference.toNonIndexed(),positions=[],normals=[];
  const dummy=new T.Object3D();
  for(const {x,y,z,sx,sy,sz,rx,ry} of poses){
    dummy.position.set(x,y,z);dummy.scale.set(sx,sy,sz);dummy.rotation.set(rx,ry,0,'YXZ');dummy.updateMatrix();
    const petal=model.clone().applyMatrix4(dummy.matrix);
    positions.push(...petal.attributes.position.array);normals.push(...petal.attributes.normal.array);
    petal.dispose();
  }
  model.dispose();reference.dispose();
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geometry.setAttribute('normal',new T.Float32BufferAttribute(normals,3));return geometry;
}

export function makeTemplePlant(seedId){
  if(seedId==='lotus')return makeLotusPot();
  const item=templePlantProduct(seedId)??templePlantProduct('sapling');
  const root=new T.Group(),canopy=new T.Group();root.add(canopy);
  const wood=mat('#795139'),greens=mat('#527841'),color=mat(item.color);
  const foliage=[],flowers=[],centers=[],canes=[];
  const branch=(points,width=.042)=>stroke(canopy,points,width,wood);
  const crown=(x,y,z,r,flat=.66)=>foliage.push({x,y,z,sx:r,sy:r*flat,sz:r*.84});
  function bloom(x,y,z,scale){
    centers.push({x,y,z,sx:scale*.38,sy:scale*.36,sz:scale*.38});
    for(let i=0;i<5;i++){
      const a=i*Math.PI*.4;
      flowers.push({x:x+Math.sin(a)*scale*.61,y:y+.012,z:z+Math.cos(a)*scale*.61,
        sx:scale*.5,sy:scale*.22,sz:scale*.72,ry:a});
    }
  }
  if(item.key==='sapling'){
    branch([[0,0,0],[.04,.48,0],[.08,.79,0]],.035);
    foliage.push({x:-.13,y:.53,sx:.23,sy:.063,sz:.117,rz:-.48},{x:.21,y:.75,sx:.225,sy:.061,sz:.14,rz:.48});
    add(root,round([[0,0],[.30,.01],[.24,.06],[0,.075]],12),wood);
  }else if(item.key==='bamboo'){
    for(let i=0;i<5;i++){
      const x=(i-2)*.14,z=(i%2)*.17-.08,height=1.12+(i%3)*.25;
      canes.push({x,y:height/2,z,sx:.042,sy:height,sz:.042});
      for(let j=1;j<=4;j++)canes.push({x,y:j*height/5,z,sx:.051,sy:.026,sz:.051});
      for(let j=0;j<4;j++)foliage.push({x:x+(j%2?.13:-.12),y:height-.08*j,z:z+.025*j,sx:.17,sy:.026,sz:.052,rz:j%2?.39:-.38});
    }
    instances(canopy,color,canes,new T.CylinderGeometry(1,1,1,8));
  }else if(item.key==='pine'){
    branch([[0,0,0],[.025,.75,0],[0,1.83,0]],.068);
    for(let i=0;i<4;i++)crown((i%2?.08:-.04),.52+i*.36,0,.62-i*.13,.27);
  }else if(item.key==='bougainvillea'){
    for(let i=0;i<8;i++){
      const a=i*2.399,r=.13+(i%3)*.14,x=Math.cos(a)*r,z=Math.sin(a)*r,y=.45+.09*(i%4);
      branch([[0,0,0],[x*.48,y*.48,z*.48],[x,y,z]],.024);
      crown(x,y,z,.29,.75);bloom(x,y+.18,z,.104);bloom(x+.12,y+.11,z+.07,.091);
    }
  }else{
    const branching=['apricot','peach','frangipani'].includes(item.key),wide=item.key==='parasol';
    const h=branching?1.82:wide?2.37:1.95;
    branch([[0,0,0],[.024,h*.43,.015],[0,h*.88,0]],wide?.080:.065);
    for(let i=0;i<7;i++){
      const a=i*2.399,r=(wide?.59:.51)-i*.025,x=Math.cos(a)*r,z=Math.sin(a)*r,y=h*(.67+i*.05);
      branch([[0,h*.35+i*.064,0],[x*.43,y*.82,z*.46],[x,y,z]],.029);
      if(!branching)crown(x,y,z,.34+(i%2)*.047,.75);
      else foliage.push({x:x*.94,y:y-.077,z, sx:.14,sy:.043,sz:.063,ry:a,rz:.56});
      if(branching||item.key==='sala')for(let j=0;j<(branching?4:2);j++){
        const b=j*Math.PI/2+i;
        const bloomHeight=item.key==='sala'?.24:.09;
        bloom(x+Math.cos(b)*.13,y+bloomHeight+(j%2)*.10,z+Math.sin(b)*.15,item.key==='frangipani'?.087:.080);
      }
    }
  }
  instances(canopy,['pine','parasol','sapling'].includes(item.key)?color:greens,foliage);
  instances(canopy,color,flowers);instances(canopy,flowers.length?mat('#f6c34b'):color,centers);
  return {root,canopy};
}

// World plants use separate young geometry before reaching the existing mature model.
export function makeTemplePlantStage(seedId,stage){
  if(stage>=3)return makeTemplePlant(seedId);
  if(seedId==='lotus'){
    const {root,canopy}=makeLotusPot();
    const fraction=[.38,.62,.86][stage];
    canopy.scale.set(fraction,fraction,fraction);
    canopy.position.y=.445*(1-fraction);
    for(let i=0;i<canopy.children.length;i++)canopy.children[i].visible=i<[2,4,9][stage];
    return {root,canopy};
  }
  const item=templePlantProduct(seedId)??templePlantProduct('sapling');
  const root=new T.Group(),canopy=new T.Group();root.add(canopy);
  const bark=mat(seedId==='bamboo'?'#739449':'#795139');
  const leafColors={sala:'#376647',bougainvillea:'#47713c',apricot:'#779443',peach:'#5c884c',frangipani:'#71985f'};
  const leaf=mat(leafColors[seedId]??item.color);
  const leafShapes={parasol:[1.35,.39,1.05],sala:[.87,.30,.64],apricot:[.91,.24,.42],peach:[1.18,.24,.39],
    frangipani:[1.06,.35,.83],bougainvillea:[.80,.35,.67],pine:[1.32,.20,1],sapling:[1,.30,.67]};
  const shape=leafShapes[seedId]??[1,.32,.66];
  const flower=mat(item.color);
  const leaves=[],flowers=[],joints=[];
  const h=[.36,.79,1.33][stage],n=[1,3,5][stage];
  const stem=(a,b,c,width)=>stroke(canopy,[a,b,c],width,bark);
  if(seedId==='bamboo'){
    for(let i=0;i<n;i++){
      const a=i*2.399963,x=Math.sin(a)*.085*i,z=Math.cos(a)*.085*i,height=h*(1-.08*(i%3));
      stem([x,0,z],[x+.025,height*.5,z],[x+.06,height,z],.017+stage*.007);
      for(let j=1;j<=stage+1;j++)joints.push({x:x+.06*j/(stage+2),y:height*j/(stage+2),z,sx:.033,sy:.014,sz:.033});
      for(let k=0;k<stage+2;k++)leaves.push({x:x+.06+(k%2?.085:-.075),y:height*(.86-k*.10),z,sx:.105+stage*.02,sy:.021,sz:.043,rz:k%2?.46:-.46});
    }
  }else{
    const pine=seedId==='pine',wide=seedId==='parasol',bush=seedId==='bougainvillea';
    stem([0,0,0],[.018,h*.48,0],[0,h,0],.018+stage*.015);
    for(let i=0;i<(seedId==='sapling'?(stage===0?1:2):n+1);i++){
      const a=i*2.399963,y=h*(.56+.36*i/Math.max(1,n)),spread=(wide?.21:.14)*(1+stage*.41),x=Math.cos(a)*spread,z=Math.sin(a)*spread;
      const start=bush?[0,0,0]:[0,y*.66,0];
      stem(start,[x*.43,y*.84,z*.44],[x,y,z],.009+stage*.006);
      const size=(.11+stage*.045)*(wide?1.25:1);
      for(let j=0;j<=(seedId==='sapling'?0:stage);j++){
        const b=a+j*2.399963;
        leaves.push({x:x+Math.cos(b)*size*.35,y:y+j*.022,z:z+Math.sin(b)*size*.35,
          sx:size*shape[0],sy:size*shape[1],sz:size*shape[2],ry:b,rz:pine?0:.34*Math.cos(b)});
      }
      if(stage===2&&['sala','bougainvillea','apricot','peach','frangipani'].includes(seedId))
        flowers.push({x,y:y+.035,z,sx:.043,sy:.061,sz:.043});
    }
  }
  if(joints.length)instances(canopy,leaf,joints,new T.CylinderGeometry(1,1,1,8));
  instances(canopy,leaf,leaves);instances(canopy,flower,flowers);
  return {root,canopy};
}

export function makeTempleProduct(item){
  if(item.kind==='weapon')return buildTempleWeapon(item);
  if(item.kind==='cloud')return buildTempleCloud(item);
  if(item.kind==='garden')return makeTemplePlant(item.seedId).root;
  if(item.kind==='robe')return madeRobe(item);
  if(item.kind==='cushion')return makeTempleCushion(item);
  if(item.key==='beeswax')return beeswax();
  if(item.key==='patriarch_flowers')return flowerOffering();
  if(item.key==='lotus_lantern')return makeFloatingLantern();
  return madeIncense();
}
