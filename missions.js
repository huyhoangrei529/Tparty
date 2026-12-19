import {MISSIONS,CULTIVATION} from './mission-config.js';

const DAY=86_400_000,VIETNAM_OFFSET=7*3_600_000,CHECKPOINT=15_000;
const currencyName={copper:'Đồng',silver:'Bạc'};
export const DAILY_MISSIONS=MISSIONS.filter(mission=>mission.category==='daily');

export function missionPeriod(now){
  const start=Math.floor((now+VIETNAM_OFFSET)/DAY)*DAY-VIETNAM_OFFSET;
  return {key:new Date(start+VIETNAM_OFFSET).toISOString().slice(0,10),start,end:start+DAY};
}

export function configureMilestones(input,catalog){
  if(!Array.isArray(input))throw Error('MISSION_MILESTONES must be an array');
  const ids=new Set(),items=new Map(catalog.filter(item=>!item.upcoming).map(item=>[item.id,item]));
  return input.flatMap(entry=>{
    const {milestoneId:id,requiredLevel:level,rewardType:type,rewardAmount:amount,rewardItemId:itemId}=entry??{};
    if(type==='coins')return [];
    if(typeof id!=='string'||!/^[\w-]{1,64}$/.test(id)||ids.has(id)||!Number.isSafeInteger(level)||level<1||
      !(Object.hasOwn(currencyName,type)&&Number.isSafeInteger(amount)&&amount>0||type==='item'&&items.has(itemId)))throw Error('Invalid mission milestone');
    ids.add(id);
    return [{id,level,type,...(type==='item'?{itemId,title:items.get(itemId).name}:{amount,title:`${amount} ${currencyName[type]}`})}];
  }).sort((a,b)=>a.level-b.level);
}

const categories=['daily','weekly','achievements'];
const byEvent=new Map();
for(const mission of MISSIONS){
  if(!byEvent.has(mission.event))byEvent.set(mission.event,[]);
  byEvent.get(mission.event).push(mission);
}
const legacyGoals={login:1,cinema:1,seat:1,chat:5,action:1,media:1,meditation:1,attendance:600000,plant:1};
const durationTypes=['attendance','watch','templeSit'];
const rewardVersion=2;

export const MAX_LEVEL=100;
export function getRequiredXP(level){
  if(!Number.isInteger(level)||level<0||level>MAX_LEVEL)throw new RangeError('Invalid character level');
  return level===MAX_LEVEL?0:level<=8?100+level*50:600+(level-9)*100;
}
export function cumulativeXp(level){
  getRequiredXP(level);
  let total=0;
  for(let current=0;current<level;current++)total+=getRequiredXP(current);
  return total;
}
export function progression(units){
  let level=0;
  while(level<MAX_LEVEL&&units>=getRequiredXP(level)*100)units-=getRequiredXP(level++)*100;
  return {level,levelXp:level===MAX_LEVEL?0:units/100,xpPerLevel:getRequiredXP(level)};
}
export function weeklyPeriod(now){
  const day=missionPeriod(now);
  const weekday=new Date(day.start+VIETNAM_OFFSET).getUTCDay();
  const start=day.start-((weekday+6)%7)*DAY;
  return {key:missionPeriod(start).key,start,end:start+7*DAY};
}
const oldXp=record=>record?.totalXpHundredths??Math.round((record?.totalXp??0)*100);
const entitlementKey=(mission,key)=>[mission.category,key,mission.id].join(':');
const freshPeriod=key=>({key,progress:{},seen:{}});
const rewardOf=({xp,copper,silver,items})=>({xp,copper,silver,items});

