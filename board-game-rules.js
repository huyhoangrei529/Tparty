import {Chess} from 'chess.js';
import {chessMatePossible} from './board-game-chess-adjudicator.js';
const files='abcdefgh';
const square=i=>files[i%8]+(8-Math.floor(i/8));
const index=s=>files.indexOf(s[0])+8*(8-Number(s[1]));
const other=s=>1-s;
const dirs=[[1,0],[-1,0],[0,1],[0,-1]];
const inside=(x,y,w,h)=>x>=0&&x<w&&y>=0&&y<h;
const around=(i,w,h)=>dirs.map(([dx,dy])=>[i%w+dx,Math.floor(i/w)+dy]).filter(([x,y])=>inside(x,y,w,h)).map(([x,y])=>y*w+x);
const signature=b=>b.map(v=>v??'.').join(',');
const finish=(state,winner,reason,extra={})=>({...state,result:{winner,reason,...extra}});
export function initialBoard(game){
  if(game==='chess')return chessState(new Chess(),[],null);
  const width=game==='xiangqi'?9:game==='gomoku'?15:19,height=game==='xiangqi'?10:width;
  const board=Array(width*height).fill(null);
  if(game==='xiangqi'){
    const row=['r','h','e','a','k','a','e','h','r'];
    for(let x=0;x<9;x++){board[x]='1'+row[x];board[81+x]='0'+row[x];}
    for(const x of [1,7]){board[18+x]='1c';board[63+x]='0c';}
    for(const x of [0,2,4,6,8]){board[27+x]='1s';board[54+x]='0s';}
  }
  return {game,width,height,board,turn:0,history:[game==='xiangqi'?signature(board)+':0':signature(board)],last:null,result:null,passes:0,captures:[0,0],checks:[],pieceIds:game==='xiangqi'?board.map((p,i)=>p?i:null):undefined,trail:[],phase:'play'};
}
function chessState(chess,moves,last,startFen=new Chess().fen()){
  const state={game:'chess',width:8,height:8,board:chess.board().flat().map(p=>p?(p.color==='w'?'0':'1')+p.type:null),
    turn:chess.turn()==='w'?0:1,moves,startFen,fen:chess.fen(),last,result:null,check:chess.isCheck(),phase:'play'};
  if(chess.isCheckmate())return finish(state,other(state.turn),'checkmate');
  if(chess.isStalemate()||chess.isInsufficientMaterial())return finish(state,null,'draw');
  if(chessMatePossible(state.fen,0)===false&&chessMatePossible(state.fen,1)===false)return finish(state,null,'dead-position');
  const positions=new Chess(startFen);let occurrences=positions.fen().split(' ').slice(0,4).join(' ')===state.fen.split(' ').slice(0,4).join(' ')?1:0;
  for(const m of moves){positions.move(m);if(positions.fen().split(' ').slice(0,4).join(' ')===state.fen.split(' ').slice(0,4).join(' '))occurrences++;}
  state.repetitionCount=occurrences;
  if(occurrences>=5||Number(state.fen.split(' ')[4])>=150)return finish(state,null,'automatic-draw');
  state.claimDraw=occurrences>=3||chess.isDrawByFiftyMoves();
  return state;
}
export function chessBoardFromFen(fen){return chessState(new Chess(fen),[],null,new Chess(fen).fen());}
function chessFrom(state){const chess=new Chess(state.startFen??new Chess().fen());for(const m of state.moves)chess.move(m);return chess;}
function xiangqiPseudo(board,from,to){
  const p=board[from];if(!p||from===to||board[to]?.[0]===p[0])return false;
  const side=Number(p[0]),x=from%9,y=Math.floor(from/9),u=to%9,v=Math.floor(to/9),dx=u-x,dy=v-y,ax=Math.abs(dx),ay=Math.abs(dy);
  const palace=u>=3&&u<=5&&(side?v<=2:v>=7),forward=side?1:-1;
  let between=0;
  if(!dx||!dy){const sx=Math.sign(dx),sy=Math.sign(dy);for(let a=x+sx,b=y+sy;a!==u||b!==v;a+=sx,b+=sy)if(board[b*9+a])between++;}
  switch(p[1]){
    case 'k':return palace&&ax+ay===1||!dx&&board[to]?.[1]==='k'&&between===0;
    case 'a':return palace&&ax===1&&ay===1;
    case 'e':return ax===2&&ay===2&&(side?v<=4:v>=5)&&!board[(y+dy/2)*9+x+dx/2];
    case 'h':return ax===2&&ay===1&&!board[y*9+x+Math.sign(dx)]||ax===1&&ay===2&&!board[(y+Math.sign(dy))*9+x];
    case 'r':return (!dx||!dy)&&between===0;
    case 'c':return (!dx||!dy)&&between===(board[to]?1:0);
    case 's':return !dx&&dy===forward||!dy&&ax===1&&(side?y>=5:y<=4);
    default:return false;
  }
}
function inCheck(board,side){const king=board.indexOf(side+'k');return king<0||board.some((p,i)=>p?.[0]===String(other(side))&&xiangqiPseudo(board,i,king));}
function xiangqiLegal(state,from,to){
  if(state.board[from]?.[0]!==String(state.turn)||state.board[to]?.[1]==='k'||!xiangqiPseudo(state.board,from,to))return false;
  const board=state.board.slice();board[to]=board[from];board[from]=null;return !inCheck(board,state.turn);
}
function xiangqiThreats(board,ids,side){
  const threats=[];
  for(let from=0;from<90;from++){
    const attacker=board[from];
    if(attacker?.[0]!==String(side)||['k','s'].includes(attacker[1]))continue;
    for(let to=0;to<90;to++){
      const target=board[to];
      if(!target||target[0]===String(side)||target[1]==='k')continue;
      if(target[1]==='s'&&(target[0]==='0'?Math.floor(to/9)>=5:Math.floor(to/9)<=4))continue;
      if(!xiangqiLegal({board,turn:side},from,to))continue;
      // A reciprocal capture of identical material is an exchange, unless pinned or blocked.
      if(attacker[1]===target[1]&&xiangqiLegal({board,turn:other(side)},to,from))continue;
      const valuableTarget=target[1]==='r'&&['h','c'].includes(attacker[1]);
      if(!valuableTarget){
        const captured=board.slice();captured[to]=attacker;captured[from]=null;
        const rooted=board.some((piece,i)=>{
          if(i===to||piece?.[0]!==target[0])return false;
          // Establish geometric protection on the original occupancy; the capture must
          // also leave the defender legally able to recapture.
          const original=board.slice();original[to]=attacker;
          return xiangqiPseudo(original,i,to)&&xiangqiLegal({board:captured,turn:other(side)},i,to);
        });
        if(rooted)continue;
      }
      threats.push({attacker:ids[from],target:ids[to]});
    }
  }
  return threats;
}
function xiangqiCycleViolation(cycle,side){
  let allChecks=true,allChases=true,common=null;
  for(let i=0;i<cycle.length;i++){
    const entry=cycle[i];if(entry.side!==side)continue;
    if(entry.check){allChases=false;continue;}
    allChecks=false;
    const response=cycle[(i+1)%cycle.length].move;
    const board=entry.board.slice(),ids=entry.ids.slice();
    board[response.to]=board[response.from];board[response.from]=null;
    ids[response.to]=ids[response.from];ids[response.from]=null;
    const threats=xiangqiThreats(entry.board,entry.ids,side);
    const remaining=xiangqiThreats(board,ids,side);
    // Only a threat actually removed by the opponent's response constitutes a chase.
    const chased=new Set(threats.filter(t=>!remaining.some(r=>r.attacker===t.attacker&&r.target===t.target)).map(t=>t.target));
    common=common===null?chased:new Set([...common].filter(id=>chased.has(id)));
    if(!common.size)allChases=false;
  }
  return allChecks?2:allChases&&common?.size?1:0;
}
function xiangqiAssessment(cycle){
  if(!cycle.length||cycle.some(m=>!m.board||!m.ids||!m.move))return null;
  const violations=[xiangqiCycleViolation(cycle,0),xiangqiCycleViolation(cycle,1)];
  return {responsible:violations[0]===violations[1]?null:violations[0]>violations[1]?0:1,violations};
}
export function xiangqiCycleAssessment(state){
  const history=state.history,latest=history.length-1;
  const indexes=history.reduce((a,k,i)=>k===history[latest]?[...a,i]:a,[]);
  if(indexes.length>=2)return xiangqiAssessment(state.checks.slice(indexes[0],latest));
  // Non-identical cycles can continue a chase through three or more points.
  // Report the recent completed cycle for analysis, with a separate warning
  // threshold before adjudicating a live match.
  if(latest>=12){
    const prior=history.lastIndexOf(history[latest-1],latest-2);
    if(prior>=0&&latest-1-prior>=12){
      const cycle=state.checks.slice(prior,latest-1);
      return xiangqiAssessment(cycle);
    }
  }
  return null;
}
function xiangqiRepetition(state){
  const history=state.history,latest=history.length-1,key=history[latest];
  const repeated=history.reduce((a,k,i)=>k===key?[...a,i]:a,[]);
  if(repeated.length>=3){
    const assessment=xiangqiAssessment(state.checks.slice(repeated.at(-Math.min(4,repeated.length)),latest));
    return assessment?{...assessment,final:repeated.length>=4}:null;
  }
  // Article 17.3.G.IV: a long chase through distinct intersections may
  // require a warning even where the complete board does not repeat.
  if(latest>=18&&new Set(history.slice(latest-18)).size<19){
    const assessment=xiangqiAssessment(state.checks.slice(latest-18));
    if(assessment?.responsible!==null&&assessment?.responsible!==undefined){
      return {...assessment,final:false,at:latest,extended:true};
    }
  }
  return null;
}
function group(board,start,w,h){
  const color=board[start],stones=new Set([start]),liberties=new Set(),queue=[start];
  for(const i of queue)for(const n of around(i,w,h)){
    if(board[n]===null)liberties.add(n);
    else if(board[n]===color&&!stones.has(n)){stones.add(n);queue.push(n);}
  }
  return {stones,liberties};
}
function goPlace(state,to){
  if(state.board[to]!==null)return null;
  const b=state.board.slice(),side=String(state.turn);b[to]=side;let captured=0;
  for(const n of around(to,19,19))if(b[n]===String(other(state.turn))){
    const g=group(b,n,19,19);if(!g.liberties.size){for(const i of g.stones)b[i]=null;captured+=g.stones.size;}
  }
  if(!group(b,to,19,19).liberties.size||state.history.includes(signature(b)))return null;
  return {board:b,captured};
}
export function goArea(state,dead=[]){
  const board=state.board.slice();for(const i of dead)board[i]=null;
  const score=[0,7.5],seen=new Set(),territory=Array(board.length).fill(null);
  for(let i=0;i<board.length;i++){
    if(board[i]!==null){score[Number(board[i])]++;continue;}
    if(seen.has(i))continue;
    const queue=[i],border=new Set();seen.add(i);
    for(const p of queue)for(const n of around(p,19,19)){
      if(board[n]!==null)border.add(board[n]);
      else if(!seen.has(n)){seen.add(n);queue.push(n);}
    }
    if(border.size===1){const owner=Number([...border][0]);score[owner]+=queue.length;for(const p of queue)territory[p]=owner;}
  }
  return {score,territory};
}
export function goScore(state,dead=[]){return goArea(state,dead).score;}
export function legalBoardMoves(state,from=null){
  if(state.result||state.phase!=='play')return [];
  if(state.game==='chess')return new Chess(state.fen).moves({verbose:true}).filter(m=>from===null||index(m.from)===from).map(m=>({from:index(m.from),to:index(m.to),...(m.promotion?{promotion:m.promotion}:{})}));
  if(state.game==='xiangqi'){
    const moves=[];
    for(let i=0;i<90;i++)if((from===null||from===i)&&state.board[i]?.[0]===String(state.turn))for(let j=0;j<90;j++)if(xiangqiLegal(state,i,j))moves.push({from:i,to:j});
    return moves;
  }
  const moves=[];for(let i=0;i<state.board.length;i++)if(state.board[i]===null&&(state.game!=='go'||goPlace(state,i)))moves.push({to:i});
  if(state.game==='go')moves.push({pass:true});
  return moves;
}
function gomokuLine(board,to){
  const color=board[to],x=to%15,y=Math.floor(to/15);
  for(const [dx,dy] of [[1,0],[0,1],[1,1],[1,-1]]){
    const line=[to];
    for(const direction of [-1,1])for(let n=1;;n++){
      const u=x+n*dx*direction,v=y+n*dy*direction;if(!inside(u,v,15,15)||board[v*15+u]!==color)break;
      line.push(v*15+u);
    }
    if(line.length>=5)return line;
  }
  return null;
}
export function applyBoardMove(state,move){
  if(state.result||state.phase!=='play'||!move||typeof move!=='object')return null;
  if(state.game==='go'&&move.pass===true)return {...state,turn:other(state.turn),passes:state.passes+1,last:{pass:true},trail:[...state.trail,{side:state.turn,pass:true}],phase:state.passes===1?'scoring':'play',dead:[],confirmed:[]};
  const {from,to,promotion}=move;
  if(!Number.isInteger(to)||to<0||to>=state.board.length)return null;
  if(state.game==='chess'){
    if(!Number.isInteger(from)||from<0||from>=64)return null;
    const chess=chessFrom(state),m={from:square(from),to:square(to),...(promotion?{promotion}:{})};
    try{chess.move(m);}catch{return null;}
    return chessState(chess,[...state.moves,m],{from,to,promotion},state.startFen);
  }
  if(state.game==='xiangqi'){
    if(!Number.isInteger(from)||from<0||from>=90||!xiangqiLegal(state,from,to))return null;
    const board=state.board.slice();board[to]=board[from];board[from]=null;
    const pieceIds=(state.pieceIds??state.board.map((p,i)=>p?i:null)).slice();pieceIds[to]=pieceIds[from];pieceIds[from]=null;
    const turn=other(state.turn),check=inCheck(board,turn),key=signature(board)+':'+turn;
    const irreversible=Boolean(state.board[to])||(state.board[from][1]==='s'&&Math.floor(from/9)!==Math.floor(to/9));
    const captured=Boolean(state.board[to]),entry={side:state.turn,check,board,ids:pieceIds,move:{from,to}};
    const history=irreversible?[key]:[...state.history,key],checks=irreversible?[]:[...state.checks,entry];
    const naturalChecks=captured?[0,0]:[...(state.naturalChecks??[0,0])];
    const count=(state.naturalCount??0);
    const naturalCount=captured?0:count+(!check||naturalChecks[state.turn]<10?1:0);
    if(check&&!captured)naturalChecks[state.turn]++;
    const next={...state,board,turn,last:{from,to},history,checks,pieceIds,check,naturalChecks,naturalCount,
      trail:[...state.trail,{from,to,side:state.turn}],previousRepetitionWarning:irreversible?null:state.repetitionWarning,repetitionWarning:null};
    if(!legalBoardMoves(next).length)return finish(next,state.turn,check?'checkmate':'stalemate-loss');
    const repetition=xiangqiRepetition(next);
    if(repetition?.final)return finish(next,repetition.responsible===null?null:other(repetition.responsible),'repetition',{violations:repetition.violations});
    if(repetition)next.repetitionWarning={responsible:repetition.responsible,violations:repetition.violations,at:repetition.at,extended:repetition.extended};
    if(naturalCount>=100)return finish(next,null,'natural-draw');
    if(!board.some(p=>p&&['r','h','c','s'].includes(p[1])))return finish(next,null,'dead-position');
    return next;
  }
  if(state.board[to]!==null)return null;
  if(state.game==='gomoku'){
    const board=state.board.slice();board[to]=String(state.turn);
    const next={...state,board,turn:other(state.turn),last:{to},trail:[...state.trail,{side:state.turn,to}]};
    const line=gomokuLine(board,to);
    return line?finish(next,state.turn,'five',{line}):board.every(p=>p!==null)?finish(next,null,'draw'):next;
  }
  const placed=goPlace(state,to);if(!placed)return null;
  const captures=state.captures.slice();captures[state.turn]+=placed.captured;
  return {...state,board:placed.board,turn:other(state.turn),captures,passes:0,history:[...state.history,signature(placed.board)],trail:[...state.trail,{side:state.turn,to}],last:{to}};
}
export function scoreBoard(state,side,action){
  if(state.game!=='go'||state.phase!=='scoring'||state.result)return null;
  if(action.resume)return {...state,phase:'play',passes:0,dead:[],confirmed:[]};
  if(Number.isInteger(action.dead)&&state.board[action.dead]!=null){
    const stones=group(state.board,action.dead,19,19).stones,dead=new Set(state.dead);
    const remove=dead.has(action.dead);for(const i of stones)remove?dead.delete(i):dead.add(i);
    return {...state,dead:[...dead],confirmed:[]};
  }
  if(action.confirm){
    const confirmed=[...new Set([...state.confirmed,side])];
    const next={...state,confirmed};
    if(confirmed.length<2)return next;
    const score=goScore(state,state.dead);return finish(next,score[0]===score[1]?null:score[0]>score[1]?0:1,'score',{score});
  }
  return null;
}

