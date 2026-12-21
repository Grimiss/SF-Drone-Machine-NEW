const test=require('node:test');
const assert=require('node:assert/strict');
const Capture=require('../../performance-capture.js');

test('capture locks one module and defaults tail capture on',()=>{const state=Capture.create();Capture.start(state,'osc',{now:10});assert.deepEqual(state,{active:true,module:'osc',startedAt:10,tail:true});assert.throws(()=>Capture.start(state,'loop'),/already active/);assert.equal(Capture.finish(state).module,'osc');assert.equal(state.active,false)});

test('encodes valid stereo 16-bit PCM WAV',()=>{const wav=Capture.encodeWav([[Float32Array.from([0,1,-1])],[Float32Array.from([.5,-.5,0])]],48000),view=new DataView(wav),text=(at,n)=>String.fromCharCode(...new Uint8Array(wav,at,n));assert.equal(text(0,4),'RIFF');assert.equal(text(8,4),'WAVE');assert.equal(text(36,4),'data');assert.equal(view.getUint16(22,true),2);assert.equal(view.getUint32(24,true),48000);assert.equal(view.getUint32(40,true),12)});
