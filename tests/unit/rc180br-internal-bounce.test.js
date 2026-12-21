const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../../fourtrack-wireframe.js'),'utf8');
const extract=(a,b)=>{const start=src.indexOf(a),end=src.indexOf(b,start+1);assert.ok(start>=0&&end>start);return src.slice(start,end)};
const code=extract('const brBounceRuntime=',"window.addEventListener('load',brInstallInternalBounce,{once:true});");
const ctx=()=>{
 const tracks=Array.from({length:4},(_,i)=>({name:'TRACK '+i,loopLength:10,position:0,sourceGainDb:1,rotationCount:4,pan:12}));
 const buffers=Array.from({length:4},(_,i)=>({duration:8+i,numberOfChannels:2}));
 const calls=[];
 const context={state:{transport:'STOPPED',mode:'poly',tracks},trackAudioBuffers:buffers,activeRecorders:new Map(),recordingPaused:false,
  structuredClone,Number,Math,Set,Error,Array,Map,
  tapeEditReset:i=>calls.push('edit'),clearRecordingPreview:i=>calls.push('preview'),
  $:()=>null,syncTrack:i=>calls.push('sync'),drawTrackWave:i=>calls.push('wave'),
  updateTapeScopePositions:()=>calls.push('scope'),updateRecordReady:()=>calls.push('ready'),save:()=>calls.push('save'),
  tosWaveRasterCache:new Map(),window:{addEventListener:()=>{}},document:{},
  renderIsolatedBounceProof:async()=>({buffer:null,diagnostics:{}})};
 vm.createContext(context);vm.runInContext(code,context);return {context,tracks,buffers,calls};
};
const stereo=(length=10,channels=2)=>({duration:length/10,length,sampleRate:10,numberOfChannels:channels,getChannelData:()=>new Float32Array(length)});
test('RC180br selection rejects destination in sources',()=>{const {context}=ctx();assert.throws(()=>vm.runInContext('brValidateSelection(1,[1])',context),/destination/)});
test('RC180br selection rejects empty and duplicate sources',()=>{const {context}=ctx();for(const expr of ['brValidateSelection(0,[])','brValidateSelection(0,[1,1])'])assert.throws(()=>vm.runInContext(expr,context))});
test('RC180br selection allows one or multiple explicit sources regardless of mute/solo',()=>{const {context}=ctx();context.state.tracks[1].mute=true;context.state.tracks[2].solo=true;assert.equal(vm.runInContext('brValidateSelection(0,[1,2])',context),true)});
test('RC180br selection requires stopped transport',()=>{const {context}=ctx();context.state.transport='PLAYING';assert.throws(()=>vm.runInContext('brValidateSelection(0,[1])',context),/STOP/)});
test('RC180br rejects mono output',()=>{const {context}=ctx();context.candidate=stereo(10,1);assert.throws(()=>vm.runInContext('brValidateRenderedBuffer(candidate)',context),/stereo/)});
test('RC180br rejects nonfinite PCM',()=>{const {context}=ctx();context.candidate=stereo();context.candidate.getChannelData=()=>new Float32Array([NaN,...Array(9).fill(0)]);assert.throws(()=>vm.runInContext('brValidateRenderedBuffer(candidate)',context),/sample/)});
test('RC180br destination replacement keeps normal stereo and independent Polyloop length',()=>{const {context,buffers,tracks,calls}=ctx();const old=buffers[0];context.candidate=stereo(180);context.old=old;vm.runInContext('brPublishDestination(0,candidate,old)',context);assert.equal(buffers[0],context.candidate);assert.equal(tracks[0].loopLength,18);assert.equal(tracks[0].pan,12);assert.ok(calls.includes('wave'));assert.ok(calls.includes('save'))});
test('RC180br Fixed Loop retains shared physical loop length',()=>{const {context,tracks}=ctx();context.state.mode='fixed';context.candidate=stereo(180);context.old=context.trackAudioBuffers[0];vm.runInContext('brPublishDestination(0,candidate,old)',context);assert.equal(tracks[0].loopLength,10)});
test('RC180br refuses publication when destination changed',()=>{const {context,buffers}=ctx();context.candidate=stereo(180);context.old=buffers[0];buffers[0]=stereo(30);assert.throws(()=>vm.runInContext('brPublishDestination(0,candidate,old)',context),/changed/);assert.notEqual(buffers[0],context.candidate)});
test('RC180br failed destination update rolls back PCM and track state',()=>{const {context,buffers,tracks}=ctx();context.candidate=stereo(180);context.old=buffers[0];context.tapeEditReset=()=>{throw Error('forced failure')};assert.throws(()=>vm.runInContext('brPublishDestination(0,candidate,old)',context),/forced/);assert.equal(buffers[0],context.old);assert.equal(tracks[0].loopLength,10);assert.equal(tracks[0].sourceGainDb,1)});
test('RC180br uses isolated renderer not recorder',()=>{assert.match(code,/await renderIsolatedBounceProof\(sources\)/);assert.doesNotMatch(code,/startTrackRecording\(|AudioWorklet|writePcmFrame\(/)});
test('RC180br renders before publishing',()=>{const f=extract('async function brInternalBounce(', 'function brInstallInternalBounce()');assert.ok(f.indexOf('await renderIsolatedBounceProof')<f.indexOf('brPublishDestination('))});
test('RC180br UI has compact source and destination controls',()=>{assert.match(code,/INTERNAL BOUNCE/);assert.match(code,/BOUNCE FROM/);assert.match(code,/BOUNCE TO/);assert.match(code,/CANCEL/)});
test('RC180br render failure preserves destination PCM',async()=>{const {context,buffers}=ctx();const old=buffers[0];context.renderIsolatedBounceProof=async()=>{throw Error('offline failure')};await assert.rejects(vm.runInContext('brInternalBounce(0,[1])',context),/offline failure/);assert.equal(buffers[0],old);assert.equal(vm.runInContext('brBounceRuntime.running',context),false)});
test('RC180br destination unchanged while render is pending',async()=>{const {context,buffers}=ctx();const old=buffers[0];let finish;context.renderIsolatedBounceProof=()=>new Promise(resolve=>finish=resolve);const promise=vm.runInContext('brInternalBounce(0,[1,2])',context);assert.equal(buffers[0],old);finish({buffer:stereo(180),diagnostics:{duration:18}});await promise;assert.notEqual(buffers[0],old)});
test('RC180br cannot publish when mode changes during render',async()=>{const {context,buffers}=ctx();const old=buffers[0];context.renderIsolatedBounceProof=async()=>{context.state.mode='fixed';return {buffer:stereo(180),diagnostics:{}}};await assert.rejects(vm.runInContext('brInternalBounce(0,[1])',context),/mode changed/);assert.equal(buffers[0],old)});
test('RC180br preserves independent left/right PCM channels',()=>{const {context,buffers}=ctx();const out=stereo(30);const l=new Float32Array(30).fill(.2),r=new Float32Array(30).fill(-.4);out.getChannelData=c=>c? r:l;context.candidate=out;context.old=buffers[0];vm.runInContext('brPublishDestination(0,candidate,old)',context);assert.ok(Math.abs(buffers[0].getChannelData(0)[0]-.2)<1e-6);assert.ok(Math.abs(buffers[0].getChannelData(1)[0]+.4)<1e-6)});
test('RC180br reuses existing Save Tape audio serializer',()=>{assert.match(src,/audio:audioBufferToTapeData\(trackAudioBuffers\[i\]\)/);assert.match(src,/preparedBuffers=await Promise\.all\(saved\.tracks\.map\(t=>t\?\.audio\?tapeDataToAudioBuffer/)});
test('RC180br UI excludes destination as source',()=>{assert.match(code,/el\.disabled=validDestination&&Number\(el\.value\)===dest/);assert.match(code,/if\(el\.disabled\)el\.checked=false/)});
test('RC180br retains existing track DSP and processing exclusions',()=>{const renderer=extract('async function renderIsolatedBounceProof(', '// RC180br — user-facing Internal Bounce.');assert.match(renderer,/connectTrackCharacterChain\(/);assert.doesNotMatch(renderer,/globalEffects|masterGain|auxReturn|micSim|speakerSim/)});

test('RC180br dialog places destination before sources and tape load has no success alert',()=>{assert.ok(code.indexOf('<p>BOUNCE TO</p>')<code.indexOf('<p>BOUNCE FROM</p>'));assert.doesNotMatch(code,/alert\('4-Track Tape loaded/)});
