export const TEMPLE_CATEGORIES=[
  {id:'offering',name:'Lễ vật'},{id:'robe',name:'Đại bào'},
  {id:'cushion',name:'Bồ đoàn'},{id:'garden',name:'Cây tiên'},
  {id:'weapon',name:'Pháp khí'},{id:'cloud',name:'Mây'}
];

const cosmeticPrice=basePrice=>basePrice===null?null:basePrice+100;

const offerings=[
  ['incense','Linh hương','Thắp hương nhận 10 XP. Tăng 10% XP trong 5 phút.',20,'copper',10],
  ['beeswax','Nến sáp ong','Đặt và thắp nến nhận 5 XP. Nến sáng trong 5 phút.',10,'copper',5],
  ['patriarch_flowers','Hoa dâng tổ sư','Dâng hoa tại bàn thờ chính hoặc bàn thờ phụ để nhận 15 XP.',10,'copper',15],
  ['lotus_lantern','Đèn hoa đăng','Đèn cánh sen có ngọn lửa nhỏ, dùng tại điểm thả đèn bên hồ.',30,'copper',0],
].map(([key,name,description,price,currency,xp])=>({id:'temple_'+key,kind:'offering',key,name,description,price,currency,xp}));

// Garment palettes, cuts and motifs follow the supplied product cards.
const robes=[
  ['brown','Đại bào nâu','#624531','#d4ac62','wrap','plain',50,'copper'],
  ['white','Đại bào trắng','#ece8d8','#c5a872','wrap','plain',80,'copper'],
  ['turmeric','Áo vàng nghệ','#dba55e','#a76646','wrap','plain',150,'copper'],
  ['lotus','Áo hoa sen','#d487aa','#f3d58c','wrap','plain',20,'silver'],
  ['vu_lan','Áo vu lan hồng','#bc6295','#f2d48f','wrap','lotus',30,'silver'],
  ['silver_cloud','Áo mây bạc','#768baa','#e5ecf2','wrap','cloud',50,'silver'],
  ['bamboo','Áo trúc xanh','#35634e','#cdd297','wrap','bamboo',60,'silver'],
  ['moon_white','Áo bạch nguyệt','#e5ebee','#a48338','wrap','moon',100,'silver'],
  ['lotus_brocade','Áo gấm liên hoa','#8a3f56','#e0a44d','brocade','lotus',75,'silver'],
  ['sky_brocade','Áo gấm liên thanh','#306793','#e4ba63','brocade','cloud',95,'silver'],
  ['gold_brocade','Áo gấm hoàng kim','#c4a05e','#8b4636','brocade','lattice',145,'silver'],
  ['thien_ton','Đại bào thiên tôn','#865a31','#502d25','brocade','lattice',null,null],
  ['orchid','Cẩm lan đao bào','#ae623c','#e6b75a','brocade','flower',160,'silver'],
  ['sala','Áo hoa sala','#e7dfb8','#aa8942','wrap','plain',null,null],
  ['iron','Chiến bào sắt','#535960','#d9a94e','brocade','lattice',980,'silver'],
  ['non_tan','Áo non tản','#315f58','#c8cc9b','brocade','cloud',980,'silver'],
  ['dragon_scale','Áo vảy rồng','#a35144','#e4ad55','brocade','scales',1000,'silver'],
  ['ruby','Áo hồng ngọc','#bd3c53','#f5c46c','court','jewel',1300,'silver'],
  ['jade','Áo bích ngọc','#309083','#f4d38b','court','jewel',1300,'silver'],
  ['clear_sky','Áo thanh thiên','#4a92cf','#f5efda','court','jewel',1300,'silver'],
  ['violet_jade','Áo tử ngọc','#8759b3','#ebc16e','court','jewel',1300,'silver'],
  ['pink_lotus','Áo hồng liên','#d786ad','#f9ecd8','court','jewel',1300,'silver'],
  ['silver','Áo bạch ngân','#a6c5da','#f5f4e9','court','jewel',1300,'silver'],
  ['imperial_gold','Áo hoàng kim ngọc','#c99331','#f2c359','court','jewel',1300,'silver'],
  ['dark_jade','Áo huyền ngọc','#353c53','#e7b052','court','jewel',1300,'silver'],
  ['divine','Áo thần','#e1b14e','#fff0c4','court','jewel',1300,'silver'],
  ['white_dragon','Long bào bạch ngọc','#e6e9e5','#81858f','court','dragon',980,'silver'],
  ['tinh_tan','Áo tinh tấn','#a46632','#583728','brocade','lattice',null,null],
  ['wisdom','Đạo bào trí tuệ','#dcb353','#8a332d','brocade','lattice',null,null],
  ['apricot','Áo gấm mai vàng','#d7a85d','#a45738','brocade','flower',245,'silver'],
  ['lotus_silk','Áo lụa sen hồng','#cb7da0','#f4d6cf','wrap','lotus',315,'silver'],
  ['autumn_moon','Áo gấm nguyệt thu','#3b4d84','#e7c36c','brocade','moon',380,'silver'],
  ['snow_pine','Áo tuyết tùng','#dbe6e7','#4d7364','wrap','bamboo',400,'silver'],
].map(([key,name,color,trim,cut,motif,basePrice,currency])=>({
  id:'temple_'+key+'_robe',kind:'robe',key,name,color,trim,cut,motif,basePrice,price:cosmeticPrice(basePrice),currency
}));
const cushions=[
  ['brown','Bồ đoàn nâu','#553823','#9d7957','stitched',60,'copper'],
  ['gold','Bồ đoàn vàng','#c4a675','#ecd8aa','stitched',180,'copper'],
  ['lotus_seat','Bồ đoàn đài sen','#af587a','#e2a1b9','petals',50,'silver'],
  ['blue_cloud','Bồ đoàn mây lam','#4a6d9b','#82a0bb','stitched',45,'silver'],
  ['snow_lotus','Bồ đoàn sen tuyết','#cbc7b9','#faf7e8','petals',130,'silver'],
  ['jade_lotus','Bồ đoàn sen ngọc','#3d8f82','#8ccebb','petals',105,'silver'],
  ['gold_lotus','Bồ đoàn kim liên','#b98a43','#edc56e','petals',180,'silver'],
  ['deep_lotus','Bồ đoàn trầm sen','#cf7694','#efabb8','double',980,'silver'],
  ['mai_rua','Bồ đoàn mai rùa','#b98b39','#e3b966','shell',980,'silver'],
  ['patience','Bồ đoàn nhẫn nhục','#593e84','#ab8dce','petals',null,null],
  ['yellow_apricot','Bồ đoàn mai vàng','#c49545','#eec577','petals',180,'silver'],
  ['pink_lotus','Bồ đoàn sen hồng','#c36889','#eea9bd','petals',130,'silver'],
  ['night_cloud','Bồ đoàn mây đêm','#3b4e79','#91a1bc','petals',185,'silver'],
  ['snow_pine','Bồ đoàn tuyết tùng','#9bafbc','#edf1ef','petals',180,'silver'],
  ['ruby','Bồ Đoàn Hồng Ngọc','#932938','#e3af46','double',980,'silver','ruby','#f6ce77'],
  ['jade','Bồ Đoàn Bích Ngọc','#167362','#91d8af','double',980,'silver','jade','#d5e8b4'],
  ['clear_sky','Bồ Đoàn Thanh Thiên','#246ab0','#f5f0df','double',980,'silver','cloud','#92d6ff'],
  ['violet_jade','Bồ Đoàn Tử Ngọc','#7754b3','#efca62','double',980,'silver','amethyst','#d3a8f5'],
  ['pink_lotus_premium','Bồ Đoàn Hồng Liên','#bc668c','#f9d4df','double',980,'silver','lotus','#f5e7bd'],
  ['silver','Bồ Đoàn Bạch Ngân','#bdcedd','#f6faff','double',980,'silver','snow','#7aa8d0'],
  ['imperial_gold','Bồ Đoàn Hoàng Kim Ngọc','#bb801f','#d84b45','double',980,'silver','sun','#ffe087'],
  ['dark_jade','Bồ Đoàn Huyền Ngọc','#202637','#deb346','double',980,'silver','moon','#c1add2'],
  ['divine','Bồ Đoàn Thần','#b68731','#f7ebc8','double',980,'silver','flame','#ffdc78'],
  ['white_jade','Bồ Đoàn Bạch Ngọc','#c9cbd3','#f6f3ea','double',980,'silver','pearl','#a9b5c8'],
  ['war','Bồ Đoàn Chiến Bào','#394656','#b98938','double',980,'silver','lattice','#efd17c'],
  ['non_tan','Bồ Đoàn Non Tản','#356b5d','#afc995','double',980,'silver','mountain','#e0e2ae'],
  ['dragon_scale','Bồ Đoàn Vảy Rồng','#8b273b','#bc934e','double',980,'silver','scales','#eed181'],
].map(([key,name,color,trim,cut,basePrice,currency,motif,accent])=>({
  id:'temple_'+key+'_cushion',kind:'cushion',key,name,color,trim,cut,basePrice,price:cosmeticPrice(basePrice),currency,motif,accent
}));

