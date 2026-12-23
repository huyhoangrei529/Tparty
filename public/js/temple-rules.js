export const TEMPLE_SWEEP_PLAYERS=4,TEMPLE_SWEEP_MS=30_000,TEMPLE_LEAF_COOLDOWN=15_000,TEMPLE_TOOL_COOLDOWN=10_000;
export const TEMPLE_RIBBON_LIFETIME=172_800_000;
export const TEMPLE_SHAKE_TARGET=.81,TEMPLE_FISH_CAST_MS=3400;
export const TEMPLE_BELL_IMPACT=4000,TEMPLE_RIBBON_ATTACH=4300,TEMPLE_INCENSE_PLACE=6370;
export const TEMPLE_DRUM_STRIKES=[
  {at:1980,sides:[1],accent:.78},{at:2680,sides:[0],accent:.80},
  {at:3290,sides:[1],accent:.90},{at:3820,sides:[0],accent:.88},
  {at:4250,sides:[1],accent:.92},{at:4620,sides:[0],accent:.89},
  {at:5050,sides:[0,1],accent:1}
];
export const TEMPLE_DRUM_IMPACT=TEMPLE_DRUM_STRIKES[0].at;
export const TEMPLE_SWEEP_READY=1850,TEMPLE_SWEEP_RETURN=1260;
export const TEMPLE_INCENSE_IGNITE=2190;

export const TEMPLE_LANTERN_CONTACT=2440;
export const DEFAULT_TEMPLE_LANTERN_LIFETIME=86_400_000;
export const ALTAR_OFFERING_CONTACT={candle:2840,flowers:2430};
export const templeGrowth=(plant,now)=>Math.max(0,Math.min(1,(now-plant.plantedAt)/Math.max(1,plant.growthMs)));
// The visual cycle finishes after 90 minutes of a 24-hour life. Shorter legacy
// lifetimes keep the same proportions so every plant can reach maturity.
export const templePlantVisualGrowth=(plant,now)=>templeGrowth({...plant,growthMs:Math.min(90*60_000,Math.max(1,plant.growthMs??86_400_000)/16)},now);
export const templePlantGrowthStage=progress=>progress<1/6?0:progress<.5?1:progress<1?2:3;


export const TEMPLE_FISH_HOOK_MS=1050,TEMPLE_FISH_FIGHT_MS=18_000;
const unit=value=>Math.max(0,Math.min(1,value));
export function templeFishingPhase(action,now){
  if(action.returnAt!=null)return 'stow';
  if(action.fishReady)return action.fishReady;
  if(action.lostAt!=null)return now-action.lostAt<560?'escaped':'lost';
  if(action.resultAt!=null)return 'caught';
  if(action.hookedAt!=null)return 'fight';
  if(now<action.performAt+TEMPLE_FISH_CAST_MS)return 'cast';
  if(now>=action.biteAt)return 'bite';
  if(now>=action.biteAt-1240&&now<action.biteAt-850)return 'nibble';
  return 'wait';
}
export function templeFishingZone(elapsed,seed){
  const time=elapsed/1000;
  const surge=Math.sin(time*1.26+seed)>.72;
  const center=.50+.19*Math.sin(time*1.44+seed)+.108*Math.sin(time*(surge?3.2:2.1)+seed*.81)*(surge?1.35:1);
  return {center,width:surge?.216:.287,surge};
}
export function templeAdvanceFishing(state,hookedAt,now,seed){
  let {cursor,progress,tension,held,at}=state;
  for(;at<now;){
    const step=Math.min(35,now-at);at+=step;
    const {center,width}=templeFishingZone(at-hookedAt,seed);
    cursor=unit(cursor+(held?.46:-.38)*step/1000);
    const aligned=Math.abs(cursor-center)<=width/2;
    progress=unit(progress+(aligned?.26:-.087)*step/1000);
    tension=unit(tension+(aligned?-.61:.31)*step/1000);
    if(progress>=1||tension>=1)break;
  }
  return {cursor,progress,tension,held,at};
}
export const TEMPLE_PATRIARCH_START=1450;
export const TEMPLE_PATRIARCH_BOW_TIMING=Object.freeze([790,560,920]);
export const TEMPLE_PATRIARCH_CYCLE=TEMPLE_PATRIARCH_BOW_TIMING.reduce((sum,ms)=>sum+ms,0);
