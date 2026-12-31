/* A local, non-generative finale. White mist covers the last card, then the room returns. */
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
 for(let i=0;i<112;i++){let a=Math.random()*Math.PI*2;let sp=80+Math.random()*310;let type=i%5===0?'star':i%3===0?'petal':'ribbon';objs.push({x:w*(.5+(Math.random()-.5)*.16),y:h*(.46+(Math.random()-.5)*.15),vx:Math.cos(a)*sp,vy:Math.sin(a)*sp-90,g:50+Math.random()*75,t:0,delay:Math.random()*.55,life:1.65+Math.random()*1.1,r:Math.random()*Math.PI,rs:(Math.random()-.5)*4,size:3+Math.random()*7,col:colors[i%colors.length],type})}
 let started=performance.now(),last=started;
 function draw(now){let dt=Math.min(.04,(now-last)/1000);last=now;let t=(now-started)/1000;ctx.clearRect(0,0,w,h);if(t>3.5){canvas.hidden=true;return}
 for(const p of objs){let age=t-p.delay;if(age<0||age>p.life)continue;p.vy+=p.g*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.r+=p.rs*dt;const alpha=Math.min(1,age*6)*Math.min(1,(p.life-age)*2);ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.r);ctx.globalAlpha=alpha;ctx.fillStyle=p.col;
 if(p.type==='star'){ctx.shadowColor='#ffca59';ctx.shadowBlur=9;ctx.fillStyle='#ffdc83';ctx.beginPath();for(let j=0;j<8;j++){let a=j*Math.PI/4,r=j%2?p.size*.26:p.size;let x=Math.cos(a)*r,y=Math.sin(a)*r;j?ctx.lineTo(x,y):ctx.moveTo(x,y)}ctx.closePath();ctx.fill()}
 else if(p.type==='petal'){ctx.beginPath();const r=p.size;ctx.scale(.6+.4*Math.cos(age*5),1);ctx.moveTo(0,r);ctx.bezierCurveTo(-r*1.6,-r*.3,-.5*r,-1.1*r,0,-.62*r);ctx.bezierCurveTo(.5*r,-1.1*r,r*1.6,-r*.3,0,r);ctx.fill()}
 else {const r=p.size;ctx.strokeStyle=p.col;ctx.lineWidth=1.3+r*.18;ctx.beginPath();ctx.moveTo(-r,-r*.6);ctx.bezierCurveTo(-r*.2,r*1.5,r*.3,-r*1.5,r,r*.6);ctx.stroke()}
 ctx.restore()}
 requestAnimationFrame(draw)}
 requestAnimationFrame(draw);
}
function makeFilm(images){
 const film=document.createElement('div');film.id='memory-finale-film';film.setAttribute('aria-hidden','true');
 const rotor=document.createElement('div');rotor.className='film-rotor';film.append(rotor);
 images.filter(Boolean).forEach((im,i,frames)=>{
  const cell=document.createElement('div');cell.className='film-cell';
  cell.style.setProperty('--angle',i*30+'deg');
  cell.style.setProperty('--level',i-(frames.length-1)/2);
  const picture=document.createElement('canvas');picture.width=270;picture.height=164;
  const ctx=picture.getContext('2d');
  ctx.fillStyle='#211816';ctx.fillRect(0,0,picture.width,picture.height);
  const scale=Math.min(picture.width/im.width,picture.height/im.height);
  const w=im.width*scale,h=im.height*scale;
  ctx.drawImage(im,(picture.width-w)/2,(picture.height-h)/2,w,h);
  cell.append(picture);rotor.append(cell);
 });
 return film;
}
const paint=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
window.MemoryFinale={
 bind(frame,swap,reveal){
  if(frame.dataset.bound)return;frame.dataset.bound='1';
  let videoShare;
  import('./share-video.js').then(({createVideoShare})=>{videoShare=createVideoShare(frame)}).catch(()=>{});
  frame.addEventListener('load',()=>{
   const win=frame.contentWindow,memory=document.getElementById('memory');
   win.addEventListener('film-start',()=>{
    memory.classList.add('cinema');
    if(!win.MemoryDeskBridge.isPreview?.())videoShare?.start();
   });
   win.addEventListener('film-exit',()=>{memory.classList.remove('cinema');videoShare?.cancel()});
   win.addEventListener('film-finish',()=>{
    void videoShare?.finish(document.querySelector('#blessing h2').textContent);
    this.play(swap,reveal,win.MemoryDeskBridge.spread())
   })
  })
 },
 async play(swap,reveal,images=[]){
  if(active)return;active=true;
  const film=makeFilm(images);
  const phase=s=>document.documentElement.dataset.finale=s;
  overlay.hidden=false;overlay.className='fog-in';phase('fog');
  await Promise.all(overlay.getAnimations().map(a=>a.finished.catch(()=>{})));
  phase('covered');await paint();
  try{swap()}catch(e){console.error('Return transition:',e)}
  await paint();
  const duration=reduced()?380:3700;
  if(film.querySelector('.film-cell')){
   document.body.append(film);
   phase('film');
  }
  overlay.className='fog-out';
  await delay(film.isConnected?duration:reduced()?90:640);
  film.remove();overlay.hidden=true;overlay.className='';
  phase('reveal');reveal();sparks();
  await delay(reduced()?200:1050);phase('done');active=false
 }
};
