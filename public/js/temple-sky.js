import * as T from 'three';
import {createTempleSkyRandom,TEMPLE_SKY_SEED} from './temple-atmosphere.js?v=20261213-01';

export const TEMPLE_STAR_COUNT=8192;
const TAU=2*Math.PI,CLOUD_SIZE=512,MOON_SIZE=128;
let cloudPixels,moonPixels,starData;

function noiseGrid(size,random){
  const values=Float32Array.from({length:size**2},random),mask=size-1;
  return (u,v)=>{
    const x=u*size,y=v*size,ix=Math.floor(x),iy=Math.floor(y),dx=x-ix,dy=y-iy;
    const a=dx*dx*(3-2*dx),b=dy*dy*(3-2*dy),row=(iy&mask)*size,nextRow=((iy+1)&mask)*size;
    const k=ix&mask,l=(ix+1)&mask;
    return T.MathUtils.lerp(T.MathUtils.lerp(values[row+k],values[row+l],a),T.MathUtils.lerp(values[nextRow+k],values[nextRow+l],a),b);
  };
}

function cloudField(){
  const random=createTempleSkyRandom(TEMPLE_SKY_SEED);
  const octaves=[4,8,16,32,64].map(size=>noiseGrid(size,random));
  const field=new Uint8Array(CLOUD_SIZE**2);
  for(let y=0;y<CLOUD_SIZE;y++)for(let x=0;x<CLOUD_SIZE;x++){
    const u=x/CLOUD_SIZE,v=y/CLOUD_SIZE;
    const density=octaves[0](u,v)*.44+octaves[1](u,v)*.27+octaves[2](u,v)*.15+octaves[3](u,v)*.09+octaves[4](u,v)*.05;
    field[y*CLOUD_SIZE+x]=Math.round(density*255);
  }
  return field;
}

function lunarSurface(){
  const random=createTempleSkyRandom(TEMPLE_SKY_SEED+1),broad=noiseGrid(8,random),detail=noiseGrid(32,random);
  const maria=[[-.37,.20,.33,.26,.23],[-.10,.31,.31,.18,.20],[.28,.36,.27,.33,.24],[.46,.13,.17,.27,.16],[-.24,-.27,.30,.17,.21],[.18,-.36,.19,.20,.11]];
  const craters=Array.from({length:30},()=>{
    const a=random()*TAU,d=.85*Math.sqrt(random());
    return [d*Math.cos(a),d*Math.sin(a),.025+.14*random()**3];
  });
  const field=new Uint8Array(MOON_SIZE**2);
  for(let y=0;y<MOON_SIZE;y++)for(let x=0;x<MOON_SIZE;x++){
    const u=(x+.5)/MOON_SIZE,v=(y+.5)/MOON_SIZE,a=2*u-1,b=2*v-1;
    let shade=.83+.24*(broad(u,v)-.5)+.17*(detail(u,v)-.5)+(.33*b-.20*a)*.14;
    for(const [cx,cy,rx,ry,depth] of maria){
      const d=((a-cx)/rx)**2+((b-cy)/ry)**2;
      shade-=depth*Math.exp(-2*d)*(.65+.7*broad(u,v));
    }
    for(const [cx,cy,size] of craters){
      if(Math.abs(a-cx)>size*1.5||Math.abs(b-cy)>size*1.5)continue;
      const d=Math.hypot(a-cx,b-cy)/size;
      shade+=.095*Math.exp(-((d-1)**2)*25)-.13*Math.exp(-(d**2)*3);
    }
    field[y*MOON_SIZE+x]=Math.round(T.MathUtils.clamp(shade,.30,1)*255);
  }
  return field;
}

function stars(){
  const random=createTempleSkyRandom(TEMPLE_SKY_SEED+2);
  const positions=new Float32Array(TEMPLE_STAR_COUNT*3),style=new Float32Array(TEMPLE_STAR_COUNT*4);
  for(let i=0;i<TEMPLE_STAR_COUNT;i++){
    let y,a,x,z;
    do {
      y=random();a=random()*TAU;
      x=Math.cos(a)*Math.sqrt(1-y*y);z=Math.sin(a)*Math.sqrt(1-y*y);
    }while(random()>.64+.34*Math.exp(-10*Math.abs(.54*x+.50*y-.68*z)));
    positions.set([x,y,z],i*3);
    style.set([random(),random(),random(),random()],i*4);
  }
  return {positions,style};
}

function texture(data,size,repeat=false){
  const map=new T.DataTexture(data,size,size,T.RedFormat);
  map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;map.generateMipmaps=true;
  if(repeat)map.wrapS=map.wrapT=T.RepeatWrapping;
  map.needsUpdate=true;
  return map;
}

const skyVertex=`varying vec3 skyDirection;
  void main(){
    skyDirection=position;
    vec4 clip=projectionMatrix*vec4(mat3(viewMatrix)*position,1.0);
    gl_Position=clip.xyww;gl_Position.z*=.999998;
  }`;
