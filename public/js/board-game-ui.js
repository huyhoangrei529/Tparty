import {BOARD_GAME_NAMES,BOARD_GAME_LEVELS,BOARD_TABLES,nearbyBoardTable} from './board-game-layout.js';
const xiangqi=[{k:'帥',a:'仕',e:'相',h:'馬',r:'車',c:'炮',s:'兵'},{k:'將',a:'士',e:'象',h:'馬',r:'車',c:'砲',s:'卒'}];
const chess={k:'♚',q:'♛',r:'♜',b:'♝',n:'♞',p:'♟'};
const errors={MATCH_INIT_FAILED:'Chưa thể khởi tạo ván cờ. Vui lòng thử lại.',ALL_TABLES_OCCUPIED:'Tất cả bàn cờ đang được sử dụng. Vui lòng thử lại sau.',DUPLICATE_CONFIRMATION:'Yêu cầu xác nhận đã được xử lý.',DRAW_TOO_EARLY:'Hai bên phải đi ít nhất một nước.',INVALID_DRAW_CLAIM:'Yêu cầu hòa không hợp lệ; đối thủ được cộng 2 phút nếu có đồng hồ.',AUTH_REQUIRED:'Hãy đăng nhập.',TEMPLE_ENTRY_REQUIRED:'Hãy vào chùa trước.',TABLE_BUSY:'Bàn đã có người.',TABLE_UNAVAILABLE:'Bàn chưa có trận để xem.',TOO_FAR_OR_BUSY:'Hãy đứng gần bàn và kết thúc hoạt động hiện tại.',BUSY:'Bạn đang tham gia hoạt động khác.',INVALID_CONFIG:'Thiết lập ván cờ không hợp lệ.',INVITATION_EXPIRED:'Lời mời đã hết hiệu lực.',SPECTATORS_FULL:'Đã hết ghế khán giả.',SPECTATOR:'Khán giả chỉ có thể theo dõi.',RATE_LIMIT:'Bạn thao tác quá nhanh.',CHAT_RESTRICTED:'Bạn đang bị hạn chế trò chuyện.',STALE_SESSION:'Phiên chơi đã thay đổi.',STALE_POSITION:'Thế cờ đã thay đổi.',MATCH_NOT_ACTIVE:'Trận đấu đã kết thúc.',NOT_YOUR_TURN:'Chưa đến lượt bạn.',ILLEGAL_MOVE:'Nước đi không hợp lệ.',HINT_UNAVAILABLE:'Không còn lượt gợi ý.',HINT_EXPIRED:'Thế cờ đã thay đổi, chưa trừ lượt gợi ý.',NOT_SEATED:'Bạn chưa ngồi vào bàn.',OPPONENT_LEFT:'Đối thủ đã rời bàn.',INVALID_SCORE:'Không thể xác nhận điểm.',USE_RESUME_TO_DISPUTE:'Hãy tiếp tục ván để xác định lại quân chết.',SCORING_PENDING:'Máy đang tính điểm.',KATAGO_REQUIRED:'Cần KataGo để chơi cấp Kiện tướng cờ vây.',RAPFI_REQUIRED:'Cần Rapfi để chơi cấp Kiện tướng cờ caro.'};
const reason={'adjudication-required':'Cần trọng tài xác định kết quả','natural-draw':'Hòa theo giới hạn nước','dead-position':'Thế cờ không thể thắng',checkmate:'Chiếu hết','stalemate-loss':'Hết nước đi',five:'Năm quân liên tiếp',score:'Tính điểm',timeout:'Hết thời gian',resigned:'Xin thua',left:'Rời bàn',draw:'Hòa','draw-claim':'Hòa theo yêu cầu',repetition:'Lặp thế cờ','automatic-draw':'Hòa tự động','engine-error':'Máy gặp lỗi'};
const fmt=ms=>{const s=Math.max(0,Math.ceil(ms/1000));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0');};
const button=(label,handler,cls='')=>{const b=document.createElement('button');b.type='button';b.className=cls;b.textContent=label;b.onclick=handler;return b;};
function svgNode(tag,attrs={},label){
  const el=document.createElementNS('http://www.w3.org/2000/svg',tag);
  for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);
  if(label!==undefined)el.textContent=label;
  return el;
}
const guideSteps = [
  "Vườn cờ có 6 bàn đá ở khoảng sân vườn cỏ bên trái sân thiền ngoài trời (qua cửa hông dãy hành lang). Đứng gần bàn đá là hiện nút chơi cờ.",
  "Chọn đấu với người: Thông báo sẽ gửi qua kênh chat chung và người chơi khác có thể bấm “Tham gia” để chuyển tới bàn cờ, hoặc bạn có thể ngồi chờ người khác thấy và vào đánh. Hoặc chọn đấu với AI trưởng lão (4 mức: Dễ, Trung bình, Khó, Kiện tướng).",
  "Chọn trò: Cờ vua, Cờ tướng, Cờ caro, Cờ vây. Trong trường hợp trận đấu có bấm giờ, ai hết thời gian trước sẽ bị xử thua, trừ các trường hợp ngoại lệ theo luật chính thức của trò chơi.",
  "Ván xong có thể chọn đánh tiếp hoặc rời bàn."
];
const gameRules = {
  "chess": {
    "items": [
      "Ván đấu hòa khi hai bên đồng ý hòa, bên đến lượt không còn nước đi hợp lệ nhưng không bị chiếu, hoặc không bên nào có khả năng chiếu hết bằng bất kỳ chuỗi nước đi hợp lệ nào.",
      "Người chơi có quyền yêu cầu hòa khi thế cờ lặp lại 3 lần hoặc sau 50 nước mỗi bên không ăn quân và không di chuyển tốt.",
      "Ván đấu tự động hòa khi thế cờ lặp lại 5 lần hoặc đạt 75 nước mỗi bên theo điều kiện trên, trừ trường hợp nước cuối chiếu hết."
    ],
    "title": "Cờ vua (FIDE)"
  },
  "xiangqi": {
    "items": [
      "Ván đấu hòa khi hai bên đồng ý hòa, không còn khả năng giành chiến thắng hoặc lặp thế cờ đủ điều kiện hòa theo luật WXF.",
      "Trường chiếu: Liên tục chiếu tướng đối phương tạo thành chu kỳ lặp lại. Bên vi phạm phải đổi nước đi, nếu tiếp tục vi phạm sẽ bị xử thua. Hai bên cùng trường chiếu thì xử hòa.",
      "Trường tróc (trường đuổi): Liên tục uy hiếp ăn quân đối phương tạo thành chu kỳ lặp lại. Bên vi phạm phải đổi nước đi, nếu tiếp tục vi phạm sẽ bị xử thua. Việc xác định vi phạm phụ thuộc vào loại quân, khả năng bảo vệ quân và các ngoại lệ của WXF.",
      "Nếu một bên trường chiếu và bên còn lại trường tróc, bên trường chiếu phải đổi nước đi.",
      "Nếu hai bên cùng vi phạm với tính chất tương đương hoặc cùng lặp nước hợp lệ đủ điều kiện, ván đấu được xử hòa.",
      "Bên không còn nước đi hợp lệ sẽ bị xử thua, kể cả khi không bị chiếu."
    ],
    "title": "Cờ tướng (WXF)"
  },
  "gomoku": {
    "items": [
      "Quân Đen đi trước, hai bên luân phiên đặt quân vào giao điểm còn trống.",
      "Thắng: Bên đầu tiên tạo được một hàng từ 5 quân liên tiếp trở lên theo chiều ngang, chiều dọc hoặc đường chéo sẽ giành chiến thắng, kể cả khi hàng quân bị chặn hai đầu.",
      "Hòa: Khi bàn cờ đã kín mà không bên nào tạo được hàng quân chiến thắng.",
      "Không áp dụng luật cấm hai ba, hai bốn hoặc hàng dài trên 5 quân như trong luật Renju.",
      "Quân đã đặt không được di chuyển hoặc lấy khỏi bàn cờ."
    ],
    "title": "Cờ caro (Freestyle Gomoku – 15×15)"
  },
  "go": {
    "items": [
      "Quân Đen đi trước, hai bên luân phiên đặt quân vào giao điểm còn trống.",
      "Quân hoặc nhóm quân bị loại khỏi bàn khi mất toàn bộ khí.",
      "Luật tự sát: Không được đặt quân vào vị trí khiến quân hoặc nhóm quân của mình mất toàn bộ khí, trừ khi nước đi đó bắt được quân đối phương và tạo khí.",
      "Luật Ko (Kiếp): Không được bắt lại quân ngay lập tức nếu nước đi đó tái tạo thế cờ vừa xuất hiện. Các trường hợp lặp thế khác được xử lý theo quy định của bộ luật cờ vây đang áp dụng.",
      "Kết thúc: Khi hai bên liên tiếp bỏ lượt, ván đấu chuyển sang xác định quân sống, quân chết và tính điểm.",
      "Tính điểm: Tổng số quân sống trên bàn và số giao điểm trống thuộc vùng kiểm soát. Quân Trắng được cộng 7.5 điểm bù (Komi).",
      "Thắng, thua và hòa: Bên có tổng điểm cao hơn giành chiến thắng. Với Komi 7.5, ván đấu không thể hòa do bằng điểm."
    ],
    "title": "Cờ vây (Chinese Rules – 19×19)"
  }
};
export function createBoardGameUi({socket,world,room,join,toast}){
  const panel=document.createElement('section');panel.className='board-game-panel';panel.hidden=true;panel.setAttribute('role','dialog');panel.setAttribute('aria-label','Cờ bàn đá');document.body.append(panel);
  let claimMode=false;let tables=[],engines={go:false,gomoku:false},aiProfiles={},match=null,selected=null,hint=null,offset=0,pendingInvitation=null,pendingAttempt=false,view=null,renderVersion=null;
  const call=(data,callback)=>socket.timeout(data.action==='hint'?60000:6000).emit('board:request',data,(error,r)=>{
    if(error||!r?.ok){toast(errors[r?.error]??'Không thể thao tác. Hãy thử lại.');return;}
    callback?.(r);
  });
  const event=(action,extra={})=>call({action,sessionId:match.sessionId,version:match.version,...extra},r=>{if(r.move){hint=r.move;if(hint.pass)toast('Gợi ý: bỏ lượt.');draw();}});
  const close=()=>{panel.hidden=true;view=null;world.focusControls();};
  function header(label){
  panel.classList.toggle('board-game-list',view==='list');
  const h=document.createElement('header');
  const title=document.createElement('h2');
  title.textContent=label;

  const closeBtn=button('',close,'board-close');
  closeBtn.setAttribute('aria-label','Đóng');

  const icon=svgNode('svg',{
    width:18,
    height:18,
    viewBox:'0 0 24 24',
    fill:'none',
    stroke:'currentColor',
    'stroke-width':2,
    'stroke-linecap':'round',
    'aria-hidden':'true'
  });

  icon.append(svgNode('path',{d:'M6 6L18 18M18 6L6 18'}));
  closeBtn.append(icon);

  h.append(title,closeBtn);
  panel.append(h);
}
  const element=(tag,cls,label)=>{const el=document.createElement(tag);if(cls)el.className=cls;if(label!==undefined)el.textContent=label;return el;};
  function goToTable(id){
    if(room()!=='an-lac')return;
    const spot=BOARD_TABLES.find(t=>t.id===id);
    close();
    if(!world.walkToPosition({x:spot.x,z:spot.z-2.95},null,{tap:true}))toast('Chưa tìm được đường tới bàn cờ.');
  }
  function refreshTableRows(){
    const list=panel.querySelector('.board-list-tables');if(!list)return;
    list.replaceChildren();
    for(const spot of BOARD_TABLES){
      const t=tables.find(row=>row.id===spot.id);
      const row=element('div','board-table-row');
      const status=!t?'Đang tải…':t.status==='empty'?'Trống':BOARD_GAME_NAMES[t.game]+' · '+(t.status==='waiting'?'Đang chờ đối thủ':(t.status==='ended'?'Đã kết thúc':t.status==='adjudicating'?'Đang xác định kết quả':'Đang chơi')+' · '+t.names.join(' – '));
      row.append(element('strong','','Bàn '+spot.id),element('span','',status),button('Đi tới',()=>goToTable(spot.id)));
      list.append(row);
    }
  }
  function sectionHeader(section,title,entries,initial,onSelect){
    const header=element('div','board-list-section-header'),tabs=element('div','board-list-tabs');
    header.append(element('h3','',title),tabs);section.append(header);
    const select=value=>{for(const b of tabs.children){const active=b.dataset.value===value;b.classList.toggle('selected',active);b.setAttribute('aria-pressed',String(active));}onSelect(value);};
    for(const [value,label] of entries){const b=button(label,()=>select(value));b.dataset.value=value;
      if(value==='desktop'||value==='mobile'){const icon=svgNode('svg',{viewBox:'0 0 16 16',width:12,height:12,fill:'none',stroke:'currentColor','stroke-width':1.5,'aria-hidden':'true'});if(value==='desktop'){icon.append(svgNode('rect',{x:2,y:2,width:12,height:9,rx:1}),svgNode('path',{d:'M8 11v3M5 14h6'}));}else icon.append(svgNode('rect',{x:4,y:1,width:8,height:14,rx:1}),svgNode('path',{d:'M7 12h2'}));b.prepend(icon);}
      tabs.append(b);}
    return ()=>select(initial);
  }
  function showList(){
    if(view==='list'&&!panel.hidden){refreshTableRows();return;}
    panel.hidden=false;view='list';panel.replaceChildren();header('Trò chơi');
    const layout=element('div','board-list-layout'),sidebar=element('aside','board-list-sidebar'),category=element('div','board-list-category');
    const categoryText=element('div');categoryText.append(element('strong','','Đánh cờ'),element('small','','Mở cả ngày'));category.append(element('span','board-list-icon','▦'),categoryText);sidebar.append(category);
    const content=element('div','board-list-content');layout.append(sidebar,content);panel.append(layout);
    const intro=element('div','board-list-intro'),details=element('div');
    details.append(element('h3','','Vườn cờ'),element('p','','Cờ vua, cờ tướng, cờ caro, cờ vây. Đánh với người chơi khác hoặc AI trưởng lão.'),element('small','','Mở cả ngày'));
    intro.append(element('span','board-list-icon','▦'),details);content.append(intro);
    const actions=element('div','board-list-actions'),setup=element('section','board-list-section board-auto-setup');
    setup.hidden=true;
    const settings={game:'chess',mode:null,level:0,minutes:0};
    let configForm=null;
    const selectMode=mode=>{
      if(match){showMatch();return;}
      if(configForm?.pending())return;
      settings.mode=mode;
      for(const b of actions.children){const selected=b.dataset.mode===mode;b.classList.toggle('board-primary',selected);b.setAttribute('aria-pressed',String(selected));}
      setup.hidden=false;
      if(!configForm)configForm=buildConfig(setup,null,settings,()=>{
        setup.hidden=true;setup.replaceChildren();configForm=null;Object.assign(settings,{game:'chess',mode:null,level:0,minutes:0});
        for(const b of actions.children){b.classList.remove('board-primary');b.setAttribute('aria-pressed','false');}
      });else configForm.update();
    };
    for(const [mode,label] of [['human','Tìm người đánh'],['ai','Đánh với AI trưởng lão']]){
      const b=button(label,()=>selectMode(mode));b.dataset.mode=mode;b.setAttribute('aria-pressed','false');actions.append(b);
    }
    content.append(actions,setup);
    if(match)content.append(button('Trở lại bàn',showMatch,'board-primary'));
    content.append(element('div','board-list-tables'));refreshTableRows();
    const guide=element('section','board-list-section'),help=element('div','board-list-device');
    const initGuide=sectionHeader(guide,'Cách chơi',[['desktop','Máy tính'],['mobile','Điện thoại']],matchMedia('(any-pointer:coarse)').matches?'mobile':'desktop',device=>{
      help.replaceChildren(element('h4','',device==='mobile'?'Trên điện thoại':'Trên máy tính'));
      for(const [key,label] of [['Cờ vua - Cờ tướng','Bấm vào quân của mình rồi bấm chỗ có chấm xanh để đi.'],['Cờ caro - Cờ vây','Bấm vào ô trống để đánh.'],[device==='mobile'?'Nút chơi cờ':'E','Đứng gần bàn đá: chơi cờ.']]){
        const row=element('div','board-list-keyrow');row.append(element('kbd','',key),element('span','',label));help.append(row);
      }
    });
    const steps=element('ol','board-list-steps');for(const [i,text] of guideSteps.entries()){const li=element('li');li.append(element('span','',String(i+1)),element('div','',text));steps.append(li);}guide.append(steps,help);initGuide();content.append(guide);
    const rewards=element('section','board-list-section'),description=element('div','board-list-rule');
    const initRules=sectionHeader(rewards,'Luật cờ và phần thưởng',Object.entries(BOARD_GAME_NAMES),'chess',game=>{
      const rule=gameRules[game],items=element('ul','board-list-bullets');
      for(const text of rule.items)items.append(element('li','',text));description.replaceChildren(element('h4','',rule.title),items);
    });
    const amounts=element('ul','board-list-bullets');
    for(const line of ['Thắng người +60 đồng, hòa +20 đồng (tối đa 10 trận/ngày).','Cùng một đối thủ chỉ có 2 ván/ngày, 5 ván/tuần.','Thắng AI trưởng lão: Trung bình +15 đồng, Khó +30 đồng, Kiện tướng +50 đồng (tối đa 5 trận/ngày).']){
      const item=element('li');for(const part of line.split(/(\+\d+ đồng)/))item.append(part.startsWith('+')?element('strong','',part):document.createTextNode(part));amounts.append(item);
    }
    rewards.append(amounts,description);initRules();content.append(rewards);
  }
  function configure(id,mode='human'){
    if(match){showMatch();return;}
    const table=tables.find(t=>t.id===id);
    if(table?.status&&table.status!=='empty'){
      if(table.status==='waiting')accept(table.sessionId);else call({action:'watch',tableId:id});
      return;
    }
    panel.hidden=false;view='config';panel.replaceChildren();header('Cờ bàn đá · Bàn '+id);
    buildConfig(panel,id,{game:'chess',mode,level:0,minutes:0});
  }
  function buildConfig(container,id,settings,cancel){
    const form=document.createElement('form');form.onsubmit=e=>e.preventDefault();container.append(form);
    function group(label,entries,key){
      const box=document.createElement('fieldset'),legend=document.createElement('legend');legend.textContent=label;box.append(legend);
      const options=document.createElement('div');options.className='board-options';box.append(options);
      for(const [value,name] of entries){const b=button(name,()=>{settings[key]=key==='minutes'&&value?Number(times.value==='custom'?custom.value:times.value):value;for(const c of options.children)c.classList.toggle('selected',c===b);update();});b.classList.toggle('selected',settings[key]===value);options.append(b);}
      form.append(box);return box;
    }
    group('Chọn trò chơi',Object.entries(BOARD_GAME_NAMES),'game');
    if(id!==null)group('Đối thủ',[['human','Đấu với người'],['ai','Đấu với AI']],'mode');
    const difficulty=group('Độ khó',BOARD_GAME_LEVELS.map((name,i)=>[i,name]),'level');
    const timer=group('Thời gian',[[0,'Không bấm thời gian'],[5,'Bấm thời gian']],'minutes');
    const times=document.createElement('select');times.setAttribute('aria-label','Số phút mỗi bên');
    for(const n of [3,5,10,15,30,60,'custom']){const opt=document.createElement('option');opt.value=n;opt.textContent=n==='custom'?'Tùy chỉnh':n+' phút';times.append(opt);}
    times.value=5;const custom=document.createElement('input');custom.type='number';custom.min=1;custom.max=180;custom.value=10;custom.setAttribute('aria-label','Số phút tùy chỉnh');
    times.onchange=()=>{settings.minutes=Number(times.value==='custom'?custom.value:times.value);update();};custom.oninput=()=>settings.minutes=Number(custom.value);
    timer.append(times,custom);
    let submitting=false;
    const requestId=Array.from(crypto.getRandomValues(new Uint8Array(16)),v=>v.toString(16).padStart(2,'0')).join('');
    const submit=button('Mời người chơi',()=>{
      if(submitting)return;
      if(!times.hidden&&times.value==='custom'&&(!Number.isInteger(Number(custom.value))||Number(custom.value)<1||Number(custom.value)>180)){toast('Nhập thời lượng từ 1 đến 180 phút.');return;}
      submitting=true;update();
      const data=id===null?{action:'createAuto',requestId,config:{...settings}}:{action:'create',tableId:id,config:{...settings}};
      socket.timeout(6000).emit('board:request',data,(error,result)=>{
        submitting=false;update();
        if(error||!result?.ok)toast(errors[result?.error]??'Không thể thao tác. Hãy thử lại.');
      });
    },'board-primary');
    form.append(submit);if(cancel)form.append(button('Hủy',()=>{if(!submitting)cancel();}));
    const engineNote=document.createElement('p');form.append(engineNote);
    function update(){const aiMode=settings.mode==='ai',info=aiProfiles[settings.game]?.[settings.level];const unavailable=aiMode&&(info?!info.available:settings.level===3&&['go','gomoku'].includes(settings.game)&&!engines[settings.game]);engineNote.hidden=!unavailable;engineNote.textContent=unavailable?'Cấp độ này hiện chưa khả dụng.':'';submit.disabled=unavailable||submitting;difficulty.hidden=!aiMode;times.hidden=settings.minutes===0;custom.hidden=settings.minutes===0||times.value!=='custom';submit.textContent=aiMode?'Bắt đầu':'Mời người chơi';}
    update();return {update,pending:()=>submitting};
  }
  function accept(id){
    if(room()!=='an-lac'){call({action:'prepare',sessionId:id},()=>{pendingInvitation=id;join('an-lac');setTimeout(()=>{if(pendingInvitation===id)pendingInvitation=null;},30000);});return;}
    call({action:'accept',sessionId:id});
  }
  function tryInvitation(){if(pendingInvitation&&!pendingAttempt&&room()==='an-lac'){
    pendingAttempt=true;
    const id=pendingInvitation;socket.timeout(3000).emit('board:request',{action:'accept',sessionId:id},(err,r)=>{
      pendingAttempt=false;if(r?.ok){pendingInvitation=null;return;}
      if(!err&&r?.error!=='TEMPLE_ENTRY_REQUIRED'){pendingInvitation=null;toast('Lời mời không còn hiệu lực hoặc bạn đang bận.');}
    });
  }}
  let clockEls=[];
  function updateClocks(){
    if(panel.hidden||view!=='match'||!match)return;
    const now=Date.now()+offset;
    const elapsed=match.startedAt?Math.max(0,(match.endedAt??now)-match.startedAt):0;
    if(clockEls[0])clockEls[0].textContent='⏱ '+fmt(elapsed);
    for(let i=0;i<2;i++)if(clockEls[i+1])clockEls[i+1].textContent=match.minutes?fmt(match.clocks[i]-(match.status==='active'&&match.board.phase==='play'&&match.board.turn===i?Math.max(0,now-match.turnAt):0)):'';
  }
  let boardContainer;
  function showMatch(){
    if(!match)return;view='match';panel.hidden=false;panel.replaceChildren();
    header(BOARD_GAME_NAMES[match.game]+' · Bàn '+match.id+(match.mode==='ai'?' · '+BOARD_GAME_LEVELS[match.level]:''));
    if(match.aiInfo?.fallback){const note=document.createElement('p');note.textContent=match.aiInfo.fallback;panel.append(note);}
    const time=document.createElement('span');time.className='board-duration';panel.append(time);clockEls=[time];
    if(match.status==='waiting'){const p=document.createElement('p');p.textContent='Đang chờ đối thủ';panel.append(p,button('Rời bàn',()=>event('leave')));return;}
    boardContainer=document.createElement('div');boardContainer.className='board-playfield';panel.append(boardContainer);
    const players=document.createElement('div');players.className='board-options';
    for(let i=0;i<2;i++){const card=document.createElement('div');card.className='board-player'+(i===match.board.turn?' selected':'');const timer=document.createElement('strong');card.append(document.createTextNode(match.names[i]??''),timer);clockEls.push(timer);players.append(card);}
    panel.append(players);
    const status=document.createElement('p');status.className='board-status';const result=match.board.result;
    status.textContent=match.status==='adjudicating'?'Đang xác định kết quả theo luật FIDE…':result?(result.reason==='adjudication-required'?'Chưa xác định':result.winner===null?'Hòa':match.role==='spectator'?'Thắng: '+match.names[result.winner]:result.winner===match.side?'Chiến thắng':'Thất bại')+' · '+(reason[result.reason]??result.reason)+(result.score?' · '+result.score.join(' – '):''):match.board.phase==='scoring'?(match.mode==='ai'?'Xác nhận điểm do máy xác định hoặc tiếp tục.':'Đánh dấu nhóm quân chết, xác nhận điểm hoặc tiếp tục.')+(match.scoring?' · Điểm '+match.scoring.score.join(' – '):''):(match.role==='player'&&match.board.turn===match.side?'Tới lượt bạn':'Lượt '+match.names[match.board.turn])+(match.board.check?' · Chiếu!':'');panel.append(status);if(match.board.repetitionWarning){const warning=document.createElement('p');warning.className='board-status';warning.textContent=match.board.repetitionWarning.extended?'Đuổi dai kéo dài: hãy đổi nước; trường hợp này cần trọng tài xem xét.':match.board.repetitionWarning.responsible===null?'Lặp thế: nếu tiếp tục lặp thêm chu kỳ, ván hòa.':'Lặp thế: '+match.names[match.board.repetitionWarning.responsible]+' phải đổi nước, nếu tiếp tục lặp sẽ thua.';panel.append(warning);}if(claimMode){const note=document.createElement('p');note.textContent='Chọn nước dự định để yêu cầu hòa. Nếu yêu cầu sai, nước đó sẽ được thực hiện.';panel.append(note);}
    const actions=document.createElement('div');actions.className='board-options';
    if(match.role==='player'&&match.status==='active'){
      if(match.board.phase==='scoring'){actions.append(button('Xác nhận điểm',()=>event('score',{confirm:true})),button('Tiếp tục',()=>event('score',{resume:true})));}
      else{
        if(match.game==='go'&&match.board.turn===match.side)actions.append(button('Bỏ lượt',()=>event('move',{move:{pass:true}})));
        if(match.game==='chess'&&match.board.turn===match.side){
        if(match.board.claimDraw)actions.append(button('Yêu cầu hòa',()=>event('claim')));
        actions.append(button(claimMode?'Hủy chọn nước yêu cầu hòa':'Hòa theo nước dự định',()=>{claimMode=!claimMode;selected=null;showMatch();}));
      }
        if(match.mode==='human'&&!match.usedHint&&match.board.turn===match.side)actions.append(button('Gợi ý nước cờ',()=>event('hint')));
      }
      if(match.mode==='human')actions.append(button(match.drawOffer===1-match.side?'Đồng ý hòa':match.drawOffer===match.side?'Đã đề nghị hòa':'Đề nghị hòa',()=>event('draw')));
      actions.append(button('Xin thua',()=>{if(confirm('Bạn muốn xin thua?'))event('resign');}));
    }
    if(match.role==='player'&&match.status==='ended'&&match.canRematch)actions.append(button('Ván mới',()=>event('rematch'),'board-primary'));
    actions.append(button('Rời bàn',()=>event('leave')));panel.append(actions);
    draw();updateClocks();
  }
  function draw(){
    if(!boardContainer||!match)return;
    const s=match.board,w=s.width,h=s.height,cell=32,margin=s.game==='chess'?1:19,W=s.game==='chess'?w*cell:w*cell-cell+margin*2,H=s.game==='chess'?h*cell:h*cell-cell+margin*2;
    const flip=match.side===1&&['chess','xiangqi'].includes(s.game);
    const pos=i=>{const x=i%w,y=Math.floor(i/w);return [margin+(flip?w-1-x:x)*cell+(s.game==='chess'?cell/2:0),margin+(flip?h-1-y:y)*cell+(s.game==='chess'?cell/2:0)];};
    const svg=svgNode('svg',{viewBox:'0 0 '+(W+2)+' '+(H+2),class:'board-svg','aria-label':BOARD_GAME_NAMES[s.game]});
    const line=(x,y,x2,y2)=>svg.append(svgNode('line',{x1:x,y1:y,x2,y2,stroke:'#95764d','stroke-width':.85}));
    if(s.game==='chess'){for(let y=0;y<8;y++)for(let x=0;x<8;x++)svg.append(svgNode('rect',{x:x*cell+margin,y:y*cell+margin,width:cell,height:cell,fill:(x+y)%2?'#9b7652':'#f1dfb7'}));}
    else{
      for(let x=0;x<w;x++){if(s.game==='xiangqi'&&x>0&&x<w-1){line(margin+x*cell,margin,margin+x*cell,margin+4*cell);line(margin+x*cell,margin+5*cell,margin+x*cell,margin+9*cell);}else line(margin+x*cell,margin,margin+x*cell,H-margin);}
      for(let y=0;y<h;y++)line(margin,margin+y*cell,W-margin,margin+y*cell);
      if(s.game==='xiangqi'){
        for(const y of [0,7]){line(margin+3*cell,margin+y*cell,margin+5*cell,margin+(y+2)*cell);line(margin+5*cell,margin+y*cell,margin+3*cell,margin+(y+2)*cell);}
        svg.append(svgNode('text',{x:margin+cell,y:margin+4.72*cell,'font-size':16,fill:'#95764d'},'SỞ HÀ'),svgNode('text',{x:margin+5*cell,y:margin+4.72*cell,'font-size':16,fill:'#95764d'},'HÁN GIỚI'));
      }
      if(s.game==='go')for(const x of [3,9,15])for(const y of [3,9,15])svg.append(svgNode('circle',{cx:margin+x*cell,cy:margin+y*cell,r:2.8,fill:'#795b39'}));
    }
    const movable=match.role==='player'&&match.status==='active'&&match.side===s.turn&&s.phase==='play';
    const legal=match.legal??[];
    for(let i=0;i<s.board.length;i++){
      const [x,y]=pos(i),p=s.board[i],last=s.last?.to===i||s.result?.line?.includes(i);
      const checked=s.check&&p===String(s.turn)+'k';
      if(checked)svg.append(svgNode('rect',{x:x-15,y:y-15,width:30,height:30,rx:3,fill:'#d94f42',opacity:.65}));
      if(p===null&&s.phase==='scoring'&&match.scoring?.territory[i]!=null)svg.append(svgNode('rect',{x:x-5,y:y-5,width:10,height:10,fill:match.scoring.territory[i]===0?'#40352c':'#fff8df',opacity:.8}));
      if(last||selected===i||hint?.to===i||hint?.from===i)svg.append(svgNode('rect',{x:x-15,y:y-15,width:30,height:30,rx:3,fill:hint?.to===i||hint?.from===i?'#77bda3':selected===i?'#f5b84a':'#e1ab55',opacity:.7}));
      if(p!==null){
        if(s.game==='chess')svg.append(svgNode('text',{x,y:y+10,'font-size':31,'text-anchor':'middle',fill:p[0]==='0'?'#fff9e8':'#27211e',stroke:'#423128','stroke-width':.5},chess[p[1]]));
        else if(s.game==='xiangqi'){
          const c=p[0]==='0'?'#ad251d':'#24211e';svg.append(svgNode('circle',{cx:x,cy:y,r:14.3,fill:'#f8e9c5',stroke:c}),svgNode('circle',{cx:x,cy:y,r:11.5,fill:'none',stroke:c,'stroke-width':.7}),svgNode('text',{x,y:y+7,'text-anchor':'middle','font-size':20,fill:c,'font-family':'TempleXiangqi, Noto Serif CJK SC, SimSun, serif'},xiangqi[Number(p[0])][p[1]]));
        }else svg.append(svgNode('circle',{cx:x,cy:y,r:13.3,fill:p==='0'?'#24211e':'#fff9e8',stroke:'#584936',opacity:s.dead?.includes(i)?.35:1}));
      }
      if(movable&&selected!==null&&legal.some(m=>m.from===selected&&m.to===i))svg.append(svgNode('circle',{cx:x,cy:y,r:4,fill:'#3b8d57'}));
      const hit=svgNode('rect',{x:x-cell/2,y:y-cell/2,width:cell,height:cell,fill:'transparent',tabindex:0,role:'button','aria-label':'Ô '+(i+1)});
      const act=()=>{
        if(match.role!=='player'||match.status!=='active')return;
        if(s.phase==='scoring'){if(match.mode==='human')event('score',{dead:i});return;}
        if(!movable)return;
        if(['chess','xiangqi'].includes(s.game)){
          if(p?.[0]===String(match.side)){selected=i;draw();return;}
          const choices=legal.filter(m=>m.from===selected&&m.to===i);if(!choices.length)return;
          let move=choices[0];
          if(choices.length>1){const options=document.createElement('div');options.className='board-options board-promotion';for(const candidate of choices){const labels={q:'Hậu',r:'Xe',b:'Tượng',n:'Mã'};options.append(button(labels[candidate.promotion],()=>{options.remove();event(claimMode?'claim':'move',{move:candidate});claimMode=false;}));}options.append(button('Hủy',()=>options.remove()));boardContainer.querySelector('.board-promotion')?.remove();boardContainer.append(options);return;}
          event(claimMode?'claim':'move',{move});claimMode=false;
        }else if(p===null)event('move',{move:{to:i}});
      };
      if(movable&&p===null&&['gomoku','go'].includes(s.game)&&legal.some(m=>m.to===i)){let preview;hit.addEventListener('pointerenter',()=>{preview=svgNode('circle',{cx:x,cy:y,r:13,fill:match.side===0?'#302820':'#fffaf0',opacity:.45,'pointer-events':'none'});svg.insertBefore(preview,hit);});hit.addEventListener('pointerleave',()=>preview?.remove());}
      hit.addEventListener('click',act);hit.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();act();}});
      svg.append(hit);
    }
    boardContainer.replaceChildren(svg);
  }
  function refreshScene(){
    if(room()!=='an-lac'||!world.temple)return;
    world.temple.boardTables.sync(tables);
    const npcIds=new Set();
    for(const t of tables)if(t.mode==='ai'&&t.game){const id='board-npc-'+t.id;const spot=BOARD_TABLES[t.id-1].seats[1];const p={id,name:'Trưởng lão',color:'#9b743e',...spot,y:0,seated:true,boardSeat:{tableId:t.id,index:1}};npcIds.add(id);if(!world.remote.has(id))world.addRemote(p);world.setRemotePosition(p);}
    for(const id of world.remote.keys())if(id.startsWith('board-npc-')&&!npcIds.has(id))world.removeRemote(id);
  }
  function syncTables(next){tables=next??[];refreshScene();if(view==='list')refreshTableRows();
    for(const b of document.querySelectorAll('[data-board-invitation]'))b.disabled=!tables.some(t=>t.sessionId===b.dataset.boardInvitation&&t.status==='waiting');
  }
  function sync(data){
    engines=data.engines??engines;aiProfiles=data.aiProfiles??aiProfiles;syncTables(data.tables);offset=data.serverTime-Date.now();const previous=match;match=data.match;
    if(!match){if(previous)close();return;}
    const changed=previous?.sessionId!==match.sessionId||previous?.version!==match.version||previous?.status!==match.status||previous?.drawOffer!==match.drawOffer||previous?.canRematch!==match.canRematch||previous?.aiInfo?.fallback!==match.aiInfo?.fallback;
    if(changed){claimMode=false;selected=null;hint=match.privateHint??null;if(view==='match'||!previous||previous.status==='waiting'&&match.status==='active')showMatch();}
  }
  socket.on('board:tables',syncTables);socket.on('board:state',sync);
  setInterval(()=>{world.temple?.boardTables?.update(Date.now()+offset);updateClocks();if(pendingInvitation)tryInvitation();},1000);
  return {showList,configure,accept,close,syncTables,refreshScene,invitationAvailable:id=>tables.some(t=>t.sessionId===id&&t.status==='waiting'&&t.expiresAt>Date.now()+offset),refresh(){socket.timeout(6000).emit('board:request',{action:'state'},(error,result)=>{if(!error&&result?.ok)sync(result);});},isOpen:()=>!panel.hidden,
    context(point){if(match)return {action:'boardReopen',id:match.id};const t=nearbyBoardTable(point);if(!t)return null;return {action:tables.find(x=>x.id===t.id)?.status==='active'?'boardWatch':'boardPlay',id:t.id};},
    reopen:showMatch,leaveRoom(){match=null;close();},get match(){return match;}};
}

