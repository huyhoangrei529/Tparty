import {isPrivateCinema} from './private-cinema-layout.js';
const el=(tag,text,cls)=>{const node=document.createElement(tag);if(text!=null)node.textContent=text;if(cls)node.className=cls;return node;};
const button=(label,fn,cls)=>{const b=el('button',label,cls);b.type='button';b.onclick=fn;return b;};
const options=(items)=>{const select=el('select');for(const [value,label] of items){const o=el('option',label);o.value=value;select.append(o);}return select;};
const accessOptions=[['public','Công khai'],['password','Công khai có mật khẩu'],['unlisted','Không công khai']];
const errors={AUTH_REQUIRED:'Vui lòng đăng nhập để tạo phòng.',INVALID_CONFIG:'Vui lòng kiểm tra cấu hình và mật khẩu (6–128 ký tự).',ROOM_EXPIRED:'Phòng này đã hết thời gian hoạt động hoặc không còn tồn tại.',ROOM_PASSWORD:'Mật khẩu phòng không đúng.',ROOM_INVITATION:'Cần liên kết mời hợp lệ để vào phòng.',FORBIDDEN:'Bạn không có quyền quản lý phòng.',EXTENSION_UNAVAILABLE:'Phòng chưa đến thời gian gia hạn hoặc đã dùng lượt gia hạn.',INSUFFICIENT_COINS:'Bạn không có đủ 50 Đồng để tạo phòng.',PERSISTENCE_FAILED:'Chưa thể lưu dữ liệu phòng. Vui lòng thử lại.',ROOM_INIT_FAILED:'Chưa thể khởi tạo phòng.'};
export const privateCinemaError=code=>errors[code]??'Không thể thao tác với phòng. Vui lòng thử lại.';
export const privateTime=ms=>{const seconds=Math.ceil(Math.max(0,ms)/1000);return [Math.floor(seconds/3600),Math.floor(seconds/60)%60,seconds%60].map(n=>String(n).padStart(2,'0')).join(':');};
export function mountPrivateCinemaUi({socket,authenticated,login,balance,join,toast,roomState,playerId}){
  const dialog=el('dialog',null,'private-cinema-dialog');dialog.setAttribute('aria-label','Phòng cá nhân');document.body.append(dialog);
  const warning=el('aside',null,'private-cinema-warning');warning.hidden=true;document.body.append(warning);
  const manage=button('Quản lý phòng',()=>openManage(),'private-cinema-manage');manage.hidden=true;document.body.append(manage);
  let pending=false,offset=0,info=null,dismissed=null,lastWarning='';
  const close=()=>{if(!pending)dialog.close();};
  function title(label){
    dialog.replaceChildren();
    const head=el('header');
    const closeBtn=button('',close,'private-close');

    closeBtn.setAttribute('aria-label','Đóng');
    closeBtn.innerHTML=`
      <svg xmlns="http://www.w3.org/2000/svg"
           viewBox="0 0 24 24"
           fill="none"
           stroke="currentColor"
           stroke-width="2"
           stroke-linecap="round"
           stroke-linejoin="round"
           aria-hidden="true">
        <path d="M6 6L18 18M18 6L6 18"/>
      </svg>
    `;

    head.append(el('h2',label),closeBtn);
    dialog.append(head);
    if(!dialog.open)dialog.showModal();
  }
  function label(text,control){const field=el('label',text);field.append(control);return field;}
  function accessFields(initial='public'){
    const access=options(accessOptions);access.value=initial;
    const password=el('input');password.type='password';password.minLength=6;password.maxLength=128;password.placeholder='Từ 6 đến 128 ký tự';password.autocomplete='new-password';
    const passwordField=label('Mật khẩu phòng',password),update=()=>{passwordField.hidden=access.value!=='password';if(passwordField.hidden)password.value='';};access.onchange=update;update();
    return {access,password,fields:[label('Quyền truy cập',access),passwordField]};
  }
  function request(data,done,submit){if(pending)return;pending=true;if(submit)submit.disabled=true;socket.timeout(8000).emit('private-cinema:request',data,(error,result)=>{pending=false;if(submit)submit.disabled=false;if(error||!result?.ok){toast(data.action==='extend'&&result?.error==='INSUFFICIENT_COINS'?'Bạn không có đủ 10 Đồng để gia hạn phòng.':privateCinemaError(result?.error));return;}done?.(result);});}
  function openCreate(){
    if(!authenticated()){login();return;}
    title('Tạo phòng cá nhân');
    const description=el('div',null,'private-room-price');description.append(el('strong','50 Đồng / phòng · 24 giờ'),el('p','Bạn trở thành chủ phòng. Có thể quản lý quyền truy cập, nội dung và gia hạn một lần thêm 1 giờ.'),el('small','Số dư hiện tại: '+balance()+' Đồng'));dialog.append(description);
    const environment=options([['indoor','Rạp trong nhà'],['outdoor','Rạp ngoài trời']]),type=options([['imax','Xem phim / Nghe nhạc'],['esport','Esport']]);
    environment.onchange=()=>{type.disabled=environment.value==='outdoor';if(type.disabled)type.selectedIndex=-1;else if(type.selectedIndex<0)type.selectedIndex=0;};
    const access=accessFields();dialog.append(label('Không gian',environment),label('Loại phòng',type),...access.fields);
    const mine=el('div',null,'private-room-price');mine.hidden=true;dialog.append(mine);
    socket.timeout(5000).emit('private-cinema:request',{action:'mine'},(error,result)=>{
      if(error||!result?.ok||!result.rooms.length||!mine.isConnected)return;
      mine.hidden=false;mine.append(el('strong','Phòng của bạn'));
      for(const room of result.rooms)mine.append(button(room.name+' · '+privateTime(room.expiresAt-room.serverTime),()=>{dialog.close();join(room.id);}));
    });
    const status=el('p',balance()<50?'Bạn không có đủ 50 Đồng để tạo phòng.':'Tên phòng được tạo tự động.','private-room-note');dialog.append(status);
    const requestId=Array.from(crypto.getRandomValues(new Uint8Array(16)),v=>v.toString(16).padStart(2,'0')).join('');
    const submit=button('＋ Tạo phòng — 50 Đồng',()=>{
      if(balance()<50){status.textContent=errors.INSUFFICIENT_COINS;return;}
      if(access.access.value==='password'&&(access.password.value.length<6||access.password.value.length>128)){status.textContent=errors.INVALID_CONFIG;return;}
      if(!confirm('Tạo phòng riêng trong 24 giờ với 50 Đồng?'))return;
      request({action:'create',environment:environment.value,roomType:environment.value==='outdoor'?null:type.value,access:access.access.value,password:access.password.value,requestId},result=>{dialog.close();join(result.room.id,true,'',false,result.joined);},submit);
    },'private-primary');submit.disabled=balance()<50;dialog.append(submit);
  }
  function passwordPrompt(id,retry){title('Nhập mật khẩu phòng');const password=el('input');password.type='password';password.autocomplete='current-password';password.placeholder='Mật khẩu phòng';dialog.append(label('Mật khẩu',password),button('Vào phòng',()=>{dialog.close();retry(password.value);},'private-primary'));password.focus();}
  function openManage(){
    const r=roomState()?.privateRoom;if(!r||roomState()?.hostId!==playerId())return;
    title('Quản lý phòng');dialog.append(el('p',r.name+' · còn '+privateTime(r.expiresAt-(Date.now()+offset))));
    const fields=accessFields(r.access);dialog.append(...fields.fields,button('Lưu quyền truy cập',()=>request({action:'settings',id:r.id,access:fields.access.value,password:fields.password.value},()=>{dialog.close();toast('Đã lưu quyền truy cập.');}),'private-primary'));
    const link=el('input');link.readOnly=true;link.placeholder='Liên kết mời';dialog.append(button('Tạo liên kết mời',()=>request({action:'invite',id:r.id},result=>{link.value=location.origin+'/?room='+encodeURIComponent(r.id)+'&invite='+encodeURIComponent(result.invitation);})),link,button('Sao chép liên kết',async()=>{if(!link.value)return;try{await navigator.clipboard.writeText(link.value);toast('Đã sao chép liên kết.');}catch{link.select();document.execCommand('copy');}}));
    const targets=roomState().players.filter(p=>p.id!==playerId());if(targets.length){const target=options(targets.map(p=>[p.id,p.name]));dialog.append(label('Chuyển quyền chủ phòng',target),button('Xác nhận chuyển quyền',()=>{if(confirm('Chuyển quyền chủ phòng cho người chơi đã chọn?'))request({action:'transfer',id:r.id,playerId:target.value},()=>{dialog.close();toast('Đã chuyển quyền chủ phòng.');});}));}
  }
  function sync(snapshot){info=snapshot?.privateRoom??null;if(snapshot?.serverTime)offset=snapshot.serverTime-Date.now();manage.hidden=!info||snapshot.hostId!==playerId();if(!info){warning.hidden=true;lastWarning='';}tick();}
  function tick(){
    if(!info){warning.hidden=true;return;}const remaining=info.expiresAt-Date.now()-offset;
    if(remaining>15*60000||remaining<=0){warning.hidden=true;lastWarning='';return;}
    warning.hidden=false;const owner=roomState()?.hostId===playerId(),key=[info.id,info.expiresAt,owner,info.extended,dismissed].join('/');
    if(key!==lastWarning){lastWarning=key;warning.replaceChildren(el('strong','Phòng sắp hết thời gian hoạt động'),el('div','Vui lòng chuẩn bị trước khi phòng đóng.'),el('b','','private-countdown'));
      if(owner&&!info.extended&&dismissed!==info.id){warning.append(button('Gia hạn · Thêm 1 giờ — 10 Đồng',()=>{if(confirm('Gia hạn phòng thêm 60 phút với 10 Đồng?'))request({action:'extend',id:info.id},()=>toast('Đã gia hạn phòng.'));},'private-primary'),button('Không gia hạn',()=>{dismissed=info.id;tick();}));}
    }
    warning.querySelector('.private-countdown').textContent=privateTime(remaining);
  }
  setInterval(tick,250);return {openCreate,passwordPrompt,sync,close,forceClose:()=>dialog.close()};
}
