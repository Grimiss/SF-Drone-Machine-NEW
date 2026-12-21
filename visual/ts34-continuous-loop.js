/* TS34 — one closed visual tape loop, driven strictly by the legacy authoritative
   physical splice/position. Polyloop follows longest populated track display.
   No transport ownership, independent visual timer, or independent tape phase. */
(()=>{'use strict';
const NS='http://www.w3.org/2000/svg',svg=document.querySelector('#tapeSvg');
const mech=svg?.querySelector('.ts31Mechanism'), geo=window.DroneTS31Geometry;
if(!svg||!mech||!geo)return;
const create=(name,attrs={})=>{const n=document.createElementNS(NS,name);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v));return n};
// Restore the preferred TS32 moulded reel artwork — *entire* image rotates
// because the image stays inside TS31's existing authoritative reel nodes.
for(const node of mech.querySelectorAll('.ts31ReelRotation')){
 node.querySelector('.ts33CompleteReel')?.remove();
 const img=node.querySelector('.ts31ReelArtwork');if(img)img.style.display='';
}
// Remove all earlier presentation paths, NOT their authoritative read-only inputs.
for(const selector of ['.ts33ContinuousTransport','.ts31TapePath','.ts31TapeMotion','.ts32TapeTravel'])
 mech.querySelectorAll(selector).forEach(n=>n.remove());
const p=(x,y)=>({x:geo.origin.x+geo.scale*x,y:geo.origin.y+geo.scale*y});
const L=geo.model.leftDrive,R=geo.model.rightDrive,head=geo.head,erase=geo.erase,cap=geo.capstan;
const pt=a=>`${a.x.toFixed(3)} ${a.y.toFixed(3)}`;
const outerLeft=p(41,145),upperLeft=p(67,83),upperRight=p(379,83),outerRight=p(407,145);
const leftGuide=p(62,247),rightGuide=p(388,247);
const headContact={x:head.x,y:head.y-2*geo.scale};
const eraseContact={x:erase.x,y:erase.y-2*geo.scale};
const capContact={x:cap.x,y:cap.y+3*geo.scale};
// One single CLOSED path. Upper run passes the reel/guide region. Lower run
// engages erase and play/record head then the capstan/pinch contact point.
const d=[`M ${pt(headContact)}`,`L ${pt(capContact)}`,`L ${pt(rightGuide)}`,
 `Q ${pt(outerRight)} ${pt(outerRight)}`,`L ${pt(upperRight)}`,
 `Q ${R.x} ${R.y-42} ${R.x-25} ${R.y-40}`,
 `L ${L.x+25} ${L.y-40}`,`Q ${L.x} ${L.y-42} ${pt(upperLeft)}`,
 `L ${pt(outerLeft)}`,`Q ${pt(leftGuide)} ${pt(leftGuide)}`,
 `L ${pt(eraseContact)}`,`L ${pt(headContact)}`,'Z'].join(' ');
const g=create('g',{'class':'ts34ContinuousTape','pointer-events':'none'});
// A double-edged ribbon has physical width, instead of a lone software line.
const rim=create('path',{d,fill:'none',stroke:'#100e0c','stroke-width':'5.6','stroke-linecap':'butt','stroke-linejoin':'round'});
const ribbon=create('path',{d,fill:'none',stroke:'#332923','stroke-width':'4.4','stroke-linecap':'butt','stroke-linejoin':'round'});
const sheen=create('path',{d,fill:'none',stroke:'#625143','stroke-width':'0.7','stroke-opacity':'.50'});
const splice=create('path',{d,fill:'none',stroke:'#4677af','stroke-width':'4.4','stroke-linecap':'butt','class':'ts34BlueSplice'});
// Restrained moving material grain is carried by the ribbon, not a second path.
const grains=Array.from({length:5},()=>create('path',{fill:'none',stroke:'#817364','stroke-width':'.65','stroke-opacity':'.34','stroke-linecap':'round'}));
g.append(rim,ribbon,sheen,splice,...grains);
// Tape is physically INTERNAL: chassis behind, shell translucent window above,
// generated cassette reels / machine-engagement graphics above that.
const shell=mech.querySelector('.ts31Shell');if(!shell)return;
mech.insertBefore(g,shell);
const legacy=svg.querySelector('#openTapePath'),marker=svg.querySelector('#physicalSplice'),oldHead=svg.querySelector('#playHead');
if(!legacy||!marker||!oldHead)return;
const nearest=(path,x,y)=>{
 const total=path.getTotalLength();if(!(total>0))return 0;
 let best=0,err=Infinity;
 for(let i=0;i<=384;i++){
  const pos=total*i/384,q=path.getPointAtLength(pos),e=(q.x-x)**2+(q.y-y)**2;
  if(e<err){err=e;best=pos}
 }
 let step=total/384;
 for(let iteration=0;iteration<5;iteration++){
  for(let j=-6;j<=6;j++){
   const pos=((best+step*j/6)%total+total)%total,q=path.getPointAtLength(pos);
   const e=(q.x-x)**2+(q.y-y)**2;if(e<err){err=e;best=pos}
  }
  step/=4;
 }
 return best;
};
let previousPath='',legacyHeadAt=0,previousPhase=null;
const circumference=ribbon.getTotalLength(),headAt=nearest(ribbon,headContact.x,headContact.y);
const oldHeadX=Number(oldHead.getAttribute('x'))+Number(oldHead.getAttribute('width'))/2;
const oldHeadY=Number(oldHead.getAttribute('y'))+Number(oldHead.getAttribute('height'));
function refresh(){
 const transform=marker.getAttribute('transform')||'';
 const xy=transform.match(/translate\(\s*([-+\d.eE]+)[,\s]+([-+\d.eE]+)/);
 if(!xy)return;
 const pathString=legacy.getAttribute('d')||'';
 if(pathString!==previousPath){legacyHeadAt=nearest(legacy,oldHeadX,oldHeadY);previousPath=pathString}
 const originalLength=legacy.getTotalLength();if(!(originalLength>0))return;
 const markAt=nearest(legacy,Number(xy[1]),Number(xy[2]));
 const phase=((markAt-legacyHeadAt)%originalLength+originalLength)%originalLength/originalLength;
 const at=(headAt+phase*circumference)%circumference;
 // One embedded blue physical splice: crosses play head when Tape View does.
 const spliceLength=6.5;
 splice.setAttribute('stroke-dasharray',`${spliceLength} ${circumference-spliceLength}`);
 splice.setAttribute('stroke-dashoffset',String(-at));
 grains.forEach((grain,i)=>{
  const distance=(at+circumference*(i+1)/6)%circumference;
  const point1=ribbon.getPointAtLength(distance),point2=ribbon.getPointAtLength(Math.min(circumference,distance+3));
  grain.setAttribute('d',`M${pt(point1)}L${pt(point2)}`)
 });
 previousPhase=phase;
}
new MutationObserver(refresh).observe(marker,{attributes:true,attributeFilter:['transform']});
new MutationObserver(refresh).observe(legacy,{attributes:true,attributeFilter:['d']});
refresh();
window.DroneTS34ReadOnly=Object.freeze({leftAxis:L,rightAxis:R,head:headContact,
 get phase(){return previousPhase},get closedPath(){return d},get tapeLength(){return circumference},
 source:'physicalSplice via displayTapePosition/displayTapeLoop'});
})();
