(function(){
 'use strict';
 if(!new URLSearchParams(location.search).has('from'))return;
 document.body.classList.add('desk-flow-mode');
 // Use the original SVG-rendered paper where the standalone open-page slogan was; no visual elements are removed.
 ART.begin=ART.begin.replace(/<text[^>]*id="opening-slogan"[^>]*>[\s\S]*?<\/text>/,'');
 RASTER.data['begin-base.webp']='desk/card-begin-clean.webp';
 const style=document.createElement('style');style.textContent=`
 body.desk-flow-mode:not([data-playing=true]){background:transparent;min-height:100dvh}
 body.desk-flow-mode:not([data-playing=true]) .workspace{width:100%;display:grid;justify-items:center;min-height:calc(100dvh - 24px);align-content:center}
 body.desk-flow-mode .editor-only:not(.desk-flow){display:none!important}
 body.desk-flow-mode:not([data-playing=true]) #theater{display:none!important}
 body.desk-flow-mode .desk-flow{width:min(100%,520px);padding:clamp(28px,7vw,52px) clamp(20px,6vw,40px);text-align:center;background:#fff9edbb;border:1px solid #bda38d8c;border-radius:22px;box-shadow:0 12px 48px #927e6820}
 .desk-flow h2{font-size:clamp(26px,5vw,40px);font-weight:500;color:#765767;font-family:"Songti SC","STSong",Georgia,serif;letter-spacing:.13em;margin:0 0 22px}
 .desk-flow .desk-step>p{color:#826c6c;font-size:13px;line-height:1.8;margin:12px 0 22px}
 .desk-flow button{min-height:44px;font-size:15px;line-height:1.3;padding:10px 22px;margin:4px;border-radius:28px}
 .desk-flow button.primary{background:#966f7d;color:#fff7ec;border-color:#966f7d;box-shadow:0 4px 14px #966f7d26}
 .desk-flow button.primary:disabled{opacity:.5;cursor:default}
 .desk-flow .desk-modes{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:12px 0 16px}
 .desk-flow .desk-modes button{margin:0;border-radius:15px;min-height:68px;background:#f9efe5;box-shadow:none}
 .desk-flow .desk-modes button[aria-pressed=true]{background:#c3a4b5;color:#4f3847;border-color:#aa7b96}
 .desk-flow .desk-preview{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:5px;margin:14px 0 8px}
 .desk-flow .desk-thumb{aspect-ratio:1;background:#efddcb;border:1px solid #c3a9955b;border-radius:6px;overflow:hidden;position:relative}
 .desk-flow .desk-thumb img{width:100%;height:100%;object-fit:cover}
 .desk-flow .desk-thumb[data-replace=true]{outline:1px solid #c4938c}
 .desk-flow .desk-thumb span{position:absolute;bottom:0;right:0;padding:1px 4px;color:#72525d;background:#fff3e7b5;font-size:10px;line-height:1.3}
 .desk-flow #desk-error{color:#98605c;font-size:12px;line-height:1.7;margin:12px 0 0;min-height:1.4em}
 .desk-flow .desk-secondary{font-size:12px;border:0;background:none;box-shadow:none;text-decoration:underline;text-underline-offset:4px}
 @media(max-width:460px){.desk-flow .desk-preview{grid-template-columns:repeat(4,minmax(0,1fr))}}
 body[data-playing=true] .desk-flow{display:none!important}
 `;document.head.append(style);

 const $id=id=>document.getElementById(id);
 const batch=$id('batch-upload'),file=$id('batch-file'),play=$id('play-story'),status=$id('status');
 const panel=document.createElement('section');panel.id='desk-flow';panel.className='editor-only desk-flow';
 panel.innerHTML='<h2>年度记忆</h2><p id="desk-count"></p><div id="desk-batch-slot"></div><div class="desk-preview" id="desk-thumbs" aria-label="已选照片"></div><div id="desk-mode-step" class="desk-step" hidden><div class="desk-modes"><button id="desk-original" type="button" aria-pressed="true">原图</button><button id="desk-cutout" type="button" aria-pressed="false">抠图</button></div><div id="desk-replace" hidden><p id="desk-replace-status"></p><button id="desk-replace-btn" type="button">补充透明人物图</button><input id="desk-replace-file" type="file" accept="image/png,image/webp" multiple hidden></div><fieldset class="pace"><legend>翻页方式</legend><label><input type="radio" name="turn" checked>自动放映</label><label><input type="radio" name="turn" id="manual-turn">手动翻页</label></fieldset><p id="gesture-note">约 1 分钟 · 轻点暂停，左右滑动翻页</p><div id="desk-play-slot"></div></div><p id="desk-error" role="status" aria-live="polite"></p>';
 document.querySelector('.workspace').prepend(panel);
 $id('desk-batch-slot').append(batch,file);$id('desk-play-slot').append(play);
 batch.classList.add('primary');play.classList.add('primary');
 const error=$id('desk-error'),countLabel=$id('desk-count'),modeStep=$id('desk-mode-step'),thumbs=$id('desk-thumbs'),originalBtn=$id('desk-original'),cutoutBtn=$id('desk-cutout'),replace=$id('desk-replace'),replaceBtn=$id('desk-replace-btn'),replaceFile=$id('desk-replace-file'),replaceStatus=$id('desk-replace-status');
 panel.querySelector('.pace').onchange=()=>{
  $id('gesture-note').textContent=$id('manual-turn').checked?'轻点或左滑下一幕，右滑回看':'约 1 分钟 · 轻点暂停，左右滑动翻页';
 };
 const selected=[];
 const viewer=document.createElement('dialog');
 viewer.innerHTML='<img alt="照片预览"><div><button id="compare">查看原图</button><button id="supply">补传透明图</button><button id="close-photo">完成</button></div><input type="file" hidden accept="image/png,image/webp">';
 panel.append(viewer);
 let focusIndex;
 const viewImage=viewer.querySelector('img'),supply=viewer.querySelector('input');
 function preview(index){
  if(busy)return;
  focusIndex=index;
  const k=ready()?window.assignedScenes[index]:null,media=k&&mode==='cutout'?subjectState[k].media:null;
  const original=selected[index].url;
  viewImage.src=media?.url||original;
  $id('compare').hidden=!media;
  $id('supply').hidden=mode!=='cutout'||!k;
  $id('compare').textContent='查看原图';
  $id('compare').onclick=()=>{
   viewImage.src=viewImage.src===original?media.url:original;
   $id('compare').textContent=viewImage.src===original?'查看抠图':'查看原图';
  };
  viewer.showModal();
 }
 $id('close-photo').onclick=()=>viewer.close();
 $id('supply').onclick=()=>supply.click();
 supply.onchange=async()=>{
  const f=supply.files[0];supply.value='';if(!f)return;
  viewer.close();await acceptReplacements([f],[window.assignedScenes[focusIndex]]);
  if(!error.textContent)preview(focusIndex);
 };
 let serial=0,mode='original',busy='',generation=0,prepared='';
 const count=()=>selected.length;
 const signature=()=>selected.map(e=>e.id).join(',');
 const ready=()=>count()===12&&prepared===signature();
 const missing=()=>ready()?window.assignedScenes.filter(k=>!subjectState[k].media):[];
 const entryFor=k=>selected[window.assignedScenes.indexOf(k)];
 function setError(message){error.textContent=message||''}
 const panelStyle=document.createElement('style');panelStyle.textContent=`
 .desk-flow #desk-count{font-size:14px;color:#826c6c;margin:0 0 10px}
 .desk-flow .desk-thumb img{object-fit:contain;background:#f3e6dc}
 .desk-flow .desk-thumb .desk-remove{position:absolute;z-index:2;top:2px;right:2px;display:grid;place-items:center;width:25px;height:25px;min-height:25px;margin:0;padding:0;border:0;border-radius:50%;background:#573648e5;color:white;font-size:17px;line-height:1;box-shadow:0 1px 4px #33201444}
 .desk-flow .desk-thumb[data-extra=true]{outline:2px solid #bf7778}
 .desk-flow .desk-preview{max-height:34vh;overflow:auto;padding:3px}
 .desk-flow .desk-thumb[data-replace=true]{outline:1px solid #be9a6a}
 .desk-flow button.zoom{display:block;padding:0;border:0;width:100%;height:100%;border-radius:0;margin:0;box-shadow:none}
 .desk-flow .desk-thumb span{pointer-events:none}
 .desk-flow dialog{width:min(92vw,590px);padding:12px;border:1px solid #bda38d;border-radius:16px;background:#fff8eb}
 .desk-flow dialog::backdrop{background:#42293691}
 .desk-flow dialog img{width:100%;height:56dvh;object-fit:contain;background:repeating-conic-gradient(#eee2d9 0 25%,#fff8ef 0 50%) 0 0 / 20px 20px}
 .desk-flow dialog button{font-size:14px;padding:6px 10px}
 .desk-flow #desk-replace-status,.desk-flow #desk-error{font-size:14px;line-height:1.5}
 .desk-flow .desk-modes button{min-height:46px}
 .desk-flow .desk-thumb .zoom{touch-action:manipulation;-webkit-tap-highlight-color:transparent}
 .desk-flow #desk-error:empty{display:none}
 .desk-flow .desk-preview:empty{display:none}
 .desk-flow button:disabled{cursor:wait}
 .desk-flow #desk-replace-status{margin:8px 0}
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
   selected.forEach((entry,i)=>{
    const el=thumbs.children[i],key=ready()?window.assignedScenes[i]:null,media=key&&mode==='cutout'?subjectState[key].media:null;
    el.dataset.replace=String(!!key&&mode==='cutout'&&!media);
    const im=el.querySelector('img'),url=media?.url||entry.url;
    if(im.src!==url)im.src=url;
    for(const b of el.querySelectorAll('button'))b.disabled=!!busy;
   });return
  }
  thumbs.replaceChildren(...selected.map((entry,index)=>{const element=document.createElement('div');element.className='desk-thumb';element.dataset.id=entry.id;element.dataset.extra=String(index>=12);const key=ready()?window.assignedScenes[index]:null;
   element.dataset.replace=String(mode==='cutout'&&key&&!subjectState[key].media);
   const img=new Image();img.src=mode==='cutout'&&key&&subjectState[key].media?subjectState[key].media.url:entry.url;img.alt='照片 '+(index+1);
   const mark=document.createElement('span');mark.textContent=String(index+1);
   const remove=document.createElement('button');remove.type='button';remove.className='desk-remove';remove.textContent='×';remove.setAttribute('aria-label','删除照片 '+(index+1));remove.disabled=!!busy;remove.onclick=()=>removePhoto(entry.id);
   const zoom=document.createElement('button');zoom.className='zoom';zoom.disabled=!!busy;zoom.onclick=()=>preview(index);zoom.append(img);
   element.append(zoom,mark,remove);return element;}));thumbs.scrollTop=scroll;
 }
 function update(){
  const total=count(),need=mode==='cutout'?missing():[];modeStep.hidden=total!==12;
  countLabel.textContent=total===0?'选择你的十二张照片':total>12?'已选 '+total+' 张 · 删除 '+(total-12)+' 张即可继续':'已选 '+total+' / 12 张';
  batch.textContent=total?'继续添加照片':'选择照片';
  originalBtn.setAttribute('aria-pressed',String(mode==='original'));cutoutBtn.setAttribute('aria-pressed',String(mode==='cutout'));
  originalBtn.disabled=busy==='prepare'||busy==='replace';cutoutBtn.disabled=!!busy||!ready();batch.disabled=!!busy;replaceBtn.disabled=!!busy;
  replace.hidden=mode!=='cutout'||!need.length||!!busy;replaceStatus.textContent=need.length?'可补传第 '+need.map(k=>window.assignedScenes.indexOf(k)+1).join('、')+' 张的透明 PNG/WebP。':'';
  play.disabled=!ready()||!!busy;play.textContent=busy?'准备中…':need.length?'播放（未抠图用原图）':'播放年度记忆';
  renderThumbnails();
 }
 async function prepare(){
  if(count()!==12){prepared='';update();return false}
  if(ready())return true;
  busy='prepare';setError('正在匹配照片色彩…');update();const sig=signature(),before=batchSerial;
  await loadBatch(selected.map(e=>e.file));
  if(sig!==signature()||batchSerial===before||!status.textContent.startsWith('已匹配')){busy='';setError(status.textContent||'有照片无法打开，请删除后补选。');update();return false}
  prepared=sig;mode='original';busy='';setError('');update();return true;
 }
 async function removePhoto(id){
  if(busy)return;const i=selected.findIndex(e=>e.id===id);if(i<0)return;
  URL.revokeObjectURL(selected[i].url);selected.splice(i,1);prepared='';mode='original';setError('');update();if(count()===12)await prepare();
 }
 function chooseOriginal(){
  if(busy==='prepare'||busy==='replace')return;
  // Cancel queued work; worker may finish the current image but a stale generation cannot replace photos.
  ++generation;mode='original';busy='';storyOrder.forEach(k=>MemoryTheatre.setMode(k,'original'));setError('');update();
 }
 let enginePromise;
 const getEngine=()=>{if(!enginePromise)enginePromise=import(new URL('desk/cutout/engine.js',location.href).href).catch(e=>{enginePromise=null;throw e});return enginePromise};
 async function chooseCutout(){
  if(busy||!ready())return;mode='cutout';busy='cutout';const rev=++generation;setError('正在准备人物抠图…');update();
  let done=0;
  for(const key of window.assignedScenes){
   if(rev!==generation)return;
   if(subjectState[key].media){done++;continue}
   const entry=entryFor(key);thumbs.children[done]?.scrollIntoView({block:'nearest'});
   try{
    if(entry.cutout)await MemoryTheatre.setCutout(key,entry.cutout);
    else {
     {
      const engine=await getEngine();if(rev!==generation)return;
      const blob=await engine.cutout(entry.file,p=>{if(rev===generation)setError('正在抠图 '+(done+1)+' / 12 · '+Math.round(Math.max(0,Math.min(1,p))*100)+'%')});
      if(rev!==generation)return;
      await MemoryTheatre.setCutout(key,blob);entry.cutout=blob;
     }
    }
    if(rev!==generation)return;
    MemoryTheatre.setMode(key,'cutout');
   }catch(_){/* An empty media slot uses its original. */}
   if(rev!==generation)return;
   done++;setError('正在抠图 '+done+' / 12');update();
  }
  if(rev!==generation)return;busy='';
  for(const key of storyOrder)MemoryTheatre.setMode(key,subjectState[key].media?'cutout':'original');
  setError('');update();
 }
 async function acceptReplacements(files,needed=missing()){
  if(busy||mode!=='cutout'||!needed.length||!files.length)return;
  if(files.length>needed.length){setError('还需 '+needed.length+' 张透明图，请减少选择。');return}
  busy='replace';const rev=++generation;setError('正在导入透明人物…');update();const failed=[];
  for(let i=0;i<files.length;i++){
   if(rev!==generation)return;const k=needed[i];
   try{await MemoryTheatre.setCutout(k,files[i]);if(rev!==generation)return;entryFor(k).cutout=files[i];MemoryTheatre.setMode(k,'cutout')}catch(e){failed.push(window.assignedScenes.indexOf(k)+1)}
  }
  if(rev!==generation)return;busy='';setError(failed.length?'第 '+failed.join('、')+' 张不是有效透明图，请重新选择。':'');update();
 }
 batch.onclick=()=>file.click();
 file.onchange=async()=>{
  const files=Array.from(file.files||[]);file.value='';if(!files.length||busy)return;
  let invalid=0;for(const f of files){if(!f.type.startsWith('image/')){invalid++;continue}selected.push({id:++serial,file:f,url:URL.createObjectURL(f),cutout:null})}
  prepared='';mode='original';setError(invalid?'已忽略 '+invalid+' 个非图片文件，其余照片保留。':'');update();
  if(count()===12)await prepare();
 };
 originalBtn.onclick=chooseOriginal;cutoutBtn.onclick=chooseCutout;replaceBtn.onclick=()=>replaceFile.click();replaceFile.onchange=()=>{const files=Array.from(replaceFile.files||[]);replaceFile.value='';acceptReplacements(files)};
 window.addEventListener('film-start',()=>{setError('')});
 play.onclick=async()=>{
  if(busy||!ready())return;
  storyOrder.forEach(k=>MemoryTheatre.setMode(k,mode==='cutout'&&subjectState[k].media?'cutout':'original'));
  setError('正在准备年度记忆…');if(parent!==window)parent.document.getElementById('return-desk').disabled=true;
  await MemoryStory.begin();if(parent!==window)parent.document.getElementById('return-desk').disabled=false;if(!MemoryStory.getState().playing){setError(status.textContent||'暂时无法播放，请重试。');update()}
 };
 new MutationObserver(()=>{if(document.body.dataset.playing!=='true')update()}).observe(document.body,{attributes:true,attributeFilter:['data-playing']});
 window.MemoryDeskBridge={state:()=>MemoryStory.getState(),photoCount:count,colors:()=>storyOrder.map(k=>({name:STORY.scenes[k].name,rgb:STORY.scenes[k].rgb})),spread:()=>storyOrder.map(k=>CIN.media[k]?.cutout||CIN.media[k]?.original),photoUrls:()=>storyOrder.map(k=>(subjectState[k].mode==='cutout'?subjectState[k].media?.url:null)||photos[k]||null),exit:()=>MemoryStory.leave()};
 update();
})();
