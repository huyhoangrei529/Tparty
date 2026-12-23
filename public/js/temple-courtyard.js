import * as T from 'three';
import {TEMPLE_AXIAL_HALF_WIDTH,TEMPLE_BOUNDS,TEMPLE_GATE_X,TEMPLE_GATE_COLUMNS,TEMPLE_GATE_FOOTING,TEMPLE_LATERAL_PATH_END,TEMPLE_TOWER_PATH_END,TEMPLE_PATHS,
  TEMPLE_COURT_WALKS,TEMPLE_GALLERY_LINKS,TEMPLE_COURTS,TEMPLE_COURT_AISLE,TEMPLE_COURT_BORDER,TEMPLE_PATH_LIGHTS,
  TEMPLE_PATH_BRANCHES,TEMPLE_GUANYIN,TEMPLE_TOWER,TEMPLE_POND,TEMPLE_WALLS,TEMPLE_WALL_HEIGHT} from './temple-layout.js?v=20261221-01';

const tolerance=1e-7;
const cross=(a,b,p)=>(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]);
const rectangle=(x0,z0,x1,z1)=>[[x0,z0],[x1,z0],[x1,z1],[x0,z1]];
const interpolate=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
const bounds=polygon=>polygon.reduce(([x0,z0,x1,z1],[x,z])=>
  [Math.min(x0,x),Math.min(z0,z),Math.max(x1,x),Math.max(z1,z)],[Infinity,Infinity,-Infinity,-Infinity]);
const intersects=(a,b)=>a[0]<b[2]-tolerance&&a[2]>b[0]+tolerance&&a[1]<b[3]-tolerance&&a[3]>b[1]+tolerance;
const region=points=>({points,box:bounds(points)});
const valid=p=>p.length>=3&&Math.abs(p.reduce((sum,a,i)=>sum+cross([0,0],a,p[(i+1)%p.length]),0))>1e-6;
function halfPlane(polygon,a,b,sign=1){
  const result=[];
  for(let i=0;i<polygon.length;i++){
    const p=polygon[i],q=polygon[(i+1)%polygon.length];
    const u=sign*cross(a,b,p),v=sign*cross(a,b,q);
    if(u>=-tolerance)result.push(p);
    if((u>tolerance&&v< -tolerance)||(u< -tolerance&&v>tolerance))result.push(interpolate(p,q,u/(u-v)));
  }
  return result;
}
function clip(subject,mask){
  return mask.reduce((points,a,i)=>halfPlane(points,a,mask[(i+1)%mask.length]),subject);
}
function exclude(subject,mask){
  if(!intersects(subject.box,mask.box)||!valid(clip(subject.points,mask.points)))return [subject];
  const pieces=[];
  let inside=subject.points;
  for(let i=0;i<mask.points.length&&inside.length;i++){
    const a=mask.points[i],b=mask.points[(i+1)%mask.points.length],outside=halfPlane(inside,a,b,-1);
    if(valid(outside))pieces.push(region(outside));
    inside=halfPlane(inside,a,b);
  }
  return pieces;
}
function interval(points,a,b){
  let from=0,to=1;
  for(let i=0;i<points.length;i++){
    const p=points[i],q=points[(i+1)%points.length],start=cross(p,q,a),end=cross(p,q,b),delta=end-start;
    if(Math.abs(delta)<tolerance){if(start<0)return null;continue;}
    const t=-start/delta;
    if(delta>0)from=Math.max(from,t);else to=Math.min(to,t);
    if(from>=to)return null;
  }
  return [from,to];
}
function exposed(a,b,neighbors){
  const length=Math.hypot(b[0]-a[0],b[1]-a[1]),nx=(b[1]-a[1])/length,nz=-(b[0]-a[0])/length;
  const offset=(p,d)=>[p[0]+d*nx,p[1]+d*nz];
  const covered=neighbors.flatMap(mask=>{const range=interval(mask,offset(a,.001),offset(b,.001));return range?[range]:[];}).sort((u,v)=>u[0]-v[0]);
  const sections=[];
  let end=0;
  for(const [from,to] of [...covered,[1,1]]){
    if(from>end+tolerance)sections.push([interpolate(a,b,end),interpolate(a,b,from),nx,nz]);
    end=Math.max(end,to);
  }
  return sections;
}

