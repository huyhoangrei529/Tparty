import {TEMPLE_POND} from './temple-layout.js?v=20261218-07';

export const KOI_COUNT=16;
export function sampleTempleKoi(index,seconds){
  const lane=index%4,slot=Math.floor(index/4),turn=lane%2===0?1:-1;
  const angularSpeed=turn*(.14+lane*.028);
  const angle=slot*Math.PI/2+lane*.44+seconds*angularSpeed;
  const wave=seconds*.49+slot*1.7+lane;
  const radius=2.45+lane*1.65+.26*Math.sin(wave),radialSpeed=.1274*Math.cos(wave);
  const cos=Math.cos(angle),sin=Math.sin(angle);
  const x=TEMPLE_POND.x+cos*radius,z=TEMPLE_POND.z+sin*radius;
  const yaw=Math.atan2(cos*radialSpeed-sin*radius*angularSpeed,sin*radialSpeed+cos*radius*angularSpeed);
  return {x,z,y:-.54-.074*Math.sin(wave+lane),yaw,tail:Math.sin(seconds*6.5+index*1.43),size:.77+(index*7%5)*.078};
}
