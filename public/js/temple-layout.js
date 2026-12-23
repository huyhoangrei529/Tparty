import {BOARD_TABLES} from './board-game-layout.js';
import {MEDITATION_TIERS,MEDITATION_SECONDARY_ALTAR} from './meditation-layout.js?v=20261207-04';
import {ALTAR_ORNAMENTS} from './meditation-altar-ornaments.js';

// Sơ đồ chùa, cao độ, điểm tương tác và va chạm dùng chung hai phía.
export const TEMPLE_ID='an-lac';
export const TEMPLE_NAME='CHÙA AN LẠC';
export const TEMPLE_HALL={front:-50.5,back:-105,halfWidth:37.2,beamHeight:14.1};
export const TEMPLE_STEP=TEMPLE_HALL.front+.60,TEMPLE_SHOE_LINE=TEMPLE_HALL.front-2.1,TEMPLE_FLOOR=.36;
export const TEMPLE_HALL_SIDE_END=TEMPLE_HALL.front-.57;
export const TEMPLE_STAIR_WIDTH=10.8,TEMPLE_STAIR_DEPTH=1.20;
export const TEMPLE_RAILS=[-1,1].map(s=>({x:TEMPLE_HALL.front-.32,z:s*(TEMPLE_STAIR_WIDTH/2+TEMPLE_HALL.halfWidth-.22)/2,
  length:TEMPLE_HALL.halfWidth-.22-TEMPLE_STAIR_WIDTH/2}));
export const TEMPLE_ORIGINAL_PATHS={gate:25.4,hall:23.63};
export const TEMPLE_PATHS={gate:TEMPLE_ORIGINAL_PATHS.gate*1.5,hall:TEMPLE_ORIGINAL_PATHS.hall*1.5,hallEnd:-40.23};
const pondRadius=9.6,pondPathWidth=5.2,ringRadius=pondRadius+pondPathWidth;
export const TEMPLE_POND={x:TEMPLE_PATHS.hallEnd+TEMPLE_PATHS.hall+ringRadius,z:0,radius:pondRadius,pathWidth:pondPathWidth,waterY:.08,bottomY:-.91};
export function templePondWalkway(point){
  const distance=Math.hypot(point.x-TEMPLE_POND.x,point.z-TEMPLE_POND.z);
  return distance>=pondRadius&&distance<=ringRadius;
}
export function templePondEdge(point,kind){
  const dx=point.x-TEMPLE_POND.x,dz=point.z-TEMPLE_POND.z,distance=Math.hypot(dx,dz);
  if(distance<TEMPLE_POND.radius+.31||distance>TEMPLE_POND.radius+(kind==='lotus'?.94:1.75)||templeBlocked(point.x,point.z))return null;
  return {x:point.x,z:point.z,face:Math.atan2(-dx,-dz),kind,radius:.12};
}
export function templeLanternEdge(point){
  if(!templePondWalkway(point))return null;
  const a=Math.atan2(point.z-TEMPLE_POND.z,point.x-TEMPLE_POND.x),r=TEMPLE_POND.radius+.49;
  for(const offset of [0,.035,-.035,.075,-.075,.13,-.13]){
    const x=TEMPLE_POND.x+r*Math.cos(a+offset),z=TEMPLE_POND.z+r*Math.sin(a+offset);
    const spot=templePondEdge({x,z},'lotus');if(spot)return spot;
  }
  return null;
}
export const TEMPLE_GATE_X=TEMPLE_POND.x+ringRadius+TEMPLE_PATHS.gate;
export const TEMPLE_GATE_LIFT=2;
export const TEMPLE_GATE_COLUMN_HEIGHTS={outer:5.20,inner:7.18};
export const TEMPLE_GATE_FOOTING={size:1.34,height:.30};
const gateRoof=(depth,width,base,rise,originalDepth)=>({depth,width,base:base+TEMPLE_GATE_LIFT,rise:rise*depth/originalDepth});
export const TEMPLE_GATE_ROOFS={
  side:gateRoof(5.64,8.59,6.08,1.38,4.80),
  lower:gateRoof(7.22,11.69,7.91,1.69,5.92),
  upper:gateRoof(6.27,10.15,12.10,1.50,5.23)
};
export const TEMPLE_GATE_HEIGHT=TEMPLE_GATE_ROOFS.upper.base+1.098*TEMPLE_GATE_ROOFS.upper.rise+.96;
export const TEMPLE_WALL_HEIGHT=2.5;
export const TEMPLE_BOUNDS={minX:-114.6,maxX:TEMPLE_GATE_X+13,minZ:-76,maxZ:76};
export const TEMPLE_WALK_BOUNDS={...TEMPLE_BOUNDS,step:.78,refineStep:.46,maxNodes:39_000};
export const TEMPLE_SPAWN={x:TEMPLE_GATE_X+6.5,y:0,z:0,rotation:-Math.PI/2};
export const TEMPLE_AXIAL_HALF_WIDTH=4.45;
export const TEMPLE_TREE_TYPES={banyan:'banyan',ribbon:'ribbon',decorative:'decorative'};
export const TEMPLE_TREE={id:'prayer-tree',type:TEMPLE_TREE_TYPES.ribbon,x:29.7,z:57.5,radius:.97,trunkHeight:12.3};
const pavilion=(id,x,z,halfX,halfZ,previousFloor)=>({id,x,z,halfX,halfZ,floor:.78,rise:.78-previousFloor,steps:4,stairDepth:1.60,stairHalf:1.50});
export const TEMPLE_BELL=pavilion('bell',-9.5,25.8,3.24,3.20,.165);
export const TEMPLE_DRUM=pavilion('drum',-9.5,-25.8,3.24,3.20,.14);
const monumentPlatformRadius=10.5,platformRamp=.46;
const platformApron=monumentPlatformRadius*Math.cos(Math.PI/8)+platformRamp;
const previousLandmarkZ={guanyin:56.68,tower:58.45};
// The baseline reaches the near edge of each granite apron, where the visible paving ends.
export const TEMPLE_LATERAL_PREVIOUS={
  guanyin:previousLandmarkZ.guanyin-platformApron-ringRadius,
  tower:previousLandmarkZ.tower-platformApron-ringRadius
};
export const TEMPLE_LATERAL_LENGTHS={guanyin:TEMPLE_LATERAL_PREVIOUS.guanyin*.75,tower:TEMPLE_LATERAL_PREVIOUS.tower*.75};
export const TEMPLE_LATERAL_PATH_END=ringRadius+TEMPLE_LATERAL_LENGTHS.guanyin;
export const TEMPLE_TOWER_PATH_END=ringRadius+TEMPLE_LATERAL_LENGTHS.tower;
export const TEMPLE_TOWER={x:TEMPLE_POND.x,z:-(TEMPLE_TOWER_PATH_END+platformApron),radius:4.15,platformRadius:monumentPlatformRadius};
export const TEMPLE_GUANYIN={x:TEMPLE_POND.x,z:TEMPLE_LATERAL_PATH_END+platformApron,radius:4.70,platformRadius:monumentPlatformRadius,pedestalHeight:2};
export const TEMPLE_PAVILION_ROOF={eave:4.38,rise:1.33};
export const TEMPLE_HALL_ROOFS=[
  {depth:68,width:94,base:TEMPLE_HALL.beamHeight+1.18,rise:4.35,flare:1.12},
  {depth:50,width:73,base:TEMPLE_HALL.beamHeight+6.08,rise:3.83,flare:1.08},
  {depth:35,width:54,base:TEMPLE_HALL.beamHeight+10.48,rise:3.17,flare:1.04}
];
export const templeRoofHeight=(base,rise,u,v,flare=0)=>base+rise*((1-u)**1.42+.21*Math.max(0,(u-.72)/.28)**2+
  .28*Math.abs(v)**7*(.35+.65*u))+flare*Math.abs(v)**5*(.37+.63*u);

