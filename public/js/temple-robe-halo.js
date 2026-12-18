import * as T from 'three';

const tau=2*Math.PI;
function ring(radius,width,cycles=0,wave=0){
  const geometry=new T.TorusGeometry(radius,width,5,cycles?96:48);
  if(wave){
    const p=geometry.attributes.position;
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i),angle=Math.atan2(y,x);
      const change=1+wave/radius*Math.cos(angle*cycles);
      p.setXY(i,x*change,y*change);
    }
    geometry.computeVertexNormals();
  }
  return geometry;
}

function ornamentBand({points,repeats}){
  const vertices=[],indices=[];
  for(let i=0;i<repeats;i++){
    const angle=i/repeats*tau,c=Math.cos(angle),s=Math.sin(angle);
    const place=([across,outward])=>{
      const radius=.526-outward*.024,offset=across*.027;
      return [c*radius-s*offset,s*radius+c*offset];
    };
    for(let j=1;j<points.length;j++){
      const a=place(points[j-1]),b=place(points[j]),angle=Math.atan2(b[1]-a[1],b[0]-a[0]);
      const dx=.0026*Math.sin(angle),dy=.0026*Math.cos(angle),base=vertices.length/3;
      vertices.push(a[0]+dx,a[1]-dy,.008,a[0]-dx,a[1]+dy,.008,b[0]+dx,b[1]-dy,.008,b[0]-dx,b[1]+dy,.008);
      indices.push(base,base+1,base+2,base+1,base+3,base+2);
    }
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geometry.setIndex(indices);
  return geometry;
}

function aura(tint){
  const material=new T.ShaderMaterial({
    uniforms:{tint:{value:new T.Color(tint)},intensity:{value:.78}},
    vertexShader:`
      varying vec2 disc;
      void main(){
        disc=uv*2.0-1.0;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);
      }
    `,
    fragmentShader:`
      uniform vec3 tint;
      uniform float intensity;
      varying vec2 disc;
      void main(){
        float r=length(disc);
        float a=(r-.77)/.105;
        float b=(r-.62)/.075;
        float rim=exp(-a*a);
        float inner=exp(-b*b);
        float ray=.9+.10*cos(18.0*atan(disc.y,disc.x));
        float opacity=(rim*.22+inner*.11)*ray*intensity;
        gl_FragColor=vec4(mix(tint,vec3(1.0),.28),opacity);
        #include <colorspace_fragment>
      }
    `,
    transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
    toneMapped:false
  });
  const mesh=new T.Mesh(new T.PlaneGeometry(1.49,1.49),material);
  mesh.name='temple-robe-halo-aura';mesh.position.z=-.032;return mesh;
}

export function createTempleRobeHalo(ornament,tier,identity){
  const {tint,scallops,repeats}=ornament,luxury=tier==='luxury';
  const group=new T.Group();group.name='temple-robe-halo';
  const paint=new T.MeshStandardMaterial({color:tint,emissive:tint,emissiveIntensity:luxury?.83:.63,roughness:.48});
  const radius=luxury?.582:.49+identity%4*.009;
  const core=new T.Mesh(ring(luxury?.436:.425+identity%5*.007,.011),paint);
  core.name='temple-halo-ring';core.scale.y=1.03;
  const frame=new T.Mesh(ring(radius,luxury?.006:.0045,luxury?scallops:0,luxury?.009:0),paint);
  frame.name='temple-halo-ring';frame.scale.y=luxury?1.014:1+identity%7*.012;
  group.add(core,frame);
  const marker=new T.Object3D(),beads=new T.InstancedMesh(new T.OctahedronGeometry(1),paint,luxury?repeats:6+identity%8);
  for(let i=0;i<beads.count;i++){
    const angle=i/beads.count*tau,rad=luxury?.562:.46+identity%4*.009;
    marker.position.set(Math.cos(angle)*rad,Math.sin(angle)*rad*frame.scale.y,.012);
    marker.scale.set(.012+identity%6*.002,.011+identity%5*.003,.008);
    marker.rotation.z=angle;marker.updateMatrix();beads.setMatrixAt(i,marker.matrix);
  }
  group.add(beads);
  if(luxury){
    const lace=new T.Mesh(ring(.482,.005,scallops,.008),paint);
    const laceMaterial=new T.MeshBasicMaterial({color:new T.Color(tint).lerp(new T.Color('#fff3d1'),.42),side:T.DoubleSide});
    const motifs=new T.Mesh(ornamentBand(ornament),laceMaterial);
    lace.name=motifs.name='temple-halo-ring';
    group.add(lace,motifs,aura(tint));
  }
  Object.assign(group.userData,{radius,ornament:ornament.name,tier,
    // Keep the visible falloff above the ground as well as the solid rings.
    clearance:luxury?.731:radius*frame.scale.y+.04});
  return group;
}
