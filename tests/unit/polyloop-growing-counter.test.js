const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../../fourtrack-wireframe.js'),'utf8');
const start=source.indexOf('function livePolyloopCounterSeconds(){');
const end=source.indexOf('function setTransport(name){',start);
const functions=source.slice(start,end);
function run({lengths=[],frames=0,rate=100,mode='poly',transport='RECORDING',position=0}){
 const state={mode,transport,position,tracks:[0,1,2,3].map((_,i)=>({position:i===0?position:0}))};
 const trackAudioBuffers=lengths.map(x=>x?{duration:x}:null);
 const rec=frames?{captureOwnership:{kind:'new-polyloop',sequential:{acceptedFrameCount:frames}}}:null;
 const context={state,trackAudioBuffers,activeRecorders:new Map(rec?[[1,rec]]:[]),audioCtx:{sampleRate:rate},effectiveLoop:()=>10,trackLoopLength:i=>lengths[i]||10,wrapTapePosition:(v,len)=>((v%len)+len)%len,Math,Number};
 vm.createContext(context);vm.runInContext(functions,context);
 return {period:vm.runInContext('displayTapeLoop()',context),clock:vm.runInContext('displayTapePosition()',context)};
}
test('empty Polyloop first capture grows beyond legacy 10 seconds without wrap',()=>{
 assert.deepEqual(run({frames:1500}),{period:15,clock:15});
 assert.deepEqual(run({frames:11900}),{period:119,clock:119});
});
test('shorter new capture retains longest published counter',()=>{
 assert.deepEqual(run({lengths:[20],frames:800,position:12}),{period:20,clock:12});
});
test('new capture takes over after passing existing longest',()=>{
 assert.deepEqual(run({lengths:[20],frames:3500,position:12}),{period:35,clock:35});
});
test('after capture publication the counter follows longest track again',()=>{
 assert.deepEqual(run({lengths:[20,35],transport:'PLAYING',position:12}),{period:35,clock:0});
});
test('Fixed Loop is unchanged',()=>{
 assert.deepEqual(run({mode:'fixed',frames:3500,position:4}),{period:10,clock:4});
});
