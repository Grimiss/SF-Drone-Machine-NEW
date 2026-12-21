/* TS09: gesture-launched, bounded scope controllers; original scope/audio engines authoritative. */
(()=>{'use strict';
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const entries={},lastHit=[0,0,0,0],lastDotPositions=new WeakMap();
const cassetteSvg='<svg viewBox="0 0 52 36" width="100%" height="100%" aria-hidden="true"><rect x="2" y="3" width="48" height="30" rx="4" fill="#c9cccd" stroke="none"/><rect x="7" y="8" width="38" height="15" rx="2" fill="#24282a" stroke="none"/><circle cx="17" cy="15.5" r="5" fill="#d7d9da" stroke="none"/><circle cx="35" cy="15.5" r="5" fill="#d7d9da" stroke="none"/><circle cx="17" cy="15.5" r="2.1" fill="#24282a"/><circle cx="35" cy="15.5" r="2.1"/><path d="M12 27H40M22 27L24 24H28L30 27" fill="none" stroke="#505658" stroke-width="1.5"/></svg>';
// TS20: reel has grey body, black tape-window cutouts and a genuinely clear spindle hole.
const reelSvg='<svg viewBox="0 0 100 100" width="100%" height="100%" aria-hidden="true"><defs><mask id="ts20-reel-centre"><rect width="100" height="100" fill="white"/><circle cx="50" cy="50" r="13.5" fill="black"/></mask></defs><g mask="url(#ts20-reel-centre)"><circle cx="50" cy="50" r="48" fill="#c9cccd"/><path d="M40 13Q40 8 46 8H54Q60 8 60 13L63 34Q50 29 37 34Z" fill="#080a0b"/><path d="M83 72Q88 75 84 81L78 89Q74 94 68 90L53 76Q66 68 69 57Z" fill="#080a0b" transform="rotate(-4 50 50)"/><path d="M17 72Q12 75 16 81L22 89Q26 94 32 90L47 76Q34 68 31 57Z" fill="#080a0b" transform="rotate(4 50 50)"/></g></svg>';
function mount(key,selector,svg){
 const canvas=document.querySelector(selector);if(!canvas)return;
 const parent=canvas.parentElement,panel=canvas.closest('[data-scope-module]'),overlay=document.createElement('div'),icon=document.createElement('div');
 overlay.className='scope-gesture-crt-window';icon.className='scope-gesture-icon '+key;
 icon.setAttribute('role','img');icon.setAttribute('aria-label',key==='reel'?'Throw reel to move filter lines':'Throw cassette to deflect delay LEDs');
 if(svg)icon.innerHTML=svg;overlay.append(icon);parent.append(overlay);
 const inf=document.createElement('button');inf.type='button';inf.className='scope-icon-inf';inf.textContent='INF OFF';inf.setAttribute('aria-label',key.toUpperCase()+' infinite bouncing');inf.setAttribute('aria-pressed','false');panel.append(inf);
 const speedWrap=document.createElement('label');speedWrap.className='scope-icon-speed';speedWrap.innerHTML='<span>SPEED</span><input type="range" min="2" max="200" step="1" value="100" aria-label="Icon travel speed">';panel.append(speedWrap);
 const speedInput=speedWrap.querySelector('input');
 const o={canvas,parent,overlay,panel,icon,inf,speedWrap,speedInput,speed:1,x:.5,y:.5,vx:0,vy:0,drag:false,launched:false,infinite:false,history:[],lastX:.5,lastY:.5};entries[key]=o;
 speedInput.addEventListener('input',()=>{const next=Number(speedInput.value)/100,ratio=next/o.speed;o.vx*=ratio;o.vy*=ratio;o.speed=next});
 inf.addEventListener('click',e=>{e.stopPropagation();o.infinite=!o.infinite;inf.classList.toggle('active',o.infinite);inf.textContent=o.infinite?'INF ON':'INF OFF';inf.setAttribute('aria-pressed',String(o.infinite));});
 function pos(e){const r=canvas.getBoundingClientRect(),rx=icon.offsetWidth/(2*Math.max(1,r.width)),ry=icon.offsetHeight/(2*Math.max(1,r.height));return{x:clamp((e.clientX-r.left)/Math.max(1,r.width),rx,1-rx),y:clamp((e.clientY-r.top)/Math.max(1,r.height),ry,1-ry),t:performance.now()}}
 function beginGesture(e,target){if(e.button!==undefined&&e.button!==0)return;e.preventDefault();e.stopPropagation();const q=pos(e);o.drag=true;o.launched=false;o.vx=o.vy=0;o.x=q.x;o.y=q.y;o.lastX=q.x;o.lastY=q.y;o.history=[q];target.setPointerCapture(e.pointerId)}
 icon.addEventListener('pointerdown',e=>beginGesture(e,icon));
 // Like EFEXASCOPE: a click anywhere on the CRT teleports the icon and begins a new throw.
 canvas.addEventListener('pointerdown',e=>{if(key==='cassette'&&e.defaultPrevented)return;beginGesture(e,canvas)});
 icon.addEventListener('pointermove',e=>{if(!o.drag)return;e.preventDefault();e.stopPropagation();const q=pos(e);o.x=q.x;o.y=q.y;o.history.push(q);o.history=o.history.slice(-12)});
 function release(e){if(!o.drag)return;e.preventDefault();e.stopPropagation();const q=pos(e);o.drag=false;
  const old=o.history.findLast?.(v=>q.t-v.t>=35)||o.history[0]||q;
  const dt=Math.max(.025,(q.t-old.t)/1000);o.vx=clamp((q.x-old.x)/dt,-2.6,2.6)*o.speed;o.vy=clamp((q.y-old.y)/dt,-2.6,2.6)*o.speed;
  o.launched=Math.hypot(o.vx,o.vy)/Math.max(.02,o.speed)>.075;if(!o.launched)o.vx=o.vy=0;
  try{if(icon.hasPointerCapture(e.pointerId))icon.releasePointerCapture(e.pointerId);if(canvas.hasPointerCapture(e.pointerId))canvas.releasePointerCapture(e.pointerId)}catch{}
 }
 icon.addEventListener('pointerup',release);icon.addEventListener('pointercancel',release);
 canvas.addEventListener('pointermove',e=>{if(!o.drag||!canvas.hasPointerCapture(e.pointerId))return;e.preventDefault();const q=pos(e);o.x=q.x;o.y=q.y;o.history.push(q);o.history=o.history.slice(-12)});
 canvas.addEventListener('pointerup',release);canvas.addEventListener('pointercancel',release);
 return o;
}
mount('reel','[data-scope-module="oscifilter"] canvas[data-kind="osc"]',reelSvg);
mount('cassette','[data-scope-module="modoscope"] canvas[data-kind="modo"]',cassetteSvg);
let previous=performance.now();
function frame(now){requestAnimationFrame(frame);const dt=clamp((now-previous)/1000,.001,.05);previous=now;
 for(const [key,o] of Object.entries(entries)){
  const r=o.canvas.getBoundingClientRect(),pr=o.parent.getBoundingClientRect();if(r.width<1||r.height<1){o.icon.style.display='none';o.inf.style.display='none';o.speedWrap.style.display='none';continue}
  o.icon.style.display='block';o.inf.style.display='block';o.speedWrap.style.display='flex';
  // Keep the collision viewport identical to the visible canvas, including
  // when expanded layout, CSS scaling or a scope's parent grid changes.
  const sx=o.parent.clientWidth/Math.max(1,pr.width),sy=o.parent.clientHeight/Math.max(1,pr.height);
  o.overlay.style.left=((r.left-pr.left)*sx)+'px';o.overlay.style.top=((r.top-pr.top)*sy)+'px';
  o.overlay.style.width=(r.width*sx)+'px';o.overlay.style.height=(r.height*sy)+'px';
  const rx=o.icon.offsetWidth/(2*r.width),ry=o.icon.offsetHeight/(2*r.height);
  if(!o.drag&&o.launched){o.x+=o.vx*dt;o.y+=o.vy*dt;
   if(o.x<=rx){o.x=rx;o.vx=Math.abs(o.vx)}if(o.x>=1-rx){o.x=1-rx;o.vx=-Math.abs(o.vx)}
   if(o.y<=ry){o.y=ry;o.vy=Math.abs(o.vy)}if(o.y>=1-ry){o.y=1-ry;o.vy=-Math.abs(o.vy)}
   if(!o.infinite){const damping=Math.exp(-1.15*dt);o.vx*=damping;o.vy*=damping;if(Math.hypot(o.vx*r.width,o.vy*r.height)<2){o.vx=o.vy=0;o.launched=false}}
  }
  o.x=clamp(o.x,rx,1-rx);o.y=clamp(o.y,ry,1-ry);
  o.icon.style.left=(o.x*o.overlay.clientWidth)+'px';o.icon.style.top=(o.y*o.overlay.clientHeight)+'px';
  // Bezel controls use fixed panel geometry, never the animated canvas coordinates.
  if(key==='reel'&&(o.drag||o.launched)&&typeof window.__scopeStrike==='function'){
   const dx=o.x-o.lastX,dy=o.y-o.lastY,speed=Math.hypot(dx*r.width,dy*r.height)/dt;
   for(let i=0;i<4;i++){
    if(window.__scopeAuxActive?.(i,1)===false)continue;const g=window.__scopeTraceState?.()?.[i],base=(i+1)*r.height/5-(Number(g?.y)||0)*r.height*.12;
    const from=o.lastY*r.height,to=o.y*r.height;
    if(Math.min(from,to)-o.icon.offsetHeight/2<=base&&Math.max(from,to)+o.icon.offsetHeight/2>=base&&now-lastHit[i]>95&&speed>5){
     const factor=clamp(speed/180,.08,1.8);window.__scopeStrike(i,{x:clamp((dx/dt)*factor,-2,2),y:clamp((-dy/dt)*factor,-2,2)});lastHit[i]=now;
    }
   }
  }
  o.lastX=o.x;o.lastY=o.y;
 }
}
requestAnimationFrame(frame);
window.SoundFactoryScopeIcons={
 collideDelometerDots(dots){const o=entries.cassette;if(!o||!dots)return;
  const r=o.canvas.getBoundingClientRect();if(r.width<1||r.height<1)return;
  // Swept moving-rectangle collision in the same normalized coordinates as the LEDs.
  // The icon's visible box, not its glow, is the solid obstacle. LED centres
  // remain outside it with an extra LED radius and a small separation epsilon.
  const rx=(o.icon.offsetWidth/2+5)/r.width,ry=(o.icon.offsetHeight/2+5)/r.height;
  const ox=o.x,oy=o.y,px=o.previousCollisionX??ox,py=o.previousCollisionY??oy;
  for(const dot of dots){if(!dot||!dot.active)continue;
   const prior=lastDotPositions.get(dot)||{x:dot.x,y:dot.y};
   const sx=prior.x-px,sy=prior.y-py,ex=dot.x-ox,ey=dot.y-oy;
   const vx=ex-sx,vy=ey-sy;
   let tEnter=0,tExit=1,normalX=0,normalY=0,hit=false;
   if(Math.abs(sx)<rx&&Math.abs(sy)<ry){hit=true}
   else{
    let valid=true;
    for(const [start,delta,extent,axis] of [[sx,vx,rx,'x'],[sy,vy,ry,'y']]){
     if(Math.abs(delta)<1e-9){if(Math.abs(start)>extent)valid=false;continue}
     const t1=(-extent-start)/delta,t2=(extent-start)/delta;
     const enter=Math.min(t1,t2),leave=Math.max(t1,t2);
     if(enter>tEnter){tEnter=enter;normalX=axis==='x'?(delta>0?-1:1):0;normalY=axis==='y'?(delta>0?-1:1):0}
     tExit=Math.min(tExit,leave);
    }
    hit=valid&&tEnter<=tExit&&tEnter<=1&&tExit>=0;
   }
   if(!hit){lastDotPositions.set(dot,{x:dot.x,y:dot.y});continue}
   if(!normalX&&!normalY){
    const penetrationX=rx-Math.abs(ex),penetrationY=ry-Math.abs(ey);
    if(penetrationX<penetrationY)normalX=ex<0?-1:1;
    else normalY=ey<0?-1:1;
   }
   const epsilon=.003;
   if(normalX){dot.x=clamp(ox+normalX*(rx+epsilon),.005,.995)}
   else{dot.y=clamp(oy+normalY*(ry+epsilon),.005,.995)}
   // Reflect the LED's velocity relative to the moving cassette wall.
   const relativeX=(dot.vx||0)-o.vx,relativeY=(dot.vy||0)-o.vy;
   const approach=relativeX*normalX+relativeY*normalY;
   const impulse=Math.max(0,-approach*1.85)+Math.max(0,o.vx*normalX+o.vy*normalY)*.5;
   dot.vx=clamp((dot.vx||0)+normalX*impulse+o.vx*.15,-3,3);
   dot.vy=clamp((dot.vy||0)+normalY*impulse+o.vy*.15,-3,3);
   dot.cassetteDeflected=true;
   lastDotPositions.set(dot,{x:dot.x,y:dot.y});
  }
  o.previousCollisionX=ox;o.previousCollisionY=oy;
  },
 debugState(){return Object.fromEntries(Object.entries(entries).map(([key,o])=>[key,{x:o.x,y:o.y,vx:o.vx,vy:o.vy,launched:o.launched,infinite:o.infinite}]))}
};
})();
