export const TEMPLE_SKY_SEED=127869;
const DAY_MS=86_400_000,VIETNAM_OFFSET=7*3_600_000;
const radians=Math.PI/180, latitude=16.07*radians,longitude=108.22;
const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
const smooth=(min,max,value)=>{
  const t=clamp((value-min)/(max-min),0,1);
  return t*t*(3-2*t);
};

export function sampleTempleAtmosphere(serverTime){
  // A fixed reference near Da Nang keeps the seasonal solar estimate identical for every client.
  const localTime=serverTime+VIETNAM_OFFSET;
  const date=new Date(localTime);
  const day=(localTime-Date.UTC(date.getUTCFullYear(),0,1))/DAY_MS;
  const localHours=(localTime%DAY_MS+DAY_MS)%DAY_MS/3_600_000;
  const season=2*Math.PI*(day-1)/365.2422;
  const declination=.006918-.399912*Math.cos(season)+.070257*Math.sin(season)
    -.006758*Math.cos(2*season)+.000907*Math.sin(2*season)-.002697*Math.cos(3*season)+.00148*Math.sin(3*season);
  const equation=229.18*(.000075+.001868*Math.cos(season)-.032077*Math.sin(season)
    -.014615*Math.cos(2*season)-.040849*Math.sin(2*season));
  const hourAngle=(localHours*60+equation+4*(longitude-105)-720)*Math.PI/720;
  const cosDeclination=Math.cos(declination),sinDeclination=Math.sin(declination);
  const sun=[-cosDeclination*Math.sin(hourAngle),
    Math.sin(latitude)*sinDeclination+Math.cos(latitude)*cosDeclination*Math.cos(hourAngle),
    Math.sin(latitude)*cosDeclination*Math.cos(hourAngle)-Math.cos(latitude)*sinDeclination];
  const elevation=Math.asin(clamp(sun[1],-1,1))/radians;
  // The full moon follows a slow authored arc so it is present even on moonless calendar nights.
  const moonPhase=(localHours-1.5)*Math.PI/12;
  const moonAltitude=.40+.27*Math.cos(moonPhase),moonAzimuth=.16+.90*Math.sin(moonPhase);
  const moon=[-Math.cos(moonAltitude)*Math.cos(moonAzimuth),Math.sin(moonAltitude),
    Math.cos(moonAltitude)*Math.sin(moonAzimuth)];
  return {localHours,elevation,sun,moon,night:1-smooth(-14,2,elevation),
    moonlight:1-smooth(-10,0,elevation),stars:1-smooth(-16,-2,elevation),
    lanterns:1-smooth(-8,.5,elevation),daylight:smooth(-7,18,elevation),
    cloudOpacity:.96*smooth(-13,1,elevation)+.055};
}

export function createTempleSkyRandom(seed){
  return ()=>{
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return seed/4294967296;
  };
}
