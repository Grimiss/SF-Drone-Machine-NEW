/* FX-IE-03: persistent gesture-driven motion for five interactive mechanisms. FX DSP and Multi-Delay untouched. */
(function(){'use strict';
const api=window.DroneFXLabAccess,lib=window.DroneFXLabPhase1,P=window.SFEvolutionPhysics;
if(!api||!lib||!P)return;
const {TAU,clamp,angleDelta,recentVelocity,rotor,spring,advanceRotor,advanceSpring}=P;
let lastGlobalSave=performance.now();
const controllers=new Map(),rotary=new Set(['PHASE / FLANGE','CHORUS','TAPE SATURATION']);
const mapping={
 'PHASE / FLANGE':['RATE','DEPTH','BLEND'],
 'REVERB':['SIZE','COLOUR','DAMP'],
 'CHORUS':['RATE','DEPTH'],
 'TAPE SATURATION':['DRIVE','COMP','TONE'],
 'TREMOLO':['RATE','DEPTH','STEREO']
};
const tuning={
 'PHASE / FLANGE':{rate:23,depth:22,blend:9},
 'REVERB':{size:22,colour:23,damp:23},
 'CHORUS':{rate:20,depth:26},
 'TAPE SATURATION':{drive:9,comp:9,tone:4},
 'TREMOLO':{rate:24,depth:27,stereo:22}
};
function createMotion(name,saved){const n=name==='CHORUS'?3:name==='TAPE SATURATION'?2:1;
 const items=Array.from({length:n},(_,i)=>rotary.has(name)?rotor(saved?.items?.[i]||{angle:i*TAU/n,omega:(i%2?-1:1)*.15}):spring(saved?.items?.[i]));
 return {items,phase:Number.isFinite(saved?.phase)?saved.phase:0};
}
function controller(name){if(controllers.has(name))return controllers.get(name);
 const state=api.evolutionState(name);if(!state)return null;
 const c={name,state,panel:null,held:-1,pointerId:null,history:[],last:performance.now(),lastSave:performance.now(),displayValues:null,motion:createMotion(name,state.motion),lastApplied:null,manualUntil:0,resumeFrom:null,resumeElapsed:0};
 controllers.set(name,c);c.timer=setInterval(()=>tick(c),60);return c;
}
function persist(c){c.state.motion={phase:c.motion.phase,items:c.motion.items.map(x=>({...x}))};api.saveEvolution();}
function apply(c,values){const clean={};for(const [k,v] of Object.entries(values))if(k in c.state.values)clean[k]=clamp(v,0,100);
 if(!Object.keys(clean).length)return;c.lastApplied=clean;c.displayValues=clean;api.driveEvolution(c.name,clean);syncDisplay(c);
}
function derive(c){const st=c.state,m=c.motion.items,v=st.values,t=tuning[c.name];
 if(c.name==='PHASE / FLANGE'){
  const a=m[0];return {RATE:clamp(v.RATE+Math.min(1,Math.abs(a.omega)/4)*t.rate+Math.sin(a.angle)*t.rate*.18,0,100),DEPTH:clamp(v.DEPTH+(a.radius-.62)*t.depth,0,100),BLEND:clamp(v.BLEND+Math.sin(a.angle*.7)*t.blend,0,100)};
 }
 if(c.name==='CHORUS'){
  const sum=m.reduce((x,p)=>x+Math.abs(p.omega),0)/m.length;
  const spread=Math.sqrt(m.reduce((x,p)=>x+Math.pow(Math.sin(p.angle)-Math.sin(m[0].angle),2),0)/m.length);
  return {RATE:clamp(v.RATE+Math.min(1,sum/3)*t.rate,0,100),DEPTH:clamp(v.DEPTH+spread*t.depth*.55+Math.sin(m[1].angle-m[2].angle)*t.depth*.15,0,100)};
 }
 if(c.name==='TAPE SATURATION')return {DRIVE:clamp(v.DRIVE+Math.sin(m[0].angle)*t.drive*.55+Math.min(1,Math.abs(m[0].omega)/5)*t.drive*.45,0,100),COMP:clamp(v.COMP+Math.sin(m[1].angle)*t.comp*.55+Math.min(1,Math.abs(m[1].omega)/5)*t.comp*.45,0,100),TONE:clamp(v.TONE+Math.sin(m[0].angle-m[1].angle)*t.tone,0,100)};
 if(c.name==='REVERB'){const s=m[0];return {SIZE:clamp(v.SIZE-s.y*t.size,0,100),COLOUR:clamp(v.COLOUR+s.x*t.colour,0,100),DAMP:clamp(v.DAMP+s.y*t.damp,0,100)};}
 const s=m[0];return {RATE:clamp(v.RATE+s.x*t.rate,0,100),DEPTH:clamp(v.DEPTH-s.y*t.depth,0,100),STEREO:clamp(v.STEREO+(s.x-s.y)*t.stereo*.5,0,100)};
}
function syncDisplay(c){if(!c.panel?.isConnected||c.panel.closest('[hidden]'))return;
 const card=c.panel.closest('.sfFxModule');if(!card)return;
 for(const [key,value] of Object.entries(c.displayValues||c.state.values)){
  const input=Array.from(card.querySelectorAll('.sfFxParams input[type="range"]')).find(x=>x.getAttribute('aria-label')?.endsWith(' '+key)||(key==='DAMP'&&x.getAttribute('aria-label')?.endsWith(' DAMPING')));
  if(input&&document.activeElement!==input){input.value=String(Math.round(value));const out=input.closest('label')?.querySelector('output');if(out)out.textContent=Math.round(value)+'%';}
 }
}
function tick(c){const updated=api.evolutionState(c.name);if(updated&&updated!==c.state){c.state=updated;c.motion=createMotion(c.name,updated.motion);}
 const st=c.state,now=performance.now(),dt=clamp((now-c.last)/1000,0,.15);c.last=now;
 if(!st.frozen&&!st.stopped&&st.speed>0){const steps=Math.max(1,Math.ceil(dt/.025)),h=dt/steps;for(let j=0;j<steps;j++){
   c.motion.phase+=h*(.12+st.speed*.012);
   c.motion.items.forEach((p,i)=>{if(i===c.held)return;if(rotary.has(c.name))advanceRotor(p,h,st.speed,c.motion.phase,i);else advanceSpring(p,h,st.speed,c.motion.phase,i);});
  }}
 if(c.held<0 || c.name==='CHORUS'||c.name==='TAPE SATURATION'){
  // Held rotary element remains under the pointer; independent elements continue in LIVE mode.
  if(!st.frozen && !st.stopped && (st.speed>0||now<c.manualUntil)){let values=derive(c);if(c.resumeFrom){c.resumeElapsed+=dt;const f=clamp(c.resumeElapsed/1.4,0,1),ease=f*f*(3-2*f);values=Object.fromEntries(Object.entries(values).map(([k,v])=>[k,c.resumeFrom[k]===undefined?v:c.resumeFrom[k]*(1-ease)+v*ease]));if(f>=1)c.resumeFrom=null;}apply(c,values);}
 }
 if(now-lastGlobalSave>=6000){lastGlobalSave=now;for(const other of controllers.values())other.state.motion={phase:other.motion.phase,items:other.motion.items.map(x=>({...x}))};api.saveEvolution();}
 if(c.panel?.isConnected&&!c.panel.closest('[hidden]'))paint(c);
}
function paint(c){const canvas=c.panel?.querySelector('canvas');if(!canvas)return;const rect=canvas.getBoundingClientRect(),w=rect.width,h=rect.height;if(!w||!h)return;
 const dpr=Math.min(2,devicePixelRatio||1);if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);}
 const g=canvas.getContext('2d');if(!g)return;g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,w,h);
 const cx=w/2,cy=h/2,r=Math.min(w*.43,h*.43),v=c.displayValues||c.state.values,m=c.motion.items;
 g.strokeStyle='#365b4c';g.lineWidth=1;for(let i=1;i<=3;i++){g.beginPath();g.arc(cx,cy,r*i/3,0,TAU);g.stroke();}
 if(c.name==='PHASE / FLANGE'){
  const a=m[0].angle,open=m[0].radius;g.strokeStyle='#b99155';g.lineWidth=2;
  for(let i=0;i<8;i++){const q=a+i*TAU/8;g.beginPath();g.moveTo(cx+Math.cos(q)*r*.17,cy+Math.sin(q)*r*.17);g.lineTo(cx+Math.cos(q+open)*r*.88,cy+Math.sin(q+open)*r*.88);g.stroke();}g.beginPath();g.arc(cx,cy,r*.18,0,TAU);g.stroke();
 }else if(c.name==='REVERB'){
  const s=m[0],size=clamp(.58-s.y*.32,.25,.95);g.save();g.translate(cx+s.x*r*.18,cy+s.y*r*.18);g.rotate(s.x*.4);g.strokeStyle='#75b3a4';for(let i=0;i<6;i++){g.beginPath();g.ellipse(0,0,r*size*(.25+i*.13),r*size*(.84+s.y*.16)*Math.abs(Math.cos(i*.5)),0,0,TAU);g.stroke();}g.restore();
 }else if(c.name==='CHORUS'){
  const pos=[[-.43,-.04],[.34,-.30],[.17,.39]];
  m.forEach((p,i)=>{const x=cx+pos[i][0]*r,y=cy+pos[i][1]*r,R=r*.35;g.strokeStyle=['#c1a4d6','#72c8b3','#e0b36d'][i];g.lineWidth=2;g.beginPath();g.arc(x,y,R,0,TAU);g.stroke();for(let k=0;k<3;k++){const a=p.angle+k*TAU/3;g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(a)*R*.87,y+Math.sin(a)*R*.87);g.stroke();}g.beginPath();g.arc(x,y,R*.15,0,TAU);g.fillStyle=g.strokeStyle;g.fill();});
 }else if(c.name==='TAPE SATURATION'){
  m.forEach((p,i)=>{const x=cx+(i?1:-1)*r*.55,R=r*.47;g.strokeStyle=i?'#d8b174':'#8cc7bd';g.lineWidth=2;g.beginPath();g.arc(x,cy,R,0,TAU);g.stroke();for(let k=0;k<5;k++){const a=p.angle+k*TAU/5;g.beginPath();g.moveTo(x+Math.cos(a)*R*.2,cy+Math.sin(a)*R*.2);g.lineTo(x+Math.cos(a)*R*.88,cy+Math.sin(a)*R*.88);g.stroke();}});g.strokeStyle='#6d7662';g.beginPath();g.moveTo(cx-r*.55,cy-r*.47);g.lineTo(cx+r*.55,cy-r*.47);g.stroke();
 }else{
  const s=m[0],shape=api.read(0)?.effects?.TREMOLO?.parameters?.SHAPE??0;for(let trace=0;trace<2;trace++){g.strokeStyle=trace?'#e2a977':'#88ceb0';g.lineWidth=2;g.beginPath();for(let x=0;x<w;x+=2){const u=x/w*TAU*(.6+v.RATE/30+s.x*.5)+(trace?v.STEREO/100*Math.PI:0),wave=shape>=85?Math.sin(u*1.9+c.motion.phase):shape>=50?Math.tanh(Math.sin(u)*9):shape>=20?2/Math.PI*Math.asin(Math.sin(u)):Math.sin(u),y=cy+s.y*r*.18-wave*(v.DEPTH/100)*r*.68*(1-s.y*.22);if(!x)g.moveTo(x,y);else g.lineTo(x,y);}g.stroke();}
 }
 const b=c.panel.querySelector('.sfEvoToggle'),status=c.panel.querySelector('.sfEvoStatus');if(b)b.textContent=c.state.frozen?'UNFREEZE':'FREEZE';if(status)status.textContent=c.state.frozen?'FROZEN':c.state.stopped?'RESET':'LIVE';
}
function attach(card,name){const c=controller(name);if(!c)return null;
 const panel=document.createElement('section');panel.className='sfEvoPanel';panel.dataset.evolution=name;panel.setAttribute('aria-label',name+' interactive evolution');
 panel.innerHTML='<canvas class="sfEvoCanvas" role="img" aria-label="Interactive physical effect instrument"></canvas><small class="sfEvoHelp"></small><div class="sfEvoRow"><button type="button" class="sfEvoToggle">FREEZE</button><button type="button" class="sfEvoReset">RESET</button><strong class="sfEvoStatus">LIVE</strong></div><label class="sfEvoSpeed"><span>EVOLUTION SPEED</span><input type="range" min="0" max="100" step="1" aria-label="'+name+' evolution speed"><output>50%</output></label>';
 panel.querySelector('.sfEvoHelp').textContent={
  'PHASE / FLANGE':'Rotate flywheel · radius adjusts iris · flick to spin',
  'REVERB':'Stretch and release elastic orb · audio FREEZE remains separate',
  'CHORUS':'Spin each disc separately · flick to transfer momentum',
  'TAPE SATURATION':'Independent reels: left DRIVE · right COMP',
  'TREMOLO':'Pull waveform to stretch · release to rebound'
 }[name];card.append(panel);c.panel=panel;
 const speed=panel.querySelector('.sfEvoSpeed input');speed.value=c.state.speed;panel.querySelector('.sfEvoSpeed output').textContent=Math.round(c.state.speed)+'%';
 speed.oninput=()=>{c.state.speed=clamp(speed.value,0,100);panel.querySelector('.sfEvoSpeed output').textContent=Math.round(c.state.speed)+'%';persist(c);};
 panel.querySelector('.sfEvoToggle').onclick=()=>{c.state.frozen=!c.state.frozen;if(c.state.frozen){
   // Freeze the current audible values (not the underlying unmodulated centre).
   Object.assign(c.state.values,c.lastApplied||{});/* Pause existing momentum, preserving it for UNFREEZE. */
  }else{c.resumeFrom={...(c.lastApplied||c.state.values)};c.resumeElapsed=0;c.motion.items.forEach(p=>{if('omega'in p)p.omega=clamp(p.omega,-6,6);});}
  c.displayValues=null;apply(c,c.state.values);persist(c);paint(c);};
 panel.querySelector('.sfEvoReset').onclick=()=>{c.state.stopped=true;c.state.frozen=false;c.held=-1;c.pointerId=null;c.history=[];c.resumeFrom=null;
  c.motion.items.forEach((p,i)=>{if(rotary.has(name)){p.omega=0;p.angle=0;p.rvel=0;if(name==='PHASE / FLANGE')p.radius=.62;}
  else {p.x=0;p.y=0;p.vx=0;p.vy=0;p.ampX=0;p.ampY=0;p.cycle=0;}});
  // Return to the saved/manual baseline, not arbitrary factory values.
  apply(c,c.state.values);persist(c);paint(c);
 };
 const canvas=panel.querySelector('canvas');canvas.style.touchAction='none';
 const point=e=>{const r=canvas.getBoundingClientRect();return {x:clamp((e.clientX-r.left)/r.width,0,1),y:clamp((e.clientY-r.top)/r.height,0,1)};};
 const anchor=(p)=>{if(c.name==='CHORUS'){const pos=[[-.43,-.04],[.34,-.30],[.17,.39]];return pos.map(z=>({x:.5+z[0]*.43,y:.5+z[1]*.43}));}if(c.name==='TAPE SATURATION')return [{x:.5-.55*.43,y:.5},{x:.5+.55*.43,y:.5}];return [{x:.5,y:.5}];};
 function pick(q){if(!rotary.has(name))return 0;const centres=anchor();let idx=-1,best=Infinity;centres.forEach((p,i)=>{const dist=Math.hypot(q.x-p.x,q.y-p.y);if(dist<best){best=dist;idx=i;}});return best<=.35?idx:-1;}
 function rotatePoint(q,i){const centre=anchor()[i];return {angle:Math.atan2(q.y-centre.y,q.x-centre.x),radius:clamp(Math.hypot(q.x-centre.x,q.y-centre.y)/.27,.12,1)};}
 canvas.addEventListener('pointerdown',e=>{if(e.button!==0||c.held>=0)return;const q=point(e),i=pick(q);if(i<0)return;e.preventDefault();if(!c.state.frozen)c.state.stopped=false;c.held=i;c.pointerId=e.pointerId;c.history=[];c.lastAngle=null;c.freezeBase={...c.state.values};c.freezeStart={x:q.x,y:q.y,angle:c.motion.items[i].angle??0,radius:c.motion.items[i].radius??.65};canvas.setPointerCapture?.(e.pointerId);move(e,true);});
 function move(e,first=false){if(c.held<0||e.pointerId!==c.pointerId)return;const q=point(e),p=c.motion.items[c.held],now=performance.now();
  if(rotary.has(name)){const z=rotatePoint(q,c.held);if(first){c.lastAngle=z.angle;c.unwrapped=p.angle;}else{c.unwrapped+=angleDelta(z.angle,c.lastAngle);c.lastAngle=z.angle;}p.angle=c.unwrapped;if(name==='PHASE / FLANGE')p.radius=z.radius;
   c.history.push({t:now,x:q.x,y:q.y,a:c.unwrapped});
  }else{p.x=clamp((q.x-.5)*2,-1,1);p.y=clamp((q.y-.5)*2,-1,1);c.history.push({t:now,x:p.x,y:p.y,a:0});}
  c.history=c.history.filter(z=>now-z.t<=115).slice(-12);if(c.state.frozen){
   // Frozen values are one-to-one with the current gesture displacement; no accumulation.
   const origin=c.freezeStart||{x:q.x,y:q.y,angle:p.angle,radius:p.radius};
   const initial=c.freezeBase||{...c.state.values},dx=q.x-origin.x,dy=q.y-origin.y;
   let effective={};
   if(name==='PHASE / FLANGE')effective={RATE:initial.RATE+angleDelta(p.angle,origin.angle)*18,DEPTH:initial.DEPTH+(p.radius-origin.radius)*55};
   else if(name==='CHORUS')effective={RATE:initial.RATE+angleDelta(p.angle,origin.angle)*10,DEPTH:initial.DEPTH+angleDelta(p.angle,origin.angle)*5};
   else if(name==='TAPE SATURATION')effective={[c.held===0?'DRIVE':'COMP']:initial[c.held===0?'DRIVE':'COMP']+angleDelta(p.angle,origin.angle)*12};
   else if(name==='REVERB')effective={COLOUR:initial.COLOUR+dx*90,DAMP:initial.DAMP-dy*90,SIZE:initial.SIZE-dy*45};
   else effective={RATE:initial.RATE+dx*90,DEPTH:initial.DEPTH-dy*90,STEREO:initial.STEREO+(dx-dy)*45};
   Object.entries(effective).forEach(([k,v])=>{c.state.values[k]=clamp(v,0,100);});apply(c,c.state.values);
  }else apply(c,derive(c));paint(c);
 }
 canvas.addEventListener('pointermove',e=>move(e));
 function release(e){if(c.held<0||(e&&e.pointerId!==c.pointerId))return;const i=c.held,p=c.motion.items[i],vel=recentVelocity(c.history,performance.now());
  if(!c.state.frozen){c.state.stopped=false;if(rotary.has(name)){p.omega=clamp(vel.a,-6,6);}else{p.ampX=p.x;p.ampY=p.y;p.cycle=0;p.frequency=clamp(.7+Math.hypot(vel.x,vel.y)*.3,.4,2.8);p.vx=clamp(vel.x,-3,3);p.vy=clamp(vel.y,-3,3);}c.manualUntil=performance.now()+400;
  }else{if(!rotary.has(name)){p.ampX=p.x;p.ampY=p.y;p.cycle=0;}/* frozen manipulation stays static */}
  c.held=-1;c.pointerId=null;c.history=[];persist(c);
 }
 canvas.addEventListener('pointerup',release);canvas.addEventListener('pointercancel',release);canvas.addEventListener('lostpointercapture',release);
 canvas.addEventListener('wheel',e=>{e.preventDefault();const key=name==='REVERB'?'SIZE':name==='TAPE SATURATION'?'TONE':name==='PHASE / FLANGE'?'BLEND':name==='TREMOLO'?'STEREO':'DEPTH';const value=clamp(c.state.values[key]-Math.sign(e.deltaY)*2,0,100);c.state.values[key]=value;apply(c,{[key]:value});persist(c);},{passive:false});
 paint(c);return panel;
}
function sync(){for(const c of controllers.values()){const state=api.evolutionState(c.name);if(state&&state!==c.state){c.state=state;c.motion=createMotion(c.name,state.motion);}}}
window.DroneFXEvolution=Object.freeze({attach,sync,controllers,mapping,tuning});
for(const name of lib.EVOLUTION_NAMES)controller(name);
})();
