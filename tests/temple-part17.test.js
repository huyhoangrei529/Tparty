import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Box3,Vector3} from 'three';
import {createShop} from '../shop.js';
import {TEMPLE_CATEGORIES,TEMPLE_MERCHANDISE,templeGearId,templeProduct} from '../public/js/temple-merchandise.js';
import {makeTempleProduct,makeTemplePlantStage} from '../public/js/temple-merch-models.js';
import {templeGrowth,templePlantVisualGrowth,templePlantGrowthStage} from '../public/js/temple-rules.js';
import {TEMPLE_GARDEN_SIGNS,TEMPLE_PLANT_GARDENS,TEMPLE_PLOTS,TEMPLE_COURT_WALKS,TEMPLE_PATH_BRANCHES,templeBlocked} from '../public/js/temple-layout.js';
import {BOARD_TABLES} from '../public/js/board-game-layout.js';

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
  const planted=shop.plantSeed(account,'peach','garden-1-1',1000);
  assert.equal(planted.plant.growthMs,86_400_000);assert.equal(planted.plant.ownerProfileId,account.profileId);
  assert.equal(planted.inventory.peach,0);
  assert.equal(shop.plantSeed(account,'peach','garden-1-2',2000).error,'TEMPLE_NO_SEED');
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


test('all garden species have distinct, visible developmental geometry at each of four stages',()=>{
  const items=TEMPLE_MERCHANDISE.filter(item=>item.kind==='garden');
  for(const item of items){
    const stages=[];
    for(let stage=0;stage<4;stage++){
      const {root}=makeTemplePlantStage(item.seedId,stage);
      const size=new Box3().setFromObject(root).getSize(new Vector3());
      let vertices=0;root.traverse(part=>{if(part.isMesh&&part.visible)vertices+=part.geometry.attributes.position.count*(part.isInstancedMesh?part.count:1);});
      assert.ok(size.y>.1&&size.x>.05&&vertices>0,item.seedId+' stage '+stage);
      stages.push(vertices+':'+size.toArray().map(n=>n.toFixed(3)).join(','));
    }
    assert.ok(new Set(stages).size>=3,item.seedId);
  }
});

test('garden visual growth reaches full size at 90 minutes and stays mature through the original 24-hour expiry',()=>{
  const minute=60_000,plant={plantedAt:1700000000000,growthMs:1440*minute};
  const visual=elapsed=>templePlantVisualGrowth(plant,plant.plantedAt+elapsed);
  for(const [elapsed,stage] of [[0,0],[15*minute-1,0],[15*minute,1],[45*minute-1,1],[45*minute,2],[90*minute-1,2],[90*minute,3],[1440*minute-1,3]]){
    assert.equal(templePlantGrowthStage(visual(elapsed)),stage);
  }
  assert.equal(visual(90*minute),1);assert.equal(visual(1440*minute-1),1);
  assert.equal(templeGrowth(plant,plant.plantedAt+90*minute),1/16);
  const restored=JSON.parse(JSON.stringify(plant));
  assert.equal(templePlantVisualGrowth(restored,plant.plantedAt+24*60*minute-1),1);
  assert.equal(templePlantVisualGrowth({plantedAt:0,growthMs:420_000},420_000-1),1);
});

test('three compact garden signs sit clear of planting plots, stone tables and paved paths',()=>{
  assert.equal(TEMPLE_GARDEN_SIGNS.length,3);
  const paths=[...TEMPLE_COURT_WALKS,...TEMPLE_PATH_BRANCHES];
  for(const sign of TEMPLE_GARDEN_SIGNS){
    assert.ok(templeBlocked(sign.x,sign.z),sign.id);
    for(const dx of [-sign.width/2,0,sign.width/2]){
      const x=sign.x+dx,z=sign.z;
      assert.ok(TEMPLE_PLOTS.every(p=>Math.hypot(x-p.x,z-p.z)>1.1));
      assert.ok(BOARD_TABLES.every(t=>[t,...t.seats].every(p=>Math.hypot(x-p.x,z-p.z)>1.4)));
      assert.ok(paths.every(p=>{const [along,cross]=p.axis==='x'?[x,z]:[z,x];return along<Math.min(p.from,p.to)-.35||along>Math.max(p.from,p.to)+.35||Math.abs(cross-p.center)>p.halfWidth+.35;}));
    }
  }
  for(const garden of TEMPLE_PLANT_GARDENS)assert.ok(!templeBlocked(garden.x,garden.z-garden.side*(garden.radius+1.35),.31));
});
