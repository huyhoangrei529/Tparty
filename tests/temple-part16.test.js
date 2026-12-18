import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Color,Group,InstancedMesh,MeshStandardMaterial,Object3D,Vector3,Matrix4} from 'three';
import {validateTempleName} from '../temple-naming.js';
import {createShop} from '../shop.js';
import {buildTemplePond} from '../public/js/temple-pond.js';
import {TEMPLE_POND} from '../public/js/temple-layout.js';
import {templePreferences} from '../public/js/temple-preferences.js';

test('temple names keep Vietnamese diacritics and reject blocked or privileged names',()=>{
  const filter=value=>value.replace(/rude/gi,'••••');
  assert.equal(validateTempleName('  Thích  Minh Tâm  ',filter),'Thích Minh Tâm');
  for(const name of ['Quản trị','Admin','Hệ thống','Thích rude','<sen>','123','A','A'.repeat(21),'Tên 🪷']){
    assert.equal(validateTempleName(name,filter),null,name);
  }
});

test('merchandise uses the official prices in copper and silver and uses the shared wallet and seed inventory once',()=>{
  const account={profileId:'google_temple-test'};
  const state={wallets:{[account.profileId]:{coins:50,balances:{copper:200,silver:100},ownedItems:['formal_pants'],templeSeeds:{parasol:2},transactions:[],startingReward:{amount:50}}}};
  let fail=false;
  const shop=createShop({state,persist(){if(fail)throw Error('offline');},isPrivileged:()=>false});
  assert.equal(shop.viewTemple(account).items.length,98);
  assert.ok(shop.viewTemple(account).items.filter(item=>item.available).every(item=>['copper','silver'].includes(item.currency)));
  assert.equal(shop.purchaseTemple(account,'temple_lotus_pot','request-lotus-1').balances.silver,60);
  assert.equal(shop.purchaseTemple(account,'temple_lotus_pot','request-lotus-1').balances.silver,60);
  assert.equal(shop.purchaseTemple(account,'temple_brown_robe','request-robe-11').balances.copper,50);
  assert.equal(shop.purchaseTemple(account,'temple_brown_robe','request-robe-11').balances.copper,50);
  assert.equal(shop.purchaseTemple(account,'temple_incense','request-incense-1').balances.copper,30);
  assert.equal(shop.viewGarden(account).seeds.find(seed=>seed.id==='lotus').price,40);
  assert.deepEqual(shop.viewGarden(account).inventory,{lotus:1,parasol:2});
  assert.ok(shop.view(account).ownedItems.includes('formal_pants'));
  fail=true;
  assert.equal(shop.useOffering(account,'temple_incense',{id:'fixture-incense',station:'incense',at:1000}).error,'PERSISTENCE_FAILED');
  assert.equal(shop.viewTemple(account).items.find(item=>item.id==='temple_incense').quantity,1);
  fail=false;
  assert.ok(shop.useOffering(account,'temple_incense',{id:'fixture-incense',station:'incense',at:1000}).ok);
  assert.equal(shop.useOffering(account,'temple_incense',{id:'fixture-incense',station:'incense',at:1000}).error,'TEMPLE_NO_INCENSE');
});

test('caught koi use the school geometry, skin shader and matching fins while their swimming instance is hidden',()=>{
  const group=new Group(),camera=new Vector3(TEMPLE_POND.x,2,TEMPLE_POND.z+5);
  const dummy=new Object3D();
  const transformInstance=(mesh,index,{x=0,y=0,z=0,sx=1,sy=1,sz=1,rx=0,ry=0,rz=0,color})=>{
    dummy.position.set(x,y,z);dummy.scale.set(sx,sy,sz);dummy.rotation.set(rx,ry,rz);dummy.updateMatrix();
    mesh.setMatrixAt(index,dummy.matrix);
    if(color)mesh.setColorAt(index,new Color(color));
  };
  const batch=(parent,geometry,material,poses)=>{
    const mesh=new InstancedMesh(geometry,material,poses.length);
    poses.forEach((pose,index)=>transformInstance(mesh,index,pose));parent.add(mesh);return mesh;
  };
  const pond=buildTemplePond(group,batch,transformInstance,()=>.4,new MeshStandardMaterial());
  const school=group.children.find(object=>object.geometry?.attributes.fishIndex);
  const fish=pond.makeCaughtFish(),index=7,seconds=9;
  fish.userData.pose(index,seconds,.8);
  assert.deepEqual(Array.from(fish.children[0].geometry.attributes.position.array),Array.from(school.geometry.attributes.position.array));
  assert.equal(fish.children[0].geometry.attributes.fishIndex.getX(0),index);
  assert.equal(fish.children[0].material.onBeforeCompile,school.material.onBeforeCompile);
  const color=new Color();school.getColorAt(index,color);
  const swimmingColor=color.toArray();
  assert.ok(fish.children[0].material.color.toArray().every((value,i)=>Math.abs(value-swimmingColor[i])<1e-6));
  assert.equal(fish.children.length,10);
  const point=new Vector3(TEMPLE_POND.x+2,TEMPLE_POND.waterY-.38,TEMPLE_POND.z);
  const transform=new Matrix4();
  pond.update(seconds,camera,0,false,new Map([[index,point]]));
  school.getMatrixAt(index,transform);
  assert.equal(transform.determinant(),0);
  school.getMatrixAt(index+1,transform);
  assert.ok(transform.determinant()>0);
  pond.update(seconds+.01,camera,0,false,new Map());
  school.getMatrixAt(index,transform);
  assert.ok(transform.determinant()>0);
  assert.ok(new Vector3().setFromMatrixPosition(transform).distanceTo(point)<.001);
});

test('temple preferences validate individual values without resetting other settings',()=>{
  const original=templePreferences({sound:false,graphics:'light',volume:0,fps:30});
  assert.deepEqual(templePreferences({music:false,volume:3,fps:99,graphics:'unknown'},original),
    {...original,music:false,volume:1});
  assert.equal(templePreferences(null).music,true);
});