const plants=[
  ['lotus','Chậu sen','#df7d9f',40,'silver',50],
  ['parasol','Cây ngô đồng','#639747',80,'silver',100],
  ['sala','Cây sala','#df947e',120,'silver',150],
  ['sapling','Cây non','#73a648',20,'copper',0],
  ['bougainvillea','Bụi hoa giấy','#dc588a',40,'copper',0],
  ['bamboo','Khóm trúc','#6d9b47',70,'copper',0],
  ['apricot','Cây mai vàng','#edb932',120,'copper',0],
  ['peach','Cây đào hồng','#dc729b',120,'copper',0],
  ['frangipani','Cây hoa sứ','#f2ebd3',180,'copper',0],
  ['pine','Cây tùng','#365c39',250,'copper',0],
].map(([seedId,name,color,price,currency,fruits])=>({
  id:seedId==='lotus'?'temple_lotus_pot':'temple_plant_'+seedId,seedId,kind:'garden',key:seedId,name,color,price,currency,fruits,growthMs:86_400_000
}));

const weapons=[
  ['nine_ring','Đả tọa trượng cửu hoàn',1180,'#ad6937','#efc260'],
  ['gold_cudgel','Kim Cô Bổng',1400,'#861f27','#f6ce5f'],
  ['nine_tooth','Cửu xỉ đinh ba',920,'#617982','#cddce4'],
  ['crescent','Nguyệt nha sản',920,'#855545','#b9d4e3'],
  ['ivory_bamboo','Trượng Tre Ngà',2720,'#e1cf8e','#6c9c45'],
  ['spirit','Gậy thần',2720,'#795136','#77e8f9'],
  ...[
    ['pink','Hồng','#ec5b9e','#ffb5d9'],['purple','Tím','#8a53d3','#d5aaff'],
    ['gold','Vàng','#da901d','#ffe19c'],['jade','Xanh Lá','#31a278','#a3efc9'],
    ['blue','Xanh Lam','#287acc','#a6ddff'],['red','Đỏ','#c22c47','#ffa6ab'],
    ['black','Đen','#232636','#b5a9cb'],['pearl','Trắng','#cadfed','#f7ffff'],
  ].map(([key,name,color,accent])=>['lotus_'+key,'Liên Hoa Bảo Trượng '+name,4980,color,accent]),
  ['hundred_bamboo','Trượng Trăm Đốt',2720,'#477b36','#b1cf65'],
].map(([key,name,price,color,accent])=>({
  id:'temple_weapon_'+key,key,name,price,color,accent,kind:'weapon',currency:'silver',
  premium:price===4980,description:'Pháp khí trang trí cầm tay. Có thể sử dụng khi đứng trên mây.',
}));

