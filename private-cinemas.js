import {randomBytes,randomUUID,scryptSync,timingSafeEqual} from 'node:crypto';
const HOUR=3600000,types={imax:'Rạp IMAX',esport:'Rạp esport T1',outdoor:'Rạp ngoài trời'};
const modes=new Set(['public','password','unlisted']);
const fail=error=>({ok:false,error});
const passwordValid=value=>typeof value==='string'&&value.length>=6&&value.length<=128;
const hash=password=>{const salt=randomBytes(16).toString('hex');return salt+':'+scryptSync(password,salt,32).toString('hex');};
function check(password,stored){if(!passwordValid(password)||!stored)return false;const [salt,value]=stored.split(':');return timingSafeEqual(scryptSync(password,salt,32),Buffer.from(value,'hex'));}
export function createPrivateCinemas({state,persist,now=Date.now}){
  const read=()=>state.privateCinemas??{rooms:{},sequences:{},requests:{}};
  const active=(id,time=now())=>{const r=read().rooms[id];return r?.expiresAt>time?r:null;};
  function publicInfo(room){if(!room)return null;const {id,name,type,ownerName,createdAt,expiresAt,extended,access}=room;return {id,name,type,ownerName,createdAt,expiresAt,extended,access,private:true,serverTime:now()};}
  const records=()=>Object.values(read().rooms).filter(room=>room.expiresAt>now());
  function commit(next,account,amount,reason,requestId){
    const previous=state.privateCinemas,wallet=account&&state.wallets[account.profileId];
    if(amount&&(!wallet||!Number.isSafeInteger(wallet.balances?.copper)||wallet.balances.copper<amount))return fail('INSUFFICIENT_COINS');
    if(amount)state.wallets[account.profileId]={...wallet,balances:{...wallet.balances,copper:wallet.balances.copper-amount},transactions:[...(wallet.transactions??[]),{id:randomUUID(),type:reason,currency:'copper',amount,requestId,createdAt:now()}]};
    state.privateCinemas=next;
    try{persist();return {ok:true};}catch(error){if(previous===undefined)delete state.privateCinemas;else state.privateCinemas=previous;if(amount)state.wallets[account.profileId]=wallet;return fail('PERSISTENCE_FAILED');}
  }
  function create(account,input,{prepare=()=>{},rollback=()=>{}}={}){
    if(!account?.accountId||!account.profileId)return fail('AUTH_REQUIRED');
    const {environment,roomType,access,password,requestId}=input??{};
    const type=environment==='outdoor'&&roomType==null?'outdoor':environment==='indoor'&&['imax','esport'].includes(roomType)?roomType:null;
    if(!type||!modes.has(access)||access==='password'&&!passwordValid(password)||typeof requestId!=='string'||!/^[a-zA-Z0-9_-]{16,80}$/.test(requestId))return fail('INVALID_CONFIG');
    const previous=read(),key=account.accountId+':'+requestId,prior=previous.requests[key];
    if(prior){const room=active(prior);return !room?fail('ROOM_EXPIRED'):room.ownerId!==account.accountId?fail('FORBIDDEN'):{ok:true,room:publicInfo(room),duplicate:true};}
    if((state.wallets[account.profileId]?.balances?.copper??0)<50)return fail('INSUFFICIENT_COINS');
    const sequence=(previous.sequences[type]??0)+1,id=`private-${type}-${randomUUID()}`,createdAt=now();
    const room={id,name:types[type]+' '+sequence,type,environment,roomType:environment==='outdoor'?null:roomType,status:'active',creatorId:account.accountId,ownerId:account.accountId,ownerName:account.name??'Chủ phòng',createdAt,expiresAt:createdAt+24*HOUR,extended:false,access,passwordHash:access==='password'?hash(password):null,invite:randomBytes(32).toString('base64url')};
    try{prepare(room);}catch{rollback(room);return fail('ROOM_INIT_FAILED');}
    const result=commit({...previous,rooms:{...previous.rooms,[id]:room},sequences:{...previous.sequences,[type]:sequence},requests:{...previous.requests,[key]:id}},account,50,'private_cinema_create',requestId);
    if(!result.ok)rollback(room);
    return result.ok?{ok:true,room:publicInfo(room)}:result;
  }
  function authorize(id,account,credentials={},admin=false){
    const room=active(id);if(!room)return fail('ROOM_EXPIRED');if(!account)return fail('AUTH_REQUIRED');
    if(admin||room.ownerId===account.accountId||room.access==='public')return {ok:true};
    if(room.access==='password')return check(credentials.password,room.passwordHash)?{ok:true}:fail('ROOM_PASSWORD');
    return credentials.invitation===room.invite?{ok:true}:fail('ROOM_INVITATION');
  }
  function owned(id,account){const r=active(id);return r&&r.ownerId===account?.accountId?r:null;}
  function update(room,changes,account,amount=0,reason){const previous=read(),next={...room,...changes};const result=commit({...previous,rooms:{...previous.rooms,[room.id]:next}},account,amount,reason,room.id);return result.ok?{ok:true,room:publicInfo(next)}:result;}
  function settings(id,account,input){const room=owned(id,account);if(!room)return fail('FORBIDDEN');const {access,password}=input??{};if(!modes.has(access)||access==='password'&&!passwordValid(password))return fail('INVALID_CONFIG');return update(room,{access,passwordHash:access==='password'?hash(password):null});}
  function transfer(id,account,target){const room=owned(id,account);if(!room||!target?.accountId||target.accountId===account.accountId)return fail('FORBIDDEN');return update(room,{ownerId:target.accountId,ownerName:target.name});}
  function extend(id,account){const room=owned(id,account);if(!room)return fail('FORBIDDEN');if(room.extended||room.expiresAt-now()>15*60000)return fail('EXTENSION_UNAVAILABLE');return update(room,{extended:true,expiresAt:room.expiresAt+HOUR},account,10,'private_cinema_extend');}
  function expire(id){const previous=read(),room=previous.rooms[id];if(!room||room.expiresAt>now())return false;const rooms={...previous.rooms};delete rooms[id];return commit({...previous,rooms}).ok;}
  return {create,active,records,publicInfo,authorize,settings,transfer,extend,expire,invitation:(id,account)=>owned(id,account)?.invite??null};
}
