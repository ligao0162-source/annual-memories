import {restoreFinishes,lightRoom} from './finishes.js';
import {decorate} from './filigree.js';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
const $=id=>document.getElementById(id),canvas=$('world');
const scene=new T.Scene();scene.background=new T.Color('#e8d9cc');scene.fog=new T.FogExp2('#f7e2d2',.021);
const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'low-power'});
function detailScale(){
 const budget=Math.sqrt(3100000/(innerWidth*innerHeight));
 return Math.min(2.5,Math.max(1,Math.min(budget,Math.max(1.24,devicePixelRatio||1))))
}
renderer.setPixelRatio(detailScale());renderer.shadowMap.enabled=true;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.09;
const camera=new T.PerspectiveCamera(42,innerWidth/innerHeight,.035,100);
const controls=new OrbitControls(camera,canvas);controls.enableDamping=true;controls.dampingFactor=.09;controls.enablePan=false;controls.rotateSpeed=.62;controls.zoomSpeed=.85;controls.minDistance=2.45;controls.maxDistance=3.25;controls.minPolarAngle=1.20;controls.maxPolarAngle=1.51;controls.minAzimuthAngle=-.38;controls.maxAzimuthAngle=.38;
const center=new T.Vector3(.38,1.84,-.50),tableCenter=new T.Vector3(.38,1.35,-.45);
function farPos(){return new T.Vector3(.38,2.46,2.60)}
const nearPos=new T.Vector3(.38,2.74,1.58);
const nearTarget=new T.Vector3(.38,1.57,-.53);
const topHeight=2.68;
function topPos(){return new T.Vector3(.38,topHeight,-.45)}
function lens(view){
 const a=camera.aspect;
 let tangent;
 if(view==='top'){
  const extent=finished?Math.max(.84,.83/a):Math.max(.93,.87/a);
  tangent=extent/(topHeight-tableCenter.y);
 }else if(view==='near'){
  tangent=Math.max(.60,.795/a);
 }else{
  tangent=Math.max(.87,.865/a);
 }
 return 2*Math.atan(tangent)*180/Math.PI;
}
function setFov(mode){camera.fov=lens(mode);camera.updateProjectionMatrix()}
function overhead(){
 camera.position.copy(topPos());controls.target.copy(tableCenter);camera.rotation.set(-Math.PI/2,0,0);
}
camera.position.copy(farPos());controls.target.copy(center);controls.update();
scene.add(new T.HemisphereLight('#fff3e6','#ce9c95',1.23));
const key=new T.DirectionalLight('#fff1dd',3.05);key.position.set(3.10,4.18,.1);key.castShadow=true;key.shadow.mapSize.set(2048,2048);key.shadow.camera.left=-4.8;key.shadow.camera.right=4.8;key.shadow.camera.top=4.8;key.shadow.camera.bottom=-4.8;key.shadow.camera.near=.4;key.shadow.camera.far=15;key.shadow.bias=-.00045;key.shadow.normalBias=.009;key.target.position.set(.38,.2,-.45);scene.add(key,key.target);
const fill=new T.DirectionalLight('#ffeae3',.77);fill.position.set(-3.3,3.5,4.0);scene.add(fill);
const props=new Map(),targets=[],effects=new Map();let roomModel=null,roomChandelier=null,failedVisuals=false,needsRender=true,deskModel,closedBook,album,finished=false,opening=false,mode='far',tween=null,sceneReady=false,filmActive=false,toastTimer;
function register(g,id){g.userData.interactive=id;props.set(id,g);targets.push(g);g.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;if(o.material){const arr=Array.isArray(o.material)?o.material:[o.material];arr.forEach(m=>{if(m?.metalness>.5)m.metalness*=.75})}}});return g}
function meshBox(w,h,d,mat){let m=new T.Mesh(new T.BoxGeometry(w,h,d),mat);m.castShadow=true;m.receiveShadow=true;return m}
const velvet=new T.MeshStandardMaterial({color:'#b5a2c3',roughness:.88}),antique=new T.MeshStandardMaterial({color:'#c4a474',metalness:.65,roughness:.52}),paper=new T.MeshStandardMaterial({color:'#f1e2c2',roughness:.95}),pink=new T.MeshStandardMaterial({color:'#cb9eae',roughness:.79});
function boxAt(g,w,h,d,mat,x,y,z){let m=meshBox(w,h,d,mat);m.position.set(x,y,z);g.add(m);return m}
function goldLine(g,w,d,y){boxAt(g,w,.003,.006,antique,0,y,d/2);boxAt(g,w,.003,.006,antique,0,y,-d/2);boxAt(g,.006,.003,d,antique,-w/2,y,0);boxAt(g,.006,.003,d,antique,w/2,y,0)}
function makeCoverArt(){let c=document.createElement('canvas');c.width=1024;c.height=1280;let ctx=c.getContext('2d');ctx.fillStyle='#926f8d';ctx.fillRect(0,0,c.width,c.height);for(let i=0;i<16000;i++){const n=(i*9173)%1024,y=(i*4441)%1280;ctx.fillStyle=i%2?'#e7d4df24':'#67586a16';ctx.fillRect(n,y,1,1)}for(let i=0;i<3;i++){ctx.strokeStyle=i===1?'#eed5ab':'#b2966d';ctx.lineWidth=i===1?5:2;ctx.strokeRect(62+13*i,66+13*i,900-26*i,1148-26*i)}ctx.fillStyle='#e9cda0';ctx.strokeStyle='#e7d2aa';ctx.lineWidth=4;for(const x of [136,888])for(const y of [143,1137]){ctx.save();ctx.translate(x,y);for(let n=0;n<6;n++){ctx.rotate(Math.PI/3);ctx.beginPath();ctx.ellipse(0,-18,8,18,0,0,Math.PI*2);ctx.stroke()}ctx.beginPath();ctx.arc(0,0,5,0,Math.PI*2);ctx.fill();ctx.restore()}ctx.textAlign='center';ctx.font='italic 105px Georgia';ctx.fillText('Mémoires',512,346);ctx.font='64px Georgia';ctx.fillText('2026',512,1030);ctx.strokeStyle='#e9cda0';ctx.beginPath();ctx.ellipse(512,645,218,245,0,0,Math.PI*2);ctx.stroke();let t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;
 const plate=new Image();
 plate.onload=()=>{
  const k=Math.min(392/plate.width,422/plate.height);
  ctx.drawImage(plate,512-plate.width*k/2,645-plate.height*k/2,plate.width*k,plate.height*k);
  t.needsUpdate=true;needsRender=true;
 };
 plate.src='assets/ed34a01c2d212bac.png';
 return t}