export function createMissions({state,shop,persist,milestones=[],notify,clock=Date.now,mailEnabled=false}){
  const records=state.missions??={};
  const durations=Object.fromEntries(durationTypes.map(type=>[type,new Map()]));
  const sessions=new Map();
  let checkpointBatch=null;

  function migrate(previous,now){
    const day=missionPeriod(now),week=weeklyPeriod(now);
    if(previous?.version===rewardVersion)return structuredClone(previous);
    const legacy=oldXp(previous),legacyLevel=previous?Math.min(MAX_LEVEL,1+Math.floor(legacy/5000)):0;
    const record={
      ...previous,version:rewardVersion,totalXpHundredths:cumulativeXp(legacyLevel)*100+(legacyLevel===MAX_LEVEL?0:legacy%5000),
      lifetimeXpHundredths:legacy,previousXpHundredths:legacy,daily:freshPeriod(day.key),
      weekly:freshPeriod(week.key),lifetime:{},streak:{days:0,longest:0,last:null},
      entitlements:{},claimed:[...(previous?.claimed??[])],unlocked:[...(previous?.unlocked??[])]
    };
    if(previous?.day?.key===day.key){
      record.daily.progress={...previous.day.progress};
      for(const id of previous.day.chatIds??[])record.daily.seen['chat:'+id]=true;
      for(const mission of DAILY_MISSIONS){
        if(legacyGoals[mission.id]&&(record.daily.progress[mission.id]??0)>=legacyGoals[mission.id]){
          record.entitlements[entitlementKey(mission,day.key)]={mission,period:day.key,claimedAt:day.start,version:1};
        }
      }
    }
    return record;
  }

  function eligible(record,mission){
    for(const older of byEvent.get(mission.event)){
      if(older.category!=='achievements'||older.target>=mission.target)continue;
      if(!record.entitlements[entitlementKey(older,'lifetime')])return false;
    }
    return true;
  }
  function unlock(record,mission,period,now,grants){
    const id=entitlementKey(mission,period);
    if(record.entitlements[id])return;
    record.entitlements[id]={mission,period,earnedAt:now,version:rewardVersion};
    grants.push({reason:'completed',name:mission.name,category:mission.category});
  }
  function value(record,mission,day,week,now){
    if(mission.category==='daily')return record.daily.key===day.key?record.daily.progress[mission.id]??0:0;
    if(mission.category==='weekly')return record.weekly.key===week.key?record.weekly.progress[mission.id]??0:0;
    if(mission.event==='level')return progression(record.totalXpHundredths).level;
    if(mission.event==='streak')return record.streak.last&&Date.parse(day.key)-Date.parse(record.streak.last)<=DAY?record.streak.days:0;
    return record.lifetime[mission.event]??0;
  }
  function checkAchievements(record,events,now,grants){
    const day=missionPeriod(now),week=weeklyPeriod(now);
    for(const event of events)for(const mission of byEvent.get(event)??[]){
      if(mission.category==='achievements'&&value(record,mission,day,week,now)>=mission.target&&eligible(record,mission)){
        unlock(record,mission,'lifetime',now,grants);
      }
    }
  }
  function awardXp(record,wallet,base,now,grants,reason){
    if(!base)return 0;
    const units=Math.round(base*100),effect=wallet?.templeXpEffect;
    const awarded=units+(effect?.activatedAt<=now&&now<effect.expiresAt?Math.round(units/10):0);
    const from=progression(record.totalXpHundredths).level;
    record.totalXpHundredths=Math.min(cumulativeXp(MAX_LEVEL)*100,record.totalXpHundredths+awarded);
    record.lifetimeXpHundredths+=awarded;
    const to=progression(record.totalXpHundredths).level;
    grants.push({reason,baseXp:units/100,xp:awarded/100,...(to>from?{level:to}:{})});
    return awarded/100;
  }

  function prepare(account,event,amount,now,eventId,wallet,baseXp=0){
    const previous=records[account.profileId],day=missionPeriod(now),week=weeklyPeriod(now);
    const record=migrate(previous,now),grants=[];
    const rollover=previous?.daily?.key!==day.key||previous?.weekly?.key!==week.key;
    const currentDay=record.daily.key<=day.key,currentWeek=record.weekly.key<=week.key;
    if(currentDay&&record.daily.key!==day.key)record.daily=freshPeriod(day.key);
    if(currentWeek&&record.weekly.key!==week.key)record.weekly=freshPeriod(week.key);
    const eventKey=eventId&&event+':'+eventId;
    if(eventKey&&record.daily.seen[eventKey])return null;
    const xp=awardXp(record,wallet,baseXp,now,grants,'offering');
    let changed=rollover||Boolean(xp);
    for(const mission of byEvent.get(event)??[]){
      if(mission.category==='achievements')continue;
      if(mission.category==='daily'&&!currentDay||mission.category==='weekly'&&!currentWeek)continue;
      const period=record[mission.category],progress=period.progress[mission.id]??0;
      if(progress>=mission.target)continue;
      period.progress[mission.id]=Math.min(mission.target,progress+amount);
      changed=true;
      if(period.progress[mission.id]===mission.target)unlock(record,mission,period.key,now,grants);
    }
    const tracked=event&&byEvent.get(event)?.some(mission=>mission.category==='achievements');
    if(tracked){
      record.lifetime[event]=(record.lifetime[event]??0)+amount;changed=true;
    }
    if(CULTIVATION.has(event)&&currentDay&&(!record.streak.last||record.streak.last<day.key)){
      const days=Date.parse(day.key)-Date.parse(record.streak.last)===DAY?record.streak.days+1:1;
      record.streak={days,longest:Math.max(days,record.streak.longest),last:day.key};changed=true;
    }
    checkAchievements(record,[event,'level','streak'],now,grants);markTransfers(record,now);
    if(!changed&&!grants.length)return null;
    if(eventKey&&currentDay)record.daily.seen[eventKey]=true;
    return {previous,record,grants,xp};
  }

  function transferred(earned,now){
    return mailEnabled&&earned.claimedAt==null&&(earned.mission.category==='achievements'||earned.mission.category==='daily'&&earned.period<missionPeriod(now).key||earned.mission.category==='weekly'&&earned.period<weeklyPeriod(now).key);
  }
  function mailEntries(record,now){
    const list=[];
    for(const [id,e] of Object.entries(record.entitlements)){
      if(e.mailDeletedAt||!(e.mailAt||transferred(e,now)))continue;
      list.push({id,title:e.mission.name,content:e.mission.description??'Phần thưởng đã hoàn thành.',sender:'Chùa An Lạc',at:e.mailAt??e.earnedAt,readAt:e.mailReadAt,claimedAt:e.claimedAt,reward:rewardOf(e.mission),source:e.mission.category});
    }
    for(const [id,e] of Object.entries(record.giftMail??{}))if(!e.mailDeletedAt)list.push({id,title:e.title,content:e.content,sender:e.sender,at:e.at,readAt:e.mailReadAt,claimedAt:e.claimedAt,reward:e.reward,source:e.source??'administrator'});
    return list.sort((a,b)=>b.at-a.at||a.id.localeCompare(b.id));
  }
  function markTransfers(record,now){
    if(!mailEnabled)return;
    for(const e of Object.values(record.entitlements))if(transferred(e,now))e.mailAt??=now;
    for(const legacy of milestones){
      if(!record.unlocked.includes(legacy.id)||record.claimed.includes(legacy.id))continue;
      record.giftMail??={};const id='legacy:'+legacy.id;
      record.giftMail[id]??={title:legacy.name??legacy.id,content:'Phần thưởng mốc đã mở khóa.',sender:'Chùa An Lạc',at:now,source:'milestone',legacyId:legacy.id,reward:legacy.type==='item'?{items:[{itemId:legacy.itemId,quantity:1}]}:{[legacy.type]:legacy.amount}};
    }
  }
  function transferOffline(now=clock()){
    if(!mailEnabled)return;
    const changes=[];
    for(const [key,previous] of Object.entries(records)){
      const record=migrate(previous,now);
      if(!Object.values(record.entitlements).some(e=>!e.mailAt&&transferred(e,now))&&!milestones.some(m=>record.unlocked.includes(m.id)&&!record.claimed.includes(m.id)&&!record.giftMail?.['legacy:'+m.id]))continue;
      markTransfers(record,now);changes.push([key,previous]);records[key]=record;
    }
    if(changes.length)try{persist();}catch(error){for(const [key,previous] of changes)records[key]=previous;throw error;}
  }
  function mailbox(account,now=clock()){
    const record=migrate(records[account.profileId],now);markTransfers(record,now);const items=mailEntries(record,now);
    return {items,attention:items.filter(e=>!e.readAt||e.claimedAt==null).length};
  }
  function mailAction(account,command,id){
    const key=account.profileId,now=clock(),previous=records[key],record=migrate(previous,now);
    markTransfers(record,now);const items=mailEntries(record,now),grants=[],transactions=[];
    const selected=command==='all'||command==='deleteRead'?items:items.filter(e=>e.id===id);
    if(!['all','deleteRead','read','claim'].includes(command)||!selected.length&&['read','claim'].includes(command))return {ok:false,error:'MAIL_NOT_FOUND'};
    let wallet=state.wallets[key],count=0;
    for(const mail of selected){
      const entry=record.entitlements[mail.id]??record.giftMail?.[mail.id];
      if(command==='deleteRead'){if(entry.mailReadAt!=null&&entry.claimedAt!=null){entry.mailDeletedAt=now;count++;}continue;}
      entry.mailReadAt??=now;
      if(command==='read'||entry.claimedAt!=null)continue;
      const credit=mail.reward,token='mail:'+mail.id;
      for(const currency of ['copper','silver'])if(credit[currency])transactions.push({id:token+':'+currency,currency,amount:credit[currency]});
      for(const item of credit.items??[])transactions.push({id:token+':'+item.itemId,itemId:item.itemId,quantity:item.quantity});
      for(const fruit of credit.fruits??[])transactions.push({id:token+':fruit:'+fruit.fruitId,fruitId:fruit.fruitId,quantity:fruit.quantity});
      awardXp(record,wallet,credit.xp,now,grants,'mail');entry.claimedAt=now;if(entry.legacyId&&!record.claimed.includes(entry.legacyId))record.claimed.push(entry.legacyId);count++;
    }
    if(transactions.length)wallet=shop.stageRewards(account,transactions.map(tx=>({...tx,createdAt:now,reason:'mail'})),wallet);
    grants.push(...transactions.map(tx=>({...tx,reason:'mail'})));checkAchievements(record,['level'],now,grants);markTransfers(record,now);
    save(account,{previous,record,grants},wallet);return {ok:true,count,...mailbox(account)};
  }
  function gift(account,{id,title,content,sender,reward,adminId}){
    const key=account.profileId,now=clock(),previous=records[key],record=migrate(previous,now);
    record.giftMail??={};if(record.giftMail[id])return {ok:true};
    const transactions=[];for(const currency of ['copper','silver'])if(reward[currency])transactions.push({id:'check:'+id+currency,currency,amount:reward[currency]});
    for(const item of reward.items??[])transactions.push({id:'check:'+id+item.itemId,itemId:item.itemId,quantity:item.quantity});
    for(const fruit of reward.fruits??[])transactions.push({id:'check:'+id+fruit.fruitId,fruitId:fruit.fruitId,quantity:fruit.quantity});
    shop.stageRewards(account,transactions);record.giftMail[id]={title,content,sender,reward,adminId,at:now,...(!transactions.length&&!reward.xp?{claimedAt:now}:{})};
    save(account,{previous,record,grants:[]});return {ok:true};
  }

  function snapshot(account,now=clock()){
    const record=migrate(records[account.profileId],now),day=missionPeriod(now),week=weeklyPeriod(now);
    const wallet=state.wallets[account.profileId];
    const groups=Object.fromEntries(categories.map(category=>[category,[]]));
    for(const mission of MISSIONS){
      const period=mission.category==='daily'?day.key:mission.category==='weekly'?week.key:'lifetime';
      const claimId=entitlementKey(mission,period),earned=record.entitlements[claimId];
      groups[mission.category].push({...mission,...(earned?rewardOf(earned.mission):{}),claimId,
        progress:earned?mission.target:Math.min(mission.target,value(record,mission,day,week,now)),
        completed:Boolean(earned),claimed:Boolean(earned?.claimedAt!=null),transferred:Boolean(earned?.mailAt||earned&&transferred(earned,now))});
    }
    for(const [claimId,earned] of Object.entries(record.entitlements)){
      const {mission,period}=earned;
      if(earned.claimedAt!=null||earned.mailAt||transferred(earned,now)||period===day.key||period===week.key&&mission.category==='weekly'||period==='lifetime')continue;
      groups[mission.category].unshift({...mission,claimId,period,progress:mission.target,completed:true,claimed:false});
    }
    const legacy=milestones.filter(m=>!mailEnabled&&record.unlocked.includes(m.id)&&!record.claimed.includes(m.id));
    return {serverTime:now,resetAt:day.end,weeklyResetAt:week.end,day:day.key,week:week.key,
      totalXp:record.totalXpHundredths/100,...progression(record.totalXpHundredths),balances:shop.view(account).balances,
      groups,missions:groups.daily,milestones:legacy,mailAttention:mailEnabled?mailbox(account,now).attention:0,xpEffect:wallet?.templeXpEffect?.expiresAt>now?wallet.templeXpEffect:null};
  }

  function save(account,result,wallet){
    const key=account.profileId,previousWallet=state.wallets[key];
    records[key]=result.record;
    if(wallet)state.wallets[key]=wallet;
    try{persist();}catch(error){
      if(result.previous)records[key]=result.previous;else delete records[key];
      if(wallet)state.wallets[key]=previousWallet;
      throw error;
    }
    notify?.(account,snapshot(account),result.grants);
    return true;
  }

  function applyEvent(account,event,eventId,now,amount){
    if(!account||!Number.isSafeInteger(amount)||amount<=0)return false;
    const key=account.profileId,result=prepare(account,event,amount,now,eventId,state.wallets[key]);
    if(!result)return false;
    if(!checkpointBatch)return save(account,result);
    let entry=checkpointBatch.records.get(key);
    if(!entry){
      entry={account,previous:result.previous,grants:[]};
      checkpointBatch.records.set(key,entry);
    }
    records[key]=result.record;
    entry.grants.push(...result.grants);
    return true;
  }
  function flushPriorPeriods(account,now){
    const boundary=missionPeriod(now).start;
    for(const type of durationTypes){
      const entry=durations[type].get(account.profileId);
      if(entry?.cursor<boundary)flush(type,entry,Math.min(boundary,entry.end??boundary));
    }
  }
  function recordEvent(account,event,eventId,now=clock(),amount=1){
    if(!account)return false;
    flushPriorPeriods(account,now);
    return applyEvent(account,event,eventId,now,amount);
  }

  function claim(account,id){
    if(typeof id!=='string'||id.length>160)return {ok:false,error:'MILESTONE_LOCKED'};
    const key=account.profileId,now=clock(),previous=records[key],record=migrate(previous,now);
    const earned=Object.hasOwn(record.entitlements,id)?record.entitlements[id]:null;
    const legacy=milestones.find(m=>m.id===id&&record.unlocked.includes(m.id));
    if(legacy&&mailEnabled)return {ok:false,error:'MAIL_TRANSFERRED'};
    if(!earned&&!legacy)return {ok:false,error:'MILESTONE_LOCKED'};
    if(earned&&(earned.mailAt||transferred(earned,now)))return {ok:false,error:'MAIL_TRANSFERRED'};
    if(earned?.claimedAt!=null||legacy&&record.claimed.includes(id))return {ok:false,error:'MILESTONE_CLAIMED'};
    const grants=[],transactions=[];
    const credit=earned?rewardOf(earned.mission):legacy.type==='item'?{items:[{itemId:legacy.itemId,quantity:1}]}:{[legacy.type]:legacy.amount};
    const token=earned?'mission:'+id:'milestone:'+id;
    for(const currency of ['copper','silver'])if(credit[currency])transactions.push({id:token+':'+currency,currency,amount:credit[currency]});
    for(const item of credit.items??[])transactions.push({id:token+':'+item.itemId,itemId:item.itemId,quantity:item.quantity});
    const wallet=state.wallets[key];
    const nextWallet=shop.stageRewards(account,transactions.map(tx=>({...tx,createdAt:now,reason:'mission'})),wallet);
    awardXp(record,wallet,credit.xp,now,grants,'mission');
    if(earned)earned.claimedAt=now;
    else record.claimed.push(id);
    grants.push(...transactions.map(tx=>({...tx,reason:'mission'})));
    checkAchievements(record,['level'],now,grants);
    save(account,{previous,record,grants},nextWallet);
    return {ok:true,state:snapshot(account)};
  }

  function flush(type,entry,now){
    if(entry.cursor<now&&checkpointBatch&&!checkpointBatch.cursors.has(entry)){
      checkpointBatch.cursors.set(entry,entry.cursor);
    }
    while(entry.cursor<now){
      const end=Math.min(now,missionPeriod(entry.cursor).end);
      applyEvent(entry.account,type,null,end-1,end-entry.cursor);
      entry.cursor=end;
    }
  }
  function setPresence(account,socketId,eligible,now=clock(),type='attendance'){
    const entries=durations[type],session=sessions.get(socketId)??{};
    const previous=session[type];
    if(eligible&&account?.profileId===previous)return;
    if(previous){
      const entry=entries.get(previous);
      entry.sockets.delete(socketId);delete session[type];
      if(!entry.sockets.size){
        entry.end??=now;
        flushPriorPeriods(entry.account,now);
        flush(type,entry,entry.end);entries.delete(previous);
      }
    }
    if(eligible&&account){
      const key=account.profileId;
      let entry=entries.get(key);
      if(entry?.end!=null){flush(type,entry,entry.end);entry=null;}
      entry??={account,cursor:now,sockets:new Set()};
      entry.sockets.add(socketId);entries.set(key,entry);session[type]=key;
    }
    if(Object.keys(session).length)sessions.set(socketId,session);else sessions.delete(socketId);
  }
  function removePresence(socketId,now=clock()){
    let failure;
    for(const type of durationTypes){
      try{setPresence(null,socketId,false,now,type);}catch(error){failure??=error;}
    }
    if(failure)throw failure;
  }
  function checkpoint(now=clock()){
    const boundary=missionPeriod(now).start,accounts=new Map(),due=[];
    for(const type of durationTypes)for(const [key,entry] of durations[type]){
      if(entry.end!=null||now-entry.cursor>=CHECKPOINT||entry.cursor<boundary){
        due.push({type,key,entry});
        if(entry.cursor<boundary)accounts.set(key,entry.account);
      }
    }
    if(!due.length)return;
    const batch={records:new Map(),cursors:new Map()};
    checkpointBatch=batch;
    try{
      for(const account of accounts.values())flushPriorPeriods(account,now);
      for(const {type,entry} of due)flush(type,entry,entry.end??now);
      if(batch.records.size)persist();
    }catch(error){
      for(const [key,{previous}] of batch.records){
        if(previous)records[key]=previous;else delete records[key];
      }
      for(const [entry,cursor] of batch.cursors)entry.cursor=cursor;
      throw error;
    }finally{checkpointBatch=null;}
    for(const {type,key,entry} of due)if(entry.end!=null)durations[type].delete(key);
    for(const {account,grants} of batch.records.values())notify?.(account,snapshot(account,now),grants);
  }

  function stageActivity(account,wallet,{xp,missionId,at,eventId}){
    flushPriorPeriods(account,at);
    const key=account.profileId,result=prepare(account,missionId,1,at,eventId,wallet,xp);
    if(!result)return null;
    const {previous,record,grants}=result;
    records[key]=record;
    return {xp:result.xp,wallet,publish:()=>notify?.(account,snapshot(account),grants),
      rollback(){if(previous)records[key]=previous;else delete records[key];}};
  }

  return {snapshot,record:recordEvent,reset:(account,now)=>recordEvent(account,null,null,now),
    setPresence,removePresence,checkpoint,claim,stageActivity,mailbox,mailAction,gift,transferOffline};
}