export const TEMPLE_BANYAN={type:TEMPLE_TREE_TYPES.banyan,id:'sweep-tower',x:-103,z:-63.5,radius:3.55,trunkHeight:17.4,seed:0};
export const TEMPLE_BANYANS=[TEMPLE_BANYAN,{id:'sweep-guanyin',x:-102,z:63.5,radius:3.38,trunkHeight:17.1,seed:29},
  {id:'sweep-bell',x:-6.6,z:37.3,radius:2.52,trunkHeight:13.5,seed:61,noAerialRoots:true},
  {id:'sweep-drum',x:-7.8,z:-36.7,radius:2.51,trunkHeight:13.1,seed:98,noAerialRoots:true},
  {id:'sweep-front-left',x:51.8,z:64.9,radius:5.05,trunkHeight:24.5,seed:149},
  {id:'sweep-front-right',x:51.8,z:-64.9,radius:4.9,trunkHeight:24.0,seed:178}].map(t=>t===TEMPLE_BANYAN?t:{...t,type:TEMPLE_TREE_TYPES.banyan});
export const TEMPLE_STONE_LAMP_HEIGHT=1,TEMPLE_STONE_LAMP_SCALE=.84,TEMPLE_STONE_LAMP_RADIUS=.46;
export const templePlatformLampPosts=site=>Array.from({length:8},(_,i)=>{
  const a=(i+.5)*Math.PI/4,r=site.platformRadius-.52;
  return {x:site.x+Math.sin(a)*r,z:site.z+Math.cos(a)*r,radius:TEMPLE_STONE_LAMP_RADIUS};
});
export const TEMPLE_GUANYIN_LAMPS=templePlatformLampPosts(TEMPLE_GUANYIN);
export const TEMPLE_TOWER_LAMPS=templePlatformLampPosts(TEMPLE_TOWER);
export const TEMPLE_SWEEP_RADIUS=7;
const rootsFor=tree=>Array.from({length:7},(_,i)=>{
  const angle=i*2*Math.PI/7+tree.seed*.027,span=tree.radius+.07;
  return {angle,x:tree.x+span*Math.cos(angle),z:tree.z+span*Math.sin(angle),radius:.42};
});
const landscapeNoise=i=>{const n=Math.sin(i*12.9898+78.233)*43758.5453;return n-Math.floor(n);};
export const templeBambooOriginalHeight=(cluster,stem)=>3+landscapeNoise(cluster*7+stem*11)*3.05;
export function templeAerialRoots(tree){
  if(tree.type!==TEMPLE_TREE_TYPES.banyan||tree.noAerialRoots)return [];
  const scale=tree.trunkHeight/17.4,variation=i=>landscapeNoise(i+tree.seed*141);
  return Array.from({length:10},(_,j)=>{
    const i=j*2,a=i*2.4+tree.seed*.19,r=(3+variation(i+30)*7.4)*scale;
    const x=Math.cos(a)*r,z=Math.sin(a)*r,h=tree.trunkHeight+(1.8+variation(i+23)*4.1)*scale;
    const radius=(.026+variation(i+171)*.019)*scale,low=j%3===1;
    const px=x*.91+.16*Math.sin(a),pz=z*.91+.14*Math.cos(a);
    const end=low?.10:Math.max(2.66,2.68+variation(i+41)*(h*.56));
    const points=[[x*.70,h-.62,z*.73],[px-.17,h*.64,pz+.10],[px,low?Math.min(2.30,h*.45):end+1.20,pz],[px,end,pz]];
    return {points,radius,low,x:tree.x+px,z:tree.z+pz};
  }).filter((root,i,roots)=>!root.low||(!roots.slice(0,i).some(other=>other.low&&Math.hypot(root.x-other.x,root.z-other.z)<1.55)&&
    Math.hypot(root.x-tree.x,root.z-tree.z)>tree.radius+1.08));
}
export const TEMPLE_BANYAN_ROOTS=rootsFor(TEMPLE_BANYAN);
export const TEMPLE_INCENSE={x:-10.7,z:0,radius:1.68};
const incenseFront=distance=>{
  const x=TEMPLE_INCENSE.x+distance,z=TEMPLE_INCENSE.z;
  return {x,z,face:Math.atan2(TEMPLE_INCENSE.x-x,TEMPLE_INCENSE.z-z)};
};
export const TEMPLE_OUTDOOR_INCENSE={stand:incenseFront(2.11),pray:incenseFront(3.15)};
export const TEMPLE_FORTUNE_STAND=pavilion('fortune',-10.6,-46.0,3.84,3.84,.22);
export const TEMPLE_PAVILIONS=[TEMPLE_BELL,TEMPLE_DRUM,TEMPLE_FORTUNE_STAND];
export const templePavilionEntrance=p=>({x:p.x+p.halfX+p.stairDepth,z:p.z});
export const templePavilionRails=p=>[
  {axis:'z',x:p.x-p.halfX+.34,z:p.z,length:2*(p.halfZ-.34)},
  ...[-1,1].map(side=>({axis:'x',x:p.x,z:p.z+side*(p.halfZ-.34),length:2*(p.halfX-.34)}))
];
export const TEMPLE_FORTUNE_CUPS=[-1,1].map((s,i)=>({id:i?'fortune2':'fortune',x:TEMPLE_FORTUNE_STAND.x-1.92,z:TEMPLE_FORTUNE_STAND.z+s*1.34,y:1.11+TEMPLE_FORTUNE_STAND.rise}));
export const TEMPLE_DRUM_HOLDER={x:TEMPLE_DRUM.x+1.73,y:.53+TEMPLE_DRUM.rise,z:TEMPLE_DRUM.z+.86,width:.64,height:.78,depth:.90};
export const TEMPLE_DRUMSTICK_MODEL={shaftRadius:.041,shaftScale:.70,tipRadius:.066,tipDepth:.125};
const drumHolderTop=TEMPLE_DRUM_HOLDER.y+TEMPLE_DRUM_HOLDER.height/2;
export const TEMPLE_DRUMSTICK_RESTS=[-1,1].map(side=>({
  x:TEMPLE_DRUM_HOLDER.x+side*.13,y:drumHolderTop+TEMPLE_DRUMSTICK_MODEL.tipRadius,z:TEMPLE_DRUM_HOLDER.z-.40
}));
export const TEMPLE_DRUM_HANDLE_REST_HEIGHT=TEMPLE_DRUMSTICK_MODEL.tipRadius-TEMPLE_DRUMSTICK_MODEL.shaftRadius*TEMPLE_DRUMSTICK_MODEL.shaftScale;
export const TEMPLE_GARDEN_GRID={rowCounts:[3,7,9,9,9,9,9,7,3],spacing:1.85,plotRadius:.77,soilTop:.105};
const gardenBanyan=TEMPLE_BANYANS.find(tree=>tree.id==='sweep-drum');
export const TEMPLE_PLANT_GARDENS=[-1,1].map((side,index)=>({
  id:'garden-'+(index+1),x:gardenBanyan.x,z:side*63,side,radius:9.15,halfX:9.15,halfZ:9.15
}));
export const TEMPLE_GARDEN_SIGNS=[
  {id:'board-garden-sign',kind:'board',x:-36,z:49.5,width:2.55,height:.59,rotation:Math.PI},
  ...TEMPLE_PLANT_GARDENS.map(g=>({id:g.id+'-sign',kind:'plant',x:g.x+3.1,z:g.z-g.side*(g.radius+1.35),width:2.82,height:.61,rotation:g.side>0?Math.PI:0}))
];
export const TEMPLE_PLOTS=TEMPLE_PLANT_GARDENS.flatMap(g=>{
  let number=15;
  const legacyColumns=[1,2,4,6,7];
  return TEMPLE_GARDEN_GRID.rowCounts.flatMap((count,row)=>Array.from({length:count},(_,col)=>{
    const dx=(col-(count-1)/2)*TEMPLE_GARDEN_GRID.spacing,dz=g.side*(row-4)*TEMPLE_GARDEN_GRID.spacing;
    const legacyColumn=legacyColumns.indexOf(col),legacyRow=[2,4,6].indexOf(row);
    const id=legacyRow>=0&&legacyColumn>=0?legacyRow*5+legacyColumn+1:++number;
    return {id:g.id+'-'+id,garden:g.id,row,col,dx,dz,x:g.x+dx,z:g.z+dz,side:g.side};
  }));
});
// Mature decorative plants appear on six perimeter plots per garden, yielding to player plants.
export function templeGardenDisplayPlants(records){
  const occupied=new Set(records.map(p=>templePlantDisplayPlot(p)?.id));
  const decoration=TEMPLE_PLOTS.filter(p=>((p.row===0||p.row===8)&&p.col===1)||((p.row===2||p.row===6)&&(p.col===0||p.col===8))).filter(p=>!occupied.has(p.id));
  return [...records,...decoration.map(p=>({plotId:p.id,displayPlotId:p.id,seedId:['sapling','peach','pine'][(p.row+p.col)%3],plantedAt:0,growthMs:1,decorative:true}))];
}
const gardenPlotsById=new Map(TEMPLE_PLOTS.map(p=>[p.id,p]));
export function templePlantDisplayPlot(plant){
  const id=typeof plant==='string'?plant:plant?.displayPlotId===null?null:plant?.displayPlotId??plant?.plotId;
  return gardenPlotsById.get(id?.split('~',1)[0]);
}
export function assignTempleGardenPlots(records){
  if(!records)return records;
  const ordered=Object.entries(records).sort(([,a],[,b])=>a.plantedAt-b.plantedAt||a.plotId.localeCompare(b.plotId));
  const used=new Set(),pending=[],assigned=new Map();
  for(const [key,plant] of ordered){
    const preferred=plant.displayPlotId??(!plant.plotId.includes('~')?plant.plotId:null);
    const plot=gardenPlotsById.get(preferred);
    if(plot&&!used.has(plot.id)){used.add(plot.id);assigned.set(key,plot.id);}
    else pending.push([key,plant]);
  }
  for(const [key,plant] of pending){
    const original=templePlantDisplayPlot(plant.plotId);
    const available=original?TEMPLE_PLOTS.filter(p=>p.garden===original.garden&&!used.has(p.id)):[];
    available.sort((a,b)=>Math.hypot(a.x-original.x,a.z-original.z)-Math.hypot(b.x-original.x,b.z-original.z));
    const plot=available[0];
    if(plot)used.add(plot.id);
    assigned.set(key,plot?.id??null);
  }
  let next=records;
  for(const [key,plant] of ordered){
    const id=assigned.get(key);
    if(id===plant.displayPlotId||plant.displayPlotId===undefined&&id===plant.plotId)continue;
    if(next===records)next={...records};
    next[key]={...plant,displayPlotId:id};
  }
  return next;
}
export const templeGardenNear=(garden,point,extra=1)=>Math.hypot(point.x-garden.x,point.z-garden.z)<=garden.radius+extra;
export const TEMPLE_RIBBON_STATIONS=['ribbon','ribbon-north','ribbon-south'];
export const TEMPLE_PRAYER_BRANCHES=Array.from({length:15},(_,i)=>{
  const angle=i*2.399963,spread=3.2+landscapeNoise(i+13)*5.05;
  const h=3.0+i*.50,dx=Math.cos(angle),dz=Math.sin(angle);
  const crown=10.5+landscapeNoise(i+112)*4.8;
  return {points:[[.22,h,-.20],[dx*spread*.28,h+1.03,dz*spread*.26],[dx*spread*.69,crown-.89,dz*spread*.73],
    [dx*spread,crown,dz*spread]],radius:.09+landscapeNoise(i+61)*.13};
});
const prayerTwig=(i)=>[[-1.42,3.5,(i-1)*.70],[-2.7,2.69,(i-1)*1.24],[-4.77,2.19,(i-1)*1.62]];
export const TEMPLE_PRAYER_TWIGS=Array.from({length:3},(_,i)=>({points:prayerTwig(i),radius:.065}));
function ribbonAnchor(a,b,t,length,angle){
  return {x:TEMPLE_TREE.x+a[0]+(b[0]-a[0])*t,y:a[1]+(b[1]-a[1])*t-.035,
    z:TEMPLE_TREE.z+a[2]+(b[2]-a[2])*t,length,angle};
}
export const TEMPLE_RIBBON_SLOTS=TEMPLE_PRAYER_TWIGS.flatMap(({points},i)=>
  Array.from({length:8},(_,j)=>ribbonAnchor(points[1],points[2],.52+j*.061,.76+(j%3)*.12,i*.37+j*.45)));
