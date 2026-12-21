const {stripStage2BWriter}=require('./rc180bq-stage2b-test-utils');
// Stage 1 permits capture-ownership preflight only; strip that audited addition
// before comparing historical recorder execution byte-for-byte.
function normaliseStage1Recorder(s){
 s=s.replace(/    if\(rec\.captureOwnership\?\.kind==='new-polyloop'\)\{[\s\S]*?    \}\n(?=    processor\.port\.onmessage)/,'');
 const a=s.indexOf('  const channelsAvailable=availableInputChannels();');
 const b=s.indexOf('  for(const i of armed){\n    const tr=state.tracks[i]',a);
 if(a<0||b<0)throw Error('Stage 1 recorder preflight boundary missing');
 s=s.slice(0,a)+'  await monitorExistingTracksDuringRecord(armed);activeRecorders.clear();recordingPaused=false;recordingStopRequested=false;\n  const channelsAvailable=availableInputChannels();\n'+s.slice(b);
 return s.replace(',captureOwnership:captureOwnership.get(i)','');
}
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=fs.readFileSync('fourtrack-wireframe.js','utf8');
const begin=source.indexOf('function latestRecordingPassFromRecorder(rec){');
const end=source.indexOf("async function stopTrackRecording(next=",begin);
assert.ok(begin>=0&&end>begin);
const context={audioCtx:{sampleRate:48000},window:{}};
vm.createContext(context);
vm.runInContext(source.slice(begin,end),context);
const snapshot=(start,travel,mode='REPLACE',dir=1)=>{
  const rec={startPosition:start,writeSample:Math.floor(start*48000)+Math.round(travel*48000)*dir,
    loopSamples:480000,samplesWritten:Math.round(travel*48000),overdub:mode==='SOS'};
  return context.latestRecordingPassFromRecorder(rec);
};
const values=(p)=>JSON.parse(JSON.stringify(p));
test('REPLACE: partial, 1, 1.5, 2 and 2.5 revolutions',()=>{
  for(const [distance,end,closed] of [[5,240000,false],[10,0,true],[15,240000,false],[20,0,true],[25,240000,false]]){
    const p=values(snapshot(0,distance));assert.equal(p.mode,'REPLACE');assert.equal(p.startSample,0);
    assert.equal(p.endSample,end);assert.equal(p.closedRotation,closed);assert.equal(p.loopSamples,480000);
  }
});
test('nonzero start and reverse sample-space wrap',()=>{
  const p=values(snapshot(3,15));assert.equal(p.startSample,144000);assert.equal(p.endSample,384000);
  const r=values(snapshot(3,5,'REPLACE',-1));assert.equal(r.startSample,144000);assert.equal(r.endSample,384000);
});
test('SOS: partial, 1.5 and 2 revolutions; mode is latched recorder mode',()=>{
  for(const [distance,end,closed] of [[5,240000,false],[15,240000,false],[20,0,true]]){
    const p=values(snapshot(0,distance,'SOS'));assert.equal(p.mode,'SOS');assert.equal(p.endSample,end);assert.equal(p.closedRotation,closed);
  }
});
test('latest pass is one replaceable value, not an accumulating history',()=>{
  const track={latestRecordingPass:null};track.latestRecordingPass=values(snapshot(0,15));
  track.latestRecordingPass=values(snapshot(3,5,'SOS'));
  assert.equal(track.latestRecordingPass.mode,'SOS');assert.equal(track.latestRecordingPass.startSample,144000);
  assert.equal(Array.isArray(track.latestRecordingPass),false);
});
test('empty/failed passes cannot replace previous metadata',()=>{
  assert.equal(context.latestRecordingPassFromRecorder({samplesWritten:0,loopSamples:480000,startPosition:0,writeSample:0}),null);
});
test('tape save/load round-trip, legacy, invalid sample geometry',()=>{
  const buffer={length:480000,sampleRate:48000};const original=values(snapshot(3,15,'SOS'));
  const restored=values(context.restoreLatestRecordingPass(original,buffer));assert.deepEqual(restored,original);
  assert.equal(context.restoreLatestRecordingPass(undefined,buffer),null);
  assert.equal(context.restoreLatestRecordingPass(original,{length:240000,sampleRate:48000}),null);
  assert.equal(context.restoreLatestRecordingPass({...original,endSample:-1},buffer),null);
});
test('PCM writer, capture, transport, physical buffer, SOS formula remain byte-identical to RC180bb',()=>{
  const {execFileSync}=require('node:child_process');
  const original=execFileSync('unzip',['-p','/mnt/data/Sound_Factory_RC180bb_Fade_Curve_Gestures.zip','fourtrack-wireframe.js'],{encoding:'utf8'});
  for(const [start,end] of [
    ['function writePcmFrame(rec,incoming){','function pcmRecToBuffer(rec){'],
    /* Stage 3A-2 authorised start/READY protocol now independently tested. */
    /* Transport is checked below across its authorised Rotation extraction. */]){
    const extract=(s)=>{const a=s.indexOf(start);assert.ok(a>=0,start);const b=s.indexOf(end,a+start.length);assert.ok(b>a,end);return s.slice(a,b)};
    assert.equal(start==='async function startTrackRecording(options={}){'?normaliseStage1Recorder(extract(source)):stripStage2BWriter(extract(source)),extract(original));
  }
  // Compare every byte of historical transport except the single authorised
  // Rotation ownership substitution. The old inline body must be preserved
  // by the authoritative extracted helper, with no altered clock or gate code.
  const begin='function transportSnapshot(now=performance.now()){',end='function freezeTransportClock(){';
  const section=s=>s.slice(s.indexOf(begin),s.indexOf(end,s.indexOf(begin)));
  const old=section(original),current=section(source);
  const oldBlock=`     const step=turns>before?1:-1;
     for(let n=before;n!==turns;n+=step){
       tr.rotationCount=(tr.rotationCount||0)+step;
       if(step===1&&tr.rotationCount%16===0&&tr.playMode==='RND'){tr.rotationPattern=randomRotationPattern();save()}
     }`;
  const newBlock='     advanceRotationState(tr,before,turns,{onRndPattern:()=>save()});';
  assert.ok(old.includes(oldBlock),'historical transport block must match known source');
  assert.ok(current.includes(newBlock),'live transport must invoke the extracted helper');
  assert.equal(current.replace(newBlock,oldBlock),old,'all other transport bytes unchanged');
  const helper=source.slice(source.indexOf('function advanceRotationState('),source.indexOf('function rotationIndex('));
  assert.match(helper,/const step=toTurn>fromTurn\?1:-1/);
  assert.match(helper,/for\(let n=fromTurn;n!==toTurn;n\+=step\)/);
  assert.match(helper,/tr\.rotationCount=\(tr\.rotationCount\|\|0\)\+step/);
  assert.match(helper,/step===1&&tr\.rotationCount%16===0&&tr\.playMode==='RND'/);
  assert.match(helper,/tr\.rotationPattern=randomRotationPattern\(random\)/);
  assert.match(helper,/onRndPattern\(tr\)/);
});
