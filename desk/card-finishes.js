// The original cutouts and backdrop supply the shapes and lettering. These
// finishes are baked once per texture, before playback starts.
const cardFinishes={
 begin:    {tone:'#996333', contrast:1.13, saturation:1.15, dark:'#4a2c25', light:'#ffe1a6'},
 freedom:  {tone:'#4e829e', contrast:1.14, saturation:1.18, dark:'#29495c', light:'#e6faff'},
 ambition: {tone:'#71344f', contrast:1.16, saturation:1.15, dark:'#421e30', light:'#ffe3a1'},
 heal:     {tone:'#54866c', contrast:1.14, saturation:1.19, dark:'#284d40', light:'#e4f4c4'},
 passion:  {tone:'#ad6740', contrast:1.16, saturation:1.21, dark:'#5c3025', light:'#ffda94'},
 courage:  {tone:'#466a91', contrast:1.18, saturation:1.20, dark:'#23364c', light:'#e3f4ff'},
 growth:   {tone:'#6e7b37', contrast:1.14, saturation:1.24, dark:'#3b4a26', light:'#f3edb3'},
 ease:     {tone:'#a16e49', contrast:1.13, saturation:1.20, dark:'#624135', light:'#fff0c9'},
 together: {tone:'#8b6895', contrast:1.14, saturation:1.17, dark:'#49354f', light:'#fbe6ee'},
 shine:    {tone:'#715499', contrast:1.17, saturation:1.25, dark:'#412753', light:'#ffeec6'},
 keepsake: {tone:'#8d7248', contrast:1.14, saturation:1.15, dark:'#503c2e', light:'#f3dbad'}
};
const reliefParts=/^(hero-|detail-|cover-|balloon|bird|cloud|gate|deck|king|queen|knight|rook|crown|veil)/;
const heroMaterials={
 begin:['metal','paper'],freedom:['linen','linen'],ambition:['lacquer','lacquer'],
 heal:['ceramic','wax'],passion:['wood','wood'],courage:['paint','wood'],
 growth:['linen','leaf'],ease:['ceramic','ceramic'],together:['ceramic','metal'],
 shine:['glass','metal'],keepsake:['paper','linen']
};
function surfaceMaterial(key,id){
 if(id==='hero-left'||id==='hero-right')return heroMaterials[key][id==='hero-left'?0:1];
 if(id.startsWith('balloon'))return 'linen';
 if(/^(king|queen|knight|rook|crown)$/.test(id))return 'lacquer';
 return '';
}
async function cardTexture(key,id,url,box){
 const im=await decodeImage(url);
 const finish=embedded&&cardFinishes[key];
 if(!finish&&!(embedded&&id==='base'))return {img:im,box};
 const texture=finish?finishTexture(im,box,id,finish,surfaceMaterial(key,id)):{img:im,box};
 if(embedded&&id==='base')texture.img=await replaceCaption(texture.img,key);
 return texture;
}