export const TEMPLE_DECOR_RIBBONS=TEMPLE_PRAYER_BRANCHES.flatMap(({points},i)=>Array.from({length:12},(_,j)=>{
  const n=i*19+j,segment=j<5?1:2,t=.16+(j%7)*.124;
  return ribbonAnchor(points[segment],points[segment+1],t,1.1+landscapeNoise(n+14)*2.5,i*1.4+j*.72);
}));
export const templeNearRibbon=(x,z)=>Math.hypot(x-(TEMPLE_TREE.x-4.2),z-TEMPLE_TREE.z)<4.0;
const pavilionWalkX=-1.55;
export const TEMPLE_PATH_BRANCHES=[
  {axis:'z',center:pavilionWalkX,from:7.7,to:TEMPLE_BELL.z+1.72,halfWidth:1.72},
  {axis:'z',center:pavilionWalkX,from:-47.5,to:-7.7,halfWidth:1.56},
  ...TEMPLE_PAVILIONS.map(p=>({axis:'x',center:p.z,from:templePavilionEntrance(p).x,to:pavilionWalkX+1.56,halfWidth:p.stairHalf,pavilion:p.id})),
  {axis:'x',center:0,from:TEMPLE_GATE_X,to:TEMPLE_BOUNDS.maxX-1,halfWidth:TEMPLE_AXIAL_HALF_WIDTH}
];
export const TEMPLE_GARDENS=[
  ...[-1,1].flatMap(s=>[[36,18,6.8,3.6,'areca'],[27,22,7.5,4.2,'bloom'],[4.80,31.4,2.7,3.8,'areca'],[-33,45,9.5,4,'bloom'],
    [40,48.5,10,4.7,'coconut'],[-67,52,10,5,'bloom'],[-66,64,12,6,'coconut'],[31,38,8.2,4.7,'areca'],[-49,66,8,4.8,'bloom']].map(([x,z,w,d,tree])=>({x,z:s*z,w,d,tree})))
];
export const TEMPLE_GARDEN_TREES=[
  ...[-1,1].flatMap(s=>[[51,12,8.2,'coconut'],[44,10,8.6,'areca'],[27,16,6.8,'coconut'],
    [6.3,19.8,5.8,'bloom'],[23.9,39,8.1,'areca'],[-23.6,44.6,6.6,'bloom'],[-53.2,48,6,'bloom'],
    [39,41,8.9,'canopy'],[35,58.7,9.1,'canopy'],[-52,61,7.6,'canopy'],[-73,57,7,'canopy']].map(([x,z,h,k])=>[x,s*z,h,k])),
  ...TEMPLE_GARDENS.map(({x,z,tree},i)=>[x,z,(tree==='bloom'?4.8:tree==='areca'?7.6:9.4)+(i%5)*.46,tree,.24])
];
export const TEMPLE_BAMBOO=[
  ...[-1,1].flatMap(side=>Array.from({length:17},(_,i)=>({x:-106+i*10.0,z:side*(73.5+(i%2)*.30)}))
    .filter(p=>!([-1,1].some(side=>Math.abs(-28.8-p.x)<11.35&&Math.abs(side*61-p.z)<10.35)))),
  ...[-1,1].flatMap(side=>[15,25,36,46,55].map(z=>({x:TEMPLE_GATE_X-2.55,z:side*z}))),
  ...[-1,1].flatMap(side=>[8,18,29,42,55,67].map(z=>({x:TEMPLE_BOUNDS.minX+2.4,z:side*z})))
];
export const TEMPLE_PLANTED_SWEEP_TREES=TEMPLE_PLOTS.map((plot,i)=>({id:`sweep-plant-${plot.id}`,x:plot.x,z:plot.z,radius:.72,leafRadius:1.85,trunkHeight:1.7,seed:1600+i,plotId:plot.id}));
export const TEMPLE_SHEDDING_TREES=[...TEMPLE_BANYANS,
  {...TEMPLE_TREE,id:'sweep-prayer-tree',seed:851,leafRadius:5.4},
  ...TEMPLE_GARDEN_TREES.map(([x,z,h,style],i)=>({id:'sweep-garden-'+i,x,z,trunkHeight:h,radius:.42,seed:1000+i,leafRadius:Math.max(3.5,Math.min(4.8,h*.52)),style})),
  ...TEMPLE_BAMBOO.map(({x,z},i)=>({id:'sweep-bamboo-'+i,x,z,trunkHeight:2*templeBambooOriginalHeight(i,2)*.74,radius:.62,seed:1200+i,leafRadius:2.4,style:'bamboo'}))
];
export const TEMPLE_CUSHION={rowGap:3.43,columnGap:3.12,section:1.8};
export const TEMPLE_COURT_CUSHION={rowGap:2.63,columnGap:2.47,tile:2.29};
// Nhìn từ cổng về bàn thờ, chiều trái sang phải đi từ +z sang -z.
export const TEMPLE_PADS=Array.from({length:10},(_,row)=>[1,-1].flatMap(side=>
  Array.from({length:8},(_,column)=>({id:`an-${row+1}-${side<0?'a':'b'}${column+1}`,
    x:-54.9-row*TEMPLE_CUSHION.rowGap,z:side*((column<4?4.9:23.72)+(column%4)*TEMPLE_CUSHION.columnGap),
    area:`hall-${side>0?(column<4?2:1):(column<4?3:4)}`,row:row+1,column:side>0?4-column%4:column%4+1,
    rotation:-Math.PI/2,padTop:.172,ground:TEMPLE_FLOOR})))).flat();
