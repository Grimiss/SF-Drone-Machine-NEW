/* TS16 — move existing bound controls only; do not clone nodes or handlers. */
(function(){
 'use strict';
 function mount(){
  const nav=document.querySelector('.machine nav')||document.querySelector('nav');
  const save=document.getElementById('saveUserPreferences');
  const gate=document.querySelector('.expNoiseGateControl');
  const machine=document.querySelector('.machineCharacterPanel');
  const tape=document.querySelector('.toneRow.tapeProcessing');
  const splice=document.querySelector('.expSpliceSection');
  if(!nav||!save||!gate||!machine||!tape||!splice)return;
  save.textContent='SAVE PREFERENCES';
  save.classList.add('ts16SidebarSave');
  const session=Array.from(nav.querySelectorAll('button')).find(b=>b.textContent.trim()==='SESSION');
  nav.insertBefore(save,session||null);
  gate.classList.add('ts16NoiseGate');
  gate.querySelector('b')?.remove();
  machine.appendChild(gate);
  document.querySelector('.expUserPrefs')?.remove();
  const launch=document.createElement('button');launch.type='button';launch.id='ts16SpliceSettings';launch.className='ts16SpliceLaunch';launch.textContent='SPLICE SETTINGS';
  tape.appendChild(launch);
  const modal=document.createElement('div');modal.id='ts16SpliceModal';modal.className='ts16SpliceModal hidden';modal.setAttribute('role','dialog');modal.setAttribute('aria-modal','true');modal.setAttribute('aria-label','Splice Settings');
  const dialog=document.createElement('div');dialog.className='ts16SpliceDialog';
  const close=document.createElement('button');close.type='button';close.className='ts16SpliceClose';close.textContent='CLOSE';
  dialog.append(close,splice);modal.appendChild(dialog);document.body.appendChild(modal);
  function hide(){modal.classList.add('hidden')}
  launch.addEventListener('click',()=>modal.classList.remove('hidden'));
  close.addEventListener('click',hide);
  modal.addEventListener('click',e=>{if(e.target===modal)hide()});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!modal.classList.contains('hidden'))hide()});
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
})();
