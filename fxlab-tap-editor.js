/* FX Lab v1.3b — six-ball PHYSICS instrument, embedded in MULTI-DELAY. */
(function(){'use strict';
const api=window.DroneFXLabAccess,phy=window.DroneFXBallPhysics;
if(!api||!phy)return;
const colors=['#dcad71','#8ec7c0','#b0a3e3','#e9988b','#a4d698','#f1cf79'];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),R=phy.R;
// MD-02b: the previous slider exceeded its usable audio-modulation rate.
// New 100% is exactly the old 40% physics speed, with the same slow minimum.
// The entire slider is now the musical/low-glitch portion of the old range.
const MAX_BALL_SPEED=0.02*Math.pow(50,40/50);
const speedFromSlider=p=>0.02*Math.pow(50,(clamp(Number(p)||0,0,100)*0.4)/50);
const sliderFromSpeed=s=>clamp(100*Math.log(clamp(Number(s)||0.02,0.02,MAX_BALL_SPEED)/0.02)/Math.log(MAX_BALL_SPEED/0.02),0,100);
const controllers=new Map();
function controller(track){if(controllers.has(track))return controllers.get(track);
 const s=api.read(track).effects['MULTI-DELAY'],state=s.physics;
 // Older sessions retain original per-tap feedback via the migration layer.
 const c={track,state:api.motionState?.(track)||state,panel:null,held:-1,lastTime:performance.now(),lastSave:performance.now(),drag:null,trails:Array.from({length:6},()=>[]),override:null};
 controllers.set(track,c);
 function tick(){const current=api.motionState?.(track);if(current&&current!==c.state)syncTrack(track,{effects:{'MULTI-DELAY':{physics:current}}});
  const state=c.state;const now=performance.now(),elapsed=clamp((now-c.lastTime)/1000,0,.1);c.lastTime=now;
  const v=state.balls;
  if(!state.frozen){
   // Real velocities persist after a throw or collision, even when the editor is closed.
   // Keep bounded substeps independent from GUI painting rate.
   const sim=elapsed*state.speed,steps=Math.max(1,Math.ceil(sim/.016));
   for(let n=0;n<steps;n++)phy.step(v,sim/steps,c.held);
  }
  api.driveDelay(track,v,state);
  if(c.panel?.isConnected&&!c.panel.closest('[hidden]'))paint(c);
  if(now-c.lastSave>3000){c.lastSave=now;api.saveMotion?.();}
 }
 c.timer=setInterval(tick,40);return c;
}
// Visual-only comet renderer. One canvas, no filters/shadowBlur and no per-frame DOM segments.
// Reuses each ball's bounded history; it cannot affect the physics or delay DSP.
function paintComets(c){
 const canvas=c.panel?.querySelector('.sfTapTrails');if(!canvas)return;
 const box=canvas.getBoundingClientRect();if(!box.width||!box.height)return;
 const dpr=Math.min(2,window.devicePixelRatio||1),w=box.width,h=box.height;
 const pw=Math.round(w*dpr),ph=Math.round(h*dpr);
 if(canvas.width!==pw||canvas.height!==ph){canvas.width=pw;canvas.height=ph;}
 const ctx=canvas.getContext('2d');if(!ctx)return;
 ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);
 ctx.lineCap='round';ctx.lineJoin='round';
 for(let i=0;i<6;i++){
  const history=c.trails[i];if(history.length<2)continue;
  const color=colors[i];
  // Layered wide halo, coloured body and concentrated luminous core.
  // Width and alpha grow smoothly towards the ball, avoiding hard endings.
  for(let j=1;j<history.length;j++){
   const age=j/(history.length-1),fade=Math.pow(age,1.65);
   const a=history[j-1],b=history[j];
   const x1=a[0]*w,y1=a[1]*h,x2=b[0]*w,y2=b[1]*h;
   // Skip zero-length strokes so motionless balls do not build glowing discs.
   if(Math.abs(x2-x1)+Math.abs(y2-y1)<0.015)continue;
   ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);
   ctx.strokeStyle=color;ctx.globalAlpha=0.12*fade;ctx.lineWidth=3+18*fade;ctx.stroke();
   ctx.globalAlpha=0.35*fade;ctx.lineWidth=1.5+10*fade;ctx.stroke();
   ctx.globalAlpha=0.92*fade;ctx.lineWidth=0.45+4.8*fade;ctx.stroke();
  }
 }
 ctx.globalAlpha=1;
}
function paint(c){const panel=c.panel;if(!panel||!panel.isConnected)return;
 for(let i=0;i<6;i++){
  const b=c.state.balls[i],ball=panel.querySelector(`[data-ball="${i}"]`);
  ball.style.left=`${b.x*100}%`;ball.style.top=`${(1-b.y)*100}%`;
  const history=c.trails[i];
  // More history produces a long soft tail even at the approved 0.02× speed.
  history.push([b.x,1-b.y]);if(history.length>36)history.shift();
 }
 paintComets(c);
 const freeze=panel.querySelector('.sfTapFreeze');
 freeze.textContent=c.state.frozen?'UNFREEZE':'FREEZE';
 freeze.classList.toggle('frozen',c.state.frozen);
 panel.querySelector('.sfTapMode').textContent=c.state.frozen?'FROZEN':'LIVE';
}
function attach(card,track){const c=controller(track);const panel=document.createElement('section');panel.className='sfTapInline';panel.setAttribute('aria-label','Six-ball physics stereo delay');
 panel.innerHTML=`<div class="sfTapHelp">SIX-BALL PHYSICS · PAN ↔ / FEEDBACK ↕</div>
 <div class="sfTapPlane" role="group" aria-label="Throw six delay balls inside square XY area">
 <canvas class="sfTapTrails" aria-hidden="true"></canvas></div>
 <div class="sfTapMotion"><button class="sfTapFreeze" type="button" title="Hold ball positions and resume their velocities">FREEZE</button><button class="sfTapReset" type="button" title="Restore initial ball arrangement without affecting delay buffers">RESET</button><strong class="sfTapMode">LIVE</strong></div>
 <label class="sfTapSpeed"><span>EVOLUTION SPEED</span><input type="range" min="0" max="100" step="0.1" value="50" aria-label="Six-ball physics speed"><output>50%</output></label>`;
 card.append(panel);c.panel=panel;
 const plane=panel.querySelector('.sfTapPlane');
 function point(e){const r=plane.getBoundingClientRect();return {x:clamp((e.clientX-r.left)/r.width,R,1-R),y:clamp(1-(e.clientY-r.top)/r.height,R,1-R)};}
 for(let i=0;i<6;i++){
  const ball=document.createElement('button');ball.className='sfTapBall';ball.type='button';ball.dataset.ball=i;ball.style.setProperty('--tap-color',colors[i]);ball.textContent=i+1;ball.setAttribute('aria-label',`Throw delay ball ${i+1}; horizontal pan, vertical feedback`);
  ball.addEventListener('pointerdown',e=>{if(e.button!==0)return;e.preventDefault();e.stopPropagation();c.held=i;const p=point(e);c.drag={id:e.pointerId,i,frozen:c.state.frozen,recent:[[performance.now(),p]]};ball.setPointerCapture(e.pointerId);c.state.balls[i].x=p.x;c.state.balls[i].y=p.y;});
  ball.addEventListener('pointermove',e=>{if(c.drag?.id!==e.pointerId||c.drag.i!==i)return;const p=point(e),b=c.state.balls[i];b.x=p.x;b.y=p.y;c.drag.recent.push([performance.now(),p]);c.drag.recent=c.drag.recent.filter(v=>performance.now()-v[0]<130);});
  const release=e=>{if(c.drag?.id!==e.pointerId||c.drag.i!==i)return;const arr=c.drag.recent,b=c.state.balls[i];if(!c.drag.frozen&&arr.length>1){const a=arr[0],z=arr[arr.length-1],dt=Math.max(.02,(z[0]-a[0])/1000);b.vx=clamp((z[1].x-a[1].x)/dt,-.75,.75);b.vy=clamp((z[1].y-a[1].y)/dt,-.75,.75);}c.drag=null;c.held=-1;api.saveMotion?.();};
  ball.addEventListener('pointerup',release);ball.addEventListener('pointercancel',release);plane.append(ball);
 }
 const speed=panel.querySelector('.sfTapSpeed input');speed.value=sliderFromSpeed(c.state.speed);
 speed.addEventListener('input',e=>{c.state.speed=speedFromSlider(Number(e.target.value));panel.querySelector('.sfTapSpeed output').textContent=Number(e.target.value).toFixed(0)+'%';api.saveMotion?.();});
 panel.querySelector('.sfTapSpeed output').textContent=Number(speed.value).toFixed(0)+'%';
 panel.querySelector('.sfTapReset').onclick=()=>{
  // Isolated visual/physics reset. Never clear delay buffers or alter audio algorithms.
  const initial=[[-.65,.32,.15,.12],[.4,.75,-.14,.16],[0,.55,.18,-.13],[-.25,.22,.11,.17],[.5,.45,-.17,-.12],[.8,.85,-.13,-.18]];
  c.drag=null;c.held=-1;
  initial.forEach(([x,y,vx,vy],i)=>Object.assign(c.state.balls[i],{x:clamp((x+1)/2,R,1-R),y:clamp(y,R,1-R),vx:0,vy:0}));
  c.trails.forEach(t=>t.length=0);
  api.driveDelay?.(track,c.state.balls,c.state);api.saveMotion?.();paint(c);
 };
 panel.querySelector('.sfTapFreeze').onclick=()=>{
  c.state.frozen=!c.state.frozen;
  // No velocity reset: unfreeze resumes trajectories at exactly the held position.
  api.saveMotion?.();paint(c);
 };
 paint(c);return panel;
}
function syncTrack(i,raw){const c=controllers.get(i);if(!c)return;const next=raw?.effects?.['MULTI-DELAY']?.physics;if(next&&next!==c.state){c.state=next;c.trails.forEach(t=>t.length=0);c.override=null;}}
window.DroneFXTapEditor=Object.freeze({attach,controllers,syncTrack,speedFromSlider,sliderFromSpeed});
})();
