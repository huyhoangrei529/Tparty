export function validateTempleName(value,filter){
  if(typeof value!=='string'||value.length>100)return null;
  const name=value.normalize('NFC').trim().replace(/ +/g,' ');
  if([...name].length<2||[...name].length>20||!/^[\p{L}\p{M}\p{N}]+(?:[ '-][\p{L}\p{M}\p{N}]+)*$/u.test(name)||
    !/\p{L}/u.test(name)||filter(name)!==name)return null;
  const role=name.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^a-z0-9 ]/g,' ');
  if(/(?:^| )(?:admin|administrator|moderator|mod|system|quan tri|he thong|homeground party)(?: |$)/.test(role))return null;
  return name;
}
