import * as T from 'three';
import {TEMPLE_GATE_X,TEMPLE_GATE_COLUMNS,TEMPLE_GATE_LIFT,TEMPLE_GATE_COLUMN_HEIGHTS,TEMPLE_GATE_FOOTING,TEMPLE_GATE_ROOFS,TEMPLE_HALL,TEMPLE_HALL_SIDE_END,TEMPLE_COLUMNS,TEMPLE_FLOOR,TEMPLE_PADS,
  TEMPLE_OFFERING_CARPETS,
  TEMPLE_ALTARS,TEMPLE_GALLERIES,TEMPLE_GALLERY_LINKS,TEMPLE_ROOF_CORNER_LANTERNS,templeGalleryRoof,templeGalleryColumns,templePavilionRoofs,TEMPLE_HALL_ROOFS,TEMPLE_PAVILION_ROOF,templeRoofHeight,TEMPLE_FISH,TEMPLE_INCENSE,TEMPLE_TREE,TEMPLE_POND,TEMPLE_BELL,TEMPLE_BOUNDS,TEMPLE_HALL_BAYS,
  TEMPLE_STAIR_WIDTH,TEMPLE_STAIR_DEPTH,TEMPLE_RAILS,TEMPLE_COLUMN_LINES,TEMPLE_SHOE_LINE,
  TEMPLE_PATH_LIGHTS,TEMPLE_COURTS,TEMPLE_COURT_AISLE,TEMPLE_PAVILIONS,templePavilionRails,TEMPLE_OUTDOOR_PADS,TEMPLE_CUSHION,TEMPLE_COURT_CUSHION,TEMPLE_RIBBON_SLOTS,TEMPLE_DECOR_RIBBONS} from './temple-layout.js?v=20261218-07';
import {buildTemplePaving,buildTemplePerimeter} from './temple-courtyard.js?v=20261218-07';
import {buildTempleMonuments} from './temple-monuments.js?v=20261218-07';
import {buildTemplePond} from './temple-pond.js?v=20261218-07';
import {makeTempleCushion} from './temple-merch-models.js?v=20261218-06';
import {TEMPLE_POND_LILIES} from './temple-lantern.js?v=20261218-07';
import {templeProduct} from './temple-merchandise.js?v=20261216-08';
import {templeCushionSkin,templeCushionStyles} from './temple-cushion-skins.js?v=20261215-04';
import {mergeGeometries} from '/vendor-addons/utils/BufferGeometryUtils.js';
import {buildTempleGardens} from './temple-gardens.js?v=20261218-07';
import {addMeditationPaintings} from './meditation-paintings.js?v=20261211-06';
import {addMeditationAltar} from './meditation-altar.js?v=20261215-02';
import {MEDITATION_FLOOR} from './meditation-layout.js?v=20261207-04';
import {addMokugyo} from './meditation-mokugyo.js?v=20261218-06';
import {addHangingLanterns} from './meditation-lanterns.js?v=20261207-02';
import {buildTempleGroundDetail} from './temple-ground-detail.js?v=20261218-07';

const pi=Math.PI;
const terracotta=['#774334','#8d4d3b','#9e6047','#8f563e','#6b3d35','#aa6247'];
export const templeNoise=i=>{const n=Math.sin(i*12.9898+78.233)*43758.5453;return n-Math.floor(n);};
const mat=(color,roughness=.83,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness});
const cylinder=(a,b,h,sides=16)=>new T.CylinderGeometry(a,b,h,sides);
const lathe=(profile,segments=32)=>new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),segments);
const sphere=new T.SphereGeometry(1,12,8);
const quad=new T.BoxGeometry(1,1,1);
const dummy=new T.Object3D(),tint=new T.Color();
const roofHeight=templeRoofHeight;

export function templeMesh(parent,geometry,material,x=0,y=0,z=0){
  const mesh=new T.Mesh(geometry,material);mesh.position.set(x,y,z);parent.add(mesh);return mesh;
}
export function templeBatch(parent,geometry,material,poses){
  const batch=new T.InstancedMesh(geometry,material,poses.length);
  poses.forEach((p,i)=>setTempleInstance(batch,i,p));batch.computeBoundingSphere();parent.add(batch);return batch;
}
export function setTempleInstance(batch,i,{x=0,y=0,z=0,rx=0,ry=0,rz=0,sx=1,sy=1,sz=1,color}){
  dummy.position.set(x,y,z);dummy.rotation.set(rx,ry,rz);dummy.scale.set(sx,sy,sz);dummy.updateMatrix();
  batch.setMatrixAt(i,dummy.matrix);if(color)batch.setColorAt(i,tint.set(color));
}
export function templeCanvas(w,h,paint){
  const c=document.createElement('canvas');c.width=w;c.height=h;const ctx=c.getContext('2d');paint(ctx,w,h);
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=2;return tex;
}
function box(parent,material,x,y,z,w,h,d,walk=false){
  const mesh=templeMesh(parent,quad,material,x,y,z);mesh.scale.set(w,h,d);
  mesh.userData.walkSurface=walk;mesh.receiveShadow=true;return mesh;
}
function rod(parent,material,a,b,r=.11){
  const start=new T.Vector3(...a),end=new T.Vector3(...b),center=start.clone().lerp(end,.5);
  const mesh=templeMesh(parent,cylinder(r,r,start.distanceTo(end),9),material,...center);
  mesh.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),end.sub(start).normalize());return mesh;
}
function panel(parent,texture,x,y,z,w,h,heading=pi/2){
  const m=templeMesh(parent,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:texture,toneMapped:false}),x,y,z);
  m.rotation.y=heading;return m;
}

function mergeTempleDetails(root,protectedObjects,detailGroups){
  root.updateMatrixWorld(true);
  const groups=new Map(),used=new Set(),removed=new Set();
  root.traverse(mesh=>{
    if(!mesh.isMesh||mesh.isInstancedMesh||!mesh.visible||mesh.userData.walkSurface||protectedObjects.has(mesh)||
      Array.isArray(mesh.material)||mesh.material.transparent)return;
    let target=root;
    for(let parent=mesh.parent;parent!==root;parent=parent.parent){
      if(protectedObjects.has(parent)||!parent.visible)return;
      if(target===root&&detailGroups.has(parent))target=parent;
    }
    const geometry=mesh.geometry,attrs=Object.keys(geometry.attributes).sort().join(',');
    if(!['normal,position','normal,position,uv'].includes(attrs)||geometry.morphAttributes.position)return;
    const place=mesh.matrixWorld.elements,regionX=Math.floor(place[12]/19),regionZ=Math.floor(place[14]/19);
    const id=[target.id,mesh.material.id,regionX,regionZ,attrs,mesh.castShadow,mesh.receiveShadow].join('|');
    if(!groups.has(id))groups.set(id,{target,meshes:[]});
    groups.get(id).meshes.push(mesh);
  });
  const point=new T.Vector3(),normalMatrix=new T.Matrix3();
  const inverse=new T.Matrix4(),matrix=new T.Matrix4();
  for(const {target,meshes:list} of groups.values()){
    if(list.length<3)continue;
    const first=list[0],hasUv=Boolean(first.geometry.attributes.uv);
    const vertexCount=list.reduce((n,mesh)=>n+mesh.geometry.attributes.position.count,0);
    const indexCount=list.reduce((n,mesh)=>n+(mesh.geometry.index?.count??mesh.geometry.attributes.position.count),0);
    const positions=new Float32Array(vertexCount*3),normals=new Float32Array(vertexCount*3),uvs=hasUv?new Float32Array(vertexCount*2):null;
    const indices=vertexCount>65_535?new Uint32Array(indexCount):new Uint16Array(indexCount);
    let offset=0,index=0;
    inverse.copy(target.matrixWorld).invert();
    for(const mesh of list){
      const geometry=mesh.geometry,{position,normal,uv}=geometry.attributes;
      matrix.multiplyMatrices(inverse,mesh.matrixWorld);
      const mirrored=matrix.determinant()<0;
      normalMatrix.getNormalMatrix(matrix);
      for(let i=0;i<position.count;i++){
        point.fromBufferAttribute(position,i).applyMatrix4(matrix).toArray(positions,(i+offset)*3);
        point.fromBufferAttribute(normal,i).applyNormalMatrix(normalMatrix).toArray(normals,(i+offset)*3);
        if(uvs){uvs[(i+offset)*2]=uv.getX(i);uvs[(i+offset)*2+1]=uv.getY(i);}
      }
      const count=geometry.index?.count??position.count;
      for(let i=0;i<count;i+=3){
        const a=geometry.index?geometry.index.getX(i):i,b=geometry.index?geometry.index.getX(i+1):i+1,c=geometry.index?geometry.index.getX(i+2):i+2;
        indices[index++]=offset+a;indices[index++]=offset+(mirrored?c:b);indices[index++]=offset+(mirrored?b:c);
      }
      offset+=position.count;mesh.removeFromParent();removed.add(geometry);
    }
    const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.BufferAttribute(positions,3));
    geometry.setAttribute('normal',new T.BufferAttribute(normals,3));if(uvs)geometry.setAttribute('uv',new T.BufferAttribute(uvs,2));
    geometry.setIndex(new T.BufferAttribute(indices,1));geometry.computeBoundingSphere();
    const batch=templeMesh(target,geometry,first.material);batch.castShadow=first.castShadow;batch.receiveShadow=first.receiveShadow;
  }
  root.traverse(mesh=>{if(mesh.geometry)used.add(mesh.geometry);});
  for(const geometry of removed)if(!used.has(geometry))geometry.dispose();
}

