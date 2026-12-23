export const LOTUS_REACH=1.65;
export function nearbyTempleLotus(flowers,point,now=Date.now()){
  return flowers.filter(f=>(f.expiresAt==null||f.expiresAt>now)&&Math.hypot(f.x-point.x,f.z-point.z)<=LOTUS_REACH)
    .sort((a,b)=>Math.hypot(a.x-point.x,a.z-point.z)-Math.hypot(b.x-point.x,b.z-point.z))[0]??null;
}
