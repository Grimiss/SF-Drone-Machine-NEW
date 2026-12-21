const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../../fourtrack-wireframe.js'),'utf8');
function extract(name){const start=src.indexOf('function '+name+'(');assert.ok(start>=0);let p=src.indexOf('{',start),depth=0;for(let j=p;j<src.length;j++){if(src[j]==='{')depth++;if(src[j]==='}'&&!--depth)return src.slice(start,j+1)}throw Error('unclosed '+name)}
const source=extract('tapeEditAudibleSourcePosition');
function mapped({pos=0,rev=false,start=2,end=7,loop=10,rate=1,track=0,sourceLength=10}={}){
 const tracks=Array.from({length:4},()=>({position:0,reverse:false,sourceStart:0,sourceEnd:10}));tracks[track]={position:pos,reverse:rev,sourceStart:start,sourceEnd:end};
 const buffers=Array.from({length:4},()=>({sampleRate:100,duration:sourceLength}));
 const ctx={state:{tracks},trackAudioBuffers:buffers,trackLoopLength:i=>i===track?loop:13,effectiveTrackSpeed:i=>i===track?rate:2,selectedSourceBounds:(i,b)=>({start:tracks[i].sourceStart,end:tracks[i].sourceEnd}),wrapTapePosition:(p,l)=>((p%l)+l)%l,clamp:(v,a,b)=>Math.min(b,Math.max(a,v)),Math};
 vm.createContext(ctx);vm.runInContext(source,ctx);return ctx.tapeEditAudibleSourcePosition(track);
}
test('trimmed 2..7 forward tracks actual source then hides for blank tape',()=>{assert.equal(mapped({pos:0}),2);assert.equal(mapped({pos:2}),4);assert.equal(mapped({pos:4.99}),6.99);assert.equal(mapped({pos:5}),null);assert.equal(mapped({pos:8}),null);assert.equal(mapped({pos:10}),2)});
test('trimmed 2..7 REV traverses source backward then hides for blank tape',()=>{assert.equal(mapped({pos:0,rev:true}),6.99);assert.equal(mapped({pos:2,rev:true}),4.99);assert.equal(mapped({pos:4.99,rev:true}),2);assert.equal(mapped({pos:5,rev:true}),null);assert.equal(mapped({pos:10,rev:true}),6.99)});
test('full physical tape has no blank section in forward and REV',()=>{for(const rev of [false,true])for(const pos of [0,2,5,8,9.99])assert.notEqual(mapped({pos,rev,start:0,end:10}),null)});
test('half speed source placement uses existing effective speed, not independent clock',()=>{assert.equal(mapped({pos:2,rate:.5}),3);assert.equal(mapped({pos:2,rate:.5,rev:true}),5.99);assert.equal(mapped({pos:9.99,rate:.5}),6.99)});
test('track source window and physical length remain per-track',()=>{assert.equal(mapped({track:2,pos:1,start:4,end:6,loop:7}),5);assert.equal(mapped({track:2,pos:3,start:4,end:6,loop:7}),null)});
test('normal REV renderer and audio construction retain original implementation',()=>{assert.match(src,/if\(moving&&tr.reverse&&!liveRec\)/);assert.match(src,/const visualOffset=tr.reverse&&!liveRec\?/);assert.match(src,/else for\(let j=0;j<count;j\+\+\)d\[j\]=a\[Math.min\(a.length-1,from\+count-1-j\)\]\|\|0/)});
