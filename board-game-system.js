import {randomUUID} from 'node:crypto';
import {BOARD_TABLES,BOARD_GAME_NAMES} from './public/js/board-game-layout.js';
import {initialBoard,applyBoardMove,legalBoardMoves,scoreBoard,timeoutBoardWinner,goArea,chessDrawClaim} from './board-game-rules.js';
import {requestBoardMove,requestChessAdjudication,kataGoAvailable,rapfiAvailable,describeBoardAi} from './board-game-ai.js';
import {resolveBoardEngines} from './board-game-ai-profiles.js';

export function createBoardGames({now=Date.now,publish=()=>{},seat=()=>{},unseat=()=>{},invite=()=>{},ai=requestBoardMove,settle=()=>{}}={}){
  const tables=new Map(BOARD_TABLES.map(t=>[t.id,{id:t.id,session:null}]));
  const membership=new Map();
  const confirmedRequests=new Map();
  const failure=error=>({ok:false,error});
  const summaries=()=>[...tables.values()].map(({id,session:s})=>s?{id,sessionId:s.id,game:s.game,mode:s.mode,level:s.level,
    status:s.status,names:s.players.map(p=>p.name),spectators:s.watchers.length,startedAt:s.startedAt,endedAt:s.endedAt,minutes:s.minutes,expiresAt:s.expiresAt}:{id,status:'empty'});
  const current=account=>membership.get(account)??null;
  function view(account){
    const member=current(account),s=member?.session;
    const paths=resolveBoardEngines(),tableSummaries=summaries();
    return {tables:tableSummaries,engines:{go:kataGoAvailable(paths),gomoku:rapfiAvailable(paths)},aiProfiles:Object.fromEntries(Object.keys(BOARD_GAME_NAMES).map(game=>[game,[0,1,2,3].map(level=>describeBoardAi(game,level,paths))])),serverTime:now(),match:s?{...tableSummaries.find(t=>t.id===s.tableId),aiInfo:s.aiInfo??null,board:{...s.board,history:undefined,moves:undefined,checks:undefined,trail:undefined,pieceIds:undefined},
      version:s.version,role:member.seat<2?'player':'spectator',side:member.seat,clocks:s.clocks.slice(),
      turnAt:s.turnAt,usedHint:s.hints.has(account),privateHint:s.hintResults.get(account)?.version===s.version?s.hintResults.get(account).move:null,drawOffer:s.drawOffer??null,canRematch:s.mode==='ai'||s.players.every(p=>p.id&&membership.get(p.id)?.session===s),legal:member.seat===s.board.turn&&s.status==='active'?legalBoardMoves(s.board):[],scoring:s.board.phase==='scoring'?goArea(s.board,s.board.dead):null,reason:s.board.result?.reason}:null};
  }
  function update(s){publish(s?.id??null);}
  function cancelHints(s){for(const request of s.hintPending.values())request.cancel();s.hintPending.clear();}
  function finish(s,winner,reason){
    if(!['active','adjudicating'].includes(s.status))return;
    charge(s);s.status='ended';s.endedAt=now();s.board={...s.board,result:s.board.result??{winner,reason}};
    s.version++;s.pending?.cancel();s.pending=null;cancelHints(s);settle(s);update(s);
  }
  function charge(s){
    if(s.status==='active'&&s.minutes&&s.board.phase==='play'){
      const time=now();s.clocks[s.board.turn]=Math.max(0,s.clocks[s.board.turn]-(time-s.turnAt));s.turnAt=time;
    }
  }
  function checkClock(s){
    if(s.status!=='active')return false;
    if(s.minutes&&s.board.phase==='play'&&s.clocks[s.board.turn]<=now()-s.turnAt){
      finishLoss(s,s.board.turn,'timeout');return false;
    }
    return true;
  }
  function finishLoss(s,loser,reason){
    if(s.game!=='chess'){finish(s,timeoutBoardWinner(s.board,loser),reason);return;}
    charge(s);s.status='adjudicating';s.version++;
    s.pending?.cancel();cancelHints(s);
    const request=requestChessAdjudication(s.board,loser);s.pending=request;update(s);
    request.promise.then(result=>{
      if(s.pending!==request||s.status!=='adjudicating')return;
      s.pending=null;const winner=result?.winner;
      finish(s,winner??null,winner===undefined?'adjudication-required':reason);
    });
  }
  function occupy(s,p,index){
    membership.set(p.id,{session:s,seat:index});seat(p.id,s.tableId,index);
  }
  function start(s,prepared){
    s.matchId=randomUUID();s.board=prepared?.board??initialBoard(s.game);s.version++;s.status='active';s.startedAt=s.turnAt=now();s.endedAt=null;
    s.aiInfo=s.mode==='ai'?(prepared?.aiInfo??describeBoardAi(s.game,s.level)):null;
    s.drawOffer=null;s.clocks=[s.minutes*60000,s.minutes*60000];s.hints.clear();s.hintResults.clear();s.ready.clear();update(s);schedule(s);
  }
  function schedule(s){
    if(s.status!=='active'||s.mode!=='ai'||s.pending)return;
    if(s.board.phase==='scoring'){
      if(s.board.confirmed.includes(1))return;
      if(!kataGoAvailable()){s.board=scoreBoard(s.board,1,{confirm:true});s.version++;update(s);return;}
      const request=ai(s.board,3,Infinity,'dead'),version=s.version;s.pending=request;
      request.promise.then(dead=>{
        if(s.pending!==request)return;s.pending=null;
        if(s.version!==version||s.status!=='active'||s.board.phase!=='scoring')return;
        if(!Array.isArray(dead))return finish(s,0,'engine-error');
        s.board={...s.board,dead:dead.filter(i=>s.board.board[i]!==null),confirmed:[]};
        s.board=scoreBoard(s.board,1,{confirm:true});s.version++;update(s);
      });
      return;
    }
    if(s.board.turn!==1)return;
    const version=s.version,request=ai(s.board,s.level,s.minutes?s.clocks[1]-(now()-s.turnAt):Infinity);
    if(request.diagnostic){
      const old=s.aiInfo;
      s.aiInfo=request.diagnostic;
      if(old?.engine!==s.aiInfo.engine||old?.model!==s.aiInfo.model||old?.fallback!==s.aiInfo.fallback){
        console.info('[board-ai]',s.game,s.level,s.aiInfo.engine,s.aiInfo.model??'',s.aiInfo.fallback??'');update(s);
      }
    }
    s.pending=request;
    request.promise.then(move=>{
      if(s.pending!==request)return;s.pending=null;
      if(s.version!==version||!checkClock(s))return;
      if(move&&commit(s,move))return;
      // Engine failure leaves the board intact and allows a bounded retry.
      s.aiFailures++;
      if(s.aiFailures>=3)finish(s,0,'engine-error');else setTimeout(()=>schedule(s),250).unref?.();
    });
  }
  function commit(s,move){
    if(!checkClock(s))return false;
    const next=applyBoardMove(s.board,move);if(!next)return false;
    charge(s);if(s.drawOffer!==s.board.turn)s.drawOffer=null;cancelHints(s);s.board=next;s.version++;s.turnAt=now();s.aiFailures=0;
    if(next.result)finish(s,next.result.winner,next.result.reason);else{update(s);schedule(s);}
    return true;
  }
  function create(p,tableId,config){
    const table=tables.get(tableId);
    if(!p||!table||table.session||current(p.id))return failure('TABLE_BUSY');
    const {game,mode,level=0,minutes=0}=config??{};
    if(!Object.hasOwn(BOARD_GAME_NAMES,game)||!['human','ai'].includes(mode)||!Number.isInteger(level)||level<0||level>3||!Number.isInteger(minutes)||minutes<0||minutes>180)return failure('INVALID_CONFIG');
    if(game==='go'&&mode==='ai'&&level===3&&!kataGoAvailable())return failure('KATAGO_REQUIRED');
    if(game==='gomoku'&&mode==='ai'&&level===3&&!rapfiAvailable())return failure('RAPFI_REQUIRED');
    let prepared;
    try{prepared={board:initialBoard(game),aiInfo:mode==='ai'?describeBoardAi(game,level):null};}
    catch{return failure('MATCH_INIT_FAILED');}
    const s={id:randomUUID(),tableId,game,mode,level,minutes,status:'waiting',players:[p],watchers:[],board:prepared.board,
      version:0,clocks:[minutes*60000,minutes*60000],startedAt:null,endedAt:null,turnAt:null,expiresAt:now()+120000,
      hints:new Set(),hintResults:new Map(),hintPending:new Map(),ready:new Set(),offline:new Map(),pending:null,aiFailures:0};
    table.session=s;occupy(s,p,0);
    if(mode==='ai'){s.players.push({id:null,name:'Trưởng lão'});start(s,prepared);}
    else{invite(s,p);update(s);}
    return {ok:true};
  }
  function createAuto(p,config,requestId){
    if(!p?.id||typeof requestId!=='string'||requestId.length<1||requestId.length>80)return failure('INVALID_CONFIG');
    if(confirmedRequests.get(p.id)?.has(requestId))return failure('DUPLICATE_CONFIRMATION');
    if(current(p.id))return failure('TABLE_BUSY');
    const table=[...tables.values()].find(t=>!t.session);
    if(!table)return failure('ALL_TABLES_OCCUPIED');
    const result=create(p,table.id,config);
    if(result.ok){
      const requests=confirmedRequests.get(p.id)??new Set();requests.add(requestId);confirmedRequests.set(p.id,requests);
      return {...result,tableId:table.id,sessionId:table.session.id};
    }
    return result;
  }
  function reserve(id,sessionId){
    const s=[...tables.values()].find(t=>t.session?.id===sessionId)?.session;
    if(!id||current(id)||!s||s.status!=='waiting'||s.expiresAt<=now()||s.offline.has(s.players[0].id))return failure('INVITATION_EXPIRED');
    if(s.reservation&&s.reservation.until>now()&&s.reservation.id!==id)return failure('TABLE_BUSY');
    s.reservation={id,until:Math.min(now()+30000,s.expiresAt)};return {ok:true};
  }
  function accept(p,sessionId){
    const s=[...tables.values()].find(t=>t.session?.id===sessionId)?.session;
    if(!p||current(p.id)||!s||s.status!=='waiting'||s.expiresAt<=now()||s.offline.has(s.players[0].id))return failure('INVITATION_EXPIRED');
    if(s.reservation&&s.reservation.until>now()&&s.reservation.id!==p.id)return failure('TABLE_BUSY');s.reservation=null;s.players.push(p);occupy(s,p,1);start(s);return {ok:true};
  }
  function watch(p,tableId){
    const s=tables.get(tableId)?.session;
    if(!p||current(p.id)||!s||s.status==='waiting')return failure('TABLE_UNAVAILABLE');
    const index=[2,3].find(i=>!s.watchers.some(w=>w.index===i));
    if(index===undefined)return failure('SPECTATORS_FULL');
    s.watchers.push({...p,index});occupy(s,p,index);update(s);return {ok:true};
  }
  function release(s){
    s.pending?.cancel();s.pending=null;
    for(const req of s.hintPending.values())req.cancel();
    for(const p of [...s.players,...s.watchers])if(p.id&&membership.get(p.id)?.session===s){membership.delete(p.id);unseat(p.id,s.tableId);}
    tables.get(s.tableId).session=null;update(s);
  }
  function leave(id){
    const m=current(id);if(!m)return;
    const s=m.session;
    if(m.seat>=2){s.watchers=s.watchers.filter(p=>p.id!==id);membership.delete(id);unseat(id,s.tableId);update(s);return;}
    if(s.status==='active')finishLoss(s,m.seat,'left');
    membership.delete(id);unseat(id,s.tableId);s.offline.delete(id);
    if(s.status==='waiting'||(s.status==='ended'&&!s.players.some(p=>p.id&&membership.get(p.id)?.session===s)))release(s);else update(s);
  }
  async function action(id,data){
    const m=current(id),s=m?.session;
    if(!s||data.sessionId!==s.id)return failure('STALE_SESSION');
    if(data.action==='leave'){leave(id);return {ok:true};}
    if(m.seat>=2)return failure('SPECTATOR');
    if(data.action==='rematch'&&s.status==='ended'){
      if(s.mode==='human'&&!s.players.every(p=>p.id&&membership.get(p.id)?.session===s))return failure('OPPONENT_LEFT');
      s.ready.add(id);if(s.mode==='ai'||s.ready.size===2)start(s);else update(s);return {ok:true};
    }
    if(!checkClock(s))return failure('MATCH_NOT_ACTIVE');
    if(data.version!==s.version)return failure('STALE_POSITION');
    if(data.action==='draw'&&s.mode==='human'){
      if(s.game==='chess'&&s.board.moves.length<2)return failure('DRAW_TOO_EARLY');
      if(s.drawOffer===1-m.seat)finish(s,null,'draw');else{s.drawOffer=m.seat;update(s);}return {ok:true};
    }
    if(data.action==='resign'){finishLoss(s,m.seat,'resigned');return {ok:true};}
    if(data.action==='claim'&&s.game==='chess'&&s.board.turn===m.seat){
      const claim=chessDrawClaim(s.board,data.move);
      if(!claim.legal)return failure('ILLEGAL_MOVE');
      if(claim.valid){finish(s,null,'draw-claim');return {ok:true};}
      charge(s);if(s.minutes)s.clocks[1-m.seat]+=120000;s.drawOffer=m.seat;
      if(data.move)commit(s,data.move);else update(s);
      return {ok:false,error:'INVALID_DRAW_CLAIM'};
    }
    if(data.action==='score'){
      if(s.mode==='ai'&&Number.isInteger(data.dead))return failure('USE_RESUME_TO_DISPUTE');
      if(s.mode==='ai'&&data.confirm&&s.pending)return failure('SCORING_PENDING');
      if(data.resume&&s.pending){s.pending.cancel();s.pending=null;}
      const next=scoreBoard(s.board,m.seat,data);if(!next)return failure('INVALID_SCORE');
      s.board=next;s.version++;s.turnAt=now();if(next.result)finish(s,next.result.winner,next.result.reason);else{update(s);schedule(s);}return {ok:true};
    }
    if(s.board.turn!==m.seat)return failure('NOT_YOUR_TURN');
    if(data.action==='move')return commit(s,data.move)?{ok:true}:failure('ILLEGAL_MOVE');
    if(data.action==='hint'){
      if(s.mode!=='human'||s.hints.has(id)||s.hintPending.has(id))return failure('HINT_UNAVAILABLE');
      const version=s.version,request=ai(s.board,3,s.minutes?s.clocks[m.seat]-(now()-s.turnAt):Infinity);s.hintPending.set(id,request);
      const move=await request.promise;s.hintPending.delete(id);
      if(!move||s.version!==version||current(id)!==m||s.offline.has(id)||!checkClock(s)||!applyBoardMove(s.board,move))return failure('HINT_EXPIRED');
      s.hints.add(id);s.hintResults.set(id,{move,version});return {ok:true,move,version};
    }
    return failure('UNKNOWN_ACTION');
  }
  function disconnect(id){const m=current(id);if(m){m.session.hintPending.get(id)?.cancel();m.session.offline.set(id,now()+60000);}}
  function reconnect(id){const m=current(id);if(m){m.session.offline.delete(id);seat(id,m.session.tableId,m.seat);update(m.session);}}
  function tick(){
  for(const {session:s} of tables.values())if(s){
    if(s.status==='waiting'&&s.expiresAt<=now()){
      release(s);
      continue;
    }

    for(const [id,until] of s.offline){
      if(until<=now()){
        s.offline.delete(id);
        leave(id);
      }
    }

    if(tables.get(s.tableId)?.session!==s)continue;

    checkClock(s);

    if(s.status==='ended'&&!s.players.some(p=>p.id&&membership.get(p.id)?.session===s)){
      release(s);
      continue;
    }
  }
}
  return {create,createAuto,reserve,accept,watch,action,leave,disconnect,reconnect,tick,view,current,summaries};
}

