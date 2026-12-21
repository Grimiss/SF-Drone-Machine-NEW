(()=>{
const machine=document.querySelector('.machine'),all=s=>[...document.querySelectorAll(s)];
// De-tint only physical knob artwork; preserve coloured displays and signals.
all('.restored-knob-art svg [fill],.restored-knob-art svg [stroke],.restored-knob-art svg stop').forEach(e=>{
 for(const a of ['fill','stroke','stop-color']){const c=e.getAttribute(a);if(!/^#[0-9a-f]{6}$/i.test(c||''))continue;const rgb=[1,3,5].map(i=>parseInt(c.slice(i,i+2),16));const n=Math.round(rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722).toString(16).padStart(2,'0');e.setAttribute(a,'#'+n+n+n)}
});
// The existing fascia h3 is the sole TRACK 1–4 label; no duplicate printed-track-id nodes.
// Midpoint ink leaves input/readout sibling relationships intact.
const midpointMarkers=['speedOverride','globalFxSpeed'].map(id=>{
 const input=document.getElementById(id),parent=input.parentElement,marker=document.createElement('i');marker.className='slider-midpoint-ink';marker.setAttribute('aria-hidden','true');parent.style.position='relative';parent.append(marker);return {input,parent,marker};
});
// Use exactly the same channel and cap artwork for all level faders.
const faders=all('.fxFader,.masterVolumeFader').map(input=>{
 const art=document.createElement('div');art.className='unified-fader-art';art.innerHTML='<i class="unified-fader-slot"></i><i class="physical-cap"></i>';art.setAttribute('aria-hidden','true');machine.append(art);input.classList.add('unified-fader-input');return {input,art,cap:art.lastChild};
});
const sync=()=>{
 const m=machine.getBoundingClientRect(),scale=m.width/machine.offsetWidth;
 for(const {input,parent,marker} of midpointMarkers){const r=input.getBoundingClientRect(),q=parent.getBoundingClientRect();marker.style.left=((r.left+r.width/2-q.left)/scale-parent.clientLeft)+'px';marker.style.top=((r.top-q.top)/scale-parent.clientTop-3)+'px';marker.hidden=!r.width;}
 for(const {input,art,cap} of faders){const r=input.getBoundingClientRect(),visible=r.width>0&&r.height>0&&getComputedStyle(input).visibility!=='hidden';art.hidden=!visible;if(!visible)continue;
 const h=r.height/scale,w=36;art.style.left=((r.left-m.left+r.width/2)/scale-machine.clientLeft-w/2)+'px';art.style.top=((r.top-m.top)/scale-machine.clientTop)+'px';art.style.height=h+'px';
 const lo=input.min===''?0:Number(input.min),hi=input.max===''?100:Number(input.max),v=Math.max(0,Math.min(1,(Number(input.value)-lo)/(hi-lo)));
 cap.style.top=(12+(1-v)*Math.max(0,h-24))+'px';
 }
};window.addEventListener('resize',sync);faders.forEach(({input})=>input.addEventListener('input',sync));document.fonts.ready.then(sync);setInterval(sync,100);
})();
