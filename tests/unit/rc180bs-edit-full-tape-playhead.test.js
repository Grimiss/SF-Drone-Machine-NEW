const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync('fourtrack-wireframe.js','utf8');
function extract(name){const start=source.indexOf('function '+name+'(');assert.ok(start>=0);let p=source.indexOf('{',start),depth=0;for(let j=p;j<source.length;j++){if(source[j]==='{')depth++;if(source[j]==='}'&&!--depth)return source.slice(start,j+1)}throw Error('unclosed')}
const fn=extract('tapeEditPhysicalPlayPosition');
function pos({position=0,loop=10,rate=1,reverse=false,start=1}={}){
 const track={position,reverse};const ctx={state:{tracks:[track]},trackAudioBuffers:[{duration:8}],trackLoopLength:()=>loop,effectiveTrackSpeed:()=>rate,selectedSourceBounds:()=>({start,end:5}),wrapTapePosition:(p,l)=>((p%l)+l)%l,Math};vm.createContext(ctx);vm.runInContext(fn,ctx);return ctx.tapeEditPhysicalPlayPosition(0);
}
test('EDIT playhead traverses stretched and blank regions without disappearing',()=>{assert.equal(pos({position:0}),1);assert.equal(pos({position:5}),6);assert.equal(pos({position:9}),10);assert.equal(pos({position:10}),1)});
test('EDIT playhead follows speed and reverse without changing transport',()=>{assert.equal(pos({position:8,rate:.5}),5);assert.equal(pos({position:2,reverse:true}),9)});
test('both EDIT surfaces use physical position independent of PCM occupancy',()=>{const a=extract('updateTapeEditPlayPosition'),b=extract('drawTosEditor');assert.match(a,/tapeEditPhysicalPlayPosition\(i\)/);assert.match(b,/tapeEditPhysicalPlayPosition\(i\)/);assert.doesNotMatch(fn,/readSample>=count|AudioWorklet|physicalPlaybackBuffer/)});
