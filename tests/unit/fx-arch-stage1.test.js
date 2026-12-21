const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const root=path.join(__dirname,'../..');
const FX=require('../../fxlab-phase1.js');
function library(){const window={DroneFXLabPhase1:FX};const c={window,Date,Math,Number,Array,Object,Map,Set,setInterval,clearInterval};vm.runInNewContext(fs.readFileSync(path.join(root,'fx-inserts-stage1.js'),'utf8'),c);return window.SFInsertStage1;}
class Param{constructor(v=0){this.value=v}cancelScheduledValues(){}setTargetAtTime(v){this.value=v}setValueAtTime(v){this.value=v}}
class Node{constructor(ctx,kind){this.ctx=ctx;this.kind=kind;this.connections=[];this.gain=new Param(1);this.frequency=new Param();this.Q=new Param();this.pan=new Param();this.delayTime=new Param()}
 connect(n){this.connections.push(n);return n}disconnect(){this.connections=[]}start(){this.started=true}stop(){this.stopped=true}setPeriodicWave(){}
}
class Context{constructor(){this.currentTime=1;this.sampleRate=48000;this.nodes=[];this.destination=this.createGain()}make(kind){const n=new Node(this,kind);this.nodes.push(n);return n}createGain(){return this.make('gain')}createOscillator(){return this.make('oscillator')}createChannelSplitter(){return this.make('splitter')}createChannelMerger(){return this.make('merger')}createBiquadFilter(){return this.make('biquad')}createPeriodicWave(){return {}}}
test('stage1 initialises exactly eight independent 4-slot empty transparent racks',()=>{
 const lib=library(),state=lib.normalize();assert.equal(state.tracks.length,8);assert.ok(state.tracks.every(t=>t.slots.length===4&&t.slots.every(s=>s.algorithm===null)));assert.equal(new Set(state.tracks.flatMap(t=>t.slots.map(s=>s.id))).size,32);
});
test('stage1 allocates no DSP nodes for empty slots and only a tremolo per occupied slot',()=>{
 const lib=library(),ctx=new Context(),state=lib.normalize(),control=lib.create(ctx,()=>state,()=>{});
 const rack=control.ensure(0);assert.equal(control.meter().instances,0);assert.equal(rack.input.connections[0],rack.dry);assert.equal(rack.chainInput.connections[0],rack.wet);assert.equal(rack.dry.connections[0],rack.output);assert.equal(rack.wet.connections[0],rack.output);
 control.change(0,0,{algorithm:'TREMOLO'});assert.equal(control.meter().instances,1);assert.equal(ctx.nodes.filter(n=>n.kind==='oscillator').length,4,'four existing Tremolo oscillators, not all FX engines');
 control.change(0,1,{algorithm:'TREMOLO'});assert.equal(control.meter().instances,2);assert.equal(ctx.nodes.filter(n=>n.kind==='oscillator').length,8);
});
test('stage1 duplicate effects have independent state, persist order and do not recreate on reorder',()=>{
 const lib=library(),state=lib.normalize(),ctx=new Context(),control=lib.create(ctx,()=>state,()=>{});const r=control.ensure(4);
 control.change(4,0,{algorithm:'TREMOLO'});control.change(4,1,{algorithm:'TREMOLO'});control.change(4,0,{parameters:{RATE:19,MIX:81}});control.change(4,1,{parameters:{RATE:77,MIX:24}});
 const first=r.slots[0].processor,second=r.slots[1].processor;control.move(4,0,1);
 assert.equal(r.slots[0].processor,second);assert.equal(r.slots[1].processor,first);assert.equal(state.tracks[4].slots[0].parameters.RATE,77);assert.equal(state.tracks[4].slots[1].parameters.RATE,19);
 const restored=lib.normalize(state);assert.equal(restored.tracks[4].slots[0].parameters.MIX,24);assert.equal(restored.tracks[4].slots[1].parameters.MIX,81);
});
test('stage1 effects are individually bypassable without losing settings',()=>{
 const lib=library(),ctx=new Context(),state=lib.normalize(),control=lib.create(ctx,()=>state,()=>{});control.ensure(7);
 control.change(7,0,{algorithm:'TREMOLO'});control.change(7,0,{parameters:{DEPTH:91}});control.change(7,0,{enabled:false});assert.equal(control.meter().active,0);assert.equal(state.tracks[7].slots[0].parameters.DEPTH,91);
 control.change(7,0,{enabled:true});assert.equal(control.meter().active,1);assert.equal(state.tracks[7].slots[0].parameters.DEPTH,91);
});
test('stage1 reconnects persistent insert rack after the reader meter without recording path changes',()=>{
 const wire=fs.readFileSync(path.join(root,'fourtrack-wireframe.js'),'utf8');assert.match(wire,/attachOutputMeter\(panOutput,insert\.input,nodes\)/);assert.match(wire,/insert\.output\.connect\(rackInput\)/);assert.match(wire,/insert\.downstreamConnected=true/);assert.match(wire,/insert\.output\.connect\(shared\.inputs\[i\]\)/);assert.match(wire,/main\.connect\(filter\)\.connect\(insert\.input\)/);
 const recorder=wire.slice(wire.indexOf('function writePcmFrame('),wire.indexOf('function writePcmFrame(')+3000);assert.doesNotMatch(recorder,/SFInsertStage1|ensureInsertRack|insertFxController/);
});
test('stage1 preserves approved multi-delay and shared-parallel production functions',()=>{
 const old=fs.readFileSync(path.join(root,'fxlab-phase1.js'),'utf8');assert.match(old,/function createParallel\(/);assert.match(old,/function particleDelaySeconds\(/);assert.match(old,/function createInsertTremolo\(/);
 const page=fs.readFileSync(path.join(root,'index.html'),'utf8');assert.match(page,/fx-inserts-stage1.js/);assert.match(page,/fx-inserts-stage1-ui.js/);
});
