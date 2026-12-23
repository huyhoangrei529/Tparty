import * as T from 'three';
import {makeTempleProduct} from './temple-merch-models.js?v=20261221-01';
import {gearEffects} from './temple-gear-models.js?v=20261218-06';

// Used by the asset builder. The Shop keeps using the live avatar preview
// for try-ons, but product cards need only the generated image.
export function createTempleThumbnailRenderer(){
  const renderer=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});
  renderer.setSize(180,160,false);renderer.setClearColor(0,0);
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(29,180/160,.1,30);
  const key=new T.DirectionalLight('#ffe8c5',2.7);key.position.set(2.6,4,2.8);
  const rim=new T.DirectionalLight('#c5def5',1.05);rim.position.set(-3,1,-3);
  scene.add(key,rim,new T.HemisphereLight('#fff0dc','#a08570',1.75));
  const webp=canvas=>new Promise((resolve,reject)=>canvas.toBlob(blob=>{
    if(blob?.type==='image/webp')resolve(blob);else reject(new Error('WebP encoding unavailable'));
  },'image/webp',.85));
  return {
    fallback(){
      const canvas=document.createElement('canvas');canvas.width=180;canvas.height=160;
      const ctx=canvas.getContext('2d');ctx.strokeStyle='#d9bc83';ctx.lineWidth=3;
      ctx.lineCap='round';ctx.lineJoin='round';
      ctx.beginPath();
      ctx.moveTo(90,101);ctx.bezierCurveTo(69,87,70,68,90,51);ctx.bezierCurveTo(110,68,111,87,90,101);
      for(const side of [-1,1]){
        ctx.moveTo(90,101);ctx.bezierCurveTo(90+45*side,105,90+49*side,77,90+49*side,65);
        ctx.quadraticCurveTo(90+19*side,68,90+9*side,84);
      }
      ctx.moveTo(56,112);ctx.quadraticCurveTo(90,124,124,112);ctx.stroke();
      return webp(canvas);
    },
    async draw(item){
      const model=makeTempleProduct(item);
      const effects=(item.premium||item.kind==='cloud')?gearEffects(model,item):null;
      try{
        const bounds=new T.Box3().setFromObject(model),center=bounds.getCenter(new T.Vector3()),size=bounds.getSize(new T.Vector3());
        const distance=Math.max(size.x,size.y,size.z)*2.62;
        const height=item.kind==='cushion'||item.kind==='cloud'?.75:item.kind==='robe'?.16:.27;
        camera.position.copy(center).add(new T.Vector3(.30,height,1).normalize().multiplyScalar(distance));
        camera.lookAt(center);scene.add(model);effects?.update(.87,3);renderer.render(scene,camera);
        return await webp(renderer.domElement);
      }finally{
        effects?.dispose();
        model.removeFromParent();
        const geometries=new Set(),materials=new Set(),textures=new Set();
        model.traverse(object=>{
          if(object.geometry)geometries.add(object.geometry);
          if(object.isInstancedMesh)object.dispose();
          for(const material of Array.isArray(object.material)?object.material:[object.material]){
            if(!material)continue;
            materials.add(material);if(material.map)textures.add(material.map);
          }
        });
        for(const resource of [...geometries,...materials,...textures])resource.dispose();
      }
    },
    dispose(){renderer.dispose();renderer.forceContextLoss();}
  };
}