export function buildTemplePaving(root,{mesh,canvas,noise}){
  const pond=TEMPLE_POND,ring=pond.radius+pond.pathWidth;
  const map=canvas(128,128,(ctx,w,h)=>{
    ctx.fillStyle='#d8d7d0';ctx.fillRect(0,0,w,h);
    for(let i=0;i<2100;i++){
      ctx.fillStyle=i%2?'#626a6825':'#ffffff29';const size=.55+noise(i+80)*1.9;
      ctx.fillRect(noise(i)*w,noise(i+317)*h,size,size*.63);
    }
  });
  map.wrapS=map.wrapT=T.RepeatWrapping;
  const ground={positions:[],uv:[],indices:[]},stone={positions:[],uv:[],indices:[],colors:[]},curb={positions:[],uv:[],indices:[]};
  const palette=['#aeb8bb','#a7b0b2','#b8bcbc','#c0c4c2','#a4afb1'],tint=new T.Color();
  function face(buffer,points,y,color){
    const base=buffer.positions.length/3;
    for(const [x,z] of points){
      buffer.positions.push(x,y,z);buffer.uv.push(x*.42,z*.42);
      if(color)buffer.colors.push(color.r,color.g,color.b);
    }
    for(let i=1;i<points.length-1;i++)buffer.indices.push(base,base+i+1,base+i);
  }
  function add(buffer,material,name){
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(buffer.positions,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(buffer.uv,2));
    if(buffer.colors)geo.setAttribute('color',new T.Float32BufferAttribute(buffer.colors,3));
    geo.setIndex(buffer.indices);geo.computeVertexNormals();
    const object=mesh(root,geo,material);object.name=name;object.userData.walkSurface=true;
  }
  const polar=(r,a)=>[pond.x+r*Math.cos(a),pond.z+r*Math.sin(a)];
  const points=(r,n)=>Array.from({length:n},(_,i)=>polar(r,i*2*Math.PI/n));
  const outer=points(ring,192),inner=points(pond.radius,192);
  const tile=(polygon,seed)=>face(stone,polygon,.016,tint.set(palette[Math.floor(noise(seed)*palette.length)]));
  for(let i=0;i<outer.length;i++){
    const j=(i+1)%outer.length;
    face(ground,[inner[i],outer[i],outer[j],inner[j]],.004);
  }
  for(let row=0;row<8;row++){
    const width=pond.pathWidth/8,r0=pond.radius+row*width+.012,r1=r0+width-.026;
    const count=Math.round(2*Math.PI*(r0+r1)/2/1.47),step=2*Math.PI/count;
    for(let i=0;i<count;i++){
      const a=(i+(row%2)*.5)*step,b=a+step;
      tile([polar(r0,a+.002),polar(r1,a+.002),polar(r1,b-.002),polar(r0,b-.002)],211*row+i);
    }
  }
  const paths=[
    {axis:'x',center:0,from:pond.x,to:TEMPLE_GATE_X,halfWidth:TEMPLE_AXIAL_HALF_WIDTH},
    {axis:'x',center:0,from:TEMPLE_PATHS.hallEnd,to:pond.x,halfWidth:TEMPLE_AXIAL_HALF_WIDTH},
    {axis:'z',center:pond.x,from:0,to:TEMPLE_LATERAL_PATH_END,halfWidth:3.15,openEnd:'high'},
    {axis:'z',center:pond.x,from:-TEMPLE_TOWER_PATH_END,to:0,halfWidth:3.15,openEnd:'low'},
    ...TEMPLE_COURT_WALKS,
    ...TEMPLE_PATH_BRANCHES
  ];
  const walkway=paths.map(p=>{
    const lo=Math.min(p.from,p.to),hi=Math.max(p.from,p.to),a=p.center-p.halfWidth,b=p.center+p.halfWidth;
    return {...p,lo,hi,shape:region(p.axis==='x'?rectangle(lo,a,hi,b):rectangle(a,lo,b,hi))};
  });
  const granite=[TEMPLE_GUANYIN,TEMPLE_TOWER].map(site=>region(Array.from({length:8},(_,i)=>{
    const angle=(i+.5)*Math.PI/4,r=site.platformRadius+.46/Math.cos(Math.PI/8);
    return [site.x+r*Math.cos(angle),site.z+r*Math.sin(angle)];
  })));
  const gateBaseHalf=TEMPLE_GATE_FOOTING.size/2;
  const footings=TEMPLE_GATE_COLUMNS.map(z=>region(rectangle(TEMPLE_GATE_X-gateBaseHalf,z-gateBaseHalf,TEMPLE_GATE_X+gateBaseHalf,z+gateBaseHalf)));
  const occupied=[region(outer),...granite,...footings];
  for(const [index,p] of walkway.entries()){
    // Each patch owns only the area the pond ring and earlier paths have not paved.
    const patches=occupied.reduce((parts,mask)=>parts.flatMap(patch=>exclude(patch,mask)),[p.shape]);
    occupied.push(p.shape);
    for(const patch of patches)face(ground,patch.points,.004);
    const rows=Math.round(2*p.halfWidth/.63),width=2*p.halfWidth/rows,step=1.47;
    for(let row=0;row<rows;row++){
      const a=p.center-p.halfWidth+row*width+.011,b=a+width-.022;
      for(let x=Math.floor(p.lo/step)*step-(row%2)*step*.5;x<p.hi;x+=step){
        const candidates=region(p.axis==='x'?rectangle(x+.011,a,x+step-.011,b):rectangle(a,x+.011,b,x+step-.011));
        for(const patch of patches){
          if(!intersects(candidates.box,patch.box))continue;
          const placed=clip(candidates.points,patch.points);
          if(valid(placed))tile(placed,index*10787+row*199+Math.round(x*10));
        }
      }
    }
  }
  const courtRegions=TEMPLE_COURTS.map(c=>region(rectangle(c.minX,c.minZ,c.maxX,c.maxZ)));
  const stripRegions=[];
  function strip(a,b,nx,nz,outward=false){
    const shift=p=>[p[0]+nx*TEMPLE_COURT_BORDER*(outward?1:-1),p[1]+nz*TEMPLE_COURT_BORDER*(outward?1:-1)];
    const polygon=outward?[a,shift(a),shift(b),b]:[a,b,shift(b),shift(a)];
    stripRegions.push(region(polygon));
  }
  const retained=walkway.map(p=>p.shape.points);
  for(let i=0;i<outer.length;i++){
    const j=(i+1)%outer.length;
    for(const segment of exposed(outer[i],outer[j],retained))strip(...segment);
    const a=inner[j],b=inner[i],length=Math.hypot(b[0]-a[0],b[1]-a[1]);
    strip(a,b,(b[1]-a[1])/length,-(b[0]-a[0])/length);
  }
  for(const [i,p] of walkway.entries()){
    if(p.aisle)continue;
    const neighbors=[outer,...granite.map(p=>p.points),...retained.filter((_,j)=>i!==j),...courtRegions.map(c=>c.points)];
    p.shape.points.forEach((a,j)=>{
      const b=p.shape.points[(j+1)%4];
      const terminal=p.axis==='x'?a[0]===b[0]?a[0]:null:a[1]===b[1]?a[1]:null;
      const opening=p.pavilion?p.lo:p.openEnd==='low'?p.lo:p.openEnd==='high'?p.hi:null;
      if(terminal!==null&&(terminal===opening||p.galleryLink))return;
      for(const segment of exposed(a,b,neighbors))strip(...segment);
    });
  }
  for(const [index,c] of TEMPLE_COURTS.entries()){
    const center=c.side*TEMPLE_COURT_AISLE.center,half=TEMPLE_COURT_AISLE.width/2;
    const portals=[rectangle(c.minX-.65,center-half,c.minX+.65,center+half),rectangle(c.maxX-.65,center-half,c.maxX+.65,center+half),
      ...TEMPLE_GALLERY_LINKS.filter(link=>Math.sign(link.to)===c.side).map(link=>
        rectangle(link.center-link.halfWidth,link.from-.65,link.center+link.halfWidth,link.from+.65)),
      rectangle(-34.05,c.side>0?c.minZ-.65:c.maxZ-.65,-31.95,c.side>0?c.minZ+.65:c.maxZ+.65)];
    const box=courtRegions[index].points;
    box.forEach((a,j)=>{for(const segment of exposed(a,box[(j+1)%4],portals))strip(...segment,true);});
  }
  for(const {x,z} of TEMPLE_PATH_LIGHTS)stripRegions.push(region(rectangle(x-.37,z-.37,x+.37,z+.37)));
  // Merge top coverage without stacking coplanar curbs at corners, junctions, or lamp bases.
  const drawn=[...courtRegions,...footings];
  for(const original of stripRegions){
    const pieces=drawn.reduce((parts,mask)=>parts.flatMap(part=>exclude(part,mask)),[original]);
    drawn.push(original);
    for(const {points} of pieces)face(curb,points,.07);
  }
  for(const original of stripRegions){
    const neighbors=drawn.filter(section=>section!==original).map(section=>section.points);
    original.points.forEach((a,i)=>{
      for(const [p,q] of exposed(a,original.points[(i+1)%original.points.length],neighbors)){
        const base=curb.positions.length/3;
        for(const [x,y,z] of [[p[0],0,p[1]],[q[0],0,q[1]],[q[0],.07,q[1]],[p[0],.07,p[1]]]){
          curb.positions.push(x,y,z);curb.uv.push((x+z)*.42,y*.42);
        }
        curb.indices.push(base,base+1,base+2,base,base+2,base+3);
      }
    });
  }
  add(ground,new T.MeshStandardMaterial({color:'#918f82',roughness:1}),'temple-paving-foundation');
  add(stone,new T.MeshStandardMaterial({map,vertexColors:true,roughness:.93}),'Lối đá xám lát so le');
  add(curb,new T.MeshStandardMaterial({map,color:'#faf5e9',roughness:.97,side:T.DoubleSide}),'temple-stone-edging');
}

