/* TS18 — Focused lower-cover refinements. Existing controls and their event handlers are retained. */
(function(){
'use strict';
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>Array.from(r.querySelectorAll(s));
function mount(){
 const auto=$('.upper>.automatronPanel'),tape=$('.upper>.toneRow.tapeProcessing'),mc=$('.upper>.machineCharacterPanel'),scrub=$('.upper>.scrubPanel');
 if(!auto||!tape||!mc||!scrub)return;
 const mix=$('.ts17MixFrame',auto),fx=$('.ts17FxFrame',auto);
 if(mix&&fx){
  // Remove only lower readouts; the upper oxblood STATUS screens are retained.
  $('.ts17MonitorHeading',mix)?.remove();$('.autoSendMonitor',mix)?.remove();
  $('.automatronStatus',fx)?.remove();
  const matrix=$('.inlineAutoMatrix',mix);
  if(matrix){
   $$( 'strong',matrix).forEach((label,i)=>{label.textContent='T'+(i+1);label.removeAttribute('aria-hidden');label.classList.add('ts18TrackLabel')});
  }
  const fxDetail=$('.autoDetailFx',fx);
  if(fxDetail){
   const headers=$$('b',fxDetail);const elig=headers.find(b=>b.textContent.trim()==='FX ELIGIBILITY');if(elig)elig.textContent='INCLUDED IN AUTO FX';
   const eligGrid=$('.inlineFxEligibility',fxDetail);
   if(eligGrid){
    $$('.fxRadial',eligGrid).forEach(label=>{
     const name=$('input',label)?.dataset.fxElig||'';
     const title=document.createElement('span');title.className='ts18FxName';title.textContent=({tremolo:'TREM',delay:'DLY',reverb:'VERB',phaser:'PHASE',width:'WIDTH'})[name]||name.toUpperCase();
     // Keep the original checkbox/ring for the live automation controller.
     Array.from(label.childNodes).filter(n=>n.nodeType===Node.TEXT_NODE).forEach(n=>n.remove());
     label.prepend(title);
    });
   }
  }
  // The same authoritative INTERNAL BOUNCE control, now above both equal-height frames.
  const bounce=$('#brInternalBounce');if(bounce){bounce.classList.add('ts18Bounce');auto.insertBefore(bounce,mix)}
 }
 const cover=$('.cover-toggle');if(cover){cover.textContent='CLOSE COVER';cover.classList.add('ts18CoverToggle')}
 const build=$('.build');if(build)build.textContent='DM-P06R-PC04-TS18 · LOWER COVER UAT';
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
})();