// Cosmetic tiers follow the original catalog, independent of purchase prices.
const silverPrice=item=>item?.currency==='silver'?(item.basePrice??item.price):0;
export const templeRobeTier=item=>silverPrice(item)===1300?'luxury':silverPrice(item)>=980?'premium':'ordinary';
export const templeCushionTier=item=>silverPrice(item)>=980?'premium':silverPrice(item)>=180?'embroidered':'standard';

const haloColors={iron:'#e0b25b',non_tan:'#9ad88d',dragon_scale:'#f3a45f',ruby:'#ff8598',jade:'#55dcca',
  clear_sky:'#78cfff',violet_jade:'#d5a1ff',pink_lotus:'#ffc1df',silver:'#b7e2ff',imperial_gold:'#ffd350',
  dark_jade:'#b8a5ff',divine:'#fff0a8',white_dragon:'#eff9ff'};

// The same ornament is stitched along the hem and repeated in relief in the halo.
const ornaments={
  ruby:{name:'ruby',points:[[0,-1],[.78,-.30],[.54,.74],[0,1],[-.54,.74],[-.78,-.30],[0,-1],[.54,.74],[-.78,-.30],[.78,-.30],[-.54,.74]],
    repeats:10,scallops:10,ribbons:4,tassels:4},
  jade:{name:'jade',points:[[0,-1],[.45,-.47],[.40,-.12],[.90,.08],[.40,.34],[0,.91],[-.40,.34],[-.90,.08],[-.40,-.12],[-.45,-.47],[0,-1]],
    repeats:12,scallops:8,ribbons:4,tassels:4},
  clear_sky:{name:'cloud',points:[[-.94,.42],[-.93,-.14],[-.61,-.42],[-.23,-.37],[.03,-.91],[.58,-.74],[.72,-.22],[.98,.08],[.80,.46],[.04,.52],[-.29,.21],[-.15,-.13],[.19,-.06]],
    repeats:8,scallops:6,ribbons:4,tassels:3},
  violet_jade:{name:'amethyst',points:[[0,-1],[.84,-.06],[.49,.81],[-.49,.81],[-.84,-.06],[0,-1],[.49,.81],[-.84,-.06],[.84,-.06],[-.49,.81]],
    repeats:9,scallops:9,ribbons:4,tassels:5},
  pink_lotus:{name:'lotus',points:[[0,.76],[-.60,.48],[-.95,-.48],[-.38,-.21],[-.21,-.06],[0,-1],[.25,-.08],[.45,-.34],[.96,-.46],[.56,.56],[0,.76]],
    repeats:12,scallops:12,ribbons:6,tassels:4},
  silver:{name:'snow',points:[[-.88,-.50],[.88,.50],[0,0],[0,-1],[0,1],[0,0],[-.88,.50],[.88,-.50]],
    repeats:12,scallops:12,ribbons:4,tassels:3},
  imperial_gold:{name:'sun',points:[[0,-1],[.18,-.54],[.71,-.68],[.56,-.15],[1,0],[.56,.19],[.71,.72],[.18,.57],
    [0,1],[-.18,.57],[-.71,.72],[-.56,.19],[-1,0],[-.56,-.15],[-.71,-.68],[-.18,-.54],[0,-1]],
    repeats:12,scallops:8,ribbons:6,tassels:6},
  dark_jade:{name:'moon',points:[[-.31,-.91],[.19,-.81],[.63,-.39],[.74,.19],[.48,.65],[.01,.88],[-.47,.70],[-.66,.32],[-.27,.46],[.17,.18],[.25,-.22],[.06,-.66],[-.31,-.91]],
    repeats:7,scallops:7,ribbons:4,tassels:4},
  divine:{name:'flame',points:[[0,1],[-.59,.58],[-.77,.08],[-.40,-.48],[-.26,-.17],[-.02,-1],[.55,-.48],[.31,-.31],[.80,.10],[.54,.66],[0,1]],
    repeats:14,scallops:14,ribbons:6,tassels:6}
};
export function templeRobeOrnament(item){
  const form=ornaments[item.key]??ornaments.ruby;
  return {...form,tint:haloColors[item.key]??item.trim};
}

const innerColors={
  brown:'#e5c9a3',white:'#928d91',turmeric:'#f3e5ca',lotus:'#fde5ea',vu_lan:'#eedbdc',
  silver_cloud:'#dce7f0',bamboo:'#c8dfc5',moon_white:'#c1b282',lotus_brocade:'#f1d3b0',
  sky_brocade:'#d7e4f2',gold_brocade:'#f2e4be',thien_ton:'#ddc6a2',orchid:'#f4d5aa',
  sala:'#938772',iron:'#d5cbb7',non_tan:'#c8dfd6',dragon_scale:'#ebcfae',ruby:'#ffe0bd',
  jade:'#d8f1de',clear_sky:'#e6f3fc',violet_jade:'#ecddfa',pink_lotus:'#f5e1c0',silver:'#636b89',
  imperial_gold:'#fff1c9',dark_jade:'#c4bbdc',divine:'#fcf0d1',white_dragon:'#a2a5b1',
  tinh_tan:'#e4c4a0',wisdom:'#f1e4c9',apricot:'#f5e1b8',lotus_silk:'#f4dcf0',
  autumn_moon:'#e2d7bb',snow_pine:'#a2bdb4'
};

const chestPanels={
  ruby:['#692346','#f4c283',.218,.235,3,.054],
  jade:['#174f47','#adeacc',.233,.203,5,.038],
  clear_sky:['#e3f5fe','#30619c',.230,.202,4,.035],
  violet_jade:['#4a3379','#d8c3fa',.221,.237,5,.043],
  pink_lotus:['#762c5d','#ffe5e2',.243,.195,5,.065],
  silver:['#4d637d','#eaf4ff',.229,.224,4,.042],
  imperial_gold:['#a82324','#ffe39f',.244,.205,3,.078],
  dark_jade:['#ae8544','#fbdd92',.226,.228,3,.043],
  divine:['#754029','#fff3c6',.245,.207,5,.071]
};

export function templeRobeLayers(item){
  const inner=innerColors[item.key]??(item.color==='#efe4cf'?'#7b6861':'#efe4cf');
  if(templeRobeTier(item)!=='luxury')return {inner};
  const [color,edge,width,length,lobes,scallop]=chestPanels[item.key]??['#452f43',item.trim,.223,.213,3,.050];
  return {inner,chest:{color,edge,width,length,lobes,scallop,motif:templeRobeOrnament(item)}};
}