export function buildTemplePerimeter(root,{box,mesh,canvas,batch,materials,cameraObstacles}){
  const panel=canvas(384,192,(ctx,w,h)=>{
    ctx.fillStyle='#734b38';ctx.fillRect(0,0,w,h);
    ctx.strokeStyle='#ba8a54';ctx.lineWidth=5;ctx.strokeRect(9,9,w-18,h-18);
    ctx.strokeStyle='#472a22';ctx.lineWidth=4;ctx.strokeRect(22,21,w-44,h-42);
    ctx.save();ctx.beginPath();ctx.rect(27,25,w-54,h-50);ctx.clip();
    ctx.strokeStyle='#4c2e25';ctx.lineWidth=3;
    for(let x=-h;x<w+h;x+=22){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x+h,h);ctx.moveTo(x+w/3,0);ctx.lineTo(x+w/3-h,h);ctx.stroke();}
    ctx.restore();ctx.fillStyle='#603b2b';ctx.beginPath();ctx.arc(w/2,h/2,42,0,2*Math.PI);ctx.fill();
    ctx.fillStyle='#c19455';
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4;ctx.beginPath();ctx.ellipse(w/2+17*Math.cos(a),h/2+17*Math.sin(a),17,7,a,0,2*Math.PI);ctx.fill();
    }
    ctx.beginPath();ctx.arc(w/2,h/2,7,0,2*Math.PI);ctx.fill();
  });
  const panelMat=new T.MeshStandardMaterial({map:panel,roughness:.88}),trim=new T.MeshStandardMaterial({color:'#44271f',roughness:.90});
  const plaster=new T.MeshStandardMaterial({color:'#aa8050',roughness:.91});
  for(const {x,z,rx,rz} of TEMPLE_WALLS){
    const alongX=rx>rz,span=2*(alongX?rx:rz),atGate=!alongX&&x===TEMPLE_GATE_X;
    const length=span-(atGate?.93:1.01),shift=atGate?Math.sign(z)*-.04:0;
    const section=new T.Group();section.position.set(x,0,z+shift);section.name='temple-perimeter-wall';root.add(section);
    section.rotation.y=alongX?0:Math.PI/2;
    const block=box(section,plaster,0,1.145,0,length,1.83,.78);cameraObstacles.push(block);
    box(section,materials.stone,0,.115,0,length,.23,.88);
    box(section,trim,0,2.125,0,length,.13,.98);
    const roof=new T.Shape();
    roof.moveTo(-.53,2.19);roof.lineTo(.53,2.19);roof.lineTo(.29,2.31);roof.lineTo(0,2.36);
    roof.lineTo(-.29,2.31);roof.closePath();
    const coping=new T.ExtrudeGeometry(roof,{depth:length,bevelEnabled:false,steps:1});
    coping.translate(0,0,-length/2);coping.rotateY(Math.PI/2);
    mesh(section,coping,materials.red);
    const bays=Math.round(length/4.9),stride=length/bays,posts=[],caps=[],knobs=[],frames=[],panels=[];
    for(let i=0;i<=bays;i++){
      const at=-length/2+i*stride;
      if(i>0&&i<bays){
        for(const sign of [-1,1])posts.push({x:at,y:1.145,z:sign*.424,sx:.64,sy:1.83,sz:.068});
        caps.push({x:at,y:2.30,z:0,sx:.80,sy:.20,sz:1.10});
        knobs.push({x:at,y:TEMPLE_WALL_HEIGHT-.10,z:0,sx:.112,sy:.10,sz:.112});
      }
      if(i===bays)continue;
      for(const sign of [-1,1]){
        const x=at+stride/2,z=sign*.429,wide=stride-.86;
        for(const edge of [-1,1]){
          frames.push({x,y:1.17+edge*.70,z,sx:wide,sy:.057,sz:.074});
          frames.push({x:x+edge*(wide-.057)/2,y:1.17,z,sx:.057,sy:1.343,sz:.074});
        }
        panels.push({x,y:1.17,z:sign*.418,ry:sign<0?Math.PI:0,sx:wide-.113,sy:1.34,sz:1});
      }
    }
    const unit=new T.BoxGeometry(1,1,1);
    batch(section,unit,plaster,posts);batch(section,unit,trim,caps);batch(section,unit,materials.wood,frames);
    batch(section,new T.SphereGeometry(1,9,6),materials.gold,knobs);
    batch(section,new T.PlaneGeometry(1,1),panelMat,panels);
  }
  const cornerTop=new T.SphereGeometry(.108,12,8);
  for(const x of [TEMPLE_BOUNDS.minX,TEMPLE_GATE_X])for(const z of [TEMPLE_BOUNDS.minZ,TEMPLE_BOUNDS.maxZ]){
    cameraObstacles.push(box(root,plaster,x,1.09,z,1.01,2.18,1.01));
    box(root,trim,x,2.27,z,1.17,.24,1.17);
    mesh(root,cornerTop,materials.gold,x,TEMPLE_WALL_HEIGHT-.108,z);
  }
}
