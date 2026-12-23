import * as T from 'three';
import {TEMPLE_BANYANS,TEMPLE_BOUNDS,TEMPLE_GATE_X,TEMPLE_HALL,TEMPLE_PATHS,TEMPLE_PLANT_GARDENS,TEMPLE_GARDEN_SIGNS,TEMPLE_PLOTS,TEMPLE_GARDEN_GRID,TEMPLE_COURT_WALKS,
  TEMPLE_TOWER_PATH_END,TEMPLE_TOWER,TEMPLE_GUANYIN,TEMPLE_POND,TEMPLE_AXIAL_HALF_WIDTH,TEMPLE_OUTDOOR_WORSHIP,TEMPLE_PATH_BRANCHES,TEMPLE_LATERAL_PATH_END,templeBlocked} from './temple-layout.js?v=20261222-garden2';

function buildGardenSigns(root,{box,canvas,materials}){
  const styles=new Map();
  for(const sign of TEMPLE_GARDEN_SIGNS){
    const isBoard=sign.kind==='board',w=sign.width,h=sign.height;
    if(!styles.has(sign.kind)){
      const shape=new T.Shape(),x=w/2,y=h/2;
      if(isBoard){
        const r=.12;
        shape.moveTo(-x+r,-y);shape.lineTo(x-r,-y);shape.quadraticCurveTo(x,-y,x,-y+r);
        shape.lineTo(x,y-r);shape.quadraticCurveTo(x,y,x-r,y);shape.lineTo(-x+r,y);
        shape.quadraticCurveTo(-x,y,-x,y-r);shape.lineTo(-x,-y+r);shape.quadraticCurveTo(-x,-y,-x+r,-y);
      }else{
        shape.moveTo(-x,-y);shape.lineTo(x,-y);shape.lineTo(x-.20,0);shape.lineTo(x,y);
        shape.lineTo(-x,y);shape.lineTo(-x+.20,0);shape.lineTo(-x,-y);
      }
      const body=new T.ExtrudeGeometry(shape,{depth:.10,bevelEnabled:false,curveSegments:4});body.translate(0,0,-.05);
      const face=new T.ShapeGeometry(shape,4),uv=face.attributes.uv;
      for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)/w+.5,uv.getY(i)/h+.5);
      const texture=canvas(512,128,(ctx,width,height)=>{
        const gradient=ctx.createLinearGradient(0,0,0,height);
        gradient.addColorStop(0,isBoard?'#49321b':'#856237');gradient.addColorStop(1,isBoard?'#2f2114':'#614521');
        ctx.fillStyle=gradient;ctx.fillRect(0,0,width,height);
        ctx.strokeStyle='#e1c594';ctx.lineWidth=5;ctx.beginPath();
        if(isBoard)ctx.roundRect(6,6,width-12,height-12,24);
        else{ctx.moveTo(9,7);ctx.lineTo(width-9,7);ctx.lineTo(width-45,height/2);ctx.lineTo(width-9,height-7);ctx.lineTo(9,height-7);ctx.lineTo(45,height/2);ctx.closePath();}
        ctx.stroke();ctx.fillStyle='#fff0c7';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 48px sans-serif';
        if(isBoard){
          ctx.beginPath();ctx.arc(105,43,10,0,Math.PI*2);ctx.fill();
          ctx.beginPath();ctx.moveTo(105,50);ctx.lineTo(91,80);ctx.lineTo(119,80);ctx.closePath();ctx.fill();
          ctx.fillRect(87,79,36,7);
        }
        ctx.fillText(isBoard?'Vườn cờ':'Vườn trồng cây',isBoard?290:256,67,isBoard?315:415);
      });
      texture.anisotropy=4;
      styles.set(sign.kind,{body,face,material:new T.MeshBasicMaterial({map:texture,toneMapped:false})});
    }
    const {body,face,material}=styles.get(sign.kind),group=new T.Group();
    group.name=sign.id;group.position.set(sign.x,0,sign.z);group.rotation.y=sign.rotation;root.add(group);
    const panelY=1.73,postHeight=panelY-h/2+.035;
    for(const x of isBoard?[0]:[-w*.32,w*.32])box(group,materials.dark,x,postHeight/2,0,.13,postHeight,.09);
    const plaque=new T.Mesh(body,materials.wood);plaque.position.y=panelY;plaque.receiveShadow=true;group.add(plaque);
    for(const side of [-1,1]){
      const plate=new T.Mesh(face,material);plate.position.set(0,panelY,side*.052);plate.rotation.y=side<0?Math.PI:0;group.add(plate);
    }
  }
}

