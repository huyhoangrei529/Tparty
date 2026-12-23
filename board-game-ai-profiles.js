import {existsSync} from 'node:fs';
import {basename,dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {freemem,totalmem} from 'node:os';

// The difficulty index is the existing public 0–3 protocol. Resource budgets
// and move-quality policies are independent so a shorter clock does not
// inadvertently change the opponent's difficulty.
export const boardAiProfiles={
  chess:[
    {budget:140,skill:0,hash:8,policy:'stockfish-skill'},
    {budget:450,skill:8,hash:8,policy:'stockfish-skill'},
    {budget:1400,skill:17,hash:16,policy:'stockfish-skill'},
    {budget:3200,skill:20,hash:32,policy:'objective'},
  ],
  xiangqi:[
    {budget:240,depth:4,multiPV:4,hash:8,loss:100,minLoss:20,preferBest:.45,policy:'bounded-evaluation'},
    {budget:520,depth:7,multiPV:3,hash:8,loss:45,minLoss:8,preferBest:.72,policy:'bounded-evaluation'},
    {budget:1500,multiPV:1,hash:16,policy:'objective'},
    {budget:3500,multiPV:1,hash:32,policy:'objective'},
  ],
  gomoku:[
    {budget:140,depth:1,width:7,base:7,defense:.88,policy:'line-pattern'},
    {budget:450,depth:3,width:10,base:9,defense:1.12,policy:'threat-search'},
    {budget:1450,depth:3,width:12,base:10,defense:1.2,hash:32,rapfiDepth:99,rapfiStrength:95,policy:'rapfi-skill'},
    {budget:3500,hash:64,rapfiDepth:200,rapfiStrength:100,policy:'objective'},
  ],
  go:[
    {budget:650,visits:16,maxScoreLoss:3.5,minScoreLoss:.8,maxWinLoss:.12,preferBest:.3,rootPolicyTemperature:1.5,rootFpuReductionMax:0,depth:1,width:5,policy:'bounded-score-policy'},
    {budget:1000,visits:32,maxScoreLoss:1.5,minScoreLoss:.2,maxWinLoss:.055,preferBest:.65,rootPolicyTemperature:1.15,rootFpuReductionMax:.08,depth:2,width:8,policy:'bounded-score-policy'},
    {budget:1600,visits:48,depth:3,width:12,policy:'objective'},
    {budget:5500,visits:200,policy:'objective'},
  ],
};

const local=(folder,name)=>fileURLToPath(new URL(`./.board-engines/${folder}/${name}`,import.meta.url));
const kataModelNames=new Map([
  [local('katago','easy-model.txt.gz'),'g170-b6c96-s34290432-d5157105'],
  [local('katago','medium-model.txt.gz'),'g170-b6c96-s80559872-d11739290'],
  [local('katago','hard-model.bin.gz'),'g170-b10c128-s197428736-d67404019'],
  [local('katago','model.txt.gz'),'kata1-b6c96-s175395328-d26788732'],
  [local('katago','strong-model.bin.gz'),'g170e-b10c128-s1141046784-d204142634'],
  [local('katago','strong-model.txt.gz'),'kata1-b10c128-s1141046784-d204142634'],
  [local('katago','elite-model.bin.gz'),'g170e-b15c192-s1305382144-d335919935'],
]);
export function resolveBoardEngines(env=process.env,platform=process.platform){
  // The existing opt-in is retained on deployment platforms. On a capable
  // Windows development workstation, allow auto selection of the full model;
  // do not infer the memory allocation of a Linux hosting service from RAM.
  const constrained=process.constrainedMemory?.()??0;
  const localFull=platform==='win32'&&totalmem()>=8*1024**3&&freemem()>=4*1024**3&&(!constrained||constrained>=4*1024**3);
  const pikafish=env.PIKAFISH_PATH||local('pikafish',platform==='win32'?'Pikafish-Windows-x86-64-universal.exe':'Pikafish-Linux-x86-64-universal');
  const strongBinary=local('katago','strong-model.bin.gz'),strongText=local('katago','strong-model.txt.gz'),eliteModel=local('katago','elite-model.bin.gz');
  const standardStrong=existsSync(strongBinary)||!existsSync(strongText)?strongBinary:strongText;
  return {
    kataGo:env.KATAGO_PATH||local('katago',platform==='win32'?'katago.exe':'katago'),
    kataModel:env.KATAGO_MODEL||local('katago','model.txt.gz'),
    kataEasyModel:env.KATAGO_EASY_MODEL||env.KATAGO_MODEL||local('katago','easy-model.txt.gz'),
    kataMediumModel:env.KATAGO_MEDIUM_MODEL||env.KATAGO_MODEL||local('katago','medium-model.txt.gz'),
    kataHardModel:env.KATAGO_HARD_MODEL||env.KATAGO_MODEL||local('katago','hard-model.bin.gz'),
    kataStrongModel:env.KATAGO_STRONG_MODEL||(localFull&&existsSync(eliteModel)?eliteModel:standardStrong),
    kataConfig:env.KATAGO_CONFIG||local('katago','board.cfg'),
    rapfi:env.RAPFI_PATH||local('rapfi',platform==='win32'?'pbrain-rapfi-windows-avx2.exe':'pbrain-rapfi-linux-clang-avx2'),
    fullChess:env.BOARD_CHESS_FULL_NNUE==='1'||(env.BOARD_CHESS_FULL_NNUE===undefined&&localFull),
    pikafish,
    pikaModel:env.PIKAFISH_NET||join(dirname(pikafish),'pikafish.nnue'),
    nativeXiangqi:env.BOARD_XIANGQI_NATIVE==='1'||(env.BOARD_XIANGQI_NATIVE===undefined&&localFull),
  };
}
export function kataGoAvailable(paths=resolveBoardEngines(),level=3,kind='move'){
  return [paths.kataGo,kataModelForLevel(paths,level,kind),paths.kataConfig].every(p=>p&&existsSync(p));
}
export function kataModelForLevel(paths,level,kind='move'){
  const strongest=kind==='dead'||level===3;
  const requested=[paths.kataEasyModel,paths.kataMediumModel,paths.kataHardModel,paths.kataStrongModel][strongest?3:level];
  if(requested&&existsSync(requested))return requested;
  if(strongest&&requested===local('katago','elite-model.bin.gz')){
    const standard=[local('katago','strong-model.bin.gz'),local('katago','strong-model.txt.gz')].find(path=>existsSync(path));
    if(standard)return standard;
  }
  if(strongest&&paths.kataHardModel&&existsSync(paths.kataHardModel))return paths.kataHardModel;
  return paths.kataModel;
}
export function rapfiAvailable(paths=resolveBoardEngines()){
  return existsSync(paths.rapfi)&&existsSync(join(dirname(paths.rapfi),'config.toml'));
}
export function pikafishAvailable(paths=resolveBoardEngines()){
  return paths.nativeXiangqi&&existsSync(paths.pikafish)&&existsSync(paths.pikaModel);
}
export function describeBoardAi(game,level,paths=resolveBoardEngines(),kind='move'){
  const profile=boardAiProfiles[game]?.[game==='go'&&kind==='dead'?3:level];
  if(!profile)return null;
  let engine,model=null,modelFile=null,fallback=null,available=true,policy=profile.policy;
  if(game==='chess'){
    engine='Stockfish 19';model=level===3&&paths.fullChess?'Full NNUE':'Lite NNUE';
    if(level===3&&!paths.fullChess)fallback='Full NNUE chưa bật trong môi trường này; dùng Lite NNUE để giới hạn bộ nhớ.';
  }else if(game==='xiangqi'){
    if(level===3&&pikafishAvailable(paths)){engine='Pikafish 2026-09-06 native';model=basename(paths.pikaModel);}
    else{engine='KuihuaFish';model='xiangqi-c07e94a5c7cb.nnue';if(level===3)fallback='Pikafish native chưa khả dụng hoặc chưa bật; dùng KuihuaFish NNUE.';}
  }else if(game==='go'){
    if(kataGoAvailable(paths,level,kind)){
      engine='KataGo';const modelPath=kataModelForLevel(paths,level,kind);
      modelFile=basename(modelPath);
      model=kataModelNames.get(modelPath)??modelFile;
      const requested=[paths.kataEasyModel,paths.kataMediumModel,paths.kataHardModel,paths.kataStrongModel][kind==='dead'?3:level];
      if(requested&&modelPath!==requested)fallback=level===3||kind==='dead'?'Thiếu mạng KataGo mạnh; dùng mạng dự phòng '+model+', sức Kiện tướng hoặc độ chính xác chấm điểm có thể giảm.':'Thiếu mạng KataGo riêng cho cấp này; dùng mạng cơ sở, sức chơi dự phòng chưa được hiệu chuẩn.';
      if(kind==='dead')policy='objective';
    }else{
      engine='Bộ tìm kiếm Go tích hợp';available=level!==3&&kind!=='dead';policy='area-search';
      fallback=available?'Thiếu KataGo; sức chơi dự phòng chưa được hiệu chuẩn.':'Thiếu KataGo cần thiết cho Kiện tướng hoặc xác định quân chết.';
    }
  }else if(game==='gomoku'){
    if(level>=2&&rapfiAvailable(paths)){engine='Rapfi';model='mix9svqfreestyle_bsmix';}
    else{
      engine='Bộ tìm kiếm caro tích hợp';available=level!==3;
      if(level>=2){policy='threat-search';fallback=available?'Thiếu Rapfi; sức chơi dự phòng chưa được hiệu chuẩn.':'Thiếu Rapfi cần thiết cho Kiện tướng.';}
    }
  }
  return {game,level,engine,model,modelFile,policy,available,fallback,budget:profile.budget,profile};
}

// A seed permits exact reproduction of the candidate selection for a given
// board without making ordinary live play deterministic across games.
export function boardAiRandom(state,level,seed=process.env.BOARD_AI_SEED){
  if(seed===undefined)return Math.random;
  let hash=2166136261;
  for(const c of `${seed}:${level}:${state.game}:${state.turn}:${state.board.map(p=>p??'.').join(',')}`){
    hash=Math.imul(hash^c.charCodeAt(0),16777619);
  }
  return ()=>{hash=(Math.imul(hash,1664525)+1013904223)>>>0;return hash/4294967296;};
}

// Only choose between evaluated moves within a controlled loss range; the
// strongest choice remains possible and no move is deliberately catastrophic.
export function chooseBoundedCandidate(candidates,best,profile,random){
  if(!best||!Number.isFinite(best.score)||random()<profile.preferBest)return best;
  const alternatives=candidates.filter(c=>c.move!==best.move&&Number.isFinite(c.score)&&
    best.score-c.score>=0&&best.score-c.score<=profile.loss);
  if(!alternatives.length)return best;
  const meaningful=alternatives.filter(c=>best.score-c.score>=profile.minLoss);
  const pool=meaningful.length?meaningful:alternatives;
  return pool[Math.floor(random()*pool.length)];
}

export function chooseGoCandidate(candidates,profile,random){
  const best=candidates[0];
  if(!best||best.parsed.pass||!Number.isFinite(best.scoreLead)||!Number.isFinite(best.winrate)||random()<profile.preferBest)return best;
  const alternatives=candidates.slice(1).filter(c=>!c.parsed.pass&&c.visits>=2&&Number.isFinite(c.scoreLead)&&Number.isFinite(c.winrate)&&best.scoreLead-c.scoreLead<=profile.maxScoreLoss&&best.winrate-c.winrate<=profile.maxWinLoss);
  if(!alternatives.length)return best;
  const meaningful=alternatives.filter(c=>best.scoreLead-c.scoreLead>=profile.minScoreLoss);
  const pool=meaningful.length?meaningful:alternatives;
  return pool[Math.floor(random()*pool.length)];
}
