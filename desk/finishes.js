import * as T from 'three';

// Some joined Blender meshes carry an empty UVMap and the actual print on UVMap.001.
export function restoreFinishes(models, renderer) {
  const anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
  for(const model of models)model.traverse(mesh=>{
    if(!mesh.isMesh)return;
    const mat=mesh.material;
    const {uv1}=mesh.geometry.attributes;
    if(mat.map){
      if(uv1 && mat.name.startsWith('真实')){
        mesh.geometry.setAttribute('uv',uv1);
        mat.side=T.DoubleSide;
      }
      mat.map.anisotropy=anisotropy;
      mat.map.needsUpdate=true;
    }
    if(/plaster|lacquer|paint|paper|真实|parquet/i.test(mat.name)){
      mat.onBeforeCompile=shader=>{
        shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
          vec3 point=(vec4(-vViewPosition,1.0)*viewMatrix).xyz + cameraPosition;
          float lightBand=point.x - point.y*.68 + point.z*.42;
          float windowLight=smoothstep(-1.9,-.28,lightBand);
          float crossbar=smoothstep(.014,.22,abs(sin((lightBand+.27)*3.18)));
          float edge=smoothstep(0.0,.21,abs(point.z+2.45));
          float lowerWall=smoothstep(.01,.28,point.y);
          float floorAO=mix(.73,1.,edge);
          float ambient=mix(floorAO,mix(.79,1.,lowerWall),1.-abs(normal.y));
          outgoingLight*=ambient*(.86+.23*windowLight+.14*crossbar*windowLight);
          #include <opaque_fragment>
        `);
      };
    }
    if(/brass/i.test(mat.name)){
      mat.metalness=.39;
      mat.roughness=.32;
      mat.color.lerp(new T.Color('#d3a464'),.24);
    }
    if(/crystal|pearl/i.test(mat.name)){
      mat.roughness=.17;
      mat.emissive.set('#f8dabb');
      mat.emissiveIntensity=.12;
    }
  });
}

function falloff(stops) {
  const c=document.createElement('canvas');
  c.width=c.height=128;
  const ctx=c.getContext('2d');
  const grad=ctx.createRadialGradient(64,64,0,64,64,64);
  for(const [p,a] of stops)grad.addColorStop(p,'rgba(255,255,255,'+a+')');
  ctx.fillStyle=grad;
  ctx.fillRect(0,0,128,128);
  return new T.CanvasTexture(c);
}

export function lightRoom(scene,props,chandelier) {
  addBouquet(props.get('flowers'));
  const shadow=falloff([[0,1],[.48,.78],[.8,.18],[1,0]]);
  const plane=new T.PlaneGeometry(1,1);
  const contact=(x,y,z,w,h,opacity,wall=false)=>{
    const m=new T.MeshBasicMaterial({map:shadow,color:'#552920',transparent:true,opacity,depthWrite:false});
    const patch=new T.Mesh(plane,m);
    patch.position.set(x,y,z);
    patch.scale.set(w,h,1);
    if(!wall)patch.rotation.x=-Math.PI/2;
    scene.add(patch);
  };
  const gift=props.get('gift')?.position;
  const lampBase=props.get('lamp')?.position;
  if(gift)contact(gift.x,1.349,gift.z,.92,.78,.25);
  if(lampBase)contact(lampBase.x,1.349,lampBase.z,.36,.36,.25);
  for(const [x,z,w,d] of [[1.32,-.79,.73,.65],[.7,-.99,.36,.32],[.20,-1.03,.4,.36]]){
    contact(x,1.349,z,w,d,.25);
  }
  contact(.38,.071,-.14,3.38,2.38,.31);
  for(const [name,obj] of props){
    if(!/^gift\d$/.test(name))continue;
    const size=obj.scale.x;
    contact(obj.position.x,obj.userData.ground+.002,obj.position.z,.98*size,.93*size,.38);
  }
  for(const [x,y,w,h] of [[.01,2.8,1.86,2.18],[1.49,2.7,1.1,1.45],[2.63,2.7,1.1,1.45]]){
    contact(x-.06,y-.06,-2.417,w,h,.30,true);
  }
  const lamp=new T.PointLight('#ffcf83',.34,1.15,1.5);
  if(lampBase)lamp.position.set(lampBase.x,1.82,lampBase.z+.04);
  scene.add(lamp);
  const crystalLight=new T.PointLight('#fff1d1',1.18,2.9,1.5);
  crystalLight.position.set(.35,3.7,-.4);
  scene.add(crystalLight);
  const glow=falloff([[0,1],[.1,.76],[.29,.2],[1,0]]);
  const glint=new T.SpriteMaterial({map:glow,color:'#ffe9ac',opacity:.73,depthWrite:false,blending:T.AdditiveBlending});
  const gems=new T.Group();
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4;
    const s=new T.Sprite(glint);
    s.position.set(.35+.46*Math.cos(a),3.86,-.43+.46*Math.sin(a));
    s.scale.setScalar(.24);
    gems.add(s);
  }
  chandelier.updateWorldMatrix(true,false);
  chandelier.attach(gems);
}

// Layer cupped petals around the existing stems, in the vase's local space.
function addBouquet(stems){
  if(!stems)return;
  const colors=['#d48c94','#f6d3c7','#ce8ca7','#f1b9bb','#eccac6'];
  const petals=new T.InstancedMesh(new T.SphereGeometry(1,12,8),
    new T.MeshStandardMaterial({roughness:.76}),5*19);
  const pivot=new T.Object3D();
  const blooms=[[.095,1.88,-1.02],[.30,1.864,-1.035],[.197,1.947,-1.109],
    [.215,1.837,-.939],[.144,1.916,-1.13]];
  stems.updateWorldMatrix(true,false);
  let i=0;
  blooms.forEach(([x,y,z],index)=>{
    const center=stems.worldToLocal(new T.Vector3(x,y,z));
    for(let j=0;j<19;j++){
      const a=j*2.399+index,spread=.009+.047*j/19;
      pivot.position.set(center.x+Math.cos(a)*spread,center.y+.03-.00185*j,center.z+Math.sin(a)*spread);
      pivot.scale.set(.015+.0013*j,.009,.031);
      pivot.rotation.set(.96-.03*j,Math.PI/2-a,.24,'YXZ');
      pivot.updateMatrix();petals.setMatrixAt(i,pivot.matrix);
      petals.setColorAt(i++,new T.Color(colors[index]).multiplyScalar(.62+j*.032));
    }
  });
  petals.castShadow=petals.receiveShadow=true;
  stems.add(petals);
}
