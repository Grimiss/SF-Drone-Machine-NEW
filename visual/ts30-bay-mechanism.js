/* TS30 cassette-bay mechanical presentation. READ-ONLY transport consumer. */
(()=>{'use strict';
const NS='http://www.w3.org/2000/svg';
const svg=document.querySelector('#tapeSvg'),machine=document.querySelector('#droneMachine');
const api=window.DroneTapeRackView;if(!svg||!machine||!api)return;
// ONE fixed SVG reference frame. Reel centres measured in the 448x286 reference PNG:
// left (128,131), right (321,131) pixels; same canvas geometry in C00–C09.
// Target physical drive centres (154,85),(266,85) in the existing 420x190 SVG.
const P={left:{x:154,y:85},right:{x:266,y:85},assetLeft:{x:128,y:131},assetRight:{x:321,y:131}};
const k=(P.right.x-P.left.x)/(P.assetRight.x-P.assetLeft.x);
const cassetteX=P.left.x-k*P.assetLeft.x,cassetteY=P.left.y-k*P.assetLeft.y;
const w=448*k,h=286*k;
// Remove obsolete cassette picture from the actual render tree, not its audio math.
svg.querySelector('.cassette-assembly')?.remove();
const g=document.createElementNS(NS,'g');g.classList.add('ts30Mechanism');
g.setAttribute('aria-label','Cassette transport mechanical visualisation');
const hub=(x,which)=>`<g transform="translate(${x} 85)"><circle r="26" fill="#0b0e0e" stroke="#596461" stroke-width="1.4"/><circle r="17" fill="#262c2b" stroke="#9ca39e" stroke-width="1.2"/><g class="ts30Hub" data-hub="${which}">${Array.from({length:6},(_,i)=>`<path transform="rotate(${i*60})" d="M-3 -15h6v8h-6z" fill="#a8aaa1" stroke="#343b39" stroke-width=".7"/>`).join('')}<circle r="5" fill="#222928" stroke="#b0b2a8" stroke-width="1"/></g></g>`;
// Physical rearmost chassis and drive hubs.
g.innerHTML=`<defs><linearGradient id="ts30Chassis" x2="0" y2="1"><stop stop-color="#1b2620"/><stop offset="1" stop-color="#080d0b"/></linearGradient><linearGradient id="ts30Metal" x2="0" y2="1"><stop stop-color="#dee2db"/><stop offset=".55" stop-color="#808b85"/><stop offset="1" stop-color="#232c29"/></linearGradient></defs>
<rect x="50" y="3" width="320" height="181" rx="10" fill="#050a07" stroke="#293a30" stroke-width="3"/>
<rect x="65" y="12" width="290" height="162" rx="6" fill="url(#ts30Chassis)" stroke="#57685b" stroke-width="2"/>
<path d="M77 160V21H343" fill="none" stroke="#35473a" stroke-width="2"/>
${hub(P.left.x,'left')}${hub(P.right.x,'right')}
<path d="M94 148H324" stroke="#382d1c" stroke-width="2" opacity=".7"/>
<!-- Full transparent cassette; NEVER crop source asset. Placement from hub centres. -->
<image class="ts30Cassette" x="${cassetteX}" y="${cassetteY}" width="${w}" height="${h}" preserveAspectRatio="none"/>
<!-- Drive spindle overlay in reel centre apertures, exact shared anchors. -->
${[P.left.x,P.right.x].map((x,i)=>`<g transform="translate(${x} 85)"><g class="ts30Spindle" data-spindle="${i}">${Array.from({length:6},(_,j)=>`<path transform="rotate(${j*60})" d="M-2.5 -10h5v5h-5z" fill="#191e1e" stroke="#aeb7ae" stroke-width=".65"/>`).join('')}</g><circle r="4.2" fill="#0a1110" stroke="#8f9a93" stroke-width="1"/></g>`).join('')}
<!-- Mechanically distinct lower tape path and three independent actuators. -->
<path class="ts30Tape" d="M91 156 L111 153 L147 151 L178 151 L220 151 L268 151 L309 153 L329 156" fill="none" stroke="#b69a65" stroke-width="2"/>
<g class="ts30Erase"><rect x="151" y="167" width="19" height="15" rx="2" fill="#101312" stroke="#63716b" stroke-width="1.2"/><rect x="156" y="164" width="9" height="7" rx="2" fill="#222929" stroke="#65736b"/></g>
<g class="ts30Play"><rect x="199" y="162" width="25" height="20" rx="3" fill="url(#ts30Metal)" stroke="#bac6bf" stroke-width="1"/><path d="M211.5 165v11" stroke="#26312d" stroke-width="1"/></g>
<g class="ts30Capstan"><circle cx="287" cy="153" r="6" fill="url(#ts30Metal)" stroke="#303d38" stroke-width="1"/><circle cx="287" cy="153" r="2" fill="#262e2b"/></g>
<g class="ts30Pinch"><circle cx="278" cy="178" r="10" fill="#111515" stroke="#a3aca5" stroke-width="2"/><circle cx="278" cy="178" r="3" fill="#718078"/></g>
<!-- Foreground physical retaining fascia. Does not destroy or crop PNG. -->
<path d="M63 16V170M357 16V170" fill="none" stroke="#101712" stroke-width="9"/>
<path d="M67 18V166M353 18V166" fill="none" stroke="#536358" stroke-width="1.6" opacity=".75"/>
<path d="M61 174H359" stroke="#0b120e" stroke-width="13" stroke-linecap="round"/>
<path d="M63 169H357" stroke="#607164" stroke-width="2" opacity=".7"/>
<rect class="ts30CassetteHit" x="${cassetteX}" y="${cassetteY}" width="${w}" height="${h}" fill="transparent"/>
`;
svg.append(g);
const art=g.querySelector('.ts30Cassette');
const updateArt=()=>{const n=api.index();const path=`visual/ts29-cassette-${String(n).padStart(2,'0')}.png`;if(art.getAttribute('href')!==path)art.setAttribute('href',path);};
const refreshState=()=>{
 const status=document.querySelector('#status')?.textContent?.toUpperCase()||'';
 const rec=status.includes('RECORD'),play=rec||status.includes('PLAY');
 g.querySelector('.ts30Play').setAttribute('transform',play?'translate(0 -11)':'translate(0 0)');
 g.querySelector('.ts30Erase').setAttribute('transform',rec?'translate(0 -11)':'translate(0 0)');
 g.querySelector('.ts30Pinch').setAttribute('transform',play?'translate(0 -17)':'translate(0 0)');
 g.querySelector('.ts30Tape').setAttribute('stroke-dasharray',play?'6 3':'none');
};
const updateRotation=()=>{
 const old=document.querySelector('#leftReel')?.getAttribute('transform')||'';
 const a=Number(old.match(/rotate\(([-.\d]+)/)?.[1]||0);
 g.querySelectorAll('.ts30Spindle,.ts30Hub').forEach(node=>node.setAttribute('transform',`rotate(${a})`));
};
const status=document.querySelector('#status');if(status)new MutationObserver(refreshState).observe(status,{subtree:true,characterData:true,childList:true});
const oldReel=document.querySelector('#leftReel');if(oldReel)new MutationObserver(updateRotation).observe(oldReel,{attributes:true,attributeFilter:['transform']});
const rack=machine.querySelector('.ts23TapeRack');if(rack){rack.addEventListener('click',e=>{if(e.target.closest('.ts23Spine'))queueMicrotask(updateArt)});new MutationObserver(updateArt).observe(rack,{subtree:true,attributes:true,attributeFilter:['class']});}
window.addEventListener('focus',updateArt);window.addEventListener('drone-tape-state-sync',updateArt);
g.querySelector('.ts30CassetteHit').addEventListener('dblclick',e=>{if(!machine.classList.contains('ts23RackOpen'))return;e.preventDefault();e.stopPropagation();api.openRack(false)});
refreshState();updateRotation();updateArt();
window.DroneTS30Geometry=Object.freeze({assetLeft:P.assetLeft,assetRight:P.assetRight,driveLeft:P.left,driveRight:P.right,scale:k,cassetteX,cassetteY,width:w,height:h});
})();
