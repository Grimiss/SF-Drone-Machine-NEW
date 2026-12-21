/* TS27: view-only cassette artwork and physical gestures; no Tape DSP changes. */
(()=>{'use strict';const m=document.querySelector('#droneMachine');const api=window.DroneTapeRackView;if(!m||!api)return;
const img=document.createElement('img');img.className='ts27BayCassette';img.alt='';img.setAttribute('aria-hidden','true');m.append(img);
const hit=document.createElement('div');hit.className='ts27BayCassetteHit';hit.setAttribute('aria-label','Loaded cassette — double click to close rack');m.append(hit);
const update=()=>{const n=api.index();img.src='visual/ts29-cassette-'+String(n).padStart(2,'0')+'.png';};
const oldRefresh=api.refresh;const oldOpen=api.openRack;
// Update on cassette selection, load and session restoration, without touching authoritative state.
const rack=m.querySelector('.ts23TapeRack');rack?.addEventListener('click',e=>{if(e.target.closest('.ts23Spine'))queueMicrotask(update)});
const close=()=>oldOpen(false);
hit.addEventListener('dblclick',e=>{if(!m.classList.contains('ts23RackOpen'))return;e.preventDefault();e.stopPropagation();close();});
// TS43: lid gestures are owned by TS23 and must not close or eject the rack.
window.addEventListener('focus',update);window.addEventListener('drone-tape-state-sync',update);
const obs=new MutationObserver(update);obs.observe(rack,{attributes:true,subtree:true,attributeFilter:['class']});update();
})();