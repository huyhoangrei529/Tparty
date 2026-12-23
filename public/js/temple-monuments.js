import * as T from 'three';
import {TEMPLE_BANYANS,TEMPLE_TREE,TEMPLE_PRAYER_BRANCHES,TEMPLE_PRAYER_TWIGS,templeAerialRoots,TEMPLE_GUANYIN,TEMPLE_TOWER,TEMPLE_GUANYIN_LAMPS,TEMPLE_TOWER_LAMPS,TEMPLE_STONE_LAMP_SCALE,TEMPLE_STONE_LAMP_HEIGHT} from './temple-layout.js?v=20261221-01';
import {PLAZA_STREET_LAMP_HEIGHT} from './shared.js';
import {addPlazaLampHead} from './plaza-lamp-head.js';

const pi=Math.PI;
const mat=(color,roughness=.8)=>new T.MeshStandardMaterial({color,roughness});
const profile=(points,segments=28)=>new T.LatheGeometry(points.map(p=>new T.Vector2(...p)),segments);
const oval=new T.SphereGeometry(1,18,12);
export function templeStoneLampPillarGeometry(){
  return profile([[0,0],[.44,0],[.46,.055],[.42,.12],[.33,.165],[.25,.22],[.21,.805],[.25,.875],
    [.30,.92],[.30,TEMPLE_STONE_LAMP_HEIGHT],[0,TEMPLE_STONE_LAMP_HEIGHT]],20);
}
export function templeStoneLampVerticalLayout(scale){
  const baseY=.20,pillarTopY=baseY+TEMPLE_STONE_LAMP_HEIGHT,headBaseOffset=4.72*scale;
  const headY=pillarTopY-headBaseOffset;
  return {baseY,pillarTopY,headY,headBottomY:headY+headBaseOffset,
    glassCenterY:headY+5.09*scale,headTopY:headY+6*scale};
}
function tube(points,r,segments=18,sides=7){
  return new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p))),segments,r,sides);
}

