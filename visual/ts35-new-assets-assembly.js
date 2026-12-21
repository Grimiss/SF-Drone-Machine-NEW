/* TS35: user-supplied, unmodified PNG assembly. Visual-only, read-only transport. */
(()=>{'use strict';
const NS='http://www.w3.org/2000/svg';
const svg=document.getElementById('tapeSvg'),machine=document.getElementById('droneMachine');
const rack=window.DroneTapeRackView;
if(!svg||!machine||!rack)return;
const SOURCE=Object.freeze({width:1860,height:1176,
 left:Object.freeze({x:550.77,y:531.81}),right:Object.freeze({x:1311.39,y:532.87}),
 labelBay:Object.freeze({x:946,y:183}),labelSize:Object.freeze({width:1485,height:141})});
// Parent is the ONLY displayed scale/translation. Its descendants keep source pixel dimensions.
// The known cassette-bay seat is measured in the existing 420x190 tapeSvg coordinates.
const BAY=Object.freeze({x:210,y:91,width:261});
const scale=BAY.width/SOURCE.width;
const origin={x:BAY.x-BAY.width/2,y:BAY.y-SOURCE.height*scale/2};
const make=(tag,attrs={},parent)=>{const node=document.createElementNS(NS,tag);
 for(const [key,value] of Object.entries(attrs))node.setAttribute(key,String(value));
 if(parent)parent.appendChild(node);return node};
const url=name=>`visual/drone-cassette-assets/${name}`;
const mechanismUrl=name=>`visual/drone-mechanism-assets/${name}`;
const group=make('g',{'class':'ts35NewCassette','aria-label':'Drone Machine cassette assembly with rotating reels, animated lower guide rollers and separate label overlay',role:'img'},svg);
const assembly=make('g',{'class':'ts35LocalAssembly',transform:`translate(${origin.x} ${origin.y}) scale(${scale})`},group);
// TS42: revised mechanism positions follow the latest user positioning mockup.
const mechanism=make('g',{'class':'ts42Mechanism','aria-hidden':'true'},assembly);
const part=(name,x,y,w,h,parent=mechanism,klass='')=>make('image',{href:mechanismUrl(`${name}.png`),x,y,width:w,height:h,'preserveAspectRatio':'none','class':klass},parent);
const heads={
 erase:{x:385,down:1198,up:1137,width:142,height:306},
 play:{x:818,down:1200,up:1138,width:224,height:298}
};
// Revised lower-right mechanism coordinates from latest user correction.
const lower={
 capstan:Object.freeze({x:1343,y:1068,width:80,height:80}),
 pinch:Object.freeze({x:1418,yDown:1242,yUp:1120,postWidth:74,postHeight:177,wheelCx:1383,wheelCyDown:1318,wheelCyUp:1235,wheelR:92,hubR:22})
};
const erase=make('g',{'class':'ts42Erase'},mechanism);const eraseImage=part('erase-head',heads.erase.x,0,heads.erase.width,heads.erase.height,erase);
const play=make('g',{'class':'ts42Play'},mechanism);part('play-record-head',heads.play.x,0,heads.play.width,heads.play.height,play);
const cap=part('capstan-face',lower.capstan.x,lower.capstan.y,lower.capstan.width,lower.capstan.height,mechanism,'ts42Capstan');
// Capstan central polished shaft to keep the face reading as a physical fixed spindle.
const capShaft=make('g',{'class':'ts42CapstanShaft',transform:`translate(${lower.capstan.x+lower.capstan.width/2} ${lower.capstan.y+lower.capstan.height/2})`},mechanism);
make('circle',{r:7,fill:'#d6d8d8',stroke:'#f3f4f4','stroke-width':1.8},capShaft);
make('ellipse',{cx:-2,cy:-2,rx:2,ry:3,fill:'#ffffff',opacity:'.55'},capShaft);
// Separate pinch roller components: translucent wheel rotates; supplied post remains stationary.
const pinchWheel=make('g',{'class':'ts42PinchWheel'},mechanism);
const wheelRotation=make('g',{'class':'ts42WheelRotation'},pinchWheel);
const pinchPost=make('g',{'class':'ts42PinchPost'},mechanism);
part('pinch-post',0,0,lower.pinch.postWidth,lower.pinch.postHeight,pinchPost,'ts42PinchPostImage');
function drawPinchWheel(parent,r,hubR){
 make('circle',{r:r+3,fill:'#0b0d0e',opacity:'.18'},parent);
 make('circle',{r,fill:'#707376',opacity:'.22',stroke:'#c8cccf','stroke-opacity':'.28','stroke-width':2},parent);
 make('circle',{r:r*0.72,fill:'#b6b8bb',opacity:'.18'},parent);
 make('circle',{r:hubR,fill:'#cfd1d3',opacity:'.78',stroke:'#f0f2f3','stroke-width':1.2},parent);
 make('ellipse',{cx:-r*0.18,cy:-r*0.22,rx:r*0.22,ry:r*0.15,fill:'#ffffff',opacity:'.12'},parent);
 make('path',{d:`M ${-r*0.1} ${-r*0.78} A ${r*0.84} ${r*0.84} 0 0 1 ${r*0.46} ${-r*0.64}`,
   stroke:'#575b5e','stroke-opacity':'.34','stroke-width':4.5,fill:'none','stroke-linecap':'round'},parent);
}
drawPinchWheel(wheelRotation,lower.pinch.wheelR,lower.pinch.hubR);
function setTranslate(node,x,y){node.setAttribute('transform',`translate(${x} ${y})`)}
function readRotation(id){const node=document.getElementById(id);const text=node?.getAttribute('transform')||'';
 const m=text.match(/rotate\(\s*([-+\d.eE]+)/);return m?Number(m[1]):0;}
// TS44: authoritative tapeSvg classes are written by updateTapeMechanism() from
// the real transport engine. The transient recording status message is NOT state.
// A record-engagement latch survives any switch from RECORDING to moving playback;
// it clears only once the mechanism reports stopped (or a deliberate STOP).
let recordEngagedUntilStop=false;
function updateMechanism(){
 const recording=svg.classList.contains('mechanismRecording');
 const moving=svg.classList.contains('mechanismMoving');
 const paused=svg.classList.contains('mechanismPaused');
 if(recording)recordEngagedUntilStop=true;
 else if(!moving&&!paused)recordEngagedUntilStop=false;
 const playEngaged=moving||paused||recording;
 const eraseMode=document.querySelector('[data-erase-head].active')?.dataset.eraseHead||'OFF';
 const eraseEngaged=recordEngagedUntilStop&&eraseMode!=='OFF';
 const eraseSrc=mechanismUrl(eraseMode==='MASKED'?'erase-head-masked.png':'erase-head.png');
 if(eraseImage.getAttribute('href')!==eraseSrc)eraseImage.setAttribute('href',eraseSrc);
 setTranslate(play,0,playEngaged?heads.play.up:heads.play.down);
 setTranslate(erase,0,eraseEngaged?heads.erase.up:heads.erase.down);
 const rollerY=playEngaged?lower.pinch.wheelCyUp:lower.pinch.wheelCyDown;
 setTranslate(pinchPost,lower.pinch.wheelCx-39,rollerY-43);
 setTranslate(pinchWheel,lower.pinch.wheelCx,rollerY);
 wheelRotation.setAttribute('transform',`rotate(${moving&&playEngaged?readRotation('leftReel'):0})`);
}
// Listen to the transport engine's actual visual telemetry, not an unused
// data-transport attribute and not status-message text.
new MutationObserver(updateMechanism).observe(svg,{attributes:true,attributeFilter:['class']});
document.querySelectorAll('[data-erase-head]').forEach(button=>button.addEventListener('click',()=>queueMicrotask(updateMechanism)));
// TS45 continuous physical tape: one path; no independent animation clock.
// Fixed mechanical contacts in the original (1860x1176) cassette coordinates.
// A continuous loop circles BOTH main reels, the lower guide rollers and the
// straight lower run. Transport only deforms contact areas of that same loop.
const tapeLayer=make('g',{'class':'ts45PhysicalTape','aria-hidden':'true'},assembly);
const guideRollerLayer=make('g',{'class':'ts51GuideRollers','aria-hidden':'true'},assembly);
const GUIDE_ASSET=Object.freeze({width:149,height:151,left:{x:145.5,y:974.5},right:{x:1566.5,y:974.5},radius:74.5});
function cassetteAssetUrl(name){return `visual/drone-cassette-assets/${name}`;}
function addGuideRoller(which){
 const cfg=GUIDE_ASSET[which];
 const g=make('g',{'class':`ts51GuideRoller ts51GuideRoller-${which}`},guideRollerLayer);
 make('image',{
   href:cassetteAssetUrl('cassette-roller.png'),
   x:-GUIDE_ASSET.width/2,y:-GUIDE_ASSET.height/2,width:GUIDE_ASSET.width,height:GUIDE_ASSET.height,
   'preserveAspectRatio':'none','class':'ts51GuideRollerImage'
 },g);
 setTranslate(g,cfg.x+GUIDE_ASSET.width/2,cfg.y+GUIDE_ASSET.height/2);
 return g;
}
const guideRollerLeft=addGuideRoller('left');
const guideRollerRight=addGuideRoller('right');
const TAPE_WIDTH=18; // one physical width for brown tape and blue splice
const tapePath=make('path',{'class':'ts45TapeBody',fill:'none','stroke':'#39271b','stroke-width':TAPE_WIDTH,'stroke-linejoin':'round','stroke-linecap':'round'},tapeLayer);
const tapeEdge=make('path',{'class':'ts45TapeEdge',fill:'none','stroke':'#75523b','stroke-opacity':'.66','stroke-width':1.4},tapeLayer);
const SPLICE_LENGTH=108; // cassette-local distance centred on the authoritative splice phase
const tapeGrain=make('path',{'class':'ts45TapeGrain',fill:'none','stroke':'#9b6b49','stroke-opacity':'.27','stroke-width':1.5,'stroke-dasharray':'3 26'},tapeLayer);
const splice=make('path',{'class':'ts45BlueSplice',fill:'none',stroke:'#3188c5','stroke-width':TAPE_WIDTH,'stroke-linecap':'butt'},tapeLayer);
let tapeState=null,headContactDistance=0,lastPathGeometry='';
const smooth=(a,b,p)=>a+(b-a)*p;
// Circular contact surfaces are mechanical constraints. The external tangents
// use the actual centres and radii, not freehand control points.
const REEL_L={x:SOURCE.left.x,y:SOURCE.left.y,r:211};
const REEL_R={x:SOURCE.right.x,y:SOURCE.right.y,r:211};
const GUIDE_L={x:220,y:1050,r:84};
const GUIDE_R={x:1641,y:1050,r:84};
const fmt=n=>Number(n.toFixed(3));
function exteriorTangent(a,b,side){
 const dx=b.x-a.x,dy=b.y-a.y,dist=Math.hypot(dx,dy);
 const k=(a.r-b.r)/dist,root=Math.sqrt(Math.max(0,1-k*k));
 const ux=dx/dist,uy=dy/dist;
 const nx=k*ux+side*uy*root,ny=k*uy-side*ux*root;
 return {from:{x:a.x+a.r*nx,y:a.y+a.r*ny},to:{x:b.x+b.r*nx,y:b.y+b.r*ny}};
}
// Return one clockwise circular wrap to the next constrained tangent point.
const arc=(c,p)=>`A ${fmt(c.r)} ${fmt(c.r)} 0 0 1 ${fmt(p.x)} ${fmt(p.y)}`;
const point=p=>`${fmt(p.x)} ${fmt(p.y)}`;
// TS50/TS55: a single transport line runs tangentially from lower guide to lower guide.
// STOP / PLAY / RECORD use the same tape geometry. The heads and pinch roller move up to meet it.
// The approved upper, reel and lower guide tangent geometry remains unchanged.
const LOWER_TAPE_Y = GUIDE_L.y + GUIDE_L.r;
function tapeD(_data){
 const rt=exteriorTangent(REEL_R,GUIDE_R,+1);
 const lt=exteriorTangent(GUIDE_L,REEL_L,+1);
 const lTop={x:REEL_L.x,y:REEL_L.y-REEL_L.r};
 const rTop={x:REEL_R.x,y:REEL_R.y-REEL_R.r};
 const rBottom={x:GUIDE_R.x,y:LOWER_TAPE_Y};
 const lBottom={x:GUIDE_L.x,y:LOWER_TAPE_Y};
 // The lower run is a continuous taut line. No state-specific Bézier humps.
 return `M ${point(lTop)} L ${point(rTop)} ${arc(REEL_R,rt.from)}
 L ${point(rt.to)} ${arc(GUIDE_R,rBottom)}
 L ${point(lBottom)} ${arc(GUIDE_L,lt.from)}
 L ${point(lt.to)} ${arc(REEL_L,lTop)} Z`;
}
function applyTape(data){
 if(!data||!Number.isFinite(data.phase)||!(data.length>0))return;
 tapeState=data;
 const d=tapeD(data);
 if(d!==lastPathGeometry){
   lastPathGeometry=d;
   tapePath.setAttribute('d',d);tapeEdge.setAttribute('d',d);tapeGrain.setAttribute('d',d);
   // The PLAY/RECORD head top is the common phase-zero synchronization point.
   try{
     const len=tapePath.getTotalLength(),target={x:932,y:LOWER_TAPE_Y};
     let distance=0,error=Infinity;
     for(let i=0;i<=512;i++){
       const at=len*i/512,p=tapePath.getPointAtLength(at),e=(p.x-target.x)**2+(p.y-target.y)**2;
       if(e<error){error=e;distance=at;}
     }
     headContactDistance=distance;
   }catch{}
 }
 try{
   const length=tapePath.getTotalLength();
   if(!(length>0))return;
   const at=((headContactDistance-data.phase*length)%length+length)%length;
   const moving=data.transport==='PLAYING'||data.transport==='RECORDING';
   const rollerTurns=(data.phase*length)/(2*Math.PI*GUIDE_ASSET.radius);
   const rollerAngle=rollerTurns*360;
   guideRollerLeft.setAttribute('transform',`translate(${GUIDE_ASSET.left.x+GUIDE_ASSET.width/2} ${GUIDE_ASSET.left.y+GUIDE_ASSET.height/2}) rotate(${moving?rollerAngle:rollerAngle})`);
   guideRollerRight.setAttribute('transform',`translate(${GUIDE_ASSET.right.x+GUIDE_ASSET.width/2} ${GUIDE_ASSET.right.y+GUIDE_ASSET.height/2}) rotate(${moving?rollerAngle:rollerAngle})`);
   // Sample a short section by actual SVG arc length, centered at phase zero.
   // It follows every existing wrap and shares exactly the magnetic tape width.
   // Separate wrapped segments at the path seam so no shortcut can be drawn.
   const start=at-SPLICE_LENGTH/2,segments=[];
   for(let i=0;i<=16;i++){
     const travelled=start+SPLICE_LENGTH*i/16;
     const normalized=((travelled%length)+length)%length;
     const p=tapePath.getPointAtLength(normalized);
     if(i===0 || Math.floor((start+SPLICE_LENGTH*(i-1)/16)/length)!==Math.floor(travelled/length)){
       segments.push(`M ${fmt(p.x)} ${fmt(p.y)}`);
     }else segments.push(`L ${fmt(p.x)} ${fmt(p.y)}`);
   }
   splice.setAttribute('d',segments.join(' '));
   tapeGrain.setAttribute('stroke-dashoffset',String(data.phase*length));
 }catch{}
}
svg.addEventListener('drone-physical-tape-phase',event=>applyTape(event.detail));
// No independent animation scheduler: the engine's normal mechanism updates
// supply live phase on every transport tick, and freeze on STOP/PAUSE.
const reelCenters=[SOURCE.left,SOURCE.right];
const reelImages=reelCenters.map((axis,i)=>{
 const rotation=make('g',{'class':'ts35RotatingReel','data-side':i,transform:`translate(${axis.x} ${axis.y})`},assembly);
 const img=make('image',{'class':'ts35ReelImage',href:url(`${i?'right':'left'}-reel.png`),x:-202,y:-202,width:404,height:404,'preserveAspectRatio':'none'},rotation);
 return {rotation,img,axis};
});
const shell=make('image',{'class':'ts35Shell',x:0,y:0,width:SOURCE.width,height:SOURCE.height,'preserveAspectRatio':'none'},assembly);
const label=make('image',{'class':'ts35Label',x:SOURCE.labelBay.x-SOURCE.labelSize.width/2,
 y:SOURCE.labelBay.y-SOURCE.labelSize.height/2,width:SOURCE.labelSize.width,
 height:SOURCE.labelSize.height,'preserveAspectRatio':'none'},assembly);
const hit=make('rect',{'class':'ts35CassetteHit',x:0,y:0,width:SOURCE.width,height:SOURCE.height,fill:'transparent'},assembly);

const condition=id=>id===0?'new':['new','worn','degraded'][(id-1)%3];
function updateSelection(){const id=rack.index();if(!Number.isInteger(id)||id<0||id>9)return;
 const srcShell=url(`shell-${condition(id)}.png`),srcLabel=url(`label-${String(id).padStart(2,'0')}.png`);
 if(shell.getAttribute('href')!==srcShell)shell.setAttribute('href',srcShell);
 if(label.getAttribute('href')!==srcLabel)label.setAttribute('href',srcLabel);
 label.setAttribute('display',id===0?'none':'inline');
}
function updateRotations(){reelImages.forEach((r,i)=>{
 const angle=readRotation(i?'rightReel':'leftReel');
 r.rotation.setAttribute('transform',`translate(${r.axis.x} ${r.axis.y}) rotate(${angle})`);
});updateMechanism();}
for(const id of ['leftReel','rightReel']){const el=document.getElementById(id);
 if(el)new MutationObserver(updateRotations).observe(el,{attributes:true,attributeFilter:['transform']});}
const rackNode=machine.querySelector('.ts23TapeRack');
if(rackNode){new MutationObserver(updateSelection).observe(rackNode,{subtree:true,attributes:true,attributeFilter:['class']});
 rackNode.addEventListener('click',e=>{if(e.target.closest('.ts23Spine'))queueMicrotask(updateSelection)});}
window.addEventListener('drone-tape-state-sync',updateSelection);
window.addEventListener('focus',updateSelection);
// A double-click is an inspection-lid action, never a rack/eject action.
 hit.addEventListener('dblclick',event=>{event.preventDefault();event.stopPropagation();
 if(!machine.classList.contains('ts23RackOpen'))window.DroneCassetteLidView?.toggle();});
updateSelection();updateRotations();updateMechanism();
// Request a snapshot of the current authoritative phase even if initially stopped.
if(typeof updateTapeMechanism==='function')updateTapeMechanism();
window.DroneTS35CassetteGeometry=Object.freeze({source:SOURCE,bay:BAY,scale,origin,
 get selected(){return rack.index()},get condition(){return condition(rack.index())}});
})();
