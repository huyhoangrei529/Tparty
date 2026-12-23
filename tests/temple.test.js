import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Box3,Group,Mesh,Texture,Vector3} from 'three';
import {buildTemplePaving} from '../public/js/temple-courtyard.js';
import {templeStoneLampPillarGeometry,templeStoneLampVerticalLayout} from '../public/js/temple-monuments.js';
import {TEMPLE_PADS,TEMPLE_STATIONS,TEMPLE_FLOOR,TEMPLE_STEP,TEMPLE_PROSTRATION_LAYOUT,TEMPLE_GATE_X,TEMPLE_GATE_COLUMNS,
  TEMPLE_POND,TEMPLE_INCENSE,TEMPLE_INCENSE_SITES,templeIncenseSite,TEMPLE_OUTDOOR_INCENSE,TEMPLE_SPAWN,TEMPLE_FISH,TEMPLE_WALK_BOUNDS,templeGround,templeBlocked,templeReserved,templeNearby,
  TEMPLE_BANYAN,TEMPLE_GATE_HEIGHT,TEMPLE_WALL_HEIGHT,TEMPLE_WALLS,TEMPLE_BOUNDS,TEMPLE_PATHS,TEMPLE_ORIGINAL_PATHS,
  TEMPLE_OUTDOOR_PADS,TEMPLE_CUSHION,TEMPLE_GUANYIN,TEMPLE_TOWER,TEMPLE_LATERAL_PATH_END,TEMPLE_TOWER_PATH_END,TEMPLE_LATERAL_PREVIOUS,
  TEMPLE_BELL,TEMPLE_DRUM,TEMPLE_DRUM_HOLDER,TEMPLE_DRUMSTICK_RESTS,TEMPLE_DRUMSTICK_MODEL,TEMPLE_DRUM_HANDLE_REST_HEIGHT,TEMPLE_PAVILIONS,TEMPLE_COURTS,TEMPLE_COURT_AISLE,TEMPLE_PATH_BRANCHES,templePavilionEntrance,templePavilionRails,templeProstrationLayout,TEMPLE_BANYANS,templeAerialRoots,TEMPLE_SWEEP_RADIUS,templeBambooOriginalHeight,templeLeaves,TEMPLE_PLOTS,TEMPLE_GARDEN_GRID,assignTempleGardenPlots,
  TEMPLE_COLUMNS,TEMPLE_HALL,TEMPLE_ALTARS,TEMPLE_GALLERIES,TEMPLE_GALLERY_LINKS,TEMPLE_ROOF_CORNER_LANTERNS,templeGalleryRoof,templePavilionRoofs,templePlantDisplayPlot,TEMPLE_HALL_SIDE_END,templeGalleryColumns,TEMPLE_STAIR_WIDTH,TEMPLE_RAILS,TEMPLE_COLUMN_LINES,TEMPLE_COURT_CUSHION,TEMPLE_PLANT_GARDENS,
  TEMPLE_GUANYIN_LAMPS,TEMPLE_TOWER_LAMPS,TEMPLE_STONE_LAMP_HEIGHT,TEMPLE_TREE,TEMPLE_PRAYER_BRANCHES,TEMPLE_PRAYER_TWIGS,TEMPLE_RIBBON_SLOTS,TEMPLE_DECOR_RIBBONS,templeStation,
  TEMPLE_INTERIOR_COLUMN_LINES,TEMPLE_HALL_BAYS,TEMPLE_GATE_LIFT,TEMPLE_GATE_COLUMN_HEIGHTS,TEMPLE_GATE_FOOTING,TEMPLE_GATE_ROOFS} from '../public/js/temple-layout.js';
import {sampleTempleKoi,KOI_COUNT} from '../public/js/temple-pond.js';
import {TEMPLE_PILGRIM_ROUTES,createTempleNpcIndex,sampleTempleNpc} from '../public/js/temple-npc-motion.js';
import {createTempleNpcs} from '../temple-npcs.js';
import {planTapRoute} from '../public/js/scene-touch.js';
import {TEMPLE_ACTIVITY_LENGTH,TEMPLE_FORTUNES,TEMPLE_BEAT,TEMPLE_RHYTHM_MS,sampleTempleAction,templeKneelingPrayer,templeRhythm,templeBellAngle,templeSweepStroke,templeRitualTargets} from '../public/js/temple-activities.js';
import {findProstrationCushion,createMeditationSession,sampleMeditation} from '../public/js/meditation-session.js';
import {createTempleSystem} from '../temple-system.js';
import {templePondWalkway} from '../public/js/temple-layout.js';
import {createShop} from '../shop.js';
import {TEMPLE_TOOL_COOLDOWN,TEMPLE_SWEEP_MS,TEMPLE_LEAF_COOLDOWN,TEMPLE_RIBBON_LIFETIME,TEMPLE_BELL_IMPACT,TEMPLE_INCENSE_PLACE,
  TEMPLE_RIBBON_ATTACH,TEMPLE_DRUM_STRIKES,templeFishingZone,templeFishingPhase,templeGrowth} from '../public/js/temple-rules.js';
import {sampleTempleAtmosphere,createTempleSkyRandom,TEMPLE_SKY_SEED} from '../public/js/temple-atmosphere.js';
import {sampleTemplePerformance} from '../public/js/temple-performance.js';

function setup(options={}){
  const owner={id:'a',...TEMPLE_STATIONS.incense,rotation:0};
  const visitor={id:'b',x:9,z:0,rotation:0};
  const room={players:new Map([[owner.id,owner],[visitor.id,visitor]])};
  const events=[],publicStates=[];let time=100_000;
  const temple=createTempleSystem({room,clock:()=>time,filter:text=>text.replace('rude','••••'),...options,
    notify:(id,event)=>events.push({id,event}),emit:(state,hit)=>publicStates.push(state??hit)});
  return {temple,owner,visitor,room,events,publicStates,advance(ms){time+=ms;temple.tick(time,()=>{});},clock:()=>time};
}

test('the temple gate, walkways, stations and independent cushions use shared collision',()=>{
  for(let x=TEMPLE_SPAWN.x;x>=TEMPLE_FISH.x-.05;x-=.25){
    if(Math.abs(x-TEMPLE_POND.x)<TEMPLE_POND.radius+.31)continue;
    if(Math.abs(x-TEMPLE_INCENSE.x)<TEMPLE_INCENSE.radius+.31){
      for(const z of [-2.42,2.42])assert.equal(templeBlocked(x,z),false,`incense bypass x=${x} z=${z}`);
      continue;
    }
    assert.equal(templeBlocked(x,0),false,`center route x=${x}`);
  }
  assert.ok(templeBlocked(TEMPLE_GATE_X,TEMPLE_GATE_COLUMNS[2]));
  assert.ok(templeBlocked(TEMPLE_POND.x,TEMPLE_POND.z));
  assert.ok(templeBlocked(TEMPLE_INCENSE.x,TEMPLE_INCENSE.z));
  assert.equal(templeGround(TEMPLE_STEP+.72,0),0);
  assert.equal(templeGround(TEMPLE_STEP-.72,0),TEMPLE_FLOOR);
  assert.ok(templeGround(TEMPLE_STEP-.31,0)>templeGround(TEMPLE_STEP+.31,0));
  for(const [id,p] of Object.entries(TEMPLE_STATIONS)){
    if(p.kind==='sweep')continue;
    assert.ok(!templeBlocked(p.x,p.z),id);
    assert.equal(templeNearby(p,{}),id);
  }
  assert.equal(TEMPLE_PADS.length,160);
  const pad=TEMPLE_PADS[10],player={x:pad.x+1.04,z:pad.z,rotation:-Math.PI/2};
  const place=findProstrationCushion(player,{},templeBlocked,undefined,TEMPLE_PROSTRATION_LAYOUT);
  assert.equal(place.pad.id,pad.id);
  const session=createMeditationSession(pad,player,0,place.route,true);
  assert.equal(sampleMeditation(session,session.seatedAt+1500).x,pad.x);
  assert.equal(sampleMeditation(session,session.seatedAt+1500).y,TEMPLE_FLOOR);
  assert.ok(templeReserved(pad.x,pad.z,.31,{[pad.id]:'assigned'},'someoneElse'));
});

