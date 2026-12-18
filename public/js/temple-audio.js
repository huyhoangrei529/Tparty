import {TEMPLE_BAMBOO,TEMPLE_BANYANS,TEMPLE_GARDEN_TREES,templeInHall} from './temple-layout.js?v=20261216-08';

const activityCategory={
  fish:'woodenFish',bell:'bell',drum:'drum',sweep:'sweep',
  fortuneShake:'fortune',fortuneLand:'fortune',ignite:'sound',ash:'sound',splash:'sound',reel:'sound',cloth:'sound'
};
const spiritualInstruments={bell:{range:112,halfGain:40,gain:1.12,voices:3},drum:{range:100,halfGain:36,gain:1,voices:5}};
const spatialRange={fish:24,sweep:15,fortuneShake:17,fortuneLand:17};
const foliage=[...TEMPLE_BANYANS,...TEMPLE_BAMBOO,...TEMPLE_GARDEN_TREES.map(([x,z])=>({x,z}))];
const decay=(time,seconds)=>Math.exp(-time/seconds);
const wave=(frequency,time)=>Math.sin(2*Math.PI*frequency*time);
const modes=(time,frequencies)=>frequencies.reduce((sum,[hz,volume,length])=>sum+volume*wave(hz,time)*decay(time,length),0);
const effects={
  fish:[.28,(t,n)=>modes(t,[[364,.49,.047],[623,.30,.028],[984,.13,.021],[1473,.06,.012]])+n*.22*decay(t,.009)],
  bell:[8,(t,n)=>modes(t,[[103,.47,2.15],[164,.27,2.78],[257,.23,1.79],[338,.19,1.62],[515,.11,1.09],[721,.073,.72],[1103,.065,.24],[1571,.055,.11]])+
    n*.41*decay(t,.018)+.12*wave(950,t)*decay(t,.028)],
  drum:[1.1,(t,n,low)=>.74*Math.sin(2*Math.PI*(61*t+1.48*(1-decay(t,.038))))*decay(t,.22)+
    modes(t,[[89,.37,.19],[142,.22,.089],[236,.13,.058],[491,.069,.033]])+.39*n*decay(t,.027)+.15*low*decay(t,.071)],
  sweep:[.41,(t,n,low)=>n*.47*Math.sin(Math.PI*t/.41)**1.32*(.65+.28*wave(20,t))+.16*low*wave(31,t)],
  fortuneShake:[.22,(t,n)=>[0,.025,.053,.095,.152].reduce((sum,at,i)=>{
    const age=t-at;if(age<0)return sum;
    return sum+((.48*wave(725+i*89,age)+.32*wave(1660-i*105,age)+.26*n)*decay(age,.011))*(1-i*.13);
  },0)],
  fortuneLand:[.24,(t,n)=>modes(t,[[570,.41,.029],[910,.24,.017],[1535,.10,.012]])+.31*n*decay(t,.013)+
    (t>.073?.19*wave(820,t-.073)*decay(t-.073,.014):0)],
  splash:[.32,(t,n,low)=>(.55*n+.37*low*wave(53,t))*decay(t,.059)],
  reel:[.13,(t,n)=>(.24*n+.17*wave(485,t))*(.55+.44*wave(37,t))*decay(t,.030)],
  cloth:[.24,(t,n,low)=>(.12*n+.20*low)*decay(t,.042)],
  ignite:[.13,(t,n)=>(.29*n+.12*wave(601,t))*decay(t,.024)],
  ash:[.19,(t,n,low)=>(.18*n+.29*low)*decay(t,.035)]
};

