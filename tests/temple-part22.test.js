import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {test} from 'node:test';
import {Vector3} from 'three';
import {TEMPLE_MERCHANDISE} from '../public/js/temple-merchandise.js';
import {createTempleRobeCloth,disposeTempleRobe,fitDisplayTempleRobe} from '../public/js/temple-robe.js';
import {templeRobeLayers} from '../public/js/temple-cosmetic-design.js';
import {createTempleImageCache,templeThumbnailUrl} from '../public/js/temple-shop-images.js';
import {occupiedPremiumCushion} from '../public/js/temple-cushion-sparks.js';
import {TEMPLE_OUTDOOR_PADS} from '../public/js/temple-layout.js';

test('all robes have contrasting underlayers and wrist-length sleeves; the nine luxury yếm are distinct',()=>{
  const panels=new Set(),colors=new Set();
  for(const item of TEMPLE_MERCHANDISE.filter(product=>product.kind==='robe')){
    const layers=templeRobeLayers(item),robe=createTempleRobeCloth(null,item);
    try{
      fitDisplayTempleRobe(robe);
      const lining=robe.getObjectByName('temple-robe-underlayer');
      assert.equal(lining.material.color.getHexString(),layers.inner.slice(1));
      assert.notEqual(layers.inner,item.color);
      const chest=robe.getObjectByName('temple-robe-chest-panel');
      if(layers.chest){
        assert.notEqual(layers.chest.color,item.color);
        colors.add(layers.chest.color);panels.add(chest.userData.motif);
        assert.equal(chest.parent,lining.parent);
        assert.ok(chest.getObjectByName('temple-robe-front-chest-panel'));
        assert.ok(chest.getObjectByName('temple-robe-nape-panel'));
      }else assert.equal(chest,undefined);
      const xyz=robe.geometry.attributes.position;
      for(const [index,side] of [-1,1].entries()){
        // The cuff is the outermost ring next to the existing wrist anchor.
        const from=7*25+index*11*13+8*13,center=new Vector3(),point=new Vector3();
        for(let i=0;i<12;i++)center.add(point.fromBufferAttribute(xyz,from+i));
        center.divideScalar(12);
        assert.ok(center.distanceTo(new Vector3(side*.49,.86,.055))<.022,item.id);
      }
    }finally{disposeTempleRobe(robe);}
  }
  assert.equal(panels.size,9);assert.equal(colors.size,9);
});

test('a visitor never produces cushion sparks even with an otherwise eligible seated payload',()=>{
  const pad=TEMPLE_OUTDOOR_PADS[0],id='temple-npc-2';
  const avatar={userData:{id,meditation:{id:pad.id,seatedAt:1000,kind:'meditation'},
    avatarAppearance:{templeCushion:'temple_jade_cushion'}}};
  assert.equal(occupiedPremiumCushion(pad.id,id,avatar,10_000),null);
});

test('each catalog entry maps to its own valid versioned WebP and the fallback exists',async()=>{
  const signatures=new Set();
  for(const id of ['fallback',...TEMPLE_MERCHANDISE.map(item=>item.id)]){
    const source=templeThumbnailUrl(id);
    const bytes=await readFile(new URL(`../public${source}`,import.meta.url));
    assert.equal(bytes.toString('ascii',0,4),'RIFF');
    assert.equal(bytes.toString('ascii',8,12),'WEBP');
    const signature=createHash('sha256').update(bytes).digest('hex');
    assert.ok(!signatures.has(signature),source);
    signatures.add(signature);
  }
});

test('image cache promotes visible jobs, deduplicates queued requests and settles after bounded retries',async()=>{
  const seen=[],failures=[];
  let release;
  const lead=new Promise(resolve=>{release=resolve;});
  const library=createTempleImageCache({concurrency:1,retryDelays:[0,0],
    load(url){
      const id=url.split('/').at(-1);
      seen.push(id);
      if(id==='first.webp')return lead;
      if(id==='missing.webp')throw Error('unavailable');
      return Promise.resolve('decoded:'+url);
    },
    failed:url=>failures.push(url)});
  const a=library.request('first'),background=library.request('background',20),visible=library.request('visible',1);
  assert.equal(library.request('background',2),background);
  const missing=library.request('missing',3);
  release('decoded:first');
  assert.equal(await a,'decoded:first');
  await visible;await background;
  assert.deepEqual(seen.slice(0,3),['first.webp','visible.webp','background.webp']);
  assert.equal(await missing,templeThumbnailUrl('fallback'));
  assert.equal(library.request('missing'),missing);
  assert.equal(seen.filter(id=>id==='missing.webp').length,3);
  assert.deepEqual(failures,[templeThumbnailUrl('missing')]);
  assert.equal(library.ready('visible'),'decoded:'+templeThumbnailUrl('visible'));
});
