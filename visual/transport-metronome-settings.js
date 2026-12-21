/* Transport SETTINGS: relocate the existing authoritative metronome/count-in
 * controls, without duplicating state or changing their existing handlers. */
(()=>{
  'use strict';
  const buildLabel=document.querySelector('.build');
  if(buildLabel)buildLabel.textContent='DM-P06R-PC04-TS01 · TRANSPORT SETTINGS UAT';
  const settings=document.getElementById('transportSettings');
  const panel=document.querySelector('#expansionSurface .expMetroSection');
  if(!settings || !panel) return;
  const overlay=document.createElement('div');
  overlay.id='transportMetroDialog';
  overlay.className='transportMetroDialog hidden';
  overlay.setAttribute('role','presentation');
  overlay.innerHTML='<div class="transportMetroBackdrop" data-close="true"></div><section class="transportMetroWindow" role="dialog" aria-modal="true" aria-labelledby="transportMetroTitle" tabindex="-1"><div class="transportMetroHeader"><h2 id="transportMetroTitle">METRONOME / COUNT-IN</h2><button type="button" class="transportMetroClose" aria-label="Close metronome settings">×</button></div><div class="transportMetroBody"></div></section>';
  // Move, don't clone: event listeners, IDs and current state remain authoritative.
  panel.classList.remove('expMetroSection');
  panel.classList.add('transportMetroControls');
  const oldHeading=panel.querySelector('.expSectionHead');
  if(oldHeading)oldHeading.remove();
  overlay.querySelector('.transportMetroBody').appendChild(panel);
  document.body.appendChild(overlay);
  const dialog=overlay.querySelector('.transportMetroWindow');
  let previousFocus=null;
  const close=()=>{
    if(overlay.classList.contains('hidden'))return;
    overlay.classList.add('hidden');
    settings.setAttribute('aria-expanded','false');
    settings.focus();
  };
  const open=()=>{
    previousFocus=document.activeElement;
    overlay.classList.remove('hidden');
    settings.setAttribute('aria-expanded','true');
    dialog.focus();
  };
  settings.title='Metronome and count-in settings';
  settings.setAttribute('aria-haspopup','dialog');
  settings.setAttribute('aria-controls',overlay.id);
  settings.setAttribute('aria-expanded','false');
  settings.addEventListener('click',()=>overlay.classList.contains('hidden')?open():close());
  overlay.querySelector('.transportMetroClose').addEventListener('click',close);
  overlay.querySelector('.transportMetroBackdrop').addEventListener('click',close);
  document.addEventListener('keydown',event=>{
    if(overlay.classList.contains('hidden'))return;
    if(event.key==='Escape'){event.preventDefault();close();return;}
    if(event.key==='Tab'){
      const focusables=[...dialog.querySelectorAll('button:not(:disabled),input:not(:disabled)')];
      if(!focusables.length)return;
      const first=focusables[0],last=focusables[focusables.length-1];
      if(event.shiftKey && (document.activeElement===first || document.activeElement===dialog)){
        event.preventDefault();last.focus();
      }else if(!event.shiftKey && document.activeElement===last){event.preventDefault();first.focus();}
    }
  });
})();
