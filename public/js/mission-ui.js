import {ui,icon} from './cinema-panels.js?v=20261207-06';
import {templeThumbnailUrl} from './temple-shop-images.js?v=20261218-06';

const number=new Intl.NumberFormat('vi-VN',{maximumFractionDigits:2});
const currencies={copper:'Đồng',silver:'Bạc'};
function walletPill(currency,value){
  return ui('span',number.format(value)+' '+currencies[currency],'temple-money temple-money-'+currency);
}
function timeLabel(ms,weekly){
  const minutes=Math.ceil(Math.max(0,ms)/60000);
  if(weekly)return Math.floor(minutes/1440)+' ngày '+Math.floor(minutes%1440/60)+' giờ '+minutes%60+' phút';
  return [Math.floor(minutes/60),minutes%60].map(value=>String(value).padStart(2,'0')).join(':');
}
export function mountMissionUi(root,{refresh,claim}){
  const get=id=>root.querySelector('#'+id),list=get('missionRows'),summary=get('missionSummary');
  const reset=get('missionReset'),footer=reset.parentElement;
  let state=null,syncedAt=0,tab='daily',pending=false,key='';
  function setTab(next){
    tab=next;
    for(const button of root.querySelectorAll('[data-mission-tab]')){
      button.setAttribute('aria-pressed',String(button.dataset.missionTab===tab));
    }
    paint();
  }
  for(const button of root.querySelectorAll('[data-mission-tab]'))button.onclick=()=>setTab(button.dataset.missionTab);
  get('refreshMissions').onclick=refresh;
  function countdown(){
    const effect=document.getElementById('missionXpEffect');
    const time=state?state.serverTime+Math.max(0,performance.now()-syncedAt):0;
    if(effect){
      effect.hidden=!(state?.xpEffect?.expiresAt>time);
      if(!effect.hidden){
        const seconds=Math.ceil((state.xpEffect.expiresAt-time)/1000);
        effect.textContent='+10% XP · '+Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');
      }
    }
    if(!state||root.classList.contains('hidden')||footer.hidden)return;
    reset.textContent=timeLabel((tab==='weekly'?state.weeklyResetAt:state.resetAt)-time,tab==='weekly');
  }
  setInterval(countdown,1000);

  function rewardChip(quantity,label,iconName){
    const element=ui('span',null,'mission-reward');
    element.append(icon(iconName),document.createTextNode(number.format(quantity)+' '+label));
    return element;
  }
  function claimButton(id){
    const button=ui('button','Nhận thưởng');
    button.type='button';
    button.onclick=async()=>{
      if(pending)return;
      pending=true;button.disabled=true;
      try{await claim(id);}finally{pending=false;button.disabled=false;}
    };
    return button;
  }
  function card(mission){
    const row=ui('li',null,'mission-row'+(mission.completed?' is-complete':''));
    const mark=ui('span',null,'mission-mark'),details=ui('div'),reward=ui('div',null,'mission-reward-list');
    mark.append(icon(mission.completed?'mission-check':tab==='achievements'?'mission-trophy':'mission-action'));
    details.append(ui('strong',mission.name),ui('p',mission.description));
    if(mission.xp)reward.append(rewardChip(mission.xp,'XP','mission-trophy'));
    for(const currency of Object.keys(currencies))if(mission[currency])reward.append(walletPill(currency,mission[currency]));
    for(const item of mission.items){
      const chip=ui('span',null,'mission-reward'),image=ui('img');
      image.alt='';image.loading='lazy';image.src=templeThumbnailUrl(item.itemId);
      image.onerror=()=>{image.onerror=null;image.src=templeThumbnailUrl('fallback');};
      chip.append(image,document.createTextNode(item.quantity+' '+item.name));reward.append(chip);
    }
    const progress=mission.duration?Math.floor(mission.progress/1000):mission.progress;
    const target=mission.duration?Math.floor(mission.target/1000):mission.target;
    reward.prepend(ui('small',number.format(progress)+'/'+number.format(target)+(mission.duration?' giây':'')+' - '));
details.append(reward);
    if(target>1){
      const bar=ui('progress',null,'mission-row-progress');bar.max=target;bar.value=progress;
      bar.setAttribute('aria-label','Tiến độ '+mission.name);details.append(bar);
    }
    if(mission.period)details.append(ui('small','Kỳ '+mission.period,'mission-counter'));
    const status=mission.claimed?'Đã nhận thưởng':mission.transferred?'Trong hòm thư':mission.completed?'Hoàn thành':progress?'Đang thực hiện':'Chưa hoàn thành';
    details.append(ui('small',status,'mission-counter'));
    if(mission.completed&&!mission.claimed&&!mission.transferred)details.append(claimButton(mission.claimId));
    row.append(mark,details);return row;
  }
  function paint(){
    if(!state)return;
    const rows=state.groups?.[tab]??[];
    footer.hidden=tab==='achievements';
    const current=rows.filter(mission=>!mission.period);
    get('missionToday').textContent=current.filter(m=>m.completed).length+'/'+current.length+' hoàn thành';
    const nextKey=JSON.stringify([tab,rows,tab==='achievements'?state.milestones:null]);
    if(nextKey!==key){
      key=nextKey;list.replaceChildren(...rows.map(card));
      if(tab==='achievements')for(const milestone of state.milestones??[]){
        const row=ui('li',null,'mission-row');
        row.append(ui('strong',milestone.title),claimButton(milestone.id));list.append(row);
      }
    }
    countdown();
  }
  function render(next){
    state=next;syncedAt=performance.now();summary.hidden=!next;
    get('missionStatus').textContent=next?'':'Đang tải nhiệm vụ…';
    if(!next){key='';list.replaceChildren();countdown();return;}
    get('missionLevelBadge').textContent=next.level;
    get('missionLevel').textContent='Cấp '+next.level;
    get('missionXp').textContent=number.format(next.totalXp)+' điểm kinh nghiệm';
    const bar=get('missionBar');bar.hidden=!next.xpPerLevel;
    bar.max=next.xpPerLevel||1;bar.value=next.levelXp;
    get('missionLevelProgress').textContent=next.xpPerLevel?number.format(next.levelXp)+'/'+number.format(next.xpPerLevel)+' XP đến cấp '+(next.level+1):'Cấp tối đa';
    const wallet=get('missionBalance');
    wallet.replaceChildren(...Object.keys(currencies).map(key=>walletPill(key,next.balances?.[key]??0)));
    paint();
  }
  setTab('daily');
  return {render,setTab,error:message=>{get('missionStatus').textContent=message;},
    updateWallet:balances=>{if(state&&balances)render({...state,serverTime:state.serverTime+Math.max(0,performance.now()-syncedAt),balances});}};
}

