const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const code=fs.readFileSync(path.resolve(__dirname,'../../fourtrack-wireframe.js'),'utf8');
const segment=code.slice(code.indexOf('// RC180an — splice listening-test utility ONLY.'),code.indexOf("const loadTapeButton=$('#loadTape')"));
assert.ok(segment.startsWith('// RC180an'));assert.ok(segment.includes('importWavSourceToTrack'));
function wavHeader(){const b=new Uint8Array(44);'RIFF'.split('').forEach((c,i)=>b[i]=c.charCodeAt(0));'WAVE'.split('').forEach((c,i)=>b[i+8]=c.charCodeAt(0));return b.buffer;}
function buf(ch=1,len=480,sr=48000){const a=Array.from({length:ch},(_,c)=>Float32Array.from({length:len},(_,i)=>Math.sin(i*.1+c)));return {numberOfChannels:ch,length:len,sampleRate:sr,duration:len/sr,getChannelData:i=>a[i],ch:a}}
function harness({channels=1,length=480,occupied=false,transport='STOPPED',confirm=true,decodeFail=false,invalid=false}={}){
 let recordCalls=0,confirmCalls=0,draws=[],saveCalls=0;
 const previous=Array.from({length:4},(_,i)=>occupied?buf(1,5):null),tracks=Array.from({length:4},(_,i)=>({sourceStart:4,sourceEnd:8,audioRegionDuration:4,loopStart:4,loopLength:30,name:`TRACK ${i+1}`,arm:false}));
 const source=buf(channels,length);
 if(invalid)source.ch[0][5]=NaN;
 const fakeCtx={sampleRate:48000,decodeAudioData:async()=>{recordCalls++;if(decodeFail)throw new Error('decode failed');return source}};
 const inputs={
   state:{transport,tracks,mode:'fixed',loopLength:30},
   trackAudioBuffers:previous,recordingPaused:false,activeRecorders:new Map(),
   wind:{active:false},scrubPerfRuntime:{active:false},
   window:{confirm:()=>{confirmCalls++;return confirm},prompt:()=>null},
   audioCtx:fakeCtx,ensureAudioContext:async()=>fakeCtx,
   clearRecordingPreview:()=>{},syncTrack:()=>{},drawTrackWave:i=>draws.push(i),updateTapeScopePositions:()=>{},updateRecordReady:()=>{},save:()=>{saveCalls++},
   $:()=>null,alert:()=>{},console,
 };
 vm.createContext(inputs);vm.runInContext(segment,inputs);
 const file={name:'test.wav',arrayBuffer:async()=>wavHeader()};
 return {inputs,previous,tracks,source,file,run:i=>inputs.importWavSourceToTrack(i,file),get recordCalls(){return recordCalls},get confirmCalls(){return confirmCalls},get draws(){return draws},get saveCalls(){return saveCalls}};
}
test('mono WAV becomes authoritative original PCM, existing source controls reset, tape length unchanged',async()=>{const h=harness();const before=h.tracks[1].loopLength;assert.equal(await h.run(1),true);assert.equal(h.inputs.trackAudioBuffers[1],h.source);assert.equal(h.source.numberOfChannels,1);assert.equal(h.tracks[1].sourceStart,0);assert.equal(h.tracks[1].sourceEnd,null);assert.equal(h.tracks[1].audioRegionDuration,null);assert.equal(h.tracks[1].loopLength,before);assert.deepEqual(h.draws,[1]);assert.equal(h.saveCalls,1)});
test('stereo WAV preserves separate channel PCM without processing or entering recorder',async()=>{const h=harness({channels:2});const left=h.source.ch[0].slice(),right=h.source.ch[1].slice();await h.run(2);assert.deepEqual(h.source.ch[0],left);assert.deepEqual(h.source.ch[1],right);assert.notDeepEqual(left,right);assert.equal(h.inputs.trackAudioBuffers[2],h.source);assert.equal(h.inputs.activeRecorders.size,0)});
test('import replaces only selected source; occupied track requires confirmation and supports cancellation',async()=>{const h=harness({occupied:true,confirm:false}),before=h.previous.slice();assert.equal(await h.run(2),false);assert.deepEqual(h.inputs.trackAudioBuffers,before);assert.equal(h.saveCalls,0);assert.equal(h.confirmCalls,1);h.inputs.window.confirm=()=>true;assert.equal(await h.run(2),true);for(const i of [0,1,3])assert.equal(h.inputs.trackAudioBuffers[i],before[i]);assert.equal(h.inputs.trackAudioBuffers[2],h.source)});
test('invalid WAV and decoder failure leave all tape buffers intact',async()=>{for(const opts of [{decodeFail:true},{invalid:true}]){const h=harness({...opts,occupied:true});await assert.rejects(h.run(0));assert.equal(h.inputs.trackAudioBuffers[0],h.previous[0]);assert.equal(h.saveCalls,0)}const h=harness({occupied:true});await assert.rejects(h.inputs.importWavSourceToTrack(0,{name:'wrong.wav',arrayBuffer:async()=>new ArrayBuffer(20)}),/valid WAV/);assert.equal(h.inputs.trackAudioBuffers[0],h.previous[0])});
test('import refuses running transport; does not edit physical lengths or trigger playback',async()=>{const h=harness({transport:'RECORDING'});await assert.rejects(h.run(0),/STOP/);assert.equal(h.recordCalls,0);assert.equal(h.tracks[0].loopLength,30)});
test('prototype-derived integration retains single reader, existing splice and tape persistence',()=>{assert.match(code,/const physicalInputs=livePhysicalPreparationInputs\(buffer,i\);physicalInputs\.eraseHead=liveEraseHeadInputs\(i\);physicalInputs\.splice=liveSpliceInputs\(i,physicalInputs\);source\.buffer=physicalPlaybackBuffer\(buffer,i,physicalInputs\)/);assert.match(code,/return loopProcessedBuffer\(out,i,preparation\?\.eraseHead,preparation\?\.splice\)/);assert.match(code,/function splicePlaybackBufferPort\(/);assert.match(code,/audio:audioBufferToTapeData\(trackAudioBuffers\[i\]\)/);assert.doesNotMatch(segment,/startTrackRecording\(|writePcmFrame\(|new AudioBufferSourceNode\(|\.connect\(/);const html=fs.readFileSync(path.resolve(__dirname,'../../index.html'),'utf8');assert.match(html,/id="importWav"/);assert.match(html,/id="importWavFile"/);assert.match(html,/DM-P06R-PC04 · VISUAL CORRECTIONS · PC TEST/)});
