export const TEMPLE_CLOUD_TRANSITION=420;

export const cloudClearance=item=>[.63,.78,.98][item?.tier??0];

export function cloudLift(ride,time){
  if(!ride)return 0;
  const progress=at=>Math.min(1,Math.max(0,(time-at)/TEMPLE_CLOUD_TRANSITION));
  const eased=t=>t*t*(3-2*t);
  return eased(progress(ride.start))*(ride.end==null?1:1-eased(progress(ride.end)));
}

export const cloudIsMounted=ride=>Boolean(ride&&ride.end==null);
