const frameW=220,frameH=134,segments=5;
const mix=(a,b,p)=>a+(b-a)*p;
const limit=(n,a=0,b=1)=>Math.min(b,Math.max(a,n));
const ease=t=>{const p=limit(t);return p*p*(3-2*p)};
export const rollDuration=4300;
export const rollReveal=1;

function makeFrame(image,index){
 const frame=document.createElement('canvas');frame.width=frameW;frame.height=frameH;
 const ctx=frame.getContext('2d');
 ctx.fillStyle='#36231d';ctx.fillRect(0,0,frameW,frameH);
 ctx.fillStyle='#654c3c';ctx.fillRect(0,1,frameW,2);ctx.fillRect(0,131,frameW,2);
 ctx.fillStyle='#191614';ctx.fillRect(3,21,214,92);
 const factor=Math.min(210/image.width,90/image.height);
 const w=image.width*factor,h=image.height*factor;
 ctx.drawImage(image,(frameW-w)/2,(frameH-h)/2,w,h);
 ctx.fillStyle='#ebcf9d';
 for(let x=5;x<frameW;x+=22){
  ctx.fillRect(x,7,11,7);ctx.fillRect(x,119,11,7);
 }
 if(index===0){
  ctx.fillStyle='#a98a61';ctx.fillRect(0,1,2,132);
 }
 return frame;
}

function triangle(ctx,image,src,dst){
 const [a,b,c]=dst,[s,t,v]=src;
 const dx1=t.x-s.x,dy1=t.y-s.y,dx2=v.x-s.x,dy2=v.y-s.y;
 const det=dx1*dy2-dx2*dy1;
 const ax=((b.x-a.x)*dy2-(c.x-a.x)*dy1)/det;
 const ay=((b.y-a.y)*dy2-(c.y-a.y)*dy1)/det;
 const bx=((c.x-a.x)*dx1-(b.x-a.x)*dx2)/det;
 const by=((c.y-a.y)*dx1-(b.y-a.y)*dx2)/det;
 ctx.save();
 // Slight overlap on the shared diagonal keeps curved panels free of thin seams.
 const center={x:(a.x+b.x+c.x)/3,y:(a.y+b.y+c.y)/3};
 ctx.beginPath();
 dst.forEach((p,i)=>{
  const d=Math.hypot(p.x-center.x,p.y-center.y)||1;
  const x=p.x+(p.x-center.x)*.5/d,y=p.y+(p.y-center.y)*.5/d;
  if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);
 });
 ctx.closePath();ctx.clip();
 ctx.transform(ax,ay,bx,by,a.x-ax*s.x-bx*s.y,a.y-ay*s.x-by*s.y);
 ctx.drawImage(image,0,0);
 ctx.restore();
}

