import test from 'node:test';
import assert from 'node:assert/strict';
import {boardAiProfiles,resolveBoardEngines,describeBoardAi,kataGoAvailable,kataModelForLevel,chooseBoundedCandidate,chooseGoCandidate,boardAiRandom} from '../board-game-ai-profiles.js';
import {initialBoard} from '../board-game-rules.js';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {requestBoardMove} from '../board-game-ai.js';

test('runtime engine settings resolve after import; custom and platform defaults are distinct',()=>{
  const custom=resolveBoardEngines({KATAGO_PATH:'custom-kata',KATAGO_MODEL:'custom-model',KATAGO_STRONG_MODEL:'strong',KATAGO_CONFIG:'custom.cfg',RAPFI_PATH:'custom-rapfi',BOARD_CHESS_FULL_NNUE:'1',PIKAFISH_PATH:'custom-pika',PIKAFISH_NET:'custom-pika.nnue',BOARD_XIANGQI_NATIVE:'1'});
  assert.deepEqual(custom,{kataGo:'custom-kata',kataModel:'custom-model',kataEasyModel:'custom-model',kataMediumModel:'custom-model',kataHardModel:'custom-model',kataStrongModel:'strong',kataConfig:'custom.cfg',rapfi:'custom-rapfi',fullChess:true,pikafish:'custom-pika',pikaModel:'custom-pika.nnue',nativeXiangqi:true});
  assert.match(resolveBoardEngines({},'win32').kataGo,/katago\.exe$/);
  assert.match(resolveBoardEngines({},'linux').rapfi,/linux-clang-avx2$/);
  assert.match(resolveBoardEngines({},'linux').kataStrongModel,/strong-model\.(?:bin|txt)\.gz$/);
  const before=process.env.KATAGO_PATH;
  try{process.env.KATAGO_PATH='late-value';assert.equal(resolveBoardEngines().kataGo,'late-value');}
  finally{if(before===undefined)delete process.env.KATAGO_PATH;else process.env.KATAGO_PATH=before;}
});

test('Go uses distinct per-level networks, preserves custom overrides and reports a missing network',async()=>{
  const dir=await mkdtemp(join(tmpdir(),'board-ai-go-models-'));
  try{
    const [exe,config,base,easy,medium,hard,strong]=['exe','cfg','base.gz','easy.gz','medium.gz','hard.gz','strong.gz'].map(name=>join(dir,name));
    await Promise.all([exe,config,base,easy,medium,hard,strong].map(path=>writeFile(path,'')));
    const paths=resolveBoardEngines({KATAGO_PATH:exe,KATAGO_CONFIG:config,KATAGO_MODEL:base,KATAGO_EASY_MODEL:easy,KATAGO_MEDIUM_MODEL:medium,KATAGO_HARD_MODEL:hard,KATAGO_STRONG_MODEL:strong});
    assert.deepEqual([0,1,2,3].map(level=>kataModelForLevel(paths,level)),[easy,medium,hard,strong]);
    assert.deepEqual([0,1,2,3].map(level=>describeBoardAi('go',level,paths).modelFile),['easy.gz','medium.gz','hard.gz','strong.gz']);
    assert.equal(kataModelForLevel(paths,0,'dead'),strong);
    assert.equal(describeBoardAi('go',0,paths,'dead').budget,boardAiProfiles.go[3].budget);
    assert.equal(describeBoardAi('go',0,paths,'dead').policy,'objective');
    const missing={...paths,kataEasyModel:join(dir,'missing.gz')};
    assert.equal(kataModelForLevel(missing,0),base);
    assert.ok(describeBoardAi('go',0,missing).fallback);
    assert.equal(describeBoardAi('go',1,missing).fallback,null);
    const missingStrong={...paths,kataStrongModel:join(dir,'missing-strong.gz')};
    assert.equal(kataModelForLevel(missingStrong,3),hard);
    assert.equal(kataModelForLevel(missingStrong,0,'dead'),hard);
    assert.equal(describeBoardAi('go',3,missingStrong).modelFile,'hard.gz');
    assert.ok(describeBoardAi('go',3,missingStrong).fallback);
    const missingBase={...missing,kataModel:join(dir,'missing-base.gz')};
    assert.equal(kataGoAvailable(missingBase,0),false);
    assert.equal(kataGoAvailable(missingBase,3),true);
    assert.equal(describeBoardAi('go',0,missingBase).engine,'Bộ tìm kiếm Go tích hợp');
  }finally{await rm(dir,{recursive:true,force:true});}
});

