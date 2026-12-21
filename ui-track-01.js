(function(){'use strict';function mount(){
function rack(strip,i){const b=strip.querySelector('.sfInsertLaunch');if(!b)return;const box=document.createElement('div');box.className='uiTrackFX';box.append(b);for(let j=0;j<4;j++){const s=document.createElement('button');s.type='button';s.className='sfInsertSlot';s.dataset.insertTrack=i;s.dataset.slot=j;s.textContent='—';s.title=`Edit track ${i+1}, slot ${j+1}`;box.append(s);}return box;}
for(const strip of document.querySelectorAll('.rc180rControlStrip')){const i=+strip.dataset.track;const box=rack(strip,i);if(!box)continue;strip.classList.add('uiTrackUpper');strip.querySelector('.inputSelect').textContent='SELECT';const indicator=document.createElement('button');indicator.type='button';indicator.className='sfInsertToggle';indicator.dataset.insertTrack=i;indicator.setAttribute('aria-label','Toggle track insert effects');box.firstElementChild.after(indicator);const bay=strip.querySelector('.rc180zControlBay');bay.append(box);
const row=bay.querySelector('.auxKnobRow'), pan=bay.querySelector('input.pan');
const eq=row.querySelector('.trackEqControl');const group=document.createElement('div');group.className='knobControl uiTrackPanControl';group.innerHTML='<div class="knob bipolarKnob" data-control="pan" data-label="PAN" data-value="0" tabindex="0" role="slider" aria-label="Pan" aria-valuemin="-100" aria-valuemax="100"></div>';eq.after(group);
const knob=group.firstElementChild;const update=v=>{pan.value=String(Math.round(v));pan.dispatchEvent(new Event('input',{bubbles:true}));knob.setAttribute('aria-valuenow',pan.value);};setupBipolarKnob(knob,update);knob._setValue(Number(pan.value));knob.setAttribute("aria-valuenow",pan.value);window.SoundFactoryDecorateKnob?.(knob,100+i);knob.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(e.key))return;e.preventDefault();e.stopPropagation();const v=e.key==='Home'?-100:e.key==='End'?100:Math.max(-100,Math.min(100,Number(pan.value)+(['ArrowLeft','ArrowDown'].includes(e.key)?-2:2)));knob._setValue(v);update(v);});
const name=strip.querySelector('.track-name-display');if(name)bay.append(name);}
for(const strip of document.querySelectorAll('.v14Channel')){const i=+strip.dataset.channel+4;const box=rack(strip,i);if(!box)continue;strip.classList.add('uiTrackLower');strip.append(box);const side=strip.querySelector('.v14SideButtons');for(const label of (i===8?[]:i===4?['ARM']:['ARM','SOS']).reverse()){const b=document.createElement('button');b.textContent=label;b.disabled=true;b.title='Live/MIDI recording not implemented in Stage 1';side.prepend(b);}side.append(side.querySelector('.v14Mute'));}
window.SoundFactoryInsertUI?.refresh();}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();})();

(function(){'use strict';
function mountFaderTargets(){
 for(const bay of document.querySelectorAll('.uiTrackUpper .rc180zLevelBay')){
  const input=bay.querySelector('input.level'), art=bay.querySelector('.level-physical'), cap=art?.querySelector('.physical-cap');
  if(!input||!cap||bay.dataset.fullFaderTarget)continue;
  bay.dataset.fullFaderTarget='true';let pointer=null,offset=0;
  function update(e){const r=art.getBoundingClientRect(),half=cap.getBoundingClientRect().height/2,travel=r.height-2*half;if(travel<=0)return;
   const v=Math.max(0,Math.min(1,1-(e.clientY-offset-r.top-half)/travel));
   const old=input.value;input.value=String(Number(input.min)+v*(Number(input.max)-Number(input.min)));if(input.value!==old)input.dispatchEvent(new Event('input',{bubbles:true}));}
  bay.addEventListener('pointerdown',e=>{if(e.button!==0||pointer!==null||input.disabled)return;const r=cap.getBoundingClientRect();offset=e.clientY>=r.top&&e.clientY<=r.bottom?e.clientY-(r.top+r.height/2):0;pointer=e.pointerId;e.preventDefault();input.focus({preventScroll:true});bay.setPointerCapture(pointer);update(e);},true);
  bay.addEventListener('wheel',e=>{if(input.disabled||!e.deltaY)return;e.preventDefault();e.stopImmediatePropagation();const old=input.value;input.value=String(Math.max(Number(input.min),Math.min(Number(input.max),Number(input.value)-Math.sign(e.deltaY))));if(input.value!==old){input.dispatchEvent(new Event('input',{bubbles:true}));input.dispatchEvent(new Event('change',{bubbles:true}));}},{capture:true,passive:false});
  bay.addEventListener('pointermove',e=>{if(e.pointerId===pointer)update(e);});
  function finish(e){if(e.pointerId!==pointer)return;pointer=null;input.dispatchEvent(new Event('change',{bubbles:true}));}
  bay.addEventListener('pointerup',finish);bay.addEventListener('pointercancel',finish);bay.addEventListener('lostpointercapture',finish);
 }
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mountFaderTargets,{once:true});else mountFaderTargets();})();
