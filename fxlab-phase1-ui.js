/* FX Lab v1.3b — combined-channel stereo peak displays; audio remains stereo. */
(function(){'use strict';
const lib=window.DroneFXLabPhase1,api=window.DroneFXLabAccess;
if(!lib||!api)return;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let selected=0,dialog=null;
let panelOffset={x:0,y:0};
let meterLast=0,meterRaf=0;
const meterMemory={};
const meterSegments=28;
function makeMeterPair(kind){
 const section=document.createElement('section');section.className='sfFxMeterSection';section.dataset.kind=kind;
 const heading=document.createElement('strong');heading.textContent=kind.toUpperCase();section.append(heading);
 const pair=document.createElement('div');pair.className='sfFxMeterPair';
 for(const label of ['PEAK']){
   const channel=document.createElement('div');channel.className='sfFxMeterChannel';channel.dataset.channel=label;
   const leds=document.createElement('div');leds.className='sfFxLeds';
   for(let i=0;i<meterSegments;i++){const led=document.createElement('span');led.className='sfFxLed '+(i>=26?'sfFxLedRed':i>=21?'sfFxLedAmber':'sfFxLedGreen');leds.append(led);}
   channel.append(leds);pair.append(channel);
 }
 section.append(pair);return section;
}
function renderMeters(now){
 if(!dialog||dialog.hidden){meterRaf=0;return;}
 meterRaf=requestAnimationFrame(renderMeters);
 if(now-meterLast<33)return;const delta=Math.min(.12,Math.max(.015,(now-meterLast)/1000||.033));meterLast=now;
 const peaks=api.readMeters?.(selected)||{input:[0,0],output:[0,0]};
 for(const kind of ['input','output']){
   // This is DISPLAY aggregation only. No mono sum or audio graph change.
   const id=selected+':'+kind;
   const m=meterMemory[id]||(meterMemory[id]={level:-60,hold:-60,until:0});
   const channels=peaks[kind]||[0,0];
   const amplitude=Math.max(0,Number(channels[0])||0,Number(channels[1])||0);
   const db=amplitude>0?20*Math.log10(amplitude):-100;
   m.level=Math.max(db,m.level-38*delta);
   if(db>=m.hold){m.hold=db;m.until=now+550;}
   else if(now>m.until)m.hold=Math.max(db,m.hold-32*delta);
   const channel=dialog.querySelector(`.sfFxMeterSection[data-kind="${kind}"] .sfFxMeterChannel`);
   if(!channel)continue;
   const leds=channel.querySelectorAll('.sfFxLed');
   const number=Math.max(0,Math.min(meterSegments,Math.ceil((m.level+60)/60*meterSegments)));
   const hold=Math.max(0,Math.min(meterSegments-1,Math.ceil((m.hold+60)/60*meterSegments)-1));
   leds.forEach((led,i)=>{led.classList.toggle('lit',i<number);led.classList.toggle('held',i===hold&&hold>=number&&m.hold>-59.99);});
   channel.classList.toggle('sfFxClipped',m.level>=0||m.hold>=0);
 }
}
function startMeters(){meterLast=0;if(!meterRaf)meterRaf=requestAnimationFrame(renderMeters);}
function stopMeters(){if(meterRaf)cancelAnimationFrame(meterRaf);meterRaf=0;}
function dbText(v){return v<=-60?'−∞':`${v>0?'+':''}${v} dB`;}

const read=()=>api.read(0);
function change(i,mutate){const next=api.read(0);mutate(next);api.update(0,next);for(let j=0;j<4;j++)refreshStrip(j);if(dialog&&!dialog.hidden)renderEditor();}
function refreshStrip(i){
 const knob=document.querySelector(`.track[data-track="${i}"] .sfFxSendKnob`);
 if(!knob)return;
 const value=read().aux3[i]||0;
 knob._setValue?.(value);
 knob.title=`Track ${i+1} FX LAB send: ${Math.round(value)}%`;
}
function wireSendKnob(knob,trackIndex){
 let value=Number(read().aux3[trackIndex])||0,startY=0,startValue=0,drag=false;
 const paint=()=>{knob.style.setProperty('--knob-angle',`${-135+value*2.7}deg`);knob.dataset.value=String(Math.round(value));knob.title=`Track ${trackIndex+1} FX LAB send: ${Math.round(value)}%`;};
 const change=()=>{paint();window.DroneV14SharedFx?.setAux3(trackIndex,value);};
 knob._setValue=n=>{value=Math.max(0,Math.min(100,Number(n)||0));paint();};
 knob.addEventListener('pointerdown',e=>{if(e.button!==0)return;drag=true;startY=e.clientY;startValue=value;knob.setPointerCapture?.(e.pointerId);});
 knob.addEventListener('pointermove',e=>{if(!drag)return;value=Math.max(0,Math.min(100,startValue+(startY-e.clientY)*.55));change();});
 knob.addEventListener('pointerup',()=>drag=false);knob.addEventListener('pointercancel',()=>drag=false);
 knob.addEventListener('wheel',e=>{e.preventDefault();value=Math.max(0,Math.min(100,value-Math.sign(e.deltaY)*2));change();},{passive:false});
 knob.addEventListener('dblclick',()=>{value=0;change();});
 paint();
}
function renderEditor(){
 const s=read();
 dialog.querySelector('.sfFxLabEditorTitle').textContent='FX LAB v1.4 · SHARED PARALLEL';
 const on=s.enabled;
 dialog.querySelector('.sfFxLabEditorSubtitle').textContent='INTERACTIVE FX LAB · EVOLVING EFFECTS';
 const dreamDiag=window.DroneDreamReverbDiagnostics?.[selected];
 // DSP engine diagnostics remain available through the existing diagnostic interface.
 const mainPower=dialog.querySelector('.sfFxMasterPower');
 mainPower.textContent=on?'LAB ON':'LAB OFF';mainPower.classList.toggle('active',on);mainPower.setAttribute('aria-pressed',String(on));
 const mainMix=dialog.querySelector('.sfFxMasterMix');mainMix.value=s.mix;
 dialog.querySelector('.sfFxMasterValue').textContent=s.mix+'%';
 const level=dialog.querySelector('.sfFxOutputLevel');level.value=s.outputLevelDb;
 dialog.querySelector('.sfFxOutputLevelValue').textContent=dbText(s.outputLevelDb);
 const box=dialog.querySelector('.sfFxLabEffectList');box.replaceChildren();
 s.order.forEach((name,index)=>{
  const fx=s.effects[name],displayName=lib.DISPLAY_NAMES?.[name]||name,card=document.createElement('section');card.className='sfFxModule';card.classList.toggle('sfFxModuleEnabled',on&&fx.enabled);
  card.dataset.effect=name;
  /* Parallel architecture: visual position is fixed and not a serial DSP order.
  card.addEventListener('dragover',event=>{event.preventDefault();event.dataTransfer.dropEffect='move';card.classList.add('sfFxDropTarget');});
  card.addEventListener('dragleave',()=>card.classList.remove('sfFxDropTarget'));
  card.addEventListener('drop',event=>{
    event.preventDefault();card.classList.remove('sfFxDropTarget');const dragged=event.dataTransfer.getData('text/plain');
    if(!s.order.includes(dragged)||dragged===name)return;
    const next=read();next.order=next.order.filter(n=>n!==dragged);
    next.order.splice(next.order.indexOf(name),0,dragged);
    change(selected,d=>{d.order=next.order;});
  });
  */
  // Do not use HTML <header>: the Drone Machine's global header rule absolutely positions ALL headers.
  const top=document.createElement('div');top.className='sfFxModuleHead';
  top.draggable=false;top.title='Independent parallel effect';
  const title=document.createElement('strong');title.className='sfFxModuleTitle';title.textContent=displayName;
  const actions=document.createElement('div');actions.className='sfFxModuleActions';
  const audition=document.createElement('button');audition.type='button';audition.className='sfFxAudition';audition.textContent='AUDITION';
  audition.title=`Listen to ${displayName} only, at 100% Lab MIX, with playback running`;
  audition.onclick=()=>change(selected,d=>{d.enabled=true;d.mix=100;for(const key of lib.NAMES)d.effects[key].enabled=(key===name);});
  const switcher=document.createElement('button');switcher.type='button';switcher.className='sfFxEffectToggle';switcher.textContent=fx.enabled?'ON':'OFF';switcher.classList.toggle('active',fx.enabled);
  switcher.setAttribute('aria-pressed',String(fx.enabled));switcher.setAttribute('aria-label',`${displayName} effect ${fx.enabled?'on':'off'}`);
  switcher.onclick=()=>change(selected,d=>{d.effects[name].enabled=!d.effects[name].enabled});
  // The six delay balls live directly in this module; no TAPS popup or button.
  actions.append(switcher);top.append(title,actions);card.append(top);
  const controls=document.createElement('div');controls.className='sfFxParams';
  Object.entries(fx.parameters).filter(([key])=>name!=='MULTI-DELAY'||key!=='FEEDBACK').forEach(([key,value])=>{
   const label=document.createElement('label');const caption=document.createElement('span');caption.textContent=name==='REVERB'&&key==='DAMP'?'DAMPING':name==='REVERB'&&key==='FREEZE'?'AUDIO FREEZE':key;
   if(name==='REVERB'&&key==='FREEZE'){return; /* AUDIO FREEZE is hidden; its DSP remains available for legacy compatibility. */}
   if(false){
     const freeze=document.createElement('button');freeze.type='button';freeze.className='sfFxEffectToggle sfFxFreeze';
     const active=value>=50;freeze.textContent=active?'FREEZE ON':'FREEZE OFF';freeze.classList.toggle('active',active);
     freeze.setAttribute('aria-label','REVERB FREEZE');freeze.setAttribute('aria-pressed',String(active));
     freeze.onclick=()=>{const next=read();next.effects.REVERB.parameters.FREEZE=active?0:100;api.update(selected,next);renderEditor();};
     label.append(caption,freeze);label.classList.add('sfFxShapeRow');controls.append(label);return;
   }
   if(name==='TREMOLO'&&key==='SHAPE'){
     const shape=document.createElement('select');shape.setAttribute('aria-label','TREMOLO SHAPE');
     const shapes=[['SINE',0],['TRIANGLE',33],['SQUARE',67],['SMOOTH RANDOM',100]];
     for(const [title,v] of shapes){const opt=document.createElement('option');opt.value=v;opt.textContent=title;shape.append(opt);}
     shape.value=String(shapes.reduce((best,item)=>Math.abs(item[1]-value)<Math.abs(best[1]-value)?item:best,shapes[0])[1]);
     shape.onchange=()=>{const next=read();next.effects[name].parameters[key]=Number(shape.value);api.update(selected,next);};
     label.append(caption,shape);label.classList.add('sfFxShapeRow');controls.append(label);return;
   }
   const range=document.createElement('input');range.type='range';range.min=0;range.max=100;range.step=1;range.value=value;
   const output=document.createElement('output');output.textContent=value+'%';range.setAttribute('aria-label',`${displayName} ${name==='REVERB'&&key==='DAMP'?'DAMPING':key}`);
   range.oninput=()=>{output.textContent=range.value+'%';const next=read();next.effects[name].parameters[key]=Number(range.value);if(name!=='MULTI-DELAY'&&next.effects[name].evolution?.values&&key in next.effects[name].evolution.values)next.effects[name].evolution.values[key]=Number(range.value);
   if(name==='CHORUS'&&['RATE','DEPTH'].includes(key)&&next.effects[name].evolution?.points){const axis=key==='RATE'?'x':'y';next.effects[name].evolution.points.forEach((p,i)=>p[axis]=Math.max(0,Math.min(1,Number(range.value)/100+(i-1)*.08)));}
   api.update(selected,next);};
   label.append(caption,range,output);controls.append(label);
   if(name==='PHASE / FLANGE'&&key==='BLEND'){const ends=document.createElement('div');ends.className='sfFxBlendEnds';ends.innerHTML='<span>PHASE</span><span>FLANGE</span>';controls.append(ends);}
  });
  const matrix=document.createElement('div');matrix.className='sfV14TrackMatrix';
  const matrixLabel=document.createElement('small');matrixLabel.textContent='TRACK ROUTING';matrix.append(matrixLabel);
  for(let j=0;j<s.aux3.length;j++){
   const b=document.createElement('button');b.type='button';b.textContent=String(j+1);
   const on=s.routing[name][j]!==false;b.className='sfV14RouteLed'+(on?' on':'');
   b.setAttribute('aria-pressed',String(on));b.setAttribute('aria-label',`${displayName} track ${j+1} ${on?'enabled':'disabled'}`);
   b.onclick=()=>change(selected,d=>{d.routing[name][j]=!d.routing[name][j];});matrix.append(b);
  }
  const returnLabel=document.createElement('label');returnLabel.className='sfV14Return';returnLabel.textContent='RETURN';
  const ret=document.createElement('input');ret.type='range';ret.min=-60;ret.max=6;ret.step=1;ret.value=s.returns[name];
  const retOut=document.createElement('output');retOut.textContent=dbText(s.returns[name]);
  ret.oninput=()=>{retOut.textContent=dbText(Number(ret.value));const next=read();next.returns[name]=Number(ret.value);api.update(selected,next);};
  returnLabel.append(ret,retOut);matrix.append(returnLabel);card.append(matrix);
  if(name==='MULTI-DELAY')window.DroneFXTapEditor?.attach(card,0);
  else window.DroneFXEvolution?.attach(card,name);
  if(name==='MULTI-DELAY')controls.classList.add('sfMD01Params');
  // FX-UI-01: reorganise existing controls without recreating, duplicating, or rewiring DSP inputs.
  const panel=card.querySelector(name==='MULTI-DELAY'?'.sfTapInline':'.sfEvoPanel');
  if(panel){
    panel.classList.add('sfFxInteractionGroup');
    const interactive=document.createElement('div');interactive.className='sfFxInteractiveParams sfFxParams';
    const manual=document.createElement('div');manual.className='sfFxManualParams sfFxParams';
    const mix=document.createElement('div');mix.className='sfFxBottomMix sfFxParams';
    const liveKeys={
      'PHASE / FLANGE':['RATE','DEPTH','BLEND'],
      'MULTI-DELAY':[],
      'REVERB':['SIZE','COLOUR','DAMP'],
      'CHORUS':['RATE','DEPTH'],
      'TAPE SATURATION':['DRIVE','COMP'],
      'TREMOLO':['RATE','DEPTH','STEREO']
    };
    let currentGroup=manual;
    for(const item of Array.from(controls.children)){
      const key=item.matches('label')?item.querySelector('span')?.textContent?.trim():null;
      if(key==='MIX')currentGroup=mix;
      else if(key&&liveKeys[name]?.includes(key==='DAMPING'?'DAMP':key))currentGroup=interactive;
      else if(key)currentGroup=manual;
      currentGroup.append(item);
    }
    if(interactive.children.length)panel.append(interactive);
    if(manual.children.length){const shell=document.createElement('div');shell.className='sfFxManualArea';shell.append(manual);card.append(shell);}
    card.append(mix);
    controls.remove();
  }else card.append(controls);
  box.append(card);
 });
}

function open(i){selected=0;const current=read();if((current.effects?.REVERB?.parameters?.FREEZE||0)>=50){current.effects.REVERB.parameters.FREEZE=0;api.update(0,current);}dialog.hidden=false;renderEditor();startMeters();dialog.querySelector('.sfFxLabClose').focus();}
// Drag by the header only; preserve the approved editor dimensions and layout.
// The surrounding overlay does not intercept clicks on the Drone Machine.
function enableDrag(){
 const head=dialog.querySelector('.sfFxEditorHead'),panel=dialog.querySelector('.sfFxLabEditor');
 let drag=null;
 head.addEventListener('pointerdown',event=>{
   if(event.button!==0||event.target.closest('button,input,select,a'))return;
   drag={id:event.pointerId,x:event.clientX,y:event.clientY,ox:panelOffset.x,oy:panelOffset.y};
   head.setPointerCapture(event.pointerId);
   event.preventDefault();
 });
 head.addEventListener('pointermove',event=>{
   if(!drag||event.pointerId!==drag.id)return;
   const dx=event.clientX-drag.x,dy=event.clientY-drag.y;
   // Keep at least the title bar visible and let the window be moved clear of controls.
   const bounds=panel.getBoundingClientRect();
   const centerX=bounds.left+bounds.width/2-panelOffset.x;
   const centerY=bounds.top+bounds.height/2-panelOffset.y;
   const minX=72-bounds.width/2-centerX,maxX=innerWidth-72+bounds.width/2-centerX;
   const minY=22-bounds.height/2-centerY,maxY=innerHeight-22+bounds.height/2-centerY;
   panelOffset.x=Math.max(minX,Math.min(maxX,drag.ox+dx));
   panelOffset.y=Math.max(minY,Math.min(maxY,drag.oy+dy));
   panel.style.transform=`translate(${panelOffset.x}px, ${panelOffset.y}px)`;
 });
 const end=event=>{if(drag&&event.pointerId===drag.id){drag=null;}};
 head.addEventListener('pointerup',end);head.addEventListener('pointercancel',end);
} 
function mount(){const host=document.querySelector('#droneMachine');if(!host)return;
 for(let i=0;i<4;i++){
   const track=host.querySelector(`.track[data-track="${i}"]`);
   const row=track?.querySelector('.auxKnobRow');if(!row||row.querySelector('.sfFxSendControl'))continue;
   // Add the fifth physical knob within the original control row, not a floating AUX3 panel.
   const group=document.createElement('div');group.className='knobControl sfFxSendControl';
   group.innerHTML='<div class="knob auxKnob sfFxSendKnob" data-control="fxlab" role="slider" tabindex="0" aria-label="FX LAB send" aria-valuemin="0" aria-valuemax="100"></div><button type="button" class="sfFxLabEdit" aria-label="Open shared FX Lab">EDIT</button>';
   row.append(group);
   const knob=group.querySelector('.sfFxSendKnob');wireSendKnob(knob,i);window.SoundFactoryDecorateKnob?.(knob,100+i);
   group.querySelector('.sfFxLabEdit').onclick=()=>open(0);
   knob.addEventListener('keydown',e=>{if(!['ArrowUp','ArrowRight','ArrowDown','ArrowLeft'].includes(e.key))return;e.preventDefault();const n=Number(knob.dataset.value)||0;knob._setValue(Math.max(0,Math.min(100,n+(['ArrowUp','ArrowRight'].includes(e.key)?2:-2))));window.DroneV14SharedFx?.setAux3(i,Number(knob.dataset.value));});
 }
 dialog=document.createElement('div');dialog.className='sfFxLabModal';dialog.hidden=true;dialog.setAttribute('role','dialog');dialog.setAttribute('aria-label','FX Lab phase 1 editor');dialog.setAttribute('aria-modal','false');
 dialog.innerHTML='<div class="sfFxLabEditor"><div class="sfFxEditorHead"><div><h2 class="sfFxLabEditorTitle">FX LAB 1</h2><p class="sfFxLabEditorSubtitle"></p></div><button type="button" class="sfFxLabClose">CLOSE</button></div><div class="sfFxMasterBar"><button type="button" class="sfFxMasterPower">LAB OFF</button><label>LAB MIX <input class="sfFxMasterMix" type="range" min="0" max="100"><output class="sfFxMasterValue">100%</output></label><span>INTERACTIVE EVOLUTION · MOVE / THROW / SPIN · FREEZE TO HOLD SETTINGS</span></div><div class="sfFxLabBody"><aside class="sfFxMeterLeft"></aside><div class="sfFxLabEffectList"></div><aside class="sfFxMeterRight"><div class="sfFxLevelSection"><strong>FX RETURN LEVEL</strong><input class="sfFxOutputLevel" type="range" min="-60" max="6" step="1" value="0" aria-label="FX Lab output level"/><output class="sfFxOutputLevelValue">0 dB</output></div></aside></div><footer>v1.4 SHARED PARALLEL FX · NON-DESTRUCTIVE · NO PRINT TO TAPE</footer></div>';
 document.body.append(dialog);
 window.DroneSharedFXEditorOpen=()=>open(0);
 dialog.querySelector('.sfFxMeterLeft').append(makeMeterPair('input'));
 dialog.querySelector('.sfFxMeterRight').prepend(makeMeterPair('output'));
 dialog.querySelector('.sfFxOutputLevel').oninput=e=>{
   const value=Number(e.target.value),next=read();next.outputLevelDb=value;
   api.update(selected,next);dialog.querySelector('.sfFxOutputLevelValue').textContent=dbText(value);
 };
 enableDrag();
 dialog.querySelector('.sfFxMasterPower').onclick=()=>change(selected,d=>{d.enabled=!d.enabled});
 dialog.querySelector('.sfFxMasterMix').oninput=e=>{const next=read();next.mix=Number(e.target.value);api.update(selected,next);dialog.querySelector('.sfFxMasterValue').textContent=next.mix+'%';refreshStrip(selected);};
 dialog.querySelector('.sfFxLabClose').onclick=()=>{dialog.hidden=true;stopMeters();};
 // Non-modal: clicking elsewhere operates the underlying machine, never closes the editor.
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!dialog.hidden){dialog.hidden=true;stopMeters();}});
}
window.addEventListener('sf-dream-reverb-status',e=>{
 if(dialog&&!dialog.hidden&&e.detail?.track===selected)renderEditor();
});
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
})();
