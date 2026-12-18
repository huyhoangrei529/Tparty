import * as T from 'three';
import {TEMPLE_BANYANS,TEMPLE_BOUNDS,TEMPLE_GATE_X,TEMPLE_HALL,TEMPLE_PATHS,TEMPLE_PLANT_GARDENS,TEMPLE_PLOTS,TEMPLE_GARDEN_DECOR,TEMPLE_COURT_WALKS,
  TEMPLE_TOWER_PATH_END,TEMPLE_TOWER,TEMPLE_GUANYIN,TEMPLE_POND,TEMPLE_AXIAL_HALF_WIDTH,TEMPLE_OUTDOOR_WORSHIP,TEMPLE_PATH_BRANCHES,TEMPLE_LATERAL_PATH_END,templeBlocked} from './temple-layout.js?v=20261216-08';

export function buildTempleGroundDetail(root,{box,mesh,batch,noise,canvas,materials}){
  const soil=new T.MeshStandardMaterial({color:'#785846',roughness:1});
  soil.map=canvas(128,128,(g,w,h)=>{
    g.fillStyle='#bfa590';g.fillRect(0,0,w,h);
    for(let i=0;i<2100;i++){
      g.fillStyle=i%2?'#7d5c4488':'#e3c5aa85';const s=.7+noise(i+115)*1.4;
      g.fillRect(noise(i)*w,noise(i+27)*h,s,s*.71);
    }
  });
  soil.map.wrapS=soil.map.wrapT=T.RepeatWrapping;soil.map.repeat.set(5,5);
  const rope=new T.MeshStandardMaterial({color:'#b18f58',roughness:.98});
  const pole=new T.CylinderGeometry(.105,.14,.84,9);
  const coverGeometry=new T.IcosahedronGeometry(1,0),coverMaterial=new T.MeshStandardMaterial({roughness:.97});
  for(const garden of TEMPLE_PLANT_GARDENS){
    const {x,z,halfX:w,halfZ:d,side:s}=garden,entry=z-s*d;
    box(root,soil,x,.008,z,w*2,.018,d*2,true);
    const segments=[[[x-w,entry],[x-w,z+s*d]],[[x-w,z+s*d],[x+w,z+s*d]],
      [[x+w,z+s*d],[x+w,entry]],[[x-w,entry],[x-1.4,entry]],[[x+1.4,entry],[x+w,entry]]];
    const posts=new Map();
    for(const [[ax,az],[bx,bz]] of segments){
      const steps=Math.ceil(Math.hypot(bx-ax,bz-az)/2.05);
      let previous;
      for(let i=0;i<=steps;i++){
        const t=i/steps,px=ax+(bx-ax)*t,pz=az+(bz-az)*t;
        posts.set([px.toFixed(3),pz.toFixed(3)].join('|'),{x:px,y:.42,z:pz});
        if(previous){
          const a=new T.Vector3(...previous),b=new T.Vector3(px,.63,pz),dip=a.clone().lerp(b,.50);dip.y-=.18;
          mesh(root,new T.TubeGeometry(new T.CatmullRomCurve3([a,dip,b]),8,.034,5),rope);
        }
        previous=[px,.63,pz];
      }
    }
    batch(root,pole,materials.wood,[...posts.values()]);
    for(const p of TEMPLE_PLOTS.filter(p=>p.garden===garden.id)){
      const patch=mesh(root,new T.CylinderGeometry(.86,1.02,.10,16),soil,p.x,.067,p.z);patch.name=p.id;
      for(const sign of [-1,1])box(root,materials.wood,p.x+sign*1.12,.065,p.z,.10,.13,2.22);
    }
    const cover=[],gardenPlots=TEMPLE_PLOTS.filter(p=>p.garden===garden.id);
    for(let gx=-w+.64;gx<w-.46;gx+=.56)for(let gz=-d+.61;gz<d-.49;gz+=.57){
      const key=x+gx*19+gz*31,dx=gx+(noise(key+11)-.5)*.24,dz=gz+(noise(key+51)-.5)*.23;
      if(gardenPlots.every(plot=>Math.abs(plot.x-x-dx)>.98)||Math.abs(dx)<.59&&dz*s< -d+.98)continue;
      const scale=.17+noise(key+26)*.23;
      cover.push({x:x+dx,y:.06+noise(key+8)*.045,z:z+dz,sx:scale*1.1,sy:scale*.35,sz:scale,
        color:['#315d3f','#406d45','#557c43','#618644','#72934c'][Math.floor(noise(key+17)*5)]});
    }
    batch(root,coverGeometry,coverMaterial,cover);
    const foliage=[],trunks=[],buds=[],pots=[];
    for(const plot of TEMPLE_PLOTS.filter(p=>p.garden===garden.id)){
      // Compact groundcover surrounds the planting point without filling the walking lanes.
      for(let i=0;i<10;i++){
        const seed=plot.x*11+plot.z*7+i,angle=i*2.399963;
        const r=.19+noise(seed)*.53,x=plot.x+Math.cos(angle)*r,z=plot.z+Math.sin(angle)*r;
        const size=.24+noise(seed+28)*.21,height=.27+noise(seed+73)*.44;
        trunks.push({x,y:height/2+.08,z,sy:height,sx:.55,sz:.55});
        foliage.push({x,y:height+.07,z,sx:size,sy:size*.77,sz:size,color:['#426c41','#537c40','#69924d','#81975b'][i%4]});
        if(i%3===0)buds.push({x,y:height+size*.65,z,sx:.13,sy:.114,sz:.13,color:i%2?'#d49b99':'#e4bd66'});
      }
    }
    for(const p of TEMPLE_GARDEN_DECOR.filter(p=>p.garden===garden.id)){
      const seed=p.seed,kind=seed%4,h=[.68,1.46,1.24,.94][kind]+noise(seed+54)*.41;
      if(kind===0)pots.push({...p,y:.187,sx:.95,sy:1,sz:.95});
      trunks.push({...p,y:h/2+(kind===0?.16:.02),sy:h,sx:kind===0?.40:1,sz:kind===0?.40:1});
      for(let i=0;i<9;i++){
        const a=i*2.399+seed,r=.09+noise(i+seed*3)*.44,y=h+.11*noise(i+seed*73),size=kind===0?.18:.34;
        const pos={x:p.x+Math.cos(a)*r,y,z:p.z+Math.sin(a)*r,sx:size*1.20,sy:size*.68,sz:size,
          color:['#518553','#69944d','#3b754b','#5d8345'][(seed+i)%4]};foliage.push(pos);
        if(i%2===0&&(kind===0||kind===2))buds.push({...pos,y:y+.17,sx:.088,sy:.106,sz:.081,color:kind===0?'#dc839d':'#d7a477'});
      }
    }
    const standard=color=>new T.MeshStandardMaterial({color,roughness:.91});
    batch(root,new T.CylinderGeometry(.049,.071,1,8),standard('#6b543a'),trunks);
    batch(root,new T.CylinderGeometry(.33,.25,.35,12),standard('#77939f'),pots);
    const leaves=new T.SphereGeometry(1,9,6),tint=standard('#ffffff');
    batch(root,leaves,tint,foliage);batch(root,leaves,tint,buds);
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
      TEMPLE_PLANT_GARDENS.some(g=>Math.abs(x-g.x)<g.halfX+.25&&Math.abs(z-g.z)<g.halfZ+.25)||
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