test('missing engine diagnostics preserve fallback and grandmaster availability policy',()=>{
  const paths=resolveBoardEngines({KATAGO_PATH:'missing-katago',RAPFI_PATH:'missing-rapfi'});
  for(const game of ['go','gomoku']){
    assert.ok(describeBoardAi(game,2,paths).fallback);
    assert.equal(describeBoardAi(game,2,paths).available,true);
    assert.equal(describeBoardAi(game,3,paths).available,false);
  }
  assert.equal(describeBoardAi('go',3,paths,'dead').available,false);
  assert.equal(describeBoardAi('chess',3,paths).policy,'objective');
});

test('late .env engine paths and absent Grandmaster engine are handled without a silent downgrade',async()=>{
  const dir=await mkdtemp(join(tmpdir(),'board-ai-env-'));
  const keys=['KATAGO_PATH','KATAGO_MODEL','KATAGO_CONFIG','KATAGO_STRONG_MODEL','RAPFI_PATH'];
  const previous=Object.fromEntries(keys.map(key=>[key,process.env[key]]));
  try{
    for(const key of keys)delete process.env[key];
    const filename=join(dir,'.env');await writeFile(filename,'KATAGO_PATH=missing-kata\nKATAGO_MODEL=missing-model\nRAPFI_PATH=missing-rapfi\n');
    process.loadEnvFile(filename);
    assert.equal(resolveBoardEngines().kataModel,'missing-model');
    const task=requestBoardMove(initialBoard('go'),3);
    assert.equal(task.diagnostic.available,false);assert.equal(await task.promise,null);
    const fallback=requestBoardMove(initialBoard('go'),0);
    assert.ok(fallback.diagnostic.fallback);assert.ok(await fallback.promise);
  }finally{
    for(const key of keys){if(previous[key]===undefined)delete process.env[key];else process.env[key]=previous[key];}
    await rm(dir,{recursive:true,force:true});
  }
});

test('Xiangqi candidate selection respects evaluated losses, mate and repeatability',()=>{
  const best={move:'a0a1',score:100},near={move:'b0b1',score:40},bad={move:'c0c1',score:-100};
  const candidates=[best,near,bad];
  assert.equal(chooseBoundedCandidate(candidates,best,boardAiProfiles.xiangqi[0],()=>.99),near);
  assert.equal(chooseBoundedCandidate(candidates,best,boardAiProfiles.xiangqi[1],()=>.99),best);
  const mating={move:'d0d1',score:null};
  assert.equal(chooseBoundedCandidate([...candidates,mating],mating,boardAiProfiles.xiangqi[0],()=>.99),mating);
  const state=initialBoard('xiangqi'),a=boardAiRandom(state,0,'test'),b=boardAiRandom(state,0,'test');
  assert.deepEqual([a(),a(),a()],[b(),b(),b()]);
});

test('Go casual policy can select a credible inferior candidate but avoids excessive loss and premature pass',()=>{
  const best={parsed:{to:60},scoreLead:2,winrate:.6,visits:8},small={parsed:{to:61},scoreLead:1.9,winrate:.59,visits:3},moderate={parsed:{to:70},scoreLead:.1,winrate:.54,visits:4};
  const poor={parsed:{to:71},scoreLead:-8,winrate:.1,visits:2},pass={parsed:{pass:true},scoreLead:1,winrate:.6,visits:3};
  const list=[best,small,moderate,poor,pass];
  assert.equal(chooseGoCandidate(list,boardAiProfiles.go[0],()=>.99),moderate);
  assert.equal(chooseGoCandidate(list,boardAiProfiles.go[1],()=>.99),small);
  assert.equal(chooseGoCandidate([pass,best],boardAiProfiles.go[0],()=>.99),pass);
});