function buildDistantAltarFigures(altarRoot,root){
  const detail=new T.Group(),distant=new T.Group(),figures=[];
  root.add(detail,distant);
  root.updateMatrixWorld(true);
  altarRoot.traverse(object=>{
    if(['Tượng Phật nhỏ','Tượng Phật nâng hoa sen','Tượng Địa Tạng cầm tích trượng'].includes(object.name))figures.push(object);
  });
  const bronze=mat('#b28a48',.57,.43),robe=mat('#a7783a',.78,.2),curls=mat('#5d4330');
  const base=lathe([[0,0],[1.08,0],[1.14,.12],[1.07,.27],[.94,.41],[1.06,.59],[1.11,.91],[1,1.22],[.92,1.39],[0,1.39]],18);
  const halo=cylinder(.75,.75,.09,20).rotateX(pi/2);
  for(const figure of figures){
    const silhouette=new T.Group();
    silhouette.position.copy(figure.position);silhouette.quaternion.copy(figure.quaternion);silhouette.scale.copy(figure.scale);
    figure.parent.add(silhouette);distant.attach(silhouette);detail.attach(figure);
    templeMesh(silhouette,base,bronze).scale.z=.82;
    for(const [material,x,y,z,w,h,d] of [
      [robe,0,1.61,.14,.96,.29,.63],[robe,0,2.22,0,.46,.65,.32],
      [robe,-.39,2,.10,.18,.56,.23],[robe,.39,2,.10,.18,.56,.23],
      [bronze,0,1.85,.43,.34,.09,.16],[bronze,0,3.16,.01,.29,.38,.28],[curls,0,3.53,-.018,.25,.21,.25]
    ])templeMesh(silhouette,sphere,material,x,y,z).scale.set(w,h,d);
    if(figure.name!=='Tượng Phật nhỏ')templeMesh(silhouette,halo,bronze,0,3.37,-.61);
    if(figure.name==='Tượng Địa Tạng cầm tích trượng')rod(silhouette,bronze,[-.69,1.36,.36],[-.69,4.39,.36],.035);
  }
  return {detail,distant};
}

