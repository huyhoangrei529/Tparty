import {randomUUID} from 'node:crypto';
import {EVENT_ITEMS} from './public/js/event-items.js';
import {TEMPLE_MERCHANDISE,isTempleGear} from './public/js/temple-merchandise.js';
import {missionPeriod} from './missions.js';
import {templePlantDisplayPlot,assignTempleGardenPlots} from './public/js/temple-layout.js';
import {MISSIONS} from './mission-config.js';

const bundles={
  formal_jacket:['formal_jacket','formal_pants'],
  mu_kit_home:['mu_kit_home','mu_shorts_home'],
  mu_kit_away:['mu_kit_away','mu_shorts_away']
};
const bundle=id=>Object.hasOwn(bundles,id)?bundles[id]:[id];
const matchesQuote=(item,quote)=>quote===undefined||quote?.price===item.price&&quote.currency===item.currency;
const achievementItems=new Map(MISSIONS.filter(m=>m.category==='achievements').flatMap(m=>m.items
  .filter(item=>item.kind==='robe'||item.kind==='cushion').map(item=>[item.itemId,m.name])));

export function createShop({state,persist,isPrivileged,incenseRefresh='refresh'}){
  const priced=(id,name,category,price,currency,outfitId=id)=>({id,name,category,outfitId,price,currency,available:true});
  const catalog=[
    ...[['formal_jacket','Bộ vest',300],['formal_shoes','Giày tây',180],['formal_tie','Cà vạt',70]]
      .map(([id,name,price])=>priced(id,name,'formal',price,'copper','formal')),
    ...[2023,2024,2025].map(year=>priced(`t1_jersey_${year}`,`World T1 Jersey ${year}`,'jersey',200,'silver')),
    ...[2023,2024,2025].map(year=>({id:`t1_jacket_${year}`,name:`World T1 Jacket ${year}`,
      category:'jacket',price:null,available:false,upcoming:true})),
    ...[['home','Homekit'],['away','Alwayskit']].map(([side,label])=>({
      ...priced(`mu_kit_${side}`,`MU ${label}`,'football',40,'silver'),originalPrice:70
    }))
  ];
  const privilegedItems=[...new Set(catalog.filter(item=>!item.upcoming).flatMap(item=>bundle(item.id))
    .concat(EVENT_ITEMS.map(item=>item.id)))];
  const byId=new Map(catalog.map(item=>[item.id,item]));
  const positive=value=>Number.isSafeInteger(value)&&value>0?value:null;
  const currencies=['copper','silver'];
  const balance=(wallet,key)=>wallet?.balances?.[key]??0;
  const balances=wallet=>Object.fromEntries(currencies.map(key=>[key,balance(wallet,key)]));
  const setBalance=(wallet,key,value)=>({balances:{...wallet.balances,[key]:value}});
  const seeds=TEMPLE_MERCHANDISE.filter(item=>item.kind==='garden').map(item=>({...item,id:item.seedId,available:true}));
  const seedById=new Map(seeds.map(seed=>[seed.id,seed]));
  const templeItems=new Map(TEMPLE_MERCHANDISE.map(item=>[item.id,{...item,available:item.price!==null,acquisition:item.price===null?'gift':'purchase'}]));
  const templeAdmin=account=>Boolean(account&&isPrivileged(account));
  const validRequest=value=>typeof value==='string'&&/^[a-z0-9-]{12,64}$/i.test(value);
  const failure=error=>({ok:false,error});

  function stageStartingWallet(account){
    const previous=state.wallets[account.profileId];
    if(previous)return previous;
    return {balances:{copper:0,silver:0},ownedItems:[],transactions:[]};
  }

  function start(account,options){
    const id=account.profileId,previous=state.wallets[id],wallet=stageStartingWallet(account,options);
    if(wallet===previous)return;
    state.wallets[id]=wallet;
    try{persist();}catch(error){
      if(previous)state.wallets[id]=previous;
      else delete state.wallets[id];
      throw error;
    }
  }

  function view(account){
    const wallet=state.wallets[account.profileId];
    const purchasedItems=[...new Set((wallet?.ownedItems??[]).filter(id=>!byId.get(id)?.upcoming).flatMap(bundle))];
    return {balances:balances(wallet),walletRevision:wallet?.transactions?.length??0,purchasedItems,
      ownedItems:isPrivileged(account)?[...new Set([...purchasedItems,...privilegedItems])]:purchasedItems};
  }

  function purchase(account,itemId,quote){return purchaseItem(account,byId.get(itemId),quote);}
  function purchaseItem(account,item,quote){
    if(!item)return {ok:false,error:'INVALID_ITEM'};
    if(item.upcoming)return {ok:false,error:'ITEM_UNAVAILABLE'};
    if(view(account).ownedItems.includes(item.id))return {ok:true,alreadyOwned:true,...view(account)};
    if(!item.available)return {ok:false,error:'ITEM_UNAVAILABLE'};
    if(!matchesQuote(item,quote))return failure('PRICE_CHANGED');
    const id=account.profileId,wallet=state.wallets[id];
    if(!wallet)return {ok:false,error:'AUTH_REQUIRED'};
    const funds=balance(wallet,item.currency);
    if(funds<item.price)return {ok:false,error:'INSUFFICIENT_COINS'};
    const items=bundle(item.id);
    state.wallets[id]={...wallet,...setBalance(wallet,item.currency,funds-item.price),
      ownedItems:[...new Set([...wallet.ownedItems,...items])],
      transactions:[...(wallet.transactions??[]),{id:randomUUID(),type:'purchase',itemId:item.id,amount:item.price,currency:item.currency,createdAt:Date.now()}]};
    try{persist();}catch{
      state.wallets[id]=wallet;
      return {ok:false,error:'PERSISTENCE_FAILED'};
    }
    return {ok:true,...view(account),bundle:items};
  }

  function viewTemple(account){
    const wallet=account&&state.wallets[account.profileId];
    const administrator=templeAdmin(account);
    return {items:[...templeItems.values()].map(item=>({...item,free:administrator,achievement:achievementItems.get(item.id),
      owned:wallet?.ownedItems?.includes(item.id)??false,
      quantity:item.kind==='garden'?wallet?.templeSeeds?.[item.seedId]??0:wallet?.templeMerchStock?.[item.id]??0
    })),balances:balances(wallet),signedIn:!!wallet,administrator,fruits:viewFruits(wallet)};
  }

  function purchaseTemple(account,itemId,requestId,quote){
    const item=templeItems.get(itemId);
    if(!item)return failure('INVALID_ITEM');
    const result=buyTemple(account,item,requestId,quote);
    return result.ok?{ok:true,...viewTemple(account)}:result;
  }

  function buyTemple(account,item,requestId,quote){
    const id=account?.profileId,wallet=state.wallets[id],cosmetic=isTempleGear(item);
    if(!wallet)return failure('AUTH_REQUIRED');
    if(templeAdmin(account))return {ok:true};
    if(!item.available)return failure('ITEM_UNAVAILABLE');
    if(!validRequest(requestId))return failure('INVALID_ITEM');
    const previous=wallet.transactions?.find(tx=>tx.type==='temple_merch_purchase'&&tx.requestId===requestId);
    if(previous)return previous.itemId===item.id?{ok:true}:failure('INVALID_ITEM');
    if(cosmetic&&wallet.ownedItems?.includes(item.id))return {ok:true};
    if(!matchesQuote(item,quote))return failure('PRICE_CHANGED');
    const funds=balance(wallet,item.currency),stock=item.kind==='garden'?'templeSeeds':'templeMerchStock';
    if(funds<item.price)return failure('INSUFFICIENT_COINS');
    const inventoryKey=item.seedId??item.id;
    const inventory=cosmetic?{ownedItems:[...(wallet.ownedItems??[]),item.id]}:
      {[stock]:{...wallet[stock],[inventoryKey]:(wallet[stock]?.[inventoryKey]??0)+1}};
    return saveWallet(id,wallet,{...wallet,...inventory,...setBalance(wallet,item.currency,funds-item.price),
      transactions:[...(wallet.transactions??[]),{id:randomUUID(),type:'temple_merch_purchase',requestId,
        itemId:item.id,currency:item.currency,amount:item.price,createdAt:Date.now()}]});
  }

  function saveWallet(id,previous,wallet){
    state.wallets[id]=wallet;
    try{persist();}catch{state.wallets[id]=previous;return failure('PERSISTENCE_FAILED');}
    return {ok:true};
  }
  const offeringQuantity=(account,itemId)=>state.wallets[account?.profileId]?.templeMerchStock?.[itemId]??0;
  const canUseOffering=(account,itemId)=>templeAdmin(account)||offeringQuantity(account,itemId)>0;
  const templeOwned=account=>account?(templeAdmin(account)?[...view(account).ownedItems,...templeItems.keys()]:view(account).ownedItems):[];
  function stageTempleWelcome(account,wallet=state.wallets[account?.profileId]){
    if(!account||!wallet||wallet.templeWelcomeIncense)return wallet;
    return {...wallet,templeWelcomeIncense:true,templeMerchStock:{...wallet.templeMerchStock,
      temple_incense:(wallet.templeMerchStock?.temple_incense??0)+15}};
  }

  function useOffering(account,itemId,record,stageActivity){
    const id=account?.profileId,wallet=state.wallets[id],item=templeItems.get(itemId),admin=templeAdmin(account);
    if(item?.kind!=='offering'||!wallet)return failure('AUTH_REQUIRED');
    if(!canUseOffering(account,itemId))return failure(itemId==='temple_lotus_lantern'?'TEMPLE_NO_LANTERN':itemId==='temple_incense'?'TEMPLE_NO_INCENSE':'TEMPLE_NO_OFFERING');
    if(wallet.transactions?.some(tx=>tx.id===record.id))return failure('TEMPLE_BUSY');
    const key=itemId==='temple_lotus_lantern'?'templeLanterns':
      itemId==='temple_incense'&&record.point?'templeIndoorIncense':record.expiresAt?'templeOfferings':null;
    const previous=key?state[key]:null;
    let next={...wallet,transactions:[...(wallet.transactions??[]),{id:record.id,type:'temple_offering',itemId,
      station:record.station,wish:record.wish,createdAt:record.at}]};
    if(!admin)next.templeMerchStock={...wallet.templeMerchStock,[itemId]:offeringQuantity(account,itemId)-1};
    let staged;
    try{staged=stageActivity?.(account,next,{xp:item.xp,missionId:itemId==='temple_incense'?'incense':null,
      eventId:record.id,at:record.grantedAt??record.at});}
    catch{return failure('PERSISTENCE_FAILED');}
    next=staged?.wallet??next;
    const now=record.grantedAt??record.at;
    if(itemId==='temple_incense'&&(incenseRefresh!=='keep'||!(wallet.templeXpEffect?.expiresAt>now))){
      next.templeXpEffect={activatedAt:now,expiresAt:now+300_000};
    }
    if(key)state[key]=[...(previous??[]).filter(entry=>entry.expiresAt>record.at),{...record,itemId,ownerProfileId:id}];
    const result=saveWallet(id,wallet,next);
    if(!result.ok){if(key)state[key]=previous;staged?.rollback();return result;}
    staged?.publish();
    return {ok:true,xp:staged?.xp??0,baseXp:item.xp};
  }

  function stageRewards(account,grants,wallet=state.wallets[account.profileId]){
    if(!wallet)throw Error('WALLET_UNAVAILABLE');
    const next={...wallet,transactions:[...(wallet.transactions??[])]};
    const recorded=new Set(next.transactions.map(transaction=>transaction.id));
    for(const grant of grants){
      if(recorded.has(grant.id))continue;
      if(grant.fruitId){
        if(!seedById.get(grant.fruitId)?.fruits||!positive(grant.quantity))throw Error('INVALID_REWARD');
        const total=(next.templeFruits?.[grant.fruitId]??0)+grant.quantity;if(!positive(total))throw Error('INVALID_REWARD');next.templeFruits={...next.templeFruits,[grant.fruitId]:total};
      }else if(grant.itemId){
        const item=templeItems.get(grant.itemId),quantity=grant.quantity??1;
        if(!positive(quantity)||!item&&!byId.has(grant.itemId))throw Error('INVALID_REWARD');
        if(['offering','garden'].includes(item?.kind)){
          const field=item.kind==='garden'?'templeSeeds':'templeMerchStock',key=item.seedId??item.id;
          const total=(next[field]?.[key]??0)+quantity;
          if(!positive(total))throw Error('INVALID_REWARD');
          next[field]={...next[field],[key]:total};
        }else next.ownedItems=[...new Set([...(next.ownedItems??[]),...bundle(grant.itemId)])];
      }else{
        const key=grant.currency,total=balance(next,key)+grant.amount;
        if(!currencies.includes(key)||!positive(grant.amount)||!positive(total))throw Error('INVALID_REWARD');
        Object.assign(next,setBalance(next,key,total));
      }
      next.transactions.push({...grant,type:'progression_reward'});recorded.add(grant.id);
    }
    return next;
  }

  function plantingCount(account,now){
    const recorded=state.wallets[account?.profileId]?.templePlanting;
    return recorded?.day===missionPeriod(now).key?recorded.count:0;
  }

  function viewFruits(wallet){
    return seeds.filter(seed=>seed.fruits).map(seed=>({id:seed.id,name:'Quả '+seed.name.replace(/^(Chậu |Cây )/,''),
      quantity:wallet?.templeFruits?.[seed.id]??0,exchangeValue:1}));
  }

  function viewGarden(account,now=Date.now()){
    const wallet=account&&state.wallets[account.profileId];
    return {seeds,inventory:{...wallet?.templeSeeds},gifts:{...wallet?.templeGardenGifts},fruits:viewFruits(wallet),
      planting:{count:plantingCount(account,now),limit:3,resetAt:missionPeriod(now).end},
      balances:balances(wallet),administrator:templeAdmin(account),signedIn:!!wallet};
  }

  function purchaseSeed(account,seedId,requestId){
    const seed=seedById.get(seedId);
    if(!seed)return failure('INVALID_ITEM');
    const previous=state.wallets[account?.profileId]?.transactions?.find(tx=>tx.type==='temple_seed_purchase'&&tx.requestId===requestId);
    if(previous)return previous.itemId===seedId?{ok:true,...viewGarden(account)}:failure('INVALID_ITEM');
    const result=buyTemple(account,templeItems.get(TEMPLE_MERCHANDISE.find(item=>item.seedId===seedId).id),requestId);
    return result.ok?{ok:true,...viewGarden(account)}:result;
  }

  function reassignGardenPlots(){
    const previous=state.templePlants,next=assignTempleGardenPlots(previous);
    if(next===previous)return true;
    state.templePlants=next;
    try{persist();return true;}catch{state.templePlants=previous;return false;}
  }

  function plantSeed(account,seedId,plotId,plantedAt,stageActivity,transactionId=`${plotId}:${plantedAt}`){
    const seed=seedById.get(seedId),id=account?.profileId,wallet=state.wallets[id];
    if(!reassignGardenPlots())return failure('PERSISTENCE_FAILED');
    const plants=state.templePlants,plot=templePlantDisplayPlot(plotId);
    if(!plot)return failure('INVALID_ITEM');
    if(Object.values(plants??{}).some(plant=>templePlantDisplayPlot(plant)?.id===plot.id))return failure('TEMPLE_OCCUPIED');
    if(!wallet)return failure('AUTH_REQUIRED');
    const admin=templeAdmin(account),count=plantingCount(account,plantedAt);
    if(count>=3)return failure('TEMPLE_PLANT_LIMIT');
    if(!seed||!admin&&!wallet.templeSeeds?.[seedId])return failure('TEMPLE_NO_SEED');
    if(plants?.[plotId]||wallet.transactions?.some(tx=>tx.id===transactionId&&tx.type==='temple_plant'))return failure('TEMPLE_OCCUPIED');
    const plant={plotId,displayPlotId:plot.id,seedId,plantedAt,growthMs:seed.growthMs,ownerProfileId:id,
      expiresAt:plantedAt+seed.growthMs,fruits:seed.fruits};
    const next={...wallet,templePlanting:{day:missionPeriod(plantedAt).key,count:count+1},
      transactions:[...(wallet.transactions??[]),{id:transactionId,type:'temple_plant',plotId,seedId,createdAt:plantedAt}]};
    if(!admin)next.templeSeeds={...wallet.templeSeeds,[seedId]:wallet.templeSeeds[seedId]-1};
    let staged;
    try{staged=stageActivity?.(account,next,{missionId:'plant',at:plantedAt,eventId:transactionId});}
    catch{return failure('PERSISTENCE_FAILED');}
    state.templePlants={...plants,[plotId]:plant};
    const result=saveWallet(id,wallet,staged?.wallet??next);
    if(!result.ok){state.templePlants=plants;staged?.rollback();return result;}
    staged?.publish();
    return {ok:true,plant,...viewGarden(account,plantedAt)};
  }

  const plantExpiry=plant=>plant.expiresAt??(plant.plantedAt+(plant.growthMs??86_400_000));
  function reconcileHarvest(now){
    const plants=state.templePlants,expired=Object.values(plants??{}).filter(p=>plantExpiry(p)<=now);
    if(!expired.length)return [];
    const next={...plants},originals=new Map(),harvests=[];
    for(const plant of expired){
      const seed=seedById.get(plant.seedId),id=plant.ownerProfileId,wallet=state.wallets[id];
      const amount=plant.claimedAt!=null?0:plant.fruits??seed?.fruits??0;
      const txId=`harvest:${plant.plotId}:${plant.plantedAt}`;
      if(!wallet&&amount)continue;
      if(wallet&&amount&&!wallet.transactions?.some(tx=>tx.id===txId)){
        if(!seed?.fruits)continue;
        const total=(wallet.templeFruits?.[seed.id]??0)+amount;
        if(!positive(total))continue;
        if(!originals.has(id))originals.set(id,wallet);
        const reward={id:txId,type:'temple_harvest',seedId:seed.id,plotId:plant.plotId,amount,
          createdAt:plantExpiry(plant),name:seed.name};
        state.wallets[id]={...wallet,templeFruits:{...wallet.templeFruits,[seed.id]:total},
          transactions:[...(wallet.transactions??[]),reward]};
        harvests.push({profileId:id,...reward});
      }
      delete next[plant.plotId];
    }
    if(Object.keys(next).length===Object.keys(plants).length)return [];
    state.templePlants=next;
    try{persist();}catch{for(const [id,wallet] of originals)state.wallets[id]=wallet;state.templePlants=plants;return null;}
    return harvests;
  }

  function exchangeFruit(account,seedId,amount,requestId){
    const id=account?.profileId,wallet=state.wallets[id];
    if(!wallet)return failure('AUTH_REQUIRED');
    if(!seedById.get(seedId)?.fruits||!positive(amount)||!validRequest(requestId))return failure('INVALID_ITEM');
    const previous=wallet.transactions?.find(tx=>tx.type==='temple_fruit_exchange'&&tx.requestId===requestId);
    if(previous)return previous.seedId===seedId&&previous.amount===amount?{ok:true,alreadyExchanged:true}:failure('INVALID_ITEM');
    const owned=wallet.templeFruits?.[seedId]??0,total=balance(wallet,'silver')+amount;
    if(amount>owned||!positive(total))return failure('TEMPLE_NO_FRUIT');
    return saveWallet(id,wallet,{...wallet,...setBalance(wallet,'silver',total),templeFruits:{...wallet.templeFruits,[seedId]:owned-amount},
      transactions:[...(wallet.transactions??[]),{id:randomUUID(),type:'temple_fruit_exchange',requestId,seedId,amount,createdAt:Date.now()}]});
  }

  const harvestNotices=account=>(state.wallets[account?.profileId]?.transactions??[])
    .filter(tx=>tx.type==='temple_harvest'&&!tx.seenAt).slice(0,30).map(({id,name,amount})=>({id,name,amount}));
  function acknowledgeHarvest(account,ids){
    const key=account?.profileId,wallet=state.wallets[key];
    if(!wallet||!Array.isArray(ids)||ids.length>30)return failure('INVALID_ITEM');
    const accepted=new Set(ids);
    const transactions=wallet.transactions?.map(tx=>tx.type==='temple_harvest'&&accepted.has(tx.id)&&!tx.seenAt?{...tx,seenAt:Date.now()}:tx);
    return saveWallet(key,wallet,{...wallet,transactions});
  }
  return {catalog,start,view,purchase,stageRewards,stageStartingWallet,viewGarden,purchaseSeed,plantSeed,viewTemple,purchaseTemple,
    templeItems:[...templeItems.values()],canUseOffering,offeringQuantity,stageTempleWelcome,templeOwned,templeAdmin,useOffering,
    plantExpiry,reconcileHarvest,reassignGardenPlots,exchangeFruit,harvestNotices,acknowledgeHarvest};
}
