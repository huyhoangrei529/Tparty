import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Box3,Scene} from 'three';
import {TEMPLE_MERCHANDISE} from '../public/js/temple-merchandise.js';
import {templeCushionTier,templeRobeOrnament,templeRobeTier} from '../public/js/temple-cosmetic-design.js';
import {createTempleRobeCloth,disposeTempleRobe,fitDisplayTempleRobe} from '../public/js/temple-robe.js';
import {makeTempleCushion} from '../public/js/temple-merch-models.js';
import {buildTempleCushionSparks,occupiedPremiumCushion,TEMPLE_SPARK_BUDGETS,templeCushionAuraStyle} from '../public/js/temple-cushion-sparks.js';
import {TEMPLE_OUTDOOR_PADS} from '../public/js/temple-layout.js';

test('luxury robes have different physical ornamentation from the preserved premium tier even when equipped for free',()=>{
  const luxury=new Set();
  let premium=0;
  for(const item of TEMPLE_MERCHANDISE.filter(p=>p.kind==='robe')){
    const cloth=createTempleRobeCloth(null,{...item,free:true});
    const tier=templeRobeTier(item);
    try{
      fitDisplayTempleRobe(cloth);
      cloth.updateMatrixWorld(true);
      const halo=cloth.getObjectByName('temple-robe-halo');
      const sash=cloth.children[0].sash;
      for(const name of ['inner','outer']){
        const panel=cloth.getObjectByName(`temple-robe-${name}-panel`);
        const bounds=new Box3().setFromObject(panel);
        assert.ok(bounds.min.y<sash.position.y-.04&&bounds.max.y>sash.position.y+.40);
      }
      if(tier==='ordinary'){assert.equal(halo,undefined);continue;}
      const rings=halo.children.filter(part=>part.name==='temple-halo-ring');
      const ribbons=cloth.getObjectByName('temple-robe-silk');
      const tassels=cloth.getObjectByName('temple-robe-tassels');
      if(tier==='luxury'){
        luxury.add(JSON.stringify(templeRobeOrnament(item).points));
        assert.equal(rings.length,4);
        assert.ok(halo.userData.radius>.56);
        assert.ok(halo.getObjectByName('temple-robe-halo-aura'));
        assert.ok(ribbons.userData.ribbons.length>=4&&tassels.count>=3);
      }else{
        premium++;
        assert.equal(rings.length,2);
        assert.ok(halo.userData.radius<.52);
        assert.equal(halo.getObjectByName('temple-robe-halo-aura'),undefined);
        assert.equal(ribbons.userData.ribbons.length,2);
        assert.equal(tassels.count,2);
      }
    }finally{disposeTempleRobe(cloth);}
  }
  assert.equal(luxury.size,9);assert.equal(premium,4);
});

test('only Bạc qualifies for the enhanced cushion tiers and all premium leaves clear the sitting surface',()=>{
  assert.equal(templeCushionTier({currency:'copper',price:180}), 'standard');
  assert.equal(templeCushionTier({currency:'silver',price:179}), 'standard');
  assert.equal(templeCushionTier({currency:'silver',price:180}), 'embroidered');
  assert.equal(templeCushionTier({currency:'silver',price:979}), 'embroidered');
  assert.equal(templeCushionTier({currency:'silver',price:1400}), 'premium');
  for(const item of TEMPLE_MERCHANDISE.filter(p=>p.kind==='cushion'&&templeCushionTier(p)==='premium')){
    for(const scene of [false,true]){
      const mesh=makeTempleCushion(item,{scene});
      try{
        const layers=mesh.children.filter(child=>child.name==='temple-cushion-leaf-layer');
        assert.equal(layers.length,4,item.id);
        const a=layers[0].instanceMatrix.array,b=layers[1].instanceMatrix.array;
        assert.notEqual(a[12],b[12],item.id);
        assert.ok(layers.every(layer=>new Box3().setFromObject(layer).max.y<=.177),item.id);
      }finally{mesh.traverse(part=>{part.geometry?.dispose();part.material?.dispose();if(part.isInstancedMesh)part.dispose();});}
    }
  }
});

test('fireflies support active seated and prostrating sessions on the occupied premium cushion',()=>{
  const [pad]=TEMPLE_OUTDOOR_PADS;
  const userData={id:'participant',avatarAppearance:{templeCushion:'temple_jade_cushion'},
    meditation:{id:pad.id,kind:'meditation',enterAt:1000,seatedAt:3000,action:null}};
  const eligible=(now,key=pad.id,owner='participant')=>occupiedPremiumCushion(key,owner,{userData},now);
  assert.equal(eligible(2999),null);
  assert.equal(eligible(3000,'missing'),null);
  assert.equal(eligible(3000,pad.id,'other'),null);
  assert.ok(eligible(3000));
  userData.meditation.action={activeAt:5000,endAt:35_000};
  assert.ok(eligible(6000));
  userData.meditation.action.stopAt=6000;
  assert.ok(eligible(7000));
  userData.meditation.exit={start:7000,end:8000};
  assert.equal(eligible(7000),null);
  delete userData.meditation.exit;
  userData.meditation.kind='prostration';
  assert.ok(eligible(7000));
  userData.meditation.kind='meditation';userData.avatarAppearance.templeCushion='temple_gold_cushion';
  assert.equal(eligible(7000),null);
});

test('shared mobile emitter drifts, caps its budget, fades after deactivation and disposes',()=>{
  const scene=new Scene(),effect=buildTempleCushionSparks(scene,{mobile:true});
  const points=scene.children[0],camera={x:0,y:1,z:3};
  const origins=Array.from({length:20},(_,i)=>({key:'participant-'+i,x:i*.05,y:.16,z:0}));
  effect.update(origins,1000,camera,840);
  assert.equal(scene.children.length,3);
  assert.equal(points.geometry.drawRange.count,TEMPLE_SPARK_BUDGETS.mobile);
  const x=points.geometry.attributes.position.getX(0);
  effect.update(origins,1300,camera,840);
  assert.notEqual(points.geometry.attributes.position.getX(0),x);
  effect.update([],1300,camera,840);
  assert.equal(points.userData.activeCushions,0);assert.ok(points.visible);
  effect.update([],1641,camera,840);
  assert.equal(points.geometry.drawRange.count,0);assert.equal(points.visible,false);
  effect.dispose();assert.equal(scene.children.length,0);
});


test('premium cushion aura follows reserved prayer and patriarch cycles and scales strictly with price',()=>{
  const pad=TEMPLE_OUTDOOR_PADS[0],owner='participant';
  const avatar={userData:{id:owner,avatarAppearance:{templeCushion:'temple_jade_cushion'}}};
  for(const kind of ['prayer','patriarch']){
    const activity={padId:pad.id,playerId:owner,kind,arriveAt:1000,performAt:1000};
    assert.equal(occupiedPremiumCushion(pad.id,owner,avatar,999,activity),null);
    const initial=occupiedPremiumCushion(pad.id,owner,avatar,1000,activity);
    assert.ok(initial);
    for(let now=2000;now<=70_000;now+=500)assert.deepEqual(occupiedPremiumCushion(pad.id,owner,avatar,now,activity),initial);
    activity.endAt=71_000;
    assert.equal(occupiedPremiumCushion(pad.id,owner,avatar,71_000,activity),null);
  }
  const prices=[145,150,205,230,280,285,980,1080];
  for(let i=1;i<prices.length;i++){
    const previous=templeCushionAuraStyle(prices[i-1]),current=templeCushionAuraStyle(prices[i]);
    assert.ok(current.intensity>previous.intensity);
    assert.ok(current.height>previous.height);
  }
});
