export const privateCinemaType=id=>typeof id==='string'?/^private-(imax|esport|outdoor)-[a-f0-9-]{36}$/.exec(id)?.[1]??null:null;
export const cinemaTemplate=id=>({imax:'rap1',esport:'t1',outdoor:'outdoor'})[privateCinemaType(id)]??id;
export const isPrivateCinema=id=>privateCinemaType(id)!==null;
export const isPrivateT1=id=>privateCinemaType(id)==='esport';
export const isT1Template=id=>cinemaTemplate(id)==='t1';
export const isOutdoorTemplate=id=>cinemaTemplate(id)==='outdoor';
export const isCinemaRoom=id=>['rap1','rap2','outdoor','t1'].includes(cinemaTemplate(id));

export const privateCinemaDescription=type=>({imax:"Rạp trong nhà · Xem phim / Nghe nhạc",esport:"Rạp trong nhà · Esport",outdoor:"Rạp ngoài trời"})[type]??"";