function drawRoll(ctx,frames,w,h,progress,landing,clear=true){
 const lift=ease(progress/.48);
 const land=ease((progress-.48)/.52);
 const spin=-.95+7.7*ease(progress/.73)+.4*land;
 const tilt=-.10+.20*lift;
 const radius=Math.min(w*.255,h*.215,205)*mix(.69,1,ease(progress/.20));
 const x0=mix(w*.5,landing.x,land);
 const y0=mix(h*(.67-.42*lift),landing.y,land);
 const pitch=.19;
 const height=.56;
 const distance=Math.max(700,h*1.25);
 const project=(s,v)=>{
  const angle=spin+s*.76;
  const r=radius*mix(.82,1.13,s/frames.length);
  const x=Math.cos(angle)*r;
  const y=(s-(frames.length/2))*radius*pitch+(v-.5)*radius*height;
  const z=Math.sin(angle)*r;
  const ry=y*Math.cos(tilt)-z*Math.sin(tilt);
  const rz=y*Math.sin(tilt)+z*Math.cos(tilt);
  // The relaxed film snakes across the desk in two staggered bends.
  const f=s/frames.length,q=f*Math.PI*3.55-.45;
  const rim=mix(.35,.53,f)+.12*Math.sin(q*.72);
  const widthAcross=(v-.5)*.37;
  const bank=.24+.35*Math.sin(q+.6);
  const spread=radius*(Math.cos(q)*(rim+widthAcross*Math.cos(bank))+(f-.5)*.60);
  const across=radius*(Math.sin(q)*(rim+widthAcross*Math.cos(bank))*.55+(f-.5)*.48);
  const raised=radius*(.027+.045*Math.sin(q*.57+1)**2+widthAcross*Math.sin(bank));
  const sx=mix(x,spread,land),sy=mix(ry,across-raised,land),sz=mix(rz,across*.61+raised,land);
  const depth=distance/(distance-sz);
  return {x:x0+sx*depth,y:y0+sy*depth,z:sz};
 };
 if(clear)ctx.clearRect(0,0,w,h);
 if(land>.1){
  ctx.save();ctx.translate(landing.x,landing.y+radius*.12);ctx.scale(1,.38);
  const shadow=ctx.createRadialGradient(0,0,0,0,0,radius*1.34);
  shadow.addColorStop(0,'rgba(65,40,34,'+(land*.24)+')');shadow.addColorStop(1,'#41282200');
  ctx.fillStyle=shadow;ctx.fillRect(-radius*1.4,-radius*1.4,radius*2.8,radius*2.8);ctx.restore();
 }
 const slices=[];
 frames.forEach((image,i)=>{
  for(let j=0;j<segments;j++){
   const a=j/segments,b=(j+1)/segments;
   const quad=[project(i+a,0),project(i+b,0),project(i+b,1),project(i+a,1)];
   const z=quad.reduce((sum,p)=>sum+p.z,0)/4;
   slices.push({image,quad,z,a,b});
  }
 });
 slices.sort((a,b)=>a.z-b.z);
 ctx.globalAlpha=mix(.08,1,lift);
 for(const {image,quad,a,b,z} of slices){
  const src=[{x:a*frameW,y:0},{x:b*frameW,y:0},{x:b*frameW,y:frameH},{x:a*frameW,y:frameH}];
  triangle(ctx,image,src.slice(0,3),quad.slice(0,3));
  triangle(ctx,image,[src[0],src[2],src[3]],[quad[0],quad[2],quad[3]]);
  const shade=limit(.16-z/radius*.13,0,.32);
  ctx.beginPath();quad.forEach(({x,y},i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();
  ctx.fillStyle='rgba(34,19,16,'+shade+')';ctx.fill();
 }
 ctx.globalAlpha=1;
}

export function makeFilmRoll(images){
 const frames=images.filter(Boolean).map(makeFrame);
 if(!frames.length)return null;
 const canvas=document.createElement('canvas');canvas.id='memory-finale-film';
 canvas.setAttribute('aria-hidden','true');
 const ctx=canvas.getContext('2d');
 let raf=0,progress=0,resolveAnimation;
 const draw=()=>{
  const w=innerWidth,h=innerHeight,dpr=Math.min(devicePixelRatio||1,1.5);
  const pw=Math.round(w*dpr),ph=Math.round(h*dpr);
  if(canvas.width!==pw||canvas.height!==ph){canvas.width=pw;canvas.height=ph}
  const desk=document.getElementById('fallback-view')?.getBoundingClientRect();
  const visibleDesk=desk&&desk.width>0;
  const landing={
   x:visibleDesk?limit(desk.left+desk.width*.68,w*.53,w*.79):w*.77,
   y:visibleDesk?limit(desk.top+desk.height*.69,h*.48,h*.72):h*.64
  };
  ctx.setTransform(dpr,0,0,dpr,0,0);drawRoll(ctx,frames,w,h,progress,landing);
 };
 return {
  drawInto(ctx,w,h,progress){
   drawRoll(ctx,frames,w,h,progress,{x:w*.77,y:h*.64},false);
  },
  play(reduced,reveal){
   document.body.append(canvas);
   window.addEventListener('resize',draw);
   if(reduced){progress=1;draw();canvas.dataset.landed='true';reveal();return Promise.resolve()}
   return new Promise(resolve=>{
    resolveAnimation=resolve;
    const start=performance.now();
    const tick=now=>{
     progress=limit((now-start)/rollDuration);
     draw();
     if(progress<1)raf=requestAnimationFrame(tick);
     else{canvas.dataset.landed='true';reveal();resolveAnimation=null;resolve()}
    };
    raf=requestAnimationFrame(tick);
   });
  },
  remove(){
   cancelAnimationFrame(raf);resolveAnimation?.();resolveAnimation=null;
   window.removeEventListener('resize',draw);canvas.remove();
  }
 };
}
