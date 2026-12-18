import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Box3,Vector3} from 'three';
import {createShop} from '../shop.js';
import {TEMPLE_CATEGORIES,TEMPLE_MERCHANDISE,templeGearId,templeProduct} from '../public/js/temple-merchandise.js';
import {makeTempleProduct} from '../public/js/temple-merch-models.js';

const account={profileId:'google_part17'};
function store(options={}){
  const state={wallets:{[account.profileId]:{coins:50,balances:{copper:150,silver:50},ownedItems:['temple_brown_robe'],templeSeeds:{parasol:2},transactions:[]}}};
  return createShop({state,persist(){},isPrivileged:()=>false,...options});
}

test('the six temple categories contain unique products, with legacy equipment still recognized',()=>{
  assert.deepEqual(TEMPLE_CATEGORIES.map(({name})=>name),['Lễ vật','Đại bào','Bồ đoàn','Cây tiên','Pháp khí','Mây']);
  assert.deepEqual(TEMPLE_CATEGORIES.map(({id})=>TEMPLE_MERCHANDISE.filter(item=>item.kind===id).length),[4,33,27,10,15,9]);
  assert.equal(new Set(TEMPLE_MERCHANDISE.map(item=>item.id)).size,98);
  assert.equal(templeGearId(true,'robe',['temple_brown_robe']),'temple_brown_robe');
  assert.equal(templeGearId('temple_brown_robe','cushion',['temple_brown_robe']),null);
  assert.equal(templeGearId('temple_dragon_scale_robe','robe',[]),null);
  const shop=store();
  assert.equal(shop.purchaseTemple(account,'temple_sala_robe','part17-gift-001').error,'ITEM_UNAVAILABLE');
  assert.equal(shop.purchaseTemple(account,'temple_plant_peach','part17-peach-001').ok,true);
});

test('the shared store and original seed endpoint deduplicate purchases and spend a seed only at planting',()=>{
  const shop=store();
  assert.equal(shop.viewTemple(account).items.find(item=>item.seedId==='lotus').price,40);
  assert.equal(shop.purchaseTemple(account,'temple_plant_peach','part17-peach-001').balances.copper,30);
  assert.equal(shop.purchaseSeed(account,'peach','part17-peach-001').balances.copper,30);
  assert.deepEqual(shop.viewGarden(account).inventory,{parasol:2,peach:1});
  const planted=shop.plantSeed(account,'peach','fixture-plot',1000);
  assert.equal(planted.plant.growthMs,86_400_000);assert.equal(planted.plant.ownerProfileId,account.profileId);
  assert.equal(planted.inventory.peach,0);
  assert.equal(shop.plantSeed(account,'peach','fixture-plot',2000).error,'TEMPLE_NO_SEED');
});

test('offerings, cushions and plants have usable Three.js volumes with distinct geometry',()=>{
  const products=TEMPLE_MERCHANDISE.filter(item=>item.kind!=='robe');
  const signatures=products.map(item=>{
    const object=makeTempleProduct(item),size=new Box3().setFromObject(object).getSize(new Vector3());
    assert.ok(Math.min(size.x,size.y,size.z)>.05,item.name);
    let count=0;object.traverse(mesh=>{count+=mesh.geometry?.getAttribute('position').count??0;});
    return {kind:item.kind,key:item.key,geometry:count,extent:size.toArray().map(value=>value.toFixed(2))};
  });
  assert.notEqual(signatures.find(item=>item.key==='beeswax').geometry,signatures.find(item=>item.key==='incense').geometry);
  assert.ok(new Set(signatures.filter(item=>item.kind==='garden').map(item=>JSON.stringify(item.extent))).size>=9);
  assert.equal(templeProduct('temple_dragon_scale_robe').motif,'scales');
});