test('the temple path lengths are expanded once and the enclosing wall only opens at the gate',()=>{
  const nearly=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,[a,b].join(' != '));
  const ring=TEMPLE_POND.radius+TEMPLE_POND.pathWidth;
  nearly(TEMPLE_GATE_X-TEMPLE_POND.x-ring,TEMPLE_ORIGINAL_PATHS.gate*1.5);
  nearly(TEMPLE_POND.x-ring-TEMPLE_PATHS.hallEnd,TEMPLE_ORIGINAL_PATHS.hall*1.5);
  nearly(TEMPLE_LATERAL_PATH_END-ring,TEMPLE_LATERAL_PREVIOUS.guanyin*.75);
  nearly(TEMPLE_TOWER_PATH_END-ring,TEMPLE_LATERAL_PREVIOUS.tower*.75);
  assert.equal(TEMPLE_WALL_HEIGHT,2.5);
  assert.ok(TEMPLE_BANYANS.some(banyan=>banyan.trunkHeight>TEMPLE_GATE_HEIGHT));
  for(const wall of TEMPLE_WALLS)for(const offset of [-.99,-.55,0,.45,.99]){
    assert.ok(templeBlocked(wall.x+(wall.rx>wall.rz?offset*wall.rx:0),wall.z+(wall.rz>wall.rx?offset*wall.rz:0)));
  }
  assert.equal(templeBlocked(TEMPLE_GATE_X,0),false);
  assert.ok(templeBlocked(TEMPLE_BOUNDS.minX,0));
  for(const pavilion of TEMPLE_PAVILIONS){
    const entrance=templePavilionEntrance(pavilion),branch=TEMPLE_PATH_BRANCHES.find(p=>p.pavilion===pavilion.id);
    assert.equal(branch.center,entrance.z);
    assert.equal(branch.from,entrance.x);
    assert.ok(branch.to>branch.from);
    for(const court of TEMPLE_COURTS)assert.ok(branch.from>court.maxX);
    assert.equal(templeGround(pavilion.x,pavilion.z),pavilion.floor);
    assert.equal(templeGround(entrance.x+.05,entrance.z),0);
    for(let i=1;i<=pavilion.steps;i++){
      const x=entrance.x-(i-.5)*pavilion.stairDepth/pavilion.steps;
      nearly(templeGround(x,entrance.z),pavilion.floor*i/pavilion.steps);
      assert.equal(templeBlocked(x,entrance.z),false);
    }
    for(const rail of templePavilionRails(pavilion))assert.equal(templeBlocked(rail.x,rail.z),true);
    assert.equal(templeGround(pavilion.x,pavilion.z+pavilion.halfZ+.05),0);
  }
  for(const site of [TEMPLE_GUANYIN,TEMPLE_TOWER]){
    nearly(site.x,TEMPLE_POND.x);
    nearly(Math.abs(site.z)-site.platformRadius*Math.cos(Math.PI/8)-.46,site===TEMPLE_GUANYIN?TEMPLE_LATERAL_PATH_END:TEMPLE_TOWER_PATH_END);
    assert.equal(templeBlocked(site.x,site.z),true);
    const access={x:site.x,z:site.z-Math.sign(site.z)*(site.radius+.78)};
    assert.equal(templeBlocked(access.x,access.z),false);
    assert.ok(templeGround(access.x,access.z)>0);
    assert.ok(planTapRoute(TEMPLE_SPAWN,access,templeBlocked,TEMPLE_WALK_BOUNDS));
  }
});

test('400 unique cushions have the specified independent areas, row counts and approach clearance',()=>{
  assert.equal(TEMPLE_OUTDOOR_PADS.length,240);
  const all=[...TEMPLE_PADS,...TEMPLE_OUTDOOR_PADS];
  assert.equal(new Set(all.map(p=>p.id)).size,400);
  for(const [area,rows,columns] of [['hall-1',10,4],['hall-2',10,4],['hall-3',10,4],['hall-4',10,4],['court-left',12,10],['court-right',12,10]]){
    const section=all.filter(p=>p.area===area);
    assert.equal(section.length,rows*columns);
    for(let row=1;row<=rows;row++)assert.equal(new Set(section.filter(p=>p.row===row).map(p=>p.column)).size,columns);
  }
  const pad=TEMPLE_OUTDOOR_PADS[0],player={x:pad.x+1.02,z:pad.z,rotation:pad.rotation};
  assert.equal(templeNearby(player,{}),pad.id);
  assert.equal(templeNearby(player,{[pad.id]:'other-player'}),null);
  assert.ok(Math.abs(TEMPLE_OUTDOOR_PADS[20].x-pad.x+TEMPLE_COURT_CUSHION.rowGap)<1e-8);
  assert.ok(Math.abs(Math.abs(TEMPLE_OUTDOOR_PADS[1].z-pad.z)-TEMPLE_COURT_CUSHION.columnGap)<1e-8);
  assert.ok(TEMPLE_COURT_CUSHION.tile<2.94&&TEMPLE_COURT_CUSHION.rowGap>2.32);
  const found=findProstrationCushion(player,{},templeBlocked,undefined,templeProstrationLayout(player.x,player.z));
  assert.equal(found.pad.id,pad.id);
  const session=createMeditationSession(pad,player,0,found.route,true);
  assert.equal(sampleMeditation(session,session.seatedAt+1500).y,0);
  assert.equal(sampleMeditation(session,session.seatedAt+1500).x,pad.x);
  for(const outdoor of TEMPLE_OUTDOOR_PADS)assert.ok(outdoor.x-TEMPLE_COURT_CUSHION.tile/2>TEMPLE_HALL.front+2);
  for(const cushion of all){
    for(const column of TEMPLE_COLUMNS)assert.ok(Math.hypot(cushion.x-column.x,cushion.z-column.z)>1.18+column.r*1.275);
    for(let x=cushion.x-1.28;x<=cushion.x+1.04;x+=.12)assert.ok(!templeBlocked(x,cushion.z),cushion.id);
  }
});

test('the central approach stays open and veranda posts, side rails and tower grounds preserve access',()=>{
  assert.equal(TEMPLE_COLUMN_LINES.length,4);
  assert.deepEqual(TEMPLE_COLUMN_LINES.slice(1,-1),TEMPLE_INTERIOR_COLUMN_LINES);
  for(const x of TEMPLE_HALL_BAYS.slice(0,-1)){
    assert.deepEqual(TEMPLE_COLUMNS.filter(p=>!p.veranda&&p.x===x).map(p=>p.z),TEMPLE_COLUMN_LINES);
    if(x>TEMPLE_FISH.x+2)assert.equal(templeBlocked(x,0),false);
  }
  for(const post of TEMPLE_COLUMNS){
    assert.ok(post.x+post.r*1.275<TEMPLE_HALL.front);
    assert.ok(Math.abs(post.z)+post.r*.85*3.15/2<TEMPLE_HALL.halfWidth-.19-.095);
    assert.equal(templeGround(post.x,post.z),TEMPLE_FLOOR);
  }
  for(const rail of TEMPLE_RAILS)assert.ok(templeBlocked(rail.x,rail.z));
  assert.equal(templeGround(TEMPLE_STEP,TEMPLE_STAIR_WIDTH),0);
  assert.ok(!templeBlocked(TEMPLE_HALL.front,0));
  const [largest,second]=[...TEMPLE_BANYANS].sort((a,b)=>b.trunkHeight-a.trunkHeight);
  assert.ok(largest.x>40&&second.x>40&&largest.z*second.z<0&&second.trunkHeight>TEMPLE_TREE.trunkHeight);
  assert.equal(TEMPLE_STONE_LAMP_HEIGHT,1);
  assert.equal(TEMPLE_GUANYIN.pedestalHeight,2);
  for(const lamp of TEMPLE_GUANYIN_LAMPS){
    assert.ok(Math.abs(templeGround(lamp.x,lamp.z)-.20)<.001);
    assert.ok(templeBlocked(lamp.x,lamp.z));
  }
  for(const gallery of TEMPLE_GALLERIES){
    for(const p of templeGalleryColumns(gallery))assert.ok(templeBlocked(p.x,p.z));
    for(let x=gallery.x-gallery.depth/2+.2;x<gallery.x+gallery.depth/2;x+=.3){
      assert.equal(templeBlocked(x,gallery.z),false);
      assert.equal(templeGround(x,gallery.z),gallery.floor);
    }
  }
  const gardenStart=TEMPLE_STATIONS['garden-1'],outerPlot=templeStation('garden-1-10');
  assert.ok(planTapRoute(gardenStart,outerPlot,templeBlocked,{...TEMPLE_WALK_BOUNDS,step:.82}));
  for(const garden of TEMPLE_PLANT_GARDENS){
    const plots=TEMPLE_PLOTS.filter(p=>p.garden===garden.id);
    assert.equal(plots.length,65);
    assert.ok(Math.abs(garden.z)+garden.halfZ<TEMPLE_BOUNDS.maxZ-1.5);
    for(const plot of plots){
      const stance=templeStation(plot.id);
      assert.ok(!templeBlocked(stance.x,stance.z),plot.id);
      assert.ok(planTapRoute(TEMPLE_STATIONS[garden.id],stance,templeBlocked,TEMPLE_WALK_BOUNDS),plot.id);
    }
  }
});

test('all stone lantern pillars render at exactly one world unit and meet the raised lantern heads',()=>{
  assert.equal(TEMPLE_STONE_LAMP_HEIGHT,1);
  const pillar=templeStoneLampPillarGeometry();pillar.computeBoundingBox();
  assert.equal(pillar.boundingBox.min.y,0);
  assert.equal(pillar.boundingBox.max.y,TEMPLE_STONE_LAMP_HEIGHT);
  assert.equal(pillar.boundingBox.max.y-pillar.boundingBox.min.y,1);
  const positions=[...TEMPLE_GUANYIN_LAMPS,...TEMPLE_TOWER_LAMPS];
  assert.equal(positions.length,16);
  const layout=templeStoneLampVerticalLayout(8.4/6*.84);
  const worldPillar=new Mesh(pillar);worldPillar.position.y=layout.baseY;worldPillar.updateMatrixWorld(true);
  const bounds=new Box3().setFromObject(worldPillar);
  assert.equal(bounds.min.y,.20);
  assert.equal(bounds.max.y,1.20);
  assert.ok(Math.abs(layout.pillarTopY-layout.headBottomY)<1e-12);
  assert.ok(layout.glassCenterY>layout.headBottomY&&layout.glassCenterY<layout.headTopY);
  assert.ok(Math.abs(layout.glassCenterY-(layout.pillarTopY+(5.09-4.72)*(8.4/6*.84)))<1e-12);
  assert.ok(layout.headTopY>layout.pillarTopY);
  assert.ok(positions.every(({x,z})=>Number.isFinite(x)&&Number.isFinite(z)));
});

