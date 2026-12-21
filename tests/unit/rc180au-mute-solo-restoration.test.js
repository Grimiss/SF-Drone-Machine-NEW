const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../../fourtrack-wireframe.js'),'utf8');
const from=source.indexOf("$('.muteBtn',el).onclick=async()=>{");
const to=source.indexOf("$('.soloBtn',el).onclick=async()=>{",from);
assert.ok(from>0&&to>from);
const handler=source.slice(from,to).replace(/^\$\('\.muteBtn',el\)\.onclick=/,'').replace(/;$/,'');
function fixture(i){
 const tracks=Array.from({length:4},()=>({mute:false,solo:false,level:57,sos:false}));
 const gains=tracks.map(()=>({calls:[],cancelScheduledValues(n){this.calls.push(['cancel',n])},setTargetAtTime(...args){this.calls.push(['set',...args])}}));
 const nodes=gains.map(g=>({gain:{gain:g}}));
 let saveCount=0;
 const context={tr:tracks[i],i,state:{tracks,transport:'PLAYING'},playbackNodes:nodes,audioCtx:{currentTime:2.5},el:{},
 '$':()=>({}),syncTrack(){},updateAllAux1SendGains(){},updateAllAux2SendGains(){},save(){saveCount++},
 activeRecorders:new Map(),startPlaybackTrack(){throw Error('Must not restart playback on already active track')},playbackOffsetForTrack(){return 0}};
 vm.createContext(context);
 const click=vm.runInContext('('+handler+')',context);
 return {tracks,gains,click,context,get saveCount(){return saveCount}};
}
test('fresh-load MUTE immediately silences an existing track before SOLO is ever touched',async()=>{
 const f=fixture(0);await f.click();assert.equal(f.tracks[0].mute,true);assert.equal(f.tracks[0].solo,false);
 assert.deepEqual(Array.from(f.gains[0].calls.at(-1)).slice(0,2),['set',0]);assert.equal(f.saveCount,1);
 await f.click();assert.equal(f.tracks[0].mute,false);assert.equal(f.gains[0].calls.at(-1)[1],.57);
});
test('four independent tracks each receive immediate MUTE without touching SOLO',async()=>{
 for(let i=0;i<4;i++){const f=fixture(i);await f.click();assert.equal(f.gains[i].calls.at(-1)[1],0);assert.equal(f.tracks.filter(t=>t.mute).length,1);}
});
test('MUTE edits playback gain, while existing SOLO still restarts the playback graph',()=>{
 const mute=source.slice(source.indexOf("$('.muteBtn',el).onclick"),source.indexOf("$('.soloBtn',el).onclick"));
 const solo=source.slice(source.indexOf("$('.soloBtn',el).onclick"),source.indexOf("$('.armBtn',el).onclick"));
 assert.match(mute,/g\.cancelScheduledValues\(now\)/);
 assert.match(mute,/g\.setTargetAtTime\(tr\.mute\?0:tr\.level\/100,now,\.008\)/);
 assert.doesNotMatch(mute,/stopPlaybackAudio\(/);
 assert.match(solo,/stopPlaybackAudio\(\)/);
 assert.match(solo,/startPlaybackAudio\(\)/);
});
test('recording control guards and capture/write functions are retained',()=>{
 assert.match(source,/\$\('\.armBtn',el\)\.onclick=async\(\)=>\{if\(recordingControlLocked\(\)\)return/);
 assert.match(source,/\$\('\.sosBtn',el\)\.onclick=\(\)=>\{if\(recordingControlLocked\(\)\)return/);
 assert.match(source,/function writePcmFrame\(/);
 assert.match(source,/function startTrackRecording\(/);
 assert.doesNotMatch(source,/function punchTrackIn\(/);
});
