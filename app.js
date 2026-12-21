const TEST_URL='Assets/test-audio.wav';
const MODULES={field:{name:'FIELD RECORDER',limit:null},loop:{name:'LOOPBOX',limit:60},osc:{name:'THE OSCILLATRON',sub:'OSC-1000',limit:60},drone:{name:'DRONE MACHINE',sub:'D84M',limit:60},cutting:{name:'CUTTING ROOM',sub:'LAT-2000',limit:60}};
const defaultRack=()=>({character:true,condition:true,tapetype:true,effects:true,age:0,hiss:0,wf:0,conditionVal:'new',tapetypeVal:'normal',tremolo:0,delay:0,reverb:0,phaser:0,width:0,tremoloOn:true,delayOn:true,reverbOn:true,phaserOn:true,widthOn:true,tapeGain:35,fxSpeed:0});
const defaultModule=()=>({rack:defaultRack(),start:0,duration:0,fadeIn:0,fadeOut:0,status:'stopped',position:0,hasAudio:false,buffer:null,name:'NO AUDIO'});
const state={active:'field',frs:'focus',master:{tone:50,volume:50,mute:false},workingLoop:FactoryWorkingLoop.create(),workspaces:ModuleWorkspaces.create(Object.keys(MODULES),'field'),modules:{field:defaultModule(),loop:defaultModule(),osc:defaultModule(),drone:defaultModule(),cutting:defaultModule()},field:{channels:2,recLevel:75,micOn:false,micChar:50,speakerOn:false,speakerChar:50,loop:false},loop:{armL:false,armR:false,levelL:75,levelR:75,pan1:0,pan2:0,balance:50,sos:false,length:0,loopOn:true,recordMode:'onepass',metronome:false,bpm:80,metronomeVol:50,eraseHead:'off',eraseHeadPosition:0,spliceOn:true,spliceAngle:45,spliceQualityAmount:50,spliceMix:100,input:'IN 1',reverse:false,reverse1:false,reverse2:false,rampMode:'short',scopeMix:100,scrubRec:true,scrubSensitivity:0,speedMod:0,micOn:false,micChar:50,speakerOn:false,speakerChar:50},osc:{fxOn:{tremolo:true,delay:true,reverb:true,phaser:true,width:true},depth:{tremolo:35,delay:50,reverb:50,phaser:40,width:45},waveAttack:20,waveTime:0,waveRelease:45,waveSensitivity:60,waveBlend:100,waveSize:100,waveGranularity:20,pitchAttack:10,pitchRelease:25,filter:50,resonance:25,filterModel:'goom',filterOn:true,filterBlend:100,link:true,invert:false,hold:false,slide:false,poly3:false,pitchMode:'harmonic',blend:45,chordNotes:[],octave:0,glide:20,loopOn:true,mode:'continuous',performanceLanes:OscPerformance.createLanes(),lastPitch:'ROOT',pitchRatio:1,activeNote:null},drone:{tracks:Array.from({length:4},()=>({buffer:null,name:'EMPTY',volume:75,pan:0,filter:100,mute:false,solo:false,frequency:'loop',xfade:1})),page:'controls',smallPage:'fx',autoMix:true,autoMixSpeed:0,channelAuto:'med',characterAuto:'med',flight:{takeOff:50,flightTime:50,landing:50},gameActive:false,gameName:null,gameVolume:40,timer:'OFF',spliceOn:true,speTime:'5',speProb:'x1',workingLoopTracks:[]},preferences:{recordStart:'one',countIn:true,countBars:1,countMeter:4,defaultTempo:80,metronomeDefault:false,metronomeVol:50,recordMode:'onepass',scrubRecDefault:true,rampDefault:'short'},cutting:CuttingRoom.create(),capture:PerformanceCapture.create(),testBuffer:null};
let ctx,src,nodes={},loopMixNodes=null,startedAt=0,startedPos=0,raf,micStream,recordGraph=[],recordProcessor=null,recordFrames=[],armedInput=null,meterRaf=null,captureBootstrap=null,captureDevices=[],playbackGeneration=0,sourceGate=null,loopInputAnalyser=null,loopMeterSilent=null,loopMeterMonitorRaf=null,countInToken=0,loopTransportVelocity=0,loopTransportManual=false,loopMotorRamp=null,loopMotorRampTimer=null,droneSources=[],droneTrackNodes=[],droneAutoTimer=null,droneGameTimer=null,captureProcessor=null,captureSilent=null,captureChunks=null,captureTimer=null,captureStopping=false;
let d84mAssets={ageNoise:null,hiss:null,reverb:null},d84mAssetsPromise=null,conditionTimer=null,conditionEventTimer=null;
const RECOVERY_KEY='sf-mki-rc117';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const fmt=s=>`${String(Math.floor(Math.max(0,s)/60)).padStart(2,'0')}:${String(Math.floor(Math.max(0,s)%60)).padStart(2,'0')}`;
async function ensureCtx(){if(!ctx)ctx=new (window.AudioContext||window.webkitAudioContext)();await ctx.resume();return ctx}
async function loadD84MProcessingAssets(){
 if(d84mAssetsPromise)return d84mAssetsPromise;
 d84mAssetsPromise=(async()=>{
  await ensureCtx();
  const decode=async url=>{const r=await fetch(url);if(!r.ok)throw new Error(`HTTP ${r.status} loading ${url}`);return ctx.decodeAudioData((await r.arrayBuffer()).slice(0))};
  const [age,hiss,rev]=await Promise.allSettled([decode('Assets/audio/character/Age Noise Loop.wav'),decode('Assets/audio/character/Tape Hiss Loop.wav'),decode('Assets/audio/irs/04_ST_Hall_05.wav')]);
  if(age.status==='fulfilled')d84mAssets.ageNoise=age.value;
  if(hiss.status==='fulfilled')d84mAssets.hiss=hiss.value;
  if(rev.status==='fulfilled')d84mAssets.reverb=rev.value;
  return d84mAssets;
 })();
 return d84mAssetsPromise;
}
function connectLoopMix(source,dest){
 const split=ctx.createChannelSplitter(2),p1=ctx.createStereoPanner(),p2=ctx.createStereoPanner(),g1=ctx.createGain(),g2=ctx.createGain(),sum=ctx.createGain(),b=state.loop.balance??50;
 p1.pan.value=(state.loop.pan1||0)/100;p2.pan.value=(state.loop.pan2||0)/100;g1.gain.value=Math.min(1,(100-b)/50);g2.gain.value=Math.min(1,b/50);
 source.connect(split);split.connect(p1,0);split.connect(p2,1);p1.connect(g1);p2.connect(g2);g1.connect(sum);g2.connect(sum);sum.connect(dest);loopMixNodes={p1,p2,g1,g2};return [split,p1,p2,g1,g2,sum];
}
function isAudioBufferLike(b){return !!(b&&typeof b.getChannelData==='function'&&Number.isFinite(b.numberOfChannels)&&b.numberOfChannels>0&&Number.isFinite(b.length)&&b.length>0&&Number.isFinite(b.sampleRate)&&b.sampleRate>0)}
function wrapLoopPosition(pos,max){return max?((Number(pos||0)%max)+max)%max:0}
function sliceToPhysicalLoop(buffer,start=0,dur=null){
 if(!isAudioBufferLike(buffer)||!ctx)return buffer;
 const sr=buffer.sampleRate,totalDur=buffer.duration,st=Math.max(0,Math.min(totalDur,Number(start)||0)),wanted=Math.max(0,Math.min(60,dur==null?totalDur-st:Number(dur)||0));
 const frames=Math.max(1,Math.round(wanted*sr)),out=ctx.createBuffer(buffer.numberOfChannels,frames,sr),src0=Math.max(0,Math.min(buffer.length,Math.round(st*sr))),n=Math.max(0,Math.min(frames,buffer.length-src0));
 for(let c=0;c<buffer.numberOfChannels;c++){const srcData=buffer.getChannelData(c),dst=out.getChannelData(c);if(n)dst.set(srcData.subarray(src0,src0+n),0)}
 return out;
}
async function init(){await ensureCtx();await loadD84MProcessingAssets();const ab=await fetch(TEST_URL).then(r=>r.arrayBuffer());state.testBuffer=await ctx.decodeAudioData(ab);const f=state.modules.field;f.buffer=state.testBuffer;f.hasAudio=true;f.duration=state.testBuffer.duration;f.name='Test Audio - MkI (TRIMMED).wav';FactoryWorkingLoop.registerOriginal(state.workingLoop,{id:'bundled-test-audio',name:f.name,duration:f.duration,sampleRate:f.buffer.sampleRate,channels:f.buffer.numberOfChannels,origin:'bundled',content:f.buffer});restore();state.workspaces.active=state.active;for(const [name,w] of Object.entries(state.workspaces.modules))w.suspended=name!==state.active;if(!f.buffer){f.buffer=state.testBuffer;f.hasAudio=true;f.duration=state.testBuffer.duration;f.name='Test Audio - MkI (TRIMMED).wav'}updateUI()}
function drawWave(c,b,start=0,duration=null,channel=0){if(!c)return;const g=c.getContext('2d'),w=c.width,h=c.height;g.clearRect(0,0,w,h);if(!b)return;g.strokeStyle='#63ff82';g.beginPath();const d=b.getChannelData(Math.min(channel,b.numberOfChannels-1)),sr=b.sampleRate,s0=Math.floor(start*sr),len=Math.floor((duration||b.duration)*sr),step=Math.max(1,Math.floor(len/w));for(let x=0;x<w;x++){let mn=1,mx=-1,base=s0+x*step;for(let i=0;i<step;i++){let v=d[base+i]||0;mn=Math.min(mn,v);mx=Math.max(mx,v)}g.moveTo(x,(1+mn)*h/2);g.lineTo(x,(1+mx)*h/2)}g.stroke()}
function setPlayhead(el,m){if(!el)return;if(state.active==='loop'){el.style.left='50%';return}const dur=m?.duration||0,p=dur?Math.max(0,Math.min(1,(m.position||0)/dur)):0;el.style.left=(p*100)+'%'}
function drawLoopTape(c,b,duration,position,channel=0,reverseContent=false){if(!c)return;const g=c.getContext('2d'),w=c.width,h=c.height;g.clearRect(0,0,w,h);if(!b||!duration)return;g.strokeStyle='#63ff82';g.beginPath();const d=b.getChannelData(Math.min(channel,b.numberOfChannels-1)),sr=b.sampleRate,total=Math.max(1,Math.floor(duration*sr)),half=Math.floor(w/2);const spp=Math.max(1,Math.floor(total/w));for(let x=0;x<w;x++){let rel=(x-half)*spp,center=Math.floor(position*sr)+rel;center=((center%total)+total)%total;let mn=1,mx=-1;for(let i=0;i<spp;i++){let idx=(center+i)%total;if(reverseContent)idx=(total-1-idx+total)%total;const v=idx<d.length?(d[idx]||0):0;mn=Math.min(mn,v);mx=Math.max(mx,v)}g.moveTo(x,(1+mn)*h/2);g.lineTo(x,(1+mx)*h/2)}g.stroke();if(state.loop.spliceOn!==false){let delta=-Math.floor(position*sr);delta=((delta+total/2)%total+total)%total-total/2;const x=half+delta/spp;if(x>=-12&&x<=w+12){g.save();g.strokeStyle='#2196f3';g.lineWidth=3;g.beginPath();if((state.loop.spliceAngle||45)===45){g.moveTo(x-9,h);g.lineTo(x+9,0)}else{g.moveTo(x,0);g.lineTo(x,h)}g.stroke();g.restore()}}}
function updateLoopMechanism(durationSec=0,position=0){
 const svg=$('#loopMechanismSvg'),path=$('#loopTapePath'),left=$('#loopReelLeft'),right=$('#loopReelRight'),head=$('#loopPlayHead'),splice=$('#loopSpliceMarker');if(!svg||!path||!left||!right||!head||!splice)return;
 const dur=Math.max(0,Math.min(60,Number(durationSec)||0)),u=dur/60,half=150+u*210,cx=500,cy=73,lx=cx-half,rx=cx+half,r=42,top=cy-r,bottom=cy+r;
 /* Schematic closed loop: straight runs between equal reels with semicircular wrap at each end. */
 const d=`M ${cx} ${top} L ${lx} ${top} A ${r} ${r} 0 0 0 ${lx} ${bottom} L ${rx} ${bottom} A ${r} ${r} 0 0 0 ${rx} ${top} L ${cx} ${top}`;path.setAttribute('d',d);
 const frac=dur?wrapLoopPosition(position,dur)/dur:0,rot=dur?frac*720:0;left.setAttribute('transform',`translate(${lx} ${cy}) rotate(${-rot})`);right.setAttribute('transform',`translate(${rx} ${cy}) rotate(${-rot})`);head.setAttribute('transform',`translate(${cx} ${top})`);
 splice.setAttribute('d',d);try{const len=path.getTotalLength(),seg=Math.max(10,Math.min(24,len*.018));splice.style.strokeDasharray=`${seg} ${Math.max(1,len-seg)}`;splice.style.strokeDashoffset=`${-(frac*len)}`;}catch{}splice.style.opacity=(dur>0&&state.loop.spliceOn!==false)?'1':'0';
}
let lastLoopTapeDraw=0;function refreshLoopTapeView(buffer=null,duration=null,force=false){const m=state.modules.loop;if(state.active!=='loop')return;const now=performance.now();if(!force&&now-lastLoopTapeDraw<45)return;lastLoopTapeDraw=now;const b=buffer||m.buffer,durationSec=duration??m.duration??state.loop.length??0;drawLoopTape($('#loopWave1'),b,durationSec,m.position||0,0,!!state.loop.reverse1);drawLoopTape($('#loopWave2'),b,durationSec,m.position||0,1,!!state.loop.reverse2);setPlayhead($('#loopPlayhead1'),m);setPlayhead($('#loopPlayhead2'),m);updateLoopMechanism(durationSec,m.position||0)}
function loopPlaybackBuffer(base){
 if(!base)return base;
 const m=state.modules.loop,layer=m.scrubLayer;
 // SCRUB MIX remains a non-destructive content layer. Fixed physical tape events
 // such as ERASE HEAD and SPLICE are applied later, after per-track content reverse.
 let out=base;
 if(layer&&layer.length===base.length&&layer.sampleRate===base.sampleRate){
  const mix=Math.max(0,Math.min(1,(state.loop.scopeMix??100)/100));
  if(mix>0){
   const ch=Math.max(base.numberOfChannels,layer.numberOfChannels);out=ctx.createBuffer(ch,base.length,base.sampleRate);
   for(let c=0;c<ch;c++){
    const dry=base.getChannelData(Math.min(c,base.numberOfChannels-1)),wet=layer.getChannelData(Math.min(c,layer.numberOfChannels-1)),dst=out.getChannelData(c);
    for(let i=0;i<dst.length;i++)dst[i]=Math.max(-1,Math.min(1,dry[i]*(1-mix)+wet[i]*mix));
   }
  }
 }
 return out;
}
function reverseAudioBuffer(buffer){
 if(!buffer||!ctx)return buffer;
 const out=ctx.createBuffer(buffer.numberOfChannels,buffer.length,buffer.sampleRate);
 for(let c=0;c<buffer.numberOfChannels;c++){const a=buffer.getChannelData(c),b=out.getChannelData(c);for(let i=0,j=a.length-1;i<a.length;i++,j--)b[i]=a[j]}
 return out;
}
function applyPerTrackReverse(buffer){
 if(!buffer||!ctx||(!state.loop.reverse1&&!state.loop.reverse2))return buffer;
 const out=ctx.createBuffer(buffer.numberOfChannels,buffer.length,buffer.sampleRate);
 for(let c=0;c<buffer.numberOfChannels;c++){const a=buffer.getChannelData(c),b=out.getChannelData(c),rev=(c===0?state.loop.reverse1:c===1?state.loop.reverse2:false);if(rev){for(let i=0,j=a.length-1;i<a.length;i++,j--)b[i]=a[j]}else b.set(a)}
 return out;
}
function loopTransportBuffer(base){
 // RC99: per-track REVERSE changes content orientation only. The physical tape,
 // shared splice point and erase-head position remain fixed. Internal transport
 // reverse is retained only for audible REW/scrub mechanics.
 let layered=loopPlaybackBuffer(base);
 layered=applyPerTrackReverse(layered);
 layered=applyEraseHeadPlayback(layered,state.loop.eraseHeadPosition||0);
 const spliced=splicePlaybackBuffer(layered);
 return state.loop.reverse?reverseAudioBuffer(spliced):spliced;
}
function loopSendBuffer(base){return applyPerTrackReverse(base)}
// RC104: transport/source teardown is deliberately separate from the common rack.
// STOP/PAUSE/scrub/splice/source restarts may stop or replace the module source, but
// Delay/Reverb (and the rest of the common rack) remain alive so their tails overhang naturally.
function disconnect(){clearLoopMotorRamp();stopDroneAutomation();if(state.active==='osc'){oscStopVoices();oscDryGain=null;oscPitchBus=null;}oscDestroyLocalFilter();playbackGeneration++;for(const ds of droneSources){try{ds.onended=null}catch{}try{ds.stop()}catch{}try{ds.disconnect()}catch{}}droneSources=[];droneTrackNodes=[];if(src){try{src.onended=null}catch{}try{src.stop()}catch{}try{src.disconnect()}catch{}src=null;sourceGate=null}cancelAnimationFrame(raf)}
function teardownCommonRack(){disconnect();Object.values(nodes).flatMap(n=>Array.isArray(n)?n:[n]).forEach(n=>{if(!n)return;try{if(n.stop)n.stop()}catch{}try{if(n.disconnect)n.disconnect()}catch{}});nodes={}}
function shaperCurve(amount){const n=2048,a=new Float32Array(n),k=1+amount*5;for(let i=0;i<n;i++){let x=i*2/n-1;a[i]=amount?Math.tanh(x*k)/Math.tanh(k):x}return a}
function impulseForContext(audioContext,seconds=1.8,decay=2.2,random=Math.random){const rate=audioContext.sampleRate,len=Math.floor(rate*seconds),b=audioContext.createBuffer(2,len,rate);for(let ch=0;ch<2;ch++){const d=b.getChannelData(ch);for(let i=0;i<len;i++)d[i]=(random()*2-1)*Math.pow(1-i/len,decay)}return b}
function buildGraph(){
 // The shared rack is persistent in the live context. Transport teardown only
 // disconnects module sources, so Delay/Reverb tails continue through STOP,
 // PAUSE, scrub, splice and source reposition operations.
 if(nodes.input)return nodes.input;
 nodes=SoundFactoryRack.create({context:ctx,assets:d84mAssets,makeShaperCurve:shaperCurve,makeImpulse:(audioContext,seconds,decay)=>impulseForContext(audioContext,seconds,decay)});
 applyLiveParams();return nodes.input
}
function connectD84MWowFlutter(source){if(!source?.playbackRate||!nodes.wfDepths)return;for(const mod of nodes.wfDepths){try{mod.connect(source.playbackRate)}catch{}}if(nodes.conditionDriftGain){try{nodes.conditionDriftGain.connect(source.playbackRate)}catch{}}if(nodes.conditionWowDepth){try{nodes.conditionWowDepth.connect(source.playbackRate)}catch{}}if(nodes.conditionFlutterDepth){try{nodes.conditionFlutterDepth.connect(source.playbackRate)}catch{}}}
function tapeMotionActive(){
 const m=state.modules[state.active];
 if(!m)return false;
 if(loopTransportManual&&state.active==='loop')return true;
 return m.status==='playing'||m.status==='recording'||m.status==='loop-recording';
}
function applyRackConfiguration(graph,audioContext,{active,rack:r,master:masterState,frs,micCfg,tapeMoving=true,assets=d84mAssets,runConditionEngine=false}){
 const now=audioContext.currentTime;
 graph.master.gain.cancelScheduledValues(now);graph.master.gain.setTargetAtTime(masterState.mute?0:masterState.volume/100,now,.015);
 const tone=Math.max(0,Math.min(100,masterState.tone));graph.masterTone.gain.cancelScheduledValues(now);graph.masterTone.gain.setTargetAtTime((tone-50)/50*9,now,.02);
 if(!graph.fixedGraph)return;

 const dsp=typeof TrackCharacterDSP!=='undefined'?TrackCharacterDSP:SoundFactoryRack.DSP;
 dsp.applyProcessor(graph,'mic',micCfg.micChar,!!micCfg.micOn,now,shaperCurve);
 dsp.applyProcessor(graph,'speaker',micCfg.speakerChar,!!micCfg.speakerOn,now,shaperCurve);

 // ----- D84M CHARACTER live behaviour -----
 const charOn=!!r.character,age=charOn?Math.max(0,Math.min(1,r.age/100)):0,hiss=charOn?Math.max(0,Math.min(1,r.hiss/100)):0,wf=charOn?Math.max(0,Math.min(1,r.wf/100)):0;
 graph.ageLow.gain.setTargetAtTime(-5.5*age,now,.035);graph.ageMid.gain.setTargetAtTime(4.5*age,now,.035);graph.ageHigh.gain.setTargetAtTime(-8*age,now,.035);
 graph.ageNoiseGain.gain.setTargetAtTime(assets.ageNoise?age*.55:0,now,.035);
 const tapeMult=!r.tapetype?1:(r.tapetypeVal==='metal'?.62:r.tapetypeVal==='chrome'?1.15:1.85),ageMult=1+age,effectiveHiss=Math.min(1,hiss*tapeMult*ageMult);
 // Hiss belongs to moving tape. AGE remains deliberately persistent as machine hum when stopped.
 graph.hissGain.gain.setTargetAtTime(assets.hiss&&tapeMoving?effectiveHiss*.60:0,now,.025);
 const wfAmount=Math.min(1,wf*ageMult),wfDepthBase=[.0085,.0030,.0028,.0017],wfRate=frs==='sleep'?.5:frs==='relax'?.75:1;
 graph.wfDepths.forEach((g,i)=>g.gain.setTargetAtTime(wfDepthBase[i]*wfAmount,now,.04));graph.wfOscillators.forEach((o,i)=>o.frequency.setTargetAtTime(graph.wfBase[i]*wfRate,now,.08));

 // ----- RC106 TAPE TYPE: exaggerated but cassette-faithful formulation hierarchy. -----
 const tv=r.tapetypeVal||'normal',drive=Math.max(0,Math.min(1,r.tapeGain/100)),typeEnabled=!!r.tapetype;
 let lowGain=0,highCutoff=20000;
 if(typeEnabled){
  if(tv==='normal'){lowGain=3.8;highCutoff=12500-drive*3300}
  else if(tv==='chrome'){lowGain=1.6;highCutoff=17500-drive*2200}
  else {lowGain=0;highCutoff=20000-drive*650}
 }
 graph.typeLow.gain.setTargetAtTime(lowGain,now,.05);graph.typeHigh.frequency.setTargetAtTime(highCutoff,now,.05);

 // GAIN / COMP / SAT now belongs to Tape Type both visually and electrically.
 const ta=typeEnabled?Math.max(.18,drive):0,tDry=Math.cos(ta*Math.PI/2),tWet=Math.sin(ta*Math.PI/2);
 graph.tapeDry.gain.cancelScheduledValues(now);graph.tapeWet.gain.cancelScheduledValues(now);graph.tapeDry.gain.setTargetAtTime(typeEnabled?tDry:1,now,.012);graph.tapeWet.gain.setTargetAtTime(typeEnabled?tWet:0,now,.012);
 const driveDb=(drive-.35)*12;graph.tapeInput.gain.setTargetAtTime(typeEnabled?Math.pow(10,driveDb/20):1,now,.02);
 const cfg=tv==='metal'?{th:-9,ratio:1.65,knee:6,atk:.0065,rel:.14,sat:.09}:tv==='chrome'?{th:-16,ratio:2.6,knee:9,atk:.005,rel:.18,sat:.22}:{th:-22,ratio:3.7,knee:14,atk:.0038,rel:.24,sat:.37};
 graph.tapeComp.threshold.setTargetAtTime(cfg.th,now,.02);graph.tapeComp.ratio.setTargetAtTime(cfg.ratio,now,.02);graph.tapeComp.knee.setTargetAtTime(cfg.knee,now,.02);graph.tapeComp.attack.setTargetAtTime(cfg.atk,now,.02);graph.tapeComp.release.setTargetAtTime(cfg.rel,now,.02);
 const satScale=tv==='metal'?(0.18+drive*.58):tv==='chrome'?(0.28+drive*.82):(0.38+drive*1.05);
 graph.tapeSat.curve=shaperCurve(typeEnabled?cfg.sat*satScale:0);graph.tapeMakeup.gain.setTargetAtTime(typeEnabled?Math.pow(10,(-driveDb*.35)/20):1,now,.02);

 // TAPE CONDITION: NEW / WORN / DEGRADED. Detailed stochastic movement is maintained by conditionEngineTick().
 let cv=r.conditionVal||'new';if(cv==='normal')cv='new';const condEnabled=!!r.condition;
 const damaged=condEnabled&&cv!=='new';graph.condDry.gain.setTargetAtTime(damaged?0:1,now,.012);graph.condWet.gain.setTargetAtTime(damaged?1:0,now,.012);
 // RC112 fixed condition-stage trims: preserve the approved damage behaviour without AGC; increasingly damaged tape is fractionally quieter, never louder.
 const condTrimDb=!condEnabled||cv==='new'?0:(cv==='worn'?-2.0:-4.0);graph.condTrim.gain.setTargetAtTime(Math.pow(10,condTrimDb/20),now,.035);
 graph.condHp.frequency.setTargetAtTime(cv==='degraded'?65:(cv==='worn'?35:20),now,.03);
 if(!damaged){graph.condLp.frequency.setTargetAtTime(20000,now,.03);graph.condDrive.curve=shaperCurve(0);graph.condDropL.gain.setTargetAtTime(1,now,.01);graph.condDropR.gain.setTargetAtTime(1,now,.01);graph.condPan.pan.setTargetAtTime(0,now,.02);graph.condNoiseGain.gain.setTargetAtTime(0,now,.03);graph.condPrintGain.gain.setTargetAtTime(0,now,.03);graph.conditionDriftGain.gain.setTargetAtTime(0,now,.05);graph.conditionWowDepth.gain.setTargetAtTime(0,now,.05);graph.conditionFlutterDepth.gain.setTargetAtTime(0,now,.05)}
 else if(runConditionEngine){graph.condDrive.curve=shaperCurve(cv==='degraded'?.16:.035);graph.condPrintGain.gain.setTargetAtTime(tapeMoving?(cv==='degraded'?.040:.006):0,now,.06)}
 else {const severe=cv==='degraded';graph.condLp.frequency.setTargetAtTime(severe?7200:13500,now,.03);graph.condDrive.curve=shaperCurve(severe?.16:.035);graph.condDropL.gain.setTargetAtTime(severe?.92:.98,now,.01);graph.condDropR.gain.setTargetAtTime(severe?.88:.97,now,.01);graph.condPan.pan.setTargetAtTime(severe?-.035:.012,now,.02);graph.condNoiseGain.gain.setTargetAtTime(tapeMoving?(severe?.028:.008):0,now,.03);graph.condPrintGain.gain.setTargetAtTime(tapeMoving?(severe?.040:.006):0,now,.06);graph.conditionDriftGain.gain.setTargetAtTime(tapeMoving?(severe?.0035:.0012):0,now,.05);graph.conditionWowDepth.gain.setTargetAtTime(tapeMoving?(severe?.005:.0015):0,now,.05);graph.conditionFlutterDepth.gain.setTargetAtTime(tapeMoving?(severe?.0025:.0007):0,now,.05)}
 if(runConditionEngine)startConditionEngine();
 // ----- D84M donor effects. Section bypass drives the donor amounts to zero. -----
 const fxOn=!!r.effects,amt=(key,v)=>fxOn&&r[key]!==false?Math.max(0,Math.min(1,v/100)):0,tr=amt('tremoloOn',r.tremolo),de=amt('delayOn',r.delay),rv=amt('reverbOn',r.reverb),ph=amt('phaserOn',r.phaser),wi=amt('widthOn',r.width);
 const trDepth=tr*.82,trDrift=tr*.11;graph.tremoloDepthLeft.gain.setTargetAtTime(-trDepth,now,.03);graph.tremoloDepthRight.gain.setTargetAtTime(-trDepth,now,.03);graph.tremoloDriftLeft.gain.setTargetAtTime(-trDrift,now,.03);graph.tremoloDriftRight.gain.setTargetAtTime(trDrift,now,.03);
 const speedFactor=Math.max(.25,1+(r.fxSpeed||0)/100),tremBase=frs==='sleep'?1.5:frs==='relax'?3:5;graph.tremoloOscLeft.frequency.setTargetAtTime(tremBase*speedFactor,now,.05);graph.tremoloOscRight.frequency.setTargetAtTime(tremBase*speedFactor*1.005,now,.05);
 graph.delayWet.gain.setTargetAtTime(de*.85,now,.03);graph.delayFeedbackLeft.gain.setTargetAtTime(de*.85,now,.03);graph.delayFeedbackRight.gain.setTargetAtTime(de*.85*.96,now,.03);const filterFrequency=2200-de*1000;graph.delayFilterLeft.frequency.setTargetAtTime(filterFrequency,now,.03);graph.delayFilterRight.frequency.setTargetAtTime(filterFrequency*.97,now,.03);
 let delayTime=frs==='sleep'?.52:frs==='relax'?.38:.28;delayTime/=speedFactor;const stereoOffset=Math.max(.012,Math.min(.055,delayTime*.10));graph.delayLeft.delayTime.setTargetAtTime(delayTime-stereoOffset,now,.05);graph.delayRight.delayTime.setTargetAtTime(delayTime+stereoOffset,now,.05);const drift=Math.min(.035,delayTime*.06);graph.delayDriftLeft.gain.setTargetAtTime(-drift,now,.08);graph.delayDriftRight.gain.setTargetAtTime(drift,now,.08);
 const reverbEnabled=fxOn&&r.reverbOn!==false;graph.reverbDry.gain.setTargetAtTime(reverbEnabled?Math.cos(rv*Math.PI/2)*.98:1,now,.03);graph.reverbWet.gain.setTargetAtTime((reverbEnabled&&graph.reverbNode.buffer)?Math.sin(rv*Math.PI/2)*.46*2.40:0,now,.03);graph.reverbLow.gain.setTargetAtTime(-3,now,.04);graph.reverbMid.gain.setTargetAtTime(2,now,.04);graph.reverbHigh.gain.setTargetAtTime(-9+14*rv,now,.04);
 // RC113 warmer/darker Nebulous-style phaser: PHASER is mix only. The whole speed range stays intentionally slow.
 const setMix=(dry,wet,a)=>{dry.gain.cancelScheduledValues(now);wet.gain.cancelScheduledValues(now);dry.gain.setTargetAtTime(Math.cos(a*Math.PI/2),now,.012);wet.gain.setTargetAtTime(Math.sin(a*Math.PI/2),now,.012)};setMix(graph.phDry,graph.phWet,ph);
 const phFrs=frs==='sleep'?.58:frs==='relax'?.78:1,phOverride=Math.max(.55,Math.min(1.28,1+(r.fxSpeed||0)*.0073)),phRate=phFrs*phOverride;
 graph.phOscL.frequency.setTargetAtTime(.055*phRate,now,.12);graph.phOscR.frequency.setTargetAtTime(.049*phRate,now,.12);
 const depthMs=.1+2.3*wi,width=(80+20*wi)/100,centreDelay=.027,stereoSpread=.014,modulationDepth=(depthMs/1000)*wi;
 graph.widthDelayLeft.delayTime.setTargetAtTime(centreDelay-stereoSpread/2,now,.03);graph.widthDelayRight.delayTime.setTargetAtTime(centreDelay+stereoSpread/2,now,.03);graph.widthPanL.pan.setTargetAtTime(-width,now,.03);graph.widthPanR.pan.setTargetAtTime(width,now,.03);graph.widthDry.gain.setTargetAtTime(1-wi*.25,now,.03);graph.widthWet.gain.setTargetAtTime(wi*.45,now,.03);graph.widthLFOGainL.gain.setTargetAtTime(modulationDepth,now,.03);graph.widthLFOGainR.gain.setTargetAtTime(modulationDepth,now,.03);graph.widthLow.gain.setTargetAtTime(0,now,.03);graph.widthMid.gain.setTargetAtTime(0,now,.03);graph.widthHigh.gain.setTargetAtTime(4*wi,now,.03);
 let left=.32,right=.32*1.16;if(frs==='focus'){left*=1.5;right*=1.5}else if(frs==='relax'){left*=.9375;right*=.9444}else{left*=.5;right*=.5333}graph.widthLFOL.frequency.setTargetAtTime(left*speedFactor,now,.08);graph.widthLFOR.frequency.setTargetAtTime(right*speedFactor,now,.08);

}
function applyLiveParams(){
 if(!ctx||!nodes.master)return;
 applyRackConfiguration(nodes,ctx,{active:state.active,rack:state.modules[state.active].rack,master:state.master,frs:state.frs,micCfg:state.active==='loop'?state.loop:state.field,tapeMoving:tapeMotionActive(),assets:d84mAssets,runConditionEngine:true});
}