test('reservations are exclusive, cancelable, and carry sampled positions for late viewers',()=>{
  const s=setup(),{temple,owner,visitor}=s;
  assert.equal(temple.begin(visitor,{id:'incense'}).error,'TEMPLE_DISTANCE');
  const result=temple.begin(owner,{id:'incense',count:3});assert.ok(result.ok);
  visitor.x=owner.x+.86;visitor.z=owner.z;assert.equal(temple.begin(visitor,{id:'incense'}).error,'TEMPLE_OCCUPIED');
  visitor.x+=2.5;
  const state=temple.snapshot(),[action]=state.actions;
  assert.equal(action.token,result.token);
  assert.equal(sampleTempleAction(action,action.arriveAt).x,action.target.x);
  for(let i=0;i<100;i++)s.advance(110);
  assert.equal(s.events[0].event.count,1);
  assert.equal(temple.snapshot().effects[0].kind,'incense');
  owner.x+=2;Object.assign(visitor,TEMPLE_STATIONS.incense);assert.ok(temple.begin(visitor,{id:'incense'}).ok);
  assert.ok(temple.release(visitor));assert.deepEqual(temple.snapshot().stations,{});
});

test('fishing starts in place and lanterns approach the nearest edge',()=>{
  const radius=TEMPLE_POND.radius+.65;
  for(let i=0;i<12;i++)for(const [id,kind] of [['pond-fishing','fishing'],['pond-lotus','lotus']]){
    const {temple,owner}=setup();
    const a=i*Math.PI/6;
    Object.assign(owner,{x:TEMPLE_POND.x+Math.cos(a)*radius,z:TEMPLE_POND.z+Math.sin(a)*radius});
    assert.ok(templePondWalkway(owner));
    assert.ok(temple.lanternStock(owner,'pond-lotus').ok);
    const result=temple.begin(owner,{id,wish:'Bình an'});
    assert.ok(result.ok,JSON.stringify({i,id,result}));
    const [action]=temple.snapshot().actions;
    assert.equal(action.kind,kind);
    if(kind==='fishing'){assert.equal(action.target.x,owner.x);assert.equal(action.target.z,owner.z);}else assert.ok(Math.hypot(action.target.x-owner.x,action.target.z-owner.z)<.3);
    assert.equal(temple.snapshot().stations[action.id],owner.id);
    for(let t=action.startedAt;t<=action.arriveAt;t+=48){
      const point=sampleTempleAction(action,t);
      assert.ok(!templeBlocked(point.x,point.z),JSON.stringify({i,id,point}));
    }
  }
  const {temple,owner}=setup();
  for(const x of [TEMPLE_POND.x,TEMPLE_POND.x+TEMPLE_POND.radius+TEMPLE_POND.pathWidth+1]){
    Object.assign(owner,{x,z:0});
    assert.equal(temple.begin(owner,{id:'pond-fishing'}).error,'TEMPLE_POND_EDGE');
    assert.equal(temple.lanternStock(owner,'pond-lotus').error,'TEMPLE_POND_EDGE');
  }
});

test('tap navigation can circle either side of the pond and reach the enlarged hall',()=>{
  const goal={x:TEMPLE_STEP-4,z:0};
  for(const sign of [-1,1]){
    let next=TEMPLE_SPAWN;
    for(const point of [{x:TEMPLE_POND.x,z:sign*(TEMPLE_POND.radius+2.4)},goal]){
      const route=planTapRoute(next,point,templeBlocked,TEMPLE_WALK_BOUNDS);
      assert.ok(route?.length);assert.deepEqual(route.at(-1),point);next=point;
    }
  }
  assert.equal(planTapRoute(TEMPLE_SPAWN,TEMPLE_POND,templeBlocked,TEMPLE_WALK_BOUNDS),null);
  assert.equal(templeNearby({x:TEMPLE_POND.x+2.05,z:TEMPLE_POND.z},{}),null);
});

test('pilgrim routes avoid the enlarged temple architecture and both sides of the pond',()=>{
  for(const {points,action} of TEMPLE_PILGRIM_ROUTES){
    for(let i=1;i<points.length;i++){
      const [x,z]=points[i-1],[toX,toZ]=points[i],steps=Math.ceil(Math.hypot(toX-x,toZ-z)/.15);
      for(let j=0;j<=steps;j++){
        const px=x+(toX-x)*j/steps,pz=z+(toZ-z)*j/steps;
        assert.ok(!templeBlocked(px,pz,.20),[action,i,px,pz].join(' '));
      }
    }
  }
});

test('the animated koi stay below water, inside the wall and in separately phased lanes',()=>{
  for(let t=0;t<120;t+=.103){
    const poses=Array.from({length:KOI_COUNT},(_,i)=>sampleTempleKoi(i,t));
    poses.forEach((fish,i)=>{
      assert.ok(fish.y+.20*fish.size<TEMPLE_POND.waterY);
      assert.ok(fish.y-.20*fish.size>TEMPLE_POND.bottomY);
      assert.ok(Math.hypot(fish.x-TEMPLE_POND.x,fish.z-TEMPLE_POND.z)+fish.size<TEMPLE_POND.radius-.66);
      for(const other of poses.slice(0,i))assert.ok(Math.hypot(fish.x-other.x,fish.z-other.z)>1.06);
    });
  }
});

test('wishes and the individual fortune result stay private',()=>{
  const s=setup(),{temple,owner}=s;Object.assign(owner,TEMPLE_STATIONS.ribbon);
  assert.equal(temple.begin(owner,{id:'ribbon',wish:'ế'.repeat(121)}).error,'TEMPLE_WISH');
  const result=temple.begin(owner,{id:'ribbon',wish:'Một lời rude cho mình'});
  assert.equal(result.wish,'Một lời •••• cho mình');
  s.advance(500+TEMPLE_ACTIVITY_LENGTH.ribbon);
  assert.ok(!JSON.stringify(s.publicStates).includes('Một lời'));
  assert.equal(s.events[0].id,owner.id);
  Object.assign(owner,TEMPLE_STATIONS.fortune);assert.ok(temple.begin(owner,{id:'fortune'}).ok);
  s.advance(1600);
  for(let i=0;i<5;i++){assert.ok(temple.handleInput(owner,'shake').ok);s.advance(240);}
  s.advance(3250);
  assert.equal(TEMPLE_FORTUNES.length,40);
  assert.ok(TEMPLE_FORTUNES.includes(s.events[1].event.text));
  assert.ok(!JSON.stringify(s.publicStates).includes(s.events[1].event.text));
});

test('bell and wooden fish sample server time and keep the completed score private',()=>{
  const s=setup(),{temple,owner}=s;Object.assign(owner,TEMPLE_STATIONS.bell);
  assert.ok(temple.begin(owner,{id:'bell'}).ok);
  s.advance(500+TEMPLE_ACTIVITY_LENGTH.bell-1);assert.equal(s.events.length,0);
  s.advance(1);assert.equal(s.events[0].event.kind,'bell');
  owner.meditation={kind:'fish',action:{activeAt:s.clock()+1200}};
  temple.startRhythm(owner,owner.meditation);
  assert.ok(!temple.tapRhythm(owner).ok);
  s.advance(1200);
  for(let i=0;i<TEMPLE_RHYTHM_MS/TEMPLE_BEAT;i++){
    assert.equal(temple.tapRhythm(owner).feedback,'Tĩnh tâm');
    assert.ok(!temple.tapRhythm(owner).ok);
    s.advance(TEMPLE_BEAT);
  }
  assert.equal(s.events[1].event.score,100);
  assert.equal(templeRhythm(0,218).label,'Được');
  assert.equal(templeRhythm(0,372).label,'Lệch nhịp');
  assert.ok(!s.publicStates.some(state=>Object.hasOwn(state,'score')));
});

test('sweeping reserves four places per tree and starts regeneration only after the last participant leaves',()=>{
  const completed=[];
  const s=setup({onProgress:(player,event)=>{if(event==='sweep')completed.push(player.id);}}),{temple,room}=s;
  const [tree,other]=TEMPLE_BANYANS;
  for(const banyan of TEMPLE_BANYANS)for(const leaf of templeLeaves(banyan)){
    assert.ok(Math.hypot(leaf.x-banyan.x,leaf.z-banyan.z)<TEMPLE_SWEEP_RADIUS);
    assert.ok(!templeBlocked(leaf.x,leaf.z,.11));
  }
  const players=Array.from({length:5},(_,i)=>{
    const p={id:`sweep-${i}`,x:tree.x+5,z:tree.z,rotation:0};room.players.set(p.id,p);return p;
  });
  assert.ok(temple.begin(players[0],{id:tree.id}).ok);
  assert.equal(temple.begin(players[0],{id:tree.id}).error,'TEMPLE_BUSY');
  s.advance(500);
  for(const p of players.slice(1,4))assert.ok(temple.begin(p,{id:tree.id}).ok);
  assert.equal(temple.begin(players[4],{id:tree.id}).error,'TEMPLE_SWEEP_FULL');
  assert.ok(!temple.canMove(players[0],tree.x+7.001,tree.z));
  s.advance(TEMPLE_SWEEP_MS-500);
  const current=()=>temple.snapshot().sweeps[tree.id];
  assert.equal(current().closed,true);assert.equal(current().cooldownUntil,0);
  assert.equal(temple.begin(players[4],{id:tree.id}).error,'TEMPLE_COOLDOWN');
  Object.assign(players[4],{x:other.x+5,z:other.z});assert.ok(temple.begin(players[4],{id:other.id}).ok);
  assert.ok(temple.cancel(players[1]).ok);temple.forget(players[2]);
  s.advance(500);assert.equal(current().participants,0);assert.equal(current().cooldownUntil,s.clock()+TEMPLE_LEAF_COOLDOWN);
  assert.equal(s.events.filter(e=>e.event.kind==='sweep').length,2);
  assert.deepEqual(completed,[]); // No broom contact means no progress reward.
  s.advance(TEMPLE_LEAF_COOLDOWN);assert.equal(current().cycle,2);assert.equal(current().closed,false);
  assert.equal(temple.snapshot().sweeps[other.id].cycle,1);
});

