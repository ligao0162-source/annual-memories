const $=id=>document.getElementById(id);
const style=document.createElement('style');style.textContent='#fallback-stage{position:absolute;inset:0;display:grid;place-items:center;overflow:hidden;background:#e8d9cc}#fallback-view{position:relative;width:min(100vw,133.333dvh);aspect-ratio:4/3;touch-action:none;transition:opacity .38s ease,transform .65s cubic-bezier(.25,.65,.3,1);box-shadow:0 0 50px 20px #e8d9cc63}#fallback-view img{width:100%;height:100%;display:block;pointer-events:none;user-select:none}#fallback-view.transition{opacity:.05;transform:scale(1.04)}#fallback-view .target{position:absolute;padding:0;opacity:0;box-shadow:none;border:1px solid transparent;border-radius:12px;background:transparent;transition:opacity .2s;min-width:0;min-height:0;display:block}#fallback-view .target:hover,#fallback-view .target:focus-visible{opacity:1;background:#ffeeda24;border-color:#ffedca99;transform:none}#fallback-view .target.wiggle{opacity:1;background-image:var(--texture);background-size:var(--size);background-position:var(--position);animation:wiggle .85s ease;pointer-events:none}@keyframes wiggle{0%,100%{transform:rotate(0)}22%{transform:rotate(-5deg) translateY(-3px)}42%{transform:rotate(4deg) translateY(-4px)}68%{transform:rotate(-3deg)}88%{transform:rotate(2deg)}}#view-choice{position:absolute;right:18px;top:18px;z-index:2;display:flex;gap:6px;align-items:center;background:#f9eee0b0;border-radius:99px;padding:5px;border:1px solid #b89b8b44}#view-choice button{font-size:11px;padding:7px 10px;box-shadow:none}#view-choice span{font:10px system-ui;padding:0 5px;color:#907780}#compat-badge{position:absolute;right:18px;bottom:16px;color:#907780;font:10px system-ui}#hotspot{top:73%;}';style.textContent+=`
#fallback-view .scatter-gift{position:absolute;z-index:150;border:0;padding:0;opacity:1;background:transparent;box-shadow:none;transform:translate(-50%,-100%) rotate(var(--tilt));transform-origin:50% 100%;cursor:pointer;filter:drop-shadow(0 4px 3px #624f4570)}
#fallback-view .scatter-gift img{width:100%;height:auto;display:block;filter:hue-rotate(var(--hue));pointer-events:none}
#fallback-view .scatter-gift:hover{opacity:1;border:none;background:transparent;transform:translate(-50%,-100%) rotate(var(--tilt)) scale(1.025)}
#fallback-view .scatter-gift.sway{animation:giftSway .82s ease}
@keyframes giftSway{0%,100%{transform:translate(-50%,-100%) rotate(var(--tilt))}22%{transform:translate(-50%,-100%) rotate(calc(var(--tilt) - 6deg))}45%{transform:translate(-50%,-100%) rotate(calc(var(--tilt) + 5deg))}70%{transform:translate(-50%,-100%) rotate(calc(var(--tilt) - 4deg))}}
#view-choice{display:none!important}#fallback-view .target{border:0}
`;document.head.append(style);
$('world').hidden=true;
const stage=$('fallback-stage');stage.style.gridTemplateColumns='minmax(0,1fr)';
const choices=document.createElement('div');choices.id='view-choice';choices.innerHTML='<button id="rotate-view">切换角度</button>';stage.after(choices);
const badge=document.createElement('span');badge.id='compat-badge';badge.textContent='轻量模式';stage.after(badge);
let meta={},view='front',finished=false,bookOpen=false,filmActive=false,returning=false,frameLoaded=false,changing=false,toastTimer=null;
let memoryPhotos=[];
const imageFiles={front:'room.webp',side:'room-near.webp',top:'top.webp',open:'open.webp'};
const spots=[.075,.173,.271,.37,.63,.729,.827,.925];
for(let i=spots.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[spots[j],spots[i]]=[spots[i],spots[j]]}
const scatter=spots.slice(0,5).map((x,i)=>[x+(Math.random()-.5)*.012,.952+Math.random()*.032,.057+Math.random()*.009,-5+Math.random()*10,[-14,10,37,80,130][i]]);
const labels={table:'书桌',gift:'缎带礼物',gift0:'缎带礼物',gift1:'缎带礼物',gift2:'缎带礼物',gift3:'缎带礼物',gift4:'缎带礼物',carousel:'微缩音乐盒',lamp:'丝绸台灯',cup:'瓷茶杯',letter:'封蜡信笺',stamp:'火漆印章',pen:'金边钢笔',notes:'叠放便笺',locket:'珐琅吊坠',flowers:'桌边花束',album:'年度回忆册'};
const sceneNames=['front','side','top','open'],imgs={};
function notify(msg){$('toast').textContent=msg;$('toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('show'),1500)}
function makeTargets(){let box=$('fallback-view');for(const el of box.querySelectorAll('button'))el.remove();
 const coords=meta[view]||{};const entries=Object.entries(coords).sort((a,b)=>b[1][2]*b[1][3]-a[1][2]*a[1][3]);
 for(let i=0;i<entries.length;i++){const [key,rect]=entries[i];let [x,y,w,h]=rect;if(key==='cup'&&(view==='top'||view==='open'))[x,y,w,h]=[.543,.254,.09,.106];
 if(key==='album'&&view==='open')[x,y,w,h]=[.336,.352,.317,.28];
 if(w<.012||h<.012)continue;const b=document.createElement('button');b.className='target';b.setAttribute('aria-label',labels[key]||key);b.dataset.object=key;
 Object.assign(b.style,{left:x*100+'%',top:y*100+'%',width:w*100+'%',height:h*100+'%',zIndex:key==='table'?0:i+1+(key==='gift'?30:0)});
 b.style.setProperty('--texture','url("desk/fallback/'+imageFiles[view]+'")');b.style.setProperty('--size',(100/w)+'% '+(100/h)+'%');b.style.setProperty('--position',(w<.999?x/(1-w)*100:0)+'% '+(h<.999?y/(1-h)*100:0)+'%');
 b.onclick=()=>{if(changing)return;if(key==='table'){if(view==='front'||view==='side')approachFlow();else box.animate([{transform:'scale(1)'},{transform:'scale(1.008)'},{transform:'scale(1)'}],420);return}if(key==='album'){if(view==='front'||view==='side')approachFlow();else launchBook();return}b.classList.remove('wiggle');void b.offsetWidth;b.classList.add('wiggle');setTimeout(()=>b.classList.remove('wiggle'),880)};box.append(b)}
 if(view==='front')for(const [i,[x,y,w,angle,hue]] of scatter.entries()){const b=document.createElement('button');b.className='scatter-gift';b.dataset.object='scatter'+i;b.setAttribute('aria-label','礼物');Object.assign(b.style,{left:x*100+'%',top:y*100+'%',width:w*100+'%'});b.style.setProperty('--tilt',angle+'deg');b.style.setProperty('--hue',hue+'deg');const im=document.createElement('img');im.src='desk/fallback/gift.webp';im.alt='';b.append(im);b.onclick=e=>{e.stopPropagation();b.classList.remove('sway');void b.offsetWidth;b.classList.add('sway');setTimeout(()=>b.classList.remove('sway'),850)};box.append(b)}
}
function inserts(){
 const box=$('fallback-view');
 for(const el of box.querySelectorAll('.memory-insert'))el.remove();
 if(view!=='open'||!memoryPhotos.length)return;
 memoryPhotos.forEach((im,i)=>{
  im.className='memory-insert';
  Object.assign(im.style,{position:'absolute',left:(i?52.6:37.4)+'%',top:'41.4%',width:'8.7%',height:'15.8%',pointerEvents:'none'});
  box.append(im)
 })
}
function sync(){inserts();const near=view==='top'||view==='open';$('walk').hidden=near;$('back').hidden=view==='front';$('walk').textContent=view==='side'?'俯身看相册':'走近书桌';$('back').textContent=near?'回到近景':'返回房间';$('hotspot').hidden=!near||finished;$('hint').textContent=near?'触碰桌上小物 · 点开中间回忆册':'拖动或切换角度 · 点击礼物 · 滚轮走近';choices.hidden=near}
function show(next,instant=false){
 if(!sceneNames.includes(next))return;changing=true;
 const box=$('fallback-view');const apply=()=>{view=next;const im=$('fallback-photo');const src='desk/fallback/'+imageFiles[view];if(im.getAttribute('src')!==src)im.src=src;if(view!=='front'||im.classList.contains('decoded'))stage.style.setProperty('--room-image','url("'+src+'")');const a=view==='front'?1.3475:view==='side'?1.6:4/3;box.style.aspectRatio=String(a);box.style.gridArea='1 / 1';box.style.width='min('+(view==='open'&&finished?'174':view==='top'||view==='open'?'124':'100')+'vw,'+(a*100)+'dvh)';makeTargets();sync();box.classList.remove('transition');changing=false};
 if(instant)apply();else{box.classList.add('transition');setTimeout(apply,350)}
}
function approachFlow(){if(changing)return;if(view==='front')show('side');else if(view==='side')show(bookOpen?'open':'top')}
$('walk').onclick=approachFlow;$('back').onclick=()=>{finished=false;show(view==='side'?'front':'side');$('blessing').hidden=true};$('rotate-view').onclick=()=>show(view==='front'?'side':'front');
let start=null;stage.addEventListener('pointerdown',e=>{start=e.clientX});stage.addEventListener('pointerup',e=>{if(start!==null&&Math.abs(e.clientX-start)>40&&(view==='front'||view==='side'))show(view==='front'?'side':'front');start=null});stage.addEventListener('wheel',e=>{e.preventDefault();if(e.deltaY<0&&(view==='front'||view==='side'))approachFlow();else if(e.deltaY>0&&(view==='top'||view==='open'))$('back').click()},{passive:false});
document.addEventListener('keydown',e=>{if(filmActive)return;if(e.key.toLowerCase()==='w')approachFlow();if(e.key==='Escape')$('back').click()});
const frame=$('film');
function launchBook(){if(changing||filmActive)return;if(!bookOpen){bookOpen=true;show('open');setTimeout(launchMemory,650)}else launchMemory()}
$('open-book').onclick=launchBook;$('again').onclick=launchMemory;
function launchMemory(){filmActive=true;returning=false;$('memory').hidden=false;$('blessing').hidden=true;$('desk').setAttribute('aria-hidden','true');if(!frameLoaded){frame.src='card.html?from=desk&v=8lite';frameLoaded=true}
 MemoryFinale.bind(frame,()=>returnToDesk(true,true),showBlessing)}
function showBlessing(){$('blessing').classList.add('celebrate');$('blessing').hidden=false;$('hint').textContent='回忆已珍藏 · 2027，万事如意'}
function returnToDesk(success,deferBlessing=false){if(!filmActive)return;let bridge=frame.contentWindow?.MemoryDeskBridge;try{if(success)memoryPhotos=MemoryFinale.pages;if(bridge?.state().playing)bridge.exit()}catch{}filmActive=false;$('memory').hidden=true;$('memory').classList.remove('cinema');$('desk').removeAttribute('aria-hidden');bookOpen=true;finished=finished||success;show('open',true);$('blessing').hidden=!success||deferBlessing;if(success){$('hotspot').hidden=true;if(!deferBlessing)showBlessing()}}
$('return-desk').onclick=()=>returnToDesk(false);
(async()=>{try{const res=await fetch('desk/fallback/hotspots.json');if(!res.ok)throw new Error('hotspots missing');meta=await res.json();show('front',true);const preload=()=>{for(const k of sceneNames.filter(k=>k!=='front')){let im=new Image();im.src='desk/fallback/'+imageFiles[k];imgs[k]=im}};const front=$('fallback-photo');const later=()=>('requestIdleCallback'in window?requestIdleCallback(preload,{timeout:1500}):setTimeout(preload,0));if(front.complete&&front.naturalWidth)later();else front.addEventListener('load',later,{once:true})}catch(e){notify('房间互动暂未加载，请刷新重试。');const link=document.createElement('a');link.href='card.html';link.textContent='打开十二幕贺卡';link.style.cssText='position:fixed;bottom:20px;left:50%;transform:translateX(-50%);z-index:4;background:#fff9ed;padding:12px;border-radius:20px';document.getElementById('desk').append(link);console.error(e)}})()