export const TEMPLE_OUTDOOR_PADS=Array.from({length:12},(_,row)=>[-1,1].flatMap(side=>
  Array.from({length:10},(_,col)=>({id:`an-san-${row+1}-${side<0?'a':'b'}${col+1}`,x:-17.72-row*TEMPLE_COURT_CUSHION.rowGap,
    z:side*(6.32+col*TEMPLE_COURT_CUSHION.columnGap+(col>=5?2*TEMPLE_COURT_CUSHION.tile-TEMPLE_COURT_CUSHION.columnGap:0)),
    section:col<5?1:2,area:side>0?'court-left':'court-right',row:row+1,column:col+1,
    rotation:-Math.PI/2,padTop:.166,ground:0,outdoor:true})))).flat();
export const TEMPLE_FISH={id:'an-fish',x:-92.05,z:0,rotation:-Math.PI/2,kind:'fish',padTop:.194,ground:TEMPLE_FLOOR,matLength:3.52,matWidth:2.33,instrumentX:-93.20};
const altarTransform=(tiers,scale,z,sourceZ)=>({
  scale,z,sourceZ,pivot:tiers[0].x-tiers[0].depth/2,backX:-103.86,
  tiers:tiers.map(t=>({...t,x:-103.86+(t.x-(tiers[0].x-tiers[0].depth/2))*scale,
    depth:t.depth*scale,width:t.width*scale,top:t.top*scale}))
});
const outerCenter=TEMPLE_PADS.filter(p=>p.row===1&&p.area==='hall-1').reduce((sum,p)=>sum+p.z/4,0);
export const TEMPLE_ALTARS={
  main:altarTransform(MEDITATION_TIERS,1.32,0,0),
  secondary:[1,-1].map(side=>altarTransform(MEDITATION_SECONDARY_ALTAR.tiers,1.38,side*outerCenter,side*MEDITATION_SECONDARY_ALTAR.offset))
};
const altarFront=altar=>altar.tiers[0].x+altar.tiers[0].depth/2;
const ornamentX=(altar,x)=>altar.backX+(x-altar.pivot)*altar.scale;
export const TEMPLE_OFFERING_CARPETS=TEMPLE_ALTARS.secondary.map(altar=>({
  front:altarFront(altar)+.025,z:altar.z,depth:1.24,width:altar.tiers[0].width,y:TEMPLE_FLOOR+.013
}));
const altars=[TEMPLE_ALTARS.main,...TEMPLE_ALTARS.secondary];
export const TEMPLE_INCENSE_SITES={incense:TEMPLE_INCENSE,
  ...Object.fromEntries(altars.map((altar,i)=>{
    const source=i===0?ALTAR_ORNAMENTS.main:ALTAR_ORNAMENTS.secondary;
    const x=ornamentX(altar,source.incenseX??source.displayX),scale=altar.scale*source.incenseScale;
    return [i===0?'hallIncense':`hallIncense-${i-1}`,{x,z:altar.z,scale,stand:altarFront(altar)+.77,
      ashY:TEMPLE_FLOOR+altar.tiers[0].top+ALTAR_ORNAMENTS.ashTop*scale}];
  }))
};
export const TEMPLE_HALL_BURNER=TEMPLE_INCENSE_SITES.hallIncense;
const viewerOrder=[1,-1];
export const TEMPLE_ALTAR_OFFERINGS=Object.fromEntries(altars.flatMap((altar,index)=>{
  const [lower,middle]=altar.tiers,edge=altarFront(altar),carpet=TEMPLE_OFFERING_CARPETS[index-1],main=ALTAR_ORNAMENTS.main;
  const surface=(tier,x,z)=>[ornamentX(altar,x),TEMPLE_FLOOR+tier.top,altar.z+z*altar.scale];
  const positions=index===0?{
    candle:[...viewerOrder.map(side=>surface(lower,main.lowerCandleX,side*main.lowerCandleZ)),
      ...viewerOrder.map(side=>surface(middle,main.middleCandleX,side*main.middleCandleZ))],
    flowers:[0,1.23,-1.23].map(z=>surface(middle,-50.26,z))
  }:Object.fromEntries(['candle','flowers'].map(kind=>[kind,viewerOrder.map(side=>[
    carpet.front+carpet.depth/2,carpet.y,altar.z+side*ALTAR_ORNAMENTS.secondary[kind==='candle'?'candleZ':'flowerZ']*altar.scale
  ])]));
  return Object.entries(positions).flatMap(([kind,points])=>points.map((place,slot)=>{
    const replacement=index===0&&kind==='candle'&&slot>=2?slot-2:undefined;
    const x=carpet?carpet.front+carpet.depth+.48:edge+.76;
    const z=place[2]||(kind==='flowers'?-.60:0);
    return [`${kind}-${index}-${slot}`,{kind,altar:index,x,z,face:Math.atan2(place[0]-x,place[2]-z),radius:1.17,
      label:kind==='flowers'?'Dâng hoa':'Thắp nến',place,replacement,groundPlacement:!!carpet,
      tier:carpet?'carpet':kind==='flowers'||replacement!=null?'middle':'lower'}];
  }));
}));
export function templeOfferingBlocked(entries,x,z,r,from,now){
  return (entries??[]).some(entry=>{
    if(entry.expiresAt<=now)return false;
    const anchor=TEMPLE_ALTAR_OFFERINGS[entry.station];
    if(!anchor?.groundPlacement)return false;
    const [px,,pz]=anchor.place,dist=Math.hypot(x-px,z-pz);
    const bound=r+(anchor.kind==='flowers'?.32:.29);
    return dist<bound&&(!from||dist<Math.hypot(from.x-px,from.z-pz)-.0001);
  });
}
export function templeIncenseSite(id){
  const burner=TEMPLE_INCENSE_SITES[id],outdoor=id==='incense';
  if(!burner)return null;
  const {x,z}=burner,scale=burner.scale??1;
  const floor=outdoor?0:TEMPLE_FLOOR;
  return {burner,floor,scale,outdoor,ash:[x+(outdoor?.76:.11*scale),outdoor?1.668:burner.ashY,z],
    ...(!outdoor&&{tray:[burner.stand-.32,floor+1.12,z+.15],flame:[burner.stand-.35,floor+1.32,z-.18]})};
}
export const TEMPLE_PROSTRATION_LAYOUT={pads:TEMPLE_PADS,bounds:{step:.55,minX:TEMPLE_HALL.back,maxX:TEMPLE_STEP,
  minZ:-TEMPLE_HALL.halfWidth,maxZ:TEMPLE_HALL.halfWidth,maxNodes:10_000}};
