import {templeProduct} from './temple-merchandise.js?v=20261216-08';

export const isTempleNpc=id=>typeof id==='string'&&id.startsWith('temple-npc-');

export function templeCushionSkin(value){
  const item=templeProduct(value);
  return item?.kind==='cushion'?item.id:null;
}

export function templeCushionStyles(occupancy,actions,appearance){
  const owners=new Map(Object.entries(occupancy??{}).filter(([,owner])=>typeof owner==='string'&&owner));
  for(const action of actions)if(action.padId&&action.playerId)owners.set(action.padId,action.playerId);
  // Keep the observer's personal skin under a visitor. Only player-owned
  // reservations override the pad's appearance in other clients.
  return new Map([...owners].filter(([,owner])=>!isTempleNpc(owner)).map(([pad,owner])=>
    [pad,templeCushionSkin(appearance(owner)?.templeCushion)]));
}
