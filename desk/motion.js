// The six layers for each of the nine originally flattened scenes are exports
// of the corresponding groups in ART. Coordinates share the 720 x 1280 stage.
const motifs = {};
const printFiles = ["assets/ed34a01c2d212bac.png","assets/01658e90dfc5a27c.png","assets/ea97a400260368f6.png","assets/e98c9e2f2b3016c6.png","assets/09ff0fd376eca125.png","assets/81899495b2323a85.png"];
const ornaments = {
 begin: [[1,72,756,154,-.32],[0,624,484,152,.36]],
 heal: [[0,94,712,152,-.14],[3,608,490,152,.15],[4,470,784,56,-.2]],
 passion: [[2,83,724,161,-.26],[1,633,466,148,.42]],
 courage: [],
 growth: [[1,105,476,165,-.33],[0,587,520,150,.18],[4,164,765,55,.32]],
 ease: [[0,110,520,176,-.26],[3,582,527,165,.12]],
 together: [[3,152,497,131,-.23],[0,611,733,176,.29],[4,528,510,49,-.23]],
 shine: [[3,114,496,122,-.3],[1,576,753,133,.18]],
 keepsake: [[2,111,498,152,-.21],[0,617,490,151,.2]]
};
const carriers={
 begin:'hero-left',romance:'butterfly1',freedom:'bird1',ambition:'deck1',
 heal:'detail-right',passion:'detail-left',courage:'detail-left',growth:'detail-left',
 ease:'detail-right',together:'detail-right',shine:'detail-left',keepsake:'detail-right'
};
let layerManifest;
async function prepareLayers(order,jobs){
 if(!order.some(key=>ornaments[key]))return;
 layerManifest ??= await fetch('assets/motion/layers.json').then(r=>r.json());
 for(const key of order){
  if(!ornaments[key])continue;
  for(const [id,part] of Object.entries(layerManifest[key])){
   jobs.push(async()=>{
    CIN.assets[key][id]={box:part.box,img:await decodeImage(part.file)};
   });
  }
 }
 for(const id of [0,1,2,3,4]){
  if(!motifs[id])jobs.push(async()=>{motifs[id]=await decodeImage(printFiles[id])});
 }
}

function botanical(ctx,id,x,y,w,angle,opacity=1){
 const im=motifs[id];
 if(!im)return;
 const h=w*im.height/im.width;
 ctx.save();
 ctx.translate(x,y);
 ctx.rotate(angle);
 ctx.globalAlpha*=opacity;
 ctx.drawImage(im,-w/2,-h/2,w,h);
 ctx.restore();
}

function vignette(ctx,key,t){
 if(key==='courage'){
  const fly=smoother(u(t,.07,.94));
  sprite(ctx,'freedom','bird1',{x:102*(1-fly),y:-35-58*pulse(fly),a:fly,r:-16*(1-fly)});
  sprite(ctx,'freedom','bird2',{x:-35*(1-fly),y:-14-37*pulse(fly),a:fly});
 }
 const progress=smoother(u(t,.08,.84));
 for(const [id,x,y,w,angle] of ornaments[key]){
  const butterfly=id===4;
  const side=x<360?-1:1;
  const start=1-progress;
  botanical(ctx,id,x+side*start*(butterfly?90:24),y+start*(butterfly?-80:42),
   w*(1-start*.25),angle+side*start*.5,progress*(butterfly?.95:.86));
 }
}

