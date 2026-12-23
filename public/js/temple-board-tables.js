import * as T from 'three';
import {BOARD_TABLES,BOARD_GAME_NAMES} from './board-game-layout.js';

export function buildTempleBoardTables(root,stone) {
  const group=new T.Group();
  group.name='Vườn cờ';
  root.add(group);
  const geometry=new T.BoxGeometry(1,1,1);
  const masonry=new T.InstancedMesh(geometry,stone,BOARD_TABLES.length*10);
  masonry.name='board-game-stone-furniture';masonry.castShadow=true;masonry.receiveShadow=true;
  group.add(masonry);
  const transform=new T.Object3D();let blockIndex=0;
  const block=(x,y,z,w,h,d)=>{
    transform.position.set(x,y,z);transform.scale.set(w,h,d);transform.updateMatrix();
    masonry.setMatrixAt(blockIndex++,transform.matrix);
  };
  const surfaces=new Map(),labels=new Map();let currentTables=[];
  for(const table of BOARD_TABLES){
    block(table.x,.44,table.z,.8,.88,.8);
    block(table.x,1,table.z,2.2,.24,2.2);
    for(const seat of table.seats){
      block(seat.x,.27,seat.z,.64,.54,.64);
      block(seat.x,.64,seat.z,.86,.20,.86);
    }
    const surface=new T.Mesh(geometry,stone);surface.position.set(table.x,1.124,table.z);surface.scale.set(2.05,.006,2.05);surface.receiveShadow=true;group.add(surface);
    surface.visible=false;surfaces.set(table.id,surface);
    const canvas=document.createElement('canvas');canvas.width=512;canvas.height=128;
    const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
    const sprite=new T.Sprite(new T.SpriteMaterial({map,depthTest:true,transparent:true}));sprite.position.set(table.x,2.75,table.z);sprite.scale.set(3.8,.95,1);sprite.visible=false;group.add(sprite);labels.set(table.id,{sprite,canvas,text:''});
  }
  masonry.instanceMatrix.needsUpdate=true;masonry.computeBoundingSphere();
  const materials=new Map();
  function pattern(game){
    if(materials.has(game))return materials.get(game);
    const canvas=document.createElement('canvas');canvas.width=canvas.height=256;
    const ctx=canvas.getContext('2d');ctx.fillStyle='#e8d1a0';ctx.fillRect(0,0,256,256);
    if(game==='chess'){
      for(let y=0;y<8;y++)for(let x=0;x<8;x++)if((x+y)%2){ctx.fillStyle='#8b6344';ctx.fillRect(x*32,y*32,32,32);}
    }else{
      const w=game==='xiangqi'?9:game==='go'?19:15,h=game==='xiangqi'?10:w;
      const px=x=>12+232*x/(w-1),py=y=>12+232*y/(h-1);
      ctx.strokeStyle='#705135';ctx.lineWidth=1.3;
      const line=(x,y,x2,y2)=>{ctx.beginPath();ctx.moveTo(px(x),py(y));ctx.lineTo(px(x2),py(y2));ctx.stroke();};
      for(let y=0;y<h;y++)line(0,y,w-1,y);
      for(let x=0;x<w;x++){
        if(game==='xiangqi'&&x>0&&x<w-1){line(x,0,x,4);line(x,5,x,9);}
        else line(x,0,x,h-1);
      }
      if(game==='xiangqi'){
        for(const y of [0,7]){line(3,y,5,y+2);line(5,y,3,y+2);}
        ctx.font='bold 12px sans-serif';ctx.fillStyle='#705135';ctx.fillText('SỞ HÀ',34,132);ctx.fillText('HÁN GIỚI',148,132);
      }
      if(game==='go'){ctx.fillStyle='#705135';for(const x of [3,9,15])for(const y of [3,9,15]){ctx.beginPath();ctx.arc(px(x),py(y),2.5,0,Math.PI*2);ctx.fill();}}
    }
    const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;
    const material=new T.MeshStandardMaterial({map:texture,roughness:.95});
    materials.set(game,material);return material;
  }
  function update(now=Date.now()){
    for(const [id,label] of labels){
      const t=currentTables.find(t=>t.id===id);label.sprite.visible=Boolean(t?.game);if(!t?.game)continue;
      const elapsed=Math.floor(Math.max(0,(t.endedAt??now)-(t.startedAt??now))/1000);
      const title=BOARD_GAME_NAMES[t.game]+' · Bàn '+id;
      const status=t.status==='waiting'?'Đang chờ đối thủ':t.status==='ended'?'Đã kết thúc':Math.floor(elapsed/60)+':'+String(elapsed%60).padStart(2,'0');
      const names=t.names.join(' – ');const text=title+status+names;if(text===label.text)continue;label.text=text;
      const ctx=label.canvas.getContext('2d');ctx.clearRect(0,0,512,128);ctx.fillStyle='#3c2c18ee';ctx.beginPath();ctx.roundRect(4,4,504,120,18);ctx.fill();ctx.textAlign='center';ctx.fillStyle='#f8e4b0';ctx.font='bold 30px sans-serif';ctx.fillText(title,256,38,478);ctx.font='24px sans-serif';ctx.fillText(names,256,71,478);ctx.fillText(status,256,106,478);label.sprite.material.map.needsUpdate=true;
    }
  }
  return {update,
    sync(tables){currentTables=tables??[];for(const [id,surface] of surfaces){const table=tables?.find(t=>t.id===id);surface.visible=Boolean(table?.game);if(surface.visible)surface.material=pattern(table.game);}update();},
    dispose(){masonry.dispose();geometry.dispose();for(const {sprite} of labels.values()){sprite.material.map.dispose();sprite.material.dispose();}for(const m of materials.values()){m.map.dispose();m.dispose();}group.removeFromParent();}
  };
}
