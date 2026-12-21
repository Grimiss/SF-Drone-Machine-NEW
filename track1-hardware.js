/* RC180bw Track 1 hardware presentation prototype.
   Decorative only: existing controls, handlers, IDs, state and audio are authoritative. */
(()=>{
 const track=document.querySelector('.fourTrackView .track[data-track="0"]');
 if(!track||track.classList.contains('hardware-prototype'))return;
 track.classList.add('hardware-prototype');
 const bay=track.querySelector('.rc180zControlBay');
 if(bay){const trim=document.createElement('div');trim.className='hardware-panel-surround';trim.setAttribute('aria-hidden','true');bay.prepend(trim)}
 const level=track.querySelector('input.level');
 if(level){const mount=document.createElement('div');mount.className='hardware-level-mount';mount.setAttribute('aria-hidden','true');level.parentElement.append(mount);
 const slot=document.createElement('div');slot.className='hardware-level-slot';mount.append(slot);
 const cap=document.createElement('div');cap.className='hardware-level-cap';cap.innerHTML='<span class="hardware-level-stripe"></span>';mount.append(cap);
 const syncLevel=()=>{const min=Number(level.min)||0,max=Number(level.max)||100,v=Number(level.value);cap.style.top=`${Math.max(0,Math.min(1,(max-v)/(max-min)))*78+6}px`};
 level.addEventListener('input',syncLevel);level.addEventListener('change',syncLevel);level.addEventListener('dblclick',()=>queueMicrotask(syncLevel));
 track.hardwareLevelSync=syncLevel;syncLevel();
 }
 const pan=track.querySelector('input.pan');
 if(pan){const holder=pan.parentElement;holder.classList.add('hardware-pan-holder');
 const trackFace=document.createElement('div');trackFace.className='hardware-pan-track';trackFace.setAttribute('aria-hidden','true');
 trackFace.innerHTML='<span class="hardware-pan-mid"></span><span class="hardware-pan-cap"></span>';
 holder.append(trackFace);const cap=trackFace.querySelector('.hardware-pan-cap');
 const syncPan=()=>{const min=Number(pan.min)||-100,max=Number(pan.max)||100;cap.style.left=`${Math.max(0,Math.min(1,(Number(pan.value)-min)/(max-min)))*100}%`};
 pan.addEventListener('input',syncPan);pan.addEventListener('change',syncPan);pan.addEventListener('dblclick',()=>queueMicrotask(syncPan));track.hardwarePanSync=syncPan;
 }
 track.querySelectorAll('.auxKnobRow .knob').forEach(knob=>{
   const face=document.createElement('span');face.className='hardware-knob-face';face.setAttribute('aria-hidden','true');
   face.innerHTML='<svg viewBox="0 0 48 48" focusable="false" aria-hidden="true"><defs><linearGradient id="hardwareKnobMetal" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#697273"/><stop offset="0.4" stop-color="#333b3c"/><stop offset="1" stop-color="#111719"/></linearGradient></defs><circle cx="24" cy="24" r="22" fill="#090e0f" stroke="#4d5758" stroke-width="1.5"/><circle cx="24" cy="23" r="18.5" fill="url(#hardwareKnobMetal)" stroke="#0c1112" stroke-width="1.2"/><circle cx="24" cy="23" r="14.5" fill="#202829" stroke="#687173" stroke-width="0.6"/><path d="M24 8 L24 18" stroke="#edf1e9" stroke-width="2.2" stroke-linecap="round" class="hardware-knob-pointer"/></svg>';
   knob.append(face);
 });
 // Authoritative switch classes are owned by the existing syncTrack() routine.
 // Keep the physical faces purely presentational and never intercept pointers.
 const sync=()=>{if(!track.isConnected)return;track.hardwareLevelSync?.();track.hardwarePanSync?.()};
 sync();window.setInterval(sync,100); // tracks programmatic changes by automation and session restore
})();