// Replace only the ink in the existing plaque, using the original SVG text
// as a mask. The surrounding artwork, including Romance's flowers, is reused.
const plaqueY={romance:437,freedom:440,ambition:456.5};
const plaqueStickers={
 begin:['M-3 -4a5 5 0 1 0-9 0a5 5 0 0 0 9 0ZM-4 -1L9 9l3-3m-6 0 3-3','#b48646'],
 romance:['M0 9C-3 5-13 0-13-5c0-6 8-8 13-1c5-7 13-5 13 1c0 5-10 10-13 14Z','#c08198'],
 freedom:['M0-11C-10-11-12-1-4 5h8c8-6 6-16-4-16ZM-3 6l1 5h4l1-5M0-10C-4-6-4 0-2 4M0-10C4-6 4 0 2 4','#78a2b5'],
 ambition:['M-12-7l6 5l6-8l6 8l6-5l-3 14H-9Z M-9 10H9','#9d6576'],
 heal:['M-12 8Q0-10 12-8Q13 7-5 8ZM-10 11L7-4','#7f9a76'],
 passion:['M-7 8v-14l16-4V4M-7 4c-9-2-9 8-3 7c3-1 3-2 3-3ZM9 0c-8-1-9 8-3 7c2-1 3-2 3-3Z','#b86c4b'],
 courage:['M-8 9L-4-3H4L8 9ZM-6-4h12l-6-6ZM-11-5l-4-2m26 2 4-2','#7797ae'],
 growth:['M0 7V-2Q-10 0-11-9Q-3-10 0-3Q3-12 11-10Q10-1 0-2ZM-7 7H7l-2 5H-5Z','#8a9a57'],
 ease:['M-12-1h19v6q0 5-7 5h-5q-7 0-7-5ZM7 1h3q6 0 3 5h-6M-15 12H11M-4-4q-4-4 0-7M2-4q4-4 0-7','#bc885c'],
 together:['M-13 1q5-6 13-2q8-4 13 2v9Q6 6 0 10q-6-4-13 0ZM0-1v11','#a282af'],
 shine:['M0-12L3-3l9 3l-9 3l-3 9l-3-9l-9-3l9-3Z M10-9h6m-3-3v6','#ac8bbe'],
 keepsake:['M-12-8h24V9h-24Z M-8-4H8v8H-8ZM-8 7h8','#a89065']
};
async function replaceCaption(source,key){
 const cy=plaqueY[key]??449;
 const left=288,top=Math.floor(cy)-20,width=144,height=39;
 const mask=document.createElement('canvas');mask.width=width;mask.height=height;
 const m=mask.getContext('2d',{willReadFrequently:true});
 const titles=[...ART[key].matchAll(/<text[^>]*>(Begin|Romance|Freedom|Ambition|Heal|Passion|Courage|Growth|Ease|Together|Shine|Keep|启程|浪漫|自由|野心|治愈|热爱|勇气|成长|松弛|陪伴|闪耀|珍藏)<\/text>/g)]
  .slice(0,2).map(match=>match[0]).join('');
 const transform=key==='romance'?'translate(0 740)':'translate(720 '+(cy*2)+')';
 const svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+width+'" height="'+height+'" viewBox="'+left*2+' '+top*2+' '+width*2+' '+height*2+'"><g transform="'+transform+'">'+titles+'</g></svg>';
 const url=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml'}));
 try{m.drawImage(await decodeImage(url),0,0)}finally{URL.revokeObjectURL(url)}
 const alpha=m.getImageData(0,0,width,height).data;
 const canvas=document.createElement('canvas');canvas.width=720;canvas.height=1280;
 const ctx=canvas.getContext('2d',{willReadFrequently:true});
 ctx.drawImage(source,0,0,720,1280);
 const patch=ctx.getImageData(left,top,width,height),pixels=patch.data;
 const paper=ctx.getImageData(294,Math.round(cy)+2,1,1).data;
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const row=top+y-cy;
  let ink=key!=='romance'&&Math.abs(left+x-360)<=14&&row>=7&&row<=14;
  for(let dy=-3;dy<=3&&!ink;dy++)for(let dx=-3;dx<=3&&!ink;dx++){
   const a=x+dx,b=y+dy;
   ink=a>=0&&a<width&&b>=0&&b<height&&alpha[(b*width+a)*4+3]>4;
  }
  if(ink){
   const i=(y*width+x)*4;
   for(let channel=0;channel<3;channel++)pixels[i+channel]=paper[channel];
  }
 }
 ctx.putImageData(patch,left,top);
 const [shape,color]=plaqueStickers[key];
 ctx.translate(360,cy+1);
 const path=new Path2D(shape);
 ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle='#fff6e0';ctx.lineWidth=4.4;
 ctx.stroke(path);ctx.fillStyle=color+'75';ctx.fill(path);
 ctx.strokeStyle=color;ctx.lineWidth=1.55;ctx.stroke(path);
 return canvas;
}
function finishTexture(im,box,id,finish,material){
 const [x,y,w,h]=box;
 const shadow=reliefParts.test(id);
 const pad=shadow?13:0;
 const art=document.createElement('canvas');
 art.width=im.naturalWidth;art.height=im.naturalHeight;
 const ink=art.getContext('2d',{willReadFrequently:id==='base'||!!material});
 ink.filter='contrast('+finish.contrast+') saturate('+finish.saturation+')';
 ink.drawImage(im,0,0);
 if(id==='base'){
  ink.filter='none';
  const pixels=ink.getImageData(0,0,art.width,art.height);
  const data=pixels.data;
  let grain=19381;
  for(let py=0,i=0;py<art.height;py++){
   const vertical=(py/art.height-.5)*2;
   const fiber=Math.sin(py*.72)*.38;
   for(let px=0;px<art.width;px++,i+=4){
    grain=(Math.imul(grain,1664525)+1013904223)>>>0;
    const horizontal=(px/art.width-.5)*2;
    const edge=(horizontal*horizontal+vertical*vertical)*1.65;
    const value=(grain>>>28)*.21-1.57+fiber-edge;
    for(let c=0;c<3;c++)data[i+c]+=value;
   }
  }
  ink.putImageData(pixels,0,0);
 }
 if(material)shadeSurface(ink,art.width,art.height,material);
 if(!shadow)return {img:art,box};

 // Keep the original pivot by extending the texture equally on each side.
 const scale=art.width/w;
 const out=document.createElement('canvas');
 out.width=Math.ceil((w+pad*2)*scale);
 out.height=Math.ceil((h+pad*2)*scale);
 const ctx=out.getContext('2d');
 const left=pad*out.width/(w+pad*2),top=pad*out.height/(h+pad*2);
 const dw=out.width-2*left,dh=out.height-2*top;
 ctx.shadowColor=finish.dark+'50';
 ctx.shadowBlur=5*scale;ctx.shadowOffsetY=3.5*scale;
 ctx.drawImage(art,left,top,dw,dh);
 ctx.shadowColor='transparent';
 ctx.globalCompositeOperation='source-atop';
 const light=ctx.createLinearGradient(left,top,left+dw*.8,top+dh);
 light.addColorStop(0,finish.light+'33');
 light.addColorStop(.47,finish.light+'00');
 light.addColorStop(1,finish.dark+'2c');
 ctx.fillStyle=light;ctx.fillRect(left,top,dw,dh);
 return {img:out,box:[x-pad,y-pad,w+2*pad,h+2*pad]};
}

