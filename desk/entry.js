window.revealRoom=()=>{
 const picture=document.getElementById('arrival');
 requestAnimationFrame(()=>requestAnimationFrame(()=>{
  picture.classList.add('ready');
  setTimeout(()=>picture.remove(),340);
 }));
};
// Lite is always the normal entry: no WebGL or model download.
import('./fallback.js?v=8lite');
