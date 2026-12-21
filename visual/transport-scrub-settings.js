/* TS02 — Relocate the existing authoritative control nodes. No state copies. */
(()=>{
 'use strict';
 const $=s=>document.querySelector(s);
 const transport=$('#transportMetroDialog');
 const recording=$('#expansionSurface .expRecordingMode');
 const scrub=$('#expansionSurface .expScrubPerf');
 const scrubPanel=$('.upper>.scrubPanel');
 if(!transport||!recording||!scrub||!scrubPanel) return;
 const buildLabel=$('.build');
 if(buildLabel)buildLabel.textContent='DM-P06R-PC04-TS02 · TRANSPORT + SCRUB SETTINGS UAT';
 // Transfer the real controls, not clones: preserve all registered handlers and IDs.
 recording.classList.remove('expRecordingMode');
 recording.classList.add('transportRecordControls');
 const recHead=recording.querySelector('.expSectionHead');
 if(recHead)recHead.remove();
 const recordGroup=document.createElement('section');
 recordGroup.className='transportRecordGroup';
 recordGroup.innerHTML='<h3>RECORDING MODE</h3>';
 recordGroup.appendChild(recording);
 transport.querySelector('.transportMetroBody').appendChild(recordGroup);
 transport.querySelector('#transportMetroTitle').textContent='TRANSPORT SETTINGS';
 const trigger=$('#transportSettings');
 if(trigger)trigger.title='Metronome, count-in and recording settings';
 // A second independent settings dialog for the original scrub-performance controls.
 const overlay=document.createElement('div');
 overlay.id='scrubSettingsDialog';
 overlay.className='transportMetroDialog scrubSettingsDialog hidden';
 overlay.innerHTML='<div class="transportMetroBackdrop"></div><section class="transportMetroWindow" role="dialog" aria-modal="true" aria-labelledby="scrubSettingsTitle" tabindex="-1"><div class="transportMetroHeader"><h2 id="scrubSettingsTitle">SCRUB PERFORMANCE SETTINGS</h2><button type="button" class="transportMetroClose" aria-label="Close scrub settings">×</button></div><div class="scrubSettingsBody"></div></section>';
 scrub.classList.remove('expScrubPerf');
 scrub.classList.add('scrubSettingsControls');
 const scrubHead=scrub.querySelector('.expSectionHead');
 if(scrubHead)scrubHead.remove();
 overlay.querySelector('.scrubSettingsBody').appendChild(scrub);
 document.body.appendChild(overlay);
 const button=document.createElement('button');
 button.id='scrubSettingsButton';button.type='button';button.textContent='SETTINGS';
 button.className='toggle scrubSettingsButton';
 button.setAttribute('aria-haspopup','dialog');
 button.setAttribute('aria-controls','scrubSettingsDialog');
 button.setAttribute('aria-expanded','false');
 const sens=$('.upper>.scrubPanel .knob[data-label="SCRUB SENS"]');
 if(sens){const holder=sens.closest('.knobControl');holder.insertAdjacentElement('afterend',button);}
 else scrubPanel.querySelector('.scrubControls')?.appendChild(button);
 const moveBounce=()=>{
  const bounce=$('#brInternalBounce');
  if(bounce){bounce.classList.add('scrubBounceBelow');scrubPanel.appendChild(bounce);}
 };
 moveBounce();
 // Internal Bounce is installed by the protected controller on window load.
 window.addEventListener('load',moveBounce,{once:true});
 const dialog=overlay.querySelector('.transportMetroWindow');
 const close=()=>{
  if(overlay.classList.contains('hidden'))return;
  overlay.classList.add('hidden');button.setAttribute('aria-expanded','false');button.focus();
 };
 const open=()=>{
  overlay.classList.remove('hidden');button.setAttribute('aria-expanded','true');dialog.focus();
 };
 button.addEventListener('click',()=>overlay.classList.contains('hidden')?open():close());
 overlay.querySelector('.transportMetroClose').addEventListener('click',close);
 overlay.querySelector('.transportMetroBackdrop').addEventListener('click',close);
 document.addEventListener('keydown',event=>{
  if(overlay.classList.contains('hidden'))return;
  if(event.key==='Escape'){event.preventDefault();close();return;}
  if(event.key==='Tab'){
   const focusable=[...dialog.querySelectorAll('button:not(:disabled),input:not(:disabled)')];
   if(!focusable.length)return;
   if(event.shiftKey&&(document.activeElement===focusable[0]||document.activeElement===dialog)){
    event.preventDefault();focusable.at(-1).focus();
   }else if(!event.shiftKey&&document.activeElement===focusable.at(-1)){
    event.preventDefault();focusable[0].focus();
   }
  }
 });
})();