const FRS_RATES={focus:1,relax:.75,sleep:.5};
function frsRate(name=state.frs){const base=FRS_RATES[name]||1;return state.active==='loop'?base*(1+(state.loop.speedMod||0)/100):base}
async function changeFRS(next){
 if(!FRS_RATES[next]||next===state.frs)return;
 const m=state.modules[state.active],wasPlaying=m.status==='playing';
 if(!wasPlaying){state.frs=next;applyLiveParams();updateUI();return}
 await ensureCtx();
 if(state.active==='loop'){
  const pos=currentLoopPosition(),max=m.duration||m.buffer?.duration||state.loop.length||0,newRate=frsRate(next),dir=state.loop.reverse?-1:1,now=ctx.currentTime;
  clearLoopMotorRamp();state.frs=next;m.position=pos;startedPos=pos;startedAt=now;loopTransportVelocity=dir*newRate;
  if(src?.playbackRate){holdAudioParam(src.playbackRate,now);src.playbackRate.setTargetAtTime(newRate,now,.018)}
  cancelAnimationFrame(raf);applyLiveParams();updateUI();tick(loopTransportVelocity,max,pos);return;
 }
 if(state.active==='drone'){
  const pos=currentDronePosition();state.frs=next;m.position=pos;disconnect();m.status='paused';applyLiveParams();await playDrone();return;
 }
 if(state.active==='osc'){
  const pos=oscPosition();state.frs=next;m.position=pos;disconnect();m.status='paused';applyLiveParams();await play();return;
 }
 // RC20: overlap the currently playing source with a replacement source at the
 // equivalent source position. A 40 ms equal-time crossfade hides the splice;
 // the playback rate itself changes immediately to the selected fixed FRS rate.
 const max=m.duration||m.buffer.duration,pos=Math.min(max,m.position),newRate=frsRate(next);
 if(pos>=max-.01){state.frs=next;applyLiveParams();updateUI();return}
 const oldSrc=src,oldGate=sourceGate,now=ctx.currentTime,xf=.040;
 const newSrc=ctx.createBufferSource(),newGate=ctx.createGain(),newEdit=ctx.createGain();
 newSrc.buffer=(state.active==='loop'?loopTransportBuffer(m.buffer):m.buffer);newSrc.playbackRate.value=newRate;connectD84MWowFlutter(newSrc);
 newSrc.connect(newGate);newGate.connect(newEdit);
 if(state.active==='loop')connectLoopMix(newEdit,nodes.input);else if(state.active==='osc'){oscCreateLocalFilter(newEdit,nodes.input)}else newEdit.connect(nodes.input);
 newGate.gain.setValueAtTime(0,now);newGate.gain.linearRampToValueAtTime(1,now+xf);
 if(oldGate?.gain){oldGate.gain.cancelScheduledValues(now);oldGate.gain.setValueAtTime(oldGate.gain.value,now);oldGate.gain.linearRampToValueAtTime(0,now+xf)}
 const fi=Math.min(m.fadeIn||0,max),fo=Math.min(m.fadeOut||0,max);let eg=1;
 if(fi&&pos<fi)eg=Math.max(0,pos/fi);if(fo&&pos>max-fo)eg=Math.min(eg,Math.max(0,(max-pos)/fo));
 newEdit.gain.setValueAtTime(eg,now);
 if(fi&&pos<fi)newEdit.gain.linearRampToValueAtTime(1,now+(fi-pos)/newRate);
 if(fo){const fs=Math.max(pos,max-fo);newEdit.gain.setValueAtTime(1,now+(fs-pos)/newRate);newEdit.gain.linearRampToValueAtTime(0,now+(max-pos)/newRate)}
 const thisGeneration=++playbackGeneration;
 const rev=state.active==='loop'&&state.loop.reverse;newSrc.start(0,rev?Math.max(0,max-pos):m.start+pos,rev?Math.max(.001,pos):Math.max(.001,max-pos));
 src=newSrc;sourceGate=newGate;state.frs=next;startedAt=now;startedPos=pos;m.position=pos;if(state.active==='osc'){oscPitchAnchorTime=now;oscPitchAnchorPos=pos;oscPlaybackRate=newRate;}
 cancelAnimationFrame(raf);applyLiveParams();updateUI();tick(newRate,max,pos);
 newSrc.onended=()=>{if(thisGeneration!==playbackGeneration)return;if(m.status==='playing'){const loopShouldWrap=state.active==='loop'&&state.loop.loopOn!==false,oscShouldWrap=state.active==='osc'&&state.osc.loopOn!==false&&state.osc.mode!=='onepass';if((state.active==='field'&&state.field.loop)||loopShouldWrap||oscShouldWrap){m.position=(state.active==='loop'&&state.loop.reverse)?Math.max(0,max-.001):0;m.status='paused';if(state.active==='loop')play(true);else play()}else{m.status='stopped';m.position=(state.active==='loop'&&state.loop.reverse)?0:max;updateUI()}}};
 setTimeout(()=>{if(oldSrc&&oldSrc!==src){try{oldSrc.stop()}catch{}try{oldSrc.disconnect()}catch{}}},55);
}
function clearLoopMotorRamp(){if(loopMotorRampTimer)clearTimeout(loopMotorRampTimer);loopMotorRampTimer=null;loopMotorRamp=null}
function loopMotorRampPosition(t=ctx?.currentTime||0){
 const r=loopMotorRamp;if(!r)return null;const e=Math.max(0,Math.min(r.duration,t-r.startTime)),d=r.duration||.001;
 return wrapLoopPosition(r.startPos+r.startVelocity*e+.5*(r.endVelocity-r.startVelocity)*(e*e/d),r.max);
}
function loopMotorRampVelocity(t=ctx?.currentTime||0){const r=loopMotorRamp;if(!r)return loopTransportVelocity;const u=Math.max(0,Math.min(1,(t-r.startTime)/(r.duration||.001)));return r.startVelocity+(r.endVelocity-r.startVelocity)*u}
function beginLoopMotorRamp(startVelocity,endVelocity,duration,startPos,max,onDone=null){
 clearLoopMotorRamp();if(!ctx||duration<=0)return;const r={startTime:ctx.currentTime,duration,startVelocity,endVelocity,startPos,max};loopMotorRamp=r;loopTransportVelocity=startVelocity;
 loopMotorRampTimer=setTimeout(()=>{if(loopMotorRamp!==r)return;const p=loopMotorRampPosition(r.startTime+r.duration)??startPos;loopMotorRamp=null;loopMotorRampTimer=null;const m=state.modules.loop;m.position=p;startedPos=p;startedAt=ctx.currentTime;loopTransportVelocity=endVelocity;if(onDone)onDone(p)},Math.round(duration*1000)+8)
}
function rampLoopDown(finalStatus,duration){
 const m=state.modules.loop;if(state.active!=='loop'||m.status!=='playing'||!src||!ctx)return false;const max=m.duration||state.loop.length||m.buffer?.duration||0;if(!max)return false;
 const pos=currentLoopPosition(),now=ctx.currentTime,startV=loopMotorRamp?loopMotorRampVelocity(now):(loopTransportVelocity||frsRate()),sign=startV<0?-1:1,endV=sign*.001;
 try{holdAudioParam(src.playbackRate,now);src.playbackRate.linearRampToValueAtTime(.001,now+duration);if(sourceGate){sourceGate.gain.cancelScheduledValues(now);sourceGate.gain.setValueAtTime(Math.max(.0001,sourceGate.gain.value||1),now);sourceGate.gain.setValueAtTime(1,Math.max(now,now+duration-.025));sourceGate.gain.linearRampToValueAtTime(0,now+duration)}}catch{}
 beginLoopMotorRamp(startV,endV,duration,pos,max,p=>{disconnect();m.position=p;m.status=finalStatus;updateUI();refreshLoopTapeView(m.buffer,max,true)});return true;
}
function loopRampSeconds(kind){const mode=state.loop.rampMode||'short';if(mode==='off')return 0;const long=mode==='long';return kind==='pause'?(long?.5:.25):(long?2:1)}
async function play(options=null){
 const suppressRamp=options===true;
 if(state.active==='drone')return playDrone();
 if(state.active==='loop'&&state.modules.loop.status==='loop-armed')return startLoopCountIn(beginLoopArmedRecording);
 if(state.active==='loop'&&state.modules.loop.status==='loop-recording')return;
 if(state.active==='field'&&state.modules.field.status==='armed')return beginArmedRecording();
 if(state.active==='field'&&state.modules.field.status==='recording-paused')return resumeRecording();
 const current=state.modules[state.active],resumeFromPause=current.status==='paused';
 // RC28: PLAY is idempotent. Pressing PLAY while already playing must never
 // tear down/recreate the source, which caused the PPFFFFFFT burst and could
 // strand transport state in PAUSED after repeated presses.
 if(current.status==='playing')return;if(state.active==='loop'&&current.status==='loop-recording'){punchOutLoopRecording();return}if(state.active==='loop'&&current.status==='loop-recording-paused'){return startLoopCountIn(resumeLoopRecording)}if(current.status==='paused'){/* resume from held position */}
 await ensureCtx();const m=state.modules[state.active];if(!m.hasAudio||!m.buffer){if(state.active==='loop')return modal('<div class="sfNotice"><h2>NO TAPE LOOP</h2><p>There is no tape loop to play.</p><p>Record or load a loop first, then PLAY will run the shared tape.</p><button data-act="ok">OK</button></div>',{ok:closeModal});return alert('No audio is loaded in this module.');}if(m.status==='recording')return;clearLoopMotorRamp();disconnect();src=ctx.createBufferSource();src.buffer=(state.active==='loop'?loopTransportBuffer(m.buffer):state.active==='cutting'?renderCuttingBuffer():m.buffer);const rate=frsRate();const motorRampSeconds=(state.active==='loop'&&!state.loop.reverse&&!loopTransportManual&&!suppressRamp)?loopRampSeconds(resumeFromPause?'pause':'play'):0;src.playbackRate.value=motorRampSeconds ? .001 : rate;if(motorRampSeconds)src.playbackRate.linearRampToValueAtTime(rate,ctx.currentTime+motorRampSeconds);const clickGate=ctx.createGain(),editGain=ctx.createGain();sourceGate=clickGate;src.connect(clickGate);clickGate.connect(editGain);/* Mark transport live before the persistent rack applies motion-gated tape parameters. */m.status='playing';const playbackGraph=buildGraph();connectD84MWowFlutter(src);applyLiveParams();if(state.active==='loop')connectLoopMix(editGain,playbackGraph);else if(state.active==='osc'){oscDryGain=ctx.createGain();oscPitchBus=ctx.createGain();const oscBus=ctx.createGain();editGain.connect(oscDryGain);oscDryGain.connect(oscBus);oscPitchBus.connect(oscBus);oscCreateLocalFilter(oscBus,playbackGraph);oscUpdateBlend();setTimeout(()=>oscSpawnVoices(),0)}else editGain.connect(playbackGraph);let max=state.active==='cutting'?src.buffer.duration:(m.duration||m.buffer.duration),pos=Math.min(m.position,Math.max(0,max-.01));const loopRev=state.active==='loop'&&state.loop.reverse;const remain=(loopRev?pos:(max-pos))/rate,clickNow=ctx.currentTime;clickGate.gain.setValueAtTime(0,clickNow);clickGate.gain.linearRampToValueAtTime(1,clickNow+Math.min(.020,remain/3));if(remain>.040){clickGate.gain.setValueAtTime(1,clickNow+remain-.020);clickGate.gain.linearRampToValueAtTime(0,clickNow+remain)}const fi=Math.min(m.fadeIn||0,max),fo=Math.min(m.fadeOut||0,max);editGain.gain.cancelScheduledValues(ctx.currentTime);let g0=1;if(fi&&pos<fi)g0=Math.max(0,pos/fi);if(fo&&pos>max-fo)g0=Math.min(g0,Math.max(0,(max-pos)/fo));editGain.gain.setValueAtTime(g0,ctx.currentTime);if(fi&&pos<fi)editGain.gain.linearRampToValueAtTime(1,ctx.currentTime+(fi-pos)/rate);if(fo){const fadeStart=Math.max(pos,max-fo);editGain.gain.setValueAtTime(1,ctx.currentTime+(fadeStart-pos)/rate);editGain.gain.linearRampToValueAtTime(0,ctx.currentTime+(max-pos)/rate)}startedAt=ctx.currentTime;startedPos=pos;if(state.active==='osc'){oscPitchAnchorTime=ctx.currentTime;oscPitchAnchorPos=pos;oscPlaybackRate=frsRate();oscPerfReplayPhase=null}const thisGeneration=++playbackGeneration;const startOffset=loopRev?Math.max(0,max-pos):m.start+pos;const playDur=loopRev?Math.max(.001,pos):Math.max(.001,max-pos);src.start(0,startOffset,playDur);if(state.active==='loop'){const signedTarget=(loopRev?-1:1)*rate;if(motorRampSeconds)beginLoopMotorRamp(.001,signedTarget,motorRampSeconds,pos,max);else loopTransportVelocity=signedTarget;}updateUI();if(state.active==='loop')startMetro();tick(state.active==='loop'?loopTransportVelocity:rate,max,pos);src.onended=()=>{if(thisGeneration!==playbackGeneration)return;if(m.status==='playing'){const loopShouldWrap=state.active==='loop'&&state.loop.loopOn!==false,oscShouldWrap=state.active==='osc'&&state.osc.loopOn!==false&&state.osc.mode!=='onepass';if((state.active==='field'&&state.field.loop)||loopShouldWrap||oscShouldWrap){m.position=(state.active==='loop'&&state.loop.reverse)?Math.max(0,max-.001):0;m.status='paused';if(state.active==='loop')play(true);else play()}else{m.status='stopped';m.position=(state.active==='loop'&&state.loop.reverse)?0:max;updateUI()}}}}