export function timeoutBoardWinner(state,loser){
  const winner=1-loser;
  if(state.game!=='chess')return winner;
  const pieces=state.board.filter(p=>p?.[0]===String(winner));
  const otherPieces=state.board.filter(p=>p?.[0]===String(loser));
  if(pieces.length===1)return null;
  if(otherPieces.length===1&&pieces.length===2&&['n','b'].includes(pieces.find(p=>p[1]!=='k')?.[1]))return null;
  const nonKings=state.board.flatMap((p,i)=>p&&p[1]!=='k'?[{p,color:(i%8+Math.floor(i/8))%2}]:[]);
  if(nonKings.every(p=>p.p[1]==='b')&&new Set(nonKings.map(p=>p.color)).size<=1)return null;
  const possible=chessMatePossible(state.fen,winner,true);
  return possible===false?null:possible===true?winner:undefined;
}

export function chessDrawClaim(state,move){
  if(state.game!=='chess'||state.result)return {valid:false,legal:false};
  if(move==null)return {valid:state.claimDraw,legal:true};
  const next=applyBoardMove(state,move);
  if(!next)return {valid:false,legal:false};
  return {valid:next.repetitionCount>=3||Number(next.fen.split(' ')[4])>=100,legal:true};
}


export function xiangqiBoardFromFen(fen){
  const [placement,side='w']=fen.trim().split(/\s+/);
  const rows=placement.split('/');
  if(rows.length!==10)throw new Error('Invalid Xiangqi FEN');
  const symbols={r:'r',h:'h',n:'h',e:'e',b:'e',a:'a',k:'k',c:'c',p:'s'};
  const board=rows.flatMap(row=>{
    const cells=[];
    for(const ch of row){
      if(/^[1-9]$/.test(ch)){cells.push(...Array(Number(ch)).fill(null));continue;}
      if(!symbols[ch.toLowerCase()])throw new Error('Invalid Xiangqi piece');
      cells.push((ch===ch.toUpperCase()?'0':'1')+symbols[ch.toLowerCase()]);
    }
    if(cells.length!==9)throw new Error('Invalid Xiangqi row');
    return cells;
  });
  const turn=side==='b'?1:0,state=initialBoard('xiangqi');
  return {...state,board,turn,history:[signature(board)+':'+turn],pieceIds:board.map((p,i)=>p?i:null),startFen:fen};
}

