window.revealRoom=()=>{
 const picture=document.getElementById('arrival');
 requestAnimationFrame(()=>requestAnimationFrame(()=>{
  picture.classList.add('ready');
  setTimeout(()=>picture.remove(),340);
 }));
};
const probe=document.createElement('canvas');const gl=probe.getContext('webgl2');
if(gl&&!new URLSearchParams(location.search).has('compat')){gl.getExtension('WEBGL_lose_context')?.loseContext();import('./desk.js').catch(err=>{console.warn('Using compatibility view',String(err));import('./fallback.js')})}
else import('./fallback.js');
