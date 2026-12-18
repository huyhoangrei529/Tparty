import * as THREE from 'three';
import {meditationPainting,woodGrain} from './meditation-surfaces.js?v=20261207-04';
import {MEDITATION_SECONDARY_ALTAR} from './meditation-layout.js?v=20261207-04';

export function addMeditationPaintings(parent,box,{wallX,centerZ,mainY,sideY,wood,trim,mainScale=1,sideScale=1,sideOffset=MEDITATION_SECONDARY_ALTAR.offset}){
  wood??=new THREE.MeshStandardMaterial({color:'#663b29',roughness:.86,emissive:'#663b29',emissiveIntensity:.27,map:woodGrain()});
  trim??=new THREE.MeshStandardMaterial({color:'#bd9255',roughness:.74,emissive:'#bd9255',emissiveIntensity:.29});
  const mural=new THREE.MeshBasicMaterial({map:meditationPainting(true),color:'#f4e4d5'});
  const width=MEDITATION_SECONDARY_ALTAR.tiers[0].width;
  const sideMural=new THREE.MeshBasicMaterial({map:meditationPainting(false,Math.round((width-.30)*800/5.42)),color:'#f0ddc9'});
  function picture(name,x,y,z,w,h,material){
    const mesh=new THREE.Mesh(new THREE.PlaneGeometry(w,h),material);
    mesh.name=name;mesh.position.set(x,y,z);mesh.rotation.y=Math.PI/2;parent.add(mesh);
  }
  box(wallX+.27,mainY,centerZ,.23,8.77*mainScale,17.30*mainScale,wood);
  box(wallX+.41,mainY,centerZ,.11,8.47*mainScale,16.94*mainScale,trim);
  picture('Tranh hoa sen chính sau bàn thờ',wallX+.478,mainY,centerZ,16.50*mainScale,8.10*mainScale,mural);
  for(const side of [-1,1]){
    const z=centerZ+side*sideOffset;
    box(wallX+.065,sideY,z,.13,5.72*sideScale,width*sideScale,wood).name='Khung tranh bàn thờ phụ';
    picture('Tranh hoa sen hai bên',wallX+.134,sideY,z,(width-.30)*sideScale,5.42*sideScale,sideMural);
  }
}