function shadeSurface(ctx,w,h,material){
 const pixels=ctx.getImageData(0,0,w,h),d=pixels.data;
 const source=new Uint8ClampedArray(d),stride=w*4;
 const polished=['metal','lacquer','ceramic','glass'].includes(material);
 const luminance=i=>source[i]*.213+source[i+1]*.715+source[i+2]*.072;
 for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
  const i=y*stride+4*x;
  if(source[i+3]<20)continue;
  const light=luminance(i);
  const topLeft=i-stride-4,bottomRight=i+stride+4;
  const relief=(source[bottomRight+3]-source[topLeft+3])/255*8;
  const edge=Math.max(-6,Math.min(6,(luminance(topLeft)-luminance(bottomRight))*.095));
  const nx=x/w,ny=y/h;
  let texture=0;
  switch(material){
   case 'wood': texture=Math.sin(x*.31+Math.sin(y*.068)*1.3)*1.35+Math.sin(x*.072)*1.45;break;
   case 'linen': texture=Math.sin(x*1.3)*.95+Math.sin(y*1.4)*.95;break;
   case 'paper': texture=Math.sin(y*.84)*.7;break;
   case 'leaf': texture=Math.sin(x*.37+y*.23)*.9;break;
   case 'wax': texture=Math.sin(y*.36+Math.sin(x*.22))*.7;break;
   case 'paint': texture=Math.sin(x*.65)*.55+Math.sin(y*.7)*.55;break;
  }
  const band=nx+ny*.32-(material==='glass'?.48:.58);
  const gloss=polished?Math.exp(-band*band/(material==='ceramic'?.016:.004))*8:0;
  const warmth=(light-130)*.035;
  for(let channel=0;channel<3;channel++){
   d[i+channel]=source[i+channel]+relief+edge+texture+gloss+warmth;
  }
 }
 ctx.putImageData(pixels,0,0);
}

