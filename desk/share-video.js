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
   resolve(keep&&!failed&&chunks.length?new File(chunks,'我的年度记忆.'+ext,{type}):null);
  };
 });
 try{
  recorder.start(1000);
  draw();timer=setInterval(draw,1000/24);
 }catch{failed=true;stop();stream.getTracks().forEach(track=>track.stop());return null}
 return {
  finish(wish){
   if(recorder.state==='inactive')return file;
   draw();clearInterval(timer);
   const endCard=()=>{
    ctx.fillStyle='#f3e4cf';ctx.fillRect(0,0,width,height);
    ctx.strokeStyle='#b19674';ctx.lineWidth=2;ctx.strokeRect(28,28,width-56,height-56);
    ctx.fillStyle='#754e4f';ctx.font='29px "Microsoft YaHei", sans-serif';
    ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(wish,width/2,height/2,width-90);
   };
   keep=true;endCard();timer=setInterval(endCard,1000/24);
   stopTimer=setTimeout(stop,1300);
   return file;
  },
  cancel:stop
 };
}

export function createVideoShare(frame){
 const button=document.getElementById('share-memory');
 const status=document.getElementById('share-memory-status');
 let capture,current,generation=0;
 const download=file=>{
  const url=URL.createObjectURL(file);
  const link=document.createElement('a');link.href=url;link.download=file.name;
  document.body.append(link);link.click();link.remove();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
 };
 button.onclick=async()=>{
  const file=current;if(!file)return;
  if(navigator.canShare?.({files:[file]})){
   try{await navigator.share({files:[file],title:'我的年度记忆'});return}
   catch(error){if(error.name==='AbortError')return}
  }
  download(file);
 };
 return {
  start(){
   capture?.cancel();generation++;current=null;button.hidden=true;status.hidden=true;
   try{capture=startCapture(frame)}catch{capture=null}
  },
  async finish(wish){
   const producer=capture,serial=generation;capture=null;
   const file=await producer?.finish(wish);
   if(serial!==generation)return;
   current=file;
   if(!file){status.hidden=false;return}
   button.textContent=navigator.canShare?.({files:[file]})?'分享我的年度记忆':'下载我的年度记忆视频';
   button.hidden=false;
  },
  cancel(){capture?.cancel();capture=null}
 };
}
