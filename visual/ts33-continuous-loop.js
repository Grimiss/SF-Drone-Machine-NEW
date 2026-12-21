/* TS33: read-only visual consumer of the existing physical splice and reel telemetry.
 * Polyloop ownership: #physicalSplice already comes from displayTapePosition() /
 * displayTapeLoop(), which select the longest populated Polyloop track.
 * Never owns transport, tape time, or splice timing. */
(()=>{'use strict';if(window.DroneTS34ReadOnly)return;
const NS='http://www.w3.org/2000/svg';
const svg=document.getElementById('tapeSvg');
const mech=svg?.querySelector('.ts31Mechanism');
const model=window.DroneTS31Geometry;
if(!svg||!mech||!model)return;
const el=(name,attrs={})=>{const e=document.createElementNS(NS,name);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,String(v));return e;};
// Reels are purpose-generated translucent moulded plastic, not wound tape packs.
// They are children of the existing TS31 reel-rotation nodes, so TS31's
// authoritative (left AND right) angle telemetry rotates the COMPLETE reels.
for(const node of mech.querySelectorAll('.ts31ReelRotation')){
 const old=node.querySelector('.ts31ReelArtwork');if(old)old.remove();
 const r=model.model.reelRadius*model.scale;
 const group=el('g',{'class':'ts33CompleteReel','data-side':node.dataset.side});
 group.appendChild(el('circle',{r:r-1,fill:'#c9cdc7','fill-opacity':'.81',stroke:'#f0f1e9','stroke-width':'1.2'}));
 for(let i=0;i<12;i++){
   // Twelve transparent-looking radial windows through the moulded outer ring.
   const a=i*30;
   group.appendChild(el('rect',{x:-2.05,y:-(r-2.3),width:4.1,height:6.9,rx:.7,
      transform:`rotate(${a})`,fill:'#222a27','fill-opacity':'.83',stroke:'#a2aaa2','stroke-width':'.27'}));
 }
 for(const rr of [r*.76,r*.54,r*.39])group.appendChild(el('circle',{r:rr,fill:'none',stroke:'#fafbf4','stroke-opacity':'.6','stroke-width':'.9'}));
 for(let i=0;i<6;i++)group.appendChild(el('path',{d:`M -2.0 -${r*.46} L 2.0 -${r*.46} L 3.0 -${r*.23} L -3.0 -${r*.23} Z`,transform:`rotate(${i*60})`,fill:'#e0e3dc',stroke:'#8b958e','stroke-width':'.35'}));
 group.appendChild(el('circle',{r:r*.24,fill:'#141917',stroke:'#dfe4dc','stroke-width':'.9'}));
 node.insertBefore(group,node.firstChild);
}
// Reuse a SINGLE geometric loop, with the physically exposed stretch crossing
// the erase, play/record and capstan/pinch-roller contact area.
const m=model.model, p=(x,y)=>({x:model.origin.x+model.scale*x,y:model.origin.y+model.scale*y});
const L=model.model.leftDrive,R=model.model.rightDrive;
const e=model.erase,h=model.head,c=model.capstan;
const a=p(82,254), b=p(362,254);
const upperY=L.y-32, lowerY=a.y;
const d=[`M ${h.x} ${h.y-2*model.scale}`,`L ${c.x} ${c.y+3*model.scale}`,
  `L ${b.x} ${lowerY}`,`Q ${R.x+37} ${R.y+8} ${R.x+28} ${upperY}`,
  `L ${L.x-28} ${upperY}`,`Q ${L.x-38} ${L.y+8} ${a.x} ${lowerY}`,
  `L ${e.x} ${e.y-2*model.scale}`,`Z`].join(' ');
const layer=el('g',{'class':'ts33ContinuousTransport','pointer-events':'none'});
const tape=el('path',{d,fill:'none',stroke:'#2a211b','stroke-width':2.05,'stroke-linejoin':'round','stroke-linecap':'round'});
const splice=el('path',{d,fill:'none',stroke:'#447dc0','stroke-width':2.5,'stroke-linecap':'butt','class':'ts33BlueSplice'});
layer.append(tape,splice);
const flecks=[0,1,2].map(()=>{const mark=el('path',{fill:'none',stroke:'#564538','stroke-width':'.9','stroke-opacity':'.7'});layer.append(mark);return mark;});
const shell=mech.querySelector('.ts31Shell');if(!shell)return;
mech.insertBefore(layer,shell);
const oldTape=mech.querySelector('.ts31TapePath'),oldMotion=mech.querySelector('.ts31TapeMotion'),oldTravel=mech.querySelector('.ts32TapeTravel');
for(const old of [oldTape,oldMotion,oldTravel])if(old)old.remove();
const legacy=svg.querySelector('#openTapePath'),legacySplice=svg.querySelector('#physicalSplice');
const legacyHead=svg.querySelector('#playHead');
if(!legacy||!legacySplice||!legacyHead)return;
// No approximate timer. The legacy physical splice is computed by
// updateTapeMechanism() from the same physical position and duration as the
// cassette display; in Polyloop this is the longest-track display position.
const nearest=(path,x,y)=>{
 const total=path.getTotalLength();if(!(total>0))return 0;
 let best=0,err=Infinity;
 for(let i=0;i<=256;i++){
  const s=total*i/256,pt=path.getPointAtLength(s),e=(pt.x-x)**2+(pt.y-y)**2;
  if(e<err){best=s;err=e}
 }
 let step=total/256;
 for(let n=0;n<4;n++){
  for(let j=-6;j<=6;j++){
   const s=((best+step*j/6)%total+total)%total,pt=path.getPointAtLength(s);
   const e=(pt.x-x)**2+(pt.y-y)**2;if(e<err){err=e;best=s}
  }
  step/=4;
 }
 return best;
};
const targetX=Number(legacyHead.getAttribute('x'))+Number(legacyHead.getAttribute('width'))/2;
const targetY=Number(legacyHead.getAttribute('y'))+Number(legacyHead.getAttribute('height'));
let cachedKey='',headDistance=0,lastPhase=null;
const dstLen=tape.getTotalLength();
const dstHead=nearest(tape,h.x,h.y-2*model.scale);
function refresh(){
 const xform=legacySplice.getAttribute('transform')||'';
 const mt=xform.match(/translate\(\s*([-+\d.eE]+)[,\s]+([-+\d.eE]+)/);
 if(!mt)return;
 const pathKey=legacy.getAttribute('d')||'';
 if(pathKey!==cachedKey){headDistance=nearest(legacy,targetX,targetY);cachedKey=pathKey}
 const len=legacy.getTotalLength();if(!(len>0))return;
 const legacyD=nearest(legacy,Number(mt[1]),Number(mt[2]));
 const phase=((legacyD-headDistance)%len+len)%len/len;
 const at=(dstHead+phase*dstLen)%dstLen;
 const blueSize=6.4;
 splice.setAttribute('stroke-dasharray',`${blueSize} ${Math.max(0,dstLen-blueSize)}`);
 splice.setAttribute('stroke-dashoffset',String(-at));
 // Three extremely subtle highlights tied to the SAME phase; no CSS clocks.
 flecks.forEach((f,i)=>{
   const location=((at+(i+1)*dstLen/4)%dstLen);
   const first=tape.getPointAtLength(location),last=tape.getPointAtLength(Math.min(dstLen,location+2.4));
   f.setAttribute('d',`M${first.x} ${first.y}L${last.x} ${last.y}`);
 });
 lastPhase=phase;
}
new MutationObserver(refresh).observe(legacySplice,{attributes:true,attributeFilter:['transform']});
new MutationObserver(refresh).observe(legacy,{attributes:true,attributeFilter:['d']});
refresh();
window.DroneTS33ReadOnly=Object.freeze({get phase(){return lastPhase},leftAxis:L,rightAxis:R,
  get legacySource(){return 'physicalSplice: displayTapePosition / displayTapeLoop'}});
})();
