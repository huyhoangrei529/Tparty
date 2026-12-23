import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Box3,Group,Vector3,Quaternion} from 'three';
import {createShop} from '../shop.js';
import {TEMPLE_MERCHANDISE,templeGear} from '../public/js/temple-merchandise.js';
import {cloudClearance,cloudIsMounted,cloudLift,TEMPLE_CLOUD_TRANSITION} from '../public/js/temple-ride.js';
import {buildTempleWeapon,buildTempleCloud,buildWeaponHalo,gearEffects} from '../public/js/temple-gear-models.js';
import {fitTempleGearHalos,disposeTempleGear,updateTempleGear} from '../public/js/temple-gear-view.js';

const weapons=TEMPLE_MERCHANDISE.filter(item=>item.kind==='weapon');
const clouds=TEMPLE_MERCHANDISE.filter(item=>item.kind==='cloud');

test('the gear catalog preserves Vietnamese order, independent prices and actual rendered thumbnails',async()=>{
  assert.deepEqual(weapons.map(item=>item.name),[
    'Đả tọa trượng cửu hoàn','Kim Cô Bổng','Cửu xỉ đinh ba','Nguyệt nha sản','Trượng Tre Ngà','Gậy thần',
    ...['Hồng','Tím','Vàng','Xanh Lá','Xanh Lam','Đỏ','Đen','Trắng'].map(color=>'Liên Hoa Bảo Trượng '+color),
    'Trượng Trăm Đốt',
  ]);
  assert.deepEqual(weapons.map(item=>item.price),[1180,1400,920,920,2720,2720,...Array(8).fill(4980),2720]);
  assert.deepEqual(clouds.map(item=>item.name),[
    'Cân Đẩu Vân','Mây Sóng Bạc','Mây Ngũ Sắc','Mây Xích Vân','Mây Tử Vân','Mây Bích Vân','Mây Thanh Vân','Mây Hồng Vân','Mây Huyền Vân',
  ]);
  assert.deepEqual(clouds.map(item=>item.price),[380,1300,3900,1300,1300,1300,1300,1300,1300]);
  for(const item of [...weapons,...clouds]){
    assert.equal(item.currency,'silver');
    const image=await readFile(new URL('../public/assets/temple-shop/p22/'+item.id+'.webp',import.meta.url));
    assert.equal(image.toString('ascii',8,12),'WEBP');
    assert.ok(image.length>300);
  }
});

test('weapon and cloud purchases are permanent, atomic and separate from free administrator access',()=>{
  const account={profileId:'owner'},admin={profileId:'admin'};
  const state={wallets:{
    owner:{balances:{copper:500,silver:2000},ownedItems:['temple_brown_robe'],transactions:[]},
    admin:{balances:{copper:500,silver:0},ownedItems:[],transactions:[]},
  }};
  let fail=false;
  const create=()=>createShop({state,persist(){if(fail)throw Error('disk');},isPrivileged:a=>a===admin});
  const shop=create(),[weapon]=weapons,[cloud]=clouds;
  const buy=(item,id,quote={price:item.price,currency:'silver'},owner=account)=>shop.purchaseTemple(owner,item.id,id,quote);
  assert.equal(buy(weapon,'gear-forged-1',{price:1180,currency:'copper'}).error,'PRICE_CHANGED');
  fail=true;
  assert.equal(buy(weapon,'gear-disk-001').error,'PERSISTENCE_FAILED');
  fail=false;
  assert.ok(buy(weapon,'gear-weapon-1').ok);
  assert.ok(buy(cloud,'gear-cloud-01').ok);
  assert.ok(buy(cloud,'gear-cloud-02').ok);
  assert.deepEqual(create().view(account).balances,{copper:500,silver:440});
  assert.equal(state.wallets.owner.transactions.length,2);
  const saved={weapon:weapon.id,cloud:cloud.id,robe:'temple_brown_robe'};
  assert.deepEqual(templeGear(saved,create().templeOwned(account)),{...saved,cushion:null});
  assert.equal(templeGear({cloud:clouds[2].id},create().templeOwned(account)).cloud,null);
  assert.ok(buy(cloud,'gear-admin-01',undefined,admin).ok);
  assert.equal(state.wallets.admin.transactions.length,0);
  assert.deepEqual(state.wallets.admin.ownedItems,[]);
  assert.equal(templeGear(saved,shop.templeOwned(admin)).cloud,cloud.id);
});

test('equipment geometry has depth and cloud effects follow their distinct tiers',()=>{
  const bounds=model=>new Box3().setFromObject(model).getSize(new Vector3());
  for(const item of weapons){
    const model=buildTempleWeapon(item),size=bounds(model);
    assert.ok(size.y>1.5&&size.z>.1,item.id);
    if(item.premium){
      const halo=buildWeaponHalo(item,false);
      assert.ok(halo.position.z<-.30&&bounds(halo).x>1.3,item.id);
      assert.ok(halo.children.length<=3,item.id);
      assert.ok(model.getObjectByName('staff-ring-outer'));
      assert.ok(model.getObjectByName('staff-ring-inner'));
    }
  }
  const tiers=[clouds[0],clouds[1],clouds[2]];
  const widths=tiers.map(item=>bounds(buildTempleCloud(item)).x);
  assert.ok(widths[0]<widths[1]&&widths[1]<widths[2]);
  for(const [tier,item] of tiers.entries()){
    const model=buildTempleCloud(item);
    const effects=gearEffects(model,item);
    effects.update(1,3);
    assert.equal(model.children.filter(child=>child.geometry?.type==='RingGeometry').length,[0,3,5][tier]);
    assert.equal(model.children.find(child=>child.isInstancedMesh).count,[5,13,24][tier]);
    effects.update(2,1);
    assert.ok(model.children.find(child=>child.isInstancedMesh).count<[5,13,24][tier]);
    effects.dispose();
    assert.equal(model.children.length,2);
  }
});