function conditionState(){const r=state.modules[state.active]?.rack||defaultRack();let cv=r.conditionVal||'new';if(cv==='normal')cv='new';return {enabled:!!r.condition,cv}}
function conditionSignalPeak(){if(!nodes.condAnalyser)return 0;const a=new Uint8Array(nodes.condAnalyser.fftSize);nodes.condAnalyser.getByteTimeDomainData(a);let pk=0;for(const v of a)pk=Math.max(pk,Math.abs(v-128)/128);return pk}
function conditionEngineTick(){
 if(!ctx||!nodes.condLp)return;const now=ctx.currentTime,{enabled,cv}=conditionState(),moving=tapeMotionActive();
 if(!enabled||cv==='new'||!moving){
  nodes.condLp.frequency.setTargetAtTime(cv==='new'||!enabled?20000:(cv==='worn'?11000:5000),now,.08);
  nodes.condNoiseGain.gain.setTargetAtTime(0,now,.045);nodes.condPan.pan.setTargetAtTime(0,now,.08);
  nodes.condDropL.gain.setTargetAtTime(1,now,.025);nodes.condDropR.gain.setTargetAtTime(1,now,.025);
  nodes.conditionDriftGain.gain.setTargetAtTime(0,now,.08);nodes.conditionWowDepth.gain.setTargetAtTime(0,now,.08);nodes.conditionFlutterDepth.gain.setTargetAtTime(0,now,.08);
  if(nodes.condPrintGain)nodes.condPrintGain.gain.setTargetAtTime(0,now,.04);
  return;
 }
 const pk=conditionSignalPeak(),rnd=Math.random;
 if(cv==='worn'){
  // Broad, slow HF wandering around the >8 kHz region; never a fixed periodic sweep.
  const cutoff=9200+rnd()*4300;nodes.condLp.frequency.setTargetAtTime(cutoff,now,.24+rnd()*.30);
  // Continuous low-level scrape/modulation texture, tied to the passing signal rather than detached ticks.
  const noise=(.0013+rnd()*.0021)*(.25+.75*pk);nodes.condNoiseGain.gain.setTargetAtTime(noise,now,.10+rnd()*.14);
  nodes.condNoiseFilter.frequency.setTargetAtTime(4300+rnd()*3800,now,.22);nodes.condPan.pan.setTargetAtTime((rnd()-.5)*.055,now,.18);
  const drift=(rnd()-.5)*.0023;nodes.conditionDriftGain.gain.setTargetAtTime(drift,now,.20+rnd()*.38);nodes.conditionWowOsc.frequency.setTargetAtTime(.18+rnd()*.52,now,.30);nodes.conditionWowDepth.gain.setTargetAtTime(.00045+rnd()*.00125,now,.22);nodes.conditionFlutterOsc.frequency.setTargetAtTime(3.3+rnd()*4.4,now,.22);nodes.conditionFlutterDepth.gain.setTargetAtTime(.0003+rnd()*.00095,now,.18);
  nodes.condPrintGain.gain.setTargetAtTime(.006,now,.08);
 }else{
  // Degraded tape: moving 4–6 kHz ceiling, pronounced but still musical instability,
  // and a continuous surface texture instead of isolated synthetic crack/tick events.
  const cutoff=4000+rnd()*2100;nodes.condLp.frequency.setTargetAtTime(cutoff,now,.16+rnd()*.26);
  const noise=(.0035+rnd()*.0065)*(.22+.78*pk);nodes.condNoiseGain.gain.setTargetAtTime(noise,now,.06+rnd()*.10);
  nodes.condNoiseFilter.frequency.setTargetAtTime(3000+rnd()*4300,now,.13);nodes.condPan.pan.setTargetAtTime((rnd()-.5)*.22,now,.12+rnd()*.17);
  const slow=(rnd()-.5)*.007;nodes.conditionDriftGain.gain.setTargetAtTime(slow,now,.10+rnd()*.30);nodes.conditionWowOsc.frequency.setTargetAtTime(.13+rnd()*.82,now,.20);nodes.conditionWowDepth.gain.setTargetAtTime(.0018+rnd()*.0048,now,.14);nodes.conditionFlutterOsc.frequency.setTargetAtTime(4+rnd()*7,now,.16);nodes.conditionFlutterDepth.gain.setTargetAtTime(.0012+rnd()*.0042,now,.12);
  nodes.condPrintGain.gain.setTargetAtTime(.040,now,.08);
 }
}
function scheduleConditionEvent(){
 clearTimeout(conditionEventTimer);
 if(!ctx||!nodes.condDropL||!nodes.condDropR)return;
 const {enabled,cv}=conditionState(),moving=tapeMotionActive();
 if(!enabled||cv==='new'||!moving){
  const now=ctx.currentTime;
  nodes.condDropL.gain.setTargetAtTime(1,now,.025);nodes.condDropR.gain.setTargetAtTime(1,now,.025);
  conditionEventTimer=setTimeout(scheduleConditionEvent,450);return;
 }
 const worn=cv==='worn',delay=worn?(1300+Math.random()*4200):(450+Math.random()*2100);
 conditionEventTimer=setTimeout(()=>{
  if(!ctx||!nodes.condDropL||!nodes.condDropR)return;
  const now=ctx.currentTime,{enabled:e,cv:c}=conditionState();
  if(!e||c==='new'||!tapeMotionActive()){scheduleConditionEvent();return}
  const isWorn=c==='worn',rnd=Math.random;
  // Most degraded dropouts are moderate (-2 to about -8 dB); rare events can go deeper.
  const baseDepth=isWorn?(0.78+rnd()*.17):(rnd()<.13?(0.24+rnd()*.24):(0.40+rnd()*.40));
  const dur=isWorn?(.028+rnd()*.070):(.060+rnd()*.190);
  const attack=Math.min(dur*.40,isWorn?(.012+rnd()*.012):(.018+rnd()*.030));
  const release=Math.min(dur*.50,isWorn?(.018+rnd()*.024):(.030+rnd()*.055));
  const modeRoll=rnd(),stereoChance=isWorn?.68:.48;
  const mode=modeRoll<stereoChance?'stereo':(modeRoll<(stereoChance+(1-stereoChance)/2)?'left':'right');
  let left=1,right=1;
  if(mode==='left')left=baseDepth;
  else if(mode==='right')right=baseDepth;
  else{
   // Stereo damage is usually imperfectly matched rather than identical in both channels.
   left=Math.max(.18,Math.min(1,baseDepth*(.92+rnd()*.13)));
   right=Math.max(.18,Math.min(1,baseDepth*(.92+rnd()*.13)));
  }
  const shape=(param,target)=>{
   param.cancelScheduledValues(now);
   param.setValueAtTime(Math.max(.001,param.value||1),now);
   param.linearRampToValueAtTime(target,now+attack);
   const holdEnd=Math.max(now+attack,now+dur-release);
   param.setValueAtTime(target,holdEnd);
   param.linearRampToValueAtTime(1,now+dur);
  };
  shape(nodes.condDropL.gain,left);shape(nodes.condDropR.gain,right);
  scheduleConditionEvent();
 },delay);
}
function startConditionEngine(){if(!conditionTimer){conditionTimer=setInterval(conditionEngineTick,180);conditionEngineTick()}if(!conditionEventTimer)scheduleConditionEvent()}
function updateTapeLeds(){const c=$('#compLed'),s=$('#satLed');if(!c||!s||!nodes.tapeAnalyser)return;const r=state.modules[state.active].rack;if(!r.tapetype){c.classList.remove('lit');s.classList.remove('lit');return}const a=new Uint8Array(nodes.tapeAnalyser.fftSize);nodes.tapeAnalyser.getByteTimeDomainData(a);let pk=0;for(const v of a)pk=Math.max(pk,Math.abs(v-128)/128);const reduction=Math.abs(nodes.tapeComp?.reduction||0),drive=Math.max(0,Math.min(1,r.tapeGain/100));c.classList.toggle('lit',reduction>.5);s.classList.toggle('lit',pk*(.45+drive*1.35)>.62)}
function currentLoopPosition(){
 const m=state.modules.loop,max=m.duration||state.loop.length||m.buffer?.duration||0;
 if(!max)return 0;
 if(m.status==='playing'&&ctx&&src&&!loopTransportManual){const rp=loopMotorRampPosition(ctx.currentTime);if(rp!=null)return rp;return wrapLoopPosition(startedPos+(ctx.currentTime-startedAt)*loopTransportVelocity,max);}
 return wrapLoopPosition(m.position||0,max);
}
async function toggleLoopReverse(forceForward=false){
 const m=state.modules.loop;if(state.active!=='loop'||!m.hasAudio)return;
 const pos=currentLoopPosition(),wasPlaying=m.status==='playing';
 const nextReverse=forceForward?false:!state.loop.reverse;
 if(nextReverse===state.loop.reverse){updateUI();return}
 // Capture the physical tape position before rebuilding the source. play() then
 // maps that position into the reversed AudioBuffer (duration - position), giving
 // true backwards audio rather than only reversing the visual transport.
 m.position=pos;state.loop.reverse=nextReverse;
 if(wasPlaying){disconnect();m.position=pos;m.status='paused';await play(true);}
 else updateUI();
}
function tick(rate,max,pos){const m=state.modules[state.active];if(state.active==='loop'&&!loopMotorRamp)loopTransportVelocity=rate;const f=()=>{if(m.status!=='playing')return;let np=state.active==='loop'?currentLoopPosition():state.active==='drone'?currentDronePosition():state.active==='osc'?oscPosition():startedPos+(ctx.currentTime-startedAt)*rate;if(state.active==='loop'||state.active==='drone'){np=max?((np%max)+max)%max:0}else np=Math.max(0,Math.min(max,np));m.position=np;updateTime();if(state.active==='field')setPlayhead($('#fieldPlayhead'),m);else if(state.active==='loop'){refreshLoopTapeView();}else if(state.active==='osc'){oscPerformancePlaybackTick();refreshOscView();}else if(state.active==='drone'){refreshDroneTapeView();updateDroneReadout();}updateTapeLeds();raf=requestAnimationFrame(f)};f()}
function pause(){if(state.active==='loop')stopMetro();const m=state.modules[state.active];if(state.active==='loop'&&countInActive){cancelLoopCountIn(true);return}if(state.active==='loop'&&m.status==='loop-armed'){return startLoopCountIn(beginLoopArmedRecording)}if(state.active==='loop'&&m.status==='loop-recording'){pauseLoopRecording();return}if(state.active==='loop'&&m.status==='loop-recording-paused'){return startLoopCountIn(resumeLoopRecording)}if(m.status==='recording'){pauseRecording();return}if(m.status==='recording-paused'){resumeRecording();return}if(m.status==='paused'){play();return}if(m.status==='playing'){const pauseRamp=state.active==='loop'?loopRampSeconds('pause'):0;if(state.active==='loop'&&pauseRamp&&!state.loop.reverse&&!loopTransportManual&&rampLoopDown('paused',pauseRamp))return;const max=m.duration||0;let held=state.active==='loop'?currentLoopPosition():state.active==='drone'?currentDronePosition():state.active==='osc'?oscPosition():startedPos+(ctx.currentTime-startedAt)*frsRate();if(state.active!=='loop'&&state.active!=='drone')held=Math.max(0,Math.min(max,held));m.position=held;disconnect();m.status='paused';updateUI()}}
function stop(){if(state.active==='loop'){stopMetro();if(countInActive){cancelLoopCountIn(false);return}}const m=state.modules[state.active];if(state.active==='drone'&&m.status==='playing')m.position=currentDronePosition();if(state.active==='osc'&&m.status==='playing')m.position=oscPosition();const stopRamp=state.active==='loop'?loopRampSeconds('stop'):0;if(state.active==='loop'&&m.status==='playing'&&stopRamp&&!state.loop.reverse&&!loopTransportManual&&rampLoopDown('stopped',stopRamp))return;if(state.active==='loop'&&m.status==='loop-armed'){cancelLoopArm();return}if(state.active==='loop'&&(m.status==='loop-recording'||m.status==='loop-recording-paused')){const pos=m.position||0;finishLoopRecording(false,false,pos);m.position=pos;m.status='stopped';updateUI();return}if(m.status==='armed'){cancelRecordArm();return}if(m.status==='recording'||m.status==='recording-paused'){finishRecording();return}disconnect();m.status='stopped';/* STOP holds current tape position; REW/FF are explicit positioning controls. */updateUI()}
function fieldRTZ(){if(state.active!=='field')return;const m=state.modules.field;if(['recording','recording-paused','armed'].includes(m.status))return;disconnect();m.position=0;m.status='stopped';applyLiveParams();updateUI()}
function seek(delta){const m=state.modules[state.active];const was=m.status==='playing';if(was)pause();m.position=Math.max(0,Math.min(m.duration,m.position+delta));updateUI();if(was)play()}
function freezeCurrent(){const m=state.modules[state.active];if(m.status==='playing'){m.position=state.active==='loop'?currentLoopPosition():state.active==='drone'?currentDronePosition():state.active==='osc'?oscPosition():Math.min(m.duration,startedPos+(ctx.currentTime-startedAt)*frsRate())}disconnect();if(m.status!=='stopped')m.status='paused';saveRecovery()}
async function finishWorkspaceSwitch(intent,choice){
 if(choice==='cancel'){closeModal();return}
 const from=intent.from;freezeCurrent();
 try{await ModuleWorkspaces.resolve(state.workspaces,intent,choice,{commit:async()=>{const committed=await commitWorkingLoop('MODULE',{notify:false});if(!committed)throw new Error('Commit did not complete')}});state.active=state.workspaces.active;closeModal();updateUI()}catch(err){console.error(err);modal('<h2>COMMIT FAILED</h2><p>The private experiment and active module were left unchanged.</p><button data-act="ok">OK</button>',{ok:closeModal})}
}
function switchModule(to){if(to===state.active)return;if(state.capture.active)return modal('<h2>CAPTURE IN PROGRESS</h2><p>Module switching is disabled until this performance take is stopped.</p><button data-act="ok">OK</button>',{ok:closeModal});const m=state.modules[state.active];if(m.status==='recording'){modal('<h2>LEAVE THIS MODULE?</h2><p>Recording is active. Stop and freeze this module before leaving?</p><button data-act="yes">YES</button><button data-act="cancel">CANCEL</button>',{yes:async()=>{finishRecording();closeModal();switchModule(to)},cancel:closeModal});return}const intent=ModuleWorkspaces.switchIntent(state.workspaces,to);if(intent.kind==='decision'){modal('<h2>UNCOMMITTED CHANGES</h2><p>Choose what happens to this module’s private experiment.</p><button data-act="commit">COMMIT</button><button data-act="leave">LEAVE UNCOMMITTED</button><button data-act="cancel">CANCEL</button>',{commit:()=>finishWorkspaceSwitch(intent,'commit'),leave:()=>finishWorkspaceSwitch(intent,'leave'),cancel:()=>finishWorkspaceSwitch(intent,'cancel')});return}if(m.status==='playing'){modal(`<h2>LEAVE THIS MODULE?</h2><p>${MODULES[state.active].name} will be frozen at its current state.</p><button data-act="yes">YES</button><button data-act="cancel">CANCEL</button>`,{yes:()=>finishWorkspaceSwitch(intent,'leave'),cancel:closeModal})}else finishWorkspaceSwitch(intent,'leave')}
function updateTime(){const m=state.modules[state.active],rate=frsRate(),el=$('#time');if(el)el.textContent=`${fmt(m.position/rate)} / ${fmt((m.duration||0)/rate)}`}
function selectedCut(){return state.cutting.segments.find(s=>s.id===state.cutting.selected)||null}
function renderCuttingBuffer(){const m=state.modules.cutting;if(!ctx||!m.buffer||!state.cutting.segments.length)return m.buffer;const sr=m.buffer.sampleRate,total=Math.max(1,Math.round(state.cutting.segments.reduce((n,s)=>n+s.duration/Math.max(.25,s.stretch),0)*sr)),out=ctx.createBuffer(m.buffer.numberOfChannels,total,sr);let write=0;for(const segment of state.cutting.segments){const count=Math.max(1,Math.round(segment.duration/Math.max(.25,segment.stretch)*sr)),start=Math.round(segment.start*sr);for(let c=0;c<out.numberOfChannels;c++){const source=m.buffer.getChannelData(Math.min(c,m.buffer.numberOfChannels-1)),dest=out.getChannelData(c);for(let i=0;i<count&&write+i<dest.length;i++){const rel=Math.min(Math.max(0,Math.floor(i*segment.stretch)),Math.max(0,Math.round(segment.duration*sr)-1)),index=segment.reverse?start+Math.round(segment.duration*sr)-1-rel:start+rel;let sample=source[index]||0;if(segment.flange){const delayed=source[Math.max(start,index-17)]||0;sample=sample*.72+delayed*.28}if(segment.phase){const delayed=source[Math.max(start,index-43)]||0;sample=sample-delayed*.42}const t=i/sr,end=(count-i-1)/sr,gain=Math.min(1,segment.fadeIn?Math.max(0,t/segment.fadeIn):1,segment.fadeOut?Math.max(0,end/segment.fadeOut):1);dest[write+i]=Math.max(-1,Math.min(1,sample*gain))}}write+=count}return out}
function renderCuttingRoom(){const root=$('#cuttingTimeline'),m=state.modules.cutting;if(!root)return;$('#cuttingSource').textContent=m.hasAudio?`WORKING LOOP: ${m.name}`:'NO WORKING LOOP';const total=Math.max(.001,state.cutting.segments.reduce((n,s)=>n+s.duration/Math.max(.25,s.stretch),0));root.innerHTML=state.cutting.segments.map((s,i)=>`<button draggable="true" data-cut-id="${s.id}" data-cut-index="${i}" class="cutSegment ${state.cutting.selected===s.id?'selected':''}" style="flex:${Math.max(.05,s.duration/total)}"><b>${i+1}</b><small>${s.duration.toFixed(2)}s${s.reverse?' • REV':''}${s.flange?' • FLANGE':''}${s.phase?' • PHASE':''}</small></button>`).join('');const selected=selectedCut();$('#cutReverse').classList.toggle('active',!!selected?.reverse);$('#cutFlange').classList.toggle('active',!!selected?.flange);$('#cutPhase').classList.toggle('active',!!selected?.phase);$('#cutPreservePitch').classList.toggle('active',selected?.preservePitch!==false);if(selected){$('#cutFadeIn').value=selected.fadeIn;$('#cutFadeOut').value=selected.fadeOut;$('#cutStretch').value=selected.stretch}}
function useWorkingLoopInCuttingRoom(){const current=state.workingLoop.current;if(!isAudioBufferLike(current?.content))return modal('<h2>NO WORKING LOOP</h2><p>Commit or create a Factory Working Loop first.</p><button data-act="ok">OK</button>',{ok:closeModal});const m=state.modules.cutting;m.buffer=current.content;m.hasAudio=true;m.start=0;m.duration=current.duration;m.position=0;m.status='stopped';m.name=current.provenance?.sourceName||'WORKING LOOP';state.cutting=CuttingRoom.create(m.duration);state.cutting.selected=state.cutting.segments[0]?.id||null;ModuleWorkspaces.markDirty(state.workspaces,'cutting');renderCuttingRoom();saveRecovery()}
function editSelectedCut(patch){if(CuttingRoom.edit(state.cutting,patch)){ModuleWorkspaces.markDirty(state.workspaces,'cutting');renderCuttingRoom();saveRecovery()}}
function updateUI(){const M=MODULES[state.active],m=state.modules[state.active],r=m.rack;$('#moduleTitle').textContent=M.name;$('#modelText').textContent=state.active==='field'?'LONG-FORM RECORDER':state.active==='osc'?'OSC-1000 • LOOP TRANSFORMATION INSTRUMENT':state.active==='drone'?'D84M • 60-SECOND WORKING OBJECT':state.active==='cutting'?'LAT-2000 • NON-DESTRUCTIVE EDIT LAYER':'60-SECOND WORKING OBJECT';$('#fieldPanel').classList.toggle('hidden',state.active!=='field');$('#loopPanel').classList.toggle('hidden',state.active!=='loop');$('#oscPanel').classList.toggle('hidden',state.active!=='osc');$('#dronePanel').classList.toggle('hidden',state.active!=='drone');$('#cuttingPanel').classList.toggle('hidden',state.active!=='cutting');$('#placeholderPanel').classList.toggle('hidden',state.active==='field'||state.active==='loop'||state.active==='osc'||state.active==='drone'||state.active==='cutting');$('#bay').classList.toggle('droneMode',state.active==='drone');$('#bay').classList.toggle('oscMode',state.active==='osc');if(state.active==='field'){$('#status').textContent=m.status==='armed'?'RECORD ARMED — PRESS PLAY TO START RECORDING':m.status.toUpperCase();$('#rec').classList.toggle('active',m.status==='armed'||m.status==='recording'||m.status==='recording-paused');$('#armMessage').classList.toggle('hidden',m.status!=='armed');$('#editBtn').disabled=!m.hasAudio||m.status==='armed'||m.status==='recording'||m.status==='recording-paused';$('#loopBtn').classList.toggle('active',state.field.loop);$('#play').classList.toggle('active',m.status==='recording');$('#tapeName').textContent=m.name;$('#tapeArrow').classList.toggle('running',m.status==='playing'||m.status==='recording');drawWave($('#scope'),m.hasAudio?m.buffer:null,m.start,m.duration);setPlayhead($('#fieldPlayhead'),m);updateTime()}else if(state.active==='loop'){const l=state.loop;$('#loopStatus').textContent=m.status==='loop-armed'?'RECORD READY — INPUT MONITORING':m.status==='loop-recording'?'RECORDING':m.status==='loop-recording-paused'?'PAUSED — RECORD READY':m.status.toUpperCase();$('#loopTimeRead').textContent=`${fmt(m.position/frsRate())} / ${fmt((m.duration||l.length)/frsRate())}`;$('#loopSource').textContent=m.hasAudio?`LOOP: ${m.name}`:'EMPTY LOOP';$('#armL').classList.toggle('active',l.armL);$('#armR').classList.toggle('active',l.armR);$('#inputL').textContent=l.input||'IN 1';$('#inputR').textContent=l.input||'IN 1';$('#sosLoop').classList.toggle('active',l.sos);$('#loopOn').classList.toggle('active',l.loopOn!==false);$('#loopOn').textContent=l.loopOn===false?'LOOP OFF':'LOOP ON';$('#onePass').classList.toggle('active',l.recordMode!=='continuous');$('#continuous').classList.toggle('active',l.recordMode==='continuous');$('#metroOn').classList.toggle('active',!!l.metronome);$('#metroOn').textContent=l.metronome?'METRONOME ON':'METRONOME OFF';$('#bpmRead').textContent=`${Math.round(l.bpm||80)} BPM`;$('#scopeMix').value=l.scopeMix??100;if($('#scrubRec')){$('#scrubRec').disabled=false;$('#scrubRec').classList.toggle('active',l.scrubRec!==false);$('#scrubRec').textContent=l.scrubRec===false?'SCRUB REC OFF':'SCRUB REC ON';}$('#eraseScrub')?.classList.toggle('active',!!m.scrubLayer);if($('#undoLoop')){$('#undoLoop').disabled=!loopUndo;$('#undoLoop').classList.toggle('active',!!loopUndo);}$('#loopRew').classList.toggle('active',!!wind.active&&wind.dir<0);$('#loopFf').classList.toggle('active',!!wind.active&&wind.dir>0);$('#metroVol').value=l.metronomeVol??50;$('#loopSpeedMod').value=l.speedMod??0;$('#loopMicChar').value=l.micChar??50;$('#loopSpeakerChar').value=l.speakerChar??50;$('#loopMicOn').classList.toggle('active',!!l.micOn);$('#loopMicOn').textContent=l.micOn?'MIC SIM ON':'MIC SIM OFF';$('#loopSpeakerOn').classList.toggle('active',!!l.speakerOn);$('#loopSpeakerOn').textContent=l.speakerOn?'SPEAKER SIM ON':'SPEAKER SIM OFF';$('#spliceQuality').value=l.spliceQualityAmount??50;$('#spliceMix').value=l.spliceMix??100;$('#spliceOn').classList.toggle('active',l.spliceOn!==false);$('#spliceOn').textContent=l.spliceOn===false?'OFF':'ON';$('#splice45').classList.toggle('active',(l.spliceAngle||45)===45);$('#splice90').classList.toggle('active',(l.spliceAngle||45)===90);['off','masked','on'].forEach(v=>$('#erase'+v[0].toUpperCase()+v.slice(1))?.classList.toggle('active',(l.eraseHead||'off')===v));$('#loopRec').classList.toggle('active',m.status==='loop-recording'||m.status==='loop-recording-paused'||m.status==='loop-armed');$('#trackReverse1')?.classList.toggle('active',!!l.reverse1);$('#trackReverse2')?.classList.toggle('active',!!l.reverse2);['off','short','long'].forEach(v=>$('#ramp'+v[0].toUpperCase()+v.slice(1))?.classList.toggle('active',(l.rampMode||'short')===v));setScrubSensVisual(l.scrubSensitivity||0);$('#loopPlay').classList.toggle('active',m.status==='playing'||m.status==='loop-recording'||m.status==='loop-recording-paused');$('#loopLevelL').value=l.levelL;$('#loopLevelR').value=l.levelR;$('#loopPan1').value=l.pan1||0;$('#loopPan2').value=l.pan2||0;$('#loopBalance').value=l.balance??50;refreshLoopTapeView(m.hasAudio?m.buffer:null,m.duration||l.length||0);}else if(state.active==='osc'){refreshOscControls();refreshOscView(true);}else if(state.active==='drone'){updateDroneAggregate();renderDroneScreen();refreshDroneTapeView(null,m.duration||0,true);updateDroneReadout();}else if(state.active==='cutting'){renderCuttingRoom();}else{$('#placeholderName').textContent=M.name+(M.sub?` • ${M.sub}`:'');$('#sourceInfo').textContent=m.hasAudio?`SOURCE: ${m.name} • ${fmt(m.duration)}${m.start?` • START ${fmt(m.start)}`:''}`:'NO AUDIO RECEIVED';drawWave($('#placeholderScope'),m.hasAudio?m.buffer:null,m.start,m.duration)}$$('.navBtn').forEach(b=>b.classList.toggle('active',b.dataset.module===state.active));$$('.frsBtn').forEach(b=>b.classList.toggle('active',b.dataset.frs===state.frs));$$('.bypass').forEach(x=>x.checked=r[x.dataset.section]);$$('.ctl').forEach(x=>{const key=x.dataset.key;x.value=(key==='tone'||key==='volume')?state.master[key]:r[key]});$$('.choice').forEach(b=>b.classList.toggle('active',r[b.dataset.group+'Val']===b.dataset.value));$$('.fxToggle').forEach(b=>{const on=r[b.dataset.effect+'On']!==false;b.classList.toggle('active',on);b.textContent=on?'ON':'OFF'});$('#mute').classList.toggle('active',state.master.mute);$('#monoBtn').classList.toggle('active',state.field.channels===1);$('#stereoBtn').classList.toggle('active',state.field.channels===2);$('#recLevel').value=state.field.recLevel;$('#micOn').classList.toggle('active',state.field.micOn);$('#speakerOn').classList.toggle('active',state.field.speakerOn);$('#micChar').value=state.field.micChar;$('#speakerChar').value=state.field.speakerChar;applyLiveParams();saveRecovery()}
function modal(html,acts={}){$('#dialog').innerHTML=html;$('#modal').classList.remove('hidden');$('#dialog').onclick=e=>{const a=e.target.dataset.act;if(a&&acts[a])acts[a](e)}}function closeModal(){$('#modal').classList.add('hidden')}
function loadCurrent(){const m=state.modules[state.active];const choose=()=>{$('#fileInput').value='';$('#fileInput').click()};if(state.active==='drone')return choose();if(m.hasAudio)modal(`<h2>REPLACE CURRENT AUDIO?</h2><p>LOAD will replace the audio currently held by ${MODULES[state.active].name}.</p><button data-act="yes">LOAD</button><button data-act="cancel">CANCEL</button>`,{yes:()=>{closeModal();choose()},cancel:closeModal});else choose()}
async function handleFile(file){await ensureCtx();let b;try{b=await ctx.decodeAudioData(await file.arrayBuffer())}catch{return alert('This audio file could not be decoded by the browser.')}const to=state.active;if(to==='drone')return chooseDroneTracks(tracks=>{if(b.duration>60)longSourceChoice(to,b,0,b.duration,file.name,true,(sliced,info)=>assignDroneTracks(sliced,tracks,file.name,false,!!info?.workingLoop));else assignDroneTracks(b,tracks,file.name,false)},'LOAD TO D84M');if(MODULES[to].limit&&b.duration>60)longSourceChoice(to,b,0,b.duration,file.name,true);else assignAudio(to,b,0,b.duration,file.name)}
function sendTo(){const from=state.modules[state.active];if(!from.hasAudio)return alert('There is no audio to send.');const targets=Object.keys(MODULES).filter(k=>k!==state.active);modal(`<h2>SEND TO</h2><p>Send the current audio object to:</p>${targets.map(k=>`<button data-act="${k}">${MODULES[k].name}</button>`).join('')}<button data-act="cancel">CANCEL</button>`,Object.fromEntries([...targets.map(k=>[k,()=>prepareSend(k)]),['cancel',closeModal]]))}
async function printGlobalMaster(buffer,start=0,duration=null){
 if(!buffer)return buffer;await ensureCtx();const sr=buffer.sampleRate,st=Math.max(0,Math.min(buffer.duration,Number(start)||0)),dur=Math.max(.001,Math.min(duration??(buffer.duration-st),buffer.duration-st)),frames=Math.max(1,Math.round(dur*sr));const Offline=window.OfflineAudioContext||window.webkitOfflineAudioContext;if(!Offline)return sliceAudioBuffer(buffer,st,dur);const off=new Offline(2,frames,sr),s=off.createBufferSource(),tone=off.createBiquadFilter(),gain=off.createGain();s.buffer=buffer;tone.type='highshelf';tone.frequency.value=2500;tone.gain.value=(Math.max(0,Math.min(100,state.master.tone))-50)/50*9;gain.gain.value=Math.max(0,Math.min(1,state.master.volume/100));s.connect(tone);tone.connect(gain);gain.connect(off.destination);s.start(0,st,dur);return await off.startRendering()
}
const FULL_COMMIT_TAIL_SECONDS=4;
function seededRandom(seed=0x53464333){let x=seed>>>0;return()=>{x=(1664525*x+1013904223)>>>0;return x/4294967296}}
function neutralRack(){return {...defaultRack(),character:false,condition:false,tapetype:false,effects:false,tremoloOn:false,delayOn:false,reverbOn:false,phaserOn:false,widthOn:false}}
function activeModuleOutput(){const m=state.modules[state.active],buffer=state.active==='loop'?loopTransportBuffer(m.buffer):state.active==='drone'?mixDroneTracksBuffer():state.active==='cutting'?renderCuttingBuffer():m.buffer;return {buffer,start:(state.active==='loop'||state.active==='drone'||state.active==='cutting')?0:m.start,duration:state.active==='cutting'?(buffer?.duration||m.duration):m.duration}}
async function renderThroughSharedRack(buffer,start,duration,{full=false}={}){
 await ensureCtx();const Offline=window.OfflineAudioContext||window.webkitOfflineAudioContext;if(!Offline)throw new Error('OfflineAudioContext is required for committed renders');
 const inputDuration=Math.max(.001,Math.min(60,Number(duration)||buffer.duration)),renderDuration=full?SoundFactoryRack.fullRenderDuration(inputDuration,FULL_COMMIT_TAIL_SECONDS):inputDuration,tail=renderDuration-inputDuration,sr=buffer.sampleRate;
 const off=new Offline(2,Math.max(1,Math.ceil(renderDuration*sr)),sr),random=seededRandom(),graph=SoundFactoryRack.create({context:off,assets:d84mAssets,makeShaperCurve:shaperCurve,makeImpulse:(audioContext,seconds,decay,rng)=>impulseForContext(audioContext,seconds,decay,rng),random,scheduleWander:false});
 const rack=full?state.modules[state.active].rack:neutralRack(),masterState=full?state.master:{tone:50,volume:100,mute:false},micCfg=state.active==='loop'?state.loop:state.field;
 applyRackConfiguration(graph,off,{active:state.active,rack,master:masterState,frs:state.frs,micCfg,tapeMoving:true,assets:d84mAssets,runConditionEngine:false});
 const source=off.createBufferSource();source.buffer=buffer;if(state.active==='osc'){const filterGraph=createOscFilterGraph(off,source,graph.input);applyOscFilterConfiguration(filterGraph,off,state.osc,true)}else source.connect(graph.input);for(const mod of graph.wfDepths||[])try{mod.connect(source.playbackRate)}catch{};for(const mod of [graph.conditionDriftGain,graph.conditionWowDepth,graph.conditionFlutterDepth])try{mod?.connect(source.playbackRate)}catch{}
 source.start(0,start,inputDuration);
 // A shorter loop receives up to four seconds of deterministic tail inside the
 // 60-second limit. At the hard limit, a short master fade prevents a chopped
 // boundary without discarding or extending source material.
 if(full&&tail===0){const end=renderDuration,fade=Math.min(.25,end/4);graph.master.gain.setValueAtTime(Math.max(0,state.master.volume/100),Math.max(0,end-fade));graph.master.gain.linearRampToValueAtTime(0,end)}
 return off.startRendering();
}
async function renderWorkingLoopScope(scope){
 const m=state.modules[state.active],raw=m.buffer;if(!raw)throw new Error('No active module audio');
 if(m.duration>60)throw new RangeError('Select an explicit section of 60 seconds or less before committing');
 if(scope==='SOURCE')return sliceAudioBuffer(raw,m.start||0,m.duration);
 const output=activeModuleOutput();return renderThroughSharedRack(output.buffer,output.start,output.duration,{full:scope==='FULL'});
}
async function commitWorkingLoop(scope,{notify=true}={}){
 const m=state.modules[state.active],source={id:`${state.active}:${m.name}`,name:m.name,duration:m.duration,sampleRate:m.buffer?.sampleRate,channels:m.buffer?.numberOfChannels,origin:state.active};
 try{const committed=await FactoryWorkingLoop.commit(state.workingLoop,{scope,source,selection:{start:0,duration:m.duration},render:renderWorkingLoopScope});ModuleWorkspaces.markCommitted(state.workspaces,state.active);if(notify){closeModal();modal(`<h2>${scope} COMMITTED</h2><p>Working Loop revision ${state.workingLoop.revision} • ${committed.duration.toFixed(1)} seconds.</p><button data-act="ok">OK</button>`,{ok:closeModal})}saveRecovery();return committed}catch(err){console.error(err);if(notify)modal(`<h2>COMMIT FAILED</h2><p>${err.message||'The Working Loop was left unchanged.'}</p><button data-act="ok">OK</button>`,{ok:closeModal});return null}
}
function openCommitDialog(){const m=state.modules[state.active];if(!m.hasAudio||!m.buffer)return alert('There is no audio to commit.');modal('<h2>COMMIT WORKING LOOP</h2><p>Choose the processing scope. MODULE is the normal choice.</p><button data-act="source">SOURCE</button><button data-act="module">MODULE</button><button data-act="full">FULL</button><button data-act="cancel">CANCEL</button>',{source:()=>commitWorkingLoop('SOURCE'),module:()=>commitWorkingLoop('MODULE'),full:()=>commitWorkingLoop('FULL'),cancel:closeModal})}
function captureFilename(){const stamp=new Date().toISOString().replace(/[:.]/g,'-');return `Sound-Factory-${state.capture.module}-${stamp}.wav`}
async function beginPerformanceCapture(minutes=null){
 await ensureCtx();buildGraph();if(state.capture.active)return;PerformanceCapture.start(state.capture,state.active,{tail:state.preferences.captureTails!==false});captureChunks=[[],[]];captureStopping=false;captureProcessor=ctx.createScriptProcessor(4096,2,2);captureSilent=ctx.createGain();captureSilent.gain.value=0;nodes.master.connect(captureProcessor);captureProcessor.connect(captureSilent);captureSilent.connect(ctx.destination);captureProcessor.onaudioprocess=e=>{if(!state.capture.active)return;for(let c=0;c<2;c++)captureChunks[c].push(new Float32Array(e.inputBuffer.getChannelData(Math.min(c,e.inputBuffer.numberOfChannels-1))))};if(minutes)captureTimer=setTimeout(()=>stopPerformanceCapture(),minutes*60000);closeModal();$('#captureBtn').classList.add('active');$('#captureBtn').textContent='STOP CAPTURE';
}
function finishPerformanceCapture(){
 if(!state.capture.active)return;clearTimeout(captureTimer);captureTimer=null;captureProcessor.onaudioprocess=null;try{nodes.master.disconnect(captureProcessor)}catch{}try{captureProcessor.disconnect();captureSilent.disconnect()}catch{}const wav=PerformanceCapture.encodeWav(captureChunks,ctx.sampleRate),name=captureFilename(),blob=new Blob([wav],{type:'audio/wav'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);PerformanceCapture.finish(state.capture);captureProcessor=null;captureSilent=null;captureChunks=null;captureStopping=false;$('#captureBtn').classList.remove('active');$('#captureBtn').textContent='CAPTURE';modal('<h2>CAPTURE COMPLETE</h2><p>WAV master saved.</p><button data-act="ok">OK</button>',{ok:closeModal});
}
function stopPerformanceCapture(){if(!state.capture.active||captureStopping)return;captureStopping=true;stop();if(state.capture.tail){$('#captureBtn').textContent='CAPTURING TAIL…';setTimeout(finishPerformanceCapture,FULL_COMMIT_TAIL_SECONDS*1000)}else finishPerformanceCapture()}
function openCaptureDialog(){if(state.capture.active)return stopPerformanceCapture();modal(`<h2>PERFORMANCE CAPTURE</h2><p>Records final audible output from ${MODULES[state.active].name}. Module switching is locked during the take.</p><button data-act="5">5 MIN</button><button data-act="10">10 MIN</button><button data-act="20">20 MIN</button><button data-act="open">OPEN ENDED</button><label><input id="captureTail" type="checkbox" ${state.preferences.captureTails!==false?'checked':''}> CAPTURE DELAY / REVERB TAIL</label><button data-act="cancel">CANCEL</button>`,{5:()=>beginPerformanceCapture(5),10:()=>beginPerformanceCapture(10),20:()=>beginPerformanceCapture(20),open:()=>beginPerformanceCapture(null),cancel:closeModal});setTimeout(()=>{$('#captureTail').onchange=e=>{state.preferences.captureTails=e.target.checked}},0)}
async function prepareSend(to){const from=state.modules[state.active],dur=from.duration;let moduleOutput=state.active==='loop'?loopTransportBuffer(from.buffer):state.active==='drone'?mixDroneTracksBuffer():from.buffer,start=(state.active==='loop'||state.active==='drone')?0:from.start;try{const printed=await printGlobalMaster(moduleOutput,start,dur);if(to==='drone')return chooseDroneTracks(tracks=>{if(printed.duration>60)longSourceChoice(to,printed,0,printed.duration,from.name,false,(sliced,info)=>assignDroneTracks(sliced,tracks,from.name,true,!!info?.workingLoop));else assignDroneTracks(printed,tracks,from.name,true)},'SEND TO D84M');if(MODULES[to].limit&&printed.duration>60)longSourceChoice(to,printed,0,printed.duration,from.name,false);else assignAudio(to,printed,0,printed.duration,from.name,true)}catch(err){console.error(err);modal('<h2>SEND ERROR</h2><p>The processed audio could not be prepared for transfer.</p><button data-act="cancel">CLOSE</button>',{cancel:closeModal})}}
let selectionPreviewSrc=null,selectionPreviewGain=null,selectionPreviewing=false,selectionSpaceHandler=null;
function stopSelectionPreview(){if(selectionPreviewSrc){try{selectionPreviewSrc.onended=null;selectionPreviewSrc.stop()}catch{}try{selectionPreviewSrc.disconnect()}catch{}}if(selectionPreviewGain){try{selectionPreviewGain.disconnect()}catch{}}selectionPreviewSrc=null;selectionPreviewGain=null;selectionPreviewing=false;$('#selPreview')?.classList.remove('previewing');}
function sliceAudioBuffer(buffer,start,duration){const sr=buffer.sampleRate,s0=Math.max(0,Math.floor(start*sr)),frames=Math.max(1,Math.min(buffer.length-s0,Math.round(duration*sr))),out=ctx.createBuffer(buffer.numberOfChannels,frames,sr);for(let ch=0;ch<buffer.numberOfChannels;ch++)out.copyToChannel(buffer.getChannelData(ch).subarray(s0,s0+frames),ch);return out}
function longSourceChoice(to,buffer,base,dur,name,fromLoad,onUse=null){
 const useCurrent=()=>{const current=state.workingLoop.current;if(!isAudioBufferLike(current?.content))return modal('<h2>NO CURRENT WORKING LOOP</h2><p>Create a Working Loop from this source first.</p><button data-act="ok">OK</button>',{ok:closeModal});const selected=current.content;if(onUse)onUse(selected,{workingLoop:true});else assignAudio(to,selected,0,selected.duration,current.provenance?.sourceName||name,!fromLoad)};
 const create=()=>selectionModal(to,buffer,base,dur,name,fromLoad,(sliced,selection)=>{const source={id:`long:${name}:${buffer.duration}`,name,duration:buffer.duration,sampleRate:buffer.sampleRate,channels:buffer.numberOfChannels,origin:fromLoad?'file':'module',content:buffer};FactoryWorkingLoop.registerOriginal(state.workingLoop,source,{replace:true});FactoryWorkingLoop.installCommitted(state.workingLoop,FactoryWorkingLoop.candidate(source,selection,sliced,'SOURCE'));if(onUse)onUse(sliced,{workingLoop:true});else assignAudio(to,sliced,0,sliced.duration,name,!fromLoad)});
 modal('<h2>LONG SOURCE</h2><p>Choose whether to keep using the current Factory Working Loop or explicitly select a new section from this source.</p><button data-act="current">USE CURRENT WORKING LOOP</button><button data-act="create">CREATE NEW WORKING LOOP FROM SOURCE</button><button data-act="cancel">CANCEL</button>',{current:useCurrent,create,cancel:closeModal});
}
function selectionModal(to,buffer,base,dur,name,fromLoad,onLock=null){
 let st=0,en=Math.min(60,dur),drag=null,lastX=0;
 const render=()=>{const w=$('#selWindow');if(!w)return;w.style.left=(st/dur*100)+'%';w.style.width=((en-st)/dur*100)+'%';$('#selStart').textContent=fmt(st);$('#selEnd').textContent=fmt(en);$('#selDuration').textContent=`SELECTION ${Math.max(1,en-st).toFixed(1)} SEC`;};
 const cancel=()=>{stopSelectionPreview();document.removeEventListener('keydown',selectionSpaceHandler,true);selectionSpaceHandler=null;closeModal()};
 const preview=async()=>{await ensureCtx();if(selectionPreviewing){stopSelectionPreview();return}stopSelectionPreview();const len=en-st;if(len<1)return;selectionPreviewSrc=ctx.createBufferSource();selectionPreviewGain=ctx.createGain();selectionPreviewSrc.buffer=buffer;selectionPreviewSrc.connect(selectionPreviewGain);selectionPreviewGain.connect(ctx.destination);selectionPreviewGain.gain.setValueAtTime(0,ctx.currentTime);selectionPreviewGain.gain.linearRampToValueAtTime(1,ctx.currentTime+.015);selectionPreviewSrc.start(0,base+st,len);selectionPreviewing=true;$('#selPreview')?.classList.add('previewing');selectionPreviewSrc.onended=()=>stopSelectionPreview();};
 const lock=()=>{stopSelectionPreview();document.removeEventListener('keydown',selectionSpaceHandler,true);selectionSpaceHandler=null;const len=Math.max(1,en-st),sliced=sliceAudioBuffer(buffer,base+st,len);if(onLock)onLock(sliced,{start:base+st,duration:len});else assignAudio(to,sliced,0,sliced.duration,name,!fromLoad)};
 modal(`<h2>60-SECOND MAXIMUM</h2><p>${MODULES[to].name} accepts a 1–60 second working object. Drag either orange edge to set START/END, or drag the middle to move the selection.</p><div class="wave" id="selWaveWrap"><canvas id="selWave" width="800" height="100"></canvas><div id="selWindow" class="selectionWindow"><div class="selHandle start" data-handle="start"></div><div class="selHandle end" data-handle="end"></div></div></div><div class="rangeLine"><span id="selStart"></span><span id="selEnd"></span></div><div id="selDuration" class="selectionDuration"></div><button id="selPreview" data-act="preview">PLAY PREVIEW</button><button data-act="lock">LOCK</button><button data-act="cancel">CANCEL</button>`,{preview,lock,cancel});
 drawWave($('#selWave'),buffer,base,dur);render();
 const wrap=$('#selWaveWrap'),win=$('#selWindow');
 const pointerTime=e=>{const r=wrap.getBoundingClientRect();return Math.max(0,Math.min(dur,(e.clientX-r.left)/r.width*dur))};
 win.addEventListener('pointerdown',e=>{stopSelectionPreview();e.preventDefault();const h=e.target.dataset.handle;drag=h||'move';lastX=pointerTime(e);win.setPointerCapture(e.pointerId)});
 win.addEventListener('pointermove',e=>{if(!drag)return;const t=pointerTime(e);if(drag==='start'){st=Math.max(0,Math.min(en-1,t))}else if(drag==='end'){en=Math.min(dur,Math.max(st+1,t))}else{const delta=t-lastX,len=en-st;st=Math.max(0,Math.min(dur-len,st+delta));en=st+len;lastX=t}render()});
 const up=e=>{drag=null;try{win.releasePointerCapture(e.pointerId)}catch{}};win.addEventListener('pointerup',up);win.addEventListener('pointercancel',up);
 selectionSpaceHandler=e=>{if(e.code==='Space'&&!['INPUT','TEXTAREA','SELECT'].includes(e.target?.tagName)){e.preventDefault();e.stopImmediatePropagation();preview()}};document.addEventListener('keydown',selectionSpaceHandler,true);
}
function assignAudio(to,buffer,start,dur,name,switchTo=false){const d=state.modules[to];if(to==='drone')return assignDroneTracks(sliceAudioBuffer(buffer,start,dur),[0],name,switchTo);if(to==='loop'){const tape=sliceToPhysicalLoop(buffer,start,dur);d.buffer=tape;d.start=0;d.duration=Math.min(60,tape?.duration||dur||0);state.loop.length=Math.max(1,d.duration||1);d.scrubLayer=null}else if(to==='osc'){const tape=sliceToPhysicalLoop(buffer,start,dur);d.buffer=tape;d.start=0;d.duration=Math.min(60,tape?.duration||dur||0)}else{d.buffer=buffer;d.start=start;d.duration=dur}d.hasAudio=!!d.buffer;d.fadeIn=0;d.fadeOut=0;d.name=name||'AUDIO';d.position=0;d.status='stopped';ModuleWorkspaces.markDirty(state.workspaces,to);closeModal();if(switchTo){state.active=to;state.workspaces.active=to;for(const [name,w] of Object.entries(state.workspaces.modules))w.suspended=name!==to}updateUI()}


// ----- RC125 Oscillatron: scope performance + spring return + corrected tape direction/splice geometry -----
let oscModBase=null,oscRestoreRaf=null,oscGestureStarted=0,oscFilterGraph=null,oscPitchAnchorTime=0,oscPitchAnchorPos=0,oscPlaybackRate=1,oscSlidePointer=null,oscPerfReplayPhase=null,oscDryGain=null,oscPitchBus=null,oscVoiceSources=[],oscManualLatch=false,oscScopeX=0,oscScopeY=0,oscScopeTargetX=0,oscScopeTargetY=0,oscScopeVX=0,oscScopeVY=0,oscScopeAnimRaf=null,oscScopeDragging=false,oscLastWaveCapture=0;
const OSC_NOTE_NAMES=['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];
const OSC_NOTES=Array.from({length:25},(_,i)=>{const semitone=i-12,pc=((semitone%12)+12)%12,oct=Math.floor(semitone/12);return {id:`n${semitone}`,label:OSC_NOTE_NAMES[pc]+(oct>0?`+${oct}`:oct<0?`${oct}`:''),semitone,black:[1,3,6,8,10].includes(pc),root:semitone===0}});
function refreshOscControls(){
 const o=state.osc,m=state.modules.osc;if(!o||!m)return;
 $('#oscSourceName').textContent=m.hasAudio?m.name:'NO LOOP RECEIVED';
 $$('.oscFxOn').forEach(b=>{const on=o.fxOn[b.dataset.oscfx]!==false;b.classList.toggle('active',on);b.textContent=on?'ON':'OFF'});
 $$('.oscDepth').forEach(x=>x.value=o.depth[x.dataset.oscfx]??0);
$('#oscWaveAttack').value=o.waveAttack;if($('#oscWaveTime'))$('#oscWaveTime').value=o.waveTime??0;if($('#oscWaveTimeRead'))$('#oscWaveTimeRead').textContent=(o.waveTime??0)<=0?'AUTO':`${oscWaveTimeSeconds().toFixed(1)} s`;$('#oscWaveRelease').value=o.waveRelease;if($('#oscWaveSensitivity'))$('#oscWaveSensitivity').value=o.waveSensitivity??60;if($('#oscWaveSensitivityRead'))$('#oscWaveSensitivityRead').textContent=`${Math.round(o.waveSensitivity??60)}%`;if($('#oscWaveBlend'))$('#oscWaveBlend').value=o.waveBlend??100;if($('#oscWaveBlendRead'))$('#oscWaveBlendRead').textContent=`${Math.round(o.waveBlend??100)}%`;if($('#oscWaveSize'))$('#oscWaveSize').value=o.waveSize??100;if($('#oscWaveSizeRead'))$('#oscWaveSizeRead').textContent=`${Math.round(o.waveSize??100)}%`;if($('#oscWaveGranularity'))$('#oscWaveGranularity').value=o.waveGranularity??20;if($('#oscWaveGranularityRead'))$('#oscWaveGranularityRead').textContent=`${Math.round(o.waveGranularity??20)}%`;$('#oscPitchAttack').value=o.pitchAttack;$('#oscPitchRelease').value=o.pitchRelease;$('#oscFilter').value=o.filter;$('#oscResonance').value=o.resonance;$('#oscFilterOn')?.classList.toggle('active',o.filterOn!==false);if($('#oscFilterOn'))$('#oscFilterOn').textContent=o.filterOn===false?'FILTER OFF':'FILTER ON';$$('.oscFilterModel').forEach(b=>b.classList.toggle('active',b.dataset.filterModel===(o.filterModel||'goom')));if($('#oscFilterBlend'))$('#oscFilterBlend').value=o.filterBlend??100;if($('#oscFilterBlendRead'))$('#oscFilterBlendRead').textContent=`${Math.round(o.filterBlend??100)}%`;$('#oscLink').classList.toggle('active',!!o.link);$('#oscInvert').classList.toggle('active',!!o.invert);$('#oscHold').classList.toggle('active',!!o.hold);$('#oscSlide')?.classList.toggle('active',!!o.slide);$('#oscPoly3')?.classList.toggle('active',!!o.poly3);$$('.oscPitchMode').forEach(b=>b.classList.toggle('active',b.dataset.pitchMode===(o.pitchMode||'harmonic')));if($('#oscBlend'))$('#oscBlend').value=o.blend??45;if($('#oscBlendRead'))$('#oscBlendRead').textContent=`${Math.round(o.blend??45)}%`;$('#oscOctRead').textContent=o.octave>0?`+${o.octave}`:`${o.octave}`;$('#oscGlide').value=o.glide;$('#oscPitchRead').textContent=o.poly3&&o.chordNotes?.length?`CHORD: ${o.chordNotes.map(id=>OSC_NOTES.find(n=>n.id===id)?.label||id).join(' • ')}`:`PITCH: ${o.lastPitch||'ROOT'}`;$('#oscLoopOn').classList.toggle('active',o.loopOn!==false);$('#oscLoopOn').textContent=o.loopOn===false?'LOOP OFF':'LOOP ON';$('#oscOnePass').classList.toggle('active',o.mode==='onepass');$('#oscContinuous').classList.toggle('active',o.mode!=='onepass');for(const laneName of OscPerformance.LANE_ORDER){const lane=o.performanceLanes[laneName],prefix=laneName[0].toUpperCase()+laneName.slice(1),rec=$(`#osc${prefix}Rec`),undo=$(`#osc${prefix}Undo`);rec?.classList.toggle('active',lane.recording);if(rec)rec.textContent=lane.recording?'CAPTURING…':'REC';if(undo){undo.disabled=lane.recording||!lane.canUndo;undo.classList.toggle('active',!undo.disabled)}}$$('.oscKey').forEach(k=>{const selected=o.poly3?(o.chordNotes||[]).includes(k.dataset.note):(!!o.activeNote&&k.dataset.note===o.activeNote);k.classList.toggle('active',selected)});
}
function oscPosition(){const m=state.modules.osc,max=m.duration||0;if(m.status==='playing'&&ctx&&src){const p=oscPitchAnchorPos+(ctx.currentTime-oscPitchAnchorTime)*frsRate();return max?((p%max)+max)%max:0}return m.position||0}
function oscLoopPhase(){const m=state.modules.osc,d=Math.max(.001,m.duration||m.buffer?.duration||1);return ((oscPosition()%d)+d)%d/d}
function oscPitchSeconds(kind='attack'){const o=state.osc;if(kind==='release')return .02+(o.pitchRelease||0)/100*2.0;return .01+(o.pitchAttack||0)/100*1.35+(o.glide||0)/100*1.25}
function oscNoteById(id){return OSC_NOTES.find(n=>n.id===id)||OSC_NOTES.find(n=>n.root)}
function oscPitchRatioFor(noteId,octave=state.osc.octave||0){const n=oscNoteById(noteId);return Math.pow(2,(n.semitone+12*octave)/12)}
function oscStopVoices(fade=.035){if(!ctx){oscVoiceSources=[];return}const now=ctx.currentTime;for(const v of oscVoiceSources){if(v.timer)clearInterval(v.timer);for(const gr of (v.grains||[])){try{gr.gain.gain.cancelScheduledValues(now);gr.gain.gain.setValueAtTime(gr.gain.gain.value,now);gr.gain.gain.linearRampToValueAtTime(0,now+fade);gr.src.stop(now+fade+.01)}catch{}}try{v.gain?.gain.cancelScheduledValues(now);if(v.gain){v.gain.gain.setValueAtTime(v.gain.gain.value,now);v.gain.gain.linearRampToValueAtTime(0,now+fade)}v.src?.stop(now+fade+.01)}catch{}}oscVoiceSources=[]}
function oscUpdateBlend(){if(!ctx||!oscDryGain||!oscPitchBus)return;const o=state.osc,now=ctx.currentTime,blend=Math.max(0,Math.min(1,(o.blend??45)/100)),hasPitched=o.poly3?(o.chordNotes||[]).length>0:Math.abs((o.pitchRatio||1)-1)>.001;const dry=hasPitched?1-blend:1;oscDryGain.gain.setTargetAtTime(dry,now,.02);oscPitchBus.gain.setTargetAtTime(hasPitched?blend:0,now,.02)}
function oscSpawnTapeVoices(ids){const m=state.modules.osc;const voiced=ids.map(id=>({id,ratio:oscPitchRatioFor(id)})).filter(v=>state.osc.poly3||Math.abs(v.ratio-1)>.001);if(!voiced.length){oscUpdateBlend();return}const pos=oscPosition(),now=ctx.currentTime,norm=1/Math.sqrt(voiced.length);for(const v of voiced){const s=ctx.createBufferSource(),g=ctx.createGain();s.buffer=m.buffer;const targetRate=frsRate()*v.ratio,glide=oscPitchSeconds('attack');s.playbackRate.setValueAtTime(frsRate(),now);if(glide>0)s.playbackRate.linearRampToValueAtTime(targetRate,now+glide);else s.playbackRate.setValueAtTime(targetRate,now);s.loop=state.osc.loopOn!==false&&state.osc.mode!=='onepass';s.loopStart=0;s.loopEnd=m.duration||m.buffer.duration;g.gain.value=norm;s.connect(g);g.connect(oscPitchBus);try{s.start(now,Math.min(pos,Math.max(0,(m.duration||m.buffer.duration)-.001)))}catch{s.start(now,0)}oscVoiceSources.push({src:s,gain:g,id:v.id,ratio:v.ratio})}}
function oscSpawnHarmonicVoices(ids){const m=state.modules.osc,dur=Math.max(.001,m.duration||m.buffer.duration),voiced=ids.map(id=>({id,ratio:oscPitchRatioFor(id)})).filter(v=>state.osc.poly3||Math.abs(v.ratio-1)>.001);if(!voiced.length){oscUpdateBlend();return}const norm=1/Math.sqrt(voiced.length),baseRate=frsRate();for(const v of voiced){if(Math.abs(v.ratio-1)<.001){const s=ctx.createBufferSource(),g=ctx.createGain(),now=ctx.currentTime;s.buffer=m.buffer;s.loop=state.osc.loopOn!==false&&state.osc.mode!=='onepass';s.loopStart=0;s.loopEnd=dur;s.playbackRate.value=baseRate;g.gain.value=norm;s.connect(g);g.connect(oscPitchBus);s.start(now,Math.min(oscPosition(),Math.max(0,dur-.001)));oscVoiceSources.push({src:s,gain:g,id:v.id,ratio:v.ratio});continue}
 const voice={id:v.id,ratio:v.ratio,timer:null,grains:[],nextTime:ctx.currentTime+.015,startTime:ctx.currentTime};const hop=.032,grainDur=.115,lookAhead=.13,glide=Math.max(.001,oscPitchSeconds('attack'));const schedule=()=>{if(!ctx||state.modules.osc.status!=='playing')return;voice.grains=voice.grains.slice(-18);while(voice.nextTime<ctx.currentTime+lookAhead){const when=voice.nextTime,u=Math.max(0,Math.min(1,(when-voice.startTime)/glide)),ratioNow=1+(voice.ratio-1)*(1-Math.pow(1-u,2)),s=ctx.createBufferSource(),g=ctx.createGain();s.buffer=m.buffer;s.loop=true;s.loopStart=0;s.loopEnd=dur;s.playbackRate.value=baseRate*ratioNow;const amp=norm*.52,atk=grainDur*.24;g.gain.setValueAtTime(0,when);g.gain.linearRampToValueAtTime(amp,when+atk);g.gain.setValueAtTime(amp,when+grainDur*.55);g.gain.linearRampToValueAtTime(0,when+grainDur);s.connect(g);g.connect(oscPitchBus);const lead=Math.max(0,when-ctx.currentTime),offset=((oscPosition()+lead*baseRate)%dur+dur)%dur;try{s.start(when,Math.min(offset,Math.max(0,dur-.001)));s.stop(when+grainDur+.015)}catch{}voice.grains.push({src:s,gain:g});voice.nextTime+=hop}};schedule();voice.timer=setInterval(schedule,28);oscVoiceSources.push(voice)}}
function oscSpawnVoices(noteIds=null){const m=state.modules.osc;if(!ctx||!m.buffer||m.status!=='playing'||!oscPitchBus)return;oscStopVoices();const ids=noteIds||(state.osc.poly3?(state.osc.chordNotes||[]):(state.osc.activeNote?[state.osc.activeNote]:[]));if((state.osc.pitchMode||'harmonic')==='tape')oscSpawnTapeVoices(ids);else oscSpawnHarmonicVoices(ids);oscUpdateBlend()}
function oscUpdatePitchRatio(target,seconds=0){target=Math.max(.25,Math.min(4,target||1));state.osc.pitchRatio=target;if(state.osc.poly3){oscSpawnVoices();return}if(!ctx||state.modules.osc.status!=='playing')return;oscSpawnVoices(state.osc.activeNote?[state.osc.activeNote]:[])}
function oscReleasePitch(){state.osc.activeNote=null;state.osc.lastPitch='ROOT';state.osc.pitchRatio=1;oscStopVoices(oscPitchSeconds('release'));oscUpdateBlend();$$('.oscKey').forEach(k=>k.classList.remove('active'));refreshOscControls();saveRecovery()}
function oscFilterCurve(drive=1.5,asym=0){const n=4096,a=new Float32Array(n);for(let i=0;i<n;i++){const x=i*2/(n-1)-1;const biased=x+asym*x*x*Math.sign(x);a[i]=Math.tanh(biased*drive)/Math.tanh(drive)}return a}
function oscMakeShaper(drive=1.5,asym=0,audioContext=ctx){const sh=audioContext.createWaveShaper();sh.curve=oscFilterCurve(drive,asym);sh.oversample='4x';return sh}
function oscDestroyLocalFilter(){if(!oscFilterGraph)return;for(const b of Object.values(oscFilterGraph.branches||{})){try{b.selfOsc?.stop()}catch{}for(const n of b.nodes||[]){try{n.disconnect()}catch{}}try{b.selfOsc?.disconnect()}catch{}try{b.selfGain?.disconnect()}catch{}}for(const n of [oscFilterGraph.input,oscFilterGraph.output,oscFilterGraph.dry,oscFilterGraph.wet]){try{n?.disconnect()}catch{}}oscFilterGraph=null}
function oscMakeFilterBranch(model,input,output,audioContext=ctx){const pre=audioContext.createGain(),post=audioContext.createGain(),gain=audioContext.createGain(),nodes=[pre,post,gain];input.connect(pre);let tail=pre,stages=[],bass=null,postShape=null;
 if(model==='goom'){
  const sh=oscMakeShaper(1.8,.055,audioContext),a=audioContext.createBiquadFilter(),b=audioContext.createBiquadFilter(),ls=audioContext.createBiquadFilter();a.type=b.type='lowpass';ls.type='lowshelf';ls.frequency.value=190;tail.connect(sh);sh.connect(a);a.connect(b);b.connect(ls);tail=ls;stages=[a,b];bass=ls;nodes.push(sh,a,b,ls)
 }else if(model==='proheim'){
  const sh=oscMakeShaper(1.25,.015,audioContext),a=audioContext.createBiquadFilter(),b=audioContext.createBiquadFilter(),ls=audioContext.createBiquadFilter();a.type=b.type='lowpass';ls.type='lowshelf';ls.frequency.value=150;tail.connect(sh);sh.connect(a);a.connect(b);b.connect(ls);tail=ls;stages=[a,b];bass=ls;nodes.push(sh,a,b,ls)
 }else if(model==='m2s0'){
  const sh1=oscMakeShaper(2.6,.09,audioContext),a=audioContext.createBiquadFilter(),sh2=oscMakeShaper(2.2,.12,audioContext);a.type='lowpass';tail.connect(sh1);sh1.connect(a);a.connect(sh2);tail=sh2;stages=[a];postShape=sh2;nodes.push(sh1,a,sh2)
 }else{
  const a=audioContext.createBiquadFilter(),b=audioContext.createBiquadFilter();a.type=b.type='lowpass';tail.connect(a);a.connect(b);tail=b;stages=[a,b];nodes.push(a,b)
 }
 tail.connect(post);post.connect(gain);gain.connect(output);
 let selfOsc=null,selfGain=null,selfShape=null;if(model!=='proheim'){selfOsc=audioContext.createOscillator();selfOsc.type='sine';selfGain=audioContext.createGain();selfGain.gain.value=0;if(model==='m2s0'){selfShape=oscMakeShaper(3.0,.08,audioContext);selfOsc.connect(selfGain);selfGain.connect(selfShape);selfShape.connect(gain);nodes.push(selfShape)}else{selfOsc.connect(selfGain);selfGain.connect(gain)}selfOsc.start()}
 return {model,pre,post,gain,stages,bass,postShape,selfOsc,selfGain,selfShape,nodes}
}
function createOscFilterGraph(audioContext,source,dest){const input=audioContext.createGain(),output=audioContext.createGain(),dry=audioContext.createGain(),wet=audioContext.createGain();source.connect(input);input.connect(dry);dry.connect(output);wet.connect(output);output.connect(dest);const branches={};for(const model of ['goom','proheim','m2s0','mikro'])branches[model]=oscMakeFilterBranch(model,input,wet,audioContext);return {input,output,dry,wet,branches}}
function oscCreateLocalFilter(source,dest){if(!ctx)return;oscDestroyLocalFilter();oscFilterGraph=createOscFilterGraph(ctx,source,dest);oscUpdateLocalFilter()}
function applyOscFilterConfiguration(filterGraph,audioContext,o,transportOn=true){if(!filterGraph)return;const now=audioContext.currentTime,v=Math.max(0,Math.min(100,o.filter))/100,r=Math.max(0,Math.min(100,o.resonance))/100,f=40+Math.pow(v,2.15)*17960,active=['goom','proheim','m2s0','mikro'].includes(o.filterModel)?o.filterModel:'goom',enabled=o.filterOn!==false,blend=Math.max(0,Math.min(1,(o.filterBlend??100)/100));
 if(filterGraph.dry)filterGraph.dry.gain.setTargetAtTime(enabled?1-blend:1,now,.012);
 if(filterGraph.wet)filterGraph.wet.gain.setTargetAtTime(enabled?blend:0,now,.012);
 for(const [model,b] of Object.entries(filterGraph.branches)){
  const comp=model==='goom'?.72:model==='m2s0'?.32:model==='proheim'?.96:1;b.gain.gain.setTargetAtTime(enabled&&model===active?comp:0,now,.012);b.pre.gain.setTargetAtTime(model==='m2s0'?.92+.95*r:model==='goom'?1.05+.45*r:model==='proheim'?1.03:1,now,.02);b.post.gain.setTargetAtTime(model==='proheim'?1+.08*r:model==='m2s0'?.9:1,now,.02);
  b.stages.forEach((stage,i)=>{stage.frequency.setTargetAtTime(f,now,.018);let q=.707;if(model==='goom')q=i===0?.72:.8+20*Math.pow(r,1.35);else if(model==='proheim')q=i===0?.78:.85+14*Math.pow(r,1.2);else if(model==='m2s0')q=.8+28*Math.pow(r,1.15);else q=i===0?.707:.8+18*Math.pow(r,1.25);stage.Q.setTargetAtTime(q,now,.018)});
  if(b.bass){const db=model==='goom'?-10*Math.pow(r,1.5):model==='proheim'?2.4*Math.pow(r,1.25):0;b.bass.gain.setTargetAtTime(db,now,.025)}
  if(b.selfOsc&&b.selfGain){b.selfOsc.frequency.setTargetAtTime(f,now,.012);let threshold=.9,amount=.0;if(model==='goom'){threshold=.86;amount=.055}else if(model==='m2s0'){threshold=.72;amount=.085}else if(model==='mikro'){threshold=.91;amount=.052}const g=enabled&&blend>0&&transportOn&&r>threshold?amount*Math.pow((r-threshold)/(1-threshold),1.2)*blend:0;b.selfGain.gain.setTargetAtTime(g,now,.02)}
 }

}
function oscUpdateLocalFilter(){if(!ctx||!oscFilterGraph)return;applyOscFilterConfiguration(oscFilterGraph,ctx,state.osc,state.modules.osc.status==='playing')}
function drawOscScope(){const c=$('#oscScope'),m=state.modules.osc,o=state.osc;if(!c)return;const g=c.getContext('2d'),w=c.width,h=c.height;g.clearRect(0,0,w,h);g.strokeStyle='#48f0c6';g.lineWidth=2;const viewSec=2.5,shiftX=oscScopeX*w*.055,shiftY=-oscScopeY*h*.075,warp=oscScopeX*.045,size=Math.max(.25,Math.min(2,(o.waveSize??100)/100)),gran=Math.max(0,Math.min(1,(o.waveGranularity??20)/100)),pixelStep=Math.max(1,Math.round(1+gran*15));const draw=(ch,y0,amp)=>{g.beginPath();if(!m.buffer){let first=true;for(let x=0;x<=w;x+=pixelStep){const xx0=Math.min(w,x),t=xx0/w*Math.PI*8,xx=xx0+shiftX+Math.sin(t*.5)*warp*w*.15,y=y0+shiftY+Math.sin(t)*amp*size*(.65+.18*Math.sin(t*.27));first?(g.moveTo(xx,y),first=false):g.lineTo(xx,y)}g.stroke();return}const d=m.buffer.getChannelData(Math.min(ch,m.buffer.numberOfChannels-1)),sr=m.buffer.sampleRate,total=m.buffer.length,pos=Math.floor((oscPosition()%Math.max(.001,m.duration||m.buffer.duration))*sr),span=Math.max(1,Math.floor(sr*viewSec)),baseStep=Math.max(1,Math.floor(span/w));let first=true;for(let x=0;x<=w;x+=pixelStep){const xx0=Math.min(w,x);let idx=(pos-Math.floor(span/2)+xx0*baseStep)%total;if(idx<0)idx+=total;const v=d[idx]||0,xx=xx0+shiftX+Math.sin((xx0/w)*Math.PI*2)*warp*w,y=y0+shiftY-v*amp*size;first?(g.moveTo(xx,y),first=false):g.lineTo(xx,y)}g.stroke()};draw(0,h*.28,h*.18);draw(1,h*.72,h*.18);const marker=$('#oscLoopBoundary');if(marker){const dur=m.duration||m.buffer?.duration||0;if(dur>0){const phase=oscLoopPhase(),visual=((.5+phase)%1+1)%1;marker.style.left=`${visual*100}%`;marker.style.opacity='1';marker.dataset.phase=phase.toFixed(6)}else marker.style.opacity='0'}const point=$('#oscScopePoint');if(point){point.style.left=`${50+oscScopeX*42}%`;point.style.top=`${50-oscScopeY*42}%`}}
function updateOscTapeMechanism(){
 const m=state.modules.osc,path=$('#oscTapePath'),motion=$('#oscTapeMotion'),left=$('#oscReelLeft'),right=$('#oscReelRight'),head=$('#oscPlayHead'),splice=$('#oscSpliceMarker');
 if(!path||!left||!right||!head||!splice)return;
 const dur=Math.max(0,Math.min(60,m.duration||0)),u=dur/60,half=145+u*215,cx=500,cy=48,lx=cx-half,rx=cx+half,r=27,top=cy-r,bottom=cy+r;
 const d=`M ${cx} ${top} L ${lx} ${top} A ${r} ${r} 0 0 0 ${lx} ${bottom} L ${rx} ${bottom} A ${r} ${r} 0 0 0 ${rx} ${top} L ${cx} ${top}`;
 path.setAttribute('d',d);if(motion)motion.setAttribute('d',d);
 const phase=dur?oscLoopPhase():0,rot=phase*360;
 left.setAttribute('transform',`translate(${lx} ${cy}) rotate(${-rot})`);
 right.setAttribute('transform',`translate(${rx} ${cy}) rotate(${-rot})`);
 head.setAttribute('transform',`translate(${cx} ${top})`);
 if(!dur){splice.style.opacity='0';if(motion)motion.style.opacity='0';return}
 try{
  const len=path.getTotalLength();
  // RC125: transport phase now advances in the same direction as the correctly
  // rotating reels. The scope boundary uses this same forward phase.
  const s=(phase%1)*len;
  const p=path.getPointAtLength(s),p0=path.getPointAtLength((s-2+len)%len),p1=path.getPointAtLength((s+2)%len);
  let tx=p1.x-p0.x,ty=p1.y-p0.y,mag=Math.hypot(tx,ty)||1;tx/=mag;ty/=mag;
  const halfMark=11;
  // The blue splice is part of the tape: draw it along the local tape tangent.
  splice.setAttribute('d',`M ${p.x-tx*halfMark} ${p.y-ty*halfMark} L ${p.x+tx*halfMark} ${p.y+ty*halfMark}`);
  splice.style.strokeDasharray='none';splice.style.strokeDashoffset='0';splice.style.opacity='1';splice.dataset.phase=phase.toFixed(6);
  if(motion){motion.style.opacity='1';motion.style.strokeDashoffset=`${-(phase*len)}`}
 }catch{splice.style.opacity='0';if(motion)motion.style.opacity='0'}
}
function refreshOscView(force=false){if(state.active!=='osc'&&!force)return;const m=state.modules.osc;drawOscScope();updateOscTapeMechanism();const p=oscPosition(),dur=m.duration||0,recording=OscPerformance.LANE_ORDER.filter(name=>state.osc.performanceLanes[name].recording).map(name=>name.toUpperCase());$('#oscReadout').textContent=`${recording.length?'REC '+recording.join(' + '):m.status.toUpperCase()} • ${fmt(p)} / ${fmt(dur)}`;refreshOscControls()}
function buildOscKeyboard(){
 const el=$('#oscKeyboard');if(!el||el.children.length)return;
 let pressedNote=null;
 OSC_NOTES.forEach(n=>{
  const b=document.createElement('button');b.type='button';b.className='oscKey'+(n.black?' black':'')+(n.root?' root':'');b.dataset.note=n.id;b.dataset.semitone=n.semitone;
  b.title=n.root?'ORIGINAL / ROOT • C':`${n.label} • ${n.semitone>0?'+':''}${n.semitone} semitones`;
  b.addEventListener('pointerdown',e=>{
   e.preventDefault();e.stopPropagation();pressedNote=n.id;oscSlidePointer=e.pointerId;
   oscManualLatch=!!(state.osc.hold||state.osc.poly3);
   try{b.setPointerCapture(e.pointerId)}catch{}
   oscKeyPress(n.id,b);
  });
  el.appendChild(b)
 });
 el.addEventListener('pointermove',e=>{
  if(!state.osc.slide||oscSlidePointer!==e.pointerId||state.osc.poly3)return;
  const hit=document.elementFromPoint(e.clientX,e.clientY)?.closest?.('.oscKey');
  if(hit&&el.contains(hit)&&hit.dataset.note!==state.osc.activeNote){pressedNote=hit.dataset.note;oscKeyPress(hit.dataset.note,hit)}
 });
 const end=e=>{
  if(oscSlidePointer!==e.pointerId)return;
  oscSlidePointer=null;const releaseNote=pressedNote;pressedNote=null;
  // HOLD and POLY 3 are true latching modes. Pointer-up is deliberately ignored.
  if(state.osc.hold||state.osc.poly3){oscManualLatch=true;refreshOscControls();return}
  oscManualLatch=false;
  if(releaseNote&&state.osc.activeNote===releaseNote)oscKeyRelease(releaseNote,$(`.oscKey[data-note="${releaseNote}"]`));
 };
 document.addEventListener('pointerup',end,true);document.addEventListener('pointercancel',end,true);
}
function oscCaptureEvent(laneName,ev){const lane=state.osc.performanceLanes[laneName];if(!lane?.recording||!lane.draft)return;const phase=oscLoopPhase(),last=lane.draft.events[lane.draft.events.length-1];if(last&&last.type===ev.type&&Math.abs(phase-last.phase)<.0005){const a={...last},b={...ev};delete a.phase;if(JSON.stringify(a)===JSON.stringify(b))return}OscPerformance.append(state.osc.performanceLanes,laneName,ev,phase)}
function oscCaptureFilterState(){const o=state.osc;oscCaptureEvent('filter',{type:'filter',filter:+o.filter,resonance:+o.resonance,filterOn:o.filterOn!==false,filterModel:o.filterModel||'goom',filterBlend:+(o.filterBlend??100)})}
function oscApplyRecordedFilter(ev,{capture=false,save=false}={}){const o=state.osc;if(Number.isFinite(+ev.filter))o.filter=Math.max(0,Math.min(100,+ev.filter));if(Number.isFinite(+ev.resonance))o.resonance=Math.max(0,Math.min(100,+ev.resonance));if(typeof ev.filterOn==='boolean')o.filterOn=ev.filterOn;if(['goom','proheim','m2s0','mikro'].includes(ev.filterModel))o.filterModel=ev.filterModel;if(Number.isFinite(+ev.filterBlend))o.filterBlend=Math.max(0,Math.min(100,+ev.filterBlend));oscUpdateLocalFilter();refreshOscControls();if(capture)oscCaptureFilterState();if(save)saveRecovery()}
function oscApplyChord(notes,{capture=true,save=true}={}){const o=state.osc;if(capture)oscManualLatch=true;o.chordNotes=[...new Set(notes)].slice(0,3);o.activeNote=null;o.lastPitch=o.chordNotes.length?'CHORD':'ROOT';$$('.oscKey').forEach(k=>k.classList.toggle('active',o.chordNotes.includes(k.dataset.note)));oscSpawnVoices(o.chordNotes);if(capture)oscCaptureEvent('pitch',{type:'chord',notes:[...o.chordNotes],octave:o.octave||0});refreshOscControls();if(save)saveRecovery()}
function oscApplyPitchState(noteId,octave,{capture=true,save=true}={}){const o=state.osc;if(capture&&(o.hold||o.poly3))oscManualLatch=true;const n=oscNoteById(noteId),b=$(`.oscKey[data-note="${noteId}"]`);if(!b)return;if(o.poly3){let notes=[...(o.chordNotes||[])];if(notes.includes(noteId))notes=notes.filter(x=>x!==noteId);else{notes.push(noteId);if(notes.length>3)notes=notes.slice(-3)}return oscApplyChord(notes,{capture,save})}$$('.oscKey').forEach(k=>k.classList.remove('active'));b.classList.add('active');o.activeNote=noteId;o.lastPitch=n.root&&octave===0?'ROOT':`${n.label} ${octave>0?'+':''}${octave} OCT`;const priorOct=o.octave;o.octave=octave;o.pitchRatio=oscPitchRatioFor(noteId,octave);o.octave=priorOct;oscSpawnVoices([noteId]);if(capture)oscCaptureEvent('pitch',{type:'note',note:noteId,octave});refreshOscControls();if(save)saveRecovery()}
function oscKeyPress(note,b){oscApplyPitchState(note,state.osc.octave)}
function oscKeyRelease(note,b){if(state.osc.hold||state.osc.poly3||state.osc.activeNote!==note)return;b?.classList.remove('active');oscCaptureEvent('pitch',{type:'root'});oscReleasePitch()}
function oscSeek(delta){const m=state.modules.osc;if(!m.duration)return;m.position=Math.max(0,Math.min(m.duration,m.position+delta));oscPerfReplayPhase=null;refreshOscView(true)}
function oscRecordToggle(laneName){const o=state.osc,m=state.modules.osc,lane=o.performanceLanes[laneName];if(!lane||!m.hasAudio)return lane?alert('There is no loop in Oscillatron to perform on.'):undefined;if(!lane.recording){OscPerformance.begin(o.performanceLanes,laneName);if(laneName==='scope')$('#oscScopeGrab').textContent='CAPTURE SCOPE PERFORMANCE'}else{const changed=OscPerformance.finish(o.performanceLanes,laneName);if(laneName==='scope')$('#oscScopeGrab').textContent=changed?`SCOPE CAPTURED ${lane.saved.events.length} EVENT${lane.saved.events.length===1?'':'S'}`:'NO SCOPE EVENTS'}refreshOscView(true);saveRecovery()}
function oscUndo(laneName){const changed=OscPerformance.undo(state.osc.performanceLanes,laneName);if(!changed)return;if(laneName==='scope'){$('#oscScopeGrab').textContent='SCOPE PERFORMANCE UNDONE';setTimeout(()=>{if($('#oscScopeGrab'))$('#oscScopeGrab').textContent='DRAG WAVEFORM'},900)}oscPerfReplayPhase=null;refreshOscView(true);saveRecovery()}
function oscClearPerformance(laneName){const changed=OscPerformance.clear(state.osc.performanceLanes,laneName);if(!changed)return;if(laneName==='scope'){oscReplayWaveActive=false;oscScopeDragging=false;oscScopeTargetX=oscScopeTargetY=0;oscReleaseGesture();$('#oscScopeGrab').textContent='SCOPE PERFORMANCE CLEARED';setTimeout(()=>{if($('#oscScopeGrab'))$('#oscScopeGrab').textContent='DRAG WAVEFORM'},900)}else if(laneName==='pitch'){oscManualLatch=false;state.osc.activeNote=null;state.osc.chordNotes=[];state.osc.lastPitch='ROOT';state.osc.pitchRatio=1;oscStopVoices();oscUpdateBlend();$$('.oscKey').forEach(k=>k.classList.remove('active'))}oscPerfReplayPhase=null;refreshOscView(true);saveRecovery()}
function oscWaveTimeSeconds(){
 const v=Math.max(0,Math.min(100,+(state.osc.waveTime??0)));
 if(v<=0)return 0; // AUTO = preserve captured gesture timing
 // 0.25–10.0 seconds, with extra resolution at the short end.
 const u=v/100;
 return .25+Math.pow(u,1.55)*9.75;
}
function oscWaveReplayEvents(perf){
 const events=perf?.events||[],requested=oscWaveTimeSeconds(),cycleSec=Math.max(.05,(state.modules.osc.duration||1)/Math.max(.01,frsRate())),targetPhase=requested?Math.min(requested/cycleSec,.95):0;
 if(!targetPhase)return events;
 const out=[];let startIndex=-1,endIndex=-1;
 for(let i=0;i<events.length;i++){
  const ev=events[i];
  if(ev.type==='waveStart'){
   startIndex=i;endIndex=-1;
   for(let j=i+1;j<events.length;j++){if(events[j].type==='waveEnd'){endIndex=j;break}if(events[j].type==='waveStart')break}
  }
  if(startIndex>=0&&endIndex>=startIndex&&i>=startIndex&&i<=endIndex&&['waveStart','wave','waveEnd'].includes(ev.type)){
   const a=events[startIndex].phase,b=events[endIndex].phase,span=((b-a)%1+1)%1||.000001,u=Math.max(0,Math.min(1,(((ev.phase-a)%1+1)%1)/span));
   out.push({...ev,phase:OscPerformance.normalizePhase(a+u*targetPhase)});
   if(i===endIndex){startIndex=-1;endIndex=-1}
  }else out.push({...ev});
 }
 return out;
}
function oscPerformancePlaybackTick(){const o=state.osc,m=state.modules.osc;if(m.status!=='playing')return;const now=oscLoopPhase();if(oscPerfReplayPhase==null){oscPerfReplayPhase=now;return}const lanes={...o.performanceLanes,pitch:oscManualLatch?{...o.performanceLanes.pitch,recording:true}:o.performanceLanes.pitch},scopeEvents=oscWaveReplayEvents(o.performanceLanes.scope.saved),playbackLanes={...lanes,scope:{...lanes.scope,saved:scopeEvents.length?{events:scopeEvents}:null}};for(const {event:ev} of OscPerformance.crossedEvents(playbackLanes,oscPerfReplayPhase,now)){if(ev.type==='note')oscApplyPitchState(ev.note,ev.octave??0,{capture:false,save:false});else if(ev.type==='chord'){const prev=state.osc.octave;state.osc.octave=ev.octave??0;oscApplyChord(ev.notes||[],{capture:false,save:false});state.osc.octave=prev}else if(ev.type==='filter')oscApplyRecordedFilter(ev,{capture:false,save:false});else if(ev.type==='waveStart'){oscReplayWaveActive=true;oscScopeDragging=true;oscGestureStarted=performance.now();oscModBase=null;oscScopeVX=oscScopeVY=0;oscStartScopeAnimation(true)}else if(ev.type==='wave'){if(!oscReplayWaveActive){oscReplayWaveActive=true;oscScopeDragging=true;oscGestureStarted=performance.now();oscModBase=null;oscScopeVX=oscScopeVY=0;oscStartScopeAnimation(true)}oscScopeTargetX=Number.isFinite(+ev.x)?+ev.x:0;oscScopeTargetY=Number.isFinite(+ev.y)?+ev.y:0;oscStartScopeAnimation(true)}else if(ev.type==='waveEnd'){oscReplayWaveActive=false;oscScopeDragging=false;oscScopeTargetX=0;oscScopeTargetY=0;oscReleaseGesture();$('#oscScopeWrap')?.classList.add('scopeReturning');oscStartScopeAnimation(false)}else if(ev.type==='root'){state.osc.activeNote=null;state.osc.chordNotes=[];state.osc.lastPitch='ROOT';state.osc.pitchRatio=1;oscStopVoices();oscUpdateBlend();$$('.oscKey').forEach(k=>k.classList.remove('active'));refreshOscControls()}}oscPerfReplayPhase=now}
function oscApplyGesture(x=0,y=0){const m=state.modules.osc,o=state.osc;if(!oscModBase)oscModBase={...m.rack};const attackMs=(o.waveAttack||0)*12,elapsed=Math.max(0,performance.now()-oscGestureStarted),env=attackMs?Math.min(1,elapsed/attackMs):1,sens=(o.waveSensitivity??60)/100,curve=.35+sens*1.65,ax=Math.abs(x),ay=Math.abs(y),dominant=ax>=ay?x:y,gesture=Math.max(-1,Math.min(1,dominant*curve)),blend=(o.waveBlend??100)/100,shaped=gesture*env*blend,keys=['tremolo','delay','reverb','phaser','width'];keys.forEach(k=>{if(o.fxOn[k]===false)return;const base=oscModBase[k]??0,depth=(o.depth[k]??0)/100;m.rack[k]=Math.max(0,Math.min(100,base+shaped*depth*85))});applyLiveParams();$$('.ctl').forEach(el=>{if(keys.includes(el.dataset.key))el.value=m.rack[el.dataset.key]})}
function oscReleaseGesture(){if(!oscModBase)return;const m=state.modules.osc,target=oscModBase;oscModBase=null;cancelAnimationFrame(oscRestoreRaf);const start={};['tremolo','delay','reverb','phaser','width'].forEach(k=>start[k]=m.rack[k]);const ms=120+(state.osc.waveRelease||0)*12,t0=performance.now();const f=now=>{const u=Math.min(1,(now-t0)/ms),e=1-Math.pow(1-u,2);for(const k in start)m.rack[k]=start[k]+(target[k]-start[k])*e;applyLiveParams();$$('.ctl').forEach(x=>{if(start[x.dataset.key]!=null)x.value=m.rack[x.dataset.key]});if(u<1)oscRestoreRaf=requestAnimationFrame(f);else saveRecovery()};oscRestoreRaf=requestAnimationFrame(f)}
function oscStartScopeAnimation(dragging=oscScopeDragging){
 if(oscScopeAnimRaf)return;let last=performance.now();
 const tick=now=>{const dt=Math.min(.035,Math.max(.001,(now-last)/1000));last=now;
  if(oscScopeDragging){const attack=.025+(state.osc.waveAttack||0)/100*.42,k=1-Math.exp(-dt/attack);oscScopeX+=(oscScopeTargetX-oscScopeX)*k;oscScopeY+=(oscScopeTargetY-oscScopeY)*k;oscScopeVX=oscScopeVY=0}
  else{const rel=.18+(state.osc.waveRelease||0)/100*.95,stiff=18/(rel*rel),damp=5.8/rel;oscScopeVX+=(-stiff*oscScopeX-damp*oscScopeVX)*dt;oscScopeVY+=(-stiff*oscScopeY-damp*oscScopeVY)*dt;oscScopeX+=oscScopeVX*dt;oscScopeY+=oscScopeVY*dt}
  if(oscScopeDragging){oscApplyGesture(oscScopeX,oscScopeY)}if(state.active==='osc')drawOscScope();
  const moving=oscScopeDragging||Math.abs(oscScopeX)>.003||Math.abs(oscScopeY)>.003||Math.abs(oscScopeVX)>.01||Math.abs(oscScopeVY)>.01;
  if(moving)oscScopeAnimRaf=requestAnimationFrame(tick);else{oscScopeX=oscScopeY=oscScopeVX=oscScopeVY=0;oscScopeAnimRaf=null;$('#oscScopeWrap')?.classList.remove('scopeReturning');if(state.active==='osc')drawOscScope()}
 };oscScopeAnimRaf=requestAnimationFrame(tick)
}
function wireOscScopeGesture(){const w=$('#oscScopeWrap');if(!w||w.dataset.wired)return;w.dataset.wired='1';let drag=false;w.addEventListener('pointerdown',e=>{drag=true;oscScopeDragging=true;oscGestureStarted=performance.now();w.setPointerCapture(e.pointerId);oscModBase=null;oscScopeVX=oscScopeVY=0;oscLastWaveCapture=0;oscCaptureEvent('scope',{type:'waveStart'});oscStartScopeAnimation(true)});w.addEventListener('pointermove',e=>{if(!drag)return;const r=w.getBoundingClientRect(),dx=Math.max(-1,Math.min(1,(e.clientX-r.left-r.width/2)/(r.width/2))),dy=Math.max(-1,Math.min(1,(r.height/2-(e.clientY-r.top))/(r.height/2))),amt=Math.max(0,Math.min(1,Math.hypot(dx,dy)/Math.SQRT2)),dominant=Math.abs(dx)>=Math.abs(dy)?dx:dy;oscScopeTargetX=dx;oscScopeTargetY=dy;$('#oscScopeGrab').textContent=`WAVE MOD ${dominant>=0?'+':''}${Math.round(dominant*100)}%`;oscApplyGesture(dx,dy);const now=performance.now();if(now-oscLastWaveCapture>45){oscCaptureEvent('scope',{type:'wave',amount:amt,x:dx,y:dy});oscLastWaveCapture=now}});const up=e=>{if(!drag)return;drag=false;oscScopeDragging=false;oscScopeTargetX=oscScopeTargetY=0;try{w.releasePointerCapture(e.pointerId)}catch{}$('#oscScopeGrab').textContent='RETURNING…';oscCaptureEvent('scope',{type:'waveEnd'});oscReleaseGesture();w.classList.add('scopeReturning');oscStartScopeAnimation(false);setTimeout(()=>{if($('#oscScopeGrab'))$('#oscScopeGrab').textContent='DRAG WAVEFORM'},Math.max(300,180+(state.osc.waveRelease||0)*14))};w.addEventListener('pointerup',up);w.addEventListener('pointercancel',up)}

// ----- RC115 D84M Sound Factory wireframe -----
function clamp(v,a=0,b=100){return Math.max(a,Math.min(b,Number(v)||0))}
function updateDroneAggregate(){
 const m=state.modules.drone,tracks=state.drone.tracks,loaded=tracks.filter(t=>isAudioBufferLike(t.buffer));
 m.hasAudio=loaded.length>0;m.buffer=loaded[0]?.buffer||null;m.duration=loaded.length?Math.min(60,Math.max(...loaded.map(t=>t.buffer.duration))):0;m.start=0;
 if(!m.hasAudio){m.position=0;if(m.status==='playing')m.status='stopped';m.name='NO AUDIO'}else{m.position=wrapLoopPosition(m.position||0,m.duration);m.name=`D84M • ${loaded.length} TRACK${loaded.length===1?'':'S'}`}
 return m;
}
function chooseDroneTracks(callback,title='ASSIGN D84M TRACK'){
 const labels=Object.keys(D84MRouting.TARGETS);
 modal(`<h2>${title}</h2><p>Choose the Drone Machine channel assignment. Each channel accepts stereo; paired choices copy the Working Loop to both selected channels. Unselected channels remain untouched.</p><div class="droneAssignGrid">${labels.map(x=>`<label><input class="droneAssignCheck" name="droneAssign" type="radio" value="${x}"><b>${x}</b></label>`).join('')}</div><div id="droneAssignError" class="droneEvent"></div><button data-act="assign">ASSIGN</button><button data-act="cancel">CANCEL</button>`,{assign:()=>{const track=$('.droneAssignCheck:checked');if(!track){$('#droneAssignError').textContent='SELECT A CHANNEL ASSIGNMENT';return}callback(D84MRouting.channels(track.value))},cancel:closeModal});
}
function assignDroneTracks(buffer,tracks,name='AUDIO',switchTo=true,workingLoop=false){
 if(!isAudioBufferLike(buffer)||!tracks?.length)return;
 const physical=buffer.duration>60?sliceAudioBuffer(buffer,0,60):buffer;
 for(const i of tracks){const t=state.drone.tracks[i];if(!t)continue;t.buffer=physical;t.name=name||`TRACK ${i+1}`}
 if(workingLoop)state.drone.workingLoopTracks=[...tracks];
 const m=updateDroneAggregate();m.position=0;m.status='stopped';state.drone.page='controls';state.drone.smallPage='fx';ModuleWorkspaces.markDirty(state.workspaces,'drone');closeModal();if(switchTo){state.active='drone';state.workspaces.active='drone';for(const [moduleName,w] of Object.entries(state.workspaces.modules))w.suspended=moduleName!=='drone'}updateUI();
}
function mixDroneTracksBuffer(indices=null){
 const m=updateDroneAggregate(),allTracks=state.drone.tracks,tracks=indices?indices.map(i=>allTracks[i]).filter(Boolean):allTracks;if(!m.hasAudio||!ctx)return null;
 const sr=tracks.find(t=>t.buffer)?.buffer.sampleRate||ctx.sampleRate,frames=Math.max(1,Math.round(m.duration*sr)),out=ctx.createBuffer(2,frames,sr),L=out.getChannelData(0),R=out.getChannelData(1),anySolo=tracks.some(t=>t.buffer&&t.solo);
 for(const t of tracks){const b=t.buffer;if(!isAudioBufferLike(b)||t.mute||(anySolo&&!t.solo))continue;const vol=clamp(t.volume)/100,pan=clamp((t.pan||0)+100,0,200)/100-1,lg=Math.cos((pan+1)*Math.PI/4)*vol,rg=Math.sin((pan+1)*Math.PI/4)*vol,a=b.getChannelData(0),bb=b.getChannelData(Math.min(1,b.numberOfChannels-1));for(let i=0;i<frames;i++){const si=i%b.length;L[i]+=a[si]*lg;R[i]+=bb[si]*rg}}
 for(let i=0;i<frames;i++){L[i]=Math.max(-1,Math.min(1,L[i]));R[i]=Math.max(-1,Math.min(1,R[i]))}return out;
}
async function renderDroneMix(indices=null){
 await ensureCtx();const Offline=window.OfflineAudioContext||window.webkitOfflineAudioContext;if(!Offline)return mixDroneTracksBuffer(indices);const all=state.drone.tracks,selected=indices?indices.map(i=>all[i]).filter(Boolean):all,activeTracks=selected.filter(t=>isAudioBufferLike(t.buffer));if(!activeTracks.length)throw new Error('No assigned D84M audio');const sr=activeTracks[0].buffer.sampleRate,duration=Math.min(60,Math.max(...activeTracks.map(t=>t.buffer.duration))),off=new Offline(2,Math.ceil(duration*sr),sr),anySolo=selected.some(t=>t.buffer&&t.solo);
 for(const t of selected){if(!isAudioBufferLike(t.buffer)||t.mute||(anySolo&&!t.solo))continue;const source=off.createBufferSource(),filter=off.createBiquadFilter(),gain=off.createGain(),pan=off.createStereoPanner();source.buffer=t.buffer;source.loop=true;source.loopEnd=t.buffer.duration;filter.type='lowpass';filter.frequency.value=220+Math.pow(clamp(t.filter)/100,1.7)*17780;gain.gain.value=clamp(t.volume)/100;pan.pan.value=clamp((t.pan||0)+100,0,200)/100-1;source.connect(filter);filter.connect(gain);gain.connect(pan);pan.connect(off.destination);source.start(0);source.stop(duration)}
 return off.startRendering();
}
async function commitD84M(kind){
 const indices=kind==='LOOP'?state.drone.workingLoopTracks:null;if(kind==='LOOP'&&!indices?.length)return modal('<h2>NO WORKING LOOP ASSIGNMENT</h2><p>Assign a Factory Working Loop to D84M before COMMIT LOOP.</p><button data-act="ok">OK</button>',{ok:closeModal});
 try{const rendered=await renderDroneMix(indices),source={id:`d84m:${kind.toLowerCase()}`,name:`D84M ${kind}`,duration:rendered.duration,sampleRate:rendered.sampleRate,channels:rendered.numberOfChannels,origin:'drone',content:rendered};await FactoryWorkingLoop.commit(state.workingLoop,{scope:'MODULE',source,selection:{start:0,duration:rendered.duration},render:async()=>rendered});ModuleWorkspaces.markCommitted(state.workspaces,'drone');modal(`<h2>COMMIT ${kind}</h2><p>${kind==='LOOP'?'Factory-loop contribution':'Complete four-channel mix'} committed as a stereo Working Loop. D84M channel state remains intact.</p><button data-act="ok">OK</button>`,{ok:closeModal})}catch(err){console.error(err);modal('<h2>D84M COMMIT FAILED</h2><p>The Working Loop and D84M channels were left unchanged.</p><button data-act="ok">OK</button>',{ok:closeModal})}
}
function currentDronePosition(){const m=state.modules.drone,max=m.duration||0;if(!max)return 0;if(m.status==='playing'&&ctx)return wrapLoopPosition(startedPos+(ctx.currentTime-startedAt)*frsRate(),max);return wrapLoopPosition(m.position||0,max)}
function droneTrackGain(t,anySolo){return t.mute||(anySolo&&!t.solo)?0:clamp(t.volume)/100}
function syncDroneTrackNodes(){const anySolo=state.drone.tracks.some(t=>t.buffer&&t.solo),now=ctx?.currentTime||0;for(const n of droneTrackNodes){const t=state.drone.tracks[n.index];if(!t)continue;try{n.gain.gain.setTargetAtTime(droneTrackGain(t,anySolo),now,.02);n.pan.pan.setTargetAtTime(clamp((t.pan||0)+100,0,200)/100-1,now,.02);const f=220+Math.pow(clamp(t.filter)/100,1.7)*17780;n.filter.frequency.setTargetAtTime(f,now,.025)}catch{}}}
async function playDrone(){
 await ensureCtx();const m=updateDroneAggregate();if(m.status==='playing')return;if(!m.hasAudio)return modal('<div class="sfNotice"><h2>NO D84M TRACKS</h2><p>Send or load audio to CH1–CH4 before pressing PLAY.</p><button data-act="ok">OK</button></div>',{ok:closeModal});
 const pos=wrapLoopPosition(m.position||0,m.duration),rate=frsRate();disconnect();m.status='playing';const input=buildGraph(),bus=ctx.createGain();sourceGate=bus;bus.gain.setValueAtTime(0,ctx.currentTime);bus.gain.linearRampToValueAtTime(1,ctx.currentTime+.02);bus.connect(input);droneTrackNodes.push({index:-1,gain:bus,pan:{pan:{setTargetAtTime(){}}},filter:{frequency:{setTargetAtTime(){}}}});
 const anySolo=state.drone.tracks.some(t=>t.buffer&&t.solo);state.drone.tracks.forEach((t,index)=>{if(!isAudioBufferLike(t.buffer))return;const s=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain(),pan=ctx.createStereoPanner();s.buffer=t.buffer;s.loop=true;s.loopStart=0;s.loopEnd=t.buffer.duration;s.playbackRate.value=rate;filter.type='lowpass';filter.Q.value=.6;filter.frequency.value=220+Math.pow(clamp(t.filter)/100,1.7)*17780;gain.gain.value=droneTrackGain(t,anySolo);pan.pan.value=clamp((t.pan||0)+100,0,200)/100-1;s.connect(filter);filter.connect(gain);gain.connect(pan);pan.connect(bus);connectD84MWowFlutter(s);s.start(0,wrapLoopPosition(pos,t.buffer.duration));droneSources.push(s);droneTrackNodes.push({index,filter,gain,pan})});
 src=droneSources[0]||null;startedAt=ctx.currentTime;startedPos=pos;m.position=pos;applyLiveParams();updateUI();tick(rate,m.duration,pos);startDroneAutomation();
}
function droneRTZ(){if(state.active!=='drone')return;disconnect();const m=state.modules.drone;m.position=0;m.status='stopped';updateUI()}
function drawDroneTape(c,b,duration,position){
 if(!c)return;const g=c.getContext('2d'),w=c.width,h=c.height;g.clearRect(0,0,w,h);const totalSec=Math.max(0,duration||0),half=Math.floor(w/2);
 if(isAudioBufferLike(b)&&totalSec){const d=b.getChannelData(0),own=Math.max(1,b.length),sharedFrames=Math.max(1,Math.floor(totalSec*b.sampleRate)),spp=Math.max(1,Math.floor(sharedFrames/w));g.strokeStyle='#63ff82';g.beginPath();for(let x=0;x<w;x++){let rel=(x-half)*spp,center=Math.floor(position*b.sampleRate)+rel,mn=1,mx=-1;for(let i=0;i<spp;i++){const idx=((center+i)%own+own)%own,v=d[idx]||0;mn=Math.min(mn,v);mx=Math.max(mx,v)}g.moveTo(x,(1+mn)*h/2);g.lineTo(x,(1+mx)*h/2)}g.stroke()}
 if(totalSec&&state.drone.spliceOn!==false){const shared=Math.max(1,Math.floor(totalSec*(b?.sampleRate||1000))),sr=b?.sampleRate||1000,spp=Math.max(1,shared/w);let delta=-Math.floor(position*sr);delta=((delta+shared/2)%shared+shared)%shared-shared/2;const x=half+delta/spp;if(x>=-8&&x<=w+8){g.save();g.strokeStyle='#2196f3';g.lineWidth=3;g.beginPath();g.moveTo(x-7,h);g.lineTo(x+7,0);g.stroke();g.restore()}}
}
function updateDroneMechanism(durationSec=0,position=0){
 const path=$('#droneTapePath'),left=$('#droneReelLeft'),right=$('#droneReelRight'),head=$('#dronePlayHead'),splice=$('#droneSpliceMarker');if(!path||!left||!right||!head||!splice)return;const dur=Math.max(0,Math.min(60,Number(durationSec)||0)),u=dur/60,half=135+u*235,cx=500,cy=51,lx=cx-half,rx=cx+half,r=30,top=cy-r,bottom=cy+r,d=`M ${cx} ${top} L ${lx} ${top} A ${r} ${r} 0 0 0 ${lx} ${bottom} L ${rx} ${bottom} A ${r} ${r} 0 0 0 ${rx} ${top} L ${cx} ${top}`;path.setAttribute('d',d);const frac=dur?wrapLoopPosition(position,dur)/dur:0,rot=frac*720;left.setAttribute('transform',`translate(${lx} ${cy}) rotate(${-rot})`);right.setAttribute('transform',`translate(${rx} ${cy}) rotate(${-rot})`);head.setAttribute('transform',`translate(${cx} ${top})`);splice.setAttribute('d',d);try{const len=path.getTotalLength(),seg=Math.max(9,Math.min(20,len*.018));splice.style.strokeDasharray=`${seg} ${Math.max(1,len-seg)}`;splice.style.strokeDashoffset=`${-(frac*len)}`}catch{}splice.style.opacity=dur&&state.drone.spliceOn!==false?'1':'0';
}
let lastDroneDraw=0;function refreshDroneTapeView(_buffer=null,duration=null,force=false){if(state.active!=='drone')return;const now=performance.now();if(!force&&now-lastDroneDraw<45)return;lastDroneDraw=now;const m=updateDroneAggregate(),dur=duration??m.duration??0,pos=m.position||0;state.drone.tracks.forEach((t,i)=>{drawDroneTape($(`#droneWave${i+1}`),t.buffer,dur,pos);const n=$(`#droneTrackName${i+1}`);if(n)n.textContent=t.buffer?t.name:'EMPTY'});updateDroneMechanism(dur,pos)}
function updateDroneReadout(){
 const m=state.modules.drone;if(!$('#droneTapeStatus'))return;const d=state.drone,pos=m.status==='playing'?currentDronePosition():m.position||0;
 $('#droneTapeStatus').textContent=m.status.toUpperCase();$('#droneTapeTime').textContent=`${fmt(pos/frsRate())} / ${fmt((m.duration||0)/frsRate())}`;
 $('#droneSmallTitle').textContent=(d.smallPage||'fx')==='levels'?'TRACK LEVELS':'FX SCOPE';
 $('#droneSmallStatus').textContent=`${m.status.toUpperCase()} • ${d.gameActive?'GAME MIX':d.autoMix?'AUTO MIX ON':'AUTO MIX OFF'}`;
 $('#droneGameVol').value=d.gameVolume??40;$('#droneTimerRead').textContent=d.timer||'OFF';$('#droneTimerBtn').textContent=d.timer||'OFF';
 $('#droneLevelsBtn')?.classList.toggle('active',(d.smallPage||'fx')==='levels');$('#droneScopeBtn')?.classList.toggle('active',(d.smallPage||'fx')==='fx');
 const small=$('#droneSmallContent');if(small&&small.dataset.page!==(d.smallPage||'fx'))renderDroneSmallScreen();updateDroneSmallLive();
}
function setDronePage(page){
 const d=state.drone;
 if(page==='byd'||page==='fx'||page==='welcome')page='controls';
 d.page=page;
 if(page==='game'){d.smallPage='levels'}else if(page==='controls'&&!d.gameActive){d.smallPage='fx'}
 renderDroneScreen();updateDroneReadout();saveRecovery();
}
function setDroneSmallPage(page){state.drone.smallPage=page==='levels'?'levels':'fx';renderDroneSmallScreen();updateDroneReadout();saveRecovery()}
function droneXfadeMs(v){return v===2?750:v===3?1500:250}
function renderDroneScreen(){
 const root=$('#droneCrtContent');if(!root)return;const d=state.drone,page=d.page||'controls';
 $('#droneCrtStatus').textContent=page==='game'?'GAME MODE':page==='guides'?'USER GUIDES':'DRONE CONTROLS';
 if(page==='controls'){
  const intensityButtons=(kind,current)=>['low','med','high'].map(v=>`<button data-${kind}="${v}" class="${current===v?'active':''}">${v.toUpperCase()}</button>`).join('');
  root.innerHTML=`<h3>DRONE CONTROLS • BUILD + MIX + FLIGHT</h3>
  <div class="droneChannelGrid">${d.tracks.map((t,i)=>`<div class="droneCh droneCh${i+1}"><h4>CH${i+1}</h4>
    <label>VOL <input data-track="${i}" data-drone-param="volume" type="range" min="0" max="100" value="${t.volume}"></label>
    <label>PAN <input data-track="${i}" data-drone-param="pan" type="range" min="-100" max="100" value="${t.pan}"></label>
    <label>FILTER <input data-track="${i}" data-drone-param="filter" type="range" min="0" max="100" value="${t.filter}"></label>
    <div class="droneChBtns"><button data-track="${i}" data-daction="mute" class="${t.mute?'active':''}">MUTE</button><button data-track="${i}" data-daction="solo" class="${t.solo?'active':''}">SOLO</button></div>
    <div class="droneSubLabel">X-FADE <small>${droneXfadeMs(t.xfade||1)} ms</small></div><div class="droneXfade">${[1,2,3].map(v=>`<button data-track="${i}" data-xfade="${v}" class="${(t.xfade||1)===v?'active':''}">${v}</button>`).join('')}</div>
    <div class="droneSubLabel">TRACK FREQUENCY</div><div class="droneFreq">${[['loop','LOOP'],['1','1'],['rnd','RND']].map(([v,label])=>`<button data-track="${i}" data-freq="${v}" class="${t.frequency===v?'active':''}">${label}</button>`).join('')}</div>
  </div>`).join('')}</div>
  <div class="droneControlLower">
    <div class="droneAutoBox"><b>AUTO MIX → SHARED SF RACK</b>
      <div class="droneAutoRow"><button data-da="automix" class="${d.autoMix?'active':''}">AUTO MIX ${d.autoMix?'ON':'OFF'}</button></div>
      <label class="droneAutoSpeed">AUTO MIX SPEED <span>${d.autoMixSpeed||0}%</span><input data-drone-global="autoMixSpeed" type="range" min="-90" max="90" step="1" value="${d.autoMixSpeed||0}"><small>SLOW −90% &nbsp; 0 &nbsp; FAST +90%</small></label>
      <div class="droneAutoLine"><span>CHANNEL AUTO</span><div class="droneAutoRow">${intensityButtons('channel-auto',d.channelAuto||'med')}</div></div>
      <div class="droneAutoLine"><span>CHARACTER AUTO</span><div class="droneAutoRow">${intensityButtons('char-auto',d.characterAuto||'med')}</div></div>
      <p>Auto Mix, Game Mode and SpE drive the visible Sound Factory Character/Effects controls below; the common rack remains the only DSP owner.</p>
    </div>
    <div class="droneFlightBox"><b>FLIGHT</b><p>Special Event gesture timing</p>
      ${[['takeOff','TAKE OFF'],['flightTime','FLIGHT TIME'],['landing','LANDING']].map(([key,label])=>`<label>${label}<span>${d.flight?.[key]??50}</span><input data-flight="${key}" type="range" min="0" max="100" value="${d.flight?.[key]??50}"></label>`).join('')}
      <div class="droneEvent">${d.lastEvent||'FX SCOPE READY • SMALL CRT'}</div>
    </div>
  </div>`;
 }else if(page==='game'){
  root.innerHTML=`<h3>GAME MODE • ZX SPECTRUM WIREFRAME</h3><div class="droneGameCards"><button class="droneGameCard blockBuster" data-game="BLOCK BUSTER">1. BLOCK BUSTER</button><button class="droneGameCard alienAttack" data-game="ALIEN ATTACK">2. ALIEN ATTACK</button><button class="droneGameCard mushroomRun" data-game="MUSHROOM RUN">3. MUSHROOM RUN</button><button class="droneGameCard adventure" data-game="ADVENTURE MODE">4. ADVENTURE MODE</button></div><div class="droneGameBox ${d.gameActive?'droneGameLive':''}"><b>${d.gameActive?`RUNNING: ${d.gameName}`:'SELECT A GAME'}</b><p>Game events retain RGBY channel ownership and route Tremolo / Delay / Reverb / Width changes into the shared Sound Factory rack. Magenta events drive Delay + Reverb.</p><div class="droneEvent">${d.lastEvent||'READY'}</div>${d.gameActive?'<button data-game-stop="1">LEAVE GAME</button>':''}</div>`;
 }else if(page==='guides'){
  root.innerHTML='<h3>USER GUIDES</h3><p>D84M Sound Factory edition wireframe.</p><p>Main CRT: merged DRONE CONTROLS page. Small CRT: permanent TRACK LEVELS / FX SCOPE pages. TV MODE and standalone SOUNDSCAPE LOADING are intentionally absent.</p>';
 }
}
function renderDroneSmallScreen(){
 const root=$('#droneSmallContent');if(!root)return;const d=state.drone,page=d.smallPage||'fx';root.dataset.page=page;
 if(page==='levels'){
  root.innerHTML=`<div class="droneMiniLevels">${d.tracks.map((t,i)=>`<div class="droneMiniLevel ch${i+1}"><b>CH${i+1}</b><div class="droneMiniMeter"><span style="width:${t.mute?0:clamp(t.volume)}%"></span></div><em>${t.mute?'MUTE':Math.round(t.volume)}</em></div>`).join('')}</div><div class="droneMiniEvent">${d.gameActive?d.lastEvent||'GAME MIX READY':'TRACK LEVELS'}</div>`;
 }else{
  root.innerHTML=`<div class="droneMiniScope"><div class="droneMiniRadar"><span class="droneMiniNeedle"></span><i>0,0</i></div><div class="droneMiniScopeControls"><div><span>TIME</span>${['1','2','5','10','INF'].map(v=>`<button data-spe-time="${v}" class="${d.speTime===v?'active':''}">${v}</button>`).join('')}</div><div><span>PROB</span>${['x1','x2','x5','x10','RND'].map(v=>`<button data-spe-prob="${v}" class="${d.speProb===v?'active':''}">${v}</button>`).join('')}</div></div><button class="droneMiniTrigger" data-spe="trigger">TRIGGER SpE</button><div class="droneMiniEvent">${d.lastEvent||'READY • RETURN 0,0'}</div></div>`;
  const needle=root.querySelector('.droneMiniNeedle'),m=state.modules.drone;if(needle){const frac=m.duration?wrapLoopPosition(m.position||0,m.duration)/m.duration:0;needle.style.transform=`rotate(${Math.round(frac*360)}deg)`}
 }
}
function updateDroneSmallLive(){
 const root=$('#droneSmallContent');if(!root)return;const d=state.drone,m=state.modules.drone;
 if((d.smallPage||'fx')==='fx'){const needle=root.querySelector('.droneMiniNeedle');if(needle){const frac=m.duration?wrapLoopPosition(m.position||0,m.duration)/m.duration:0;needle.style.transform=`rotate(${Math.round(frac*360)}deg)`}}
 else{d.tracks.forEach((t,i)=>{const row=root.querySelector(`.droneMiniLevel.ch${i+1}`),bar=row?.querySelector('.droneMiniMeter span'),value=row?.querySelector('em');if(bar)bar.style.width=`${t.mute?0:clamp(t.volume)}%`;if(value)value.textContent=t.mute?'MUTE':Math.round(t.volume)})}
}
function handleDroneCrtInput(e){
 if(e.target.dataset.flight){const key=e.target.dataset.flight;state.drone.flight=state.drone.flight||{};state.drone.flight[key]=+e.target.value;const v=e.target.parentElement?.querySelector('span');if(v)v.textContent=e.target.value;saveRecovery();return}
 if(e.target.dataset.droneGlobal==='autoMixSpeed'){state.drone.autoMixSpeed=+e.target.value;const v=e.target.parentElement?.querySelector('span');if(v)v.textContent=`${e.target.value}%`;startDroneAutomation();saveRecovery();return}
 const i=+e.target.dataset.track,key=e.target.dataset.droneParam;if(!Number.isInteger(i)||!key)return;const t=state.drone.tracks[i];if(!t)return;t[key]=+e.target.value;syncDroneTrackNodes();renderDroneSmallScreen();saveRecovery();
}
function handleDroneControlClick(e){
 const b=e.target.closest('button');if(!b)return;const d=state.drone;
 if(b.dataset.daction){const t=d.tracks[+b.dataset.track];if(t){t[b.dataset.daction]=!t[b.dataset.daction];syncDroneTrackNodes();renderDroneScreen();renderDroneSmallScreen();saveRecovery()}return}
 if(b.dataset.freq){const t=d.tracks[+b.dataset.track];if(t){t.frequency=b.dataset.freq;renderDroneScreen();saveRecovery()}return}
 if(b.dataset.xfade){const t=d.tracks[+b.dataset.track];if(t){t.xfade=+b.dataset.xfade;renderDroneScreen();saveRecovery()}return}
 if(b.dataset.da==='automix'){d.autoMix=!d.autoMix;startDroneAutomation();renderDroneScreen();updateDroneReadout();saveRecovery();return}
 if(b.dataset.channelAuto){d.channelAuto=b.dataset.channelAuto;renderDroneScreen();saveRecovery();return}
 if(b.dataset.charAuto){d.characterAuto=b.dataset.charAuto;renderDroneScreen();saveRecovery();return}
 if(b.dataset.speTime){d.speTime=b.dataset.speTime;renderDroneSmallScreen();saveRecovery();return}
 if(b.dataset.speProb){d.speProb=b.dataset.speProb;renderDroneSmallScreen();saveRecovery();return}
 if(b.dataset.spe){droneSpecialEvent();return}
 if(b.dataset.game){launchDroneGame(b.dataset.game);return}
 if(b.dataset.gameStop){d.gameActive=false;d.gameName=null;d.lastEvent='GAME ENDED • AUTO MIX RETURNED';d.page='controls';d.smallPage='fx';startDroneAutomation();renderDroneScreen();updateDroneReadout();saveRecovery();return}
}
function handleDroneCrtClick(e){handleDroneControlClick(e)}
function syncRackControlsFromState(){if(state.active!=='drone')return;const r=state.modules.drone.rack;$$('.ctl').forEach(x=>{const key=x.dataset.key;x.value=(key==='tone'||key==='volume')?state.master[key]:r[key]});applyLiveParams()}
function droneIntensity(v){return v==='low'?.35:v==='high'?.85:.58}
function applyDroneAutoMixStep(){
 if(state.active!=='drone'||state.modules.drone.status!=='playing'||state.drone.gameActive||!state.drone.autoMix)return;
 const d=state.drone,r=state.modules.drone.rack,cAmt=droneIntensity(d.channelAuto),chAmt=droneIntensity(d.characterAuto),j=(v,span)=>clamp(v+(Math.random()-.5)*span);
 r.age=j(r.age,16*chAmt);r.hiss=j(r.hiss,12*chAmt);r.wf=j(r.wf,10*chAmt);r.tremolo=j(r.tremolo,18*chAmt);r.delay=j(r.delay,16*chAmt);r.reverb=j(r.reverb,14*chAmt);r.width=j(r.width,16*chAmt);
 for(const t of d.tracks){if(t.buffer){t.volume=clamp(t.volume+(Math.random()-.5)*(5+7*cAmt),35,95);t.pan=clamp(t.pan+(Math.random()-.5)*(8+18*cAmt),-80,80);t.filter=clamp(t.filter+(Math.random()-.5)*(5+14*cAmt),10,100)}}
 syncDroneTrackNodes();d.lastEvent='AUTO MIX • CHANNEL / CHARACTER / FX';syncRackControlsFromState();renderDroneSmallScreen();if(d.page==='controls')renderDroneScreen();saveRecovery();
}
function droneGameEvent(force=null){
 if(state.active!=='drone'||state.modules.drone.status!=='playing'||!state.drone.gameActive)return;const colors=['RED','GREEN','BLUE','YELLOW','MAGENTA'],c=force||colors[Math.floor(Math.random()*colors.length)],r=state.modules.drone.rack,map={RED:[0,'tremolo'],GREEN:[1,'delay'],BLUE:[2,'reverb'],YELLOW:[3,'width']};
 if(c==='MAGENTA'){r.delay=clamp(r.delay+22);r.reverb=clamp(r.reverb+22)}else{const [i,fx]=map[c];const t=state.drone.tracks[i];if(t?.buffer)t.volume=clamp(t.volume+12,0,100);r[fx]=clamp(r[fx]+20,0,100)}
 state.drone.lastEvent=`${c} GAME EVENT → ${c==='MAGENTA'?'DELAY + REVERB':`CH${(map[c]?.[0]??0)+1} + ${(map[c]?.[1]||'FX').toUpperCase()}`}`;syncDroneTrackNodes();syncRackControlsFromState();renderDroneSmallScreen();if(state.drone.page==='game'||state.drone.page==='controls')renderDroneScreen();saveRecovery();
}
function droneSpecialEvent(){
 const d=state.drone,r=state.modules.drone.rack;r.delay=clamp(r.delay+18);r.reverb=clamp(r.reverb+22);r.width=clamp(r.width+15);r.wf=clamp(r.wf+8);
 const f=d.flight||{};d.lastEvent=`SpE • ${d.speTime}s / ${d.speProb} • FLIGHT ${f.takeOff??50}/${f.flightTime??50}/${f.landing??50}`;syncRackControlsFromState();renderDroneScreen();renderDroneSmallScreen();saveRecovery();
}
function stopDroneAutomation(){if(droneAutoTimer)clearInterval(droneAutoTimer);if(droneGameTimer)clearInterval(droneGameTimer);droneAutoTimer=null;droneGameTimer=null}
function startDroneAutomation(){
 stopDroneAutomation();if(state.active!=='drone'||state.modules.drone.status!=='playing')return;
 if(state.drone.gameActive){droneGameTimer=setInterval(()=>droneGameEvent(),1500)}else if(state.drone.autoMix){const pct=Math.max(-90,Math.min(90,state.drone.autoMixSpeed||0)),ms=2400/(1+pct/100);droneAutoTimer=setInterval(applyDroneAutoMixStep,ms)}
}
function launchDroneGame(name){state.drone.gameActive=true;state.drone.gameName=name;state.drone.lastEvent='READY • GAME MIX OWNS D84M AUTOMATION';state.drone.page='game';state.drone.smallPage='levels';startDroneAutomation();renderDroneScreen();updateDroneReadout();saveRecovery()}
function cycleDroneTimer(){const vals=['OFF','C15','C30','C60'],i=vals.indexOf(state.drone.timer||'OFF');state.drone.timer=vals[(i+1)%vals.length];updateDroneReadout();saveRecovery()}

async function startRecording(){
 if(state.active!=='field')return;const f=state.modules.field;if(f.status==='armed'){cancelRecordArm();return}if(f.status==='recording'||f.status==='recording-paused'){finishRecording();return}
 const go=()=>chooseRecordingInput();if(f.hasAudio){modal('<h2>REPLACE RECORDING?</h2><p>Recording will replace the current Field Recorder audio.</p><button data-act="yes">RECORD</button><button data-act="cancel">CANCEL</button>',{yes:()=>{disconnect();f.status='stopped';f.position=0;closeModal();updateUI();go()},cancel:closeModal})}else go()}
async function chooseRecordingInput(){
 await ensureCtx();
 if(!navigator.mediaDevices?.getUserMedia||!navigator.mediaDevices?.enumerateDevices){
  return modal('<h2>AUDIO INPUT UNAVAILABLE</h2><p>This browser does not provide audio-input capture to the Sound Factory.</p><button data-act="cancel">CLOSE</button>',{cancel:closeModal});
 }
 // RC8: establish one browser-approved capture stream first and KEEP it open.
 // This avoids probing/stopping a device and then immediately trying to reopen it.
 try{
  if(!captureBootstrap || !captureBootstrap.active){
   captureBootstrap=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}});
  }
  captureDevices=(await navigator.mediaDevices.enumerateDevices()).filter(d=>d.kind==='audioinput');
 }catch(err){return showInputError(err,'bootstrap')}
 if(!captureDevices.length)return modal('<h2>NO AUDIO INPUTS FOUND</h2><p>No recording inputs are currently available to the browser.</p><button data-act="cancel">CLOSE</button>',{cancel:closeModal});
 const named=captureDevices.filter(d=>d.label), activeTrack=captureBootstrap.getAudioTracks()[0];
 const activeLabel=activeTrack?.label||'', activeSettings=activeTrack?.getSettings?.()||{};
 const pair12=named.find(d=>/IN\s*1-2/i.test(d.label));
 const pair34=named.find(d=>/IN\s*3-4/i.test(d.label));
 const fallback=named.find(d=>/BEHRINGER|UMC\s*404/i.test(d.label))||captureDevices[0];
 const p12=pair12||fallback,p34=pair34||fallback;
 const opts=[['IN 1',p12,[0]],['IN 2',p12,[1]],['IN 3',p34,[0]],['IN 4',p34,[1]],['IN 1+2',p12,[0,1]],['IN 3+4',p34,[0,1]]];
 const acts={cancel:()=>{closeModal()}};
 opts.forEach((o,i)=>acts['in'+i]=()=>{closeModal();armRecording(o[1],o[0],o[2],activeLabel,activeSettings)});
 modal(`<h2>RECORDING INPUT</h2><p>Choose the input for this recording:</p>${opts.map((o,i)=>`<button data-act="in${i}">${o[0]}</button>`).join('')}<button data-act="cancel">CANCEL</button>`,acts)
}
function showInputError(err,stage='open',diag={}){
 const name=err?.name||'UnknownError', message=err?.message||'No browser message';
 let title='AUDIO INPUT ERROR',msg=`The browser could not open the selected audio input.`;
 if(name==='NotAllowedError'||name==='SecurityError'){title='AUDIO ACCESS REJECTED';msg='Edge rejected this capture request. This can be a device-specific rejection even when site microphone permission is enabled.'}
 else if(name==='NotReadableError'||name==='AbortError'){title='AUDIO INPUT UNAVAILABLE';msg='Windows or another application would not release the selected audio-interface endpoint.'}
 else if(name==='NotFoundError'||name==='DevicesNotFoundError'){title='SELECTED INPUT UNAVAILABLE';msg='The requested audio endpoint is not currently available to Edge.'}
 else if(name==='OverconstrainedError'||name==='ConstraintNotSatisfiedError'){title='INPUT CONFIGURATION UNSUPPORTED';msg='Edge rejected the requested input configuration.'}
 const rows=[`Stage: ${stage}`,`Browser error: ${name}`,`Message: ${message}`,diag.requested&&`Requested: ${diag.requested}`,diag.active&&`Active: ${diag.active}`,diag.channels!=null&&`Reported channels: ${diag.channels}`].filter(Boolean).map(x=>`<div>${x}</div>`).join('');
 return modal(`<h2>${title}</h2><p>${msg}</p><div class="diag"><strong>RC8 DIAGNOSTICS</strong>${rows}</div><button data-act="cancel">CLOSE</button>`,{cancel:closeModal});
}
async function streamForDevice(device,activeLabel,activeSettings){
 // Reuse the already-open browser-approved stream whenever it is the requested endpoint.
 const activeTrack=captureBootstrap?.getAudioTracks?.()[0];
 const activeId=activeTrack?.getSettings?.().deviceId;
 if(captureBootstrap?.active && (device.deviceId===activeId || device.label===activeLabel)){
  const cloneTrack=activeTrack.clone();
  return new MediaStream([cloneTrack]);
 }
 // Only a genuinely different native endpoint needs a second browser request.
 return await navigator.mediaDevices.getUserMedia({audio:{deviceId:{exact:device.deviceId},echoCancellation:false,noiseSuppression:false,autoGainControl:false}});
}
async function armRecording(device,label,channels,activeLabel='',activeSettings={}){
 await ensureCtx();
 try{micStream=await streamForDevice(device,activeLabel,activeSettings)}catch(err){return showInputError(err,'open',{requested:device?.label||label,active:activeLabel,channels:activeSettings?.channelCount})}
 const track=micStream.getAudioTracks()[0], settings=track?.getSettings?.()||{};
 const source=ctx.createMediaStreamSource(micStream),split=ctx.createChannelSplitter(2),merge=ctx.createChannelMerger(channels.length),gain=ctx.createGain();gain.gain.value=state.field.recLevel/75;
 channels.forEach((ch,i)=>{try{split.connect(merge,ch,i)}catch{}});source.connect(split);
 // RC18 stable capture: analyser is before every Sound Factory gain/character stage.
 const rawAnalyser=ctx.createAnalyser();rawAnalyser.fftSize=256;merge.connect(rawAnalyser);
 merge.connect(gain);let cur=gain;
 // RC32: capture remains RAW. Mic and Speaker Character are post-recording playback processing only.
 recordGraph=[source,split,merge,rawAnalyser,gain];
 const analyser=ctx.createAnalyser();analyser.fftSize=256;cur.connect(analyser);recordGraph.push(analyser);armedInput={label,channels,sourceNode:cur,analyser,rawAnalyser,deviceLabel:track?.label||device?.label||'',settings};const f=state.modules.field;f.status='armed';f.name=`ARMED — ${label}`;f.position=0;startMeter();updateUI();
}
function startMeter(){cancelAnimationFrame(meterRaf);const a=armedInput?.analyser;if(!a)return;const d=new Float32Array(a.fftSize);const run=()=>{if(!armedInput)return;a.getFloatTimeDomainData(d);let peak=0;for(const v of d)peak=Math.max(peak,Math.abs(v));$('#peakLed')?.classList.toggle('lit',peak>.85);$('#clipLed')?.classList.toggle('lit',peak>=.995);meterRaf=requestAnimationFrame(run)};run()}
let recorderWorkletReady=false;
async function ensureRecorderWorklet(){
 if(recorderWorkletReady)return;
 const code=`class SFRecorderProcessor extends AudioWorkletProcessor{process(inputs){const input=inputs[0];if(input&&input.length){const channels=input.map(ch=>new Float32Array(ch));this.port.postMessage(channels,channels.map(x=>x.buffer));}return true}}registerProcessor('sf-recorder',SFRecorderProcessor);`;
 const url=URL.createObjectURL(new Blob([code],{type:'application/javascript'}));
 try{await ctx.audioWorklet.addModule(url);recorderWorkletReady=true}finally{URL.revokeObjectURL(url)}
}
async function beginArmedRecording(){if(!armedInput)return;const f=state.modules.field;recordFrames=[];const channels=armedInput.channels.length;
 try{await ensureRecorderWorklet()}catch(err){return showInputError(err,'AudioWorklet recorder',{requested:armedInput.label,channels})}
 recordProcessor=new AudioWorkletNode(ctx,'sf-recorder',{numberOfInputs:1,numberOfOutputs:1,outputChannelCount:[channels],channelCount:channels,channelCountMode:'explicit'});
 armedInput.sourceNode.connect(recordProcessor);const silent=ctx.createGain();silent.gain.value=0;recordProcessor.connect(silent);silent.connect(ctx.destination);recordGraph.push(recordProcessor,silent);
 recordProcessor.port.onmessage=e=>{if(state.modules.field.status!=='recording')return;const incoming=e.data||[];if(!incoming.length)return;const frame=[];let peak=0;for(let ch=0;ch<channels;ch++){const src=incoming[Math.min(ch,incoming.length-1)],data=src instanceof Float32Array?src:new Float32Array(src);for(const v of data)peak=Math.max(peak,Math.abs(v));frame.push(data)}$('#peakLed')?.classList.toggle('lit',peak>.85);$('#clipLed')?.classList.toggle('lit',peak>=.999);recordFrames.push(frame)};
 f.status='recording';f.hasAudio=false;f.duration=0;f.position=0;f.name=`RECORDING — ${armedInput.label}`;updateUI()}