test('fishing requires a timed hook and hold/release, lets the player recast and cleans up on withdrawal',()=>{
  const released=[];
  const s=setup({random:min=>min,fishWait:[1500,1500],onProgress:(player,event,token)=>{
    if(event==='fish')released.push([player.id,token]);
  }}),{temple,owner,visitor}=s,id='fish-1';
  Object.assign(owner,TEMPLE_STATIONS[id]);Object.assign(visitor,TEMPLE_STATIONS[id]);visitor.x+=.85;
  assert.ok(temple.begin(owner,{id}).ok);
  visitor.x=owner.x+.45;visitor.z=owner.z;
  assert.equal(temple.begin(visitor,{id}).error,'TEMPLE_OCCUPIED');visitor.x=owner.x+.85;
  const action=()=>temple.snapshot().actions[0];
  assert.equal(templeNearby(owner,{},'fishing'),null);
  assert.equal(templeNearby(TEMPLE_STATIONS.lotus,{},'fishing'),'lotus');
  assert.equal(temple.handleInput(owner,'reel').ok,false);
  s.advance(action().biteAt-s.clock()-1100);
  assert.equal(templeFishingPhase(action(),s.clock()),'nibble');
  assert.ok(temple.handleInput(owner,'fishHook').ok);
  assert.equal(action().hookedAt,undefined);
  s.advance(action().biteAt-s.clock());
  assert.ok(temple.handleInput(owner,'fishHook').ok);
  assert.equal(temple.handleInput(owner,'fishHook').ok,false);
  assert.ok(temple.cancel(owner).ok);s.advance(910);
  assert.deepEqual(temple.snapshot().stations,{});
  assert.equal(s.events.length,0);
  assert.ok(temple.begin(owner,{id}).ok);
  s.advance(action().expiresAt-s.clock());
  assert.equal(s.events[0].event.success,false);
  assert.equal(temple.snapshot().stations[action().id],owner.id);
  s.advance(560);
  assert.ok(temple.handleInput(owner,'fishAgain').ok);
  s.advance(action().biteAt-s.clock());
  assert.ok(temple.handleInput(owner,'fishHook').ok);
  for(let i=0;i<340&&action().fight;i++){
    const {fight,fishIndex,hookedAt}=action();
    const {center}=templeFishingZone(s.clock()-hookedAt+55,fishIndex);
    assert.ok(temple.handleInput(owner,'fishHold',{held:fight.cursor<center}).ok);
    s.advance(55);
  }
  assert.ok(action().resultAt);
  assert.equal(released.length,0);
  s.advance(2500);
  assert.equal(s.events.filter(entry=>entry.event.success).length,1);
  assert.equal(action().fishReady,'ready');
  s.advance(900);assert.equal(s.events.length,2);
  assert.deepEqual(released.map(([player])=>player),[owner.id]);
  temple.forget(owner);assert.deepEqual(temple.snapshot().stations,{});
});

test('players fishing in parallel reserve distinct koi identities for every shared snapshot',()=>{
  const {temple,owner,visitor}=setup({random:min=>min,fishWait:[1500,1500]});
  Object.assign(owner,TEMPLE_STATIONS['fish-1']);Object.assign(visitor,TEMPLE_STATIONS['fish-3']);
  assert.ok(temple.begin(owner,{id:'fish-1'}).ok);
  assert.ok(temple.begin(visitor,{id:'fish-3'}).ok);
  const identities=temple.snapshot().actions.map(action=>action.fishIndex);
  assert.equal(new Set(identities).size,2);
  assert.ok(identities.every(id=>Number.isInteger(id)&&id>=0&&id<KOI_COUNT));
  assert.deepEqual(temple.snapshot().actions.map(action=>action.fishIndex),identities);
});

test('both fortune cups and the instruments retain separate cooldowns and release canceled tools',()=>{
  const s=setup({random:()=>0}),{temple,owner,visitor}=s;
  Object.assign(owner,TEMPLE_STATIONS.fortune);Object.assign(visitor,TEMPLE_STATIONS.fortune2);
  assert.ok(temple.begin(owner,{id:'fortune'}).ok);assert.ok(temple.begin(visitor,{id:'fortune2'}).ok);
  s.advance(1250);
  assert.ok(temple.cancel(owner).ok);s.advance(905);
  assert.equal(temple.snapshot().cooldowns.fortune,s.clock()+TEMPLE_TOOL_COOLDOWN);
  assert.equal(temple.snapshot().cooldowns.fortune2,undefined);
  for(let i=0;i<5;i++){assert.ok(temple.handleInput(visitor,'shake').ok);s.advance(245);}
  s.advance(3250);assert.equal(s.events.at(-1).id,visitor.id);
  assert.ok(temple.snapshot().cooldowns.fortune2>temple.snapshot().cooldowns.fortune);
  for(const id of ['bell','drum']){
    Object.assign(owner,TEMPLE_STATIONS[id]);Object.assign(visitor,TEMPLE_STATIONS[id]);visitor.z+=.8;
    assert.ok(temple.begin(owner,{id}).ok);visitor.x=owner.x+.45;visitor.z=owner.z;
  assert.equal(temple.begin(visitor,{id}).error,'TEMPLE_OCCUPIED');visitor.x=owner.x+.85;
    s.advance(500+TEMPLE_ACTIVITY_LENGTH[id]);assert.equal(temple.snapshot().cooldowns[id],s.clock()+TEMPLE_TOOL_COOLDOWN);
    assert.equal(temple.begin(owner,{id}).error,'TEMPLE_COOLDOWN');
  }
});

test('prayer chooses the shortest reachable pad, kneels and keeps the pad occupied through standing',()=>{
  const bows=[],occupancy={},s=setup({occupancy,onProgress:(_player,event,id)=>{if(event==='bow')bows.push(id);}}),{owner,visitor,temple}=s;
  const pad=TEMPLE_OUTDOOR_PADS[53],adjacent=TEMPLE_OUTDOOR_PADS[54];
  Object.assign(owner,{x:pad.x+.15,z:pad.z+.9});
  Object.assign(visitor,pad);occupancy[pad.id]=visitor.id;
  assert.ok(temple.begin(owner,{id:'prayer'}).ok);
  const [action]=temple.snapshot().actions;
  assert.equal(action.padId,adjacent.id);
  assert.equal(occupancy[action.padId],owner.id);
  assert.ok(sampleTempleAction(action,action.startedAt+100).walking);
  assert.equal(sampleTempleAction(action,action.arriveAt).y,adjacent.ground+adjacent.padTop);
  s.advance(5400);
  assert.equal(templeKneelingPrayer(action,s.clock()).entry,1);
  assert.ok(temple.cancel(owner).ok);
  const [stopping]=temple.snapshot().actions;
  assert.ok(templeKneelingPrayer(stopping,s.clock()+1000).entry>0);
  s.advance(2100);
  assert.equal(occupancy[adjacent.id],owner.id);
  assert.equal(temple.snapshot().standingPads[adjacent.id],owner.id);
  assert.equal(owner.x,adjacent.x);
  assert.equal(owner.y,adjacent.padTop);
  const patriarch=temple.begin(owner,{id:'patriarch'});
  assert.ok(patriarch.ok);
  s.advance(5000);
  assert.equal(owner.y,adjacent.padTop);
  assert.ok(temple.cancel(owner).ok);s.advance(1350);
  assert.deepEqual(bows,[patriarch.token+':0']);
  owner.x+=.9;s.advance(120);
  assert.equal(occupancy[adjacent.id],undefined);
  assert.equal(temple.canMove(owner,owner.x,owner.z),true);
  Object.assign(visitor,TEMPLE_STATIONS.incense);
  assert.equal(temple.begin(visitor,{id:'prayer'}).error,'TEMPLE_DISTANCE');
});

