const videoFormats=['video/mp4','video/webm;codecs=vp8','video/webm'];
const maxVideoBytes=64*1024*1024;
const width=540,height=960;

function startCapture(frame){
 if(typeof MediaRecorder==='undefined'||!HTMLCanvasElement.prototype.captureStream)return null;
 const mimeType=videoFormats.find(type=>MediaRecorder.isTypeSupported(type));
 if(!mimeType)return null;
 const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
 const ctx=canvas.getContext('2d',{alpha:false});
 const stream=canvas.captureStream(24);
 let recorder;
 try{recorder=new MediaRecorder(stream,{mimeType,videoBitsPerSecond:1600000})}
 catch{stream.getTracks().forEach(track=>track.stop());return null}
 const chunks=[];
 let bytes=0,timer,stopTimer,keep=false,failed=false;
 const draw=()=>{
  const document=frame.contentDocument;
  const visible=canvas=>canvas&&frame.contentWindow.getComputedStyle(canvas).visibility==='visible';
  const slots=['cin-a','cin-b'].map(id=>document.getElementById(id));
  const sheet=slots.find(visible);
  if(!sheet)return;
  ctx.drawImage(sheet,0,0,width,height);
  const flight=document.getElementById('flight-layer');
  if(visible(flight))ctx.drawImage(flight,0,0,width,height);
 };
 const stop=()=>{
  clearInterval(timer);clearTimeout(stopTimer);
  if(recorder.state!=='inactive')recorder.stop();
 };
 const file=new Promise(resolve=>{
  recorder.ondataavailable=event=>{
   bytes+=event.data.size;
   if(bytes>maxVideoBytes){failed=true;chunks.length=0;stop();return}
   if(event.data.size&&!failed)chunks.push(event.data);
  };
  recorder.onerror=()=>{failed=true;stop()};
  recorder.onstop=()=>{
   clearInterval(timer);clearTimeout(stopTimer);
   stream.getTracks().forEach(track=>track.stop());
   const type=recorder.mimeType.split(';')[0]||mimeType.split(';')[0];
   const ext=type==='video/mp4'?'mp4':'webm';
   resolve(keep&&!failed&&chunks.length?new File(chunks,'年度记忆颜色卡片.'+ext,{type}):null);
  };
 });
 try{
  recorder.start(1000);
  draw();timer=setInterval(draw,1000/24);
 }catch{failed=true;stop();stream.getTracks().forEach(track=>track.stop());return null}
 return {
  finish(wish,roll,cards,timing){
   if(recorder.state==='inactive')return file;
   draw();clearInterval(timer);
   const desk=document.getElementById('fallback-photo');
   const room=desk?.naturalWidth?document.createElement('canvas'):null;
   if(room){
    room.width=width;room.height=Math.round(width*desk.naturalHeight/desk.naturalWidth);
    room.getContext('2d').drawImage(desk,0,0,room.width,room.height);
   }
   const start=performance.now(),rollDuration=roll?timing.rollDuration:0;
   const recapDuration=cards.length*timing.recapStep;
   const glyphs=Array.from(wish);
   const endCard=()=>{
    const time=performance.now()-start;
    if(time<recapDuration){
     ctx.drawImage(cards[Math.floor(time/timing.recapStep)],0,0,width,height);
     return;
    }
    const elapsed=time-recapDuration;
    ctx.fillStyle='#f3e4cf';ctx.fillRect(0,0,width,height);
    if(room)ctx.drawImage(room,0,(height-room.height)/2);
    const progress=roll?Math.min(1,elapsed/rollDuration):1;
    const frameX=width*.075,frameWidth=width*.85,centerY=height*.10,frameHeight=65;
    if(roll)roll.drawInto(ctx,width,height,progress);
    if(progress>=(timing.rollReveal??1)){
     const opacity=Math.min(1,(elapsed-rollDuration)/480);
     ctx.globalAlpha=opacity;
     ctx.fillStyle='#f6ead2';ctx.fillRect(frameX,centerY-frameHeight/2,frameWidth,frameHeight);
     ctx.strokeStyle='#ae8d60';ctx.strokeRect(frameX,centerY-frameHeight/2,frameWidth,frameHeight);
     ctx.strokeStyle='#a9aa8d';ctx.strokeRect(frameX+4,centerY-frameHeight/2+4,frameWidth-8,frameHeight-8);
     ctx.fillStyle='#754e4f';ctx.font='29px "Microsoft YaHei", sans-serif';
     ctx.textAlign='left';ctx.textBaseline='middle';
     const step=(elapsed-rollDuration*(timing.rollReveal??1))/45;
     let x=(width-ctx.measureText(wish).width)/2;
     glyphs.forEach((glyph,i)=>{
      ctx.globalAlpha=Math.min(1,Math.max(0,(step-i)/4));
      ctx.fillText(glyph,x,centerY);x+=ctx.measureText(glyph).width;
     });
     ctx.globalAlpha=1;
    }
   };
   keep=true;endCard();timer=setInterval(endCard,1000/24);
   stopTimer=setTimeout(stop,recapDuration+rollDuration+950);
   return file;
  },
  cancel:stop
 };
}

export function createVideoShare(frame){
 const button=document.getElementById('share-memory');
 const status=document.getElementById('share-memory-status');
 const panel=document.getElementById('memory-video-panel'),player=panel.querySelector('video');
 const save=panel.querySelector('a[download]'),share=document.getElementById('memory-native-share');
 let capture,current,objectUrl,generation=0;
 const reset=()=>{
  if(panel.open)panel.close();
  player.removeAttribute('src');player.load();save.removeAttribute('href');
  if(objectUrl)URL.revokeObjectURL(objectUrl);
  objectUrl=null;
 };
 button.onclick=()=>{if(current&&!panel.open)panel.showModal()};
 panel.addEventListener('close',()=>player.pause());
 share.onclick=async()=>{
  const file=current;if(!file)return;
  try{await navigator.share({files:[file],title:'年度记忆颜色卡片'})}
  catch(error){
   if(error.name!=='AbortError'){
    share.hidden=true;save.focus();
   }
  }
 };
 return {
  start(){
   capture?.cancel();reset();generation++;current=null;button.hidden=true;status.hidden=true;
   try{capture=startCapture(frame)}catch{capture=null}
  },
  async finish(wish,roll,cards=[],timing={}){
   const producer=capture,serial=generation;capture=null;
   const file=await producer?.finish(wish,roll,cards,timing);
   if(serial!==generation)return;
   current=file;
   if(!file){status.hidden=false;return}
   objectUrl=URL.createObjectURL(file);player.src=objectUrl;
   save.href=objectUrl;save.download=file.name;
   share.hidden=!navigator.canShare?.({files:[file]});
   button.hidden=false;
  },
  cancel(){capture?.cancel();capture=null}
 };
}
