const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../..'),lib=require(path.join(root,'fxlab-phase1.js'));
const script=fs.readFileSync(path.join(root,'fxlab-evolution.js'),'utf8'),physics=require(path.join(root,'fxlab-evolution-physics.js'));
function harness(){
 const state=lib.parallelDefaults(),timers=[],drives=[],saves=[];
 let time=1000;
 const api={evolutionState:n=>state.effects[n].evolution,driveEvolution:(name,values)=>{drives.push({name,values:{...values}});Object.assign(state.effects[name].parameters,values);},saveEvolution:()=>saves.push(time),read:()=>lib.normalizeParallel(state)};
 const window={DroneFXLabAccess:api,DroneFXLabPhase1:lib,SFEvolutionPhysics:physics};
 vm.runInNewContext(script,{window,performance:{now:()=>time},setInterval:(fn,ms)=>{timers.push({fn,ms});return timers.length;},Math,Number,Array,Object,document:{}});
 return {window,state,timers,drives,saves,step(dt=60){time+=dt;timers.forEach(t=>t.fn());}};
}
test('FX-IE-01: all five autonomous controllers start headless with one timer each',()=>{
 const h=harness();assert.equal(h.timers.length,5);assert.ok(h.timers.every(t=>t.ms===60));
 assert.equal(h.window.DroneFXEvolution.controllers.size,5);h.step();
 assert.deepEqual(new Set(h.drives.map(d=>d.name)),new Set(lib.EVOLUTION_NAMES));
});
test('FX-IE-01: frozen panels do not schedule evolution DSP changes',()=>{
 const h=harness();h.state.effects.REVERB.evolution.frozen=true;h.state.effects.CHORUS.evolution.speed=0;
 h.step();assert.equal(h.drives.some(x=>x.name==='REVERB'),false);assert.equal(h.drives.some(x=>x.name==='CHORUS'),false);
 assert.ok(h.drives.some(x=>x.name==='TREMOLO'));
});
test('FX-IE-01: evolution updates only approved parameters and stays within range',()=>{
 const h=harness();for(let i=0;i<120;i++)h.step();
 for(const d of h.drives){for(const [k,v] of Object.entries(d.values)){assert.ok(k in lib.SPEC[d.name]);assert.ok(v>=0&&v<=100);}}
 assert.ok(h.saves.length>0&&h.saves.length<5,'shared periodic save must be throttled');
});
test('FX-IE-01: re-normalisation restores saved evolution values and manual freeze state',()=>{
 const h=harness();h.state.effects.REVERB.evolution.frozen=true;h.state.effects.REVERB.evolution.values.SIZE=74;h.state.effects.REVERB.evolution.points[0]={x:.21,y:.76};
 const restored=lib.normalizeParallel(h.state);assert.equal(restored.effects.REVERB.evolution.frozen,true);assert.equal(restored.effects.REVERB.evolution.values.SIZE,74);assert.equal(restored.effects.REVERB.evolution.points[0].x,.21);
});
