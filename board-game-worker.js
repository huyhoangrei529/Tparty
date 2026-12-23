import {parentPort,workerData} from 'node:worker_threads';
import {legalBoardMoves,applyBoardMove,goScore} from './board-game-rules.js';
import {boardAiProfiles,boardAiRandom} from './board-game-ai-profiles.js';
const {state,level,budget}=workerData;
const profile=boardAiProfiles[state.game][level],random=boardAiRandom(state,level);
const deadline=Date.now()+budget;
const root=state.turn;
const weights={p:100,n:320,b:330,r:500,q:900,k:10000,h:300,e:120,a:120,c:450,s:100};
const stop=()=>Date.now()>=deadline;
function evaluate(s){
  if(s.result)return s.result.winner===null?0:s.result.winner===root?1e7:-1e7;
  if(s.game==='go'){const score=goScore(s);return (score[root]-score[1-root])*10;}
  if(s.game==='gomoku'){
    let value=0;
    for(let i=0;i<225;i++)if(s.board[i]!==null){
      const x=i%15,y=Math.floor(i/15),color=s.board[i],sign=Number(color)===root?1:-profile.defense;
      value+=sign*(15-Math.abs(x-7)-Math.abs(y-7))*.35;
      for(const [dx,dy] of [[1,0],[0,1],[1,1],[1,-1]]){
        const px=x-dx,py=y-dy;
        if(px>=0&&py>=0&&px<15&&py<15&&s.board[py*15+px]===color)continue;
        let n=1,open=px>=0&&py>=0&&px<15&&py<15&&s.board[py*15+px]===null?1:0;
        while(x+dx*n>=0&&x+dx*n<15&&y+dy*n>=0&&y+dy*n<15&&s.board[(y+dy*n)*15+x+dx*n]===color)n++;
        const ex=x+dx*n,ey=y+dy*n;
        if(ex>=0&&ex<15&&ey>=0&&ey<15&&s.board[ey*15+ex]===null)open++;
        value+=sign*(open?Math.pow(profile.base,n)*(open===2?3:1):0);
        // Experienced play also notices broken lines with one gap and viable
        // future extensions. Easy reads continuous lines only; immediate wins
        // and blocks remain mandatory at every level.
        if(level>0&&open&&n<4)for(const direction of [-1,1]){
          let count=1,gaps=0;
          for(let step=1;step<=4;step++){
            const u=x+dx*step*direction,v=y+dy*step*direction;
            if(u<0||u>=15||v<0||v>=15)break;
            const piece=s.board[v*15+u];
            if(piece===color)count++;else if(piece===null&&gaps===0)gaps++;else break;
          }
          if(gaps===1&&count>=3)value+=sign*Math.pow(profile.base,count)*.55;
        }
      }
    }
    return value;
  }
  let value=0;
  for(let i=0;i<s.board.length;i++)if(s.board[i]){
    const p=s.board[i],sign=Number(p[0])===root?1:-1;
    const central=s.width-Math.abs(i%s.width-(s.width-1)/2);
    value+=sign*((weights[p[1]]??100)+central*3);
  }
  return value+(s.check?(s.turn===root?-35:35):0);
}
function gomokuWin(board,to,color){
  const x=to%15,y=Math.floor(to/15);
  for(const [dx,dy] of [[1,0],[0,1],[1,1],[1,-1]]){
    let count=1;
    for(const sign of [-1,1])for(let k=1;;k++){
      const u=x+dx*k*sign,v=y+dy*k*sign;
      if(u<0||u>=15||v<0||v>=15||board[v*15+u]!==color)break;
      count++;
    }
    if(count>=5)return true;
  }
  return false;
}
function candidates(s,limit){
  let moves=legalBoardMoves(s);
  if(s.game==='gomoku'&&s.board.some(p=>p!==null)){
    moves=moves.filter(m=>{
      const x=m.to%15,y=Math.floor(m.to/15);
      for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++)if(x+dx>=0&&x+dx<15&&y+dy>=0&&y+dy<15&&s.board[(y+dy)*15+x+dx]!==null)return true;
      return false;
    });
  }
  if(s.game==='gomoku'&&!s.board.some(p=>p!==null))moves=[{to:112}];
  if(s.game==='gomoku'){
    const winning=moves.filter(m=>gomokuWin(s.board,m.to,String(s.turn)));
    if(winning.length)moves=winning;else{const threats=moves.filter(m=>gomokuWin(s.board,m.to,String(1-s.turn)));if(threats.length)moves=threats;}
  }
  if(s.game==='go'&&!s.board.some(p=>p!==null))moves=[{to:60},{to:66},{to:288},{to:294},{to:180}];
  const ranked=[];
  for(const move of moves){
    if(stop()&&ranked.length)break;
    const next=applyBoardMove(s,move);if(next)ranked.push({move,next,value:evaluate(next)});
  }
  const sign=s.turn===root?1:-1;
  return ranked.sort((a,b)=>sign*(b.value-a.value)).slice(0,limit);
}
const cache=new Map();
function search(s,depth,alpha,beta,width){
  if(!depth||s.result||s.phase!=='play'||stop())return evaluate(s);
  const key=s.game==='gomoku'?s.turn+':'+depth+':'+s.board.map(p=>p??'.').join(''):null;
  if(key&&cache.has(key))return cache.get(key);
  const options=candidates(s,width);if(!options.length)return evaluate(s);
  const maximizing=s.turn===root;let best=maximizing?-Infinity:Infinity;
  for(const option of options){
    const score=search(option.next,depth-1,alpha,beta,width);
    if(maximizing){best=Math.max(best,score);alpha=Math.max(alpha,best);}else{best=Math.min(best,score);beta=Math.min(beta,best);}
    if(beta<=alpha||stop())return best;
  }
  if(key&&!stop()&&cache.size<30000)cache.set(key,best);return best;
}
const width=profile.width??18,depthLimit=profile.depth??5;
const choices=candidates(state,width);
let best=choices[0]?.move??null;
if(level===0&&choices.length>1&&random()<.3){
  // Small positional inaccuracies only; never trade away an immediate win.
  const strongest=choices[0],near=choices.slice(1).filter(c=>strongest.value-c.value<=Math.max(4,Math.abs(strongest.value)*.12)&&(!strongest.next.result||c.next.result?.winner===strongest.next.result.winner));
  if(near.length)best=near[Math.floor(random()*near.length)].move;
}
for(let depth=2;depth<=depthLimit&&!stop();depth++){
  let score=-Infinity,selected=best;
  for(const option of choices){
    const v=search(option.next,depth-1,-Infinity,Infinity,width);
    if(v>score){score=v;selected=option.move;}
    if(stop())break;
  }
  if(!stop())best=selected;
}
parentPort.postMessage(best);
