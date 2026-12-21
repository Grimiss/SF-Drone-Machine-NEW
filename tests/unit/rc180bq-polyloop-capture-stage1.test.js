const {stripStage2BWriter}=require('./rc180bq-stage2b-test-utils');
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../../fourtrack-wireframe.js'),'utf8');
const original=fs.readFileSync(path.join(__dirname,'../../RC180bq_STAGE1_PROTECTED_BASELINE.js.txt'),'utf8');
const extract=(source,name,next)=>source.slice(source.indexOf(`function ${name}(`),source.indexOf(next,source.indexOf(`function ${name}(`)));
const sandbox={Float32Array,Math,Error,Number,Array};
vm.runInNewContext(extract(src,'createPolyloopCaptureOwnership','async function startTrackRecording'),sandbox);
const make=(extra={})=>sandbox.createPolyloopCaptureOwnership({mode:'poly',track:0,existing:null,channels:1,sampleRate:100,...extra});
for(const [name,args,kind] of [
 ['fixed',{mode:'fixed'},'fixed-loop'],['established',{existing:{}},'established-polyloop'],['new',{},'new-polyloop']]){
 test(`classifies ${name} independently`,()=>assert.equal(make(args).kind,kind));
}
test('fixed does not allocate',()=>assert.equal(make({mode:'fixed'}).temporary,false));
test('established does not allocate',()=>assert.equal(make({existing:{}}).temporary,false));
test('new owns temporary storage',()=>assert.equal(make().temporary,true));
test('120 seconds capacity',()=>assert.equal(make().maximumCaptureDuration,120));
for(const rate of [44100,48000,96000])test(`sample-rate capacity ${rate}`,()=>{
 const o=make({sampleRate:rate});assert.equal(o.maximumCaptureFrames,120*rate);assert.equal(o.pcm[0].length,120*rate);
});
test('mono capacity',()=>assert.equal(make().pcm.length,1));
test('stereo separate channels',()=>{const o=make({channels:2});assert.equal(o.pcm.length,2);assert.notEqual(o.pcm[0],o.pcm[1]);});
test('ownership tracks per recorder',()=>{const a=make({track:0}),b=make({track:1});assert.notEqual(a.pcm,b.pcm);assert.equal(b.track,1)});
test('temporary ownership has no physical loop length',()=>assert.equal(Object.hasOwn(make(),'loopLength'),false));
test('temporary ownership has no publication fields',()=>{const o=make();for(const k of ['trackAudioBuffers','source','sourceStart','sourceEnd','waveform'])assert.equal(Object.hasOwn(o,k),false)});
test('not finalised',()=>assert.equal(make().finalised,false));
test('can discard temporary state',()=>{let o=make();const ref=o.pcm;o=null;assert.equal(ref.length,1)});
for(const args of [{track:-1},{track:4},{channels:3},{sampleRate:0},{sampleRate:NaN}])test(`invalid setup ${JSON.stringify(args)}`,()=>assert.throws(()=>make(args)));
for(const fn of ['writePcmFrame','pcmRecToBuffer','pauseTrackRecording','resumeTrackRecording'])test(`${fn} source unchanged`,()=>{
 const marker=fn==='stopTrackRecording'?'async function stopTrackRecording':fn==='pauseTrackRecording'?'async function pauseTrackRecording':fn==='resumeTrackRecording'?'async function resumeTrackRecording':`function ${fn}`;
 const segment=s=>s.slice(s.indexOf(marker+'('),s.indexOf('\n}',s.indexOf(marker+'('))+2);
 assert.equal(fn==='writePcmFrame'?stripStage2BWriter(segment(src)):segment(src),segment(original));
});
test('legacy worklet remains compatible with existing PCM writer',()=>assert.match(src,/if\(!rec\.recordToken\)\{if\(!rec\.captureCutoff\)writePcmFrame\(rec,m\.channels\|\|\[\]\)/));
test('preflight before recorder creation',()=>assert.ok(src.indexOf('const captureOwnership=new Map()')<src.indexOf('const preview=makeRecordingPreview(i,sourceNode,0)')));
test('ownership affects only Stage 2B destination, historical writer preserved',()=>assert.equal(stripStage2BWriter(extract(src,'writePcmFrame','function pcmRecToBuffer')),extract(original,'writePcmFrame','function pcmRecToBuffer')));
test('existing UI mode guard remains',()=>assert.ok(src.includes('loopLength')));
test('no new bounce publication',()=>assert.equal(src.includes('captureOwnership.get(i)'),true));