export function buildTempleMonuments(root,{mesh,batch,canvas,noise,cameraObstacles,detailGroups}){
  const granite=mat('#737078',.54);
  granite.map=canvas(128,128,(ctx,w,h)=>{
    ctx.fillStyle='#d4cad0';ctx.fillRect(0,0,w,h);
    for(let i=0;i<2600;i++){
      const s=.45+noise(i+21)*1.5;ctx.fillStyle=['#50414f6f','#8c7a83a6','#f2ede691'][i%3];
      ctx.fillRect(noise(i+11)*w,noise(i+103)*h,s,s*.82);
    }
  });
  for(const site of [TEMPLE_TOWER,TEMPLE_GUANYIN]){
    const {x,z,platformRadius:r}=site;
    const apron=new T.CylinderGeometry(r,r+.46/Math.cos(pi/8),.20,8).rotateY(pi/8);
    mesh(apron,granite,x,.10,z).userData.walkSurface=true;
  }

  const tower=new T.Group();tower.name='Tháp Phật';tower.position.set(TEMPLE_TOWER.x,.20,TEMPLE_TOWER.z);tower.rotation.y=pi;root.add(tower);detailGroups.add(tower);
  const redBrick=mat('#ac5f46'),corner=mat('#a17761'),lintel=mat('#c4956e'),recess=mat('#261e1d'),tile=mat('#7a6553');
  redBrick.map=canvas(256,256,(ctx,w,h)=>{
    ctx.fillStyle='#b5826d';ctx.fillRect(0,0,w,h);
    for(let row=0;row<16;row++)for(let col=-1;col<8;col++){
      const tone=Math.round(167+noise(row*17+col)*49);
      ctx.fillStyle=`rgb(${tone},${Math.round(tone*.72)},${Math.round(tone*.61)})`;
      ctx.fillRect((col+(row%2)*.50)*32+1,row*16+1,30,14);
    }
  });
  redBrick.map.wrapS=redBrick.map.wrapT=T.RepeatWrapping;
  const tiled=canvas(128,128,(ctx,w,h)=>{
    ctx.fillStyle='#8a7765';ctx.fillRect(0,0,w,h);
    for(let col=0;col<8;col++)for(let row=0;row<5;row++){
      const x=col*16,y=row*26;
      ctx.fillStyle=col%2?'#c0a38a':'#aa8f79';ctx.fillRect(x+2,y,10,23);
      ctx.fillStyle='#5e5149';ctx.fillRect(x,y+23,16,2.2);
    }
  });
  tiled.wrapS=tiled.wrapT=T.RepeatWrapping;tile.map=tiled;
  const towerMesh=(geo,material,x=0,y=0,z=0)=>{const m=new T.Mesh(geo,material);m.position.set(x,y,z);tower.add(m);return m;};
  function octagon(r,h,material,y){return towerMesh(new T.CylinderGeometry(r,r,h,8).rotateY(pi/8),material,0,y,0);}
  octagon(4.05,.24,granite,.12);octagon(3.83,.37,corner,.40);octagon(3.69,.16,lintel,.65);
  const opening=new T.Shape();opening.moveTo(-.5,0);opening.lineTo(.5,0);opening.lineTo(.5,.57);opening.absarc(0,.57,.50,0,pi,false);opening.lineTo(-.5,0);
  const arch=new T.ShapeGeometry(opening,10);
  const archRim=new T.TorusGeometry(.50,.064,6,18,pi);
  const shaft=new T.BoxGeometry(1,1,1),ornament=new T.BoxGeometry(1,1,1);
  let baseY=.73;
  for(let i=0;i<7;i++){
    const r=3.53-i*.386,h=2.34-i*.155,apothem=r*Math.cos(pi/8),w=Math.min(r*.56,1.67);
    octagon(r,h,redBrick,baseY+h/2);octagon(r*1.035,.11,lintel,baseY+.087);
    const yRoof=baseY+h;
    octagon(r*1.05,.14,corner,yRoof-.13);
    const roofPos=[],roofUV=[],roofIndices=[],n=64;
    for(let a=0;a<=n;a++){
      const angle=2*pi*a/n,facet=Math.abs((a%8)/8-.5)*pi/4,edge=Math.cos(pi/8)/Math.cos(facet);
      const tip=Math.round(a/8)*8===a?.18:0;
      for(const [j,[stretch,dy]] of [[.98,.44],[1.07,.22],[1.23,.075],[1.31,.12+tip],[1.29,-.005+tip]].entries()){
        roofPos.push(Math.cos(angle)*r*stretch*edge,yRoof+dy,Math.sin(angle)*r*stretch*edge);
        roofUV.push(a/n*r*3.9,j*.31);
        if(a<n&&j<4){const k=a*5+j;roofIndices.push(k,k+1,k+5,k+1,k+6,k+5);}
      }
    }
    const roofGeo=new T.BufferGeometry();roofGeo.setAttribute('position',new T.Float32BufferAttribute(roofPos,3));
    roofGeo.setAttribute('uv',new T.Float32BufferAttribute(roofUV,2));roofGeo.setIndex(roofIndices);roofGeo.computeVertexNormals();
    tile.side=T.DoubleSide;towerMesh(roofGeo,tile);
    for(let k=0;k<8;k++){
      const a=k*pi/4,facade=new T.Group();facade.rotation.y=a;facade.position.set(Math.sin(a)*apothem,baseY,Math.cos(a)*apothem);tower.add(facade);
      const height=(h-.42)/1.07,y=.17;
      const hole=new T.Mesh(arch,recess);hole.scale.set(w,height,1);hole.position.set(0,y,.014);facade.add(hole);
      const rim=new T.Mesh(archRim,lintel);rim.scale.set(w,height,.74);rim.position.set(0,y+.57*height,.052);facade.add(rim);
      for(const s of [-1,1]){
        const pilaster=new T.Mesh(shaft,lintel);pilaster.scale.set(.115,.57*height,.105);pilaster.position.set(s*w*.5,y+.285*height,.058);facade.add(pilaster);
        const edge=new T.Mesh(shaft,corner);edge.scale.set(.17,h-.24,.106);edge.position.set(s*r*.335,h*.5,.053);facade.add(edge);
      }
      const bars=i<2?[-.35,-.17,0,.17,.35]:[-.23,0,.23];
      for(const offset of bars){const bar=new T.Mesh(shaft,corner);bar.position.set(offset*w,y+.28*height,.046);bar.scale.set(.036,height*.57,.035);facade.add(bar);}
      for(const s of [-1,1]){
        const a2=a+s*pi/8,finial=new T.Mesh(ornament,lintel);finial.position.set(Math.sin(a2)*r*1.23,yRoof+.29,Math.cos(a2)*r*1.23);
        finial.rotation.z=s*.39;finial.scale.set(.085,.28,.086);tower.add(finial);
      }
    }
    baseY=yRoof+.29;
  }
  towerMesh(profile([[0,0],[.47,0],[.43,.15],[.30,.28],[.21,.52],[.27,.69],[.13,.91],[.075,1.18],[0,1.31]],16),corner,0,baseY,0);
  cameraObstacles.push(tower.children[4]);

  const g=TEMPLE_GUANYIN,figure=new T.Group();figure.name='Tượng Quan Âm';figure.position.set(g.x,.20,g.z);figure.rotation.y=pi;root.add(figure);detailGroups.add(figure);
  const marble=mat('#e5ebf1',.69),shadow=mat('#bfc8cf',.81);
  let sculpture=figure;
  function sculpt(geo,material=marble,x=0,y=0,z=0){const m=new T.Mesh(geo,material);m.position.set(x,y,z);sculpture.add(m);return m;}
  function form(x,y,z,w,h,d,material=marble){const m=sculpt(oval,material,x,y,z);m.scale.set(w,h,d);return m;}
  function line(points,r,material=marble,segments=18){return sculpt(tube(points,r,segments),material);}
  function drape(points){
    const path=new T.CatmullRomCurve3(points.map(([x,y,z])=>new T.Vector3(x,y,z)));
    const width=new T.SplineCurve(points.map(([,,,rx,rz])=>new T.Vector2(rx,rz)));
    const positions=[],indices=[];
    for(let i=0;i<=24;i++)for(let j=0;j<=28;j++){
      const t=i/24,a=j*pi/14,p=path.getPoint(t),size=width.getPoint(t);
      const fold=1+.067*Math.cos(a*7+t*2.30)*Math.sin(pi*t);
      positions.push(p.x+size.x*Math.cos(a)*fold,p.y,p.z+size.y*Math.sin(a)*fold);
      if(i<24&&j<28){const k=i*29+j;indices.push(k,k+29,k+1,k+1,k+29,k+30);}
    }
    const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    geometry.setIndex(indices);geometry.computeVertexNormals();return sculpt(geometry);
  }
  const pedestal=sculpt(profile([[0,0],[4.05,0],[4.42,.15],[4.42,.36],[4.15,.54],[3.47,.84],[3.36,1.02],
    [3.91,1.28],[4.16,1.59],[3.92,1.79],[3.30,1.94],[2.83,g.pedestalHeight],[0,g.pedestalHeight]],56));
  pedestal.name='Đài sen Quan Âm';
  cameraObstacles.push(pedestal);
  for(let layer=0;layer<2;layer++)for(let i=0;i<22;i++){
    const a=(i+.5*layer)*pi/11,r=layer?3.74:3.88;
    const petal=form(r*Math.cos(a),layer?1.52:.56,r*Math.sin(a),.53,.45,.43);
    petal.rotation.y=pi/2-a;petal.rotation.x=-.27;
  }
  const statue=new T.Group();statue.name='Thân tượng Quan Âm';figure.add(statue);sculpture=statue;detailGroups.add(statue);
  // Dáng đứng, vạt áo dài phủ chân và nếp vải tạc liền quanh thân.
  const robeOutline=[[0,0],[.93,0],[1.06,.10],[1.06,.30],[.78,.51],[.77,.91],[.69,1.42],[.61,2.36],[.60,3.25],
    [.67,3.84],[.76,4.28],[.62,4.68],[.42,4.83],[.30,4.94],[0,4.95]];
  const robe=profile(robeOutline,72);
  const folds=(a,y)=>(Math.sin(a*9+y*.58)*.036+Math.sin(a*17+y*.33)*.020)*Math.sin(Math.min(pi,y*.54+.18));
  const vertices=robe.attributes.position;
  for(let i=0;i<vertices.count;i++){
    const x=vertices.getX(i),y=vertices.getY(i),z=vertices.getZ(i),a=Math.atan2(z,x);
    const narrowing=1+folds(a,y);
    vertices.setXYZ(i,x*narrowing+.045*Math.sin(.65*y),y,z*narrowing*.68);
  }
  robe.computeVertexNormals();const dress=sculpt(robe,marble,0,1.47,0);cameraObstacles.push(dress);
  function robeSurface(y,a){
    const i=robeOutline.findIndex(([,height])=>height>y);
    const [r0,h0]=robeOutline[i-1],[r1,h1]=robeOutline[i],r=(r0+(r1-r0)*(y-h0)/(h1-h0))*(1+folds(a,y));
    return [r*Math.cos(a)+.045*Math.sin(.65*y),y+1.47,r*Math.sin(a)*.68];
  }
  for(const face of [-1,1])for(let i=0;i<9;i++){
    const points=Array.from({length:25},(_,j)=>{
      const t=j/24,y=.57+3.99*t,a=face*(.46+i*.252+.24*Math.sin(t*2.95+i*.2));
      return robeSurface(y,a);
    });
    line(points,.010+(i%3)*.008,marble,34);
  }
  form(0,6.43,.015,.32,.39,.28);
  const head=form(0,7.00,.021,.435,.66,.390);
  const headGeo=oval.clone(),headPos=headGeo.attributes.position;
  for(let i=0;i<headPos.count;i++){
    const x=headPos.getX(i),y=headPos.getY(i),z=headPos.getZ(i),front=Math.max(0,z);
    const jaw=.83+.17*T.MathUtils.smoothstep(y,-.86,-.14);
    headPos.setXYZ(i,x*jaw,y,z+front**5*(.020+.065*Math.exp(-((y+.18)**2)*18)));
  }
  headGeo.computeVertexNormals();head.geometry=headGeo;
  form(0,7.39,-.16,.505,.66,.372);form(0,7.90,-.12,.36,.55,.31);
  form(0,7.69,.064,.265,.23,.25,shadow);form(0,7.89,.168,.109,.175,.092);
  form(0,7.00,.400,.067,.173,.095);form(0,6.88,.432,.081,.061,.085);
  line([[-.12,6.74,.374],[0,6.725,.403],[.12,6.74,.374]],.013,shadow,10);
  for(const s of [-1,1]){
    form(s*.393,6.93,.008,.087,.24,.122);
    line([[s*.075,7.095,.401],[s*.153,7.073,.405],[s*.24,7.09,.377],[s*.32,7.13,.332]],.017,shadow,11);
    line([[s*.08,7.235,.387],[s*.18,7.265,.379],[s*.29,7.221,.337]],.018,marble,10);
    line([[s*.26,7.875,.12],[s*.44,7.48,.11],[s*.49,6.99,-.02],[s*.49,6.45,-.13]],.084);
    line(Array.from({length:23},(_,j)=>{
      const t=j/22;return robeSurface(.67+t*3.97,pi/2+s*(.55-.33*Math.sin(pi*t)));
    }),.036,marble,38);
  }
  drape([[-.82,4.76,.095,0,0],[-.94,4.98,.13,.247,.234],[-.84,5.27,.18,.33,.30],
    [-.76,5.68,.19,.263,.27],[-.70,5.93,.30,.212,.22],[-.65,6.17,.062,.168,.21]]);
  line([[-.92,5.33,.37],[-.97,5.69,.47],[-.87,6.03,.53]],.103);
  form(-.86,6.12,.56,.113,.205,.078).rotation.z=-.17;
  for(let i=0;i<4;i++){
    const x=-.935+i*.046,h=[.255,.331,.302,.236][i];
    line([[x,6.20,.579],[x-.019,6.32,.595],[x-.037,6.24+h,.578]],.022,marble,10);
  }
  line([[-.805,6.08,.58],[-.740,6.20,.608],[-.744,6.29,.592]],.031,marble,10);
  drape([[.95,4.43,.088,0,0],[.914,4.65,.142,.21,.22],[.72,4.89,.287,.306,.385],
    [.76,5.21,.187,.282,.307],[.68,5.63,.062,.264,.263],[.59,6.16,.023,.153,.195]]);
  form(.36,4.90,.605,.154,.109,.106).rotation.z=.45;
  for(let i=0;i<4;i++){
    const z=.58+i*.038;
    line([[.38,4.91,z],[.225,4.86,z+.048],[.126+i*.027,4.73-i*.024,z+.07]],.025,marble,10);
  }
  line([[.396,4.94,.675],[.285,4.97,.747],[.181,4.90,.770]],.030,marble,10);
  for(const side of [-1,1])drape([[side*.90,1.54,.02,.22,.24],[side*1.10,1.81,.067,.226,.23],
    [side*.96,2.03,.056,.27,.22],[side*.77,2.34,-.031,.25,.28],[side*.64,2.76,-.096,.18,.23],
    [side*.57,3.21,-.095,.105,.164],[side*.53,3.58,-.05,.051,.10]]);

  tower.updateWorldMatrix(true,true);
  statue.updateWorldMatrix(true,true);
  const towerHeight=new T.Box3().setFromObject(tower,true).max.y-tower.getWorldPosition(new T.Vector3()).y;
  const statueBounds=new T.Box3().setFromObject(statue,true);
  const statueScale=(towerHeight*.96-g.pedestalHeight)/(statueBounds.max.y-statueBounds.min.y);
  statue.scale.setScalar(statueScale);
  dress.name='temple-guanyin-contact-sole';
  figure.updateWorldMatrix(true,true);
  const point=new T.Vector3();
  function contactY(object,maximum){
    const pos=object.geometry.attributes.position;
    let y=maximum?-Infinity:Infinity;
    for(let i=0;i<pos.count;i++){
      point.fromBufferAttribute(pos,i).applyMatrix4(object.matrixWorld);
      y=maximum?Math.max(y,point.y):Math.min(y,point.y);
    }
    return y;
  }
  const pedestalTop=contactY(pedestal,true),sole=contactY(dress,false);
  statue.position.y+=pedestalTop-sole;
  const stoneSupport=templeStoneLampPillarGeometry();
  const scale=PLAZA_STREET_LAMP_HEIGHT/6*TEMPLE_STONE_LAMP_SCALE,lampLayout=templeStoneLampVerticalLayout(scale);
  const iron=new T.MeshStandardMaterial({color:0x252c31,metalness:.52,roughness:.53}),trim=new T.MeshStandardMaterial({color:0x4a5357,metalness:.46,roughness:.48});
  const glass=new T.MeshStandardMaterial({color:0xffefd0,emissive:0xffc36b,emissiveIntensity:0,roughness:.32});
  const lampSpots=[...TEMPLE_GUANYIN_LAMPS,...TEMPLE_TOWER_LAMPS].map(({x,z})=>({x,y:lampLayout.glassCenterY,z}));
  const lanternHead=new T.Group();
  addPlazaLampHead(lanternHead,scale,{iron,trim,glass},(knots,material,sides)=>{
    const piece=new T.Mesh(profile(knots.map(([r,y])=>[r*scale,y*scale]),sides),material);
    piece.castShadow=piece.receiveShadow=true;lanternHead.add(piece);
  },(group,a,b,width,material)=>{
    const beam=new T.Mesh(new T.BoxGeometry(width,a.distanceTo(b),width),material);
    beam.castShadow=beam.receiveShadow=true;
    beam.position.copy(a).lerp(b,.5);beam.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),b.clone().sub(a).normalize());group.add(beam);
  });
  for(const {x,z} of lampSpots){
    const post=mesh(stoneSupport,granite,x,lampLayout.baseY,z);post.castShadow=true;post.receiveShadow=true;cameraObstacles.push(post);
    const lantern=lanternHead.clone();lantern.position.set(x,lampLayout.headY,z);root.add(lantern);
  }

  const bark=mat('#655b4a'),leaf=mat('#ffffff');leaf.side=T.DoubleSide;
  bark.map=canvas(128,256,(ctx,w,h)=>{
    ctx.fillStyle='#a08b79';ctx.fillRect(0,0,w,h);
    for(let i=0;i<155;i++){
      const x=noise(i)*w;ctx.strokeStyle=i%3?'#56463793':'#c9ab9590';ctx.lineWidth=.8+noise(i+4)*2.7;
      ctx.beginPath();ctx.moveTo(x,0);ctx.bezierCurveTo(x-8,h*.28,x+12,h*.67,x,h);ctx.stroke();
    }
  });
  const coreGeo=new T.IcosahedronGeometry(1,1),leavesGeo=new T.BufferGeometry();
  const leafPos=[],leafIdx=[];
  for(let i=0;i<5;i++){
    const a=i*2.399,k=leafPos.length/3,s=Math.sin(a),c=Math.cos(a),r=.2+i*.21;
    leafPos.push(r*c,0,r*s,r*c-.43*s,.13,r*s+.43*c,(r+.71)*c,.05,(r+.71)*s,
      r*c+.43*s,.13,r*s-.43*c,(r+.35)*c,.22,(r+.35)*s);
    leafIdx.push(k,k+1,k+4,k+1,k+2,k+4,k+2,k+3,k+4,k+3,k,k+4);
  }
  leavesGeo.setAttribute('position',new T.Float32BufferAttribute(leafPos,3));leavesGeo.setIndex(leafIdx);leavesGeo.computeVertexNormals();
  const trees=TEMPLE_BANYANS.map(tree=>{
    const branches=new T.Group();branches.position.set(tree.x,0,tree.z);root.add(branches);
    const scale=tree.trunkHeight/17.4,variation=i=>noise(i+tree.seed*141),cords=new T.Group();branches.add(cords);
    branches.name='temple-tree-'+tree.id;cords.name='temple-aerial-roots-'+tree.id;
    detailGroups.add(branches);detailGroups.add(cords);
    const branch=(points,radius,parent=branches,res=17)=>parent.add(new T.Mesh(tube(points,radius,res,6),bark));
    for(let i=0;i<8;i++){
      const a=i*2*pi/7+tree.seed*.027,r=i===0?0:tree.radius*.41,c=Math.cos(a),s=Math.sin(a),h=tree.trunkHeight+variation(i+100)*1.65;
      const trunk=profile([[0,0],[tree.radius*(i===0?.69:.36),0],[1.12*scale,2.4*scale],[1.02*scale,6.7*scale],
        [.81*scale,11.5*scale],[.62*scale,h],[0,h]],18);
      const pos=trunk.attributes.position;
      for(let j=0;j<pos.count;j++){
        const x=pos.getX(j),y=pos.getY(j),z=pos.getZ(j),t=y/h,angle=Math.atan2(z,x);
        const scallop=1+.19*Math.sin(angle*6+y*.26)+.065*Math.cos(angle*11-y*.63);
        pos.setXYZ(j,x*scallop+c*(r-.92*t)+Math.sin(y*.50+i)*.40,y,z*scallop+s*(r-.81*t));
      }
      trunk.computeVertexNormals();const trunkMesh=new T.Mesh(trunk,bark);branches.add(trunkMesh);
      if(i===0)cameraObstacles.push(trunkMesh);
      if(i>0){const reach=(5.1+variation(i)*1.1)*scale;
        branch([[c*.8,2.6*scale,s*.8],[c*reach*.57,.83,s*reach*.57],[c*reach*.83,.25,s*reach*.83],[c*reach,.03,s*reach]],.34*scale);
        branch([[c*reach*.55,.68,s*reach*.55],[c*reach*.78-.59,.26,s*reach*.78+.37],[c*reach-.86,.03,s*reach+.66]],.14*scale);
      }
    }
    const masses=[],details=[];
    for(let i=0;i<19;i++){
      const a=i*2.4+tree.seed*.19,r=(3.0+variation(i+30)*7.4)*scale,x=Math.cos(a)*r,z=Math.sin(a)*r;
      const h=tree.trunkHeight+(1.8+variation(i+23)*4.1)*scale;
      branch([[0,tree.trunkHeight-2.8*scale,0],[x*.24,h-2.5*scale,z*.28],[x*.70,h-.62,z*.73],[x,h,z]],(.28+variation(i)*.34)*scale);
      for(let arm=0;arm<3;arm++){
        const phi=a+(arm-1)*.82,cx=x+Math.cos(phi)*2.35*scale,cz=z+Math.sin(phi)*2.35*scale,cy=h+scale*(.38+variation(i+81*arm)*1.6);
        branch([[x*.63,h-1.13*scale,z*.61],[x,h-.18,z],[cx,cy,cz]],.12*scale,branches,10);
        const color=['#355943','#3a6441','#547245','#477142','#345c38'][(i+arm)%5];
        masses.push({x:cx,y:cy+.76*scale,z:cz,sx:2.5*scale,sy:1.43*scale,sz:2.4*scale,color});
        for(let j=0;j<37;j++){
          const n=i*177+arm*51+j,t=j*2.399,u=variation(n+8)*2.55*scale;
          details.push({x:cx+Math.sin(t)*u,y:cy+(variation(n+261)-.28)*2.48*scale,z:cz+Math.cos(t)*u,
            ry:t,rx:(variation(n+51)-.5)*1.6,rz:variation(n+8)*.8,sx:scale,sy:scale,sz:scale,color});
        }
      }
    }
    for(const root of templeAerialRoots(tree)){
      const {points,radius,low}=root;
      if(low){
        branch(points.slice(0,3),radius,cords,9);
        const [a,b]=points.slice(-2),length=a[1]-b[1];
        const shaft=new T.Mesh(new T.CylinderGeometry(radius,radius,length,7),bark);
        shaft.position.set(a[0],(a[1]+b[1])/2,a[2]);cords.add(shaft);cameraObstacles.push(shaft);
      }else branch(points,radius,cords,10);
    }
    const canopy=batch(branches,coreGeo,leaf,masses),leafClusters=batch(branches,leavesGeo,leaf,details);
    return {tree,canopy,leafClusters,cords};
  });
  // A single, forked trunk and open twig clusters leave room for the ribbons.
  const prayer=new T.Group();prayer.name='Cây treo dải lụa cầu an';
  prayer.position.set(TEMPLE_TREE.x,0,TEMPLE_TREE.z);root.add(prayer);detailGroups.add(prayer);
  const prayerBark=bark.clone();prayerBark.color.set('#665045');
  const knotPositions=[[0,0,0],[.10,2.3,.06],[.22,4.4,-.20],[.22,8.5,-.20],[.34,10.9,.04],[.53,12.65,.17]];
  function stem(a,b,lower,upper,collide=false){
    const origin=new T.Vector3(...a),tip=new T.Vector3(...b),axis=tip.clone().sub(origin);
    const section=new T.Mesh(new T.CylinderGeometry(upper,lower,axis.length(),10),prayerBark);
    section.position.copy(origin).lerp(tip,.5);
    section.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),axis.normalize());
    section.castShadow=true;prayer.add(section);
    if(collide)cameraObstacles.push(section);
  }
  const widths=[1.01,.76,.55,.33,.15,.036];
  for(let i=1;i<knotPositions.length;i++)stem(knotPositions[i-1],knotPositions[i],widths[i-1],widths[i],i===1);
  const green=['#657840','#435e34','#788849','#547142','#687f53'],twigs=[],masses=[];
  for(const [i,{points,radius}] of [...TEMPLE_PRAYER_BRANCHES,...TEMPLE_PRAYER_TWIGS].entries()){
    if(i>=TEMPLE_PRAYER_BRANCHES.length)stem([.22,3.35,-.20],points[0],.14,radius);
    for(let j=1;j<points.length;j++)stem(points[j-1],points[j],radius*(1-(j-1)/points.length),radius*(1-j/points.length));
    if(i>=TEMPLE_PRAYER_BRANCHES.length)continue;
    const end=points.at(-1);
    for(let j=0;j<7;j++){
      const a=i*2.4+j*2.4,reach=.78+noise(i*13+j)*1.8;
      const t=.35+j*.087,base=new T.Vector3(...points[2]).lerp(new T.Vector3(...end),t);
      const x=base.x+Math.cos(a)*reach,z=base.z+Math.sin(a)*reach,y=base.y+(noise(j+17*i)-.27)*1.36;
      stem(base.toArray(),[x,y,z],.036,.016);
      masses.push({x,y:y+.12,z,sx:.68,sy:.36,sz:.65,color:green[(i+j)%5]});
      for(let k=0;k<13;k++){
        const phi=k*2.399963+i,drift=.21+noise(i*171+j*15+k)*.68,scale=.24+noise(i+k+61)*.22;
        twigs.push({x:x+Math.cos(phi)*drift,y:y+noise(k+j)*.52,z:z+Math.sin(phi)*drift,
          sx:scale,sy:scale,sz:scale,ry:phi,rx:.7*Math.sin(phi),color:green[(k+j)%5]});
      }
    }
  }
  const prayerMass=batch(prayer,coreGeo,leaf,masses),prayerLeaves=batch(prayer,leavesGeo,leaf,twigs);
  function moveBanyans(seconds,camera,lightweight){
    const prayerDistance=Math.hypot(camera.x-TEMPLE_TREE.x,camera.z-TEMPLE_TREE.z);
    prayerLeaves.visible=prayerDistance<(lightweight?35:52);
    prayerMass.position.z=prayerLeaves.position.z=.047*Math.sin(seconds*1.33);
    for(const {tree,canopy,leafClusters,cords} of trees){
      const d=Math.hypot(camera.x-tree.x,camera.z-tree.z);
      leafClusters.visible=d<(lightweight?29:43);cords.visible=d<(lightweight?57:84);
      canopy.position.x=.08*Math.sin(seconds*1.17+tree.seed);
      leafClusters.position.x=canopy.position.x;
    }
  }
  return {moveBanyans,lampGlass:glass,lampSpots};
}
