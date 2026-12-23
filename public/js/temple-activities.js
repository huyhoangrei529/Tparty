import {templePad,templeStation,templeGround,templeBlocked,templeCushionsNear,TEMPLE_INCENSE_SITES,TEMPLE_GUANYIN,TEMPLE_BELL,TEMPLE_DRUM,TEMPLE_PAVILIONS} from './temple-layout.js?v=20261221-01';
import {TEMPLE_SWEEP_READY,TEMPLE_SWEEP_RETURN,TEMPLE_BELL_IMPACT,TEMPLE_RIBBON_ATTACH,TEMPLE_INCENSE_PLACE} from './temple-rules.js?v=20261221-01';

// Nhịp, thời lượng và chuyển động gốc được lấy mẫu theo dấu thời gian máy chủ.
export const TEMPLE_BEAT=1000,TEMPLE_RHYTHM_MS=30_000;
export const TEMPLE_ACTIVITY_LENGTH={incense:17000,hallIncense:17000,candle:4250,flowers:3730,bell:7000,ribbon:8400,lotus:3450,fortune:3200,drum:7140,planting:4400,fishing:3400,sweep:30_000,prayer:Infinity,patriarch:Infinity};
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
export const templeEase=n=>{const t=clamp(n,0,1);return t*t*(3-2*t);};
export const templeProgress=(start,end,now)=>templeEase((now-start)/(end-start));
export function templeRitualTargets(player){
  const distance=p=>Math.hypot(player.x-p.x,player.z-p.z);
  const cushions=templeCushionsNear(player.x,player.z,2.45).sort((a,b)=>distance(a)-distance(b));
  const incense=Object.keys(TEMPLE_INCENSE_SITES).filter(id=>distance(templeStation(id))<=templeStation(id).radius)
    .sort((a,b)=>distance(templeStation(a))-distance(templeStation(b)))[0];
  const shrine=[TEMPLE_GUANYIN,TEMPLE_BELL,TEMPLE_DRUM].find(p=>
    p===TEMPLE_GUANYIN?distance(p)<10&&player.z<p.z:player.x>p.x-.4&&distance(p)<6.3);
  const face=shrine?Math.atan2(shrine.x-player.x,shrine.z-player.z):-Math.PI/2;
  const patriarchNearby=cushions.length>0||distance(TEMPLE_GUANYIN)<10||TEMPLE_PAVILIONS.some(p=>distance(p)<6.3);
  return {incense,cushions,face,prayer:cushions.length>0||Boolean(shrine),patriarchNearby,standingPrayer:Boolean(shrine)};
}
export function templeSweepStroke(action,now,actor=action){
  const age=now-action.performAt,work=age-TEMPLE_SWEEP_READY;
  const cycle=Math.max(0,Math.floor(work/1760)),side=cycle%2?1:-1;
  const phase=Math.max(0,work)%1760;
  const gather=templeProgress(400,1310,phase),reach=templeProgress(0,385,phase);
  let lateral=side*(.12+.49*gather)-side*.15*Math.sin(phase/1760*Math.PI);
  let forward=.61+(.47+.07*Math.sin(cycle*1.75))*reach-.49*gather;
  const c=Math.cos(actor.rotation),s=Math.sin(actor.rotation);
  const dx=c*lateral+s*forward,dz=-s*lateral+c*forward;
  for(let step=1;step<=5;step++){
    if(!templeBlocked(actor.x+dx*step/5,actor.z+dz*step/5,.15))continue;
    const fraction=Math.max(.23,(step-1)/5);lateral*=fraction;forward*=fraction;break;
  }
  const x=actor.x+c*lateral+s*forward,z=actor.z-s*lateral+c*forward;
  return {x,z,lateral,forward,phase,cycle,side,contact:age>=TEMPLE_SWEEP_READY&&now<(action.returnAt??action.endAt-TEMPLE_SWEEP_RETURN)&&phase>=400&&phase<=1310};
}
export function templeBellAngle(action,now){
  const age=now-action.performAt;
  const angle=t=>t<3400?.145*templeProgress(1500,3000,t):
    t<TEMPLE_BELL_IMPACT?.145-.2084*templeProgress(3400,TEMPLE_BELL_IMPACT,t):
    -.0634*Math.exp(-(t-TEMPLE_BELL_IMPACT)/460)*Math.cos((t-TEMPLE_BELL_IMPACT)*.010)*(1-templeProgress(5070,5500,t));
  return action.returnAt&&action.returnAt<action.performAt+TEMPLE_BELL_IMPACT?
    angle(action.returnAt-action.performAt)*(1-templeProgress(action.returnAt,action.endAt,now)):angle(age);
}
export function templeRhythm(at,tick,beat=TEMPLE_BEAT){
  const index=Math.round((tick-at)/beat);
  const error=Math.abs(tick-(at+index*beat));
  return {index,points:error<=135?100:error<=265?65:0,label:error<=135?'Tĩnh tâm':error<=265?'Được':'Lệch nhịp'};
}
export function templeKneelingPrayer(action,now){
  const stopped=action.returnAt!=null;
  const age=Math.max(0,Math.min(now,action.returnAt??Infinity)-action.performAt);
  const entry=clamp(age/1790,0,1)*(stopped?1-templeProgress(action.returnAt+610,action.endAt,now):1);
  const phase=Math.max(0,age-1900)%3900;
  const bow=.17*templeProgress(250,1050,phase)*(1-templeProgress(1650,2560,phase))*
    (stopped?1-templeProgress(action.returnAt,action.returnAt+470,now):1);
  const hands=templeProgress(920,1730,age)*(stopped?1-templeProgress(action.returnAt+240,action.returnAt+790,now):1);
  return {entry,padTop:templePad(action.padId)?.padTop??.172,standingUp:stopped,prostration:{hands,bow}};
}
export function sampleTempleAction(session,now){
  if(session.kind==='incense'&&now>=session.arriveAt&&session.incenseSteps){
    const {pray,stand}=session.incenseSteps,age=now-session.performAt;
    const move=age<6670?[pray,pray,0]:age<7530?[pray,stand,templeProgress(6670,7530,age)]:[stand,stand,0];
    const retreat=session.retreat;
    const [from,to,t]=retreat?[retreat.from,retreat.to,templeProgress(retreat.at,retreat.end,now)]:move;
    const x=from.x+(to.x-from.x)*t,z=from.z+(to.z-from.z)*t;
    const walking=from!==to&&t<1&&(retreat?now>=retreat.at:true);
    return {x,y:templeGround(x,z),z,rotation:retreat?session.retreat.face:from.face+(to.face-from.face)*t,phase:0,walking};
  }
  if(session.kind==='sweep'){
    const step=session.step;
    if(!step||now<step.at||now>step.end)return null;
    const t=templeProgress(step.at,step.end,now);
    const x=step.x+(step.toX-step.x)*t,z=step.z+(step.toZ-step.z)*t;
    return {x,z,y:templeGround(x,z),rotation:step.rotation,phase:0,walking:t<.999};
  }
  if(session.kind==='hallIncense'&&session.indoorIncenseApproach&&now>=session.arriveAt){
    const {from,to}=session.indoorIncenseApproach;
    const age=Math.min(now,session.returnAt??Infinity)-session.performAt;
    const advance=templeProgress(5650,6100,age)*(1-templeProgress(TEMPLE_INCENSE_PLACE+180,TEMPLE_INCENSE_PLACE+820,age));
    const recovery=session.returnAt==null?1:1-templeProgress(session.returnAt,session.endAt,now);
    const fraction=advance*recovery,x=from.x+(to.x-from.x)*fraction,z=from.z+(to.z-from.z)*fraction;
    return {x,y:templeGround(x,z),z,rotation:from.face,phase:0,walking:fraction>0&&fraction<.999};
  }
  const spot=session.target??templeStation(session.id);
  if(!spot)return null;
  const t=templeEase((now-session.startedAt)/Math.max(1,session.arriveAt-session.startedAt));
  let x=session.x+(spot.x-session.x)*t,z=session.z+(spot.z-session.z)*t;
  if(session.route?.length&&t<1){
    const distance=t*session.route.at(-1).distance;
    const i=session.route.findIndex(p=>p.distance>=distance),a=session.route[i-1]??{x:session.x,z:session.z,distance:0},b=session.route[i];
    const fraction=(distance-a.distance)/Math.max(.001,b.distance-a.distance);
    x=a.x+(b.x-a.x)*fraction;z=a.z+(b.z-a.z)*fraction;
  }
  const delta=spot.face-session.rotation;
  const rotation=session.rotation+Math.atan2(Math.sin(delta),Math.cos(delta))*t;
  const phase=session.performAt==null?0:clamp((now-session.performAt)/TEMPLE_ACTIVITY_LENGTH[session.kind??session.id],0,1);
  const ribbonStep=session.kind==='ribbon'&&session.placedAt?
    templeProgress(session.performAt+TEMPLE_RIBBON_ATTACH+260,session.performAt+TEMPLE_RIBBON_ATTACH+820,
      Math.min(now,session.returnAt??Infinity)):0;
  x-=.23*Math.sin(rotation)*ribbonStep;z-=.23*Math.cos(rotation)*ribbonStep;
  const step=session.padId?(templeGround(x,z,true)-templeGround(x,z))*(session.kind==='prayer'&&now>=session.performAt?1-templeKneelingPrayer(session,now).entry:1):0;
  return {x,y:templeGround(x,z)+step,z,rotation,phase,walking:ribbonStep>0&&ribbonStep<1||t<.999&&Math.hypot(spot.x-session.x,spot.z-session.z)>.02};
}