function drawFinish(ctx,key,t){
 const finish=cardFinishes[key];
 if(!finish)return;
 const progress=smoother(u(t,.14,.94));
 ctx.save();
 const arc=(x,y,rx,ry,start,end)=>{
  ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,start,end);ctx.stroke();
 };
 const stroke=(color,width)=>{
  ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineCap='round';ctx.lineJoin='round';
 };
 const beam=(x,y,dx,dy,spread)=>{
  const gradient=ctx.createLinearGradient(x,y,x+dx,y+dy);
  gradient.addColorStop(0,finish.light+'99');
  gradient.addColorStop(1,finish.light+'00');
  ctx.fillStyle=gradient;ctx.beginPath();ctx.moveTo(x,y-3);ctx.lineTo(x+dx,y+dy-spread);
  ctx.lineTo(x+dx,y+dy+spread);ctx.lineTo(x,y+3);ctx.fill();
 };
 const glint=(x,y,size)=>{
  const glow=ctx.createRadialGradient(x,y,0,x,y,size);
  glow.addColorStop(0,finish.light+'be');glow.addColorStop(1,finish.light+'00');
  ctx.fillStyle=glow;ctx.fillRect(x-size,y-size,2*size,2*size);
  stroke(finish.light+'a8',.9);
  ctx.beginPath();ctx.moveTo(x-size*.68,y);ctx.lineTo(x+size*.68,y);
  ctx.moveTo(x,y-size);ctx.lineTo(x,y+size);ctx.stroke();
 };
 const drift=(x,y,dx,dy,width)=>{
  ctx.beginPath();ctx.moveTo(x,y);
  ctx.bezierCurveTo(x+dx*.2,y+dy*.3-width,x+dx*.7,y+dy*.7+width,x+dx,y+dy);
  ctx.stroke();
 };
 ctx.globalAlpha=progress;
 switch(key){
  case 'begin':
   // Brass key and the pocket-watch glass.
   glint(103,617,13+7*pulse(progress));
   stroke('#fff1c5a0',1.15);arc(199,793,20,20,3.85,5.1);
   break;
  case 'freedom':
   stroke('#f5ffffb3',1.4);
   drift(55,753,126,-26,18);drift(531,465,104,-52,17);
   stroke('#c4e3ef9c',1);drift(561,481,108,-33,13);
   break;
  case 'ambition':
   // Reflection beyond the board, under the moving chess pieces.
   stroke('#ffedb380',1);drift(245,841,262,-8,9);
   glint(356,427,14);glint(577,811,9);
   break;
  case 'heal':
   // Ripples and a warm reflection on the glass.
   for(let i=0;i<3;i++){
    stroke(i%2?'#5f89756f':'#effde1bd',1.1);
    arc(137,785,13+i*8+progress*8,4+i*3,0,Math.PI*2);
   }
   glint(580,611,8);
   break;
  case 'passion':
   // A reflected arc follows the vinyl grooves.
   for(let i=0;i<3;i++){
    stroke('#ffe1af94',1);arc(267,815,20+i*5,20+i*5,3.2,4.85);
   }
   stroke('#f9d4929e',1.15);drift(127,594,30,72,4);
   break;
  case 'courage': {
   const sweep=Math.sin(progress*Math.PI)*72;
   beam(131,549,180,-64-sweep,19);
   stroke('#e5f7ff88',1.35);
   drift(40,829,173,-12,17);drift(493,810,173,19,20);
   break;
  }
  case 'growth':
   // Fine veins on the right-hand leaves and a folded-page highlight.
   stroke('#eaf2be99',1.15);drift(583,657,45,-83,12);drift(606,631,37,-22,10);
   stroke('#fff0b794',1);drift(296,833,123,14,13);
   break;
  case 'ease':
   for(let i=0;i<3;i++){
    const x=563+i*13,y=625-i*6-14*progress;
    const steam=ctx.createLinearGradient(0,y,0,y-83);
    steam.addColorStop(0,'#fff7e6bb');steam.addColorStop(1,'#fff7e600');
    stroke(steam,2.3-i*.4);drift(x,y,Math.sin(i+progress*3)*13,-83,21);
   }
   break;
  case 'together':
   // A satin highlight on the paired ribbons.
   stroke('#ffeeffb4',1.6);drift(306,765,108,10,11);
   glint(573,605,8);
   break;
  case 'shine':
   glint(137,620,24+8*pulse(progress));glint(595,550,16);glint(562,740,10);
   stroke('#fff0c48c',1);arc(547,630,41,66,2,3.7);
   break;
  case 'keepsake':
   // Light across the gilt edges of the two book leaves.
   stroke('#ffe4b180',1);drift(250,836,108,23,8);drift(360,859,112,-23,8);
   glint(160,771,11);
   break;
 }
 ctx.restore();
}
