import {TEMPLE_GRAPHICS,TEMPLE_FPS,TEMPLE_AUDIO_LABELS} from './temple-preferences.js?v=20261216-01';

export function showTempleSettings({node,button,display,preferences,update,refresh,guide,account,share,readProfile,restoreProfile,toast,journal,toggleRobe,frameStats}){
  const sheet=node('div','','temple-settings');
  function row(text,control){
    const label=node('label','','temple-setting-row');
    label.append(node('span',text),control);sheet.append(label);
  }
  const levels={...preferences};
  function volumeAppearance(){
    const muted=!Object.keys(TEMPLE_AUDIO_LABELS).some(id=>id==='sound'?levels.sound:
      ['music','wind','leaves'].includes(id)?levels[id]:levels.sound&&levels[id]);
    volume.style.setProperty('--temple-volume',muted?'0%':volume.value+'%');
    volume.dataset.muted=String(muted);
    volume.setAttribute('aria-valuetext',volume.value+'%'+(muted?', đang tắt âm':''));
    volumeOutput.textContent=volume.value+'%';
  }
  function toggle(id,text){
    const check=node('input');check.type='checkbox';check.checked=preferences[id];
    check.onchange=()=>{levels[id]=check.checked;update({[id]:check.checked});volumeAppearance();};
    row(text,check);
  }
  sheet.append(node('h3','Âm thanh'));
  for(const [id,text] of Object.entries(TEMPLE_AUDIO_LABELS))toggle(id,text);
  const volume=node('input');volume.type='range';volume.min='0';volume.max='100';volume.value=Math.round(preferences.volume*100);
  const volumeOutput=node('output','','temple-volume-output');
  volume.className='temple-volume';
  volume.oninput=()=>{update({volume:Number(volume.value)/100});volumeAppearance();};
  row('Âm lượng tổng',volume);volume.parentElement.firstChild.append(volumeOutput);volumeAppearance();
  sheet.append(node('h3','Đồ họa và tốc độ khung hình'));
  function select(label,key,values){
    const field=node('select');
    for(const [value,text] of values){const option=node('option',text);option.value=value;field.append(option);}
    field.value=preferences[key];field.onchange=()=>update({[key]:key==='fps'?Number(field.value):field.value});
    row(label,field);return field;
  }
  select('Đồ họa','graphics',Object.entries(TEMPLE_GRAPHICS).map(([id,preset])=>[id,preset.label]));
  const fps=select('Tốc độ khung hình','fps',TEMPLE_FPS.map(rate=>[rate,rate?rate+' khung hình/giây':'Không giới hạn']));
  const measurement=node('small','','temple-caption');
  function measure(){
    const stats=frameStats?.();
    const hz=stats?.hz??0,measured=stats?.fps??0;
    for(const option of fps.options){
      const rate=Number(option.value);
      option.disabled=rate>=90&&(hz<rate*.965)&&fps.value!==option.value;
    }
    measurement.textContent=measured>0?'Đang hiển thị khoảng '+Math.round(measured)+' FPS.':'Đang đo tốc độ hiển thị…';
  }
  sheet.append(measurement);measure();
  const monitor=setInterval(()=>{if(!sheet.isConnected)clearInterval(monitor);else measure();},780);
  for(const [id,text] of Object.entries({names:'Hiện tên người khác',npcs:'Hiện đạo đồng NPC',
    players:'Hiện người chơi khác',reminders:'Nhắc nhở (chuỗi ngày, ngày Rằm)'}))toggle(id,text);
  const status=node('p','','temple-caption');status.setAttribute('role','status');
  const file=node('input');file.type='file';file.accept='application/json,.json';
  file.onchange=async()=>{
    try{
      const selected=file.files[0];if(!selected)return;
      if(selected.size>16384)throw Error();
      const data=JSON.parse(await selected.text());
      if(data?.format!=='homeground-temple-settings'||data.version!==1||!data.preferences||typeof data.preferences!=='object'||Array.isArray(data.preferences))throw Error();
      if(data.profile){
        if(!readProfile()){status.textContent='Đăng nhập để khôi phục hồ sơ nhân vật.';return;}
        await restoreProfile(data.profile);
      }
      update(data.preferences);if(sheet.isConnected)refresh();toast(data.profile?'Đã khôi phục hồ sơ và cài đặt.':'Đã khôi phục cài đặt chùa.');
    }catch{status.textContent='Tệp cài đặt Chùa An Lạc không hợp lệ.';}
  };
  sheet.append(
    button('Toàn màn hình',async()=>{try{
      if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();
    }catch{status.textContent='Trình duyệt chưa hỗ trợ toàn màn hình.';}}),
    button('Cách chơi',guide),
    button('Sổ cầu an',journal),
    button('Đổi áo lam',toggleRobe),
    button('Chia sẻ',share),
    button('Tài khoản',account),
    button(readProfile()?'Sao lưu hồ sơ':'Sao lưu cài đặt',()=>{
      const profile=readProfile();
      const url=URL.createObjectURL(new Blob([JSON.stringify({format:'homeground-temple-settings',version:1,preferences,...(profile?{profile}:{})})],{type:'application/json'}));
      const a=node('a');a.href=url;a.download='chua-an-lac-settings.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
    })
  );
  row('Khôi phục từ tệp sao lưu',file);
  sheet.append(node('small','Tệp lưu cài đặt và hồ sơ nhân vật khi đã đăng nhập.','temple-caption'),status);
  display('settings','Cài đặt',sheet);
}
