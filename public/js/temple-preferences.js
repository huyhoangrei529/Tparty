const detail=[
  {quality:'performance',ratio:.70,shadow:512,anisotropy:2},
  {quality:'performance',ratio:1,shadow:768,anisotropy:4},
  {quality:'high',ratio:1.40,shadow:1280,anisotropy:8},
  {quality:'high',ratio:2,shadow:2048,anisotropy:12}
];
export const TEMPLE_DETAIL_LEVELS=detail;
export const TEMPLE_GRAPHICS={
  light:{...detail[0],label:'Thấp',level:0},
  smooth:{...detail[1],label:'Trung bình',level:1},
  balanced:{...detail[2],label:'Cao',level:2},
  highest:{...detail[3],label:'Đẹp',level:3},
  auto:{...detail[3],label:'Đẹp (tự chỉnh theo máy)',level:3}
};
export const TEMPLE_FPS=[30,45,60,90,120,144,0];
export const TEMPLE_AUDIO_LABELS={
  music:'Nhạc nền',sound:'Âm thanh hoạt động',woodenFish:'Tiếng gõ mõ',bell:'Tiếng chuông',drum:'Tiếng trống',
  sweep:'Tiếng quét lá',fortune:'Tiếng lắc quẻ',wind:'Tiếng gió',leaves:'Tiếng lá cây'
};
export const TEMPLE_PREFERENCES={
  ...Object.fromEntries(Object.keys(TEMPLE_AUDIO_LABELS).map(key=>[key,true])),
  names:true,npcs:true,players:true,reminders:false,volume:.70,graphics:'auto',fps:60
};
export function templePreferences(value,fallback=TEMPLE_PREFERENCES){
  const out={...TEMPLE_PREFERENCES,...fallback};
  for(const key of [...Object.keys(TEMPLE_AUDIO_LABELS),'names','npcs','players','reminders']){
    if(typeof value?.[key]==='boolean')out[key]=value[key];
  }
  if(Number.isFinite(value?.volume))out.volume=Math.max(0,Math.min(1,value.volume));
  if(Object.hasOwn(TEMPLE_GRAPHICS,value?.graphics))out.graphics=value.graphics;
  if(TEMPLE_FPS.includes(value?.fps))out.fps=value.fps;
  return out;
}