test('patriarch bows continue beyond thirty cycles and stop without awarding an incomplete bow',()=>{
  const bows=[],s=setup({onProgress:(_player,event,id)=>{if(event==='bow')bows.push(id);}}),{owner,temple}=s;
  const pad=TEMPLE_OUTDOOR_PADS[53];
  Object.assign(owner,{x:pad.x,z:pad.z,rotation:pad.rotation});
  const result=temple.begin(owner,{id:'patriarch'});
  assert.ok(result.ok);
  const [action]=temple.snapshot().actions;
  s.advance(action.performAt-s.clock()+1450+30*2270+400);
  assert.equal(bows.length,30);
  assert.equal(temple.snapshot().actions[0].token,result.token);
  const before=sampleTemplePerformance(action,{position:new Vector3(pad.x,pad.ground,pad.z),rotation:{y:pad.rotation}},action.performAt+1450+2270*30-1);
  const after=sampleTemplePerformance(action,{position:new Vector3(pad.x,pad.ground,pad.z),rotation:{y:pad.rotation}},action.performAt+1450+2270*30+1);
  assert.ok(Math.abs(before.pose.leanX-after.pose.leanX)<.001);
  assert.ok(temple.cancel(owner).ok);
  s.advance(1350);
  assert.equal(bows.length,30);
  assert.equal(new Set(bows).size,30);
  assert.equal(temple.snapshot().actions.length,0);
});

test('prayer selects a direct farther cushion over a closer cushion behind a detour',()=>{
  const near=TEMPLE_OUTDOOR_PADS[53],far=TEMPLE_OUTDOOR_PADS[54];
  const obstacle=(x,z)=>Math.abs(x-near.x)<.84&&z>near.z+.42&&z<near.z+.80;
  const {owner,temple}=setup({npcBlocked:obstacle});
  Object.assign(owner,{x:near.x+.20,z:near.z+1.05});
  const route=planTapRoute(owner,near,(x,z)=>templeBlocked(x,z)||obstacle(x,z),TEMPLE_WALK_BOUNDS);
  assert.ok(route.length>1);
  assert.ok(Math.hypot(owner.x-near.x,owner.z-near.z)<Math.hypot(owner.x-far.x,owner.z-far.z));
  assert.ok(temple.begin(owner,{id:'prayer'}).ok);
  assert.equal(temple.snapshot().actions[0].padId,far.id);
});

test('the touch patriarch prompt is local to pavilions, Guanyin and the meditation cushions',()=>{
  for(const pavilion of TEMPLE_PAVILIONS){
    assert.equal(templeRitualTargets({x:pavilion.x+5,z:pavilion.z}).patriarchNearby,true,pavilion.id);
    assert.equal(templeRitualTargets({x:pavilion.x+7,z:pavilion.z}).patriarchNearby,false,pavilion.id);
  }
  for(const place of [TEMPLE_PADS[10],TEMPLE_OUTDOOR_PADS[53],{x:TEMPLE_GUANYIN.x,z:TEMPLE_GUANYIN.z-7}]){
    assert.equal(templeRitualTargets(place).patriarchNearby,true);
  }
  assert.equal(templeRitualTargets(TEMPLE_SPAWN).patriarchNearby,false);
  assert.equal(templeRitualTargets(TEMPLE_STATIONS.fortune).prayer,false);
});

test('ribbon knots and deposited incense commit only at contact and survive cancellation after placement',()=>{
  const s=setup(),{owner,temple}=s;
  Object.assign(owner,TEMPLE_STATIONS.ribbon);
  assert.ok(temple.begin(owner,{id:'ribbon',wish:'Bình an'}).ok);
  s.advance(500+TEMPLE_RIBBON_ATTACH-1);
  assert.equal(temple.snapshot().ribbons.length,0);
  s.advance(1);
  const [ribbon]=temple.snapshot().ribbons;
  assert.equal(ribbon.expiresAt-ribbon.at,TEMPLE_RIBBON_LIFETIME);
  temple.cancel(owner);s.advance(1300);
  assert.deepEqual(temple.snapshot().ribbons,[ribbon]);
  Object.assign(owner,TEMPLE_STATIONS.incense);
  assert.ok(temple.begin(owner,{id:'incense',count:3}).ok);
  const [offering]=temple.snapshot().actions;
  for(let time=s.clock();time<offering.contactAt-1;time+=85){
    s.advance(Math.min(85,offering.contactAt-1-s.clock()));
    assert.equal(templeBlocked(owner.x,owner.z),false);
  }
  assert.equal(temple.snapshot().effects.length,0);
  s.advance(1);
  const [incense]=temple.snapshot().effects;assert.equal(incense.count,1);assert.equal(incense.point.length,3);
  temple.cancel(owner);s.advance(1600);
  assert.deepEqual(temple.snapshot().effects,[incense]);
  assert.ok(temple.canMove(owner,TEMPLE_OUTDOOR_INCENSE.pray.x+.8,TEMPLE_OUTDOOR_INCENSE.pray.z));
});

test('bell pickup, pull and impact follow the shared timeline and early cancellation cannot strike',()=>{
  const s=setup(),{owner,visitor,temple}=s;
  Object.assign(owner,TEMPLE_STATIONS.bell);Object.assign(visitor,TEMPLE_STATIONS.bell);visitor.z+=.82;
  assert.ok(temple.begin(owner,{id:'bell'}).ok);
  const [action]=temple.snapshot().actions;
  assert.equal(TEMPLE_BELL_IMPACT,4000);
  assert.ok(templeBellAngle(action,action.performAt+3000)>.12);
  assert.ok(templeBellAngle(action,action.performAt+4000)<-.06);
  assert.ok(Math.abs(templeBellAngle(action,action.performAt+6000))<1e-10);
  s.advance(4330);temple.cancel(owner);
  const [stopping]=temple.snapshot().actions;
  assert.ok(templeBellAngle(stopping,stopping.performAt+4000)>-.06);
  assert.equal(temple.begin(visitor,{id:'bell'}).error,'TEMPLE_OCCUPIED');
  s.advance(1500);
  assert.equal(temple.snapshot().cooldowns.bell,undefined);
  assert.deepEqual(TEMPLE_DRUM_STRIKES.slice(0,6).map(h=>h.sides[0]),[1,0,1,0,1,0]);
  assert.deepEqual(TEMPLE_DRUM_STRIKES.at(-1).sides,[0,1]);
});

test('sweeping moves only a nearby contact leaf and late snapshots retain its destination',()=>{
  const s=setup(),{owner,temple}=s,tree=TEMPLE_BANYANS[0];
  const seed=templeLeaves(tree),strokeOffset=templeSweepStroke({performAt:0,endAt:TEMPLE_SWEEP_MS,x:0,z:0,rotation:0},2550);
  const leaf=seed.find(p=>!templeBlocked(p.x-strokeOffset.x,p.z-strokeOffset.z)&&
    Math.hypot(p.x-strokeOffset.x-tree.x,p.z-strokeOffset.z-tree.z)<TEMPLE_SWEEP_RADIUS);
  Object.assign(owner,{x:leaf.x-strokeOffset.x,z:leaf.z-strokeOffset.z,rotation:0});
  assert.ok(temple.begin(owner,{id:tree.id}).ok);
  const [action]=temple.snapshot().actions;
  for(let t=0;t<3600;t+=101)s.advance(101);
  const batch=temple.snapshot().sweeps[tree.id],moves=Object.values(batch.moves);
  assert.ok(moves.length>0&&moves.length<seed.length/4);
  assert.ok(moves.every(m=>Math.hypot(m.to.x-m.from.x,m.to.z-m.from.z)<.5));
  const stroke=templeSweepStroke(action,action.performAt+2800,owner);
  assert.equal(stroke.contact,true);
  assert.deepEqual(temple.snapshot().sweeps[tree.id].moves,batch.moves);
});

test('both final drumstick tips reach the visible membrane and the hands derive from the same objects',()=>{
  const spot=TEMPLE_STATIONS.drum,actor={position:new Vector3(spot.x,templeGround(spot.x,spot.z),spot.z),rotation:{y:spot.face}};
  const action={kind:'drum',arriveAt:0,performAt:0};
  const {pose,props}=sampleTemplePerformance(action,actor,TEMPLE_DRUM_STRIKES.at(-1).at);
  for(const [i,prop] of props.entries()){
    const tip=new Vector3(0,0,.805).applyQuaternion(prop.rotation).add(prop.position).applyAxisAngle(new Vector3(0,1,0),spot.face).add(actor.position);
    assert.ok(Math.abs(tip.x-TEMPLE_DRUM.x-.660)<1e-6);
    assert.ok(Math.hypot(tip.y-1.72-TEMPLE_DRUM.rise,tip.z-TEMPLE_DRUM.z)<.87);
    const marker=new Vector3(0,0,.065).applyQuaternion(prop.rotation).add(prop.position);
    assert.ok(marker.distanceTo(new Vector3(...pose.hands[i].slice(0,3)))<.079);
  }
});

test('both drumsticks sit on their supports and return to the same world pose after success or cancellation',()=>{
  const spot=TEMPLE_STATIONS.drum,up=new Vector3(0,1,0),forward=new Vector3(0,0,1);
  const actor={position:new Vector3(spot.x,templeGround(spot.x,spot.z),spot.z),rotation:{y:spot.face}};
  const rack=TEMPLE_DRUM_HOLDER,top=rack.y+rack.height/2;
  const model=TEMPLE_DRUMSTICK_MODEL,action={kind:'drum',arriveAt:0,performAt:0};
  for(const [phase,at] of [[action,0],[action,TEMPLE_ACTIVITY_LENGTH.drum],[{...action,returnAt:2200,endAt:3170},3170]]){
    const {props}=sampleTemplePerformance(phase,actor,at);
    for(const [i,prop] of props.entries()){
      const rest=TEMPLE_DRUMSTICK_RESTS[i];
      const world=prop.position.clone().applyAxisAngle(up,spot.face).add(actor.position);
      assert.ok(world.distanceTo(new Vector3(rest.x,rest.y,rest.z))<1e-6);
      assert.ok(forward.clone().applyQuaternion(prop.rotation).applyAxisAngle(up,spot.face).distanceTo(forward)<1e-6);
      assert.ok(Math.abs(rest.y-model.tipRadius-top)<1e-9);
      assert.ok(Math.abs(rest.y-model.shaftRadius*model.shaftScale-top-TEMPLE_DRUM_HANDLE_REST_HEIGHT)<1e-9);
      assert.ok(rest.z+.68+model.tipDepth<=rack.z+rack.depth/2);
      assert.ok(rest.x-model.tipRadius>TEMPLE_DRUM.x+.66);
    }
  }
  assert.ok(!templeBlocked(TEMPLE_INCENSE.x+2.77,-2.07), 'former incense holder area is walkable');
});

