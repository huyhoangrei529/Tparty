import {templeProduct} from './temple-merchandise.js?v=20261217-01';
import * as T from 'three';
import {cloudClearance} from './temple-ride.js?v=20261217-01';
import {TEMPLE_BEAT,TEMPLE_RHYTHM_MS,templeRitualTargets} from './temple-activities.js?v=20261220-02';
import {TEMPLE_STATIONS,TEMPLE_POND,TEMPLE_GATE_X,TEMPLE_PLANT_GARDENS,templeGardenNear,templeIncenseSite,templeNearRibbon,templePondWalkway} from './temple-layout.js?v=20261222-garden2';
import {createTempleAudio} from './temple-audio.js?v=20261218-07';
import {templePreferences} from './temple-preferences.js?v=20261216-01';
import {showTempleSettings} from './temple-settings-ui.js?v=20261218-02';
import {templeShop} from './temple-shop-ui.js?v=20261222-garden2';
import {preloadTempleShopImages,showTempleShopImage} from './temple-shop-images.js?v=20261218-06';
import {TEMPLE_SWEEP_MS,TEMPLE_SHAKE_TARGET,templeFishingPhase,templeFishingZone,templeAdvanceFishing} from './temple-rules.js?v=20261221-01';

const $=id=>document.getElementById(id);
const storage={get(key){try{return JSON.parse(localStorage.getItem(key));}catch{return null;}},set(key,value){try{localStorage.setItem(key,JSON.stringify(value));}catch{}}};
const kinds={incense:'Thắp hương',bell:'Thỉnh chuông',rhythm:'Gõ mõ',ribbon:'Dải lụa cầu an',lotus:'Đèn hoa đăng',fortune:'Quẻ đầu năm'};
const date=at=>new Intl.DateTimeFormat('vi-VN',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Ho_Chi_Minh'}).format(at);
const labels={INVALID_TEMPLE_NAME:'Tên không hợp lệ (2–20 ký tự).',TEMPLE_NAME_TAKEN:'Tên này đã có người sử dụng.',TEMPLE_POND_EDGE:'Hãy tiến gần mép hồ hơn.',TEMPLE_SHOES_REQUIRED:'Hãy tháo giày trước khi xuống mây.',TEMPLE_OCCUPIED:'Vị trí này đang có người.',TEMPLE_DISTANCE:'Hãy đứng gần vị trí thực hiện nghi thức.',TEMPLE_WISH:'Nhập lời cầu an từ 1 đến 120 ký tự.',
  TEMPLE_BUSY:'Hãy chờ thao tác hiện tại kết thúc.',TEMPLE_COOLDOWN:'Vị trí đang hồi. Hãy thử lại sau.',TEMPLE_SWEEP_FULL:'Đã có bốn người quét lá tại gốc đa này.',
  TEMPLE_NO_RIBBON:'Bạn chưa treo dải lụa cầu an.',TEMPLE_NO_SEED:'Bạn chưa có hạt giống đã chọn.',INSUFFICIENT_COINS:'Không đủ tiền.',
  TEMPLE_PLANT_LIMIT:'Bạn đã trồng đủ 3 cây trong ngày. Hãy quay lại vào ngày mai.',
  TEMPLE_NO_OFFERING:'Bạn chưa có lễ vật này.',TEMPLE_NO_FRUIT:'Bạn không đủ quả để đổi.',
  TEMPLE_CANDLE_FULL:'Bàn thờ đã đủ nến. Bạn thử lại sau khi một vị trí trống.',
  TEMPLE_FLOWER_FULL:'Bàn thờ đã đủ hoa. Bạn thử lại sau khi một vị trí trống.',
  AUTH_REQUIRED:'Hãy đăng nhập để tiếp tục.',ITEM_UNAVAILABLE:'Sản phẩm chưa mở giao dịch.',
  PRICE_CHANGED:'Giá đã thay đổi. Hãy kiểm tra giá mới trước khi mua.',
  TEMPLE_NO_INCENSE:'Bạn không có Linh hương. Hãy mua Linh hương trong cửa hàng.',TEMPLE_NO_LANTERN:'Bạn chưa có đèn hoa đăng. Hãy mua đèn hoa đăng trong cửa hàng.',
  TEMPLE_CLOUD_SPACE:'Hãy đến khoảng sân trống ngoài chánh điện để sử dụng mây.',
  PERSISTENCE_FAILED:'Chưa lưu được thay đổi. Vui lòng thử lại.'};

export function mountTempleUi({socket,getWorld,getPlayerId,music,open,close,toast,join,openGuide,openAccount,signOut,readProfile,restoreProfile}){
  const entry=$('templeEntry'),entryForm=$('templeEntryForm'),entryName=$('templeEntryName');
  const hud=$('templeHud'),toolbar=$('templeToolbar'),modal=$('templeModal'),title=$('templeTitle'),body=$('templeBody'),rhythm=$('templeRhythm');
  $('app').append(hud,toolbar,entry,rhythm,$('templeTask'),$('templeFishing'));
  document.body.append(modal);
  const audio=createTempleAudio(getWorld),wishes=new Map();
  const legacyGraphics=storage.get('an-lac-graphics');
  let preferences=templePreferences(storage.get('an-lac-settings'),{
    ...templePreferences(null),graphics:legacyGraphics==='performance'?'smooth':'auto'
  });
  let active=false,audioReady=false,key='',name='',view='',entryState=null,entryAttempt=0;
  let requestPending=false,cancelPending=false,cardUrl='',activeToken='',inputPending=false;
  const now=()=>getWorld()?.postureTime()??Date.now();
  const visible=()=>!modal.classList.contains('hidden');
  function journal(){
    const data=storage.get(key);
    if(!data||typeof data!=='object'||!Array.isArray(data.entries))return {entries:[],incense:0,best:null};
    return {...data,entries:data.entries.filter(entry=>entry&&typeof entry.id==='string'&&
      Object.hasOwn(kinds,entry.kind)&&Number.isFinite(entry.at)&&!Number.isNaN(new Date(entry.at).valueOf())&&
      (entry.wish==null||typeof entry.wish==='string')&&(entry.text==null||typeof entry.text==='string')).slice(0,180),
      incense:Number.isFinite(data.incense)&&data.incense>=0?data.incense:0,
      best:Number.isInteger(data.best)&&data.best>=0&&data.best<=100?data.best:null,
      visits:Array.isArray(data.visits)?data.visits.filter(Number.isFinite).slice(-60):[]};
  }


  function node(tag,text,cls){const element=document.createElement(tag);if(text)element.textContent=text;if(cls)element.className=cls;return element;}
  function button(text,click,cls='temple-button'){
    const control=node('button',text,cls);control.type='button';control.addEventListener('click',click);return control;
  }
  function resetView(){if(cardUrl)URL.revokeObjectURL(cardUrl);cardUrl='';}
  function display(next,heading,...children){
    resetView();view=next;title.textContent=heading;body.replaceChildren(...children);open('templeModal');
    $('templeShopBtn').setAttribute('aria-expanded',String(next==='shop'));
    $('templeWardrobeBtn').setAttribute('aria-expanded',String(next==='wardrobe'));
    $('templeSettingsBtn').setAttribute('aria-expanded',String(next==='settings'));
    body.parentNode.scrollTop=0;
    modal.dataset.view=next;body.querySelector('button,input,textarea')?.focus();
  }
  function hide(){resetView();shop.reset();view='';close('templeModal');getWorld()?.focusControls();}
  function send(data,done,silent=false){
    socket.timeout(7000).emit('temple:activity',data,(error,result)=>{
      if((error||!result?.ok)&&!silent){
        const seconds=Math.ceil(((result?.readyAt??0)-now())/1000);
        toast(seconds>0?`Vị trí sẽ sẵn sàng sau ${seconds} giây.`:labels[result?.error]||'Chưa thể thực hiện. Vui lòng thử lại.');
      }
      done?.(error?null:result);
    });
  }
  const nonce=()=>globalThis.crypto?.randomUUID?.()??`${Date.now().toString(36)}-${Math.random().toString(36).slice(2,15)}`;
  let robePreview=null;
  function disposeRobePreview(){
    const world=getWorld();
    if(robePreview&&world?.preview===robePreview)world.disposeAvatarPreview();
    robePreview=null;
  }
  const shop=templeShop({node,button,display,send,isOpen:()=>active&&visible()&&['shop','wardrobe'].includes(view),toast,nonce,close:hide,use:useOffering,preview:(stage,item)=>{
    const world=getWorld();
    if(!stage){disposeRobePreview();return;}
    const appearance=world.local?.userData.avatarAppearance??{};
    const outfit=item.kind==='robe'?{...appearance,shirtColor:item.color,outfit:item.color,pantsColor:item.color,
      outfitId:'default',equippedItems:[],outfitStyle:'formal',templeRobe:true,templeRobeVariant:item.id}:appearance;
    const mount=item.kind==='cloud'?item.id:item.kind!=='cushion'&&world.local?.userData.templeRide?.end==null?
      world.local?.userData.templeRide?.id:null;
    const weapon=item.kind==='weapon'?item.id:appearance.templeWeapon;
    world.createAvatarPreview(stage,outfit,{interactive:true,cushion:item.kind==='cushion'?item:null,cloud:mount,weapon});
    robePreview=world.preview;
    const zoomIn=button('+',()=>robePreview?.zoom(1)),zoomOut=button('−',()=>robePreview?.zoom(-1));
    zoomIn.setAttribute('aria-label','Phóng to nhân vật');zoomOut.setAttribute('aria-label','Thu nhỏ nhân vật');
    const controls=node('div','','temple-preview-controls');controls.append(zoomIn,zoomOut);stage.append(controls);
  }});
  const modalObserver=new MutationObserver(()=>{
    if(!visible()||!['shop','wardrobe'].includes(view))shop.reset();
  });
  modalObserver.observe(modal,{attributes:true,attributeFilter:['class','data-view']});
  function localActivity(){return active?getWorld()?.temple?.actions.get(getPlayerId()):null;}
  function ritualContext(){
    const world=getWorld(),avatar=world?.local;
    if(!active||entry.open||!avatar||localActivity()||avatar.userData.meditation||avatar.userData.action||world.blocksStandingMovement())return null;
    const {incense,cushions,prayer,patriarchNearby,standingPrayer}=templeRitualTargets(avatar.position);
    const playerId=getPlayerId(),available=owner=>!owner||owner===playerId;
    const free=!cushions.length||cushions.some(p=>available(world.temple?.stations[p.id])&&available(world.meditationOccupancy?.[p.id])&&!world.isBlocked(p.x,p.z,.31,true));
    return {prayer:incense?(stationAvailable(incense)?incense:null):prayer&&(free||standingPrayer)?'prayer':null,
      patriarch:free,patriarchNearby:free&&patriarchNearby};
  }
  function stationAvailable(id){
    const world=getWorld(),spot=TEMPLE_STATIONS[id],temple=world?.temple;
    if(!spot||!temple)return false;
    // An offering prompt selects the altar. The server chooses an anchor within it.
    if(spot.place)return true;
    if(temple.stations[id]||temple.cooldowns[id]>now())return false;
    const sweep=temple.sweeps[id];
    if(spot.kind==='sweep')return !!sweep&&!sweep.closed&&!sweep.cooldownUntil&&sweep.participants<4&&
      sweep.leaves?.some((leaf,i)=>!sweep.moves?.[i]?.collected&&(leaf.fallAt??0)<=now()&&
        Math.hypot(world.local.position.x-leaf.x,world.local.position.z-leaf.z)<2.05);
    if(spot.kind==='garden')return true;
    return !temple.npcBlocked(spot.x,spot.z,.31,now(),world.local?.position)&&
      ![...world.remote.values()].some(p=>Math.hypot(p.position.x-spot.x,p.position.z-spot.z)<.67);
  }
  function ribbonContext(){
    const p=getWorld()?.local?.position;
    return active&&p&&templeNearRibbon(p.x,p.z)&&!localActivity()&&!getWorld()?.local?.userData.meditation;
  }
  const fishing=$('templeFishing'),fishStart=$('templeFishStart'),fishRound=$('templeFishRound');
  const lanternStart=$('templeLanternStart'),ribbonStart=$('templeRibbonStart'),summon=$('templeSummonCloud');
  let equippedCloud=null;
  summon.onclick=()=>send({command:'summonCloud'});
  const fishFight=$('templeFishFight'),fishHook=$('templeFishHook'),fishHold=$('templeFishHold'),fishAgain=$('templeFishAgain');
  const fishStatus=$('templeFishStatus'),fishStop=$('templeFishStop');
  let fishToken=null;
  const holdSources=new Set();
  function holdFishing(source,held){
    const a=localActivity();
    const wasHeld=holdSources.size>0;
    if(held&&a?.kind==='fishing'&&templeFishingPhase(a,now())==='fight')holdSources.add(source);
    else holdSources.delete(source);
    if(wasHeld!==(holdSources.size>0)&&a?.kind==='fishing')send({command:'fishHold',held:holdSources.size>0},null,true);
  }
  const releaseFishingKey=()=>holdFishing('keyboard',false);
  fishStart.onclick=()=>openActivity('pond-fishing');
  lanternStart.onclick=()=>openActivity('pond-lotus');

ribbonStart.onclick=()=>{
  if(!ribbonContext()||visible())return;
  const p=getWorld().local.position;
  const nearest=Object.entries(TEMPLE_STATIONS)
    .filter(([id,spot])=>spot.kind==='ribbon')
    .sort((a,b)=>Math.hypot(p.x-a[1].x,p.z-a[1].z)-Math.hypot(p.x-b[1].x,p.z-b[1].z))[0];

  if(nearest)openActivity(nearest[0]);
};
  fishHook.onclick=()=>{fishHook.blur();send({command:'fishHook'},null,true);};
  fishAgain.onclick=()=>{fishAgain.blur();send({command:'fishAgain'},null,true);};
  fishStop.onclick=()=>send({command:'cancel'},null,true);
  const scene=$('scene');
  addEventListener('pointerdown',event=>{
    if(event.button!==0||!(scene.contains(event.target)||fishHold.contains(event.target))||fishFight.hidden)return;
    holdFishing('pointer:'+event.pointerId,true);
    event.preventDefault();event.stopImmediatePropagation();
  },true);
  for(const type of ['pointerup','pointercancel'])addEventListener(type,event=>holdFishing('pointer:'+event.pointerId,false),true);
  addEventListener('blur',()=>{for(const source of holdSources)holdFishing(source,false);});
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden)for(const source of holdSources)holdFishing(source,false);
  });
  function refreshFishing(activity,t){
    const world=getWorld(),p=world?.local?.position;
    const enabled=active&&p&&!entry.open&&!visible();
    const idle=enabled&&!activity&&!world.local.userData.meditation&&!world.local.userData.action&&!world.blocksStandingMovement();
    const atPond=idle&&templePondWalkway(p);
    const atRibbon=idle&&ribbonContext();
    const ride=world?.local?.userData.templeRide;
    const cloud=templeProduct(equippedCloud);
    const canSummon=idle&&cloud&&(!ride||ride.end!=null&&t-ride.end>1000)&&!world.isBlocked(p.x,p.z,cloudClearance(cloud));
    summon.hidden=!canSummon;
    const round=enabled&&activity?.kind==='fishing';
    const phase=round?templeFishingPhase(activity,t):null;
    if(phase!=='fight'||fishToken!==activity?.token){
      for(const source of holdSources)holdFishing(source,false);
    }
    fishToken=activity?.token;
    fishing.hidden=!round&&!atPond&&!atRibbon&&!canSummon;
    fishStart.hidden=!atPond;
    lanternStart.hidden=!atPond;
    ribbonStart.hidden=!atRibbon;
    fishRound.hidden=!round;
    if(!round)return;
    const status={cast:'Đang quăng phao…',wait:'Chờ cá cắn câu',nibble:'Phao đang nhấp. Đợi phao chìm hẳn.',
      bite:'Cá cắn câu! Giật cần ngay.',fight:'Kéo cá vào bờ',caught:'Đã câu được cá, đang thả về hồ…',
      ready:'Đã thả cá về hồ',escaped:'Cá đã tuột khỏi dây',lost:'Cá đã tuột khỏi dây',stow:'Đang thu cần…'}[phase];
    if(fishStatus.textContent!==status)fishStatus.textContent=status;
    fishHook.hidden=!['wait','nibble','bite'].includes(phase);
    fishHook.classList.toggle('bite',phase==='bite');
    fishAgain.hidden=!['lost','ready'].includes(phase);fishStop.disabled=phase==='stow';
    fishFight.hidden=phase!=='fight';fishHold.hidden=phase!=='fight';
    if(phase!=='fight')return;
    const state=templeAdvanceFishing({...activity.fight,held:holdSources.size>0},activity.hookedAt,t,activity.fishIndex??0);
    const zone=templeFishingZone(t-activity.hookedAt,activity.fishIndex??0);
    fishFight.style.setProperty('--fish-center',zone.center*100+'%');
    fishFight.style.setProperty('--fish-width',zone.width*100+'%');
    fishFight.style.setProperty('--fish-cursor',state.cursor*100+'%');
    fishFight.dataset.strain=state.tension>.74?'danger':zone.surge?'surge':'normal';
    $('templeFishProgress').value=state.progress;$('templeFishTension').value=state.tension;
    const hint=matchMedia('(any-pointer: coarse)').matches?'Chạm giữ để kéo, nhấc tay để nhả dây.':'Giữ chuột hoặc Space để kéo, thả để nhả dây.';
    if($('templeFishHint').textContent!==hint)$('templeFishHint').textContent=hint;
  }
  function actionInput(activity){
    const t=now();
    if(inputPending||activity.returnAt||activity.resultAt||t<(activity.inputAt??0)+210)return;
    const command=activity.kind==='fortune'&&t>=activity.arriveAt+1050?'shake':null;
    if(!command)return;
    inputPending=true;send({command},()=>{inputPending=false;},true);
  }
  function handleKey(key){
    const activity=localActivity();
    if(key==='R'&&ribbonContext()){
      send({command:'ribbonLatest'},result=>{
        if(!result?.ok||!active)return;
        getWorld().temple?.highlightRibbon(result.visible?result.ribbon.id:null);
        display('ribbon-result','Lời cầu an',...(result.expired?[node('p','Dải lụa cầu an của bạn đã hết thời gian treo.','temple-caption')]:[]),
          node('p',result.ribbon.wish),node('small',date(result.ribbon.at),'temple-caption'),button('Về sổ cầu an',openJournal));
      });
      return true;
    }
    if(!activity){
      if(key==='Q'&&requestPending){cancelPending=true;return true;}
      if(key!=='T'&&key!=='B')return false;
      const context=ritualContext();
      if(key==='T'&&context?.prayer)openActivity(context.prayer);
      if(key==='B'&&context?.patriarch)begin('patriarch');
      return true;
    }
    if(key==='Q'){send({command:'cancel'},null,true);return true;}
    if(activity.kind==='fishing'){
      if(key==='Space'&&!visible()){
        const phase=templeFishingPhase(activity,now());
        if(phase==='fight')holdFishing('keyboard',true);
        else if(['wait','nibble','bite'].includes(phase))send({command:'fishHook'},null,true);
      }
      return ['E','Space','R','T','B'].includes(key);
    }
    if(key==='Space'||key==='E'){actionInput(activity);return true;}
    return ['R','T','B'].includes(key);
  }
  function touchActivity(){
    const a=localActivity();
    if(!a)return null;
    if(a.kind==='fishing')return {interact:null,exit:null,hideInactive:true};
    const t=now();
    const label=a.returnAt||a.resultAt?null:a.kind==='fortune'&&t>=a.arriveAt+1050?'Lắc quẻ':null;
    const cancel={prayer:'Ngừng cầu nguyện',patriarch:'Ngừng bái Tổ Sư',
      incense:'Ngừng thắp hương, cầu nguyện',hallIncense:'Ngừng thắp hương, cầu nguyện'};
    return {interact:label?{label,plain:true}:null,exit:a.returnAt?null:{label:cancel[a.kind]??'Ngừng hành động',plain:true},hideInactive:true};
  }
  function visit(){join();}
  function prepareEntry(){if(!active)music.prepareSilently();}
  function startEntryMusic(){
    if(!active)return;
    audioReady=true;startAudio();
  }
  function enter({templeKey,templeName,templeEntered,player,room}){
    active=true;mailButton.classList.toggle('hidden',!templeKey);equippedCloud=player.templeEquippedCloud??null;name=player.name;if(!templeKey)progression={level:0,levelXp:0};updateVisitors(room.visitors);applySettings();
    preloadTempleShopImages();
    if(templeEntered){hud.hidden=false;toolbar.hidden=false;return;}
    const saved=templeKey?templeName:storage.get('an-lac-guest')?.name;
    entryState={templeKey,saved};entryAttempt++;
    $('templeEntryNameField').hidden=Boolean(saved);
    entryName.required=!saved;
    if(!entry.open)entryName.value='';
    $('templeEntryError').textContent='';
    $('templeEntrySubmit').disabled=false;
    hud.hidden=true;toolbar.hidden=true;
    getWorld()?.resetControls();
    if(!entry.open)entry.showModal();
    (saved?$('templeEntrySubmit'):entryName).focus();
  }
  entry.addEventListener('cancel',event=>event.preventDefault());
  $('templeEntryLeave').onclick=()=>$('homeBtn').click();
  entryForm.onsubmit=event=>{
    event.preventDefault();
    if(!entryState||$('templeEntrySubmit').disabled)return;
    const attempt=++entryAttempt,{templeKey,saved}=entryState;
    $('templeEntrySubmit').disabled=true;
    $('templeEntryError').textContent='';
    socket.timeout(5500).emit('temple:enter',{name:saved||entryName.value},(error,result)=>{
      if(attempt!==entryAttempt||!active)return;
      $('templeEntrySubmit').disabled=false;
      if(error||!result?.ok){
        $('templeEntryError').textContent=result?.error==='INVALID_TEMPLE_NAME'?'Nhập tên hợp lệ từ 2 đến 20 ký tự, có ít nhất một chữ cái.':
          'Chưa thể lưu tên hoặc vào chùa. Vui lòng thử lại.';
        if(!saved)entryName.focus();
        return;
      }
      name=result.name;updateProgress();
      let guest=storage.get('an-lac-guest');
      if(!templeKey){guest={id:guest?.id??(globalThis.crypto?.randomUUID?.()??String(Date.now())),name};storage.set('an-lac-guest',guest);}
      key='an-lac-journal-'+(templeKey??('guest-'+guest.id));
      const record=journal();record.name=name;record.lastVisit=Date.now();record.visits=[...(record.visits??[]).slice(-59),record.lastVisit];storage.set(key,record);
      entryState=null;entry.close();hud.hidden=false;toolbar.hidden=false;
      getWorld()?.focusControls();startAudio();visitReminder(record);
      if(result.welcome)toast(`Bạn nhận được ${result.welcome} Linh hương khi vào Chùa An Lạc lần đầu.`);
    });
  };
  function resetConnection(){entryAttempt++;resetView();shop.reset();view='';wishes.clear();requestPending=false;cancelPending=false;inputPending=false;activeToken='';}
  function leave(){
    if(!active)return;mailButton.classList.add('hidden');fishing.hidden=true;holdSources.clear();active=false;audioReady=false;resetConnection();
    audio.stop();music.setZone(false,0);hud.hidden=true;toolbar.hidden=true;rhythm.hidden=true;$('templeTask').hidden=true;close('templeModal');
    entryState=null;if(entry.open)entry.close();
    getWorld()?.setTemplePreferences(null);
  }
  let progression={level:0,levelXp:0},portraitCache=null;
  function accountPortrait(){
    const world=getWorld(),appearance=world?.local?.userData.avatarAppearance;
    if(!appearance)return null;
    const signature=JSON.stringify(appearance);
    if(portraitCache?.signature===signature)return portraitCache.url;
    const stage=node('div');
    try{
      world.createAvatarPreview(stage,appearance,{interactive:true});
      const {scene,camera,renderer,model}=world.preview;
      scene.background=new T.Color('#e9d6aa');
      const head=model.userData.head.getWorldPosition(new T.Vector3());
      camera.aspect=1;camera.fov=32;camera.updateProjectionMatrix();
      camera.position.set(head.x,head.y+.02,head.z+2.05);camera.lookAt(head);
      renderer.setSize(160,160,false);renderer.render(scene,camera);
      const url=renderer.domElement.toDataURL('image/png');
      portraitCache={signature,url};return url;
    }finally{world.disposeAvatarPreview();}
  }
  const mailButton=$('templeMailboxBtn'),mailBadge=$('templeMailBadge');
  function mailCount(count){mailBadge.hidden=!count;mailBadge.textContent=count||'';}
  async function mailboxRequest(command,id){
    const response=await fetch('/api/temple/mail',command?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({command,id})}:{cache:'no-store'});
    if(!response.ok)throw Error('MAIL_FAILED');return response.json();
  }
  async function showMailbox(command,id){
    try{
      const data=await mailboxRequest(command,id);mailCount(data.attention);if(!active)return;
      const container=node('div','','temple-mailbox'),buttons=node('div','','temple-buttons');
      buttons.append(button('Nhận tất',()=>showMailbox('all')),button('Xóa thư đã đọc',()=>showMailbox('deleteRead')));container.append(buttons);
      if(command==='all'||command==='deleteRead'||command==='claim')toast(command==='deleteRead'?'Đã xóa thư đủ điều kiện.':'Đã nhận phần thưởng khả dụng.');
      if(id&&command==='read'){
        const mail=data.items.find(e=>e.id===id);if(mail){
          container.append(button('← Hòm thư',()=>showMailbox()),node('strong',mail.title),node('small',mail.sender+' · '+date(mail.at)),node('p',mail.content));
          const reward=mail.reward??{};
          for(const [key,name] of [['copper','Đồng'],['silver','Bạc'],['xp','XP']])if(reward[key])container.append(node('p',`${reward[key]} ${name}`));
          for(const fruit of reward.fruits??[])container.append(node('p',`Quả ${fruit.fruitId} × ${fruit.quantity}`));
          for(const item of reward.items??[]){const product=templeProduct(item.itemId),row=node('div','','temple-mail-item');if(product){const image=node('img');image.alt='';showTempleShopImage(image,product,0);row.append(image);}row.append(node('span',`${item.name??product?.name??item.itemId} × ${item.quantity}`));container.append(row);}
          if(mail.claimedAt==null)container.append(button('Nhận phần thưởng',()=>showMailbox('claim',id),'temple-button primary'));
          display('mailbox','Hòm thư',container);return;
        }
      }
      const list=node('div');container.append(list);let shown=0;
      const appendPage=()=>{for(const mail of data.items.slice(shown,shown+30)){const card=button(mail.title,()=>showMailbox('read',mail.id),'temple-mail-card');card.append(node('small',mail.sender+' · '+date(mail.at)+(mail.claimedAt==null?' · Có quà chưa nhận':' · Đã nhận')));if(mail.claimedAt==null)card.classList.add('unread');list.append(card);}shown+=30;more.hidden=shown>=data.items.length;};
      const more=button('Xem thêm',appendPage);container.append(more);appendPage();
      if(!data.items.length)container.append(node('p','Chưa có thư.'));display('mailbox','Hòm thư',container);
    }catch{toast('Không thể mở hòm thư. Vui lòng thử lại.');}
  }
  mailButton.onclick=()=>showMailbox();
  function updateProgress(state){
    if(state)mailCount(state.mailAttention??0);
    if(state&&Number.isFinite(state.level))progression={level:state.level,levelXp:state.levelXp};
    const current=getWorld()?.local?.userData.name??name;
    const text='Cấp '+progression.level+' - '+new Intl.NumberFormat('vi-VN').format(progression.levelXp??0)+' XP';
    $('templeCharacterName').textContent=current;
    $('templePortrait').textContent=(current?.trim()[0]??'A').toUpperCase();
    $('templeProgression').textContent=text;$('templeVisitors').textContent=progression.level;
    if(view==='account'){
      const level=$('templeAccountProgress');if(level)level.textContent=text;
      const label=$('templeAccountName');if(label)label.textContent=current;
    }
  }
  function updateVisitors(){updateProgress();}
  function accountPanel(){
    updateProgress();
    const sheet=node('div','','temple-account-sheet'),profile=node('div','','temple-account-profile');
    const portrait=node('span',$('templePortrait').textContent,'temple-account-portrait');
    try{const uri=accountPortrait();if(uri){const img=node('img');img.src=uri;img.alt='';portrait.replaceChildren(img);}}catch{} 
    const content=node('div'),label=node('strong',$('templeCharacterName').textContent),level=node('small',$('templeProgression').textContent);
    label.id='templeAccountName';level.id='templeAccountProgress';content.append(label,level);
    profile.append(portrait,content);sheet.append(node('p','Thông tin nhân vật Chùa An Lạc','temple-caption'),profile);
    if(readProfile()){
      const input=node('input');input.value=$('templeCharacterName').textContent;input.maxLength=20;input.setAttribute('aria-label','Đổi tên nhân vật');
      const save=button('Lưu',()=>send({command:'rename',name:input.value},result=>{if(result?.ok){name=result.name;const record=journal();record.name=name;storage.set(key,record);updateProgress();toast('Đã lưu tên nhân vật.');}}));
      const row=node('div','','temple-buttons');row.append(input,save);
      sheet.append(node('strong','Đổi tên nhân vật'),row,button('Hồ sơ tài khoản',openAccount),button('Đăng xuất',signOut));
    }else sheet.append(button('Đăng nhập',openAccount));
    display('account','Tài khoản của bạn',sheet);
  }
  function sharingPanel(){
    const url=new URL('/?room=an-lac',location.origin).href,sheet=node('div','','temple-share-sheet');
    const input=node('input');input.value=url;input.readOnly=true;input.setAttribute('aria-label','Đường dẫn Chùa An Lạc');
    sheet.append(node('p','Gửi đường dẫn cho người thân, bạn bè để cùng thắp hương và thả đèn nguyện.'),
      button('Tạo ảnh khoe thành tích',()=>previewCard(null),'temple-button primary'),input,
      button('Chép đường dẫn',async()=>{
        try{await navigator.clipboard.writeText(url);toast('Đã chép đường dẫn.');}
        catch{input.select();if(document.execCommand('copy'))toast('Đã chép đường dẫn.');}
      },'temple-button primary'));
    if(navigator.share)sheet.append(button('Chia sẻ liên kết',async()=>{try{await navigator.share({title:'Chùa An Lạc',url});}catch{}}));
    display('share','Mời bạn cùng về Chùa An Lạc',sheet);
  }
  $('templeVisitors').onclick=accountPanel;
  function startAudio(){
    if(!audioReady)return;
    audio.settings(preferences);
    music.setZone(true,preferences.music?preferences.volume:0);
    music.play();
  }
  function applySettings(){
    getWorld()?.setTemplePreferences(preferences);
    startAudio();
  }
  function updateSettings(changes){
    preferences=templePreferences(changes,preferences);
    storage.set('an-lac-settings',preferences);applySettings();
  }
  function openSettings(){
    showTempleSettings({node,button,display,preferences,update:updateSettings,refresh:openSettings,guide:openGuide,
      account:accountPanel,share:sharingPanel,readProfile,restoreProfile,toast,journal:openJournal,toggleRobe,frameStats:()=>getWorld()?.templeFrameStats});
  }
  function toggleRobe(){
    send({command:'outfit'},result=>{if(result?.ok)toast(result.wearing?'Đã khoác áo lam.':'Đã trở về trang phục trước đó.');});
  }
  function visitReminder(record){
    if(!preferences.reminders)return;
    const localDay=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Ho_Chi_Minh',dateStyle:'short'});
    const days=new Set(record.visits.slice(0,-1).map(at=>localDay.format(at)));
    const today=Date.now();
    if(days.has(localDay.format(today)))return;
    let streak=1;
    while(days.has(localDay.format(today-streak*86_400_000)))streak++;
    const lunar=new Intl.DateTimeFormat('vi-VN-u-ca-chinese',{timeZone:'Asia/Ho_Chi_Minh',day:'numeric'});
    const fullMoon=lunar.formatToParts(today).some(part=>part.type==='day'&&part.value==='15');
    toast(`${fullMoon?'Hôm nay là ngày Rằm. ':''}Bạn đã viếng chùa ${streak} ngày liên tiếp.`);
  }
  function begin(id,extras={},done,onFailure){
    if(!active||requestPending)return;
    requestPending=true;
    send({command:'begin',id,...extras},result=>{
      const cancel=cancelPending;
      requestPending=false;cancelPending=false;if(!active)return;
      if(!result?.ok){onFailure?.(result);return;}
      if(cancel)send({command:'cancel'},null,true);
      if(result.wish)wishes.set(result.token,result.wish);
      if(done)done(result);else hide();
    });
  }
  function openWish(id){
    const lantern=id==='pond-lotus'||TEMPLE_STATIONS[id]?.kind==='lotus';
    const input=node('textarea');input.rows=4;input.maxLength=240;input.placeholder=lantern?'Nhập điều ước...':'Lời cầu an của bạn…';
    const count=node('small','0 / 120','temple-caption'),save=button(lantern?'Thả đèn':'Treo dải lụa',()=>{
      if(requestPending)return;
      save.disabled=true;
      begin(id,{wish:input.value},hide,result=>{
        if(lantern&&result?.error==='TEMPLE_NO_LANTERN')shop.open(null,'temple_lotus_lantern');
        else input.oninput();
      });
    },'temple-button primary');
    const actions=node('div','','temple-buttons');actions.append(save,button('Hủy',hide));
    if(!lantern)actions.append(button('Xem lời cầu an',()=>handleKey('R')));
    input.oninput=()=>{
      if([...input.value].length>120)input.value=[...input.value].slice(0,120).join('');
      count.textContent=`${[...input.value].length} / 120`;save.disabled=requestPending||!input.value.trim();
    };input.oninput();
    const field=node('label',lantern?'Viết điều ước của bạn':'Lời cầu an của bạn');field.append(input);
    display(lantern?'lantern-wish':'wish',lantern?'Thả đèn hoa đăng':TEMPLE_STATIONS[id].label,field,count,actions);input.focus();
  }
  function openActivity(id){
    if(!active||requestPending)return;
    if(TEMPLE_STATIONS[id]?.kind==='ribbon'){openWish(id);return;}
    if(id==='pond-lotus'||TEMPLE_STATIONS[id]?.kind==='lotus'){
      requestPending=true;
      send({command:'lanternStock',id},result=>{
        requestPending=false;
        if(!active||!result?.ok||visible())return;
        if(result.quantity>0||result.free)openWish(id);
        else{toast(labels.TEMPLE_NO_LANTERN);shop.open(null,'temple_lotus_lantern');}
      });
      return;
    }
    if(TEMPLE_STATIONS[id]?.kind==='garden'){shop.open(id);return;}
    const kind=TEMPLE_STATIONS[id]?.kind??id,sku={incense:'temple_incense',hallIncense:'temple_incense',candle:'temple_beeswax',flowers:'temple_patriarch_flowers'}[kind];
    begin(id,{},null,result=>{
      if(result?.error==='TEMPLE_NO_INCENSE'){
        display('incense-stock','Linh hương',node('p',labels.TEMPLE_NO_INCENSE),
          button('Mở cửa hàng',()=>shop.open(null,'temple_incense'),'temple-button primary'));
      }else if(sku&&result?.error==='TEMPLE_NO_OFFERING')shop.open(null,sku);
    });
  }
  function useOffering(item){
    if(requestPending||!active)return;
    if(item.kind==='garden'){
      const point=getWorld()?.local?.position;
      const id=Object.keys(TEMPLE_STATIONS).find(id=>{
        const spot=TEMPLE_STATIONS[id];
        return point&&spot.kind==='garden'&&(Math.hypot(point.x-spot.x,point.z-spot.z)<=spot.radius||TEMPLE_PLANT_GARDENS.some(g=>g.id===id&&templeGardenNear(g,point)));
      });
      if(id)shop.open(id,null,true);
      else toast('Đến lối vào vườn để trồng cây.');
      return;
    }
    const kind={beeswax:'candle',patriarch_flowers:'flowers'}[item.key];
    if(kind){
      requestPending=true;
      send({command:'useOffering',kind},result=>{
        requestPending=false;if(result?.ok)hide();
      });
      return;
    }
    const point=getWorld()?.local?.position;
    if(!point)return;
    const lantern=item.key==='lotus_lantern';
    if(lantern){
      hide();
      if(templePondWalkway(point))openActivity('pond-lotus');
      else toast('Đến lối đá quanh hồ cá để thả đèn hoa đăng.');
      return;
    }
    const nearest=Object.entries(TEMPLE_STATIONS).filter(([id])=>!!templeIncenseSite(id))
      .map(([id,spot])=>({id,range:spot.radius,distance:Math.hypot(point.x-spot.x,point.z-spot.z)}))
      .filter(spot=>spot.distance<spot.range).sort((a,b)=>a.distance-b.distance)[0];
    if(!nearest){hide();toast('Đến lư hương và dùng phím T hoặc nút Thắp hương.');return;}
    hide();openActivity(nearest.id);
  }
  function tapRhythm(){send({command:'rhythm'},result=>{if(result?.ok)$('templeRhythmFeedback').textContent=result.feedback;},true);}
  function beat(event){
    if(!active)return;
    const world=getWorld(),avatar=event.playerId===getPlayerId()?world.local:world.remote.get(event.playerId),action=avatar?.userData.meditation?.action;
    if(!action||event.hitAt<=(action.hitAt??0))return;
    avatar.userData.meditation.action={...action,hitAt:event.hitAt};
  }
  function completed(event){
    if(!active)return;
    if(event?.error){toast(labels[event.error]??'Chưa thể lưu hoạt động.');return;}
    if(event.kind==='sweep'){toast('Đã quét lá xong.');return;}
    if(event.kind==='fishing')return;
    if(event.kind==='planting'){toast('Đã trồng cây.');return;}
    if(event.kind==='candle'||event.kind==='flowers'){toast(event.kind==='candle'?'Đã thắp nến.':'Đã dâng hoa.');return;}
    if(!Object.hasOwn(kinds,event?.kind))return;
    const data=journal();if(data.entries.some(entry=>entry.id===event.id))return;
    const entry={...event,wish:event.ribbon?.wish??event.wish??wishes.get(event.id)};wishes.delete(event.id);
    data.entries=[entry,...data.entries].slice(0,180);
    if(event.kind==='incense')data.incense+=event.count;
    if(event.kind==='rhythm'){data.best=Math.max(data.best??0,event.score);toast(`Tâm an ${event.score} / 100. Chúc bạn một ngày an lạc.`);}
    storage.set(key,data);
    if(event.kind==='fortune'){
      display('fortune-result','Lời nhắn đầu năm',node('p',event.text),node('small','Mang tính giải trí','temple-caption'),button('Xem sổ cầu an',openJournal));
    }
    if(event.kind==='ribbon'||event.kind==='lotus')toast('Đã lưu lời cầu an vào sổ của bạn.');
  }
  function openJournal(){
    const record=journal(),entries=node('ol','','temple-entries'),actions=node('div','','temple-buttons');
    for(const entry of record.entries){
      const li=node('li');li.append(node('strong',kinds[entry.kind]),node('small',date(entry.at),'temple-caption'));
      const text=entry.wish||entry.text||(entry.kind==='rhythm'?`Tâm an ${entry.score} / 100`:entry.count?`${entry.count} nén hương`:'');
      if(text)li.append(node('p',text));
      if(entry.wish)li.append(button('Làm ảnh từ lời này',()=>previewCard(entry)));
      entries.append(li);
    }
    actions.append(button('Tạo ảnh cầu an',()=>previewCard()),button('Xóa dữ liệu',()=>{
      display('delete','Xóa sổ cầu an?',node('p','Các lời cầu an, quẻ, điểm và lượt viếng đã lưu trên thiết bị sẽ bị xóa.'),
        button('Giữ lại',openJournal),button('Xóa sổ',()=>{storage.set(key,{name,entries:[],incense:0,best:null});openJournal();},'temple-button primary'));
    }));
    display('journal','Sổ cầu an của tôi',node('p',name),node('p',`${record.incense} nén hương · Tâm an cao nhất ${record.best??'—'} / 100`,'temple-caption'),
      ...(record.lastVisit?[node('p',`Ghé gần nhất ${date(record.lastVisit)}`,'temple-caption')]:[]),actions,
      record.entries.length?entries:node('p','Sổ của bạn chưa có hoạt động nào.'));
  }
  function previewCard(entry){
    const canvas=node('canvas'),image=node('img');canvas.width=1080;canvas.height=1350;
    image.alt='Ảnh cầu an Chùa An Lạc';image.className='temple-card';
    const record=journal();
    const choice=label=>{const line=node('label','','temple-card-include'),box=node('input');box.type='checkbox';
      line.append(box,document.createTextNode(label));return {line,box};};
    const wish=choice('Hiện lời cầu an đã chọn'),displayName=choice('Hiện tên nhân vật của tôi'),score=choice('Hiện điểm Tâm an cao nhất');
    const ctx=canvas.getContext('2d');let background;
    function capture(){
      const {renderer,scene,local,remote}=getWorld(),camera=new T.PerspectiveCamera(53,1080/790,.1,155);
      const avatars=[local,...remote.values()].filter(Boolean).map(avatar=>[avatar,avatar.visible]);
      camera.position.set(TEMPLE_GATE_X-12,20,-16);camera.lookAt(TEMPLE_POND.x-5,2.7,0);
      const target=new T.WebGLRenderTarget(1080,790,{colorSpace:T.SRGBColorSpace}),previous=renderer.getRenderTarget();
      try{
        for(const [avatar] of avatars)avatar.visible=false;
        renderer.setRenderTarget(target);renderer.render(scene,camera);
        const pixels=new Uint8Array(1080*790*4);renderer.readRenderTargetPixels(target,0,0,1080,790,pixels);
        const flipped=ctx.createImageData(1080,790),stride=1080*4;
        for(let row=0;row<790;row++)flipped.data.set(pixels.subarray(row*stride,(row+1)*stride),(789-row)*stride);
        background=flipped;
      }finally{for(const [avatar,wasVisible] of avatars)avatar.visible=wasVisible;renderer.setRenderTarget(previous);target.dispose();}
    }
    function paint(){
      if(!background)capture();ctx.putImageData(background,0,0);
      ctx.fillStyle='#211b1d';ctx.fillRect(0,790,1080,560);ctx.strokeStyle='#caab77';ctx.lineWidth=2;ctx.strokeRect(34,35,1012,1280);
      ctx.textAlign='center';ctx.fillStyle='#f3d99c';ctx.font='700 63px system-ui';ctx.fillText('CHÙA AN LẠC',540,922,936);
      ctx.fillStyle='#f1e5d4';ctx.font='500 38px system-ui';const text=wish.box.checked&&entry?.wish?entry.wish:'Chúc bạn và những người thương luôn bình an.';
      let content='',y=1020;
      for(const word of text.split(/\s+/)){
        const next=content?`${content} ${word}`:word;
        if(content&&ctx.measureText(next).width>870){ctx.fillText(content,540,y,870);content=word;y+=52;}else content=next;
      }
      if(content)ctx.fillText(content,540,y,870);
      ctx.fillStyle='#f4dbb8';ctx.font='500 28px system-ui';
      const parts=[displayName.box.checked?name:null,score.box.checked?`Tâm an ${record.best} / 100`:null].filter(Boolean);
      if(parts.length)ctx.fillText(parts.join('  ·  '),540,1197,930);
      ctx.fillStyle='#c9ad84';ctx.font='500 23px system-ui';ctx.fillText('HOMEGROUND PARTY',540,1260);
      image.src=canvas.toDataURL('image/png');
    }
    const share=(native=false)=>canvas.toBlob(async blob=>{
      if(!blob||!active||!visible()||view!=='card')return;
      const file=new File([blob],'chua-an-lac.png',{type:'image/png'});
      if(native&&navigator.canShare?.({files:[file]})){
        try{await navigator.share({files:[file],title:'Chùa An Lạc'});return;}catch(error){if(error.name==='AbortError')return;}
      }
      if(cardUrl)URL.revokeObjectURL(cardUrl);cardUrl=URL.createObjectURL(blob);const anchor=node('a');anchor.href=cardUrl;anchor.download=file.name;anchor.click();
    },'image/png');
    const actions=node('div','','temple-buttons');actions.append(button('Về sổ',openJournal),button('Tải PNG',()=>share()),button('Chia sẻ',()=>share(true),'temple-button primary'));
    display('card','Ảnh cầu an',displayName.line,...(entry?.wish?[wish.line]:[]),...(record.best!=null?[score.line]:[]),image,actions);
    for(const choice of [wish,displayName,score])choice.box.onchange=paint;
    try{paint();}catch{toast('Chưa thể tạo ảnh cầu an trên trình duyệt này.');}
  }
  function tick(){
    if(!active)return;audio.tick();
    if(!visible()&&view){resetView();view='';}
    const activity=localActivity(),panel=$('templeTask'),timeNow=now();
    if(activeToken!==activity?.token){if(activeToken)wishes.delete(activeToken);activeToken=activity?.token??'';}
    refreshFishing(activity,timeNow);
    const showing=activity&&activity.kind!=='fishing'&&!visible();
    panel.hidden=!showing;
    if(showing){
      const {kind}=activity,touch=matchMedia('(any-pointer: coarse)').matches;
      let status='',hint=touch?'':'Q để dừng',progress=null,zone=null;
      if(activity.returnAt)status=['prayer','patriarch'].includes(kind)?'Đang trở về tư thế đứng':'Đang kết thúc';
      else if(kind==='sweep'){
        status=`${Math.ceil(Math.max(0,activity.endAt-timeNow)/1000)} giây`;
        progress=(timeNow-activity.startedAt)/TEMPLE_SWEEP_MS;
      }else if(kind==='fortune'){
        status=activity.resultAt?'Đã rút một thẻ':timeNow<activity.arriveAt+1050?'Đang cầm ống quẻ':'Lắc ống quẻ';
        progress=activity.progress??0;zone=TEMPLE_SHAKE_TARGET;
        hint=touch?'Bấm Lắc quẻ':'Bấm Space để lắc · Q để dừng';
      }else status=timeNow<activity.arriveAt?'Đang đến vị trí':kind==='planting'?'Đang trồng hạt giống':'Đang thực hiện';
      const title=kind==='prayer'?'Cầu nguyện, lạy nhẹ':kind==='patriarch'?'Bái Tổ Sư':kind==='lotus'?'Thả đèn hoa đăng':TEMPLE_STATIONS[activity.id]?.label??'Trồng cây';
      for(const [id,text] of [['templeTaskName',title],['templeTaskStatus',status],['templeTaskHint',hint]]){
        const element=$(id);if(element.textContent!==text)element.textContent=text;
      }
      const meter=$('templeTaskMeter');meter.hidden=progress==null;meter.classList.toggle('has-zone',zone!=null);
      const percent=Math.round(100*Math.max(0,Math.min(1,progress??0)));
      meter.style.setProperty('--zone',`${(zone??1)*100}%`);meter.style.setProperty('--progress',`${percent}%`);
      meter.setAttribute('aria-valuenow',String(percent));
    }
    const session=getWorld()?.local?.userData.meditation,action=session?.action;
    const age=now()-(action?.activeAt??Infinity),playing=session?.kind==='fish'&&action?.manual&&action.stopAt==null&&age>=0&&age<TEMPLE_RHYTHM_MS;
    rhythm.hidden=!playing;
    if(playing){
      const bar=$('templeRhythmProgress');bar.value=Math.max(0,age)%TEMPLE_BEAT;
      const time=$('templeRhythmTime'),value=`${Math.ceil((TEMPLE_RHYTHM_MS-Math.max(0,age))/1000)} giây`;
      if(time.textContent!==value)time.textContent=value;
    }else if($('templeRhythmFeedback').textContent)$('templeRhythmFeedback').textContent='';
  }
  modal.querySelector('[data-temple-close]').onclick=()=>{
    hide();
  };
  $('templeRhythmTap').onclick=tapRhythm;
  setInterval(tick,55);
  const play=(kind,point,meta)=>{
    audio.play(kind,point,meta);
    if(kind==='bell'&&active&&storage.get('an-lac-haptics')===true&&Math.hypot(getWorld().local.position.x-point.x,getWorld().local.position.z-point.z)<6)navigator.vibrate?.(40);
  };
  return {visit,enter,leave,resetConnection,prepareEntry,startEntryMusic,updateVisitors,updateProgress,openActivity,tapRhythm,beat,completed,play,stopSound:audio.stopToken,startAudio,handleKey,releaseFishingKey,touchActivity,ribbonContext,ritualContext,stationAvailable,
    isEntryOpen:()=>entry.open,openSettings,openShop:shop.open,openWardrobe:()=>shop.open(null,null,true),
    updateInventory:shop.updateInventory,updateGear:state=>{equippedCloud=state.gear?.cloud??null;shop.updateGear(state);}};
}