function pauseRecording(){if(state.modules.field.status==='recording'){state.modules.field.status='recording-paused';updateUI()}}
function resumeRecording(){if(state.modules.field.status==='recording-paused'){state.modules.field.status='recording';updateUI()}}
function cancelRecordArm(){cleanupRecording();const f=state.modules.field;f.status='stopped';f.position=0;updateUI()}
function cleanupRecording(){cancelAnimationFrame(meterRaf);meterRaf=null;if(recordProcessor){try{recordProcessor.disconnect()}catch{}recordProcessor=null}recordGraph.forEach(n=>{try{n.disconnect()}catch{}});recordGraph=[];micStream?.getTracks().forEach(t=>t.stop());micStream=null;armedInput=null;$('#peakLed')?.classList.remove('lit');$('#clipLed')?.classList.remove('lit')}
function finishRecording(){const f=state.modules.field,frames=recordFrames,channels=armedInput?.channels.length||1,label=armedInput?.label||'INPUT';if(!frames.length){cleanupRecording();f.status='stopped';updateUI();return}const len=frames.reduce((n,x)=>n+x[0].length,0),b=ctx.createBuffer(channels,len,ctx.sampleRate);for(let ch=0;ch<channels;ch++){const out=b.getChannelData(ch);let off=0;for(const fr of frames){out.set(fr[ch],off);off+=fr[ch].length}}cleanupRecording();recordFrames=[];assignAudio('field',b,0,b.duration,`NEW RECORDING — ${label}`,false)}
function openEditor(){
 const m=state.modules.field;if(state.active!=='field'||!m.hasAudio||!m.buffer)return alert('Load or record audio before editing.');
 if(m.status==='playing')pause();
 const total=m.buffer.duration;let st=m.start||0,en=Math.min(total,st+(m.duration||total)),fi=Math.min(m.fadeIn||0,en-st),fo=Math.min(m.fadeOut||0,en-st);
 modal(`<h2>EDIT RECORDING</h2><p>Drag the orange START/END points and blue FADE handles. Editing is non-destructive.</p><div class="wave editWave" id="editWave"><canvas id="editCanvas" width="900" height="180"></canvas><div class="editOverlay"><div class="editShade" id="shadeL"></div><div class="editShade" id="shadeR"></div><div class="editHandle" id="hStart" data-label="START"></div><div class="editHandle fade" id="hFadeIn" data-label="FADE IN"></div><div class="editHandle fade right" id="hFadeOut" data-label="FADE OUT"></div><div class="editHandle right" id="hEnd" data-label="END"></div></div></div><div class="editInfo"><span id="editStart"></span><span id="editFades"></span><span id="editEnd"></span></div><div class="editLegend"><b>ORANGE</b> = trim &nbsp; <i>BLUE</i> = fades</div><button data-act="preview">PLAY PREVIEW</button><button data-act="apply">APPLY</button><button data-act="cancel">CANCEL</button>`,{preview:()=>previewEdit(),apply:()=>{m.start=st;m.duration=en-st;m.fadeIn=fi;m.fadeOut=fo;m.position=0;m.status='stopped';ModuleWorkspaces.markDirty(state.workspaces,'field');closeModal();updateUI()},cancel:()=>{disconnect();m.status='stopped';closeModal();updateUI()}});
 drawWave($('#editCanvas'),m.buffer,0,total);
 const wave=$('#editWave'),pct=v=>v/total*100,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 function render(){fi=Math.min(fi,en-st);fo=Math.min(fo,en-st);$('#hStart').style.left=pct(st)+'%';$('#hEnd').style.left=pct(en)+'%';$('#hFadeIn').style.left=pct(st+fi)+'%';$('#hFadeOut').style.left=pct(en-fo)+'%';$('#shadeL').style.left='0';$('#shadeL').style.width=pct(st)+'%';$('#shadeR').style.left=pct(en)+'%';$('#shadeR').style.right='0';$('#editStart').textContent='START '+fmt(st);$('#editEnd').textContent='END '+fmt(en);$('#editFades').textContent='FADE IN '+fi.toFixed(1)+'s  •  FADE OUT '+fo.toFixed(1)+'s'}
 function drag(el,kind){el.onpointerdown=e=>{e.preventDefault();el.setPointerCapture(e.pointerId);const move=ev=>{const r=wave.getBoundingClientRect(),v=clamp((ev.clientX-r.left)/r.width*total,0,total);if(kind==='st'){st=clamp(v,0,en-.05);fi=Math.min(fi,en-st);fo=Math.min(fo,en-st)}if(kind==='en'){en=clamp(v,st+.05,total);fi=Math.min(fi,en-st);fo=Math.min(fo,en-st)}if(kind==='fi')fi=clamp(v-st,0,en-st-fo);if(kind==='fo')fo=clamp(en-v,0,en-st-fi);render()};const up=()=>{el.onpointermove=null;el.onpointerup=null};el.onpointermove=move;el.onpointerup=up}}
 drag($('#hStart'),'st');drag($('#hEnd'),'en');drag($('#hFadeIn'),'fi');drag($('#hFadeOut'),'fo');render();
 async function previewEdit(){await ensureCtx();disconnect();src=ctx.createBufferSource();src.buffer=m.buffer;const g=ctx.createGain();src.connect(g);g.connect(buildGraph());connectD84MWowFlutter(src);const dur=en-st,rate=frsRate(),now=ctx.currentTime;g.gain.setValueAtTime(fi?0:1,now);if(fi)g.gain.linearRampToValueAtTime(1,now+fi/rate);if(fo){g.gain.setValueAtTime(1,now+Math.max(0,dur-fo)/rate);g.gain.linearRampToValueAtTime(0,now+dur/rate)}src.playbackRate.value=rate;src.start(0,st,dur)}
}
function openLoopEditor(track=0){
 const m=state.modules.loop;if(state.active!=='loop'||!m.hasAudio||!m.buffer)return alert('Record or send audio to Loopbox before editing.');
 if(m.status==='playing')pause();
 const total=m.buffer.duration;let st=m.start||0,en=Math.min(total,st+(m.duration||total));let previewSrc=null;
 const stopPreview=()=>{if(previewSrc){try{previewSrc.stop()}catch{}try{previewSrc.disconnect()}catch{}previewSrc=null}};
 modal(`<h2>EDIT TRACK ${track+1}</h2><p>Drag START and END to set the physical tape loop. This shared 1–60 second loop length applies to both tracks.</p><div class="wave editWave" id="loopEditWave"><canvas id="loopEditCanvas" width="900" height="180"></canvas><div class="editOverlay"><div class="editShade" id="loopShadeL"></div><div class="editShade" id="loopShadeR"></div><div class="editHandle" id="loopHStart" data-label="START"></div><div class="editHandle right" id="loopHEnd" data-label="END"></div></div></div><div class="editInfo"><span id="loopEditStart"></span><span id="loopEditDur"></span><span id="loopEditEnd"></span></div><button data-act="preview">PLAY PREVIEW</button><button data-act="apply">APPLY</button><button data-act="cancel">CANCEL</button>`,{preview:async()=>{await ensureCtx();stopPreview();previewSrc=ctx.createBufferSource();const pb=ctx.createBuffer(1,m.buffer.length,m.buffer.sampleRate);pb.getChannelData(0).set(m.buffer.getChannelData(Math.min(track,m.buffer.numberOfChannels-1)));previewSrc.buffer=pb;previewSrc.playbackRate.value=frsRate();previewSrc.connect(buildGraph());connectD84MWowFlutter(previewSrc);previewSrc.start(0,st,en-st);previewSrc.onended=()=>{previewSrc=null}},apply:()=>{stopPreview();const dur=en-st;const nb=ctx.createBuffer(m.buffer.numberOfChannels,Math.max(1,Math.round(dur*ctx.sampleRate)),ctx.sampleRate);for(let c=0;c<nb.numberOfChannels;c++){const src=m.buffer.getChannelData(c);const dst=nb.getChannelData(c);const i0=Math.round(st*ctx.sampleRate);dst.set(src.subarray(i0,i0+dst.length));}m.buffer=nb;m.start=0;m.duration=nb.duration;m.position=0;m.status='stopped';state.loop.length=m.duration;ModuleWorkspaces.markDirty(state.workspaces,'loop');closeModal();updateUI()},cancel:()=>{stopPreview();m.status='stopped';closeModal();updateUI()}});
 drawWave($('#loopEditCanvas'),m.buffer,0,total,track);const wave=$('#loopEditWave'),pct=v=>v/total*100,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 function render(){if(en-st<1)en=Math.min(total,st+1);if(en-st>60)en=st+60;$('#loopHStart').style.left=pct(st)+'%';$('#loopHEnd').style.left=pct(en)+'%';$('#loopShadeL').style.left='0';$('#loopShadeL').style.width=pct(st)+'%';$('#loopShadeR').style.left=pct(en)+'%';$('#loopShadeR').style.right='0';$('#loopEditStart').textContent='START '+fmt(st);$('#loopEditEnd').textContent='END '+fmt(en);$('#loopEditDur').textContent='LOOP '+(en-st).toFixed(1)+'s'}
 function drag(el,kind){el.onpointerdown=e=>{e.preventDefault();el.setPointerCapture(e.pointerId);const move=ev=>{stopPreview();const r=wave.getBoundingClientRect(),v=clamp((ev.clientX-r.left)/r.width*total,0,total);if(kind==='st')st=clamp(v,Math.max(0,en-60),en-1);else en=clamp(v,st+1,Math.min(total,st+60));render()};const up=()=>{el.onpointermove=null;el.onpointerup=null};el.onpointermove=move;el.onpointerup=up}}
 drag($('#loopHStart'),'st');drag($('#loopHEnd'),'en');render();
}
function exportDialog(){const m=state.modules[state.active];if(!m.hasAudio)return alert('There is no audio to export.');modal('<h2>EXPORT</h2><p>External export mode:</p><button data-act="rt">REAL TIME</button><button data-act="fast">FAST / SILENT</button><button data-act="cancel">CANCEL</button>',{rt:()=>exportTest('REAL TIME'),fast:()=>exportTest('FAST / SILENT'),cancel:closeModal})}
async function exportTest(mode){const m=state.modules[state.active];try{const moduleOutput=state.active==='loop'?loopTransportBuffer(m.buffer):state.active==='drone'?mixDroneTracksBuffer():m.buffer;await printGlobalMaster(moduleOutput,(state.active==='loop'||state.active==='drone')?0:m.start,m.duration);$('#dialog').innerHTML=`<h2>${mode}</h2><p>RC107 export render path includes the GLOBAL MASTER TONE / VOLUME. Final WAV / FLAC / MP3 file encoding remains for the render stage.</p><button data-act="cancel">CLOSE</button>`}catch(err){console.error(err);$('#dialog').innerHTML='<h2>EXPORT ERROR</h2><p>The processed export buffer could not be prepared.</p><button data-act="cancel">CLOSE</button>'}$('#dialog').onclick=e=>{if(e.target.dataset.act==='cancel')closeModal()}}
function restoreOscPerformanceLanes(saved){
 const lanes=OscPerformance.createLanes();
 for(const name of OscPerformance.LANE_ORDER){const source=saved?.[name];if(!source)continue;lanes[name].saved=source.saved&&Array.isArray(source.saved.events)?OscPerformance.clone(source.saved):null;lanes[name].undo=source.undo&&Array.isArray(source.undo.events)?OscPerformance.clone(source.undo):null;lanes[name].canUndo=!!source.canUndo;}
 return lanes
}
function serializableOscState(){const lanes={};for(const name of OscPerformance.LANE_ORDER){const lane=state.osc.performanceLanes[name];lanes[name]={recording:false,saved:OscPerformance.clone(lane.saved),draft:null,undo:OscPerformance.clone(lane.undo),canUndo:!!lane.canUndo}}return {...state.osc,performanceLanes:lanes}}
function packedWorkingVersion(version){return version?{...version,content:SessionStore.packAudio(version.content),provenance:{...version.provenance}}:null}
function buildSession(){const modules={};for(const [name,m] of Object.entries(state.modules)){const {buffer,scrubLayer,...rest}=m;modules[name]={...rest,buffer:SessionStore.packAudio(buffer),scrubLayer:SessionStore.packAudio(scrubLayer)}}return {version:1,active:state.active,frs:state.frs,master:{...state.master},field:{...state.field},loop:{...state.loop},osc:serializableOscState(),drone:{...state.drone,tracks:state.drone.tracks.map(t=>({...t,buffer:SessionStore.packAudio(t.buffer)}))},preferences:{...state.preferences},cutting:JSON.parse(JSON.stringify(state.cutting)),modules,workspaces:JSON.parse(JSON.stringify(state.workspaces)),workingLoop:{originalSource:state.workingLoop.originalSource?{...state.workingLoop.originalSource}:null,originalContent:SessionStore.packAudio(state.workingLoop.originalContent),current:packedWorkingVersion(state.workingLoop.current),previous:packedWorkingVersion(state.workingLoop.previous),revision:state.workingLoop.revision||0}}}
async function saveSession(){try{await SessionStore.save(buildSession());modal('<h2>SESSION SAVED</h2><p>Factory state and audio were saved locally.</p><button data-act="ok">OK</button>',{ok:closeModal})}catch(err){console.error(err);modal('<h2>SAVE FAILED</h2><p>The existing session was not replaced.</p><button data-act="ok">OK</button>',{ok:closeModal})}}
function unpackWorkingVersion(version){return version?{...version,content:SessionStore.unpackAudio(version.content,ctx),provenance:{...version.provenance}}:null}
async function continueSession(){try{await ensureCtx();const saved=await SessionStore.load();if(!saved)return modal('<h2>NO SAVED SESSION</h2><p>There is no local Sound Factory session to continue.</p><button data-act="ok">OK</button>',{ok:closeModal});disconnect();state.active=saved.active||'field';state.frs=saved.frs||'focus';Object.assign(state.master,saved.master||{});Object.assign(state.field,saved.field||{});Object.assign(state.loop,saved.loop||{});Object.assign(state.osc,saved.osc||{});state.osc.performanceLanes=restoreOscPerformanceLanes(saved.osc?.performanceLanes);Object.assign(state.preferences,saved.preferences||{});if(saved.cutting)state.cutting=saved.cutting;for(const [name,m] of Object.entries(state.modules)){const stored=saved.modules?.[name]||{};Object.assign(m,stored,{buffer:SessionStore.unpackAudio(stored.buffer,ctx),scrubLayer:SessionStore.unpackAudio(stored.scrubLayer,ctx)});m.hasAudio=!!m.buffer;if(m.status!=='stopped')m.status='stopped'}if(saved.drone){const tracks=saved.drone.tracks||[];Object.assign(state.drone,{...saved.drone,tracks:state.drone.tracks});state.drone.tracks.forEach((track,i)=>{const stored=tracks[i]||{};Object.assign(track,stored,{buffer:SessionStore.unpackAudio(stored.buffer,ctx)})});updateDroneAggregate()}if(saved.workspaces){state.workspaces=saved.workspaces;state.workspaces.active=state.active;for(const [name,w] of Object.entries(state.workspaces.modules))w.suspended=name!==state.active}const wl=saved.workingLoop||{};state.workingLoop={originalSource:wl.originalSource||null,originalContent:SessionStore.unpackAudio(wl.originalContent,ctx),current:unpackWorkingVersion(wl.current),previous:unpackWorkingVersion(wl.previous),revision:wl.revision||0};closeModal();updateUI()}catch(err){console.error(err);modal('<h2>CONTINUE FAILED</h2><p>The saved session could not be restored. Current state was retained where possible.</p><button data-act="ok">OK</button>',{ok:closeModal})}}
function openSessionDialog(){modal('<h2>SESSION</h2><button data-act="save">SAVE SESSION</button><button data-act="continue">CONTINUE LAST SESSION</button><button data-act="cancel">CANCEL</button>',{save:saveSession,continue:continueSession,cancel:closeModal})}
function saveRecovery(){try{const droneClean={...state.drone,tracks:state.drone.tracks.map(({buffer,...t})=>t)};const clean={active:state.active,frs:state.frs,master:state.master,field:state.field,loop:{...state.loop,recordFromPlaying:false},osc:serializableOscState(),drone:droneClean,modules:{}};for(const k in state.modules){const {buffer,scrubLayer,...rest}=state.modules[k];clean.modules[k]=rest}localStorage.setItem(RECOVERY_KEY,JSON.stringify(clean))}catch{}}
function restore(){try{const s=JSON.parse(localStorage.getItem(RECOVERY_KEY)||'null');if(!s)return;state.active=s.active||'field';state.frs=s.frs||'focus';Object.assign(state.master,s.master||{});Object.assign(state.field,s.field||{});Object.assign(state.loop,s.loop||{});Object.assign(state.osc,s.osc||{});state.osc.performanceLanes=restoreOscPerformanceLanes(state.osc.performanceLanes);if(!['goom','proheim','m2s0','mikro'].includes(state.osc.filterModel))state.osc.filterModel='goom';state.osc.blend=Number.isFinite(+state.osc.blend)?Math.max(0,Math.min(100,+state.osc.blend)):45;state.osc.filterBlend=Number.isFinite(+state.osc.filterBlend)?Math.max(0,Math.min(100,+state.osc.filterBlend)):100;state.osc.poly3=!!state.osc.poly3;if(!['tape','harmonic'].includes(state.osc.pitchMode))state.osc.pitchMode='harmonic';state.osc.chordNotes=Array.isArray(state.osc.chordNotes)?state.osc.chordNotes.slice(0,3):[];if(s.drone){const savedTracks=s.drone.tracks||[];Object.assign(state.drone,{...s.drone,tracks:state.drone.tracks});state.drone.tracks.forEach((t,i)=>Object.assign(t,savedTracks[i]||{}, {buffer:null,name:'EMPTY'}));state.drone.gameActive=false;state.drone.gameName=null;if(!['controls','game','guides'].includes(state.drone.page))state.drone.page='controls';state.drone.smallPage='fx';if(state.drone.channelAuto===true||state.drone.channelAuto===false)state.drone.channelAuto='med';state.drone.characterAuto=['low','med','high'].includes(state.drone.characterAuto)?state.drone.characterAuto:'med';state.drone.autoMixSpeed=Number(state.drone.autoMixSpeed)||0;state.drone.flight=Object.assign({takeOff:50,flightTime:50,landing:50},state.drone.flight||{});state.drone.tracks.forEach(t=>{if(t.frequency==='x4')t.frequency='1';if(!['loop','1','rnd'].includes(t.frequency))t.frequency='loop';t.xfade=[1,2,3].includes(+t.xfade)?+t.xfade:1});}for(const k in state.modules)Object.assign(state.modules[k],s.modules?.[k]||{});/* Transport engines and AudioBufferSourceNodes are never persistent. Do not restore a stale PLAYING/RECORDING/ARMED state with no live source, because PLAY is intentionally idempotent and would otherwise appear dead after reload. */for(const k in state.modules){const m=state.modules[k];if(['playing','recording','recording-paused','armed','loop-recording','loop-recording-paused','loop-armed'].includes(m.status))m.status='stopped'}const lm=state.modules.loop;lm.scrubLayer=null;/* Audio bytes are deliberately not stored in localStorage. Never restore a Loopbox tape length without its tape audio: a fresh/cleared tape is genuinely 00:00 / 00:00. */state.loop.reverse=false;if(!lm.buffer){lm.hasAudio=false;lm.duration=0;lm.start=0;lm.position=0;lm.status='stopped';lm.name='NO AUDIO';state.loop.length=0;state.loop.recordFromPlaying=false}const dm=state.modules.drone;dm.hasAudio=false;dm.buffer=null;dm.duration=0;dm.start=0;dm.position=0;dm.status='stopped';dm.name='NO AUDIO'}catch{}}

