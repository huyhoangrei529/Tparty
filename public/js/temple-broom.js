import * as T from 'three';

const handle=new T.CylinderGeometry(.026,.033,1.63,9).translate(0,1.05,0);
const handleMaterial=new T.MeshStandardMaterial({color:'#997041',roughness:.91});
const bindingMaterial=new T.MeshStandardMaterial({color:'#4c3728',roughness:1});
const binding=new T.TorusGeometry(.080,.012,5,16).rotateX(Math.PI/2);
const strandMaterial=new T.MeshStandardMaterial({vertexColors:true,roughness:1});
let straw;

function strawGeometry(){
  const positions=[],colors=[],indices=[],color=new T.Color();
  for(let i=0;i<132;i++){
    const a=i*2.39996,spread=Math.sqrt((i+.5)/132),x=Math.cos(a)*spread,z=Math.sin(a)*spread;
    const variation=(Math.sin(i*19.31)+1)/2,start=positions.length/3;
    color.set(['#b38754','#957144','#c2a06a','#98764b','#78583a'][i%5]);
    for(let row=0;row<=4;row++){
      const t=row/4,fan=t*t,rx=x*(.061+.208*fan)+.020*Math.sin(t*4+i),rz=z*(.044+.073*fan);
      const y=.43-(.35+.059*variation)*t,rad=(.011+.005*variation)*(1-.79*t);
      for(let j=0;j<4;j++){
        const b=j*Math.PI/2;
        positions.push(rx+Math.cos(b)*rad,y,rz+Math.sin(b)*rad);
        colors.push(color.r,color.g,color.b);
        if(row<4){const k=start+row*4+j,n=k-j+(j+1)%4;indices.push(k,n,k+4,n,n+4,k+4);}
      }
    }
  }
  const result=new T.BufferGeometry();result.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  result.setAttribute('color',new T.Float32BufferAttribute(colors,3));result.setIndex(indices);result.computeVertexNormals();
  return result;
}

export function buildTempleBroom(parent){
  const broom=new T.Group();broom.name='Chổi sợi buộc cán tre';parent.add(broom);
  broom.add(new T.Mesh(handle,handleMaterial),new T.Mesh(straw??=strawGeometry(),strandMaterial));
  for(let i=0;i<5;i++){
    const tie=new T.Mesh(binding,bindingMaterial);tie.position.y=.347+i*.024;tie.scale.set(1,1,.72);broom.add(tie);
  }
  return broom;
}
