const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../..');
const P=require(path.join(root,'fxlab-evolution-physics.js'));
const FX=require(path.join(root,'fxlab-phase1.js'));
const ui=fs.readFileSync(path.join(root,'fxlab-evolution.js'),'utf8');
test('FX-IE-03: released flywheels retain signed velocity indefinitely',()=>{
 const a=P.rotor({angle:0,omega:1.7}),b=P.rotor({angle:0,omega:-2.4});
 for(let i=0;i<5000;i++){P.advanceRotor(a,.02,50);P.advanceRotor(b,.02,50);}
 assert.equal(a.omega,1.7);assert.equal(b.omega,-2.4);
 assert.ok(a.angle>100);assert.ok(b.angle< -100);
});
test('FX-IE-03: spring oscillates repeatedly between gesture and resting configuration',()=>{
 const p=P.spring({x:.8,y:-.5,ampX:.8,ampY:-.5,cycle:0,frequency:1});
 let min=1,max=-1;for(let i=0;i<800;i++){P.advanceSpring(p,.02,50);min=Math.min(min,p.x);max=Math.max(max,p.x);}
 assert.ok(min<.02);assert.ok(max>.78);
 assert.ok(Math.abs(p.ampX-.8)<1e-8);
});
test('FX-IE-03: freeze at speed zero does not advance physics',()=>{
 const p=P.rotor({angle:1,omega:3}),q=P.spring({x:.7,y:.5,ampX:.7,ampY:.5});
 P.advanceRotor(p,.05,0);P.advanceSpring(q,.05,0);
 assert.equal(p.angle,1);assert.equal(q.x,.7);assert.equal(q.y,.5);
});
test('FX-IE-03: new shared effect MIX defaults 100%; saved MIX is preserved',()=>{
 const names=FX.EVOLUTION_NAMES,blank=FX.parallelDefaults();
 for(const n of names)assert.equal(blank.effects[n].parameters.MIX,100,n);
 const old=FX.normalizeParallel({effects:{REVERB:{enabled:false,parameters:{MIX:43}},CHORUS:{parameters:{RATE:20}}}});
 assert.equal(old.effects.REVERB.parameters.MIX,43);
 assert.equal(old.effects.REVERB.enabled,false);
 assert.equal(old.effects.CHORUS.parameters.MIX,100);
 assert.equal(old.effects['MULTI-DELAY'].parameters.MIX,100);
});
test('FX-IE-03: stopped state and saved motion persist without touching delay',()=>{
 const source=FX.parallelDefaults();const delay=JSON.stringify(source.effects['MULTI-DELAY']);
 const s=source.effects.REVERB.evolution;s.stopped=true;s.motion={phase:1,items:[{x:.6,y:-.3,ampX:.6,ampY:-.3,cycle:4,frequency:2}]};
 const restored=FX.normalizeParallel(JSON.parse(JSON.stringify(source)));
 assert.equal(restored.effects.REVERB.evolution.stopped,true);
 assert.equal(restored.effects.REVERB.evolution.motion.items[0].ampX,.6);
 assert.equal(restored.effects.REVERB.evolution.motion.items[0].frequency,2);
 assert.equal(JSON.stringify(restored.effects['MULTI-DELAY']),delay);
});
test('FX-IE-03: reset is an in-module control, no new editor',()=>{
 assert.match(ui,/sfEvoReset/);assert.match(ui,/c\.state\.stopped=true/);
 assert.match(ui,/c\.state\.frozen/);assert.doesNotMatch(ui,/gestureRec|gestureTimeline/);
});