// Each ornament is animated around its own hinge or centre of mass.
function openIllustration(ctx,key,t,react){
 const left=smoother(u(t,0,.69)),right=smoother(u(t,.08,.82));
 const a=1-left,b=1-right;
 const heroL={x:-68*a,y:30*a,r:-16*a,a:.55+.45*left};
 const heroR={x:60*b,y:34*b,r:17*b,a:.55+.45*right};
 const lowerL={y:65*b,r:-16*b,a:right},lowerR={y:46*b,r:22*b,a:right};
 switch(key){
  case 'begin':
   Object.assign(heroL,{x:159*a,y:-48*pulse(left),r:-105*a});
   Object.assign(heroR,{x:72*b,y:-47*b,r:23*b});
   lowerL.r=-88*b;break;
  case 'heal':
   Object.assign(heroL,{sy:1-.5*a,py:684,x:0,r:-9*a});
   Object.assign(heroR,{y:44*b,r:0});break;
  case 'passion':
   heroL.r=-40*a;heroR.r=73*b;lowerL.r=-285*b;lowerR.r=41*b;break;
  case 'courage':
   Object.assign(heroR,{x:132*b,y:-31*Math.sin(right*Math.PI*2)*b,r:14*Math.sin(right*Math.PI*2)*b});
   heroL.y=116*a;lowerL.r=-140*b;break;
  case 'growth':
   Object.assign(heroL,{x:0,sx:1-.76*a,px:181});
   Object.assign(heroR,{x:0,sy:1-.83*b,py:721,r:-7*b});
   lowerL.r=180*b;break;
  case 'ease':
   Object.assign(heroL,{x:52*a,r:-32*pulse(left),y:-43*pulse(left)});
   heroR.r=-10*b;lowerR.r=49*b;break;
  case 'together':
   Object.assign(heroL,{x:-102*a,y:12*pulse(left),r:-5*a});
   Object.assign(heroR,{py:519,r:31*b*Math.cos(7*right),y:-56*b});break;
  case 'shine':
   Object.assign(heroL,{x:-80*a,y:-62*pulse(left),r:145*a,s:1-.52*a});
   Object.assign(heroR,{r:-51*b,y:-62*b});lowerL.r=160*b;break;
  case 'keepsake':
   heroL.sx=1-.65*a;heroR.y=-65*pulse(right);lowerR.r=105*b;break;
 }
 vignette(ctx,key,t);
 sprite(ctx,key,'hero-left',heroL);
 sprite(ctx,key,'hero-right',heroR);
 sprite(ctx,key,'detail-left',lowerL);
 sprite(ctx,key,'detail-right',lowerR);

 const fold=smoother(u(t,.02,.56));
 if(fold<1){
  for(const sign of [-1,1]){
   const hinge=key==='begin'||key==='heal'||key==='keepsake';
   const orbit=key==='shine'||key==='passion';
   const lift=key==='growth'?138*fold:orbit?-84*pulse(fold):sign*18*pulse(fold);
   sprite(ctx,key,sign<0?'cover-left':'cover-right',{
    px:360+sign*111,py:618,
    sx:hinge?Math.max(.01,Math.cos(fold*Math.PI/2)):1-.4*fold,
    x:sign*(hinge?12:184)*fold,y:lift,
    r:sign*(orbit?54:hinge?3:16)*fold,a:1-ease(u(fold,.44,1))
   });
  }
 }
 const rise=smoother(u(t,.27,.87));
 currentPhoto(ctx,key,{a:ease(u(t,.29,.56)),y:65*(1-rise)-8*react,s:.83+.17*rise});
 if(t<.89)goldDust(ctx,360,655,u(t,.22,.86),key);
 accent(ctx,key,t);
}

function accent(ctx,key,t){
 if(t<=.15||t>=1)return;
 const p=u(t,.15,1);
 ctx.save();
 ctx.globalAlpha=pulse(p);
 if(key==='ease'){
  ctx.lineWidth=2.8;ctx.strokeStyle='#fffaed';
  for(let i=0;i<3;i++){
   const x=568+i*21,y=620-p*55;
   ctx.beginPath();ctx.moveTo(x,y);
   ctx.bezierCurveTo(x-28,y-28,x+31,y-33,x+6,y-83);
   ctx.stroke();
  }
 }else if(key==='courage'){
  const beam=ctx.createLinearGradient(115,532,415,459);
  beam.addColorStop(0,'#fff6c7');beam.addColorStop(1,'#fff7c900');
  ctx.fillStyle=beam;
  ctx.translate(115,530);ctx.rotate(-.64+.81*p);
  ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(302,-59);ctx.lineTo(302,38);ctx.fill();
 }else{
  for(let i=0;i<9;i++){
   const side=i%2?1:-1;
   const x=360+side*(176+97*Math.sin(i*2.17+p)*.64+46);
   const y=800-i*34-48*p;
   const r=(key==='shine'?12:6)*(1+.66*Math.sin(i+13*p));
   ctx.fillStyle=i%3?'#fff6d7':'#f2d28d';
   ctx.beginPath();ctx.moveTo(x-r,y);
   ctx.quadraticCurveTo(x,y,x,y-r*1.4);ctx.quadraticCurveTo(x,y,x+r,y);
   ctx.quadraticCurveTo(x,y,x,y+r*1.4);ctx.quadraticCurveTo(x,y,x-r,y);ctx.fill();
  }
 }
 ctx.restore();
}