export function createTempleAudio(getWorld){
  let ctx,master,preferences={},level=2,ambient,nextAmbient=0;
  const buses=new Map(),buffers=new Map(),voices=new Set();
  const selected=key=>preferences[key]!==false;
  const allowed=key=>key==='wind'||key==='leaves'?selected(key):selected('sound')&&selected(key);
  function generate(kind,room){
    const key=room?kind+'-room':kind;
    if(buffers.has(key))return buffers.get(key);
    const [duration,sample]=effects[kind],rate=ctx.sampleRate,length=Math.ceil(duration*rate);
    const buffer=ctx.createBuffer(1,length,rate),data=buffer.getChannelData(0);
    let previous=0,low=0,peak=0;
    for(let i=0;i<length;i++){
      const t=i/rate,raw=Math.random()*2-1;
      previous+=.39*(raw-previous);low+=.056*(raw-low);
      data[i]=sample(t,previous-low,low)*Math.min(1,i/22,(length-i)/90);
      if(room){
        if(i>rate*.061)data[i]+=.19*data[i-Math.round(rate*.061)];
        if(i>rate*.101)data[i]+=.10*data[i-Math.round(rate*.101)];
        data[i]*=.92;
      }
      peak=Math.max(peak,Math.abs(data[i]));
    }
    if(spiritualInstruments[kind]&&peak>0)for(let i=0;i<length;i++)data[i]*=.86/peak;
    buffers.set(key,buffer);return buffer;
  }
  function loop(category){
    const rate=ctx.sampleRate,length=13*rate,buffer=ctx.createBuffer(1,length,rate),data=buffer.getChannelData(0);
    let a=0,b=0,c=0;
    for(let i=0;i<length;i++){
      const raw=Math.random()*2-1,t=i/rate;
      a+=.045*(raw-a);b+=.008*(raw-b);c+=.19*(raw-c);
      const envelope=Math.min(1,t/.40,(13-t)/.40);
      const cluster=.40+.21*wave(3/13,t)+.15*wave(9/13,t);
      data[i]=(category==='wind'?(a-b)*.88:(c-a)*cluster)*envelope;
    }
    const source=ctx.createBufferSource(),gain=ctx.createGain();
    source.buffer=buffer;source.loop=true;gain.gain.value=0;
    source.connect(gain).connect(buses.get(category));source.start();
    return {source,gain};
  }
  function unlock(){
    if(!ctx){
      const Audio=globalThis.AudioContext??globalThis.webkitAudioContext;if(!Audio)return;
      ctx=new Audio();master=ctx.createGain();
      const limiter=ctx.createDynamicsCompressor();
      limiter.threshold.value=-15;limiter.knee.value=8;limiter.ratio.value=10;
      limiter.attack.value=.004;limiter.release.value=.23;
      master.connect(limiter).connect(ctx.destination);
      master.gain.value=0;
      for(const name of new Set([...Object.values(activityCategory),'wind','leaves'])){
        const bus=ctx.createGain();bus.gain.value=0;bus.connect(master);buses.set(name,bus);
      }
      ambient={wind:loop('wind'),leaves:loop('leaves')};
      apply();
      const context=ctx;
      const preload=()=>{
        if(ctx!==context)return;
        generate('bell',false);generate('drum',false);generate('bell',true);
      };
      if(typeof requestIdleCallback==='function')requestIdleCallback(preload,{timeout:950});
      else setTimeout(preload,70);
    }
    if(ctx.state==='suspended')ctx.resume().catch(()=>{});
  }
  function location(point,kind,side,world){
    const p=world.local.position,dx=point.x-p.x,dz=point.z-p.z,dist=Math.hypot(dx,dz);
    const instrument=spiritualInstruments[kind],range=instrument?.range??spatialRange[kind]??17;
    const angle=world.cameraYaw??0;
    const pan=Math.max(-.90,Math.min(.90,(Math.cos(angle)*dx+Math.sin(angle)*dz+side*.65)/10));
    const amplitude=Math.max(0,1-(dist/range)**2)/(1+(dist/(instrument?.halfGain??6))**2);
    return {pan,amplitude};
  }
  function play(kind,point,{accent=1,side=0,token}={}){
    const category=activityCategory[kind];
    if(!ctx||ctx.state!=='running'||!category||!allowed(category)||!preferences.volume)return;
    const world=getWorld();
    if(!world?.local)return;
    const {pan,amplitude}=location(point,kind,side,world);
    const instrument=spiritualInstruments[kind];
    if(amplitude<=0)return;
    const playing=[...voices].filter(voice=>!voice.stopped);
    const same=playing.filter(voice=>voice.kind===kind);
    if(instrument&&same.length>=instrument.voices)silence(same[0]);
    if(playing.length>=[8,12,18,24][level]){
      const quiet=instrument&&playing.find(voice=>!spiritualInstruments[voice.kind]);
      if(quiet)silence(quiet);
      else if(!same[0]?.stopped)return;
    }
    const source=ctx.createBufferSource(),gain=ctx.createGain();
    const panner=level>0?ctx.createStereoPanner?.():null;
    const base=Math.min(1.15,accent)*(instrument?.gain??.47);
    source.buffer=generate(kind,kind==='bell'&&level>=2);
    source.playbackRate.value=kind==='bell'?1:(.95+.10*Math.random())*(1+side*.045);
    gain.gain.value=amplitude*base;
    if(panner){panner.pan.value=pan;source.connect(gain).connect(panner).connect(buses.get(category));}
    else source.connect(gain).connect(buses.get(category));
    const voice={source,category,gain,token,kind,point:{x:point.x,z:point.z},base,side,panner};voices.add(voice);
    source.onended=()=>{voices.delete(voice);source.disconnect();gain.disconnect();panner?.disconnect();};
    source.start();
  }
  function tick(){
    const world=getWorld(),p=world?.local?.position;level=world?.templeDetailLevel??2;
    if(!ctx||ctx.state!=='running'||!p||ctx.currentTime<nextAmbient)return;
    const t=ctx.currentTime;nextAmbient=t+.18;
    for(const voice of voices){
      if(voice.stopped||!['bell','drum'].includes(voice.kind))continue;
      const {pan,amplitude}=location(voice.point,voice.kind,voice.side,world);
      voice.gain.gain.setTargetAtTime(amplitude*voice.base,t,.075);
      voice.panner?.pan.setTargetAtTime(pan,t,.075);
    }
    const sheltered=templeInHall(p.x,p.z)?.26:1;
    let near=0;
    for(const plant of foliage)near=Math.max(near,1-Math.hypot(p.x-plant.x,p.z-plant.z)/12);
    const gusto=.60+.20*wave(.081,t)+.12*wave(.17,t+.8)+.07*wave(.037,t);
    ambient.wind.gain.gain.setTargetAtTime(.062*sheltered*gusto,t,.34);
    ambient.leaves.gain.gain.setTargetAtTime(.078*sheltered*gusto*near,t,.29);
  }
  function silence(voice){
    if(voice.stopped)return;
    voice.stopped=true;
    voice.gain.gain.setTargetAtTime(0,ctx.currentTime,.010);
    try{voice.source.stop(ctx.currentTime+.044);}catch{}
  }
  function stopToken(token,kind){
    for(const voice of voices)if(voice.token===token&&voice.category===kind)silence(voice);
  }
  function apply(){
    if(!ctx)return;
    const t=ctx.currentTime;
    master.gain.setTargetAtTime((preferences.volume??.70)*.68,t,.03);
    for(const [category,bus] of buses)bus.gain.setTargetAtTime(allowed(category)?1:0,t,.026);
    for(const voice of voices)if(!allowed(voice.category)||!preferences.volume)silence(voice);
  }
  function settings(value){
    preferences=value;level=getWorld()?.templeDetailLevel??2;apply();
    if(value.volume>0&&['sound','wind','leaves'].some(key=>selected(key)))unlock();
  }
  function stop(){
    if(!ctx)return;
    ctx.close().catch(()=>{});ctx=null;master=null;ambient=null;nextAmbient=0;
    buffers.clear();buses.clear();voices.clear();
  }
  return {settings,unlock,tick,play,stopToken,stop};
}