// Sound Factory slider convention: double-click returns controls to logical zero/neutral.
function resetSliderOnDoubleClick(e){
 const x=e.target.closest?.('input[type="range"]'); if(!x||typeof x.ondblclick==='function')return;
 const key=x.dataset?.key||x.id||'';
 x.value=(key==='tone'||key==='volume')?50:(key==='fxSpeed'?0:Math.max(0,Number(x.min)||0));
 x.dispatchEvent(new Event('input',{bubbles:true}));
}
document.addEventListener('dblclick',resetSliderOnDoubleClick);
const modulePanelIds={field:'fieldPanel',loop:'loopPanel',osc:'oscPanel',drone:'dronePanel',cutting:'cuttingPanel'};
const nonEditingModuleButtons=new Set(['play','pause','stop','rtz','rew','ff','rec','editBtn','loopPlay','loopPause','loopStop','loopRew','loopFf','loopRec','loopEdit1','loopEdit2','setLoop','clearLoop','undoLoop','oscPlay','oscPause','oscStop','oscRew','oscFf','dronePlay','dronePause','droneStop','droneRtz','droneControlsBtn','droneGameBtn','droneGuideBtn','droneLevelsBtn','droneScopeBtn','droneCommitLoop','droneCommitMix']);
function markActiveModuleEdit(e){const panel=e.target.closest?.(`#${modulePanelIds[state.active]}`);if(!panel)return;const button=e.target.closest?.('button');if(button&&(nonEditingModuleButtons.has(button.id)||button.matches('.pPlay,.pPause,.pStop')))return;ModuleWorkspaces.markDirty(state.workspaces,state.active)}
for(const panelId of Object.values(modulePanelIds)){const panel=$('#'+panelId);panel?.addEventListener('input',markActiveModuleEdit);panel?.addEventListener('click',markActiveModuleEdit)}
let cutDragIndex=null;$('#cuttingTimeline').onclick=e=>{const segment=e.target.closest('[data-cut-id]');if(segment){CuttingRoom.select(state.cutting,segment.dataset.cutId);renderCuttingRoom()}};$('#cuttingTimeline').ondragstart=e=>{const segment=e.target.closest('[data-cut-index]');if(segment)cutDragIndex=+segment.dataset.cutIndex};$('#cuttingTimeline').ondragover=e=>e.preventDefault();$('#cuttingTimeline').ondrop=e=>{e.preventDefault();const segment=e.target.closest('[data-cut-index]');if(segment&&CuttingRoom.move(state.cutting,cutDragIndex,+segment.dataset.cutIndex)){ModuleWorkspaces.markDirty(state.workspaces,'cutting');renderCuttingRoom()}};
$('#cutUseLoop').onclick=useWorkingLoopInCuttingRoom;$('#cutSplit').onclick=()=>{const s=selectedCut();if(s&&CuttingRoom.split(state.cutting,s.start+s.duration/2)){ModuleWorkspaces.markDirty(state.workspaces,'cutting');renderCuttingRoom()}};$('#cutReverse').onclick=()=>{const s=selectedCut();if(s)editSelectedCut({reverse:!s.reverse})};$('#cutFlange').onclick=()=>{const s=selectedCut();if(s)editSelectedCut({flange:!s.flange})};$('#cutPhase').onclick=()=>{const s=selectedCut();if(s)editSelectedCut({phase:!s.phase})};$('#cutDelete').onclick=()=>{if(CuttingRoom.remove(state.cutting)){ModuleWorkspaces.markDirty(state.workspaces,'cutting');renderCuttingRoom()}};$('#cutScramble').onclick=()=>{if(CuttingRoom.scramble(state.cutting)){ModuleWorkspaces.markDirty(state.workspaces,'cutting');renderCuttingRoom()}};$('#cutUndo').onclick=()=>{if(CuttingRoom.undo(state.cutting)){ModuleWorkspaces.markDirty(state.workspaces,'cutting');renderCuttingRoom()}};$('#cutFadeIn').oninput=e=>editSelectedCut({fadeIn:+e.target.value});$('#cutFadeOut').oninput=e=>editSelectedCut({fadeOut:+e.target.value});$('#cutStretch').oninput=e=>editSelectedCut({stretch:+e.target.value});$('#cutPreservePitch').onclick=()=>{const s=selectedCut();if(s)editSelectedCut({preservePitch:!s.preservePitch})};$('#cutGlue').onclick=()=>{const rendered=renderCuttingBuffer();if(!rendered||!CuttingRoom.glue(state.cutting))return;const m=state.modules.cutting;m.buffer=rendered;m.duration=rendered.duration;m.position=0;m.status='stopped';ModuleWorkspaces.markDirty(state.workspaces,'cutting');renderCuttingRoom()};

