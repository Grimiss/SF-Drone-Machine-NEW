(function(root,factory){
 const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;root.SoundFactoryRack=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 const DSP=typeof require==='function'?require('./track-character.js'):globalThis.TrackCharacterDSP;
 const STAGE_ORDER=Object.freeze(['module','tapeType','tapeCondition','character','machineCharacter','tremolo','delay','reverb','phaser','width','master']);
 function fullRenderDuration(sourceDuration,tailSeconds=4){const source=Math.max(0,Math.min(60,Number(sourceDuration)||0)),tail=Math.max(0,Number(tailSeconds)||0);return Math.min(60,source+tail)}
 function create({context,destination=context.destination,assets={},makeShaperCurve,makeImpulse,random=Math.random,scheduleWander=true}={}){
  if(!context||!destination)throw new TypeError('Audio context and destination are required');
  if(typeof makeShaperCurve!=='function'||typeof makeImpulse!=='function')throw new TypeError('Rack curve and impulse factories are required');

 // RC103 Sound Factory common rack signal flow:
 // MODULE OUTPUT -> TAPE TYPE (GAIN/COMP/SAT) -> TAPE CONDITION -> CHARACTER
 // -> EFFECTS (TREMOLO/DELAY/REVERB/PHASER/WIDTH) -> GLOBAL MASTER.
 // Module-specific Mic/Speaker Character remains part of the module output before the common rack.
 const input=context.createGain();

 // Global Machine Character is constructed after the existing AGE/Character stage.
 // ----- D84M CHARACTER donor -----
 const ageLow=context.createBiquadFilter(),ageMid=context.createBiquadFilter(),ageHigh=context.createBiquadFilter(),characterOutput=context.createGain();
 ageLow.type='lowshelf';ageLow.frequency.value=180;
 ageMid.type='peaking';ageMid.frequency.value=900;ageMid.Q.value=.7;
 ageHigh.type='highshelf';ageHigh.frequency.value=4200;
 const ageNoiseGain=context.createGain(),hissGain=context.createGain();ageNoiseGain.gain.value=0;hissGain.gain.value=0;
 ageLow.connect(ageMid);ageMid.connect(ageHigh);ageHigh.connect(characterOutput);
 ageNoiseGain.connect(ageLow);hissGain.connect(characterOutput);
 let ageNoiseSource=null,hissSource=null;
 if(assets.ageNoise){ageNoiseSource=context.createBufferSource();ageNoiseSource.buffer=assets.ageNoise;ageNoiseSource.loop=true;ageNoiseSource.loopStart=0;ageNoiseSource.loopEnd=assets.ageNoise.duration;ageNoiseSource.connect(ageNoiseGain);ageNoiseSource.start()}
 if(assets.hiss){hissSource=context.createBufferSource();hissSource.buffer=assets.hiss;hissSource.loop=true;hissSource.loopStart=0;hissSource.loopEnd=assets.hiss.duration;hissSource.connect(hissGain);hissSource.start()}
 // D84M W&F is true playback-rate modulation rather than a short-delay imitation.
 const wfBase=[.37,.61,5.2,6.7],wfOscillators=[],wfDepths=[];
 wfBase.forEach(f=>{const o=context.createOscillator(),g=context.createGain();o.type='sine';o.frequency.value=f;g.gain.value=0;o.connect(g);o.start();wfOscillators.push(o);wfDepths.push(g)});

 // ----- RC106 TAPE TYPE + FORMULATION DRIVE -----
 // Tape Type is the magnetic formulation. Its tonal/headroom/saturation behaviour is
 // upstream of physical Tape Condition, and the whole formulation stage follows the Tape Type bypass.
 const typeLow=context.createBiquadFilter(),typeHigh=context.createBiquadFilter();
 typeLow.type='lowshelf';typeLow.frequency.value=180;
 typeHigh.type='lowpass';typeHigh.frequency.value=20000;typeHigh.Q.value=.5;
 input.connect(typeLow);typeLow.connect(typeHigh);

 const tapeDry=context.createGain(),tapeWet=context.createGain(),tapeSum=context.createGain();
 const tapeInput=context.createGain(),tapeComp=context.createDynamicsCompressor(),tapeSat=context.createWaveShaper(),tapeMakeup=context.createGain(),tapeAnalyser=context.createAnalyser();
 tapeAnalyser.fftSize=256;tapeSat.oversample='2x';
 typeHigh.connect(tapeDry);tapeDry.connect(tapeSum);
 typeHigh.connect(tapeInput);tapeInput.connect(tapeComp);tapeComp.connect(tapeSat);tapeSat.connect(tapeMakeup);tapeMakeup.connect(tapeWet);tapeWet.connect(tapeSum);
 tapeSum.connect(tapeAnalyser);

 // ----- RC106 TAPE CONDITION -----
 // NEW is effectively transparent. WORN and DEGRADED add stochastic physical damage:
 // moving HF loss, random dropouts/channel imbalance, surface noise, print-through and
 // independent transport instability. Events are deliberately non-periodic and do not repeat with the loop.
 const condDry=context.createGain(),condWet=context.createGain(),condSum=context.createGain(),condTrim=context.createGain();
 const condHp=context.createBiquadFilter(),condLp=context.createBiquadFilter(),condDrive=context.createWaveShaper(),condSplit=context.createChannelSplitter(2),condDropL=context.createGain(),condDropR=context.createGain(),condMerge=context.createChannelMerger(2),condPan=context.createStereoPanner();
 // Keep ChannelSplitterNode browser defaults. Its channelCount/mode/interpretation are constrained
 // properties in some Web Audio implementations; forcing them can throw during graph construction
 // and leave PLAY apparently stuck before the source reaches the rack.
 const condAnalyser=context.createAnalyser();condAnalyser.fftSize=128;
 const condNoiseFilter=context.createBiquadFilter(),condNoiseGain=context.createGain(),condPrintDelay=context.createDelay(.8),condPrintGain=context.createGain();
 condHp.type='highpass';condHp.frequency.value=20;condHp.Q.value=.5;
 condLp.type='lowpass';condLp.frequency.value=20000;condLp.Q.value=.55;
 condDrive.curve=makeShaperCurve(0);condDrive.oversample='2x';condDropL.gain.value=1;condDropR.gain.value=1;condPan.pan.value=0;
 condNoiseFilter.type='bandpass';condNoiseFilter.frequency.value=5200;condNoiseFilter.Q.value=.45;condNoiseGain.gain.value=0;
 condPrintDelay.delayTime.value=.19;condPrintGain.gain.value=0;
 tapeSum.connect(condDry);condDry.connect(condSum);
 tapeSum.connect(condHp);condHp.connect(condLp);condLp.connect(condDrive);
 condDrive.connect(condSplit);condSplit.connect(condDropL,0);condSplit.connect(condDropR,1);condDropL.connect(condMerge,0,0);condDropR.connect(condMerge,0,1);condMerge.connect(condPan);condPan.connect(condWet);condWet.connect(condSum);
 tapeSum.connect(condAnalyser);condLp.connect(condPrintDelay);condPrintDelay.connect(condPrintGain);condPrintGain.connect(condSum);
 // generated broadband surface noise; shaped and level-modulated by the stochastic condition engine
 const condNoiseBuffer=context.createBuffer(1,context.sampleRate*2,context.sampleRate),condNoiseData=condNoiseBuffer.getChannelData(0);
 for(let i=0;i<condNoiseData.length;i++)condNoiseData[i]=random()*2-1;
 const condNoiseSource=context.createBufferSource();condNoiseSource.buffer=condNoiseBuffer;condNoiseSource.loop=true;condNoiseSource.connect(condNoiseFilter);condNoiseFilter.connect(condNoiseGain);condNoiseGain.connect(condSum);condNoiseSource.start();
 // random condition drift is added directly to each recreated source playbackRate.
 const conditionDriftSource=context.createConstantSource(),conditionDriftGain=context.createGain();conditionDriftSource.offset.value=1;conditionDriftGain.gain.value=0;conditionDriftSource.connect(conditionDriftGain);conditionDriftSource.start();
 const conditionWowOsc=context.createOscillator(),conditionWowDepth=context.createGain(),conditionFlutterOsc=context.createOscillator(),conditionFlutterDepth=context.createGain();
 conditionWowOsc.type='sine';conditionWowOsc.frequency.value=.35;conditionWowDepth.gain.value=0;conditionFlutterOsc.type='sine';conditionFlutterOsc.frequency.value=5.5;conditionFlutterDepth.gain.value=0;conditionWowOsc.connect(conditionWowDepth);conditionFlutterOsc.connect(conditionFlutterDepth);conditionWowOsc.start();conditionFlutterOsc.start();
 condSum.connect(condTrim);condTrim.connect(ageLow);
 // ----- D84M TREMOLO donor -----
 const tremoloInput=context.createGain(),tremoloSplitter=context.createChannelSplitter(2),tremoloMerger=context.createChannelMerger(2);
 const tremoloGainLeft=context.createGain(),tremoloGainRight=context.createGain(),tremoloWet=context.createGain();
 const tremoloOscLeft=context.createOscillator(),tremoloOscRight=context.createOscillator(),tremoloDepthLeft=context.createGain(),tremoloDepthRight=context.createGain();
 const tremoloDriftOsc=context.createOscillator(),tremoloDriftLeft=context.createGain(),tremoloDriftRight=context.createGain();
 tremoloGainLeft.gain.value=1;tremoloGainRight.gain.value=1;tremoloWet.gain.value=1;
 tremoloOscLeft.type='sine';tremoloOscRight.type='sine';tremoloDriftOsc.type='sine';tremoloDriftOsc.frequency.value=.018;
 const machineMic=DSP.createProcessor(context,characterOutput,'mic',makeShaperCurve);
 const machineSpeaker=DSP.createProcessor(context,machineMic.output,'speaker',makeShaperCurve);
 machineSpeaker.output.connect(tremoloInput);tremoloInput.connect(tremoloSplitter);
 tremoloSplitter.connect(tremoloGainLeft,0);tremoloSplitter.connect(tremoloGainRight,1);
 tremoloGainLeft.connect(tremoloMerger,0,0);tremoloGainRight.connect(tremoloMerger,0,1);tremoloMerger.connect(tremoloWet);
 tremoloOscLeft.connect(tremoloDepthLeft);tremoloDepthLeft.connect(tremoloGainLeft.gain);
 tremoloOscRight.connect(tremoloDepthRight);tremoloDepthRight.connect(tremoloGainRight.gain);
 tremoloDriftOsc.connect(tremoloDriftLeft);tremoloDriftOsc.connect(tremoloDriftRight);tremoloDriftLeft.connect(tremoloDepthLeft.gain);tremoloDriftRight.connect(tremoloDepthRight.gain);
 tremoloOscLeft.start();tremoloOscRight.start();tremoloDriftOsc.start();

 // ----- D84M DELAY donor -----
 const delayInput=context.createGain(),delayDry=context.createGain(),delayWet=context.createGain(),delaySplitter=context.createChannelSplitter(2),delayMerger=context.createChannelMerger(2);
 const delayLeft=context.createDelay(2),delayRight=context.createDelay(2),delayFeedbackLeft=context.createGain(),delayFeedbackRight=context.createGain(),delayFilterLeft=context.createBiquadFilter(),delayFilterRight=context.createBiquadFilter();
 const delayDriftOsc=context.createOscillator(),delayDriftLeft=context.createGain(),delayDriftRight=context.createGain();
 delayFilterLeft.type='lowpass';delayFilterRight.type='lowpass';delayFilterLeft.Q.value=.4;delayFilterRight.Q.value=.4;delayDry.gain.value=1;delayWet.gain.value=0;delayDriftOsc.type='sine';delayDriftOsc.frequency.value=.012;
 tremoloWet.connect(delayInput);delayInput.connect(delayDry);delayInput.connect(delaySplitter);
 delaySplitter.connect(delayLeft,0);delaySplitter.connect(delayRight,1);delayLeft.connect(delayFilterLeft);delayRight.connect(delayFilterRight);
 delayFilterLeft.connect(delayMerger,0,0);delayFilterRight.connect(delayMerger,0,1);delayMerger.connect(delayWet);
 delayFilterLeft.connect(delayFeedbackLeft);delayFilterRight.connect(delayFeedbackRight);delayFeedbackLeft.connect(delayLeft);delayFeedbackRight.connect(delayRight);
 delayDriftOsc.connect(delayDriftLeft);delayDriftOsc.connect(delayDriftRight);delayDriftLeft.connect(delayLeft.delayTime);delayDriftRight.connect(delayRight.delayTime);delayDriftOsc.start();

 // ----- D84M REVERB donor -----
 const reverbInput=context.createGain(),reverbDry=context.createGain(),reverbWet=context.createGain(),reverbNode=context.createConvolver(),reverbLow=context.createBiquadFilter(),reverbMid=context.createBiquadFilter(),reverbHigh=context.createBiquadFilter(),reverbSum=context.createGain();
 reverbNode.normalize=true;if(assets.reverb)reverbNode.buffer=assets.reverb;else reverbNode.buffer=makeImpulse(context,2.4,2.4,random);
 reverbLow.type='lowshelf';reverbLow.frequency.value=180;reverbMid.type='peaking';reverbMid.frequency.value=900;reverbMid.Q.value=.75;reverbHigh.type='highshelf';reverbHigh.frequency.value=4200;
 delayDry.connect(reverbInput);delayWet.connect(reverbInput);reverbInput.connect(reverbDry);reverbInput.connect(reverbNode);reverbNode.connect(reverbLow);reverbLow.connect(reverbMid);reverbMid.connect(reverbHigh);reverbHigh.connect(reverbWet);reverbDry.connect(reverbSum);reverbWet.connect(reverbSum);

 // RC113 PHASER: warmer, darker Nebulous-inspired stereo four-stage phaser.
 // Fixed character follows the user's pedal setting: very slow Speed, Width ~7/10, Feedback ~10/10.
 // The front-panel PHASER control remains dry/wet mix only; FRS + Speed Override scale a deliberately slow rate range.
 const phDry=context.createGain(),phWet=context.createGain(),phSum=context.createGain(),phWarmLP=context.createBiquadFilter(),phWarmShelf=context.createBiquadFilter(),split=context.createChannelSplitter(2),merge=context.createChannelMerger(2);
 const phInL=context.createGain(),phInR=context.createGain(),phFeedbackL=context.createGain(),phFeedbackR=context.createGain();
 const phStagesL=Array.from({length:4},()=>context.createBiquadFilter()),phStagesR=Array.from({length:4},()=>context.createBiquadFilter());
 const phBaseL=[245,405,675,1110],phBaseR=[258,426,704,1160];
 phStagesL.forEach((f,i)=>{f.type='allpass';f.Q.value=.62;f.frequency.value=phBaseL[i]});
 phStagesR.forEach((f,i)=>{f.type='allpass';f.Q.value=.65;f.frequency.value=phBaseR[i]});
 // RC113 warmth: move the sweep down into the low-mid/mid range and roll the wet path off earlier for a softer, syrupier analogue swirl.
 phWarmLP.type='lowpass';phWarmLP.frequency.value=4600;phWarmLP.Q.value=.35;phWarmShelf.type='highshelf';phWarmShelf.frequency.value=2200;phWarmShelf.gain.value=-4.2;
 const phOscL=context.createOscillator(),phOscR=context.createOscillator(),phDepthL=context.createGain(),phDepthR=context.createGain();
 const phDriftL=context.createOscillator(),phDriftR=context.createOscillator(),phDriftDepthL=context.createGain(),phDriftDepthR=context.createGain();
 phOscL.type='sine';phOscR.type='sine';phDriftL.type='sine';phDriftR.type='sine';
 phOscL.frequency.value=.055;phOscR.frequency.value=.049;phDepthL.gain.value=198;phDepthR.gain.value=186;
 phDriftL.frequency.value=.0073;phDriftR.frequency.value=.0059;phDriftDepthL.gain.value=18;phDriftDepthR.gain.value=22;
 reverbSum.connect(phDry);phDry.connect(phSum);reverbSum.connect(split);split.connect(phInL,0);split.connect(phInR,1);
 phInL.connect(phStagesL[0]);phInR.connect(phStagesR[0]);for(let i=0;i<3;i++){phStagesL[i].connect(phStagesL[i+1]);phStagesR[i].connect(phStagesR[i+1])}
 phStagesL[3].connect(phFeedbackL);phFeedbackL.connect(phInL);phStagesR[3].connect(phFeedbackR);phFeedbackR.connect(phInR);
 phStagesL[3].connect(merge,0,0);phStagesR[3].connect(merge,0,1);merge.connect(phWarmLP);phWarmLP.connect(phWarmShelf);phWarmShelf.connect(phWet);phWet.connect(phSum);
 phOscL.connect(phDepthL);phOscR.connect(phDepthR);phDriftL.connect(phDriftDepthL);phDriftR.connect(phDriftDepthR);
 phStagesL.forEach((f,i)=>{const scale=[.72,.90,1.08,1.28][i],g=context.createGain(),d=context.createGain();g.gain.value=scale;d.gain.value=scale;phDepthL.connect(g);g.connect(f.frequency);phDriftDepthL.connect(d);d.connect(f.frequency)});
 phStagesR.forEach((f,i)=>{const scale=[.74,.92,1.05,1.25][i],g=context.createGain(),d=context.createGain();g.gain.value=scale;d.gain.value=scale;phDepthR.connect(g);g.connect(f.frequency);phDriftDepthR.connect(d);d.connect(f.frequency)});
 phFeedbackL.gain.value=.62;phFeedbackR.gain.value=.60;phOscL.start();phOscR.start();phDriftL.start();phDriftR.start();
 // Very slow irregular analogue-style wander: tiny independent changes in L/R sweep depth and feedback.
 const phaserWander=()=>{if(!graph||!graph.phDepthL)return;const t=context.currentTime,span=7+random()*9;graph.phDepthL.gain.setTargetAtTime(188+random()*25,t,span);graph.phDepthR.gain.setTargetAtTime(176+random()*24,t,span);graph.phFeedbackL.gain.setTargetAtTime(.59+random()*.045,t,span);graph.phFeedbackR.gain.setTargetAtTime(.57+random()*.045,t,span);setTimeout(phaserWander,(9000+random()*12000))};
 if(scheduleWander)setTimeout(phaserWander,9000);

 // ----- D84M WIDTH donor -----
 const widthInput=context.createGain(),widthDry=context.createGain(),widthWet=context.createGain(),widthDelayLeft=context.createDelay(.1),widthDelayRight=context.createDelay(.1);
 const widthLFOL=context.createOscillator(),widthLFOR=context.createOscillator(),widthLFOGainL=context.createGain(),widthLFOGainR=context.createGain(),widthPanL=context.createStereoPanner(),widthPanR=context.createStereoPanner();
 const widthLow=context.createBiquadFilter(),widthMid=context.createBiquadFilter(),widthHigh=context.createBiquadFilter(),widthSum=context.createGain();
 widthLow.type='lowshelf';widthLow.frequency.value=180;widthMid.type='peaking';widthMid.frequency.value=900;widthMid.Q.value=.75;widthHigh.type='highshelf';widthHigh.frequency.value=4200;
 widthLFOL.type='sine';widthLFOR.type='sine';widthDry.gain.value=1;widthWet.gain.value=0;
 phSum.connect(widthInput);widthInput.connect(widthDry);widthInput.connect(widthDelayLeft);widthInput.connect(widthDelayRight);
 widthLFOL.connect(widthLFOGainL);widthLFOR.connect(widthLFOGainR);widthLFOGainL.connect(widthDelayLeft.delayTime);widthLFOGainR.connect(widthDelayRight.delayTime);
 widthDelayLeft.connect(widthPanL);widthDelayRight.connect(widthPanR);widthPanL.connect(widthWet);widthPanR.connect(widthWet);widthWet.connect(widthLow);widthLow.connect(widthMid);widthMid.connect(widthHigh);widthDry.connect(widthSum);widthHigh.connect(widthSum);
 widthLFOL.start();widthLFOR.start();

 // MASTER: unchanged Sound Factory tone/volume/mute stage.
 widthSum.connect(masterTone);masterTone.connect(master);master.connect(destination);
 const graph={...machineMic,...machineSpeaker,machineMic,machineSpeaker,input,ageLow,ageMid,ageHigh,characterOutput,ageNoiseGain,hissGain,ageNoiseSource,hissSource,wfOscillators,wfDepths,wfBase,typeLow,typeHigh,tapeDry,tapeWet,tapeSum,tapeInput,tapeComp,tapeSat,tapeMakeup,tapeAnalyser,condDry,condWet,condSum,condTrim,condHp,condLp,condDrive,condSplit,condDropL,condDropR,condMerge,condPan,condAnalyser,condNoiseFilter,condNoiseGain,condNoiseSource,condPrintDelay,condPrintGain,conditionDriftSource,conditionDriftGain,conditionWowOsc,conditionWowDepth,conditionFlutterOsc,conditionFlutterDepth,tremoloInput,tremoloSplitter,tremoloMerger,tremoloGainLeft,tremoloGainRight,tremoloWet,tremoloOscLeft,tremoloOscRight,tremoloDepthLeft,tremoloDepthRight,tremoloDriftOsc,tremoloDriftLeft,tremoloDriftRight,delayInput,delayDry,delayWet,delaySplitter,delayMerger,delayLeft,delayRight,delayFeedbackLeft,delayFeedbackRight,delayFilterLeft,delayFilterRight,delayDriftOsc,delayDriftLeft,delayDriftRight,reverbInput,reverbDry,reverbWet,reverbNode,reverbLow,reverbMid,reverbHigh,reverbSum,phDry,phWet,phSum,phWarmLP,phWarmShelf,phInL,phInR,phFeedbackL,phFeedbackR,phStagesL,phStagesR,phOscL,phOscR,phDepthL,phDepthR,phDriftL,phDriftR,phDriftDepthL,phDriftDepthR,widthInput,widthDry,widthWet,widthDelayLeft,widthDelayRight,widthLFOL,widthLFOR,widthLFOGainL,widthLFOGainR,widthPanL,widthPanR,widthLow,widthMid,widthHigh,widthSum,masterTone,master,fixedGraph:true};
 return graph

 }
 return {STAGE_ORDER,fullRenderDuration,create,DSP};
});