const courtEdge={minX:TEMPLE_OUTDOOR_PADS.at(-1).x-TEMPLE_COURT_CUSHION.tile/2,
  maxX:TEMPLE_OUTDOOR_PADS[0].x+TEMPLE_COURT_CUSHION.tile/2,
  innerZ:TEMPLE_OUTDOOR_PADS[0].z*-1-TEMPLE_COURT_CUSHION.tile/2,
  outerZ:TEMPLE_OUTDOOR_PADS.at(-1).z+TEMPLE_COURT_CUSHION.tile/2};
export const TEMPLE_COURT_AISLE={center:(Math.abs(TEMPLE_OUTDOOR_PADS[4].z)+Math.abs(TEMPLE_OUTDOOR_PADS[5].z))/2,width:TEMPLE_COURT_CUSHION.tile};
export const TEMPLE_COURT_BORDER=.36;
export const TEMPLE_COURTS=[-1,1].map(side=>({...courtEdge,side,minZ:side<0?-courtEdge.outerZ:courtEdge.innerZ,maxZ:side<0?-courtEdge.innerZ:courtEdge.outerZ}));
export const TEMPLE_OUTDOOR_WORSHIP={minX:courtEdge.minX,maxX:courtEdge.maxX,minZ:-courtEdge.outerZ,maxZ:courtEdge.outerZ};
export const TEMPLE_GALLERY_WIDTH=4.80;
export const TEMPLE_GALLERY_Z=courtEdge.outerZ+2.81+TEMPLE_GALLERY_WIDTH/2;
export const TEMPLE_GALLERY_EAVE=5.65;
export const TEMPLE_GALLERY_LINKS=[-1,1].flatMap(side=>[-45.4,-34.1,-26.52].map(x=>({
  axis:'z',center:x,from:side*courtEdge.outerZ,to:side*(TEMPLE_GALLERY_Z-TEMPLE_GALLERY_WIDTH/2),halfWidth:1.02,galleryLink:true
})));
export const TEMPLE_GALLERIES=[-1,1].map(side=>({x:(courtEdge.minX+courtEdge.maxX)/2,z:side*TEMPLE_GALLERY_Z,
  floor:.12,depth:courtEdge.maxX-courtEdge.minX+.56,width:TEMPLE_GALLERY_WIDTH,side}));
export const templePavilionRoofs=p=>[
  {id:p.id,x:p.x,z:p.z,depth:2*p.halfX+2.56,width:2*p.halfZ+2.62,base:p.floor+TEMPLE_PAVILION_ROOF.eave,rise:TEMPLE_PAVILION_ROOF.rise,flare:.34},
  {x:p.x,z:p.z,depth:1.12*p.halfX+2.24,width:1.28*p.halfZ+2.22,base:p.floor+TEMPLE_PAVILION_ROOF.eave+4.23,rise:1.15,flare:.28}
];
export const templeGalleryRoof=g=>({id:g.side<0?'gallery-right':'gallery-left',x:g.x,z:g.z,
  depth:g.depth+1.74,width:g.width+2.06,base:g.floor+TEMPLE_GALLERY_EAVE,rise:TEMPLE_PAVILION_ROOF.rise,flare:.27,across:true});