buildOscKeyboard();wireOscScopeGesture();$('#oscPlay').onclick=play;$('#oscPause').onclick=pause;$('#oscStop').onclick=()=>{for(const laneName of OscPerformance.LANE_ORDER)if(state.osc.performanceLanes[laneName].recording)oscRecordToggle(laneName);stop()};$('#oscRew').onclick=()=>oscSeek(-5);$('#oscFf').onclick=()=>oscSeek(5);for(const laneName of OscPerformance.LANE_ORDER){const prefix=laneName[0].toUpperCase()+laneName.slice(1);$(`#osc${prefix}Rec`).onclick=()=>oscRecordToggle(laneName);$(`#osc${prefix}Undo`).onclick=()=>oscUndo(laneName);$(`#osc${prefix}Clear`).onclick=()=>oscClearPerformance(laneName)};$('#oscLoopOn').onclick=()=>{state.osc.loopOn=!state.osc.loopOn;refreshOscControls();saveRecovery()};$('#oscOnePass').onclick=()=>{state.osc.mode='onepass';refreshOscControls();saveRecovery()};$('#oscContinuous').onclick=()=>{state.osc.mode='continuous';refreshOscControls();saveRecovery()};$$('.oscFxOn').forEach(b=>b.onclick=()=>{const k=b.dataset.oscfx;state.osc.fxOn[k]=!state.osc.fxOn[k];refreshOscControls();saveRecovery()});$$('.oscDepth').forEach(x=>x.oninput=()=>{state.osc.depth[x.dataset.oscfx]=+x.value;saveRecovery()});$('#oscWaveAttack').oninput=e=>{state.osc.waveAttack=+e.target.value;saveRecovery()};$('#oscWaveTime').oninput=e=>{state.osc.waveTime=+e.target.value;if($('#oscWaveTimeRead'))$('#oscWaveTimeRead').textContent=state.osc.waveTime<=0?'AUTO':`${oscWaveTimeSeconds().toFixed(1)} s`;oscPerfReplayPhase=null;saveRecovery()};$('#oscWaveRelease').oninput=e=>{state.osc.waveRelease=+e.target.value;saveRecovery()};$('#oscWaveSensitivity').oninput=e=>{state.osc.waveSensitivity=+e.target.value;if($('#oscWaveSensitivityRead'))$('#oscWaveSensitivityRead').textContent=`${Math.round(state.osc.waveSensitivity)}%`;saveRecovery()};$('#oscWaveBlend').oninput=e=>{state.osc.waveBlend=+e.target.value;if($('#oscWaveBlendRead'))$('#oscWaveBlendRead').textContent=`${Math.round(state.osc.waveBlend)}%`;saveRecovery()};$('#oscWaveSize').oninput=e=>{state.osc.waveSize=+e.target.value;if($('#oscWaveSizeRead'))$('#oscWaveSizeRead').textContent=`${Math.round(state.osc.waveSize)}%`;drawOscScope();saveRecovery()};$('#oscWaveGranularity').oninput=e=>{state.osc.waveGranularity=+e.target.value;if($('#oscWaveGranularityRead'))$('#oscWaveGranularityRead').textContent=`${Math.round(state.osc.waveGranularity)}%`;drawOscScope();saveRecovery()};$('#oscPitchAttack').oninput=e=>{state.osc.pitchAttack=+e.target.value;saveRecovery()};$('#oscPitchRelease').oninput=e=>{state.osc.pitchRelease=+e.target.value;saveRecovery()};$('#oscFilterOn').onclick=()=>{state.osc.filterOn=state.osc.filterOn===false;oscUpdateLocalFilter();oscCaptureFilterState();refreshOscControls();saveRecovery()};$$('.oscFilterModel').forEach(b=>b.onclick=()=>{state.osc.filterModel=b.dataset.filterModel;oscUpdateLocalFilter();oscCaptureFilterState();refreshOscControls();saveRecovery()});$('#oscFilter').oninput=e=>{state.osc.filter=+e.target.value;if(state.osc.link)state.osc.resonance=state.osc.invert?100-state.osc.filter:state.osc.filter;$('#oscResonance').value=state.osc.resonance;oscUpdateLocalFilter();oscCaptureFilterState();saveRecovery()};$('#oscResonance').oninput=e=>{state.osc.resonance=+e.target.value;oscUpdateLocalFilter();oscCaptureFilterState();saveRecovery()};$('#oscFilterBlend').oninput=e=>{state.osc.filterBlend=+e.target.value;oscUpdateLocalFilter();oscCaptureFilterState();refreshOscControls();saveRecovery()};$('#oscLink').onclick=()=>{state.osc.link=!state.osc.link;refreshOscControls();saveRecovery()};$('#oscInvert').onclick=()=>{state.osc.invert=!state.osc.invert;$('#oscInvert').classList.toggle('active',state.osc.invert);saveRecovery()};$('#oscHold').onclick=()=>{state.osc.hold=!state.osc.hold;if(!state.osc.hold){oscManualLatch=false;if(state.osc.activeNote)oscReleasePitch();}refreshOscControls();saveRecovery()};$('#oscSlide').onclick=()=>{state.osc.slide=!state.osc.slide;refreshOscControls();saveRecovery()};$('#oscPoly3').onclick=()=>{state.osc.poly3=!state.osc.poly3;if(!state.osc.poly3){oscManualLatch=false;state.osc.chordNotes=[];oscReleasePitch()}else{state.osc.activeNote=null;state.osc.chordNotes=[];oscStopVoices();oscUpdateBlend();refreshOscControls();saveRecovery()}};$$('.oscPitchMode').forEach(b=>b.onclick=()=>{state.osc.pitchMode=b.dataset.pitchMode==='tape'?'tape':'harmonic';oscSpawnVoices();refreshOscControls();saveRecovery()});$('#oscBlend').oninput=e=>{state.osc.blend=+e.target.value;oscUpdateBlend();refreshOscControls();saveRecovery()};$('#oscOctDown').onclick=()=>{state.osc.octave=Math.max(-1,state.osc.octave-1);if(state.osc.poly3)oscSpawnVoices();else if(state.osc.activeNote)oscKeyPress(state.osc.activeNote,$(`.oscKey[data-note="${state.osc.activeNote}"]`));refreshOscControls();saveRecovery()};$('#oscOctUp').onclick=()=>{state.osc.octave=Math.min(1,state.osc.octave+1);if(state.osc.poly3)oscSpawnVoices();else if(state.osc.activeNote)oscKeyPress(state.osc.activeNote,$(`.oscKey[data-note="${state.osc.activeNote}"]`));refreshOscControls();saveRecovery()};$('#oscGlide').oninput=e=>{state.osc.glide=+e.target.value;saveRecovery()};
$('#play').onclick=play;$('#editBtn').onclick=openEditor;$('#loopBtn').onclick=()=>{state.field.loop=!state.field.loop;updateUI()};$('#pause').onclick=pause;$('#stop').onclick=stop;$('#rtz').onclick=fieldRTZ;$('#rew').onclick=()=>seek(-10);$('#ff').onclick=()=>seek(10);$('#rec').onclick=startRecording;$$('.pPlay').forEach(b=>b.onclick=play);$$('.pPause').forEach(b=>b.onclick=pause);$$('.pStop').forEach(b=>b.onclick=stop);$$('.navBtn').forEach(b=>b.onclick=()=>switchModule(b.dataset.module));$$('.frsBtn').forEach(b=>b.onclick=()=>changeFRS(b.dataset.frs));$$('.bypass').forEach(x=>x.onchange=()=>{state.modules[state.active].rack[x.dataset.section]=x.checked;applyLiveParams();updateUI()});$$('.ctl').forEach(x=>x.oninput=()=>{const key=x.dataset.key;if(key==='tone'||key==='volume')state.master[key]=+x.value;else state.modules[state.active].rack[key]=+x.value;applyLiveParams();saveRecovery()});$$('.choice').forEach(b=>b.onclick=()=>{state.modules[state.active].rack[b.dataset.group+'Val']=b.dataset.value;applyLiveParams();updateUI()});$$('.fxToggle').forEach(b=>b.onclick=()=>{const r=state.modules[state.active].rack,key=b.dataset.effect+'On';r[key]=r[key]===false;applyLiveParams();updateUI()});$('#mute').onclick=()=>{state.master.mute=!state.master.mute;applyLiveParams();updateUI()};$('#loadBtn').onclick=loadCurrent;$('#fileInput').onchange=e=>{if(e.target.files[0])handleFile(e.target.files[0])};$('#commitBtn').onclick=openCommitDialog;$('#captureBtn').onclick=openCaptureDialog;$('#sendBtn').onclick=sendTo;$('#exportBtn').onclick=exportDialog;$('#settingsBtn').onclick=openPreferences;$('#sessionBtn').onclick=openSessionDialog;$('#monoBtn').onclick=()=>{state.field.channels=1;updateUI()};$('#stereoBtn').onclick=()=>{state.field.channels=2;updateUI()};$('#recLevel').oninput=e=>{state.field.recLevel=+e.target.value;saveRecovery()};$('#micOn').onclick=()=>{state.field.micOn=!state.field.micOn;applyLiveParams();updateUI()};$('#speakerOn').onclick=()=>{state.field.speakerOn=!state.field.speakerOn;applyLiveParams();updateUI()};$('#micChar').oninput=e=>{state.field.micChar=+e.target.value;applyLiveParams();saveRecovery()};$('#speakerChar').oninput=e=>{state.field.speakerChar=+e.target.value;applyLiveParams();saveRecovery()};
$('#dronePlay').onclick=play;$('#dronePause').onclick=pause;$('#droneStop').onclick=stop;$('#droneRtz').onclick=droneRTZ;$('#droneCommitLoop').onclick=()=>commitD84M('LOOP');$('#droneCommitMix').onclick=()=>commitD84M('MIX');$('#droneControlsBtn').onclick=()=>setDronePage('controls');$('#droneGameBtn').onclick=()=>setDronePage('game');$('#droneGuideBtn').onclick=()=>setDronePage('guides');$('#droneLevelsBtn').onclick=()=>setDroneSmallPage('levels');$('#droneScopeBtn').onclick=()=>setDroneSmallPage('fx');$('#droneGameVol').oninput=e=>{state.drone.gameVolume=+e.target.value;saveRecovery()};$('#droneTimerBtn').onclick=cycleDroneTimer;$('#droneCrtContent').onclick=handleDroneCrtClick;$('#droneCrtContent').oninput=handleDroneCrtInput;$('#droneSmallContent').onclick=handleDroneControlClick;
document.addEventListener('keydown',e=>{if(e.repeat)return;const t=e.target;if(t&&(['INPUT','TEXTAREA','SELECT'].includes(t.tagName)||t.isContentEditable))return;if(e.code==='Space'){e.preventDefault();const m=state.modules[state.active];if(m.status==='playing'||m.status==='recording'||m.status==='recording-paused')pause();else play()}else if(e.key==='*'||e.code==='NumpadMultiply'){e.preventDefault();startRecording()}});

// RC64 Loopbox: tape-style transport state/punch-out behaviour and persistent default INPUT 1 selector.
// RC62 Loopbox: stronger 90-degree head-contact dropout + cut thud/pop; FRS live speed switching preserves the Loopbox stereo/mix path.
// RC60 Loopbox: explicit velocity-based sticky-splice model (pre-drag, speed shock, snag/snap overshoot, 30–80 Hz decaying flutter); shortened contact-loss event to remove pffft.
// RC59 Loopbox: splice disturbance is now a randomized pre-drag → join → post-drag/recovery zone, with SPLICE MIX 0–100%.
// RC58 Loopbox: stronger audible splice drag/wow/flutter with controlled per-revolution variation; pop/thud/dropout timing and severity vary naturally within the selected quality.
// RC57 Loopbox: stronger local tape-drag/wow/flutter at splice, pop introduced above 60% quality, and moving blue 45°/90° splice marker on both waveforms.
// RC56 Loopbox: SPLICE ON/OFF, 45°/90° angle and GOOD→BAD quality slider with exaggerated creative range; 90° adds soft mechanical thud.
// RC55 Loopbox: clearer splice separation; BAD has no loop crossfade, short level dip + local wow/flutter + soft low thud; default tempo 80 BPM.
// RC54 Loopbox: corrected no-loop modal, ENTER TEMPO, metronome volume, fixed source-time erase gap, and GOOD/OKAY/BAD splice character + amount.
// RC53 Loopbox: SF no-loop modal, TAP/BPM metronome, 4-3-2-1 count-in, and functional OFF/MASKED/ON erase-head gap.
// RC52 Loopbox: fresh/cleared sessions cannot inherit a phantom tape length; REC pressed while the tape is already playing begins recording immediately at the current tape position.
// RC51 Loopbox: continuous replace preserves unpassed tape; Loopbox waveform uses a fixed centre tape-head marker with the tape scrolling beneath it.
// RC50 Loopbox: system-styled recording notices, LOOP ON/OFF, ONE PASS/CONTINUOUS record-head modes, hot SOS switching, and recording monitor mix corrections.
// RC48 Loopbox: one master tape transport; first-pass recording onto the second track uses the established shared loop length and continues playback at the splice. Per-track PAN and TRACK 1/BOTH/TRACK 2 BALANCE added.
// RC46 Loopbox: EDIT/APPLY commits the selected region as the current working loop object; SOS overdubs that exact object and resumes continuous playback.
// RC43 also adds non-destructive Loopbox START/END editing (1–60 seconds).
// RC42 Loopbox: confirmed first-pass recording plus SOS sound-on-sound overdub. The existing loop is monitored while a new pass is captured, then mixed non-destructively into a replacement loop buffer.
$('#loopPlay').onclick=play; $('#loopPause').onclick=pause; $('#loopStop').onclick=stop; $('#loopEdit1').onclick=()=>openLoopEditor(0); $('#loopEdit2').onclick=()=>openLoopEditor(1);
setupLoopTransportGestures();
$('#armL').onclick=()=>{if(state.modules.loop.status==='loop-recording'&&state.loop.armL){punchOutLoopRecording();state.loop.armL=false;updateUI();return}state.loop.armL=!state.loop.armL;updateUI()};
$('#armR').onclick=()=>{if(state.modules.loop.status==='loop-recording'&&state.loop.armR){punchOutLoopRecording();state.loop.armR=false;updateUI();return}state.loop.armR=!state.loop.armR;updateUI()};
$('#inputL').onclick=selectLoopInput;$('#inputR').onclick=selectLoopInput;
async function toggleTrackReverse(track){const key=track===0?'reverse1':'reverse2';state.loop[key]=!state.loop[key];refreshLoopTapeView(state.modules.loop.buffer,state.modules.loop.duration||state.loop.length||0,true);await refreshLoopLayersNow();saveRecovery()}
$('#trackReverse1').onclick=()=>toggleTrackReverse(0);$('#trackReverse2').onclick=()=>toggleTrackReverse(1);
const setRampMode=mode=>{state.loop.rampMode=mode;updateUI()};$('#rampOff').onclick=()=>setRampMode('off');$('#rampShort').onclick=()=>setRampMode('short');$('#rampLong').onclick=()=>setRampMode('long');

function applyLoopMixLive(){
 if(!loopMixNodes||!ctx)return;const b=state.loop.balance??50,t=ctx.currentTime;
 loopMixNodes.p1.pan.setTargetAtTime((state.loop.pan1||0)/100,t,.01);loopMixNodes.p2.pan.setTargetAtTime((state.loop.pan2||0)/100,t,.01);
 loopMixNodes.g1.gain.setTargetAtTime(Math.min(1,(100-b)/50),t,.01);loopMixNodes.g2.gain.setTargetAtTime(Math.min(1,b/50),t,.01);
}
let loopUndo=null;
function cloneAudioBuffer(b){if(!isAudioBufferLike(b)||!ctx)return null;const o=ctx.createBuffer(b.numberOfChannels,b.length,b.sampleRate);for(let c=0;c<b.numberOfChannels;c++)o.getChannelData(c).set(b.getChannelData(c));return o}
function captureLoopUndo(){const m=state.modules.loop;loopUndo={buffer:cloneAudioBuffer(m.buffer),hasAudio:m.hasAudio,start:m.start,duration:m.duration,position:m.position,name:m.name,length:state.loop.length,scrubLayer:cloneAudioBuffer(m.scrubLayer)};updateUI()}
function restoreLoopUndo(){if(!loopUndo)return;const m=state.modules.loop,u=loopUndo;disconnect();m.buffer=u.buffer;m.hasAudio=u.hasAudio;m.start=u.start;m.duration=u.duration;m.position=Math.min(u.position||0,u.duration||0);m.name=u.name;m.scrubLayer=u.scrubLayer;state.loop.length=u.length||0;m.status='stopped';loopUndo=null;updateUI();refreshLoopTapeView(m.buffer,m.duration||state.loop.length||0,true)}
function clearLoop(){
 const m=state.modules.loop;if(m.status==='loop-recording'||m.status==='loop-recording-paused'||m.status==='loop-armed')return modal('<div class="sfNotice"><h2>STOP RECORDING FIRST</h2><p>Stop the tape before clearing the current loop.</p><button data-act="ok">OK</button></div>',{ok:closeModal});
 modal('<h2>CLEAR LOOP?</h2><p>This erases Track 1 and Track 2 and removes the shared tape-loop length.</p><button data-act="clear">CLEAR</button><button data-act="cancel">CANCEL</button>',{clear:()=>{captureLoopUndo();disconnect();Object.assign(m,defaultModule());state.loop.armL=false;state.loop.armR=false;state.loop.sos=false;state.loop.length=0;ModuleWorkspaces.markDirty(state.workspaces,'loop');closeModal();updateUI();refreshLoopTapeView(null,0,true)},cancel:closeModal});
}