// The new sheet appears underneath the turning edge. Keep the previous
// canvas intact until the wipe has travelled across the full viewport.
function turningEdge(ctx,to,t,backward){
 const f=ease(t),wave=pulse(t);
 const direction=backward?-1:1;
 const style=STORY.scenes[to].motion;
 const path=new Path2D();
 if(['orbit','spin','meet'].includes(style)){
  const radius=825*f;
  for(let i=0;i<=144;i++){
   const a=i*Math.PI/72;
   const r=radius*(1+.088*wave*Math.sin(8*a+6*t));
   const x=360+Math.cos(a)*r,y=640+Math.sin(a)*r;
   if(i===0)path.moveTo(x,y);else path.lineTo(x,y);
  }
  path.closePath();
 }else if(['wave','cloud','grow'].includes(style)){
  const y=1340-1400*f;
  path.moveTo(-200,1460);
  for(let i=-10;i<=82;i++){
   path.lineTo(i*10,y+wave*(56*Math.sin(i*.104+5*t)+22*Math.cos(i*.16-6*t)));
  }
  path.lineTo(920,1460);path.closePath();
 }else{
  const edge=360+direction*(455-910*f);
  const right=360+direction*600;
  path.moveTo(right,-120);path.lineTo(edge-145*direction*wave,-120);
  path.bezierCurveTo(edge+direction*180*wave,352,edge-direction*232*wave,752,edge+133*direction*wave,1400);
  path.lineTo(right,1400);path.closePath();
 }
 const next=CIN.slots[1-CIN.current];
 ctx.save();
 ctx.clip(path);
 const zoom=1+.052*(1-f);
 ctx.translate(360,640);ctx.scale(zoom,zoom);ctx.drawImage(next,-360,-640);
 ctx.restore();
 ctx.save();
 ctx.globalAlpha=wave;
 ctx.lineJoin='round';
 for(const [width,color] of [[41,'#78432422'],[24,'#f7deaf77'],[10,'#fff3ce'],[5,'#bf8b44'],[2,'#fffbe4']]){
  ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke(path);
 }
 ctx.setLineDash([1,9]);ctx.lineCap='round';ctx.lineWidth=4;ctx.strokeStyle='#fff3d1';ctx.stroke(path);
 ctx.restore();
}

function flyToken(ctx,from,to,t,backward){
 ctx.clearRect(0,0,720,1280);
 if(reduced()){
  ctx.globalAlpha=ease(t);
  ctx.drawImage(CIN.slots[1-CIN.current],0,0);ctx.globalAlpha=1;return;
 }
 turningEdge(ctx,to,t,backward);
 const source=CIN.assets[from][carriers[from]],dest=CIN.assets[to][carriers[to]];
 if(!source||!dest)return;
 const center=part=>[part.box[0]+part.box[2]/2,part.box[1]+part.box[3]/2];
 const a=center(source),b=center(dest);
 function pos(q){
  const f=ease(q),arc=pulse(q);
  return [interp(a[0],b[0],f)+(360-(a[0]+b[0])/2)*arc+48*Math.sin(q*2*Math.PI),
          interp(a[1],b[1],f)-arc*151];
 }
 ctx.save();
 for(let i=0;i<27;i++){
  const [x,y]=pos(Math.max(0,t-i*.009));
  ctx.globalAlpha=(1-i/27)*pulse(t);
  ctx.fillStyle=i%2?'#fffad8':'#e6b956';
  ctx.beginPath();ctx.arc(x+13*Math.sin(4*i+t*8),y+8*Math.cos(i*7),2+i%4,0,Math.PI*2);ctx.fill();
 }
 const [x,y]=pos(t);
 for(const [obj,alpha] of [[source,1-ease(u(t,.37,.57))],[dest,ease(u(t,.43,.63))]]){
  const [, ,w,h]=obj.box;
  const scale=interp(1,184/Math.max(w,h),pulse(t));
  ctx.save();ctx.translate(x,y);ctx.rotate((backward?-1:1)*.82*Math.sin(t*2*Math.PI));
  ctx.globalAlpha=alpha*ease(u(t,0,.12))*(1-ease(u(t,.78,1)));
  ctx.scale(scale,scale);ctx.drawImage(obj.img,-w/2,-h/2,w,h);ctx.restore();
 }
 ctx.restore();
}

