const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const source=fs.readFileSync(path.resolve(__dirname,'../../fourtrack-wireframe.js'),'utf8');
function extract(name){const i=source.indexOf('function '+name+'(');assert.ok(i>=0,name);const start=source.indexOf('{',i);let depth=0;for(let j=start;j<source.length;j++){if(source[j]==='{')depth++;else if(source[j]==='}'&&!--depth)return source.slice(i,j+1)}throw Error(name)}
function classify(a,b){const ctx={sourceChannelPresentationCache:new WeakMap(),Math};vm.createContext(ctx);vm.runInContext(extract('sourceChannelPresentation'),ctx);const buf={numberOfChannels:b?2:1,getChannelData:c=>c?b:a};return ctx.sourceChannelPresentation(buf)}
test('single-channel source retains mono presentation',()=>assert.equal(classify(Float32Array.of(0,1,-1)), 'mono'));
test('exact dual-mono retains one waveform',()=>{const a=Float32Array.from({length:1024},(_,i)=>Math.sin(i/9)*.6);assert.equal(classify(a,a.slice()),'mono')});
test('near-identical channel noise remains mono presentation',()=>{const a=Float32Array.from({length:1024},(_,i)=>Math.sin(i/9)*.6);const b=Float32Array.from(a,(v,i)=>v+.00004*Math.sin(i));assert.equal(classify(a,b),'mono')});
test('meaningfully independent L/R channels show stereo',()=>{const a=Float32Array.from({length:1024},(_,i)=>Math.sin(i/9)*.6),b=Float32Array.from({length:1024},(_,i)=>Math.cos(i/7)*.6);assert.equal(classify(a,b),'stereo')});
test('presentation classification leaves authoritative PCM unchanged',()=>{const a=Float32Array.from([.5,-.2,.3]),b=Float32Array.from([-.1,.2,.8]);const aa=a.slice(),bb=b.slice();classify(a,b);assert.deepEqual(a,aa);assert.deepEqual(b,bb)});
test('normal-view waveform uses independent L and R data in stable upper/lower lanes',()=>{
 assert.match(source,/channels=!liveRec&&sourceChannelPresentation\(displayBuffer\)==='stereo'\?\[displayBuffer\.getChannelData\(0\),displayBuffer\.getChannelData\(1\)\]/);
 assert.match(source,/const data=channels\[channel\]/);
 assert.match(source,/laneHeight=isStereoPair\?r\.height\*\.28:r\.height/);
 assert.match(source,/g\.moveTo\(x,laneMid-amp\);g\.lineTo\(x,laneMid\+amp\)/);
});
test('stereo source keeps shared START END gain fades and REV visual envelope',()=>{
 assert.match(source,/const sourceSpan=Math\.max\(0,bounds\.end-bounds\.start\)/);
 assert.match(source,/const n=tr\.reverse\?Math\.round\(bounds\.end\*sr\)-1-j:j-sourceFirst/);
 assert.match(source,/sample\*=Math\.pow\(n\/Math\.max\(1,fadeIn\),inPower\)/);
 assert.match(source,/sample\*=Math\.pow\(Math\.max\(0,occupiedCount-1-n\)\/Math\.max\(1,fadeOut\),outPower\)/);
 assert.match(source,/peak\*Math\.pow\(10,sourceDb\/20\)/);
});
test('mono pan uses existing native StereoPannerNode',()=>assert.match(extract('createTrackPanStage'),/context\.createStereoPanner\(\)/));
test('stereo balance is channel-isolated and preserves unity centre',()=>{
 const code=extract('createTrackPanStage');
 assert.match(code,/createChannelSplitter\(2\)/);assert.match(code,/createChannelMerger\(2\)/);
 assert.match(code,/split\.connect\(left,0\);split\.connect\(right,1\)/);
 assert.match(code,/left\.connect\(merge,0,0\);right\.connect\(merge,0,1\)/);
 const gains=[];
 const create=()=>({gain:{value:1},connect(){},disconnect(){},channelCount:2});
 const ctx={audioCtx:{createGain(){const n=create();gains.push(n);return n},createChannelSplitter:()=>create(),createChannelMerger:()=>create(),createStereoPanner:()=>({...create(),pan:{value:0}})},clamp:(x,a,b)=>Math.min(b,Math.max(a,x))};
 vm.createContext(ctx);vm.runInContext(code,ctx);
 const stage=ctx.createTrackPanStage({numberOfChannels:2});
 const left=gains[1],right=gains[2];
 stage.pan.value=0;assert.equal(left.gain.value,1);assert.equal(right.gain.value,1);
 stage.pan.value=-1;assert.equal(left.gain.value,1);assert.equal(right.gain.value,0);
 stage.pan.value=1;assert.equal(left.gain.value,0);assert.equal(right.gain.value,1);
 stage.pan.value=.4;assert.equal(left.gain.value,.6);assert.equal(right.gain.value,1);
});
test('normal playback, wind and scrub use the same channel-aware stage',()=>{
 assert.equal((source.match(/pan=createTrackPanStage\(buffer,audioCtx\)/g)||[]).length,3);
 assert.equal((source.match(/connectTapeInsert\(i,pan\.output,rackInput,nodes\)/g)||[]).length,3);
});
test('stereo playback processing retains channel count and reverses both channels',()=>{
 assert.match(extract('physicalPlaybackBuffer'),/createBuffer\(source\.numberOfChannels,samples,sr\)/);
 assert.match(extract('physicalPlaybackBuffer'),/for\(let c=0;c<source\.numberOfChannels;c\+\+\)/);
 assert.match(extract('physicalPlaybackBuffer'),/for\(let ch=0;ch<buffer\.numberOfChannels;ch\+\+\)/);
});
test('no new recording, physical clock, bounce, or source mutation paths',()=>{
 assert.match(source,/function transportSnapshot\(/);
 assert.match(source,/function pcmRecToBuffer\(/);
 assert.doesNotMatch(extract('sourceChannelPresentation'),/getChannelData\([01]\)\.set\(/);
});

test('two-channel moving waveform actually draws separate upper/lower peak ranges',()=>{
 const draws=[],ctx={document:{createElement:()=>({width:0,height:0,getContext:()=>({setTransform(){},clearRect(){},beginPath(){},moveTo(x,y){draws.push(['top',x,y])},lineTo(x,y){draws.push(['bottom',x,y])},stroke(){}})})},
 window:{devicePixelRatio:1},trackAudioBuffers:[],state:{transport:'PLAYING',tracks:[{position:0,sourceStart:0,sourceEnd:null,reverse:false,sourceGainDb:0}]},
 activeRecorders:new Map(),selectedSourceBounds:()=>({start:0,end:1}),trackLoopLength:()=>1,effectiveTrackSpeed:()=>1,wrapTapePosition:(x,n)=>((x%n)+n)%n,
 tosWaveRasterCache:new WeakMap(),colours:['red'],Math,sourceChannelPresentation:()=> 'stereo'};
 const a=Float32Array.from({length:100},()=>.8),b=Float32Array.from({length:100},()=>.2);
 ctx.trackAudioBuffers=[{length:100,sampleRate:100,duration:1,numberOfChannels:2,getChannelData:c=>c?b:a}];
 const canvas={width:0,height:0,getBoundingClientRect:()=>({width:20,height:24}),getContext:()=>({setTransform(){},clearRect(){},drawImage(){}})};
 vm.createContext(ctx);vm.runInContext(extract('drawWaveToCanvas'),ctx);ctx.drawWaveToCanvas(canvas,0,true);
 const top=draws.filter(x=>x[0]==='top').map(x=>x[2]);
 assert.equal(top.length,40);assert.ok(top.slice(0,20).some(y=>y<9));assert.ok(top.slice(20).every(y=>y>12));
});
test('cached stereo raster remains immutable when only physical position changes',()=>{
 let rasterCount=0;const g={setTransform(){},clearRect(){},beginPath(){},moveTo(){},lineTo(){},stroke(){rasterCount++}};
 const ctx={document:{createElement:()=>({width:0,height:0,getContext:()=>g})},window:{devicePixelRatio:1},state:{transport:'PLAYING',tracks:[{position:0,sourceStart:0,sourceEnd:null,reverse:false}]},
 activeRecorders:new Map(),selectedSourceBounds:()=>({start:0,end:1}),trackLoopLength:()=>1,effectiveTrackSpeed:()=>1,wrapTapePosition:(x,n)=>((x%n)+n)%n,
 tosWaveRasterCache:new WeakMap(),colours:['red'],Math,sourceChannelPresentation:()=> 'stereo'};
 const a=Float32Array.from({length:100},(_,i)=>Math.sin(i)),b=Float32Array.from({length:100},(_,i)=>Math.cos(i));
 ctx.trackAudioBuffers=[{length:100,sampleRate:100,duration:1,numberOfChannels:2,getChannelData:c=>c?b:a}];
 const canvas={width:0,height:0,getBoundingClientRect:()=>({width:20,height:24}),getContext:()=>({setTransform(){},clearRect(){},drawImage(){}})};
 vm.createContext(ctx);vm.runInContext(extract('drawWaveToCanvas'),ctx);ctx.drawWaveToCanvas(canvas,0,true);
 assert.equal(rasterCount,2);ctx.state.tracks[0].position=.3;ctx.drawWaveToCanvas(canvas,0,true);assert.equal(rasterCount,2);
});