function makeClosed(){
 let g=new T.Group();g.name='closed-album';g.position.set(.36,1.36,-.46);
 boxAt(g,.68,.035,.80,velvet,0,.017,0);for(let i=0;i<11;i++)boxAt(g,.63,.007,.746,paper,0,.041+i*.007,0);
 boxAt(g,.062,.125,.80,velvet,-.320,.086,0);
 const lid=new T.Group();lid.position.set(-.331,.131,0);g.add(lid);boxAt(lid,.67,.025,.80,velvet,.335,0,0);const surface=new T.Mesh(new T.PlaneGeometry(.648,.778),new T.MeshBasicMaterial({map:makeCoverArt(),toneMapped:false}));surface.rotation.x=-Math.PI/2;surface.position.set(.335,.0132,0);lid.add(surface);let lineGroup=new T.Group();lineGroup.position.x=.335;goldLine(lineGroup,.645,.773,.014);lid.add(lineGroup);
 boxAt(g,.04,.013,.19,pink,.18,.06,.44);g.userData.lid=lid;return g;
}
function cloneGift(original,scale,x,z,angle,tint,id){let g=original.clone(true);g.name=id;g.scale.multiplyScalar(scale);g.position.set(x,0,z);g.rotation.y=angle;g.traverse(o=>{if(o.isMesh){o.material=Array.isArray(o.material)?o.material.map(m=>m.clone()):o.material.clone();for(const m of Array.isArray(o.material)?o.material:[o.material]){if(/Celadon|Pink|Rose|velvet|blush|ribbon/i.test(m.name))m.color.lerp(new T.Color(tint),.48)}}});const bounds=new T.Box3().setFromObject(g,true);
 const surface=x>2.5?.023:.069;
 g.position.y=surface-bounds.min.y;g.userData.ground=surface;
 register(g,id);scene.add(g);return g}
