import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Vector3,Scene} from 'three';
import {TEMPLE_MERCHANDISE} from '../public/js/temple-merchandise.js';
import {TEMPLE_FISH,TEMPLE_OUTDOOR_PADS} from '../public/js/temple-layout.js';
import {buildTempleCloud,gearEffects} from '../public/js/temple-gear-models.js';
import {occupiedPremiumCushion,buildTempleCushionSparks} from '../public/js/temple-cushion-sparks.js';
import {fishHandPose,mokugyoContact} from '../public/js/meditation-mokugyo.js';
import {woodenFishPose,FISH_MANUAL_IMPACT} from '../public/js/meditation-session.js';

test('all nine cloud products retain their tiers and translucent formations, with strong waves on paid higher tiers',()=>{
  for(const item of TEMPLE_MERCHANDISE.filter(item=>item.kind==='cloud')){
    const model=buildTempleCloud(item),formations=model.getObjectByName('cloud-formations');
    const parts=formations.children.filter(object=>object.userData.puffScale);
    assert.equal(parts.length,[6,11,17][item.tier]);assert.ok(parts.every(object=>object.material.transparent&&object.material.opacity<1));
    assert.ok(model.children[0].material.transparent);
    const effects=gearEffects(model,item);effects.update(.6,3);
    const waves=model.children.filter(object=>object.geometry?.type==='RingGeometry');
    assert.equal(waves.length,[0,3,5][item.tier]);
    if(item.tier)assert.ok(waves.some(wave=>wave.material.opacity>.5));
    effects.dispose();
  }
});

test('all Bạc cushions activate colored pooled effects and copper cushions do not',()=>{
  const pad=TEMPLE_OUTDOOR_PADS[0],scene=new Scene(),effects=buildTempleCushionSparks(scene,{preview:true});
  const items=TEMPLE_MERCHANDISE.filter(item=>item.kind==='cushion');
  for(const item of items){
    const avatar={userData:{id:'p',avatarAppearance:{templeCushion:item.id},meditation:{id:pad.id,kind:'meditation',seatedAt:0}}};
    const source=occupiedPremiumCushion(pad.id,'p',avatar,1000);
    assert.equal(Boolean(source),item.currency==='silver',item.id);
    if(source){effects.update([source],1000,{x:pad.x,y:1,z:pad.z},840);assert.ok(scene.children[0].geometry.drawRange.count>0);assert.equal(source.item.color,item.color);}
  }
  effects.update([],2000,{x:pad.x,y:1,z:pad.z},840);effects.update([],2400,{x:pad.x,y:1,z:pad.z},840);
  assert.equal(scene.children[1].count,0);assert.equal(scene.children[2].count,0);effects.dispose();assert.equal(scene.children.length,0);
});

test('the manual strike timestamp reaches the real ellipsoid surface with the head radius offset',()=>{
  const action={start:0,activeAt:1000,manual:true,hitAt:1500};
  const frame={...woodenFishPose(action,action.hitAt+FISH_MANUAL_IMPACT),station:TEMPLE_FISH};assert.equal(frame.hit,1);
  const {surface,center}=mokugyoContact(TEMPLE_FISH);
  assert.ok(Math.abs(center.distanceTo(surface)-.057)<1e-9);
  const z=surface.z-(TEMPLE_FISH.x-TEMPLE_FISH.instrumentX);
  assert.ok(Math.abs((surface.x/.343)**2+((surface.y-.385)/.245)**2+(z/.354)**2-1)<1e-8);
  const hand=fishHandPose(frame),axis=hand.shaft.clone().applyAxisAngle(new Vector3(0,1,0),TEMPLE_FISH.rotation);
  const head=hand.gripPoint.clone().addScaledVector(axis,.465);
  const expected=center.clone().applyAxisAngle(new Vector3(0,1,0),TEMPLE_FISH.rotation).add(new Vector3(TEMPLE_FISH.x,TEMPLE_FISH.ground,TEMPLE_FISH.z));
  assert.ok(head.distanceTo(expected)<1e-8);
});
