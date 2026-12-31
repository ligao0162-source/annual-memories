const publicSite='https://ligao0162-source.github.io';
const browserKey='annual-memories:completion:browser';
const recordedKey='annual-memories:completion:recorded';

const endpoint='https://annual-memories-usage.ligao0162.workers.dev/complete';

export async function reportCompletion(){
 if(location.origin!==publicSite||!location.pathname.startsWith('/annual-memories/'))return;
 try{
  if(localStorage.getItem(recordedKey)==='1')return;
  let id=localStorage.getItem(browserKey);
  if(!id){
   id=crypto.randomUUID();
   localStorage.setItem(browserKey,id);
  }
  const response=await fetch(endpoint,{
   method:'POST',body:id,keepalive:true,credentials:'omit',
   headers:{'Content-Type':'text/plain;charset=UTF-8'},
   referrerPolicy:'no-referrer'
  });
  if(response.status===204)localStorage.setItem(recordedKey,'1');
 }catch{
  // Playback and video export remain available if local storage or counting is blocked.
 }
}
