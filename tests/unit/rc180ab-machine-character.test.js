const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'../..'),read=f=>fs.readFileSync(path.join(root,f),'utf8');
const dsp=require('../../track-character.js'),prefs=require('../../user-preferences.js'),rack=require('../../shared-rack.js');
test('shared factory and parameter authority is identical in live and offline graph builders',()=>{
 assert.equal(rack.DSP,dsp);
 const live=read('fourtrack-wireframe.js'),offline=read('shared-rack.js');
 assert.match(live,/TrackCharacterDSP\.createProcessor\(audioCtx,charGain,'mic'/);
 assert.match(live,/TrackCharacterDSP\.createProcessor\(audioCtx,machineMic\.output,'speaker'/);
 assert.match(offline,/DSP\.createProcessor\(context,characterOutput,'mic'/);
 assert.match(offline,/DSP\.createProcessor\(context,machineMic\.output,'speaker'/);
 assert.match(live,/return legacyLp;/);
 assert.doesNotMatch(live,/input\.connect\(micDry\)/);
 assert.match(live,/machineSpeaker\.output\.connect\(tremIn\)/);
 assert.match(offline,/machineSpeaker\.output\.connect\(tremoloInput\)/);
});
test('neutral migration for every legacy on/off value and AGE preservation',()=>{
 for(const combo of [[false,false,false,false],[true,false,false,false],[true,true,true,true]]){
  const state={character:{age:71},tracks:combo.map((on,i)=>({micOn:on,mic:100-i*20,speakerOn:on,speaker:i*23}))};
  assert.deepEqual(dsp.migrateMachineCharacter(state),{age:71,micSim:0,micSimOn:false,speakerSim:0,speakerSimOn:false});
  const out=prefs.applySettings({character:{age:25},tracks:Array.from({length:4},()=>({}))},{character:state.character,tracks:state.tracks});
  assert.equal(out.machineCharacter.age,71);assert.equal(out.machineCharacter.micSim,0);assert.equal(out.machineCharacter.speakerSimOn,false);
  assert.equal(out.tracks.some(t=>'mic' in t||'speakerOn' in t),false);
 }
});
test('new-format global Machine Character preferences round-trip without per-track controls',()=>{
 const state={character:{age:48},machineCharacter:{age:48,micSim:72,micSimOn:true,speakerSim:35,speakerSimOn:true},tracks:[{mic:100,micOn:true,eq:0}]};
 const snap=prefs.snapshot(state);
 assert.equal(snap.settings.machineCharacter.micSim,72);
 assert.deepEqual(snap.settings.tracks,[{input:undefined,playMode:undefined,xfade:undefined,filter:0,eq:0}]);
 const out=prefs.applySettings({character:{age:25},tracks:[{}]},snap.settings);
 assert.equal(out.machineCharacter.micSim,72);assert.equal(out.machineCharacter.speakerSimOn,true);assert.equal(out.character.age,48);
});
test('equal-power neutral and extreme mappings retain exact live algorithms',()=>{
 assert.equal(dsp.micParams(0,false).wet,0);assert.equal(dsp.speakerParams(0,false).wet,0);
 assert.equal(dsp.micParams(100,true).hp,200);assert.equal(dsp.speakerParams(100,true).lp,5000);
 assert.equal(dsp.speakerParams(100,true).oversample,'2x');
});

test('reusable factories create a single stereo-compatible chain with exact node parameters',()=>{
 const conns=[];
 const param=()=>({value:0,setValueAtTime(v){this.value=v},cancelScheduledValues(){},setTargetAtTime(v){this.value=v}});
 const node=type=>({type,channelCount:2,channelCountMode:'max',gain:param(),frequency:param(),Q:param(),threshold:param(),ratio:param(),knee:param(),attack:param(),release:param(),connect(target){conns.push([this,target]);return target}});
 const ctx={createGain:()=>node('gain'),createBiquadFilter:()=>node('filter'),createDynamicsCompressor:()=>node('compressor'),createWaveShaper:()=>node('shaper')};
 const input=node('input');
 const mic=dsp.createProcessor(ctx,input,'mic',()=>new Float32Array([0,1]));
 const speaker=dsp.createProcessor(ctx,mic.output,'speaker',()=>new Float32Array([0,1]));
 assert.equal(conns.filter(([a])=>a===input).length,2); // one dry, one wet Mic branch
 assert.equal(conns.filter(([a])=>a===mic.output).length,2); // one dry, one wet Speaker branch
 dsp.applyProcessor(mic,'mic',100,true,0,()=>new Float32Array([0,1]),true);
 dsp.applyProcessor(speaker,'speaker',100,true,0,()=>new Float32Array([0,1]),true);
 assert.equal(mic.micComp.ratio.value,4);
 assert.equal(speaker.speakerDrive.oversample,'2x');
 assert.equal(mic.micHp.frequency.value,200);
 assert.equal(speaker.speakerLp.frequency.value,5000);
 dsp.applyProcessor(mic,'mic',0,false,0,()=>new Float32Array([0,1]),true);
 dsp.applyProcessor(speaker,'speaker',0,false,0,()=>new Float32Array([0,1]),true);
 assert.equal(mic.micDry.gain.value,1);assert.equal(mic.micWet.gain.value,0);
 assert.equal(speaker.speakerDry.gain.value,1);assert.equal(speaker.speakerWet.gain.value,0);
});