export function buildTempleGroundDetail(root,{box,mesh,batch,noise,canvas,materials}){
  buildGardenSigns(root,{box,canvas,materials});
  const soil=new T.MeshStandardMaterial({color:'#785846',roughness:1});
  soil.map=canvas(128,128,(g,w,h)=>{
    g.fillStyle='#bfa590';g.fillRect(0,0,w,h);
    for(let i=0;i<2100;i++){
      g.fillStyle=i%2?'#7d5c4488':'#e3c5aa85';const s=.7+noise(i+115)*1.4;
      g.fillRect(noise(i)*w,noise(i+27)*h,s,s*.71);
    }
  });
  soil.map.wrapS=soil.map.wrapT=T.RepeatWrapping;soil.map.repeat.set(5,5);
  const bed=new T.CylinderGeometry(1,1,.035,96);
  const mound=new T.LatheGeometry([[0,.015],[.77,.015],[.77,.045],[.68,.084],[.46,.105],[0,.105]].map(([r,y])=>new T.Vector2(r,y)),32);
  const cultivated=soil.clone();cultivated.color.set('#8b674c');
  const patchSoil=soil.clone();patchSoil.color.set('#ac7953');
  patchSoil.map=soil.map.clone();patchSoil.map.repeat.set(1.3,1.3);patchSoil.map.needsUpdate=true;
  const rim=new T.RingGeometry(9.06,9.15,96).rotateX(-Math.PI/2);
  const edging=new T.MeshStandardMaterial({color:'#b5a273',roughness:1,side:T.DoubleSide});
  for(const garden of TEMPLE_PLANT_GARDENS){
    const base=mesh(root,bed,cultivated,garden.x,.019,garden.z);
    base.name=garden.id+'-circular-soil';base.scale.set(garden.radius,1,garden.radius);base.receiveShadow=true;
    const edge=mesh(root,rim,edging,garden.x,.039,garden.z);edge.name=garden.id+'-boundary';
    const plots=TEMPLE_PLOTS.filter(plot=>plot.garden===garden.id);
    const patches=batch(root,mound,patchSoil,plots.map((plot,i)=>({x:plot.x,y:0,z:plot.z,ry:i*2.399,
      color:['#ddc2a8','#e6c8a9','#cfab8c','#c7a582','#d8b693'][i%5]})));
    patches.name=garden.id+'-cultivated-plots';patches.receiveShadow=true;
    const furrow=new T.RingGeometry(.52,.57,24).rotateX(-Math.PI/2);
    const furrowMaterial=new T.MeshStandardMaterial({color:'#725039',roughness:1,side:T.DoubleSide});
    const furrows=batch(root,furrow,furrowMaterial,plots.map(plot=>({x:plot.x,y:TEMPLE_GARDEN_GRID.soilTop+.002,z:plot.z})));
    furrows.name=garden.id+'-soil-furrows';furrows.receiveShadow=true;
  }
  const zones=new Map(),soilColor=['#4e682e','#426734','#56753b','#658049','#587544','#3f6138'];
  const ring=TEMPLE_POND.radius+TEMPLE_POND.pathWidth;
  for(let i=0;i<11_000;i++){
    const x=TEMPLE_BOUNDS.minX+1+noise(i*3+36)*(TEMPLE_GATE_X-TEMPLE_BOUNDS.minX-2);
    const z=TEMPLE_BOUNDS.minZ+1+noise(i*3+997)*(-2*TEMPLE_BOUNDS.minZ-2);
    const d=Math.hypot(x-TEMPLE_POND.x,z),axis=Math.abs(z)<TEMPLE_AXIAL_HALF_WIDTH+.29&&x>TEMPLE_PATHS.hallEnd;
    const cross=Math.abs(x-TEMPLE_POND.x)<3.42&&(z>0?z<TEMPLE_LATERAL_PATH_END+.2:z> -TEMPLE_TOWER_PATH_END-.2);
    const trail=TEMPLE_PATH_BRANCHES.some(p=>{
      const [along,cross]=p.axis==='x'?[x,z]:[z,x];
      return Math.abs(p.center-cross)<p.halfWidth+.27&&along>Math.min(p.from,p.to)-.18&&along<Math.max(p.from,p.to)+.18;
    });
    const platform=[TEMPLE_GUANYIN,TEMPLE_TOWER].some(p=>Math.hypot(x-p.x,z-p.z)<p.platformRadius+.38);
    const court=x>TEMPLE_OUTDOOR_WORSHIP.minX-1.5&&x<TEMPLE_OUTDOOR_WORSHIP.maxX+.4&&Math.abs(z)<TEMPLE_OUTDOOR_WORSHIP.maxZ+.4;
    const courtPaths=TEMPLE_COURT_WALKS.some(p=>{
      const [along,across]=p.axis==='x'?[x,z]:[z,x];
      return along>p.from-.18&&along<p.to+.18&&Math.abs(across-p.center)<p.halfWidth+.24;
    });
    if(axis||cross||trail||platform||court||courtPaths||d<ring+.26||templeBlocked(x,z,.15)||x<TEMPLE_HALL.front&&x>TEMPLE_HALL.back&&Math.abs(z)<TEMPLE_HALL.halfWidth+.4||
      TEMPLE_PLANT_GARDENS.some(g=>Math.hypot(x-g.x,z-g.z)<g.radius+.25)||
      TEMPLE_BANYANS.some(tree=>Math.hypot(x-tree.x,z-tree.z)<7.22))continue;
    const key=[Math.floor(x/18),Math.floor(z/18)].join('|');
    if(!zones.has(key))zones.set(key,[]);
    const size=.64+noise(i+77)*.66;
    zones.get(key).push({x,z,y:.003,ry:noise(i+12)*6.28,sx:size,sy:size*.77,sz:size,color:soilColor[i%soilColor.length]});
  }
  const geometry=new T.BufferGeometry(),positions=[],indices=[];
  for(let i=0;i<5;i++){
    const a=i*2.4,dx=Math.cos(a),dz=Math.sin(a),r=.028+i*.004,k=positions.length/3;
    positions.push(-dz*r,0,dx*r,dz*r,0,-dx*r,dx*.12,.13+i*.013,dz*.12);
    indices.push(k,k+1,k+2);
  }
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));geometry.setIndex(indices);geometry.computeVertexNormals();
  const wind={value:0},grass=new T.MeshStandardMaterial({color:'#ffffff',roughness:1,side:T.DoubleSide});
  grass.onBeforeCompile=shader=>{
    shader.uniforms.grassTime=wind;
    shader.vertexShader='uniform float grassTime;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\ntransformed.x += sin(grassTime*1.8+instanceMatrix[3].x*.22+instanceMatrix[3].z*.27)*transformed.y*.27;');
  };
  const patches=[...zones.values()].map(poses=>batch(root,geometry,grass,poses));
  return function update(seconds,camera,lightweight){
    wind.value=seconds;
    for(const patch of patches){const p=patch.boundingSphere.center;patch.visible=Math.hypot(camera.x-p.x,camera.z-p.z)<(lightweight?28:44);}
  };
}
