const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const registry=require('../../instrument-registry'),routing=require('../../live-input-routing'),tape=require('../../tape-file'),fx=require('../../fxlab-phase1');
const source=fs.readFileSync(require.resolve('../../fourtrack-wireframe.js'),'utf8');
test('Stage 2: nine-channel effects state retains eight legacy sends and the two independent AUX racks',()=>{
 const raw=fx.parallelDefaults(8);raw.aux3=[10,20,30,40,50,60,70,80];raw.routing['MULTI-DELAY'][5]=false;
 const upgraded=fx.normalizeParallel(raw,9);assert.deepEqual(upgraded.aux3,[10,20,30,40,50,60,70,80,0]);assert.equal(upgraded.routing['MULTI-DELAY'].length,9);assert.equal(upgraded.routing['MULTI-DELAY'][5],false);
 const win={DroneFXLabPhase1:fx};vm.runInNewContext(fs.readFileSync(require.resolve('../../fx-arch02-library.js'),'utf8'),{window:win});vm.runInNewContext(fs.readFileSync(require.resolve('../../fx-inserts-stage1.js'),'utf8'),{window:win});
 const prev=win.SFInsertStage1.normalize(null,8);prev.tracks[5].rackLevel=64;prev.aux[1].soften=22;const next=win.SFInsertStage1.normalize(prev,9);assert.equal(next.tracks.length,9);assert.equal(next.aux.length,2);assert.equal(next.tracks[5].rackLevel,64);assert.equal(next.aux[1].soften,22);
});
test('Stage 2: migrated RC194 projects are expanded without a second relocation; monitoring stays off on project load',()=>{
 const mixer=registry.mixerDefaults().slice(0,4);mixer[0].level=21;mixer[1].level=78;const p={instrumentArchitecture:1,v14Mixer:mixer,tracks:[{internalSource:'T6'}],midiDocuments:[{id:'d'},{id:'s'}]};const out=registry.migrateProject(p);
 assert.equal(out.instrumentArchitecture,2);assert.equal(out.v14Mixer[0].level,21);assert.equal(out.v14Mixer[1].level,78);assert.equal(out.v14Mixer[4].source,'LIVE');assert.equal(out.v14Mixer[4].monitor,false);assert.equal(out.tracks,p.tracks);assert.equal(out.midiDocuments,p.midiDocuments);assert.equal(p.v14Mixer.length,4);
 const edited=registry.normalizeMixer([...out.v14Mixer.slice(0,4),{...out.v14Mixer[4],input:'S4:12',monitor:true,level:33}]);assert.equal(edited[4].input,'S4:12');assert.equal(edited[4].monitor,false);assert.equal(edited[4].level,33);
});
test('Stage 2: portable stereo PCM and corrected recording references survive migration and round trip',async()=>{
 const original={version:1,mode:'fixed',tracks:[{internalSource:'T5',audio:{length:2,sampleRate:48000,numberOfChannels:2,channels:[Float32Array.of(.25,-.25),Float32Array.of(.5,-.5)]}},{},{},{}],v14Mixer:registry.mixerDefaults().slice(0,4)};original.v14Mixer[0].level=71;const migrated=registry.migrateProject(original);assert.equal(migrated.tracks[0].internalSource,'T6');
 const loaded=await tape.decode(tape.encode(migrated));assert.equal(loaded.instrumentArchitecture,2);assert.equal(loaded.v14Mixer[1].level,71);assert.deepEqual([...loaded.tracks[0].audio.channels[0]],[.25,-.25]);assert.deepEqual([...loaded.tracks[0].audio.channels[1]],[.5,-.5]);assert.equal(original.tracks[0].internalSource,'T5');
});
test('Stage 2: direct stereo route connects the configured physical channel order and disposes only its own connections',()=>{
 const calls=[];const destination={};const merger={connect:(d)=>calls.push(['merge',d]),disconnect:d=>calls.push(['unmerge',d])};const ctx={createChannelMerger:n=>{assert.equal(n,2);return merger;}};const splitter={connect:(m,l,r)=>calls.push(['connect',m,l,r]),disconnect:(m,l,r)=>calls.push(['disconnect',m,l,r])};
 const con=routing.connectStereo(ctx,splitter,destination,routing.hardwareMode('S4:12'),16);assert.deepEqual(calls.slice(0,2),[['connect',merger,3,0],['connect',merger,11,1]]);con.dispose();con.dispose();assert.equal(calls.filter(c=>c[0]==='disconnect').length,2);assert.equal(calls.at(-1)[1],destination);
 const mono=routing.connectStereo(ctx,splitter,destination,routing.hardwareMode('M3'),4);assert.deepEqual(calls.slice(-3,-1),[['connect',merger,2,0],['connect',merger,2,1]]);mono.dispose();assert.throws(()=>routing.connectStereo(ctx,splitter,destination,routing.hardwareMode('S34'),2));
});
test('Stage 2: simultaneous Track 9 arm and monitor requests share one stereo connection, not invalidate one another',async()=>{
 const code=source.slice(source.indexOf('let live9Generation='),source.indexOf('async function selectTrack9Input'));let connects=0;const node={input:{},connectedSource:'NONE'};const liveState={input:'S12',monitor:true};const ctx={state:{v14Mixer:[null,null,null,null,liveState],tracks:[]},LIVE_INDEX:4,LIVE_RECORD_SOURCE:'T9',activeRecorders:new Map(),v14MixerAudio:[null,null,null,null,node],SF_ROUTE:{...routing,connectStereo:()=>{connects++;return {dispose(){}};}},audioCtx:{},inputSplitter:{},ensureInputStream:async()=>{},ensureV14Mixer:async()=>{},assertConfiguredHardware:()=>{},availableInputChannels:()=>2,applyV14MixerAudio:()=>{},disconnectLiveRoute:()=>{}};
 vm.createContext(ctx);vm.runInContext(code,ctx);const result=await vm.runInContext('Promise.all([ensureTrack9Input(),ensureTrack9Input()])',ctx);assert.deepEqual(Array.from(result),[true,true]);assert.equal(connects,1);assert.equal(node.connectedSource,'S12');
});
test('Stage 2: instrument and live audio have separate pre-fader recording tap, FX and monitor gate',()=>{
 const start=source.indexOf('const v14MixerAudio='),end=source.indexOf('const liveRouteJobs=',start);const ctx={LOWER_COUNT:5,LIVE_INDEX:4,state:{tracks:[],v14Mixer:registry.mixerDefaults(),sharedFx:{aux3:Array(9).fill(0)}},audioCtx:{currentTime:0},clamp:(v,a,b)=>Math.max(a,Math.min(v,b))};vm.createContext(ctx);vm.runInContext(source.slice(start,end),ctx);assert.equal(vm.runInContext('v14Audible(4)',ctx),false);ctx.state.v14Mixer[4].monitor=true;assert.equal(vm.runInContext('v14Audible(4)',ctx),true);ctx.state.v14Mixer[1].solo=true;assert.equal(vm.runInContext('v14Audible(4)',ctx),false);
 assert.match(source,/insert\.output\.connect\(nodes\.recordTap\)/);assert.match(source,/nodes\.recordTap\.connect\(pan\)\.connect\(main\)\.connect\(post\)/);assert.match(source,/return v14MixerAudio\[mode\.internalIndex\]\.recordTap/);
});