test('seed purchases and planting persist exactly once and failed persistence rolls back both balances',()=>{
  const account={accountId:'a',profileId:'profile-a'},state={wallets:{'profile-a':{coins:80,balances:{silver:60},transactions:[]}}};
  let saved,fail=false;
  function persist(){if(fail)throw Error('fixture');saved=structuredClone(state);}
  const shop=createShop({state,persist,isPrivileged:()=>false});
  const s=setup({storage:state,shop,accountFor:p=>p.id==='a'?account:null,persist}),{temple,owner,visitor}=s;
  const garden='garden-1',plot=TEMPLE_PLOTS.find(p=>p.garden===garden),buy={command:'seedBuy',id:garden,seedId:'lotus',requestId:'qa-plant-00000001'};
  const plant={command:'plant',id:garden,plotId:plot.id,seedId:'lotus'};
  Object.assign(owner,TEMPLE_STATIONS[garden]);Object.assign(visitor,TEMPLE_STATIONS[garden]);visitor.z-=2;
  assert.equal(temple.garden(visitor,buy).error,'AUTH_REQUIRED');
  assert.equal(temple.garden(owner,buy).balances.silver,20);assert.equal(temple.garden(owner,buy).inventory.lotus,1);
  assert.ok(temple.garden(owner,plant).ok);assert.equal(temple.garden(owner,plant).error,'TEMPLE_BUSY');
  assert.ok(temple.cancel(owner).ok);assert.equal(shop.viewGarden(account).inventory.lotus,1);
  assert.ok(temple.garden(owner,plant).ok);fail=true;s.advance(10_000);
  assert.equal(s.events.at(-1).event.error,'PERSISTENCE_FAILED');assert.equal(shop.viewGarden(account).inventory.lotus,1);
  assert.equal(temple.snapshot().plants.length,0);
  fail=false;assert.ok(temple.garden(owner,plant).ok);s.advance(10_000);
  const [planted]=temple.snapshot().plants;
  assert.equal(saved.wallets['profile-a'].templeSeeds.lotus,0);assert.equal(saved.wallets['profile-a'].coins,80);
  assert.deepEqual(saved.templePlants[plot.id],{...planted,ownerProfileId:account.profileId,fruits:50});
  assert.equal(templeGrowth(planted,planted.plantedAt+planted.growthMs/2),.5);
  const reload=setup({storage:saved});assert.deepEqual(reload.temple.snapshot().plants,[planted]);
});

test('ribbons expire at 48 hours across offline and restarted sessions, without deleting personal history',()=>{
  const storage={},s=setup({storage});const {owner,temple}=s;
  Object.assign(owner,TEMPLE_STATIONS.ribbon,{accountId:'a'});
  assert.ok(temple.begin(owner,{id:'ribbon',wish:'Bình an'}).ok);
  s.advance(500+TEMPLE_ACTIVITY_LENGTH.ribbon);
  const [ribbon]=temple.snapshot().ribbons,expiry=ribbon.at+TEMPLE_RIBBON_LIFETIME;
  assert.equal(ribbon.expiresAt,expiry);
  assert.equal(temple.latestRibbon(owner).visible,true);
  temple.forget(owner);
  s.advance(expiry-s.clock()-1);assert.equal(temple.snapshot().ribbons.length,1);
  const restored=structuredClone(storage),restart=setup({storage:restored,clock:()=>expiry});
  assert.deepEqual(restart.temple.snapshot().ribbons,[]);
  Object.assign(restart.owner,TEMPLE_STATIONS.ribbon,{accountId:'a'});
  const latest=restart.temple.latestRibbon(restart.owner);
  assert.equal(latest.expired,true);assert.equal(latest.visible,false);assert.equal(latest.ribbon.wish,'Bình an');
  s.advance(1);assert.deepEqual(storage.templeRibbons,[]);assert.deepEqual(s.publicStates.at(-1).ribbons,[]);
  assert.ok(TEMPLE_DECOR_RIBBONS.length>=40);
  const legacy=setup({storage:{templeRibbons:[{id:'legacy',at:expiry-TEMPLE_RIBBON_LIFETIME,slot:2}]},clock:()=>expiry});
  assert.deepEqual(legacy.temple.snapshot().ribbons,[]);
});


test('outdoor worship sections each retain 60 pads and their gray aisles are one tile wide',()=>{
  for(const {side,minX,maxX} of TEMPLE_COURTS){
    const pads=TEMPLE_OUTDOOR_PADS.filter(p=>Math.sign(p.z)===side);
    for(const section of [1,2])for(let row=1;row<=12;row++){
      assert.equal(pads.filter(p=>p.section===section&&p.row===row).length,5);
    }
    const inner=Math.max(...pads.filter(p=>p.section===1).map(p=>Math.abs(p.z)));
    const outer=Math.min(...pads.filter(p=>p.section===2).map(p=>Math.abs(p.z)));
    assert.ok(Math.abs(outer-inner-TEMPLE_COURT_CUSHION.tile-TEMPLE_COURT_AISLE.width)<1e-9);
    for(let x=minX;x<maxX;x+=.35)assert.equal(templeBlocked(x,side*TEMPLE_COURT_AISLE.center),false);
  }
  for(const [site,lamps] of [[TEMPLE_GUANYIN,TEMPLE_GUANYIN_LAMPS],[TEMPLE_TOWER,TEMPLE_TOWER_LAMPS]]){
    assert.equal(lamps.length,8);
    for(const lamp of lamps){
      assert.ok(Math.abs(Math.hypot(lamp.x-site.x,lamp.z-site.z)-(site.platformRadius-.52))<1e-8);
      assert.ok(Math.abs(Math.abs(Math.cos(Math.atan2(lamp.x-site.x,lamp.z-site.z)*4)))<1e-8);
      assert.equal(templeBlocked(lamp.x,lamp.z),true);
    }
  }
});

test('the shared temple visitors retain their posture and reservations near a player and naturally stand',()=>{
  let now=1000;
  const occupancy={},visitors=createTempleNpcs(occupancy,()=>now);
  const first=visitors.snapshot().actors.map(actor=>actor.id);
  assert.equal(new Set(first).size,36);
  let frame=visitors.snapshot();
  for(let i=0;i<58;i++){now+=160;({frame}=visitors.tick([],now));}
  const seated=frame.actors.find(npc=>npc.posture==='seated'&&npc.session.pad.outdoor);
  const bow=frame.actors.find(npc=>npc.session?.kind==='prostration');
  assert.ok(seated);
  assert.ok(bow);
  assert.equal(occupancy[seated.session.id],seated.id);
  const player={id:'visitor',x:seated.x+.81,z:seated.z,rotation:-Math.PI/2};
  assert.equal(visitors.blocked(seated.x,seated.z,.31,player),true);
  assert.equal(visitors.blocked(seated.x,seated.z+1.35,.31,player),false);
  assert.equal(templeReserved(seated.x,seated.z,.31,occupancy,player.id,player),true);
  const capsule=createTempleNpcIndex();
  capsule.update([bow]);
  const fullBow=bow.session.action.activeAt+2100,sample=sampleTempleNpc(bow,fullBow);
  assert.ok(sample.prostration.bow>.95);
  assert.equal(capsule.blocked(sample.x-1.08,sample.z,.31,fullBow),true);
  assert.equal(capsule.blocked(sample.x-1.08,sample.z,.31,bow.session.enterAt+2500),false);
  for(let i=0;i<22;i++){
    now+=160;({frame}=visitors.tick([player],now));
    const same=frame.actors.find(a=>a.id===seated.id);
    assert.deepEqual([same.x,same.z,same.posture,same.session.id],[seated.x,seated.z,'seated',seated.session.id]);
    assert.equal(occupancy[seated.session.id],seated.id);
  }
  let left=false;
  for(let i=0;i<260;i++){
    now+=160;({frame}=visitors.tick([player],now));
    if(occupancy[seated.session.id]!==seated.id){left=true;break;}
  }
  assert.equal(left,true);
  assert.deepEqual(frame.actors.map(a=>a.id),first);
  assert.equal(new Set(Object.values(occupancy)).size,Object.keys(occupancy).length);
});

