const textEntry='input:not([type]),input:is([type="text"],[type="search"],[type="url"],[type="email"],[type="tel"],[type="password"],[type="number"]),textarea,[contenteditable]:not([contenteditable="false"])';
const gameplayKeys=new Set(['KeyW','KeyA','KeyS','KeyD','KeyE','KeyQ','KeyR','Space','Escape',
  'ArrowUp','ArrowLeft','ArrowDown','ArrowRight','ShiftLeft','ShiftRight','ControlLeft','ControlRight']);

const zoomPaths={zoomIn:'M5 12h14M12 5v14',zoomOut:'M5 12h14'};

// Choose the closest free rectangle to the preferred bottom corner. Candidates
// are the viewport edges and the edges of the visible temple overlays.
function templeControlPosition(bounds,width,height,obstacles,side){
  const gap=8,preferredX=side==='left'?bounds.left:bounds.right-width,preferredY=bounds.bottom-height;
  const xs=[preferredX,bounds.left,bounds.right-width],ys=[preferredY,bounds.top];
  for(const r of obstacles){xs.push(r.left-width-gap,r.right+gap);ys.push(r.top-height-gap,r.bottom+gap);}
  let best=null,bestScore=Infinity;
  for(const x of xs)for(const y of ys){
    if(x<bounds.left||x+width>bounds.right||y<bounds.top||y+height>bounds.bottom)continue;
    if(obstacles.some(r=>x<r.right+gap&&x+width>r.left-gap&&y<r.bottom+gap&&y+height>r.top-gap))continue;
    const score=Math.hypot(x-preferredX,y-preferredY);
    if(score<bestScore){best={x,y};bestScore=score;}
  }
  return best;
}

