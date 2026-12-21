/* TS21: substitute supplied transparent PNG artwork in the existing gesture overlays.
   The original drag, throw, collision and INF engines remain authoritative. */
(()=>{'use strict';
 const artwork={reel:'Assets/scope-icons/reel.png',cassette:'Assets/scope-icons/cassette.png'};
 const apply=()=>{for(const [name,src] of Object.entries(artwork)){
  const icon=document.querySelector('.scope-gesture-icon.'+name);if(!icon)return;
  const img=document.createElement('img');img.className='ts21-scope-art';img.src=src;
  img.alt='';img.draggable=false;img.setAttribute('aria-hidden','true');
  icon.replaceChildren(img);
 }};
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',apply,{once:true});else apply();
})();
