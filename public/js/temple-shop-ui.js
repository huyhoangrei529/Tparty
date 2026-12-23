import {templePlantGrowthStage,templePlantVisualGrowth} from './temple-rules.js?v=20261222-garden2';
import {TEMPLE_CATEGORIES,TEMPLE_MERCHANDISE,isTempleGear,templePlantProduct} from './temple-merchandise.js?v=20261217-01';
import {showTempleShopImage} from './temple-shop-images.js?v=20261218-06';

const currency=new Intl.NumberFormat('vi-VN');
const money={copper:'Đồng',silver:'Bạc'};
const moneyClass={copper:'temple-money-copper',silver:'temple-money-silver'};
const gardenDate=new Intl.DateTimeFormat('vi-VN',{dateStyle:'short',timeStyle:'short',timeZone:'Asia/Ho_Chi_Minh'});
export function templeShop({node,button,display,send,isOpen,toast,preview,nonce,close,use}){
  const requests=new Map(),selection=new Map();
  let category='offering',gardenId=null,store=null,garden=null,revision=0,pending=false,wardrobe=false;
  let layout,tabs,summary,feature,cards,plantTools,gardenRefresh=0,clockTimer=0,fruitTools,syncedAt=0;
  const price=item=>item.free?'Miễn phí':item.achievement?'Quà thành tựu':item.price!=null?currency.format(item.price)+' '+money[item.currency]:'Quà';
  const funds=item=>store?.balances?.[item.currency]??0;
  const countdown=ms=>[Math.floor(ms/3_600_000),Math.floor(ms/60_000)%60,Math.floor(ms/1000)%60]
    .map(n=>String(n).padStart(2,'0')).join(':');
  function reset(){
    revision++;pending=false;store=garden=null;gardenId=null;preview(null);clearTimeout(gardenRefresh);clearInterval(clockTimer);
  }
  function open(gardenStation=null,offering=null,inventoryOnly=false){
    reset();
    wardrobe=inventoryOnly;
    const attempt=revision;
    gardenId=gardenStation;
    if(gardenId)category='garden';
    if(offering){category='offering';selection.set(category,offering);}
    layout=node('div','','temple-shop');tabs=node('nav','','temple-shop-tabs');tabs.setAttribute('aria-label','Danh mục cửa hàng');
    summary=node('div','Đang tải danh mục…','temple-seed-balance');
    feature=node('div','','temple-shop-feature-slot');cards=node('div','','temple-shop-cards');plantTools=node('div','','temple-plant-tools');
    fruitTools=node('div','','temple-fruit-tools');layout.append(tabs,summary,feature,plantTools,fruitTools,cards);
    for(const {id,name} of TEMPLE_CATEGORIES){
      const tab=button(name,()=>{category=id;clearTimeout(gardenRefresh);clearInterval(clockTimer);paint();},'temple-shop-tab');
      tab.dataset.category=id;tabs.append(tab);
    }
    display(wardrobe?'wardrobe':'shop',wardrobe?'Tủ đồ':'Cửa hàng',layout);paint();
    send({command:'merch',garden:gardenId},result=>{
      if(attempt!==revision||!isOpen())return;
      if(result?.ok){store=result;garden=result.garden;syncedAt=performance.now();paint();}
      else{summary.textContent=gardenId?'Không thể mở vườn tại vị trí này.':wardrobe?'Chưa tải được tủ đồ.':'Chưa tải được danh mục.';summary.append(button('Thử lại',()=>open(gardenStation,offering,inventoryOnly)));}
    },true);
  }
  function image(item,priority){
    const output=node('img','','temple-shop-image');
    output.alt=item.name;output.width=180;output.height=160;output.decoding='async';
    showTempleShopImage(output,item,priority);return output;
  }
  function paint(){
    const available=wardrobe?(store?.items??[]).filter(item=>item.owned||item.quantity>0):store?.items??TEMPLE_MERCHANDISE;
    const fruit=store?.fruits?.some(fruit=>fruit.quantity>0);
    const categoryOwned=kind=>available.some(item=>item.kind===kind)||kind==='garden'&&fruit;
    if(wardrobe&&!categoryOwned(category))category=available[0]?.kind??(fruit?'garden':'offering');
    const items=available.filter(item=>item.kind===category);
    const item=items.find(product=>selection.get(category)===product.id)??items[0];
    for(const tab of tabs.children){
      tab.hidden=wardrobe&&!categoryOwned(tab.dataset.category);
      tab.setAttribute('aria-pressed',String(tab.dataset.category===category));
    }
    if(store){
      summary.replaceChildren();
      if(!store.signedIn)summary.textContent='Khách viếng chùa';
      else for(const key of ['copper','silver']){
        const pill=node('span',`${currency.format(store.balances?.[key]??0)} ${money[key]}`,'temple-money '+moneyClass[key]);
        summary.append(pill);
      }
    }
    cards.replaceChildren();
    for(const [index,product] of items.entries()){
      const card=button('',()=>{
        selection.set(category,product.id);select(product);
        feature.scrollIntoView({block:'nearest'});
      },'temple-shop-card');
      card.dataset.product=product.id;
      const equipped=store?.gear?.[product.kind]===product.id&&!(product.kind==='robe'&&store.aoLam);
      const status=equipped?(wardrobe?'Đang trang bị':'Đang sử dụng'):product.owned?'Đã sở hữu':wardrobe?'Có '+product.quantity:price(product);
      const cost=node('small',status,!wardrobe&&!equipped&&!product.free&&!product.owned&&product.price!=null?'temple-garden-price '+moneyClass[product.currency]:'');
      card.append(image(product,index<8?2:9),node('strong',product.name),cost);
      if(product.kind==='garden')card.append(node('small',`24 giờ · ${product.fruits?product.fruits+' quả':'Cây cảnh'}`,'temple-caption'));
      if(product.quantity||product.kind==='garden'&&store)card.append(node('span',`×${product.quantity??0}`,'temple-shop-quantity'));
      cards.append(card);
    }
    if(item)select(item);
    else{
      preview(null);plantTools.replaceChildren();fruitTools.replaceChildren();
      feature.replaceChildren();
      if(fruit&&category==='garden')paintFruits();
      else if(store)feature.append(node('p','Tủ đồ của bạn chưa có vật phẩm.','temple-caption'));
    }
  }
  function select(item){
    for(const card of cards.children)card.setAttribute('aria-pressed',String(card.dataset.product===item.id));
    feature.replaceChildren();
    const panel=node('section','','temple-shop-feature'),copy=node('div','','temple-shop-description');
    panel.append(image(item,0),copy);feature.append(panel);
    copy.append(node('h3',item.name));
    if(item.description)copy.append(node('p',item.description));
    if(item.achievement&&!item.owned)copy.append(node('p','Hoàn thành thành tựu · '+item.achievement));
    if(item.kind==='garden'){
      copy.append(node('p','Thời gian trong vườn · 24 giờ'));
      copy.append(node('small',item.fruits?`${item.fruits} quả tự vào túi sau 24 giờ`:'Cây cảnh – Không cho quả','temple-caption'));
    }
    if(['offering','garden'].includes(item.kind)&&store)copy.append(node('p',`Số lượng sở hữu · ${item.quantity}`));
    if((item.kind==='offering'||wardrobe&&item.kind==='garden'&&!garden)&&store&&(item.free||item.quantity))copy.append(button('Sử dụng',()=>use(item)));
    if(item.id==='temple_lotus_lantern')copy.append(node('small','Mỗi lần mua nhận 1 đèn.','temple-caption'));
    if(item.kind==='cushion')copy.append(node('small','Trang bị để đổi diện mạo các bồ đoàn trống trên màn hình của bạn.','temple-caption'));
    if(isTempleGear(item)){
      const stage=node('div','','temple-shop-avatar');stage.setAttribute('aria-label','Xem thử '+item.name);feature.append(stage);
      preview(stage,item);
    }else preview(null);
    const cosmetic=isTempleGear(item);
    if(cosmetic&&(item.owned||item.free)){
      const equipped=store?.gear?.[item.kind]===item.id&&!(item.kind==='robe'&&store.aoLam);
      if(equipped||item.free)copy.append(node('small',equipped?(wardrobe?'Đang trang bị':'Đang sử dụng'):'Miễn phí','temple-caption'));
      const equip=button(equipped?'Tháo trang bị':wardrobe||item.kind==='weapon'||item.kind==='cloud'?'Trang bị':'Sử dụng',
        ()=>mutate(equip,{command:'merchEquip',id:item.id,equip:!equipped}));
      equip.disabled=pending;copy.append(equip);
    }else if(!wardrobe&&(item.free||item.price==null)){
      copy.append(node('small',price(item),'temple-caption'));
    }else if(!wardrobe){
      const buy=button(`Mua · ${price(item)}`,()=>{
        const requestId=requests.get(item.id)??nonce();requests.set(item.id,requestId);
        const quote={price:item.price,currency:item.currency};
        const confirm=button(`Xác nhận mua · ${price(item)}`,()=>mutate(confirm,{command:'merchBuy',id:item.id,requestId,quote}), 'temple-button primary');
        buy.replaceWith(confirm);confirm.focus({preventScroll:true});
      },'temple-button primary');
      buy.disabled=pending||!item.available||!store?.signedIn||funds(item)<item.price;
      buy.classList.add('temple-garden-price',moneyClass[item.currency]);
      copy.append(buy);
      if(store&&item.available&&!store.signedIn)copy.append(node('small','Đăng nhập để mua.','temple-caption'));
      if(store&&item.available&&store.signedIn&&funds(item)<item.price)copy.append(node('small','Không đủ tiền','temple-caption'));
    }
    if(garden&&category==='garden'){
      const plant=button('Chọn ô trồng',()=>plantTools.querySelector('button:not(:disabled)')?.focus());
      plant.disabled=!(item.quantity||item.free)||garden.planting.count>=garden.planting.limit;copy.append(plant);
      paintGarden(item);
    }
    else{
      plantTools.replaceChildren();
      if(item.kind==='garden')copy.append(node('small','Đến vườn và chọn Trồng cây để dùng vật phẩm.','temple-caption'));
    }
    paintFruits();
  }
  function paintFruits(){
    fruitTools.replaceChildren();
    if(category!=='garden'||!store?.fruits?.some(fruit=>fruit.quantity))return;
    const panel=node('details','','temple-garden-records');panel.append(node('summary','Quả trong túi'));panel.open=true;
    for(const fruit of store.fruits.filter(fruit=>fruit.quantity)){
      const row=node('div','','temple-garden-plant');
      const label=node('label',`${fruit.name} · ${fruit.quantity} quả · 1 quả = 1 Bạc`);
      const quantity=node('input');quantity.type='number';quantity.min='1';quantity.max=String(fruit.quantity);quantity.step='1';quantity.value='1';
      quantity.setAttribute('aria-label','Số quả muốn đổi');
      const all=button('Tất cả',()=>{quantity.value=String(fruit.quantity);update();});
      const exchange=button('Đổi bạc',()=>{
        const amount=quantity.valueAsNumber,token=`fruit-${fruit.id}-${amount}`;
        const requestId=requests.get(token)??nonce();requests.set(token,requestId);
        const confirm=button(`Xác nhận đổi ${amount} quả lấy ${amount} Bạc`,()=>mutate(confirm,
          {command:'exchangeFruit',seedId:fruit.id,amount,requestId,garden:gardenId,page:garden?.page},token),'temple-button primary');
        exchange.replaceWith(confirm);quantity.disabled=all.disabled=true;confirm.focus();
      });
      function update(){exchange.disabled=pending||!quantity.validity.valid||!Number.isSafeInteger(quantity.valueAsNumber);}
      quantity.oninput=update;update();
      label.append(quantity);row.append(label,all,exchange);panel.append(row);
    }
    fruitTools.append(panel);
  }
  function refreshGarden(page=garden.page){
    const attempt=revision;
    send({command:'merch',garden:gardenId,page},result=>{
      if(attempt!==revision||!isOpen())return;
      if(result?.ok){store=result;garden=result.garden;syncedAt=performance.now();paint();}
      else{garden=null;paint();}
    },true);
  }
  function paintGarden(item){
    clearTimeout(gardenRefresh);clearInterval(clockTimer);
    const plots=node('div','','temple-garden-plots');
    const {count,limit,resetAt}=garden.planting;
    plantTools.replaceChildren(node('strong',`Trồng cây hôm nay: ${count}/${limit}`),
      node('p',count>=limit?'Bạn đã trồng đủ 3 cây trong ngày. Hãy quay lại vào ngày mai.':'Chọn ô để trồng '+item.name.toLocaleLowerCase('vi'),'temple-caption'),plots);
    let row,lastRow;
    garden.plots.forEach(plot=>{
      if(lastRow!==plot.row||!row){lastRow=plot.row;row=node('div','','temple-garden-row');plots.append(row);}
      const label=plot.state==='reserved'?'Đang trồng':plot.state==='planted'?'Đã có cây':'Trồng';
      const number=plot.id.split('-').at(-1);
      const control=button(number,()=>mutate(control,{command:'plant',id:gardenId,seedId:item.seedId,plotId:plot.id}));
      control.title=`Ô ${number} · ${label}`;control.setAttribute('aria-label',control.title);control.dataset.state=plot.state;
      control.disabled=pending||count>=limit||!(item.quantity||item.free)||plot.state!=='available';row.append(control);
    });
    const occupied=garden.plots.filter(plot=>plot.state==='planted').length;
    plantTools.append(node('p',`${occupied}/${garden.plots.length} ô đã có cây · ô xanh đã có cây, ô vàng đang được giữ.`,'temple-caption'));
    if(garden.overflowCount)plantTools.append(node('p',`${garden.overflowCount} cây cũ được bảo toàn, chờ ô trống hoặc đủ thời gian thu hoạch.`,'temple-caption'));
    const gifts=Object.values(garden.gifts??{});
    if(gifts.length){
      const inventory=node('details','','temple-garden-records');inventory.append(node('summary','Quà từ vườn trong túi'));
      for(const gift of gifts)inventory.append(node('p',`${gift.name} ×${gift.quantity}`,'temple-caption'));
      plantTools.append(inventory);
    }
    const details=node('details','','temple-garden-records');details.open=true;details.append(node('summary','Cây của bạn'));
    let next=resetAt;
    const clocks=[];
    for(const plant of garden.ownedPlants??[]){
      const product=templePlantProduct(plant.seedId),end=plant.expiresAt??plant.plantedAt+plant.growthMs;
      const line=node('div','','temple-garden-plant');
      const time=node('small','','temple-caption'),stage=node('p','','temple-caption');
      clocks.push({time,stage,end,start:plant.plantedAt});
      line.append(node('p',product?.name??'Cây đã trồng','temple-caption'),
        node('small',`${plant.owner??'Cây của bạn'} · Trồng lúc ${gardenDate.format(plant.plantedAt)} · Hết hạn ${gardenDate.format(end)}`,'temple-caption'),
        stage,time,...(!plant.displayPlotId?[node('small','Cây được bảo toàn, chờ ô trống.','temple-caption')]:[]),node('p',product?.fruits?`Quả nhận được · ${product.fruits} · Chờ tự thu`:'Cây cảnh – Không cho quả','temple-caption'));
      if(end>garden.serverTime)next=Math.min(next,end);
      details.append(line);
    }
    if(garden.lastPage>0){
      const pages=node('div','','temple-buttons');
      for(const [offset,name] of [[-1,'Trang trước'],[1,'Trang sau']]){
        const page=garden.page+offset,control=button(name,()=>refreshGarden(page));
        control.disabled=page<0||page>garden.lastPage;pages.append(control);
      }
      details.append(pages);
    }
    if(garden.ownedPlants?.length)plantTools.append(details);
    const update=()=>{
      const now=garden.serverTime+performance.now()-syncedAt;
      for(const {time,stage,end,start} of clocks){
        const growth=templePlantVisualGrowth({plantedAt:start,growthMs:end-start},now);
        stage.textContent=['Mới trồng','Cây non','Đang phát triển','Cây trưởng thành'][templePlantGrowthStage(growth)];
        time.textContent=`Thời gian còn lại · ${countdown(Math.max(0,end-now))}`;
      }
    };
    if(clocks.length){update();clockTimer=setInterval(update,1000);}
    if(Number.isFinite(next)){
      const delay=Math.min(2_000_000_000,Math.max(300,next-garden.serverTime+180));
      gardenRefresh=setTimeout(()=>{if(isOpen()&&category==='garden'&&!pending)refreshGarden(garden.page);},delay);
    }
  }
  function mutate(control,payload,token=payload.id){
    if(pending)return;
    const attempt=revision;pending=true;control.disabled=true;
    send(payload,result=>{
      if(['merchBuy','exchangeFruit'].includes(payload.command)&&result)requests.delete(token);
      if(attempt!==revision||!isOpen())return;
      pending=false;
      if(payload.command==='plant'){
        if(result?.ok)close();else refreshGarden();
      }else if(result?.ok){
        preview(null);
        store=result;
        if(result.garden){garden=result.garden;syncedAt=performance.now();}
        paint();
        const id=selection.get(category);
        [...cards.children].find(card=>card.dataset.product===id)?.focus({preventScroll:true});
        toast(payload.command==='merchBuy'?'Đã mua sản phẩm.':payload.command==='exchangeFruit'?
          `Đã đổi ${payload.amount} quả lấy ${payload.amount} Bạc.`:'Đã cập nhật trang bị.');
      }else if(result?.error==='PRICE_CHANGED'){
        open(gardenId,null,wardrobe);
      }else control.disabled=false;
    });
  }
  function updateInventory({shop:wallet}){
    if(!store||!isOpen())return;
    store={...store,...wallet};
    if(garden)refreshGarden();
    else paint();
  }
  function updateGear(gear){
    if(!store||!isOpen()||pending)return;
    store={...store,...gear};paint();
  }
  return {open,reset,updateInventory,updateGear};
}