export const TEMPLE_ROOF_CORNER_LANTERNS=[
  ...TEMPLE_PAVILIONS.map(p=>templePavilionRoofs(p)[0]),...TEMPLE_GALLERIES.map(templeGalleryRoof)
].flatMap(roof=>[-1,1].flatMap(a=>[-1,1].map(b=>{
  const reachX=roof.depth/2-.24,reachZ=roof.width/2-.24;
  const u=roof.across?reachZ/(roof.width/2):reachX/(roof.depth/2),v=roof.across?reachX/(roof.depth/2):reachZ/(roof.width/2);
  const anchor=templeRoofHeight(roof.base,roof.rise,u,v,roof.flare)+.014;
  return {structure:roof.id,x:roof.x+a*reachX,z:roof.z+b*reachZ,anchor,y:anchor-.82};
})));
export const templeGalleryColumns=g=>[-1,1].flatMap(side=>Array.from({length:9},(_,i)=>({
  x:g.x+(i-4)*(g.depth-1.6)/8,z:g.z+side*(g.width/2-.30)
})));
export const TEMPLE_COURT_WALKS=[
  {axis:'x',center:0,from:TEMPLE_HALL.front+TEMPLE_STAIR_DEPTH,to:TEMPLE_PATHS.hallEnd,halfWidth:TEMPLE_AXIAL_HALF_WIDTH},
  ...TEMPLE_COURTS.flatMap(({side,minZ,maxZ,minX,maxX})=>[
    {axis:'x',center:side*(courtEdge.innerZ+TEMPLE_AXIAL_HALF_WIDTH)/2,from:-49.30,to:maxX+2.87,halfWidth:(courtEdge.innerZ-TEMPLE_AXIAL_HALF_WIDTH)/2},
    {axis:'z',center:(minX-49.30)/2,from:side<0?minZ-2.81:4.10,to:side<0?-4.10:maxZ+2.81,halfWidth:(minX+49.30)/2},
    {axis:'z',center:maxX+1.46,from:side<0?minZ-2.81:4.10,to:side<0?-4.10:maxZ+2.81,halfWidth:1.46},
    {axis:'x',center:side*TEMPLE_COURT_AISLE.center,from:minX-.45,to:maxX+.42,halfWidth:TEMPLE_COURT_AISLE.width/2,aisle:true}
  ]),...TEMPLE_GALLERY_LINKS
];
export const TEMPLE_PATH_LIGHTS=[...[-1,1].flatMap(side=>[57,50,41,33,25.8,-7.6,-20.6,-31.8,-43.6]
  .map(x=>({x,z:side*(x<-19?courtEdge.innerZ-TEMPLE_COURT_BORDER/2:TEMPLE_AXIAL_HALF_WIDTH),heading:-side*Math.PI/2}))),
  ...[-1,1].flatMap(side=>[18.8,26.7,34.9].map(z=>({x:TEMPLE_POND.x+3.15,z:side*z,heading:Math.PI}))),
  ...[-1,1].flatMap(side=>[16.4,20.9].map(z=>({x:pavilionWalkX+1.56,z:side*z,heading:Math.PI}))),

  ...[-1,1].flatMap(side=>[-42,-32,-22].map(x=>({x,z:side*(courtEdge.outerZ+TEMPLE_COURT_BORDER/2),heading:side*Math.PI/2})))];
const outdoorProstration={pads:TEMPLE_OUTDOOR_PADS,bounds:{...TEMPLE_OUTDOOR_WORSHIP,step:.55,maxNodes:5000}};
export const templeOutdoorWorship=(x,z)=>x>=TEMPLE_OUTDOOR_WORSHIP.minX&&x<=TEMPLE_OUTDOOR_WORSHIP.maxX&&Math.abs(z)<=TEMPLE_OUTDOOR_WORSHIP.maxZ;
export const templeProstrationLayout=(x,z)=>templeOutdoorWorship(x,z)?outdoorProstration:TEMPLE_PROSTRATION_LAYOUT;
const floorPads=[...TEMPLE_PADS,...TEMPLE_OUTDOOR_PADS,TEMPLE_FISH];
const pads=new Map(floorPads.map(pad=>[pad.id,pad]));
const padBuckets=new Map(),bucketSize=4;
for(const pad of floorPads){
  const key=`${Math.floor(pad.x/bucketSize)}:${Math.floor(pad.z/bucketSize)}`;
  if(!padBuckets.has(key))padBuckets.set(key,[]);
  padBuckets.get(key).push(pad);
}
function* padsNear(x,z,r){
  for(let i=Math.floor((x-r)/bucketSize);i<=Math.floor((x+r)/bucketSize);i++){
    for(let j=Math.floor((z-r)/bucketSize);j<=Math.floor((z+r)/bucketSize);j++)yield* padBuckets.get(`${i}:${j}`)??[];
  }
}
export const templePad=id=>pads.get(id);
export const TEMPLE_HALL_BAYS=[-101.1,-92.7,-84.3,-75.9,-67.5,-59.1,-54.80];
export const TEMPLE_INTERIOR_COLUMN_LINES=[-18.99,18.99];
const sideWallColumnZ=TEMPLE_HALL.halfWidth-1.58;
export const TEMPLE_COLUMN_LINES=[-sideWallColumnZ,...TEMPLE_INTERIOR_COLUMN_LINES,sideWallColumnZ];
export const TEMPLE_COLUMNS=[...TEMPLE_HALL_BAYS.slice(0,-1).flatMap(x=>TEMPLE_COLUMN_LINES.map(z=>({x,z,r:.87}))),
  ...[-1,1].flatMap(s=>[7.8,18.99,28.2,35.1].map(z=>({x:TEMPLE_HALL.front-1.80,z:s*z,r:.88,veranda:true})))];
