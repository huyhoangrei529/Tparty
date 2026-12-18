import * as THREE from 'three';

export function addPlazaLampHead(lamp,scale,{iron,trim,glass},turned,beam){
  const chamber = new THREE.Mesh(new THREE.CylinderGeometry(.43*scale,.26*scale,.68*scale,6),glass);
  chamber.position.y=5.09*scale;
  lamp.add(chamber);
  turned([[.18,4.72],[.29,4.75],[.29,4.8]],trim,6);
  turned([[.45,5.41],[.48,5.46],[.52,5.49],[.49,5.55],[.36,5.59],[.17,5.71],[.09,5.74]],iron,6);
  turned([[.11,5.69],[.14,5.77],[.10,5.83],[.055,5.84],[.04,5.94],[0,6]],trim);
  for(let i=0;i<6;i++){
    const angle=i*Math.PI/3;
    beam(lamp,new THREE.Vector3(.263*Math.sin(angle),4.77,.263*Math.cos(angle)).multiplyScalar(scale),
      new THREE.Vector3(.434*Math.sin(angle),5.43,.434*Math.cos(angle)).multiplyScalar(scale),.035*scale,iron);
  }
}
