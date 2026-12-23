import {monitorEventLoopDelay,performance} from 'node:perf_hooks';
import {createBoardGames} from '../board-game-system.js';

const games=createBoardGames();
const configurations=process.env.BOARD_CONCURRENCY_GO==='1'
  ?[0,1,2,3,0,1].map((level,i)=>['go',{to:[60,66,72,288,300,319][i]},level])
  :[['chess',{from:52,to:36}],['xiangqi',{from:64,to:67}],['gomoku',{to:112}],['go',{to:60}],['go',{to:66}],['chess',{from:51,to:35}]];
const delay=monitorEventLoopDelay({resolution:20});delay.enable();
const cpu=process.cpuUsage(),start=performance.now(),baseline=process.memoryUsage().rss;
let peakRss=baseline;
const monitor=setInterval(()=>{peakRss=Math.max(peakRss,process.memoryUsage().rss);games.tick();},100);
const results=[];
try{
  for(const [i,[game,move,level=3]] of configurations.entries()){
    const id='benchmark-'+i;
    if(!games.create({id,name:id},i+1,{game,mode:'ai',level,minutes:3}).ok)throw new Error('Could not create '+game);
    const match=games.view(id).match;
    if(!(await games.action(id,{sessionId:match.sessionId,version:match.version,action:'move',move})).ok)throw new Error('Could not move '+game);
    results.push({id,game,level,model:match.aiInfo?.model,response:null});
  }
  while(results.some(r=>r.response===null)&&performance.now()-start<60000){
    await new Promise(resolve=>setTimeout(resolve,50));
    for(const row of results){
      if(row.response!==null)continue;
      const match=games.view(row.id).match;
      if(match.version>=3){row.response=Math.round(performance.now()-start);row.status=match.status;row.turn=match.board.turn;row.result=match.board.result;row.clocks=match.clocks;}
    }
  }
  const elapsed=performance.now()-start;
  console.log(JSON.stringify({results,elapsedMs:Math.round(elapsed),parentRssBaselineMiB:Math.round(baseline/1048576),parentRssPeakMiB:Math.round(peakRss/1048576),parentCpuMs:Math.round((process.cpuUsage(cpu).user+process.cpuUsage(cpu).system)/1000),eventLoopP95Ms:Number((delay.percentile(95)/1e6).toFixed(2)),eventLoopMaxMs:Number((delay.max/1e6).toFixed(2))}));
  if(results.some(r=>r.response===null||r.status!=='active'||r.turn!==0))process.exitCode=1;
}finally{
  clearInterval(monitor);delay.disable();
  for(const row of results)games.leave(row.id);
  console.log(JSON.stringify({tablesReleased:games.summaries().every(t=>t.status==='empty')}));
}