export const TEMPLE_GATE_COLUMNS=[-8.45,-3.55,3.55,8.45];
export const TEMPLE_STATIONS=Object.freeze({
  ...TEMPLE_ALTAR_OFFERINGS,
  incense:{label:'Thắp hương',x:TEMPLE_INCENSE.x+2.10,z:TEMPLE_INCENSE.z,face:-Math.PI/2,radius:1.85},
  ...Object.fromEntries(Object.entries(TEMPLE_INCENSE_SITES).filter(([id])=>id!=='incense').map(([id,site])=>
    [id,{kind:'hallIncense',label:'Thắp hương, cầu nguyện',x:site.stand,z:site.z,face:-Math.PI/2,radius:1.24}])),
  bell:{label:'Rung chuông',x:TEMPLE_BELL.x+3.17,z:TEMPLE_BELL.z+.34,face:-Math.PI/2,radius:1.68},
  drum:{label:'Đánh trống',x:TEMPLE_DRUM.x+1.64,z:TEMPLE_DRUM.z+.10,face:-Math.PI/2,radius:1.72},
  ...Object.fromEntries(TEMPLE_RIBBON_STATIONS.map((id,i)=>[id,{label:'Treo dải lụa cầu an',kind:'ribbon',
    x:TEMPLE_TREE.x-4.79,z:TEMPLE_TREE.z+[0,-1.58,1.58][i],face:Math.PI/2,radius:1.68}])),
  ...Object.fromEntries([0,1.555,4.79].map((angle,i)=>{
    const r=TEMPLE_POND.radius+.326;
    return [i===0?'lotus':`lotus-${i+1}`,{kind:'lotus',label:'Thả đèn hoa đăng',
      x:TEMPLE_POND.x+r*Math.cos(angle),z:r*Math.sin(angle),face:Math.atan2(-Math.cos(angle),-Math.sin(angle)),radius:1.48}];
  })),
  ...Object.fromEntries(TEMPLE_FORTUNE_CUPS.map(p=>[p.id,{label:'Xin quẻ đầu năm',kind:'fortune',x:p.x+.88,z:p.z,face:-Math.PI/2,radius:1.52}])),
  ...Object.fromEntries([.65,1.16,1.95,2.79,3.59,4.31,5.27,5.68].map((a,i)=>{
    const r=TEMPLE_POND.radius+.89;
    return [`fish-${i+1}`,{label:'Câu cá',kind:'fishing',x:TEMPLE_POND.x+r*Math.cos(a),z:r*Math.sin(a),face:Math.atan2(-Math.cos(a),-Math.sin(a)),radius:1.35}];
  })),
  ...Object.fromEntries([...TEMPLE_SHEDDING_TREES,...TEMPLE_PLANTED_SWEEP_TREES].map(tree=>[tree.id,{label:'Quét lá',kind:'sweep',x:tree.x,z:tree.z,face:0,radius:tree.leafRadius??TEMPLE_SWEEP_RADIUS}])),
  ...Object.fromEntries(TEMPLE_PLANT_GARDENS.map(g=>[g.id,{label:'Trồng cây',kind:'garden',x:g.x,z:g.z-g.side*g.radius,face:0,radius:3.05}]))
});
export const TEMPLE_PLANT_STATIONS=Object.fromEntries(TEMPLE_PLOTS.map(p=>[p.id,{kind:'planting',x:p.x,z:p.z-p.side*.925,face:p.side>0?0:Math.PI,radius:12}]));
export const templeStation=id=>TEMPLE_STATIONS[id]??TEMPLE_PLANT_STATIONS[id];
export const TEMPLE_POND_ACTIONS={'pond-fishing':'fishing','pond-lotus':'lotus'};
const pondStations=Object.entries(TEMPLE_STATIONS).filter(([,spot])=>spot.kind==='fishing'||spot.kind==='lotus');
export function templePondStations(point,kind){
  return pondStations.filter(([,spot])=>spot.kind===kind)
    .map(([id,spot])=>({id,distance:Math.hypot(point.x-spot.x,point.z-spot.z)}))
    .sort((a,b)=>a.distance-b.distance).map(({id})=>id);
}
export const templeCushionsNear=(x,z,r)=>[...padsNear(x,z,r)].filter(p=>p!==TEMPLE_FISH&&Math.hypot(x-p.x,z-p.z)<r);
export function templeLeaves(tree,seed=1){
  const result=[];
  const outer=tree.leafRadius??TEMPLE_SWEEP_RADIUS,inner=tree.radius+.45;
  let state=(Math.imul(seed+17,23827)^Math.imul(tree.seed+13,67459))>>>0;
  const sample=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;};
  for(let i=0;i<180;i++){
    const angle=sample()*Math.PI*2,r=Math.sqrt(inner**2+(outer**2-inner**2)*sample());
    const x=tree.x+Math.cos(angle)*r,z=tree.z+Math.sin(angle)*r;
    if(!templeBlocked(x,z,.11)&&templeGround(x,z)===0)result.push({x,z,angle:sample()*Math.PI*2,size:.12+sample()*.105,petal:!!(tree.style==='bloom'||tree.petalColor)&&sample()>.43});
    if(result.length===(tree.leafRadius?15:82))break;
  }
  return result;
}
export const TEMPLE_OUTFIT={outfitId:'default',equippedItems:[],outfitStyle:'casual',shirtColor:'#8d9ba8',outfit:'#8d9ba8',
  pantsColor:'#606e7d',skirtColor:'#606e7d',shortsColor:'#606e7d',femaleLowerOutfit:'shorts',showMarking:false};

export function templeInHall(x,z){return x<TEMPLE_HALL.front&&x>TEMPLE_HALL.back&&Math.abs(z)<TEMPLE_HALL.halfWidth;}
export function templeGround(x,z,foot=false){
  const inHall=templeInHall(x,z);
  const stair=x>=TEMPLE_HALL.front&&Math.abs(z)<TEMPLE_STAIR_WIDTH/2;
  let y=inHall?TEMPLE_FLOOR:stair?TEMPLE_FLOOR*Math.min(1,Math.max(0,(TEMPLE_HALL.front+TEMPLE_STAIR_DEPTH-x)/TEMPLE_STAIR_DEPTH)):0;
  for(const g of TEMPLE_GALLERIES){
    if(Math.abs(x-g.x)<g.depth/2&&Math.abs(z-g.z)<g.width/2)y=Math.max(y,g.floor);
    else if(TEMPLE_GALLERY_LINKS.some(p=>Math.sign(p.to)===g.side&&Math.abs(x-p.center)<p.halfWidth)){
      const reach=g.z*g.side-g.width/2-Math.abs(z);
      if(reach>=0&&reach<.55)y=Math.max(y,g.floor*(1-reach/.55));
    }
  }
  for(const p of TEMPLE_PAVILIONS){
    const front=p.x+p.halfX;
    if(x>=p.x-p.halfX&&x<=front&&Math.abs(z-p.z)<=p.halfZ)y=Math.max(y,p.floor);
    else if(x>front&&x<=front+p.stairDepth&&Math.abs(z-p.z)<=p.stairHalf)
      y=Math.max(y,p.floor*Math.ceil(p.steps*(front+p.stairDepth-x)/p.stairDepth)/p.steps);
  }
  for(const p of [TEMPLE_TOWER,TEMPLE_GUANYIN]){
    const dx=Math.abs(x-p.x),dz=Math.abs(z-p.z),edge=Math.max(dx,dz,(dx+dz)/Math.SQRT2),width=p.platformRadius*Math.cos(Math.PI/8);
    if(edge<width+platformRamp)y=Math.max(y,.20*Math.min(1,(width+platformRamp-edge)/platformRamp));
  }
  if(foot&&(inHall&&x<TEMPLE_STEP||templeOutdoorWorship(x,z))){
    let pad;
    for(const p of padsNear(x,z,.61))if(Math.hypot(p.x-x,p.z-z)<.61){pad=p;break;}
    if(pad){const edge=Math.min(1,(.61-Math.hypot(x-pad.x,z-pad.z))/.16);y+=pad.padTop*edge*edge*(3-2*edge);}
  }
  return y;
}

