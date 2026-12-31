/* White mist covers the last card before the roll lands on the desk. */
let active=false;
const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const delay=ms=>new Promise(r=>setTimeout(r,ms));
const overlay=document.createElement('div');overlay.id='memory-finale-fog';overlay.hidden=true;overlay.innerHTML='<i></i><i></i><i></i>';document.body.append(overlay);
const canvas=document.createElement('canvas');canvas.id='memory-finale-sparks';canvas.hidden=true;document.body.append(canvas);
function sparks(){
 if(reduced())return;
 canvas.hidden=false;
 const dpr=Math.min(devicePixelRatio||1,1.5),w=innerWidth,h=innerHeight;canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);let ctx=canvas.getContext('2d');ctx.setTransform(dpr,0,0,dpr,0,0);
 const colors=['#e5ba6e','#f9dc9f','#c59aae','#f2bcc4','#a8c0bb','#dfd2ed','#fff5d6'];const objs=[];
 for(let i=0;i<112;i++){
  const side=i%2?1:-1;
  const type=i%5===0?'star':i%3===0?'petal':'ribbon';
  objs.push({side,x:w*(.5+side*.38),y:h*.69,g:135+Math.random()*90,
   speed:Math.min(w*.65,220)*(.4+Math.random()*.8),rise:Math.min(h*.72,480)*(.6+Math.random()*.6),
   delay:.18+Math.floor(i/36)*.28+Math.random()*.12,life:1.3+Math.random()*1.3,
   r:Math.random()*Math.PI,rs:(Math.random()-.5)*5,size:4+Math.random()*7,col:colors[i%colors.length],type});
 }
 const started=performance.now();
 function draw(now){const t=(now-started)/1000;ctx.clearRect(0,0,w,h);if(t>3.5){canvas.hidden=true;return}
 for(const side of [-1,1]){
  if(t>1.55)continue;
  ctx.save();ctx.translate(w*(.5+side*.38),h*.69);ctx.rotate(side*.49);ctx.globalAlpha=Math.min(1,t*8,(1.55-t)*3);
  ctx.fillStyle='#b28473';ctx.beginPath();ctx.moveTo(-9,-9);ctx.lineTo(9,-9);ctx.lineTo(4,24);ctx.lineTo(-4,24);ctx.closePath();ctx.fill();
  ctx.fillStyle='#f6d79b';ctx.fillRect(-9,-10,18,5);ctx.fillRect(-6,8,12,3);ctx.restore();
 }
 for(const p of objs){let age=t-p.delay;if(age<0||age>p.life)continue;const alpha=Math.min(1,age*15)*Math.min(1,(p.life-age)*2);ctx.save();ctx.translate(p.x-p.side*p.speed*age,p.y-p.rise*age+p.g*age**2/2);ctx.rotate(p.r+p.rs*age);ctx.globalAlpha=alpha;ctx.fillStyle=p.col;
 if(p.type==='star'){ctx.shadowColor='#ffca59';ctx.shadowBlur=9;ctx.fillStyle='#ffdc83';ctx.beginPath();for(let j=0;j<8;j++){let a=j*Math.PI/4,r=j%2?p.size*.26:p.size;let x=Math.cos(a)*r,y=Math.sin(a)*r;j?ctx.lineTo(x,y):ctx.moveTo(x,y)}ctx.closePath();ctx.fill()}
 else if(p.type==='petal'){ctx.beginPath();const r=p.size;ctx.scale(.6+.4*Math.cos(age*5),1);ctx.moveTo(0,r);ctx.bezierCurveTo(-r*1.6,-r*.3,-.5*r,-1.1*r,0,-.62*r);ctx.bezierCurveTo(.5*r,-1.1*r,r*1.6,-r*.3,0,r);ctx.fill()}
 else {const r=p.size;ctx.strokeStyle=p.col;ctx.lineWidth=1.3+r*.18;ctx.beginPath();ctx.moveTo(-r,-r*.6);ctx.bezierCurveTo(-r*.2,r*1.5,r*.3,-r*1.5,r,r*.6);ctx.stroke()}
 ctx.restore()}
 requestAnimationFrame(draw)}
 requestAnimationFrame(draw);
}
let landedRoll,loadFilmRoll;
const paint=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
function makeAlbumPages(images){
 return [0,1].map(side=>{
  const canvas=document.createElement('canvas');canvas.className='memory-album-page';canvas.width=384;canvas.height=520;
  const ctx=canvas.getContext('2d');
  images.slice(side*6,(side+1)*6).forEach((image,i)=>{
   if(!image)return;
   const scale=Math.min(164/image.width,148/image.height);
   const w=image.width*scale,h=image.height*scale;
   const x=98+i%2*188-w/2,y=88+Math.floor(i/2)*172-h/2;
   ctx.fillStyle='#fff2dc';ctx.fillRect(x-4,y-4,w+8,h+8);
   ctx.drawImage(image,x,y,w,h);
  });
  return canvas;
 });
}
const recapStep=76;
async function recap(cards,frame){
 if(!cards.length||reduced())return;
 const source=frame.contentDocument.getElementById('cinema');
 const theater=frame.contentDocument.getElementById('theater');
 const layer=document.createElement('div');layer.id='memory-finale-recap';
 const canvas=document.createElement('canvas');canvas.width=cards[0].width;canvas.height=cards[0].height;
 const size=()=>{
  const appRect=frame.getBoundingClientRect(),screen=theater.getBoundingClientRect(),picture=source.getBoundingClientRect();
  Object.assign(layer.style,{left:appRect.left+screen.left+'px',top:appRect.top+screen.top+'px',width:screen.width+'px',height:screen.height+'px'});
  Object.assign(canvas.style,{left:picture.left-screen.left+'px',top:picture.top-screen.top+'px',width:picture.width+'px',height:picture.height+'px'});
 };
 size();window.addEventListener('resize',size);
 layer.append(canvas);document.body.append(layer);
 const ctx=canvas.getContext('2d');
 for(const [index,card] of cards.entries()){
  ctx.drawImage(card,0,0);layer.dataset.card=String(index+1);
  await delay(recapStep);
 }
 window.removeEventListener('resize',size);
 layer.remove();
}
function prepareWish(){
 const heading=document.querySelector('#blessing h2');
 const text=heading.getAttribute('aria-label')||heading.textContent;
 heading.setAttribute('aria-label',text);
 heading.replaceChildren(...Array.from(text,(glyph,index)=>{
  const span=document.createElement('span');span.textContent=glyph;span.setAttribute('aria-hidden','true');
  span.style.setProperty('--letter',index);return span;
 }));
 return text;
}
window.MemoryFinale={
 pages:[],
 clearFilm(){landedRoll?.remove();landedRoll=null},
 bind(frame,swap,reveal){
  if(frame.dataset.bound)return;frame.dataset.bound='1';
  let videoShare;
  loadFilmRoll??=import('./film-roll.js').catch(()=>null);
  import('./share-video.js').then(({createVideoShare})=>{videoShare=createVideoShare(frame)}).catch(()=>{});
  frame.addEventListener('load',()=>{
   const win=frame.contentWindow,memory=document.getElementById('memory');
   win.addEventListener('film-start',()=>{
    memory.classList.add('cinema');
    if(!win.MemoryDeskBridge.isPreview?.())videoShare?.start();
   });
   win.addEventListener('film-exit',()=>{memory.classList.remove('cinema');videoShare?.cancel()});
   win.addEventListener('film-finish',()=>{
    const playback=win.MemoryDeskBridge.state();
    if(location.origin==='https://ligao0162-source.github.io'&&
       playback.order.length===12&&playback.opened.length===12&&!win.MemoryDeskBridge.isPreview?.()){
     void import('./usage.js').then(({reportCompletion})=>reportCompletion()).catch(()=>{});
    }
    this.play(swap,reveal,win.MemoryDeskBridge.spread(),videoShare,win.MemoryDeskBridge.recapFrames?.()||[],frame)
   })
  })
 },
 async play(swap,reveal,images=[],videoShare,cards=[],frame){
  if(active)return;active=true;
  this.clearFilm();
  loadFilmRoll??=import('./film-roll.js').catch(()=>null);
  const geometry=await loadFilmRoll;
  const film=geometry?.makeFilmRoll(images);
  this.pages=makeAlbumPages(images);
  const wish=prepareWish();
  void videoShare?.finish(wish,film,cards,{recapStep,rollDuration:geometry?.rollDuration,rollReveal:geometry?.rollReveal});
  const phase=s=>document.documentElement.dataset.finale=s;
  phase('recap');if(frame)await recap(cards,frame);
  overlay.hidden=false;overlay.className='fog-in';phase('fog');
  await Promise.all(overlay.getAnimations().map(a=>a.finished.catch(()=>{})));
  phase('covered');await paint();
  try{swap()}catch(e){console.error('Return transition:',e)}
  await paint();
  overlay.className='fog-out';
  const expose=()=>{phase('reveal');reveal()};
  if(film){
   landedRoll=film;phase('film');
   sparks();
   await film.play(reduced(),expose);
  }
  if(!film){await delay(reduced()?90:640);expose()}
  overlay.hidden=true;overlay.className='';
  await delay(reduced()?200:380);phase('done');active=false
 }
};
