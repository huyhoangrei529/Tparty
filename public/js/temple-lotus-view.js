import * as T from 'three';
import {nearbyTempleLotus} from './temple-lotus-layout.js';

export function buildTempleLotusView(root){
  const geometry=new T.SphereGeometry(1,10,7),transform=new T.Object3D(),batches={};
  for(const [type,capacity,petal,center] of [['gold',10,'#f4d66d','#bd964e'],['red',5,'#d52b48','#f0ad45']]){
    const petals=new T.InstancedMesh(geometry,new T.MeshStandardMaterial({color:petal,roughness:.85,emissive:petal,emissiveIntensity:.22}),capacity*7);
    const cores=new T.InstancedMesh(geometry,new T.MeshStandardMaterial({color:center,roughness:.9}),capacity);
    for(const mesh of [petals,cores]){
      mesh.name='collectible-lotus-'+type;mesh.count=0;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);root.add(mesh);
    }
    batches[type]={petals,cores};
  }
  let flowers=[],nextExpiry=Infinity;
  function rebuild(now){
    const active=flowers.filter(f=>f.expiresAt==null||f.expiresAt>now);
    nextExpiry=active.reduce((at,f)=>Math.min(at,f.expiresAt??Infinity),Infinity);
    for(const [type,{petals,cores}] of Object.entries(batches)){
      const group=active.filter(f=>f.type===type);
      for(const [index,f] of group.entries()){
        for(let i=0;i<7;i++){
          const angle=i*Math.PI*2/7;
          transform.position.set(f.x+Math.cos(angle)*.17,f.y+.165,f.z+Math.sin(angle)*.17);
          transform.scale.set(.18,.105,.145);transform.rotation.set(0,-angle,.22);transform.updateMatrix();
          petals.setMatrixAt(index*7+i,transform.matrix);
        }
        transform.position.set(f.x,f.y+.255,f.z);transform.scale.set(.115,.075,.115);transform.rotation.set(0,0,0);transform.updateMatrix();
        cores.setMatrixAt(index,transform.matrix);
      }
      petals.count=group.length*7;cores.count=group.length;
      for(const mesh of [petals,cores]){mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();}
    }
  }
  function sync(next,now=Date.now()){flowers=next??[];rebuild(now);}
  function update(now){if(now>=nextExpiry)rebuild(now);}
  function dispose(){for(const pair of Object.values(batches))for(const mesh of Object.values(pair)){mesh.removeFromParent();mesh.material.dispose();mesh.dispose();}geometry.dispose();}
  return {sync,update,nearby:(point,now)=>nearbyTempleLotus(flowers,point,now),dispose};
}
