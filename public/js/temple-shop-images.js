import {TEMPLE_CATEGORIES,TEMPLE_MERCHANDISE} from './temple-merchandise.js?v=20261217-01';

export const TEMPLE_THUMBNAIL_VERSION='p22';
const gearId=id=>/^temple_(weapon|cloud)_/.test(id);
export const templeThumbnailUrl=id=>`/assets/temple-shop/${TEMPLE_THUMBNAIL_VERSION}/${id}.webp`+(gearId(id)?'?v=2':'');
const fallback=templeThumbnailUrl('fallback');

export function createTempleImageCache({concurrency=3,load,retryDelays=[450,1350],failed}){
  const entries=new Map(),waiting=new Set();
  let running=0,order=0;
  function schedule(){
    while(running<concurrency&&waiting.size){
      const entry=[...waiting].sort((a,b)=>a.priority-b.priority||a.order-b.order)[0];
      waiting.delete(entry);running++;entry.status='loading';entry.attempts++;
      Promise.resolve().then(()=>load(entry.url,entry.id)).then(resource=>{
        entry.status='ready';entry.resource=resource;entry.resolve(resource);
      },error=>{
        const delay=retryDelays[entry.attempts-1];
        if(delay==null){
          entry.status='failed';entry.resource=fallback;entry.resolve(fallback);failed?.(entry.url,error);
        }else{
          entry.status='retry';
          setTimeout(()=>{entry.status='queued';waiting.add(entry);schedule();},delay);
        }
      }).finally(()=>{running--;schedule();});
    }
  }
  function request(id,priority=20){
    let entry=entries.get(id);
    if(entry){entry.priority=Math.min(entry.priority,priority);return entry.promise;}
    entry={id,url:templeThumbnailUrl(id),priority,order:order++,attempts:0,status:'queued'};
    entry.promise=new Promise(resolve=>{entry.resolve=resolve;});
    entries.set(id,entry);waiting.add(entry);schedule();
    return entry.promise;
  }
  return {request,ready:id=>entries.get(id)?.resource};
}

let liveRenderer,rendererIdle=0,rendering=Promise.resolve();
function renderMissing(item){
  const job=rendering.then(async()=>{
    clearTimeout(rendererIdle);
    const {createTempleThumbnailRenderer}=await import('./temple-thumbnail-renderer.js?v=20261218-06');
    liveRenderer??=createTempleThumbnailRenderer();
    try{return await liveRenderer.draw(item);}
    finally{
      rendererIdle=setTimeout(()=>{liveRenderer?.dispose();liveRenderer=null;},4500);
    }
  });
  rendering=job.catch(()=>{});
  return job;
}

async function decode(blob){
  const src=URL.createObjectURL(blob);
  try{
    const image=new Image();image.decoding='async';image.src=src;await image.decode();
    return src;
  }catch(error){URL.revokeObjectURL(src);throw error;}
}
async function load(url,id){
  try{
    const response=await fetch(url,{cache:'force-cache',signal:AbortSignal.timeout(7000)});
    if(!response.ok||!response.headers.get('content-type')?.startsWith('image/'))throw new Error(`Ảnh ${response.status}`);
    return await decode(await response.blob());
  }catch(error){
    const item=gearId(id)&&TEMPLE_MERCHANDISE.find(product=>product.id===id);
    if(!item)throw error;
    return decode(await renderMissing(item));
  }
}

let cache,started=false;
function sharedCache(){
  if(!cache){
    const limited=matchMedia('(pointer: coarse)').matches||navigator.connection?.saveData;
    cache=createTempleImageCache({concurrency:limited?2:3,load,
      failed:(url,error)=>console.warn('Không tải được ảnh cửa hàng Chùa An Lạc',url,error.message)});
  }
  return cache;
}

export function preloadTempleShopImages(){
  if(started)return;
  started=true;
  const preload=()=>{
    const library=sharedCache();
    const groups=TEMPLE_CATEGORIES.map(({id})=>TEMPLE_MERCHANDISE.filter(item=>item.kind===id));
    // Round-robin the first row from each category before the rest of the catalog.
    const count=Math.max(...groups.map(group=>group.length));
    for(let i=0;i<count;i++)for(const group of groups)if(group[i])library.request(group[i].id,10+i);
  };
  if(typeof requestIdleCallback==='function')requestIdleCallback(preload,{timeout:850});
  else setTimeout(preload,100);
}

export function showTempleShopImage(image,item,priority){
  const library=sharedCache(),ready=library.ready(item.id);
  image.src=ready??fallback;
  if(!ready)library.request(item.id,priority).then(src=>{if(image.isConnected)image.src=src;});
}