// Khởi tạo vật liệu và mặt lát sân, với biến thiên màu theo từng viên gạch.
export function buildTempleArchitecture(root,world){
  const materials={soil:mat('#36583d'),brick:mat('#ffffff'),mortar:mat('#544037'),stone:mat('#817b70',.92),
    plaster:mat('#bea276'),warm:mat('#d4b98f'),wood:mat('#69372b'),dark:mat('#34221d'),
    red:mat('#8f372a'),gold:mat('#ba9451',.58,.42),bronze:mat('#8a5d37',.49,.72),
    verdigris:mat('#34534a',.72,.32),roof:mat('#ffffff'),tileBed:mat('#583b33'),floor:mat('#c4beb4'),
    carpet:mat('#813732',.98),leaf:mat('#ffffff',.94),silk:mat('#9c3336',.87),
    glow:new T.MeshStandardMaterial({color:'#db2b24',emissive:'#f1a057',emissiveIntensity:0,roughness:.78}),
    flame:new T.MeshBasicMaterial({color:'#ffc782',toneMapped:false})};
  const {soil,brick,stone,mortar,wood,red,warm,plaster,gold,dark,bronze,roof,tileBed,floor,carpet,verdigris,leaf,silk,glow,flame}=materials;
  const grain=templeCanvas(192,256,(ctx,w,h)=>{
    ctx.fillStyle='#ae7462';ctx.fillRect(0,0,w,h);
    for(let i=0;i<145;i++){
      const x=templeNoise(i)*w,shift=(templeNoise(i+227)-.5)*18;
      ctx.strokeStyle=i%3?'rgba(78,35,28,.19)':'rgba(240,191,144,.15)';ctx.lineWidth=.8+templeNoise(i+18)*1.6;
      ctx.beginPath();ctx.moveTo(x,0);ctx.bezierCurveTo(x+shift,h*.23,x-shift,h*.59,x+shift*.3,h);ctx.stroke();
    }
  });
  wood.map=grain;dark.map=grain;
  const stoneMap=templeCanvas(128,128,(ctx,w,h)=>{
    ctx.fillStyle='#d4c8b5';ctx.fillRect(0,0,w,h);
    for(let i=0;i<2500;i++){
      ctx.fillStyle=i%2?'rgba(87,75,65,.10)':'rgba(255,249,229,.18)';
      const s=.55+templeNoise(i+44)*1.4;ctx.fillRect(templeNoise(i)*w,templeNoise(i+90)*h,s,s);
    }
  });
  stoneMap.wrapS=stoneMap.wrapT=T.RepeatWrapping;stone.map=stoneMap;floor.map=stoneMap;
  soil.map=templeCanvas(192,192,(ctx,w,h)=>{
    ctx.fillStyle='#899366';ctx.fillRect(0,0,w,h);
    for(let i=0;i<3900;i++){
      ctx.fillStyle=['#65794f','#9ca271','#7c8c56','#aab47f','#829061'][i%5];
      ctx.fillRect(templeNoise(i+23)*w,templeNoise(i+73)*h,.5+templeNoise(i+17)*2.2,.7+templeNoise(i+133)*2.6);
    }
  });
  soil.map.wrapS=soil.map.wrapT=T.RepeatWrapping;soil.map.repeat.set(.26,.26);
  const p=TEMPLE_POND;
  const terrain=new T.Shape(),{minX,maxX,minZ,maxZ}=TEMPLE_BOUNDS;
  terrain.moveTo(minX-4,minZ-5);terrain.lineTo(maxX+4,minZ-5);terrain.lineTo(maxX+4,maxZ+5);terrain.lineTo(minX-4,maxZ+5);terrain.closePath();
  const hole=new T.Path();hole.absarc(p.x,-p.z,p.radius-.15,0,2*pi,true);terrain.holes.push(hole);
  const ground=templeMesh(root,new T.ShapeGeometry(terrain,48),soil,0,0,0);
  ground.rotation.x=-pi/2;ground.userData.walkSurface=true;
  buildTemplePaving(root,{mesh:templeMesh,canvas:templeCanvas,noise:templeNoise});
  buildTemplePerimeter(root,{box,mesh:templeMesh,canvas:templeCanvas,batch:templeBatch,materials,cameraObstacles:world.cameraObstacles});
  const courtStone=mat('#ffffff');courtStone.map=stoneMap;
  const {tile:tileWidth}=TEMPLE_COURT_CUSHION;
  const courtBed=mat('#87614e',.94);courtBed.map=stoneMap;
  for(const c of TEMPLE_COURTS){
    const middle=TEMPLE_COURT_AISLE.center*c.side,half=TEMPLE_COURT_AISLE.width/2;
    for(const [minZ,maxZ] of [[c.minZ,middle-half],[middle+half,c.maxZ]]){
      box(root,courtBed,(c.minX+c.maxX)/2,.007,(minZ+maxZ)/2,c.maxX-c.minX,.014,maxZ-minZ,true);
    }
  }
  const court=TEMPLE_OUTDOOR_PADS.map(({x,z},i)=>({x,y:.003,z,sx:tileWidth-.020,sy:.038,sz:tileWidth-.020,
    color:terracotta[Math.floor(templeNoise(i+331)*terracotta.length)]}));
  templeBatch(root,quad,courtStone,court).userData.walkSurface=true;

  // Vì kèo, đầu đao và ngói xếp chồng theo đường cong của từng mái.
  const tileShape=new T.BufferGeometry();
  const tilePositions=[],tileIndices=[];
  for(const x of [-.5,.5])for(let i=0;i<=6;i++){
    const t=i/6;tilePositions.push(x,Math.sin(t*pi)*.16-.045,t-.5);
  }
  for(let i=0;i<6;i++)tileIndices.push(i,i+1,i+7,i+1,i+8,i+7);
  tileShape.setAttribute('position',new T.Float32BufferAttribute(tilePositions,3));tileShape.setIndex(tileIndices);tileShape.computeVertexNormals();
  roof.side=T.DoubleSide;tileBed.side=T.DoubleSide;
  const roofSections=[];
  const distantRoof=mat('#ad7259',.84);distantRoof.side=T.DoubleSide;
  distantRoof.map=templeCanvas(128,128,(ctx,w,h)=>{
    ctx.fillStyle='#c39578';ctx.fillRect(0,0,w,h);
    for(let row=0;row<4;row++)for(let col=-1;col<4;col++){
      const x=(col+(row%2)*.5)*32,y=row*32;
      const shadow=ctx.createLinearGradient(x,y,x+32,y);
      shadow.addColorStop(0,'#8a5846');shadow.addColorStop(.32,'#d4a280');shadow.addColorStop(.82,'#aa6c56');shadow.addColorStop(1,'#976453');
      ctx.fillStyle=shadow;ctx.fillRect(x,y,32,30.3);ctx.fillStyle='#86574b';ctx.fillRect(x,y+29,32,1.9);
    }
  });
  distantRoof.map.wrapS=distantRoof.map.wrapT=T.RepeatWrapping;
  const roofTileColors=['#874534','#a05a41','#a76747','#9d543c','#754335'];
  const darkRedTiles=['#682d24','#793725','#813d2a','#743226','#5f2d26'];
  const redTileBed=tileBed.clone();redTileBed.color.set('#482720');
  const distantRedRoof=distantRoof.clone();distantRedRoof.color.set('#854533');
  function roofSection(cx,cz,depth,width,base,rise,flare=0,tier,rotate=false,darkRed=false){
    const first=root.children.length;
    const xHalf=depth/2,zHalf=width/2;
    const height=(u,v)=>roofHeight(base,rise,u,v,flare);
    const palette=darkRed?darkRedTiles:roofTileColors;
    const bedding=darkRed?redTileBed:tileBed;
    const tiles=[],shells=[];
    for(const side of [-1,1]){
      const positions=[],indices=[],uvs=[],n=22,m=24;
      for(let a=0;a<=n;a++)for(let b=0;b<=m;b++){
        const u=a/n,v=2*b/m-1;
        positions.push(cx+side*u*xHalf,height(u,v),cz+v*zHalf);
        uvs.push(b/m*width/2.4,a/n*xHalf/2.85);
        if(a<n&&b<m){const k=a*(m+1)+b;indices.push(k,k+1,k+m+1,k+1,k+m+2,k+m+1);}
      }
      const slab=new T.BufferGeometry();slab.setAttribute('position',new T.Float32BufferAttribute(positions,3));
      slab.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));slab.setIndex(indices);slab.computeVertexNormals();
      const under=templeMesh(root,slab,bedding);under.castShadow=true;world.cameraObstacles.push(under);
      if(tier)under.name=tier;
      shells.push(under);
      const wide=width>35,rows=Math.ceil(xHalf/(wide?.74:.51)),columns=Math.ceil(width/(wide?.57:.43));
      for(let a=0;a<rows;a++)for(let b=0;b<columns;b++){
        const u=(a+.5)/rows,v=2*(b+.5)/columns-1;
        const slope=(height(Math.min(1,u+.01),v)-height(Math.max(0,u-.01),v))/(.02*xHalf)*side;
        tiles.push({x:cx+side*u*xHalf,y:height(u,v)+.112,z:cz+zHalf*v,rz:Math.atan(slope),
          sx:xHalf/rows*.994*Math.sqrt(1+slope*slope),sy:.41,sz:width/columns*.994,
          color:palette[Math.floor(templeNoise(b+a*173)*palette.length)]});
      }
      for(const z of [cz-zHalf,cz+zHalf]){
        const curve=new T.CatmullRomCurve3(Array.from({length:12},(_,i)=>new T.Vector3(cx+side*i*xHalf/11,height(i/11,1)+.085,z)));
        templeMesh(root,new T.TubeGeometry(curve,22,.099,6),gold);
      }
      if(flare){
        const edge=i=>[cx+side*(xHalf-.05),height(1,i/12)-.12,cz+i/12*zHalf];
        for(let i=-12;i<12;i++)rod(root,wood,edge(i),edge(i+1),.142);
        for(const sign of [-1,1]){
          const x=cx+side*xHalf,z=cz+sign*zHalf,y=height(1,1);
          const hook=new T.CatmullRomCurve3([
            [0,-.07,0],[.17,.12,.34],[.34,.55,.79],[.31,1.04,1.12],[.12,1.18,1.15],[-.01,1.03,1.08]
          ].map(([dx,dy,dz])=>new T.Vector3(x+side*dx,y+dy,z+sign*dz)));
          templeMesh(root,new T.TubeGeometry(hook,22,.112,8),gold);
        }
      }else box(root,wood,cx+side*xHalf,base+.06,cz,.22,.28,width);
      for(let b=1;b<columns;b+=3){
        const v=2*b/columns-1;
        box(root,dark,cx+side*(xHalf-.32),height(1,v)-.27,cz+v*zHalf,.88,.24,.19);
      }
    }
    const detail=templeBatch(root,tileShape,roof,tiles);detail.receiveShadow=true;
    roofSections.push({detail,shells,cx,cz,xHalf,zHalf,bedding,distant:darkRed?distantRedRoof:distantRoof});
    const ridge=new T.CatmullRomCurve3(Array.from({length:15},(_,i)=>new T.Vector3(cx,height(0,2*i/14-1)+.17,cz+(2*i/14-1)*zHalf)));
    templeMesh(root,new T.TubeGeometry(ridge,34,.14,8),red);
    for(const sign of [-1,1]){
      const z=cz+sign*zHalf,y=height(0,1)+.15;
      const curve=new T.CatmullRomCurve3([new T.Vector3(cx,y,z-sign*.46),new T.Vector3(cx,y+.27,z),
        new T.Vector3(cx,y+.70,z+sign*.38),new T.Vector3(cx,y+.62,z+sign*.71)]);
      templeMesh(root,new T.TubeGeometry(curve,16,.11,7),gold);
      for(let i=0;i<5;i++){
        const leaf=templeMesh(root,sphere,gold,cx,y+.17+i*.10,z-sign*(.1+i*.07));
        leaf.scale.set(.07,.17,.23);leaf.rotation.x=sign*i*.20;
      }
    }
    if(rotate){
      const group=new T.Group();
      for(const part of root.children.slice(first))group.add(part);
      group.rotation.y=-pi/2;
      group.scale.z=-1;
      root.add(group);
      const section=roofSections.at(-1);
      Object.assign(section,{cx:cz,cz:cx,xHalf:zHalf,zHalf:xHalf});
    }
  }
  function column(x,z,y,h,r,round=true,shaft=wood,footing){
    const base=footing?box(root,stone,x,y+footing.height/2,z,footing.size,footing.height,footing.size):
      templeMesh(root,lathe([[0,0],[r*1.5,0],[r*1.5,.12],[r*1.2,.22],[r*1.12,.32],[0,.32]],round?20:4),stone,x,y,z);
    if(footing){base.name='temple-gate-footing';world.cameraObstacles.push(base);}
    base.receiveShadow=true;
    const p=templeMesh(root,cylinder(r*.91,r,h,round?22:4),shaft,x,y+(footing?.height??.30)+h/2,z);p.castShadow=true;world.cameraObstacles.push(p);
    const band=templeMesh(root,cylinder(r*1.13,r*1.13,.12,round?20:4),gold,x,y+h+.19,z);band.castShadow=true;
    box(root,dark,x,y+h+.44,z,r*3.05,.25,r*2.48);
    box(root,red,x,y+h+.62,z,r*3.9,.16,r*3.15);
    return p;
  }
  function pavilionStructure(site){
    const {id,x,z,floor:y,halfX,halfZ,steps,stairHalf,stairDepth}=site;
    const base=box(root,stone,x,y/2,z,halfX*2,y,halfZ*2);
    base.name=`temple-pavilion-${id}-platform`;base.userData.walkSurface=true;
    box(root,stone,x,y-.13,z,halfX*2.02,.12,halfZ*2.02);
    const tread=stairDepth/steps;
    for(let i=1;i<=steps;i++){
      const height=y*i/steps;
      const step=box(root,stone,x+halfX+stairDepth-(i-.5)*tread,height/2,z,tread+.012,height,2*stairHalf);
      step.name=`temple-pavilion-${id}-step-${i}`;step.userData.walkSurface=true;
    }
    function railing(axis,cx,cz,length,floor,height){
      const across=axis==='z';
      for(const dy of [.13,height])box(root,wood,cx,floor+dy,cz,across?.19:length,.13,across?length:.19);
      const count=Math.ceil(length/.66);
      for(let i=0;i<=count;i++){
        const d=(i/count-.5)*length,w=i===0||i===count?.20:.105;
        box(root,wood,cx+(across?0:d),floor+height/2,cz+(across?d:0),w,height,w);
      }
    }
    for(const rail of templePavilionRails(site))railing(rail.axis,rail.x,rail.z,rail.length,y,.94);
    for(const side of [-1,1])railing('z',x+halfX,z+side*(halfZ+stairHalf)/2,halfZ-stairHalf,y,.94);

    const lower=y+TEMPLE_PAVILION_ROOF.eave,upper=lower+1.75,upperRoof=upper+2.48;
    const postX=halfX-.49,postZ=halfZ-.49;
    for(const a of [-1,1])for(const b of [-1,1])column(x+a*postX,z+b*postZ,y,lower-y-.80,.34,true,red);
    for(const side of [-1,1]){
      box(root,wood,x,lower-.19,z+side*postZ,2*postX+.56,.30,.44);
      box(root,wood,x+side*postX,lower-.19,z,.44,.30,2*postZ+.56);
      rod(root,wood,[x+side*postX,lower-.18,z],[x,upper-.17,z],.17);
    }
    box(root,wood,x,lower-.18,z,.45,.32,2*postZ+.51);
    box(root,wood,x,upper-.17,z,.49,.34,2*postZ+.34);
    const [lowerPlan,upperPlan]=templePavilionRoofs(site);
    roofSection(x,z,lowerPlan.depth,lowerPlan.width,lower,lowerPlan.rise,lowerPlan.flare,`temple-pavilion-${id}-lower-roof`,false,true);

    const deckX=halfX*.56,deckZ=halfZ*.64;
    const deck=box(root,wood,x,upper-.04,z,2*deckX+.43,.34,2*deckZ+.43);
    for(const side of [-1,1])box(root,wood,x,upper-.25,z+side*deckZ,2*deckX+.43,.23,.30);
    deck.name=`temple-pavilion-${id}-upper-deck`;world.cameraObstacles.push(deck);
    for(const a of [-1,1])for(const b of [-1,1])column(x+a*deckX,z+b*deckZ,upper+.13,upperRoof-upper-.93,.23,true,red);
    for(const side of [-1,1]){
      railing('x',x,z+side*deckZ,2*deckX,upper+.13,.80);
      railing('z',x+side*deckX,z,2*deckZ,upper+.13,.80);
      box(root,wood,x,upperRoof-.19,z+side*deckZ,2*deckX+.36,.27,.36);
      box(root,wood,x+side*deckX,upperRoof-.19,z,.36,.27,2*deckZ+.36);
    }
    roofSection(x,z,upperPlan.depth,upperPlan.width,upperRoof,upperPlan.rise,upperPlan.flare,`temple-pavilion-${id}-upper-roof`,false,true);
  }
  const rampStone=mat('#a2adb5',.94);rampStone.map=stoneMap;
  const galleryStone=mat('#59636e',.88);
  galleryStone.map=templeCanvas(256,256,(ctx,w,h)=>{
    ctx.fillStyle='#eceff2';ctx.fillRect(0,0,w,h);
    for(let i=0;i<420;i++){
      const x=templeNoise(i+301)*w,y=templeNoise(i+712)*h,r=3+templeNoise(i+1089)*10;
      const patch=ctx.createRadialGradient(x,y,0,x,y,r);
      patch.addColorStop(0,i%3?'rgba(48,54,61,.045)':'rgba(255,255,255,.20)');
      patch.addColorStop(1,'rgba(255,255,255,0)');
      ctx.fillStyle=patch;ctx.fillRect(x-r,y-r,2*r,2*r);
    }
    for(let i=0;i<2100;i++){
      ctx.fillStyle=i%2?'rgba(30,36,41,.12)':'rgba(255,255,255,.28)';
      ctx.fillRect(templeNoise(i)*w,templeNoise(i+550)*h,1.1,1.1);
    }
  });
  galleryStone.map.wrapS=galleryStone.map.wrapT=T.RepeatWrapping;
  galleryStone.map.repeat.set(8,TEMPLE_GALLERIES[0].width/3.58);
  for(const gallery of TEMPLE_GALLERIES){
    const {x,z,floor:y,depth,width,side}=gallery,plan=templeGalleryRoof(gallery),upper=plan.base;
    const rowOffset=width/2-.30;
    const slab=box(root,galleryStone,x,y/2,z,depth,y,width,true);slab.name='temple-gallery-floor';
    for(const link of TEMPLE_GALLERY_LINKS.filter(p=>Math.sign(p.to)===side)){
      const shape=new T.Shape();
      shape.moveTo(0,0);shape.lineTo(.55,0);shape.lineTo(.55,y);shape.lineTo(0,.017);shape.closePath();
      const geo=new T.ExtrudeGeometry(shape,{depth:link.halfWidth*2,bevelEnabled:false});
      geo.translate(0,0,-link.halfWidth);geo.rotateY(-side*pi/2);
      const slope=templeMesh(root,geo,rampStone,link.center,0,link.to-side*.55);
      slope.name='temple-gallery-entry-ramp';slope.userData.walkSurface=true;
    }
    for(const p of templeGalleryColumns(gallery)){
      column(p.x,p.z,y,upper-y-.74,.192,true,wood).name='temple-gallery-column';
      const brace=gallery.side*Math.sign(p.z-z);
      rod(root,wood,[p.x,upper-.98,p.z],[p.x,upper-.22,p.z-.49*brace],.088);
    }
    for(const side of [-1,1]){
      box(root,wood,x,upper-.24,z+side*rowOffset,depth+.24,.32,.30);
      box(root,red,x,upper-.03,z+side*(rowOffset-.01),depth+.51,.17,.38);
    }
    for(const p of templeGalleryColumns(gallery).filter(p=>p.z>z)){
      box(root,wood,p.x,upper-.11,z,.27,.30,width+.30);
      rod(root,wood,[p.x,upper-.09,z-rowOffset-.12],[p.x,upper+1.23,z],.105);
      rod(root,wood,[p.x,upper-.09,z+rowOffset+.12],[p.x,upper+1.23,z],.105);
    }
    roofSection(z,x,plan.width,plan.depth,upper,plan.rise,plan.flare,'temple-gallery-roof',true);
  }

  function flowerMedallion(x,y,z,r){
    const ring=templeMesh(root,new T.TorusGeometry(r,.037,8,28),gold,x,y,z);ring.rotation.y=pi/2;
    for(let i=0;i<8;i++){
      const a=i*pi/4,p=templeMesh(root,sphere,gold,x+.019,y+Math.cos(a)*r*.49,z+Math.sin(a)*r*.49);
      p.scale.set(.038,r*.32,r*.15);p.rotation.x=a;
    }
  }
  const gate=TEMPLE_GATE_X,lift=TEMPLE_GATE_LIFT;
  for(const z of TEMPLE_GATE_COLUMNS){
    const tall=Math.abs(z)<4;
    const height=TEMPLE_GATE_COLUMN_HEIGHTS[tall?'inner':'outer']+lift;
    column(gate,z,0,height,.61,false,wood,TEMPLE_GATE_FOOTING).name='temple-gate-column';
    box(root,plaster,gate,2.75+lift/2,z,1.16,4.80+lift,1.14);
    for(const s of [-1,1]){
      box(root,warm,gate+s*.599,2.75+lift/2,z,.038,3.92+lift,.72);
      box(root,red,gate+s*.625,2.75+lift/2,z,.024,3.62+lift,.52);
    }
    flowerMedallion(gate+.650,4.45+lift,z,.25);
  }
  function gateRoof(plan,z,name,beamY,beamHalf,posts){
    const {depth,width,base,rise}=plan;
    for(const side of [-1,1])for(const post of posts){
      const x=gate+side*beamHalf,postZ=z+post;
      const top=roofHeight(base,rise,beamHalf/(depth/2),post/(width/2));
      box(root,dark,x,(top+beamY)/2,postZ,.24,top-beamY+.08,.28);
    }
    roofSection(gate,z,depth,width,base,rise,0,`temple-gate-${name}-roof`,false,true);
  }
  for(const sign of [-1,1]){
    box(root,wood,gate,5.39+lift,sign*6.02,1.94,.91,5.68);
    gateRoof(TEMPLE_GATE_ROOFS.side,sign*6.75,'side',5.845+lift,.73,[-1.63,1.63]);
    box(root,wood,gate,10.51+lift,sign*3.03,2.71,2.77,1.06);
    for(let i=0;i<5;i++)for(const face of [-1,1])box(root,gold,gate+face*1.07,10.55+lift,sign*(1.48+i*.28),.13,2.08,.106);
    for(const x of [-1.18,1.18])box(root,dark,gate+x,10.55+lift,sign*3.53,.23,2.83,.29);
  }
  const gateCrossbeamY=7.32+lift;
  box(root,dark,gate,gateCrossbeamY,0,2.72,.56,8.60);
  gateRoof(TEMPLE_GATE_ROOFS.lower,0,'lower',7.60+lift,1.06,[-3.55,3.55]);
  box(root,wood,gate,9.46+lift,0,2.51,.50,7.60);
  box(root,wood,gate,11.79+lift,0,2.68,.50,7.80);
  templeMesh(root,lathe([[.23,0],[.49,.12],[.40,.23],[.32,.48],[.26,.80],[.15,.95],[0,.98]],24),bronze,gate,9.89+lift,0);
  rod(root,gold,[gate,10.83+lift,0],[gate,11.54+lift,0],.088);
  gateRoof(TEMPLE_GATE_ROOFS.upper,0,'upper',12.04+lift,1.04,[-3.53,3.53]);
  const sign=templeCanvas(960,224,(c,w,h)=>{
    c.fillStyle='#392119';c.fillRect(0,0,w,h);c.strokeStyle='#cc9d59';c.lineWidth=12;c.strokeRect(14,14,w-28,h-28);
    c.lineWidth=2;c.strokeRect(28,29,w-56,h-58);c.fillStyle='#f2d8a0';c.textAlign='center';c.textBaseline='middle';
    c.font='bold 94px Georgia, serif';c.fillText('CHÙA AN LẠC',w/2,h*.52,w-84);
  });
  const gateSignY=gateCrossbeamY+.64;
  const gateSigns=[-1,1].map(s=>{
    for(const z of [-2.64,2.64])box(root,dark,gate+s*1.40,gateCrossbeamY+.16,z,.20,.18,.24);
    box(root,red,gate+s*1.46,gateSignY,0,.19,1.29,6.57);
    const face=panel(root,sign,gate+s*1.56,gateSignY,0,6.38,1.15,s*pi/2);
    face.name='temple-gate-sign';return face;
  });

  // Chính điện có bốn dãy cột chịu lực chạy dọc các gian.
  const hall=TEMPLE_HALL,b=hall.beamHeight,centerX=(hall.front+hall.back)/2,depth=hall.front-hall.back,span=hall.halfWidth*2;
  const platform=box(root,floor,centerX,(TEMPLE_FLOOR-.02)/2,0,depth,TEMPLE_FLOOR-.02,span,true);
  world.cameraObstacles.push(platform);
  for(let step=0;step<3;step++){
    const front=hall.front+TEMPLE_STAIR_DEPTH*(1-step/3),back=front-TEMPLE_STAIR_DEPTH/3,top=(step+1)*TEMPLE_FLOOR/3;
    box(root,stone,(front+back)/2,top/2,0,front-back,top,TEMPLE_STAIR_WIDTH,true);
  }
  const upper=hall.front,rows=Math.ceil(depth/1.68),columns=Math.ceil(span/1.69),slabs=[];
  for(let i=0;i<rows;i++)for(let j=0;j<columns;j++){
    const a=depth/rows,d=span/columns;
    slabs.push({x:upper-(i+.5)*a,y:TEMPLE_FLOOR-.006,z:-hall.halfWidth+(j+.5)*d,
      sx:a-.025,sy:.012,sz:d-.022,color:['#d8d6cd','#c9c6b9','#e0dace'][Math.floor(templeNoise(i*71+j+21)*3)]});
  }
  templeBatch(root,quad,brick,slabs).userData.walkSurface=true;
  const railMaterial=mat('#d1ccbd',.84);railMaterial.map=stoneMap;
  for(const rail of TEMPLE_RAILS){
    const cage=box(root,railMaterial,rail.x,TEMPLE_FLOOR+.095,rail.z,.42,.19,rail.length+.12);world.cameraObstacles.push(cage);
    const cap=box(root,railMaterial,rail.x,TEMPLE_FLOOR+.78,rail.z,.39,.14,rail.length+.12);world.cameraObstacles.push(cap);
    const count=Math.ceil(rail.length/2.18),stride=rail.length/count,posts=[],insets=[];
    for(let i=0;i<=count;i++){
      const z=rail.z-rail.length/2+i*stride;
      posts.push({x:rail.x,y:TEMPLE_FLOOR+.47,z,sx:.43,sy:.94,sz:.39});
      posts.push({x:rail.x,y:TEMPLE_FLOOR+.95,z,sx:.55,sy:.11,sz:.52});
      if(i<count){
        insets.push({x:rail.x,y:TEMPLE_FLOOR+.45,z:z+stride/2,sx:.23,sy:.47,sz:stride-.52});
        for(const offset of [-.36,0,.36])insets.push({x:rail.x+.13,y:TEMPLE_FLOOR+.48,z:z+stride/2+offset,sx:.15,sy:.14,sz:.15,rx:pi/4});
      }
    }
    templeBatch(root,quad,railMaterial,posts);templeBatch(root,quad,stone,insets);
  }
  const verandaX=TEMPLE_COLUMNS.find(p=>p.veranda).x;
  const carpetBack=TEMPLE_FISH.x+2.25,carpetCenter=(carpetBack+upper)/2;
  box(root,carpet,carpetCenter,TEMPLE_FLOOR+.012,0,upper-carpetBack,.018,4.24,true);
  for(const z of [-2.09,2.09])box(root,gold,carpetCenter,TEMPLE_FLOOR+.023,z,upper-carpetBack,.008,.043,true);
  const columnRed=mat('#663d2d',.64,.03);columnRed.map=grain;
  for(const {x,z,r,veranda} of TEMPLE_COLUMNS){
    const base=TEMPLE_FLOOR;
    const shaft=column(x,z,base,b-.90-base,r*.85,true,columnRed);
    shaft.name=veranda?'temple-veranda-column':'temple-hall-column';
    const band=templeMesh(root,cylinder(r*.91,r*.92,.105,20),gold,x,base+.39,z);
    band.castShadow=false;
  }
  const ceilingArt=templeCanvas(256,256,(c,w,h)=>{
    c.fillStyle='#583329';c.fillRect(0,0,w,h);c.strokeStyle='#bb9160';c.lineWidth=3;c.strokeRect(9,9,w-18,h-18);
    for(let i=0;i<12;i++){
      c.save();c.translate(w/2,h/2);c.rotate(2*pi*i/12);c.fillStyle=i%2?'#c78562':'#ad5a4c';
      c.beginPath();c.moveTo(0,7);c.quadraticCurveTo(-20,-34,0,-70);c.quadraticCurveTo(20,-34,0,7);c.fill();c.restore();
    }
    c.fillStyle='#dab181';c.beginPath();c.arc(w/2,h/2,13,0,2*pi);c.fill();
  });
  const panelMat=new T.MeshStandardMaterial({map:ceilingArt,roughness:.81,side:T.DoubleSide});
  const ceilingTiles=[];
  for(let i=0;i<TEMPLE_HALL_BAYS.length-1;i++){
    const x=(TEMPLE_HALL_BAYS[i]+TEMPLE_HALL_BAYS[i+1])/2;
    for(const z of [-.75,-.25,.25,.75].map(f=>f*hall.halfWidth))ceilingTiles.push({x,y:b+.61,z,rx:pi/2,sx:TEMPLE_HALL_BAYS[i+1]-TEMPLE_HALL_BAYS[i]-.25,sy:span/4-.36,sz:1});
  }
  templeBatch(root,new T.PlaneGeometry(1,1),panelMat,ceilingTiles);
  for(const x of [...TEMPLE_HALL_BAYS,verandaX]){
    box(root,dark,x,b-.25,0,.53,.46,span-.55);
    box(root,wood,x,b+.18,0,.77,.32,span-.40);
    for(const s of [-1,1]){
      rod(root,wood,[x,b+.2,s*(hall.halfWidth-1)],[x,b+2.2,s*hall.halfWidth*.5],.19);
      rod(root,wood,[x,b+2.2,s*hall.halfWidth*.5],[x,b+3.2,0],.22);
    }
  }
  for(const z of [...TEMPLE_COLUMN_LINES,-hall.halfWidth+.38,0,hall.halfWidth-.38])box(root,wood,centerX,b+.37,z,depth-.48,.44,.46);
  for(const s of [-1,1])box(root,wood,(hall.front+TEMPLE_HALL_SIDE_END)/2,b+.32,s*(hall.halfWidth-.18),
    hall.front-TEMPLE_HALL_SIDE_END+.12,.35,.49);
  const tiers=TEMPLE_HALL_ROOFS;
  for(const [i,tier] of tiers.entries())roofSection(centerX,0,tier.depth,tier.width,tier.base,tier.rise,tier.flare,'temple-hall-roof-'+i,false,true);
  const crown=tiers.at(-1),crownY=crown.base+crown.rise+1.40;
  rod(root,wood,[centerX,crownY-1.20,0],[centerX,crownY+.91,0],.15);
  const wheel=templeMesh(root,new T.TorusGeometry(.80,.105,8,30),gold,centerX,crownY+.81,0);
  wheel.rotation.y=pi/2;
  for(let i=0;i<12;i++){
    const angle=i*pi/6;
    rod(root,gold,[centerX,crownY+.81+Math.cos(angle)*.34,Math.sin(angle)*.34],
      [centerX,crownY+.81+Math.cos(angle)*.96,Math.sin(angle)*.96],.052);
  }
  for(const side of [-1,1]){
    const runner=new T.CatmullRomCurve3([[.98,.50],[2.05,.94],[3.14,.15],[4.35,.68],[5.43,.27],[5.95,.82]]
      .map(([z,y])=>new T.Vector3(centerX,crownY+y,side*z)));
    templeMesh(root,new T.TubeGeometry(runner,28,.14,7),columnRed);
    for(const z of [1.16,3.18,5.4])rod(root,wood,[centerX,crownY-1.18,side*z],[centerX,crownY+.29,side*z],.095);
  }
  for(let i=1;i<tiers.length;i++){
    const lower=tiers[i-1],upper=tiers[i];
    const x=upper.depth*.34,z=upper.width*.42;
    const sill=roofHeight(lower.base,lower.rise,x/(lower.depth/2),z/(lower.width/2),lower.flare)-.22;
    const beam=roofHeight(upper.base,upper.rise,x/(upper.depth/2),z/(upper.width/2),upper.flare)-.13;
    for(const direction of [-1,1]){
      box(root,wood,centerX+direction*x,beam,0,.46,.30,z*2+.40);
      box(root,wood,centerX,beam,direction*z,x*2+.40,.30,.46);
      for(const dy of [-.16,.16])box(root,dark,centerX+direction*x,sill+dy,0,.31,.20,z*2+.38);
      for(let k=-7;k<=7;k++){
        const postZ=k*z/7;
        const bottom=roofHeight(lower.base,lower.rise,x/(lower.depth/2),Math.abs(postZ)/(lower.width/2),lower.flare)-.19;
        if(beam>bottom)box(root,wood,centerX+direction*x,(bottom+beam)/2,postZ,.31,beam-bottom,.12);
      }
      for(const px of [-x,0,x]){
        const bottom=roofHeight(lower.base,lower.rise,Math.abs(px)/(lower.depth/2),z/(lower.width/2),lower.flare)-.25;
        const top=roofHeight(upper.base,upper.rise,Math.abs(px)/(upper.depth/2),z/(upper.width/2),upper.flare)-.16;
        if(top>bottom)box(root,wood,centerX+px,(bottom+top)/2,direction*z,.46,top-bottom,.40);
      }
    }
  }
  for(const section of roofSections.slice(-3))section.hallRoof=true;
  // One capped U-shaped shell. Adjacent side and rear faces share their corner posts.
  const lowerRoof=tiers[0],wallThickness=.38;
  const innerZ=hall.halfWidth-wallThickness/2,outerZ=hall.halfWidth+wallThickness/2;
  const inside=[[TEMPLE_HALL_SIDE_END,-innerZ],[hall.back+.19,-innerZ],[hall.back+.19,innerZ],[TEMPLE_HALL_SIDE_END,innerZ]];
  const outside=[[TEMPLE_HALL_SIDE_END,-outerZ],[hall.back-.19,-outerZ],[hall.back-.19,outerZ],[TEMPLE_HALL_SIDE_END,outerZ]];
  const skirtingInset=.095;
  const skirtingInside=[[TEMPLE_HALL_SIDE_END,-innerZ+skirtingInset],[hall.back+.19+skirtingInset,-innerZ+skirtingInset],
    [hall.back+.19+skirtingInset,innerZ-skirtingInset],[TEMPLE_HALL_SIDE_END,innerZ-skirtingInset]];
  const skirtingOutside=[[TEMPLE_HALL_SIDE_END,-outerZ-skirtingInset],[hall.back-.19-skirtingInset,-outerZ-skirtingInset],
    [hall.back-.19-skirtingInset,outerZ+skirtingInset],[TEMPLE_HALL_SIDE_END,outerZ+skirtingInset]];
  function shell(topAt,bottomAt,material,label,baseLayer=false){
    const interior=baseLayer?skirtingInside:inside,exterior=baseLayer?skirtingOutside:outside;
    const positions=[],uv=[],indices=[];
    function face(corners){
      const base=positions.length/3;
      for(const [x,y,z] of corners){positions.push(x,y,z);uv.push((x+z)*.47,y*.48);}
      indices.push(base,base+1,base+2,base,base+2,base+3);
    }
    const sample=(loop,i,t)=>loop[i].map((c,k)=>c+(loop[i+1][k]-c)*t);
    const top=p=>[p[0],topAt(p),p[1]],bottom=p=>[p[0],bottomAt(p),p[1]];
    for(let i=0;i<3;i++)for(let j=0;j<48;j++){
      const a=sample(interior,i,j/48),b=sample(interior,i,(j+1)/48);
      const c=sample(exterior,i,j/48),d=sample(exterior,i,(j+1)/48);
      face([bottom(a),top(a),top(b),bottom(b)]);
      face([bottom(d),top(d),top(c),bottom(c)]);
      if(baseLayer){
        face([top(a),top(sample(inside,i,j/48)),top(sample(inside,i,(j+1)/48)),top(b)]);
        face([top(sample(outside,i,j/48)),top(c),top(d),top(sample(outside,i,(j+1)/48))]);
      }else face([top(a),top(c),top(d),top(b)]);
    }
    face([bottom(interior[0]),bottom(exterior[0]),top(exterior[0]),top(interior[0])]);
    face([bottom(exterior[3]),bottom(interior[3]),top(interior[3]),top(exterior[3])]);
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geometry.setIndex(indices);geometry.computeVertexNormals();
    const wall=templeMesh(root,geometry,material);wall.name=label;wall.castShadow=true;world.cameraObstacles.push(wall);
  }
  const wallMat=plaster.clone(),skirting=stone.clone();wallMat.side=skirting.side=T.DoubleSide;
  shell(()=>.95,()=>0,skirting,'temple-hall-wall-base',true);
  shell(([x,z])=>roofHeight(lowerRoof.base,lowerRoof.rise,Math.abs(x-centerX)/(lowerRoof.depth/2),z/(lowerRoof.width/2),lowerRoof.flare)-.018,
    ()=>.95,wallMat,'temple-hall-walls');
  const altarRise=TEMPLE_FLOOR-MEDITATION_FLOOR;
  const altarRoot=new T.Group();altarRoot.position.y=altarRise;root.add(altarRoot);
  const animateAltar=addMeditationAltar(altarRoot,(x,y,z,w,h,d,material,solid)=>{
    const m=box(altarRoot,material,x,y,z,w,h,d);if(solid)world.cameraObstacles.push(m);return m;
  },0,-55.30,wood,red,gold,{...TEMPLE_ALTARS,temple:true});
  const offeringCloth=mat('#ffffff',.98);
  offeringCloth.map=templeCanvas(512,128,(ctx,w,h)=>{
    ctx.fillStyle='#683331';ctx.fillRect(0,0,w,h);
    ctx.strokeStyle='#955c47';ctx.lineWidth=1;
    for(let u=5;u<w;u+=5){ctx.beginPath();ctx.moveTo(u,0);ctx.lineTo(u,h);ctx.stroke();}
    ctx.strokeStyle='#d2a663';ctx.lineWidth=3;ctx.strokeRect(7,6,w-14,h-12);
    ctx.lineWidth=1;ctx.strokeRect(14,11,w-28,h-22);
  });
  for(const carpet of TEMPLE_OFFERING_CARPETS){
    const mesh=box(root,offeringCloth,carpet.front+carpet.depth/2,carpet.y-.004,carpet.z,carpet.depth,.008,carpet.width);
    mesh.name='temple-secondary-offering-carpet';mesh.userData.walkSurface=true;
  }
  addMeditationPaintings(root,(x,y,z,w,h,d,m)=>box(root,m,x,y,z,w,h,d),
    {wallX:hall.back+.22,centerZ:0,mainY:6.95,sideY:5.27,mainScale:1.30,sideScale:1.32,sideOffset:TEMPLE_ALTARS.secondary[0].z});
  const hallSign=templeCanvas(2048,390,(ctx,w,h)=>{
    const bg=ctx.createLinearGradient(0,0,0,h);bg.addColorStop(0,'#53261f');bg.addColorStop(.55,'#401c17');bg.addColorStop(1,'#321914');
    ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
    ctx.strokeStyle='#c29b59';ctx.lineWidth=13;ctx.strokeRect(25,25,w-50,h-50);
    ctx.strokeStyle='#76502c';ctx.lineWidth=5;ctx.strokeRect(46,46,w-92,h-92);
    const wording='CHÍNH ĐIỆN';
    ctx.font='bold 277px Georgia, serif';ctx.textAlign='center';
    const text=ctx.measureText(wording),baseline=(h+text.actualBoundingBoxAscent-text.actualBoundingBoxDescent)/2;
    const center=(w+text.actualBoundingBoxLeft-text.actualBoundingBoxRight)/2;
    ctx.lineWidth=10;ctx.lineJoin='round';ctx.strokeStyle='#321611';ctx.strokeText(wording,center,baseline);
    ctx.fillStyle='#f7dfaa';ctx.fillText(wording,center,baseline);
  });
  hallSign.anisotropy=8;
  const signY=b-.69,signWidth=6.32,signHeight=1.20;
  box(root,dark,verandaX+.24,signY,0,.19,signHeight+.14,signWidth+.18);
  const signFace=panel(root,hallSign,verandaX+.35,signY,0,signWidth,signHeight);
  signFace.name='temple-hall-sign';
  const lowest=TEMPLE_ALTARS.main.tiers[0];
  const altarFace=lowest.x+lowest.depth/2+.055,altarFaceY=TEMPLE_FLOOR+lowest.top*.51;
  flowerMedallion(altarFace,altarFaceY,0,.19);
  for(const z of [-7.3,-5.7,-4.1,-2.5,2.5,4.1,5.7,7.3])flowerMedallion(altarFace,altarFaceY,z*TEMPLE_ALTARS.main.scale,.135);
  const padGeo=lathe([[0,.006],[.51,.006],[.59,.038],[.61,.079],[.59,.117],[.51,.15],[.27,.16],[0,.16]],18);
  const seams=new T.TorusGeometry(.583,.011,4,18);seams.rotateX(pi/2);
  const cushionZones=new Map(),cushionStyles=new Map();
  for(const [i,p] of [...TEMPLE_PADS,...TEMPLE_OUTDOOR_PADS].entries()){
    const zone=[p.outdoor,Math.sign(p.z),Math.floor(p.x/10)].join('|');
    if(!cushionZones.has(zone))cushionZones.set(zone,[]);
    const y=p.outdoor?.006:TEMPLE_FLOOR+.012;
    cushionZones.get(zone).push({id:p.id,x:p.x,y,z:p.z,color:p.outdoor?'#bd864a':i%3?'#813b42':'#6b3548'});
  }
  const pickMaterial=new T.MeshBasicMaterial({visible:false});
  const cushionBatches=[...cushionZones.values()].map(poses=>{
    const collider=templeBatch(root,padGeo,pickMaterial,poses);
    collider.userData.walkSurface=true;collider.userData.templeCushionSurface=true;
    const batches=new Map();
    const x=poses.reduce((sum,pose)=>sum+pose.x,0)/poses.length,z=poses.reduce((sum,pose)=>sum+pose.z,0)/poses.length;
    return {poses,batches,signature:null,x,z};
  });
  const defaultStyle=[{geometry:padGeo,material:brick},{geometry:seams,material:gold}];
  function styleParts(id){
    if(!id)return defaultStyle;
    if(cushionStyles.has(id))return cushionStyles.get(id);
    const prototype=makeTempleCushion(templeProduct(id),{scene:true}),groups=new Map(),sources=new Set(),instance=new T.Matrix4();
    prototype.updateMatrixWorld(true);
    prototype.traverse(part=>{
      if(!part.isMesh)return;
      const {material,geometry}=part;
      sources.add(geometry);
      if(!groups.has(material))groups.set(material,[[],[]]);
      const shapes=groups.get(material)[part.userData.cushionFineDetail?1:0];
      for(let i=0;i<(part.isInstancedMesh?part.count:1);i++){
        const shape=geometry.index?geometry.toNonIndexed():geometry.clone();
        if(part.isInstancedMesh){part.getMatrixAt(i,instance);shape.applyMatrix4(instance);}
        shapes.push(shape.applyMatrix4(part.matrixWorld));
      }
      if(part.isInstancedMesh)part.dispose();
    });
    sources.forEach(geometry=>geometry.dispose());
    const parts=[...groups].flatMap(([material,buckets])=>buckets.flatMap((shapes,index)=>{
      if(!shapes.length)return [];
      const geometry=mergeGeometries(shapes);shapes.forEach(shape=>shape.dispose());
      return [{geometry,material,fine:index===1}];
    }));
    cushionStyles.set(id,parts);return parts;
  }
  let cushionSignature=null;
  function updateEquippedCushions(actions,camera){
    const local=world.local,localStyle=templeCushionSkin(local?.userData.avatarAppearance?.templeCushion);
    const occupied=templeCushionStyles({...world.meditationOccupancy,...world.temple?.standingPads},actions.values(),id=>
      (local?.userData.id===id?local:world.remote.get(id))?.userData.avatarAppearance);
    const signature=JSON.stringify([localStyle,[...occupied]]);
    const changed=signature!==cushionSignature,detailDistance=[12,19,29,40][world.templeDetailLevel??2];
    cushionSignature=signature;
    for(const zone of cushionBatches){
      const nearby=Math.hypot(camera.x-zone.x,camera.z-zone.z)<detailDistance;
      if(zone.nearby!==nearby){
        zone.nearby=nearby;
        for(const batch of zone.batches.values())for(const mesh of batch)if(mesh.userData.cushionFineDetail)mesh.visible=nearby;
      }
      if(!changed)continue;
      const styles=zone.poses.map(pose=>occupied.has(pose.id)?occupied.get(pose.id):localStyle);
      const key=styles.join('|');if(key===zone.signature)continue;zone.signature=key;
      const lists=new Map();
      zone.poses.forEach((pose,i)=>{
        const id=styles[i];if(!lists.has(id))lists.set(id,[]);
        lists.get(id).push(pose);
      });
      for(const [id,meshes] of zone.batches){
        if(lists.has(id))continue;
        meshes.forEach(mesh=>{mesh.removeFromParent();mesh.dispose();});zone.batches.delete(id);
      }
      for(const [id,poses] of lists){
        if(!zone.batches.has(id))zone.batches.set(id,styleParts(id).map(({geometry,material,fine})=>{
          const mesh=new T.InstancedMesh(geometry,material,zone.poses.length);
          mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.raycast=()=>{};
          mesh.name=id??'temple-default-cushion';mesh.userData.cushionFineDetail=fine;mesh.visible=!fine||nearby;
          root.add(mesh);return mesh;
        }));
        zone.batches.get(id).forEach((mesh,part)=>{
          poses.forEach((pose,i)=>setTempleInstance(mesh,i,id?{...pose,color:null,sy:.16/.177}:part?{...pose,color:null,y:pose.y+.110}:pose));
          mesh.count=poses.length;mesh.computeBoundingSphere();mesh.instanceMatrix.needsUpdate=true;
          if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
        });
      }
    }
  }
  function disposeCushionStyles(){
    for(const zone of cushionBatches)for(const [id,meshes] of zone.batches){
      if(id)meshes.forEach(mesh=>{mesh.removeFromParent();mesh.dispose();});
    }
    for(const parts of cushionStyles.values()){
      const materials=new Set(parts.map(part=>part.material));
      for(const {geometry} of parts)geometry.dispose();
      materials.forEach(material=>material.dispose());
    }
    cushionStyles.clear();
  }
  const matCloth=mat('#ffffff',.98);
  matCloth.map=templeCanvas(128,128,(g,w,h)=>{
    g.fillStyle='#e1c6bb';g.fillRect(0,0,w,h);
    g.strokeStyle='#ac8d8473';g.lineWidth=1;
    for(let u=2;u<w;u+=3){g.beginPath();g.moveTo(u,0);g.lineTo(u,h);g.stroke();}
    g.strokeStyle='#d79c65';g.lineWidth=3;g.strokeRect(5,5,w-10,h-10);
  });
  templeBatch(root,quad,matCloth,TEMPLE_PADS.map(p=>({x:p.x,y:TEMPLE_FLOOR+.006,z:p.z,sx:TEMPLE_CUSHION.section,sy:.010,
    sz:TEMPLE_CUSHION.section,color:'#716257'}))).userData.walkSurface=true;
  const footwear=lathe([[0,0],[.15,0],[.158,.021],[.126,.036],[0,.036]],10).scale(1,1,1.65);
  const shoes=[];
  for(const s of [-1,1])for(let i=0;i<11;i++)for(const offset of [-.17,.17])shoes.push({x:TEMPLE_SHOE_LINE+1.35+templeNoise(i)*.65,y:TEMPLE_FLOOR+.012,z:s*(5+i*1.25+offset),ry:.7+templeNoise(i+4)*1.8,color:i%2?'#523a35':'#776250'});
  templeBatch(root,footwear,brick,shoes);
  const instrument=new T.Group();root.add(instrument);
  const mokugyo=addMokugyo(instrument,grain,TEMPLE_FISH);

  // Sân lễ, hồ sen, bồ đề, gác chuông và cây cảnh.
  const urn=lathe([[0,0],[.58,0],[.68,.095],[.65,.25],[.73,.34],[1.01,.52],[1.19,.83],[1.24,1.09],[1.19,1.34],[1.29,1.40],[1.28,1.51],[1.07,1.53],[1.08,1.42],[1.06,1.31],[.92,1.11],[0,1.11]],50);
  const iense=TEMPLE_INCENSE;
  box(root,stone,iense.x,.13,iense.z,2.7,.24,2.7);
  const censer=templeMesh(root,urn,bronze,iense.x,.25,iense.z);censer.castShadow=true;world.cameraObstacles.push(censer);
  templeMesh(root,cylinder(.98,.97,.036,40),mortar,iense.x,1.65,iense.z);
  for(let i=0;i<8;i++){
    const a=i*pi/4;
    const collar=templeMesh(root,sphere,gold,iense.x+1.17*Math.cos(a),1.49,iense.z+1.17*Math.sin(a));
    collar.scale.set(.128,.105,.128);
  }
  for(const axis of [-1,1]){
    const m=templeMesh(root,new T.TorusGeometry(.38,.067,10,24),bronze,iense.x,.25+1.18,iense.z+axis*1.19);m.rotation.y=pi/2;
    flowerMedallion(iense.x+1.11,.97,iense.z+axis*.31,.27);
  }
  const incensePoints=Array.from({length:61},(_,i)=>{
    const a=i*2.399,r=.81*Math.sqrt(templeNoise(i+15)),h=.59+templeNoise(i+47)*.68,lean=(templeNoise(i+199)-.5)*.32;
    return {x:iense.x+r*Math.cos(a),y:1.64+h*.49,z:iense.z+r*Math.sin(a),rz:lean,sy:h};
  });
  templeBatch(root,cylinder(.013,.020,1,6),red,incensePoints);
  templeBatch(root,sphere,flame,incensePoints.map(p=>({...p,x:p.x-Math.sin(p.rz)*p.sy*.5,y:p.y+Math.cos(p.rz)*p.sy*.5,sx:.017,sy:.023,sz:.017})));

  const koi=buildTemplePond(root,templeBatch,setTempleInstance,templeNoise,stone);
  const plants=new T.Group();root.add(plants);
  const lilies=[],flowers=[];
  for(const [i,{x,z,angle:a,size}] of TEMPLE_POND_LILIES.entries()){
    lilies.push({x,y:p.waterY+.034,z,ry:a,sx:size,sy:size,sz:size*.88,color:i%2?'#5d9153':'#487843'});
    if(i%3!==1)flowers.push({x,y:p.waterY+.37+templeNoise(i+23)*.32,z,size:.75+templeNoise(i+185)*.52,turn:a,closed:i%7===2?1:0});
  }
  const leafPositions=[0,-.045,0],leafIndices=[];
  for(let i=0;i<=28;i++){
    const a=.20+i*(2*pi-.40)/28,wave=1+.041*Math.sin(a*9);
    leafPositions.push(wave*Math.cos(a),.013+.043*Math.sin(a*3),wave*Math.sin(a));
    if(i)leafIndices.push(0,i+1,i);
  }
  const lilyGeo=new T.BufferGeometry();lilyGeo.setAttribute('position',new T.Float32BufferAttribute(leafPositions,3));
  lilyGeo.setIndex(leafIndices);lilyGeo.computeVertexNormals();
  const leafMat=mat('#ffffff');leafMat.side=T.DoubleSide;templeBatch(plants,lilyGeo,leafMat,lilies);
  const petalPos=[],petalColor=[],petalIndex=[],petalTone=new T.Color(),rose=new T.Color('#f23986'),pink=new T.Color('#ffc9d4');
  for(let i=0;i<=12;i++)for(let j=0;j<=6;j++){
    const t=i/12,u=j/3-1,w=Math.sin(pi*t)**.85*(.158+.060*t);
    petalPos.push(u*w,.025+.12*t+.26*t**3+.084*u*u*Math.sin(pi*t),.62*t);
    petalTone.copy(pink).lerp(rose,Math.min(1,t*.94+Math.abs(u)*.28));petalColor.push(petalTone.r,petalTone.g,petalTone.b);
    if(i<12&&j<6){const q=i*7+j;petalIndex.push(q,q+7,q+1,q+1,q+7,q+8);}
  }
  const petalGeo=new T.BufferGeometry();petalGeo.setAttribute('position',new T.Float32BufferAttribute(petalPos,3));
  petalGeo.setAttribute('color',new T.Float32BufferAttribute(petalColor,3));petalGeo.setIndex(petalIndex);petalGeo.computeVertexNormals();
  const petalMaterial=new T.MeshStandardMaterial({vertexColors:true,roughness:.68,side:T.DoubleSide});
  templeBatch(plants,petalGeo,petalMaterial,flowers.flatMap(f=>[9,7,5].flatMap((count,layer)=>
    Array.from({length:count},(_,i)=>{
      const a=f.turn+i*2*pi/count+layer*.23,s=f.size*(1-layer*.16);
      return {x:f.x,z:f.z,y:f.y+layer*.074,ry:a,rx:-layer*.18-f.closed*.27,sx:s,sy:s,sz:s};
    }))));
  templeBatch(plants,cylinder(.026,.031,1,7),mat('#5a6835'),flowers.map(f=>({x:f.x,y:(f.y+p.waterY-.32)/2,z:f.z,sy:f.y-p.waterY+.32})));
  templeBatch(plants,sphere,gold,flowers.map(f=>({x:f.x,y:f.y+.204,z:f.z,sx:.13*f.size,sy:.082*f.size,sz:.13*f.size})));
  templeBatch(plants,new T.SphereGeometry(1,7,5),mat('#efc76d'),flowers.flatMap(f=>Array.from({length:15},(_,i)=>{
    const a=i*2*pi/15,r=.151*f.size;return {x:f.x+Math.cos(a)*r,y:f.y+.189,z:f.z+Math.sin(a)*r,sx:.026,sy:.054,sz:.027,rz:Math.cos(a)*.29};
  })));
  const tree=TEMPLE_TREE,twig=mat('#4d3a33');
  const anchors=[...TEMPLE_RIBBON_SLOTS,...TEMPLE_DECOR_RIBBONS];
  for(const {x,y,z} of anchors){
    const dx=x-tree.x,dz=z-tree.z;
    rod(root,twig,[tree.x+dx*.43,y+.41,tree.z+dz*.43],[x,y,z],.048);
  }

  const bell=TEMPLE_BELL;
  pavilionStructure(bell);
  const bellGroup=new T.Group();bellGroup.position.set(bell.x,3.77+bell.rise,bell.z);root.add(bellGroup);
  const bellShell=lathe([[.25,-.03],[.42,-.15],[.52,-.31],[.59,-.76],[.63,-1.24],[.73,-1.70],[.91,-1.94],[.92,-2.05],[.83,-2.08],[.75,-1.87],[.62,-1.43],[.54,-.75],[.43,-.29],[.23,-.12]],52);
  templeMesh(bellGroup,bellShell,bronze);
  for(const [y,radius] of [[-.36,.54],[-.69,.59],[-1.55,.688],[-1.84,.849],[-2.025,.912]]){
    const ring=templeMesh(bellGroup,new T.TorusGeometry(radius,.032,7,42),gold,0,y,0);ring.rotation.x=pi/2;
  }
  const studs=Array.from({length:20},(_,i)=>({x:Math.cos(i*pi/10)*.694,y:-1.62,z:Math.sin(i*pi/10)*.694,sx:.044,sy:.057,sz:.044}));
  templeBatch(bellGroup,sphere,verdigris,studs);
  rod(root,bronze,[bell.x,4.09+bell.rise,bell.z],[bell.x,3.69+bell.rise,bell.z],.073);
  box(root,wood,bell.x+1.79,4.16+bell.rise,bell.z+.34,2.12,.26,.40);
  rod(root,wood,[bell.x+1.79,4.29+bell.rise,bell.z+.34],[bell.x+1.79,bell.floor+4.23,bell.z+.34],.12);
  rod(root,bronze,[bell.x,4.09+bell.rise,bell.z],[bell.x,bell.floor+4.23,bell.z],.073);
  const striker=new T.Group(),suspension=new T.Group();
  suspension.position.set(bell.x+1.79,4.16+bell.rise,bell.z+.34);root.add(suspension);suspension.add(striker);
  const ropes=[-.58,.58].map(dx=>{
    const pivot=new T.Group();pivot.position.x=dx;suspension.add(pivot);
    rod(pivot,dark,[0,0,0],[0,-2.16,0],.024);return pivot;
  });
  templeMesh(striker,cylinder(.146,.16,1.75,16),wood,0,0,0).rotation.z=pi/2;
  for(const dx of [-.70,.70])templeMesh(striker,cylinder(.149,.148,.08,16),gold,dx,0,0).rotation.z=pi/2;
  function setStrikerAngle(angle){
    for(const pivot of ropes)pivot.rotation.z=angle;
    striker.position.set(2.16*Math.sin(angle),-2.16*Math.cos(angle)-.08,0);
  }
  setStrikerAngle(0);

  const gardens=buildTempleGardens(root,{
    mesh:(geometry,material,x,y,z)=>templeMesh(root,geometry,material,x,y,z),batch:templeBatch,box,rod,
    pavilionStructure,noise:templeNoise,materials
  });
  const updateGrass=buildTempleGroundDetail(root,{box,mesh:templeMesh,batch:templeBatch,noise:templeNoise,canvas:templeCanvas,materials});
  const vegetationDetail=new Set();
  const monuments=buildTempleMonuments(root,{
    mesh:(geometry,material,x,y,z)=>templeMesh(root,geometry,material,x,y,z),batch:templeBatch,
    canvas:templeCanvas,noise:templeNoise,cameraObstacles:world.cameraObstacles,detailGroups:vegetationDetail
  });
  const treeBackdrop=[];
  for(let i=0;i<26;i++){
    const side=i%2?-1:1,x=minX+templeNoise(i+341)*(TEMPLE_GATE_X-minX),z=side*(maxZ+4+templeNoise(i+227)*12.5),h=4.8+templeNoise(i+92)*7.9;
    treeBackdrop.push({x,y:h*.61,z,sx:h*.69,sy:h*.52,sz:h*.61,color:i%3?'#476c52':'#5d7956'});
    rod(root,wood,[x,0,z],[x+.09,h*.57,z],.12+h*.018);
  }
  templeBatch(root,new T.IcosahedronGeometry(1,1),leaf,treeBackdrop);
  const outdoorLamps=TEMPLE_PATH_LIGHTS.map(p=>({x:p.x+Math.cos(p.heading)*.69,z:p.z+Math.sin(p.heading)*.69,y:4.19}));
  const gateLamps=[-7.30,-5.15,5.15,7.30].map(z=>({x:gate+1.23,z,y:4.58+lift}));
  const interiorLamps=TEMPLE_HALL_BAYS.slice(1,-1).flatMap(x=>[-29.0,-13.2,13.2,29.0].map(z=>({x,y:b-.47,z})));
  addHangingLanterns(root,interiorLamps,grain);
  const lanternSpots=[...outdoorLamps,...gateLamps];
  for(const [i,p] of TEMPLE_PATH_LIGHTS.entries()){
    const lamp=outdoorLamps[i];
    templeMesh(root,cylinder(.21,.31,.29,10),stone,p.x,.215,p.z);
    rod(root,wood,[p.x,.36,p.z],[p.x,4.98,p.z],.11);
    rod(root,wood,[p.x,4.93,p.z],[lamp.x,4.93,lamp.z],.084);
    rod(root,dark,[p.x,4.65,p.z],[lamp.x,4.93,lamp.z],.049);
    rod(root,gold,[lamp.x,4.93,lamp.z],[lamp.x,lamp.y+.325,lamp.z],.036);
  }
  for(const p of gateLamps){
    rod(root,wood,[gate+.79,5.1+lift,p.z],[p.x,5.1+lift,p.z],.047);
    rod(root,wood,[p.x,p.y+.32,p.z],[p.x,5.1+lift,p.z],.027);
  }
  for(const p of TEMPLE_ROOF_CORNER_LANTERNS)rod(root,wood,[p.x,p.y+.30,p.z],[p.x,p.anchor,p.z],.028);
  const hangingLanterns=new T.Group();root.add(hangingLanterns);
  const lampGeo=lathe([[0,-.31],[.17,-.30],[.32,-.248],[.47,-.16],[.517,-.06],[.52,.06],[.474,.17],[.34,.254],[.17,.305],[0,.316]],24);
  function addLanterns(parent,spots){
    templeBatch(parent,lampGeo,glow,spots);
    const lampCaps=spots.flatMap(p=>[-.315,.322].map(dy=>({...p,y:p.y+dy})));
    templeBatch(parent,cylinder(.17,.17,.085,13),gold,lampCaps);
    templeBatch(parent,cylinder(.136,.105,.27,12),gold,spots.map(p=>({...p,y:p.y-.476})));
    const bands=new T.TorusGeometry(1,.018,4,22).rotateX(pi/2);
    templeBatch(parent,bands,mat('#a03822'),spots.flatMap(p=>[-.2,-.13,-.066,0,.066,.13,.20].map(dy=>{
      const radius=.519-.102*(Math.abs(dy)/.20)**1.73;return {...p,y:p.y+dy,sx:radius,sz:radius,sy:.68};
    })));
  }
  addLanterns(hangingLanterns,lanternSpots);
  const roofLanterns=new T.Group();roofLanterns.name='temple-roof-corner-lanterns';root.add(roofLanterns);
  addLanterns(roofLanterns,TEMPLE_ROOF_CORNER_LANTERNS);
  const mainBuddha=altarRoot.getObjectByName('Tượng Phật tọa thiền trên tòa sen');
  const altarFigures=buildDistantAltarFigures(altarRoot,root);
  mergeTempleDetails(root,new Set([signFace,...gateSigns,mainBuddha,instrument,bellGroup,suspension,koi.water,plants,gardens.drumFace,...gardens.fortuneCups.values(),...world.cameraObstacles]),
    new Set([...vegetationDetail,...altarFigures.detail.children,...altarFigures.distant.children]));
  altarFigures.distant.visible=false;
  // Giữ đúng dáng mái ở xa bằng bề mặt cong có vân ngói, rồi bật từng viên khi đến gần.
  function updateDetail(camera,level){
    const limit=[13,19,31,43][level];
    const underHallRoof=camera.x>hall.back+.23&&camera.x<hall.front-.91&&Math.abs(camera.z)<hall.halfWidth-.36&&camera.y<b-.16;
    for(const section of roofSections){
      const {detail,shells,cx,cz,xHalf,zHalf,hallRoof,bedding,distant}=section;
      const distance=Math.hypot(Math.max(0,Math.abs(camera.x-cx)-xHalf),Math.max(0,Math.abs(camera.z-cz)-zHalf));
      const detailed=!(hallRoof&&underHallRoof)&&distance<limit+(detail.visible?2:0);
      if(detail.visible===detailed)continue;
      detail.visible=detailed;for(const shell of shells)shell.material=detailed?bedding:distant;
    }
    const altarDistance=Math.hypot(camera.x-(TEMPLE_HALL.back+3),camera.z*.58);
    const detailed=altarDistance<[35,43,61,70][level]+(altarFigures.detail.visible?2:0);
    altarFigures.detail.visible=detailed;altarFigures.distant.visible=!detailed;
  }
  return {materials,gardens,hangingLanterns,koi,bellGroup,setStrikerAngle,animateAltar,updateDetail,updateEquippedCushions,disposeCushionStyles,mokugyo,
    exteriorLanterns:{materials:[[glow,.77],[monuments.lampGlass,.92]],spots:[...lanternSpots,...TEMPLE_ROOF_CORNER_LANTERNS,...monuments.lampSpots]},
    animateGarden(seconds,camera,lightweight){monuments.moveBanyans(seconds,camera,lightweight);updateGrass(seconds,camera,lightweight);gardens.updatePetals(seconds,camera,lightweight);plants.position.y=.014*Math.sin(seconds*1.34);},
    // Vật liệu mái phía xa bắt đầu chưa gắn trước khung hình đầu tiên.
    dispose(){distantRoof.map.dispose();distantRoof.dispose();distantRedRoof.dispose();}};
}
