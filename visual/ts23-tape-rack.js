/* TS23 — physical rack presentation only; authoritative state remains in fourtrack-wireframe.js. */
(()=>{
 'use strict';
 const machine=document.querySelector('#droneMachine'),bay=machine?.querySelector('.bay-toggle'),api=window.DroneTapeRackAPI;
 const tape=machine?.querySelector('.toneRow.tapeProcessing'),mc=machine?.querySelector('.machineCharacterPanel');
 if(!machine||!bay||!api||!tape||!mc)return;
 const names=['CLEAN • BYPASS','NORMAL • NEW','NORMAL • WORN','NORMAL • DEGRADED','CHROME • NEW','CHROME • WORN','CHROME • DEGRADED','METAL • NEW','METAL • WORN','METAL • DEGRADED'];
 const index=()=>{const s=api.read();if(!s.typeOn||!s.conditionOn||!s.characterOn)return 0;const t=['NORMAL','CHROME','METAL'].indexOf(s.type),c=['NEW','WORN','DEGRADED'].indexOf(s.condition);return t<0||c<0?0:1+3*t+c};
 const rack=document.createElement('section');rack.id='ts23TapeRack';rack.className='ts23TapeRack';rack.setAttribute('aria-label','TAPE RACK');
 rack.innerHTML='<div class="ts23RackHead">TAPE RACK</div><div class="ts23RackSlots"></div>';
 const slots=rack.querySelector('.ts23RackSlots');
 for(let n=0;n<10;n++){const family=n===0?'clean':n<4?'normal':n<7?'chrome':'metal',wear=n===0?'new':(n-1)%3===0?'new':(n-1)%3===1?'worn':'degraded';
  const b=document.createElement('button');b.type='button';b.className=`ts23Spine ${family} ${wear}`;b.dataset.cassette=String(n);b.setAttribute('aria-label',`C${String(n).padStart(2,'0')} ${names[n]}`);
  b.innerHTML=`<span class="ts23SpineCode">C${String(n).padStart(2,'0')}</span><span class="ts23SpineStripe" aria-hidden="true"></span><span class="ts23SpineName">${names[n]}</span><span class="ts23SpineBrand">GA<span>TAPES</span></span>`;
  b.addEventListener('click',()=>{api.select(n);refresh()});slots.append(b);
 }
 machine.append(rack);
 const readout=document.createElement('div');readout.className='ts23LoadedTape';readout.setAttribute('aria-live','polite');machine.append(readout);
 function refresh(){const selected=index();slots.querySelectorAll('button').forEach(b=>{const on=Number(b.dataset.cassette)===selected;b.classList.toggle('selected',on);b.setAttribute('aria-pressed',String(on))});readout.textContent=`C${String(selected).padStart(2,'0')} · ${names[selected]}`;}
 function openRack(open){machine.classList.toggle('ts23RackOpen',open);machine.classList.toggle('bay-open',open);machine.classList.toggle('ts43LidInspection',false);bay.innerHTML=open?'CLOSE COVER':'<span class="ts26EjectGlyph" aria-hidden="true">⏏</span> EJECT';bay.setAttribute('aria-expanded',String(open));rack.setAttribute('aria-hidden',String(!open));refresh()}
 bay.onclick=()=>openRack(!machine.classList.contains('ts23RackOpen'));
 // Lid inspection is independent from the explicit EJECT/Tape Rack action.
 const lid=machine.querySelector('.cassette-cover');
 const toggleLid=()=>{if(machine.classList.contains('ts23RackOpen'))return;
  const open=!machine.classList.contains('ts43LidInspection');
  machine.classList.toggle('ts43LidInspection',open);machine.classList.toggle('bay-open',open);};
 lid?.addEventListener('dblclick',e=>{e.preventDefault();e.stopPropagation();toggleLid()});
 window.DroneCassetteLidView=Object.freeze({toggle:toggleLid});
 
 // Preserve the original live bound controls, hiding only the redundant TYPE/CONDITION selectors.
 tape.classList.add('ts23LegacyTape');mc.classList.add('ts23CombinedCharacter');
 const character=tape.querySelector('.character');if(character){character.classList.add('ts23TapeCharacter');mc.insertBefore(character,mc.querySelector('.machineCharacterControls'));character.querySelector('.sectionHead b').textContent='TAPE CHARACTER'}
 const controls=mc.querySelector('.machineCharacterControls');if(controls){const heading=document.createElement('div');heading.className='ts23MachineSubhead';heading.textContent='MACHINE';mc.insertBefore(heading,controls)}
 const splice=tape.querySelector('.ts16SpliceLaunch');if(splice)mc.append(splice);
 refresh();
 bay.innerHTML='<span class="ts26EjectGlyph" aria-hidden="true">⏏</span> EJECT';
 // Refresh after existing load/save/session controls restore authoritative tape state.
 const observer=new MutationObserver(()=>{if(!machine.classList.contains('ts23RackOpen'))refresh()});
 observer.observe(machine.querySelector('.mechanismLegend')||bay,{subtree:true,childList:true,characterData:true});
 window.addEventListener('focus',refresh);window.addEventListener('drone-tape-state-sync',refresh);
 window.DroneTapeRackView=Object.freeze({refresh,openRack,index});
})();
