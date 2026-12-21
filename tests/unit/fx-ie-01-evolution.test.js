const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../..'),FX=require(path.join(root,'fxlab-phase1.js'));
const ui=fs.readFileSync(path.join(root,'fxlab-phase1-ui.js'),'utf8');
const motion=fs.readFileSync(path.join(root,'fxlab-evolution.js'),'utf8');
const host=fs.readFileSync(path.join(root,'fourtrack-wireframe.js'),'utf8');
test('FX-IE-01: five evolution modules use existing parameter keys',()=>{
 const names=['PHASE / FLANGE','REVERB','CHORUS','TAPE SATURATION','TREMOLO'];
 assert.deepEqual(FX.EVOLUTION_NAMES,names);
 const p=FX.parallelDefaults();for(const n of names){assert.equal(p.effects[n].enabled,true);assert.equal(p.effects[n].evolution.frozen,false);assert.equal(p.effects[n].evolution.speed,50);for(const k of Object.keys(p.effects[n].evolution.values))assert.ok(k in p.effects[n].parameters);}
 assert.equal(p.effects['MULTI-DELAY'].evolution,undefined);
});
test('FX-IE-01: saved frozen and OFF states roundtrip without affecting Multi-Delay physics',()=>{
 const p=FX.parallelDefaults(),old=structuredClone(p.effects['MULTI-DELAY'].physics);
 for(const n of FX.EVOLUTION_NAMES){const e=p.effects[n];e.enabled=false;e.evolution.frozen=true;e.evolution.speed=0;e.evolution.phase=1.25;e.evolution.values[Object.keys(e.evolution.values)[0]]=12;e.evolution.points[0]={x:.34,y:.67};}
 const restored=FX.normalizeParallel(JSON.parse(JSON.stringify(p)));
 for(const n of FX.EVOLUTION_NAMES){assert.equal(restored.effects[n].enabled,false);assert.equal(restored.effects[n].evolution.frozen,true);assert.equal(restored.effects[n].evolution.speed,0);assert.equal(restored.effects[n].evolution.phase,1.25);assert.deepEqual(restored.effects[n].evolution.points[0],{x:.34,y:.67});}
 assert.deepEqual(restored.effects['MULTI-DELAY'].physics,old);
});
test('FX-IE-01: protects all eight routing selectors and effect returns',()=>{
 const p=FX.parallelDefaults();for(const n of FX.EVOLUTION_NAMES){p.routing[n][4]=false;p.returns[n]=-12;}
 const r=FX.normalizeParallel(p);for(const n of FX.EVOLUTION_NAMES){assert.equal(r.routing[n].length,8);assert.equal(r.routing[n][4],false);assert.equal(r.returns[n],-12);}
 assert.match(ui,/sfV14TrackMatrix/);assert.match(ui,/sfV14Return/);
});
test('FX-IE-01: all visual mechanisms attach in-module and share one timer/controller per effect',()=>{
 assert.match(ui,/DroneFXEvolution\?\.attach\(card,name\)/);
 assert.doesNotMatch(ui,/actions\.append\(audition\)/);
 assert.match(motion,/controllers\.has\(name\)/);
 assert.match(motion,/setInterval\(\(\)=>tick\(c\),60\)/);
 assert.match(motion,/if\(!st\.frozen&&!st\.stopped&&st\.speed>0\)/);assert.match(motion,/if\(i===c\.held\)return/);
 assert.match(motion,/api\.driveEvolution\(c\.name,clean\)/);
 assert.match(motion,/c\.state\.frozen=!c\.state\.frozen/);
 assert.match(host,/driveEvolution:\(name,values\)=>/);
});
test('FX-IE-01: saved legacy state remains compatible',()=>{
 const old=FX.normalizeParallel({effects:{'PHASE / FLANGE':{enabled:false,parameters:{RATE:10}}}});
 assert.equal(old.effects['PHASE / FLANGE'].enabled,false);assert.equal(old.effects['PHASE / FLANGE'].evolution.speed,50);
 assert.equal(old.effects['PHASE / FLANGE'].evolution.values.RATE,10);
 assert.equal(old.effects['MULTI-DELAY'].parameters.MIX,100);
});
