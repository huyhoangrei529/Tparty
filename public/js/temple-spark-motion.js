export const templeSparkAge=(time,phase,duration)=>(time/duration+phase)%1;
export const templeSparkFade=age=>Math.sin(Math.PI*age)**1.5;