test('enlarged temple altars clear structural column bases and keep their correct section centerlines',()=>{
  const between=TEMPLE_INTERIOR_COLUMN_LINES[1]-1.12;
  assert.ok(TEMPLE_ALTARS.main.tiers[0].width/2<between);
  assert.equal(TEMPLE_ALTARS.main.tiers.length,3);
  for(const [i,altar] of TEMPLE_ALTARS.secondary.entries()){
    const section=i===0?'hall-1':'hall-4',cushions=TEMPLE_PADS.filter(p=>p.area===section&&p.row===1);
    assert.equal(altar.z,cushions.reduce((sum,p)=>sum+p.z/4,0));
    assert.equal(altar.tiers.length,2);
    assert.ok(Math.abs(altar.z)-altar.tiers[0].width/2>TEMPLE_INTERIOR_COLUMN_LINES[1]+1.12);
    assert.ok(Math.abs(altar.z)+altar.tiers[0].width/2<TEMPLE_COLUMN_LINES.at(-1)-1.12);
  }
  assert.ok(templeBlocked(TEMPLE_HALL_SIDE_END-.1,TEMPLE_HALL.halfWidth));
  assert.equal(templeBlocked(TEMPLE_HALL.front,0),false);
  assert.equal(TEMPLE_BOUNDS.maxZ-TEMPLE_BOUNDS.minZ,152);
});

test('the temple sky follows Vietnamese wall time with seasonal sunlight and continuous views',()=>{
  const at=clock=>sampleTempleAtmosphere(Date.parse(`2026-12-13T${clock}:00+07:00`));
  const morning=at('08:30'),sunset=at('17:30'),night=at('22:00'),dawn=at('05:30');
  assert.equal(morning.localHours,8.5);
  assert.equal(morning.lanterns,0);
  assert.equal(morning.stars,0);
  assert.ok(sunset.lanterns>0&&sunset.lanterns<1);
  assert.equal(night.lanterns,1);
  assert.equal(night.stars,1);
  assert.ok(night.moon[1]>0&&dawn.stars>morning.stars&&dawn.stars<night.stars);
  assert.ok(night.cloudOpacity<morning.cloudOpacity);
  assert.ok(at('23:59').moon.every((component,i)=>Math.abs(component-at('00:00').moon[i])<.01));
  const summer=sampleTempleAtmosphere(Date.parse('2026-06-21T12:00:00+07:00'));
  assert.ok(summer.elevation>at('12:00').elevation+20);
  const a=createTempleSkyRandom(TEMPLE_SKY_SEED),b=createTempleSkyRandom(TEMPLE_SKY_SEED);
  assert.deepEqual(Array.from({length:32},a),Array.from({length:32},b));
});


test('paving foundations, tile faces and white curbs cover each pavilion junction only once',()=>{
  const root=new Group();
  const mesh=(parent,geometry,material)=>{const part=new Mesh(geometry,material);parent.add(part);return part;};
  buildTemplePaving(root,{mesh,canvas:()=>new Texture(),noise:i=>(Math.sin(i*4.718)*42)%1*.5+.5});
  const [foundation,tiles,curbs]=root.children.map(({geometry})=>{
    const list=[],pos=geometry.getAttribute('position'),index=geometry.index;
    for(let i=0;i<index.count;i+=3){
      const v=[index.getX(i),index.getX(i+1),index.getX(i+2)];
      if(v.some(j=>pos.getY(j)!==pos.getY(v[0])))continue;
      const points=v.map(j=>[pos.getX(j),pos.getZ(j)]);
      const x=points.map(p=>p[0]),z=points.map(p=>p[1]);
      list.push({points,loX:Math.min(...x),hiX:Math.max(...x),loZ:Math.min(...z),hiZ:Math.max(...z)});
    }
    return list;
  });
  const count=(list,x,z)=>list.filter(({points,loX,hiX,loZ,hiZ})=>{
    if(x<=loX||x>=hiX||z<=loZ||z>=hiZ)return false;
    const signs=points.map(([a,b],i)=>{const [c,d]=points[(i+1)%3];return (c-a)*(z-b)-(d-b)*(x-a);});
    return signs.every(v=>v>1e-6)||signs.every(v=>v< -1e-6);
  }).length;
  const samples=[[-1.55,9.24],[-1.55,-9.24],...TEMPLE_PAVILIONS.map(p=>[-1.55,p.z]),[-17.9,-52]];
  for(const [cx,cz] of samples){
    for(let i=0;i<16;i++)for(let j=0;j<14;j++){
      const x=cx-3.1+i*.383,z=cz-2.5+j*.381;
      for(const surface of [foundation,tiles,curbs])assert.ok(count(surface,x,z)<=1,JSON.stringify({x,z}));
    }
  }
  for(const pavilion of TEMPLE_PAVILIONS){
    const entrance=templePavilionEntrance(pavilion);
    assert.equal(count(foundation,entrance.x+.14,entrance.z+.13),1);
    assert.equal(count(curbs,entrance.x+.21,entrance.z+.13),0);
  }
});


test('prayer ribbons use their own branches and only designated banyans host sweeping',()=>{
  const {owner,temple}=setup();
  assert.ok(TEMPLE_PRAYER_BRANCHES.length>=15);
  assert.equal(TEMPLE_PRAYER_TWIGS.length,3);
  assert.equal(TEMPLE_RIBBON_SLOTS.length,24);
  assert.ok(TEMPLE_DECOR_RIBBONS.length>100);
  assert.ok(TEMPLE_BANYANS.every(tree=>tree.id!==TEMPLE_TREE.id&&tree.type==='banyan'));
  assert.equal(temple.snapshot().sweeps['sweep-prayer'],undefined);
  assert.equal(templeNearby(TEMPLE_STATIONS.ribbon,{}),'ribbon');
  Object.assign(owner,TEMPLE_STATIONS.ribbon);
  assert.equal(temple.begin(owner,{id:'sweep-prayer'}).ok,false);
  assert.ok(temple.begin(owner,{id:'ribbon',wish:'Cầu bình an'}).ok);
});

test('low aerial roots are individual obstacles with sufficient passage around them',()=>{
  const roots=TEMPLE_BANYANS.flatMap(templeAerialRoots);
  assert.equal(templeAerialRoots(TEMPLE_BELL).length,0);
  for(const id of ['sweep-bell','sweep-drum'])assert.equal(templeAerialRoots(TEMPLE_BANYANS.find(tree=>tree.id===id)).length,0);
  assert.ok(roots.length>=20&&roots.length<=40);
  const low=roots.filter(root=>root.low);
  assert.ok(low.length>=4&&low.length<roots.length/2);
  for(const root of low){
    assert.ok(root.radius<.075);
    assert.equal(templeBlocked(root.x,root.z,.005),true);
  }
  const reachable=low.some(root=>{
    const from={x:root.x+1.12,z:root.z},goal={x:root.x-1.12,z:root.z};
    return !templeBlocked(from.x,from.z)&&!templeBlocked(goal.x,goal.z)&&
      planTapRoute(from,goal,templeBlocked,TEMPLE_WALK_BOUNDS)?.length>1;
  });
  assert.equal(reachable,true);
  const n=Math.sin((2*7+3*11)*12.9898+78.233)*43758.5453;
  assert.equal(templeBambooOriginalHeight(2,3),3+(n-Math.floor(n))*3.05);
});

test('each expanded roof has four attached corner lanterns and the galleries keep walkable transitions',()=>{
  assert.equal(TEMPLE_ROOF_CORNER_LANTERNS.length,20);
  const roofs=[...TEMPLE_PAVILIONS.map(p=>templePavilionRoofs(p)[0]),...TEMPLE_GALLERIES.map(templeGalleryRoof)];
  for(const roof of roofs){
    const lanterns=TEMPLE_ROOF_CORNER_LANTERNS.filter(p=>p.structure===roof.id);
    assert.equal(lanterns.length,4);
    for(const lamp of lanterns){
      assert.ok(lamp.y>4&&lamp.anchor-lamp.y>.80);
      assert.ok(Math.abs(lamp.x-roof.x)>roof.depth/2-.25&&Math.abs(lamp.z-roof.z)>roof.width/2-.25);
    }
  }
  assert.equal(TEMPLE_GALLERY_LINKS.length,6);
  for(const link of TEMPLE_GALLERY_LINKS){
    assert.equal(templeBlocked(link.center,link.to),false);
    const side=Math.sign(link.to);
    assert.ok(templeGround(link.center,link.to-side*.29)>0&&templeGround(link.center,link.to-side*.29)<.12);
    assert.equal(templeGround(link.center,link.to+side*.05),.12);
  }
});

test('the gate rise, gate clearances and transverse gallery widening follow fixed dimensions',()=>{
  assert.equal(TEMPLE_GATE_LIFT,2);
  assert.equal(TEMPLE_GATE_COLUMN_HEIGHTS.inner+TEMPLE_GATE_LIFT,9.18);
  assert.equal(TEMPLE_GATE_COLUMN_HEIGHTS.outer+TEMPLE_GATE_LIFT,7.20);
  for(const z of TEMPLE_GATE_COLUMNS){
    assert.equal(templeBlocked(TEMPLE_GATE_X,z+TEMPLE_GATE_FOOTING.size/2-.025,.01),true);
  }
  assert.equal(templeBlocked(TEMPLE_GATE_X,2.70,.01),false);
  for(const [roof,old] of Object.entries({side:[4.80,7.29,6.08,1.38],lower:[5.92,10.03,7.91,1.69],upper:[5.23,8.85,12.10,1.50]})){
    const updated=TEMPLE_GATE_ROOFS[roof];
    assert.deepEqual([updated.depth,updated.width],{side:[5.64,8.59],lower:[7.22,11.69],upper:[6.27,10.15]}[roof]);
    assert.equal(updated.base,old[2]+2);
    assert.ok(Math.abs(updated.rise/updated.depth-old[3]/old[0])<1e-9);
  }
  for(const gallery of TEMPLE_GALLERIES){
    const columns=templeGalleryColumns(gallery),links=TEMPLE_GALLERY_LINKS.filter(link=>Math.sign(link.to)===gallery.side);
    assert.ok(Math.abs(columns[9].z-columns[0].z)>4);
    assert.equal(gallery.width,4.8);assert.equal(gallery.floor,.12);
    assert.ok(Math.abs(gallery.depth-31.78)<1e-9);
    assert.ok(links.every(link=>Math.abs(Math.abs(link.to-link.from)-2.81)<1e-9));
    assert.ok(links.every(link=>Math.abs(link.to-gallery.z)+1e-9>=gallery.width/2));
  }
});

