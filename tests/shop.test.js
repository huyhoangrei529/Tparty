import test from 'node:test';
import assert from 'node:assert/strict';
import {createShop} from '../shop.js';

const account={profileId:'google_shop_test'};

test('new wallets start with zero official currencies and legacy starter values are preserved',()=>{
  const state={wallets:{}};
  const shop=createShop({state,isPrivileged:()=>false,persist:()=>assert.fail('unexpected write')});
  const wallet=shop.stageStartingWallet(account);
  assert.deepEqual(wallet.balances,{copper:0,silver:0});
  assert.deepEqual(shop.view(account).balances,{copper:0,silver:0});
  assert.equal(Object.hasOwn(wallet,'coins'),false);
  const legacy={coins:100,ownedItems:['formal_tie'],transactions:[{id:'old-sale'}],startingReward:{legacy:true}};
  state.wallets[account.profileId]=legacy;
  assert.equal(shop.stageStartingWallet(account),legacy);
  shop.start(account);
  assert.equal(state.wallets[account.profileId],legacy);
  assert.deepEqual(shop.view(account).ownedItems,['formal_tie']);
});

test('both MU offers charge 40 silver, retain the 70 silver display, and are idempotent',()=>{
  for(const id of ['mu_kit_home','mu_kit_away']){
    for(const start of [100,40,39]){
      let saved,state={wallets:{[account.profileId]:{coins:145,balances:{copper:500,silver:start},ownedItems:[]}}};
      const build=()=>createShop({state,persist:()=>{saved=structuredClone(state);},isPrivileged:()=>false});
      let shop=build();
      const {price,currency,originalPrice}=shop.catalog.find(item=>item.id===id);
      assert.deepEqual({price,currency,originalPrice},{price:40,currency:'silver',originalPrice:70});
      assert.equal(shop.purchase(account,id,{price:70,currency:'silver'}).error,'PRICE_CHANGED');
      assert.equal(shop.purchase(account,id,{price:40,currency:'copper'}).error,'PRICE_CHANGED');
      const result=shop.purchase(account,id,{price,currency});
      if(start<40){
        assert.equal(result.error,'INSUFFICIENT_COINS');
        assert.deepEqual(shop.view(account).balances,{copper:500,silver:start});
        assert.equal(saved,undefined);
        continue;
      }
      assert.deepEqual(result.balances,{copper:500,silver:start-40});
      assert.deepEqual(result.bundle,[id,id.replace('kit','shorts')]);
      assert.equal(state.wallets[account.profileId].coins,145);
      state=saved;shop=build();
      assert.equal(shop.purchase(account,id,{price,currency}).alreadyOwned,true);
      assert.equal(shop.view(account).walletRevision,1);
    }
  }
});

test('the official catalog overrides obsolete settings and failed writes preserve balances and ownership',()=>{
  let admin=false,unwritable=false;
  const state={wallets:{[account.profileId]:{coins:123,balances:{copper:600,silver:600},ownedItems:['formal_jacket']}}};
  const shop=createShop({state,isPrivileged:()=>admin,prices:{formal_shoes:{currency:'silver',amount:10}},persist(){
    if(unwritable)throw Error('Unable to save');
  }});
  assert.deepEqual(shop.catalog.filter(item=>item.available).map(({id,price,currency})=>[id,price,currency]),[
    ['formal_jacket',300,'copper'],['formal_shoes',180,'copper'],['formal_tie',70,'copper'],
    ...[2023,2024,2025].map(year=>['t1_jersey_'+year,200,'silver']),['mu_kit_home',40,'silver'],['mu_kit_away',40,'silver']
  ]);
  unwritable=true;
  assert.equal(shop.purchase(account,'formal_shoes',{price:180,currency:'copper'}).error,'PERSISTENCE_FAILED');
  assert.deepEqual(shop.view(account).balances,{copper:600,silver:600});
  assert.equal(state.wallets[account.profileId].coins,123);
  admin=true;
  assert.ok(shop.catalog.filter(item=>!item.upcoming).every(item=>shop.view(account).ownedItems.includes(item.id)));
  assert.ok(shop.catalog.filter(item=>item.upcoming).every(item=>!shop.view(account).ownedItems.includes(item.id)));
  assert.deepEqual(shop.view(account).purchasedItems,['formal_jacket','formal_pants']);
  assert.ok(shop.view(account).ownedItems.includes('t1_wheelchair'));
});