const ray=new T.Raycaster(),pointer=new T.Vector2(),pickTargets=()=>targets.filter(o=>o.visible);
function pick(e){let b=canvas.getBoundingClientRect();pointer.set((e.clientX-b.left)/b.width*2-1,-(e.clientY-b.top)/b.height*2+1);ray.setFromCamera(pointer,camera);for(const h of ray.intersectObjects(pickTargets(),true)){let o=h.object;while(o&&!o.userData.interactive)o=o.parent;if(o===album&&h.object.material.name==='Cream edge paint')return props.get('table');if(o?.userData.interactive&&o.visible)return o}return null}
function notify(msg){$('toast').textContent=msg;$('toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('show'),1700)}
function wobble(g){if(!effects.has(g))effects.set(g,{rotation:g.rotation.clone(),position:g.position.clone(),start:performance.now()});else effects.get(g).start=performance.now()}
function setMode(next){
 mode=next;
 controls.enabled=next==='far';
 setFov(next);
 needsRender=true;
 $('walk').disabled=$('back').disabled=false;
 $('walk').hidden=next==='top';
 $('walk').textContent=next==='near'?'俯身看相册':'走近书桌';
 $('back').hidden=next==='far';
 $('back').textContent=next==='top'?'回到近景':'返回房间';
 $('hotspot').hidden=true;
}
function animateCamera(to,tar,next,dur=1100){
 tween={startLens:camera.fov,aspect:camera.aspect,from:camera.position.clone(),tf:controls.target.clone(),to,tar,start:performance.now(),dur,next};
 controls.enabled=false;
 $('walk').disabled=$('back').disabled=true;
}
function approach(){
 if(!sceneReady||tween||opening||filmActive||mode==='top')return;
 if(mode==='far')animateCamera(nearPos,nearTarget,'near');
 else animateCamera(topPos(),tableCenter,'top',1000);
}
function retreat(){
 if(tween||opening||filmActive)return;
 finished=false;
 if(mode==='top')animateCamera(nearPos,nearTarget,'near',980);
 else animateCamera(farPos(),center,'far');
 $('blessing').hidden=true;
}
$('walk').onclick=approach;$('back').onclick=retreat;
let down=null,dragOrigin=0,panned=false;
canvas.addEventListener('pointermove',e=>{
 if(!down||mode!=='top'||tween||finished||opening||filmActive)return;
 const dx=e.clientX-down[0];
 if(Math.abs(dx)<7&&!panned)return;
 panned=true;
 const halfWidth=(topHeight-1.50)*Math.tan(camera.fov*Math.PI/360)*camera.aspect;
 const limit=Math.max(0,1.59-halfWidth);
 camera.position.x=controls.target.x=T.MathUtils.clamp(dragOrigin-dx*2*halfWidth/innerWidth,.38-limit,.38+limit);
 needsRender=true;
});
canvas.addEventListener('pointercancel',()=>{down=null;canvas.classList.remove('active')});
canvas.addEventListener('pointerdown',e=>{dragOrigin=camera.position.x;panned=false;down=e.isPrimary?[e.clientX,e.clientY]:null;canvas.classList.add('active')});
canvas.addEventListener('pointerup',e=>{canvas.classList.remove('active');if(panned||!down||!sceneReady||Math.hypot(e.clientX-down[0],e.clientY-down[1])>7||tween||opening){down=null;return}down=null;let o=pick(e);if(!o)return;let id=o.userData.interactive;if(id==='table'){if(mode!=='top')approach();else if(finished){finished=false;$('blessing').hidden=true;animateCamera(topPos(),tableCenter.clone(),'top',680)}else wobble(o);return}if(id==='album'){if(mode==='far'){approach();return}openAlbum();return}wobble(o)});
canvas.addEventListener('pointermove',e=>{if(down||tween||!sceneReady||e.pointerType==='touch')return;const over=!!pick(e);canvas.classList.toggle('point',over);canvas.classList.toggle('grab',!over)});
// A constrained orbit can reduce the camera radius even without a zoom.
let zoomIntent=false;
canvas.addEventListener('wheel',event=>{zoomIntent=event.deltaY<0},{capture:true,passive:true});
canvas.addEventListener('pointerdown',event=>{zoomIntent=!event.isPrimary},{capture:true});
controls.addEventListener('end',()=>{
 if(zoomIntent&&sceneReady&&mode==='far'&&!tween&&camera.position.distanceTo(controls.target)<2.55)approach();
 zoomIntent=false;
});
document.addEventListener('keydown',e=>{if(filmActive||failedVisuals)return;if(e.key.toLowerCase()==='w'&&mode!=='top')approach();if(e.key==='Escape'&&mode!=='far')retreat()});
let photoMeshes=[];
function memoryInserts(){
 for(const m of photoMeshes){scene.remove(m);m.material.map.dispose();m.material.dispose();m.geometry.dispose()}
 photoMeshes=[];
 window.MemoryFinale.pages.forEach((cv,i)=>{
  const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;
  const mesh=new T.Mesh(new T.PlaneGeometry(.341,.462),new T.MeshStandardMaterial({map:tex,roughness:.93}));
  mesh.rotation.x=-Math.PI/2;mesh.position.set(i?.649:.071,1.502,-.468);mesh.receiveShadow=true;
  scene.add(mesh);photoMeshes.push(mesh);
 });
 needsRender=true;
}
const frame=$('film');let frameLoaded=false;
function launchMemory(){
 filmActive=true;$('memory').hidden=false;$('blessing').hidden=true;$('hotspot').hidden=true;$('desk').setAttribute('aria-hidden','true');
 if(!frameLoaded){frame.src='card.html?from=desk';frameLoaded=true}
 MemoryFinale.bind(frame,()=>returnToDesk(true,true),showBlessing)
}
function openAlbum(){
 if(!sceneReady||opening||filmActive||tween)return;if(mode!=='top'){approach();return}
 if(finished||!closedBook.visible){launchMemory();return}
 opening=true;$('hotspot').hidden=true;const lid=closedBook.userData.lid;let st=performance.now();function flip(now){let t=Math.min(1,(now-st)/880),v=t*t*(3-2*t);lid.rotation.z=v*Math.PI*.94; if(t<1){requestAnimationFrame(flip);return}closedBook.visible=false;album.visible=true;opening=false;renderer.shadowMap.needsUpdate=true;renderer.render(scene,camera);launchMemory()}requestAnimationFrame(flip)
}
$('open-book').onclick=openAlbum;$('again').onclick=launchMemory;
function showBlessing(){$('blessing').classList.add('celebrate');$('blessing').hidden=false;$('hint').textContent='回忆已珍藏 · 2027，万事如意'}
function returnToDesk(success,deferBlessing=false){
 if(!filmActive)return;let bridge=frame.contentWindow?.MemoryDeskBridge;
 try{if(success)memoryInserts();if(bridge?.state().playing)bridge.exit()}catch{}
 filmActive=false;needsRender=true;$('memory').hidden=true;$('memory').classList.remove('cinema');$('desk').removeAttribute('aria-hidden');finished=finished||success;closedBook.visible=false;album.visible=true;setMode('top');overhead();$('hotspot').hidden=finished;
 if(success){$('blessing').hidden=deferBlessing;if(!deferBlessing)showBlessing();}
 else{$('hotspot').hidden=false}
}
$('return-desk').onclick=()=>returnToDesk(false);
// Use an actual GLB exported from the archived Blender table; no raster background or generated artwork.
const loader=new GLTFLoader();
function loadModel(url){return loader.loadAsync(url)}
Promise.all([loadModel('desk/desk.glb'),loadModel('desk/room.glb'),loadModel('desk/room-ornaments.glb'),loadModel('desk/room-shell-lite.glb')]).then(([gltf,room,ornament,shell])=>{
 restoreFinishes([room.scene,gltf.scene,shell.scene],renderer);
 scene.add(shell.scene);shell.scene.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});
 scene.add(ornament.scene);ornament.scene.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});
 roomModel=room.scene;scene.add(roomModel);roomChandelier=roomModel.getObjectByName('room_11');
 roomModel.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;let mats=Array.isArray(o.material)?o.material:[o.material];for(const m of mats){if(m?.metalness>.6)m.metalness*=.70}}});
 deskModel=gltf.scene;scene.add(deskModel);
 for(const o of [...deskModel.children]){const id=o.name.replace(/^prop_/,'');if(id==='album'){album=register(o,'album');continue}register(o,id)}
 if(!album||!props.get('gift'))throw new Error('桌面模型缺少回忆册');
 album.visible=false;closedBook=register(makeClosed(),'album');scene.add(closedBook);
 // Each zone contains the complete swept footprint, including the bow.
 // Keep away from the chair, the table legs, and the embroidered rug edge.
 const spots=[[-.78,1.22],[-.14,1.14],[.50,1.30],[1.13,1.12],[1.79,1.28],[2.87,.87],[2.85,-.18],[2.88,1.84]];
 for(let i=spots.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[spots[j],spots[i]]=[spots[i],spots[j]]}
 const shades=['#d9b0bc','#a9bed0','#d0b3da','#dec693','#a9c4b6','#e7b3ac'];
 spots.slice(0,6).forEach(([x,z],i)=>cloneGift(props.get('gift'),.46+Math.random()*.16,x+(Math.random()-.5)*.062,z+(Math.random()-.5)*.18,(Math.random()-.5)*1.25,shades[i],'gift'+i));
 const gift=props.get('gift');gift.position.x=-.54;gift.position.z=-.32;
 decorate(scene,deskModel,register);
 const surfaceRay=new T.Raycaster(new T.Vector3(0,2,0),new T.Vector3(0,-1,0));
 const table=props.get('table');table.updateWorldMatrix(true,true);
 for(const obj of [gift,closedBook,props.get('corsage0'),props.get('corsage1')]){
  if(!obj)continue;
  surfaceRay.ray.origin.set(obj.position.x,2,obj.position.z);
  const support=surfaceRay.intersectObject(table,true)[0]?.point.y||1.342;
  obj.position.y+=support-new T.Box3().setFromObject(obj,true).min.y;
  obj.userData.ground=support;
 }
 // The locket backing was exported as part of the cup. Attach it to its own prop.
 const cup=props.get('cup');cup.traverse(o=>{if(o.isMesh&&o.material.name==='Soft lilac velvet')props.get('locket').attach(o)});

 lightRoom(scene,props,roomChandelier);
 sceneReady=true;
 setMode('far');
 renderer.render(scene,camera);
 needsRender=false;
 window.revealRoom();
}).catch(err=>{failedVisuals=true;renderer.dispose();controls.dispose();window.removeEventListener('resize',resize);console.warn('Room compatibility mode',err);import('./fallback.js')});
function resize(){needsRender=true;renderer.setPixelRatio(detailScale());camera.aspect=innerWidth/innerHeight;setFov(mode);renderer.setSize(innerWidth,innerHeight,false);if(mode==='top'&&!tween){overhead()}}
window.addEventListener('resize',resize);resize();
function constrainRoomCamera(){const p=camera.position;let x=T.MathUtils.clamp(p.x,-.86,1.62),y=T.MathUtils.clamp(p.y,1.86,3.30),z=T.MathUtils.clamp(p.z,1.34,2.63);if(x!==p.x||y!==p.y||z!==p.z){p.set(x,y,z);camera.lookAt(center);return true}return false}
let lastLamp;
function frameLoop(now){if(failedVisuals)return;requestAnimationFrame(frameLoop);if(filmActive||document.hidden)return;const moving=effects.size>0;let changed=needsRender||!!tween||effects.size>0||opening;
 if(tween){
  const t=T.MathUtils.clamp((now-tween.start)/tween.dur,0,1);
  const v=t*t*(3-2*t);
  camera.fov=T.MathUtils.lerp(camera.aspect===tween.aspect?tween.startLens:lens(mode),lens(tween.next),v);
  camera.updateProjectionMatrix();
  camera.position.lerpVectors(tween.from,tween.to,v);
  controls.target.lerpVectors(tween.tf,tween.tar,v);
  if(camera.position.z===controls.target.z)camera.rotation.set(-Math.PI/2,0,0);
  else camera.lookAt(controls.target);
  if(t===1){
   const next=tween.next;
   tween=null;setMode(next);
   if(next==='far'){controls.update();constrainRoomCamera()}
   if(next==='top')overhead();
  }
 }
 else if(mode==='far'){changed=controls.update()||changed;changed=constrainRoomCamera()||changed;}
 for(const [o,a] of effects){const t=(now-a.start)/900;if(t>=1){o.rotation.copy(a.rotation);o.position.copy(a.position);effects.delete(o);continue}const f=Math.sin(Math.PI*t)*Math.exp(-1.1*t);const id=o.userData.interactive;const sway=Math.sin(t*Math.PI*5)*f;
 if(id==='table'){o.position.y=a.position.y+sway*.004}
 else if(id.startsWith('corsage'))o.rotation.z=a.rotation.z+sway*.32;
 else{o.rotation.y=a.rotation.y+sway*(id==='carousel'?1.35:id==='cup'?.08:id==='pen'?.24:.19);if(id==='lamp'||id==='flowers'||id==='stamp')o.rotation.z=a.rotation.z+sway*.10}}
 if(changed){if(moving||opening||needsRender||roomChandelier?.visible!==lastLamp){renderer.shadowMap.needsUpdate=true;lastLamp=roomChandelier?.visible}renderer.render(scene,camera);needsRender=false;}
}
requestAnimationFrame(frameLoop);
