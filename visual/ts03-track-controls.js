/* TS03: only physical controls and visible labels. The authoritative
   range inputs and their original input/change handlers remain in charge. */
(()=>{
 'use strict';
 document.querySelectorAll('.rc180rSharedScreen .miniLane .laneHalf').forEach(button=>{
   button.textContent='½ SPD';
   button.setAttribute('aria-label','Half speed');
 });
 // Wheel adjusts the existing native ranges; dispatch their standard input
 // and change events so the existing mixer and persistence code observes it.
 document.querySelectorAll('.mainLeftViewSlot .fourTrackView .track input.pan, .mainLeftViewSlot .fourTrackView .track input.level').forEach(input=>{
   input.addEventListener('wheel',event=>{
     if(input.disabled||!Number.isFinite(event.deltaY)||event.deltaY===0)return;
     event.preventDefault();
     const min=Number(input.min)||0,max=Number(input.max)||100;
     const step=Number(input.step)>0?Number(input.step):1;
     const direction=event.deltaY<0?1:-1;
     const previous=Number(input.value);
     const next=Math.min(max,Math.max(min,previous+direction*step));
     if(next===previous)return;
     input.value=String(next);
     input.dispatchEvent(new Event('input',{bubbles:true}));
     input.dispatchEvent(new Event('change',{bubbles:true}));
   },{passive:false});
 });
 // Colour existing rotary pointer (rather than altering any knob logic).
 // Existing knob faces use CSS ::after pointers; no second pointer added.
 const label=document.querySelector('.build');
 if(label)label.textContent='DM-P06R-PC04-TS07 · TRACK HEADING UAT';
})();
