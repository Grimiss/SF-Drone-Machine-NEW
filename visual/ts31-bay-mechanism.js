/* TS32: focussed visual corrections to TS31 mechanism. Never writes to audio or transport state. */
(()=>{'use strict';
const NS='http://www.w3.org/2000/svg';
const svg=document.querySelector('#tapeSvg'), machine=document.querySelector('#droneMachine');
const api=window.DroneTapeRackView;
if(!svg||!machine||!api)return;
const geometry=Object.freeze({
 imageW:448,imageH:286,
 leftAsset:Object.freeze({x:128.5,y:135.5}),rightAsset:Object.freeze({x:320.5,y:135.5}),
 leftDrive:Object.freeze({x:154,y:85}),rightDrive:Object.freeze({x:266,y:85}),
 reelRadius:34,hubRadius:12.5,
 headAsset:Object.freeze({x:220,y:260}),eraseAsset:Object.freeze({x:176.5,y:260}),
 capstanAsset:Object.freeze({x:288,y:252}),pinchAsset:Object.freeze({x:288,y:266}),
 tapeAssetY:257,
 fasciaAssetY:281
});
const scale=(geometry.rightDrive.x-geometry.leftDrive.x)/(geometry.rightAsset.x-geometry.leftAsset.x);
const origin=Object.freeze({x:geometry.leftDrive.x-scale*geometry.leftAsset.x,y:geometry.leftDrive.y-scale*geometry.leftAsset.y});
const p=(x,y)=>({x:origin.x+scale*x,y:origin.y+scale*y});
const pos=({x,y})=>`${x.toFixed(3)} ${y.toFixed(3)}`;
const left=geometry.leftDrive,right=geometry.rightDrive;
const play=p(geometry.headAsset.x,geometry.headAsset.y);
const erase=p(geometry.eraseAsset.x,geometry.eraseAsset.y);
const cap=p(geometry.capstanAsset.x,geometry.capstanAsset.y);
const pinchRadius=9.3;
// Vertical contact: fixed capstan + thin tape + movable rubber roller.
// STOP is separated; PLAY and RECORD approach from below, not through the capstan.
const rollerContactY=cap.y+4.3+pinchRadius+0.65;
const rollerStopY=rollerContactY+13;
const pinch=Object.freeze({x:cap.x,y:rollerStopY});
const radius=45*scale;
const old=svg.querySelector('.cassette-assembly');if(old)old.remove();
const g=document.createElementNS(NS,'g');g.classList.add('ts31Mechanism');
g.setAttribute('role','img');g.setAttribute('aria-label','Mechanical cassette transport visualisation');
function circle({x,y},r,fill,stroke='#414a42'){return `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="1"/>`}
function reel({x,y},side){return `<g class="ts31ReelGroup" data-side="${side}" transform="translate(${pos({x,y})})"><g class="ts31ReelRotation" data-side="${side}"><image class="ts31ReelArtwork" data-side="${side}" x="${-radius}" y="${-radius}" width="${radius*2}" height="${radius*2}" preserveAspectRatio="none"/></g></g>`}
const trimL=p(6,10),trimR=p(442,281),lower=p(0,279);
// All visual contacts and fascia derive from measured cassette source coordinates.
// Lower tape path is behind the stationary shell and visible only through actual apertures.
const lineLeft=p(80,257),lineRight=p(368,257);
const headFace=play.y-2*scale,eraseFace=erase.y-2*scale;
g.innerHTML=`<defs>
  <linearGradient id="ts31Chassis" x2="0" y2="1"><stop stop-color="#1e2922"/><stop offset="1" stop-color="#080e0b"/></linearGradient>
  <linearGradient id="ts31Silver" x2="0" y2="1"><stop stop-color="#e3e3dc"/><stop offset=".55" stop-color="#8f9791"/><stop offset="1" stop-color="#303834"/></linearGradient>
</defs>
<!-- Mechanical recess: one anchored seating frame. -->
<rect x="55" y="4" width="310" height="179" rx="10" fill="#060a08" stroke="#34433a" stroke-width="3"/>
<rect x="${trimL.x-5}" y="${trimL.y-2}" width="${(trimR.x-trimL.x)+10}" height="${(trimR.y-trimL.y)+5}" rx="5" fill="url(#ts31Chassis)" stroke="#526153" stroke-width="2"/>
<!-- Two drive hubs: centres identical to cassette reel rotations. -->
${[left,right].map((a,i)=>`<g class="ts31Drive" data-side="${i}" transform="translate(${pos(a)})">${circle({x:0,y:0},radius-2,'#171b19','#6e7870')}<g class="ts31DriveRotation" data-side="${i}">${Array.from({length:6},(_,j)=>`<path transform="rotate(${j*60})" d="M-3 -12h6v9h-6z" fill="#77857d"/>`).join('')}</g></g>`).join('')}
<!-- Actual cassette-side tape path: source-relative, behind the cassette shell. -->
<path class="ts31TapePath" d="M${lineLeft.x} ${lineLeft.y} L${erase.x} ${headFace} L${play.x} ${headFace} L${cap.x} ${cap.y+3*scale} L${lineRight.x} ${lineRight.y}" fill="none" stroke="#292018" stroke-width="${1.5*scale}" stroke-linejoin="round"/>
<path class="ts31TapeMotion" d="M${lineLeft.x} ${lineLeft.y} L${erase.x} ${headFace} L${play.x} ${headFace} L${cap.x} ${cap.y+3*scale} L${lineRight.x} ${lineRight.y}" fill="none" stroke="#433325" stroke-width="${1.35*scale}" stroke-opacity=".7"/>
<!-- A small travelling tape highlight, driven by the authoritative existing tape offset. -->
<path class="ts32TapeTravel" fill="none" stroke="#8d7557" stroke-opacity="0" stroke-width="${1.3*scale}" stroke-linecap="round"/>
<!-- Two distinct heads, stationary capstan, independently engaging pinch roller. -->
<g class="ts31EraseHead" transform="translate(${pos(erase)})"><rect x="-6" y="-9" width="12" height="15" rx="2" fill="#151818" stroke="#68736c" stroke-width="1"/></g>
<g class="ts31PlayHead" transform="translate(${pos(play)})"><rect x="-9" y="-11" width="18" height="17" rx="3" fill="url(#ts31Silver)" stroke="#aab7af" stroke-width="1"/><path d="M0 -8V4" stroke="#373d38" stroke-width="1"/></g>
<g class="ts31Capstan" transform="translate(${pos(cap)})">${circle({x:0,y:0},4.3,'url(#ts31Silver)','#67756b')}${circle({x:0,y:0},1.5,'#27302a','#8a9990')}</g>
<g class="ts31Pinch" transform="translate(${pos(pinch)})">${circle({x:0,y:0},pinchRadius,'#101412','#8c948b')}${circle({x:0,y:0},pinchRadius-2,'#252b26','#3d453c')}${circle({x:0,y:0},3.1,'#66706a','#99a29b')}</g>
<!-- Physical cassette shell uses the SAME transform as the drive-hub geometry. -->
<image class="ts31Shell" x="${origin.x}" y="${origin.y}" width="${448*scale}" height="${286*scale}" preserveAspectRatio="none"/>
<!-- Independent cassette reel artwork uses the precise hub axes, not PNG rotation. -->
${reel(left,0)}${reel(right,1)}
<!-- Drive spindle centres are visible through actual PNG alpha openings. -->
${[left,right].map((a,i)=>`<g class="ts31Spindle" transform="translate(${pos(a)})"><g class="ts31SpindleRotation" data-side="${i}">${Array.from({length:6},(_,j)=>`<path transform="rotate(${j*60})" d="M-2 -6h4v4h-4z" fill="#a5aba5"/>`).join('')}</g>${circle({x:0,y:0},2.5,'#0c1110','#a2aaa2')}</g>`).join('')}
<!-- One cassette seating fascia, visually in front of its lower physical edge. -->
<path class="ts31Fascia" d="M${trimL.x-2} ${trimL.y} V${lower.y} Q${trimL.x-2} ${lower.y+3} ${trimL.x+4} ${lower.y+3} H${trimR.x-4} Q${trimR.x+2} ${lower.y+3} ${trimR.x+2} ${lower.y} V${trimL.y}" fill="none" stroke="#111a14" stroke-width="9"/>
<path d="M${trimL.x+2} ${lower.y-1} H${trimR.x-2}" stroke="#5f705f" stroke-opacity=".75" stroke-width="1.8"/>
<rect class="ts31CassetteHit" x="${origin.x}" y="${origin.y}" width="${448*scale}" height="${286*scale}" fill="transparent"/>
`;
svg.appendChild(g);
const shell=g.querySelector('.ts31Shell');
const reelArt=[...g.querySelectorAll('.ts31ReelArtwork')];
function updateArt(){const n=api.index(),id=String(n).padStart(2,'0');
  const shellFile=`visual/ts34-shell-${id}.png`;
  if(shell.getAttribute('href')!==shellFile)shell.setAttribute('href',shellFile);
  reelArt.forEach((r,i)=>{const src=`visual/ts32-reel-${id}-${i}.png`;if(r.getAttribute('href')!==src)r.setAttribute('href',src)});
}
// Consume only the existing authoritative visual state and geometry, never set it.
// Legacy reels are retained *hidden* as read-only outputs of updateTapeMechanism().
function updateState(){
 const recording=svg.classList.contains('mechanismRecording');
 const playing=svg.classList.contains('mechanismMoving')||svg.classList.contains('mechanismPaused')||recording;
 g.querySelector('.ts31PlayHead').setAttribute('transform',`translate(${pos(play)}) translate(0 ${playing?-7:0})`);
 g.querySelector('.ts31EraseHead').setAttribute('transform',`translate(${pos(erase)}) translate(0 ${recording?-7:0})`);
 const rollerY=playing?rollerContactY:rollerStopY;
 g.querySelector('.ts31Pinch').setAttribute('transform',`translate(${pos({x:cap.x,y:rollerY})})`);
 g.classList.toggle('ts31Moving',svg.classList.contains('mechanismMoving'));
}
let lastOffset='';
function updateMovement(){
 const read=(side)=>{const t=document.querySelector(side==='left'?'#leftReel':'#rightReel')?.getAttribute('transform')||'';
  const m=t.match(/rotate\(\s*([-+\d.eE]+)/);return m?Number(m[1]):0;};
 const angles=[read('left'),read('right')];
 g.querySelectorAll('.ts31DriveRotation,.ts31SpindleRotation,.ts31ReelRotation').forEach(node=>{
  const side=Number(node.dataset.side)||0;node.setAttribute('transform',`rotate(${angles[side]})`);
 });
 const offset=document.querySelector('#tapeMotionPath')?.style.strokeDashoffset||'';
 if(offset!==lastOffset){
  const path=g.querySelector('.ts31TapeMotion');
  const traveller=g.querySelector('.ts32TapeTravel');
  const moving=svg.classList.contains('mechanismMoving');
  // Motion is sampled from legacy authoritative visual telemetry; no TS32 clock.
  const length=path.getTotalLength();
  const phase=(Math.abs(Number.parseFloat(offset)||0)%Math.max(1,length));
  const from=path.getPointAtLength(phase);
  const to=path.getPointAtLength(Math.min(length,phase+2.2));
  traveller.setAttribute('d',`M${from.x} ${from.y} L${to.x} ${to.y}`);
  traveller.setAttribute('stroke-opacity',moving?'0.6':'0');
  lastOffset=offset;
 }

}
new MutationObserver(updateState).observe(svg,{attributes:true,attributeFilter:['class']});
for(const id of ['leftReel','rightReel']){const node=document.getElementById(id);if(node)new MutationObserver(updateMovement).observe(node,{attributes:true,attributeFilter:['transform']});}
const motion=document.getElementById('tapeMotionPath');if(motion)new MutationObserver(updateMovement).observe(motion,{attributes:true,attributeFilter:['style']});
const rack=machine.querySelector('.ts23TapeRack');if(rack){rack.addEventListener('click',e=>{if(e.target.closest('.ts23Spine'))queueMicrotask(updateArt)});new MutationObserver(updateArt).observe(rack,{subtree:true,attributes:true,attributeFilter:['class']});}
window.addEventListener('focus',updateArt);window.addEventListener('drone-tape-state-sync',updateArt);
g.querySelector('.ts31CassetteHit').addEventListener('dblclick',e=>{if(!machine.classList.contains('ts23RackOpen'))return;e.preventDefault();e.stopPropagation();api.openRack(false)});
updateState();updateMovement();updateArt();
window.DroneTS31Geometry=Object.freeze({model:geometry,scale,origin,head:play,erase,capstan:cap,pinch,rollerContactY,rollerStopY,frame:[trimL,trimR]});
})();
