(function(){
 'use strict';
 document.body.classList.add('desk-flow-mode');
 // Use the original SVG-rendered paper where the standalone open-page slogan was; no visual elements are removed.
 ART.begin=ART.begin.replace(/<text[^>]*id="opening-slogan"[^>]*>[\s\S]*?<\/text>/,'');
 RASTER.data['begin-base.webp']='desk/card-begin-clean.webp';
 const style=document.createElement('style');style.textContent=`
 body.desk-flow-mode:not([data-playing=true]){background:transparent;min-height:100dvh}
 body.desk-flow-mode:not([data-playing=true]) .workspace{width:100%;display:grid;justify-items:center;min-height:calc(100dvh - 24px);align-content:center}
 body.desk-flow-mode .editor-only:not(.desk-flow){display:none!important}
 body.desk-flow-mode:not([data-playing=true]) #theater{display:none!important}
 body.desk-flow-mode .desk-flow{position:relative;width:min(100%,520px);padding:clamp(28px,7vw,52px) clamp(20px,6vw,40px);text-align:center;background:linear-gradient(145deg,#fff8e9,#f0dfd1);border:1px solid #b39278;border-radius:22px;box-shadow:0 12px 48px #62464140,inset 0 1px #fffaf0}
 .desk-flow::before{content:"";position:absolute;inset:6px;border:1px solid #b99b7770;border-radius:16px;pointer-events:none}
 .desk-flow::after{content:"";position:absolute;top:6px;left:50%;width:58px;height:1px;transform:translateX(-50%);background:linear-gradient(90deg,transparent,#a77a54,transparent);pointer-events:none}
 .desk-flow h2{font-size:clamp(26px,5vw,40px);font-weight:500;color:#765767;font-family:"Songti SC","STSong",Georgia,serif;letter-spacing:.13em;margin:0 0 22px}
 .desk-flow .desk-step>p{color:#826c6c;font-size:13px;line-height:1.8;margin:12px 0 22px}
 .desk-flow button{min-height:44px;font-size:15px;line-height:1.3;padding:10px 22px;margin:4px;border-radius:28px}
 .desk-flow button.primary{background:#966f7d;color:#fff7ec;border-color:#966f7d;box-shadow:0 4px 14px #966f7d26}
 .desk-flow button.primary:disabled{opacity:.5;cursor:default}
 .desk-flow .desk-preview{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:5px;margin:14px 0 8px}
 .desk-flow .desk-thumb{aspect-ratio:1;background:#efddcb;border:1px solid #c3a9955b;border-radius:6px;overflow:hidden;position:relative}
 .desk-flow .desk-thumb img{width:100%;height:100%;object-fit:cover}
 .desk-flow .desk-thumb span{position:absolute;bottom:0;right:0;padding:1px 4px;color:#72525d;background:#fff3e7b5;font-size:10px;line-height:1.3}
 .desk-flow #desk-error{color:#98605c;font-size:12px;line-height:1.7;margin:12px 0 0;min-height:1.4em}
 .desk-flow .desk-secondary{font-size:12px;border:0;background:none;box-shadow:none;text-decoration:underline;text-underline-offset:4px}
 @media(max-width:460px){.desk-flow .desk-preview{grid-template-columns:repeat(4,minmax(0,1fr))}}
 body[data-playing=true] .desk-flow{display:none!important}
 `;document.head.append(style);

 const $id=id=>document.getElementById(id);
 const batch=$id('batch-upload'),file=$id('batch-file'),play=$id('play-story'),status=$id('status');
 const panel=document.createElement('section');panel.id='desk-flow';panel.className='editor-only desk-flow';
 panel.innerHTML='<h2>年度记忆颜色卡片</h2><p id="desk-count"></p><div id="desk-batch-slot"></div><div class="desk-preview" id="desk-thumbs" aria-label="已选照片"></div><div id="desk-mode-step" class="desk-step" hidden><fieldset class="pace"><legend>翻页方式</legend><label><input type="radio" name="turn" checked>自动放映</label><label><input type="radio" name="turn" id="manual-turn">手动翻页</label></fieldset><p id="gesture-note">约 1 分钟 · 轻点暂停，左右滑动翻页</p><div id="desk-play-slot"></div></div><p id="desk-error" role="status" aria-live="polite"></p>';
 document.querySelector('.workspace').prepend(panel);
 $id('desk-batch-slot').append(batch,file);$id('desk-play-slot').append(play);
 batch.classList.add('primary');play.classList.add('primary');
 const error=$id('desk-error'),countLabel=$id('desk-count'),modeStep=$id('desk-mode-step'),thumbs=$id('desk-thumbs');
 let previewButton;
 panel.querySelector('.pace').onchange=()=>{
  $id('gesture-note').textContent=$id('manual-turn').checked?'轻点或左滑下一幕，右滑回看':'约 1 分钟 · 轻点暂停，左右滑动翻页';
 };
 const selected=[];
 const viewer=document.createElement('dialog');
 viewer.innerHTML='<img alt="照片预览"><div><button id="close-photo">完成</button></div>';
 panel.append(viewer);
 const viewImage=viewer.querySelector('img');
 function preview(index){if(busy)return;viewImage.src=selected[index].url;viewer.showModal()}
 $id('close-photo').onclick=()=>viewer.close();
 let serial=0,busy='',prepared='';
 const count=()=>selected.length;
 const signature=()=>selected.map(e=>e.id).join(',');
 const ready=()=>count()===12&&prepared===signature();
 function setError(message){error.textContent=message||''}
 const panelStyle=document.createElement('style');panelStyle.textContent=`
 .desk-flow #desk-count{font-size:14px;color:#826c6c;margin:0 0 10px}
 .desk-flow .desk-thumb img{object-fit:contain;background:#f3e6dc}
 .desk-flow .desk-thumb .desk-remove{position:absolute;z-index:2;top:2px;right:2px;display:grid;place-items:center;width:25px;height:25px;min-height:25px;margin:0;padding:0;border:0;border-radius:50%;background:#573648e5;color:white;font-size:17px;line-height:1;box-shadow:0 1px 4px #33201444}
 .desk-flow .desk-thumb[data-extra=true]{outline:2px solid #bf7778}
 .desk-flow .desk-preview{max-height:34vh;overflow:auto;padding:3px}
 .desk-flow button.zoom{display:block;padding:0;border:0;width:100%;height:100%;border-radius:0;margin:0;box-shadow:none}
 .desk-flow .desk-thumb span{pointer-events:none}
 .desk-flow dialog{width:min(92vw,590px);padding:12px;border:1px solid #bda38d;border-radius:16px;background:#fff8eb}
 .desk-flow dialog::backdrop{background:#42293691}
 .desk-flow dialog img{width:100%;height:56dvh;object-fit:contain;background:repeating-conic-gradient(#eee2d9 0 25%,#fff8ef 0 50%) 0 0 / 20px 20px}
 .desk-flow dialog button{font-size:14px;padding:6px 10px}
 .desk-flow .desk-thumb .zoom{touch-action:manipulation;-webkit-tap-highlight-color:transparent}
 .desk-flow #desk-error:empty{display:none}
 .desk-flow .desk-preview:empty{display:none}
 .desk-flow button:disabled{cursor:wait}
 @media(max-width:560px),(max-height:620px){body.desk-flow-mode #desk-flow{padding:24px 14px 16px} .desk-flow h2{font-size:24px;margin-bottom:12px}}
 @media(max-height:520px){body.desk-flow-mode:not([data-playing=true]) .workspace{padding-top:32px}.desk-flow .desk-preview{grid-template-columns:repeat(6,minmax(0,1fr))}}
 .desk-flow .pace{display:flex;gap:24px;justify-content:center;border:none;margin:10px auto 0;padding:0}
 .pace legend{position:absolute;clip-path:inset(50%);width:1px;height:1px;overflow:hidden}
 .pace label{display:flex;align-items:center;gap:6px;color:#724e57;font-size:15px;cursor:pointer;min-height:36px}
 .pace input{width:17px;height:17px;accent-color:#936176;margin:0}
 .desk-flow #gesture-note{margin:0 0 7px;font-size:14px;line-height:1.5}
 body[data-playing=true]{touch-action:none;user-select:none;-webkit-user-select:none}
 `;document.head.append(panelStyle);
 function renderThumbnails(){
  const scroll=thumbs.scrollTop;
  if(thumbs.children.length===count()&&selected.every((e,i)=>thumbs.children[i].dataset.id===String(e.id))){
   for(const b of thumbs.querySelectorAll('button'))b.disabled=!!busy;return;
  }
  thumbs.replaceChildren(...selected.map((entry,index)=>{const element=document.createElement('div');element.className='desk-thumb';element.dataset.id=entry.id;element.dataset.extra=String(index>=12);
   const img=new Image();img.src=entry.url;img.alt='照片 '+(index+1);
   const mark=document.createElement('span');mark.textContent=String(index+1);
   const remove=document.createElement('button');remove.type='button';remove.className='desk-remove';remove.textContent='×';remove.setAttribute('aria-label','删除照片 '+(index+1));remove.disabled=!!busy;remove.onclick=()=>removePhoto(entry.id);
   const zoom=document.createElement('button');zoom.className='zoom';zoom.disabled=!!busy;zoom.onclick=()=>preview(index);zoom.append(img);
   element.append(zoom,mark,remove);return element;}));thumbs.scrollTop=scroll;
 }
 function update(){
  const total=count();modeStep.hidden=total!==12;
  countLabel.textContent=total===0?'选择你的十二张照片':total>12?'已选 '+total+' 张 · 删除 '+(total-12)+' 张即可继续':'已选 '+total+' / 12 张';
  batch.textContent=total?'继续添加照片':'选择照片';
  batch.disabled=!!busy;play.disabled=!ready()||!!busy;play.textContent=busy?'准备中…':'播放年度记忆';
  if(previewButton)previewButton.disabled=!!busy;
  renderThumbnails();
 }
 async function prepare(){
  if(count()!==12){prepared='';update();return false}
  if(ready())return true;
  busy='prepare';setError('正在匹配照片色彩…');update();const sig=signature(),before=batchSerial;
  await loadBatch(selected.map(e=>e.file));
  if(sig!==signature()||batchSerial===before||!status.textContent.startsWith('已匹配')){busy='';setError(status.textContent||'有照片无法打开，请删除后补选。');update();return false}
  prepared=sig;busy='';setError('');update();return true;
 }
 async function removePhoto(id){
  if(busy)return;const i=selected.findIndex(e=>e.id===id);if(i<0)return;
  URL.revokeObjectURL(selected[i].url);selected.splice(i,1);prepared='';setError('');update();if(count()===12)await prepare();
 }
 batch.onclick=()=>file.click();
 file.onchange=async()=>{
  const files=Array.from(file.files||[]);file.value='';if(!files.length||busy)return;
  let invalid=0;for(const f of files){if(!f.type.startsWith('image/')){invalid++;continue}selected.push({id:++serial,file:f,url:URL.createObjectURL(f)})}
  prepared='';setError(invalid?'已忽略 '+invalid+' 个非图片文件，其余照片保留。':'');update();
  if(count()===12)await prepare();
 };
 window.addEventListener('film-start',()=>{setError('')});
 play.onclick=async()=>{
  if(busy||!ready())return;
  storyOrder.forEach(k=>MemoryTheatre.setMode(k,'original'));
  setError('正在准备年度记忆…');if(parent!==window)parent.document.getElementById('return-desk').disabled=true;
  await MemoryStory.begin();if(parent!==window)parent.document.getElementById('return-desk').disabled=false;if(!MemoryStory.getState().playing){setError(status.textContent||'暂时无法播放，请重试。');update()}
 };
 if(localCardPreview){
  previewButton=document.createElement('button');
  previewButton.type='button';previewButton.id='preview-cards';
  previewButton.textContent='用占位图试阅十二幕';
  batch.after(previewButton);
  const nav=document.createElement('nav');
  nav.id='preview-navigation';nav.hidden=true;nav.setAttribute('aria-label','测试贺卡翻页');
  nav.innerHTML='<button type="button">上一幕</button><span aria-live="polite"></span><button type="button">下一幕</button><button type="button">退出试阅</button>';
  document.body.append(nav);
  const [prev,next,exit]=nav.querySelectorAll('button');
  const label=nav.querySelector('span');
  const navStyle=document.createElement('style');
  navStyle.textContent=`
   #preview-navigation{position:fixed;z-index:10;left:50%;bottom:max(8px,env(safe-area-inset-bottom));transform:translateX(-50%);display:flex;align-items:center;gap:4px;padding:3px 5px;background:#2a2422e8;color:#fff1da;border-radius:28px;white-space:nowrap;font-size:12px}
   #preview-navigation button{min-height:36px}
   #preview-navigation span{padding:0 4px}
  `;
  document.head.append(navStyle);
  for(const type of ['pointerdown','pointerup'])nav.addEventListener(type,e=>e.stopPropagation());
  nav.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' ')e.stopPropagation()});
  prev.onclick=()=>navigateFilm(-1);
  next.onclick=()=>navigateFilm(1);
  exit.onclick=()=>MemoryStory.leave();
  function syncPreviewPage(){
   const {index,order}=MemoryStory.getState();
   label.textContent=(index+1)+' / '+order.length;
   prev.disabled=index===0;
   next.disabled=index===order.length-1;
  }
  window.addEventListener('film-preview-page',syncPreviewPage);
  window.addEventListener('film-exit',()=>{nav.hidden=true;previewButton.focus()});
  previewButton.onclick=async()=>{
   if(busy)return;
   setError('正在准备测试贺卡…');
   await cinBegin(false,true);
   nav.hidden=!story?.preview;
   if(nav.hidden)setError(status.textContent||'暂时无法打开测试贺卡，请重试。');
   else{syncPreviewPage();next.focus({preventScroll:true})}
   update();
  };
  if(parent===window&&new URLSearchParams(location.search).get('test')==='cards'){
   window.addEventListener('load',()=>previewButton.click(),{once:true});
  }
 }
 new MutationObserver(()=>{if(document.body.dataset.playing!=='true')update()}).observe(document.body,{attributes:true,attributeFilter:['data-playing']});
 function recapFrames(){
  return (story?.order||storyOrder).map(key=>{
   const card=document.createElement('canvas');card.width=360;card.height=640;
   renderPage(card,key,1);
   return card;
  });
 }
 window.MemoryDeskBridge={state:()=>MemoryStory.getState(),isPreview:()=>!!story?.preview,photoCount:count,colors:()=>storyOrder.map(k=>({name:STORY.scenes[k].name,rgb:STORY.scenes[k].rgb})),spread:()=>storyOrder.map(k=>CIN.media[k]?.original),photoUrls:()=>storyOrder.map(k=>photos[k]||null),recapFrames,exit:()=>MemoryStory.leave()};
 update();
})();