const clouds=[
  ['somersault','Cân Đẩu Vân',380,'#efb73e','#fff3b1'],
  ['silver','Mây Sóng Bạc',1300,'#b9ccdf','#fbffff'],
  ['five_color','Mây Ngũ Sắc',3900,'#c2a6ef','#f7e8ff'],
  ['red','Mây Xích Vân',1300,'#d55066','#ffb6b9'],
  ['purple','Mây Tử Vân',1300,'#8765c6','#d9bdff'],
  ['jade','Mây Bích Vân',1300,'#46af98','#b3f1dc'],
  ['cyan','Mây Thanh Vân',1300,'#459cd8','#b4eaff'],
  ['pink','Mây Hồng Vân',1300,'#d871a5','#ffcbe5'],
  ['dark','Mây Huyền Vân',1300,'#31334c','#a3a3c6'],
].map(([key,name,price,color,accent])=>({
  id:'temple_cloud_'+key,key,name,price,color,accent,kind:'cloud',currency:'silver',
  tier:price===3900?2:price===1300?1:0,description:'Đứng trên mây và di chuyển bằng điều khiển hiện tại.',
}));

export const TEMPLE_GEAR_KINDS=['robe','cushion','weapon','cloud'];
export const isTempleGear=item=>TEMPLE_GEAR_KINDS.includes(item?.kind);
export const TEMPLE_MERCHANDISE=[...offerings,...robes,...cushions,...plants,...weapons,...clouds];
const byId=new Map(TEMPLE_MERCHANDISE.map(item=>[item.id,item]));
export const templeProduct=id=>byId.get(id);
export const templePlantProduct=seedId=>plants.find(item=>item.seedId===seedId);
export const templeGearId=(value,kind,owned)=>{
  const id=value===true?'temple_brown_'+kind:value;
  return templeProduct(id)?.kind===kind&&owned.includes(id)?id:null;
};
export const templeGear=(saved,owned)=>Object.fromEntries(
  TEMPLE_GEAR_KINDS.map(kind=>[kind,templeGearId(saved?.[kind],kind,owned)]));
