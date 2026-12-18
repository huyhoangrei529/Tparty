export const MEDITATION_MUSIC_VOLUME=.15;
export const MEDITATION_MUSIC_START=44;

export class MeditationMusic {
  constructor({source='/assets/meditation/Nhacphongthien.mp3',volume=MEDITATION_MUSIC_VOLUME,startTime=MEDITATION_MUSIC_START}={}){
    this.source=source;
    this.level=volume;
    this.startTime=startTime;
    this.target=0;
    this.inside=false;
  }

  setZone(inside,masterVolume){
    const entering=inside&&!this.inside;
    this.inside=inside;
    const target=inside?masterVolume*this.level:0;
    if(entering&&this.audio)this.requestStart();
    if(target===this.target)return;
    this.target=target;
    this.route();
    if(target)this.play();
    else this.audio?.pause();
  }

  route(){
    if(!this.audio)return;
    const allowed=this.target>0&&!this.audio.seeking&&this.audio.currentTime>=this.startTime;
    const target=allowed?this.target:0;
    if(!this.gain){
      this.audio.volume=target;
      this.audio.muted=!allowed;
      return;
    }
    const now=this.context.currentTime,param=this.gain.gain;
    if(!target){
      param.cancelScheduledValues(now);
      param.setValueAtTime(0,now);
    }else{
      if(param.cancelAndHoldAtTime)param.cancelAndHoldAtTime(now);
      else{
        const previous=param.value;
        param.cancelScheduledValues(now);
        param.setValueAtTime(previous,now);
      }
      param.linearRampToValueAtTime(target,now+.38);
    }
  }

  requestStart(){
    this.audio.currentTime=this.startTime;
    this.route();
  }

  prepare(preload='metadata',seekOnLoad=true){
    if(this.audio){if(preload==='auto')this.audio.preload=preload;return;}
    const audio=this.audio=new Audio();
    audio.preload=preload;
    audio.muted=true;
    audio.src=this.source;
    if(seekOnLoad)this.requestStart();
    audio.addEventListener('loadedmetadata',()=>{
      if((seekOnLoad||this.inside)&&audio.currentTime<this.startTime)this.requestStart();
    },{once:true});
    for(const event of ['seeking','seeked','playing'])audio.addEventListener(event,()=>this.route());
    audio.addEventListener('ended',()=>{
      this.requestStart();
      this.play();
    });
  }

  prepareSilently(){
    this.prepare('auto',false);
    this.unlock();
  }

  unlock(){
    if(!this.gain){
      const Context=window.AudioContext||window.webkitAudioContext;
      if(Context){
        this.context=new Context();
        this.gain=this.context.createGain();
        this.gain.gain.value=0;
        this.context.createMediaElementSource(this.audio).connect(this.gain);
        this.gain.connect(this.context.destination);
        this.audio.volume=1;
        this.audio.muted=false;
      }
      this.route();
    }
    if(this.context?.state==='suspended')this.context.resume().catch(()=>{});
  }

  play(){
    if(!this.target)return;
    this.prepare();
    if(this.audio.error){this.audio.load();this.requestStart();}
    this.unlock();
    if(this.audio.paused&&!this.playPending){
      this.playPending=this.audio.play().catch(()=>{}).finally(()=>{this.playPending=null;});
    }
  }
}