$('#clearLoop').onclick=clearLoop;$('#undoLoop').onclick=restoreLoopUndo;
function loopAudioContentEnd(buffer){
 if(!buffer)return 0;const threshold=1e-5,step=Math.max(1,Math.floor(buffer.sampleRate/200));
 for(let i=buffer.length-1;i>=0;i-=step){for(let c=0;c<buffer.numberOfChannels;c++){const d=buffer.getChannelData(c),a=Math.max(0,i-step+1);for(let j=i;j>=a;j--)if(Math.abs(d[j])>threshold)return (j+1)/buffer.sampleRate}}
 return 0;
}
function resizeLoopBuffer(buffer,newSecs,start=0,keepSecs=null){
 // RC97: build the crop with direct channel-array writes. Some browsers/devices can
 // throw during AudioBuffer.copyToChannel() for cropped subarray views; using the
 // destination channel Float32Array directly keeps the resize path deterministic.
 const fallbackSr=(ctx&&ctx.sampleRate)||44100;
 const sr=(buffer&&Number.isFinite(buffer.sampleRate)&&buffer.sampleRate>0)?buffer.sampleRate:fallbackSr;
 const channels=Math.max(1,buffer?.numberOfChannels||2);
 const outFrames=Math.max(1,Math.round(Math.max(0,newSecs)*sr));
 const out=ctx.createBuffer(channels,outFrames,sr);
 if(!buffer)return out;
 const s0=Math.max(0,Math.min(buffer.length,Math.round(Math.max(0,start)*sr)));
 const available=Math.max(0,buffer.length-s0);
 const requested=Math.max(0,Math.round(Math.max(0,keepSecs==null?newSecs:keepSecs)*sr));
 const n=Math.max(0,Math.min(out.length,available,requested));
 if(!n)return out;
 for(let c=0;c<channels;c++){
   const src=buffer.getChannelData(Math.min(c,buffer.numberOfChannels-1));
   const dst=out.getChannelData(c);
   dst.set(src.subarray(s0,s0+n),0);
 }
 return out;
}
function commitLoopResize(secs,start=0,keepSecs=null,clear=false){
 const m=state.modules.loop;
 if(!ctx)throw new Error('Audio engine is not ready');
 secs=Math.max(1,Math.min(60,Number(secs)||1));start=Math.max(0,Number(start)||0);keepSecs=keepSecs==null?secs:Math.max(0,Math.min(secs,Number(keepSecs)||0));
 // RC96: build the replacement buffers BEFORE mutating/disconnecting the live tape.
 // This makes KEEP SELECTION atomic: either the crop is valid and commits, or the original loop remains untouched.
 const nextBuffer=clear?ctx.createBuffer(m.buffer?.numberOfChannels||2,Math.max(1,Math.round(secs*(m.buffer?.sampleRate||ctx.sampleRate))),m.buffer?.sampleRate||ctx.sampleRate):resizeLoopBuffer(m.buffer,secs,start,keepSecs);
 const nextScrub=clear?null:(isAudioBufferLike(m.scrubLayer)?resizeLoopBuffer(m.scrubLayer,secs,start,keepSecs):null);
 captureLoopUndo();disconnect();m.buffer=nextBuffer;m.scrubLayer=nextScrub;m.hasAudio=!clear&&keepSecs>0;m.start=0;m.duration=secs;m.position=0;m.status='stopped';m.name=clear?'EMPTY TAPE — '+secs.toFixed(1)+'s':(m.name||'LOOP');state.loop.length=secs;ModuleWorkspaces.markDirty(state.workspaces,'loop');closeModal();updateUI();refreshLoopTapeView(m.buffer,secs,true);
}
function setLoopCropModal(secs){
 const m=state.modules.loop,oldDur=m.duration||state.loop.length||secs;let st=0,en=Math.min(secs,oldDur),drag=null,lastX=0;
 const render=()=>{const w=$('#setLoopSelWindow');if(!w)return;w.style.left=(st/oldDur*100)+'%';w.style.width=((en-st)/oldDur*100)+'%';$('#setLoopSelStart').textContent=fmt(st);$('#setLoopSelEnd').textContent=fmt(en);$('#setLoopSelDuration').textContent=`KEEP ${(en-st).toFixed(1)} SEC → NEW ${secs.toFixed(1)} SEC LOOP`;};
 const commitSafely=(clearAudio=false)=>{try{commitLoopResize(secs,clearAudio?0:st,clearAudio?0:en-st,clearAudio)}catch(err){console.error('SET LOOP commit failed',err);modal('<h2>SET LOOP ERROR</h2><p>The loop could not be resized. The original tape has been left unchanged.</p><button data-act="ok">OK</button>',{ok:closeModal})}};
 const keep=()=>commitSafely(false),clear=()=>commitSafely(true);
 modal(`<h2>SHORTEN LOOP</h2><p>The new ${secs.toFixed(1)} second tape is shorter than the recorded audio. Drag either orange edge, or drag the middle, to choose the section to keep. A shorter selection is placed at 00:00 and the rest of the new loop is blank.</p><div class="wave" id="setLoopSelWrap"><canvas id="setLoopSelWave" width="800" height="100"></canvas><div id="setLoopSelWindow" class="selectionWindow"><div class="selHandle start" data-handle="start"></div><div class="selHandle end" data-handle="end"></div></div></div><div class="rangeLine"><span id="setLoopSelStart"></span><span id="setLoopSelEnd"></span></div><div id="setLoopSelDuration" class="selectionDuration"></div><button type="button" id="setLoopKeep">KEEP SELECTION</button><button type="button" id="setLoopClear">CLEAR AUDIO</button><button type="button" id="setLoopCancel">CANCEL</button>`,{});
 // RC96: direct capture-phase listeners are the sole commit path for this modal.
 // They are independent of the generic data-act delegate and the waveform pointer-capture code.
 $('#setLoopKeep').addEventListener('click',e=>{e.preventDefault();e.stopImmediatePropagation();keep()},true);
 $('#setLoopClear').addEventListener('click',e=>{e.preventDefault();e.stopImmediatePropagation();clear()},true);
 $('#setLoopCancel').addEventListener('click',e=>{e.preventDefault();e.stopImmediatePropagation();closeModal()},true);
 drawWave($('#setLoopSelWave'),m.buffer,0,oldDur);render();const wrap=$('#setLoopSelWrap'),win=$('#setLoopSelWindow'),pointerTime=e=>{const r=wrap.getBoundingClientRect();return Math.max(0,Math.min(oldDur,(e.clientX-r.left)/r.width*oldDur))};
 win.addEventListener('pointerdown',e=>{e.preventDefault();drag=e.target.dataset.handle||'move';lastX=pointerTime(e);win.setPointerCapture(e.pointerId)});win.addEventListener('pointermove',e=>{if(!drag)return;const t=pointerTime(e),minLen=.1;if(drag==='start'){st=Math.max(0,Math.min(en-minLen,t));if(en-st>secs)st=en-secs}else if(drag==='end'){en=Math.min(oldDur,Math.max(st+minLen,t));if(en-st>secs)en=st+secs}else{const delta=t-lastX,len=en-st;st=Math.max(0,Math.min(oldDur-len,st+delta));en=st+len;lastX=t}render()});const up=e=>{drag=null;try{win.releasePointerCapture(e.pointerId)}catch{}};win.addEventListener('pointerup',up);win.addEventListener('pointercancel',up);
}
$('#setLoop').onclick=()=>{const m=state.modules.loop;if(m.status==='loop-recording'||m.status==='loop-recording-paused'||m.status==='loop-armed')return;const current=Math.max(1,Math.min(60,Math.round(state.loop.length||m.duration||10)));const apply=async()=>{const el=$('#setLoopSeconds'),secs=Math.max(1,Math.min(60,Number(el?.value)||10));await ensureCtx();const contentEnd=loopAudioContentEnd(m.buffer);if(!m.buffer||contentEnd<=secs+.001){commitLoopResize(secs,0,Math.min(contentEnd,secs),false)}else{closeModal();setLoopCropModal(secs)}};modal('<h2>SET LOOP</h2><p>Change the physical tape-loop length. Existing audio is preserved whenever it fits; shortening past recorded material opens a selection window.</p><label class="setLoopCtl">LOOP LENGTH <b id="setLoopValue">'+current.toFixed(1)+'s</b><input id="setLoopSeconds" type="range" min="1" max="60" step="0.5" value="'+current+'"></label><div><button data-act="set">SET</button><button data-act="cancel">CANCEL</button></div>',{set:apply,cancel:closeModal});setTimeout(()=>{const r=$('#setLoopSeconds'),v=$('#setLoopValue');if(r)r.oninput=()=>{v.textContent=(+r.value).toFixed(1)+'s'}},0)};
$('#sosLoop').onclick=()=>{const m=state.modules.loop;if(!m.hasAudio&&m.status!=='loop-recording'){state.loop.sos=false;updateUI();return modal('<div class="sfNotice"><h2>SOS NEEDS A LOOP</h2><p>Record or load a loop first, then SOS can preserve the existing tape while new audio is added.</p><button data-act="ok">OK</button></div>',{ok:closeModal});}state.loop.sos=!state.loop.sos;updateUI();};
$('#loopOn').onclick=()=>{state.loop.loopOn=state.loop.loopOn===false;updateUI()};$('#onePass').onclick=()=>{state.loop.recordMode='onepass';updateUI()};$('#continuous').onclick=()=>{state.loop.recordMode='continuous';updateUI()};
let tapTimes=[],metroTimer=null,countInActive=false;
function beep(freq=880,dur=.055,vol=.055){if(!ctx)return;vol*=Math.max(0,Math.min(1,(state.loop.metronomeVol??50)/50));const o=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime;o.frequency.value=freq;g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(g);g.connect(ctx.destination);o.start(t);o.stop(t+dur+.01)}
function stopMetro(){clearInterval(metroTimer);metroTimer=null}
function startMetro(){stopMetro();if(!state.loop.metronome)return;const ms=60000/Math.max(30,Math.min(240,state.loop.bpm||80));beep(660,.035,.035);metroTimer=setInterval(()=>{const m=state.modules.loop;if((m.status==='playing'||m.status==='loop-recording'||m.status==='loop-recording-paused')&&state.loop.metronome)beep(660,.035,.035);else stopMetro()},ms)}
function showCount(n){let e=$('#countInOverlay');if(!e){e=document.createElement('div');e.id='countInOverlay';e.className='countInOverlay';$('.loopDeck').appendChild(e)}e.textContent=n;e.classList.remove('hidden')}
function hideCount(){const e=$('#countInOverlay');if(e)e.classList.add('hidden')}
function cancelLoopCountIn(holdReady=false){countInToken++;countInActive=false;hideCount();const m=state.modules.loop;if(holdReady&&m.status==='loop-armed')m.status='loop-armed';updateUI()}
async function runCountInThen(fn){if(countInActive)return;const prefs=state.preferences||{},beats=(prefs.countMeter===3?3:4)*Math.max(1,Math.min(2,prefs.countBars||1));if(prefs.countIn===false){await fn();startMetro();return}countInActive=true;const token=++countInToken;await ensureCtx();const ms=60000/Math.max(30,Math.min(240,state.loop.bpm||80));for(let i=0;i<beats;i++){if(token!==countInToken)return;const beat=(i%(prefs.countMeter===3?3:4))+1;showCount(beat);beep(beat===1?900:760,.055,.05);await new Promise(r=>setTimeout(r,ms))}if(token!==countInToken)return;hideCount();beep(1100,.075,.065);countInActive=false;await fn();startMetro()}
function startLoopCountIn(fn){return runCountInThen(fn)}
$('#metroOn').onclick=()=>{state.loop.metronome=!state.loop.metronome;if(state.loop.metronome&&(state.modules.loop.status==='playing'||state.modules.loop.status==='loop-recording'))startMetro();else stopMetro();updateUI()};$('#metroVol').oninput=e=>{state.loop.metronomeVol=+e.target.value;};$('#metroVol').ondblclick=()=>{state.loop.metronomeVol=50;updateUI()};$('#enterTempo').onclick=()=>{const setTempo=()=>{const el=$('#tempoInput'),v=Math.max(30,Math.min(240,Number(el?.value)||80));state.loop.bpm=v;closeModal();if(state.loop.metronome&&(state.modules.loop.status==='playing'||state.modules.loop.status==='loop-recording'))startMetro();updateUI()};modal('<h2>ENTER TEMPO</h2><p>Enter BPM (30–240).</p><input id="tempoInput" class="tempoInput" type="number" min="30" max="240" step="1" value="'+Math.round(state.loop.bpm||80)+'"><div><button data-act="set">SET</button><button data-act="cancel">CANCEL</button></div>',{set:setTempo,cancel:closeModal});setTimeout(()=>{const el=$('#tempoInput');el?.focus();el?.select();el?.addEventListener('keydown',e=>{if(e.key==='Enter')setTempo();if(e.key==='Escape')closeModal()})},0)};$('#tapTempo').onclick=()=>{const now=performance.now();tapTimes=tapTimes.filter(t=>now-t<3000);tapTimes.push(now);if(tapTimes.length>1){const ds=tapTimes.slice(1).map((t,i)=>t-tapTimes[i]);const avg=ds.reduce((a,b)=>a+b,0)/ds.length;state.loop.bpm=Math.max(30,Math.min(240,60000/avg));updateUI()}};let loopLayerRefreshTimer=0;async function refreshLoopLayersNow(){const m=state.modules.loop;updateUI();if(state.active!=='loop'||m.status!=='playing'||!m.hasAudio)return;const held=currentLoopPosition();clearLoopMotorRamp();disconnect();m.position=held;m.status='paused';await play(true)}
function scheduleLoopLayerRefresh(delay=24){clearTimeout(loopLayerRefreshTimer);loopLayerRefreshTimer=setTimeout(()=>refreshLoopLayersNow(),delay)}
const setEraseHeadMode=async mode=>{const m=state.modules.loop;state.loop.eraseHead=mode;state.loop.eraseHeadPosition=(m.status==='playing'?currentLoopPosition():(m.position||0));await refreshLoopLayersNow()};$('#eraseOff').onclick=()=>setEraseHeadMode('off');$('#eraseMasked').onclick=()=>setEraseHeadMode('masked');$('#eraseOn').onclick=()=>setEraseHeadMode('on');$('#spliceOn').onclick=()=>{state.loop.spliceOn=state.loop.spliceOn===false;refreshLoopLayersNow()};$('#splice45').onclick=()=>{state.loop.spliceAngle=45;refreshLoopLayersNow()};$('#splice90').onclick=()=>{state.loop.spliceAngle=90;refreshLoopLayersNow()};$('#spliceQuality').oninput=e=>{state.loop.spliceQualityAmount=+e.target.value;scheduleLoopLayerRefresh()};$('#spliceQuality').ondblclick=()=>{state.loop.spliceQualityAmount=50;refreshLoopLayersNow()};$('#spliceMix').oninput=e=>{state.loop.spliceMix=+e.target.value;scheduleLoopLayerRefresh()};$('#spliceMix').ondblclick=()=>{state.loop.spliceMix=100;refreshLoopLayersNow()};
$('#scopeMix').oninput=e=>{state.loop.scopeMix=+e.target.value;if(state.modules.loop.scrubLayer)scheduleLoopLayerRefresh(18)};$('#scopeMix').ondblclick=()=>{state.loop.scopeMix=100;updateUI()};$('#scrubRec').onclick=()=>{state.loop.scrubRec=state.loop.scrubRec===false;updateUI()};$('#eraseScrub').onclick=()=>{const m=state.modules.loop;if(!m.scrubLayer)return;modal('<h2>ERASE SCRUB?</h2><p>This clears the captured scrub performance and leaves the original tape untouched.</p><div><button data-act="erase">ERASE</button><button data-act="cancel">CANCEL</button></div>',{erase:async()=>{const wasPlaying=m.status==='playing',held=wasPlaying?currentLoopPosition():(m.position||0);m.scrubLayer=null;closeModal();if(wasPlaying){disconnect();m.position=held;m.status='paused';await play(true)}else updateUI()},cancel:closeModal})};
$('#loopLevelL').oninput=e=>{state.loop.levelL=+e.target.value;saveRecovery()};
$('#loopLevelR').oninput=e=>{state.loop.levelR=+e.target.value;saveRecovery()};
$('#loopPan1').oninput=e=>{state.loop.pan1=+e.target.value;applyLoopMixLive();saveRecovery()};$('#loopPan2').oninput=e=>{state.loop.pan2=+e.target.value;applyLoopMixLive();saveRecovery()};$('#loopBalance').oninput=e=>{state.loop.balance=+e.target.value;applyLoopMixLive();saveRecovery()};
['#loopPan1','#loopPan2'].forEach(id=>$(id).ondblclick=e=>{e.target.value=0;state.loop[id==='#loopPan1'?'pan1':'pan2']=0;applyLoopMixLive();saveRecovery()});$('#loopBalance').ondblclick=e=>{e.target.value=50;state.loop.balance=50;applyLoopMixLive();saveRecovery()};
function applyLoopSpeedModLive(value){const m=state.modules.loop,l=state.loop;const held=(m.status==='playing')?currentLoopPosition():(m.status==='loop-recording'?currentLoopRecordPosition():(m.position||0));if(m.status==='playing')clearLoopMotorRamp();l.speedMod=+value;const rate=frsRate();if(m.status==='playing'&&src){m.position=held;startedPos=held;startedAt=ctx.currentTime;loopTransportVelocity=(l.reverse?-1:1)*rate;src.playbackRate.cancelScheduledValues(ctx.currentTime);src.playbackRate.setTargetAtTime(rate,ctx.currentTime,.018);cancelAnimationFrame(raf);tick(loopTransportVelocity,m.duration||l.length||m.buffer?.duration||0,held)}else if(m.status==='loop-recording'){m.position=held;loopRecordStartPos=held;loopRecordStart=ctx.currentTime;if(sosMonitorSrc){sosMonitorSrc.playbackRate.cancelScheduledValues(ctx.currentTime);sosMonitorSrc.playbackRate.setTargetAtTime(rate,ctx.currentTime,.018)}clearTimeout(loopRecordTimer);const lim=Math.max(.001,m.duration||l.length||60),remain=l.reverse?held:(lim-held);loopRecordTimer=setTimeout(handleLoopPassEnd,Math.max(.01,remain/rate)*1000)}saveRecovery()}
$('#loopSpeedMod').oninput=e=>applyLoopSpeedModLive(e.target.value);$('#loopSpeedMod').ondblclick=e=>{e.target.value=0;applyLoopSpeedModLive(0)};$('#loopMicOn').onclick=()=>{state.loop.micOn=!state.loop.micOn;applyLiveParams();updateUI()};$('#loopSpeakerOn').onclick=()=>{state.loop.speakerOn=!state.loop.speakerOn;applyLiveParams();updateUI()};$('#loopMicChar').oninput=e=>{state.loop.micChar=+e.target.value;applyLiveParams();saveRecovery()};$('#loopSpeakerChar').oninput=e=>{state.loop.speakerChar=+e.target.value;applyLiveParams();saveRecovery()};
$('#loopRec').onclick=async()=>{
 const m=state.modules.loop,l=state.loop;
 if(countInActive){cancelLoopCountIn(true);return}
 if(m.status==='loop-armed'){return startLoopCountIn(beginLoopArmedRecording)}
 if(m.status==='loop-recording'){punchOutLoopRecording();return}
 if(m.status==='loop-recording-paused'){return startLoopCountIn(resumeLoopRecording)}
 if(!l.armL&&!l.armR)return modal('<div class="sfNotice"><h2>RECORDING NOT ARMED</h2><p>Select <b>TRACK 1</b>, <b>TRACK 2</b>, or both using the REC ARM buttons, then press RECORD again.</p><p class="hint">Nothing has been recorded.</p><button data-act="ok">OK</button></div>',{ok:closeModal});
 state.loop.recordFromPlaying=m.status==='playing';
 await armSelectedLoopInput();
};
let loopArmed=null,loopFrames=[],loopProcessor=null,loopRecordGraph=[],loopRecordStart=0,loopRecordStartPos=0,loopRecordTimer=null,sosMonitorSrc=null,sosBaseBuffer=null;
function setLoopPeak(id,v){const e=$(id);if(!e)return;e.classList.toggle('lit',v>.55);e.classList.toggle('clip',v>.94)}
function clearLoopPeaks(){setLoopPeak('#loopPeakL',0);setLoopPeak('#loopPeakR',0)}
function startLoopInputMeter(node,channels=1){stopLoopInputMeter();if(!ctx||!node)return;loopInputAnalyser=ctx.createAnalyser();loopInputAnalyser.fftSize=512;loopMeterSilent=ctx.createGain();loopMeterSilent.gain.value=0;node.connect(loopInputAnalyser);loopInputAnalyser.connect(loopMeterSilent);loopMeterSilent.connect(ctx.destination);const data=new Float32Array(loopInputAnalyser.fftSize);const draw=()=>{if(!loopInputAnalyser)return;loopInputAnalyser.getFloatTimeDomainData(data);let p=0;for(let i=0;i<data.length;i++)p=Math.max(p,Math.abs(data[i]));if(state.loop.armL)setLoopPeak('#loopPeakL',p);if(state.loop.armR)setLoopPeak('#loopPeakR',p);loopMeterMonitorRaf=requestAnimationFrame(draw)};draw()}
function stopLoopInputMeter(){if(loopMeterMonitorRaf)cancelAnimationFrame(loopMeterMonitorRaf);loopMeterMonitorRaf=null;try{loopInputAnalyser?.disconnect()}catch{}try{loopMeterSilent?.disconnect()}catch{}loopInputAnalyser=null;loopMeterSilent=null}
async function getLoopInputOptions(){
 await ensureCtx();
 try{if(!captureBootstrap||!captureBootstrap.active)captureBootstrap=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}});captureDevices=(await navigator.mediaDevices.enumerateDevices()).filter(d=>d.kind==='audioinput')}catch(err){showInputError(err,'loop bootstrap');return null}
 const named=captureDevices.filter(d=>d.label),activeTrack=captureBootstrap.getAudioTracks()[0],activeLabel=activeTrack?.label||'',activeSettings=activeTrack?.getSettings?.()||{};
 const pair12=named.find(d=>/IN\s*1-2/i.test(d.label)),pair34=named.find(d=>/IN\s*3-4/i.test(d.label)),fallback=named.find(d=>/BEHRINGER|UMC\s*404/i.test(d.label))||captureDevices[0];
 return {opts:[['IN 1',pair12||fallback,[0]],['IN 2',pair12||fallback,[1]],['IN 3',pair34||fallback,[0]],['IN 4',pair34||fallback,[1]],['IN 1+2',pair12||fallback,[0,1]],['IN 3+4',pair34||fallback,[0,1]]],activeLabel,activeSettings};
}
async function selectLoopInput(){const data=await getLoopInputOptions();if(!data)return;const acts={cancel:closeModal};data.opts.forEach((o,i)=>acts['in'+i]=()=>{state.loop.input=o[0];closeModal();updateUI()});modal(`<h2>LOOPBOX INPUT</h2><p>Current input: <b>${state.loop.input||'IN 1'}</b></p>${data.opts.map((o,i)=>`<button data-act="in${i}">${o[0]}</button>`).join('')}<button data-act="cancel">CANCEL</button>`,acts)}
async function armSelectedLoopInput(){const data=await getLoopInputOptions();if(!data)return;const selected=data.opts.find(o=>o[0]===(state.loop.input||'IN 1'))||data.opts[0];await armLoopRecording(selected[1],selected[0],selected[2],data.activeLabel,data.activeSettings)}
async function armLoopRecording(device,label,channels,activeLabel='',activeSettings={}){
 let stream;try{stream=await streamForDevice(device,activeLabel,activeSettings)}catch(err){return showInputError(err,'loop open',{requested:device?.label||label})}
 const source=ctx.createMediaStreamSource(stream),split=ctx.createChannelSplitter(2),outChannels=(state.loop.armL&&state.loop.armR)?2:1,merge=ctx.createChannelMerger(outChannels),gain=ctx.createGain();
 gain.gain.value=((state.loop.armL?state.loop.levelL:state.loop.levelR)||75)/75;
 source.connect(split);if(outChannels===2){split.connect(merge,channels[0]||0,0);split.connect(merge,channels[Math.min(1,channels.length-1)]||0,1)}else split.connect(merge,channels[0]||0,0);merge.connect(gain);
 loopRecordGraph=[source,split,merge,gain];loopArmed={stream,label,sourceNode:gain,channels:outChannels};startLoopInputMeter(gain,outChannels);const m=state.modules.loop;const startNow=!!state.loop.recordFromPlaying;state.loop.recordFromPlaying=false;loopRecordStartPos=startNow?(m.position||0):0;if(startNow)disconnect();m.position=loopRecordStartPos;m.status='loop-armed';updateUI();if((state.preferences?.recordStart||'one')==='one')startLoopCountIn(beginLoopArmedRecording);
}
async function beginLoopArmedRecording(){
 if(!loopArmed)return;captureLoopUndo();await ensureRecorderWorklet();loopFrames=[];const ch=loopArmed.channels;loopProcessor=new AudioWorkletNode(ctx,'sf-recorder',{numberOfInputs:1,numberOfOutputs:1,outputChannelCount:[ch],channelCount:ch,channelCountMode:'explicit'});loopArmed.sourceNode.connect(loopProcessor);const silent=ctx.createGain();silent.gain.value=0;loopProcessor.connect(silent);silent.connect(ctx.destination);loopRecordGraph.push(loopProcessor,silent);
 loopProcessor.port.onmessage=e=>{if(state.modules.loop.status!=='loop-recording')return;const incoming=e.data||[];if(!incoming.length)return;const frames=Array.from({length:ch},(_,i)=>{const a=incoming[Math.min(i,incoming.length-1)];return a instanceof Float32Array?a:new Float32Array(a)});loopFrames.push(frames);const peak=a=>{let p=0;for(let i=0;i<a.length;i++)p=Math.max(p,Math.abs(a[i]));return p};if(state.loop.armL)setLoopPeak('#loopPeakL',peak(frames[0]));if(state.loop.armR)setLoopPeak('#loopPeakR',peak(frames[Math.min(1,frames.length-1)]));updateLoopRecordingVisuals()};
 const m=state.modules.loop;const hasPhysicalTape=isAudioBufferLike(m.buffer)&&(m.duration||state.loop.length)>0,hasRecordedAudio=!!(m.hasAudio&&m.buffer),isSOS=!!(state.loop.sos&&hasRecordedAudio);sosBaseBuffer=isSOS?m.buffer:null;const limit=hasPhysicalTape?Math.max(1,Math.min(60,m.duration||state.loop.length||m.buffer.duration)):60;loopRecordStartPos=hasPhysicalTape?Math.max(0,Math.min(limit-.001,loopRecordStartPos||m.position||0)):0;m.status='loop-recording';m.position=loopRecordStartPos;loopRecordStart=ctx.currentTime;
 if(hasRecordedAudio){try{sosMonitorSrc=ctx.createBufferSource();sosMonitorSrc.buffer=loopTransportBuffer(m.buffer);sosMonitorSrc.loop=true;sosMonitorSrc.loopStart=0;sosMonitorSrc.loopEnd=limit;const graph=buildGraph();connectD84MWowFlutter(sosMonitorSrc);connectLoopMix(sosMonitorSrc,graph);sosMonitorSrc.start(0,loopRecordStartPos)}catch(e){sosMonitorSrc=null}}
 const firstPassDistance=Math.max(.01,limit-loopRecordStartPos);loopRecordTimer=setTimeout(handleLoopPassEnd,(firstPassDistance/frsRate())*1000);updateUI();
}

let lastLoopVisual=0;
function updateLoopRecordingVisuals(){
 const m=state.modules.loop;if(m.status!=='loop-recording')return;
 const now=performance.now();if(now-lastLoopVisual<80)return;lastLoopVisual=now;
 const limit=Math.max(1,Math.min(60,m.duration||state.loop.length||60));
 m.position=(loopRecordStartPos+(ctx.currentTime-loopRecordStart)*frsRate())%limit;
 const live=loopFramesToBuffer();
 if(live){
  const base=sosBaseBuffer||(isAudioBufferLike(m.buffer)?m.buffer:null),preview=base?makeLiveTrackPreview(base,live):makeTwoTrackBuffer(live,null);
  refreshLoopTapeView(preview,limit);
 }else{setPlayhead($('#loopPlayhead1'),m);setPlayhead($('#loopPlayhead2'),m);}
}
function makeLiveTrackPreview(base,recorded){
 const targetLen=base.length,out=ctx.createBuffer(2,targetLen,ctx.sampleRate);for(let c=0;c<2;c++){const src=base.getChannelData(Math.min(c,base.numberOfChannels-1));out.getChannelData(c).set(src.subarray(0,targetLen));}
 const armedIdx=[state.loop.armL,state.loop.armR].map((v,i)=>v?i:-1).filter(i=>i>=0);armedIdx.forEach((track,j)=>{const src=recorded.getChannelData(Math.min(j,recorded.numberOfChannels-1)),dst=out.getChannelData(track),n=Math.min(dst.length,src.length),off=Math.floor(loopRecordStartPos*ctx.sampleRate)%dst.length;for(let i=0;i<n;i++){const di=(off+i)%dst.length;if(state.loop.sos)dst[di]=Math.max(-1,Math.min(1,dst[di]+src[i]*.85));else dst[di]=src[i];}});return out;
}

function cleanupLoopRecording(){stopLoopInputMeter();clearLoopPeaks();clearTimeout(loopRecordTimer);loopRecordTimer=null;try{sosMonitorSrc?.stop()}catch{}try{sosMonitorSrc?.disconnect()}catch{}sosMonitorSrc=null;try{loopProcessor?.disconnect()}catch{}loopProcessor=null;loopRecordGraph.forEach(n=>{try{n.disconnect()}catch{}});loopRecordGraph=[];loopArmed?.stream?.getTracks?.().forEach(t=>t.stop());loopArmed=null}
function cancelLoopArm(){stopLoopInputMeter();cleanupLoopRecording();const m=state.modules.loop;m.status='stopped';m.position=0;updateUI()}
function loopFramesToBuffer(){
 if(!loopFrames.length)return null;const ch=loopFrames[0].length,len=loopFrames.reduce((n,f)=>n+f[0].length,0),b=ctx.createBuffer(ch,len,ctx.sampleRate);
 for(let c=0;c<ch;c++){const out=b.getChannelData(c);let off=0;for(const fr of loopFrames){out.set(fr[c],off);off+=fr[c].length}}return b;
}
function makeTwoTrackBuffer(recorded,base=null){
 const targetLen=base?base.length:recorded.length,out=ctx.createBuffer(2,targetLen,ctx.sampleRate);
 if(base){for(let c=0;c<2;c++){const src=base.getChannelData(Math.min(c,base.numberOfChannels-1));out.getChannelData(c).set(src.subarray(0,targetLen));}}
 const armed=[state.loop.armL,state.loop.armR],armedIdx=armed.map((v,i)=>v?i:-1).filter(i=>i>=0);
 armedIdx.forEach((track,j)=>{const src=recorded.getChannelData(Math.min(j,recorded.numberOfChannels-1)),dst=out.getChannelData(track),n=Math.min(targetLen,src.length),off=base?(Math.floor(loopRecordStartPos*ctx.sampleRate)%targetLen):0;/* Replacement recording only erases tape that has actually passed the record head, starting at the physical tape position where REC was engaged. */if(!base)dst.fill(0);for(let i=0;i<n;i++)dst[(off+i)%targetLen]=src[i];});
 return out;
}
function mixSOSPass(base,overdub){
 const mixed=ctx.createBuffer(2,base.length,ctx.sampleRate);for(let c=0;c<2;c++){const a=base.getChannelData(Math.min(c,base.numberOfChannels-1));mixed.getChannelData(c).set(a.subarray(0,base.length));}
 if(!overdub)return mixed;const armedIdx=[state.loop.armL,state.loop.armR].map((v,i)=>v?i:-1).filter(i=>i>=0);
 armedIdx.forEach((track,j)=>{const dst=mixed.getChannelData(track),o=overdub.getChannelData(Math.min(j,overdub.numberOfChannels-1)),n=Math.min(dst.length,o.length),off=Math.floor(loopRecordStartPos*ctx.sampleRate)%dst.length;for(let i=0;i<n;i++){const di=(off+i)%dst.length;dst[di]=Math.max(-1,Math.min(1,dst[di]+o[i]*0.85));}});return mixed;
}
function restartSOSMonitor(buffer,limit){
 try{sosMonitorSrc?.stop()}catch{}try{sosMonitorSrc?.disconnect()}catch{}
 try{sosMonitorSrc=ctx.createBufferSource();sosMonitorSrc.buffer=loopTransportBuffer(buffer);sosMonitorSrc.loop=true;sosMonitorSrc.loopStart=0;sosMonitorSrc.loopEnd=limit;const graph=nodes.input||buildGraph();connectD84MWowFlutter(sosMonitorSrc);connectLoopMix(sosMonitorSrc,graph);sosMonitorSrc.start(0,loopRecordStartPos)}catch(e){sosMonitorSrc=null}
}
function handleLoopPassEnd(){
 const m=state.modules.loop;if(m.status!=='loop-recording')return;
 const keepGoing=state.loop.recordMode==='continuous'&&state.loop.loopOn!==false;
 const base=sosBaseBuffer||(isAudioBufferLike(m.buffer)?m.buffer:null),overdub=loopFramesToBuffer();
 let result;if(state.loop.sos&&base)result=overdub?mixSOSPass(base,overdub):base;else result=overdub?makeTwoTrackBuffer(overdub,base):base;
 if(result){m.buffer=result;m.hasAudio=true;m.start=0;m.duration=Math.min(60,result.duration);m.name=state.loop.sos?'LOOPBOX SOS OVERDUB':'LOOPBOX RECORDING';state.loop.length=Math.max(1,m.duration);sosBaseBuffer=result;}
 loopFrames=[];m.position=0;
 if(!keepGoing){/* ONE PASS disengages REC at the splice, but with LOOP ON the tape itself keeps running. */finishLoopRecording(true,state.loop.loopOn!==false,0);return;}
 restartSOSMonitor(m.buffer,m.duration);loopRecordStart=ctx.currentTime;clearTimeout(loopRecordTimer);loopRecordTimer=setTimeout(handleLoopPassEnd,(m.duration/frsRate())*1000);updateUI();
}
function commitSOSPassAndContinue(){
 const m=state.modules.loop;if(m.status!=='loop-recording'||!sosBaseBuffer)return;
 const overdub=loopFramesToBuffer();if(overdub)sosBaseBuffer=mixSOSPass(sosBaseBuffer,overdub);
 loopFrames=[];m.buffer=sosBaseBuffer;m.hasAudio=true;m.start=0;m.duration=Math.min(60,sosBaseBuffer.duration);m.name='LOOPBOX SOS OVERDUB';m.position=0;state.loop.length=Math.max(1,m.duration);
 restartSOSMonitor(sosBaseBuffer,m.duration);loopRecordStart=ctx.currentTime;clearTimeout(loopRecordTimer);loopRecordTimer=setTimeout(commitSOSPassAndContinue,(m.duration/frsRate())*1000);updateUI();
}

// RC76 scrub engine: RC75 continuous-reader behaviour retained; SCRUB REC writes a
// non-destructive performance layer without touching the original tape buffer.
let scrub={active:false,button:null,lastX:0,lastT:0,velocity:0,motorVelocity:0,priorPlaying:false,priorReverse:false,holdTimer:null,captureWritePos:0,captureSourcePos:0,captureLayer:null};
function holdAudioParam(param,t){
 try{if(typeof param.cancelAndHoldAtTime==='function')param.cancelAndHoldAtTime(t);else{const v=param.value;param.cancelScheduledValues(t);param.setValueAtTime(v,t)}}catch{}
}
function setScrubRate(v){
 if(!src||!ctx)return;
 const rate=Math.max(.035,Math.min(2.8,Math.abs(v))),t=ctx.currentTime;
 // RC90 baseline: fixed smoothing. Further high-sensitivity tuning is deliberately
 // deferred until the transport architecture is stable.
 try{holdAudioParam(src.playbackRate,t);src.playbackRate.setTargetAtTime(rate,t,.065)}catch{}
}

function ensureScrubLayer(){
 const m=state.modules.loop,b=m.buffer;if(!b||!ctx)return null;
 let l=scrub.captureLayer||m.scrubLayer;
 if(!l||l.length!==b.length||l.sampleRate!==b.sampleRate||l.numberOfChannels!==b.numberOfChannels){
  l=ctx.createBuffer(b.numberOfChannels,b.length,b.sampleRate);
  for(let c=0;c<b.numberOfChannels;c++)l.copyToChannel(b.getChannelData(c),c);
  if(scrub.active)scrub.captureLayer=l;else m.scrubLayer=l;
 }
 return l;
}
function captureScrubSegment(sourceFrom,sourceTo,dt){
 if(state.loop.scrubRec===false||dt<=0)return;
 const m=state.modules.loop,b=m.buffer,l=ensureScrubLayer();if(!b||!l)return;
 const dur=m.duration||state.loop.length||b.duration,sr=b.sampleRate;if(!dur)return;
 const motorDir=scrub.priorReverse?-1:1;
 const outSec=Math.max(1/sr,dt*Math.abs(scrub.motorVelocity||frsRate()));
 const n=Math.max(1,Math.round(outSec*sr)),dst0=scrub.captureWritePos;
 let delta=sourceTo-sourceFrom;if(delta>dur/2)delta-=dur;if(delta<-dur/2)delta+=dur;
 for(let c=0;c<l.numberOfChannels;c++){
  const srcData=b.getChannelData(Math.min(c,b.numberOfChannels-1)),dst=l.getChannelData(c);
  for(let i=0;i<n;i++){
   const a=n===1?1:i/(n-1),sp=((sourceFrom+delta*a)%dur+dur)%dur;
   const sf=sp*sr,si=Math.floor(sf)%b.length,sj=(si+1)%b.length,frac=sf-Math.floor(sf);
   const sample=srcData[si]*(1-frac)+srcData[sj]*frac;
   const dp=((dst0+motorDir*(i/sr))%dur+dur)%dur,di=Math.floor(dp*sr)%dst.length;
   // RC90: short overlap at every capture-block edge prevents extreme scrub from
   // baking hard sample discontinuities into the persistent scrub performance.
   const edge=Math.max(1,Math.min(Math.round(sr*.006),Math.floor(n/3)));
   const fade=edge>1?Math.min(1,i/edge,(n-1-i)/edge):1;
   dst[di]=dst[di]*(1-fade)+sample*fade;
  }
 }
 scrub.captureWritePos=((dst0+motorDir*outSec)%dur+dur)%dur;
}
async function scrubChangeDirection(reverse){
 const m=state.modules.loop;if(!scrub.active||state.loop.reverse===reverse)return;
 const held=m.position||0;state.loop.reverse=reverse;
 disconnect();m.status='paused';m.position=held;await play(true);cancelAnimationFrame(raf);startedPos=held;startedAt=ctx.currentTime;setScrubRate(scrub.velocity);refreshLoopTapeView();
}
async function beginScrub(button,e){
 if(scrub.active)return;await ensureCtx();const m=state.modules.loop;
 if(state.active!=='loop'||!m.hasAudio||m.status!=='playing')return;
 scrub.active=true;scrub.button=button;scrub.lastX=e.clientX;scrub.lastT=performance.now();
 scrub.priorPlaying=true;scrub.priorReverse=!!state.loop.reverse;
 m.position=currentLoopPosition();scrub.motorVelocity=(state.loop.reverse?-1:1)*frsRate();scrub.velocity=scrub.motorVelocity;
 scrub.captureWritePos=m.position||0;scrub.captureSourcePos=m.position||0;
 cancelAnimationFrame(raf);setScrubRate(scrub.velocity);refreshLoopTapeView();
}
async function moveScrub(e){
 if(!scrub.active)return;const m=state.modules.loop,max=m.duration||state.loop.length||1;
 const now=performance.now(),dt=Math.max(.008,(now-scrub.lastT)/1000),dx=e.clientX-scrub.lastX,prevPos=m.position||0;scrub.lastX=e.clientX;scrub.lastT=now;
 const hand=Math.max(-2.15,Math.min(2.15,dx/(dt*205)));
 const target=Math.max(-2.35,Math.min(2.35,scrub.motorVelocity+hand));
 scrub.velocity=scrub.velocity*.70+target*.30;
 if(Math.abs(scrub.velocity)<.045)scrub.velocity=0;
 m.position=((prevPos+scrub.velocity*dt)%max+max)%max;
 captureScrubSegment(prevPos,m.position,dt);
 const wantReverse=scrub.velocity<0;
 if(scrub.velocity!==0&&wantReverse!==state.loop.reverse)await scrubChangeDirection(wantReverse);
 else setScrubRate(scrub.velocity||.035);
 refreshLoopTapeView();
}
async function endScrub(){
 if(!scrub.active)return;const m=state.modules.loop,held=m.position||0,priorReverse=scrub.priorReverse;
 scrub.active=false;state.loop.reverse=priorReverse;m.position=held;
 disconnect();m.status='paused';await play(true);
 if(src?.playbackRate&&ctx){const t=ctx.currentTime;src.playbackRate.cancelScheduledValues(t);src.playbackRate.setValueAtTime(Math.max(.035,Math.abs(scrub.velocity)||.035),t);src.playbackRate.linearRampToValueAtTime(frsRate(),t+.28)}
 updateUI();
}
let wind={active:false,dir:0,priorStatus:'stopped',priorReverse:false,raf:0,last:0};
async function beginWind(dir){
 const m=state.modules.loop;if(state.active!=='loop'||!m.hasAudio||m.status==='loop-recording'||m.status==='loop-recording-paused'||wind.active)return;
 await ensureCtx();wind.active=true;wind.dir=dir;wind.priorStatus=m.status;wind.priorReverse=!!state.loop.reverse;
 m.position=m.status==='playing'?currentLoopPosition():(m.position||0);
 // RC87: audible cueing is also real transport. The master tape position advances at
 // exactly the same 4x velocity heard from the reader, but never enters SCRUB REC.
 disconnect();state.loop.reverse=dir<0;m.status='paused';await play(true);cancelAnimationFrame(raf);startedPos=m.position||0;startedAt=ctx.currentTime;
 const windRate=Math.max(.035,frsRate()*4);
 if(src?.playbackRate){const t=ctx.currentTime;src.playbackRate.cancelScheduledValues(t);src.playbackRate.setValueAtTime(Math.max(.035,frsRate()),t);src.playbackRate.setTargetAtTime(windRate,t,.035)}
 tick(dir*windRate,m.duration||state.loop.length||m.buffer?.duration||1,m.position||0);updateUI();
}
async function endWind(){
 if(!wind.active)return;const prior=wind.priorStatus,priorReverse=wind.priorReverse,m=state.modules.loop;
 const held=currentLoopPosition();wind.active=false;wind.dir=0;disconnect();state.loop.reverse=priorReverse;m.position=held;
 if(prior==='playing'){m.status='paused';await play(true)}else{m.status=prior==='paused'?'paused':'stopped';updateUI()}
}
let knobScrub={active:false,startY:0,lastT:0,priorStatus:'stopped',priorReverse:false,velocity:0,position:0,baseVelocity:0};
function setKnobVisual(v){const k=$('#scrubKnob');if(!k)return;const n=Math.max(-1,Math.min(1,v));k.dataset.value=String(n);k.setAttribute('aria-valuenow',String(Math.round(n*100)));const mark=k.querySelector('span');if(mark)mark.style.transform=`rotate(${n*135}deg)`}
function setScrubSensVisual(v=state.loop.scrubSensitivity||0){const k=$('#scrubSensKnob');if(!k)return;const n=Math.max(-1,Math.min(1,Number(v)||0));k.dataset.value=String(n);k.setAttribute('aria-valuenow',String(Math.round(n*100)));const mark=k.querySelector('span');if(mark)mark.style.transform=`rotate(${n*135}deg)`}
function scrubSensitivityMultiplier(){const n=Math.max(-1,Math.min(1,Number(state.loop.scrubSensitivity)||0));return n<0?1+n*.6:1+n*.8}
async function softScrubDirectionHandoff(reverse,held,rate){
 // RC87: direction changes cannot use a negative BufferSource rate, so hand off to the
 // opposite reader behind a short fade instead of hard-stopping the active graph.
 if(sourceGate&&ctx){try{const t=ctx.currentTime;holdAudioParam(sourceGate.gain,t);sourceGate.gain.linearRampToValueAtTime(0,t+.030);await new Promise(r=>setTimeout(r,34))}catch{}}
 disconnect();state.loop.reverse=reverse;const m=state.modules.loop;m.position=held;m.status='paused';await play(true);cancelAnimationFrame(raf);startedPos=held;startedAt=ctx.currentTime;setScrubRate(rate);
}
async function beginKnobScrub(e){
 const m=state.modules.loop;if(state.active!=='loop'||!m.hasAudio||m.status==='loop-recording'||m.status==='loop-recording-paused')return;
 await ensureCtx();knobScrub.active=true;knobScrub.startY=e.clientY;knobScrub.lastT=performance.now();knobScrub.priorStatus=m.status;knobScrub.priorReverse=!!state.loop.reverse;
 const motor=(state.loop.reverse?-1:1)*frsRate();knobScrub.baseVelocity=m.status==='playing'?motor:0;knobScrub.velocity=knobScrub.baseVelocity;scrub.priorReverse=!!state.loop.reverse;scrub.motorVelocity=motor;
 knobScrub.position=m.status==='playing'?currentLoopPosition():(m.position||0);m.position=knobScrub.position;scrub.captureWritePos=m.position||0;
 // RC98: scrub temporarily owns physical position. Stop the normal transport RAF so
 // it cannot race the manual scrub position updates.
 loopTransportManual=true;cancelAnimationFrame(raf);
 $('#scrubKnob')?.classList.add('active');setKnobVisual(0);updateUI();
}
async function moveKnobScrub(e){
 if(!knobScrub.active)return;const m=state.modules.loop,dur=m.duration||state.loop.length||1,now=performance.now(),dt=Math.max(.008,(now-knobScrub.lastT)/1000);knobScrub.lastT=now;
 const norm=Math.max(-1,Math.min(1,(knobScrub.startY-e.clientY)/85));setKnobVisual(norm);
 // Progressive modifier: at PLAY centre means the existing motor speed. Movement with
 // the motor accelerates it; against it slows it progressively and only crosses zero
 // near the far side. In PAUSE/STOP centre is genuinely stationary.
 const base=knobScrub.baseVelocity,range=frsRate()*2.35;
 const shaped=Math.sign(norm)*Math.pow(Math.abs(norm),1.28);
 const sens=scrubSensitivityMultiplier();
 let target=base+shaped*range*sens;
 // RC90: keep transport velocity inside the same stable range the audio reader can
 // actually render, so high sensitivity cannot make visual position outrun audio.
 target=Math.max(-2.8,Math.min(2.8,target));
 if(Math.abs(target)<.025)target=0;
 // RC87: slower control smoothing plus a wider zero hysteresis prevents rapid reader
 // flip-flops around zero, the main source of the digital crackles heard in RC86.
 knobScrub.velocity=knobScrub.velocity*.88+target*.12;
 if(Math.abs(knobScrub.velocity)<.045)knobScrub.velocity=0;
 const prev=m.position||0;m.position=((prev+knobScrub.velocity*dt)%dur+dur)%dur;captureScrubSegment(prev,m.position,dt);refreshLoopTapeView();updateTime();
 const wantReverse=knobScrub.velocity<0;
 if(Math.abs(knobScrub.velocity)>.095){
   if(state.loop.reverse!==wantReverse){
     const held=m.position||0;await softScrubDirectionHandoff(wantReverse,held,knobScrub.velocity);
   } else if(!src){m.status='paused';await play(true);cancelAnimationFrame(raf)}
   setScrubRate(knobScrub.velocity);
 } else if(src){setScrubRate(.035)}
}
async function endKnobScrub(){
 if(!knobScrub.active)return;const m=state.modules.loop,held=m.position||0,prior=knobScrub.priorStatus,priorReverse=knobScrub.priorReverse;knobScrub.active=false;$('#scrubKnob')?.classList.remove('active');setKnobVisual(0);
 if(scrub.captureLayer){m.scrubLayer=scrub.captureLayer;scrub.captureLayer=null;}
 loopTransportManual=false;
 if(prior==='playing'){
   // RC98: return ownership to the one normal transport reader at the exact scrubbed
   // tape position. This deliberately favours deterministic sync over another layer
   // of scrub fine-tuning.
   disconnect();state.loop.reverse=priorReverse;m.position=held;m.status='paused';await play(true);
 }else{
   disconnect();state.loop.reverse=priorReverse;m.position=held;m.status=prior==='paused'?'paused':'stopped';updateUI()
 }
}