const skyFragment=`varying vec3 skyDirection;
  uniform vec3 horizon,zenith,cloudTint,cloudShade,sunDirection,moonDirection,sunTint;
  uniform sampler2D cloudMap,moonMap;
  uniform vec2 cloudDrift;
  uniform float cloudOpacity,cloudLayers,cloudMipBias,moonlight,daylight,twilight;
  void main(){
    vec3 dir=normalize(skyDirection);
    float height=smoothstep(-.10,.82,dir.y);
    vec3 color=mix(horizon,zenith,height);
    float facing=dot(dir,sunDirection),sunlight=max(0.0,facing);
    float coolSide=0.0;
    if(twilight>.002){
      coolSide=(1.0-smoothstep(-.50,.58,facing))*twilight;
      color=mix(color,mix(vec3(.19,.23,.39),vec3(.09,.12,.24),height),coolSide*.74);
    }
    color+=sunTint*daylight*(pow(sunlight,15.0)*.19+smoothstep(.99965,.99991,sunlight)*.68);
    float lunar=dot(dir,moonDirection);
    if(moonlight>.001 && lunar>.986){
      vec3 right=normalize(cross(vec3(0.0,1.0,0.0),moonDirection));
      vec3 up=cross(moonDirection,right);
      vec2 uv=vec2(dot(dir,right),dot(dir,up))/.058;
      float rim=length(uv);
      float halo=pow(max(0.0,1.0-rim/2.6),3.5);
      color+=vec3(.40,.46,.65)*halo*.21*moonlight;
      if(rim<1.03){
        float surface=texture2D(moonMap,uv*.5+.5).r;
        vec3 moonColor=vec3(.97,.93,.79)*surface*(.92-.20*rim*rim);
        color=mix(color,moonColor,(1.0-smoothstep(.965,1.013,rim))*moonlight);
      }
    }
    if(dir.y>.015 && cloudLayers>.5 && cloudOpacity>.001){
      float altitude=max(.12,dir.y+.19);
      vec2 uv=dir.xz*.24/altitude+cloudDrift;
      float density=texture2D(cloudMap,uv,cloudMipBias).r;
      float coverage=smoothstep(.48,.67,density)*.93;
      float sunlightEdge=smoothstep(.49,.66,density)*(.74+.26*sunlight);
      vec3 litCloud=mix(cloudShade,cloudTint,sunlightEdge);
      if(coolSide>.002)litCloud=mix(litCloud,vec3(.29,.31,.49),coolSide*.56);
      if(cloudLayers>1.5){
        float highCloud=texture2D(cloudMap,dir.xz*.16/altitude-cloudDrift.yx+vec2(.33,.60)).r;
        vec3 highTint=cloudTint*.84;
        if(coolSide>.002)highTint=mix(highTint,vec3(.29,.31,.49),coolSide*.48);
        color=mix(color,highTint,smoothstep(.54,.74,highCloud)*cloudOpacity*.47*smoothstep(.025,.26,dir.y));
      }
      color=mix(color,litCloud,coverage*cloudOpacity*smoothstep(.015,.23,dir.y));
    }
    gl_FragColor=vec4(color,1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

const starVertex=`attribute vec4 starStyle;
  uniform vec3 moonDirection;
  uniform float starVisibility,skyTime,pixelRatio;
  varying vec4 starColor;
  void main(){
    float prominent=pow(starStyle.x,5.0);
    float onset=.38*(1.0-prominent);
    float show=smoothstep(onset,onset+.38,starVisibility);
    float rate=floor(mix(1800.0,13000.0,starStyle.y));
    float flicker=1.0+sin(6.2831853*(fract(skyTime*rate)+starStyle.z))*(.11+.19*prominent);
    vec3 cool=vec3(.70,.84,1.0),warm=vec3(1.0,.85,.68);
    float halo=1.0-.82*smoothstep(.994,.9998,dot(position,moonDirection));
    starColor=vec4(mix(cool,warm,starStyle.w),(.21+.75*prominent)*show*flicker*halo*smoothstep(.02,.18,position.y));
    gl_PointSize=(1.20+prominent*2.0)*pixelRatio;
    vec4 clip=projectionMatrix*vec4(mat3(viewMatrix)*position,1.0);
    gl_Position=clip.xyww;gl_Position.z*=.999995;
  }`;
const starFragment=`varying vec4 starColor;
  void main(){
    float r=length(gl_PointCoord-.5)*2.0;
    gl_FragColor=vec4(starColor.rgb,starColor.a*(1.0-smoothstep(.16,1.0,r)));
    #include <colorspace_fragment>
  }`;

export function buildTempleSky(root,{mobile=false}={}){
  const clouds=texture(cloudPixels??=cloudField(),CLOUD_SIZE,true);
  const moon=texture(moonPixels??=lunarSurface(),MOON_SIZE);
  const vec=()=>({value:new T.Vector3()});
  const color=()=>({value:new T.Color()});
  const uniforms={horizon:color(),zenith:color(),cloudTint:color(),cloudShade:color(),sunDirection:vec(),moonDirection:vec(),sunTint:color(),
    cloudMap:{value:clouds},moonMap:{value:moon},cloudOpacity:{value:0},cloudLayers:{value:mobile?1:2},cloudMipBias:{value:0},
    cloudDrift:{value:new T.Vector2()},moonlight:{value:0},daylight:{value:0},twilight:{value:0}};
  const material=new T.ShaderMaterial({uniforms,vertexShader:skyVertex,fragmentShader:skyFragment,side:T.BackSide,depthWrite:false});
  const dome=new T.Mesh(new T.SphereGeometry(40,24,12),material);
  dome.name='temple-sky-dome';dome.frustumCulled=false;dome.renderOrder=10_000;dome.raycast=()=>{};root.add(dome);
  const {positions,style}=starData??=stars();
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.BufferAttribute(positions,3));geometry.setAttribute('starStyle',new T.BufferAttribute(style,4));
  const starUniforms={moonDirection:uniforms.moonDirection,skyTime:{value:0},starVisibility:{value:0},pixelRatio:{value:1}};
  const field=new T.Points(geometry,new T.ShaderMaterial({uniforms:starUniforms,vertexShader:starVertex,fragmentShader:starFragment,
    transparent:true,depthWrite:false}));
  field.name='temple-star-field';field.visible=false;field.frustumCulled=false;field.renderOrder=-100;field.raycast=()=>{};root.add(field);
  return {uniforms,starUniforms,field,dispose(){clouds.dispose();moon.dispose();}};
}