export function mountMobileControls(root,world,{isAvailable,isBlocked,readState,run}){
  function group(parent,name){
    const element=document.createElement('div');
    element.className=name;parent.append(element);return element;
  }
  const left=group(root,'touch-left'),right=group(root,'touch-right');
  right.hidden=true;
  const equipment=group(left,'touch-equipment'),context=group(left,'touch-context');
  const movement=group(left,'touch-movement'),zoom=group(movement,'touch-zoom');
  const stick=group(movement,'touch-stick');
  stick.setAttribute('role','group');stick.setAttribute('aria-label','Joystick di chuyển');
  stick.addEventListener('pointerdown',event=>{
    if(event.pointerType==='touch'&&world.sceneTouch.startStick(event,stick.getBoundingClientRect()))event.preventDefault();
  });
  stick.addEventListener('pointermove',world.sceneTouch.updateStick);
  for(const type of ['pointerup','pointercancel','lostpointercapture'])stick.addEventListener(type,world.sceneTouch.finishStick);
  world.onTouchStick=input=>{
    stick.style.setProperty('--stick-x',(input?.x??0)+'px');
    stick.style.setProperty('--stick-y',(input?.y??0)+'px');
    stick.toggleAttribute('data-fast',Boolean(input?.fast));
  };
  context.setAttribute('role','group');context.setAttribute('aria-label','Tương tác');
  zoom.setAttribute('role','group');zoom.setAttribute('aria-label','Thu phóng camera');
  const equipped=['returnEventChair','oxygenControls'].map(id=>{
    const element=document.getElementById(id);
    return {element,parent:element.parentNode,next:element.nextSibling};
  });
  const taps=new Map();
  let active=false,refreshFrame=0,inputMode=null,lastTouch=-Infinity;
  const isPlaying=()=>active&&isAvailable()&&!isBlocked()&&!document.activeElement?.closest(textEntry)&&!document.hidden;
  const coarse=matchMedia('(any-pointer: coarse)'),fine=matchMedia('(any-pointer: fine)');
  const primaryTouch=matchMedia('(pointer: coarse)');
  const prefersTouch=()=>navigator.maxTouchPoints>0||coarse.matches;

  function bindTouchTap(element,activate){
    let ignoreClickUntil=0;
    element.addEventListener('pointerdown',event=>{
      if(event.pointerType!=='touch'||!isPlaying()||element.disabled||element.hasAttribute('data-touch-press'))return;
      event.preventDefault();event.stopPropagation();ignoreClickUntil=performance.now()+750;
      world.sceneTouch.share();
      taps.set(event.pointerId,{element,x:event.clientX,y:event.clientY,label:element.title,key:element.dataset.contextKey});element.setAttribute('data-touch-press','');
      element.setPointerCapture(event.pointerId);
    });
    element.addEventListener('pointermove',event=>{
      const start=taps.get(event.pointerId);
      if(start?.element===element&&Math.hypot(event.clientX-start.x,event.clientY-start.y)>12)start.dragged=true;
    });
    const finish=(event,tap)=>{
      const start=taps.get(event.pointerId);
      if(start?.element!==element)return;
      taps.delete(event.pointerId);element.removeAttribute('data-touch-press');
      ignoreClickUntil=performance.now()+750;
      if(!tap||start.dragged||!isPlaying()||element.disabled||element.hidden||element.closest('[hidden]')||start.label!==element.title||
        start.key!==element.dataset.contextKey||Math.hypot(event.clientX-start.x,event.clientY-start.y)>12)return;
      const r=element.getBoundingClientRect();
      if(event.clientX>=r.left&&event.clientX<=r.right&&event.clientY>=r.top&&event.clientY<=r.bottom)activate();
    };
    element.addEventListener('pointerup',event=>finish(event,true));
    for(const type of ['pointercancel','lostpointercapture'])element.addEventListener(type,event=>finish(event,false));
    element.addEventListener('click',event=>{
      if(event.pointerType!=='touch'&&!event.sourceCapabilities?.firesTouchEvents&&
        !(event.detail>0&&performance.now()<ignoreClickUntil))return;
      event.stopImmediatePropagation();event.preventDefault();
    },true);
  }

  function button(parent,command,label,key){
    const element=document.createElement('button');
    element.type='button';element.className='touch-button';element.dataset.touchCommand=command;
    element.title=label;element.setAttribute('aria-label',label);
    if(key)element.textContent=key;
    if(zoomPaths[command])element.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+zoomPaths[command]+'"/></svg>';
    bindTouchTap(element,()=>run(command));
    element.onclick=()=>{if(isPlaying()&&!element.disabled)run(command);};
    parent.append(element);return element;
  }
  const ctxQ=button(context,'exit','Q · Đứng dậy hoặc rời tương tác','Q');
  const pray=button(context,'prostration','Quỳ lạy Phật','Quỳ lạy Phật');
  const standingPrayer=button(context,'prayer','Cầu nguyện, lạy nhẹ','Cầu nguyện, lạy nhẹ');
  const patriarch=button(context,'patriarch','Bái Tổ Sư','Bái Tổ Sư');
  pray.hidden=true;
  pray.setAttribute('data-context-label','');
  standingPrayer.setAttribute('data-context-label','');
  patriarch.setAttribute('data-context-label','');
  const ctxE=button(context,'interact','E · Tương tác','E');
  button(zoom,'zoomIn','Phóng to camera');
  button(zoom,'zoomOut','Thu nhỏ camera');
  for(const id of ['returnEventChair','oxygenBreathing','oxygenReturn']){
    const element=document.getElementById(id);
    bindTouchTap(element,()=>element.click());
  }
  root.addEventListener('contextmenu',event=>event.preventDefault());

  function cancel(){
    const pressed=[...taps.entries()];taps.clear();
    for(const [id,{element}] of pressed){
      element.removeAttribute('data-touch-press');
      if(element.hasPointerCapture(id))element.releasePointerCapture(id);
    }
    world.cancelTouchCamera();
  }
  function queueRefresh(){
    if(refreshFrame)return;
    refreshFrame=requestAnimationFrame(()=>{refreshFrame=0;refresh();});
  }
  function setActive(next){
    if(active===next)return;
    active=next;
    cancel();
    if(active)world.clearKeyboardInput();
    document.body.classList.toggle('touch-input',active);
    for(const {element,parent,next:after} of equipped){
      if(active)equipment.append(element);
      else parent.insertBefore(element,after);
    }
    if(active)queueRefresh();else root.hidden=true;
  }

  function labelContext(element,shortcut,fallback,state,hideInactive){
    const plain=Boolean(state?.plain),caption=state?.label||fallback;
    const label=plain?caption:`${shortcut} · ${caption}`;
    const content=plain?caption:shortcut;
    if(element.textContent!==content)element.textContent=content;
    element.toggleAttribute('data-context-label',plain);
    element.hidden=Boolean(hideInactive&&!state);
    if(element.title!==label){
      element.title=label;element.setAttribute('aria-label',label);
    }
    element.toggleAttribute('data-contextual',Boolean(state));
    element.disabled=Boolean(state?.disabled);
    const contextKey=state?.key??'';
    if(element.dataset.contextKey!==contextKey)element.dataset.contextKey=contextKey;
  }

  const docks=[...document.querySelectorAll('.cinema-bottom-bar,#plazaControls,#app .bottom-links,#restoreFunctions')];
  const roomHeader=document.querySelector('.cinema-top');
  const functionRail=document.getElementById('functionRail');
  const seatStatus=document.querySelector('.cinema-bottom'),chat=document.getElementById('floatingChatMessages');
  const caption=document.getElementById('mediaCaption');
  const templeToolbar=document.getElementById('templeToolbar');
  const templeBoardPanel=document.querySelector('.board-game-panel');
  const templeOverlays=[...document.querySelectorAll('#templeHud,#app .topbar nav,#templeFishing,#templeFishing button,#templeRhythm,#templeRhythm button,#templeTask,#templePrayerPrompt,#templePrayerPrompt button,#actionMenu,#cameraHelpPanel,#chatBox,.board-game-panel')];
  function visible(element){
    return element.getClientRects().length>0&&getComputedStyle(element).visibility==='visible';
  }
  function fitTemple(){
    const viewport=window.visualViewport,rect=root.getBoundingClientRect(),style=getComputedStyle(root),gap=8;
    const bounds={left:Math.max(rect.left+(parseFloat(style.paddingLeft)||0),viewport?.offsetLeft??0)+gap,
      top:Math.max(rect.top+(parseFloat(style.paddingTop)||0),viewport?.offsetTop??0)+gap,
      right:Math.min(rect.right-(parseFloat(style.paddingRight)||0),(viewport?.offsetLeft??0)+(viewport?.width??innerWidth))-gap,
      bottom:Math.min(rect.bottom-(parseFloat(style.paddingBottom)||0),(viewport?.offsetTop??0)+(viewport?.height??innerHeight))-gap};
    if(templeToolbar&&visible(templeToolbar))bounds.bottom=Math.min(bounds.bottom,templeToolbar.getBoundingClientRect().top-gap);
    const obstacles=[...templeOverlays,...docks].filter(visible).map(el=>el.getBoundingClientRect()).filter(r=>r.width>0&&r.height>0);
    for(const [group,side] of [[left,'left'],[right,'right']]){
      const {width,height}=group.getBoundingClientRect();
      if(!width||!height)continue;
      const point=templeControlPosition(bounds,width,height,obstacles,side)??{
        x:side==='left'?bounds.left:Math.max(bounds.left,bounds.right-width),y:Math.max(bounds.top,bounds.bottom-height)};
      root.style.setProperty(`--temple-touch-${side}-x`,`${point.x-rect.left}px`);
      root.style.setProperty(`--temple-touch-${side}-y`,`${point.y-rect.top}px`);
      obstacles.push({left:point.x,top:point.y,right:point.x+width,bottom:point.y+height});
    }
  }
  function fit(){
    if(!active)return;
    const bottomEdges=docks.filter(visible).map(element=>innerHeight-element.getBoundingClientRect().top);
    const viewport=window.visualViewport;
    const obscured=viewport?innerHeight-viewport.height-viewport.offsetTop:0;
    const bottom=Math.max(0,obscured,...bottomEdges);
    root.style.setProperty('--touch-dock-bottom',Math.ceil(bottom)+'px');
    const templeActions=document.getElementById('templeFishing');
    if(templeActions&&templeToolbar&&world.mode==='an-lac'){
      const toolbarBottom=visible(templeToolbar)?innerHeight-templeToolbar.getBoundingClientRect().top:0;
      templeActions.style.setProperty('--temple-action-bottom',Math.ceil(Math.max(obscured,toolbarBottom)+12)+'px');
    }
    const railClearance=world.mode==='cinema'&&visible(functionRail)?innerWidth-functionRail.getBoundingClientRect().left+8:0;
    root.style.setProperty('--touch-rail-clearance',Math.ceil(railClearance)+'px');
    if(visible(roomHeader))seatStatus.style.setProperty('--touch-seat-top',Math.ceil(roomHeader.getBoundingClientRect().bottom+7)+'px');
    if(!root.hidden){
      if(root.classList.contains('temple-touch-controls'))fitTemple();
      const controlTop=Math.min(left.getBoundingClientRect().top,right.hidden?Infinity:right.getBoundingClientRect().top);
      const aboveControls=Math.ceil(innerHeight-controlTop+7)+'px';
      chat.style.setProperty('--touch-overlay-bottom',aboveControls);
      caption.style.setProperty('--touch-overlay-bottom',aboveControls);
    }
  }

  function refresh(contextAction){
    if(!isPlaying()){
      root.hidden=true;
      if(active)cancel();
      return;
    }
    // The board game is a modal interaction surface. Hide world movement and
    // camera controls while it owns the screen, then restore them on close.
    if(world.mode==='an-lac'&&templeBoardPanel&&visible(templeBoardPanel)){
      if(!root.hidden)cancel();
      root.hidden=true;
      return;
    }
    const cinema=world.mode==='cinema',temple=world.mode==='an-lac',usesRight=cinema||temple;
    const changedMode=root.classList.contains('temple-touch-controls')!==temple||root.classList.contains('cinema-touch-controls')!==cinema;
    if((context.parentNode===right)!==usesRight){
      if(usesRight)right.append(context,equipment);
      else left.prepend(equipment,context);
    }
    right.hidden=!usesRight;
    root.classList.toggle('cinema-touch-controls',cinema);
    root.classList.toggle('temple-touch-controls',temple);
    const needsFit=root.hidden||changedMode;
    if(root.hidden)root.hidden=false;
    const state=readState(contextAction);
    if(cinema)right.toggleAttribute('data-active-exit',!!state.exit);
    labelContext(ctxE,'E','Tương tác',state.interact,state.hideInactive);
    labelContext(ctxQ,'Q','Đứng dậy hoặc rời tương tác',state.exit,state.hideInactive);
    pray.hidden=!state.prostration;
    standingPrayer.hidden=!state.prayer;patriarch.hidden=!primaryTouch.matches||!state.patriarch;
    if(state.prayer&&standingPrayer.textContent!==state.prayer){standingPrayer.textContent=state.prayer;standingPrayer.setAttribute('aria-label',state.prayer);}
    if(!pray.hidden){const label=typeof state.prostration==='string'?state.prostration:'Quỳ lạy Phật';if(pray.textContent!==label)pray.textContent=label;pray.setAttribute('aria-label',label);}
    stick.toggleAttribute('data-fast',Boolean(world.touchStick?.fast&&world.canTouchSprint()&&!world.sprintSuppressed));
    if(needsFit)fit();
  }

  function selectInput(mode){
    inputMode=mode;
    setActive(mode==='touch');
  }

  function fromMouse(event){
    if(!event.isTrusted||event.sourceCapabilities?.firesTouchEvents)return false;
    // A tap can also produce mouse events on browsers without sourceCapabilities.
    return fine.matches&&(Boolean(event.sourceCapabilities)||performance.now()-lastTouch>800);
  }

  document.addEventListener('pointerdown',event=>{
    if(event.pointerType==='touch'){
      lastTouch=performance.now();selectInput('touch');
    }else if(event.pointerType==='pen'||event.pointerType==='mouse'&&fromMouse(event))selectInput('physical');
  },true);
  document.addEventListener('pointermove',event=>{
    if(event.pointerType==='touch')lastTouch=performance.now();
    else if(active&&event.pointerType==='mouse'&&(event.movementX||event.movementY)&&fromMouse(event))selectInput('physical');
  },{capture:true,passive:true});
  for(const type of ['pointerup','pointercancel'])document.addEventListener(type,event=>{
    if(event.pointerType==='touch')lastTouch=performance.now();
  },{capture:true,passive:true});
  document.addEventListener('keydown',event=>{
    if(event.isTrusted&&gameplayKeys.has(event.code)&&!event.isComposing&&!event.target?.closest?.(textEntry))selectInput('physical');
  },true);
  document.addEventListener('wheel',event=>{if(fromMouse(event))selectInput('physical');},{capture:true,passive:true});
  document.addEventListener('focusin',event=>{
    if(event.target.closest?.(textEntry)){cancel();refresh();}
  });
  document.addEventListener('focusout',queueRefresh);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)cancel();queueRefresh();});
  window.addEventListener('blur',cancel);
  const onViewportChange=()=>{fit();queueRefresh();};
  window.addEventListener('resize',onViewportChange);
  window.visualViewport?.addEventListener('resize',onViewportChange);
  window.visualViewport?.addEventListener('scroll',onViewportChange);
  matchMedia('(orientation: portrait)').addEventListener('change',()=>{cancel();fit();queueRefresh();});
  coarse.addEventListener('change',()=>{if(!inputMode)setActive(prefersTouch());});
  const sizes=new ResizeObserver(fit);
  for(const element of [...docks,roomHeader,functionRail,left,right,templeToolbar,...templeOverlays].filter(Boolean))sizes.observe(element);
  const display=new MutationObserver(()=>{
    if(root.closest('.functions-hidden'))cancel();
    fit();queueRefresh();
  });
  for(const element of document.querySelectorAll('dialog,.modal,#app,#cinemaPanel,#seatMap,#chatBox,#queueModal,#ownerPanel,#optionsPanel,#actionMenu,#cameraHelpPanel,#icuPanel,#icuBoardPanel,.board-game-panel')){
    display.observe(element,{attributes:true,attributeFilter:['class','open']});
  }
  for(const element of [templeToolbar,...templeOverlays].filter(Boolean))display.observe(element,{attributes:true,attributeFilter:['class','hidden','open']});
  setActive(prefersTouch());
  world.touchInputAllowed=isPlaying;
  world.touchButtonPressed=()=>taps.size>0;
  world.onControlsReset=cancel;
  return {refresh,cancel};
}

