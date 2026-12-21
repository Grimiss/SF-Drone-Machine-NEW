/* v1.4 visual integration — closed outer lid only; the original inner lid is untouched. */
(function(){'use strict';
const api=window.DroneV14MixerAPI;if(!api)return;
const registry=window.SFInstruments,trackColours=[...registry.instruments.map(t=>t.colour),registry.liveInput.colour];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function knob(label,index,key){const group=document.createElement('div');group.className='v14KnobControl';group.innerHTML=`<span>${label}</span><div class="knob v14Knob" role="slider" tabindex="0" aria-label="Track ${index+5} ${label}" aria-valuemin="0" aria-valuemax="100"></div>`;
 const el=group.querySelector('.v14Knob');const min=['eq','pan','filter'].includes(key)?-100:0;el.setAttribute("aria-valuemin",String(min));let value=0,start=0,startValue=0,drag=false;
 const paint=()=>{el.style.setProperty('--knob-angle',`${-135+(value-min)*270/(100-min)}deg`);el.dataset.value=Math.round(value);el.setAttribute('aria-valuenow',String(Math.round(value)));el.title=`${label}: ${Math.round(value)}%`;};
 const update=v=>{value=clamp(Number(v)||0,min,100);paint();api.update(index,{[key]:value});};
 el._sync=v=>{value=clamp(Number(v)||0,min,100);paint();};
 el.addEventListener('pointerdown',e=>{if(e.button!==0)return;drag=true;start=e.clientY;startValue=value;el.setPointerCapture?.(e.pointerId);});
 el.addEventListener('pointermove',e=>{if(drag)update(startValue+(start-e.clientY)*.55);});
 el.addEventListener('pointerup',()=>drag=false);el.addEventListener('pointercancel',()=>drag=false);
 el.addEventListener('wheel',e=>{e.preventDefault();update(value-Math.sign(e.deltaY)*2);},{passive:false});
 el.addEventListener('keydown',e=>{if(!['ArrowUp','ArrowRight','ArrowDown','ArrowLeft'].includes(e.key))return;e.preventDefault();update(value+(['ArrowUp','ArrowRight'].includes(e.key)?2:-2));});
 el.addEventListener('dblclick',()=>update(0));paint();return group;
}
function mount(){const cover=document.getElementById('lowerControlCover');if(!cover||cover.querySelector('.v14Mixer'))return;
 const wrapper=document.createElement('section');wrapper.className='v14Mixer';wrapper.setAttribute('aria-label','Tracks five through nine analogue mixer');
 wrapper.innerHTML='<div class="v14MixerTitle external-tape-title live-track-title">INSTRUMENT TRACKS</div><div class="v14MixerRows"></div>';
 const row=wrapper.querySelector('.v14MixerRows');
 for(let i=0;i<5;i++){
  const live=i===4,def=registry.instruments[i];const ch=document.createElement('section');ch.className='v14Channel'+(live?' sfLiveInputChannel':'');ch.dataset.channel=String(i);ch.style.setProperty('--ch',trackColours[i]);
  ch.innerHTML=`<h3>TRACK ${i+5}</h3><input class="v14Scribble" maxlength="18" aria-label="Track ${i+5} name" spellcheck="false">${live?`<div class="v14SourceRow sfLiveSourceRow"><select class="v14Source" aria-label="Track 9 hardware input"></select><button class="sfLiveMonitor" type="button" aria-pressed="false">MON</button></div>`:`<div class="v14SourceRow sfInstrumentLaunchRow"><button type="button" class="sfInstrumentLaunch" aria-label="Open ${def.name}" title="${def.installed?'Open instrument':'Reserved for future integration'}" ${def.installed?'':'disabled'}><img class="sfInstrumentIcon" alt="" src="${def.icon}"><span>${def.name}</span></button><button type="button" class="v14Midi" aria-label="Open ${def.name} MIDI roll">MIDI</button></div>`}<div class="v14Aux"></div><label class="v14Filter" style="display:flex;align-items:center;gap:7px;font-size:10px">FILTER <input type="range" min="-100" max="100" value="0" style="min-width:60px;flex:1" aria-label="Track ${i+5} filter"></label><div class="v14PanLabel"><span>${i===3?'BALANCE':'PAN'}</span><input type="range" class="v14Pan" min="-100" max="100" step="1" value="0" aria-label="Track ${i+5} ${i===3?'balance':'pan'}"></div><div class="v14FaderRow"><div class="v14SideButtons"><button class="v14Mute" type="button">MUTE</button><button class="v14Solo" type="button">SOLO</button></div><div class="v14LevelTrack"><input class="v14Level" type="range" min="0" max="100" value="60" aria-label="Track ${i+5} level"></div><div class="v14LedMeter" aria-label="Track ${i+5} peak meter"></div></div>`;
  const aux=ch.querySelector('.v14Aux');for(const [label,key] of [['EQ','eq'],['AUX 1','aux1'],['AUX 2','aux2']])aux.append(knob(label,i,key)); const panGroup=knob('PAN',i,'pan');panGroup.classList.add('v14RotaryPan');aux.firstElementChild.after(panGroup);
  const edit=document.createElement('button');edit.type='button';edit.className='v14FxEdit';edit.textContent='EDIT';edit.setAttribute('aria-label',`Open shared FX Lab from Track ${i+5}`);edit.onclick=()=>window.DroneSharedFXEditorOpen?.();aux.lastChild.append(edit);const insert=document.createElement('button');insert.type='button';insert.className='v14InsertFX sfInsertLaunch';insert.textContent='FX';insert.dataset.insertTrack=String(i+4);insert.title=`Open Track ${i+5} four-slot FX rack`;aux.lastChild.append(insert);
  for(let n=0;n<8;n++){const led=document.createElement('span');led.className=n>=7?'v14MeterRed':n>=5?'v14MeterAmber':'v14MeterGreen';ch.querySelector('.v14LedMeter').append(led);}
  ch.querySelector('.v14Scribble').oninput=e=>api.update(i,{name:e.target.value});
  const launch=ch.querySelector('.sfInstrumentLaunch'),midi=ch.querySelector('.v14Midi');
  if(!live){launch.onclick=async()=>{launch.disabled=true;try{await api.openInstrument(i)}catch(e){alert(e.message)}finally{launch.disabled=!def.installed}};
  midi.onclick=async()=>{midi.disabled=true;try{await api.openMidi(i)}catch(e){alert(e.message)}finally{midi.disabled=false}};}
  else{const select=ch.querySelector('.v14Source'),monitor=ch.querySelector('.sfLiveMonitor');
   async function change(action){ch.dataset.pending='true';sync(i);try{await action()}catch(e){alert(e.message)}finally{delete ch.dataset.pending;sync(i)}}
   select.onchange=()=>{const value=select.value;return change(()=>api.selectTrack9Input(value))};monitor.onclick=()=>change(()=>api.setTrack9Monitor(!api.read()[i].monitor));
  }
  ch.querySelector('.v14Mute').onclick=()=>{const state=api.read()[i];api.update(i,{mute:!state.mute});syncAll();};
  ch.querySelector('.v14Solo').onclick=()=>{const state=api.read()[i];api.update(i,{solo:!state.solo});syncAll();};
  ch.querySelector('.v14Pan').oninput=e=>api.update(i,{pan:Number(e.target.value)});
  ch.querySelector('.v14Filter input').oninput=e=>api.update(i,{filter:Number(e.target.value)});
  ch.querySelector('.v14Level').oninput=e=>api.update(i,{level:Number(e.target.value)});
  row.append(ch);
 }
 const clock=document.createElement('section');clock.className='sfClockReserve';clock.setAttribute('aria-label','MIDI clock reserved for Stage 4');clock.innerHTML='<h3>MIDI CLOCK</h3><div class="sfClockGlass"><span>5 &nbsp; DSM-9</span><span>6 &nbsp; mikroSEQ</span><span>7 &nbsp; SF Poly 12</span><span>8 &nbsp; GMC-9000</span><hr><span>MASTER BPM &nbsp; —</span></div><div class="sfClockPending">CLOCK CONTROLS · STAGE 4</div>';row.append(clock);
 cover.append(wrapper);cover.classList.add('v14MixerCover');
 function sync(i){const state=api.read()[i],ch=row.querySelector(`[data-channel="${i}"]`);if(!ch)return;
  const name=ch.querySelector('.v14Scribble');if(document.activeElement!==name)name.value=state.name||`TRACK ${i+5}`;
  if(i===4){const select=ch.querySelector('.v14Source'),mon=ch.querySelector('.sfLiveMonitor'),choices=api.hardwareChoices();const list=choices.map(m=>[m.key,m.label]);if(!list.some(m=>m[0]===state.input))list.push([state.input,state.input+' (N/A)']);const key=JSON.stringify(list);if(select.dataset.choices!==key){select.replaceChildren(...list.map(([value,label])=>{const option=new Option(label,value);option.disabled=!choices.some(m=>m.key===value);return option}));select.dataset.choices=key}select.value=state.input;select.disabled=ch.dataset.pending==='true'||api.track9InputLocked();mon.disabled=ch.dataset.pending==='true';mon.classList.toggle('on',state.monitor);mon.setAttribute('aria-pressed',String(state.monitor));}
  ch.querySelector('.v14Mute').classList.toggle('on',state.mute);ch.querySelector('.v14Solo').classList.toggle('on',state.solo);
  ch.querySelector('.v14Level').value=state.level;ch.querySelector('.v14Pan').value=state.pan;ch.querySelector('.v14Filter input').value=state.filter||0;
  ch.querySelector('.v14RotaryPan .v14Knob')._sync(state.pan); ['eq','aux1','aux2'].forEach((key,k)=>ch.querySelectorAll('.v14Aux .v14Knob:not(.v14RotaryPan .v14Knob)')[k]._sync(state[key]));
 }
 function syncAll(){for(let i=0;i<5;i++)sync(i);}syncAll();window.addEventListener('drone-v14-state-restored',syncAll);
 function animate(){if(!document.hidden&&!cover.classList.contains('open')){
  if(!animate.last||performance.now()-animate.last>250){animate.last=performance.now();sync(4)}
  for(let i=0;i<5;i++){const peak=api.readPeak(i),db=peak>0?20*Math.log10(peak):-100,active=clamp(Math.ceil((db+60)/60*8),0,8);
   row.querySelector(`[data-channel="${i}"]`)?.querySelectorAll('.v14LedMeter span').forEach((led,j)=>led.classList.toggle('lit',j<active));
  }
 }requestAnimationFrame(animate);}requestAnimationFrame(animate);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
})();