test('robe and weapon halos stay centered, rotate oppositely and keep independent spark emitters',()=>{
  const item=weapons.find(item=>item.premium);
  const avatar=new Group(),cloth=new Group(),layer=new Group(),inner=new Group(),outer=buildWeaponHalo(item,false);
  avatar.add(cloth,outer);cloth.add(layer);layer.add(inner);layer.halo=inner;
  inner.position.set(.11,1.76,-.35);inner.userData.clearance=.73;
  const weaponModel=new Group();
  avatar.userData={templeRobeCloth:cloth,weaponVisual:{model:weaponModel,halo:outer,haloEffects:gearEffects(outer,item,{halo:true})}};
  for(const angle of [0,.72,2.7]){
    avatar.rotation.y=angle;fitTempleGearHalos(avatar,1.7);
    assert.ok(Math.abs(outer.position.x-inner.position.x)<1e-8);
    assert.ok(Math.abs(outer.position.y-inner.position.y)<1e-8);
    assert.ok(outer.position.z<inner.position.z);
    assert.ok(outer.rotation.z<0&&inner.rotation.z>0);
  }
  assert.ok(avatar.userData.robeSparks.effect);
  outer.visible=false;
  fitTempleGearHalos(avatar,1.9);
  assert.ok(inner.visible);
  assert.ok(avatar.userData.robeSparks.effect);
  disposeTempleGear(avatar);
});

test('ride transitions keep a fixed footprint per tier and end smoothly at ground level',()=>{
  const ride={id:clouds[0].id,start:1000};
  assert.ok(cloudIsMounted(ride));
  assert.equal(cloudLift(ride,1000),0);
  assert.equal(cloudLift(ride,1000+TEMPLE_CLOUD_TRANSITION/2),.5);
  assert.equal(cloudLift(ride,1600),1);
  const landing={...ride,end:1600};
  assert.equal(cloudIsMounted(landing),false);
  assert.equal(cloudLift(landing,1600+TEMPLE_CLOUD_TRANSITION/2),.5);
  assert.equal(cloudLift(landing,1600+TEMPLE_CLOUD_TRANSITION),0);
  assert.ok(cloudClearance(clouds[0])<cloudClearance(clouds[1]));
  assert.ok(cloudClearance(clouds[1])<cloudClearance(clouds[2]));
});


test('every weapon switches directly to stationary ground placement and follows the animated torso on the back',()=>{
  for(const item of weapons){
    const avatar=new Group(),body=new Group(),torso=new Group(),wrist=new Group();
    avatar.add(body);body.add(torso);torso.add(wrist);wrist.position.set(.51,.99,.265);
    avatar.userData={upperBodyRig:torso,body,armJoints:[{}, {wrist}]};
    const update=(time,busy,groundPlacement=null,groundAt=null)=>updateTempleGear(avatar,{
      weaponId:item.id,time,clock:time*1000,busy,groundPlacement,groundAt,pose:()=>{},quality:1});
    update(1,false);
    const visual=avatar.userData.weaponVisual,{model,halo}=visual;
    const point={x:1.02,y:.36,z:.12};
    for(let t=1.05;t<2.1;t+=.05){
      update(t,false,point,1000);
      assert.equal(model.parent,avatar,item.id);
      assert.equal(model.visible,true);
      assert.equal(visual.halo,halo);
    }
    const base=new Vector3(0,visual.bounds.min.y,0);
    assert.ok(Math.abs(model.localToWorld(base).y-point.y)<1e-7,item.id);
    const stationary=model.getWorldPosition(new Vector3());
    torso.rotation.set(.7,.2,-.1);body.position.y=-.28;
    update(2.2,false,point,1000);
    assert.ok(model.getWorldPosition(new Vector3()).distanceTo(stationary)<1e-7);
    for(let t=2.25;t<3.4;t+=.05)update(t,false);
    assert.equal(visual.groundPoint,null);
    for(let t=3.4;t<4.5;t+=.05)update(t,true);
    assert.equal(model.parent,torso,item.id);
    const relative=model.position.clone(),rotation=model.quaternion.clone();
    torso.rotation.set(1.05,-.35,.25);body.position.set(.2,-.35,.1);
    update(4.6,true);
    assert.ok(model.position.distanceTo(relative)<1e-7);
    assert.ok(model.quaternion.angleTo(rotation)<1e-7);
    assert.ok(model.getWorldPosition(new Vector3()).distanceTo(torso.localToWorld(relative.clone()))<1e-7);
    assert.equal(visual.halo,halo);
    disposeTempleGear(avatar);
  }
});