// RC84 Sound Factory rule: every range slider responds to the mouse wheel.
document.addEventListener('wheel',e=>{const el=e.target?.closest?.('input[type="range"]');if(!el)return;e.preventDefault();const min=Number(el.min||0),max=Number(el.max||100),stepRaw=Number(el.step),step=Number.isFinite(stepRaw)&&stepRaw>0?stepRaw:Math.max((max-min)/100,1);const fine=e.shiftKey?.2:1;const dir=e.deltaY<0?1:-1;const next=Math.max(min,Math.min(max,Number(el.value)+dir*step*fine));el.value=String(Math.round(next*10000)/10000);el.dispatchEvent(new Event('input',{bubbles:true}))},{passive:false});
function setupLoopTransportGestures(){
 const bindWind=(id,dir)=>{const el=$(id);if(!el)return;['contextmenu','dragstart','selectstart'].forEach(t=>el.addEventListener(t,e=>e.preventDefault()));el.addEventListener('pointerdown',e=>{if(e.button!==undefined&&e.button!==0)return;e.preventDefault();el.setPointerCapture?.(e.pointerId);beginWind(dir)});el.addEventListener('pointerup',async e=>{e.preventDefault();await endWind();try{el.releasePointerCapture(e.pointerId)}catch{}});el.addEventListener('pointercancel',endWind)};
 bindWind('#loopRew',-1);bindWind('#loopFf',1);
 const k=$('#scrubKnob');if(k){['contextmenu','dragstart','selectstart'].forEach(t=>k.addEventListener(t,e=>e.preventDefault()));k.addEventListener('pointerdown',e=>{if(e.button!==undefined&&e.button!==0)return;e.preventDefault();k.setPointerCapture?.(e.pointerId);beginKnobScrub(e)});k.addEventListener('pointermove',e=>{if(knobScrub.active){e.preventDefault();moveKnobScrub(e)}});k.addEventListener('pointerup',async e=>{e.preventDefault();await endKnobScrub();try{k.releasePointerCapture(e.pointerId)}catch{}});k.addEventListener('pointercancel',endKnobScrub);
   let wheelNorm=0,wheelTimer=0,wheelBusy=false;
   k.addEventListener('wheel',async e=>{e.preventDefault();e.stopPropagation();const delta=(e.deltaY<0?1:-1)*(e.shiftKey?.04:.12);wheelNorm=Math.max(-1,Math.min(1,wheelNorm+delta));
     if(!knobScrub.active&&!wheelBusy){wheelBusy=true;await beginKnobScrub({clientY:0});wheelBusy=false}
     if(knobScrub.active)await moveKnobScrub({clientY:-wheelNorm*85});
     clearTimeout(wheelTimer);wheelTimer=setTimeout(async()=>{if(knobScrub.active)await endKnobScrub();wheelNorm=0},190);
   },{passive:false});
 }
 const sk=$('#scrubSensKnob');if(sk){
   ['contextmenu','dragstart','selectstart'].forEach(t=>sk.addEventListener(t,e=>e.preventDefault()));
   let sensDrag=false,sensStartY=0,sensStart=0;
   const applySens=v=>{state.loop.scrubSensitivity=Math.max(-1,Math.min(1,v));setScrubSensVisual();saveRecovery()};
   sk.addEventListener('pointerdown',e=>{if(e.button!==undefined&&e.button!==0)return;e.preventDefault();sensDrag=true;sensStartY=e.clientY;sensStart=Number(state.loop.scrubSensitivity)||0;sk.setPointerCapture?.(e.pointerId);sk.classList.add('active')});
   sk.addEventListener('pointermove',e=>{if(!sensDrag)return;e.preventDefault();applySens(sensStart+(sensStartY-e.clientY)/90)});
   const endSens=e=>{if(!sensDrag)return;sensDrag=false;sk.classList.remove('active');try{sk.releasePointerCapture?.(e.pointerId)}catch{}};
   sk.addEventListener('pointerup',endSens);sk.addEventListener('pointercancel',endSens);
   sk.addEventListener('wheel',e=>{e.preventDefault();e.stopPropagation();const step=e.shiftKey?.025:.08;applySens((Number(state.loop.scrubSensitivity)||0)+(e.deltaY<0?step:-step))},{passive:false});
   sk.addEventListener('dblclick',e=>{e.preventDefault();applySens(0)});setScrubSensVisual();
 }
}
function splicePlaybackBuffer(buffer){
 if(!buffer||!ctx||state.loop.spliceOn===false)return buffer;
 const angle=state.loop.spliceAngle||45,q=Math.max(0,Math.min(1,(state.loop.spliceQualityAmount??50)/100));
 const mix=Math.max(0,Math.min(1,(state.loop.spliceMix??100)/100));
 if(mix<=0)return buffer;
 // RC61: RC60 velocity model retained; upper QUALITY range is longer/more extreme, with restored contact dropout and stronger 90° HF cut.
 // RC60: explicit tape-VELOCITY model. The audible signature is now dominated by
 // pre-roll drag -> head/capstan shock -> sticky snag/snap -> decaying flutter recovery.
 const sev=.025+.975*Math.pow(q,1.48),angleBoost=angle===90?1.24:1;
 let seed=(((Date.now()&0xffff)<<8)^((Math.random()*0x7fffffff)|0))>>>0||1;
 const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 const vary=a=>1+(rnd()*2-1)*a;
 const sr=buffer.sampleRate,len=buffer.length,out=ctx.createBuffer(buffer.numberOfChannels,len,sr);
 for(let c=0;c<buffer.numberOfChannels;c++)out.getChannelData(c).set(buffer.getChannelData(c));
 // GOOD is subtle; midpoint approximates a genuinely poor household-tape splice;
 // the final quarter is deliberately beyond realism for performance use.
 const upper=Math.pow(Math.max(0,(q-.48)/.52),1.35);
 const preSec=(.10+.20*sev+.24*upper)*vary(.18), postSec=(.13+.37*sev+.38*upper)*vary(.22);
 const preN=Math.max(16,Math.min(Math.floor(len*.25),Math.round(sr*preSec)));
 const postN=Math.max(16,Math.min(Math.floor(len*.30),Math.round(sr*postSec)));
 const preDrag=(.004+.047*Math.pow(sev,1.08)+.040*upper)*angleBoost*vary(.14); // 0.996 -> ~0.95 at bad
 const stallMax=(.010+.29*Math.pow(sev,1.65)+.18*upper)*angleBoost*vary(.15); // extreme bad can approach ~0.70
 const kickMax=(.006+.075*Math.pow(sev,1.45)+.055*upper)*angleBoost*vary(.14);
 const wowHz=.65+3.4*rnd(), flutterHz=28+48*rnd(), phase=rnd()*Math.PI*2, phase2=rnd()*Math.PI*2;
 for(let c=0;c<out.numberOfChannels;c++){
  const d=out.getChannelData(c),orig=buffer.getChannelData(c); let lp=orig[0];
  const sampleAt=x=>{x=((x%len)+len)%len;const j=Math.floor(x),f=x-j;return orig[j]*(1-f)+orig[(j+1)%len]*f};
  // RC66: mechanical speed sag/drag belongs to the perpendicular 90-degree splice.
  // A 45-degree splice can become rough/drop out toward BAD, but it does not slow the tape.
  let offset=0;
  if(angle===90) for(let k=0;k<preN;k++){
   const idx=len-preN+k,u=(k+1)/preN,e=Math.pow(u,1.65);
   const wow=(.001+.011*sev)*Math.sin(phase+2*Math.PI*wowHz*(k/sr))*e;
   const shudder=(.00025+.0038*sev)*Math.sin(phase2+2*Math.PI*flutterHz*(k/sr))*e*(.55+.45*rnd());
   const speed=Math.max(.58,1-preDrag*e+wow+shudder); offset+=(1-speed);
   let samp=sampleAt(idx-offset);
   lp=.84*lp+.16*samp; const dull=Math.min(.82,(.015+.34*sev)*e*angleBoost); samp=samp*(1-dull)+lp*dull;
   const dip=Math.min(.90,(.010+.30*sev+.24*upper)*e*angleBoost); const wet=samp*(1-dip);
   d[idx]=orig[idx]*(1-mix)+wet*mix;
  }
  // RC92: diagonal (45°) joins retain a short pre/post wow/flutter disturbance,
  // but deliberately avoid the pronounced mechanical speed sag reserved for 90°.
  if(angle===45){
   const nPre=Math.max(8,Math.round(sr*(.055+.11*sev))),nPost=Math.max(8,Math.round(sr*(.075+.16*sev)));
   for(let k=0;k<nPre;k++){const idx=len-nPre+k,u=(k+1)/nPre,e=Math.pow(u,1.4),off=(.15+1.35*sev)*Math.sin(phase+2*Math.PI*(3.2+5*sev)*(k/sr))*e+(.04+.42*sev)*Math.sin(phase2+2*Math.PI*flutterHz*(k/sr))*e;const wet=sampleAt(idx-off);d[idx]=orig[idx]*(1-mix)+wet*mix;}
   for(let k=0;k<nPost;k++){const idx=k,u=k/Math.max(1,nPost-1),dec=Math.exp(-4.5*u),off=(.18+1.55*sev)*Math.sin(phase+1.2+2*Math.PI*(2.7+4.2*sev)*(k/sr))*dec+(.05+.48*sev)*Math.sin(phase2+2*Math.PI*flutterHz*(k/sr))*dec;const wet=sampleAt(idx-off);d[idx]=orig[idx]*(1-mix)+wet*mix;}
  }
  // POST-SPLICE: first a sticky snag/stall, then a spring-back overshoot and a
  // 30-80 Hz flutter burst that decays as the loop tension settles.
  offset=0; lp=orig[0]; const chooseStall=rnd()<(.58+.25*sev);
  if(angle===90) for(let k=0;k<postN;k++){
   const idx=k,u=k/Math.max(1,postN-1),dec=Math.exp(-5.0*u);
   const snag=Math.exp(-Math.pow((u-.055)/.055,2));
   const snap=Math.exp(-Math.pow((u-.16)/.075,2));
   const shock=chooseStall?(-stallMax*snag+kickMax*.55*snap):(kickMax*snag-stallMax*.42*snap);
   const wow=(.001+.014*sev)*Math.sin(phase+1.7+2*Math.PI*(wowHz*.83)*(k/sr))*dec;
   const flutter=(.001+.018*sev)*Math.sin(phase2+2*Math.PI*flutterHz*(k/sr))*dec*(.72+.28*Math.sin(2*Math.PI*7.3*(k/sr)+phase));
   const speed=Math.max(.48,1+shock+wow+flutter); offset+=(1-speed);
   let samp=sampleAt(idx-offset);
   lp=.80*lp+.20*samp; const dull=Math.min(.90,(.02+.42*sev)*dec*angleBoost); samp=samp*(1-dull)+lp*dull;
   const dip=Math.min(.94,(.014+.38*sev+.28*upper)*dec*angleBoost); const wet=samp*(1-dip);
   d[idx]=orig[idx]*(1-mix)+wet*mix;
  }
  // RC61: restore the short physical head-contact dropout. It stays brief, but becomes
  // distinctly deeper toward BAD so it reads as lost head contact rather than a 'pffft'.
  const contactN=Math.max(4,Math.round(sr*((angle===90?.008:.004)+(angle===90?.018:.010)*sev+(angle===90?.018:.010)*upper)));
  for(let i=0;i<contactN;i++){
   const e=Math.sin(Math.PI*i/Math.max(1,contactN-1));
   const loss=Math.min(angle===90?.995:.92,(angle===90?((.10+.50*sev+.28*upper)*1.42):(.025+.42*Math.pow(q,1.55)+.30*upper))*e);
   let wet=d[i]*(1-loss);
   d[i]=orig[i]*(1-mix)+wet*mix;
  }
  // RC64 45-degree splice refinement: a well-made diagonal splice behaves like a tiny
  // progressive crossfade across the head gap. The crossfade is strongest/longest at
  // GOOD and fades away toward BAD, while the existing mechanical model remains intact.
  if(angle===45){
   const good=1-q,xfN=Math.max(2,Math.round(sr*(.0015+.0105*Math.pow(good,1.15))));
   const soften=.78*Math.pow(good,1.35);
   for(let i=0;i<xfN;i++){
    const t=i/Math.max(1,xfN-1),a=.5-.5*Math.cos(Math.PI*t),idx=i%len;
    const tail=orig[(len-xfN+i+len)%len],head=orig[idx];
    const cross=tail*(1-a)+head*a;
    d[idx]=d[idx]*(1-soften)+cross*soften;
   }
  }
  // 90°: restore the pronounced momentary high-frequency/head-contact cut. A short
  // moving-average low-pass makes the perpendicular join audibly duller than 45°.
  if(angle===90){
   const hfN=Math.max(contactN,Math.round(sr*(.010+.018*sev+.012*upper)));
   const taps=Math.max(2,Math.round(2+18*sev+18*upper));
   for(let i=0;i<hfN;i++){
    const e=Math.sin(Math.PI*i/Math.max(1,hfN-1)),idx=i%len; let sum=0,n=0;
    for(let j=0;j<taps;j++){let z=idx-j;if(z<0)z+=len;sum+=orig[z];n++;}
    const low=sum/Math.max(1,n),cut=Math.min(.96,(.22+.60*sev+.18*upper)*e);
    const wet=d[idx]*(1-cut)+low*cut; d[idx]=orig[idx]*(1-mix)+wet*mix;
   }
  }
  // 90°: separate low, soft pressure thud from the discontinuity pop.
  if(angle===90){const tn=Math.max(8,Math.round(sr*(.022+.034*sev)));for(let i=0;i<tn;i++){const t=i/(tn-1),env=Math.exp(-4.2*t),th=(.010+.105*Math.pow(sev,1.18))*Math.sin(2*Math.PI*(62+18*sev)*(i/sr))*env*mix;d[i]=Math.max(-1,Math.min(1,d[i]+th))}const pn90=Math.max(4,Math.round(sr*.0018)),pa90=(.006+.030*sev+.030*upper)*mix;for(let i=0;i<pn90;i++){const t=i/Math.max(1,pn90-1),pulse=(i<pn90*.20?1:-.18)*Math.exp(-8*t);d[i]=Math.max(-1,Math.min(1,d[i]+pa90*pulse))}}
  // Above 60%, add an increasingly audible non-tonal splice pop.
  if(q>.60){const p=Math.pow((q-.60)/.40,1.15),amp=p*(angle===90?.22:.15)*vary(.15)*mix,pn=Math.max(4,Math.round(sr*.0024));for(let i=0;i<pn;i++){const t=i/(pn-1),env=Math.exp(-7*t),pulse=i<pn*.22?1:-.22;d[i]=Math.max(-1,Math.min(1,d[i]+amp*env*pulse))}}
 }
 return out;
}
function applyEraseHeadPlayback(buffer,headPos){const mode=state.loop.eraseHead||'off';if(mode==='off'||!buffer||!ctx)return buffer;const sr=buffer.sampleRate,len=buffer.length;if(!len)return buffer;const out=ctx.createBuffer(buffer.numberOfChannels,len,sr);for(let c=0;c<buffer.numberOfChannels;c++)out.getChannelData(c).set(buffer.getChannelData(c));const gap=Math.max(1,Math.round(.12*sr)),end=Math.floor((headPos||0)*sr)%len,start=(end-gap+len)%len,factor=mode==='on'?0:.42;for(let c=0;c<out.numberOfChannels;c++){const d=out.getChannelData(c);for(let i=0;i<gap;i++){const idx=(start+i)%len;const edge=Math.min(1,i/Math.max(1,gap*.15),(gap-1-i)/Math.max(1,gap*.15));const amt=Math.max(0,Math.min(1,edge));d[idx]*=1-(1-factor)*amt;}}return out;}
function currentLoopRecordPosition(){const m=state.modules.loop,lim=Math.max(.001,m.duration||state.loop.length||60);return m.status==='loop-recording-paused'?(m.position||0):((loopRecordStartPos+(ctx.currentTime-loopRecordStart)*frsRate())%lim)}
function punchOutLoopRecording(){const m=state.modules.loop;if(m.status!=='loop-recording')return;const pos=currentLoopRecordPosition();finishLoopRecording(false,true,pos)}
function commitLoopSegmentForPause(){
 const m=state.modules.loop,recorded=loopFramesToBuffer();
 if(!recorded)return;
 const base=sosBaseBuffer||(isAudioBufferLike(m.buffer)?m.buffer:null);
 let result;
 if(state.loop.sos&&base)result=mixSOSPass(base,recorded);
 else result=makeTwoTrackBuffer(recorded,base);
 if(result){m.buffer=result;m.hasAudio=true;m.start=0;m.duration=Math.min(60,result.duration);state.loop.length=Math.max(1,m.duration);sosBaseBuffer=result;}
 loopFrames=[];
}
function pauseLoopRecording(){const m=state.modules.loop;if(m.status!=='loop-recording')return;const held=currentLoopRecordPosition();/* Commit only the tape that has actually passed the record head before freezing transport. This prevents resume from re-basing the pre-pause frames at the new position. */commitLoopSegmentForPause();m.position=held;clearTimeout(loopRecordTimer);loopRecordTimer=null;try{sosMonitorSrc?.stop()}catch{}try{sosMonitorSrc?.disconnect()}catch{}sosMonitorSrc=null;m.status='loop-recording-paused';refreshLoopTapeView(m.buffer,m.duration||state.loop.length);updateUI()}
function resumeLoopRecording(){const m=state.modules.loop;if(m.status!=='loop-recording-paused')return;loopFrames=[];loopRecordStartPos=m.position||0;loopRecordStart=ctx.currentTime;m.status='loop-recording';/* RC79: this is a true record resume after the fresh count-in; do not set/finalise the loop here. */sosBaseBuffer=m.hasAudio?m.buffer:sosBaseBuffer;if(m.hasAudio)restartSOSMonitor(m.buffer,m.duration||state.loop.length);const remain=Math.max(.01,((m.duration||state.loop.length||60)-loopRecordStartPos)/frsRate());loopRecordTimer=setTimeout(handleLoopPassEnd,remain*1000);if(state.loop.metronome)startMetro();updateUI()}
function finishLoopRecording(alreadyCommitted=false,continuePlaying=false,preservePosition=null){
 const m=state.modules.loop,base=sosBaseBuffer||(isAudioBufferLike(m.buffer)?m.buffer:null),wasSOS=!!state.loop.sos,overdub=loopFramesToBuffer();
 let result=alreadyCommitted?m.buffer:(state.loop.sos&&base?(overdub?mixSOSPass(base,overdub):base):(overdub?makeTwoTrackBuffer(overdub,base):m.buffer));
 const lim=Math.max(.001,m.duration||state.loop.length||result?.duration||0),stopPos=preservePosition??(lim?((loopRecordStartPos+(ctx.currentTime-loopRecordStart)*frsRate())%lim):0);/* RC88: ERASE HEAD is non-destructive and is never committed to recorded tape. */
 cleanupLoopRecording();loopFrames=[];sosBaseBuffer=null;
 /* Recording and monitoring use their own graph. Clear any stale playback generation before the newly committed tape is made playable. */
 disconnect();playbackGeneration++;
 if(!result){m.status='stopped';updateUI();return}
 const dur=Math.min(60,result.duration);state.loop.length=Math.max(1,dur);assignAudio('loop',result,0,dur,wasSOS?'LOOPBOX SOS OVERDUB':'LOOPBOX RECORDING',false);const lm=state.modules.loop;lm.position=Math.max(0,Math.min(dur,stopPos||0));lm.status='stopped';updateUI();if(continuePlaying)play(true);
}

function openPreferences(){
 const p=state.preferences||{};
 const html=`<h2>SETTINGS — PREFERENCES</h2><div class="prefGrid">
 <label>RECORD START <select id="prefRecordStart"><option value="one">ONE TOUCH</option><option value="two">TWO TOUCH</option></select></label>
 <label>COUNT-IN <select id="prefCountIn"><option value="on">ON</option><option value="off">OFF</option></select></label>
 <label>COUNT-IN LENGTH <select id="prefCountBars"><option value="1">1 BAR</option><option value="2">2 BARS</option></select></label>
 <label>COUNT-IN METER <select id="prefCountMeter"><option value="4">4/4</option><option value="3">3/4</option></select></label>
 <label>DEFAULT TEMPO <input id="prefTempo" type="number" min="30" max="240" value="${Math.round(p.defaultTempo||80)}"> BPM</label>
 <label>METRONOME DEFAULT <select id="prefMetro"><option value="off">OFF</option><option value="on">ON</option></select></label>
 <label>METRONOME VOLUME <input id="prefMetroVol" type="range" min="0" max="100" value="${p.metronomeVol??50}"></label>
 <label>RECORD MODE <select id="prefRecordMode"><option value="onepass">ONE PASS</option><option value="continuous">CONTINUOUS</option></select></label>
 <label>SCRUB REC DEFAULT <select id="prefScrub"><option value="on">ON</option><option value="off">OFF</option></select></label>
 <label>RAMP DEFAULT <select id="prefRamp"><option value="off">OFF</option><option value="short">SHORT</option><option value="long">LONG</option></select></label></div><div><button data-act="save">SAVE</button><button data-act="cancel">CANCEL</button></div>`;
 modal(html,{save:()=>{p.recordStart=$('#prefRecordStart').value;p.countIn=$('#prefCountIn').value==='on';p.countBars=+$('#prefCountBars').value;p.countMeter=+$('#prefCountMeter').value;p.defaultTempo=Math.max(30,Math.min(240,+$('#prefTempo').value||80));p.metronomeDefault=$('#prefMetro').value==='on';p.metronomeVol=+$('#prefMetroVol').value;p.recordMode=$('#prefRecordMode').value;p.scrubRecDefault=$('#prefScrub').value==='on';p.rampDefault=$('#prefRamp').value||'short';state.preferences=p;try{localStorage.setItem('sfPreferences',JSON.stringify(p))}catch{}closeModal();updateUI()},cancel:closeModal});
 setTimeout(()=>{$('#prefRecordStart').value=p.recordStart||'one';$('#prefCountIn').value=p.countIn===false?'off':'on';$('#prefCountBars').value=String(p.countBars||1);$('#prefCountMeter').value=String(p.countMeter||4);$('#prefMetro').value=p.metronomeDefault?'on':'off';$('#prefRecordMode').value=p.recordMode||'onepass';$('#prefScrub').value=p.scrubRecDefault===false?'off':'on';$('#prefRamp').value=p.rampDefault||'short'},0)
}
function loadPreferences(){try{const x=JSON.parse(localStorage.getItem('sfPreferences')||'null');if(x)state.preferences={...state.preferences,...x}}catch{}const p=state.preferences;state.loop.bpm=p.defaultTempo||80;state.loop.metronome=!!p.metronomeDefault;state.loop.metronomeVol=p.metronomeVol??50;state.loop.recordMode=p.recordMode||'onepass';state.loop.scrubRec=p.scrubRecDefault!==false;state.loop.rampMode=p.rampDefault||'short';state.loop.reverse=false}
let sfTestRackInput=null;
window.__SF_TEST__={
 snapshot:()=>JSON.parse(JSON.stringify({active:state.active,osc:{...state.osc,performanceLanes:state.osc.performanceLanes},loop:state.loop,workingLoop:FactoryWorkingLoop.snapshot(state.workingLoop),master:state.master})),
 installOscBuffer:async(duration=1)=>{await ensureCtx();const frames=Math.max(1,Math.round(ctx.sampleRate*duration)),buffer=ctx.createBuffer(2,frames,ctx.sampleRate);for(let c=0;c<2;c++){const data=buffer.getChannelData(c);for(let i=0;i<frames;i++)data[i]=Math.sin(i/ctx.sampleRate*Math.PI*2*(c?330:220))*.1}assignAudio('osc',buffer,0,duration,'TEST LOOP',true);return true},
 setOscPhase:phase=>{const m=state.modules.osc;m.status='stopped';m.position=OscPerformance.normalizePhase(phase)*(m.duration||1);refreshOscView(true)},
 appendLaneEvent:(lane,event,phase)=>{const m=state.modules.osc,prior=m.position;m.position=OscPerformance.normalizePhase(phase)*(m.duration||1);oscCaptureEvent(lane,event);m.position=prior;refreshOscView(true)},
 characterizeBipolar:()=>{const rack=state.modules.osc.rack,prior=rack.delay;state.osc.depth.delay=100;state.osc.fxOn.delay=true;rack.delay=50;oscModBase=null;oscGestureStarted=performance.now()-2000;oscApplyGesture(.8,0);const high=rack.delay;rack.delay=50;oscModBase=null;oscGestureStarted=performance.now()-2000;oscApplyGesture(-.8,0);const low=rack.delay;oscModBase=null;rack.delay=prior;return {high,low}},
 markCommonRack:async()=>{await ensureCtx();sfTestRackInput=buildGraph();return true},
 commonRackUnchanged:()=>!!sfTestRackInput&&nodes.input===sfTestRackInput,
 sourceOnlyDisconnect:()=>{disconnect();return true},
 sharedRackStages:()=>[...SoundFactoryRack.STAGE_ORDER],
 fullRenderDuration:(duration,tail=FULL_COMMIT_TAIL_SECONDS)=>SoundFactoryRack.fullRenderDuration(duration,tail),
 workspaceSnapshot:()=>JSON.parse(JSON.stringify(state.workspaces)),
 showLongSourceChoice:async()=>{await ensureCtx();const buffer=ctx.createBuffer(2,Math.ceil(ctx.sampleRate*61),ctx.sampleRate);longSourceChoice('loop',buffer,0,61,'LONG TEST.wav',true);return true},
 showDroneAssignments:()=>{chooseDroneTracks(()=>{},'TEST ASSIGNMENT');return true}
};
loadPreferences();

init();

// RC72: restore the normal Loopbox playback reader after recording; captured scrub layer is mixed non-destructively.

// RC74: stable continuous-reader scrub engine; scrub capture temporarily suspended while playback stability is verified.
// RC75: reverse playback gate lifetime uses distance to the reverse splice boundary, preventing silence after reverse scrub handoff.
// RC76: SCRUB REC restored as a non-destructive baked performance layer; transport buttons suppress browser long-press selection.

// RC77: ERASE SCRUB refreshes active playback immediately; Loopbox EDIT preview is centred to both outputs; input peak LEDs added; SET LOOP installs a 1–60s empty tape before recording.

// RC78: one-touch/two-touch recording preferences, configurable count-in (on/off, 1/2 bar, 4/4 or 3/4), live armed/paused input metering, Loopbox Speed Mod ±12.5%, and Mic/Speaker Character controls.
// RC79: recording pause/resume retains record mode; live Speed Mod; Panasonic RQ-319-calibrated Mic/Speaker Character; single-level tape UNDO.

// RC83: stable RC79 transport baseline with a fresh recovery namespace; empty/fresh Loopbox restore sanitises reverse and transient record-from-playing state so stale RC74-era transport state cannot leak into this build.

// RC83: REW/FF are conventional hold-to-wind controls; REVERSE is dedicated/latching; SCRUB is a spring-return bipolar knob with SCRUB REC capture.

// RC84: progressive relative spring scrub, smoothed rate transitions, live SCRUB MIX refresh, and mouse-wheel support for all range sliders.
// RC85: audible non-recording REW/FF wind and mouse-wheel spring scrub.
// RC86: SCRUB SENS control; centre preserves RC85 response, left lowers sensitivity, right raises it.

// RC85: FF/REW use audible non-recording tape cue; spring SCRUB knob accepts mouse-wheel gestures.

// RC87: REW/FF now advance the master tape position while audible; scrub direction handoffs use fade + hysteresis to suppress crackles.

// RC88: all current rotary knobs use vertical click-drag + wheel + double-click reset; ERASE HEAD is playback-only/non-destructive.

// RC89: scrub playback-rate automation now holds the instantaneous AudioParam value before each new target; direction handoffs use a longer zero-gain window to suppress digital discontinuities heard in the supplied scrub video.

// RC90: isolated scrub-capture staging, edge-crossfaded capture blocks, and matched transport/audio rate limits prevent sustained extreme scrub from poisoning later clean passes.
// RC91: conservative adaptive smoothing only in the high-sensitivity/extreme-rate region reduces the remaining edge crackles without changing the approved normal scrub response.
// RC93: restore splicePlaybackBuffer to the normal Loopbox playback path; erase-head remains a separate playback-only layer.
// RC92: SET LOOP preserves/pads audio or opens a shared crop selector when shortening; UNDO restores prior length/audio; splice controls hot-refresh immediately; 45° pre/post flutter restored; scrub response rolled back to RC90 baseline.

// RC94: true reverse-audio transport from the current tape position; ERASE HEAD and SPLICE are independent/composable playback layers.

// RC96: SHORTEN LOOP commit path rebuilt with direct capture-phase controls and atomic buffer replacement; original loop remains untouched if crop construction fails.
// RC97: fixed SHORTEN LOOP crop-buffer construction using guarded direct Float32Array channel copies; preserves atomic failure protection.
// RC95: SHORTEN LOOP KEEP/CLEAR commit controls fixed; TRACK BALANCE moved from Tape-O-Scope to the Loopbox front panel.

// RC98: deep-dive Loopbox stabilisation — fresh AudioBuffer-safe recovery/undo; self-contained physical Loopbox tape buffers; one signed transport clock for forward/reverse/FRS/Speed Mod; deterministic scrub handback; LOOP OFF end-stop; shared position-preserving layer refresh; SET LOOP physical tape respected during first recording.

// RC99: immediate SET/CLEAR visual refresh; Tape-O-Scope motor RAMP (2s PLAY/STOP, 0.5s PAUSE); two non-destructive per-track REVERSE controls with fixed shared splice/erase positions.

// RC100: three-state tape motor ramp (OFF/SHORT/LONG), preference default SHORT, click-safe ramp endpoints, and synchronized wireframe reel/tape/head/splice mechanism.
// RC101: mechanism clock follows the authoritative Loopbox transport on first PLAY and after ramps; splice is a short blue segment of the tape path.

// RC102: D84M donor DSP transplanted behind the existing SF shell controls for Character, Tape Type, Tremolo, Delay, Reverb and Width; SF-only/new sections remain unchanged.

// RC103: global Master Tone/Volume/Mute (Volume default 50%); common rack/UI order and live graph are Tape Type -> Tape Condition (Gain/Comp/Sat) -> Character -> Effects -> Master; per-effect ON/OFF toggles added; Loopbox splice/erase/ramp originate in the module before the common rack; SEND/EXPORT preparation prints global Master Tone/Volume; Mute remains a live global output control.

// RC104: persistent common FX rack. STOP/PAUSE/scrub/splice/loop source restarts disconnect only the module source; Delay and Reverb tails remain alive and decay naturally through Phaser/Width and Master.

// RC108: transport recovery sanitises stale PLAYING/RECORDING states so PLAY always has a live source; first PLAY initializes motion-gated tape DSP before source start; Field Recorder RTZ stops and returns to 00:00.
// RC107: Degraded/Worn dropouts softened and made channel-selective (stereo/left/right) with rounded envelopes; detached crack/tick bursts removed. Tape-motion artifacts (Tape Condition surface noise/dropouts/print-through, Hiss and W&F/source modulation) are active only while tape is moving; AGE hum remains persistent.
// RC106: Gain/Comp/Sat moved electrically and visually into Tape Type; Tape Condition renamed NEW/WORN/DEGRADED and rebuilt with bounded stochastic HF loss, dropouts, surface noise, print-through and pitch instability.
// RC105: Tape Type retuned to preserve a deliberately obvious Normal/Chrome/Metal contrast while following cassette-style HF extension, hiss and headroom relationships.

// RC109: fixed RC107/108 transport regression by removing unsupported ChannelSplitterNode property writes from Tape Condition graph construction. Independent L/R dropout gains remain intact; Field Recorder RTZ preserved.

// RC111: Phaser rebuilt as stereo four-stage Nebulous-inspired circuit: very slow sweep, Width ~7/10, strong Feedback ~10/10, independent L/R offsets and slow random analogue-style wander. PHASER remains mix-only; FRS + Speed Override stay deliberately slow.

// RC112: Tape Condition fixed output trims changed to NEW 0 dB / WORN -2 dB / DEGRADED -4 dB. SF shell rack now spans full width beneath a shortened upper navigation column.

// RC115: D84M CRT structure revised around one merged DRONE CONTROLS page plus permanent small-CRT TRACK LEVELS / FX SCOPE pages. Restores X-FADE 1/2/3, LOOP/1/RND frequency controls, full Auto Mix intensity/speed controls and FLIGHT faders; SEND/LOAD assignment is one CH1-CH4 target. RC113 shell/common rack remains untouched.
// RC114: First D84M Sound Factory wireframe: navigable CRT/physical controls, four-track shared tape display, common-rack Auto Mix/game ownership demo, TV/soundscape loader omitted. RC113 shell geometry preserved.
// RC113: Phaser sweep shifted lower and wet-path top end/resonance softened for a warmer, less metallic Nebulous-style sound. Upper sidebar now has a full boundary box and the SETTINGS/LOAD/SEND TO/EXPORT cluster is raised slightly above the rack.

// RC123: RC122 latch/splice/filter-level fixes retained. Filter cutoff, resonance, bypass, model and blend are now captured by REC PERFORMANCE. FILTER BLEND is a parallel dry/wet path, leaving the original loop untouched.

// RC125: scope gestures now have attack/spring-return visual behaviour and are captured by REC PERFORMANCE. Oscillatron tape motion and splice advance in reel-correct direction; splice is drawn inline with the tape.

// RC127: Oscillatron lock-down pass. Added WAVE TIME between Attack/Release. AUTO preserves captured gesture duration; manual TIME stretches/compresses recorded scope gesture playback to 0.25–10 s while still passing through live Attack/Release envelope behaviour.
// RC128: Oscillatron scope modulation is now bipolar around the shared SF rack baseline. Right/up gestures raise enabled FX; left/down gestures lower them, with per-effect depth, global sensitivity/blend, clamping, Attack and Release preserved for live and recorded playback.
