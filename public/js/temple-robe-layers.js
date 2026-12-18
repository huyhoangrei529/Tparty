import * as T from 'three';

const lift=T.MathUtils.smoothstep;
export const bodiceWidth=y=>.285+.035*lift(y,-.23,.25)-.045*lift(y,.24,.32);
export const bodiceDepth=y=>.179+.019*lift(y,-.23,.145)-.089*lift(y,.23,.32);
export function bodiceFront(x,y){
  return bodiceDepth(y)*Math.max(0,1-(Math.abs(x)/bodiceWidth(y))**3.125)**.275;
}
export function bodiceNeckDrop(x,y,facing){
  const height=T.MathUtils.clamp((y-.121)/.204,0,1);
  return .147*height*(1-lift(Math.abs(x),.005,.156))*lift(facing,.35,.97);
}

// Both faces and the perimeter are sewn together. Bands along the neckline
// and scalloped edge use the same tessellation as the cloth.
function sewnCloth(sample,rows,columns,edge){
  const positions=[],indices=[],bound=[];
  const faceSize=(rows.length+1)*(columns+1);
  for(const side of [1,-1]){
    const base=side===1?0:faceSize;
    for(let j=0;j<rows.length+1;j++)for(let i=0;i<=columns;i++){
      const v=rows[j]??1,u=i/columns*2-1;
      positions.push(...sample(u,v,side));
      if(j===rows.length||i===columns)continue;
      const a=base+j*(columns+1)+i,b=a+columns+1;
      const band=edge&&(j===0||j===rows.length-1||i===0||i===columns-1);
      const triangles=band?bound:indices;
      if(side===1)triangles.push(a,b,a+1,a+1,b,b+1);
      else triangles.push(a,a+1,b,a+1,b+1,b);
    }
  }
  const seam=(a,b,reverse=false)=>reverse?
    bound.push(a,b,a+faceSize,b,b+faceSize,a+faceSize):
    bound.push(a,a+faceSize,b,b,a+faceSize,b+faceSize);
  for(let i=0;i<columns;i++){seam(i,i+1);seam(rows.length*(columns+1)+i,rows.length*(columns+1)+i+1,true);}
  for(let j=0;j<rows.length;j++){
    const i=j*(columns+1);seam(i,i+columns+1,true);seam(i+columns,i+2*columns+1);
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));geometry.setIndex(indices.concat(bound));
  if(edge){geometry.addGroup(0,indices.length,0);geometry.addGroup(indices.length,bound.length,1);}
  geometry.computeVertexNormals();return geometry;
}

export function createTempleUnderRobe(color){
  const geometry=sewnCloth((u,v,face)=>{
    const y=.326-.238*v-.025*(1-u*u)*(1-v),x=u*(.156-.098*v);
    return [x,y,bodiceFront(x,y)-.009+face*.0038];
  },[0,.09,.24,.39,.58,.76,.94],16,false);
  const lining=new T.Mesh(geometry,new T.MeshStandardMaterial({color,roughness:.96,side:T.DoubleSide}));
  lining.name='temple-robe-underlayer';return lining;
}

function chestShape(config,rear){
  return (u,v,face)=>{
    const dx=Math.abs(u),lobes=1-Math.cos((u+1)*Math.PI*config.lobes),end=Math.pow(lobes*.5,.67);
    const x=u*config.width*(.68+.47*Math.sin(v*Math.PI*.72));
    const collar=.326-.052*(1-dx*dx);
    const y=collar-v*((rear?.70:1)*config.length+(rear?.50:1)*config.scallop*end);
    const fold=.010*end*v*v+.007*Math.sin(Math.PI*v)*(1-u*u);
    return [x,y,(rear?-1:1)*(bodiceFront(x,y)+(rear?.013:.027)+fold+face*.0042)];
  };
}

function embroidery(form,sample){
  const positions=[],indices=[];
  for(const [center,row,scale] of [[0,.46,1],[-.57,.62,.68],[.57,.62,.68]]){
    const project=([x,y],offset=0)=>sample(center+x*.17*scale+offset,row+y*.16*scale,1.43);
    for(let i=1;i<form.points.length;i++){
      const a=form.points[i-1],b=form.points[i],dx=b[0]-a[0],dy=b[1]-a[1],length=Math.hypot(dx,dy)||1;
      const nx=-dy/length*.012,ny=dx/length*.012,base=positions.length/3;
      positions.push(...project([a[0],a[1]+ny],nx),...project([a[0],a[1]-ny],-nx),
        ...project([b[0],b[1]+ny],nx),...project([b[0],b[1]-ny],-nx));
      indices.push(base,base+1,base+2,base+1,base+3,base+2);
    }
  }
  const geo=new T.BufferGeometry();geo.setIndex(indices);
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.computeVertexNormals();return geo;
}

export function createTempleChestPanel(config){
  const group=new T.Group();group.name='temple-robe-chest-panel';
  group.userData.motif=config.motif.name;
  const fabric=new T.MeshStandardMaterial({color:config.color,roughness:.77,side:T.DoubleSide});
  const thread=new T.MeshStandardMaterial({color:config.edge,roughness:.71,metalness:.11,side:T.DoubleSide});
  const rows=[0,.045,.14,.29,.43,.57,.70,.82,.91,.968];
  for(const rear of [false,true]){
    const sample=chestShape(config,rear);
    const panel=new T.Mesh(sewnCloth(sample,rows,32,true),[fabric,thread]);
    panel.name=rear?'temple-robe-nape-panel':'temple-robe-front-chest-panel';
    group.add(panel);
    group.add(new T.Mesh(embroidery(config.motif,sample),thread));
  }
  for(const side of [-1,1]){
    // Short shoulder seams connect the front and back of the yếm across the robe.
    const path=new T.CatmullRomCurve3([[-.112,.304],[0,.316],[.112,.304]].map(([z,y])=>new T.Vector3(side*.158,y,z)));
    group.add(new T.Mesh(new T.TubeGeometry(path,9,.010,5,false),thread));
  }
  return group;
}