const hallSideCenter=(TEMPLE_HALL_SIDE_END+TEMPLE_HALL.back)/2,hallSideDepth=TEMPLE_HALL_SIDE_END-TEMPLE_HALL.back;
const compoundCenter=(TEMPLE_BOUNDS.minX+TEMPLE_GATE_X)/2,compoundHalf=(TEMPLE_GATE_X-TEMPLE_BOUNDS.minX)/2;
const frontWallStart=TEMPLE_GATE_COLUMNS.at(-1)+TEMPLE_GATE_FOOTING.size/2-.425;
export const TEMPLE_WALLS=[...[-1,1].flatMap(s=>[
  {x:TEMPLE_GATE_X,z:s*(TEMPLE_BOUNDS.maxZ+frontWallStart)/2,rx:.47,rz:(TEMPLE_BOUNDS.maxZ-frontWallStart)/2},
  {x:compoundCenter,z:s*TEMPLE_BOUNDS.maxZ,rx:compoundHalf,rz:.47}
]),{x:TEMPLE_BOUNDS.minX,z:0,rx:.47,rz:TEMPLE_BOUNDS.maxZ}];
const solid=[
  ...BOARD_TABLES.flatMap(t=>[[t.x,t.z,1.1,1.1],...t.seats.map(s=>[s.x,s.z,.43,.43])]),
  ...TEMPLE_GARDEN_SIGNS.map(s=>[s.x,s.z,s.width/2,.11]),
  ...TEMPLE_GATE_COLUMNS.map(z=>[TEMPLE_GATE_X,z,TEMPLE_GATE_FOOTING.size/2,TEMPLE_GATE_FOOTING.size/2]),
  ...TEMPLE_WALLS.map(({x,z,rx,rz})=>[x,z,rx,rz]),
  ...[-1,1].map(s=>[hallSideCenter,s*TEMPLE_HALL.halfWidth,hallSideDepth/2,.29]),
  ...TEMPLE_GALLERIES.flatMap(g=>templeGalleryColumns(g).map(p=>[p.x,p.z,.29,.29])),
  [TEMPLE_HALL.back,0,.35,TEMPLE_HALL.halfWidth+.2],
  ...[TEMPLE_ALTARS.main,...TEMPLE_ALTARS.secondary].map(({z,tiers})=>[tiers[0].x,z,tiers[0].depth/2+.045,tiers[0].width/2]),
  [TEMPLE_FISH.instrumentX,0,.46,.48],
  [TEMPLE_FORTUNE_STAND.x-1.94,TEMPLE_FORTUNE_STAND.z,.51,2.72],

  ...TEMPLE_GARDENS.map(p=>[p.x,p.z,p.w/2,p.d/2]),
  ...TEMPLE_GARDEN_TREES.map(([x,z,,style])=>[x,z,style==='coconut'||style==='areca'?.23:.38,style==='coconut'||style==='areca'?.23:.38]),
  ...TEMPLE_BAMBOO.map(({x,z})=>[x,z,.56,.55]),
  ...TEMPLE_PATH_LIGHTS.map(({x,z})=>[x,z,.14,.14]),
  ...TEMPLE_RAILS.map(p=>[p.x,p.z,.31,p.length/2]),
  ...TEMPLE_COLUMNS.map(({x,z,r})=>[x,z,r*1.27,r*1.27]),
  ...TEMPLE_PAVILIONS.flatMap(p=>[
    ...templePavilionRails(p).map(r=>[r.x,r.z,r.axis==='x'?r.length/2:.16,r.axis==='z'?r.length/2:.16]),
    ...[-1,1].map(side=>[p.x+p.halfX,p.z+side*(p.halfZ+p.stairHalf)/2,.14,(p.halfZ-p.stairHalf)/2]),
    ...[-1,1].flatMap(a=>[-1,1].map(b=>[p.x+a*(p.halfX-.49),p.z+b*(p.halfZ-.49),.51,.51]))
  ])
];
const circles=[TEMPLE_TREE,...TEMPLE_BANYANS,...TEMPLE_BANYANS.flatMap(rootsFor),...TEMPLE_BANYANS.flatMap(templeAerialRoots).filter(r=>r.low),...TEMPLE_GUANYIN_LAMPS,...TEMPLE_TOWER_LAMPS,TEMPLE_INCENSE,{...TEMPLE_BELL,radius:1},
  {...TEMPLE_DRUM,radius:1.24},TEMPLE_GUANYIN,TEMPLE_TOWER,TEMPLE_POND];
const collisionCells=new Map(),collisionSize=8;
function indexObstacle(bounds,contains){
  const [minX,minZ,maxX,maxZ]=bounds;
  for(let i=Math.floor(minX/collisionSize);i<=Math.floor(maxX/collisionSize);i++){
    for(let j=Math.floor(minZ/collisionSize);j<=Math.floor(maxZ/collisionSize);j++){
      const key=i*512+j;
      if(!collisionCells.has(key))collisionCells.set(key,[]);
      collisionCells.get(key).push(contains);
    }
  }
}
for(const [x,z,rx,rz] of solid)indexObstacle([x-rx,z-rz,x+rx,z+rz],
  (px,pz,r)=>Math.abs(px-x)<rx+r&&Math.abs(pz-z)<rz+r);
for(const {x,z,radius} of circles)indexObstacle([x-radius,z-radius,x+radius,z+radius],
  (px,pz,r)=>(px-x)**2+(pz-z)**2<(radius+r)**2);

export function templeBlocked(x,z,r=.31){
  const b=TEMPLE_BOUNDS;
  if(x-r<b.minX||x+r>b.maxX||z-r<b.minZ||z+r>b.maxZ)return true;
  for(let i=Math.floor((x-r)/collisionSize);i<=Math.floor((x+r)/collisionSize);i++){
    for(let j=Math.floor((z-r)/collisionSize);j<=Math.floor((z+r)/collisionSize);j++){
      if(collisionCells.get(i*512+j)?.some(contains=>contains(x,z,r)))return true;
    }
  }
  return false;
}
export function templeIncenseReserved(x,z,r,owner,ignore,from){
  return owner&&owner!==ignore&&['pray','stand'].some(key=>{
    const p=TEMPLE_OUTDOOR_INCENSE[key],distance=Math.hypot(x-p.x,z-p.z);
    return distance<r+.35&&(!from||distance<Math.hypot(from.x-p.x,from.z-p.z)-.0001);
  });
}
export function templeWeaponPlacement(origin,heading,occupancy,owner,approach,blocked=()=>false){
  const turns=approach?[Math.PI*.75,-Math.PI*.75,Math.PI/2,-Math.PI/2,Math.PI,0]:[Math.PI/2,-Math.PI/2,Math.PI,0,Math.PI*.75,-Math.PI*.75];
  for(const radius of [1.02,1.22,1.42,1.65])for(const turn of turns){
    const x=origin.x+Math.sin(heading+turn)*radius,z=origin.z+Math.cos(heading+turn)*radius;
    if(!templeBlocked(x,z,.29)&&!templeReserved(x,z,.29,occupancy,owner)&&!blocked(x,z))return {x,z,y:templeGround(x,z)};
  }
  return null;
}
export function templePondReserved(x,z,r,actions,ignore,from){
  for(const [id,action] of actions??[]){
    if(id===ignore||!action.target||!['fishing','lotus'].includes(action.kind))continue;
    const point=action.target,distance=Math.hypot(x-point.x,z-point.z);
    if(distance<r+.43&&(!from||distance+1e-4<Math.hypot(from.x-point.x,from.z-point.z)))return true;
  }
  return false;
}
export function templeReserved(x,z,r,occupancy,ignore,from){
  for(const [id,owner] of Object.entries(occupancy??{})){
    if(owner===ignore)continue;
    const p=templePad(id)??templeStation(id);
    if(!p)continue;
    const gap=Math.hypot(x-p.x,z-p.z),limit=r+(pads.has(id)?.58:.43);
    if(gap<limit&&(!from||gap+1e-4<Math.hypot(from.x-p.x,from.z-p.z)))return true;
  }
  return false;
}
export function templeNearby(player,occupancy,excludeKind,ownId,accept=id=>!id.startsWith('sweep-plant-')){
  if(!player)return null;
  const distance=p=>Math.hypot(player.x-p.x,player.z-p.z);
  const close=Object.entries(TEMPLE_STATIONS).filter(([id,p])=>accept(id,p)&&(!excludeKind||p.kind!==excludeKind)&&distance(p)<p.radius&&(!occupancy?.[id]||['sweep','fishing','fortune','drum','bell','candle','flowers'].includes(p.kind??id)));
  for(const garden of TEMPLE_PLANT_GARDENS)if(templeGardenNear(garden,player)&&!close.length)close.push([garden.id,{x:player.x,z:player.z}]);
  if(player.x<TEMPLE_STEP||templeOutdoorWorship(player.x,player.z))for(const pad of padsNear(player.x,player.z,1.36))if((!occupancy?.[pad.id]||occupancy[pad.id]===ownId)&&distance(pad)<1.36)close.push([pad.id,pad]);
  return close.sort((a,b)=>distance(a[1])-distance(b[1]))[0]?.[0]??null;
}