test('full gardens reject duplicate planting and migrate old overflow without losing records',()=>{
  const account={accountId:'a',profileId:'profile-a'},garden='garden-1';
  const occupied=TEMPLE_PLOTS.filter(p=>p.garden===garden);
  const originals=Object.fromEntries(occupied.map((p,i)=>[p.id,{plotId:p.id,seedId:'lotus',plantedAt:i+100_000,growthMs:420_000,ownerProfileId:'prior-owner'}]));
  const legacyId=occupied[0].id+'~legacy';
  originals[legacyId]={plotId:legacyId,seedId:'peach',plantedAt:100_100,growthMs:86_400_000,ownerProfileId:'prior-owner'};
  const storage={wallets:{'profile-a':{coins:75,transactions:[],templeSeeds:{lotus:2}}},templePlants:structuredClone(originals)};
  let saved;
  function persist(){saved=structuredClone(storage);}
  const shop=createShop({state:storage,persist,isPrivileged:()=>false});
  const s=setup({storage,shop,accountFor:p=>p.id==='a'?account:null,persist});
  Object.assign(s.owner,TEMPLE_STATIONS[garden]);
  const offer=s.temple.garden(s.owner,{id:garden});
  assert.equal(offer.totalPlants,66);
  assert.equal(offer.overflowCount,1);
  assert.ok(offer.plots.every(p=>p.state==='planted'));
  assert.equal(s.temple.garden(s.owner,{id:garden,plotId:occupied[0].id,command:'plant',seedId:'lotus'}).error,'TEMPLE_OCCUPIED');
  assert.equal(storage.wallets[account.profileId].templeSeeds.lotus,2);
  assert.equal(saved.templePlants[legacyId].displayPlotId,null);
  assert.equal(Object.keys(saved.templePlants).length,66);
  for(const [id,record] of Object.entries(originals)){
    const savedRecord={...saved.templePlants[id]};delete savedRecord.displayPlotId;
    assert.deepEqual(savedRecord,record);
  }
  const slot=occupied.at(-1).id;
  const freed={...storage.templePlants};delete freed[slot];storage.templePlants=freed;
  assert.equal(shop.reassignGardenPlots(),true);
  assert.equal(storage.templePlants[legacyId].displayPlotId,slot);
  const restarted=setup({storage:saved});
  const visible=restarted.temple.snapshot().plants;
  assert.equal(visible.length,65);
  assert.equal(visible.find(p=>p.plotId===legacyId).displayPlotId,slot);
  assert.ok(visible.every(p=>!Object.hasOwn(p,'ownerProfileId')));
});


test('every indoor incense phase renders continuously with a correctly placed incense prop',()=>{
  for(const id of Object.keys(TEMPLE_INCENSE_SITES).filter(id=>id!=='incense')){
    const site=templeIncenseSite(id),spot=TEMPLE_STATIONS[id];
    const action={kind:'hallIncense',id,arriveAt:1000,performAt:1000,startedAt:500,incensePoint:site.ash,
      x:spot.x,z:spot.z,rotation:spot.face,indoorIncenseApproach:{from:spot,to:{...spot,x:spot.x-.36}}};
    for(let age=0;age<17_000;age+=50){
      const root=sampleTempleAction(action,action.performAt+age);
      const actor={position:new Vector3(root.x,root.y,root.z),rotation:{y:root.rotation}};
      const frame=sampleTemplePerformance(action,actor,action.performAt+age);
      assert.ok(frame?.pose,id+' '+age);
      if(frame.prop)assert.ok(frame.prop.position.toArray().every(Number.isFinite));
    }
    const at=action.performAt+6370,root=sampleTempleAction(action,at);
    const actor={position:new Vector3(root.x,root.y,root.z),rotation:{y:root.rotation}};
    const prop=sampleTemplePerformance(action,actor,at).prop.position.clone().applyAxisAngle(new Vector3(0,1,0),root.rotation).add(actor.position);
    assert.ok(prop.distanceTo(new Vector3(...site.ash).add(new Vector3(0,.27,0)))<1e-7,id);
  }
  for(const point of Object.values(TEMPLE_OUTDOOR_INCENSE)){
    assert.equal(point.z,TEMPLE_INCENSE.z);
    assert.equal(point.face,Math.atan2(TEMPLE_INCENSE.x-point.x,TEMPLE_INCENSE.z-point.z));
    assert.ok(!templeBlocked(point.x,point.z,.31));
  }
});


test('two aligned circular gardens contain 65 reachable plots each with legacy IDs',()=>{
  const banyan=TEMPLE_BANYANS.find(tree=>tree.id==='sweep-drum');
  assert.equal(TEMPLE_PLOTS.length,130);
  assert.equal(new Set(TEMPLE_PLOTS.map(p=>p.id)).size,130);
  for(const garden of TEMPLE_PLANT_GARDENS){
    assert.equal(garden.x,banyan.x);
    assert.ok(Math.abs(garden.z)>61&&Math.abs(garden.z)+garden.radius<TEMPLE_BOUNDS.maxZ-2);
    const plots=TEMPLE_PLOTS.filter(p=>p.garden===garden.id);
    assert.deepEqual(TEMPLE_GARDEN_GRID.rowCounts,Array.from({length:9},(_,i)=>plots.filter(p=>p.row===i).length));
    for(const plot of plots){
      assert.ok(Math.hypot(plot.dx,plot.dz)+TEMPLE_GARDEN_GRID.plotRadius<=garden.radius,plot.id);
      const stance=templeStation(plot.id);
      assert.ok(!templeBlocked(stance.x,stance.z),plot.id);
      assert.ok(planTapRoute(TEMPLE_STATIONS[garden.id],stance,templeBlocked,TEMPLE_WALK_BOUNDS),plot.id);
    }
    for(let i=1;i<=15;i++)assert.ok(plots.some(p=>p.id===garden.id+'-'+i));
  }
});

test('legacy plants sharing a plot move into separate slots without changing identity or planting age',()=>{
  const base='garden-1-1',records=Object.fromEntries([base,base+'~old1',base+'~old2'].map((id,i)=>[id,{plotId:id,seedId:'peach',ownerProfileId:'owner',plantedAt:1000+i,growthMs:86400000,expiresAt:86401000+i}]));
  const migrated=assignTempleGardenPlots(records);
  assert.equal(new Set(Object.values(migrated).map(p=>templePlantDisplayPlot(p).id)).size,3);
  assert.equal(templePlantDisplayPlot(migrated[base]).id,base);
  for(const [id,p] of Object.entries(records)){const result={...migrated[id]};delete result.displayPlotId;assert.deepEqual(result,p);}
  assert.equal(assignTempleGardenPlots(migrated),migrated);
});


test('the authoritative planting action accepts all 130 empty plots and reserves a plot for one player',()=>{
  const account={profileId:'owner'},other={profileId:'visitor'};
  const storage={wallets:{owner:{templeSeeds:{sapling:3}},visitor:{templeSeeds:{sapling:3}}},templePlants:{}};
  const persist=()=>{},shop=createShop({state:storage,persist,isPrivileged:()=>false});
  const s=setup({storage,shop,accountFor:p=>p.id==='a'?account:other,persist});
  for(const garden of TEMPLE_PLANT_GARDENS){
    const entry=TEMPLE_STATIONS[garden.id];
    Object.assign(s.owner,{x:entry.x,z:entry.z});
    for(const plot of TEMPLE_PLOTS.filter(p=>p.garden===garden.id)){
      const result=s.temple.garden(s.owner,{id:garden.id,command:'plant',plotId:plot.id,seedId:'sapling'});
      assert.equal(result.ok,true,plot.id+' '+result.error);
      assert.ok(s.temple.cancel(s.owner).ok);
    }
  }
  const garden=TEMPLE_PLANT_GARDENS[0],entry=TEMPLE_STATIONS[garden.id],plot=TEMPLE_PLOTS[0];
  Object.assign(s.owner,{x:entry.x,z:entry.z});
  Object.assign(s.visitor,{x:entry.x+1.8,z:entry.z});
  const command={id:garden.id,command:'plant',plotId:plot.id,seedId:'sapling'};
  assert.ok(s.temple.garden(s.owner,command).ok);
  assert.equal(s.temple.garden(s.visitor,command).error,'TEMPLE_OCCUPIED');
  assert.ok(s.temple.cancel(s.owner).ok);
  assert.deepEqual(storage.templePlants,{});
  assert.equal(storage.wallets.owner.templeSeeds.sapling,3);
  assert.equal(storage.wallets.visitor.templeSeeds.sapling,3);
});
