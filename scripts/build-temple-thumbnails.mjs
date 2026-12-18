import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {mkdir,mkdtemp,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {dirname,join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import express from 'express';
import {TEMPLE_MERCHANDISE} from '../public/js/temple-merchandise.js';
import {TEMPLE_THUMBNAIL_VERSION} from '../public/js/temple-shop-images.js';

const root=fileURLToPath(new URL('../',import.meta.url));
const chrome=process.env.CHROME_PATH||(process.platform==='win32'?
  'C:/Program Files/Google/Chrome/Application/chrome.exe':'google-chrome');
const path=join(root,'public','assets','temple-shop',TEMPLE_THUMBNAIL_VERSION);
const gearOnly=process.argv.includes('--gear');
const items=gearOnly?TEMPLE_MERCHANDISE.filter(item=>item.kind==='cloud'||item.kind==='weapon'):TEMPLE_MERCHANDISE;
const expected=new Set([...(gearOnly?[]:['fallback']),...items.map(item=>item.id)]);
const uploaded=new Set();
await mkdir(path,{recursive:true});
const profile=await mkdtemp(join(tmpdir(),'temple-thumbnails-'));

const app=express();
const runner=`
<!doctype html><title>Temple thumbnail build</title>
<script type="importmap">{"imports":{"three":"/vendor/three.module.js","three/addons/":"/vendor-addons/"}}</script>
<script type="module">
import {TEMPLE_MERCHANDISE} from '/js/temple-merchandise.js';
import {createTempleThumbnailRenderer} from '/js/temple-thumbnail-renderer.js';
const save=async(id,blob)=>{
  const response=await fetch('/render/'+id,{method:'POST',body:blob});
  if(!response.ok)throw Error('Unable to save '+id);
};
try{
  const renderer=createTempleThumbnailRenderer();
  try{
    if(${!gearOnly})await save('fallback',await renderer.fallback());
    for(const item of TEMPLE_MERCHANDISE){
      if(${gearOnly}&&item.kind!=='weapon'&&item.kind!=='cloud')continue;
      await save(item.id,await renderer.draw(item));
    }
  }finally{renderer.dispose();}
  await fetch('/complete',{method:'POST'});
}catch(error){
  await fetch('/failed',{method:'POST',body:error.stack||String(error)});
}
</script>`;

let complete,fail;
const build=new Promise((resolve,reject)=>{complete=resolve;fail=reject;});
app.get('/',(_req,res)=>res.type('html').send(runner));
app.post('/render/:id',express.raw({type:'image/webp',limit:'100kb'}),async(req,res)=>{
  const {id}=req.params;
  if(!expected.has(id)||!Buffer.isBuffer(req.body)||req.body.toString('ascii',8,12)!=='WEBP')return res.sendStatus(400);
  try{
    await writeFile(join(path,id+'.webp'),req.body);
    uploaded.add(id);res.sendStatus(204);
  }catch(error){res.sendStatus(500);fail(error);}
});
app.post('/complete',(_req,res)=>{
  res.sendStatus(204);
  if(uploaded.size===expected.size)complete();else fail(new Error('Missing product thumbnails'));
});
app.post('/failed',express.text(),(req,res)=>{res.sendStatus(204);fail(new Error(req.body));});
app.use('/vendor',express.static(join(root,'node_modules','three','build')));
app.use('/vendor-addons',express.static(join(root,'node_modules','three','examples','jsm')));
app.use(express.static(join(root,'public')));
const server=app.listen(0,'127.0.0.1');
await once(server,'listening');

const child=spawn(chrome,['--headless=new','--enable-unsafe-swiftshader','--use-angle=swiftshader',
  '--disable-extensions','--no-first-run',`--user-data-dir=${profile}`,`http://127.0.0.1:${server.address().port}`],
{stdio:'ignore',windowsHide:true});
child.on('error',fail);child.on('exit',code=>fail(new Error(`Chrome exited with code ${code}`)));
const timeout=setTimeout(()=>fail(new Error('Chrome did not finish building thumbnails')),100_000);
try{
  await build;
  console.log(`Built ${uploaded.size} WebP files in ${path}`);
}finally{
  clearTimeout(timeout);child.kill();server.close();
  if(dirname(resolve(profile))===resolve(tmpdir())){
    await rm(profile,{recursive:true,force:true,maxRetries:2}).catch(()=>{});
  }
}