function changeSheet(delta){
 if(!story?.cinema||story.finished||story.phase==='handoff'||story.phase==='collection')return;
 const next=story.index+delta;
 if(next<0)return;
 story.waiting=false;
 story.paused=false;
 if(next>=story.order.length){
  if(theme==='keepsake'){
   story.phase='collection';story.elapsed=0;story.lastStamp=null;
  }else story.finished=true;
  return;
 }
 story.phase='handoff';
 story.destination=next;
 story.elapsed=0;
 story.lastStamp=null;
 const nextCanvas=CIN.slots[1-CIN.current];
 renderPage(nextCanvas,story.order[next],reduced()?1:0);
 const layer=$('flight-layer');
 layer.getContext('2d').clearRect(0,0,720,1280);
 layer.style.visibility='visible';
}

function cinTick(now){
 if(!story?.cinema||story.finished||story.waiting||story.paused)return;
 if(document.hidden){story.lastStamp=null;return}
 const start=performance.now();
 const raw=story.lastStamp===null?0:Math.max(0,now-story.lastStamp);
 story.lastStamp=now;
 story.elapsed+=Math.min(120,raw);
 if(raw>0)CIN.metrics.raf.push(raw);
 CIN.metrics.frames++;
 const elapsed=story.elapsed;
 if(story.phase==='handoff'){
  const t=u(elapsed,0,reduced()?340:1130);
  CIN.metrics.transitionFrames++;
  const next=story.destination;
  flyToken($('flight-layer').getContext('2d'),theme,story.order[next],t,next<story.index);
  if(t===1){CIN.current=1-CIN.current;enterCin(next)}
 }else if(story.phase==='collection'){
  const progress=reduced()?1:u(elapsed,0,1520);
  if(!story.collected)renderPage(CIN.slots[CIN.current],theme,1,0,'',0,progress);
  story.collected=progress===1;
  if(elapsed>=(reduced()?1800:3250)){
   story.finished=true;story.phase='done';signalFilm('finish');
  }
 }else{
  const scene=STORY.scenes[theme];
  const duration=reduced()?0:scene.duration*CIN_SPEED;
  const t=duration?u(elapsed,0,duration):1;
  if(story.lastDraw<duration){
   renderPage(CIN.slots[CIN.current],theme,t);
   story.lastDraw=elapsed;
  }
  if(story.manual&&t===1)story.waiting=true;
  else if(elapsed>=3950)changeSheet(1);
 }
 CIN.metrics.cpu.push(performance.now()-start);
}

function navigateFilm(delta){
 if(!story?.cinema||story.finished||story.phase==='collection')return;
 const sleeping=story.paused||story.waiting;
 if(delta===0){
  if(story.manual)changeSheet(1);
  else story.paused=!story.paused;
 }else changeSheet(delta);
 if(embedded&&story.paused)cancelAnimationFrame(CIN.request);
 if(sleeping&&!story.waiting&&!story.paused){
  story.lastStamp=null;
  if(embedded)CIN.request=requestAnimationFrame(tick);
 }
}
let filmTouch;
document.addEventListener('pointerdown',e=>{
 if(story?.cinema&&e.isPrimary)filmTouch={x:e.clientX,y:e.clientY,id:e.pointerId};
});
document.addEventListener('pointercancel',()=>filmTouch=null);
document.addEventListener('pointerup',e=>{
 if(!filmTouch||filmTouch.id!==e.pointerId)return;
 const dx=e.clientX-filmTouch.x,dy=e.clientY-filmTouch.y;
 filmTouch=null;
 if(Math.abs(dx)>38&&Math.abs(dx)>Math.abs(dy))navigateFilm(dx<0?1:-1);
 else if(Math.hypot(dx,dy)<12)navigateFilm(0);
});
document.addEventListener('keydown',e=>{
 if(!story?.cinema||e.repeat)return;
 const delta={ArrowLeft:-1,ArrowRight:1,' ':0,Enter:0}[e.key];
 if(delta!==undefined){e.preventDefault();navigateFilm(delta)}
});
