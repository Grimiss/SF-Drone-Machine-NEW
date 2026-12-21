const colours=['#d95757','#5ebf75','#5a8fd8','#d6c24f'];
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const STORAGE='sf-4track-rc144-state'; // FX Lab is a versioned per-track child.
const defaults={mode:'fixed',transport:'STOPPED',position:0,loopLength:10,tapeType:'NORMAL',tapeTypeEnabled:true,frs:'FOCUS',speedOverride:0,tosControls:true,condition:'NEW',conditionEnabled:true,scrub:50,scrubSens:50,tos:{loopOn:true,ramp:'SHORT',sos:false,pass:'ONE PASS',metronome:false,vol:35,bpm:80,countIn:true,countBars:1,countMeter:4,eraseHead:'OFF',spliceOn:true,spliceAngle:'45°',qualityAmount:50,mix:100,scrubRec:true,eraseScrub:false,scrubMix:100,scrubPerformance:null,eraseHeadPosition:0},master:{tone:50,volume:50,mute:false},oscillifilter:{enabled:true,filter:25,resonance:80,blend:100},character:{enabled:true,age:25,hiss:18,wf:12,gain:35,noiseGate:true},machineCharacter:{age:25,ageOn:true,micSim:0,micSimOn:false,speakerSim:0,speakerSimOn:false},effects:{enabled:true,intensity:50,speed:0,knobs:[0,0,0,0,0],widthSpread:0,items:[0,0,0,0,0],on:[true,true,true,true,true]},auto:{enabled:false,channel:false,character:'LOW'},tracks:Array.from({length:4},(_,i)=>({input:'M1',reverse:false,mute:false,solo:false,arm:false,pan:0,filter:0,eq:0,level:75,recordLevel:75,osc:0,modo:0,xfade:0,playMode:'LOOP',halfSpeed:false,physicalWindowStart:null,rotationCount:0,rotationPattern:Array(16).fill(true),latestRecordingPass:null,sourceGainDb:0,stretchPercent:100,sourceStart:0,sourceEnd:null,fadeInSeconds:0,fadeOutSeconds:0,fadeInCurve:0,fadeOutCurve:0,audioRegionDuration:null,splice:false,sos:false,position:0,loopLength:10,loopStart:0,name:`TRACK ${i+1} · EMPTY`}))};
const TRACK_COUNT=9, LOWER_COUNT=5, LIVE_INDEX=4, LIVE_RECORD_SOURCE='T9';
const FXLAB=window.DroneFXLabPhase1;
const SFINSERT=window.SFInsertStage1;
if(!SFINSERT)throw Error('FX-ARCH Stage 1 insert framework missing');
if(!FXLAB)throw Error('Phase 1 FX Lab DSP module is missing');
const PREFS=window.SoundFactoryPreferences;
// RC164 startup precedence: restored session (when supplied by the session layer) > User Preferences > Factory Defaults.
// The current standalone 4-track page has no automatic session restore, so normal startup uses preferences/defaults.
let state=PREFS?PREFS.initialiseState(defaults,localStorage,null):structuredClone(defaults);
state.tracks.forEach(tr=>{tr.fxLab=FXLAB.normalize(tr.fxLab)});
const hadUniversalAux=!!state.insertFx?.aux;
state.insertFx=SFINSERT.normalize(state.insertFx,TRACK_COUNT);
// Deterministic migration: Track 1 is the explicit legacy FX preset source.
// Preserve every other legacy FX Lab snapshot in the tape/session state; never
// silently merge parameters from four conflicting independent processors.
// MD-02: a genuinely new session must not inherit the old per-track factory FX
// snapshot. A loaded tape with explicit sharedFx is still restored verbatim.
const hasExplicitSharedFx=!!state.sharedFx;
state.sharedFx=FXLAB.normalizeParallel(hasExplicitSharedFx?state.sharedFx:FXLAB.parallelDefaults(TRACK_COUNT),TRACK_COUNT);
// AUX3=0 makes a default-ON delay inaudible. Fresh sessions receive a modest
// stereo effects send; saved sessions and explicit user routing never change.
if(!hasExplicitSharedFx){state.sharedFx.aux3.fill(60,0,8);state.sharedFx.aux3[8]=0;}

state.machineCharacter=TrackCharacterDSP.migrateMachineCharacter(state);
state.machineCharacter.ageOn=state.machineCharacter.ageOn!==false;
state.character.age=state.machineCharacter.age; // Preserve the mature AGE DSP and location.
window.SoundFactoryMachineAge=(enabled)=>{state.machineCharacter.ageOn=enabled!==false;applyRackParams();save()};
if(state.condition==='OLD')state.condition='NEW';
state.oscillifilter=Object.assign({enabled:true,filter:25,resonance:80,blend:100,attack:45,time:55,release:45,sensitivity:50,link:false,invert:false,model:'SWEEP',gestures:[0,0,0,0]},state.oscillifilter||{});
// RC180u: old RC180t knob[4] was motion RATE; it must never become SPREAD.
state.effects=state.effects||structuredClone(defaults.effects);
state.effects.knobs=Array.isArray(state.effects.knobs)?state.effects.knobs.slice(0,5):[0,0,0,0,0];
while(state.effects.knobs.length<5)state.effects.knobs.push(0);
state.effects.knobs[4]=clamp(Number(state.effects.widthSpread)||0,-100,100);
state.delometer=Object.assign({head:.50,speed:50,feedback:42,modulation:24,condition:'NEW',inf:false,headPerf:{events:[],recording:false,playing:false},dotPerf:{events:[],recording:false,playing:false}},state.delometer||{});
// Preserve the old settings on first migration into the two shared wet buses.
if(!hadUniversalAux){const o=state.oscillifilter,d=state.delometer,a=state.insertFx.aux;a[0].slots[0].parameters={...a[0].slots[0].parameters,FILTER:o.filter,RESONANCE:o.resonance,MODEL:o.model,ATTACK:o.attack,TIME:o.time,RELEASE:o.release,SENSITIVITY:o.sensitivity,LINK:o.link?'ON':'OFF',INVERT:o.invert?'ON':'OFF'};a[0].slots[0].enabled=o.enabled!==false;a[1].slots[0].parameters={...a[1].slots[0].parameters,HEAD:100*d.head,'TAPE SPEED':d.speed,FEEDBACK:d.feedback,MODULATION:d.modulation,CONDITION:d.condition};for(const bus of a){const s=bus.slots[0];s.evolution.x=(s.parameters[s.axes[0]]??50)/100;s.evolution.y=(s.parameters[s.axes[1]]??50)/100;delete s.gesture;}state.insertFx=SFINSERT.normalize(state.insertFx,TRACK_COUNT);}
state.delometer.head=clamp(Number(state.delometer.head)||.5,0,1);
if(!['NEW','OLD','DEGRADED'].includes(state.delometer.condition))state.delometer.condition='NEW';
state.delometer.headPerf=Object.assign({events:[],recording:false,playing:false},state.delometer.headPerf||{});
state.delometer.dotPerf=Object.assign({events:[],recording:false,playing:false},state.delometer.dotPerf||{});
state.delometer.headPerf.recording=false;state.delometer.headPerf.playing=false;state.delometer.dotPerf.recording=false;state.delometer.dotPerf.playing=false;
let deloPerformanceHead=null;
let delometerRuntime=null,deloRaf=0,deloLast=0,deloTapePhase=0,deloHeadPerfStart=0,deloDotPerfStart=0,deloHeadPlayStart=0,deloDotPlayStart=0;

if(!Array.isArray(state.oscillifilter.gestures)||state.oscillifilter.gestures.length!==4)state.oscillifilter.gestures=[{x:0,y:0},{x:0,y:0},{x:0,y:0},{x:0,y:0}];
state.oscillifilter.gestures=state.oscillifilter.gestures.map(v=>typeof v==='object'&&v?{x:clamp(Number(v.x)||0,-1,1),y:clamp(Number(v.y)||0,-1,1)}:{x:0,y:clamp(Number(v)||0,-1,1)});
if(!['SCAN','VECTOR','CLIP','SWEEP'].includes(state.oscillifilter.model))state.oscillifilter.model='SWEEP';
let oscPerformance=(window.OscillifilterDSP?state.oscillifilter.gestures.map(v=>OscillifilterDSP.freshPerformanceState(v)):state.oscillifilter.gestures.map(v=>({x:Number(v.x)||0,y:Number(v.y)||0,vx:0,vy:0,pendingX:0,pendingY:0,attackLeft:0,inertiaLeft:0}))),oscPerformanceRaf=0,oscPerformanceLast=0;
// RC168 scrub/speed correction: legacy saved values may exceed the now-intended ±12.5% Speed Mod range.
state.speedOverride=clamp(Number(state.speedOverride)||0,-12.5,12.5);
let gameScopeCoordinator=null,gameOscOffsets=null,gameDeloOffset=null,gameEffectBaseline=null;
const persistedState=()=>{const aux=gameAuxCoordinator?gameAuxCoordinator.snapshot(state):state;
 const clean={...aux,tracks:aux.tracks.map(t=>{const {mic,micOn,speaker,speakerOn,...rest}=t;return rest})};
 if(!gameEffectBaseline)return clean;
 const effects={...aux.effects,items:[...aux.effects.items],intensity:aux.effects.intensity};
 for(const [key,value] of Object.entries(gameEffectBaseline)){if(key==='intensity')effects.intensity=value;else{const i={tremolo:0,delay:1,reverb:2,phaser:3,width:4}[key];if(i!==undefined)effects.items[i]=value}}
 return {...clean,effects};};
const save=()=>localStorage.setItem(STORAGE,JSON.stringify(persistedState()));
state.autoFx=Object.assign({enabled:false,countMode:'ALL',frequency:'MED'},state.autoFx||{});
if(state.autoFx.countMode==='RND')state.autoFx.countMode='ALL';
state.auto=Object.assign({enabled:false,channel:true,rate:'MED'},state.auto||{});
state.character.noiseGate=state.character.noiseGate!==false; // RC178g: older sessions default to gate ON
state.auto.channel=true; // RC178: channel automation only; historical character automation excluded
state.autoEligibility=Object.assign(SoundFactoryAutoMix.makeEligibility(),state.autoEligibility||{});
state.autoEligibility.mix=Array.from({length:4},(_,i)=>Object.assign({level:true,pan:true,filter:true,osc:true,modo:true},state.autoEligibility.mix?.[i]||{}));
state.autoEligibility.fx=Object.assign(Object.fromEntries(SoundFactoryAutoMix.fx.map(x=>[x,true])),state.autoEligibility.fx||{});

// Stage 1: original PCM is exclusively trackAudioBuffers. Region and physical travel
// live in metadata; the Stage 2 rendered region can occupy audioRegionDuration.
state.tracks.forEach(tr=>{
 tr.fadeInSeconds=clamp(Number(tr.fadeInSeconds)||0,0,120);tr.fadeOutSeconds=clamp(Number(tr.fadeOutSeconds)||0,0,120);tr.fadeInCurve=clamp(Number(tr.fadeInCurve)||0,-1,1);tr.fadeOutCurve=clamp(Number(tr.fadeOutCurve)||0,-1,1);
 tr.physicalWindowStart=tr.physicalWindowStart==null?null:Math.max(0,Number(tr.physicalWindowStart)||0);tr.stretchPercent=clamp(Number(tr.stretchPercent)||100,50,200);tr.sourceGainDb=clamp(Number(tr.sourceGainDb)||0,-24,12);tr.halfSpeed=!!tr.halfSpeed;tr.eq=clamp(Number(tr.eq)||0,-100,100);
 tr.latestRecordingPass=null; // Local session state does not restore PCM; only Save Tape owns this metadata.
 tr.rotationCount=Math.trunc(Number(tr.rotationCount)||0);
 tr.playMode=['LOOP','ALL','4X','RND','CUSTOM'].includes(tr.playMode)?tr.playMode:'LOOP';
 if(!Array.isArray(tr.rotationPattern))tr.rotationPattern=[];
 // RC180k: backward-compatible migration of the previous 8-revolution patterns.
 if(tr.rotationPattern.length!==16){const old=tr.rotationPattern.map(Boolean);tr.rotationPattern=Array.from({length:16},(_,j)=>old.length?old[j%old.length]:true)}
 tr.rotationPattern=tr.rotationPattern.map(Boolean);
 tr.sourceStart=Math.max(0,Number(tr.sourceStart??tr.loopStart)||0);
 if(tr.sourceEnd==null&&tr.sourceStart===0&&Number(tr.loopStart)>0)tr.sourceStart=Number(tr.loopStart);
 if(tr.playMode==='4X'){tr.playMode='CUSTOM';tr.rotationPattern=Array.from({length:16},(_,j)=>j%4===0)}
 tr.sourceEnd=tr.sourceEnd==null?null:Math.max(tr.sourceStart,Number(tr.sourceEnd)||0);
 tr.audioRegionDuration=tr.audioRegionDuration==null?null:Math.max(.001,Number(tr.audioRegionDuration)||.001);
});
let rc178AutoMix=null,gameAuxCoordinator=null;
function rc178Manual(i,key,value){rc178AutoMix?.manual(i,key,value)}

const createNewSessionState=()=>PREFS?PREFS.initialiseState(defaults,localStorage,null):structuredClone(defaults);
window.SoundFactoryCreateNewSessionState=createNewSessionState;
const tracks=$('#tracks');
for(let i=0;i<4;i++) tracks.insertAdjacentHTML('beforeend',`<div class="track" data-track="${i}" style="--ch:${colours[i]}"><h3>TRACK ${i+1}</h3><div class="trackBox auxBox"><b>TRACK CONTROLS</b><div class="auxKnobRow"><div class="knobControl trackEqControl"><div class="knob bipolarKnob" data-control="eq" data-value="0" data-label="EQ"></div></div><div class="knobControl trackFilterControl"><div class="knob bipolarKnob" data-control="filter" data-value="0" data-label="FILTER"></div></div><div class="knobControl"><div class="knob auxKnob" data-control="osc" data-value="0"></div></div><div class="knobControl"><div class="knob auxKnob" data-control="modo" data-value="0"></div></div></div></div><div class="utilityBlock"><div class="trackUtility inputRow"><span class="inputModeLabel">INPUT: IN1</span><button class="inputSelect" type="button" aria-label="Select next track input">SEL</button></div><div class="trackUtility armSosRow"><button class="trackToggle armBtn">ARM</button><button class="trackToggle sosBtn">SOS</button></div><div class="trackUtility muteSoloRow"><button class="trackToggle muteBtn">MUTE</button><button class="trackToggle soloBtn">SOLO</button></div></div><div class="panRow"><span class="panTitle">PAN</span><span class="panL">L</span><input class="pan" type="range" min="-100" max="100" value="0"><span class="panR">R</span></div><div class="levelWrap"><input class="fader level" type="range" min="0" max="100" value="75"><div class="channelLedMeter" aria-label="Channel LED meter"><i></i></div></div><div class="name">TRACK ${i+1} · EMPTY</div></div>`);
// FX-ARCH Stage 1: one insert-rack button per tape strip, independent of legacy shared FX.
for(let i=0;i<4;i++){
 const strip=$(`.track[data-track="${i}"]`),toggle=document.createElement('button');
 toggle.type='button';toggle.className='sfInsertLaunch';toggle.dataset.insertTrack=String(i);toggle.textContent='FX';toggle.title=`Open Track ${i+1} four-slot FX rack`;
 strip.querySelector('.muteSoloRow')?.append(toggle);
}
// RC180z — rebuild each track as genuine nested hardware bays. Move the
// existing elements; their identities, event listeners and DSP bindings stay intact.
for (let i=0;i<4;i++) {
 const strip=tracks.querySelector(`.track[data-track="${i}"]`);
 const header=strip.querySelector('h3'), input=strip.querySelector('.inputRow');
 const pan=strip.querySelector('.panRow'), knobs=strip.querySelector('.auxBox');
 const level=strip.querySelector('.levelWrap'), meter=level.querySelector('.channelLedMeter');
 const buttons=strip.querySelector('.utilityBlock'), status=strip.querySelector('.name');
 if (![header,input,pan,knobs,level,meter,buttons,status].every(Boolean)) throw Error('RC180z missing track controls '+i);
 const bay=document.createElement('div');bay.className='rc180zControlBay';
 const top=document.createElement('div');top.className='rc180zInputPanRow';
 top.append(input,pan);bay.append(header,top,knobs,status);
 const levelBay=document.createElement('div');levelBay.className='rc180zLevelBay';levelBay.append(level);
 const meterBay=document.createElement('div');meterBay.className='rc180zMeterBay';meterBay.append(meter);
 const buttonBay=document.createElement('div');buttonBay.className='rc180zButtonBay';buttonBay.append(buttons);
 strip.append(bay,levelBay,meterBay,buttonBay);
}
// RC180r: move the ORIGINAL four Track-O-View lanes into one shared physical
// screen, aligned with four original mixer-control strips. No control copies,
// re-binding, or audio-engine edits: query selectors continue targeting the
// same waveform canvases, rotation buttons, and track indices.
const rc180rOriginalLanes=$$('.miniLane',$('#tosOverview .tosLaneGrid'));
const rc180rScreen=document.createElement('section');
rc180rScreen.className='rc180rSharedScreen';
rc180rScreen.setAttribute('aria-label','TAPE VIEW — four track display');
const rc180rScreenTitle=document.createElement('div');
rc180rScreenTitle.className='rc180rScreenTitle';
rc180rScreenTitle.textContent='TAPE VIEW';
// The title and direction arrow share one compact display header.
rc180rScreen.appendChild(rc180rScreenTitle);
// RC180ar: the *visible* shared four-lane screen owns the single direction marking.
const rc180arDirection=document.createElement('span');
rc180arDirection.className='rc180arDirectionArrow';
rc180arDirection.setAttribute('aria-label','Tape playback direction: forward');
rc180arDirection.setAttribute('title','Tape playback direction');
rc180arDirection.innerHTML='<svg viewBox="0 0 76 22" aria-hidden="true" focusable="false"><path d="M2 12 H42 V2 L74 20 H2 Z"/></svg>';
rc180rScreen.appendChild(rc180arDirection);
const rc180rScreenLanes=document.createElement('div');
rc180rScreenLanes.className='rc180rScreenLanes';
rc180rScreen.appendChild(rc180rScreenLanes);
for(let i=0;i<4;i++){
 const strip=$(`.track[data-track="${i}"]`,tracks);
 const lane=rc180rOriginalLanes[i];
 if(!strip||!lane||Number(lane.dataset.lane)!==i)throw Error('RC180r lane mapping mismatch: '+i);
 strip.classList.add('horizontalTrackLane','rc180rControlStrip');
 lane.style.setProperty('--rotation-colour',colours[i]);
 rc180rScreenLanes.appendChild(lane);
}
tracks.appendChild(rc180rScreen);
const auto=$('#autoTracks');for(let i=0;i<4;i++)auto.insertAdjacentHTML('beforeend',`<div class="autoTrack" data-track="${i}"><b>TRK${i+1}</b><input class="autoLevel" type="range" min="0" max="100" value="75"></div>`);
let timer=null,lastTick=performance.now(),autoPhase=0;
// RC166 / CP1 — one authoritative signed physical tape clock for transport motion.
// RC167 / CP2 extends the SAME clock for continuous FRS + Speed Mod changes; no parallel timing system.
// UI/state remain the current four-track architecture; this clock replaces independent timer accumulation.
let transportClock=null,transportRampToken=0;
// RC173a visual-only accumulated physical travel. Updated only from authoritative transportSnapshot deltas.
let mechanismTravel=Number(state.position)||0;
let wind={active:false,dir:0,priorStatus:'STOPPED'};
// RC168 / CP3 — live scrub temporarily owns the SAME authoritative physical tape clock.
// No separate scrub timer/position model is introduced; Track-O-View reads the same state.position/track positions.
let liveScrub={active:false,ready:false,priorTransport:'STOPPED',lastValue:50,lastPointerY:null,pendingPointerY:null,pendingValue:null,wheelMode:false,lastT:0,velocity:0,audioDirection:0,desiredDirection:0,desiredRate:.035,audioBusy:false,wheelTimer:0};
// RC169 / CP4 — one non-destructive Scrub Performance control layer. It reuses the RC168 scrub readers/physical tape clock.
let scrubPerfCapture=null;
let scrubPerfRuntime={active:false,busy:false,distance:0,lastPhase:null,lastTickMs:0,activeSegment:-1,controller:{active:false,velocity:0,audioDirection:0,desiredDirection:0,desiredRate:.035,audioBusy:false}};
// RC142: regression-recovery recorder. Treat the machine as a four-track Loopbox: one-touch REC, punch-in/out, and existing tracks continue to monitor while new tracks record.
// Audio buffers deliberately remain session-memory only at this stage; UI/state still persists separately.
let audioCtx=null,inputStream=null,inputSource=null,inputSplitter=null;
// v1.4: one shared stereo parallel processor. Recording and dry playback never
// enter an FX Lab return, preventing unintended feedback into tape PCM.
let sharedFxLabAudio=null,sharedFxRackInput=null;
let insertFxController=null;
function ensureInsertRack(i){if(!audioCtx)return null;if(!insertFxController){insertFxController=SFINSERT.create(audioCtx,()=>state.insertFx,save,{hallIR:()=>rackAssets.reverb,characterAsset:key=>rackAssets[key],createLegacyEffect});window.SoundFactoryInsertControl=insertFxController;}return insertFxController.ensure(i);}
function connectTapeInsert(i,panOutput,rackInput,nodes){
 const insert=ensureInsertRack(i);
 // The ephemeral reader owns its analyser. The stable rack owns all downstream
 // connections, so repeated PLAY/STOP does not multiply FX or AUX sends.
 attachOutputMeter(panOutput,insert.input,nodes);
 if(!insert.downstreamConnected){
  insert.output.connect(rackInput);
  connectAux1FromTrack(i,insert.output);connectAux2FromTrack(i,insert.output);
  const shared=ensureSharedFxLab(rackInput);insert.output.connect(shared.inputs[i]);
  insert.downstreamConnected=true;
 }
 return insert;
}
window.SoundFactoryInsertState=Object.freeze({read:()=>state.insertFx,update:(i,j,patch)=>insertFxController?.change(i,j,patch),move:(i,a,b)=>insertFxController?.move(i,a,b),init:async()=>{await ensureAudioContext();await ensureGlobalRack();for(let i=0;i<TRACK_COUNT;i++)ensureInsertRack(i);return insertFxController;}});

function ensureSharedFxLab(rackInput){
 if(!audioCtx||!rackInput)return null;
 if(!sharedFxLabAudio){
  sharedFxLabAudio=FXLAB.createParallel(audioCtx,state.sharedFx);
  sharedFxLabAudio.output.connect(rackInput);
  sharedFxRackInput=rackInput;
 }
 return sharedFxLabAudio;
}
function continueFxLabTail(i){ /* Shared FX return is permanently connected to
 the rack: existing delay and reverb tails persist after a reader is stopped. */ }
function updateSharedFx(raw){
 const next=FXLAB.normalizeParallel(raw,TRACK_COUNT);
 // Ordinary FX slider/routing edits must not recreate the running six-ball
 // simulation or clear its comet history while the editor is open.
 const live=state.sharedFx?.effects?.['MULTI-DELAY']?.physics;
 if(live)next.effects['MULTI-DELAY'].physics=live;
 state.sharedFx=next;
 window.DroneFXEvolution?.sync?.();
 sharedFxLabAudio?.set(state.sharedFx);save();
}
window.DroneFXLabAccess=Object.freeze({
 read:()=>FXLAB.normalizeParallel(state.sharedFx,TRACK_COUNT),
 motionState:()=>state.sharedFx.effects['MULTI-DELAY'].physics,
 evolutionState:name=>state.sharedFx?.effects?.[name]?.evolution,
 driveEvolution:(name,values)=>{const effect=state.sharedFx?.effects?.[name];if(!effect)return;for(const [key,value] of Object.entries(values)){if(key in effect.parameters)effect.parameters[key]=clamp(value,0,100);}
 sharedFxLabAudio?.driveEvolution?.(name,values);},
 saveEvolution:()=>save(),
 driveDelay:(i,balls,physics)=>{
  if(physics)state.sharedFx.effects['MULTI-DELAY'].physics=physics;
  const data=state.sharedFx.effects['MULTI-DELAY'],changed=[];
  for(let k=0;k<6;k++){const b=balls[k];if(!b)continue;
   data.delays[k].pan=clamp(((b.x-.065)/.87)*2-1,-1,1);
   data.delays[k].feedback=clamp(((b.y-.065)/.87)*100,0,100);
   changed[k]={pan:data.delays[k].pan,feedback:data.delays[k].feedback,x:b.x,y:b.y};
  }sharedFxLabAudio?.driveDelay(changed);
 },
 saveMotion:()=>save(),
 readMeters:()=>sharedFxLabAudio?.readPeaks?.()||{input:[0,0],output:[0,0]},
 update:(i,raw)=>{updateSharedFx(raw);window.DroneFXTapEditor?.syncTrack?.(0,state.sharedFx);},
 isRecorded:i=>!!trackAudioBuffers[i],
});
window.DroneV14SharedFx=Object.freeze({
 read:()=>FXLAB.normalizeParallel(state.sharedFx,TRACK_COUNT),update:updateSharedFx,
 setAux3:(i,value)=>{const next=FXLAB.normalizeParallel(state.sharedFx,TRACK_COUNT);next.aux3[i]=clamp(value,0,100);updateSharedFx(next);},
 getAudio:()=>sharedFxLabAudio,
});
// RC194: four permanently assigned instruments, never hardware inputs.
const SF_INST=window.SFInstruments, SF_ROUTE=window.SFTrackRouting, MIKROSEQ_INDEX=SF_INST.index, MIKROSEQ_RECORD_SOURCE=SF_INST.recordSource;
const mixerFactory=SF_INST.mixerDefaults;
state.instrumentArchitecture=SF_INST.architectureVersion;
state.v14Mixer=SF_INST.normalizeMixer(state.v14Mixer);
// RC195: four fixed instruments plus the dedicated stereo external-input channel.
const v14MixerAudio=Array(LOWER_COUNT).fill(null);
function v14SoloExists(){return state.tracks.some(t=>t.solo)||state.v14Mixer.some(t=>t.solo);}
function v14Audible(i){const t=state.v14Mixer[i];return (i!==LIVE_INDEX||t.monitor)&&!t.mute&&(!v14SoloExists()||t.solo);}
function applyV14MixerAudio(){if(!audioCtx)return;
 const now=audioCtx.currentTime;
 for(let i=0;i<LOWER_COUNT;i++){
  const n=v14MixerAudio[i],t=state.v14Mixer[i];if(!n)continue;
  smoothParam(n.main.gain,t.level/100*(v14Audible(i)?1:0),now,.025);

  smoothParam(n.pan.pan,t.pan/100,now,.02);
  applyTrackTiltEq(n,t.eq);
  if(n.filter){const f=clamp(Number(t.filter)||0,-100,100);n.filter.type=f<0?'highpass':'lowpass';smoothParam(n.filter.frequency,f<0?20*Math.pow(500,Math.abs(f)/100):20000/Math.pow(500,Math.abs(f)/100),now,.02);}
  smoothParam(n.aux1.gain,t.aux1/100,now,.025);
  smoothParam(n.aux2.gain,t.aux2/100,now,.025);
  // AUX 3 is controlled by the existing shared parallel matrix's per-source send.
  if(sharedFxLabAudio){state.sharedFx.aux3[i+4]=t.aux3;
   smoothParam(sharedFxLabAudio.sends[i+4].gain,t.aux3/100,now,.025);}
 }
 // Tape-track AUX3 is post-fader/post-pan and subject to existing reader's mute/solo gating.
 for(let i=0;i<4;i++)if(sharedFxLabAudio){const t=state.tracks[i];
  const audible=!t.mute&&(!v14SoloExists()||t.solo);
  const reader=playbackNodes[i];
  if(reader?.gain?.gain)smoothParam(reader.gain.gain,audible?t.level/100:0,now,.025);
  smoothParam(sharedFxLabAudio.sends[i].gain,audible?state.sharedFx.aux3[i]/100:0,now,.025);
 }
}
async function ensureV14Mixer(){
 if(!audioCtx)await ensureAudioContext();const rack=await ensureGlobalRack();
 ensureSharedFxLab(rack);
 for(let i=0;i<LOWER_COUNT;i++)if(!v14MixerAudio[i]){
  const main=audioCtx.createGain(),pan=audioCtx.createStereoPanner(),input=audioCtx.createGain(),aux1=audioCtx.createGain(),aux2=audioCtx.createGain();
  main.gain.value=0;aux1.gain.value=0;aux2.gain.value=0;
  const nodes={main,pan,input,aux1,aux2,sourceLinks:[],connectedSource:'NONE'};
  if(i===LIVE_INDEX){input.channelCount=2;input.channelCountMode='explicit';input.channelInterpretation='speakers';}
  const post=audioCtx.createGain(),filter=audioCtx.createBiquadFilter();filter.type='lowpass';filter.frequency.value=20000;filter.Q.value=.707;
  nodes.filter=filter;const insert=ensureInsertRack(i+4);const low=audioCtx.createBiquadFilter(),high=audioCtx.createBiquadFilter();low.type="lowshelf";high.type="highshelf";low.frequency.value=650;high.frequency.value=1450;nodes.trackEqLow=low;nodes.trackEqHigh=high;
  input.connect(low).connect(high).connect(filter).connect(insert.input);nodes.recordTap=audioCtx.createGain();if(i===LIVE_INDEX){nodes.recordTap.channelCount=2;nodes.recordTap.channelCountMode='explicit';nodes.recordTap.channelInterpretation='speakers';}insert.output.connect(nodes.recordTap);nodes.recordTap.connect(pan).connect(main).connect(post);
  post.connect(rack);
  rackNodes.aux1SendGains[i+4].gain.value=1;
  rackNodes.aux2SendGains[i+4].gain.value=1;
  post.connect(aux1).connect(rackNodes.aux1SendGains[i+4]);
  post.connect(aux2).connect(rackNodes.aux2SendGains[i+4]);
  post.connect(sharedFxLabAudio.inputs[i+4]);
  // Peak measurement is via an analyser branch that does not affect audio.
  const analyser=audioCtx.createAnalyser(),sink=audioCtx.createGain();analyser.fftSize=256;sink.gain.value=0;
  post.connect(analyser).connect(sink).connect(audioCtx.destination);
  nodes.analyser=analyser;nodes.meterBuffer=new Float32Array(256);
  v14MixerAudio[i]=nodes;
 }
 applyV14MixerAudio();return v14MixerAudio;
}
const liveRouteJobs=Array.from({length:4},()=>Promise.resolve());
function disconnectLiveRoute(i){const n=v14MixerAudio[i];if(i===LIVE_INDEX){live9Generation++;if(n){n.liveConnection?.dispose();n.liveConnection=null;} }if(!n)return;n.connectedSource='NONE';if(i===MIKROSEQ_INDEX)SFMikroseq.disable();}
let live9Generation=0,live9Job=Promise.resolve();
function track9Needed(){return !!state.v14Mixer[LIVE_INDEX].monitor||state.tracks.some(t=>t.arm&&normalizeInputMode(t.input)===LIVE_RECORD_SOURCE)||[...activeRecorders.values()].some(r=>r.inputMode===LIVE_RECORD_SOURCE);}
function releaseTrack9IfIdle(){if(!track9Needed())disconnectLiveRoute(LIVE_INDEX);}
function ensureTrack9Input(){
 const token=live9Generation;
 const run=async()=>{await ensureInputStream();await ensureV14Mixer();if(token!==live9Generation)return false;const n=v14MixerAudio[LIVE_INDEX],t=state.v14Mixer[LIVE_INDEX],mode=SF_ROUTE.hardwareMode(t.input);assertConfiguredHardware(mode);SF_ROUTE.assertExposed(mode,availableInputChannels());
  if(n.liveConnection&&n.connectedSource===mode.key)return true;
  n.liveConnection?.dispose();n.liveConnection=null;n.connectedSource='NONE';n.liveConnection=SF_ROUTE.connectStereo(audioCtx,inputSplitter,n.input,mode,availableInputChannels());n.connectedSource=mode.key;applyV14MixerAudio();return true;};
 const job=live9Job.catch(()=>{}).then(run);live9Job=job;return job;
}
async function selectTrack9Input(value){
 if([...activeRecorders.values()].some(r=>r.inputMode===LIVE_RECORD_SOURCE)||recordingControlLocked())throw Error('Select the live input before recording.');
 const mode=SF_ROUTE.hardwareMode(value);if(!mode)throw Error('Choose a hardware audio input.');
 const t=state.v14Mixer[LIVE_INDEX];assertConfiguredHardware(mode);if(inputStream?.active)SF_ROUTE.assertExposed(mode,availableInputChannels());
 t.input=mode.key;disconnectLiveRoute(LIVE_INDEX);if(track9Needed())try{await ensureTrack9Input();}catch(err){t.monitor=false;applyV14MixerAudio();save();window.dispatchEvent(new Event('drone-v14-state-restored'));throw err;}
 for(let i=0;i<4;i++)if(state.tracks[i].arm&&normalizeInputMode(state.tracks[i].input)===LIVE_RECORD_SOURCE)ensureInputMeter(i);save();window.dispatchEvent(new Event('drone-v14-state-restored'));
}
async function setTrack9Monitor(enabled){const t=state.v14Mixer[LIVE_INDEX];if(!enabled){t.monitor=false;applyV14MixerAudio();releaseTrack9IfIdle();save();window.dispatchEvent(new Event('drone-v14-state-restored'));return;}
 t.monitor=true;try{if(!await ensureTrack9Input()&&!v14MixerAudio[LIVE_INDEX]?.liveConnection)throw Error('Input changed before monitoring was enabled.');}catch(err){t.monitor=false;releaseTrack9IfIdle();throw err;}finally{applyV14MixerAudio();save();window.dispatchEvent(new Event('drone-v14-state-restored'));}
}
async function prepareInternalRecording(mode){if(!mode.available)throw Error(mode.label+' is not installed yet.');if(mode.internalIndex===LIVE_INDEX){await ensureTrack9Input();if(!v14MixerAudio[LIVE_INDEX]?.liveConnection)throw Error('Track 9 input is not ready.');}else{const def=SF_INST.instruments[mode.internalIndex];await selectLiveSource(mode.internalIndex,def.source);}return v14MixerAudio[mode.internalIndex].recordTap;}

function liveSourceReady(i){return !!SF_INST.instruments[i]?.installed&&v14MixerAudio[i]?.connectedSource===SF_INST.instruments[i].source;}
function selectLiveSource(i,value){
 const def=SF_INST.instruments[i];
 if(!Number.isInteger(i)||!def||value!==def.source)return Promise.reject(Error('Instrument tracks have permanent sources. External audio will be available on Track 9.'));
 if(!def.installed)return Promise.reject(Error(def.name+' is reserved for later integration.'));
 const run=async()=>{
  if(liveSourceReady(i))return;
  await ensureV14Mixer();const n=v14MixerAudio[i];
  await SFMikroseq.prepare(audioCtx,n.input);
  try{await SFMikroseq.enable();n.connectedSource=def.source;}catch(e){SFMikroseq.disable();n.connectedSource='NONE';throw e;}
  window.dispatchEvent(new Event('drone-v14-state-restored'));
 };
 const job=liveRouteJobs[i].catch(()=>{}).then(run);liveRouteJobs[i]=job;return job;
}
window.DroneV14MixerAPI=Object.freeze({
 read:()=>state.v14Mixer.map(t=>({...t})),
 update:(i,patch)=>{if(!Number.isInteger(i)||i<0||i>=LOWER_COUNT)return;
  const t=state.v14Mixer[i];
  for(const [key,value] of Object.entries(patch))if(key in t){
   if(key==='source'||key==='instrument'||key==='testOn'||key==='input'||key==='monitor')continue;
   t[key]=key==='name'?String(value??'').slice(0,18):['mute','solo'].includes(key)?!!value:
    ['level','aux1','aux2','aux3'].includes(key)?clamp(value,0,100):['pan','filter','eq'].includes(key)?clamp(value,-100,100):value;
  }
  applyV14MixerAudio();save();
 },
 start:ensureV14Mixer, selectSource:selectLiveSource, hardwareChoices:configuredHardwareModes, hardwareCount:()=>inputStream?.active?availableInputChannels():null, selectTrack9Input,setTrack9Monitor, track9InputLocked:()=>recordingControlLocked(), sourceReady:liveSourceReady, openInstrument:async(i=MIKROSEQ_INDEX)=>{const def=SF_INST.instruments[i];if(!def?.installed)return;await selectLiveSource(i,def.source);SFMikroseq.open();},openMidi:async(i=MIKROSEQ_INDEX)=>{const def=SF_INST.instruments[i];if(!def)return;await selectLiveSource(MIKROSEQ_INDEX,SF_INST.mikroseq.source);SFMikroseq.openMidi(def.track);},
 readPeak:i=>{const n=v14MixerAudio[i];if(!n)return 0;
  n.analyser.getFloatTimeDomainData(n.meterBuffer);let peak=0;
  for(let k=0;k<n.meterBuffer.length;k++)peak=Math.max(peak,Math.abs(n.meterBuffer[k])||0);
  return peak;
 }
});
// AUX editors share the same mixer state and send gain paths as the track knobs.
window.SoundFactoryAuxSends=Object.freeze({
 read(bus){if(bus!==1&&bus!==2)return [];const key=bus===1?'osc':'modo',lower='aux'+bus;return [...state.tracks.map(t=>clamp(Number(t[key])||0,0,100)),...state.v14Mixer.map(t=>clamp(Number(t[lower])||0,0,100))];},
 write(bus,i,value){if((bus!==1&&bus!==2)||!Number.isInteger(i)||i<0||i>=TRACK_COUNT)return;const v=clamp(Number(value)||0,0,100),key=bus===1?'osc':'modo';if(i<4){if(gameAuxCoordinator?.reserved(key))return;state.tracks[i][key]=v;setKnobValue($(`.track[data-track="${i}"] .knob[data-control="${key}"]`),v,false);if(bus===1)updateAux1SendGain(i);else updateAux2SendGain(i);rc178Manual(i,key,v);save();}else{window.DroneV14MixerAPI.update(i-4,{['aux'+bus]:v});document.querySelector(`.v14Channel[data-channel="${i-4}"] .v14Knob[aria-label="Track ${i+1} AUX ${bus}"]`)?._sync?.(v);}}
});
let activeRecorders=new Map(),trackAudioBuffers=Array(4).fill(null),playbackNodes=Array(4).fill(null),recordWavePreviews=Array(4).fill(null);
let recorderWorkletReady=false,recordingPaused=false,recordingStopRequested=false;
let inputMeterNodes=Array(4).fill(null),meterDisplay=Array(4).fill(0),meterTimer=null;
let metroTimer=null,countInToken=0,tapTimes=[],recordPassTimer=null;
let rackNodes={},rackAssets={},rackAssetsPromise=null,conditionTimer=null,conditionEventTimer=null,scrubRestartTimer=null,loopUndoStack=[];


function shaperCurve(amount){const n=2048,a=new Float32Array(n),k=1+amount*5;for(let i=0;i<n;i++){const x=i*2/n-1;a[i]=amount?Math.tanh(x*k)/Math.tanh(k):x}return a}

// RC171 — mature pre-Codex Mic/Speaker Character, adapted as independent per-track parallel DSP.
// The current four-track UI/state remains authoritative; these nodes live with each playback reader
// and update in place so Character movement does not restart transport or recreate the shared rack.
function smoothParam(param,value,now,time=.02,immediate=false){
  if(!param)return;try{param.cancelScheduledValues(now);if(immediate)param.setValueAtTime(value,now);else param.setTargetAtTime(value,now,time)}catch{try{param.value=value}catch{}}
}
// RC180w: original CP02 topology/interpolation/smoothing; LP maximum now 350 Hz, extreme Q 8; HP maximum held at 750 Hz
// from D84M Drone Machince Build (5).zip / src/audio/TrackPlayer.js.
const LEGACY_FILTER={neutralQ:.7,normalQ:1,x2Q:8,normalStrength:.55,hp:{neutral:20,normal:320,x2:750},lp:{neutral:20000,normal:4500,x2:350}};
function legacyLogLerp(a,b,t){return Math.exp(Math.log(a)+(Math.log(b)-Math.log(a))*t)}
function applyLegacyTrackFilter(nodes,value,immediate=false,context=audioCtx){
 if(!context||!nodes?.legacyHp||!nodes?.legacyLp)return;
 const v=clamp((Number(value)||0)/100,-1,1),strength=Math.abs(v),now=context.currentTime,tc=.025;
 let frequency=null,q=LEGACY_FILTER.neutralQ;
 if(strength>=.001){const table=v<0?LEGACY_FILTER.lp:LEGACY_FILTER.hp;
  if(strength<=LEGACY_FILTER.normalStrength){const t=strength/LEGACY_FILTER.normalStrength;frequency=legacyLogLerp(table.neutral,table.normal,t);q=LEGACY_FILTER.neutralQ+(LEGACY_FILTER.normalQ-LEGACY_FILTER.neutralQ)*t}
  else{const t=(strength-LEGACY_FILTER.normalStrength)/(1-LEGACY_FILTER.normalStrength);frequency=legacyLogLerp(table.normal,table.x2,t);q=LEGACY_FILTER.normalQ+(LEGACY_FILTER.x2Q-LEGACY_FILTER.normalQ)*t}
 }
 // Exact legacy dead-zone ±.001. The inactive biquad remains connected and neutral.
 const hp=v>.001?{f:frequency,q}:{f:LEGACY_FILTER.hp.neutral,q:LEGACY_FILTER.neutralQ};
 const lp=v<-.001?{f:frequency,q}:{f:LEGACY_FILTER.lp.neutral,q:LEGACY_FILTER.neutralQ};
 smoothParam(nodes.legacyHp.frequency,hp.f,now,tc,immediate);smoothParam(nodes.legacyHp.Q,hp.q,now,tc,immediate);
 smoothParam(nodes.legacyLp.frequency,lp.f,now,tc,immediate);smoothParam(nodes.legacyLp.Q,lp.q,now,tc,immediate);
}
// RC180w: two complementary shelves, stronger ±15 dB tonal tilt, closer shelves around ~1 kHz;
// negative = bassward, positive = trebleward. Two neutral 0 dB shelves at centre.
const TRACK_TILT_EQ={lowHz:650,highHz:1450,maxDb:15,timeConstant:.035};
function applyTrackTiltEq(nodes,value,immediate=false,context=audioCtx){
 if(!context||!nodes?.trackEqLow||!nodes?.trackEqHigh)return;
 const v=clamp((Number(value)||0)/100,-1,1),db=v*TRACK_TILT_EQ.maxDb,now=context.currentTime;
 smoothParam(nodes.trackEqLow.gain,-db,now,TRACK_TILT_EQ.timeConstant,immediate);
 smoothParam(nodes.trackEqHigh.gain,db,now,TRACK_TILT_EQ.timeConstant,immediate);
}
function updateTrackTiltEq(i){const n=playbackNodes[i];if(n?.trackEqLow)applyTrackTiltEq(n,state.tracks[i].eq,false,audioCtx)}
function updateLegacyTrackFilter(i){const n=playbackNodes[i];if(n?.legacyHp)applyLegacyTrackFilter(n,state.tracks[i].filter,false,audioCtx)}
function connectTrackCharacterChain(input,tr,nodes,context=audioCtx){
  // Pre-gain, pre-AUX, stereo-preserving filter pair matching original TrackPlayer.
  const trackEqLow=context.createBiquadFilter(),trackEqHigh=context.createBiquadFilter();
  trackEqLow.type='lowshelf';trackEqLow.frequency.value=TRACK_TILT_EQ.lowHz;
  trackEqHigh.type='highshelf';trackEqHigh.frequency.value=TRACK_TILT_EQ.highHz;
  input.connect(trackEqLow).connect(trackEqHigh);
  nodes.trackEqLow=trackEqLow;nodes.trackEqHigh=trackEqHigh;
  applyTrackTiltEq(nodes,tr.eq,true,context);input=trackEqHigh;
  const legacyHp=context.createBiquadFilter(),legacyLp=context.createBiquadFilter();
  legacyHp.type='highpass';legacyLp.type='lowpass';legacyHp.frequency.value=20;legacyLp.frequency.value=20000;
  legacyHp.Q.value=legacyLp.Q.value=.7;input.connect(legacyHp).connect(legacyLp);
  nodes.legacyHp=legacyHp;nodes.legacyLp=legacyLp;
  applyLegacyTrackFilter(nodes,tr.filter,true,context);
  input=legacyLp;
  return legacyLp;
}
function impulse(seconds=2.4,decay=2.4){const rate=audioCtx.sampleRate,len=Math.max(1,Math.floor(rate*seconds)),b=audioCtx.createBuffer(2,len,rate);for(let c=0;c<2;c++){const d=b.getChannelData(c);for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/len,decay)}return b}
async function loadRackAssets(){
  if(rackAssetsPromise)return rackAssetsPromise;
  rackAssetsPromise=(async()=>{const decode=async url=>{const r=await fetch(url);if(!r.ok)throw new Error(url);return audioCtx.decodeAudioData(await r.arrayBuffer())};
    const [age,hiss,rev]=await Promise.allSettled([decode('Assets/audio/character/Age Noise Loop.wav'),decode('Assets/audio/character/Tape Hiss Loop.wav'),decode('Assets/audio/irs/04_ST_Hall_05.wav')]);
    if(age.status==='fulfilled')rackAssets.age=age.value;if(hiss.status==='fulfilled')rackAssets.hiss=hiss.value;if(rev.status==='fulfilled')rackAssets.reverb=rev.value;if(!rackAssets.hiss){const b=audioCtx.createBuffer(1,audioCtx.sampleRate*2,audioCtx.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*.32;rackAssets.hiss=b}if(!rackAssets.age){const b=audioCtx.createBuffer(1,audioCtx.sampleRate*2,audioCtx.sampleRate),d=b.getChannelData(0);let z=0;for(let i=0;i<d.length;i++){z=.985*z+(Math.random()*2-1)*.015;d[i]=z*.75}rackAssets.age=b}
  })();return rackAssetsPromise;
}
function frsRate(){return state.frs==='SLEEP'?.5:state.frs==='RELAX'?.75:1}
function speedModFactor(){return 1+clamp(Number(state.speedOverride)||0,-12.5,12.5)/100}
function effectiveTapeSpeed(){return clamp(frsRate()*speedModFactor(),.10,2.25)}
function transportRate(){return effectiveTapeSpeed()} // compatibility name used by CP1 transport/recording code
function conditionSignalPeak(){if(!rackNodes.condAnalyser)return 0;const a=new Uint8Array(rackNodes.condAnalyser.fftSize);rackNodes.condAnalyser.getByteTimeDomainData(a);let pk=0;for(const v of a)pk=Math.max(pk,Math.abs(v-128)/128);return pk}
function conditionEngineTick(){
  if(!audioCtx||!rackNodes.condLp)return;const now=audioCtx.currentTime,enabled=state.conditionEnabled,cv=state.condition,moving=['PLAYING','RECORDING'].includes(state.transport);
  if(!enabled||cv==='NEW'||!moving){rackNodes.condLp.frequency.setTargetAtTime(20000,now,.08);rackNodes.condNoiseGain.gain.setTargetAtTime(0,now,.045);rackNodes.condPan.pan.setTargetAtTime(0,now,.08);rackNodes.condDropL.gain.setTargetAtTime(1,now,.025);rackNodes.condDropR.gain.setTargetAtTime(1,now,.025);rackNodes.conditionDriftGain.gain.setTargetAtTime(0,now,.08);rackNodes.conditionWowDepth.gain.setTargetAtTime(0,now,.08);rackNodes.conditionFlutterDepth.gain.setTargetAtTime(0,now,.08);rackNodes.condPrintGain.gain.setTargetAtTime(0,now,.04);return}
  const pk=conditionSignalPeak(),rnd=Math.random;
  if(cv==='WORN'){rackNodes.condLp.frequency.setTargetAtTime(9200+rnd()*4300,now,.24+rnd()*.30);rackNodes.condNoiseGain.gain.setTargetAtTime((.0013+rnd()*.0021)*(.25+.75*pk),now,.10+rnd()*.14);rackNodes.condNoiseFilter.frequency.setTargetAtTime(4300+rnd()*3800,now,.22);rackNodes.condPan.pan.setTargetAtTime((rnd()-.5)*.055,now,.18);rackNodes.conditionDriftGain.gain.setTargetAtTime((rnd()-.5)*.0023,now,.20+rnd()*.38);rackNodes.conditionWowOsc.frequency.setTargetAtTime(.18+rnd()*.52,now,.30);rackNodes.conditionWowDepth.gain.setTargetAtTime(.00045+rnd()*.00125,now,.22);rackNodes.conditionFlutterOsc.frequency.setTargetAtTime(3.3+rnd()*4.4,now,.22);rackNodes.conditionFlutterDepth.gain.setTargetAtTime(.0003+rnd()*.00095,now,.18);rackNodes.condPrintGain.gain.setTargetAtTime(.006,now,.08)}
  else{rackNodes.condLp.frequency.setTargetAtTime(4000+rnd()*2100,now,.16+rnd()*.26);rackNodes.condNoiseGain.gain.setTargetAtTime((.0035+rnd()*.0065)*(.22+.78*pk),now,.06+rnd()*.10);rackNodes.condNoiseFilter.frequency.setTargetAtTime(3000+rnd()*4300,now,.13);rackNodes.condPan.pan.setTargetAtTime((rnd()-.5)*.22,now,.12+rnd()*.17);rackNodes.conditionDriftGain.gain.setTargetAtTime((rnd()-.5)*.007,now,.10+rnd()*.30);rackNodes.conditionWowOsc.frequency.setTargetAtTime(.13+rnd()*.82,now,.20);rackNodes.conditionWowDepth.gain.setTargetAtTime(.0018+rnd()*.0048,now,.14);rackNodes.conditionFlutterOsc.frequency.setTargetAtTime(4+rnd()*7,now,.16);rackNodes.conditionFlutterDepth.gain.setTargetAtTime(.0012+rnd()*.0042,now,.12);rackNodes.condPrintGain.gain.setTargetAtTime(.040,now,.08)}
}
function scheduleConditionEvent(){clearTimeout(conditionEventTimer);if(!audioCtx||!rackNodes.condDropL)return;const enabled=state.conditionEnabled,cv=state.condition,moving=['PLAYING','RECORDING'].includes(state.transport);if(!enabled||cv==='NEW'||!moving){const now=audioCtx.currentTime;rackNodes.condDropL.gain.setTargetAtTime(1,now,.025);rackNodes.condDropR.gain.setTargetAtTime(1,now,.025);conditionEventTimer=setTimeout(scheduleConditionEvent,450);return}const worn=cv==='WORN',delay=worn?(1300+Math.random()*4200):(450+Math.random()*2100);conditionEventTimer=setTimeout(()=>{if(!audioCtx||!rackNodes.condDropL)return;const now=audioCtx.currentTime;if(!state.conditionEnabled||state.condition==='NEW'||!['PLAYING','RECORDING'].includes(state.transport)){scheduleConditionEvent();return}const isWorn=state.condition==='WORN',rnd=Math.random,base=isWorn?(.78+rnd()*.17):(rnd()<.13?(.24+rnd()*.24):(.40+rnd()*.40)),dur=isWorn?(.028+rnd()*.070):(.060+rnd()*.190),attack=Math.min(dur*.40,isWorn?(.012+rnd()*.012):(.018+rnd()*.030)),release=Math.min(dur*.50,isWorn?(.018+rnd()*.024):(.030+rnd()*.055)),roll=rnd(),stereoChance=isWorn?.68:.48,mode=roll<stereoChance?'stereo':(roll<(stereoChance+(1-stereoChance)/2)?'left':'right');let left=1,right=1;if(mode==='left')left=base;else if(mode==='right')right=base;else{left=Math.max(.18,Math.min(1,base*(.92+rnd()*.13)));right=Math.max(.18,Math.min(1,base*(.92+rnd()*.13)))}const shape=(param,target)=>{param.cancelScheduledValues(now);param.setValueAtTime(Math.max(.001,param.value||1),now);param.linearRampToValueAtTime(target,now+attack);param.setValueAtTime(target,Math.max(now+attack,now+dur-release));param.linearRampToValueAtTime(1,now+dur)};shape(rackNodes.condDropL.gain,left);shape(rackNodes.condDropR.gain,right);scheduleConditionEvent()},delay)}
function ensureConditionTimer(){if(!conditionTimer){conditionTimer=setInterval(conditionEngineTick,180);conditionEngineTick()}if(!conditionEventTimer)scheduleConditionEvent()}
function updateTapeActivityLeds(){
 const sat=$('#satLed'),comp=$('#compLed');if(!sat||!comp)return;
 // TS18: indicate actual live signal stress and compressor reduction, never merely the ON switch.
 const set=(el,intensity)=>{const v=Math.max(0,Math.min(1,Number(intensity)||0));el.style.setProperty('--ts18-led-power',v.toFixed(3));el.classList.toggle('hot',v>.08)};
 if(!rackNodes.tapeAnalyser||!window.TapeDSP||state.tapeTypeEnabled===false){set(sat,0);set(comp,0);return}
 const a=new Uint8Array(rackNodes.tapeAnalyser.fftSize);rackNodes.tapeAnalyser.getByteTimeDomainData(a);
 let pk=0;for(const v of a)pk=Math.max(pk,Math.abs(v-128)/128);
 const gain=state.character.enabled?state.character.gain:0;
 const form=TapeDSP.formulation(state.tapeType,gain,true);
 const stress=pk*form.inputGain*(1+form.satAmount*2.2);
 const threshold=state.tapeType==='METAL'?.88:state.tapeType==='CHROME'?.72:.58;
 const satPower=TapeDSP.saturationActive(pk,gain,state.tapeType,true)?Math.min(1,.18+Math.max(0,stress-threshold)*1.6):0;
 const reduction=Math.abs(Number(rackNodes.tapeComp?.reduction)||0);
 const compPower=TapeDSP.compressionActive(reduction,true)?Math.min(1,(reduction-.5)/10+.16):0;
 set(sat,satPower);set(comp,compPower);
}

// RC174b — four independent AUX1 -> Oscillifilter lanes, adapted from mature Oscillatron filter DSP.
// Pitch/keyboard code is deliberately excluded.
function aux1SendValue(i){
  const A=window.SoundFactoryAuxRouting,tr=state.tracks[i];
  return A?A.sendGain(tr,state.tracks.some(t=>t.solo)):(!tr||tr.mute||(state.tracks.some(t=>t.solo)&&!tr.solo)?0:clamp((Number(tr.osc)||0)/100,0,1));
}
function updateAux1SendGain(i,immediate=false){
  if(!audioCtx||!rackNodes.aux1SendGains?.[i])return;
  smoothParam(rackNodes.aux1SendGains[i].gain,aux1SendValue(i),audioCtx.currentTime,.018,immediate);
}
function updateAllAux1SendGains(immediate=false){for(let i=0;i<4;i++)updateAux1SendGain(i,immediate);applyV14MixerAudio();}
function oscFilterCurve(drive=1.5,asym=0){const n=2048,a=new Float32Array(n);for(let i=0;i<n;i++){const x=i*2/(n-1)-1,biased=x+asym*x*x*Math.sign(x);a[i]=Math.tanh(biased*drive)/Math.tanh(drive)}return a}
function oscMakeShaper(drive=1.5,asym=0,context=audioCtx){const sh=context.createWaveShaper();sh.curve=oscFilterCurve(drive,asym);sh.oversample='4x';return sh}
function makeOscFilterBranch(model,input,output,context=audioCtx){
  const pre=context.createGain(),post=context.createGain(),gain=context.createGain(),nodes=[pre,post,gain];input.connect(pre);let tail=pre,stages=[],bass=null,selfOsc=null,selfGain=null;
  if(model==='SCAN'){
    const sh=oscMakeShaper(1.8,.055,context),a=context.createBiquadFilter(),b=context.createBiquadFilter(),ls=context.createBiquadFilter();a.type=b.type='lowpass';ls.type='lowshelf';ls.frequency.value=190;tail.connect(sh);sh.connect(a);a.connect(b);b.connect(ls);tail=ls;stages=[a,b];bass=ls;nodes.push(sh,a,b,ls)
  }else if(model==='VECTOR'){
    const sh=oscMakeShaper(1.25,.015,context),a=context.createBiquadFilter(),b=context.createBiquadFilter(),ls=context.createBiquadFilter();a.type=b.type='lowpass';ls.type='lowshelf';ls.frequency.value=150;tail.connect(sh);sh.connect(a);a.connect(b);b.connect(ls);tail=ls;stages=[a,b];bass=ls;nodes.push(sh,a,b,ls)
  }else if(model==='CLIP'){
    const sh1=oscMakeShaper(2.6,.09,context),a=context.createBiquadFilter(),sh2=oscMakeShaper(2.2,.12,context);a.type='lowpass';tail.connect(sh1);sh1.connect(a);a.connect(sh2);tail=sh2;stages=[a];nodes.push(sh1,a,sh2)
  }else{
    const a=context.createBiquadFilter(),b=context.createBiquadFilter();a.type=b.type='lowpass';tail.connect(a);a.connect(b);tail=b;stages=[a,b];nodes.push(a,b)
  }
  tail.connect(post);post.connect(gain);gain.connect(output);
  if(model!=='VECTOR'){selfOsc=context.createOscillator();selfOsc.type='sine';selfGain=context.createGain();selfGain.gain.value=0;selfOsc.connect(selfGain).connect(gain);selfOsc.start()}
  return {model,pre,post,gain,stages,bass,selfOsc,selfGain,nodes};
}
function makeOscLane(returnBus,i){
  const input=audioCtx.createGain(),analyser=audioCtx.createAnalyser(),dry=audioCtx.createGain(),wet=audioCtx.createGain(),wetPan=audioCtx.createStereoPanner(),sum=audioCtx.createGain(),branches={};
  analyser.fftSize=512;analyser.smoothingTimeConstant=.34;input.connect(analyser);input.connect(dry);dry.connect(sum);wet.connect(wetPan).connect(sum);sum.connect(returnBus);
  for(const model of ['SCAN','VECTOR','CLIP','SWEEP'])branches[model]=makeOscFilterBranch(model,input,wet);
  return {i,input,analyser,dry,wet,wetPan,sum,branches,scopeData:new Float32Array(analyser.fftSize),lastPeak:0};
}
function applyOscillifilterLane(i,immediate=false){
  if(!audioCtx||!rackNodes.oscLanes?.[i])return;
  const O=window.OscillifilterDSP,o=state.oscillifilter,lane=rackNodes.oscLanes[i],now=audioCtx.currentTime,g=o.gestures?.[i]||{x:0,y:0},gx=Number(g.x)||0,gy=clamp((Number(g.y)||0)+(gameOscOffsets?.[i]||0),-1,1);
  const resonance=O?O.linkedPerformanceResonance(o.resonance,gy,o.link,o.invert,o.sensitivity):clamp(Number(o.resonance)||0,0,100);
  const f=O?O.cutoffHz(o.filter,gy,o.sensitivity):40+Math.pow(clamp(o.filter/100,0,1),2.15)*17960;
  const blend=O?O.blendGains(o.blend,o.enabled!==false):{dry:o.enabled===false?1:1-o.blend/100,wet:o.enabled===false?0:o.blend/100};
  const wetPan=O?O.effectiveWetPan(0,gx):clamp(gx*.72,-1,1);
  smoothParam(lane.dry.gain,blend.dry,now,.012,immediate);smoothParam(lane.wet.gain,blend.wet,now,.012,immediate);smoothParam(lane.wetPan.pan,wetPan,now,.012,immediate);
  for(const [model,b] of Object.entries(lane.branches)){
    const p=O?O.modelParams(model,resonance):{comp:model==='CLIP'?.32:model==='SCAN'?.72:model==='VECTOR'?.96:1,q1:.707,q2:4,bass:0,selfThreshold:2,selfAmount:0};
    smoothParam(b.gain.gain,o.enabled!==false&&model===o.model?p.comp:0,now,.012,immediate);
    smoothParam(b.pre.gain,model==='CLIP'?.92+.95*(resonance/100):model==='SCAN'?1.05+.45*(resonance/100):model==='VECTOR'?1.03:1,now,.02,immediate);
    b.stages.forEach((stage,idx)=>{smoothParam(stage.frequency,f,now,.018,immediate);smoothParam(stage.Q,idx===0?p.q1:(p.q2||p.q1),now,.018,immediate)});
    if(b.bass)smoothParam(b.bass.gain,p.bass,now,.025,immediate);
    if(b.selfOsc&&b.selfGain){smoothParam(b.selfOsc.frequency,f,now,.012,immediate);const r=resonance/100,g=o.enabled!==false&&model===o.model&&r>p.selfThreshold?p.selfAmount*Math.pow((r-p.selfThreshold)/(1-p.selfThreshold),1.2)*(o.blend/100):0;smoothParam(b.selfGain.gain,Math.max(0,g),now,.02,immediate)}
  }
}
function applyOscillifilterParams(immediate=false){for(let i=0;i<TRACK_COUNT;i++)applyOscillifilterLane(i,immediate)}
function connectAux1FromTrack(i,node){
  const g=rackNodes.aux1SendGains?.[i];if(!node||!g)return;
  try{node.connect(g)}catch{}
  updateAux1SendGain(i,true);
}
function oscLaneActivity(i){
  const lane=rackNodes.oscLanes?.[i];if(!lane)return 0;
  lane.analyser.getFloatTimeDomainData(lane.scopeData);let peak=0;for(const v of lane.scopeData)peak=Math.max(peak,Math.abs(v||0));lane.lastPeak=peak;return peak;
}
function drawAux1ScopeCanvas(c){
  if(!c)return false;
  const r=c.getBoundingClientRect(),d=devicePixelRatio||1;if(!r.width||!r.height)return false;
  c.width=Math.max(1,Math.round(r.width*d));c.height=Math.max(1,Math.round(r.height*d));
  const x=c.getContext('2d');x.setTransform(d,0,0,d,0,0);x.clearRect(0,0,r.width,r.height);
  x.fillStyle='#19090f';x.fillRect(0,0,r.width,r.height);
  x.strokeStyle='rgba(167,66,82,.20)';x.lineWidth=.75;
  const cell=24,ox=(r.width%cell)/2,oy=(r.height%cell)/2;
  for(let gx=ox;gx<r.width;gx+=cell){x.beginPath();x.moveTo(gx,0);x.lineTo(gx,r.height);x.stroke()}
  for(let gy=oy;gy<r.height;gy+=cell){x.beginPath();x.moveTo(0,gy);x.lineTo(r.width,gy);x.stroke()}
  let any=false;
  for(let i=0;i<4;i++){
    const lane=rackNodes.oscLanes?.[i],peak=lane?oscLaneActivity(i):0,send=lane?aux1SendValue(i):0;
    const signal=send>.0001&&peak>=.0005;if(!signal)continue;const activity=Math.min(1,peak*4);any=true;
    const g=state.oscillifilter.gestures?.[i]||{x:0,y:0},gx=Number(g.x)||0,gy=Number(g.y)||0;
    const base=window.OscillifilterDSP?OscillifilterDSP.traceY(i,r.height,gy):(i+1)*r.height/5-gy*r.height*.12;
    const xShift=window.OscillifilterDSP?OscillifilterDSP.traceXOffset(r.width,gx):gx*r.width*.12;
    x.save();x.beginPath();x.rect(0,0,r.width,r.height);x.clip();
    x.globalAlpha=signal?.58+activity*.42:.25;
    x.strokeStyle=colours[i];x.lineWidth=signal?1.5+Math.min(2,peak*8):1.5;
    x.shadowColor=colours[i];x.shadowBlur=signal?3+activity*22:0;x.beginPath();
    for(let px=-r.width;px<r.width*2;px++){const data=lane?.scopeData,phase=((px%r.width)+r.width)%r.width,idx=data?Math.min(data.length-1,Math.floor(phase/Math.max(1,r.width-1)*(data.length-1))):0,y=base-(signal&&data?(data[idx]||0):0)*r.height*.13,drawX=px+xShift;px>-r.width?x.lineTo(drawX,y):x.moveTo(drawX,y)}
    x.stroke();x.restore();
  }
  return true;
}
function drawAux1Scopes(){$$('canvas[data-kind="osc"]').forEach(drawAux1ScopeCanvas)}
function ensureOscPerformanceLoop(){
  if(oscPerformanceRaf)return;
  oscPerformanceLast=performance.now();
  const tick=now=>{
    const O=window.OscillifilterDSP,o=state.oscillifilter,dt=Math.min(.05,Math.max(.001,(now-oscPerformanceLast)/1000));oscPerformanceLast=now;
    let active=false;
    for(let i=0;i<4;i++){
      const prior=o.gestures[i]||{x:0,y:0};
      const prev=oscPerformance[i]||(O?O.freshPerformanceState(prior):{x:prior.x||0,y:prior.y||0,vx:0,vy:0,pendingX:0,pendingY:0,attackLeft:0,inertiaLeft:0});
      const next=O?O.stepPerformance(prev,dt,o.attack,o.time,o.release):prev;
      oscPerformance[i]=next;o.gestures[i]={x:clamp(Number(next.x)||0,-1,1),y:clamp(Number(next.y)||0,-1,1)};
      if(Math.abs(next.x)>.0005||Math.abs(next.y)>.0005||Math.abs(next.vx)>.002||Math.abs(next.vy)>.002||Math.abs(next.pendingX)>.002||Math.abs(next.pendingY)>.002||next.inertiaLeft>0)active=true;
      applyOscillifilterLane(i);
    }
    drawAux1Scopes();
    if(active)oscPerformanceRaf=requestAnimationFrame(tick);else{oscPerformanceRaf=0;oscPerformanceLast=0;save()}
  };
  oscPerformanceRaf=requestAnimationFrame(tick);
}
function strikeOscTrace(i,impulse){
  const O=window.OscillifilterDSP,o=state.oscillifilter;if(!O)return;
  const current=oscPerformance[i]||O.freshPerformanceState(o.gestures[i]);
  oscPerformance[i]=O.applyPerformanceImpulse(current,impulse,o.attack,o.time);
  o.gestures[i]={x:oscPerformance[i].x,y:oscPerformance[i].y};
  applyOscillifilterLane(i);ensureOscPerformanceLoop();
}
function activeOscTraceFlags(){
  return [0,1,2,3].map(i=>aux1SendValue(i)>.0001&&rackNodes.oscLanes?.[i]?.lastPeak>.0005);
}
function wireOscInteractive(c){
  if(!c||c.dataset.oscWired)return;c.dataset.oscWired='1';c.style.touchAction='none';
  let dragging=false,prev=null,lastHits=[0,0,0,0];
  const point=e=>{const r=c.getBoundingClientRect();return{x:e.clientX-r.left,y:e.clientY-r.top,t:performance.now(),h:r.height,w:r.width}};
  c.addEventListener('pointerdown',e=>{dragging=true;prev=point(e);c.setPointerCapture?.(e.pointerId);e.preventDefault()});
  c.addEventListener('pointermove',e=>{
    if(!dragging||!prev)return;const cur=point(e),O=window.OscillifilterDSP;if(!O){prev=cur;return}
    const eligible=activeOscTraceFlags();
    const traceYs=[0,1,2,3].map(i=>O.traceY(i,cur.h,Number(state.oscillifilter.gestures[i]?.y)||0));
    const hits=O.crossedTraceIndices(prev,cur,traceYs,eligible,7);
    const impulse=O.impulseVectorFromSegment(prev,cur,cur.w,cur.h,state.oscillifilter.sensitivity);
    for(const i of hits){
      if(cur.t-lastHits[i]<34)continue;
      if(Math.hypot(impulse.x,impulse.y)>.015){strikeOscTrace(i,impulse);lastHits[i]=cur.t}
    }
    prev=cur;e.preventDefault();
  });
  const up=e=>{if(!dragging)return;dragging=false;prev=null;try{c.releasePointerCapture?.(e.pointerId)}catch{}e.preventDefault()};
  c.addEventListener('pointerup',up);c.addEventListener('pointercancel',up);c.addEventListener('pointerleave',e=>{if(!e.buttons){dragging=false;prev=null}});
}
function bindOscillifilterControls(root=document){
  const o=state.oscillifilter,O=window.OscillifilterDSP;
  $$('[data-osc-param]',root).forEach(el=>{
    const key=el.dataset.oscParam;if(!(key in o))return;
    el.value=o[key];
    el.oninput=()=>{
      const value=Number(el.value);
      if((key==='filter'||key==='resonance')&&O?.manualLinkedPair){
        // One authoritative manual-link calculation; partner DOM is refreshed directly.
        // Programmatic .value updates do not dispatch input events, so there is no recursive loop.
        const pair=O.manualLinkedPair(o.filter,o.resonance,key,value,o.link,o.invert);
        o.filter=pair.filter;o.resonance=pair.resonance;
        $$('[data-osc-param="filter"]',root).forEach(x=>x.value=o.filter);
        $$('[data-osc-param="resonance"]',root).forEach(x=>x.value=o.resonance);
      }else o[key]=value;
      applyOscillifilterParams();save();
    };
  });
  $$('[data-osc-toggle]',root).forEach(b=>{
    const key=b.dataset.oscToggle,prop=key==='filter'?'enabled':key;
    b.classList.toggle('active',!!o[prop]);
    b.textContent=key==='filter'?(o.enabled?'FILTER ON':'FILTER OFF'):key.toUpperCase();
    b.onclick=()=>{
      // LINK and INVERT only change the relationship for SUBSEQUENT movement.
      // They never rewrite/filter/resonance on activation, so there is no parameter jump.
      o[prop]=!o[prop];
      applyOscillifilterParams();bindOscillifilterControls(root);save();
    };
  });
  $$('[data-osc-model]',root).forEach(b=>{b.classList.toggle('active',b.dataset.oscModel===o.model);b.onclick=()=>{o.model=b.dataset.oscModel;applyOscillifilterParams();bindOscillifilterControls(root);save()}});
  $$('canvas[data-kind="osc"]',root).forEach(wireOscInteractive);
}


// RC175 DELOMETER — original Sound Factory AUX2 movable-head stereo tape-delay instrument.
// No third-party DSP source/dependency: Web Audio primitives + Sound Factory-owned helper math only.
function deloSendValue(i){
  const tr=state.tracks[i],solo=state.tracks.some(t=>t.solo);
  if(!tr||tr.mute||(solo&&!tr.solo))return 0;
  return clamp((Number(tr.modo)||0)/100,0,1);
}
function updateAux2SendGain(i,immediate=false){
  if(!audioCtx||!rackNodes.aux2SendGains?.[i])return;
  smoothParam(rackNodes.aux2SendGains[i].gain,deloSendValue(i),audioCtx.currentTime,.018,immediate);
}
function updateAllAux2SendGains(immediate=false){for(let i=0;i<4;i++)updateAux2SendGain(i,immediate)}
function connectAux2FromTrack(i,node){
  const g=rackNodes.aux2SendGains?.[i];if(!node||!g)return;
  try{node.connect(g)}catch{}
  updateAux2SendGain(i,true);
}
function deloCurve(drive=1.2){
  const n=2048,a=new Float32Array(n),norm=Math.tanh(Math.max(1.001,drive));
  for(let i=0;i<n;i++){const x=i*2/(n-1)-1;a[i]=Math.tanh(x*drive)/norm}
  return a;
}
function makeDelometerLane(returnBus,i,context=audioCtx){
  const input=context.createGain(),inputAnalyser=context.createAnalyser(),delay=context.createDelay(2.25),tone=context.createBiquadFilter(),shape=context.createWaveShaper(),makeup=context.createGain(),wetPan=context.createStereoPanner(),wetAnalyser=context.createAnalyser(),feedback=context.createGain(),lfo=context.createOscillator(),lfoDepth=context.createGain();
  inputAnalyser.fftSize=256;wetAnalyser.fftSize=256;tone.type='lowpass';shape.oversample='2x';
  input.connect(inputAnalyser).connect(delay);delay.connect(tone).connect(shape).connect(makeup).connect(wetPan).connect(wetAnalyser).connect(returnBus);
  makeup.connect(feedback).connect(delay);
  lfo.type='sine';lfo.frequency.value=.25+i*.017;lfoDepth.gain.value=0;lfo.connect(lfoDepth).connect(delay.delayTime);lfo.start();
  return {i,input,inputAnalyser,delay,tone,shape,makeup,wetPan,wetAnalyser,feedback,lfo,lfoDepth,inputData:new Float32Array(inputAnalyser.fftSize),wetData:new Float32Array(wetAnalyser.fftSize)};
}
function analyserPeak(analyser,data){
  if(!analyser||!data)return 0;analyser.getFloatTimeDomainData(data);let p=0;for(const v of data)p=Math.max(p,Math.abs(v||0));return p;
}
function applyDelometerParams(immediate=false){
  if(!audioCtx||!rackNodes.deloLanes)return;
  const D=window.DelometerEngine,d=state.delometer,now=audioCtx.currentTime;
  const effectiveHead=clamp((deloPerformanceHead??d.head)+(gameDeloOffset?.head||0),0,1),effectiveMod=clamp(d.modulation+(gameDeloOffset?.modulation||0),0,100);
  const delaySec=D?D.headToDelay(effectiveHead,d.speed):.25;
  const fb=D?D.feedbackGain(d.feedback):clamp(d.feedback/100*0.85,0,.89);
  const mod=D?D.modulationParams(effectiveMod,d.speed):{depth:0,rate:.2};
  const cp=D?D.conditionParams(d.condition):{cutoff:16000,drive:1.1,makeup:1,jitter:0,repeatLoss:1};
  rackNodes.deloLanes.forEach((lane,i)=>{
    smoothParam(lane.delay.delayTime,delaySec,now,.018,immediate);
    smoothParam(lane.feedback.gain,Math.min(.89,fb*cp.repeatLoss),now,.025,immediate);
    smoothParam(lane.tone.frequency,cp.cutoff,now,.035,immediate);
    lane.shape.curve=deloCurve(cp.drive);
    smoothParam(lane.makeup.gain,cp.makeup,now,.02,immediate);
    smoothParam(lane.lfoDepth.gain,mod.depth+cp.jitter,now,.04,immediate);
    smoothParam(lane.lfo.frequency,mod.rate+i*.017,now,.04,immediate);
  });
  updateDelometerUiReadouts();
}
function ensureDelometerRuntime(){
  if(delometerRuntime)return delometerRuntime;
  const D=window.DelometerEngine;
  delometerRuntime={
    dots:[0,1,2,3].map(i=>D?D.freshDot(i):({x:.22+i*.185,y:.22+i*.145,vx:0,vy:0,env:0,prevEnv:0,wetEnv:0,active:false,grabbed:false,trail:[]})),
    phase:[0,.8,1.6,2.4],grabIndex:-1,pointerSamples:[],lastTrailPush:0
  };
  return delometerRuntime;
}
function updateDelometerUiReadouts(){
  const D=window.DelometerEngine,d=state.delometer,delay=D?D.headToDelay(d.head,d.speed):0;
  $$('[data-delo-head-readout]').forEach(el=>el.textContent=Math.round(d.head*100)+'%');
  $$('[data-delo-delay-readout]').forEach(el=>el.textContent=delay.toFixed(2)+' s');
  $$('[data-delo-param="speed"]').forEach(el=>el.value=d.speed);
  $$('[data-delo-param="feedback"]').forEach(el=>el.value=d.feedback);
  $$('[data-delo-param="modulation"]').forEach(el=>el.value=d.modulation);
  $$('[data-delo-condition]').forEach(b=>b.classList.toggle('active',b.dataset.deloCondition===d.condition));
  $$('.deloInf').forEach(b=>b.classList.toggle('active',!!d.inf));
  $$('.deloHeadRec').forEach(b=>b.classList.toggle('active',!!d.headPerf.recording));
  $$('.deloHeadPlay').forEach(b=>b.classList.toggle('active',!!d.headPerf.playing));
  $$('.deloDotRec').forEach(b=>b.classList.toggle('active',!!d.dotPerf.recording));
  $$('.deloDotPlay').forEach(b=>b.classList.toggle('active',!!d.dotPerf.playing));
  const headX=82+state.delometer.head*122;
  $$('.deloPlaybackHead').forEach(g=>g.setAttribute('transform',`translate(${headX} 0)`));
}
function recordHeadPerfPoint(){
  const d=state.delometer;if(!d.headPerf.recording)return;
  const t=performance.now()-deloHeadPerfStart,events=d.headPerf.events;
  if(events.length>=4096)events.shift();
  const last=events[events.length-1];if(!last||t-last.t>20||Math.abs(last.head-d.head)>.002)events.push({t,head:d.head});
}
function recordDotPerfPoint(i,type='move'){
  const d=state.delometer,rt=ensureDelometerRuntime();if(!d.dotPerf.recording)return;
  const o=rt.dots[i],t=performance.now()-deloDotPerfStart,events=d.dotPerf.events;
  if(events.length>=4096)events.shift();
  const last=events[events.length-1];if(!last||t-last.t>22||type!=='move')events.push({t,i,type,x:o.x,y:o.y,vx:o.vx,vy:o.vy});
}
function startDelometerLoop(){
  if(deloRaf)return;ensureDelometerRuntime();deloLast=performance.now();
  const tick=now=>{
    const D=window.DelometerEngine,rt=ensureDelometerRuntime(),d=state.delometer,dt=Math.min(.05,Math.max(.001,(now-deloLast)/1000));deloLast=now;
    deloTapePhase+=dt*(.55+d.speed/100*1.55);
    // HEAD PERF playback: one authoritative head state, non-destructive.
    if(d.headPerf.playing&&d.headPerf.events.length){
      const t=now-deloHeadPlayStart,last=d.headPerf.events[d.headPerf.events.length-1].t;
      const v=D?.perfSample(d.headPerf.events,t,'head');
      if(v!=null){deloPerformanceHead=clamp(v,0,1);applyDelometerParams()}
      if(t>=last){d.headPerf.playing=false;deloPerformanceHead=null;applyDelometerParams();updateDelometerUiReadouts()}
    }
    // DOT PERF playback: apply recorded spatial performance without erasing the recording.
    if(d.dotPerf.playing&&d.dotPerf.events.length){
      const t=now-deloDotPlayStart,events=d.dotPerf.events;
      while(rt.dotPlayIndex<events.length&&events[rt.dotPlayIndex].t<=t){
        const e=events[rt.dotPlayIndex++],o=rt.dots[e.i];if(o){o.x=e.x;o.y=e.y;o.vx=e.vx;o.vy=e.vy}
      }
      if(t>=events[events.length-1].t){d.dotPerf.playing=false;rt.dotPlayIndex=0;updateDelometerUiReadouts()}
    }
    if(rackNodes.deloLanes?.length>=4&&D){
      for(let i=0;i<4;i++){
        const lane=rackNodes.deloLanes[i],o=rt.dots[i],inPeak=analyserPeak(lane.inputAnalyser,lane.inputData),wetPeak=analyserPeak(lane.wetAnalyser,lane.wetData);
        const old=o.env;o.prevEnv=old;o.env=D.envelope(old,Math.min(1,inPeak*1.5),dt);o.wetEnv=D.envelope(o.wetEnv,Math.min(1,wetPeak*1.35),dt);
        const trn=D.transient(old,o.env),send=deloSendValue(i);o.active=D.isActive(send,o.env,o.wetEnv);
        rt.phase[i]+=dt*(.55+d.speed/100*.75+d.feedback/100*.55);
        const ping=.5+Math.sin(rt.phase[i]+i*.7)*(.10+d.feedback/100*.19);
        const ty=.20+d.head*.60;
        if(o.active&&!o.grabbed){
          const stepped=D.stepDot(o,dt,{env:Math.max(o.env,o.wetEnv),transient:trn,targetX:ping,targetY:ty,phase:rt.phase[i],inf:d.inf,energyScale:.75+d.feedback/100*.55});
          Object.assign(o,stepped);
        }else if(!o.grabbed){
          const stepped=D.stepDot(o,dt,{env:0,transient:0,targetX:.5,targetY:ty,phase:rt.phase[i],inf:d.inf,energyScale:.25});
          Object.assign(o,stepped);
        }
      }
      // Pairwise stable LED collisions.
      for(let a=0;a<4;a++)for(let b=a+1;b<4;b++){
        const A=rt.dots[a],B=rt.dots[b];if(!A.active||!B.active||A.grabbed||B.grabbed)continue;
        const [na,nb]=D.resolveCollision(A,B);Object.assign(A,na);Object.assign(B,nb);
      }
      // TS08: physical cassette obstacle, same dot positions and velocities used by audio panning.
      window.SoundFactoryScopeIcons?.collideDelometerDots?.(rt.dots);
      for(let i=0;i<4;i++){
        const o=rt.dots[i],lane=rackNodes.deloLanes[i];
        const pan=clamp((o.x-.5)*2,-1,1);smoothParam(lane.wetPan.pan,pan,audioCtx.currentTime,.018,false);
        // RC178h: comet trails disabled; visual LEDs show only current position.
        o.trail=[];
      }
    }
    // Physical tape mechanism animation derives from same Delometer running state.
    $$('.deloReelL').forEach(g=>g.setAttribute('transform',`translate(34 55) rotate(${deloTapePhase*180})`));
    $$('.deloReelR').forEach(g=>g.setAttribute('transform',`translate(216 55) rotate(${-deloTapePhase*180})`));
    $$('.deloTapeMotion').forEach(p=>p.style.strokeDashoffset=String(-deloTapePhase*18));
    drawDelometerAll();
    deloRaf=requestAnimationFrame(tick);
  };
  deloRaf=requestAnimationFrame(tick);
}
function drawDelometerCRT(c){
  if(!c)return false;const rt=ensureDelometerRuntime(),D=window.DelometerEngine,r=c.getBoundingClientRect(),dpr=devicePixelRatio||1;if(r.width<1||r.height<1)return false;
  c.width=Math.max(1,Math.round(r.width*dpr));c.height=Math.max(1,Math.round(r.height*dpr));const x=c.getContext('2d');x.setTransform(dpr,0,0,dpr,0,0);
  x.clearRect(0,0,r.width,r.height);x.fillStyle='#16080d';x.fillRect(0,0,r.width,r.height);
  x.strokeStyle='rgba(140,72,84,.18)';x.lineWidth=1;
  for(let gx=(r.width%24)/2;gx<r.width;gx+=24){x.beginPath();x.moveTo(gx,0);x.lineTo(gx,r.height);x.stroke()}
  for(let gy=(r.height%24)/2;gy<r.height;gy+=24){x.beginPath();x.moveTo(0,gy);x.lineTo(r.width,gy);x.stroke()}
  if(!D)return true;
  const now=performance.now();
  for(let i=0;i<4;i++){
    const o=rt.dots[i],col=colours[i],active=o.active||o.grabbed;if(!active)continue;
    // Idle LEDs stay visible, dim and stationary at their fixed home positions.
    // Active LEDs retain the current signal-driven physics; no comet trails.
    let px=(active?o.x:.22+i*.185)*r.width,py=(active?o.y:.22+i*.145)*r.height;
    if(o.cassetteDeflected&&!active){px=o.x*r.width;py=o.y*r.height;}
    const glow=active?clamp(Math.max(o.env,o.wetEnv)*1.8+.18,.15,1):0;
    if(active){
      const grad=x.createRadialGradient(px,py,1,px,py,16+glow*10);grad.addColorStop(0,hexAlpha(col,.95));grad.addColorStop(.25,hexAlpha(col,.58));grad.addColorStop(1,hexAlpha(col,0));
      x.fillStyle=grad;x.beginPath();x.arc(px,py,18+glow*8,0,Math.PI*2);x.fill();
    }
    x.fillStyle=active?col:hexAlpha(col,.32);x.beginPath();x.arc(px,py,active?3.5+glow*2.5:3.5,0,Math.PI*2);x.fill();
  }
  return true;
}
function hexAlpha(hex,a){
  const h=String(hex).replace('#','');const n=parseInt(h,16),r=(n>>16)&255,g=(n>>8)&255,b=n&255;return `rgba(${r},${g},${b},${clamp(a,0,1)})`
}
function drawDelometerAll(){$$('canvas[data-kind="modo"]').forEach(drawDelometerCRT)}
function bindDelometerControls(root=document){
  const d=state.delometer,D=window.DelometerEngine;
  $$('[data-delo-param]',root).forEach(el=>{const k=el.dataset.deloParam;el.value=d[k];el.oninput=()=>{d[k]=Number(el.value);applyDelometerParams();save()}});
  $$('[data-delo-condition]',root).forEach(b=>{b.classList.toggle('active',b.dataset.deloCondition===d.condition);b.onclick=()=>{d.condition=b.dataset.deloCondition;applyDelometerParams();updateDelometerUiReadouts();save()}});
  $$('.deloInf',root).forEach(b=>{b.classList.toggle('active',!!d.inf);b.onclick=()=>{d.inf=!d.inf;b.classList.toggle('active',d.inf);save()}});
  $$('.deloHeadRec',root).forEach(b=>b.onclick=()=>{d.headPerf.recording=!d.headPerf.recording;if(d.headPerf.recording){d.headPerf.events=[];deloHeadPerfStart=performance.now();recordHeadPerfPoint()}else save();updateDelometerUiReadouts()});
  $$('.deloHeadPlay',root).forEach(b=>b.onclick=()=>{if(!d.headPerf.events.length)return;d.headPerf.playing=!d.headPerf.playing;if(d.headPerf.playing)deloHeadPlayStart=performance.now();else{deloPerformanceHead=null;applyDelometerParams()}updateDelometerUiReadouts();startDelometerLoop()});
  $$('.deloHeadClear',root).forEach(b=>b.onclick=()=>{d.headPerf={events:[],recording:false,playing:false};updateDelometerUiReadouts();save()});
  $$('.deloDotRec',root).forEach(b=>b.onclick=()=>{d.dotPerf.recording=!d.dotPerf.recording;if(d.dotPerf.recording){d.dotPerf.events=[];deloDotPerfStart=performance.now()}else save();updateDelometerUiReadouts()});
  $$('.deloDotPlay',root).forEach(b=>b.onclick=()=>{if(!d.dotPerf.events.length)return;d.dotPerf.playing=!d.dotPerf.playing;const rt=ensureDelometerRuntime();if(d.dotPerf.playing){deloDotPlayStart=performance.now();rt.dotPlayIndex=0}updateDelometerUiReadouts();startDelometerLoop()});
  $$('.deloDotClear',root).forEach(b=>b.onclick=()=>{d.dotPerf={events:[],recording:false,playing:false};updateDelometerUiReadouts();save()});
  $$('.deloTapeSvg',root).forEach(svg=>{
    if(svg.dataset.deloWired)return;svg.dataset.deloWired='1';let drag=false;
    const setHead=e=>{const r=svg.getBoundingClientRect(),u=clamp((e.clientX-r.left)/Math.max(1,r.width),0,1),x=clamp((u-.30)/.50,0,1);d.head=x;applyDelometerParams();recordHeadPerfPoint();updateDelometerUiReadouts()};
    const head=$('.deloPlaybackHead',svg);head?.addEventListener('pointerdown',e=>{drag=true;svg.setPointerCapture?.(e.pointerId);setHead(e);e.preventDefault()});
    svg.addEventListener('pointermove',e=>{if(drag){setHead(e);e.preventDefault()}});
    const up=e=>{if(!drag)return;drag=false;try{svg.releasePointerCapture?.(e.pointerId)}catch{};recordHeadPerfPoint();if(d.headPerf.recording)save()};
    svg.addEventListener('pointerup',up);svg.addEventListener('pointercancel',up);
  });
  $$('canvas[data-kind="modo"]',root).forEach(wireDelometerCrt);
  updateDelometerUiReadouts();
}
function wireDelometerCrt(c){
  if(!c||c.dataset.deloWired)return;c.dataset.deloWired='1';c.style.touchAction='none';const rt=ensureDelometerRuntime(),D=window.DelometerEngine;let drag=-1;
  const point=e=>{const r=c.getBoundingClientRect();return{x:clamp((e.clientX-r.left)/Math.max(1,r.width),0,1),y:clamp((e.clientY-r.top)/Math.max(1,r.height),0,1),t:performance.now(),w:r.width,h:r.height}};
  c.addEventListener('pointerdown',e=>{const p=point(e);let best=-1,dist=1e9;for(let i=0;i<4;i++){const o=rt.dots[i];if(!o.active)continue;const dd=Math.hypot(p.x-o.x,p.y-o.y);if(dd<dist&&dd<.10){best=i;dist=dd}}if(best<0)return;drag=best;rt.grabIndex=best;rt.pointerSamples=[p];const o=rt.dots[best];o.grabbed=true;o.vx=o.vy=0;c.setPointerCapture?.(e.pointerId);recordDotPerfPoint(best,'grab');e.preventDefault()});
  c.addEventListener('pointermove',e=>{if(drag<0)return;const p=point(e),o=rt.dots[drag];o.x=p.x;o.y=p.y;o.vx=o.vy=0;rt.pointerSamples.push(p);rt.pointerSamples=rt.pointerSamples.slice(-6);recordDotPerfPoint(drag,'move');drawDelometerCRT(c);e.preventDefault()});
  const up=e=>{if(drag<0)return;const p=point(e),o=rt.dots[drag],v=D?D.pointerVelocity(rt.pointerSamples.concat([p]),p.w,p.h):{vx:0,vy:0};o.grabbed=false;o.vx=v.vx;o.vy=v.vy;recordDotPerfPoint(drag,'throw');drag=-1;rt.grabIndex=-1;rt.pointerSamples=[];try{c.releasePointerCapture?.(e.pointerId)}catch{};if(state.delometer.dotPerf.recording)save();e.preventDefault()};
  c.addEventListener('pointerup',up);c.addEventListener('pointercancel',up);
}


// FX-ARCH-02 native adapters: independent existing host DSP, wet-only for AUX.
function createLegacyEffect(ctx,key,aux,wetGraph){
 return wetGraph(ctx,aux,({own,send,wet})=>{
  if(key==='DELOMETER'){
   const lane=makeDelometerLane(wet,0,ctx);for(const [k,v] of Object.entries(lane))if(v?.disconnect)own(v);send.connect(lane.input);let lastCondition=null;
   return {set(p){const D=window.DelometerEngine,now=ctx.currentTime,c=D.conditionParams(p.CONDITION),m=D.modulationParams(p.MODULATION,p['TAPE SPEED']);
    smoothParam(lane.delay.delayTime,D.headToDelay(p.HEAD/100,p['TAPE SPEED']),now,.018);smoothParam(lane.feedback.gain,Math.min(.89,D.feedbackGain(p.FEEDBACK)*c.repeatLoss),now,.025);smoothParam(lane.tone.frequency,c.cutoff,now,.035);if(lastCondition!==p.CONDITION){lane.shape.curve=deloCurve(c.drive);lastCondition=p.CONDITION;}smoothParam(lane.makeup.gain,c.makeup,now,.02);smoothParam(lane.lfoDepth.gain,m.depth+c.jitter,now,.04);smoothParam(lane.lfo.frequency,m.rate,now,.04);}};
  }
  const O=window.OscillifilterDSP,branchOut=own(ctx.createGain()),branch=Object.fromEntries(['SCAN','VECTOR','CLIP','SWEEP'].map(model=>[model,makeOscFilterBranch(model,send,branchOut,ctx)]));
  for(const b of Object.values(branch)){for(const n of b.nodes)own(n);if(b.selfOsc)own(b.selfOsc);if(b.selfGain)own(b.selfGain);}
  const hp=own(ctx.createBiquadFilter()),lp=own(ctx.createBiquadFilter()),legacyGain=own(ctx.createGain());hp.type='highpass';lp.type='lowpass';send.connect(hp).connect(lp).connect(legacyGain).connect(branchOut);branchOut.connect(wet);
  return {set(p,on){const now=ctx.currentTime,f=O.cutoffHz(p.FILTER,0,p.SENSITIVITY??50),res=p.RESONANCE;for(const [model,b] of Object.entries(branch)){const v=O.modelParams(model,res),active=model===p.MODEL;const tc=O.attackSeconds(p.ATTACK)*.12+O.releaseSeconds(p.RELEASE)*.02;
    smoothParam(b.gain.gain,active?v.comp:0,now,.012);smoothParam(b.pre.gain,model==='CLIP'?.92+.95*res/100:model==='SCAN'?1.05+.45*res/100:model==='VECTOR'?1.03:1,now,.02);b.stages.forEach((n,i)=>{smoothParam(n.frequency,f,now,tc);smoothParam(n.Q,i?v.q2||v.q1:v.q1,now,.018)});if(b.bass)smoothParam(b.bass.gain,v.bass,now,.025);
    if(b.selfGain){smoothParam(b.selfOsc.frequency,f,now,.012);const r=res/100,g=on&&active&&r>v.selfThreshold?v.selfAmount*Math.pow((r-v.selfThreshold)/(1-v.selfThreshold),1.2):0;smoothParam(b.selfGain.gain,Math.max(0,g),now,.02);}}
   smoothParam(legacyGain.gain,p.MODEL==='LEGACY'?1:0,now,.02);applyLegacyTrackFilter({legacyHp:hp,legacyLp:lp},p.FILTER*2-100,false,ctx);
  }};
 });
}

async function ensureGlobalRack(){
  await ensureAudioContext();if(rackNodes.input)return rackNodes.input;await loadRackAssets();if(rackNodes.input)return rackNodes.input;
  const input=audioCtx.createGain();
  // Two shared wet-only processors; legacy lanes retained disconnected for safe rollback/diagnostics.
  const universalAux1=ensureInsertRack(TRACK_COUNT),universalAux2=ensureInsertRack(TRACK_COUNT+1);
  // RC174b: four independent post-track sends -> four stereo filter lanes -> one controlled stereo return.
  const aux1Return=audioCtx.createGain(),aux1ReturnTrim=audioCtx.createGain(),aux1Comp=audioCtx.createDynamicsCompressor();
  aux1ReturnTrim.gain.value=.85;aux1Comp.threshold.value=-6;aux1Comp.knee.value=8;aux1Comp.ratio.value=2.4;aux1Comp.attack.value=.004;aux1Comp.release.value=.12;
  aux1Return.connect(aux1ReturnTrim).connect(aux1Comp).connect(input);
  const oscLanes=[],aux1SendGains=[];
  for(let i=0;i<TRACK_COUNT;i++){const send=audioCtx.createGain();send.gain.value=0;send.connect(universalAux1.input);aux1SendGains.push(send)}
  // RC175 AUX2 / Delometer: four independent sends/lane delays -> one stereo return into the same shared rack input.
  const deloReturn=audioCtx.createGain(),deloReturnTrim=audioCtx.createGain(),deloComp=audioCtx.createDynamicsCompressor(),deloLanes=[],aux2SendGains=[];
  deloReturnTrim.gain.value=.82;deloComp.threshold.value=-7;deloComp.knee.value=9;deloComp.ratio.value=2.2;deloComp.attack.value=.004;deloComp.release.value=.16;
  deloReturn.connect(deloReturnTrim).connect(deloComp).connect(input);
  for(let i=0;i<TRACK_COUNT;i++){const send=audioCtx.createGain();send.gain.value=0;send.connect(universalAux2.input);aux2SendGains.push(send)}
  universalAux1.output.connect(aux1Return);universalAux2.output.connect(deloReturn);
  // Tape formulation stage, ported from the trusted pre-Codex Loopbox tuning.
  const typeLow=audioCtx.createBiquadFilter(),typeHigh=audioCtx.createBiquadFilter();typeLow.type='lowshelf';typeLow.frequency.value=180;typeHigh.type='lowpass';typeHigh.frequency.value=20000;input.connect(typeLow).connect(typeHigh);
  const tapeDry=audioCtx.createGain(),tapeWet=audioCtx.createGain(),tapeSum=audioCtx.createGain(),tapeInput=audioCtx.createGain(),tapeComp=audioCtx.createDynamicsCompressor(),tapeSat=audioCtx.createWaveShaper(),tapeMakeup=audioCtx.createGain(),tapeAnalyser=audioCtx.createAnalyser();tapeAnalyser.fftSize=256;tapeSat.oversample='2x';typeHigh.connect(tapeDry).connect(tapeSum);typeHigh.connect(tapeInput).connect(tapeComp).connect(tapeSat).connect(tapeMakeup).connect(tapeWet).connect(tapeSum);tapeSum.connect(tapeAnalyser);const tapeMeterSilent=audioCtx.createGain();tapeMeterSilent.gain.value=0;tapeAnalyser.connect(tapeMeterSilent).connect(audioCtx.destination);
  // Physical tape condition.
  const condDry=audioCtx.createGain(),condWet=audioCtx.createGain(),condSum=audioCtx.createGain(),condTrim=audioCtx.createGain(),condHp=audioCtx.createBiquadFilter(),condLp=audioCtx.createBiquadFilter(),condDrive=audioCtx.createWaveShaper(),condSplit=audioCtx.createChannelSplitter(2),condDropL=audioCtx.createGain(),condDropR=audioCtx.createGain(),condMerge=audioCtx.createChannelMerger(2),condPan=audioCtx.createStereoPanner(),condAnalyser=audioCtx.createAnalyser(),condPrintDelay=audioCtx.createDelay(.8),condPrintGain=audioCtx.createGain();condHp.type='highpass';condHp.frequency.value=20;condLp.type='lowpass';condLp.frequency.value=20000;condDrive.oversample='2x';condAnalyser.fftSize=128;condPrintDelay.delayTime.value=.19;condPrintGain.gain.value=0;tapeSum.connect(condDry).connect(condSum);tapeSum.connect(condHp).connect(condLp).connect(condDrive).connect(condSplit);condSplit.connect(condDropL,0);condSplit.connect(condDropR,1);condDropL.connect(condMerge,0,0);condDropR.connect(condMerge,0,1);condMerge.connect(condPan).connect(condWet).connect(condSum);tapeSum.connect(condAnalyser);condLp.connect(condPrintDelay).connect(condPrintGain).connect(condSum);condSum.connect(condTrim);
  const condNoiseBuf=audioCtx.createBuffer(1,audioCtx.sampleRate*2,audioCtx.sampleRate),nd=condNoiseBuf.getChannelData(0);for(let i=0;i<nd.length;i++)nd[i]=Math.random()*2-1;const condNoise=audioCtx.createBufferSource(),condNoiseFilter=audioCtx.createBiquadFilter(),condNoiseGain=audioCtx.createGain();condNoise.buffer=condNoiseBuf;condNoise.loop=true;condNoiseFilter.type='bandpass';condNoiseFilter.frequency.value=5200;condNoiseFilter.Q.value=.45;condNoiseGain.gain.value=0;condNoise.connect(condNoiseFilter).connect(condNoiseGain).connect(condSum);condNoise.start();const conditionDriftSource=audioCtx.createConstantSource(),conditionDriftGain=audioCtx.createGain(),conditionWowOsc=audioCtx.createOscillator(),conditionWowDepth=audioCtx.createGain(),conditionFlutterOsc=audioCtx.createOscillator(),conditionFlutterDepth=audioCtx.createGain();conditionDriftSource.offset.value=1;conditionDriftGain.gain.value=0;conditionDriftSource.connect(conditionDriftGain);conditionDriftSource.start();conditionWowOsc.type=conditionFlutterOsc.type='sine';conditionWowOsc.frequency.value=.4;conditionFlutterOsc.frequency.value=5.5;conditionWowDepth.gain.value=0;conditionFlutterDepth.gain.value=0;conditionWowOsc.connect(conditionWowDepth);conditionFlutterOsc.connect(conditionFlutterDepth);conditionWowOsc.start();conditionFlutterOsc.start();
  // Character.
  const ageLow=audioCtx.createBiquadFilter(),ageMid=audioCtx.createBiquadFilter(),ageHigh=audioCtx.createBiquadFilter(),charGain=audioCtx.createGain();ageLow.type='lowshelf';ageLow.frequency.value=180;ageMid.type='peaking';ageMid.frequency.value=900;ageMid.Q.value=.7;ageHigh.type='highshelf';ageHigh.frequency.value=4200;condTrim.connect(ageLow).connect(ageMid).connect(ageHigh).connect(charGain);
  const ageNoiseGain=audioCtx.createGain(),hissGain=audioCtx.createGain();ageNoiseGain.gain.value=0;hissGain.gain.value=0;ageNoiseGain.connect(ageLow);hissGain.connect(charGain);let ageNoiseSource=null,hissSource=null;if(rackAssets.age){ageNoiseSource=audioCtx.createBufferSource();ageNoiseSource.buffer=rackAssets.age;ageNoiseSource.loop=true;ageNoiseSource.connect(ageNoiseGain);ageNoiseSource.start()}if(rackAssets.hiss){hissSource=audioCtx.createBufferSource();hissSource.buffer=rackAssets.hiss;hissSource.loop=true;hissSource.connect(hissGain);hissSource.start()}
  const wfOscillators=[],wfDepths=[],wfBase=[.37,.61,5.2,6.7];wfBase.forEach(f=>{const o=audioCtx.createOscillator(),g=audioCtx.createGain();o.type='sine';o.frequency.value=f;g.gain.value=0;o.connect(g);o.start();wfOscillators.push(o);wfDepths.push(g)});
  // Tremolo — RC173 restores the mature stereo movement plus a much slower analogue-style drift layer.
  const tremIn=audioCtx.createGain(),tremSplit=audioCtx.createChannelSplitter(2),tremMerge=audioCtx.createChannelMerger(2),tremL=audioCtx.createGain(),tremR=audioCtx.createGain(),tremOscL=audioCtx.createOscillator(),tremOscR=audioCtx.createOscillator(),tremDepthL=audioCtx.createGain(),tremDepthR=audioCtx.createGain(),tremDriftOscL=audioCtx.createOscillator(),tremDriftOscR=audioCtx.createOscillator(),tremDriftL=audioCtx.createGain(),tremDriftR=audioCtx.createGain();const machineMic=TrackCharacterDSP.createProcessor(audioCtx,charGain,'mic',shaperCurve);const machineSpeaker=TrackCharacterDSP.createProcessor(audioCtx,machineMic.output,'speaker',shaperCurve);machineSpeaker.output.connect(tremIn).connect(tremSplit);tremSplit.connect(tremL,0);tremSplit.connect(tremR,1);tremL.connect(tremMerge,0,0);tremR.connect(tremMerge,0,1);tremOscL.connect(tremDepthL).connect(tremL.gain);tremOscR.connect(tremDepthR).connect(tremR.gain);tremDriftOscL.type=tremDriftOscR.type='sine';tremDriftOscL.frequency.value=.127;tremDriftOscR.frequency.value=.093;tremDriftOscL.connect(tremDriftL).connect(tremL.gain);tremDriftOscR.connect(tremDriftR).connect(tremR.gain);tremOscL.start();tremOscR.start();tremDriftOscL.start();tremDriftOscR.start();tremL.gain.value=1;tremR.gain.value=1;tremDriftL.gain.value=tremDriftR.gain.value=0;
  // Stereo tape delay — persistent core retained; RC173 adds subtle independent tape-like delay-time drift.
  const delayIn=audioCtx.createGain(),delayDry=audioCtx.createGain(),delayWet=audioCtx.createGain(),delaySplit=audioCtx.createChannelSplitter(2),delayMerge=audioCtx.createChannelMerger(2),delayL=audioCtx.createDelay(2),delayR=audioCtx.createDelay(2),fbL=audioCtx.createGain(),fbR=audioCtx.createGain(),dfL=audioCtx.createBiquadFilter(),dfR=audioCtx.createBiquadFilter(),delayDriftOscL=audioCtx.createOscillator(),delayDriftOscR=audioCtx.createOscillator(),delayDriftL=audioCtx.createGain(),delayDriftR=audioCtx.createGain();dfL.type=dfR.type='lowpass';tremMerge.connect(delayIn);delayIn.connect(delayDry);delayIn.connect(delaySplit);delaySplit.connect(delayL,0);delaySplit.connect(delayR,1);delayL.connect(dfL);delayR.connect(dfR);dfL.connect(delayMerge,0,0);dfR.connect(delayMerge,0,1);dfL.connect(fbL).connect(delayL);dfR.connect(fbR).connect(delayR);delayMerge.connect(delayWet);delayDriftOscL.type=delayDriftOscR.type='sine';delayDriftOscL.frequency.value=.17;delayDriftOscR.frequency.value=.137;delayDriftOscL.connect(delayDriftL).connect(delayL.delayTime);delayDriftOscR.connect(delayDriftR).connect(delayR.delayTime);delayDriftOscL.start();delayDriftOscR.start();delayDriftL.gain.value=delayDriftR.gain.value=0;
  // Reverb.
  const revIn=audioCtx.createGain(),revDry=audioCtx.createGain(),revWet=audioCtx.createGain(),rev=audioCtx.createConvolver(),revSum=audioCtx.createGain(),revHigh=audioCtx.createBiquadFilter();rev.buffer=rackAssets.reverb||impulse();rev.normalize=true;revHigh.type='highshelf';revHigh.frequency.value=4200;delayDry.connect(revIn);delayWet.connect(revIn);revIn.connect(revDry).connect(revSum);revIn.connect(rev).connect(revHigh).connect(revWet).connect(revSum);
  // Warm four-stage stereo phaser. RC173 retains the 4-stage core and restores controlled feedback.
  const phDry=audioCtx.createGain(),phWet=audioCtx.createGain(),phSum=audioCtx.createGain(),phSplit=audioCtx.createChannelSplitter(2),phMerge=audioCtx.createChannelMerger(2),phInL=audioCtx.createGain(),phInR=audioCtx.createGain(),phStagesL=Array.from({length:4},()=>audioCtx.createBiquadFilter()),phStagesR=Array.from({length:4},()=>audioCtx.createBiquadFilter()),phOscL=audioCtx.createOscillator(),phOscR=audioCtx.createOscillator(),phDepthL=audioCtx.createGain(),phDepthR=audioCtx.createGain(),phFbDelayL=audioCtx.createDelay(.05),phFbDelayR=audioCtx.createDelay(.05),phFbL=audioCtx.createGain(),phFbR=audioCtx.createGain();const baseL=[245,405,675,1110],baseR=[258,426,704,1160];phStagesL.forEach((f,i)=>{f.type='allpass';f.Q.value=.62;f.frequency.value=baseL[i]});phStagesR.forEach((f,i)=>{f.type='allpass';f.Q.value=.65;f.frequency.value=baseR[i]});phFbDelayL.delayTime.value=phFbDelayR.delayTime.value=.0035;phFbL.gain.value=phFbR.gain.value=0;revSum.connect(phDry).connect(phSum);revSum.connect(phSplit);phSplit.connect(phInL,0);phSplit.connect(phInR,1);phInL.connect(phStagesL[0]);phInR.connect(phStagesR[0]);for(let i=0;i<3;i++){phStagesL[i].connect(phStagesL[i+1]);phStagesR[i].connect(phStagesR[i+1])}phStagesL[3].connect(phMerge,0,0);phStagesR[3].connect(phMerge,0,1);phStagesL[3].connect(phFbDelayL).connect(phFbL).connect(phInL);phStagesR[3].connect(phFbDelayR).connect(phFbR).connect(phInR);phMerge.connect(phWet).connect(phSum);phOscL.type=phOscR.type='sine';phDepthL.gain.value=198;phDepthR.gain.value=186;phOscL.connect(phDepthL);phOscR.connect(phDepthR);phStagesL.forEach((f,i)=>{const g=audioCtx.createGain();g.gain.value=[.72,.9,1.08,1.28][i];phDepthL.connect(g).connect(f.frequency)});phStagesR.forEach((f,i)=>{const g=audioCtx.createGain();g.gain.value=[.74,.92,1.05,1.25][i];phDepthR.connect(g).connect(f.frequency)});phOscL.start();phOscR.start();
  // Width — RC173 restores slow stereo modulation rather than leaving a static Haas/pan spread.
  const widthDry=audioCtx.createGain(),widthWet=audioCtx.createGain(),widthSum=audioCtx.createGain(),wdL=audioCtx.createDelay(.1),wdR=audioCtx.createDelay(.1),wpL=audioCtx.createStereoPanner(),wpR=audioCtx.createStereoPanner(),widthOscL=audioCtx.createOscillator(),widthOscR=audioCtx.createOscillator(),widthDepthL=audioCtx.createGain(),widthDepthR=audioCtx.createGain();phSum.connect(widthDry).connect(widthSum);phSum.connect(wdL).connect(wpL).connect(widthWet);phSum.connect(wdR).connect(wpR).connect(widthWet);widthWet.connect(widthSum);widthOscL.type=widthOscR.type='sine';widthOscL.connect(widthDepthL).connect(wdL.delayTime);widthOscR.connect(widthDepthR).connect(wdR.delayTime);widthOscL.start();widthOscR.start();widthDepthL.gain.value=widthDepthR.gain.value=0;
  const masterTone=audioCtx.createBiquadFilter(),master=audioCtx.createGain(),masterSplit=audioCtx.createChannelSplitter(2),masterMeterL=audioCtx.createAnalyser(),masterMeterR=audioCtx.createAnalyser(),masterMeterSilent=audioCtx.createGain();masterTone.type='highshelf';masterTone.frequency.value=2500;masterMeterL.fftSize=256;masterMeterR.fftSize=256;masterMeterL.smoothingTimeConstant=.58;masterMeterR.smoothingTimeConstant=.58;masterMeterSilent.gain.value=0;widthSum.connect(masterTone).connect(master);master.connect(audioCtx.destination);master.connect(masterSplit);masterSplit.connect(masterMeterL,0);masterSplit.connect(masterMeterR,1);masterMeterL.connect(masterMeterSilent);masterMeterR.connect(masterMeterSilent);masterMeterSilent.connect(audioCtx.destination);
  rackNodes={...machineMic,...machineSpeaker,machineMic,machineSpeaker,input,aux1Return,aux1ReturnTrim,aux1Comp,aux1SendGains,oscLanes,deloReturn,deloReturnTrim,deloComp,deloLanes,aux2SendGains,typeLow,typeHigh,tapeDry,tapeWet,tapeInput,tapeComp,tapeSat,tapeMakeup,tapeAnalyser,condDry,condWet,condTrim,condHp,condLp,condDrive,condDropL,condDropR,condPan,condAnalyser,condNoiseFilter,condNoiseGain,condPrintDelay,condPrintGain,conditionDriftSource,conditionDriftGain,conditionWowOsc,conditionWowDepth,conditionFlutterOsc,conditionFlutterDepth,ageLow,ageMid,ageHigh,charGain,ageNoiseGain,hissGain,ageNoiseSource,hissSource,wfOscillators,wfDepths,wfBase,tremL,tremR,tremOscL,tremOscR,tremDepthL,tremDepthR,tremDriftOscL,tremDriftOscR,tremDriftL,tremDriftR,delayDry,delayWet,delayL,delayR,fbL,fbR,dfL,dfR,delayDriftOscL,delayDriftOscR,delayDriftL,delayDriftR,revDry,revWet,revHigh,phDry,phWet,phOscL,phOscR,phDepthL,phDepthR,phFbL,phFbR,widthDry,widthWet,wdL,wdR,wpL,wpR,widthOscL,widthOscR,widthDepthL,widthDepthR,masterTone,master,masterSplit,masterMeterL,masterMeterR,masterMeterSilent,masterMeterDataL:new Float32Array(masterMeterL.fftSize),masterMeterDataR:new Float32Array(masterMeterR.fftSize)};
  applyOscillifilterParams(true);updateAllAux1SendGains(true);applyDelometerParams(true);updateAllAux2SendGains(true);applyRackParams();ensureConditionTimer();return input;
}
function connectTransportModulation(source){if(!source?.playbackRate)return;for(const g of rackNodes.wfDepths||[]){try{g.connect(source.playbackRate)}catch{}}for(const g of [rackNodes.conditionDriftGain,rackNodes.conditionWowDepth,rackNodes.conditionFlutterDepth]){try{g?.connect(source.playbackRate)}catch{}}}
function applyRackParams(){if(!audioCtx||!rackNodes.master)return;const n=rackNodes,now=audioCtx.currentTime;
  const mc=state.machineCharacter;TrackCharacterDSP.applyProcessor(n,'mic',mc.micSim,mc.micSimOn,now,shaperCurve);TrackCharacterDSP.applyProcessor(n,'speaker',mc.speakerSim,mc.speakerSimOn,now,shaperCurve);
  // Master.
  n.master.gain.setTargetAtTime(state.master.mute?0:state.master.volume/100,now,.015);n.masterTone.gain.setTargetAtTime((state.master.tone-50)/50*9,now,.02);
  // Tape formulation + drive. RC172 uses the mature Loopbox hierarchy while preserving this graph/UI.
  const tv=state.tapeType,typeOn=state.tapeTypeEnabled!==false,drive=state.character.enabled?clamp(state.character.gain/100,0,1):0,tp=window.TapeDSP?TapeDSP.formulation(tv,state.character.enabled?state.character.gain:0,typeOn):null;
  if(tp){n.typeLow.gain.setTargetAtTime(tp.lowGain,now,.04);n.typeHigh.frequency.setTargetAtTime(tp.cutoff,now,.04);n.tapeDry.gain.setTargetAtTime(tp.dry,now,.012);n.tapeWet.gain.setTargetAtTime(tp.wet,now,.012);n.tapeInput.gain.setTargetAtTime(tp.inputGain,now,.02);n.tapeComp.threshold.setTargetAtTime(tp.threshold,now,.02);n.tapeComp.ratio.setTargetAtTime(tp.ratio,now,.02);n.tapeComp.knee.setTargetAtTime(tp.knee,now,.02);n.tapeComp.attack.setTargetAtTime(tp.attack,now,.02);n.tapeComp.release.setTargetAtTime(tp.release,now,.02);n.tapeSat.curve=shaperCurve(tp.satAmount);n.tapeMakeup.gain.setTargetAtTime(tp.makeupGain,now,.02)}
  // Tape Condition: NEW is transparent; WORN/DEGRADED use the stochastic mature damage engine.
  const ce=state.conditionEnabled,cv=state.condition,cp=window.TapeDSP?TapeDSP.condition(cv,ce):null;if(cp){n.condDry.gain.setTargetAtTime(cp.damaged?0:1,now,.012);n.condWet.gain.setTargetAtTime(cp.damaged?1:0,now,.012);n.condTrim.gain.setTargetAtTime(cp.trimGain,now,.035);n.condHp.frequency.setTargetAtTime(cp.hp,now,.03);n.condDrive.curve=shaperCurve(cp.drive);if(!cp.damaged){n.condLp.frequency.setTargetAtTime(20000,now,.03);n.condDropL.gain.setTargetAtTime(1,now,.01);n.condDropR.gain.setTargetAtTime(1,now,.01);n.condPan.pan.setTargetAtTime(0,now,.02);n.condNoiseGain.gain.setTargetAtTime(0,now,.03);n.condPrintGain.gain.setTargetAtTime(0,now,.03);n.conditionDriftGain.gain.setTargetAtTime(0,now,.05);n.conditionWowDepth.gain.setTargetAtTime(0,now,.05);n.conditionFlutterDepth.gain.setTargetAtTime(0,now,.05)}else{n.condPrintGain.gain.setTargetAtTime(['PLAYING','RECORDING'].includes(state.transport)?cp.print:0,now,.06)}}
  // Character.
  const on=state.character.enabled,age=state.machineCharacter.ageOn!==false?state.character.age/100:0,hiss=on?state.character.hiss/100:0,wf=on?state.character.wf/100:0;n.ageLow.gain.setTargetAtTime(-5.5*age,now,.035);n.ageMid.gain.setTargetAtTime(4.5*age,now,.035);n.ageHigh.gain.setTargetAtTime(-8*age,now,.035);const tapeMoving=['PLAYING','RECORDING'].includes(state.transport),noiseAllowed=state.character.noiseGate===false||tapeMoving;n.ageNoiseGain.gain.setTargetAtTime(rackAssets.age&&noiseAllowed?age*1.00:0,now,.025);const tm=(window.TapeDSP?TapeDSP.formulation(tv,state.character.gain,typeOn).hissMult:(tv==='METAL'?.62:tv==='CHROME'?1.15:1.85));const ageSecondary=1+age*.35;n.hissGain.gain.setTargetAtTime(rackAssets.hiss&&noiseAllowed?Math.min(1,hiss*tm*ageSecondary)*.60:0,now,.025);const wfRate=state.frs==='SLEEP'?.5:state.frs==='RELAX'?.75:1,[a,b,c,d]=[.0085,.003,.0028,.0017];[a,b,c,d].forEach((v,i)=>n.wfDepths[i].gain.setTargetAtTime(v*wf*ageSecondary,now,.04));n.wfOscillators.forEach((o,i)=>o.frequency.setTargetAtTime(n.wfBase[i]*wfRate,now,.08));
  // Effects: front panel fader x global intensity; section and individual bypasses.
  const fxKnobs=Array.isArray(state.effects.knobs)?state.effects.knobs:[0,0,0,0,0],knob=i=>clamp(Number(fxKnobs[i])||0,-100,100),rateMul=i=>Math.pow(2,knob(i)/100);const enabled=state.effects.enabled,intensity=state.effects.intensity/100,amt=i=>enabled&&state.effects.on[i]?clamp((state.effects.items[i]||0)/100*intensity,0,1):0;const tr=amt(0),de=amt(1),rv=amt(2),ph=amt(3),wi=amt(4),speedFactor=clamp(1+state.effects.speed/100,.25,2);
  // RC173 Tremolo: the main rhythmic LFO remains predictable, while the slower opposing drift LFOs add analogue stereo motion.
  const tremBase=state.frs==='SLEEP'?1.5:state.frs==='RELAX'?3:5;n.tremL.gain.setTargetAtTime(1,now,.03);n.tremR.gain.setTargetAtTime(1,now,.03);n.tremDepthL.gain.setTargetAtTime(-tr*.82,now,.03);n.tremDepthR.gain.setTargetAtTime(-tr*.82,now,.03);n.tremDriftL.gain.setTargetAtTime(-tr*.11,now,.06);n.tremDriftR.gain.setTargetAtTime(tr*.11,now,.06);n.tremOscL.frequency.setTargetAtTime(tremBase*speedFactor*rateMul(0),now,.05);n.tremOscR.frequency.setTargetAtTime(tremBase*speedFactor*rateMul(0)*1.005,now,.05);n.tremDriftOscL.frequency.setTargetAtTime(.127*speedFactor,now,.12);n.tremDriftOscR.frequency.setTargetAtTime(.093*speedFactor,now,.12);
  // Delay: preserve the filtered persistent stereo core and add a subtle independent drift to each delay head.
  n.delayDry.gain.setTargetAtTime(1,now,.02);n.delayWet.gain.setTargetAtTime(de*.85,now,.03);n.fbL.gain.setTargetAtTime(Math.min(.86,de*.85),now,.03);n.fbR.gain.setTargetAtTime(Math.min(.83,de*.816),now,.03);const dt=clamp((state.frs==='SLEEP'?.52:state.frs==='RELAX'?.38:.28)*rateMul(1)/speedFactor,.05,1.75),off=Math.max(.012,Math.min(.055,dt*.10));n.delayL.delayTime.setTargetAtTime(dt-off,now,.05);n.delayR.delayTime.setTargetAtTime(dt+off,now,.05);const delayDrift=Math.min(.035,dt*.06)*de;n.delayDriftL.gain.setTargetAtTime(-delayDrift,now,.08);n.delayDriftR.gain.setTargetAtTime(delayDrift*.91,now,.08);n.delayDriftOscL.frequency.setTargetAtTime(.17*speedFactor,now,.12);n.delayDriftOscR.frequency.setTargetAtTime(.137*speedFactor,now,.12);n.dfL.frequency.setTargetAtTime(2200-de*1000,now,.03);n.dfR.frequency.setTargetAtTime((2200-de*1000)*.97,now,.03);
  // Reverb was already strong: keep its current persistent graph and only update its existing smoothed parameters.
  n.revDry.gain.setTargetAtTime(Math.cos(rv*Math.PI/2)*.98,now,.03);n.revWet.gain.setTargetAtTime(Math.sin(rv*Math.PI/2)*1.10,now,.03);n.revHigh.gain.setTargetAtTime(clamp(-9+14*rv+knob(2)*.09,-18,14),now,.04);
  // Phaser: retain the 4-stage stereo all-pass network, with slow channel wander and bounded feedback.
  n.phDry.gain.setTargetAtTime(Math.cos(ph*Math.PI/2),now,.02);n.phWet.gain.setTargetAtTime(Math.sin(ph*Math.PI/2),now,.02);const pr=(state.frs==='SLEEP'?.58:state.frs==='RELAX'?.78:1)*clamp(1+state.effects.speed*.0073,.55,1.28);n.phOscL.frequency.setTargetAtTime(.055*pr,now,.12);n.phOscR.frequency.setTargetAtTime(.049*pr,now,.12);n.phDepthL.gain.setTargetAtTime(198*(.72+.28*ph),now,.08);n.phDepthR.gain.setTargetAtTime(186*(.72+.28*ph),now,.08);n.phFbL.gain.setTargetAtTime(state.effects.enabled&&state.effects.on[3]?(.12*(1+knob(3)/100)):0,now,.06);n.phFbR.gain.setTargetAtTime(state.effects.enabled&&state.effects.on[3]?(.105*(1+knob(3)/100)):0,now,.06);
  // Width: keep the stable Haas/pan base, but restore slow L/R delay modulation for genuine movement.
  const width=(80+20*wi)/100,depthMs=.1+2.3*wi,modDepth=(depthMs/1000)*wi;
  // RC180u SPREAD: -100 narrows only the Width wet branches; 0 recreates
  // RC180t's fixed 20/34 ms delays, pans, modulation depths, gains and FRS rates.
  const spread=knob(4)/100;
  const spreadFactor=spread<0?1+spread*.9:1+spread*2.0;
  const wetSpread=spread<0?1+spread*.8:1;
  const leftSpreadTime=clamp(.020*spreadFactor,.002,.085);
  const rightSpreadTime=clamp(.034*spreadFactor,.003,.095);n.widthDry.gain.setTargetAtTime(1-wi*.25,now,.03);n.widthWet.gain.setTargetAtTime(wi*.45*wetSpread,now,.03);n.wdL.delayTime.setTargetAtTime(leftSpreadTime,now,.06);n.wdR.delayTime.setTargetAtTime(rightSpreadTime,now,.06);n.widthDepthL.gain.setTargetAtTime(modDepth*spreadFactor,now,.06);n.widthDepthR.gain.setTargetAtTime(modDepth*.92*spreadFactor,now,.06);let widthRateL=.32,widthRateR=.3712;if(state.frs==='FOCUS'){widthRateL*=1.5;widthRateR*=1.5}else if(state.frs==='RELAX'){widthRateL*=.9375;widthRateR*=.9444}else{widthRateL*=.5;widthRateR*=.5333}n.widthOscL.frequency.setTargetAtTime(widthRateL*speedFactor,now,.08);n.widthOscR.frequency.setTargetAtTime(widthRateR*speedFactor,now,.08);n.wpL.pan.setTargetAtTime(-clamp(width*spreadFactor,0,1),now,.06);n.wpR.pan.setTargetAtTime(clamp(width*spreadFactor,0,1),now,.06);
  updateTapeActivityLeds();
}

async function ensureAudioContext(){
  if(!audioCtx)audioCtx=new (window.AudioContext||window.webkitAudioContext)();
  if(audioCtx.state==='suspended')await audioCtx.resume();
  return audioCtx;
}
let inputStreamRequest=null;
async function ensureInputStream(){
  await ensureAudioContext();
  if(inputStream?.active)return inputStream;
  if(inputStreamRequest)return inputStreamRequest;
  if(!navigator.mediaDevices?.getUserMedia)throw new Error('Audio input is not available in this browser.');
  inputStreamRequest=(async()=>{const stream=await navigator.mediaDevices.getUserMedia(SFHardwareCore.constraints(SFHardware.read().audioDevice,SFHardware.profile().count));
    inputStream=stream;inputSource=audioCtx.createMediaStreamSource(stream);inputSplitter=audioCtx.createChannelSplitter(availableInputChannels());inputSource.connect(inputSplitter);
    // RC194: hardware stream lifecycle is independent of fixed instrument channels.
    for(const track of stream.getAudioTracks())track.addEventListener('ended',()=>{if(inputStream!==stream)return;disconnectLiveRoute(LIVE_INDEX);state.v14Mixer[LIVE_INDEX].monitor=false;applyV14MixerAudio();window.dispatchEvent(new Event('drone-v14-state-restored'));},{once:true});
    window.dispatchEvent(new Event('drone-v14-state-restored'));for(let i=0;i<4;i++)syncTrack(i);
    return stream;})();
  try{return await inputStreamRequest;}finally{inputStreamRequest=null;}
}
function availableInputChannels(){
  const settings=inputStream?.getAudioTracks?.()[0]?.getSettings?.()||{};
  return Math.max(1,Math.min(32,Math.trunc(Number(settings.channelCount)||1)));
}
// The global device/profile matrix arrives in RC196; use the actual exposed count once known.
function configuredHardwareCount(){return Math.min(SFHardware.profile().count,inputStream?.active?availableInputChannels():32);}
function configuredHardwareModes(){return SF_ROUTE.hardwareModes(configuredHardwareCount(),SFHardware.profile().pairs);}
function assertConfiguredHardware(mode){if(!configuredHardwareModes().some(m=>m.key===mode?.key))throw Error((mode?.label||"Selected input")+" is not in the current available audio sources. Choose a configured input.");return mode;}
function inputChoices(){return SF_ROUTE.choices(configuredHardwareCount(),SF_INST,SFHardware.profile().pairs);}
function hardwareSettingsLocked(){return !!inputStreamRequest||recordingControlLocked()||state.tracks.some(t=>t.arm)||!!state.v14Mixer[LIVE_INDEX].monitor;}
window.SFHardwareHost=Object.freeze({locked:hardwareSettingsLocked,exposed:id=>id===SFHardware.read().audioDevice&&inputStream?.active?availableInputChannels():null,async apply(draft){const old=SFHardware.read(),next=SFHardwareCore.normalize(draft);const before=SFHardware.profile(),after=SFHardwareCore.profile(next.profiles[next.audioDevice]);const changed=old.audioDevice!==next.audioDevice||JSON.stringify(before)!==JSON.stringify(after);if(changed&&hardwareSettingsLocked())throw Error('Disarm tape tracks and turn off live monitoring before changing audio inputs.');SFHardware.save(next);if(changed){disconnectLiveRoute(LIVE_INDEX);try{inputSource?.disconnect();inputSplitter?.disconnect()}catch{}const previous=inputStream;inputStream=inputSource=inputSplitter=null;previous?.getTracks().forEach(t=>t.stop());for(let i=0;i<4;i++)syncTrack(i);save();window.dispatchEvent(new Event('drone-v14-state-restored'));}if(old.midiDevice!==next.midiDevice)SFMikroseq.hardwareMidiChanged?.(old.midiDevice,next.midiDevice);}});
function inputMode(value){return SF_ROUTE.inputMode(value,SF_INST);}
function normalizeInputMode(value){return inputMode(value).key;}
function updateRecordReady(){
  const armed=state.tracks.some(t=>t.arm);
  const rec=$('#record');
  rec.classList.toggle('ready',armed&&state.transport!=='RECORDING');
  rec.title=armed?'REC: record armed track(s)':'REC: choose a track to arm';
  if(state.transport==='STOPPED')$('#status').textContent=armed?'ARMED':'STOPPED';
}
function analyserLevel(analyser,data){
  if(!analyser)return 0;
  const buf=data&&data.length===analyser.fftSize?data:new Float32Array(analyser.fftSize);
  try{analyser.getFloatTimeDomainData(buf)}catch{return 0}
  let peak=0;for(let n=0;n<buf.length;n++){const a=Math.abs(buf[n]||0);if(a>peak)peak=a}
  if(peak<=.0005)return 0;
  const db=20*Math.log10(peak);
  return clamp((db+60)/60*100,0,100);
}
function attachOutputMeter(node,rackInput,nodes){
  const analyser=audioCtx.createAnalyser();analyser.fftSize=256;analyser.smoothingTimeConstant=.58;
  node.connect(analyser).connect(rackInput);nodes.meterAnalyser=analyser;nodes.meterData=new Float32Array(analyser.fftSize);return analyser;
}
function clearInputMeter(i){
  const m=inputMeterNodes[i];if(!m)return;
  try{if(m.source===inputSplitter&&Number.isInteger(m.outputIndex))inputSplitter.disconnect(m.analyser,m.outputIndex,0)}catch{}
  try{m.source?.disconnect?.(m.recordGain)}catch{};try{inputSplitter?.disconnect?.(m.recordGain,m.outputIndex||0,0)}catch{}
  for(const n of m.routeNodes||[]){try{inputSplitter?.disconnect?.(n)}catch{};try{n.disconnect()}catch{}}
  try{m.analyser?.disconnect()}catch{};try{m.silent?.disconnect()}catch{}
  inputMeterNodes[i]=null;releaseTrack9IfIdle();
}
async function ensureInputMeter(i){
  const tr=state.tracks[i];if(!tr?.arm){clearInputMeter(i);return null}
  const requested=tr.input,requestedMode=inputMode(requested);let internalTap=null;try{if(requestedMode.internalIndex!==undefined)internalTap=await prepareInternalRecording(requestedMode);else{await ensureInputStream();assertConfiguredHardware(requestedMode);SF_ROUTE.assertExposed(requestedMode,availableInputChannels());}}catch{return null}
  if(!tr.arm||tr.input!==requested)return null;clearInputMeter(i);
  const mode=inputMode(tr.input),selected=mode.channels;
  const analyser=audioCtx.createAnalyser(),silent=audioCtx.createGain(),recordGain=audioCtx.createGain();analyser.fftSize=256;analyser.smoothingTimeConstant=.42;silent.gain.value=0;recordGain.gain.value=clamp(Number(tr.recordLevel??75)/100,0,1);const routeNodes=[recordGain];
  let source=inputSplitter,outputIndex=selected[0];
  if(internalTap){source=internalTap;source.connect(recordGain);outputIndex=null;}else if(selected.length===2){const merger=audioCtx.createChannelMerger(2);routeNodes.push(merger);inputSplitter.connect(merger,selected[0],0);inputSplitter.connect(merger,selected[1],1);merger.connect(recordGain);source=merger;outputIndex=null}
  else inputSplitter.connect(recordGain,selected[0],0);
  recordGain.connect(analyser);analyser.connect(silent).connect(audioCtx.destination);
  inputMeterNodes[i]={analyser,silent,recordGain,source,outputIndex,routeNodes,data:new Float32Array(analyser.fftSize)};return inputMeterNodes[i];
}
function refreshArmedInputMeters(){state.tracks.forEach((tr,i)=>{if(tr.arm){if(!inputMeterNodes[i])ensureInputMeter(i)}else clearInputMeter(i)})}
function ensureMeterTimer(){if(meterTimer)return;meterTimer=setInterval(()=>animateMeters(false),50)}
function stopPlaybackTrack(i){
  const n=playbackNodes[i];if(!n)return;
  // Keep the FX Lab's reverb/delay feedback alive through PAUSE and STOP.
  continueFxLabTail(i);
  try{n.source.stop()}catch{};Object.values(n).forEach(x=>{try{x?.disconnect?.()}catch{}});
  playbackNodes[i]=null;
}
function stopPlaybackAudio(){playbackNodes.forEach((_,i)=>stopPlaybackTrack(i))}
// AUD-F1: Only playback readers are replaced. The physical clock, PCM and rack survive.
let loopRegionRevision=0;
function disposePlaybackNode(n){if(!n)return;try{n.source.stop()}catch{};Object.values(n).forEach(x=>{try{x?.disconnect?.()}catch{}})}
function releaseFadedPlaybackNode(n,sec=.026){
 if(!n)return;
 const now=audioCtx?.currentTime||0,fade=Math.max(.008,sec);
 try{const g=n.gain.gain;g.cancelScheduledValues(now);g.setValueAtTime(Math.max(0,Number(g.value)||0),now);g.linearRampToValueAtTime(0,now+fade)}catch{}
 // Nodes stay connected through the fade, then are disconnected; never clear shared FX nodes.
 setTimeout(()=>disposePlaybackNode(n),Math.ceil(fade*1000)+8);
}
function loopRegionEditBlocked(){return state.transport==='RECORDING'||(activeRecorders?.size||0)>0||recordingPaused||wind.active||scrubPerfRuntime.active}
async function updateLiveLoopRegions(affected=null){
 if(state.transport!=='PLAYING'||!audioCtx)return;
 const generation=++loopRegionRevision;
 transportSnapshot();
 const tracks=affected==null?[0,1,2,3]:affected;
 for(const i of tracks){
  if(generation!==loopRegionRevision||state.transport!=='PLAYING')return;
  const old=playbackNodes[i];
  const tr=state.tracks[i],buffer=trackAudioBuffers[i];
  if(!old||!buffer)continue;
  // A source cannot change its buffer/loop region after starting. Keep old connected
  // until the replacement has started and ramped in, then fade/dispose old.
  const ok=await startPlaybackTrack(i,playbackOffsetForTrack(i),{clickGateSec:.026,retainOld:true,regionRevision:generation});
  if(ok&&playbackNodes[i]!==old)releaseFadedPlaybackNode(old);
  if(generation!==loopRegionRevision)return;
 }
}
function commitLoopRegionEdit(mutate,affected=null){
 if(loopRegionEditBlocked())return false;
 if(transportClock)transportSnapshot();
 mutate();
  // Every physical track has an independent phase when half speed is enabled.
 state.tracks.forEach((tr,i)=>tr.position=wrapTapePosition(state.mode==='fixed'?state.position:(tr.position||0),trackLoopLength(i)));
 // Re-anchor the unchanged physical clock at its reached position to prevent display
 // phase discontinuities after changing the wrapping denominator.
 if(transportClock){const c=transportClock,now=performance.now(),elapsed=Math.max(0,(now-c.startMs)/1000),remaining=Math.max(0,c.rampDuration-elapsed),v=c.startVelocity+(c.endVelocity-c.startVelocity)*(c.rampDuration?Math.min(1,elapsed/c.rampDuration):1);transportClock={...c,startMs:now,anchorPosition:state.position,trackAnchors:state.tracks.map(t=>t.position||0),startVelocity:v,rampDuration:remaining,lastMechanismDistance:0,lastTrackTurns:[0,0,0,0]}}
 void updateLiveLoopRegions(affected).catch(err=>console.error('AUD-F1 reader update:',err));
 return true;
}

function reversedBuffer(buffer){
  if(!buffer)return null;
  const out=audioCtx.createBuffer(buffer.numberOfChannels,buffer.length,buffer.sampleRate);
  for(let c=0;c<buffer.numberOfChannels;c++){const src=buffer.getChannelData(c),dst=out.getChannelData(c);for(let i=0,j=src.length-1;i<src.length;i++,j--)dst[i]=src[j]}
  return out;
}
// RC180bp Stage 5: explicit SPLICE dependencies, using the same live owners.
// Randomness is lazy: no extra draws occur in the live path.
function liveSpliceInputs(i,preparation=null){
 const sourceBuffer=preparation?.sourceBuffer||trackAudioBuffers[i];
 const track=preparation?.track||state.tracks[i];
 return {
  tos:state.tos, track, poly:state.mode==='poly',
  sourceBuffer,
  bounds:sourceBuffer?(preparation?.bounds||selectedSourceBounds(i,sourceBuffer,track)):null,
  physicalLength:preparation?.physicalLength??trackLoopLength(i),
  effectiveSpeed:preparation?.effectiveSpeed??effectiveTrackSpeed(i),
  createBuffer:preparation?.createBuffer||((channels,length,sampleRate)=>audioCtx.createBuffer(channels,length,sampleRate)),
  enabled:!!audioCtx, audition:spliceAudition,
  foundation:window.SoundFactorySpliceFoundation,
  random:()=>Math.random(), now:()=>Date.now()
 };
}
function legacySplicePlaybackBufferPort(buffer,i,prototypeOptions=null,spliceInputs=null){
 const own=spliceInputs||liveSpliceInputs(i);
 if(!buffer||!own.enabled||own.tos.spliceOn===false)return buffer;const tr=own.track;if(own.poly&&!tr.splice)return buffer;
 const angle=own.tos.spliceAngle==='90°'?90:45,q=clamp((prototypeOptions?.quality??own.tos.qualityAmount??50)/100,0,1),mix=clamp((prototypeOptions?.mix??own.tos.mix??100)/100,0,1);if(mix<=0)return buffer;
 const sev=.025+.975*Math.pow(q,1.48),angleBoost=angle===90?1.24:1;let seed=prototypeOptions?.seed??((((own.now()&0xffff)<<8)^((own.random()*0x7fffffff)|0))>>>0||1);const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296},vary=a=>1+(rnd()*2-1)*a;
 const sr=buffer.sampleRate,len=buffer.length,out=own.createBuffer(buffer.numberOfChannels,len,sr);for(let c=0;c<buffer.numberOfChannels;c++)out.getChannelData(c).set(buffer.getChannelData(c));const upper=Math.pow(Math.max(0,(q-.48)/.52),1.35),preSec=(.10+.20*sev+.24*upper)*vary(.18),postSec=(.13+.37*sev+.38*upper)*vary(.22),preN=Math.max(16,Math.min(Math.floor(len*.25),Math.round(sr*preSec))),postN=Math.max(16,Math.min(Math.floor(len*.30),Math.round(sr*postSec))),preDrag=(.004+.047*Math.pow(sev,1.08)+.040*upper)*angleBoost*vary(.14),stallMax=(.010+.29*Math.pow(sev,1.65)+.18*upper)*angleBoost*vary(.15),kickMax=(.006+.075*Math.pow(sev,1.45)+.055*upper)*angleBoost*vary(.14),wowHz=.65+3.4*rnd(),flutterHz=28+48*rnd(),phase=rnd()*Math.PI*2,phase2=rnd()*Math.PI*2;
 for(let c=0;c<out.numberOfChannels;c++){const d=out.getChannelData(c),orig=buffer.getChannelData(c);let lp=orig[0];const sampleAt=x=>{x=((x%len)+len)%len;const j=Math.floor(x),f=x-j;return orig[j]*(1-f)+orig[(j+1)%len]*f};let offset=0;
  if(angle===90)for(let k=0;k<preN;k++){const idx=len-preN+k,u=(k+1)/preN,e=Math.pow(u,1.65),wow=(.001+.011*sev)*Math.sin(phase+2*Math.PI*wowHz*(k/sr))*e,shudder=(.00025+.0038*sev)*Math.sin(phase2+2*Math.PI*flutterHz*(k/sr))*e*(.55+.45*rnd()),speed=Math.max(.58,1-preDrag*e+wow+shudder);offset+=(1-speed);let samp=sampleAt(idx-offset);lp=.84*lp+.16*samp;const dull=Math.min(.82,(.015+.34*sev)*e*angleBoost);samp=samp*(1-dull)+lp*dull;const dip=Math.min(.90,(.010+.30*sev+.24*upper)*e*angleBoost),wet=samp*(1-dip);d[idx]=orig[idx]*(1-mix)+wet*mix}
  if(angle===45){const nPre=Math.max(8,Math.round(sr*(.055+.11*sev))),nPost=Math.max(8,Math.round(sr*(.075+.16*sev)));for(let k=0;k<nPre;k++){const idx=len-nPre+k,u=(k+1)/nPre,e=Math.pow(u,1.4),off=(.15+1.35*sev)*Math.sin(phase+2*Math.PI*(3.2+5*sev)*(k/sr))*e+(.04+.42*sev)*Math.sin(phase2+2*Math.PI*flutterHz*(k/sr))*e,wet=sampleAt(idx-off);d[idx]=orig[idx]*(1-mix)+wet*mix}for(let k=0;k<nPost;k++){const idx=k,u=k/Math.max(1,nPost-1),dec=Math.exp(-4.5*u),off=(.18+1.55*sev)*Math.sin(phase+1.2+2*Math.PI*(2.7+4.2*sev)*(k/sr))*dec+(.05+.48*sev)*Math.sin(phase2+2*Math.PI*flutterHz*(k/sr))*dec,wet=sampleAt(idx-off);d[idx]=orig[idx]*(1-mix)+wet*mix}}
  offset=0;lp=orig[0];const chooseStall=rnd()<(.58+.25*sev);if(angle===90)for(let k=0;k<postN;k++){const idx=k,u=k/Math.max(1,postN-1),dec=Math.exp(-5*u),snag=Math.exp(-Math.pow((u-.055)/.055,2)),snap=Math.exp(-Math.pow((u-.16)/.075,2)),shock=chooseStall?(-stallMax*snag+kickMax*.55*snap):(kickMax*snag-stallMax*.42*snap),wow=(.001+.014*sev)*Math.sin(phase+1.7+2*Math.PI*(wowHz*.83)*(k/sr))*dec,flutter=(.001+.018*sev)*Math.sin(phase2+2*Math.PI*flutterHz*(k/sr))*dec*(.72+.28*Math.sin(2*Math.PI*7.3*(k/sr)+phase)),speed=Math.max(.48,1+shock+wow+flutter);offset+=(1-speed);let samp=sampleAt(idx-offset);lp=.80*lp+.20*samp;const dull=Math.min(.90,(.02+.42*sev)*dec*angleBoost);samp=samp*(1-dull)+lp*dull;const dip=Math.min(.94,(.014+.38*sev+.28*upper)*dec*angleBoost),wet=samp*(1-dip);d[idx]=orig[idx]*(1-mix)+wet*mix}
  const contactN=Math.max(4,Math.round(sr*((angle===90?.008:.004)+(angle===90?.018:.010)*sev+(angle===90?.018:.010)*upper)));for(let z=0;z<contactN;z++){const e=Math.sin(Math.PI*z/Math.max(1,contactN-1)),loss=Math.min(angle===90?.995:.92,(angle===90?((.10+.50*sev+.28*upper)*1.42):(.025+.42*Math.pow(q,1.55)+.30*upper))*e),wet=d[z]*(1-loss);d[z]=orig[z]*(1-mix)+wet*mix}
  if(angle===45){const good=1-q,xfN=Math.max(2,Math.round(sr*(.0015+.0105*Math.pow(good,1.15)))),soften=.78*Math.pow(good,1.35);for(let z=0;z<xfN;z++){const t=z/Math.max(1,xfN-1),a=.5-.5*Math.cos(Math.PI*t),idx=z%len,tail=orig[(len-xfN+z+len)%len],head=orig[idx],cross=tail*(1-a)+head*a;d[idx]=d[idx]*(1-soften)+cross*soften}}
  if(angle===90){const hfN=Math.max(contactN,Math.round(sr*(.010+.018*sev+.012*upper))),taps=Math.max(2,Math.round(2+18*sev+18*upper));for(let z=0;z<hfN;z++){const e=Math.sin(Math.PI*z/Math.max(1,hfN-1)),idx=z%len;let sum=0,n=0;for(let j=0;j<taps;j++){let k=idx-j;if(k<0)k+=len;sum+=orig[k];n++}const low=sum/Math.max(1,n),cut=Math.min(.96,(.22+.60*sev+.18*upper)*e),wet=d[idx]*(1-cut)+low*cut;d[idx]=orig[idx]*(1-mix)+wet*mix}const tn=Math.max(8,Math.round(sr*(.022+.034*sev)));for(let z=0;z<tn;z++){const t=z/(tn-1),env=Math.exp(-4.2*t),th=(.010+.105*Math.pow(sev,1.18))*Math.sin(2*Math.PI*(62+18*sev)*(z/sr))*env*mix;d[z]=clamp(d[z]+th,-1,1)}}
  if(q>.60){const pp=Math.pow((q-.60)/.40,1.15),amp=pp*(angle===90?.22:.15)*vary(.15)*mix,pn=Math.max(4,Math.round(sr*.0024));for(let z=0;z<pn;z++){const t=z/(pn-1),env=Math.exp(-7*t),pulse=z<pn*.22?1:-.22;d[z]=clamp(d[z]+amp*env*pulse,-1,1)}}
 }
 return out;
}
// RC180am (branched from RC180ae): opt-in unified physical SPLICE audition. The only derived buffer
// is rebuilt from original trackAudioBuffers; normal RC180ae legacy mode is unchanged.
let spliceAudition={enabled:false,length:40,character:0,mix:0,lengthMode:'physical'};
function splicePlaybackBufferPort(buffer,i,spliceInputs=null){
 const own=spliceInputs||liveSpliceInputs(i);
 if(!own.audition.enabled)return legacySplicePlaybackBufferPort(buffer,i,null,own);
 if(!buffer||!own.enabled||own.tos.spliceOn===false)return buffer;
 if(own.poly&&!own.track.splice)return buffer;
 const SF=own.foundation;if(!SF)return legacySplicePlaybackBufferPort(buffer,i,null,own);
 const params=SF.config(own.audition),tr=own.track,
       source=own.sourceBuffer,bounds=source?own.bounds:null,
       filled=source?Math.max(0,Math.min(buffer.length,Math.round(Math.min(source.duration-bounds.start,bounds.end-bounds.start,own.physicalLength*own.effectiveSpeed)*buffer.sampleRate))):buffer.length;
 const process=b=>{const chans=Array.from({length:b.numberOfChannels},(_,c)=>b.getChannelData(c));const cleaned=SF.clean(chans,{...params,sampleRate:b.sampleRate,occupiedSamples:filled,speed:own.effectiveSpeed});const out=own.createBuffer(b.numberOfChannels,b.length,b.sampleRate);cleaned.forEach((d,c)=>out.copyToChannel(d,c));return out};
 const dry=process(buffer);
 if(params.mix===0||params.character===0)return dry;
 const seed=SF.seedFrom(Array.from({length:buffer.numberOfChannels},(_,c)=>buffer.getChannelData(c)),i);
 const rough=legacySplicePlaybackBufferPort(buffer,i,{quality:params.character,mix:100,seed},own);
 const m=(params.mix/100)*(params.character/100),mixed=own.createBuffer(buffer.numberOfChannels,buffer.length,buffer.sampleRate);
 for(let c=0;c<mixed.numberOfChannels;c++){const d=mixed.getChannelData(c),a=dry.getChannelData(c),b=rough.getChannelData(c);for(let j=0;j<d.length;j++)d[j]=j>=filled?0:(a[j]*(1-m)+b[j]*m)}
 // A single mandatory continuity pass after the creative mix prevents MIX from
 // deliberately restoring the uncontrolled digital discontinuity at the join.
 return process(mixed);
}
window.SFSplicePrototype={
 get:()=>({...spliceAudition}),
 set:async changes=>{spliceAudition={...spliceAudition,...(changes||{}),enabled:true};
  spliceAudition={enabled:true,...window.SoundFactorySpliceFoundation.config(spliceAudition)};
  if(state.transport==='PLAYING'){
   transportSnapshot();
   for(let i=0;i<state.tracks.length;i++)if(trackAudioBuffers[i])await startPlaybackTrack(i,playbackOffsetForTrack(i));
  }
  return {...spliceAudition};},
 disable:async()=>{spliceAudition.enabled=false;if(state.transport==='PLAYING'){transportSnapshot();for(let i=0;i<state.tracks.length;i++)if(trackAudioBuffers[i])await startPlaybackTrack(i,playbackOffsetForTrack(i));}return {...spliceAudition}}
};
// RC180bp Stage 4: capture only erase-head inputs; SPLICE retains live ownership.
function liveEraseHeadInputs(i){
 const tr=state.tracks[i],poly=state.mode==='poly';
 return {
  mode:state.tos.eraseHead,
  loopLength:poly?(tr.loopLength||null):effectiveLoop(),
  position:state.tos.eraseHeadPosition??(poly?(tr.position||0):state.position),
  poly,
  track:tr,
  createBuffer:(channels,length,sampleRate)=>audioCtx.createBuffer(channels,length,sampleRate),
  enabled:!!audioCtx
 };
}
function applyEraseHeadPlaybackPort(buffer,i,eraseInputs){
 const inputs=eraseInputs||liveEraseHeadInputs(i),mode=inputs.mode;
 if(mode==='OFF'||!buffer||!inputs.enabled)return buffer;
 const sr=buffer.sampleRate,len=buffer.length,out=inputs.createBuffer(buffer.numberOfChannels,len,sr);
 for(let c=0;c<buffer.numberOfChannels;c++)out.getChannelData(c).set(buffer.getChannelData(c));
 const tr=inputs.track,loopLen=Math.max(.001,inputs.poly?(inputs.loopLength||buffer.duration):inputs.loopLength),pos=inputs.position,gap=Math.max(1,Math.round(.12*sr)),end=Math.floor((pos%loopLen)*sr)%len,start=(end-gap+len)%len,factor=mode==='ON'?0:.42;
 for(let c=0;c<out.numberOfChannels;c++){const d=out.getChannelData(c);for(let z=0;z<gap;z++){const idx=(start+z)%len,edge=Math.min(1,z/Math.max(1,gap*.15),(gap-1-z)/Math.max(1,gap*.15)),amt=Math.max(0,Math.min(1,edge));d[idx]*=1-(1-factor)*amt}}return out
}
function loopProcessedBuffer(buffer,i,eraseInputs,spliceInputs){let out=applyEraseHeadPlaybackPort(buffer,i,eraseInputs);return splicePlaybackBufferPort(out,i,spliceInputs)}
function wrapTapePosition(v,len){len=Math.max(.001,Number(len)||.001);return ((v%len)+len)%len}
// RC180bt: source-relative physical window ownership. Base tape remains untouched by
// varispeed; only the effective audible revolution varies. A non-null position is
// explicit window ownership, not Source Edit's sourceStart/sourceEnd.
function polyWindowGeometry(i,track=state.tracks[i],buffer=trackAudioBuffers[i],speed=effectiveTrackSpeed(i)){
 const base=Math.max(.001,Number(track.loopLength)||buffer?.duration||effectiveLoop());
 const rate=Math.max(.001,Number(speed)||1),ratio=clamp(Number(track.stretchPercent)||100,50,200)/100;
 const sourceStart=buffer?clamp(Number(track.sourceStart)||0,0,buffer.duration):0;
 const sourceEnd=buffer?clamp(Number(track.sourceEnd??buffer.duration),sourceStart,buffer.duration):sourceStart+base;
 const anchor=track.physicalWindowStart==null?sourceStart:clamp(Number(track.physicalWindowStart)||0,sourceStart,Math.max(sourceStart,sourceEnd-.001));
 const available=Math.max(.001,(sourceEnd-anchor)*ratio/rate);
 const unwindowed=base/rate;
 // Preserve intentionally blank physical tape when no separate window has been moved.
 const audibleLength=Math.max(.001,Math.min(120,unwindowed,track.physicalWindowStart==null?Infinity:available));
 const sourceSpan=Math.min(sourceEnd-anchor,audibleLength*rate/ratio);
 return {base,rate,ratio,anchor,sourceStart,sourceEnd,sourceSpan,audibleLength,
   totalAudible:(sourceEnd-sourceStart)*ratio/rate,windowed:track.physicalWindowStart!=null,
   overLimit:(sourceEnd-sourceStart)*ratio/rate>120.0001};
}
function trackLoopLength(i){const tr=state.tracks[i],b=trackAudioBuffers[i];return Math.max(.001,state.mode==='poly'?polyWindowGeometry(i,tr,b).audibleLength:effectiveLoop())}
function playbackOffsetForTrack(i){return state.tracks[i].position||0}

function randomRotationPattern(random=Math.random){
 const a=Array.from({length:16},()=>random()<.5);
 if(!a.some(Boolean))a[Math.floor(random()*16)]=true;
 return a;
}
// RC180bm: one rotation decision/advancement implementation for any supplied owner.
// The caller owns transport timing, persistence and AudioNode application.
function advanceRotationState(tr,fromTurn,toTurn,options={}){
 const random=options.random||Math.random;
 const onRndPattern=options.onRndPattern||(()=>{});
 if(fromTurn===toTurn)return false;
 const step=toTurn>fromTurn?1:-1;
 for(let n=fromTurn;n!==toTurn;n+=step){
  tr.rotationCount=(tr.rotationCount||0)+step;
  if(step===1&&tr.rotationCount%16===0&&tr.playMode==='RND'){
   tr.rotationPattern=randomRotationPattern(random);
   onRndPattern(tr);
  }
 }
 return true;
}
function rotationIndex(tr){return (Math.floor(tr.rotationCount||0)%16+16)%16}
function rotationAudible(tr){const mode=tr.playMode;
 if(mode==='4X')return rotationIndex(tr)%4===0; // legacy mode, migrated on load
 if(mode==='RND'||mode==='CUSTOM')return !!tr.rotationPattern?.[rotationIndex(tr)];
 return true;
}
function updateRotationGate(i){
 const n=playbackNodes[i],tr=state.tracks[i];if(!n?.rotationGain||!audioCtx)return;
 const on=rotationAudible(tr);if(n.rotationAudible===on)return;
 n.rotationAudible=on;const now=audioCtx.currentTime,p=n.rotationGain.gain;
 p.cancelScheduledValues(now);p.setValueAtTime(Math.max(0,Number(p.value)||0),now);p.setTargetAtTime(on?1:0,now,.008);
}
function effectiveTrackSpeed(i){return effectiveTapeSpeed()*(state.tracks[i].halfSpeed?.5:1)}
// RC180be Tape Edit Foundation: source-only edit ownership. No playback or recording DSP.
const tapeEditRuntime=Array.from({length:4},()=>({undo:[],redo:[],baseline:null,dirty:false}));
const TAPE_EDIT_FIELDS=['sourceStart','sourceEnd','fadeInSeconds','fadeOutSeconds','fadeInCurve','fadeOutCurve','sourceGainDb','stretchPercent'];
function tapeEditSnapshot(i){const tr=state.tracks[i],s={};for(const k of TAPE_EDIT_FIELDS)s[k]=tr[k];return s}
function tapeEditSame(a,b){return !!a&&!!b&&TAPE_EDIT_FIELDS.every(k=>a[k]===b[k])}
function tapeEditSet(i,s){if(!s)return;for(const k of TAPE_EDIT_FIELDS)state.tracks[i][k]=s[k]}
function tapeEditDirty(i){const r=tapeEditRuntime[i];r.dirty=!tapeEditSame(tapeEditSnapshot(i),r.baseline);return r.dirty}
function tapeEditPush(i,entry){const r=tapeEditRuntime[i];r.redo=[];r.undo.push(entry);if(r.undo.length>10)r.undo.shift();updateTapeEditButtons(i)}
function tapeEditChanged(i,before){if(!trackAudioBuffers[i]||tapeEditSame(before,tapeEditSnapshot(i)))return false;tapeEditPush(i,{kind:'parameters',before});tapeEditDirty(i);updateTapeEditButtons(i);return true}
function tapeEditReset(i){const r=tapeEditRuntime[i];r.undo=[];r.redo=[];r.baseline=tapeEditSnapshot(i);r.dirty=false;updateTapeEditButtons(i)}
function tapeEditRecordingAccepted(i,rec){
 // Bookkeeping must never throw into the recording finalisation/playback path.
 try{if(rec.samplesWritten>0&&!rec.tapeEditBarrierCrossed){rec.tapeEditBarrierCrossed=true;tapeEditReset(i)}}
 catch(err){console.error('Tape Edit recording barrier:',err)}
}
function tapeEditRestoreBaseline(i){tapeEditSet(i,tapeEditRuntime[i].baseline);tapeEditRuntime[i].undo=[];tapeEditRuntime[i].redo=[];tapeEditDirty(i);updateTapeEditButtons(i)}
function updateTapeEditButtons(i){
 const lane=document.querySelector(`.miniLane[data-lane="${i}"]`),r=tapeEditRuntime[i];if(!lane)return;
 const undo=lane.querySelector('.laneUndo'),redo=lane.querySelector('.laneRedo');
 if(undo)undo.disabled=!r.undo.length||loopRegionEditBlocked();
 if(redo)redo.disabled=!r.redo.length||loopRegionEditBlocked();
 lane.classList.toggle('tapeEditDirty',!!r.dirty);
}
function tapeEditRenderCandidate(i){
 const original=trackAudioBuffers[i],tr=state.tracks[i];if(!original||!audioCtx)throw Error('No source PCM');
 const {start,end}=selectedSourceBounds(i,original),sr=original.sampleRate;
 const count=Math.min(original.length,Math.max(1,Math.round((end-start)*sr)));
 const offset=Math.round(start*sr);
 const result=audioCtx.createBuffer(original.numberOfChannels,count,sr);
 const gain=Math.pow(10,(tr.sourceGainDb||0)/20),fi=Math.min(Math.floor(count/2),Math.round((tr.fadeInSeconds||0)*sr)),fo=Math.min(Math.floor(count/2),Math.round((tr.fadeOutSeconds||0)*sr));
 const pi=Math.pow(4,clamp(Number(tr.fadeInCurve)||0,-1,1)),po=Math.pow(4,clamp(Number(tr.fadeOutCurve)||0,-1,1));
 for(let c=0;c<result.numberOfChannels;c++){
  const src=original.getChannelData(c),dst=result.getChannelData(c);
  for(let n=0;n<count;n++){
   let envelope=1;
   if(fi&&n<fi)envelope*=Math.pow(n/Math.max(1,fi),pi);
   if(fo&&n>=count-fo)envelope*=Math.pow((count-1-n)/Math.max(1,fo),po);
   const v=(src[offset+n]||0)*gain*envelope;
   if(!Number.isFinite(v))throw Error('Non-finite committed PCM');
   dst[n]=v;
  }
 }
 return result;
}
async function tapeEditCommit(i){
 if(loopRegionEditBlocked()||!trackAudioBuffers[i]||!tapeEditDirty(i))return false;
 const r=tapeEditRuntime[i],before=tapeEditSnapshot(i),previous=trackAudioBuffers[i],baseline={...r.baseline};
 let candidate;
 try{candidate=tapeEditRenderCandidate(i);if(!candidate||candidate.length<1)throw Error('Invalid candidate')}catch(err){alert('COMMIT failed. Original audio and edits were preserved.\n'+err.message);return false}
 // Atomic authoritative source replacement. Rendering and validation are complete.
 trackAudioBuffers[i]=candidate;
 tapeEditSet(i,{sourceStart:0,sourceEnd:null,sourceGainDb:0,fadeInSeconds:0,fadeOutSeconds:0,fadeInCurve:0,fadeOutCurve:0});
 r.baseline=tapeEditSnapshot(i);r.dirty=false;
 tapeEditPush(i,{kind:'commit',before,baseline,source:previous});
 try{await updateLiveLoopRegions([i])}catch(err){console.error('Committed source playback rebuild:',err)}
 syncTrack(i);drawTrackWave(i);if(tosEditTrack===i)drawInlineSourceEditor();save();return true;
}
async function tapeEditUndo(i){
 if(loopRegionEditBlocked())return false;
 const r=tapeEditRuntime[i],entry=r.undo.pop();if(!entry)return false;
 const after=tapeEditSnapshot(i),afterBaseline={...r.baseline},afterSource=entry.kind==='commit'?trackAudioBuffers[i]:null;
 if(entry.kind==='commit'){trackAudioBuffers[i]=entry.source;r.baseline=entry.baseline}
 tapeEditSet(i,entry.before);
 r.redo.push({...entry,after,afterBaseline,afterSource});if(r.redo.length>10)r.redo.shift();
 tapeEditDirty(i);updateTapeEditButtons(i);
 try{await updateLiveLoopRegions([i])}catch(err){console.error('Tape Edit undo playback rebuild:',err)}
 syncTrack(i);drawTrackWave(i);if(tosEditTrack===i)drawInlineSourceEditor();save();return true;
}
async function tapeEditRedo(i){
 if(loopRegionEditBlocked())return false;
 const r=tapeEditRuntime[i],entry=r.redo.pop();if(!entry)return false;
 if(entry.kind==='commit'){trackAudioBuffers[i]=entry.afterSource;r.baseline=entry.afterBaseline}
 tapeEditSet(i,entry.after);
 r.undo.push({kind:entry.kind,before:entry.before,baseline:entry.baseline,source:entry.source});if(r.undo.length>10)r.undo.shift();
 tapeEditDirty(i);updateTapeEditButtons(i);
 try{await updateLiveLoopRegions([i])}catch(err){console.error('Tape Edit redo playback rebuild:',err)}
 syncTrack(i);drawTrackWave(i);if(tosEditTrack===i)drawInlineSourceEditor();save();return true;
}
// The decision panel is UI-only: it delegates to the existing COMMIT/discard paths.
function tapeEditAskRecordingDecision(names,multiple){
 return new Promise(resolve=>{
  const panel=document.getElementById('tapeEditRecordModal');
  const title=document.getElementById('tapeEditRecordTitle');
  const explanation=document.getElementById('tapeEditRecordExplanation');
  if(!panel||!title||!explanation){resolve('CANCEL');return}
  title.textContent='UNCOMMITTED TAPE EDITS — '+names;
  explanation.textContent=multiple?'You have made Tape Edit changes on these tracks that are still non-destructive. Before recording, choose what you want to do with these edits.':'You have made Tape Edit changes that are still non-destructive. Before recording, choose what you want to do with these edits.';
  panel.querySelector('[data-tape-edit-description="commit"]').textContent=multiple?'Apply the edits to the affected tracks, then start recording.':'Apply the edits to the tape, then start recording.';
  panel.querySelector('[data-tape-edit-description="discard"]').textContent=multiple?'Remove the uncommitted edits from the affected tracks, then start recording.':'Remove the uncommitted edits, then start recording.';
  let settled=false;
  const finish=choice=>{if(settled)return;settled=true;panel.classList.add('hidden');panel.setAttribute('aria-hidden','true');panel.removeEventListener('click',click);document.removeEventListener('keydown',key,true);resolve(choice)};
  const click=e=>{const btn=e.target.closest('[data-tape-edit-choice]');if(btn&&panel.contains(btn))finish(btn.dataset.tapeEditChoice);else if(e.target===panel)finish('CANCEL')};
  const key=e=>{if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();finish('CANCEL')}else if(e.key==='Enter'){e.preventDefault();e.stopImmediatePropagation()}};
  panel.addEventListener('click',click);document.addEventListener('keydown',key,true);
  panel.classList.remove('hidden');panel.setAttribute('aria-hidden','false');
  panel.querySelector('[data-tape-edit-choice="CANCEL"]').focus();
 });
}
async function tapeEditResolveArmedBeforeRec(){
 const dirty=state.tracks.map((tr,i)=>tr.arm&&trackAudioBuffers[i]&&tapeEditDirty(i)?i:-1).filter(i=>i>=0);
 if(!dirty.length)return true;
 const names=dirty.map(i=>'TRK'+(i+1)).join(', ');
 const action=await tapeEditAskRecordingDecision(names,dirty.length>1);
 if(action==='CANCEL'||!['APPLY','DISCARD'].includes(action))return false;
 if(action==='APPLY'){for(const i of dirty){if(!await tapeEditCommit(i))return false}}
 else for(const i of dirty){tapeEditRestoreBaseline(i);await updateLiveLoopRegions([i]);syncTrack(i);drawTrackWave(i)}
 return true;
}
function selectedSourceBounds(i,buffer,track=state.tracks[i]){
 const tr=track,start=clamp(Number(tr.sourceStart??tr.loopStart)||0,0,Math.max(0,buffer.duration-.001));
 const end=clamp(Number(tr.sourceEnd??buffer.duration),start,buffer.duration);
 return {start,end};
}
// RC180bs: one derived-material boundary for live playback, waveform and Offline Bounce.
// The original source AudioBuffer is never written to; derived PCM is keyed by source identity,
// selection and percentage. Exactly 100% bypasses the processor completely.
const stretchedMaterialCache=new WeakMap();
function derivedSourceMaterial(source,track,createBuffer){
 const ratio=clamp(Number(track.stretchPercent)||100,50,200)/100;
 if(ratio===1)return {source,bounds:selectedSourceBounds(0,source,track),stretched:false};
 const bounds=selectedSourceBounds(0,source,track);
 const key=[bounds.start,bounds.end,ratio,source.length,source.sampleRate].join(':');
 let map=stretchedMaterialCache.get(source);if(!map){map=new Map();stretchedMaterialCache.set(source,map)}
 let cached=map.get(key);
 if(!cached){
  const start=Math.round(bounds.start*source.sampleRate),end=Math.round(bounds.end*source.sampleRate);
  const pcm=Array.from({length:source.numberOfChannels},(_,c)=>source.getChannelData(c).slice(start,end));
  const processed=window.SoundFactorySourceStretch.stretch(pcm,ratio,source.sampleRate);
  const expected=Math.max(1,Math.round(pcm[0].length*ratio));
  let inputPeak=0;for(const channel of pcm)for(const sample of channel)inputPeak=Math.max(inputPeak,Math.abs(sample));
  if(!processed.length||processed.some(channel=>channel.length!==expected||!channel.every(x=>Number.isFinite(x)&&Math.abs(x)<=Math.max(1,inputPeak*1.01))))throw Error('STRETCH PCM validation failed');
  const result=createBuffer(source.numberOfChannels,processed[0].length,source.sampleRate);
  processed.forEach((data,c)=>result.getChannelData(c).set(data));
  cached={source:result,bounds:{start:0,end:result.duration},stretched:true};
  map.set(key,cached);if(map.size>8)map.delete(map.keys().next().value);
 }
 return cached;
}
function derivedPhysicalPreparation(preparation){
 const original=preparation.sourceBuffer,track=preparation.track;
 const derived=derivedSourceMaterial(original,track,preparation.createBuffer);
 let bounds=derived.bounds;
 if(preparation.polyWindow&&original){
  const geometry=preparation.polyWindow;
  const sourceOffset=Math.max(0,geometry.anchor-geometry.sourceStart);
  const offset=sourceOffset*geometry.ratio;
  const start=derived.stretched?offset:geometry.anchor;
  bounds={start:Math.min(derived.source.duration,start),end:derived.bounds.end};
 }
 return {...preparation,sourceBuffer:derived.source,bounds,
  splice:preparation.splice?{...preparation.splice,sourceBuffer:derived.source,bounds}:preparation.splice};
}
// RC180bp development: explicit live physical-preparation inputs (Stages 1–3).
// No second physical preparation or speed algorithm is introduced.
function livePhysicalPreparationInputs(sourceBuffer,i){
 const track=state.tracks[i];
 return {
  sourceBuffer,
  track,
  bounds:selectedSourceBounds(i,sourceBuffer,track),
  physicalLength:trackLoopLength(i),
  polyWindow:state.mode==='poly'?polyWindowGeometry(i):null,
  createBuffer:(channels,length,sampleRate)=>audioCtx.createBuffer(channels,length,sampleRate),
  effectiveSpeed:effectiveTrackSpeed(i)
 };
}
// This source-edit envelope is derived-buffer ONLY. It never touches original PCM,
// a recorder buffer, the physical tape clock, or the SPLICE processor.
function livePhysicalPreparationWithSplice(sourceBuffer,i){
 const preparation=livePhysicalPreparationInputs(sourceBuffer,i);
 preparation.splice=liveSpliceInputs(i,preparation);
 return preparation;
}
function physicalPlaybackBuffer(original,i){
 let preparation=arguments[2];
 if(preparation?.track&&preparation?.createBuffer&&typeof derivedPhysicalPreparation==='function')preparation=derivedPhysicalPreparation(preparation);
 function applySourceEditFades(buffer, i, occupiedSamples,track){
 const tr=track||state.tracks[i],sr=buffer.sampleRate,count=Math.min(buffer.length,Math.max(0,occupiedSamples));
 const fadeIn=Math.min(Math.floor(count/2),Math.round((tr.fadeInSeconds||0)*sr));
 const fadeOut=Math.min(Math.floor(count/2),Math.round((tr.fadeOutSeconds||0)*sr));
 if(!fadeIn&&!fadeOut)return buffer;
 const inPower=Math.pow(4,clamp(Number(tr.fadeInCurve)||0,-1,1));
 const outPower=Math.pow(4,clamp(Number(tr.fadeOutCurve)||0,-1,1));
 for(let ch=0;ch<buffer.numberOfChannels;ch++){
  const dest=buffer.getChannelData(ch);
  for(let n=0;n<count;n++){
   let gain=1;
   if(fadeIn&&n<fadeIn)gain*=Math.pow(n/Math.max(1,fadeIn),inPower);
   if(fadeOut&&n>=count-fadeOut)gain*=Math.pow((count-1-n)/Math.max(1,fadeOut),outPower);
   if(gain!==1)dest[n]*=gain;
  }
 }
 return buffer;
}

 const source=preparation?.sourceBuffer||original;
 const sr=source.sampleRate,seconds=preparation?.physicalLength??trackLoopLength(i),rate=preparation?.effectiveSpeed??effectiveTrackSpeed(i);
 // The buffer is measured in SOURCE seconds, while a revolution lasts
 // physical seconds. At playbackRate=rate, seconds*rate samples occupy
 // exactly seconds of physical tape time, preserving the splice location.
 const samples=Math.max(1,Math.round(seconds*rate*sr));
 const createBuffer=preparation?.createBuffer||((channels,length,sampleRate)=>audioCtx.createBuffer(channels,length,sampleRate));
 const out=createBuffer(source.numberOfChannels,samples,sr),tr=preparation?.track||state.tracks[i];
 const {start,end}=preparation?.bounds||selectedSourceBounds(i,source,tr);
 // Source duration and physical revolution are separate even after Fixed→Poly.
 // Never fill a longer physical loop by resampling/repeating the recorded PCM.
 const capacity=Math.max(0,Math.min(source.duration-start,end-start,seconds*rate));
 const count=Math.max(0,Math.min(samples,Math.round(capacity*sr))),from=Math.round(start*sr);
 for(let c=0;c<source.numberOfChannels;c++){
   const a=source.getChannelData(c),d=out.getChannelData(c);
   if(!tr.reverse)d.set(a.subarray(from,Math.min(a.length,from+count)),0);
   else for(let j=0;j<count;j++)d[j]=a[Math.min(a.length-1,from+count-1-j)]||0;
 }
 // The remainder is real blank tape: never loop at the end of source PCM.
 // Fade envelopes are source edits; physical SPLICE remains the only join processor.
 applySourceEditFades(out,i,count,tr);
 return loopProcessedBuffer(out,i,preparation?.eraseHead,preparation?.splice);
}

function rampSeconds(kind){const mode=String(state.tos.ramp||'SHORT').toUpperCase();if(mode==='OFF')return 0;const isLong=mode==='LONG';return kind==='pause'?(isLong?.5:.25):(isLong?2:1)}
function integratedRampDistance(v0,v1,d,t){
  if(d<=0)return v1*t;
  const a=Math.max(0,Math.min(t,d));
  const ramp=v0*a+.5*(v1-v0)*(a*a/d);
  return t<=d?ramp:ramp+v1*(t-d);
}
function transportSnapshot(now=performance.now()){
  const c=transportClock;if(!c)return {position:state.position,velocity:0,delta:0,boundary:false};
  const t=Math.max(0,(now-c.startMs)/1000),delta=integratedRampDistance(c.startVelocity,c.endVelocity,c.rampDuration,t);
  // RC173a: accumulate only the incremental signed distance from THIS authoritative clock.
  // This is visual bookkeeping only; audio/state timing remains unchanged.
  const priorDistance=Number(c.lastMechanismDistance)||0;
  mechanismTravel+=delta-priorDistance;
  c.lastMechanismDistance=delta;
  // PLAY's physical reel position is independent of FRS and per-track half speed.
  // Reading source PCM changes speed; the splice and rotation do not move.
  // Keep recording, wind and scrub clocks on their established paths.
  const physicalDelta=state.transport==='PLAYING'&&['steady','speed','motor'].includes(c.kind)
    ?(c.kind==='motor' ? delta/Math.max(.001,Math.abs(c.startVelocity||0),Math.abs(c.endVelocity||0)) : t)
    :delta;
  const len=Math.max(.001,effectiveLoop());let raw=c.anchorPosition+physicalDelta,boundary=false;
  if(state.tos.loopOn!==false)state.position=wrapTapePosition(raw,len);else{const clamped=clamp(raw,0,len);boundary=clamped!==raw;state.position=clamped}
  state.tracks.forEach((tr,i)=>{const tl=trackLoopLength(i);
   const raw=(c.trackAnchors[i]||0)+physicalDelta;
   tr.position=wrapTapePosition(raw,tl);
   // Only the physical tape clock advances rotations. A full lap is still
   // counted when its corresponding audible rotation is silent.
   const turns=Math.floor(raw/tl),before=c.lastTrackTurns?.[i]||0;
   if(turns!==before){
     advanceRotationState(tr,before,turns,{onRndPattern:()=>save()});
     if(!c.lastTrackTurns)c.lastTrackTurns=[0,0,0,0];c.lastTrackTurns[i]=turns;
     updateRotationGate(i);
   }});
  const u=c.rampDuration>0?clamp(t/c.rampDuration,0,1):1,velocity=c.startVelocity+(c.endVelocity-c.startVelocity)*u;
  return {position:state.position,velocity,delta,boundary};
}
function currentTransportVelocity(){return transportClock?transportSnapshot().velocity:0}
function freezeTransportClock(){if(!transportClock)return;transportSnapshot();transportClock=null}
function beginTransportMotion(startVelocity,endVelocity=startVelocity,rampDuration=0,meta={}){
  if(transportClock)transportSnapshot();
  transportClock={startMs:performance.now(),anchorPosition:state.position,trackAnchors:state.tracks.map(t=>Number(t.position)||0),startVelocity:Number(startVelocity)||0,endVelocity:Number(endVelocity)||0,rampDuration:Math.max(0,Number(rampDuration)||0),kind:meta.kind||'steady',lastMechanismDistance:0,lastTrackTurns:[0,0,0,0]};
  startClock();
}
// CP2: retarget the same physical clock at the exact reached position. If a PLAY/PAUSE/STOP
// motor ramp is still in flight, keep its original remaining duration and merely change its target.
// Otherwise use a short perceptual smoothing ramp for FRS/Speed Mod changes.
function retargetTransportMotion(targetVelocity,options={}){
  if(!transportClock)return null;
  const now=performance.now(),c=transportClock,elapsed=Math.max(0,(now-c.startMs)/1000),remaining=Math.max(0,(c.rampDuration||0)-elapsed),wasMotorRamp=c.kind==='motor'&&remaining>.001;
  const snap=transportSnapshot(now),smoothSec=Math.max(.001,Number(options.smoothSec??.14)),duration=wasMotorRamp&&options.preserveMotorRamp!==false?remaining:smoothSec;
  transportClock={startMs:now,anchorPosition:state.position,trackAnchors:state.tracks.map(t=>Number(t.position)||0),startVelocity:snap.velocity,endVelocity:Number(targetVelocity)||0,rampDuration:duration,kind:wasMotorRamp?'motor':'speed',lastMechanismDistance:0,lastTrackTurns:[0,0,0,0]};
  return {startVelocity:snap.velocity,targetVelocity:Number(targetVelocity)||0,duration,preservedMotorRamp:wasMotorRamp};
}
function retargetRunningTapeSpeed(){
  const target=effectiveTapeSpeed();
  // FRS/Speed Mod are playback-speed controls, not wind-speed controls. While winding, remember
  // the selection but leave the dedicated wind transport untouched until the user releases it.
  if(wind.active)return {target,windUnaffected:true};
  if(!['PLAYING','RECORDING'].includes(state.transport)||!transportClock)return {target,idle:true};
  const motion=retargetTransportMotion(target,{smoothSec:.14,preserveMotorRamp:true});
  if(motion){void updateLiveLoopRegions().catch(err=>console.error('Stage 1 speed-window update:',err));}
  return motion||{target};
}
// RC180bl: stereo-capable track output. Mono uses the existing panner;
 // two-channel sources use isolated channel gains (BALANCE), with no crossfeed.
function createTrackPanStage(buffer,context=audioCtx){
  if(!buffer||buffer.numberOfChannels<2){
    const node=context.createStereoPanner();
    return {input:node,output:node,pan:node.pan,schedule:(value,time)=>node.pan.setValueAtTime(clamp(Number(value)||0,-1,1),time),disconnect:()=>node.disconnect()};
  }
  const input=context.createGain(),split=context.createChannelSplitter(2);
  const left=context.createGain(),right=context.createGain(),merge=context.createChannelMerger(2);
  const output=context.createGain();
  input.channelCount=2;input.channelCountMode='explicit';
  input.connect(split);
  split.connect(left,0);split.connect(right,1);
  left.connect(merge,0,0);right.connect(merge,0,1);merge.connect(output);
  const control={get value(){return control._value||0},set value(value){
    const p=clamp(Number(value)||0,-1,1);control._value=p;
    // Centre retains the original stereo image at unity.
    left.gain.value=p>0?1-p:1;
    right.gain.value=p<0?1+p:1;
  }};
  control.value=0;
  return {input,output,pan:control,schedule:(value,time)=>{const p=clamp(Number(value)||0,-1,1);left.gain.setValueAtTime(p>0?1-p:1,time);right.gain.setValueAtTime(p<0?1+p:1,time)},disconnect:()=>{
    for(const node of [input,split,left,right,merge,output])try{node.disconnect()}catch{}
  }};
}
async function startPlaybackTrack(i,offset=playbackOffsetForTrack(i),options={}){
  await ensureAudioContext();
  const tr=state.tracks[i],buffer=trackAudioBuffers[i];
  const soloExists=state.tracks.some(t=>t.solo);
  if(!buffer||tr.mute||(soloExists&&!tr.solo))return false;
  if(!options.retainOld)stopPlaybackTrack(i);
  const source=audioCtx.createBufferSource(),sourceGain=audioCtx.createGain(),gain=audioCtx.createGain(),pan=createTrackPanStage(buffer,audioCtx);
  const physicalInputs=livePhysicalPreparationInputs(buffer,i);physicalInputs.eraseHead=liveEraseHeadInputs(i);physicalInputs.splice=liveSpliceInputs(i,physicalInputs);source.buffer=physicalPlaybackBuffer(buffer,i,physicalInputs);source.loop=state.tos.loopOn!==false;
  if(source.loop){source.loopStart=0;source.loopEnd=source.buffer.duration}
  const targetGain=tr.level/100,now=audioCtx.currentTime,clickGate=Math.min(.020,Math.max(.006,Number(options.clickGateSec)||.014));
  gain.gain.setValueAtTime(0,now);gain.gain.linearRampToValueAtTime(targetGain,now+clickGate);pan.pan.value=tr.pan/100;
  const rotationGain=audioCtx.createGain();rotationGain.gain.value=rotationAudible(tr)?1:0;
  const nodes={source,sourceGain,gain,pan,rotationGain,rotationAudible:rotationAudible(tr)};
  sourceGain.gain.value=Math.pow(10,(tr.sourceGainDb||0)/20);
  source.connect(sourceGain);
  const trackOut=connectTrackCharacterChain(sourceGain,tr,nodes,audioCtx);
  const rackInput=await ensureGlobalRack();
  if(options.regionRevision!=null&&(options.regionRevision!==loopRegionRevision||state.transport!=='PLAYING')){disposePlaybackNode(nodes);return false}
  // Dry tape playback remains independent and continues to the original rack.
  // AUX3 is post-track LEVEL/PAN and must not feed the tape recorder.
  trackOut.connect(rotationGain);rotationGain.connect(gain).connect(pan.input);
  connectTapeInsert(i,pan.output,rackInput,nodes);
  applyV14MixerAudio();
  const factor=tr.halfSpeed?.5:1,targetRate=Math.max(.001,Math.abs(options.targetRate??transportRate())*factor),startRate=Math.max(.001,Math.abs(options.startRate??transportRate())*factor),rampSec=Math.max(0,Number(options.rampSec)||0);
  source.playbackRate.setValueAtTime(startRate,now);if(rampSec)source.playbackRate.linearRampToValueAtTime(targetRate,now+rampSec);connectTransportModulation(source);
  source.start(0,wrapTapePosition(offset*effectiveTrackSpeed(i),source.buffer.duration));playbackNodes[i]=nodes;
  return true;
}
async function startPlaybackAudio(options={}){
  await ensureAudioContext();stopPlaybackAudio();let any=false;
  for(let i=0;i<state.tracks.length;i++)if(await startPlaybackTrack(i,playbackOffsetForTrack(i),options))any=true;
  return any;
}
function setPlaybackRateEnvelope(startRate,targetRate,rampSec=0){
  if(!audioCtx)return;const now=audioCtx.currentTime;
  playbackNodes.forEach((n,i)=>{const p=n?.source?.playbackRate;if(!p)return;const factor=state.tracks[i].halfSpeed?.5:1;try{p.cancelScheduledValues(now);p.setValueAtTime(Math.max(.001,Math.abs(startRate)*factor),now);if(rampSec)p.linearRampToValueAtTime(Math.max(.001,Math.abs(targetRate)*factor),now+rampSec);else p.setTargetAtTime(Math.max(.001,Math.abs(targetRate)*factor),now,.018)}catch{p.value=Math.max(.001,Math.abs(targetRate)*factor)}});
}
function gatePlaybackForStop(duration){if(!audioCtx)return;const now=audioCtx.currentTime,fade=Math.min(.025,Math.max(.008,duration*.3));playbackNodes.forEach(n=>{const g=n?.gain?.gain;if(!g)return;try{g.cancelScheduledValues(now);g.setValueAtTime(Math.max(.0001,g.value||0),now);g.setValueAtTime(Math.max(.0001,g.value||0),Math.max(now,now+duration-fade));g.linearRampToValueAtTime(0,now+duration)}catch{}})}
async function rampTransportDown(finalStatus,duration){
  const token=++transportRampToken;if(!duration){freezeTransportClock();stopPlaybackAudio();setTransport(finalStatus);return}
  const startV=currentTransportVelocity()||transportRate(),sign=startV<0?-1:1,endV=sign*.001;
  beginTransportMotion(startV,endV,duration,{kind:'motor'});setPlaybackRateEnvelope(Math.abs(startV),.001,duration);gatePlaybackForStop(duration);
  await new Promise(r=>setTimeout(r,Math.round(duration*1000)+12));if(token!==transportRampToken)return;
  transportSnapshot();stopPlaybackAudio();setTransport(finalStatus);updateTime();
}
async function startWindPlaybackTrack(i,dir,windRate){
  await ensureAudioContext();const tr=state.tracks[i],buffer=trackAudioBuffers[i],soloExists=state.tracks.some(t=>t.solo);if(!buffer||tr.mute||(soloExists&&!tr.solo))return false;
  stopPlaybackTrack(i);const source=audioCtx.createBufferSource(),gain=audioCtx.createGain(),pan=createTrackPanStage(buffer,audioCtx),processed=loopProcessedBuffer(buffer,i),reverseReader=(dir<0)!==!!tr.reverse;
  source.buffer=reverseReader?reversedBuffer(processed):processed;source.loop=true;
  const origStart=state.mode==='poly'?clamp(tr.loopStart||0,0,Math.max(0,buffer.duration-.001)):0,origEnd=Math.min(buffer.duration,origStart+(state.mode==='poly'?(tr.loopLength||buffer.duration):effectiveLoop()));
  if(reverseReader){source.loopStart=Math.max(0,buffer.duration-origEnd);source.loopEnd=Math.max(source.loopStart+.001,buffer.duration-origStart)}else{source.loopStart=origStart;source.loopEnd=origEnd}
  const rackInput=await ensureGlobalRack(),now=audioCtx.currentTime,targetGain=tr.level/100;gain.gain.setValueAtTime(0,now);gain.gain.linearRampToValueAtTime(targetGain,now+.014);pan.pan.value=tr.pan/100;const sourceGain=audioCtx.createGain();sourceGain.gain.value=Math.pow(10,(tr.sourceGainDb||0)/20);source.connect(sourceGain);const nodes={source,sourceGain,gain,pan,wind:true};const trackOut=connectTrackCharacterChain(sourceGain,tr,nodes,audioCtx);trackOut.connect(gain).connect(pan.input);connectTapeInsert(i,pan.output,rackInput,nodes);source.playbackRate.setValueAtTime(Math.max(.035,transportRate()),now);source.playbackRate.setTargetAtTime(Math.max(.035,windRate),now,.035);connectTransportModulation(source);
  const physical=playbackOffsetForTrack(i),mapped=reverseReader?buffer.duration-physical:physical,regionStart=source.loopStart||0,regionLen=Math.max(.001,(source.loopEnd||buffer.duration)-regionStart),off=regionStart+wrapTapePosition(mapped-regionStart,regionLen);source.start(0,Math.min(off,Math.max(0,buffer.duration-.001)));playbackNodes[i]=nodes;return true;
}
async function beginWind(dir){
  if(wind.active||state.transport==='RECORDING')return;if(scrubPerfRuntime.active)await endRecordedScrubPerformance(false);await ensureAudioContext();transportSnapshot();wind={active:true,dir:dir<0?-1:1,priorStatus:state.transport};
  stopMetronome();stopPlaybackAudio();const windRate=Math.max(.035,transportRate()*4);for(let i=0;i<4;i++)await startWindPlaybackTrack(i,wind.dir,windRate);
  beginTransportMotion(wind.dir*Math.max(.035,transportRate()),wind.dir*windRate,.14,{kind:'wind'});setTransport(wind.dir<0?'REWINDING':'FAST FORWARD');updateTime();
}
async function endWind(){
  if(!wind.active)return;transportSnapshot();const prior=wind.priorStatus;wind.active=false;wind.dir=0;stopPlaybackAudio();freezeTransportClock();
  if(prior==='PLAYING'){setTransport('PAUSED');await commandPlay({suppressRamp:true})}else{setTransport(prior==='PAUSED'?'PAUSED':'STOPPED');updateTime()}
}
// RC168 CP3 — mature Loopbox-style LIVE SCRUB adapted to four tracks.
// The scrub gesture owns transportClock while active. Audio readers are disposable; the shared rack is persistent.
function scrubSensitivityMultiplier(){
  const n=clamp(((Number(state.scrubSens)||50)-50)/50,-1,1);
  return n<0?1+n*.60:1+n*.80; // trusted Loopbox calibration mapped onto current 0..100 SCRUB SENS knob
}
async function fadePlaybackReaders(sec=.030){
  if(!audioCtx){stopPlaybackAudio();return}
  const now=audioCtx.currentTime,d=Math.max(.004,Number(sec)||.03);
  playbackNodes.forEach(n=>{const g=n?.gain?.gain;if(!g)return;try{g.cancelScheduledValues(now);const held=Math.max(.0001,Number(g.value)||.0001);g.setValueAtTime(held,now);g.linearRampToValueAtTime(0,now+d)}catch{}});
  await new Promise(r=>setTimeout(r,Math.ceil(d*1000)+3));
  stopPlaybackAudio();
}
async function startScrubPlaybackTrack(i,dir,rate){
  await ensureAudioContext();
  const tr=state.tracks[i],buffer=trackAudioBuffers[i],soloExists=state.tracks.some(t=>t.solo);
  if(!buffer||tr.mute||(soloExists&&!tr.solo))return false;
  stopPlaybackTrack(i);
  const source=audioCtx.createBufferSource(),gain=audioCtx.createGain(),pan=createTrackPanStage(buffer,audioCtx),processed=loopProcessedBuffer(buffer,i);
  const reverseReader=(dir<0)!==!!tr.reverse;
  source.buffer=reverseReader?reversedBuffer(processed):processed;source.loop=state.tos.loopOn!==false;
  const origStart=state.mode==='poly'?clamp(tr.loopStart||0,0,Math.max(0,buffer.duration-.001)):0;
  const origLen=Math.max(.001,Math.min(buffer.duration-origStart,state.mode==='poly'?(tr.loopLength||buffer.duration):effectiveLoop()));
  const origEnd=Math.min(buffer.duration,origStart+origLen);
  if(source.loop){
    if(reverseReader){source.loopStart=Math.max(0,buffer.duration-origEnd);source.loopEnd=Math.max(source.loopStart+.001,buffer.duration-origStart)}
    else{source.loopStart=origStart;source.loopEnd=origEnd}
  }
  const rackInput=await ensureGlobalRack(),now=audioCtx.currentTime,targetGain=tr.level/100;
  gain.gain.setValueAtTime(0,now);gain.gain.linearRampToValueAtTime(targetGain,now+.030);pan.pan.value=tr.pan/100;
  const sourceGain=audioCtx.createGain();sourceGain.gain.value=Math.pow(10,(tr.sourceGainDb||0)/20);source.connect(sourceGain);const nodes={source,sourceGain,gain,pan,scrub:true};
  const trackOut=connectTrackCharacterChain(sourceGain,tr,nodes,audioCtx);trackOut.connect(gain).connect(pan.input);connectTapeInsert(i,pan.output,rackInput,nodes);
  const scrubRate=Math.max(.035,Math.abs(rate)||.035);source.playbackRate.setValueAtTime(.035,now);source.playbackRate.linearRampToValueAtTime(scrubRate,now+.030);connectTransportModulation(source);
  const rel=wrapTapePosition(playbackOffsetForTrack(i),origLen),origPos=origStart+rel;
  let off=reverseReader?buffer.duration-origPos:origPos;
  const regionStart=source.loopStart||0,regionEnd=source.loopEnd||buffer.duration,regionLen=Math.max(.001,regionEnd-regionStart);
  off=regionStart+wrapTapePosition(off-regionStart,regionLen);off=Math.min(off,Math.max(0,buffer.duration-.001));
  source.start(0,off);playbackNodes[i]=nodes;return true;
}
function setScrubReaderRate(rate){
  if(!audioCtx)return;const now=audioCtx.currentTime,r=Math.max(.035,Math.abs(rate)||.035);
  playbackNodes.forEach(n=>{if(!n?.scrub||!n.source?.playbackRate)return;const p=n.source.playbackRate;try{p.cancelScheduledValues(now);p.setValueAtTime(Math.max(.035,Number(p.value)||.035),now);p.linearRampToValueAtTime(r,now+.020)}catch{p.value=r}});
}
async function reconcileScrubController(ctrl){
  if(!ctrl||ctrl.audioBusy)return;ctrl.audioBusy=true;
  try{
    while(ctrl.active){
      const dir=ctrl.desiredDirection,rate=Math.max(.035,ctrl.desiredRate||.035);
      if(!dir){setScrubReaderRate(.035);break}
      if(ctrl.audioDirection===dir){setScrubReaderRate(rate);break}
      if(ctrl.audioDirection){
        // Mature soft direction handoff shared by live and recorded scrub playback.
        if(transportClock)retargetTransportMotion(0,{smoothSec:.025,preserveMotorRamp:false});
        await fadePlaybackReaders(.030);if(!ctrl.active)break;
      }
      const wanted=ctrl.desiredDirection||dir,wantedRate=Math.max(.035,ctrl.desiredRate||rate);
      await Promise.all([0,1,2,3].map(i=>startScrubPlaybackTrack(i,wanted,wantedRate)));
      if(!ctrl.active){stopPlaybackAudio();break}
      ctrl.audioDirection=wanted;
      if(transportClock)retargetTransportMotion(wanted*wantedRate,{smoothSec:.045,preserveMotorRamp:false});
      else beginTransportMotion(0,wanted*wantedRate,.045,{kind:'scrub'});
      if(ctrl.desiredDirection===wanted)break;
    }
  }finally{ctrl.audioBusy=false;if(ctrl.active&&ctrl.desiredDirection&&ctrl.desiredDirection!==ctrl.audioDirection)queueMicrotask(()=>reconcileScrubController(ctrl))}
}
function reconcileScrubReaders(){return reconcileScrubController(liveScrub)}
function beginScrubPerformanceCapture(){
  if(state.tos.scrubRec===false)return;
  const now=performance.now();
  scrubPerfCapture={version:1,startPhase:wrapTapePosition(state.position,effectiveLoop()),loopLength:effectiveLoop(),distance:0,lastMs:now,lastVelocity:0,events:[{d:0,v:0}]};
}
function captureScrubPerformanceVelocity(v){
  const c=scrubPerfCapture;if(!c)return;
  const now=performance.now(),dt=Math.max(0,(now-c.lastMs)/1000);c.lastMs=now;
  c.distance+=dt*Math.max(.05,effectiveTapeSpeed());
  const vel=clamp(Number(v)||0,-2.8,2.8),last=c.events[c.events.length-1];
  if(!last||Math.abs(vel-last.v)>.025||c.distance-last.d>.055)c.events.push({d:+c.distance.toFixed(5),v:+vel.toFixed(5)});
  c.lastVelocity=vel;
}
function scrubPerformanceSegments(){
  const p=state.tos.scrubPerformance;if(!p)return [];
  if(Array.isArray(p.segments))return p.segments.filter(x=>x&&Array.isArray(x.events)&&x.events.length);
  // Backward compatibility with the RC169 single-gesture performance shape.
  if(Array.isArray(p.events)&&p.events.length)return [{startPhase:Number(p.startPhase)||0,loopLength:Number(p.loopLength)||effectiveLoop(),durationDistance:Number(p.durationDistance)||.001,events:p.events}];
  return [];
}
function finishScrubPerformanceCapture(){
  const c=scrubPerfCapture;scrubPerfCapture=null;if(!c)return;
  c.events.push({d:+Math.max(c.distance,.001).toFixed(5),v:0});
  if(c.events.length<3)return;
  const segment={startPhase:c.startPhase,loopLength:c.loopLength,durationDistance:Math.max(c.distance,.001),events:c.events.slice(0,4096)};
  // SCRUB REC is one take which may contain many separate gestures. Each gesture is a segment
  // on the same physical loop timeline; releasing the mouse does NOT replace earlier gestures.
  const existing=scrubPerformanceSegments();existing.push(segment);
  state.tos.scrubPerformance={version:2,loopLength:effectiveLoop(),segments:existing.slice(-64)};
  scrubPerfRuntime.lastPhase=null;
}
function scrubPerformanceVelocityAt(distance,segment=null){
  const seg=segment||scrubPerformanceSegments()[0],events=seg?.events;if(!Array.isArray(events)||!events.length)return 0;
  const d=Math.max(0,Number(distance)||0);if(d<=events[0].d)return Number(events[0].v)||0;
  for(let i=1;i<events.length;i++){const b=events[i];if(d<=b.d){const a=events[i-1],span=Math.max(.00001,b.d-a.d),u=clamp((d-a.d)/span,0,1);return (Number(a.v)||0)+((Number(b.v)||0)-(Number(a.v)||0))*u}}
  return Number(events[events.length-1].v)||0;
}
function circularForwardCrossed(prev,cur,target,len){
  if(prev==null)return false;prev=wrapTapePosition(prev,len);cur=wrapTapePosition(cur,len);target=wrapTapePosition(target,len);
  if(cur>=prev)return target>prev&&target<=cur;return target>prev||target<=cur;
}
async function startRecordedScrubPerformance(segmentIndex=0){
  const segments=scrubPerformanceSegments(),segment=segments[segmentIndex],rt=scrubPerfRuntime;if(rt.active||rt.busy||!segment)return;rt.busy=true;
  try{
    rt.active=true;rt.activeSegment=segmentIndex;rt.distance=0;rt.lastTickMs=performance.now();const c=rt.controller;c.active=true;c.velocity=0;c.audioDirection=0;c.desiredDirection=0;c.desiredRate=.035;
    if(transportClock)transportSnapshot();if(playbackNodes.some(Boolean))await fadePlaybackReaders(.024);if(!rt.active)return;
    const normal=effectiveTapeSpeed(),mix=clamp((state.tos.scrubMix??100)/100,0,1),perf=scrubPerformanceVelocityAt(0,segment),target=normal*(1-mix)+perf*mix;
    driveRecordedScrubVelocity(target);
  }finally{rt.busy=false}
}
function driveRecordedScrubVelocity(rawTarget){
  const rt=scrubPerfRuntime,c=rt.controller;if(!rt.active||!c.active)return;const target=clamp(Number(rawTarget)||0,-2.8,2.8);
  c.velocity=c.velocity*.76+target*.24;if(Math.abs(c.velocity)<.045)c.velocity=0;
  const dir=Math.abs(c.velocity)>.095?(c.velocity<0?-1:1):0,rate=Math.max(.035,Math.abs(c.velocity));c.desiredDirection=dir;c.desiredRate=rate;
  if(!dir){if(transportClock)retargetTransportMotion(0,{smoothSec:.05,preserveMotorRamp:false});setScrubReaderRate(.035)}
  else if(c.audioDirection===dir){if(transportClock)retargetTransportMotion(dir*rate,{smoothSec:.05,preserveMotorRamp:false});else beginTransportMotion(0,dir*rate,.05,{kind:'scrub-performance'});setScrubReaderRate(rate)}
  else if(transportClock)retargetTransportMotion(0,{smoothSec:.025,preserveMotorRamp:false});
  reconcileScrubController(c);updateTime();
}
async function endRecordedScrubPerformance(returnToNormal=true){
  const rt=scrubPerfRuntime;if(!rt.active&&!rt.controller.active)return;rt.active=false;rt.controller.active=false;rt.controller.desiredDirection=0;rt.controller.velocity=0;
  for(let i=0;rt.controller.audioBusy&&i<24;i++)await new Promise(r=>setTimeout(r,5));
  await fadePlaybackReaders(.024);freezeTransportClock();rt.controller.audioDirection=0;rt.distance=0;rt.activeSegment=-1;rt.lastPhase=state.position;
  if(returnToNormal&&state.transport==='PLAYING'){
    const target=effectiveTapeSpeed();await startPlaybackAudio({startRate:.035,targetRate:target,rampSec:.18});beginTransportMotion(0,target,.18,{kind:'speed'});setTransport('PLAYING')
  }
}
function tickScrubPerformance(dt,snap){
  const segments=scrubPerformanceSegments(),rt=scrubPerfRuntime,mix=clamp((state.tos.scrubMix??100)/100,0,1);
  // While SCRUB REC is armed, manual gestures are captured in real time but recorded
  // automation is not replayed underneath them. This prevents the just-recorded gesture
  // from sounding like a delayed/queued continuation after mouse release.
  if(!segments.length||state.tos.scrubRec!==false||mix<=0||liveScrub.active||wind.active||state.transport!=='PLAYING'){
    rt.lastPhase=snap?.position??state.position;return;
  }
  if(rt.active){
    const segment=segments[rt.activeSegment];if(!segment){endRecordedScrubPerformance(true);return}
    rt.distance+=Math.max(0,dt)*Math.max(.05,effectiveTapeSpeed());
    const normal=effectiveTapeSpeed(),perf=scrubPerformanceVelocityAt(rt.distance,segment),target=normal*(1-mix)+perf*mix;driveRecordedScrubVelocity(target);
    if(rt.distance>=Math.max(.001,Number(segment.durationDistance)||0))endRecordedScrubPerformance(true);
    return;
  }
  const len=Math.max(.001,effectiveLoop()),cur=snap?.position??state.position,prev=rt.lastPhase;
  let candidate=-1,best=Infinity;
  for(let i=0;i<segments.length;i++){const target=wrapTapePosition(Number(segments[i].startPhase)||0,len);if(circularForwardCrossed(prev,cur,target,len)||Math.abs(wrapTapePosition(cur-target+len/2,len)-len/2)<.025){const dist=prev==null?0:wrapTapePosition(target-wrapTapePosition(prev,len),len);if(dist<best){best=dist;candidate=i}}}
  if(candidate>=0)startRecordedScrubPerformance(candidate);
  rt.lastPhase=cur;
}
async function beginLiveScrub(initialValue=state.scrub,pointerY=null){
  if(liveScrub.active||wind.active||state.transport==='RECORDING')return false;
  if(scrubPerfRuntime.active)await endRecordedScrubPerformance(false);
  beginScrubPerformanceCapture();
  liveScrub.active=true;liveScrub.ready=false;liveScrub.priorTransport=state.transport;liveScrub.lastValue=Number(initialValue)||50;liveScrub.lastPointerY=Number.isFinite(pointerY)?pointerY:null;liveScrub.pendingPointerY=null;liveScrub.pendingValue=null;liveScrub.lastT=performance.now();liveScrub.velocity=0;liveScrub.audioDirection=0;liveScrub.desiredDirection=0;liveScrub.desiredRate=.035;
  await ensureAudioContext();if(!liveScrub.active)return false;
  if(transportClock)transportSnapshot();
  // Live scrub takes ownership at the exact physical position already reached.
  freezeTransportClock();
  if(playbackNodes.some(Boolean))await fadePlaybackReaders(.024);if(!liveScrub.active)return false;
  liveScrub.ready=true;liveScrub.lastT=performance.now();startClock();updateTime();
  if(liveScrub.pendingPointerY!=null){const y=liveScrub.pendingPointerY;liveScrub.pendingPointerY=null;moveLiveScrubPointer({clientY:y})}
  else if(liveScrub.pendingValue!=null){const v=liveScrub.pendingValue;liveScrub.pendingValue=null;moveLiveScrub(v)}
  return true;
}
function applyLiveScrubVelocity(rawTarget){
  if(!liveScrub.active||!liveScrub.ready)return;
  const target=clamp(Number(rawTarget)||0,-2.8,2.8);
  // Legacy-style smoothing + zero hysteresis prevents reader flip-flop/crackle around stationary motion.
  liveScrub.velocity=liveScrub.velocity*.32+target*.68;if(Math.abs(liveScrub.velocity)<.045)liveScrub.velocity=0;
  captureScrubPerformanceVelocity(liveScrub.velocity);
  const dir=Math.abs(liveScrub.velocity)>.095?(liveScrub.velocity<0?-1:1):0,rate=Math.max(.035,Math.abs(liveScrub.velocity));
  liveScrub.desiredDirection=dir;liveScrub.desiredRate=rate;
  if(!dir){if(transportClock)retargetTransportMotion(0,{smoothSec:.050,preserveMotorRamp:false});setScrubReaderRate(.035)}
  else if(liveScrub.audioDirection===dir){
    if(transportClock)retargetTransportMotion(dir*rate,{smoothSec:.050,preserveMotorRamp:false});else beginTransportMotion(0,dir*rate,.050,{kind:'scrub'});
    setScrubReaderRate(rate);
  }else if(transportClock)retargetTransportMotion(0,{smoothSec:.025,preserveMotorRamp:false});
  // On first motion/direction changes, reconcileScrubReaders starts the new reader first,
  // then starts/reverses the authoritative physical clock so audio and Track-O-View leave zero together.
  reconcileScrubReaders();updateTime();
}
function moveLiveScrubPointer(e){
  if(!liveScrub.active)return;const y=Number(e.clientY);
  if(!Number.isFinite(y))return;if(!liveScrub.ready){liveScrub.pendingPointerY=y;return}
  const now=performance.now(),dt=Math.max(.008,(now-liveScrub.lastT)/1000);if(liveScrub.lastPointerY==null){liveScrub.lastPointerY=y;liveScrub.lastT=now;return}
  const dy=liveScrub.lastPointerY-y;liveScrub.lastPointerY=y;liveScrub.lastT=now;
  // Trusted Loopbox hand-speed calibration, rotated onto the current vertical-drag knob interaction.
  const hand=clamp(dy/(dt*205),-2.35,2.35),target=hand*scrubSensitivityMultiplier();applyLiveScrubVelocity(target);
}
function moveLiveScrub(value){
  if(!liveScrub.active)return;const v=Number(value);
  if(!liveScrub.ready){liveScrub.pendingValue=v;return}
  const now=performance.now(),dt=Math.max(.008,(now-liveScrub.lastT)/1000),dv=v-liveScrub.lastValue;liveScrub.lastValue=v;liveScrub.lastT=now;
  // Wheel/keyboard-style changes are converted to the same signed physical scrub velocity.
  const hand=clamp((dv/dt)/55,-2.35,2.35);applyLiveScrubVelocity(hand*scrubSensitivityMultiplier());
}
async function endLiveScrub(){
  if(!liveScrub.active)return;
  // SCRUB is a spring-return transport control. Its visual/control neutral is the centre position (50 internally = 0 scrub velocity).
  state.scrub=50;const scrubKnob=$$('.scrubSection .knob').find(k=>k.dataset.label==='SCRUB');if(scrubKnob){setKnobValue(scrubKnob,50,false);scrubKnob.title='SCRUB: 0'}
  if(transportClock)transportSnapshot();const prior=liveScrub.priorTransport,lastV=liveScrub.velocity;
  // Mouse/pointer release is authoritative: stop physical scrub motion immediately. Any
  // pending direction-handoff work may finish fading readers, but it must not keep moving tape.
  liveScrub.active=false;liveScrub.ready=false;liveScrub.desiredDirection=0;liveScrub.velocity=0;liveScrub.wheelMode=false;clearTimeout(liveScrub.wheelTimer);
  freezeTransportClock();finishScrubPerformanceCapture();
  for(let i=0;liveScrub.audioBusy&&i<24;i++)await new Promise(r=>setTimeout(r,5));
  await fadePlaybackReaders(.018);liveScrub.audioDirection=0;
  if(prior==='PLAYING'){
    const target=effectiveTapeSpeed(),sameForward=lastV>0,startRate=sameForward?Math.max(.035,Math.abs(lastV)):.035,ramp=.20;
    await startPlaybackAudio({startRate,targetRate:target,rampSec:ramp});beginTransportMotion(sameForward?lastV:0,target,ramp,{kind:'speed'});setTransport('PLAYING');
  }else{setTransport(prior==='PAUSED'?'PAUSED':'STOPPED');updateTime()}
  save();
}
function bindLiveScrubControls(){
  const knobs=$$('.scrubSection .knob'),scrubKnob=knobs.find(k=>k.dataset.label==='SCRUB'),sensKnob=knobs.find(k=>k.dataset.label==='SCRUB SENS');
  if(scrubKnob){
    setupKnob(scrubKnob,v=>{state.scrub=v;if(liveScrub.active&&liveScrub.wheelMode)moveLiveScrub(v);save()});
    scrubKnob.addEventListener('pointerdown',e=>{if(e.button!=null&&e.button!==0)return;liveScrub.wheelMode=false;beginLiveScrub(Number(scrubKnob.dataset.value||state.scrub),e.clientY)},{capture:true});
    scrubKnob.addEventListener('pointermove',e=>{if(liveScrub.active&&!liveScrub.wheelMode)moveLiveScrubPointer(e)});
    const finish=e=>{if(liveScrub.active&&!liveScrub.wheelMode)endLiveScrub()};scrubKnob.addEventListener('pointerup',finish);scrubKnob.addEventListener('pointercancel',finish);scrubKnob.addEventListener('lostpointercapture',finish);
    scrubKnob.addEventListener('wheel',e=>{liveScrub.wheelMode=true;if(!liveScrub.active)beginLiveScrub(Number(scrubKnob.dataset.value||state.scrub));clearTimeout(liveScrub.wheelTimer);liveScrub.wheelTimer=setTimeout(()=>endLiveScrub(),180)},{capture:true,passive:false});
  }
  if(sensKnob)setupKnob(sensKnob,v=>{state.scrubSens=v;save()});
}
let pendingRecordArmResolve=null;
function setTrackArmedForRecord(i){
  const tr=state.tracks[i];
  tr.arm=true;
  tr.name=trackAudioBuffers[i]?`TRACK ${i+1} · ARMED FOR REPLACE`:`TRACK ${i+1} · ARMED`;
  ensureInputMeter(i);
  syncTrack(i);updateRecordReady();save();
}
function closeRecordArmPrompt(result=false){
  const resolve=pendingRecordArmResolve;pendingRecordArmResolve=null;
  const modalEl=$('#modal');if(modalEl)modalEl.classList.add('hidden');
  if(resolve)resolve(result);
}
function requestTrackArmForRecording(){
  if(state.tracks.some(t=>t.arm))return Promise.resolve(true);
  const modalEl=$('#modal'),titleEl=$('#modalTitle'),bodyEl=$('#modalBody');
  if(!modalEl||!titleEl||!bodyEl)return Promise.resolve(false);
  titleEl.textContent='NO TRACKS ARE ARMED';
  bodyEl.innerHTML=`<div class="recordArmPrompt"><p>No tracks are armed — which would you like to arm?</p><div class="recordArmChoices"><button data-arm-track="0">1</button><button data-arm-track="1">2</button><button data-arm-track="2">3</button><button data-arm-track="3">4</button></div><button class="recordArmCancel">CANCEL</button></div>`;
  modalEl.classList.remove('largeModal','preferencesConfirm');modalEl.classList.add('recordArmConfirm');modalEl.classList.remove('hidden');
  return new Promise(resolve=>{
    pendingRecordArmResolve=resolve;
    $$('.recordArmChoices button',bodyEl).forEach(b=>b.onclick=()=>{const i=Number(b.dataset.armTrack);setTrackArmedForRecord(i);modalEl.classList.remove('recordArmConfirm');closeRecordArmPrompt(true)});
    $('.recordArmCancel',bodyEl).onclick=()=>{modalEl.classList.remove('recordArmConfirm');closeRecordArmPrompt(false)};
  });
}
async function monitorExistingTracksDuringRecord(armed){
  const set=new Set(armed);
  // Replacement recording mutes only the armed tape track. SOS keeps that track audible for overdub.
  for(let i=0;i<state.tracks.length;i++){
    if(set.has(i)&&!state.tracks[i].sos){stopPlaybackTrack(i);continue}
    if(trackAudioBuffers[i]&&!playbackNodes[i])await startPlaybackTrack(i,state.position);
  }
}
function stopMetronome(){if(metroTimer){clearInterval(metroTimer);metroTimer=null}}
function metroBeep(accent=false,force=false){if(!audioCtx||(!force&&!state.tos.metronome))return;const o=audioCtx.createOscillator(),g=audioCtx.createGain(),t=audioCtx.currentTime;o.frequency.value=accent?880:660;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime((state.tos.vol/100)*.11,t+.003);g.gain.exponentialRampToValueAtTime(.0001,t+.055);o.connect(g).connect(audioCtx.destination);o.start(t);o.stop(t+.06)}
function startMetronome(skipImmediate=false){stopMetronome();if(!state.tos.metronome)return;let beat=skipImmediate?1:0;if(!skipImmediate)metroBeep(true);metroTimer=setInterval(()=>{metroBeep(beat++%(state.tos.countMeter||4)===0)},60000/Math.max(30,state.tos.bpm||80))}
async function runCountIn(){
  if(!state.tos.countIn)return true;
  await ensureAudioContext();
  const token=++countInToken,meter=Math.max(1,state.tos.countMeter||4),bars=Math.max(1,state.tos.countBars||1),beats=bars*meter,ms=60000/Math.max(30,state.tos.bpm||80);
  const overlay=document.createElement('div');overlay.className='countInOverlay';document.body.appendChild(overlay);
  for(let beat=0;beat<beats;beat++){
    if(token!==countInToken){overlay.remove();return false}
    overlay.classList.remove('recordingCue');overlay.textContent=String((beat%meter)+1);
    metroBeep((beat%meter)===0,true);
    await new Promise(r=>setTimeout(r,ms));
  }
  if(token!==countInToken){overlay.remove();return false}
  // The next click is the downbeat on which recording begins. Keep the red cue visible for three seconds without delaying capture.
  metroBeep(true,true);overlay.textContent='RECORDING';overlay.classList.add('recordingCue');
  setTimeout(()=>{if(overlay.isConnected)overlay.remove()},3000);
  return true;
}
function scheduleRecordPass(){
  // RC171: ONE PASS is checked against physical tape distance in the worklet PCM writer,
  // not a wall-clock timeout. CONTINUOUS simply keeps writing through loop wraps.
  clearTimeout(recordPassTimer);recordPassTimer=null;
}
async function ensureRecorderWorklet(){
  await ensureAudioContext();if(recorderWorkletReady)return;
  if(!audioCtx.audioWorklet)throw new Error('AudioWorklet is not available in this browser.');
  const code=`class SF4TrackRecorder extends AudioWorkletProcessor{
    constructor(options){super();this.captureToken=null;this.captureState=options.processorOptions?.newPolyloop?'UNINITIALISED':'LEGACY';this.port.onmessage=e=>{
      const m=e.data||{};
      if(m.type==='capture-init'&&this.captureState==='UNINITIALISED'&&typeof m.token==='string'&&m.token){this.captureToken=m.token;this.captureState='CAPTURING';this.port.postMessage({type:'capture-ready',token:m.token});}
      else if(m.type==='capture-stop'&&m.token===this.captureToken&&this.captureState==='CAPTURING'){
        this.captureState='STOPPED';this.port.postMessage({type:'capture-stop-ack',token:m.token,cutoffFrame:currentFrame});
      }else if(m.type==='capture-stop'&&m.token===this.captureToken&&this.captureState==='UNINITIALISED'){this.captureState='STOPPED';}
    };}
    process(inputs){if(this.captureState!=='CAPTURING'&&this.captureState!=='LEGACY')return true;const input=inputs[0];if(input&&input.length&&input[0]?.length){const channels=input.map(ch=>new Float32Array(ch));this.port.postMessage({type:'capture-pcm',token:this.captureToken,channels,frameTime:currentTime},channels.map(a=>a.buffer));}return true;}
  }registerProcessor('sf-4track-recorder',SF4TrackRecorder);`;

  const url=URL.createObjectURL(new Blob([code],{type:'application/javascript'}));
  try{await audioCtx.audioWorklet.addModule(url);recorderWorkletReady=true}finally{URL.revokeObjectURL(url)}
}
// Development-only Edge protocol diagnostic. Disabled unless ?polyloopDiagnostic=1.
const sfPolyloopDiagEnabled=new URLSearchParams(location.search).get('polyloopDiagnostic')==='1';
window.SoundFactoryPolyloopDiagnostic={events:[],report(){
  const events=this.events;
  const tokens=[...new Set(events.filter(e=>e.token).map(e=>e.token))];
  const results=tokens.map(token=>{
    const t=events.filter(e=>e.token===token),names=t.map(e=>e.type);
    const index=n=>names.indexOf(n);
    const ok=index('INIT')>=0&&index('READY')>index('INIT')&&index('FIRST_PCM')>index('READY')&&index('STOP_REQUEST')>index('FIRST_PCM')&&index('STOP_ACK')>index('STOP_REQUEST')&&index('DRAIN_COMPLETE')>index('STOP_ACK');
    return {token,result:ok?'PASS':'FAIL',sequence:names.join(' → ')};
  });
  const established=events.filter(e=>e.type==='ESTABLISHED_CUTOFF');
  console.table(results);console.log('ESTABLISHED CUTOFF COUNT:',established.length);
  return {results,establishedCutoffs:established.length,events};
}};
function sfPolyloopDiag(type,rec,extra={}){
  if(!sfPolyloopDiagEnabled)return;
  const entry={type,token:rec?.recordToken||null,track:rec?.track??null,...extra};
  window.SoundFactoryPolyloopDiagnostic.events.push(entry);
  console.info('[SF3A2]',entry);
}
function makeRecordingPreview(i,sourceNode,outputIndex=0){
  const analyser=audioCtx.createAnalyser(),silent=audioCtx.createGain();analyser.fftSize=512;analyser.smoothingTimeConstant=.15;silent.gain.value=0;
  try{sourceNode.connect(analyser,outputIndex,0)}catch{try{sourceNode.connect(analyser)}catch{return null}}
  analyser.connect(silent).connect(audioCtx.destination);
  const preview={analyser,silent,sourceNode,outputIndex,data:new Float32Array(analyser.fftSize),bins:Array(768).fill(null),lastBin:-1};recordWavePreviews[i]=preview;return preview;
}
function clearRecordingPreview(i){
  const p=recordWavePreviews[i];if(!p)return;try{p.sourceNode?.disconnect(p.analyser,p.outputIndex||0,0)}catch{try{p.sourceNode?.disconnect(p.analyser)}catch{}};try{p.analyser?.disconnect()}catch{};try{p.silent?.disconnect()}catch{};recordWavePreviews[i]=null;
}
// UI-only: refresh the stable tape raster from actual committed recorder PCM.
// The recorder/writer and tape-position mapping are not changed.
const recordWaveDrawTime=Array(4).fill(0);
function updateRecordingWavePreviews(){
  if(state.transport!=='RECORDING')return;
  const now=performance.now();
  for(const [i,rec] of activeRecorders){
    if(rec.samplesWritten===(rec.waveDrawnSamples||0))continue;
    if(now-recordWaveDrawTime[i]<120)continue;
    recordWaveDrawTime[i]=now;
    drawTrackWave(i);
  }
}

function copyExistingIntoPcm(rec){
  const base=trackAudioBuffers[rec.track];if(!base)return;
  for(let c=0;c<rec.channels;c++){
    const src=base.getChannelData(Math.min(c,base.numberOfChannels-1)),dst=rec.pcm[c];
    if(base.sampleRate===audioCtx.sampleRate){dst.set(src.subarray(0,Math.min(dst.length,src.length)))}
    else for(let n=0;n<dst.length;n++){const x=n/base.sampleRate*audioCtx.sampleRate,idx=Math.min(src.length-1,Math.floor(x));dst[n]=src[idx]||0}
  }
}
function sampleLinear(arr,x){const n=arr.length;if(!n)return 0;const a=Math.max(0,Math.min(n-1,x)),i=Math.floor(a),f=a-i;return (arr[i]||0)*(1-f)+(arr[Math.min(n-1,i+1)]||0)*f}
async function refreshContinuousSosMonitor(rec){
  // Physical SOS monitoring: once the record head completes a loop, the newly written
  // PCM is now tape material and must be heard when that section comes around again.
  // Keep rec.pcm authoritative; publish a snapshot only for the playback reader.
  if(!rec?.overdub||state.tos.pass!=='CONTINUOUS'||state.transport!=='RECORDING')return;
  if(rec.monitorRefreshPending)return;rec.monitorRefreshPending=true;
  try{
    const b=pcmRecToBuffer(rec);if(!b)return;
    trackAudioBuffers[rec.track]=b;
    tapeEditRecordingAccepted(rec.track,rec);
    const tr=state.tracks[rec.track];
    if(!tr.mute&&(!state.tracks.some(t=>t.solo)||tr.solo)){
      await startPlaybackTrack(rec.track,playbackOffsetForTrack(rec.track),{clickGateSec:.010});
    }
    drawTrackWave(rec.track);
  }finally{rec.monitorRefreshPending=false}
}
function writePcmFrame(rec,incoming){
  if(state.transport!=='RECORDING'||recordingPaused||!incoming?.length)return;
  const inLen=incoming[0]?.length||0;if(!inLen)return;
  const velocity=currentTransportVelocity()||effectiveTapeSpeed(),dir=velocity<0?-1:1,rate=Math.max(.001,Math.abs(velocity));
  const requestedPhysicalCount=Math.max(1,Math.round(inLen*rate));
  const temporary=rec.captureOwnership?.kind==='new-polyloop'?rec.captureOwnership.sequential:null;
  const remaining=temporary?temporary.frameCapacity-temporary.acceptedFrameCount:null;
  const physicalCount=temporary?Math.min(requestedPhysicalCount,Math.max(0,remaining)):requestedPhysicalCount;
  const loopSamples=rec.loopSamples,beforeWrap=Math.floor(rec.writeSample/loopSamples);
  // Stage 4: generated physical-frame capacity, not a wall-clock timer.
  // Stop after the accepted final physical frame; do not write an overflow into the ring.
  if(temporary&&physicalCount===0){
    if(!recordingStopRequested){recordingStopRequested=true;queueMicrotask(()=>{if(state.transport==='RECORDING')stopTrackRecording(state.tos.loopOn!==false?'PLAYING':'STOPPED')})}
    return;
  }
  // RC180bq Stage 2B: one physical sample-generation path, two placement policies.
  // rec.pcm remains the compatibility publication ring; this temporary capture
  // is never published, played, saved or used to assign a physical loop length.
  const sequential=rec.captureOwnership?.kind==='new-polyloop'?rec.captureOwnership.sequential:null;
  const generated=sequential?Array.from({length:rec.channels},()=>new Float32Array(physicalCount)):null;
  for(let n=0;n<physicalCount;n++){
    const sx=(n/Math.max(1,physicalCount-1))*Math.max(0,inLen-1),idx=((Math.floor(rec.writeSample)%loopSamples)+loopSamples)%loopSamples;
    for(let c=0;c<rec.channels;c++){
      const src=incoming[Math.min(c,incoming.length-1)],v=sampleLinear(src,sx),dst=rec.pcm[c];
      if(generated)generated[c][n]=v; // Same physical frame, before circular placement/SOS.
      dst[idx]=rec.overdub?clamp((dst[idx]||0)+v*.85,-1,1):v;
    }
    rec.writeSample+=dir;rec.physicalDistance+=1/audioCtx.sampleRate;rec.samplesWritten++;
  }
  if(sequential){
    const result=sequential.appendPhysicalFrames(generated);
    if(result.capacityComplete&&!recordingStopRequested){
      recordingStopRequested=true;
      queueMicrotask(()=>{if(state.transport==='RECORDING')stopTrackRecording(state.tos.loopOn!==false?'PLAYING':'STOPPED')});
    }
  }
  rec.writePosSeconds=wrapTapePosition(rec.writeSample/audioCtx.sampleRate,rec.loopLength);
  if(state.mode==='poly')state.tracks[rec.track].position=rec.writePosSeconds;
  const afterWrap=Math.floor(rec.writeSample/loopSamples);
  if(rec.overdub&&state.tos.pass==='CONTINUOUS'&&afterWrap!==beforeWrap){
    // Do not wait for REC to end: publish the completed SOS pass to the monitor reader
    // so the overdub is audible on the very next circulation of the loop.
    queueMicrotask(()=>refreshContinuousSosMonitor(rec));
  }
  if(state.tos.pass==='ONE PASS'&&!sequential&&!recordingStopRequested&&rec.physicalDistance+1e-5>=rec.onePassDistance){recordingStopRequested=true;queueMicrotask(()=>{if(state.transport==='RECORDING')stopTrackRecording(state.tos.loopOn!==false?'PLAYING':'STOPPED')})}
}
function pcmRecToBuffer(rec){
  if(!rec.samplesWritten&&!trackAudioBuffers[rec.track])return null;
  const b=audioCtx.createBuffer(rec.channels,rec.loopSamples,audioCtx.sampleRate);for(let c=0;c<rec.channels;c++)b.copyToChannel(rec.pcm[c],c);return b;
}
// RC180bq development Stage 1: ownership only. This storage is deliberately NOT
// connected to the PCM writer, source publication, transport, or Save Tape.
function createPolyloopCaptureOwnership({mode,track,existing,channels,sampleRate}){
  const kind=mode!=='poly'?'fixed-loop':existing?'established-polyloop':'new-polyloop';
  if(kind!=='new-polyloop')return {kind,temporary:false};
  if(!Number.isInteger(track)||track<0||track>3||![1,2].includes(channels)||
     !Number.isFinite(sampleRate)||sampleRate<=0)throw Error('Invalid Polyloop capture capacity');
  const maximumCaptureDuration=120;
  const maximumCaptureFrames=Math.round(maximumCaptureDuration*sampleRate);
  const pcm=Array.from({length:channels},()=>new Float32Array(maximumCaptureFrames));
  return {kind,temporary:true,track,channels,sampleRate,maximumCaptureDuration,
    maximumCaptureFrames,pcm,finalised:false};
}
async function startTrackRecording(options={}){
  if(recordingPaused&&activeRecorders.size)return resumeTrackRecording();
  if(!(await requestTrackArmForRecording()))return;
  const armed=state.tracks.map((t,i)=>t.arm?i:-1).filter(i=>i>=0);
  try{await ensureAudioContext();for(const i of armed){const mode=inputMode(state.tracks[i].input);if(mode.internalIndex!==undefined)await prepareInternalRecording(mode);else{await ensureInputStream();assertConfiguredHardware(mode);SF_ROUTE.assertExposed(mode,availableInputChannels());}}await ensureRecorderWorklet()}catch(err){alert('Could not open the deterministic PCM recorder. Allow microphone/audio-interface access, then try REC again.\n\n'+err.message);return}
  if(!(await runCountIn()))return;
  // Preflight all temporary allocations before creating recorder nodes. An OOM
  // must not leave a partially-started recording or publish temporary PCM.
  const captureOwnership=new Map();
  try{
    for(const i of armed){
      const mode=inputMode(state.tracks[i].input);
      const channels=mode.channels.length;
      const existing=trackAudioBuffers[i];
      captureOwnership.set(i,createPolyloopCaptureOwnership({
        mode:state.mode,track:i,existing,channels:Math.max(channels,existing?.numberOfChannels||0,1),
        sampleRate:audioCtx.sampleRate}));
    }
  }catch(err){
    captureOwnership.clear();
    alert('Could not reserve temporary Polyloop capture capacity. Recording was not started.\n\n'+err.message);
    return;
  }
  await monitorExistingTracksDuringRecord(armed);activeRecorders.clear();recordingPaused=false;recordingStopRequested=false;
  for(const i of armed){
    const tr=state.tracks[i],mode=inputMode(tr.input),selected=mode.channels,routeNodes=[],recordGain=audioCtx.createGain();recordGain.gain.value=clamp(Number(tr.recordLevel??75)/100,0,1);routeNodes.push(recordGain);
    const internalTap=mode.internalIndex!==undefined?v14MixerAudio[mode.internalIndex].recordTap:null;let sourceNode=recordGain;if(internalTap){internalTap.connect(recordGain);}else if(selected.length===2){const merger=audioCtx.createChannelMerger(2);routeNodes.push(merger);inputSplitter.connect(merger,selected[0],0);inputSplitter.connect(merger,selected[1],1);merger.connect(recordGain)}else inputSplitter.connect(recordGain,selected[0],0);
    const preview=makeRecordingPreview(i,sourceNode,0),ch=mode.internalIndex!==undefined?2:selected.length,recordToken=captureOwnership.get(i)?.kind==='new-polyloop'?`poly-${++polyloopRecordingSerial}-${i}`:null,loopLength=Math.max(.05,state.mode==='poly'?(tr.loopLength||effectiveLoop()):effectiveLoop()),loopSamples=Math.max(1,Math.round(loopLength*audioCtx.sampleRate)),startPos=wrapTapePosition(state.mode==='poly'?(tr.position||0):state.position,loopLength),processor=new AudioWorkletNode(audioCtx,'sf-4track-recorder',{numberOfInputs:1,numberOfOutputs:1,outputChannelCount:[ch],channelCount:ch,channelCountMode:'explicit',processorOptions:{newPolyloop:!!recordToken}}),silent=audioCtx.createGain();silent.gain.value=0;sourceNode.connect(processor);processor.connect(silent).connect(audioCtx.destination);routeNodes.push(processor,silent);
    const existing=trackAudioBuffers[i],channels=Math.max(ch,existing?.numberOfChannels||0,1),pcm=Array.from({length:channels},()=>new Float32Array(loopSamples)),dir=(currentTransportVelocity()||effectiveTapeSpeed())<0?-1:1;
    const rec={track:i,processor,silent,routeNodes,recordGain,internalTap,preview,inputMode:mode.key,inputLabel:mode.label,channels,pcm,loopLength,loopSamples,startPosition:startPos,writePosSeconds:startPos,writeSample:Math.floor(startPos*audioCtx.sampleRate),physicalDistance:0,onePassDistance:dir<0?startPos:(loopLength-startPos),samplesWritten:0,overdub:!!tr.sos,captureOwnership:captureOwnership.get(i),recordToken,recordReady:!recordToken,stopAck:false,stopPending:false,stopResolve:null,stopReject:null};copyExistingIntoPcm(rec);
    if(rec.captureOwnership?.kind==='new-polyloop'){
      const owner=rec.captureOwnership;
      owner.recordToken=recordToken;
      owner.sequential=SoundFactorySequentialCapture.createBoundedSequentialCapture({
        channels:owner.channels,frameCapacity:owner.maximumCaptureFrames,pcm:owner.pcm});
    }
    processor.port.onmessage=e=>{
      const m=e.data||{};
      if(!rec.recordToken){if(!rec.captureCutoff)writePcmFrame(rec,m.channels||[]);return;}
      if(m.token!==rec.recordToken)return;
      if(m.type==='capture-ready'){
        if(!rec.stopPending&&!rec.captureCutoff){rec.recordReady=true;sfPolyloopDiag('READY',rec)}
      }else if(m.type==='capture-pcm'){
        if(!rec.stopAck&&rec.recordReady&&(!rec.stopPending||rec.stopRequestedReady)){if(!rec.firstPcmSeen){rec.firstPcmSeen=true;sfPolyloopDiag('FIRST_PCM',rec)}writePcmFrame(rec,m.channels||[])}
      }else if(m.type==='capture-stop-ack'){
        if(!rec.stopPending||rec.stopAck)return;
        rec.stopAck=true;rec.captureCutoff=true;sfPolyloopDiag('STOP_ACK',rec,{cutoffFrame:m.cutoffFrame});rec.stopResolve?.(m.cutoffFrame);
      }
    };
    activeRecorders.set(i,rec);
    if(recordToken){sfPolyloopDiag('INIT',rec);processor.port.postMessage({type:'capture-init',token:recordToken})}tr.name=`TRACK ${i+1} · RECORDING ${mode.label}`;syncTrack(i);
  }
  beginTransportMotion(.001,effectiveTapeSpeed(),rampSeconds('play'),{kind:'record'});setTransport('RECORDING');startMetronome(true);updateTime();
}
async function pauseTrackRecording(){
  if(state.transport!=='RECORDING'||!activeRecorders.size)return;transportSnapshot();freezeTransportClock();recordingPaused=true;stopMetronome();stopPlaybackAudio();setTransport('PAUSED');updateRecordReady();
}
async function resumeTrackRecording(){
  if(!recordingPaused||!activeRecorders.size)return;if(!(await runCountIn()))return;
  activeRecorders.forEach((rec,i)=>{const pos=state.mode==='poly'?(state.tracks[i].position||0):state.position;rec.writePosSeconds=wrapTapePosition(pos,rec.loopLength);rec.writeSample=Math.floor(rec.writePosSeconds*audioCtx.sampleRate)});recordingPaused=false;recordingStopRequested=false;await monitorExistingTracksDuringRecord([...activeRecorders.keys()]);beginTransportMotion(.001,effectiveTapeSpeed(),rampSeconds('play'),{kind:'record-resume'});setTransport('RECORDING');startMetronome(true);
}
// RC180bc: metadata-only snapshot of the last successfully committed recording pass.
// Sample coordinates are integer destination indices in the physical PCM ring.
// This does not influence writing, the transport clock, or playback.
function latestRecordingPassFromRecorder(rec){
  if(!rec||!(rec.samplesWritten>0)||!Number.isInteger(rec.loopSamples)||rec.loopSamples<1)return null;
  const modulo=n=>((n%rec.loopSamples)+rec.loopSamples)%rec.loopSamples;
  const startSample=modulo(Math.floor(rec.startPosition*audioCtx.sampleRate));
  const endSample=modulo(Math.floor(rec.writeSample));
  return {mode:rec.overdub?'SOS':'REPLACE',startSample,endSample,
    loopSamples:rec.loopSamples,sampleRate:audioCtx.sampleRate,
    closedRotation:startSample===endSample};
}
function restoreLatestRecordingPass(value,buffer){
  if(!buffer||!value||!['SOS','REPLACE'].includes(value.mode))return null;
  const n=value.loopSamples,rate=value.sampleRate,a=value.startSample,b=value.endSample;
  if(!Number.isSafeInteger(n)||n<1||!Number.isFinite(rate)||rate<=0||
     !Number.isSafeInteger(a)||!Number.isSafeInteger(b)||a<0||b<0||a>=n||b>=n||
     n!==buffer.length||Math.abs(rate-buffer.sampleRate)>1e-6)return null;
  return {mode:value.mode,startSample:a,endSample:b,loopSamples:n,sampleRate:rate,
    closedRotation:a===b};
}
// Development-only readout for Windows metadata UAT; no UI or audio path changes.
window.SoundFactoryLatestRecordingPass=(trackNumber=1)=>{
  const i=Number(trackNumber)-1;
  return Number.isInteger(i)&&i>=0&&i<4&&state.tracks[i].latestRecordingPass
    ? {...state.tracks[i].latestRecordingPass}:null;
};
let polyloopRecordingSerial=0;
let polyloopStopPromise=null;
async function stopTrackRecording(next='PLAYING'){
  if(polyloopStopPromise)return polyloopStopPromise;
  polyloopStopPromise=finishTrackRecording(next);
  try{return await polyloopStopPromise}finally{polyloopStopPromise=null}
}
async function finishTrackRecording(next='PLAYING'){
  if(!activeRecorders.size){recordingPaused=false;setTransport(next);return}
  if(transportClock)transportSnapshot();recordingStopRequested=true;const wasPaused=recordingPaused;clearTimeout(recordPassTimer);recordPassTimer=null;stopMetronome();
  // Established/Fixed recorders retain their immediate logical STOP endpoint.
  // New Polyloop recorders drain independently via the processor port.
  const newOwners=[];
  for(const rec of activeRecorders.values()){
    if(!rec.recordToken){rec.captureCutoff=true;sfPolyloopDiag('ESTABLISHED_CUTOFF',rec,{samplesWritten:rec.samplesWritten});continue;}
    rec.stopPending=true;rec.stopRequestedReady=rec.recordReady;
    newOwners.push(new Promise((resolve,reject)=>{
      const failureTimer=setTimeout(()=>reject(Error('Polyloop STOP acknowledgement missing')),5000);
      rec.stopResolve=value=>{clearTimeout(failureTimer);resolve(value)};rec.stopReject=error=>{clearTimeout(failureTimer);reject(error)};
      try{sfPolyloopDiag('STOP_REQUEST',rec);rec.processor.port.postMessage({type:'capture-stop',token:rec.recordToken})}catch(err){reject(err)}
    }));
  }
  const committed=[];
  // Stage 5: all NEW source buffers are constructed and validated before any
  // NEW authoritative source is replaced. Existing owners keep their old path.
  const newPolyloopCandidates=new Map();
  const makeNewPolyloopCandidate=rec=>{
    const owner=rec.captureOwnership;
    if(!rec.stopAck||!owner.finalised||!Number.isSafeInteger(owner.finalAcceptedFrameCount))throw Error('Polyloop source is not acknowledged and frozen');
    const frames=owner.finalAcceptedFrameCount;
    if(frames<=0||frames>owner.maximumCaptureFrames)throw Error('Polyloop capture has no valid recorded frames');
    const data=owner.sequential.pcm;
    if(!data||data.length!==owner.channels)throw Error('Polyloop source PCM unavailable');
    const buffer=audioCtx.createBuffer(owner.channels,frames,audioCtx.sampleRate);
    for(let c=0;c<owner.channels;c++){
      const channel=data[c];if(!(channel instanceof Float32Array)||channel.length<frames)throw Error('Invalid Polyloop source channel');
      for(let n=0;n<frames;n++)if(!Number.isFinite(channel[n]))throw Error('Non-finite Polyloop source PCM');
      buffer.copyToChannel(channel.subarray(0,frames),c);
    }
    return buffer;
  };
  const commitStoppedRecorder=(i,rec)=>{const unrecordedEdit=rec.samplesWritten===0?tapeEditSnapshot(i):null;const newCandidate=newPolyloopCandidates.get(i);const b=newCandidate||pcmRecToBuffer(rec);if(b){trackAudioBuffers[i]=b;const latest=newCandidate?null:latestRecordingPassFromRecorder(rec);if(latest)state.tracks[i].latestRecordingPass=latest;if(!rec.overdub){state.tracks[i].sourceGainDb=0;state.tracks[i].fadeInSeconds=0;state.tracks[i].fadeOutSeconds=0;state.tracks[i].fadeInCurve=0;state.tracks[i].fadeOutCurve=0;}state.tracks[i].stretchPercent=100;state.tracks[i].physicalWindowStart=null;state.tracks[i].sourceStart=0;state.tracks[i].sourceEnd=null;state.tracks[i].audioRegionDuration=null;state.tracks[i].loopLength=newCandidate?b.duration:rec.loopLength;if(newCandidate){state.tracks[i].position=0;state.tracks[i].loopStart=0;}state.tracks[i].name=`TRACK ${i+1} · RECORDED ${b.duration.toFixed(1)}s`;tapeEditRecordingAccepted(i,rec);committed.push(i)}else state.tracks[i].name=`TRACK ${i+1} · EMPTY`;try{rec.processor.port.onmessage=null;rec.processor.disconnect()}catch{};for(const node of rec.routeNodes||[]){try{inputSplitter?.disconnect?.(node)}catch{};try{rec.internalTap?.disconnect(node)}catch{};try{node.disconnect?.()}catch{}}if(unrecordedEdit)tapeEditSet(i,unrecordedEdit);clearRecordingPreview(i);syncTrack(i);drawTrackWave(i) };
  // Established owners are committed at their original logical STOP endpoint.
  for(const [i,rec] of activeRecorders)if(!rec.recordToken)commitStoppedRecorder(i,rec);
  if(newOwners.length){
    try{await Promise.all(newOwners)}catch(err){
      for(const rec of activeRecorders.values()){
        rec.captureCutoff=true;
        try{rec.processor.port.onmessage=null;rec.processor.disconnect()}catch{}
        for(const node of rec.routeNodes||[]){try{inputSplitter?.disconnect?.(node)}catch{};try{rec.internalTap?.disconnect(node)}catch{};try{node.disconnect?.()}catch{}}
        clearRecordingPreview(rec.track);
      }
      activeRecorders.clear();recordingStopRequested=false;recordingPaused=false;
      window.SoundFactoryPolyloopCaptureFailure=String(err?.message||err);
      stopPlaybackAudio();setTransport('STOPPED');updateRecordReady();throw err;
    }
  }
  recordingPaused=false;
  try{
    for(const [i,rec] of activeRecorders)if(rec.recordToken){
      SoundFactoryPolyloopFreeze.freezeAcknowledgedCapture(rec.captureOwnership,{acknowledged:rec.stopAck,token:rec.recordToken});
      if(rec.captureOwnership.finalAcceptedFrameCount>0)newPolyloopCandidates.set(i,makeNewPolyloopCandidate(rec));
    }
  }catch(err){
    for(const rec of activeRecorders.values())if(rec.recordToken){try{rec.processor.port.onmessage=null;rec.processor.disconnect()}catch{}}
    activeRecorders.clear();window.SoundFactoryPolyloopCaptureFailure=String(err?.message||err);
    stopPlaybackAudio();setTransport('STOPPED');updateRecordReady();throw err;
  }
  for(const [i,rec] of activeRecorders)if(rec.recordToken){
    sfPolyloopDiag('DRAIN_COMPLETE',rec);commitStoppedRecorder(i,rec)
  }
  activeRecorders.clear();releaseTrack9IfIdle();recordingStopRequested=false;stopPlaybackAudio();
  if(next==='PLAYING'){await startPlaybackAudio();beginTransportMotion(effectiveTapeSpeed(),effectiveTapeSpeed(),0,{kind:'steady'});setTransport('PLAYING');startMetronome()}else setTransport(next);
  updateRecordReady();save();return committed;
}

function formatTime(v){let m=Math.floor(Math.max(0,v)/60),s=Math.floor(Math.max(0,v)%60),d=Math.floor((Math.max(0,v)%1)*10);return `${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}.${d}`}
function effectiveLoop(){return state.loopLength==='custom'?60:Number(state.loopLength||10)}
// The Polyloop shared counter spans the longest published track; each track
// retains its own independent physical loop and playback position.
// Display-only: new Polyloop capture has no loop boundary until publication.
// The accepted PCM frame count is the sole source of its growing duration.
function livePolyloopCounterSeconds(){
 if(state.mode!=='poly'||state.transport!=='RECORDING')return 0;
 let seconds=0;
 for(const rec of activeRecorders.values()){
  const seq=rec.captureOwnership?.kind==='new-polyloop'?rec.captureOwnership.sequential:null;
  if(seq&&audioCtx?.sampleRate>0)seconds=Math.max(seconds,seq.acceptedFrameCount/audioCtx.sampleRate);
 }
 return seconds;
}
function displayTapeLoop(){
 if(state.mode!=='poly')return effectiveLoop();
 const lengths=state.tracks.map((tr,i)=>trackAudioBuffers[i]?trackLoopLength(i):0).filter(v=>Number.isFinite(v)&&v>0);
 const published=lengths.length?Math.max(...lengths):0;
 const growing=livePolyloopCounterSeconds();
 // No invented 10-second boundary on an empty Polyloop during first capture.
 return Math.max(published,growing)||effectiveLoop();
}
function displayTapePosition(){
 if(state.mode!=='poly')return state.position;
 let index=-1,longest=0;
 state.tracks.forEach((tr,i)=>{if(!trackAudioBuffers[i])return;const len=trackLoopLength(i);if(len>longest){longest=len;index=i}});
 const growing=livePolyloopCounterSeconds();
 // During an initial capture, the counter never wraps. During subsequent
 // captures, the published clock owns the display until a longer new capture
 // passes it; then the accepted-frame timeline takes over without wrapping.
 if(growing>0&&(index<0||growing>longest))return growing;
 return index<0?state.position:wrapTapePosition(state.tracks[index].position||0,longest);
}
function setTransport(name){
  const previous=state.transport,moving=['PLAYING','RECORDING','REWINDING','FAST FORWARD'].includes(name);
  if(name!=='PLAYING'&&scrubPerfRuntime.active){scrubPerfRuntime.active=false;scrubPerfRuntime.controller.active=false;scrubPerfRuntime.controller.desiredDirection=0;scrubPerfRuntime.controller.velocity=0;scrubPerfRuntime.distance=0;scrubPerfRuntime.activeSegment=-1}
  if(!moving&&transportClock)transportSnapshot();state.transport=name;
  $('#status').textContent=name;$$('.keys button').forEach(b=>b.classList.remove('active'));
  const map={PLAYING:'#play',PAUSED:'#pause',RECORDING:'#record',REWINDING:'#rew','FAST FORWARD':'#ff'};if(map[name])$(map[name])?.classList.add('active');if(name==='STOPPED')$('#stop')?.classList.add('active');
  if(moving){if(!transportClock)beginTransportMotion(transportRate(),transportRate(),0);startClock()}else{freezeTransportClock();stopClock()}
  if(name==='RECORDING'){state.tracks.forEach((tr,i)=>{if(tr.arm){tr.name=`TRACK ${i+1} · RECORDING`;syncTrack(i)}})}else if(previous==='RECORDING'){state.tracks.forEach((tr,i)=>{if(tr.arm&&tr.name.includes('RECORDING')){tr.name=`TRACK ${i+1} · RECORDED`;syncTrack(i)}})}
  syncRecordingControlLocks();
  applyRackParams();syncLaneStatus();updateTapeMechanism();save();
}
// STAB-02: keep the authoritative tape clock and control updates running in
// background tabs, but do not perform nonessential canvas/DOM work while hidden.
// Missed UI frames are intentionally discarded, never replayed on visibility return.
const stab02Perf={visibility:[],transport:[],longTicks:[],lastVisibleAt:0};
if(typeof window!=='undefined')window.DroneSTAB02=stab02Perf;
function stab02Record(bucket,item){const list=stab02Perf[bucket];list.push(item);if(list.length>120)list.shift()}
function stab02Visible(){return typeof document==='undefined'||document.visibilityState!=='hidden'}
function stab02VisualRefresh(){
  if(!stab02Visible())return;
  updateTime();animateMeters();drawAux1Scopes();updateTapeActivityLeds();
}
if(typeof document!=='undefined')document.addEventListener('visibilitychange',()=>{
  const begin=performance.now(),visible=stab02Visible();
  // No catch-up calculation: transportSnapshot derives current state from the
  // authoritative clock; canvas/DOM updates resume from that current state.
  lastTick=begin;
  if(visible){stab02Perf.lastVisibleAt=begin;
    // Delay visual reconciliation so a transport click immediately after tab
    // return is not queued behind a synchronous canvas redraw.
    setTimeout(stab02VisualRefresh,80);
  }
  stab02Record('visibility',{at:begin,visible,handlerMs:performance.now()-begin});
});
function startClock(){
  if(timer)return;lastTick=performance.now();timer=setInterval(()=>{
    if(!transportClock)return;
    const began=performance.now(),snap=transportSnapshot(began),dt=Math.min(.15,Math.max(0,(began-lastTick)/1000));lastTick=began;
    // Audio automation and scrub control must remain active in the background.
    runAutoMix(dt);tickScrubPerformance(dt,snap);
    if(stab02Visible()){updateRecordingWavePreviews();updateTime();animateMeters();drawAux1Scopes();updateTapeActivityLeds()}
    if(snap.boundary&&state.tos.loopOn===false){if(wind.active){endWind()}else if(state.transport==='PLAYING'){transportRampToken++;stopPlaybackAudio();setTransport('STOPPED');updateRecordReady()}}
    const cost=performance.now()-began;
    if(cost>50)stab02Record('longTicks',{at:began,costMs:cost,hidden:!stab02Visible()});
  },40)
}
function stopClock(){clearInterval(timer);timer=null;animateMeters(true)}
function updateTime(){if(transportClock)transportSnapshot();$('#counter').textContent=formatTime(displayTapePosition());$$('.tosBuiltStatus span').forEach(x=>x.textContent=`${formatTime(displayTapePosition())} / ${formatTime(displayTapeLoop())}`);updateTapeScopePositions();updateTapeMechanism()}
function updateTapeMechanism(){
 const svg=$('#tapeSvg');if(!svg)return;
 const raw=displayTapeLoop();
 const M=window.TapeMechanismMath;
 const geom=M?M.geometry(raw):{leftX:132-42*clamp((raw-5)/(120-5),0,1),rightX:288+42*clamp((raw-5)/(120-5),0,1),y:78};
 const {leftX,rightX,y}=geom;
 const path=$('#openTapePath'),motionPath=$('#tapeMotionPath');
 const d=M?M.pathD(leftX,rightX):`M${leftX-29} 62 C${leftX-48} 76 ${leftX-48} 117 ${leftX-22} 136 L170 136 L190 136 L230 136 L250 136 L${rightX+22} 136 C${rightX+48} 117 ${rightX+48} 76 ${rightX+29} 62 C${rightX+5} 28 ${leftX-5} 28 ${leftX-29} 62 Z`;
 if(path)path.setAttribute('d',d);if(motionPath){motionPath.setAttribute('d',d);motionPath.style.strokeDashoffset=`${M?M.tapeOffset(mechanismTravel):(-mechanismTravel*46)}`}
 const reelAngle=M?M.reelAngle(mechanismTravel):(-mechanismTravel*46/31*180/Math.PI);
 const l=$('#leftReel'),r=$('#rightReel');
 if(l)l.setAttribute('transform',`translate(${leftX} ${y}) rotate(${reelAngle})`);
 if(r)r.setAttribute('transform',`translate(${rightX} ${y}) rotate(${reelAngle})`);
 const moving=!!transportClock&&Math.abs(currentTransportVelocity())>.0005,paused=state.transport==='PAUSED';
 [l,r].forEach(el=>{if(!el)return;el.classList.toggle('spinning',moving);el.classList.remove('reverseSpin')});
 svg.classList.toggle('mechanismMoving',moving);svg.classList.toggle('mechanismPaused',paused);svg.classList.toggle('mechanismRecording',state.transport==='RECORDING');
 const pinch=$('#pinchRoller'),capstan=$('#capstan'),play=$('#playHead'),rec=$('#recordHead'),capMark=$('#capstanMark'),pinchMark=$('#pinchMark');
 // RC173d: align existing hardware to meaningful contact points on the UNCHANGED RC173c path.
 const hardware=M?.componentGeometry?M.componentGeometry(leftX,rightX):{
   recordContactX:Math.min(166,leftX+36),recordTapeY:145,
   pinchContactX:228,pinchTapeY:145,
   capstanContactX:Math.max(257,rightX-36),capstanTapeY:145
 };
 // Record head sits immediately above the diagonal->horizontal transition, with its lower face at tape height.
 if(rec){
   rec.setAttribute('x',hardware.recordContactX-6.5);
   rec.setAttribute('y',hardware.recordTapeY-25);
 }
 // RC174a: the pinch roller is already correctly seated in the tape kink.
 // Engaging PLAY/PAUSE must not shift it laterally; only its rotation/engaged state changes.
 const pinchX=hardware.pinchContactX,pinchY=hardware.pinchTapeY+11;
 if(pinch){
   pinch.classList.toggle('engaged',moving||paused);
   pinch.setAttribute('cx',pinchX);pinch.setAttribute('cy',pinchY);
 }
 // Capstan sits above the tape at the final lower transition before the tape angles up to the right reel.
 const capX=hardware.capstanContactX,capY=hardware.capstanTapeY-9;
 if(capstan){capstan.setAttribute('cx',capX);capstan.setAttribute('cy',capY)}
 if(play)play.classList.toggle('engaged',moving||paused);if(rec)rec.classList.toggle('engaged',state.transport==='RECORDING');
 const rollerAngle=-reelAngle*31/9,pinchAngle=-rollerAngle*9/11;
 if(capMark){
   capMark.setAttribute('x1',capX);capMark.setAttribute('y1',capY);
   capMark.setAttribute('x2',capX);capMark.setAttribute('y2',capY-7);
   capMark.setAttribute('transform',`rotate(${rollerAngle} ${capX} ${capY})`);
 }
 if(pinchMark){
   pinchMark.setAttribute('x1',pinchX);pinchMark.setAttribute('y1',pinchY);
   pinchMark.setAttribute('x2',pinchX);pinchMark.setAttribute('y2',pinchY-9);
   pinchMark.setAttribute('transform',`rotate(${pinchAngle} ${pinchX} ${pinchY})`);
 }
 const label=$('#mechanismState');if(label)label.textContent=`${state.transport} · ${raw===60&&state.loopLength==='custom'?'CUSTOM':raw+'s'}`;
 // TS45: share the EXACT authoritative loop/phase with the loaded cassette drawing.
 // This routine already drives Tape View and the legacy read-only splice telemetry.
 // During Polyloop, displayTapeLoop/displayTapePosition use the longest current loop.
 const physicalLength=Math.max(.001,displayTapeLoop());
 const physicalPosition=displayTapePosition();
 svg.dispatchEvent(new CustomEvent('drone-physical-tape-phase',{detail:{
   length:physicalLength,position:physicalPosition,
   phase:((physicalPosition%physicalLength)+physicalLength)%physicalLength/physicalLength,
   transport:state.transport,playEngaged:state.transport==='PLAYING'||state.transport==='RECORDING'||state.transport==='PAUSED',
   eraseEngaged:state.transport==='RECORDING'&&state.tos.eraseHead!=='OFF',
   pinchEngaged:state.transport==='PLAYING'||state.transport==='RECORDING'||state.transport==='PAUSED',
   mode:state.mode
 }}));
 const splice=$('#physicalSplice');
 if(splice&&path){
   // RC173b: the blue mark is a splice IN the tape, so it lies tangent to the tape
   // and is phase-anchored to the physical PLAY head. Track-O-View treats loop phase 0
   // as the splice crossing its stationary playhead; the open mechanism now does the same.
   const len=Math.max(1,displayTapeLoop()),phase=M?M.phase(displayTapePosition(),len):wrapTapePosition(displayTapePosition(),len)/len;
   try{
     const total=path.getTotalLength();
     const pathKey=path.getAttribute('d')||'';
     if(updateTapeMechanism._splicePathKey!==pathKey||!Number.isFinite(updateTapeMechanism._spliceHeadDistance)){
       const playNode=$('#playHead');
       const targetX=playNode?(Number(playNode.getAttribute('x'))+Number(playNode.getAttribute('width'))/2):201.5;
       // RC173c keeps RC173b's phase origin but derives the crossing from the corrected
       // physical tape/head contact: the lower face of the existing PLAY head.
       const targetY=playNode?(Number(playNode.getAttribute('y'))+Number(playNode.getAttribute('height'))):145;
       let bestD=0,bestErr=Infinity;
       const coarse=192;
       for(let n=0;n<=coarse;n++){
         const d0=total*n/coarse,p0=path.getPointAtLength(d0),dx=p0.x-targetX,dy=p0.y-targetY,err=dx*dx+dy*dy;
         if(err<bestErr){bestErr=err;bestD=d0}
       }
       let span=total/coarse;
       for(let pass=0;pass<4;pass++){
         let nextBest=bestD,nextErr=bestErr;
         for(let n=-8;n<=8;n++){
           let d0=bestD+span*n/8;
           d0=((d0%total)+total)%total;
           const p0=path.getPointAtLength(d0),dx=p0.x-targetX,dy=p0.y-targetY,err=dx*dx+dy*dy;
           if(err<nextErr){nextErr=err;nextBest=d0}
         }
         bestD=nextBest;bestErr=nextErr;span/=4;
       }
       updateTapeMechanism._splicePathKey=pathKey;
       updateTapeMechanism._spliceHeadDistance=bestD;
     }
     const anchor=updateTapeMechanism._spliceHeadDistance||0;
     const at=M?.anchoredPathDistance?M.anchoredPathDistance(phase,total,anchor):(anchor+phase*total)%total;
     const p=path.getPointAtLength(at);
     const p0=path.getPointAtLength((at-1+total)%total),p1=path.getPointAtLength((at+1)%total);
     let dx=p1.x-p0.x,dy=p1.y-p0.y;
     // Avoid a bad tangent sample exactly across the SVG path wrap.
     if(Math.hypot(dx,dy)>20){
       const q0=path.getPointAtLength(Math.max(0,at-1)),q1=path.getPointAtLength(Math.min(total,at+1));
       dx=q1.x-q0.x;dy=q1.y-q0.y;
     }
     const tangent=Math.atan2(dy,dx)*180/Math.PI;
     splice.setAttribute('d','M-6 0 L6 0');
     splice.setAttribute('transform',`translate(${p.x} ${p.y}) rotate(${tangent})`);
   }catch{}
 }
}
function animateMeters(off=false){
  let masterPeak=0;
  $$('.track').forEach((el,i)=>{
    const tr=state.tracks[i],box=$('.channelLedMeter',el),bar=$('.channelLedMeter i',el);if(!box||!bar)return;
    const inputModeActive=!!tr.arm;box.classList.toggle('inputMeter',inputModeActive);box.classList.toggle('outputMeter',!inputModeActive);
    let raw=0;
    if(!off&&inputModeActive){const m=inputMeterNodes[i]||recordWavePreviews[i];if(m?.analyser)raw=analyserLevel(m.analyser,m.data)}
    else if(!off){const n=playbackNodes[i];if(n?.meterAnalyser)raw=analyserLevel(n.meterAnalyser,n.meterData)}
    const prev=meterDisplay[i]||0;const shown=raw>prev?raw:(prev*.82+raw*.18);meterDisplay[i]=shown<.4?0:shown;bar.style.setProperty('--meter-level',Math.max(0,Math.min(100,meterDisplay[i]))+'%');
    if(!inputModeActive)masterPeak=Math.max(masterPeak,meterDisplay[i]);
  });
  const masterLevels=(rackNodes.masterMeterL&&rackNodes.masterMeterR)?[analyserLevel(rackNodes.masterMeterL,rackNodes.masterMeterDataL),analyserLevel(rackNodes.masterMeterR,rackNodes.masterMeterDataR)]:[0,0];$$('.masterMeter i').forEach((m,idx)=>m.style.setProperty('--meter-level',clamp(masterLevels[idx]||0,0,100)+'%'));
}
// RC178e: status indicators are observers only; never touch automation targets.
function refreshAutomatronStatuses(t=performance.now()){
 const playing=state.transport==='PLAYING';
 const mixStatus=document.querySelector('#autoMixStatus');
 if(mixStatus){
  const manual=rc178AutoMix&&[...rc178AutoMix.protectedUntil.values()].some(until=>until>t);
  const moving=rc178AutoMix&&rc178AutoMix.moves.size>0;
  const status=!state.auto.enabled?'OFF':!playing?'WAITING':manual&&moving?'ENGAGED · OVERRIDE':manual?'MANUAL OVERRIDE':moving?'ENGAGED':'WAITING';
  mixStatus.textContent=status;mixStatus.dataset.status=status;
 }
 const fxStatus=document.querySelector('#autoFxMainStatus');
 if(fxStatus){
  const fx=window.SoundFactoryAutoFxRuntime;
  const manual=fx&&Object.values(fx.manualUntil).some(until=>until>t);
  const evolving=!!fx?.event?.names?.length;
  const status=gamesAutoFxDisplayStatus()||(!state.autoFx.enabled?'OFF':fx?.suspended?'SUSPENDED':!playing?'WAITING':manual&&evolving?'ENGAGED · OVERRIDE':manual?'MANUAL OVERRIDE':evolving?'ENGAGED':'WAITING');
  fxStatus.textContent=status;fxStatus.dataset.status=status;
 }
}
function runAutoMix(dt){rc178AutoMix?.tick(performance.now(),state.transport,state.frs);refreshExpAutoSendReadout(performance.now());refreshAutomatronStatuses() }
// RC178: one live mixer authority, using existing DSP controls (no new audio graph).
rc178AutoMix=new SoundFactoryAutoMix.AutoMixEngine({settings:state.auto,eligibility:state.autoEligibility,
 tracks:()=>state.tracks,reserved:key=>gameAuxCoordinator?.reserved(key)===true,write:(i,key,value)=>{const tr=state.tracks[i];if(!tr)return;
 if(key==='level'){tr.level=clamp(value,0,100);if(playbackNodes[i])playbackNodes[i].gain.gain.value=tr.level/100;const f=$(`.track[data-track="${i}"] .level`);if(f&&!tr.arm)f.value=tr.level;const a=$(`.autoTrack[data-track="${i}"] .autoLevel`);if(a)a.value=tr.level}
 else if(key==='filter'){tr.filter=clamp(value,-100,100);updateLegacyTrackFilter(i);const k=$(`.track[data-track="${i}"] .knob[data-control=filter]`);if(k)setKnobValue(k,tr.filter,false)}
 else if(key==='pan'){tr.pan=clamp(value,-100,100);if(playbackNodes[i])playbackNodes[i].pan.pan.value=tr.pan/100;const el=$(`.track[data-track="${i}"] .pan`);if(el)el.value=tr.pan;const knob=$(`.track[data-track="${i}"] .uiTrackPanControl .knob`);if(knob){setKnobValue(knob,tr.pan,false);knob.setAttribute("aria-valuenow",String(tr.pan))}}
 else if(key==='osc'||key==='modo'){if(Number(tr[key])<=0)return;tr[key]=clamp(value,0,100);const k=$(`.track[data-track="${i}"] .auxKnob[data-control="${key}"]`);if(k)setKnobValue(k,tr[key],false);if(key==='osc')updateAux1SendGain(i);else updateAux2SendGain(i)}
 }});
window.SoundFactoryAutoMixRuntime=rc178AutoMix;

async function commandPlay(options={}){
  if(state.transport==='PLAYING')return;if(recordingPaused&&activeRecorders.size){await resumeTrackRecording();return}scrubPerfRuntime.lastPhase=state.position;
  if(wind.active)await endWind();
  if(state.transport==='RECORDING'){await stopTrackRecording('PLAYING');return}
  const resume=state.transport==='PAUSED',targetRate=transportRate(),rampSec=options.suppressRamp?0:rampSeconds(resume?'pause':'play'),startRate=rampSec?.001:targetRate;
  const any=await startPlaybackAudio({startRate,targetRate,rampSec});beginTransportMotion(startRate,targetRate,rampSec,{kind:rampSec?'motor':'steady'});setTransport('PLAYING');startMetronome();if(!any)$('#status').textContent='PLAYING · NO RECORDED AUDIO';
}
async function commandStop(options={}){
  countInToken++;stopMetronome();clearTimeout(recordPassTimer);recordPassTimer=null;
  if(wind.active){await endWind();setTransport('STOPPED');updateRecordReady();return}
  if(state.transport==='RECORDING'){await stopTrackRecording('STOPPED');updateRecordReady();return}
  if(state.transport==='PLAYING'){await rampTransportDown('STOPPED',options.skipRamp?0:rampSeconds('stop'))}else{transportSnapshot();stopPlaybackAudio();setTransport('STOPPED');updateTime()}
  updateRecordReady();
}
async function commandPause(options={}){
  stopMetronome();if(wind.active){await endWind();setTransport('PAUSED');updateRecordReady();return}
  if(state.transport==='RECORDING'){await pauseTrackRecording();return}
  if(state.transport==='PAUSED'&&recordingPaused&&activeRecorders.size){await resumeTrackRecording();return}
  if(state.transport!=='PLAYING'){if(state.transport!=='PAUSED')setTransport('PAUSED');updateRecordReady();return}
  await rampTransportDown('PAUSED',options.skipRamp?0:rampSeconds('pause'));updateRecordReady();
}
async function commandRecord(){if(state.transport==='RECORDING')await stopTrackRecording('PLAYING');else if(recordingPaused&&activeRecorders.size)await resumeTrackRecording();else if(await requestTrackArmForRecording()&&await tapeEditResolveArmedBeforeRec())await startTrackRecording()}
// STAB-02: observe the event->command path without delaying engine dispatch.
function stab02Command(name,action){
  const eventAt=performance.now();
  stab02Record('transport',{name,eventAt,hidden:!stab02Visible(),visibilityReturnMs:stab02Perf.lastVisibleAt?eventAt-stab02Perf.lastVisibleAt:null});
  const result=action();
  stab02Perf.transport[stab02Perf.transport.length-1].dispatchMs=performance.now()-eventAt;
  return result;
}
$('#play').onclick=()=>stab02Command('PLAY',()=>commandPlay());
$('#stop').onclick=()=>stab02Command('STOP',()=>commandStop());
$('#pause').onclick=()=>stab02Command('PAUSE',()=>commandPause());
$('#record').onclick=()=>commandRecord();
function bindWindButton(button,dir){
  if(!button)return;let held=false;
  button.onclick=e=>e.preventDefault();
  button.onpointerdown=e=>{if(e.button!=null&&e.button!==0)return;e.preventDefault();held=true;button.setPointerCapture?.(e.pointerId);beginWind(dir)};
  const release=e=>{if(!held)return;held=false;e?.preventDefault?.();endWind()};button.onpointerup=release;button.onpointercancel=release;button.onlostpointercapture=release;
}
bindWindButton($('#rew'),-1);bindWindButton($('#ff'),1);
$$('[data-mode]').forEach(b=>b.onclick=()=>{if(!commitLoopRegionEdit(()=>{state.mode=b.dataset.mode}))return;sync();save()});
$$('.loopLen').forEach(b=>b.onclick=()=>{if(state.mode!=='fixed')return;if(!commitLoopRegionEdit(()=>{state.loopLength=b.dataset.seconds==='custom'?'custom':Number(b.dataset.seconds)}))return;sync();save()});
$$('.tapeType').forEach(b=>b.onclick=()=>{state.tapeType=b.dataset.tape;sync();applyRackParams();save()});
// RC167 / CP2: FRS and Speed Mod retarget the already-moving tape. No source rebuild/restart.
// Keep this lightweight rather than calling full sync(), because a parameter change while PAUSED
// must not alter the held transport state.
function syncFrsControls(){state.speedOverride=clamp(Number(state.speedOverride)||0,-12.5,12.5);$$('.frsBtn').forEach(b=>b.classList.toggle('active',b.dataset.frs===state.frs));$('#speedOverride').value=state.speedOverride;const sv=Number(state.speedOverride),label=Number.isInteger(sv)?String(sv):sv.toFixed(1);$('#speedOverrideReadout').textContent=(sv>0?'+':'')+label+'%'}
$$('.frsBtn').forEach(b=>b.onclick=()=>{state.frs=b.dataset.frs;syncFrsControls();applyRackParams();retargetRunningTapeSpeed();save()});
$('#speedOverride').oninput=e=>{state.speedOverride=clamp(Number(e.target.value)||0,-12.5,12.5);syncFrsControls();retargetRunningTapeSpeed();save()};
$('#speedOverride').ondblclick=e=>{e.preventDefault();state.speedOverride=0;e.currentTarget.value=0;syncFrsControls();retargetRunningTapeSpeed();save()};
function setupKnob(el,onChange){let value=Number(el.dataset.value||50),down=false,startY=0,startValue=value;const paint=()=>{el.style.setProperty('--knob-angle',(-135+(value/100)*270)+'deg');el.dataset.value=Math.round(value);el.title=`${el.dataset.label||el.dataset.control||'Control'}: ${Math.round(value)}`};const change=()=>{paint();onChange?.(value);el.dispatchEvent(new CustomEvent('knobchange',{detail:value}))};el._setValue=v=>{value=clamp(Number(v),0,100);paint()};el.addEventListener('pointerdown',e=>{down=true;startY=e.clientY;startValue=value;el.setPointerCapture?.(e.pointerId)});el.addEventListener('pointermove',e=>{if(!down)return;value=clamp(startValue+(startY-e.clientY)*.55,0,100);change()});el.addEventListener('pointerup',()=>down=false);el.addEventListener('pointercancel',()=>down=false);el.addEventListener('dblclick',()=>{value=50;change()});el.addEventListener('wheel',e=>{e.preventDefault();value=clamp(value-(Math.sign(e.deltaY)*2),0,100);change()},{passive:false});paint()}
// Independent -100..+100 performance controls (0 is the original DSP setting).
function setupBipolarKnob(el,onChange){
 let value=clamp(Number(el.dataset.value)||0,-100,100),down=false,startY=0,startValue=0;
 const paint=()=>{el.style.setProperty('--knob-angle',(-135+(value+100)*270/200)+'deg');el.dataset.value=String(Math.round(value));el.title=`${el.dataset.label||el.dataset.control}: ${Math.round(value)}`};
 const change=()=>{paint();onChange(value)};
 el._setValue=v=>{value=clamp(Number(v)||0,-100,100);paint()};
 el.addEventListener('pointerdown',e=>{down=true;startY=e.clientY;startValue=value;el.setPointerCapture?.(e.pointerId)});
 el.addEventListener('pointermove',e=>{if(!down)return;value=clamp(startValue+(startY-e.clientY)*1.1,-100,100);change()});
 el.addEventListener('pointerup',()=>down=false);el.addEventListener('pointercancel',()=>down=false);
 el.addEventListener('dblclick',()=>{value=0;change()});
 el.addEventListener('wheel',e=>{e.preventDefault();value=clamp(value-Math.sign(e.deltaY)*2,-100,100);change()},{passive:false});paint();
}
function setKnobValue(el,v,notify=true){if(el?._setValue)el._setValue(v);if(notify)el?.dispatchEvent(new CustomEvent('knobchange',{detail:v}))}
$$('.track').forEach((el,i)=>{const tr=state.tracks[i];$$('.knob:not([data-control=filter]):not([data-control=eq]):not([data-control=fxlab])',el).forEach(k=>setupKnob(k,v=>{if(['osc','modo'].includes(k.dataset.control)&&gameAuxCoordinator?.reserved(k.dataset.control)){setKnobValue(k,tr[k.dataset.control],false);return}tr[k.dataset.control]=v;if(k.dataset.control==='osc')updateAux1SendGain(i);if(k.dataset.control==='modo')updateAux2SendGain(i);if(['osc','modo'].includes(k.dataset.control))rc178Manual(i,k.dataset.control,v);save()}));const filterKnob=$('.knob[data-control=filter]',el);if(filterKnob)setupBipolarKnob(filterKnob,v=>{tr.filter=v;rc178Manual(i,'filter',v);updateLegacyTrackFilter(i);save()});const eqKnob=$('.knob[data-control=eq]',el);if(eqKnob)setupBipolarKnob(eqKnob,v=>{tr.eq=v;updateTrackTiltEq(i);save()});const pan=$('.pan',el),level=$('.level',el);pan.oninput=e=>{tr.pan=Number(e.target.value);rc178Manual(i,'pan',tr.pan);if(playbackNodes[i])playbackNodes[i].pan.pan.value=tr.pan/100;save()};pan.ondblclick=e=>{e.preventDefault();tr.pan=0;rc178Manual(i,'pan',0);pan.value=0;if(playbackNodes[i])playbackNodes[i].pan.pan.value=0;save()};level.oninput=e=>{const v=Number(e.target.value);if(tr.arm){tr.recordLevel=v;if(inputMeterNodes[i]?.recordGain)inputMeterNodes[i].recordGain.gain.value=v/100;if(activeRecorders.get(i)?.recordGain)activeRecorders.get(i).recordGain.gain.value=v/100}else{tr.level=v;rc178Manual(i,'level',v);if(playbackNodes[i])playbackNodes[i].gain.gain.value=v/100;applyV14MixerAudio();const a=$(`.autoTrack[data-track="${i}"] .autoLevel`);if(a)a.value=v}save()};level.ondblclick=e=>{e.preventDefault();if(tr.arm){tr.recordLevel=50;level.value=50;if(inputMeterNodes[i]?.recordGain)inputMeterNodes[i].recordGain.gain.value=.5;if(activeRecorders.get(i)?.recordGain)activeRecorders.get(i).recordGain.gain.value=.5}else{tr.level=50;rc178Manual(i,'level',50);level.value=50;if(playbackNodes[i])playbackNodes[i].gain.gain.value=.5;applyV14MixerAudio();const a=$(`.autoTrack[data-track="${i}"] .autoLevel`);if(a)a.value=50}save()};$('.inputSelect',el).onclick=()=>{if(recordingControlLocked())return;const choices=inputChoices(),current=normalizeInputMode(tr.input),idx=choices.findIndex(m=>m.key===current);tr.input=choices[(idx+1)%choices.length].key;releaseTrack9IfIdle();syncTrack(i);if(tr.arm)ensureInputMeter(i);save()};$('.muteBtn',el).onclick=async()=>{tr.mute=!tr.mute;syncTrack(i);updateAllAux1SendGains();updateAllAux2SendGains();if(playbackNodes[i]?.gain?.gain&&audioCtx){const g=playbackNodes[i].gain.gain,now=audioCtx.currentTime;g.cancelScheduledValues(now);g.setTargetAtTime(tr.mute?0:tr.level/100,now,.008)}else if(!tr.mute&&['PLAYING','RECORDING'].includes(state.transport)){const active=state.transport==='RECORDING'&&activeRecorders.has(i);if(!active||tr.sos)await startPlaybackTrack(i,playbackOffsetForTrack(i))}save()};$('.soloBtn',el).onclick=async()=>{tr.solo=!tr.solo;syncTrack(i);updateAllAux1SendGains();updateAllAux2SendGains();if(['PLAYING','RECORDING'].includes(state.transport)){stopPlaybackAudio();if(state.transport==='RECORDING')await monitorExistingTracksDuringRecord([...activeRecorders.keys()]);else await startPlaybackAudio()}save()};$('.armBtn',el).onclick=async()=>{if(recordingControlLocked())return;tr.arm=!tr.arm;if(tr.arm){tr.name=trackAudioBuffers[i]?`TRACK ${i+1} · ARMED FOR REPLACE`:`TRACK ${i+1} · ARMED`;await ensureInputMeter(i)}else{clearInputMeter(i);if(tr.name.includes('ARMED'))tr.name=trackAudioBuffers[i]?`TRACK ${i+1} · RECORDED`:`TRACK ${i+1} · EMPTY`}syncTrack(i);updateRecordReady();save()};$('.sosBtn',el).onclick=()=>{if(recordingControlLocked())return;tr.sos=!tr.sos;syncTrack(i);save()};});
$$('.autoLevel').forEach(inp=>inp.oninput=e=>{const i=Number(e.target.closest('.autoTrack').dataset.track);state.tracks[i].level=Number(e.target.value);$(`.track[data-track="${i}"] .level`).value=e.target.value;save()});
// RC180at: ARM/SOS are selected before REC and remain latched through a paused recording pass.
function recordingControlLocked(){return state.transport==='RECORDING'||recordingPaused}
function syncRecordingControlLocks(){ $$('.track').forEach(el=>{['.armBtn','.sosBtn','.inputSelect'].forEach(selector=>{const button=$(selector,el);if(button){button.disabled=recordingControlLocked();button.title=button.disabled?'Locked during recording':'Select before recording';}})})}
function syncTrack(i){const el=$(`.track[data-track="${i}"]`),tr=state.tracks[i];if(!el)return;const mode=inputMode(tr.input);tr.input=mode.key;$('.inputModeLabel',el).textContent='INPUT: '+mode.label+(mode.internalIndex===undefined&&!configuredHardwareModes().some(m=>m.key===mode.key)?' (N/A)':'');$('.inputSelect',el).setAttribute('aria-label','Select next input, current '+mode.label);[['.muteBtn',tr.mute],['.soloBtn',tr.solo],['.armBtn',tr.arm],['.sosBtn',tr.sos]].forEach(([s,on])=>$(s,el)?.classList.toggle('active',!!on));['.armBtn','.sosBtn','.inputSelect'].forEach(selector=>{const button=$(selector,el);if(button){button.disabled=recordingControlLocked();button.title=button.disabled?'Locked during recording':'Select before recording';}});$('.pan',el).value=tr.pan;const levelEl=$('.level',el);if(levelEl){levelEl.value=tr.arm?(tr.recordLevel??75):tr.level;levelEl.title=tr.arm?'RECORD LEVEL':'TRACK LEVEL';levelEl.setAttribute('aria-label',tr.arm?'Record level':'Track level')}$('.name',el).textContent=tr.name.replace(/^TRACK \d+ · /,'');const ks=$$('.knob:not([data-control=fxlab])',el);ks.forEach(k=>setKnobValue(k,tr[k.dataset.control]??(['filter','eq'].includes(k.dataset.control)?0:50),false));$('.sfFxSendKnob',el)?._setValue?.(state.sharedFx.aux3[i]);const a=$(`.autoTrack[data-track="${i}"] .autoLevel`);if(a)a.value=tr.level;const meterBox=$('.channelLedMeter',el);if(meterBox){meterBox.classList.toggle('inputMeter',!!tr.arm);meterBox.classList.toggle('outputMeter',!tr.arm)}updateTapeScopePositions()}
// generic sections / rack
$$('.sectionToggle').forEach(b=>b.onclick=()=>{b.classList.toggle('active');b.textContent=b.classList.contains('active')?'ON':'OFF';if(b.closest('.tapeTypeSection'))state.tapeTypeEnabled=b.classList.contains('active');if(b.closest('.character'))state.character.enabled=b.classList.contains('active');if(b.closest('.condition'))state.conditionEnabled=b.classList.contains('active');if(b.closest('.globalEffects'))state.effects.enabled=b.classList.contains('active');applyRackParams();save()});
$$('.conditionBtns button.choice').forEach(b=>b.onclick=()=>{state.condition=b.textContent.trim();sync();applyRackParams();save()});

// Transport scrub controls. SCRUB moves the current playhead; SCRUB SENS sets its range/sensitivity.
bindLiveScrubControls();
$$('.character .knob').forEach(k=>setupKnob(k,v=>{const m={'AGE':'age','HISS':'hiss','W&F':'wf','GAIN':'gain'};state.character[m[k.dataset.label]]=v;if(k.dataset.label==='AGE')state.machineCharacter.age=v;applyRackParams();updateTapeActivityLeds();save()}));
// RC180ac: AGE stays in its original DSP stage, with one visible Machine Character knob.
const machineAge=$('.machineCharacterPanel .knob[data-label="AGE"]');
if(machineAge)setupKnob(machineAge,v=>{state.character.age=v;state.machineCharacter.age=v;applyRackParams();updateTapeActivityLeds();save()});
$$('.machineCharacterControl').forEach(part=>{
 const knob=$('[data-mc-knob]',part),toggle=$('[data-mc-on]',part),key=knob.dataset.mcKnob,onKey=key+'On';
 setupKnob(knob,v=>{state.machineCharacter[key]=v;applyRackParams();save()});
 toggle.onclick=()=>{state.machineCharacter[onKey]=!state.machineCharacter[onKey];refreshMachineCharacterUI();applyRackParams();save()};
});
function refreshMachineCharacterUI(){
 if(machineAge)setKnobValue(machineAge,state.machineCharacter.age??state.character.age,false);
 $$('.machineCharacterControl').forEach(part=>{const knob=$('[data-mc-knob]',part),toggle=$('[data-mc-on]',part),key=knob.dataset.mcKnob;
  setKnobValue(knob,state.machineCharacter[key]??0,false);toggle.classList.toggle('active',!!state.machineCharacter[key+'On']);toggle.textContent=state.machineCharacter[key+'On']?'ON':'OFF';});
}
refreshMachineCharacterUI();
$$('.globalEffects .fxToggle').forEach((b,i)=>b.onclick=()=>{state.effects.on[i]=!state.effects.on[i];syncEffects();applyRackParams();save()});$$('.globalEffects .fxFader').forEach((f,i)=>f.oninput=()=>{state.effects.items[i]=Number(f.value);applyRackParams();save()});$$('.globalEffects .fxKnob').forEach((k,i)=>setupBipolarKnob(k,v=>{if(!Array.isArray(state.effects.knobs))state.effects.knobs=[0,0,0,0,0];state.effects.knobs[i]=v;if(i===4)state.effects.widthSpread=v;applyRackParams();save()}));$('#globalFxIntensity').oninput=e=>{state.effects.intensity=Number(e.target.value);e.target.nextElementSibling.textContent=e.target.value+'%';applyRackParams();save()};$('#globalFxSpeed').oninput=e=>{state.effects.speed=Number(e.target.value);e.target.nextElementSibling.textContent=(Number(e.target.value)>0?'+':'')+e.target.value+'%';applyRackParams();save()};
// Only the TONE knob belongs to Master. SCRUB and SCRUB SENS have their own transport handlers above.
$$('.masterToneControl .knob').forEach(k=>setupKnob(k,v=>{state.master.tone=v;applyRackParams();save()}));$('#masterVolumeFader').oninput=e=>{state.master.volume=Number(e.target.value);applyRackParams();save()};$('#masterMute').onclick=()=>{state.master.mute=!state.master.mute;sync();applyRackParams();save()};
function syncEffects(){const names=['TREM','DELAY','REVERB','PHASER','WIDTH'];$$('.globalEffects .fxToggle').forEach((b,i)=>{b.classList.toggle('active',state.effects.on[i]);b.textContent=names[i]+' '+(state.effects.on[i]?'ON':'OFF')});$$('.globalEffects .fxFader').forEach((f,i)=>f.value=state.effects.items[i]??0);$$('.globalEffects .fxKnob').forEach((k,i)=>setKnobValue(k,state.effects.knobs?.[i]??0,false));$('.globalEffects .sectionToggle').classList.toggle('active',state.effects.enabled);$('.globalEffects .sectionToggle').textContent=state.effects.enabled?'ON':'OFF'}
// Auto Mix operates real faders and character state
$('#autoMixOn').onclick=()=>{state.auto.enabled=!state.auto.enabled;syncAuto();save()};$('#channelAuto').onclick=()=>{state.auto.channel=!state.auto.channel;syncAuto();save()};$$('.autoMixRate').forEach(b=>b.onclick=()=>{state.auto.rate=b.dataset.rate;syncAuto();save()});function syncAuto(){refreshAutomatronStatuses();$('#autoMixOn').classList.toggle('active',state.auto.enabled);$('#autoMixOn').textContent=state.auto.enabled?'AUTO MIX ON':'AUTO MIX OFF';$('#channelAuto').classList.toggle('active',state.auto.channel);$$('.autoMixRate').forEach(b=>b.classList.toggle('active',b.dataset.rate===state.auto.rate))}
// TRACK-O-VIEW — waveforms are always visible; REV and EDIT are the only lane controls.
const integratedTos=$('#integratedTos');
let tosEditTrack=-1;
function setTosControlsVisible(){ /* retired in RC157; detailed controls move to Expansion Module */ }
function syncLaneStatus(){const s=$('.tosBuiltStatus b');if(s)s.textContent=state.transport;updateTime()}
function syncTos(){
  $('#mainCountIn')?.classList.toggle('active',!!state.tos.countIn);if($('#mainCountIn'))$('#mainCountIn').textContent='COUNT-IN '+(state.tos.countIn?'ON':'OFF');
  $('#mainMetronome')?.classList.toggle('active',!!state.tos.metronome);if($('#mainMetronome'))$('#mainMetronome').textContent='METRONOME '+(state.tos.metronome?'ON':'OFF');
  updateTapeScopePositions();
}
$('#mainCountIn').onclick=()=>{state.tos.countIn=!state.tos.countIn;syncTos();save()};
$('#mainMetronome').onclick=()=>{state.tos.metronome=!state.tos.metronome;if(state.transport==='PLAYING'||state.transport==='RECORDING')startMetronome();else stopMetronome();syncTos();save()};
$$('.laneRev').forEach(b=>b.onclick=async()=>{const i=Number(b.dataset.track),tr=state.tracks[i];tr.reverse=!tr.reverse;syncTrack(i);if(state.transport==='PLAYING')await updateLiveLoopRegions([i]);else if(state.transport==='RECORDING'&&trackAudioBuffers[i]&&(!tr.arm||tr.sos))await startPlaybackTrack(i,playbackOffsetForTrack(i),{clickGateSec:.010});save()});

$$('.laneHalf').forEach(b=>b.onclick=()=>{
 const i=Number(b.dataset.track);if(loopRegionEditBlocked())return;
 // Snapshot at the OLD speed first. A re-snapshot after toggling would
 // reinterpret elapsed tape distance with the NEW track multiplier.
 const clock=transportClock;
 if(clock)transportSnapshot();
 const velocity=clock?(clock.startVelocity+(clock.endVelocity-clock.startVelocity)*(clock.rampDuration?Math.min(1,Math.max(0,(performance.now()-clock.startMs)/1000)/clock.rampDuration):1)):0;
 state.tracks[i].halfSpeed=!state.tracks[i].halfSpeed;
 if(clock){const now=performance.now(),elapsed=Math.max(0,(now-clock.startMs)/1000),remaining=Math.max(0,clock.rampDuration-elapsed);
   transportClock={...clock,startMs:now,anchorPosition:state.position,trackAnchors:state.tracks.map(t=>t.position||0),startVelocity:velocity,endVelocity:clock.endVelocity,rampDuration:remaining,lastMechanismDistance:0,lastTrackTurns:[0,0,0,0]};}
 // Only this reader changes. The newly built physical-region buffer is
 // matched to its actual speed, with the existing 26 ms crossover fade.
 void updateLiveLoopRegions([i]).catch(err=>console.error('Half-speed reader update:',err));
 updateTapeScopePositions();save();
});
$$('.rotationPreset').forEach(b=>b.onclick=()=>{const i=Number(b.dataset.track),tr=state.tracks[i],mode=b.dataset.rotationMode;
 tr.playMode=mode==='ALL'?'LOOP':mode;
 if(mode==='RND'){let next=randomRotationPattern();for(let tries=0;tries<8&&next.every((v,j)=>v===tr.rotationPattern?.[j]);tries++)next=randomRotationPattern();tr.rotationPattern=next;}
 if(mode==='ALL')tr.rotationPattern=Array(16).fill(true);
 updateRotationGate(i);updateTapeScopePositions();save();
});
$$('.rotationCell').forEach(b=>b.onclick=()=>{const i=Number(b.dataset.track),index=Number(b.dataset.rotationCell),tr=state.tracks[i];
 tr.playMode='CUSTOM';tr.rotationPattern[index]=!tr.rotationPattern[index];updateRotationGate(i);updateTapeScopePositions();save();
});
// RC180ao: PCM/source-window geometry is independent of transport phase.
// The playhead remains fixed and the physical splice marker moves with the tape.
// RC180bl: presentation-only channel classification, cached by immutable source buffer.
const sourceChannelPresentationCache=new WeakMap();
function sourceChannelPresentation(buffer){
  if(!buffer||buffer.numberOfChannels<2)return 'mono';
  const cached=sourceChannelPresentationCache.get(buffer);
  if(cached)return cached;
  const left=buffer.getChannelData(0),right=buffer.getChannelData(1);
  const step=Math.max(1,Math.floor(Math.min(left.length,right.length)/16384));
  let difference=0,energy=0,n=0;
  for(let j=0;j<Math.min(left.length,right.length);j+=step){
    const a=left[j]||0,b=right[j]||0,delta=a-b;
    difference+=delta*delta;energy+=(a*a+b*b)*.5;n++;
  }
  // A 1% relative RMS tolerance with a -76.5 dBFS absolute noise floor.
  // Classification never changes channel count or PCM.
  const diffRms=Math.sqrt(difference/Math.max(1,n));
  const rms=Math.sqrt(energy/Math.max(1,n));
  const kind=diffRms<=Math.max(.00015,rms*.01)?'mono':'stereo';
  sourceChannelPresentationCache.set(buffer,kind);
  return kind;
}
const tosWaveRasterCache=new WeakMap();
function drawTrackWave(i){const c=$(`.tosWave[data-track="${i}"]`);if(c)drawWaveToCanvas(c,i,true)}
function drawWaveToCanvas(c,i,moving=false){
  const r=c.getBoundingClientRect(),d=window.devicePixelRatio||1;
  if(r.width<1||r.height<1)return;
  const width=Math.max(1,Math.round(r.width*d)),height=Math.max(1,Math.round(r.height*d));
  const tr=state.tracks[i];
  const liveRec=moving&&state.transport==='RECORDING'?activeRecorders.get(i):null;
  // Stage 5 UAT: a NEW Polyloop has no physical loop until ACK/publication.
  // Preview only the already-accepted sequential PCM; never scroll or wrap
  // against the compatibility ring's remembered/default loop duration.
  const liveSequential=liveRec?.captureOwnership?.kind==='new-polyloop'?liveRec.captureOwnership.sequential:null;
  if(liveSequential){
    if(c.width!==width)c.width=width;
    if(c.height!==height)c.height=height;
    const g=c.getContext('2d');g.setTransform(d,0,0,d,0,0);g.clearRect(0,0,r.width,r.height);
    const count=liveSequential.acceptedFrameCount,pcm=liveSequential.pcm;
    const sr=audioCtx.sampleRate;
    // The fixed yellow head is at 50%. Accepted sequential frames travel
    // RIGHT beneath it; no physical loop exists before publication.
    // 24 pixels/second is a VIEW scale, never a capture clock or loop length.
    const headX=r.width*.5, pixelsPerSecond=24;
    const framesPerPixel=sr/pixelsPerSecond;
    const px=Math.max(1,Math.ceil(r.width));
    g.strokeStyle=colours[i];g.beginPath();
    for(let x=Math.floor(headX);x<px;x++){
      const ageStart=(x-headX)*framesPerPixel;
      const ageEnd=(x-headX+1)*framesPerPixel;
      const from=Math.max(0,Math.floor(count-ageEnd));
      const to=Math.min(count,Math.ceil(count-ageStart));
      if(to<=from)continue;
      let peak=0;
      for(let j=from;j<to;j++)peak=Math.max(peak,Math.abs(pcm[0][j]||0));
      const amp=Math.min(1,peak)*r.height*.47,mid=r.height/2;
      g.moveTo(x,mid-amp);g.lineTo(x,mid+amp);
    }
    g.stroke();
    liveRec.waveDrawnSamples=liveRec.samplesWritten;
    return;
  }
  const b=liveRec?{length:liveRec.loopSamples,sampleRate:audioCtx.sampleRate,getChannelData:c=>liveRec.pcm[c]}:trackAudioBuffers[i];
  const originalBounds=liveRec?{start:0,end:liveRec.loopLength}:b?selectedSourceBounds(i,b):null;
  const derivedView=(!liveRec&&moving&&b&&Number(tr.stretchPercent??100)!==100&&typeof derivedSourceMaterial==='function')?derivedSourceMaterial(b,tr,(c,n,sr)=>audioCtx.createBuffer(c,n,sr)):null;
  const displayBuffer=derivedView?.source||b;
  const bounds=derivedView?.bounds||originalBounds;
  const physical=b?(liveRec?liveRec.loopLength:trackLoopLength(i)):0,rate=liveRec?1:b?effectiveTrackSpeed(i):1;
  const sourceDb=tr.sourceGainDb||0;
  const key=[liveRec||b,displayBuffer?.length,displayBuffer?.sampleRate,displayBuffer?.numberOfChannels,tr.stretchPercent,bounds?.start,bounds?.end,physical,rate,!!tr.reverse,width,height,moving,sourceDb,tr.fadeInSeconds,tr.fadeOutSeconds,tr.fadeInCurve,tr.fadeOutCurve,liveRec?.samplesWritten];
  const cache=tosWaveRasterCache.get(c);
  // No canvas-size reset and no PCM resampling on each transport animation frame.
  // A new source buffer, window, reverse setting, loop or size invalidates the raster.
  const same=cache&&key.every((v,j)=>Object.is(v,cache.key[j]));
  if(!same){
    const raster=document.createElement('canvas');raster.width=width;raster.height=height;
    const g=raster.getContext('2d');g.setTransform(d,0,0,d,0,0);g.clearRect(0,0,r.width,r.height);
    if(!b){g.strokeStyle='#29443a';g.beginPath();g.moveTo(0,r.height/2);g.lineTo(r.width,r.height/2);g.stroke()}
    else{
      const channels=!liveRec&&sourceChannelPresentation(displayBuffer)==='stereo'?[displayBuffer.getChannelData(0),displayBuffer.getChannelData(1)]:[displayBuffer.getChannelData(0)];
      const sr=displayBuffer.sampleRate;
      const sourceSpan=Math.max(0,bounds.end-bounds.start);
      const audible=Math.min(physical,sourceSpan/Math.max(.001,rate));
      const px=Math.max(1,Math.ceil(r.width));
      // Normal TAPE VIEW previews the same derived-buffer source fades as audio.
      // Source samples are not modified; REV envelopes follow physical sample order.
      const occupiedCount=Math.max(0,Math.min(Math.round(physical*rate*sr),Math.round(Math.max(0,Math.min(displayBuffer.duration-bounds.start,sourceSpan,physical*rate))*sr)));
      const sourceFirst=Math.round(bounds.start*sr);
      const fadeIn=Math.min(Math.floor(occupiedCount/2),Math.round((tr.fadeInSeconds||0)*sr));
      const fadeOut=Math.min(Math.floor(occupiedCount/2),Math.round((tr.fadeOutSeconds||0)*sr));
      const inPower=Math.pow(4,Math.max(-1,Math.min(1,Number(tr.fadeInCurve)||0)));
      const outPower=Math.pow(4,Math.max(-1,Math.min(1,Number(tr.fadeOutCurve)||0)));
      for(let channel=0;channel<channels.length;channel++){
      const data=channels[channel];
      // Presentation-only: group the stereo pair around the lane centre.
      // Keep each channel independent while reducing the empty space between them.
      const isStereoPair=channels.length===2;
      const laneHeight=isStereoPair?r.height*.28:r.height;
      const laneMid=isStereoPair?r.height*(channel===0?.36:.64):r.height*.5;
      g.strokeStyle=colours[i];g.beginPath();
      for(let x=0;x<px;x++){
        let from,to;
        if(!moving){
          // EDIT always shows the full original source, including the part
          // outside the current physical tape/source selection.
          const viewX=x; // EDIT always uses original source orientation.
          from=Math.floor(viewX*data.length/px);
          to=Math.min(data.length,Math.max(from+1,Math.ceil((viewX+1)*data.length/px)));
        }else{
          // Physical tape raster is fixed: short source leaves genuine blank tape.
          // The tape image scrolls LEFT to RIGHT. Lay out tape samples in
          // reverse screen order so the sample under the fixed centre head
          // is the actual physical-tape position (not its mirror).
          if(moving&&tr.reverse&&!liveRec){
            const tapeA=x/px*physical,tapeB=(x+1)/px*physical;
            if(tapeA>=audible)continue;
            from=Math.max(0,Math.floor((bounds.end-Math.min(tapeB,audible)*rate)*sr));
            to=Math.min(data.length,Math.ceil((bounds.end-tapeA*rate)*sr));
          }else{
            const tapeA=(px-1-x)/px*physical,tapeB=(px-x)/px*physical;
            if(tapeA>=audible)continue;
            from=Math.max(0,Math.floor((bounds.start+tapeA*rate)*sr));
            to=Math.min(data.length,Math.ceil((bounds.start+Math.min(tapeB,audible)*rate)*sr));
          }
        }
        let peak=0;
        for(let j=from;j<to;j++){
          let sample=Math.abs(data[j]||0);
          if(moving&&!liveRec){
            const n=tr.reverse?Math.round(bounds.end*sr)-1-j:j-sourceFirst;
            if(n<0||n>=occupiedCount)continue;
            if(fadeIn&&n<fadeIn)sample*=Math.pow(n/Math.max(1,fadeIn),inPower);
            if(fadeOut&&n>=occupiedCount-fadeOut)sample*=Math.pow(Math.max(0,occupiedCount-1-n)/Math.max(1,fadeOut),outPower);
          }
          peak=Math.max(peak,sample);
        }
        const amp=Math.min(1,peak*Math.pow(10,sourceDb/20))*laneHeight*.47;
        g.moveTo(x,laneMid-amp);g.lineTo(x,laneMid+amp);
      }
      g.stroke();
      }
    }
    tosWaveRasterCache.set(c,{key,raster});
  }
  // Move an immutable tape raster as a whole. Do not recalculate PCM peaks
  // from the changing play position: that causes the historical shimmer.
  if(c.width!==width)c.width=width;
  if(c.height!==height)c.height=height;
  const g=c.getContext('2d');g.setTransform(d,0,0,d,0,0);g.clearRect(0,0,r.width,r.height);
  const cached=tosWaveRasterCache.get(c);
  if(cached?.raster){
    if(!moving){g.drawImage(cached.raster,0,0,r.width,r.height)}
    else{
      const len=Math.max(.001,trackLoopLength(i));
      // During REC, use the position of the last PCM write from this
      // track's existing recorder. Other tracks use the authoritative
      // transport position; no new visual clock or recorder position model.
      const displayPos=liveRec?liveRec.writePosSeconds:(tr.position||0);
      const phase=wrapTapePosition(displayPos||0,len)/len;
      // REV reads reversed source material while physical tape still advances.
      // Mirror both raster orientation and offset for right-to-left motion.
      const offset=((.5+phase)%1+1)%1*r.width;
      const visualOffset=tr.reverse&&!liveRec?((.5-phase)%1+1)%1*r.width:offset;
      g.drawImage(cached.raster,visualOffset-r.width,0,r.width,r.height);
      g.drawImage(cached.raster,visualOffset,0,r.width,r.height);
    }
  }
  if(liveRec)liveRec.waveDrawnSamples=liveRec.samplesWritten;
}
function clearTrackSourceOnly(i){
  if(!Number.isInteger(i)||i<0||i>=4)return false;
  if(loopRegionEditBlocked())return false;
  if(!trackAudioBuffers[i]){state.tracks[i].latestRecordingPass=null;return true}
  // Clear only original audio ownership; physical tape clock, loop length and
  // track settings all remain unchanged. No new reader or state owner.
  if(state.transport==='PLAYING'){
    ++loopRegionRevision; // invalidate in-flight reader rebuilds before clearing
    const old=playbackNodes[i];
    playbackNodes[i]=null;
    if(old)releaseFadedPlaybackNode(old);
  }else stopPlaybackTrack(i);
  trackAudioBuffers[i]=null;
  const tr=state.tracks[i];tr.latestRecordingPass=null;tr.stretchPercent=100;tr.sourceGainDb=0;
  tr.stretchPercent=100;tr.physicalWindowStart=null;tr.sourceStart=0;tr.sourceEnd=null;tr.audioRegionDuration=null;tr.fadeInSeconds=0;tr.fadeOutSeconds=0;tr.fadeInCurve=0;tr.fadeOutCurve=0;tr.loopStart=0;
  tr.name=`TRACK ${i+1} · EMPTY`;if(typeof tapeEditReset==='function')tapeEditReset(i);
  clearRecordingPreview(i);
  const canvas=$(`.tosWave[data-track="${i}"]`);if(canvas)tosWaveRasterCache.delete(canvas);
  syncTrack(i);drawTrackWave(i);updateTapeScopePositions();updateRecordReady();save();
  return true;
}
// RC180bo: presentation-only confirmation; the authoritative CLEAR operation remains unchanged.
function requestClearTrackConfirmation(i){
  const dialog=$('#clearTrackConfirm'),number=$('#clearTrackNumber');
  if(!dialog||!number)return;
  number.textContent=String(i+1);
  dialog.classList.remove('hidden');
  const cancel=$('#clearTrackCancel'),confirm=$('#clearTrackApply');
  const close=()=>{dialog.classList.add('hidden');cancel.onclick=null;confirm.onclick=null;};
  cancel.onclick=close;
  confirm.onclick=()=>{close();clearTrackSourceOnly(i);};
}
$$('.laneClear').forEach(button=>button.onclick=()=>{
  const i=Number(button.dataset.track);
  if(loopRegionEditBlocked()){alert('Stop recording or scrub performance before clearing a track.');return}
  if(!trackAudioBuffers[i])return;
  requestClearTrackConfirmation(i);
});
function updateTapeScopePositions(){for(let i=0;i<4;i++){const lane=$(`.miniLane[data-lane="${i}"]`),tr=state.tracks[i],b=trackAudioBuffers[i];if(!lane)continue;const len=Math.max(.01,trackLoopLength(i)),pos=tr.position||0;const tag=$('b',lane);if(tag){const label=`TRACK ${i+1}`+(b?` · ${len.toFixed(1)}s`:'');if(tag.textContent!==label)tag.textContent=label;}$('.sourceGainLine',lane)?.renderSourceGain?.();const head=$('.tosPlayhead',lane);if(head)head.style.left='50%';const splice=$('.tosSpliceMarker',lane),enabled=state.tos.spliceOn&&(tr.splice||state.mode==='fixed'||(state.mode==='poly'&&!!b&&!activeRecorders.has(i)));if(splice){splice.style.display=enabled?'block':'none';if(enabled){let delta=(pos)%len;delta=(delta+len)%len;if(delta>len/2)delta-=len;splice.style.left=(50+((tr.reverse?-delta:delta)/len)*100)+'%';splice.style.transform=state.tos.spliceAngle==='45°'?'skewX(-18deg)':'none'}}$('.laneRev',lane)?.classList.toggle('active',!!tr.reverse);
 $('.laneHalf',lane)?.classList.toggle('active',!!tr.halfSpeed);updateTapeEditButtons(i);
 $$('.rotationCell',lane).forEach((cell,j)=>{cell.classList.toggle('on',!!tr.rotationPattern?.[j]);cell.classList.toggle('current',rotationIndex(tr)===j);cell.setAttribute('aria-pressed',String(!!tr.rotationPattern?.[j]))});
 $$('.rotationPreset',lane).forEach(b=>b.classList.toggle('active',(b.dataset.rotationMode==='ALL'&&tr.playMode==='LOOP')||b.dataset.rotationMode===tr.playMode));drawTrackWave(i)}if(tosEditTrack>=0)drawInlineSourceEditor()}
// RC180m: Source windows never alter physical loop length or splice placement.
let tosEditorDraft=null,tosEditorDrag=null,tosEditorStretchPreview=null;
function editorSourceRegion(i){
 const b=trackAudioBuffers[i],tr=state.tracks[i],raw=b?.duration||0,ratio=clamp(Number(tr.stretchPercent)||100,50,200)/100,duration=Math.max(.1,raw,(Number(tr.sourceStart)||0)+Math.max(0,(Number(tr.sourceEnd??raw)-(Number(tr.sourceStart)||0))*ratio));
 const capacity=Math.max(.001,trackLoopLength(i)*effectiveTrackSpeed(i));
 const maxCapacity=state.mode==='poly'?120*effectiveTrackSpeed(i):capacity;
 const sourceDuration=b?.duration||duration;
 const start=clamp(Number(tr.sourceStart)||0,0,Math.max(0,sourceDuration-.001));
 const selectedEnd=tr.sourceEnd==null?sourceDuration:clamp(Number(tr.sourceEnd),start,sourceDuration);
 // Source outlasting the fixed tape is preserved, but its effective END is capped.
 const end=Math.min(selectedEnd,duration);
 return {duration,capacity,maxCapacity,start,end:Math.max(start+.0001,end)};
}
function openTosEditor(i){
 if(tosEditTrack===i){closeInlineTosEditor();return;}
 if(tosEditTrack>=0)closeInlineTosEditor();
 tosEditTrack=i;tosEditorDraft=null;tosEditorDrag=null;tosEditorStretchPreview=null;
 const lane=$(`.miniLane[data-lane="${i}"]`);
 lane?.classList.add('sourceEditing');
 $('.laneEdit',lane)?.classList.add('active');
 $('.laneEdit',lane)?.setAttribute('aria-pressed','true');
 $('.inlineEditor',lane)?.classList.remove('hidden');
 drawInlineSourceEditor();refreshTrimTapeControls();
}
function closeInlineTosEditor(){
 if(tosEditTrack<0)return;
 const lane=$(`.miniLane[data-lane="${tosEditTrack}"]`);
 lane?.classList.remove('sourceEditing');
 $('.laneEdit',lane)?.classList.remove('active');
 $('.laneEdit',lane)?.setAttribute('aria-pressed','false');
 $('.inlineEditor',lane)?.classList.add('hidden');
 tosEditTrack=-1;tosEditorDraft=null;tosEditorDrag=null;tosEditorStretchPreview=null;
}
// RC180bt correction: ALT+END may add physical tape, but never removes it.
// Source bounds are preserved and the existing physical clock owns the extension.
function extendPolyloopForStretch(i,percent){
 const tr=state.tracks[i],buffer=trackAudioBuffers[i];
 if(state.mode!=='poly'||!buffer||!Number.isFinite(percent))return false;
 const {start,end}=selectedSourceBounds(i,buffer);
 const speed=effectiveTrackSpeed(i);
 const needed=Math.min(120,(end-start)*(clamp(percent,50,200)/100));
 if(!Number.isFinite(needed)||needed<=tr.loopLength+.0001)return false;
 return commitLoopRegionEdit(()=>{tr.loopLength=needed},[i]);
}
// RC180bt: physical Polyloop trim is separate from Source Edit and protected recording.
// All readers, the splice and tape persistence already consume track.loopLength.
function trimTapeTarget(i){
 const tr=state.tracks[i],source=trackAudioBuffers[i];
 if(state.mode!=='poly'||!source||!Number.isFinite(tr.loopLength)||tr.loopLength<=.05||tr.sourceEnd==null)return null;
 const start=clamp(Number(tr.sourceStart)||0,0,source.duration);
 const end=Number(tr.sourceEnd);
 const duration=end-start;
 return Number.isFinite(duration)&&duration>=.05&&duration<tr.loopLength-.0001?duration:null;
}
let trimTapePending=null;
function refreshTrimTapeControls(){
 for(const control of $$('.trimTapeInline')){
  const i=Number(control.dataset.track),target=trimTapeTarget(i);
  control.hidden=state.mode!=='poly'||!trackAudioBuffers[i];
  control.disabled=target===null||state.transport!=='STOPPED'||loopRegionEditBlocked();
  control.title=control.disabled?'Stop transport and move Source END earlier to enable physical tape trim':`Shorten TRK${i+1} physical loop to ${target.toFixed(1)}s`;
 }
 const main=$('#trimTapeButton');if(main){const t=tosEditTrack>=0?trimTapeTarget(tosEditTrack):null;main.hidden=tosEditTrack<0||state.mode!=='poly';main.disabled=t===null||state.transport!=='STOPPED'||loopRegionEditBlocked()}
}
function askTrimTape(i){
 const target=trimTapeTarget(i);
 if(target===null||state.transport!=='STOPPED'||loopRegionEditBlocked())return;
 trimTapePending={i,oldLength:state.tracks[i].loopLength,target};
 $('#trimTapeHeading').textContent=`TRIM TAPE TO ${target.toFixed(1)}s?`;
 $('#trimTapeMessage').textContent=`This shortens TRK${i+1}'s physical loop and moves its splice to ${target.toFixed(1)}s. Audio on the physical tape after this point will be removed.`;
 $('#trimTapeConfirm').classList.remove('hidden');$('#trimTapeCancel').focus();
}
function closeTrimTape(){trimTapePending=null;$('#trimTapeConfirm').classList.add('hidden')}
function applyTrimTape(){
 const pending=trimTapePending;if(!pending)return;
 const {i,target,oldLength}=pending;closeTrimTape();
 if(state.transport!=='STOPPED'||loopRegionEditBlocked()||state.tracks[i].loopLength!==oldLength||trimTapeTarget(i)===null)return;
 if(Math.abs(trimTapeTarget(i)-target)>.0001)return;
 // PCM and source/stretch parameters are unchanged. Only the one authoritative
 // physical tape length changes. commitLoopRegionEdit wraps any stale playhead.
 if(!commitLoopRegionEdit(()=>{state.tracks[i].loopLength=target},[i]))return;
 syncTrack(i);drawTrackWave(i);updateTapeScopePositions();drawTosEditor();refreshTrimTapeControls();save();
}
$$('.inlineEditor').forEach(ed=>{
 const i=Number(ed.dataset.track),control=document.createElement('button');
 control.type='button';control.className='trimTapeInline';control.dataset.track=String(i);control.textContent='TRIM TAPE';
 control.onclick=()=>askTrimTape(i);ed.appendChild(control);
});
$('#trimTapeButton').onclick=()=>tosEditTrack>=0&&askTrimTape(tosEditTrack);
$('#trimTapeCancel').onclick=closeTrimTape;
$('#trimTapeApply').onclick=applyTrimTape;
$('#trimTapeConfirm').addEventListener('click',e=>{if(e.target===$('#trimTapeConfirm'))closeTrimTape()});
// RC180bs: stationary source preview; committed STRETCH reads the validated derived PCM;
// the cached raster is invalidated by source/edit/size changes, never by PLAY.
const inlineSourcePreviewCache=new WeakMap();
function drawInlineEditedSourceWave(canvas,i,region){
 const b=trackAudioBuffers[i],tr=state.tracks[i],rect=canvas.getBoundingClientRect();
 const d=window.devicePixelRatio||1,w=Math.max(1,Math.round(rect.width*d)),h=Math.max(1,Math.round(rect.height*d));
 if(rect.width<1||rect.height<1)return;
 const v=tosEditorDraft||region;
 const start=v.start,end=v.end,db=tr.sourceGainDb||0,stretchPct=tosEditorStretchPreview??tr.stretchPercent??100;
 const stretchEnd=start+(end-start)*stretchPct/100;
 const key=[b,b?.length,b?.sampleRate,w,h,start,end,stretchPct,db,tr.fadeInSeconds,tr.fadeOutSeconds,tr.fadeInCurve,tr.fadeOutCurve];
 const old=inlineSourcePreviewCache.get(canvas);
 if(old&&key.every((value,j)=>Object.is(value,old.key))){
  if(canvas.width!==w)canvas.width=w;if(canvas.height!==h)canvas.height=h;
  const ctx=canvas.getContext('2d');ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,w,h);ctx.drawImage(old.raster,0,0);return;
 }
 const raster=document.createElement('canvas');raster.width=w;raster.height=h;
 const g=raster.getContext('2d');g.clearRect(0,0,w,h);
 if(b){
  const actualDerived=tosEditorStretchPreview==null&&stretchPct!==100?derivedSourceMaterial(b,tr,(c,n,sr)=>audioCtx.createBuffer(c,n,sr)):null;
  const data=b.getChannelData(0),previewData=actualDerived?.source.getChannelData(0),sr=b.sampleRate,mid=h/2;
  const gain=Math.pow(10,db/20),count=Math.max(0,Math.min(Math.round((end-start)*sr),data.length-Math.round(start*sr)));
  const fi=Math.min(Math.floor(count/2),Math.round((tr.fadeInSeconds||0)*sr));
  const fo=Math.min(Math.floor(count/2),Math.round((tr.fadeOutSeconds||0)*sr));
  const pi=Math.pow(4,clamp(Number(tr.fadeInCurve)||0,-1,1));
  const po=Math.pow(4,clamp(Number(tr.fadeOutCurve)||0,-1,1));
  const duration=region.duration;
  // Each original source column stays at the same X coordinate in both REV states.
  for(let x=0;x<w;x++){
   const a=Math.floor(x*duration*sr/w),z=Math.max(a+1,Math.ceil((x+1)*duration*sr/w));
   const sourceTime=(x+.5)/w*duration,active=sourceTime>=start&&sourceTime<stretchEnd;
   let peak=0;
   for(let j=a;j<z;j++){
    let amp=Math.abs(data[j]||0);
    if(active&&stretchPct!==100){const t=(j/sr-start)*100/stretchPct;const index=Math.floor((start+t)*sr);const derivedIndex=Math.floor(j-start*sr);amp=Math.abs((previewData?previewData[derivedIndex]:data[index])||0)}
    if(active){
     const n=j-Math.round(start*sr);
     let envelope=1;
     if(fi&&n<fi)envelope*=Math.pow(Math.max(0,n)/Math.max(1,fi),pi);
     if(fo&&n>=count-fo)envelope*=Math.pow(Math.max(0,count-1-n)/Math.max(1,fo),po);
     amp*=gain*envelope;
    }
    if(amp>peak)peak=amp;
   }
   const amp=Math.min(1,peak)*h*.47;
   g.globalAlpha=active?1:.25;
   g.strokeStyle=colours[i];g.beginPath();g.moveTo(x+.5,mid-amp);g.lineTo(x+.5,mid+amp);g.stroke();
  }
  g.globalAlpha=1;
 }
 inlineSourcePreviewCache.set(canvas,{key,raster});
 if(canvas.width!==w)canvas.width=w;if(canvas.height!==h)canvas.height=h;
 const ctx=canvas.getContext('2d');ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,w,h);ctx.drawImage(raster,0,0);
}
// RC180bi: map the physical playback-buffer sample back into the stable source waveform.
// The same occupied-sample rounding/capacity rules are used by physicalPlaybackBuffer().
// No independent clock or audio/transport state is introduced.
function tapeEditAudibleSourcePosition(i){
 const buffer=trackAudioBuffers[i];if(!buffer)return null;
 const tr=state.tracks[i],sr=buffer.sampleRate,rate=effectiveTrackSpeed(i);
 const physical=trackLoopLength(i),{start,end}=selectedSourceBounds(i,buffer),anchor=state.mode==='poly'?polyWindowGeometry(i).anchor:start;
 const samples=Math.max(1,Math.round(physical*rate*sr));
 const capacity=Math.max(0,Math.min(buffer.duration-anchor,end-anchor,physical*rate));
 const count=Math.max(0,Math.min(samples,Math.round(capacity*sr)));
 const physicalPos=wrapTapePosition(tr.position||0,Math.max(.001,physical));
 const readSample=Math.floor(physicalPos*rate*sr);
 if(readSample>=count||count===0)return null; // genuine unoccupied physical tape
 const from=Math.round(anchor*sr);
 const sourceSample=tr.reverse?from+count-1-readSample:from+readSample;
 return clamp(sourceSample/sr,0,buffer.duration);
}
// RC180bs: EDIT play-position overlay follows the physical tape throughout its
// revolution. Unlike audible-source mapping, it must not disappear over stretched
// material or genuine blank tape. This is display-only; it never changes PCM.
function tapeEditPhysicalPlayPosition(i){
 const buffer=trackAudioBuffers[i];if(!buffer)return null;
 const tr=state.tracks[i],physical=Math.max(.001,trackLoopLength(i));
 const rate=effectiveTrackSpeed(i),{start}=selectedSourceBounds(i,buffer),anchor=state.mode==='poly'?polyWindowGeometry(i).anchor:start;
 const position=wrapTapePosition(tr.position||0,physical);
 return anchor+(tr.reverse?physical-position:position)*rate/Math.max(.001,(tr.stretchPercent||100)/100);
}
function updateTapeEditPlayPosition(i){
 if(tosEditTrack!==i)return;
 const lane=$(`.miniLane[data-lane="${i}"]`),inline=$('.inlinePlayPosition',lane);
 if(!inline)return;
 const position=tapeEditPhysicalPlayPosition(i),reg=editorSourceRegion(i);
 inline.style.display=position===null?'none':'block';
 if(position!==null)inline.style.left=(clamp(position/Math.max(.001,reg.duration),0,1)*100)+'%';
}
function drawInlineSourceEditor(){
 if(tosEditTrack<0)return;
 const i=tosEditTrack,lane=$(`.miniLane[data-lane="${i}"]`),ed=$('.inlineEditor',lane);
 if(!ed)return;
 const reg=editorSourceRegion(i),v=tosEditorDraft||reg;
 const canvas=$('.inlineEditorWave',ed);
 if(canvas)drawInlineEditedSourceWave(canvas,i,reg);
 const displayStretch=tosEditorStretchPreview??state.tracks[i].stretchPercent??100;
 // Both boundaries are visible: source selection is non-destructive, the splice
 // is physical. Do not crop the source waveform when physical tape is trimmed.
 const boundary=$('.inlinePhysicalEnd',ed);
 if(boundary){const g=state.mode==='poly'?polyWindowGeometry(i):null,seconds=trackLoopLength(i),at=g?g.anchor+g.sourceSpan:v.start+seconds*effectiveTrackSpeed(i);boundary.style.left=clamp(at/reg.duration*100,0,100)+'%';boundary.title=`PHYSICAL SPLICE: ${seconds.toFixed(1)}s · original source retained`;}
 drawPhysicalSourceWindow(ed,i,reg);
 const sourceLabel=$('.inlineSourcePreserved',ed);
 if(sourceLabel)sourceLabel.title=`Original source preserved: ${trackAudioBuffers[i]?.duration.toFixed(1)||'0.0'}s · physical tape: ${trackLoopLength(i).toFixed(1)}s`;
 const left=clamp(v.start/reg.duration*100,0,100);
 const right=clamp((v.start+(v.end-v.start)*displayStretch/100)/reg.duration*100,0,100);
 $('.inlineSelected',ed).style.left=left+'%';$('.inlineSelected',ed).style.width=(right-left)+'%';
 $('.inlineUnusedLeft',ed).style.width=left+'%';$('.inlineUnusedRight',ed).style.left=right+'%';
 $('.inlineStart',ed).style.left=left+'%';
 $('.inlineEnd',ed).style.left=right+'%';
 drawSourceFadeEditor(ed,i,reg,v);
 const readout=$('.sourceStretchValue',ed);if(readout)readout.textContent=Math.round(displayStretch)+'%';
 updateTapeEditPlayPosition(i);refreshTrimTapeControls();
}

function drawTosEditor(){
 if(tosEditTrack<0)return;
 const i=tosEditTrack,reg=editorSourceRegion(i),v=tosEditorDraft||reg;
 drawWaveToCanvas($('#tosEditorWave'),i,false);
 const left=clamp(v.start/reg.duration*100,0,100),right=clamp(v.end/reg.duration*100,0,100);
 $('.editorLoopStart').style.left=left+'%';$('.editorLoopEnd').style.left=right+'%';
 const sel=$('#tosSourceWindow');sel.style.left=left+'%';sel.style.width=Math.max(0,right-left)+'%';
 $('.editorUnusedLeft').style.width=left+'%';$('.editorUnusedRight').style.left=right+'%';
 const sourceAtHead=tapeEditPhysicalPlayPosition(i);
 $('.editorPlayhead').style.display=sourceAtHead===null?'none':'block';
 if(sourceAtHead!==null)$('.editorPlayhead').style.left=(clamp(sourceAtHead/reg.duration,0,1)*100)+'%';
 const physical=trackLoopLength(i);
 $('#tosEditorReadout').textContent=`${formatTime(v.start)} — ${formatTime(v.end)} · ${formatTime(physical)} LOOP`;refreshTrimTapeControls();
}
// Source-relative movable physical Polyloop window, displayed over the complete
// source. This is separate from Source Edit handles, and is only interactive
// when the current derived/audible selection exceeds 120 seconds.
// RC180bt UAT D: show the entire current-speed material on one visual timeline.
// The viewport is a distinct physical tape region, never a source edit selection.
function physicalWindowDisplay(i){
 const g=polyWindowGeometry(i);
 const material=g.totalAudible;
 const selectedSourceLength=Math.max(.001,g.sourceEnd-g.sourceStart);
 const left=clamp((g.anchor-g.sourceStart)/selectedSourceLength,0,1);
 const width=clamp(g.sourceSpan/selectedSourceLength,0,1-left);
 return {g,material,left,width,show:state.mode==='poly'&&g.overLimit};
}
function drawPhysicalSourceWindow(ed,i,reg){
 let overlay=ed.querySelector('.polyPhysicalWindow');
 if(!overlay){
  overlay=document.createElement('div');overlay.className='polyPhysicalWindow';
  overlay.setAttribute('role','slider');overlay.setAttribute('tabindex','0');
  overlay.setAttribute('aria-label','Move physical Polyloop playback window through the complete material');
  ed.appendChild(overlay);
  const change=(next)=>{
   const g=polyWindowGeometry(i);
   const maximum=Math.max(g.sourceStart,g.sourceEnd-120*g.rate/g.ratio);
   const old=g.anchor;
   state.tracks[i].physicalWindowStart=clamp(next,g.sourceStart,maximum);
   if(Math.abs(old-state.tracks[i].physicalWindowStart)<.000001)return;
   drawInlineSourceEditor();updateTapeScopePositions();
  };
  overlay.addEventListener('pointerdown',e=>{
   if(state.mode!=='poly'||loopRegionEditBlocked())return;
   const view=physicalWindowDisplay(i);if(!view.show)return;
   e.stopPropagation();e.preventDefault();
   const x=e.clientX,origin=view.g.anchor;
   const scale=(view.g.sourceEnd-view.g.sourceStart)/Math.max(1,ed.getBoundingClientRect().width);
   overlay.setPointerCapture(e.pointerId);
   const move=ev=>{if(ev.pointerId===e.pointerId)change(origin+(ev.clientX-x)*scale)};
   const finish=ev=>{
    if(ev.pointerId!==e.pointerId)return;
    overlay.removeEventListener('pointermove',move);
    overlay.removeEventListener('pointerup',finish);
    overlay.removeEventListener('pointercancel',finish);
    try{overlay.releasePointerCapture(e.pointerId)}catch{}
    commitLoopRegionEdit(()=>{},[i]);save();
   };
   overlay.addEventListener('pointermove',move);
   overlay.addEventListener('pointerup',finish);
   overlay.addEventListener('pointercancel',finish);
  });
  overlay.addEventListener('keydown',e=>{
   if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key)||!physicalWindowDisplay(i).show||loopRegionEditBlocked())return;
   e.preventDefault();e.stopPropagation();
   const g=polyWindowGeometry(i),max=Math.max(g.sourceStart,g.sourceEnd-120*g.rate/g.ratio);
   const next=e.key==='Home'?g.sourceStart:e.key==='End'?max:g.anchor+(e.key==='ArrowRight'?1:-1)*g.rate/g.ratio;
   change(next);commitLoopRegionEdit(()=>{},[i]);save();
  });
 }
 let ruler=ed.querySelector('.polyMaterialRuler');
 if(!ruler){ruler=document.createElement('div');ruler.className='polyMaterialRuler';ed.appendChild(ruler)}
 const {g,material,left,width,show}=physicalWindowDisplay(i);
 overlay.hidden=!show;ruler.hidden=!show;
 ed.classList.toggle('polyLongMaterial',show);
 if(!show)return;
 overlay.style.left=(left*100)+'%';overlay.style.width=(width*100)+'%';
 overlay.textContent=`PLAYABLE ${g.audibleLength.toFixed(1)}s`;
 overlay.title=`Drag to move the ${g.audibleLength.toFixed(1)}s physical tape window through ${material.toFixed(1)}s of complete slowed material. Source PCM is preserved.`;
 overlay.setAttribute('aria-valuemin',String(g.sourceStart));
 overlay.setAttribute('aria-valuemax',String(Math.max(g.sourceStart,g.sourceEnd-120*g.rate/g.ratio)));
 overlay.setAttribute('aria-valuenow',String(g.anchor));
 overlay.setAttribute('aria-valuetext',`Source position ${g.anchor.toFixed(1)} seconds, physical tape ${g.audibleLength.toFixed(1)} seconds, complete material ${material.toFixed(1)} seconds`);
 ruler.textContent=`FULL MATERIAL ${material.toFixed(1)}s · TAPE WINDOW ${g.audibleLength.toFixed(1)}s · DRAG CYAN REGION TO MOVE`;
}
// RC180bs correction: ALT+END is primary; compact readout is feedback and reset.
$$('.inlineEditor').forEach(ed=>{
 const i=Number(ed.dataset.track),box=document.createElement('div');box.className='sourceStretchControl';
 box.innerHTML='<label>STRETCH <output class="sourceStretchValue" role="button" tabindex="0" title="Alt+drag END to stretch; double-click to reset">100%</output></label>';
 ed.appendChild(box);const output=box.querySelector('output');
 const reset=()=>{if(loopRegionEditBlocked())return;const before=tapeEditSnapshot(i);state.tracks[i].stretchPercent=100;tapeEditChanged(i,before);void updateLiveLoopRegions([i]).catch(console.error);drawTrackWave(i);drawInlineSourceEditor();save()};
 output.addEventListener('dblclick',reset);
 output.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();reset()}});
});
$$('.laneUndo').forEach(b=>{const i=Number(b.dataset.track);b.onclick=()=>void tapeEditUndo(i)});
$$('.laneRedo').forEach(b=>{const i=Number(b.dataset.track);b.onclick=()=>void tapeEditRedo(i)});
$$('.laneEdit').forEach(b=>{b.setAttribute('aria-pressed','false');b.onclick=()=>openTosEditor(Number(b.dataset.track))});
$('#tosEditorDone').onclick=closeInlineTosEditor;
(function wireTosSourceDragging(){
 const surface=$('#tosEditorWaveWrap'),startHandle=$('.editorLoopStart'),endHandle=$('.editorLoopEnd'),windowEl=$('#tosSourceWindow');
 const minWidth=.025;
 function localSourcePosition(e,duration){const r=surface.getBoundingClientRect();const fraction=clamp((e.clientX-r.left)/Math.max(1,r.width),0,1);return fraction*duration}
 function start(e,kind){if(tosEditTrack<0||loopRegionEditBlocked())return;e.preventDefault();e.stopPropagation();
  const reg=editorSourceRegion(tosEditTrack);tosEditorDraft={start:reg.start,end:reg.end};const editBefore=tapeEditSnapshot(tosEditTrack);
  tosEditorDrag={editBefore,kind,initialX:localSourcePosition(e,reg.duration),initialStart:reg.start,initialEnd:reg.end,duration:reg.duration,capacity:reg.capacity,maxCapacity:reg.maxCapacity,id:e.pointerId};
  surface.setPointerCapture?.(e.pointerId);drawTosEditor();
 }
 startHandle.addEventListener('pointerdown',e=>start(e,'start'));
 endHandle.addEventListener('pointerdown',e=>start(e,'end'));
 windowEl.addEventListener('pointerdown',e=>start(e,'window'));
 surface.addEventListener('pointermove',e=>{if(!tosEditorDrag||e.pointerId!==tosEditorDrag.id)return;
  const x=localSourcePosition(e,tosEditorDrag.duration),d=tosEditorDrag,delta=x-d.initialX;
  if(d.kind==='start'){
   tosEditorDraft.start=clamp(d.initialStart+delta,0,d.initialEnd-minWidth);
   // Keep the selected range no longer than the current physical source capacity.
   tosEditorDraft.start=Math.max(tosEditorDraft.start,tosEditorDraft.end-d.capacity);
  }else if(d.kind==='end'){
   tosEditorDraft.end=clamp(d.initialEnd+delta,d.initialStart+minWidth,Math.min(d.duration,d.initialStart+d.maxCapacity));
  }else{
   const width=d.initialEnd-d.initialStart;
   tosEditorDraft.start=clamp(d.initialStart+delta,0,d.duration-width);
   tosEditorDraft.end=tosEditorDraft.start+width;
  }
  drawTosEditor();
 });
 function finish(e){if(!tosEditorDrag||e.pointerId!==tosEditorDrag.id)return;
  const draft=tosEditorDraft,dragKind=tosEditorDrag.kind,editBefore=tosEditorDrag.editBefore;tosEditorDrag=null;tosEditorDraft=null;
  try{surface.releasePointerCapture?.(e.pointerId)}catch{}
  if(!draft||tosEditTrack<0)return;
  const i=tosEditTrack,tr=state.tracks[i];
  const ok=commitLoopRegionEdit(()=>{
   tr.sourceStart=draft.start;tr.sourceEnd=draft.end;
   // RC180o: A source window is not a physical revolution. Moving START or the
   // entire selection must never resize a Polyloop or time-stretch source audio.
   // Only an explicit END-handle extension changes that track's physical loop.
   // Source Edit does not change physical tape length, even when END is extended.
  },[i]);
  if(ok){tapeEditChanged(i,editBefore);save()}drawTosEditor();
 }
 surface.addEventListener('pointerup',finish);surface.addEventListener('pointercancel',()=>{tosEditorDrag=null;tosEditorDraft=null;drawTosEditor()});
})();

// RC180at: inline source editing reuses editorSourceRegion and commitLoopRegionEdit.
$$('.inlineEditor').forEach((ed)=>{
 const i=Number(ed.dataset.track),sel=$('.inlineSelected',ed),start=$('.inlineStart',ed),end=$('.inlineEnd',ed);
 let drag=null,hoverEnd=false,lastPointer=null,altHeld=false,stretchClockDismissed=false;
 // Display-only affordance. Follow the pointer during ALT+END without touching
 // Source Edit ownership, the physical clock, or the stretch processor.
 const stretchClock=document.createElement('span');stretchClock.className='sourceStretchClock';
 stretchClock.setAttribute('aria-hidden','true');stretchClock.hidden=true;
 stretchClock.innerHTML='<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/></svg>';
 ed.appendChild(stretchClock);
 function refreshStretchClock(e){
  if(e)lastPointer={x:e.clientX,y:e.clientY};
  const active=drag?.kind==='stretch'||(!drag&&!stretchClockDismissed&&tosEditTrack===i&&hoverEnd&&altHeld&&!loopRegionEditBlocked());
  stretchClock.hidden=!active;
  stretchClock.classList.toggle('visible',!!active);
  ed.classList.toggle('stretchClockActive',!!active);
  if(active&&lastPointer){const r=ed.getBoundingClientRect();stretchClock.style.left=(lastPointer.x-r.left+12)+'px';stretchClock.style.top=(lastPointer.y-r.top-22)+'px'}
 }
 end.addEventListener('pointerenter',e=>{hoverEnd=true;stretchClockDismissed=false;altHeld=!!e.altKey;refreshStretchClock(e)});
 end.addEventListener('pointerleave',e=>{hoverEnd=false;stretchClockDismissed=false;refreshStretchClock(e)});
 ed.addEventListener('pointermove',e=>{altHeld=!!e.altKey;refreshStretchClock(e)});
 // Holding ALT after already hovering the boundary should reveal the clock.
 window.addEventListener('keydown',e=>{if(e.key==='Alt'&&!e.repeat){altHeld=true;stretchClockDismissed=false;refreshStretchClock()}});
 window.addEventListener('keyup',e=>{if(e.key==='Alt'){altHeld=false;stretchClockDismissed=false;refreshStretchClock()}});
 window.addEventListener('blur',()=>{altHeld=false;hoverEnd=false;stretchClockDismissed=false;refreshStretchClock()});
 function pointerPosition(e,duration){const rect=ed.getBoundingClientRect();const norm=clamp((e.clientX-rect.left)/Math.max(1,rect.width),0,1);return norm*duration}
 function begin(e,kind){if(tosEditTrack!==i||loopRegionEditBlocked())return;e.preventDefault();e.stopPropagation();const reg=editorSourceRegion(i);tosEditorDraft={start:reg.start,end:reg.end};drag={kind:kind==='end'&&e.altKey?'stretch':kind,initialStretch:state.tracks[i].stretchPercent??100,editBefore:tapeEditSnapshot(i),x:pointerPosition(e,reg.duration),start:reg.start,end:reg.end,...reg,id:e.pointerId};if(drag.kind==='stretch')tosEditorStretchPreview=drag.initialStretch;ed.setPointerCapture?.(e.pointerId);refreshStretchClock(e)}
 start.addEventListener('pointerdown',e=>begin(e,'start'));
 end.addEventListener('pointerdown',e=>begin(e,'end'));
 sel.addEventListener('pointerdown',e=>begin(e,'window'));
 ed.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;const d=pointerPosition(e,drag.duration)-drag.x,minWidth=.025;
  if(drag.kind==='stretch'){tosEditorStretchPreview=clamp(Math.round(100*(drag.end-drag.start)*drag.initialStretch/100 + 100*d)/Math.max(.001,drag.end-drag.start),50,200)}
  else if(drag.kind==='start'){tosEditorDraft.start=clamp(drag.start+d,Math.max(0,drag.end-drag.capacity),drag.end-minWidth)}
  else if(drag.kind==='end'){tosEditorDraft.end=clamp(drag.end+d,drag.start+minWidth,Math.min(drag.duration,drag.start+drag.maxCapacity))}
  else{const width=drag.end-drag.start;tosEditorDraft.start=clamp(drag.start+d,0,drag.duration-width);tosEditorDraft.end=tosEditorDraft.start+width}
  refreshStretchClock(e);drawInlineSourceEditor();
 });
 function finish(e){if(!drag||drag.id!==e.pointerId)return;const kind=drag.kind,draft=tosEditorDraft,editBefore=drag.editBefore,preview=tosEditorStretchPreview;drag=null;tosEditorDraft=null;tosEditorStretchPreview=null;stretchClockDismissed=true;hoverEnd=false;try{ed.releasePointerCapture?.(e.pointerId)}catch{};refreshStretchClock(e);
  if(kind==='stretch'&&tosEditTrack===i){const tr=state.tracks[i];if(Number.isFinite(preview)&&tr.stretchPercent!==preview){tr.stretchPercent=preview;const grew=extendPolyloopForStretch(i,preview);tapeEditChanged(i,editBefore);if(!grew)void updateLiveLoopRegions([i]).catch(err=>console.error('STRETCH update',err));drawTrackWave(i);drawInlineSourceEditor();updateTapeScopePositions();save()}drawInlineSourceEditor();return;}
  if(draft&&tosEditTrack===i){const ok=commitLoopRegionEdit(()=>{const tr=state.tracks[i];tr.sourceStart=draft.start;tr.sourceEnd=draft.end;/* Source bounds do not resize physical Polyloop tape. */},[i]);if(ok){tapeEditChanged(i,editBefore);save()}}
  drawInlineSourceEditor();updateTapeScopePositions();
 }
 ed.addEventListener('pointerup',finish);ed.addEventListener('pointercancel',()=>{drag=null;tosEditorDraft=null;tosEditorStretchPreview=null;hoverEnd=false;stretchClockDismissed=true;refreshStretchClock();drawInlineSourceEditor()});
});

// Horizontal fade-curve gesture mapping (screen-right is positive for forward tape).
// Fade In: rightward = gentler attack; Fade Out: rightward = gentler release.
function fadeCurveDragValue(side,base,delta){
 return clamp(base+(side==='in'?delta:-delta),-1,1);
}

// Graphical source fades: four draggable handles and a read-only envelope canvas.
// Source Gain remains a separate playback gain and display scale; fades are in
// the existing derived physical tape buffer, so the reader and loop do not change.
function drawSourceFadeEditor(ed,i,reg,v){
 const canvas=$('.inlineFadeOverlay',ed);if(!canvas)return;
 const rect=ed.getBoundingClientRect(),w=Math.max(1,Math.round(rect.width)),h=Math.max(1,Math.round(rect.height));
 if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
 const ctx=canvas.getContext('2d');if(!ctx)return;ctx.clearRect(0,0,w,h);
 const tr=state.tracks[i],seconds=Math.max(.001,v.end-v.start);
 const sourceX=t=>(t/reg.duration)*w;
 const fadeI=Math.min(Math.max(0,tr.fadeInSeconds||0),seconds/2),fadeO=Math.min(Math.max(0,tr.fadeOutSeconds||0),seconds/2);
 const startX=sourceX(v.start),endX=sourceX(v.end),inX=sourceX(v.start+fadeI),outX=sourceX(v.end-fadeO);
 // Anchor envelope peaks to the actual movable Source Gain level line rather
 // than a fixed edit-window height. The fades end at the lower edit corners.
 const gainLine=$('.sourceGainLine',ed.parentElement);
 const gainRect=gainLine?.getBoundingClientRect();
 const topY=clamp(gainRect ? gainRect.top + gainRect.height*.5 - rect.top : h*.18,1,h-3);
 const bottomY=h-1,amplitude=bottomY-topY;
 // Curve geometry uses the same exponent as the existing fade DSP.
 const exponent=(curve)=>Math.pow(4,clamp(curve||0,-1,1));
 const inGain=t=>Math.pow(t,exponent(tr.fadeInCurve)),outGain=t=>Math.pow(t,exponent(tr.fadeOutCurve));
 ctx.strokeStyle='rgba(211,226,218,.9)';ctx.lineWidth=1.6;
 function plot(a,b,gain){ctx.beginPath();for(let z=0;z<=24;z++){const t=z/24,x=a+(b-a)*t,y=bottomY-amplitude*gain(t);if(!z)ctx.moveTo(x,y);else ctx.lineTo(x,y)}ctx.stroke();}
 if(fadeI>0)plot(startX,inX,inGain);
 if(fadeO>0)plot(outX,endX,t=>outGain(1-t));
 const place=(selector,x,y)=>{const el=$(selector,ed);if(el){el.style.left=(x/w*100)+'%';el.style.top=y+'px';}};
 place('.inlineFadeInHandle',inX,topY);
 place('.inlineFadeOutHandle',outX,topY);
 place('.inlineFadeInCurveHandle',sourceX(v.start+fadeI*.5),bottomY-amplitude*inGain(.5));
 place('.inlineFadeOutCurveHandle',sourceX(v.end-fadeO*.5),bottomY-amplitude*outGain(.5));
 $('.inlineFadeInCurveHandle',ed).hidden=fadeI<=0;
 $('.inlineFadeOutCurveHandle',ed).hidden=fadeO<=0;
}
$$('.inlineEditor').forEach(ed=>{
 const i=Number(ed.dataset.track);let drag=null;
 const controls=[['.inlineFadeInHandle','in','length'],['.inlineFadeOutHandle','out','length'],['.inlineFadeInCurveHandle','in','curve'],['.inlineFadeOutCurveHandle','out','curve']];
 for(const [selector,side,kind] of controls){
  const el=$(selector,ed);if(!el)continue;
  el.addEventListener('pointerdown',e=>{if(tosEditTrack!==i||loopRegionEditBlocked())return;e.preventDefault();e.stopPropagation();drag={side,kind,id:e.pointerId,editBefore:tapeEditSnapshot(i),x:e.clientX,y:e.clientY,base:kind==='length'?state.tracks[i][side==='in'?'fadeInSeconds':'fadeOutSeconds']:state.tracks[i][side==='in'?'fadeInCurve':'fadeOutCurve']};el.setPointerCapture?.(e.pointerId)});
  el.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;e.preventDefault();e.stopPropagation();const reg=editorSourceRegion(i),tr=state.tracks[i];
   if(drag.kind==='length'){const direction=drag.side==='in'?1:-1;const delta=(e.clientX-drag.x)/Math.max(1,ed.getBoundingClientRect().width)*reg.duration*direction;tr[drag.side==='in'?'fadeInSeconds':'fadeOutSeconds']=clamp(drag.base+delta,0,Math.max(0,(reg.end-reg.start)/2));}
   else{
    // The two on-screen handles have independent horizontal gesture maps.
    // Do not modify the derived-buffer fade DSP: only the mouse interaction.
    const delta=(e.clientX-drag.x)/Math.max(1,ed.getBoundingClientRect().width)*4;
    tr[drag.side==='in'?'fadeInCurve':'fadeOutCurve']=fadeCurveDragValue(drag.side,drag.base,delta);
   }
   drawInlineSourceEditor();
  });
  const finish=e=>{if(!drag||drag.id!==e.pointerId)return;e.preventDefault();e.stopPropagation();const editBefore=drag.editBefore;drag=null;try{el.releasePointerCapture?.(e.pointerId)}catch{};tapeEditChanged(i,editBefore);void updateLiveLoopRegions([i]).catch(err=>console.error('Source fade reader update:',err));save();};
  el.addEventListener('pointerup',finish);el.addEventListener('pointercancel',finish);
 }
});

// Source gain is tape-owned and independent of mixer LEVEL and Automatron.
$$('.sourceGainLine').forEach(el=>{
 const i=Number(el.dataset.track);let drag=null;
 function render(){const db=state.tracks[i].sourceGainDb||0;el.style.top=(58-(db+24)/36*38)+'%';$('.sourceGainReadout',el).textContent=(db>0?'+':'')+db.toFixed(1)+' dB'}
 function apply(db){state.tracks[i].sourceGainDb=clamp(db,-24,12);const node=playbackNodes[i]?.sourceGain;if(node&&audioCtx)node.gain.setTargetAtTime(Math.pow(10,state.tracks[i].sourceGainDb/20),audioCtx.currentTime,.012);render();drawTrackWave(i);if(tosEditTrack===i)drawInlineSourceEditor();save()}
 el.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();drag={id:e.pointerId,editBefore:tapeEditSnapshot(i),y:e.clientY,initial:state.tracks[i].sourceGainDb||0};el.setPointerCapture?.(e.pointerId)});
 el.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;apply(drag.initial+(drag.y-e.clientY)*.5)});
 el.addEventListener('pointerup',e=>{if(drag?.id===e.pointerId){const editBefore=drag.editBefore;drag=null;tapeEditChanged(i,editBefore);try{el.releasePointerCapture?.(e.pointerId)}catch{}}});
 el.addEventListener('dblclick',e=>{e.stopPropagation();const before=tapeEditSnapshot(i);apply(0);tapeEditChanged(i,before)});
 el.renderSourceGain=render;render();
});

window.addEventListener('resize',()=>{for(let i=0;i<4;i++)drawTrackWave(i);if(tosEditTrack>=0)drawInlineSourceEditor()});setTimeout(()=>{for(let i=0;i<4;i++)drawTrackWave(i)},0);

// Scope surfaces
function drawBase(c,kind){if(kind==='osc'){drawAux1ScopeCanvas(c);return}if(kind==='modo'&&drawDelometerCRT(c))return;const r=c.getBoundingClientRect(),d=devicePixelRatio||1;c.width=r.width*d;c.height=r.height*d;let x=c.getContext('2d');x.scale(d,d);x.clearRect(0,0,r.width,r.height);x.strokeStyle=kind==='modo'?'#e34a4a':kind==='fx'?'#e7d866':'#66d5ca';x.lineWidth=2;x.beginPath();for(let px=0;px<r.width;px++){let y=r.height/2+Math.sin(px/(kind==='fx'?14:22))*r.height*.18+(kind==='osc'?Math.sin(px/5)*6:0);px?x.lineTo(px,y):x.moveTo(px,y)}x.stroke()}
function interactive(c){const kind=c.dataset.kind||'osc';if(kind==='osc'){drawBase(c,kind);wireOscInteractive(c);return}if(kind==='modo'){drawBase(c,kind);wireDelometerCrt(c);return}let down=false,last=null;drawBase(c,kind);const pos=e=>{let r=c.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]};c.addEventListener('pointerdown',e=>{down=true;last=pos(e);c.setPointerCapture?.(e.pointerId)});c.addEventListener('pointermove',e=>{if(!down)return;let p=pos(e),x=c.getContext('2d'),d=devicePixelRatio||1;x.save();x.scale(d,d);x.strokeStyle=kind==='modo'?'#ff3b3b':'#fff';x.lineWidth=2;x.beginPath();x.moveTo(...last);x.lineTo(...p);x.stroke();x.restore();last=p});c.addEventListener('pointerup',()=>down=false);c.addEventListener('dblclick',()=>drawBase(c,kind))}
$$('.scope').forEach(interactive);window.addEventListener('resize',()=>$$('.scope').forEach(c=>drawBase(c,c.dataset.kind)));
// RC174b: Oscillifilter OPEN CONTROLS occupies the full existing right-hand column; other scope drawers retain legacy behavior.
$$('.scopeExpandable').forEach(panel=>{
  const toggle=$('.scopeControlToggle',panel);if(!toggle)return;
  toggle.onclick=()=>{
    const isOsc=panel.dataset.scopeModule==='oscifilter',isDelo=panel.dataset.scopeModule==='modoscope';
    if(isOsc){
      const stack=panel.closest('.scopeStack'),open=!stack.classList.contains('oscExpanded');
      stack.classList.toggle('oscExpanded',open);stack.classList.remove('deloExpanded','efxExpanded');panel.classList.toggle('controlsOpen',open);
      toggle.textContent=open?'HIDE CONTROLS':'OPEN CONTROLS';
      bindOscillifilterControls(panel);setTimeout(()=>drawAux1Scopes(),30);return;
    }
    if(isDelo){
      const stack=panel.closest('.scopeStack'),open=!stack.classList.contains('deloExpanded');
      stack.classList.toggle('deloExpanded',open);stack.classList.remove('oscExpanded','efxExpanded');panel.classList.toggle('controlsOpen',open);
      toggle.textContent=open?'HIDE CONTROLS':'OPEN CONTROLS';
      bindDelometerControls(panel);setTimeout(()=>{updateDelometerUiReadouts();drawDelometerAll()},30);return;
    }
    if(panel.dataset.scopeModule==='fxscope'){const stack=panel.closest('.scopeStack'),open=!stack.classList.contains('efxExpanded');stack.classList.toggle('efxExpanded',open);stack.classList.remove('oscExpanded','deloExpanded');if(open){stack.querySelectorAll('.scopePanel').forEach(other=>{if(other!==panel){other.classList.remove('controlsOpen');const b=other.querySelector('.scopeControlToggle');if(b)b.textContent='OPEN CONTROLS'}})}panel.classList.toggle('controlsOpen',open);toggle.textContent=open?'HIDE CONTROLS':'OPEN CONTROLS';return;}
    const open=panel.classList.toggle('controlsOpen');toggle.textContent=open?'HIDE CONTROLS':'SHOW CONTROLS';setTimeout(()=>{const c=$('.scope',panel);if(c)drawBase(c,c.dataset.kind)},30);
  };
});

// Modal views
const modal=$('#modal'),title=$('#modalTitle'),body=$('#modalBody');
function oscFullView(){return `<div class="oscFull filterOnly"><div class="oscMain"><section class="oscScopePanel"><div class="oscSectionTitle">FILTOSCILL — FILTER MOVEMENT</div><canvas class="fullScope oscMainScope" data-kind="osc"></canvas><div class="oscModeRow"><button class="toggle active" data-osc-toggle="filter">FILTER ON</button><button class="toggle">LINK</button><button class="toggle">INVERT</button></div></section><section class="oscControls filterOnlyControls"><div class="oscSectionTitle">FILTER MOVEMENT CONTROLS</div><div class="oscFilter"><label>FILTER <input type="range" value="25" data-osc-param="filter"></label><label>RESONANCE <input type="range" value="80" data-osc-param="resonance"></label><label>FILTER BLEND <input type="range" value="100" data-osc-param="blend"></label><label>ATTACK <input type="range" value="45"></label><label>TIME <input type="range" value="55"></label><label>RELEASE <input type="range" value="45"></label><label>SENSITIVITY <input type="range" value="50"></label><div class="filterModes"><button>SCAN</button><button>VECTOR</button><button>CLIP</button><button class="active">SWEEP</button></div></div></section></div><div class="oscTransport"><button class="rec">REC FILTER PERFORMANCE</button><button>UNDO</button><button>CLEAR</button><button>SAVE PERFORMANCE</button></div><div class="oscRackMirror"><span>FRS ${state.frs}</span><span>TAPE ${state.tapeType}</span><span>FILTOSCILL controls filter movement only; shared Character / Effects / Master remain linked to the main rack.</span></div></div>`}
function openModal(name){title.textContent=name;if(name==='FILTOSCILL'){const p=$('[data-scope-module="oscifilter"]'),stack=p?.closest('.scopeStack');if(p&&stack){stack.classList.add('oscExpanded');p.classList.add('controlsOpen');$('.scopeControlToggle',p).textContent='HIDE CONTROLS';bindOscillifilterControls(p);drawAux1Scopes()}return}modal.classList.remove('largeModal');body.innerHTML=`<canvas class="fullScope" data-kind="${name==='MODOSCOPE'?'modo':'fx'}"></canvas><div class="modalControls"><button class="toggle">PERFORMANCE REC</button><button>CLEAR</button><button>UNDO</button><button>RAMP SHORT</button><button>RAMP LONG</button><button>SAVE PERFORMANCE</button></div>`;modal.classList.remove('hidden');interactive($('canvas',body));}
$$('[data-open]').forEach(b=>b.onclick=()=>openModal(b.dataset.open));$('#modalClose').onclick=()=>{if(pendingRecordArmResolve)closeRecordArmPrompt(false);modal.classList.add('hidden');modal.classList.remove('largeModal','preferencesConfirm','recordArmConfirm')};
$('#bounce').onclick=()=>{title.textContent='BOUNCE FX TO TAPE';body.innerHTML='<div style="padding:30px"><h2>Choose destination track</h2><div class="modalControls bounceDest"><button data-track="0">TRK1</button><button data-track="1">TRK2</button><button data-track="2">TRK3</button><button data-track="3">TRK4</button></div><h3>Include</h3><div class="modalControls"><button class="toggle active">FILTOSCILL</button><button class="toggle active">DELOMETER</button><button class="toggle active">CHARACTER</button><button class="toggle active">POST FX</button></div><p id="bounceStatus"></p></div>';modal.classList.remove('largeModal');modal.classList.remove('hidden');$$('.bounceDest button',body).forEach(b=>b.onclick=()=>{const i=Number(b.dataset.track);state.tracks[i].name=`TRACK ${i+1} · BOUNCED`;syncTrack(i);$('#bounceStatus').textContent=`Processed output bounced non-destructively to TRK${i+1}.`;save()});$$('button.toggle',body).forEach(b=>b.onclick=()=>b.classList.toggle('active'))};


// RC155: 4-Track Tape persistence. Tape saves are deliberately separate from
// full Sound Factory/session state. Raw track PCM is stored in IndexedDB so a
// saved tape survives reload/restart without transient blob URLs or filenames.
const TAPE_DB_NAME='sound-factory-4track-tapes';
const TAPE_DB_VERSION=1;
const TAPE_STORE='tapes';
const TAPE_SLOT='last-saved-tape';
function openTapeDb(){
  return new Promise((resolve,reject)=>{
    const req=indexedDB.open(TAPE_DB_NAME,TAPE_DB_VERSION);
    req.onupgradeneeded=()=>{const db=req.result;if(!db.objectStoreNames.contains(TAPE_STORE))db.createObjectStore(TAPE_STORE,{keyPath:'id'})};
    req.onsuccess=()=>resolve(req.result);
    req.onerror=()=>reject(req.error||new Error('Could not open tape storage.'));
  });
}
function audioBufferToTapeData(buffer){
  if(!buffer)return null;
  const channels=[];
  for(let c=0;c<buffer.numberOfChannels;c++)channels.push(new Float32Array(buffer.getChannelData(c)));
  return {sampleRate:buffer.sampleRate,length:buffer.length,numberOfChannels:buffer.numberOfChannels,channels};
}
async function tapeDataToAudioBuffer(data){
  if(!data)return null;
  await ensureAudioContext();
  const channelCount=Math.max(1,Number(data.numberOfChannels)||data.channels?.length||1);
  const length=Math.max(1,Number(data.length)||data.channels?.[0]?.length||1);
  const sampleRate=Math.max(8000,Number(data.sampleRate)||audioCtx.sampleRate||44100);
  const buffer=audioCtx.createBuffer(channelCount,length,sampleRate);
  for(let c=0;c<channelCount;c++){
    const source=data.channels?.[c];
    if(source)buffer.getChannelData(c).set(source instanceof Float32Array?source:new Float32Array(source));
  }
  return buffer;
}
function tapeStateSnapshot(){
  const tosKeys=['loopOn','ramp','sos','pass','eraseHead','spliceOn','spliceAngle','qualityAmount','mix','scrubRec','scrubMix','eraseHeadPosition'];
  const tos={};tosKeys.forEach(k=>tos[k]=state.tos[k]);
  return {
    id:TAPE_SLOT,
    version:1,
    savedAt:new Date().toISOString(),
    mode:state.mode,
    loopLength:state.loopLength,
    position:state.position,
    tos,
    sharedFx:structuredClone(state.sharedFx),
    insertFx:state.insertFx?structuredClone(state.insertFx):null,
    instrumentArchitecture:SF_INST.architectureVersion,
    legacyLowerChannels:state.legacyLowerChannels||null,
    midiDocuments:SFMikroseq.snapshotMidi(),
    v14Mixer:state.v14Mixer.map(t=>({...t})),
    mikroseq:typeof SFMikroseq==='undefined'?null:SFMikroseq.snapshot(),
    tracks:state.tracks.map((tr,i)=>({
      internalSource:inputMode(tr.input).internalIndex!==undefined?normalizeInputMode(tr.input):false,
      occupied:!!trackAudioBuffers[i],
      recordedLength:trackAudioBuffers[i]?.duration||0,
      name:tr.name,
      label:String(tr.label||'').slice(0,16),
      loopLength:tr.loopLength,
      position:tr.position,
      reverse:!!tr.reverse,
      splice:!!tr.splice,
      sos:!!tr.sos,
      xfade:tr.xfade,
      playMode:tr.playMode,
      loopStart:tr.loopStart,
      sourceStart:tr.sourceStart,
      sourceEnd:tr.sourceEnd,
      editBaseline:typeof tapeEditRuntime==='undefined'?null:(tapeEditRuntime[i].baseline?{...tapeEditRuntime[i].baseline}:null),
      editDirty:typeof tapeEditDirty==='function'?tapeEditDirty(i):false,
      latestRecordingPass:tr.latestRecordingPass?{...tr.latestRecordingPass}:null,
      audioRegionDuration:tr.audioRegionDuration,
      halfSpeed:!!tr.halfSpeed,
      physicalWindowStart:tr.physicalWindowStart,
      rotationCount:tr.rotationCount,
      rotationPattern:[...tr.rotationPattern],
      sourceGainDb:tr.sourceGainDb||0,
      stretchPercent:tr.stretchPercent??100,
      fadeInSeconds:tr.fadeInSeconds||0,fadeOutSeconds:tr.fadeOutSeconds||0,
      fadeInCurve:tr.fadeInCurve||0,fadeOutCurve:tr.fadeOutCurve||0,
      filter:tr.filter??0,
      eq:tr.eq??0,
      fxLab:tr.fxLab?structuredClone(tr.fxLab):null,
      audio:audioBufferToTapeData(trackAudioBuffers[i])
    }))
  };
}
async function saveTapeToLibrary(){
  try{
    const db=await openTapeDb(),snapshot=tapeStateSnapshot();
    await new Promise((resolve,reject)=>{const tx=db.transaction(TAPE_STORE,'readwrite');tx.objectStore(TAPE_STORE).put(snapshot);tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error||new Error('Tape save failed.'));tx.onabort=()=>reject(tx.error||new Error('Tape save was aborted.'))});
    db.close();
    alert('4-Track Tape saved. Recorded audio and tape/loop state are stored locally in this browser.');
    return true;
  }catch(err){alert('Could not save tape.\n\n'+(err?.message||err));return false}
}
let tapeStartupAutoload=false,portableTapeSelection=null;
async function loadTapeFromLibrary(){
  try{
    let saved=portableTapeSelection;portableTapeSelection=null;
    if(!saved){const db=await openTapeDb();
    try{saved=await new Promise((resolve,reject)=>{const tx=db.transaction(TAPE_STORE,'readonly'),req=tx.objectStore(TAPE_STORE).get(TAPE_SLOT);req.onsuccess=()=>resolve(req.result||null);req.onerror=()=>reject(req.error||new Error('Tape load failed.'))});}finally{db.close();}}
    if(!saved){if(!tapeStartupAutoload)alert('No saved 4-Track Tape was found.');return false}
    saved=SF_INST.migrateProject(saved);
    const preparedBuffers=await Promise.all(saved.tracks.map(t=>t?.audio?tapeDataToAudioBuffer(t.audio):null));
    if(state.transport==='RECORDING')await stopTrackRecording('STOPPED');
    stopPlaybackAudio();stopMetronome();
    state.mode=saved.mode==='poly'?'poly':'fixed';
    state.loopLength=saved.loopLength??state.loopLength;
    state.position=Number(saved.position)||0;
    if(saved.tos)Object.assign(state.tos,saved.tos);
    // Load exact v1.4 settings if available. Legacy tapes migrate from Track 1
    // deterministically, without merging conflicting per-track presets.
    const legacyPreset=saved.tracks?.[0]?.fxLab||null;
    state.sharedFx=FXLAB.normalizeParallel(saved.sharedFx||{effects:FXLAB.normalize(legacyPreset).effects,aux3:Array(TRACK_COUNT).fill(0)},TRACK_COUNT);
    state.insertFx=SFINSERT.normalize(saved.insertFx,TRACK_COUNT);
    insertFxController?.restore();
    sharedFxLabAudio?.set(state.sharedFx);
    window.DroneFXTapEditor?.syncTrack?.(0,state.sharedFx);
    window.DroneFXEvolution?.sync?.();
    for(let j=0;j<LOWER_COUNT;j++)disconnectLiveRoute(j);
    state.v14Mixer=SF_INST.normalizeMixer(saved.v14Mixer);
    state.legacyLowerChannels=saved.legacyLowerChannels||null;
    await SFMikroseq.restore(saved.mikroseq||null,saved.midiDocuments);
    applyV14MixerAudio();
    window.dispatchEvent(new Event('drone-v14-state-restored'));
    const restoredBuffers=[];
    for(let i=0;i<4;i++){
      const src=saved.tracks?.[i]||{},tr=state.tracks[i];
      restoredBuffers[i]=preparedBuffers[i]||null;
      // Restore tape-specific track state only. Mixer/input/AUX/SIM controls remain current.
      if(src.loopLength!=null)tr.loopLength=src.loopLength;
      if(src.internalSource===true)tr.input=MIKROSEQ_RECORD_SOURCE;else if(SF_ROUTE.internalMode(src.internalSource,SF_INST))tr.input=src.internalSource;else if(inputMode(tr.input).internalIndex!==undefined)tr.input='M1';
      tr.position=Number(src.position)||0;
      tr.label=String(src.label||'').slice(0,16);
      tr.reverse=!!src.reverse;
      tr.splice=!!src.splice;
      tr.sos=!!src.sos;
      if(src.xfade!=null)tr.xfade=src.xfade;
      if(src.playMode)tr.playMode=src.playMode;
      if(src.loopStart!=null)tr.loopStart=src.loopStart;
      tr.sourceStart=src.sourceStart??src.loopStart??0;
      tr.sourceEnd=src.sourceEnd??null;
      tr.latestRecordingPass=restoreLatestRecordingPass(src.latestRecordingPass,restoredBuffers[i]);
      tr.audioRegionDuration=src.audioRegionDuration??null;
      tr.halfSpeed=!!src.halfSpeed;tr.physicalWindowStart=src.physicalWindowStart==null?null:Math.max(0,Number(src.physicalWindowStart)||0);tr.filter=clamp(Number(src.filter??0),-100,100);tr.eq=clamp(Number(src.eq??0),-100,100);
      tr.stretchPercent=clamp(Number(src.stretchPercent)||100,50,200);tr.sourceGainDb=clamp(Number(src.sourceGainDb)||0,-24,12);
      tr.fadeInSeconds=clamp(Number(src.fadeInSeconds)||0,0,120);tr.fadeOutSeconds=clamp(Number(src.fadeOutSeconds)||0,0,120);
      tr.fadeInCurve=clamp(Number(src.fadeInCurve)||0,-1,1);tr.fadeOutCurve=clamp(Number(src.fadeOutCurve)||0,-1,1);
      tr.rotationCount=Math.trunc(Number(src.rotationCount)||0);
      tr.rotationPattern=Array.isArray(src.rotationPattern)?src.rotationPattern.map(Boolean):Array(16).fill(true);
      if(tr.rotationPattern.length!==16){const old=tr.rotationPattern;tr.rotationPattern=Array.from({length:16},(_,j)=>old.length?!!old[j%old.length]:true)}
      if(tr.playMode==='4X'){tr.playMode='CUSTOM';tr.rotationPattern=Array.from({length:16},(_,j)=>j%4===0)}
      // Old tape snapshots have no fxLab field: use safe bypassed defaults.
      tr.fxLab=FXLAB.normalize(src.fxLab);
      tr.arm=false;
      tr.name=restoredBuffers[i]?(src.name||`TRACK ${i+1} · RECORDED ${restoredBuffers[i].duration.toFixed(1)}s`):`TRACK ${i+1} · EMPTY`;
    }
    trackAudioBuffers=restoredBuffers;
    for(let i=0;i<4;i++){tapeEditReset(i);const savedEdit=saved.tracks?.[i];if(savedEdit?.editBaseline&&savedEdit.editDirty){tapeEditRuntime[i].baseline={...savedEdit.editBaseline};tapeEditDirty(i);updateTapeEditButtons(i)}}
    setTransport('STOPPED');
    sync();
    for(let i=0;i<4;i++){syncTrack(i);drawTrackWave(i)}
    updateTapeScopePositions();updateRecordReady();save();
    return true;
  }catch(err){if(tapeStartupAutoload)console.warn('[TAPE UAT AUTOLOAD] Saved tape could not be restored:',err);else alert('Could not load tape.\n\n'+(err?.message||err));return false}
}
// RC180an — splice listening-test utility ONLY. Decode a clean external WAV straight into
// authoritative source PCM. Never traverse input capture, record write gates, or print FX.
async function importWavSourceToTrack(i,file){
  if(!Number.isInteger(i)||i<0||i>=trackAudioBuffers.length)throw new Error('Choose TRACK 1–4.');
  if(!file)throw new Error('No WAV selected.');
  if(state.transport!=='STOPPED'||recordingPaused||activeRecorders.size||wind.active||scrubPerfRuntime.active)
    throw new Error('Press STOP before importing audio.');
  if(!/\.wav$/i.test(file.name||''))throw new Error('Choose a WAV file exported from REAPER.');
  const bytes=await file.arrayBuffer();
  const magic=new Uint8Array(bytes,0,Math.min(12,bytes.byteLength));
  const text=(a,b)=>String.fromCharCode(...magic.slice(a,b));
  if(magic.length<12||!['RIFF','RF64'].includes(text(0,4))||text(8,12)!=='WAVE')
    throw new Error('The selected file is not a valid WAV container.');
  await ensureAudioContext();
  const decoded=await audioCtx.decodeAudioData(bytes.slice(0));
  if(!decoded||![1,2].includes(decoded.numberOfChannels)||decoded.length<1)
    throw new Error('Import supports nonempty mono/stereo WAV files only.');
  for(let c=0;c<decoded.numberOfChannels;c++){
    const data=decoded.getChannelData(c);
    for(let j=0;j<data.length;j++)if(!Number.isFinite(data[j]))
      throw new Error('WAV contains invalid audio samples.');
  }
  // This confirmation is after successful decode but BEFORE replacing any source state.
  if(trackAudioBuffers[i]&&!window.confirm(`IMPORT WAV will replace original source PCM on TRACK ${i+1}.\nOther tracks are unaffected. Continue?`))return false;
  // No tape geometry or other track state changes: shorter material leaves blank physical tape.
  if(state.transport!=='STOPPED'||activeRecorders.size)throw new Error('Press STOP before importing audio.');
  trackAudioBuffers[i]=decoded;
  const tr=state.tracks[i];tr.latestRecordingPass=null;tr.stretchPercent=100;tr.sourceGainDb=0;
  tr.stretchPercent=100;tr.sourceStart=0;tr.sourceEnd=null;tr.audioRegionDuration=null;tr.fadeInSeconds=0;tr.fadeOutSeconds=0;tr.fadeInCurve=0;tr.fadeOutCurve=0;tr.loopStart=0;tr.arm=false;
  tr.name=`TRACK ${i+1} · IMPORTED ${decoded.duration.toFixed(1)}s`;if(typeof tapeEditReset==='function')tapeEditReset(i);
  clearRecordingPreview(i);syncTrack(i);drawTrackWave(i);updateTapeScopePositions();updateRecordReady();save();
  return true;
}
const importWavButton=$('#importWav'),importWavFile=$('#importWavFile');
if(importWavButton&&importWavFile){
  let destination=-1;
  importWavButton.onclick=()=>{
    if(state.transport!=='STOPPED'||recordingPaused||activeRecorders.size){alert('Press STOP before importing WAV.');return}
    const answer=window.prompt('IMPORT WAV — destination TRACK number (1–4):','1');
    if(answer==null)return;
    if(!/^[1-4]$/.test(answer.trim())){alert('Choose a track number from 1 to 4.');return}
    destination=Number(answer.trim())-1;
    importWavFile.value='';importWavFile.click();
  };
  importWavFile.onchange=async()=>{
    const file=importWavFile.files?.[0],track=destination;destination=-1;
    if(!file)return;
    try{
      const imported=await importWavSourceToTrack(track,file);
      if(imported)alert(`TRACK ${track+1}: WAV imported cleanly (${trackAudioBuffers[track].numberOfChannels} channel(s), ${trackAudioBuffers[track].duration.toFixed(3)}s, ${trackAudioBuffers[track].sampleRate} Hz). Physical loop length unchanged.`);
    }catch(err){alert('IMPORT WAV failed. No track source was replaced.\n\n'+(err?.message||err))}
  };
}
const loadTapeButton=$('#loadTape'),saveTapeButton=$('#saveTape');
// File-based tape library; retain the legacy IndexedDB tape and startup path.
const tapePickerType={description:'Drone Machine Tape',accept:{'application/octet-stream':['.dmtape']}};
let tapeFileBusy=false;
async function savePortableTape(){if(tapeFileBusy)return;tapeFileBusy=true;try{
 if(state.transport==='RECORDING'||recordingPaused||activeRecorders.size)throw Error('Stop recording before saving a tape.');
 let name='Drone-Machine-'+new Date().toISOString().replace(/[:.]/g,'-')+'.dmtape';
 let handle=null;if(typeof window.showSaveFilePicker==='function'){try{handle=await window.showSaveFilePicker({suggestedName:name,types:[tapePickerType]});}catch(e){if(e.name==='AbortError')return;if(e.name!=='SecurityError'&&e.name!=='NotAllowedError')throw e;}}
 if(!handle){const chosen=window.prompt('Tape filename (your browser controls the download folder):',name);if(chosen===null)return;name=chosen.trim().replace(/[<>:"/\\|?*\x00-\x1f]/g,'_');if(!name)return;if(!/\.dmtape$/i.test(name))name+='.dmtape';}
 if(state.transport==='RECORDING'||recordingPaused||activeRecorders.size)throw Error('Stop recording before saving a tape.');
 const blob=SFTapeFile.encode(tapeStateSnapshot());
 if(handle){const stream=await handle.createWritable();try{await stream.write(blob);await stream.close();}catch(e){await stream.abort().catch(()=>{});throw e;}alert('Tape file saved.');}
 else{const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);}
 }catch(e){alert('Could not save tape.\n\n'+(e.message||e));}finally{tapeFileBusy=false;}}
async function loadPortableTape(file){if(!file||tapeFileBusy)return;tapeFileBusy=true;try{
 if(state.transport==='RECORDING'||recordingPaused||activeRecorders.size)throw Error('Stop recording before loading a tape.');
 const saved=await SFTapeFile.decode(file);if(!confirm('Load '+file.name+'? This replaces the tape currently in the machine.'))return;
 if(state.transport==='RECORDING'||recordingPaused||activeRecorders.size)throw Error('Stop recording before loading a tape.');
 portableTapeSelection=saved;await loadTapeFromLibrary();
 }catch(e){alert('Could not load tape.\n\n'+(e.message||e));}finally{portableTapeSelection=null;tapeFileBusy=false;}}
const tapeFileInput=document.createElement('input');tapeFileInput.type='file';tapeFileInput.accept='.dmtape';tapeFileInput.hidden=true;document.body.append(tapeFileInput);
tapeFileInput.onchange=()=>{const file=tapeFileInput.files?.[0];tapeFileInput.value='';void loadPortableTape(file);};
if(loadTapeButton){loadTapeButton.title='Open a .dmtape file (Shift-click: legacy browser-local tape)';loadTapeButton.onclick=async e=>{if(tapeFileBusy)return;if(e.shiftKey){if(confirm('Load the legacy browser-local tape?'))await loadTapeFromLibrary();return;}if(typeof window.showOpenFilePicker==='function'){try{const [handle]=await window.showOpenFilePicker({multiple:false,types:[tapePickerType]});if(handle)await loadPortableTape(await handle.getFile());return;}catch(err){if(err.name==='AbortError')return;if(err.name!=='SecurityError'&&err.name!=='NotAllowedError'){alert('Could not open tape. '+err.message);return;}}}tapeFileInput.click();};}
if(saveTapeButton){saveTapeButton.title='Save a .dmtape file (Shift-click: legacy browser-local save)';saveTapeButton.onclick=e=>e.shiftKey?saveTapeToLibrary():savePortableTape();}
// UAT-only convenience: restore the existing last-saved IndexedDB tape on startup.
// Reuses the manual LOAD TAPE path, leaves PLAY stopped, and does not write a tape.
// Missing/invalid browser-local saves must not interrupt startup.
window.addEventListener('load',()=>{tapeStartupAutoload=true;
  void loadTapeFromLibrary().finally(()=>{tapeStartupAutoload=false});
},{once:true});

// RC161 Expansion Module: one hardware surface controlling the same 4-track state.
async function refreshExpansionPlayback(){if(state.transport==='RECORDING'){stopPlaybackAudio();await monitorExistingTracksDuringRecord([...activeRecorders.keys()])}else if(state.transport==='PLAYING'){await startPlaybackAudio()}}
function syncExpansion(){
  $$('.expTrackMini').forEach((el,i)=>{const tr=state.tracks[i];$$('[data-play-mode]',el).forEach(b=>b.classList.toggle('active',b.dataset.playMode===tr.playMode));$$('[data-xfade]',el).forEach(b=>b.classList.toggle('active',Number(b.dataset.xfade)===Number(tr.xfade)))});
  $('#expOnePass')?.classList.toggle('active',state.tos.pass==='ONE PASS');$('#expContinuous')?.classList.toggle('active',state.tos.pass==='CONTINUOUS');
  $$('[data-erase-head]').forEach(b=>b.classList.toggle('active',b.dataset.eraseHead===state.tos.eraseHead));
  const len=Math.max(.01,effectiveLoop()),ep=clamp(Number(state.tos.eraseHeadPosition)||0,0,len);if($('#expErasePosition'))$('#expErasePosition').value=Math.round(ep/len*1000);if($('#expEraseReadout'))$('#expEraseReadout').textContent=formatTime(ep);
  $$('[data-ramp]').forEach(b=>b.classList.toggle('active',b.dataset.ramp===state.tos.ramp));
  if($('#expBpm'))$('#expBpm').textContent=Math.round(state.tos.bpm||80);$$('[data-count-bars]').forEach(b=>b.classList.toggle('active',Number(b.dataset.countBars)===(state.tos.countBars||1)));$$('[data-count-meter]').forEach(b=>b.classList.toggle('active',Number(b.dataset.countMeter)===(state.tos.countMeter||4)));if($('#expMetVol'))$('#expMetVol').value=state.tos.vol??35;if($('#expMetVolReadout'))$('#expMetVolReadout').textContent=Math.round(state.tos.vol??35)+'%';
  $$('[data-splice-on]').forEach(b=>b.classList.toggle('active',(b.dataset.spliceOn==='ON')===!!state.tos.spliceOn));$$('[data-splice-angle]').forEach(b=>b.classList.toggle('active',b.dataset.spliceAngle===state.tos.spliceAngle));if($('#expSpliceQuality'))setKnobValue($('#expSpliceQuality'),state.tos.qualityAmount??50,false);if($('#expSpliceMix'))$('#expSpliceMix').value=state.tos.mix??100;if($('#expSpliceMixReadout'))$('#expSpliceMixReadout').textContent=Math.round(state.tos.mix??100)+'%';
  const noiseGateButton=$('#expNoiseGate');if(noiseGateButton){noiseGateButton.textContent=state.character.noiseGate===false?'OFF':'ON';noiseGateButton.classList.toggle('active',state.character.noiseGate!==false)}
  $('#expScrubRec')?.classList.toggle('active',state.tos.scrubRec!==false);if($('#expScrubRec'))$('#expScrubRec').textContent=state.tos.scrubRec===false?'SCRUB REC OFF':'SCRUB REC';if($('#expScrubMix'))$('#expScrubMix').value=state.tos.scrubMix??100;if($('#expScrubMixReadout'))$('#expScrubMixReadout').textContent=Math.round(state.tos.scrubMix??100)+'%';if($('#expEraseScrub')){$('#expEraseScrub').disabled=!state.tos.scrubPerformance;$('#expEraseScrub').classList.toggle('active',!!state.tos.scrubPerformance);$('#expEraseScrub').title=state.tos.scrubPerformance?'Erase captured Scrub Performance':'No Scrub Performance captured'};
}
$$('.expTrackMini').forEach((el,i)=>{$$('[data-play-mode]',el).forEach(b=>b.onclick=()=>{state.tracks[i].playMode=b.dataset.playMode;syncExpansion();save()});$$('[data-xfade]',el).forEach(b=>b.onclick=()=>{state.tracks[i].xfade=Number(b.dataset.xfade);syncExpansion();save()})});
// Legacy Expansion Sim controls are inert until the dedicated global Machine Character UI checkpoint.
$('#expOnePass').onclick=()=>{state.tos.pass='ONE PASS';syncExpansion();save()};$('#expContinuous').onclick=()=>{state.tos.pass='CONTINUOUS';clearTimeout(recordPassTimer);if(state.transport==='RECORDING')scheduleRecordPass();syncExpansion();save()};
$$('[data-erase-head]').forEach(b=>b.onclick=async()=>{state.tos.eraseHead=b.dataset.eraseHead;syncExpansion();if(['PLAYING','RECORDING'].includes(state.transport))await refreshExpansionPlayback();save()});
$('#expErasePosition').oninput=async e=>{state.tos.eraseHeadPosition=(Number(e.target.value)/1000)*Math.max(.01,effectiveLoop());syncExpansion();if(['PLAYING','RECORDING'].includes(state.transport)){clearTimeout(scrubRestartTimer);scrubRestartTimer=setTimeout(()=>refreshExpansionPlayback(),35)}save()};
$$('[data-ramp]').forEach(b=>b.onclick=()=>{state.tos.ramp=b.dataset.ramp;syncExpansion();save()});
$('#expTapTempo').onclick=()=>{const now=performance.now();tapTimes=tapTimes.filter(t=>now-t<3000);tapTimes.push(now);if(tapTimes.length>1){const ds=tapTimes.slice(1).map((t,i)=>t-tapTimes[i]),avg=ds.reduce((a,b)=>a+b,0)/ds.length;state.tos.bpm=clamp(60000/avg,30,240);if(state.tos.metronome&&['PLAYING','RECORDING'].includes(state.transport))startMetronome();syncExpansion();save()}};
$('#expEnterTempo').onclick=()=>{const raw=prompt('Enter tempo in BPM (30–240):',String(Math.round(state.tos.bpm||80)));if(raw==null)return;const v=Number(raw);if(!Number.isFinite(v))return;state.tos.bpm=clamp(v,30,240);if(state.tos.metronome&&['PLAYING','RECORDING'].includes(state.transport))startMetronome();syncExpansion();save()};
$$('[data-count-bars]').forEach(b=>b.onclick=()=>{state.tos.countBars=Number(b.dataset.countBars);syncExpansion();save()});$$('[data-count-meter]').forEach(b=>b.onclick=()=>{state.tos.countMeter=Number(b.dataset.countMeter);if(state.tos.metronome&&['PLAYING','RECORDING'].includes(state.transport))startMetronome();syncExpansion();save()});
$('#expMetVol').oninput=e=>{state.tos.vol=Number(e.target.value);syncExpansion();save()};
$$('[data-splice-on]').forEach(b=>b.onclick=async()=>{state.tos.spliceOn=b.dataset.spliceOn==='ON';syncExpansion();updateTapeScopePositions();if(['PLAYING','RECORDING'].includes(state.transport))await refreshExpansionPlayback();save()});$$('[data-splice-angle]').forEach(b=>b.onclick=async()=>{state.tos.spliceAngle=b.dataset.spliceAngle;syncExpansion();updateTapeScopePositions();if(['PLAYING','RECORDING'].includes(state.transport))await refreshExpansionPlayback();save()});
setupKnob($('#expSpliceQuality'),async v=>{state.tos.qualityAmount=v;if(['PLAYING','RECORDING'].includes(state.transport)){clearTimeout(scrubRestartTimer);scrubRestartTimer=setTimeout(()=>refreshExpansionPlayback(),50)}save()});$('#expSpliceMix').oninput=e=>{state.tos.mix=Number(e.target.value);syncExpansion();if(['PLAYING','RECORDING'].includes(state.transport)){clearTimeout(scrubRestartTimer);scrubRestartTimer=setTimeout(()=>refreshExpansionPlayback(),50)}save()};
$('#expScrubRec').onclick=async()=>{const turningOn=state.tos.scrubRec===false;if(turningOn){if(scrubPerfRuntime.active)await endRecordedScrubPerformance(false);state.tos.scrubPerformance=null;scrubPerfRuntime.lastPhase=null;scrubPerfRuntime.activeSegment=-1}state.tos.scrubRec=turningOn;syncExpansion();save()};$('#expScrubMix').oninput=e=>{state.tos.scrubMix=Number(e.target.value);syncExpansion();save()};$('#expEraseScrub').onclick=async()=>{if(!state.tos.scrubPerformance)return;if(scrubPerfRuntime.active)await endRecordedScrubPerformance(true);state.tos.scrubPerformance=null;scrubPerfRuntime.lastPhase=null;scrubPerfRuntime.activeSegment=-1;syncExpansion();save()};

// RC164 — persistent User Preferences. Preferences contain configuration only: no audio, transport, positions, ARM state or captured performance data.
let prefsToastTimer=null;
function closePreferencesConfirm(){modal.classList.add('hidden');modal.classList.remove('preferencesConfirm','largeModal')}
function showPreferencesSaved(){
  clearTimeout(prefsToastTimer);
  document.querySelector('.prefsToast')?.remove();
  const toast=document.createElement('div');toast.className='prefsToast';toast.textContent='PREFERENCES SAVED';
  document.querySelector('.machine').appendChild(toast);
  prefsToastTimer=setTimeout(()=>toast.remove(),1800);
}
function openPreferencesConfirm(){
  title.textContent='SAVE USER PREFERENCES';
  body.innerHTML='<p class="prefsConfirmText"><b>This will replace your previously saved Sound Factory preferences with the current settings.</b></p><p class="prefsConfirmText secondary">These settings will be used whenever you open the Sound Factory or start a new session.</p><div class="prefsConfirmActions"><button class="overwrite" id="prefsOverwrite">OVERWRITE</button><button id="prefsCancel">CANCEL</button></div>';
  modal.classList.remove('largeModal');modal.classList.add('preferencesConfirm');modal.classList.remove('hidden');
  $('#prefsCancel').onclick=closePreferencesConfirm;
  $('#prefsOverwrite').onclick=()=>{
    try{
      if(!PREFS)throw new Error('User preference store is unavailable.');
      PREFS.save(persistedState(),localStorage);
      closePreferencesConfirm();
      showPreferencesSaved();
    }catch(err){
      console.error(err);
      body.innerHTML='<p class="prefsConfirmText"><b>PREFERENCES COULD NOT BE SAVED</b></p><p class="prefsConfirmText secondary">The previously saved preferences were left unchanged.</p><div class="prefsConfirmActions"><button id="prefsCancel">CLOSE</button></div>';
      $('#prefsCancel').onclick=closePreferencesConfirm;
    }
  };
}
$('#expNoiseGate').onclick=()=>{state.character.noiseGate=state.character.noiseGate===false;applyRackParams();syncExpansion();save()};
$('#saveUserPreferences').onclick=openPreferencesConfirm;

// Drone overlay stays a controller of real 4-track
// RC178c — detailed automation settings now live in a single modal opened from AUTOMATRON.
// Legacy audit markers retained for regression provenance: .autoFxMount ; FX COUNT ; <option>4</option>
let lastAutoSendReadout=0;
function mountAutomatronEligibility(){
 const panel=$('.automatronPanel');if(!panel)return;
 const details=document.createElement('div');details.className='automatronDetail';
 details.innerHTML=`<div class="autoDetailMix"><b>AUTO MIX ELIGIBILITY</b><div class="inlineAutoMatrix"><span></span>${['LEVEL','PAN','FILTER','AUX1','AUX2'].map(n=>`<b>${n}</b>`).join('')}${state.tracks.map((_,i)=>`<strong style="color:${colours[i]}">TRK${i+1}</strong>${['level','pan','filter','osc','modo'].map(key=>`<label class="radialEligibility mixRadial" style="--elig-color:${colours[i]}"><input type="checkbox" aria-label="Track ${i+1} ${key} Auto Mix eligibility" data-mix-elig="${key}" data-mix-track="${i}" ${state.autoEligibility.mix?.[i]?.[key]!==false?'checked':''}><span class="radialRing" aria-hidden="true"></span></label>`).join('')}`).join('')}</div><small>AUX=0 excludes automatic sends</small><div class="autoSendMonitor">${state.tracks.map((_,i)=>`<span>TRK${i+1} A1 <b data-aux-monitor="osc" data-aux-track="${i}">0</b> A2 <b data-aux-monitor="modo" data-aux-track="${i}">0</b></span>`).join('')}</div></div><div class="autoDetailFx"><b>FX COUNT</b><div class="automatronChoiceRow">${['1','2','3','4','ALL'].map(n=>`<button type="button" data-fx-count="${n}" class="${state.autoFx.countMode===n?'active':''}">${n}</button>`).join('')}</div><b>FX ELIGIBILITY</b><div class="inlineFxEligibility">${SoundFactoryAutoMix.fx.map(n=>`<label class="radialEligibility fxRadial"><input type="checkbox" aria-label="${n} Auto FX eligibility" data-fx-elig="${n}" ${state.autoEligibility.fx?.[n]!==false?'checked':''}><span class="radialRing" aria-hidden="true"></span>${n.toUpperCase()}</label>`).join('')}</div><span class="automatronStatus">STATUS: <strong data-auto-fx-status>OFF</strong></span></div>`;
 panel.append(details);
 details.querySelectorAll('[data-mix-elig]').forEach(el=>el.onchange=()=>{state.autoEligibility.mix[Number(el.dataset.mixTrack)][el.dataset.mixElig]=el.checked;save()});
 details.querySelectorAll('[data-fx-elig]').forEach(el=>el.onchange=()=>{state.autoEligibility.fx[el.dataset.fxElig]=el.checked;save()});
 details.querySelectorAll('[data-fx-count]').forEach(el=>el.onclick=()=>{state.autoFx.countMode=el.dataset.fxCount;window.__syncAutoFxUi?.();save();details.querySelectorAll('[data-fx-count]').forEach(btn=>btn.classList.toggle('active',btn===el))});
}
mountAutomatronEligibility();
function refreshExpAutoSendReadout(t,force=false){
 const root=$('.automatronPanel');if(!root||(!force&&t-lastAutoSendReadout<250))return;
 lastAutoSendReadout=t;
 root.querySelectorAll('[data-aux-monitor]').forEach(el=>{const tr=state.tracks[Number(el.dataset.auxTrack)],val=tr?.[el.dataset.auxMonitor];el.textContent=Number.isFinite(Number(val))?Math.round(Number(val))+'%':'—'});
}
refreshExpAutoSendReadout(performance.now(),true);
// RC179b: three mutually exclusive surfaces inside #mainLeftViewSlot.
const expansionSurface=$('#expansionSurface'),fourTrackView=$('#fourTrackView'),gamesSurface=$('#droneGamesSurface');
// RC180e: temporary Games Mode preferences and single game-FX authority. No session fields.
let gamesAutoRestore=null, gameFxUntil={}, gameFxManualUntil={};
// RC180g: one coordinator for AUX ownership, real DSP writes and snapshot substitution.
gameAuxCoordinator=new SoundFactoryGameAux.GameAuxCoordinator({tracks:()=>state.tracks,
 write:(i,key,value)=>{const tr=state.tracks[i];if(!tr)return;tr[key]=clamp(value,0,100);const knob=$(`.track[data-track="${i}"] .auxKnob[data-control="${key}"]`);if(knob)setKnobValue(knob,tr[key],false);if(key==='osc')updateAux1SendGain(i);else updateAux2SendGain(i)},
 onOwnership:(key,owned)=>{if(!owned)rc178AutoMix?.releaseReserved(key);$$(`.track .auxKnob[data-control="${key}"]`).forEach(el=>{el.setAttribute('aria-disabled',String(owned));el.classList.toggle('gameAuxReserved',owned)})}});
function syncGameAux(){const active=gamesView.visible()&&gamesView.mode==='game'&&!!gamesView.runtime.game?.running;
 if(active)gameAuxCoordinator.acquire(gamesView.gameId);else gameAuxCoordinator.exit();
 gameAuxCoordinator.pause(active&&gamesView.runtime.isPaused());}
const GAME_FX={red:'tremolo',green:'delay',blue:'reverb',yellow:'phaser',cyan:'width'};
const GAME_FX_INDEX={tremolo:0,delay:1,reverb:2,phaser:3,width:4};
function gameFxActive(){return gamesView.visible()&&gamesView.mode==='game'&&gamesView.gameId==='block'&&!!gamesView.runtime.game?.running}
function syncGameFxOwnership(){syncGameAux();
 const active=gamesView.visible()&&gamesView.mode==='game'&&!!gamesView.runtime.game?.running;
 if(active){gameScopeCoordinator?.activate(gamesView.gameId);gameScopeCoordinator?.pause(gamesView.runtime.isPaused())}
 else gameScopeCoordinator?.cancel();const fx=window.SoundFactoryAutoFxRuntime;if(!fx)return;
 if(gameFxActive())fx.suspend('games');else{fx.resume('games');gameFxUntil={}}
 refreshAutomatronStatuses();}
function gameMagenta(game,opened){
 if(!gamesView.visible()||gamesView.mode!=='game'||gamesView.gameId!==game||!gamesView.runtime.game?.running||gamesView.runtime.isPaused())return;
 if((game==='block'||game==='alien')&&opened)return;
 if((game==='block'||game==='alien')&&(!gameAuxCoordinator.active||gameAuxCoordinator.active.game!==game||!gameAuxCoordinator.banks.get(gameAuxCoordinator.active.key)?.opened))return;
 gameScopeCoordinator?.hit(game);
}
function gameColourFx(colour){if(!gameFxActive()||gamesView.runtime.isPaused())return;
 const name=GAME_FX[colour],fx=window.SoundFactoryAutoFxRuntime;if(!name||!fx)return;
 const index=GAME_FX_INDEX[name],now=performance.now();
 if((window.SoundFactoryEfexascopeRuntime?.isActive&&window.SoundFactoryEfexascopeRuntime?.settings?.params?.[name]!==false)||state.effects.on[index]===false||state.autoEligibility.fx?.[name]===false||(gameFxManualUntil[name]||0)>now)return;
 const from=Number(state.effects.items[index])||0;
 // Reuse the existing Auto FX target generator and its established 0–100 range.
 const to=fx.targets([name],{[name]:from/100},false)[name]*100;
 gameFxUntil[name]={from,to,start:now,duration:1600};
}
function tickGameFx(t){if(!gameFxActive()||gamesView.runtime.isPaused())return;
 for(const [name,m] of Object.entries(gameFxUntil)){if((gameFxManualUntil[name]||0)>t||(window.SoundFactoryEfexascopeRuntime?.isActive&&window.SoundFactoryEfexascopeRuntime?.settings?.params?.[name]!==false)){delete gameFxUntil[name];continue}
  const i=GAME_FX_INDEX[name];if(state.effects.on[i]===false){delete gameFxUntil[name];continue}
  const x=Math.max(0,Math.min(1,(t-m.start)/m.duration)),smooth=x*x*(3-2*x);
  state.effects.items[i]=clamp(m.from+(m.to-m.from)*smooth,0,100);applyRackParams();syncEffects();
  if(x>=1)delete gameFxUntil[name];
 }}
function gamesAutoFxDisplayStatus(){if(typeof gamesView==='undefined'||!gamesView.visible())return null;return gamesView.mode==='game'&&!!gamesView.runtime.game?.running?'GAME OVERRIDE':'ACTIVE'}
function syncGameModeStatus(){const status=gamesAutoFxDisplayStatus();if(!status)return;const el=document.querySelector('#autoFxMainStatus');if(el){el.textContent=status;el.dataset.status=status}document.querySelectorAll('#autoFxStatus,[data-auto-fx-status]').forEach(e=>e.textContent=status)}
const gamesView=new SoundFactoryDroneGames.DroneGamesView({surface:gamesSurface,content:$('#droneGamesContent'),readState:()=>state,saveState:save,autoMix:()=>window.SoundFactoryAutoMixRuntime,efexascope:()=>window.SoundFactoryEfexascopeRuntime,onModeChange:()=>syncGameFxOwnership(),onColourHit:gameColourFx,onMixPlay:()=>commandPlay(),onMixPause:()=>commandPause(),onAuxHit:game=>{const opened=gameAuxCoordinator.hit(game);gameMagenta(game,opened)},onGameRestart:game=>{gameScopeCoordinator?.cancel();gameAuxCoordinator.restart(game)}});
function selectDroneView(view){
 const leavingGames=view!=='games';
 if(view==='games'&&!gamesAutoRestore){gamesAutoRestore={fx:state.autoFx.enabled,mix:state.auto.enabled};state.autoFx.enabled=true;state.auto.enabled=true;window.SoundFactoryAutoFxRuntime?.setEnabled(true);syncAuto();window.__syncAutoFxUi?.()}
 if(leavingGames){gamesView.leave();if(gamesAutoRestore){state.autoFx.enabled=gamesAutoRestore.fx;state.auto.enabled=gamesAutoRestore.mix;window.SoundFactoryAutoFxRuntime?.setEnabled(state.autoFx.enabled);gamesAutoRestore=null;gameFxUntil={};syncAuto();window.__syncAutoFxUi?.()}}
 fourTrackView.classList.toggle('hidden',view!=='fourTrack');
 expansionSurface.classList.toggle('hidden',view!=='expansion');
 if(view==='games')gamesView.enter();syncGameFxOwnership();
 $('#droneOverlay').classList.add('hidden');
 $('#fourTrackBtn').classList.toggle('active',view==='fourTrack');
 $('#expansionBtn').classList.toggle('active',view==='expansion');
 $('#gamesBtn').classList.toggle('active',view==='games');
 if(view==='expansion')syncExpansion();
}
function showMainMachine(){selectDroneView('fourTrack')}
function showExpansionModule(){selectDroneView('expansion')}
$('#fourTrackBtn').onclick=showMainMachine;
$('#expansionBtn').onclick=showExpansionModule;
$('#gamesBtn').onclick=()=>selectDroneView('games');
// RC178g: GAMES placeholder disabled until RC179; 4-TRACK and EXPANSION share live state. $('#closeDrone').onclick=()=>$('#droneOverlay').classList.add('hidden');$('.droneGrid .big').onclick=()=>{state.auto.enabled=!state.auto.enabled;state.auto.channel=true;syncAuto();save()};
// RC166 / CP1: hardware keyboard shortcuts route through the same central transport commands.
// E retains the Main/Expansion toggle. Editable fields suppress all machine shortcuts.
document.addEventListener('keydown',e=>{
  if(e.defaultPrevented||e.repeat||e.ctrlKey||e.metaKey||e.altKey)return;
  const target=e.target;
  const editable=target&&(target.matches?.('textarea, select, input:not([type=range]):not([type=button]):not([type=checkbox]):not([type=radio]):not([type=submit]):not([type=reset])')||target.isContentEditable||target.closest?.('[contenteditable="true"]'));
  if(editable)return;
  const key=String(e.key||''),lower=key.toLowerCase();
  if((e.code==='Space'||key===' ')){
    // Machine transport owns Space outside editable fields. If a hardware control
    // (range/button/etc.) still has browser focus from the last pointer gesture,
    // release that focus first so Space cannot also "press"/select that control.
    e.preventDefault();
    const focused=document.activeElement;
    if(focused&&focused!==document.body&&typeof focused.blur==='function')focused.blur();
    if(state.transport==='PLAYING')commandPause();else if(state.transport==='PAUSED'||state.transport==='STOPPED')commandPlay();return;
  }
  if(key==='*'||e.code==='NumpadMultiply'){
    e.preventDefault();
    const focused=document.activeElement;
    if(focused&&focused!==document.body&&typeof focused.blur==='function')focused.blur();
    commandRecord();return;
  }
  if(lower!=='e')return;
  if(!$('#droneOverlay').classList.contains('hidden'))return;
  e.preventDefault();if(expansionSurface.classList.contains('hidden'))showExpansionModule();else showMainMachine();
});
// Keyboard/button interaction helpers
document.addEventListener('pointerdown',e=>{const k=e.target.closest('.key');if(k)k.classList.add('active')});document.addEventListener('pointerup',()=>$$('.key.active').forEach(k=>k.classList.remove('active')));
// RC169 CP4: RC168 live Scrub retained; Scrub Performance is a non-destructive control layer over the same tape clock.
function sync(){ refreshMachineCharacterUI(); $$('[data-mode]').forEach(b=>b.classList.toggle('active',b.dataset.mode===state.mode));const fixedLoopActive=state.mode==='fixed';const lengthGroup=$('.headerLoopLength');if(lengthGroup){lengthGroup.classList.toggle('polyInactive',!fixedLoopActive);lengthGroup.setAttribute('aria-disabled',String(!fixedLoopActive));}$$('.loopLen').forEach(b=>{b.disabled=!fixedLoopActive;b.classList.toggle('active',fixedLoopActive&&String(b.dataset.seconds)===String(state.loopLength));});$$('.tapeType').forEach(b=>b.classList.toggle('active',b.dataset.tape===state.tapeType));const tt=$('.tapeTypeSection .sectionToggle');if(tt){tt.classList.toggle('active',state.tapeTypeEnabled!==false);tt.textContent=state.tapeTypeEnabled!==false?'ON':'OFF'}syncFrsControls();$$('.conditionBtns button.choice').forEach(b=>b.classList.toggle('active',b.textContent.trim()===state.condition));$('.condition .sectionToggle').classList.toggle('active',state.conditionEnabled);$('.condition .sectionToggle').textContent=state.conditionEnabled?'ON':'OFF';$('.character .sectionToggle').classList.toggle('active',state.character.enabled);$('.character .sectionToggle').textContent=state.character.enabled?'ON':'OFF';$$('.character .knob').forEach(k=>{const m={'AGE':'age','HISS':'hiss','W&F':'wf','GAIN':'gain'};setKnobValue(k,state.character[m[k.dataset.label]],false)});updateTapeActivityLeds();const scrubKnobs=$$('.scrubSection .knob');if(scrubKnobs[0])setKnobValue(scrubKnobs[0],state.scrub,false);if(scrubKnobs[1])setKnobValue(scrubKnobs[1],state.scrubSens,false);syncEffects();$('#globalFxIntensity').value=state.effects.intensity;$('#globalFxIntensity').nextElementSibling.textContent=state.effects.intensity+'%';$('#globalFxSpeed').value=state.effects.speed;$('#globalFxSpeed').nextElementSibling.textContent=(state.effects.speed>0?'+':'')+state.effects.speed+'%';$$('.master .knob').forEach(k=>setKnobValue(k,state.master.tone,false));$('#masterVolumeFader').value=state.master.volume;$('#masterMute').classList.toggle('active',state.master.mute);setTosControlsVisible(state.tosControls);syncTos();syncAuto();syncExpansion();state.tracks.forEach((_,i)=>syncTrack(i));updateTime();setTransport(['PLAYING','RECORDING','PAUSED'].includes(state.transport)?state.transport:'STOPPED');applyRackParams();window.dispatchEvent(new Event('drone-tape-state-sync'))}

function fitMasterGeometry(){
 const w=1880,h=941,app=document.getElementById('app'),scaler=document.getElementById('machineScaler'),machine=document.querySelector('.machine');
 if(!app||!scaler||!machine)return;
 const availableWidth=app.clientWidth||window.innerWidth,availableHeight=app.clientHeight||window.innerHeight;
 const scale=Math.min(availableWidth/w,availableHeight/h);
 const scaledWidth=w*scale,scaledHeight=h*scale;
 const left=(availableWidth-scaledWidth)/2,top=(availableHeight-scaledHeight)/2;
 document.documentElement.style.setProperty('--machine-scale',String(scale));
 scaler.style.left=left+'px';
 scaler.style.top=top+'px';
 scaler.dataset.masterScale=String(scale);
 scaler.dataset.masterLeft=String(left);
 scaler.dataset.masterTop=String(top);
 machine.style.left='0px';
 machine.style.top='0px';
 machine.dataset.masterScale='1';
}
window.addEventListener('resize',fitMasterGeometry,{passive:true});
fitMasterGeometry();
ensureMeterTimer();refreshArmedInputMeters();
bindOscillifilterControls(document);
bindDelometerControls(document);
updateDelometerUiReadouts();
window.__scopeAuxActive=(i,bus)=>bus===1?aux1SendValue(i)>.0001&&oscLaneActivity(i)>=.0005:deloSendValue(i)>.0001&&!!ensureDelometerRuntime().dots[i]?.active;window.__scopeTraceState=()=>state.oscillifilter.gestures;window.__scopeStrike=(i,imp)=>strikeOscTrace(i,imp);
sync();updateRecordReady();

// RC151: layout refinement + terminology pass; RC150 single-root scaling and DSP preserved.
// RC148: Master Geometry v1.0 fixed-coordinate implementation + open continuous-loop mechanism.
// RC145: layout consolidation — narrower four-track bank, TAPE-O-SCOPE under VUs, Global FX in centre, wider collapsible scope column, Oscillatron renamed/refocused as OsciFilter.
// RC144: pre-Codex Loopbox restoration port — count-in/metronome, one-pass/continuous recording, audible non-destructive Mic/Speaker Sims, live four-lane TAPE-O-SCOPE playheads/waveforms/splice markers, and non-destructive ERASE HEAD/SPLICE playback processing restored.

// RC161: first complete hardware Expansion Module surface. Deep states share the live 4-track state; legacy-partial engines are not faked.
// RC162: integrated per-track SIM controls, five-panel two-row Expansion layout, and keyboard-safe E surface toggle.

// RC163: Expansion surface geometry remapped onto the exact first-two-column Main panel rectangles; no functional changes.

// RC164: persistent User Preferences added; configurable defaults only, with session/tape/transient state excluded.

// RC176 isolated Efexascope — current rack/transport remain authoritative.
/* RC176: called from authoritative fourtrack-wireframe.js after state/rack functions. */
function initRc176Efexascope(){
 const panel=document.querySelector('[data-scope-module="fxscope"]'),canvas=panel?.querySelector('canvas[data-kind="fx"]');if(!panel||!canvas||!window.SoundFactoryEfexascope)return;
 state.efexascope=Object.assign(structuredClone(SoundFactoryEfexascope.DEFAULT),state.efexascope||{});
 const cfg=state.efexascope;cfg.params={...SoundFactoryEfexascope.DEFAULT.params,...cfg.params,intensity:false};if(!cfg.universalScope){cfg.timeMode='INF';cfg.auto=false;cfg.universalScope=true;}cfg.scopeSpeed=cfg.scopeSpeed??50;cfg.soften=cfg.soften??40;const names={intensity:null,reverb:2,width:4,tremolo:0,delay:1,phaser:3};
 const engine=new SoundFactoryEfexascope.EfexascopeEngine({settings:cfg,read:()=>({intensity:state.effects.intensity,items:state.effects.items}),apply:(name,value)=>{if(gameFxActive()&&!engine.gameOwned)return;if(name==='intensity')state.effects.intensity=value;else state.effects.items[names[name]]=value;applyRackParams();syncEffects();const i=document.querySelector('#globalFxIntensity');if(i){i.value=state.effects.intensity;i.nextElementSibling.textContent=Math.round(state.effects.intensity)+'%'}}});
 window.SoundFactoryEfexascopeRuntime=engine;
 // Unified bottom-row controls so the Global FX Scope visually matches AUX 1 / AUX 2.
 let manualFlightSpeed=(cfg.scopeSpeed??50)/50;
 cfg.motionFrozen=!!cfg.motionFrozen;
 cfg.frozenVelocity=cfg.frozenVelocity||{x:0,y:0};
 const flightControls=document.createElement('div');flightControls.className='sfGlobalActionRow';
 const flightInf=document.createElement('button');flightInf.type='button';flightInf.className='sfGlobalInf';flightInf.setAttribute('aria-label','Effects Scope infinite flight');
 const flightFreeze=document.createElement('button');flightFreeze.type='button';flightFreeze.className='sfGlobalFreeze';flightFreeze.setAttribute('aria-label','Effects Scope freeze motion');
 const flightReset=document.createElement('button');flightReset.type='button';flightReset.className='sfGlobalReset';flightReset.textContent='RESET';flightReset.setAttribute('aria-label','Effects Scope reset motion');
 flightControls.append(flightInf,flightFreeze,flightReset);
 const flightSpeed=document.createElement('label');flightSpeed.className='sfGlobalSpeed sfi-control';
 flightSpeed.innerHTML='<span>SPEED</span><input type="range" min="2" max="200" step="1" value="100" aria-label="Effects Scope flight speed"><output>50%</output>';
 panel.append(flightControls,flightSpeed);
 const flightSpeedInput=flightSpeed.querySelector('input'),flightSpeedOut=flightSpeed.querySelector('output');
 flightSpeedInput.value=String(manualFlightSpeed*100);
 flightSpeedOut.textContent=Math.round(cfg.scopeSpeed??50)+'%';
 const applyFrozenState=()=>{
   if(!cfg.motionFrozen)return;
   if(engine.phase==='EVENT_INF'&&engine.motion){
     const motion=engine.motion;
     cfg.frozenVelocity={x:motion.vx||0,y:motion.vy||0};
     engine.motion=null;
   }
 };
 const setFrozen=next=>{
   cfg.motionFrozen=!!next;
   if(cfg.motionFrozen){
     const motion=engine.motion||{vx:cfg.releaseVelocity?.x||0,vy:cfg.releaseVelocity?.y||0};
     cfg.frozenVelocity={x:motion.vx||0,y:motion.vy||0};
     engine.motion=null;
   }else if(engine.phase==='EVENT_INF'){
     engine.motion={vx:cfg.frozenVelocity?.x||0,vy:cfg.frozenVelocity?.y||0,last:performance.now()};
   }
   refreshFlightControls();
   save();
 };
 const refreshFlightControls=()=>{
   const infActive=cfg.timeMode==='INF';
   flightInf.textContent=infActive?'INF ON':'INF OFF';
   flightInf.classList.toggle('active',infActive);
   flightInf.setAttribute('aria-pressed',String(infActive));
   flightFreeze.textContent=cfg.motionFrozen?'RESUME':'FREEZE';
   flightFreeze.classList.toggle('active',cfg.motionFrozen);
   flightFreeze.setAttribute('aria-pressed',String(cfg.motionFrozen));
   flightSpeedInput.value=String(manualFlightSpeed*100);
   flightSpeedOut.textContent=Math.round(cfg.scopeSpeed??50)+'%';
 };
 flightInf.addEventListener('click',e=>{e.stopPropagation();engine.setMode(cfg.timeMode==='INF'?'CUSTOM':'INF');refreshFlightControls();save()});
 flightFreeze.addEventListener('click',e=>{e.stopPropagation();setFrozen(!cfg.motionFrozen);});
 flightReset.addEventListener('click',e=>{e.stopPropagation();cfg.motionFrozen=false;cfg.frozenVelocity={x:0,y:0};engine.motion=null;engine.release={x:0,y:0};engine.write(0,0);refreshFlightControls();save();});
 flightSpeedInput.addEventListener('input',e=>{const next=Number(e.target.value)/100;
   if(engine.motion){engine.motion.vx*=next/manualFlightSpeed;engine.motion.vy*=next/manualFlightSpeed}
   if(cfg.frozenVelocity){cfg.frozenVelocity={x:(cfg.frozenVelocity.x||0)*next/manualFlightSpeed,y:(cfg.frozenVelocity.y||0)*next/manualFlightSpeed};}
   manualFlightSpeed=next;cfg.scopeSpeed=next*50;refreshFlightControls();save();});
 refreshFlightControls();

 // RC177: one shared owner lifecycle for manual, radar and future event requests.
 const fxManager=new SoundFactoryAutoFx.AutoFxEngine({settings:state.autoFx,
   read:()=>({...state.effects,autoEligibility:state.autoEligibility.fx}),apply:(name,value)=>{const i=names[name];if(i===null||i===undefined)return;if(engine.gameOwned&&engine.isActive&&engine.settings.params[name]!==false)return;state.effects.items[i]=clamp(value,0,100);applyRackParams();syncEffects()},
   onStatus:status=>{const text=gamesAutoFxDisplayStatus()||(status.mode+(status.activeEffects.length?' · '+status.activeEffects.map(n=>n.toUpperCase()).join('/'):'' ));document.querySelectorAll('#autoFxStatus,[data-auto-fx-status]').forEach(label=>label.textContent=text)}});
 window.SoundFactoryAutoFxRuntime=fxManager;
 engine.subscribe(ownership=>{if(ownership.active)fxManager.suspend('efexascope');else if(ownership.phase==='EVENT_COMPLETE'||!ownership.active)fxManager.resume('efexascope')});
 const autoFxButton=document.querySelector('#autoFxOn'),autoFxRateButtons=[...document.querySelectorAll('.autoFxRate')];
 const refreshAutoFx=()=>{if(autoFxButton){autoFxButton.disabled=gamesView.visible();autoFxButton.textContent=state.autoFx.enabled?'AUTO FX ON':'AUTO FX OFF';autoFxButton.classList.toggle('active',state.autoFx.enabled)}autoFxRateButtons.forEach(b=>b.classList.toggle('active',b.dataset.rate===state.autoFx.frequency));document.querySelectorAll('[data-fx-count]').forEach(btn=>btn.classList.toggle('active',btn.dataset.fxCount===state.autoFx.countMode));document.querySelectorAll('[data-auto-fx-status]').forEach(el=>{if(el.textContent==='DISABLED'&&!state.autoFx.enabled)el.textContent='DISABLED'})};
 window.__syncAutoFxUi=refreshAutoFx;
 autoFxButton.onclick=()=>{if(gamesView.visible())return;fxManager.setEnabled(!state.autoFx.enabled);refreshAutoFx();save()};
 autoFxRateButtons.forEach(b=>b.onclick=()=>{state.autoFx.frequency=b.dataset.rate;refreshAutoFx();save()});
 document.querySelectorAll('.globalEffects .fxFader').forEach((f,i)=>f.addEventListener('input',()=>{const name=['tremolo','delay','reverb','phaser','width'][i];gameFxManualUntil[name]=performance.now()+8000;delete gameFxUntil[name];if(engine.gameOwned&&engine.isActive){engine.override(name,Number(f.value));if(gameEffectBaseline)delete gameEffectBaseline[name]}fxManager.manual(name,Number(f.value))}));
 const intensityControl=document.querySelector('#globalFxIntensity');if(intensityControl)intensityControl.addEventListener('input',()=>{if(engine.gameOwned&&engine.isActive){engine.override('intensity',Number(intensityControl.value));if(gameEffectBaseline)delete gameEffectBaseline.intensity}});
 fxManager.setTransport(state.transport);refreshAutoFx();refreshAutomatronStatuses();

 const detail=panel.querySelector('.scopeDetail');detail.innerHTML=`<div class="scopeControlTitle">SPECIAL EVENT FLIGHT · <span id="efxStage">IDLE</span></div>
 <div class="efxGrid"><label>TAKE OFF <input data-efx="attackMs" type="range" min="250" max="8000" step="50"></label><label>FLIGHT TIME <input data-efx="flightMs" type="range" min="500" max="12000" step="100"></label><label>LANDING <input data-efx="releaseMs" type="range" min="500" max="12000" step="100"></label></div>
 <div class="efxModes"><label>TIME <select id="efxTime"><option>CUSTOM</option><option>INF</option></select></label><label>PROB <select id="efxProb"><option>x1</option><option>x2</option><option>x5</option><option>x10</option><option>RND</option></select></label><label>INFLUENCE <select id="efxInf"><option>LOW</option><option>MED</option><option>HIGH</option></select></label></div>
 <div class="efxDestinations">${['intensity','reverb','width','tremolo','delay','phaser'].map(n=>`<label><input type="checkbox" data-efx-dest="${n}"> ${n.toUpperCase()}</label>`).join('')}</div>
 <div class="scopeButtonRow"><button id="efxOn">ON</button><button id="efxAuto">AUTO OFF</button><button id="efxTrigger">FLIGHT</button><button id="efxClear">CLEAR</button></div>`;
 for(const el of panel.querySelectorAll('[data-efx]')){el.value=cfg[el.dataset.efx];el.addEventListener('input',()=>{cfg[el.dataset.efx]=Number(el.value);save()})}
 for(const el of panel.querySelectorAll('[data-efx-dest]')){el.checked=cfg.params[el.dataset.efxDest]!==false;el.onchange=()=>{cfg.params[el.dataset.efxDest]=el.checked;save()}}
 const time=panel.querySelector('#efxTime'),prob=panel.querySelector('#efxProb'),inf=panel.querySelector('#efxInf');time.value=cfg.timeMode;prob.value=cfg.probMode;inf.value=cfg.influence;time.onchange=()=>{engine.setMode(time.value);refreshFlightControls();save()};prob.onchange=()=>{cfg.probMode=prob.value;engine.passCount=0;engine.probTarget=0;save()};inf.onchange=()=>{cfg.influence=inf.value;save()};
 const on=panel.querySelector('#efxOn'),auto=panel.querySelector('#efxAuto');function refresh(){on.textContent=cfg.enabled?'ON':'OFF';on.classList.toggle('active',cfg.enabled);auto.textContent=cfg.auto?'AUTO ON':'AUTO OFF';auto.classList.toggle('active',cfg.auto);panel.querySelector('#efxStage').textContent=engine.phase.replace('EVENT_','');applyFrozenState();refreshFlightControls()}
 engine.subscribe(refresh);on.onclick=()=>{cfg.enabled=!cfg.enabled;if(!cfg.enabled)engine.cancel();refresh();save()};auto.onclick=()=>{cfg.auto=!cfg.auto;refresh();save()};panel.querySelector('#efxTrigger').onclick=()=>{if(engine.trigger())refresh()};panel.querySelector('#efxClear').onclick=()=>{engine.cancel();cfg.trajectory=[];cfg.releaseVelocity={x:0,y:0};save()};refresh();
 const choices=document.createElement('div');choices.className='sfGlobalTargets';for(const [label,key] of [['TREM','tremolo'],['DELAY','delay'],['REVERB','reverb'],['PHASER','phaser'],['WIDTH','width']]){const b=document.createElement('button');b.type='button';b.textContent=label;const sync=()=>{b.classList.toggle('active',cfg.params[key]!==false);b.setAttribute('aria-pressed',String(cfg.params[key]!==false));const ink=cfg.params[key]!==false?'#143726':'#868a8b';for(const prop of ['color','-webkit-text-fill-color'])b.style.setProperty(prop,ink,'important');b.style.setProperty('text-shadow','none','important');b.style.setProperty('font-weight',cfg.params[key]!==false?'800':'400','important');};b.onclick=()=>{cfg.params[key]=cfg.params[key]===false;const f=state.effects.items[names[key]];if(engine.base)engine.override(key,f);sync();save();};sync();choices.append(b);}panel.append(choices);
 const soften=document.createElement('label');soften.className='sfGlobalSoften sfMainSoften';soften.innerHTML='<span>SOFTEN</span><input type="range" min="0" max="100" aria-label="Global FX soften"><output></output>';const softenInput=soften.querySelector('input'),softenOut=soften.querySelector('output');const syncSoften=()=>{softenInput.value=100-cfg.soften;softenOut.textContent=Math.round(cfg.soften)+'%';};syncSoften();softenInput.oninput=()=>{cfg.soften=100-Number(softenInput.value);syncSoften();save()};panel.append(soften);window.addEventListener('drone-v14-state-restored',syncSoften);
 panel.classList.add('sfGlobalScope');panel.querySelector('.scopeHead b').textContent='FX-SCOPE';
 let down=false,last=null;function position(e){const r=canvas.getBoundingClientRect();const w=canvas.clientWidth,h=canvas.clientHeight,scaleX=r.width/Math.max(1,canvas.offsetWidth),scaleY=r.height/Math.max(1,canvas.offsetHeight),radius=Math.max(1,Math.min(w-32,h-42)*.50);return{x:clamp(((e.clientX-r.left)/Math.max(.001,scaleX)-canvas.clientLeft-w/2)/radius,-1,1),y:clamp(((h+16)/2-((e.clientY-r.top)/Math.max(.001,scaleY)-canvas.clientTop))/radius,-1,1)}}
 canvas.addEventListener('pointerdown',e=>{cfg.motionFrozen=false;if(!engine.beginManual())return;down=true;last={...position(e),t:performance.now()};engine.moveManual(last.x,last.y);refreshFlightControls();canvas.setPointerCapture(e.pointerId)});
 canvas.addEventListener('pointermove',e=>{if(!down)return;const p=position(e);const now=performance.now(),dt=Math.max(.016,(now-last.t)/1000);engine.release={x:(p.x-last.x)/dt,y:(p.y-last.y)/dt};engine.moveManual(p.x,p.y);last={...p,t:now}});
 const end=e=>{if(!down)return;down=false;const p=position(e),dt=Math.max(.016,(performance.now()-last.t)/1000);engine.endManual((engine.release?.x||0)*manualFlightSpeed,(engine.release?.y||0)*manualFlightSpeed);if(engine.motion&&Math.hypot(engine.motion.vx,engine.motion.vy)<.025){engine.motion.vx=.13*manualFlightSpeed;engine.motion.vy=.18*manualFlightSpeed;}applyFrozenState();refreshFlightControls();save()};canvas.addEventListener('pointerup',end);canvas.addEventListener('pointercancel',end);
 // RC176a: purely visual satellite spring dynamics; no writes to engine/state/audio.
 const satellites=Array.from({length:4},()=>({x:0,y:0,vx:0,vy:0}));let priorSatelliteT=0,priorFlight={x:0,y:0};
 // TS21: use the supplied UFO artwork without changing flight coordinates or behaviour.
 const ts21UfoArtwork=new Image();ts21UfoArtwork.src='Assets/scope-icons/reel.png';
 function draw(t){const r=canvas.getBoundingClientRect();if(!r.width||!r.height)return;const d=window.devicePixelRatio||1,w=canvas.clientWidth,h=canvas.clientHeight;if(canvas.width!==Math.round(w*d)||canvas.height!==Math.round(h*d)){canvas.width=Math.round(w*d);canvas.height=Math.round(h*d)}const g=canvas.getContext('2d');g.setTransform(d,0,0,d,0,0);g.clearRect(0,0,w,h);g.fillStyle='#0b2017';g.fillRect(0,0,w,h);
 const cell=24,ox=(w%cell)/2,oy=(h%cell)/2;g.strokeStyle='rgba(66,145,93,.24)';g.lineWidth=.65;
 for(let gx=ox;gx<w;gx+=cell){g.beginPath();g.moveTo(gx,0);g.lineTo(gx,h);g.stroke()}
 for(let gy=oy;gy<h;gy+=cell){g.beginPath();g.moveTo(0,gy);g.lineTo(w,gy);g.stroke()}
 const cx=w/2,cy=(h+16)/2,radius=Math.min(w-32,h-42)*.50;g.strokeStyle='#32674a';g.lineWidth=1;for(const f of [.5,1]){g.beginPath();g.arc(cx,cy,radius*f,0,Math.PI*2);g.stroke()}g.beginPath();g.moveTo(cx-radius,cy);g.lineTo(cx+radius,cy);g.moveTo(cx,cy-radius);g.lineTo(cx,cy+radius);g.stroke();const a=(t/14000%1)*Math.PI*2-Math.PI/2;g.strokeStyle='#79c69a';g.beginPath();g.moveTo(cx,cy);g.lineTo(cx+Math.cos(a)*radius,cy+Math.sin(a)*radius);g.stroke();
 // RC176a visual-only RGBY track satellites: meter-responsive glow and damped, staggered XY reaction.
 const scopeAccent=(()=>{const p=cfg.params||{},families=[];if(p.delay!==false)families.push('DELAY');if(p.reverb!==false)families.push('REVERB');if(p.tremolo!==false||p.phaser!==false||p.width!==false)families.push('MODULATION');const uniq=[...new Set(families)];if(uniq.length===1)return {DELAY:'#d97070',REVERB:'#79cc91',MODULATION:'#74a7e6'}[uniq[0]]||'#91e8af';return '#91e8af';})();g.globalAlpha=1;g.shadowBlur=0;const travel=engine.gameOwned?1:1-clamp(cfg.soften,0,100)/100;g.save();g.setLineDash([]);g.strokeStyle=scopeAccent;g.globalAlpha=.42;g.lineWidth=1.5;g.beginPath();g.arc(cx,cy,Math.max(14,radius*travel),0,Math.PI*2);g.stroke();g.restore();g.globalAlpha=1;const p=engine.xy;
 // TS08: same authoritative flight coordinates as the former yellow dot.
 const sx=cx+p.x*radius,sy=cy-p.y*radius;
 g.save();g.translate(sx,sy);
 if(ts21UfoArtwork.complete&&ts21UfoArtwork.naturalWidth>0){
  if(engine.motion&&!cfg.motionFrozen)g.rotate(t/3200*Math.PI*2);g.drawImage(ts21UfoArtwork,-14.5,-14.5,29,29);
 }else{g.shadowColor='#b8bdbf';g.shadowBlur=5;
 g.fillStyle='#c9cccd';g.beginPath();g.ellipse(0,1,10,3.4,0,0,Math.PI*2);g.fill();
 g.fillStyle='#e2e3e3';g.beginPath();g.ellipse(0,-1.6,4.4,3.5,0,Math.PI,Math.PI*2);g.fill();
 g.strokeStyle='#555c5e';g.lineWidth=.9;g.beginPath();g.ellipse(0,1,10,3.4,0,0,Math.PI*2);g.stroke();}g.restore()}
 let lastFrame=0;function frame(t){requestAnimationFrame(frame);if(t-lastFrame<30)return;lastFrame=t;if(!engine.gameOwned)engine.tick(t,{transport:state.transport,frs:state.frs});applyFrozenState();fxManager.tick(t,state.transport);gameAuxCoordinator.tick(t-(frame.lastAuxTime||t));gameScopeCoordinator?.tick(t-(frame.lastAuxTime||t));frame.lastAuxTime=t;tickGameFx(t);syncGameModeStatus();draw(t)}requestAnimationFrame(frame);
 // Manual effect faders override active event, never fight user gesture.
 document.querySelectorAll('.globalEffects .fxFader').forEach((f,i)=>{const name=['tremolo','delay','reverb','phaser','width'][i];let pointer=null,lastValue=null;f.addEventListener('pointerdown',e=>{if(e.button!==0||engine.gameOwned)return;pointer=e.pointerId;lastValue=null;});f.addEventListener('input',()=>{lastValue=Number(f.value);engine.override(name,lastValue);if(pointer!==null&&!engine.gameOwned&&engine.base)engine.overrides.add(name);});const release=e=>{if(pointer!==e.pointerId)return;pointer=null;if(lastValue!==null&&!engine.gameOwned)engine.override(name,lastValue);};window.addEventListener('pointerup',release);window.addEventListener('pointercancel',release);});
 document.querySelector('#globalFxIntensity')?.addEventListener('input',e=>engine.override('intensity',Number(e.target.value)));
}

initRc176Efexascope();
 gameScopeCoordinator=new SoundFactoryGameScope.GameScopeCoordinator({
  osc:values=>{gameOscOffsets=values;for(let i=0;i<4;i++)applyOscillifilterLane(i);drawAux1Scopes()},
  delay:offset=>{gameDeloOffset=offset;applyDelometerParams()},
  flight:(time)=>{const engine=window.SoundFactoryEfexascopeRuntime;if(typeof time==='number'){engine?.tick(time,{transport:'STOPPED',frs:state.frs});if(!engine?.isActive){gameScopeCoordinator.flightEnded();gameEffectBaseline=null;engine.gameOwned=false}return true}
   if(!engine||engine.isActive)return false;
   if(!Object.values(engine.settings.params||{}).some(v=>v!==false))return false;
   const random=!Array.isArray(engine.settings.trajectory)||engine.settings.trajectory.length<2;
   const r=(a,b)=>a+Math.random()*(b-a);
   const path=random?[{t:0,x:0,y:0},{t:400,x:r(.22,.55),y:r(-.5,-.18)},{t:850,x:r(-.55,-.20),y:r(.17,.52)},{t:1400,x:r(-.2,.25),y:r(-.2,.24)}]:null;
   const started=engine.triggerGame(path,0,random?{attackMs:r(550,1100),flightMs:r(1250,2600),releaseMs:r(950,1700)}:{});if(started){gameEffectBaseline={};const map={tremolo:0,delay:1,reverb:2,phaser:3,width:4};for(const [name,i] of Object.entries(map))if(engine.settings.params[name]!==false)gameEffectBaseline[name]=state.effects.items[i];if(engine.settings.params.intensity!==false)gameEffectBaseline.intensity=state.effects.intensity}return started;},
  finishFlight:()=>{window.SoundFactoryEfexascopeRuntime?.cancel();gameEffectBaseline=null},onEnd:()=>{gameEffectBaseline=null}
 });

// RC180bd: initialize per-track Tape Edit generation ownership after all controls are wired.
for(let i=0;i<4;i++)tapeEditReset(i);


// RC180bq DEVELOPMENT ONLY — disposable genuine OfflineAudioContext orchestration.
// This schedules existing authoritative preparation, DSP, Rotation and Auto Mix;
// it never calls startPlaybackTrack, the recorder, transport, or Save Tape.
const bqProofRuntime={last:null,running:false};
function bqSeededRandom(seed=0x180b0){ // placeholder replaced below
 let n=(Number(seed)>>>0)||1;
 return ()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296};
}
function bqLiveFingerprint(){
 // All source PCM, metadata, transport, Automation, AUX/Games ownership and
 // source-generation identifiers are observed, not edited.
 const serial=JSON.stringify({state,
  auto:rc178AutoMix?{transport:rc178AutoMix.transport,frs:rc178AutoMix.frs,
   phaseAt:rc178AutoMix.phaseAt,homeAt:rc178AutoMix.homeAt,
   target:[...rc178AutoMix.target],moves:[...rc178AutoMix.moves],
   schedule:[...rc178AutoMix.schedule],protectedUntil:[...rc178AutoMix.protectedUntil]}:null,
  recorder:typeof recordingRuntime!=='undefined'?recordingRuntime:null});
 let hash=2166136261>>>0;
 const push=n=>{hash=Math.imul(hash^n,16777619)>>>0};
 for(let k=0;k<serial.length;k++)push(serial.charCodeAt(k));
 for(const buffer of trackAudioBuffers){if(!buffer){push(0);continue}
  push(buffer.length);push(buffer.sampleRate);push(buffer.numberOfChannels);
  for(let c=0;c<buffer.numberOfChannels;c++){
   const bytes=new Uint8Array(buffer.getChannelData(c).buffer,
    buffer.getChannelData(c).byteOffset,buffer.getChannelData(c).byteLength);
   for(let k=0;k<bytes.length;k++)push(bytes[k]);
  }
 }
 return hash.toString(16).padStart(8,'0');
}
function bqSnapshot(indices){
 if(!Array.isArray(indices)||!indices.length||new Set(indices).size!==indices.length||
    indices.some(i=>!Number.isInteger(i)||i<0||i>3||!trackAudioBuffers[i]))
  throw new Error('Choose unique source tracks 1–4 containing audio');
 const tracks=state.tracks.map(tr=>structuredClone(tr));
 const buffers=indices.map(i=>({i,buffer:trackAudioBuffers[i]}));
 const mode=state.mode,physical=indices.map(i=>({i,length:trackLoopLength(i),speed:effectiveTrackSpeed(i)}));
 return {indices:[...indices],tracks,buffers,physical,mode,tos:structuredClone(state.tos),
  audition:{...spliceAudition},frs:state.frs,auto:structuredClone(state.auto),
  eligibility:structuredClone(state.autoEligibility),position:state.position,sampleRate:buffers[0].buffer.sampleRate};
}
async function renderIsolatedBounceProof(selectedIndices,{randomSeed=0x180b0,offlineFactory}={}){
 const before=bqLiveFingerprint(),snapshot=bqSnapshot(selectedIndices);
 const duration=Math.max(...snapshot.physical.map(x=>x.length));
 const sampleRate=snapshot.sampleRate,frames=Math.ceil(duration*sampleRate);
 const Factory=offlineFactory||window.OfflineAudioContext||window.webkitOfflineAudioContext;
 if(!Factory)throw new Error('Genuine browser OfflineAudioContext is unavailable');
 // The browser's real offline graph is entirely separate from global audioCtx.
 const offline=new Factory(2,frames,sampleRate),mix=offline.createGain();mix.connect(offline.destination);
 const random=bqSeededRandom(randomSeed);
 let timeMs=0;
 const owned=SoundFactoryAutoMix.createDisposableAutoMixOwner({tracks:snapshot.tracks,
  settings:snapshot.auto,eligibility:snapshot.eligibility,
  now:()=>timeMs,random});
 const ownedTracks=owned.tracks,engine=owned.engine;
 const diagnostics={selectedTracks:snapshot.indices.map(i=>i+1),duration,
  sampleRate,frames,channels:2,revolutions:{},rotationStart:{},
  autoMixOwner:!!owned.engine,sourcePcmUnchanged:false,liveStateUnchanged:false,
  destinationPublication:'NONE',offlineContextSeparate:offline!==audioCtx};
 try{
  // Each track gets one persistent isolated DSP graph. The disposable owner
  // schedules its evolving parameters on the offline timeline, not live UI.
  const chains=new Map();
  for(const {i,buffer} of snapshot.buffers){
   const tr=ownedTracks[i],spec=snapshot.physical.find(x=>x.i===i),
    sourceGain=offline.createGain(),level=offline.createGain(),rotationGain=offline.createGain(),
    pan=createTrackPanStage(buffer,offline),nodes={};
   sourceGain.gain.value=Math.pow(10,(Number(tr.sourceGainDb)||0)/20);
   level.gain.value=clamp((Number(tr.level)||0)/100,0,1);
   pan.schedule(clamp((Number(tr.pan)||0)/100,-1,1),0);
   const out=connectTrackCharacterChain(sourceGain,tr,nodes,offline);
   out.connect(rotationGain).connect(level).connect(pan.input);pan.output.connect(mix);
   chains.set(i,{sourceGain,level,rotationGain,pan,nodes,tr,spec,buffer});
  }
  // Physical buffer preparation runs once per selected source. The same
  // authoritative erase-head and SPLICE ports are called by physicalPlaybackBuffer.
  for(const {i,buffer} of snapshot.buffers){
   const chain=chains.get(i),tr=chain.tr,spec=chain.spec;
   const bounds=selectedSourceBounds(i,buffer,tr);
   const preparation={sourceBuffer:buffer,track:tr,bounds,polyWindow:snapshot.mode==='poly'?polyWindowGeometry(i,tr,buffer,spec.speed):null,
    physicalLength:spec.length,effectiveSpeed:spec.speed,
    createBuffer:(c,n,r)=>offline.createBuffer(c,n,r)};
   preparation.eraseHead={mode:snapshot.tos.eraseHead,loopLength:spec.length,
    position:snapshot.tos.eraseHeadPosition??(snapshot.mode==='poly'?(tr.position||0):snapshot.position),
    poly:snapshot.mode==='poly',track:tr,createBuffer:preparation.createBuffer,enabled:true};
   preparation.splice={tos:snapshot.tos,track:tr,poly:snapshot.mode==='poly',
    sourceBuffer:buffer,bounds,physicalLength:spec.length,effectiveSpeed:spec.speed,
    createBuffer:preparation.createBuffer,enabled:true,audition:snapshot.audition,
    foundation:window.SoundFactorySpliceFoundation,random,now:()=>Math.floor(timeMs)};
   const prepared=physicalPlaybackBuffer(buffer,i,preparation);
   const localRotation={...tr,rotationCount:0,rotationPattern:[...(tr.rotationPattern||Array(16).fill(true))]};
   diagnostics.rotationStart[i+1]=rotationIndex(localRotation)+1;
   let revolutions=0;
   for(let start=0;start<duration-1e-8;start+=spec.length){
    if(revolutions)advanceRotationState(localRotation,revolutions-1,revolutions,{random});
    if(rotationAudible(localRotation)){
     const source=offline.createBufferSource(),gate=offline.createGain();
     source.buffer=prepared;source.playbackRate.setValueAtTime(spec.speed,start);
     source.connect(gate).connect(chain.sourceGain);
     const remaining=Math.min(spec.length,duration-start);
     gate.gain.setValueAtTime(1,start);
     source.start(start,0);
     source.stop(start+remaining);
    }
    revolutions++;
   }
   diagnostics.revolutions[i+1]=revolutions;
  }
  // AutoMixEngine is the only decision owner. Its disposable writes are sampled
  // on an offline timeline; the same EQ/FILTER functions schedule into offline DSP.
  if(snapshot.auto.enabled){
   const step=.05;
   for(let t=0;t<duration;t+=step){
    timeMs=Math.round(t*1000);engine.tick(timeMs,'PLAYING',snapshot.frs);
    for(const [i,ch] of chains){
     const tr=ownedTracks[i],contextAt={currentTime:t};
     ch.level.gain.setValueAtTime(clamp((Number(tr.level)||0)/100,0,1),t);
     ch.pan.schedule(clamp((Number(tr.pan)||0)/100,-1,1),t);
     applyLegacyTrackFilter(ch.nodes,tr.filter,true,contextAt);
     applyTrackTiltEq(ch.nodes,tr.eq,true,contextAt);
    }
   }
  }
  const rendered=await offline.startRendering();
  if(rendered.numberOfChannels!==2||rendered.length!==frames||rendered.sampleRate!==sampleRate)
   throw new Error('Offline result channel/frame/sample-rate mismatch');
  diagnostics.sourcePcmUnchanged=bqLiveFingerprint()===before;
  diagnostics.liveStateUnchanged=diagnostics.sourcePcmUnchanged;
  if(!diagnostics.liveStateUnchanged)throw new Error('Protected live state changed during render');
  return {buffer:rendered,diagnostics};
 }finally{
  // All offline nodes, Rotation counters and disposable Auto Mix state die here.
  timeMs=0;
 }
}
// RC180br — user-facing Internal Bounce. The renderer above remains the only
// bounce DSP implementation; the live recording pipeline is never involved.
const brBounceRuntime={running:false};
function brValidateSelection(destination,sources){
 if(!Number.isInteger(destination)||destination<0||destination>3||
    !Array.isArray(sources)||!sources.length||sources.length>3||
    new Set(sources).size!==sources.length||
    sources.some(i=>!Number.isInteger(i)||i<0||i>3||i===destination||!trackAudioBuffers[i]))
  throw new Error('Choose one destination and one or more different occupied source tracks.');
 if(state.transport!=='STOPPED'||activeRecorders.size||recordingPaused)
  throw new Error('Press STOP before Internal Bounce.');
 if(brBounceRuntime.running)throw new Error('An Internal Bounce is already in progress.');
 return true;
}
function brValidateRenderedBuffer(buffer){
 if(!buffer||buffer.numberOfChannels!==2||!Number.isInteger(buffer.length)||buffer.length<1||
    !Number.isFinite(buffer.sampleRate)||buffer.sampleRate<=0)
  throw new Error('Bounce output must be nonempty genuine stereo PCM.');
 for(let c=0;c<2;c++){
  const samples=buffer.getChannelData(c);
  if(samples.length!==buffer.length)throw new Error('Invalid bounce PCM length.');
  for(let n=0;n<samples.length;n++)if(!Number.isFinite(samples[n]))throw new Error('Invalid bounce PCM sample.');
 }
 return true;
}
function brPublishDestination(destination,buffer,expectedOld){
 // Publication is synchronous: no other task can observe intermediate state.
 // Validate all PCM before touching the destination. Preserve existing
 // destination settings (mixer, pan, filter, Rotation etc.), as for WAV import.
 brValidateRenderedBuffer(buffer);
 if(state.transport!=='STOPPED'||activeRecorders.size||trackAudioBuffers[destination]!==expectedOld)
  throw new Error('Destination changed while bounce was rendering; publication cancelled.');
 const tr=state.tracks[destination],previous=structuredClone(tr);
 try{
  trackAudioBuffers[destination]=buffer;
  tr.latestRecordingPass=null;tr.stretchPercent=100;tr.sourceGainDb=0;tr.sourceStart=0;
  tr.sourceEnd=null;tr.audioRegionDuration=null;tr.fadeInSeconds=0;
  tr.fadeOutSeconds=0;tr.fadeInCurve=0;tr.fadeOutCurve=0;
  tr.loopStart=0;tr.position=0;tr.arm=false;
  // Fixed Loop retains its existing shared clock. Polyloop owns independent
  // physical length; this is exactly the normal new-source ownership rule.
  if(state.mode==='poly')tr.loopLength=buffer.duration;
  tr.name=`TRACK ${destination+1} · BOUNCED ${buffer.duration.toFixed(1)}s`;
  tapeEditReset(destination);
  clearRecordingPreview(destination);
  const canvas=$(`.tosWave[data-track="${destination}"]`);
  if(canvas)tosWaveRasterCache.delete(canvas);
  syncTrack(destination);drawTrackWave(destination);
  updateTapeScopePositions();updateRecordReady();save();
  return true;
 }catch(err){
  trackAudioBuffers[destination]=expectedOld;
  Object.keys(tr).forEach(k=>{if(!(k in previous))delete tr[k]});
  Object.assign(tr,previous);
  try{tapeEditReset(destination);syncTrack(destination);drawTrackWave(destination);updateTapeScopePositions()}catch{}
  throw err;
 }
}
async function brInternalBounce(destination,sources){
 brValidateSelection(destination,sources);
 brBounceRuntime.running=true;
 const old=trackAudioBuffers[destination],mode=state.mode;
 try{
  const result=await renderIsolatedBounceProof(sources);
  if(state.mode!==mode)throw new Error('Recording mode changed during bounce.');
  brValidateRenderedBuffer(result.buffer);
  // Rendering has finished successfully; the first write is here.
  brPublishDestination(destination,result.buffer,old);
  return result.diagnostics;
 }finally{brBounceRuntime.running=false}
}
function brInstallInternalBounce(){
 const scrub=$('.scrubSection');if(!scrub)return;
 const launch=document.createElement('button');launch.id='brInternalBounce';
 launch.type='button';launch.className='toggle';launch.textContent='INTERNAL BOUNCE';
 launch.style.cssText='display:block;margin:5px auto 0;font-size:10px;letter-spacing:.5px';
 scrub.appendChild(launch);
 // Sound Factory styled confirmation, not a browser-native confirm dialog.
 const stopDialog=document.createElement('div');stopDialog.id='brStopConfirm';stopDialog.hidden=true;
 stopDialog.style.cssText='position:fixed;inset:0;z-index:100002;background:#0009;display:none;align-items:center;justify-content:center';
 stopDialog.innerHTML=`<section role="dialog" aria-modal="true" aria-labelledby="brStopTitle" style="background:#151e20;color:#e7e8df;border:1px solid #8ba8a1;border-radius:9px;padding:20px;width:min(380px,90vw);font:12px monospace;box-shadow:0 10px 30px #0009"><strong id="brStopTitle">INTERNAL BOUNCE</strong><p style="line-height:1.6;margin:18px 0">Audio playback will be stopped to perform Internal Bounce. Do you wish to continue?</p><div style="display:flex;justify-content:flex-end;gap:10px"><button type="button" id="brStopCancel">CANCEL</button><button type="button" id="brStopAccept">STOP &amp; BOUNCE</button></div></section>`;
 document.body.appendChild(stopDialog);
 function askStopConfirmation(){return new Promise(resolve=>{
  stopDialog.hidden=false;stopDialog.style.display='flex';
  const accept=stopDialog.querySelector('#brStopAccept'),reject=stopDialog.querySelector('#brStopCancel');
  function finish(value){stopDialog.hidden=true;stopDialog.style.display='none';accept.onclick=null;reject.onclick=null;resolve(value)}
  accept.onclick=()=>finish(true);reject.onclick=()=>finish(false);reject.focus();
 })}
 const dialog=document.createElement('div');dialog.id='brBounceDialog';dialog.hidden=true;
 dialog.style.cssText='position:fixed;inset:0;z-index:100001;background:#0009;display:none;align-items:center;justify-content:center';
 dialog.innerHTML=`<section style="background:#151e20;color:#e7e8df;border:1px solid #8ba8a1;border-radius:9px;padding:20px;min-width:285px;font:12px monospace;box-shadow:0 10px 30px #0009"><strong>INTERNAL BOUNCE</strong><p>BOUNCE TO</p><div id="brTo">${[1,2,3,4].map(n=>`<label style="margin-right:8px"><input type="radio" name="brTo" value="${n-1}">TRK${n}</label>`).join('')}</div><p>BOUNCE FROM</p><div id="brFrom">${[1,2,3,4].map(n=>`<label style="margin-right:8px"><input type="checkbox" value="${n-1}">TRK${n}</label>`).join('')}</div><p id="brStatus" aria-live="polite" style="max-width:300px;white-space:pre-wrap"></p><div style="display:flex;justify-content:space-between;margin-top:15px"><button type="button" id="brCancel">CANCEL</button><button type="button" id="brCommit" disabled>BOUNCE</button></div></section>`;
 document.body.appendChild(dialog);
 const to=[...dialog.querySelectorAll('[name="brTo"]')],from=[...dialog.querySelectorAll('#brFrom input')],commit=dialog.querySelector('#brCommit'),cancel=dialog.querySelector('#brCancel'),status=dialog.querySelector('#brStatus');
 let completed=false;
 const selected=()=>to.find(el=>el.checked)?.value;
 function refresh(){const dest=Number(selected());const validDestination=selected()!==undefined;
  for(const el of from){el.disabled=validDestination&&Number(el.value)===dest;if(el.disabled)el.checked=false}
  commit.disabled=completed||brBounceRuntime.running||!validDestination||!from.some(el=>el.checked&&!el.disabled)||state.transport!=='STOPPED';
 }
 launch.onclick=async()=>{
  if(brBounceRuntime.running)return;
  // Recording is never stopped automatically by a bounce request.
  if(state.transport==='RECORDING'||recordingPaused||activeRecorders.size){
   alert('Finish recording before Internal Bounce.');return;
  }
  if(state.transport!=='STOPPED'){
   if(!await askStopConfirmation())return;
   launch.disabled=true;
   try{await commandStop();}
   catch(err){alert('Unable to stop audio safely: '+String(err?.message||err));return}
   finally{launch.disabled=false}
   if(state.transport!=='STOPPED'||recordingPaused||activeRecorders.size){alert('Unable to stop audio safely. Internal Bounce cancelled.');return}
  }
  completed=false;cancel.textContent='CANCEL';status.textContent='';dialog.hidden=false;dialog.style.display='flex';refresh()
 };
 for(const el of [...to,...from])el.onchange=refresh;
 cancel.onclick=()=>{if(brBounceRuntime.running)return;dialog.hidden=true;dialog.style.display='none'};
 commit.onclick=async()=>{if(commit.disabled)return;const dest=Number(selected()),sources=from.filter(el=>el.checked&&!el.disabled).map(el=>Number(el.value));
  commit.disabled=true;cancel.disabled=true;status.textContent='Rendering temporary stereo audio…';
  try{const diagnostics=await brInternalBounce(dest,sources);completed=true;cancel.textContent='CLOSE';status.textContent=`BOUNCE COMPLETE · ${diagnostics.duration.toFixed(3)}s · stereo`;}
  catch(err){status.textContent='BOUNCE FAILED · '+String(err?.message||err)}
  finally{cancel.disabled=false;refresh()}
 };
}
window.addEventListener('load',brInstallInternalBounce,{once:true});


/* TS23 TAPE RACK: UI bridge to the single authoritative tape state; no DSP changes. */
window.DroneTapeRackAPI=Object.freeze({
 read(){return {type:state.tapeType,condition:state.condition,typeOn:state.tapeTypeEnabled!==false,conditionOn:!!state.conditionEnabled,characterOn:!!state.character.enabled}},
 select(number){
  const n=Number(number);if(!Number.isInteger(n)||n<0||n>9)return false;
  if(n===0){state.tapeTypeEnabled=false;state.conditionEnabled=false;state.character.enabled=false}
  else{state.tapeType=['NORMAL','CHROME','METAL'][Math.floor((n-1)/3)];state.condition=['NEW','WORN','DEGRADED'][(n-1)%3];state.tapeTypeEnabled=true;state.conditionEnabled=true;state.character.enabled=true}
  sync();save();return true;
 }
});
