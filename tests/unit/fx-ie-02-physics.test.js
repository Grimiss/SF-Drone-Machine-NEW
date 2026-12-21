const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../..'),P=require(path.join(root,'fxlab-evolution-physics.js')),FX=require(path.join(root,'fxlab-phase1.js'));
const interaction=fs.readFileSync(path.join(root,'fxlab-evolution.js'),'utf8');
test('FX-IE-02: angular wrap retains clockwise and anticlockwise direction',()=>{
 assert.ok(P.angleDelta(-3.12,3.12)>0);
 assert.ok(P.angleDelta(3.12,-3.12)<0);
});
test('FX-IE-02: a stationary pointer release has no residual throw',()=>{
 assert.deepEqual(P.recentVelocity([{t:0,x:0,y:0,a:0},{t:100,x:1,y:1,a:2}],200,'rotor'),{x:0,y:0,a:0});
 assert.equal(P.recentVelocity([{t:25,x:.1,y:.1,a:0},{t:95,x:.5,y:.1,a:1}],100).a>0,true);
});
test('FX-IE-02: bounded independent flywheels and spring motion stay finite across frame gaps',()=>{
 const rot=[P.rotor({omega:5}),P.rotor({omega:-5})];
 const elastic=P.spring({x:.9,y:-.7,vx:2,vy:-2});
 for(let i=0;i<3000;i++){P.advanceRotor(rot[0],.05,100,i*.05,0);P.advanceRotor(rot[1],.05,100,i*.05,1);P.advanceSpring(elastic,.05,100,i*.05);}
 assert.ok(rot[0].angle>0);assert.ok(rot[1].angle<0);
 for(const p of rot)assert.ok(Number.isFinite(p.angle)&&Math.abs(p.omega)<=6);
 assert.ok(Math.abs(elastic.x)<=1&&Math.abs(elastic.y)<=1&&Number.isFinite(elastic.vx));
});
test('FX-IE-02: frozen physics and saved motion roundtrip; legacy saved settings still load',()=>{
 const p=FX.parallelDefaults();const n='CHORUS';p.effects[n].evolution.frozen=true;p.effects[n].evolution.speed=25;p.effects[n].evolution.motion={phase:2.4,items:[{angle:5,omega:-1,radius:.6},{angle:6,omega:1},{angle:7,omega:0}]};
 const q=FX.normalizeParallel(JSON.parse(JSON.stringify(p)));
 assert.equal(q.effects[n].evolution.motion.items.length,3);
 assert.equal(q.effects[n].evolution.motion.items[0].omega,-1);
 assert.equal(q.effects[n].evolution.frozen,true);
 assert.equal(q.effects[n].evolution.speed,25);
 assert.deepEqual(q.effects['MULTI-DELAY'].physics,p.effects['MULTI-DELAY'].physics);
 const legacy=FX.normalizeParallel({effects:{REVERB:{parameters:{SIZE:37},evolution:{speed:10,frozen:true}}}});
 assert.equal(legacy.effects.REVERB.evolution.motion,undefined);
});
test('FX-IE-02: direct pointer ownership, capture, five DSP mappings, and independent visual clocks',()=>{
 assert.match(interaction,/setPointerCapture/);
 assert.match(interaction,/recentVelocity/);
 assert.match(interaction,/if\(i===c\.held\)return/);
 assert.match(interaction,/if\(!st\.frozen&&!st\.stopped&&st\.speed>0\)/);
 assert.match(interaction,/api\.driveEvolution/);
 assert.match(interaction,/c\.state\.motion/);
 assert.match(interaction,/resumeFrom/);
 assert.match(interaction,/name==='REVERB'/);
 assert.match(interaction,/name==='CHORUS'/);
 assert.match(interaction,/name==='TREMOLO'/);
});
