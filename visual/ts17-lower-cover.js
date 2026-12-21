/* TS17 — Lower-cover hardware controls. Existing DSP controls remain authoritative. */
(function(){
'use strict';
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
function mount(){
 const auto=$('.upper>.automatronPanel'),tape=$('.upper>.toneRow.tapeProcessing'),mc=$('.upper>.machineCharacterPanel'),scrub=$('.upper>.scrubPanel');
 if(!auto||!tape||!mc||!scrub)return;
 const build=$('.build');if(build)build.textContent='DM-P06R-PC04-TS17 · LOWER COVER UAT';
 const mix=$('.autoDetailMix',auto),fx=$('.autoDetailFx',auto);
 const mixUnit=$('.mixUnit',auto),fxUnit=$('.fxUnit',auto);
 if(mix&&fx&&mixUnit&&fxUnit){
  mix.querySelector('b').textContent='INCLUDED IN AUTO MIX';
  mix.querySelector('small')?.remove();
  const matrix=$('.inlineAutoMatrix',mix);
  matrix?.querySelectorAll('strong').forEach(el=>{el.textContent='';el.setAttribute('aria-hidden','true')});
  const mon=$('.autoSendMonitor',mix);if(mon){mon.classList.add('ts17Monitor');const h=document.createElement('div');h.className='ts17MonitorHeading';h.textContent='CURRENT AUTOMATIC SENDS';mon.before(h)}
  function wrap(unit,detail,cls){const frame=document.createElement('div');frame.className='ts17AutoFrame '+cls;unit.before(frame);frame.append(unit,detail)}
  wrap(mixUnit,mix,'ts17MixFrame');wrap(fxUnit,fx,'ts17FxFrame');
  $('.automatronDetail',auto)?.remove();
  for(const [unit,kind] of [[mixUnit,'MIX'],[fxUnit,'FX']]){
   const status=$('.autoStatus',unit);if(status){const row=document.createElement('div');row.className='ts17StatusRow';row.innerHTML='<span>STATUS</span>';const screen=document.createElement('span');screen.className='ts17StatusScreen';status.before(row);row.append(screen);screen.append(status)}
  }
  // Single-stroke paint gesture: each new cell receives the same target state as the first cell.
  let painting=null;const suppressClicks=new WeakSet();
  const all=$$('.inlineAutoMatrix input[data-mix-elig],.inlineFxEligibility input[data-fx-elig]',auto);
  const set=(input,on)=>{if(input.disabled||input.checked===on)return;input.checked=on;input.dispatchEvent(new Event('change',{bubbles:true}))};
  const findInput=el=>el?.closest?.('.radialEligibility')?.querySelector('input');
  for(const input of all){
   input.addEventListener('pointerdown',e=>{if(e.button!==0)return;painting={target:!input.checked,visited:new Set()};painting.visited.add(input);suppressClicks.add(input);set(input,painting.target);e.preventDefault()});
   input.addEventListener('click',e=>{if(suppressClicks.has(input)){e.preventDefault();e.stopImmediatePropagation();suppressClicks.delete(input)}});
  }
  // Use hit testing on the document so dragging across sibling LEDs remains possible.
  document.addEventListener('pointermove',e=>{if(!painting)return;const hit=document.elementFromPoint(e.clientX,e.clientY);const input=findInput(hit);if(input&&all.includes(input)&&!painting.visited.has(input)){painting.visited.add(input);set(input,painting.target)}});
  document.addEventListener('pointerup',()=>{painting=null});document.addEventListener('pointercancel',()=>{painting=null});
  function updateAux(){
   $$('.inlineAutoMatrix input[data-mix-elig]',auto).forEach(input=>{
    const key=input.dataset.mixElig;if(key!=='osc'&&key!=='modo')return;
    const i=Number(input.dataset.mixTrack),knob=$(`.track[data-track="${i}"] .auxKnob[data-control="${key}"]`);
    const v=Number(knob?.dataset.value??knob?.getAttribute('aria-valuenow')??0);
    const disabled=v<=0;input.closest('label')?.classList.toggle('ts17NoSend',disabled);
    input.closest('label')?.setAttribute('title',disabled?'AUX send at zero — automation will not send audio':'Click or drag to include/exclude');
   });
  }
  updateAux();const auxObserver=new MutationObserver(updateAux);
  $$('.track .auxKnob').forEach(knob=>auxObserver.observe(knob,{attributes:true,attributeFilter:['data-value','aria-valuenow']}));
 }
 // INTERNAL BOUNCE is installed on window load by the existing protected controller.
 function moveBounce(){const bounce=$('#brInternalBounce');if(!bounce||!auto)return;auto.appendChild(bounce);bounce.classList.add('ts17Bounce');}
 moveBounce();window.addEventListener('load',moveBounce,{once:true});
 const character=$('.character',tape);
 const splice=$('#ts16SpliceSettings');if(splice&&character)character.appendChild(splice);
 // Make the previously shared AGE DSP switch independently operable.
 const age=$('.machineCharacterControls>.knobControl:first-child',mc);
 if(age&&!$('#ts17AgeToggle')){
  const b=document.createElement('button');b.type='button';b.id='ts17AgeToggle';b.className='machineCharacterToggle';b.textContent='ON';age.prepend(b);
  const key='sf-4track-rc144-state';
  function read(){try{return JSON.parse(localStorage.getItem(key)||'{}')}catch{return {}}}
  function sync(){const s=read(),on=s.machineCharacter?.ageOn!==false;b.textContent=on?'ON':'OFF';b.classList.toggle('active',on)}
  b.addEventListener('click',()=>{const s=read();if(!s.machineCharacter)s.machineCharacter={};s.machineCharacter.ageOn=s.machineCharacter.ageOn===false;localStorage.setItem(key,JSON.stringify(s));
   // Live state is owned inside the recorder controller. The exposed setter below changes only the AGE enable flag.
   window.SoundFactoryMachineAge?.(s.machineCharacter.ageOn);sync()});
  sync();
 }
 // Lid double-click gestures: only bare backgrounds, never interactive controls.
 const cover=$('#lowerControlCover'),toggle=$('.cover-toggle');
 if(cover&&toggle){
  cover.addEventListener('dblclick',e=>{if(e.target.closest('button,input,select,textarea,a,[role="button"]'))return;toggle.click();e.preventDefault()});
  for(const panel of [auto,tape,mc,scrub])panel.addEventListener('dblclick',e=>{
   if(!cover.classList.contains('open'))return;
   if(e.target.closest('button,input,select,textarea,a,label,.knob,.radialEligibility,[role="button"]'))return;
   toggle.click();e.preventDefault();
  });
 }
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
})();