// Lời nhắn nguyên tác, dùng riêng cho hoạt động giải trí xin quẻ.
export const TEMPLE_FORTUNES=[
  'Hãy dành một lời cảm ơn cho người đã giúp bạn hôm nay.', 'Một bước chậm rãi vẫn đưa bạn về phía điều tử tế.',
  'Hãy lắng nghe trọn vẹn trước khi vội trả lời.', 'Bạn có thể nghỉ một lát rồi bắt đầu lại.',
  'Một lời hỏi thăm đủ làm ấm một cuộc trò chuyện.', 'Kiên nhẫn với mình như cách bạn kiên nhẫn với người thương.',
  'Hôm nay hãy để ý một điều nhỏ làm bạn mỉm cười.', 'Việc tốt nhỏ nhất cũng xứng đáng được ghi nhớ.',
  'Có những điều dịu lại khi ta cho chúng thời gian.', 'Hãy hỏi một người thân xem ngày của họ thế nào.',
  'Mỗi lúc biết dừng lại là một dịp nhìn mọi việc rõ hơn.', 'Giữ lòng rộng mở trước một ý kiến khác.',
  'Gói ghém một kỷ niệm đẹp bằng vài dòng chữ.', 'Hãy làm một việc quen thuộc với sự chú tâm trọn vẹn.',
  'Một câu xin lỗi chân thành có thể mở đầu cuộc trò chuyện mới.', 'Bạn có thể giản dị mà vẫn sống thật sâu sắc.',
  'Chúc bạn tìm được một khoảng yên để thở nhẹ hôm nay.', 'Tặng ai đó một lời động viên cụ thể.',
  'Nhớ giữ thời gian cho những người mình quý.', 'Nếu cần giúp đỡ, hãy thử nói ra điều bạn đang cần.',
  'Bắt đầu từ việc nhỏ mà bạn có thể làm ngay.', 'Ngồi yên một phút và lắng nghe âm thanh quanh mình.',
  'Hãy đối xử dịu dàng với những điều bạn chưa hiểu.', 'Thử nhìn một việc quen qua góc nhìn của người khác.',
  'Hôm nay bạn có thể chọn đáp lại bằng sự điềm tĩnh.', 'Mỗi cuộc gặp là một dịp thực hành lòng hiếu khách.',
  'Biết đủ đôi khi bắt đầu bằng việc nhìn lại điều mình đã có.', 'Làm một điều tử tế mà chỉ bạn biết.',
  'Giữ lời hứa nhỏ cũng là giữ gìn sự tin cậy.', 'Một ngày bận rộn vẫn có chỗ cho một bữa cơm thong thả.',
  'Hãy để một người bạn biết vì sao bạn quý họ.', 'Khi chưa tìm được lời, cứ lắng nghe thêm một chút.',
  'Thử dành buổi tối cho một việc bình dị mà bạn yêu thích.', 'Bạn có thể buông việc đã qua và chú tâm vào việc trước mắt.',
  'Chúc bạn có đủ kiên nhẫn cho việc đang học.', 'Tìm niềm vui trong việc chăm chút một góc nhỏ quanh mình.',
  'Hãy để câu nói tiếp theo mang theo thiện ý.', 'Một lời chúc bình an phù hợp với mọi cuộc chia tay.',
  'Nhớ tự chúc mừng những thay đổi nhỏ bạn đã làm được.', 'Gửi lời tốt lành và dành một phần bình yên cho chính mình.'
];
