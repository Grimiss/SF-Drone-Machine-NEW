const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'../..');
const FX=require(path.join(root,'fxlab-phase1.js'));
const source=fs.readFileSync(path.join(root,'fxlab-tap-editor.js'),'utf8');
const ui=fs.readFileSync(path.join(root,'fxlab-phase1-ui.js'),'utf8');
const css=fs.readFileSync(path.join(root,'fxlab-tap-editor.css'),'utf8');
test('FX-IE-01 shared parallel sessions enable six FX with approved Multi-Delay defaults',()=>{
 const s=FX.parallelDefaults(),d=s.effects['MULTI-DELAY'];
 assert.equal(d.enabled,true);assert.equal(d.parameters.TIME,50);assert.equal(d.parameters.SPREAD,100);assert.equal(d.parameters.MIX,100);
 assert.equal(d.physics.frozen,false);assert.ok(Math.abs(d.physics.speed-(0.02*Math.pow(50,.4)))<1e-10);assert.ok(d.physics.balls.every(b=>Math.hypot(b.vx,b.vy)>0));
 assert.ok(FX.NAMES.filter(n=>n!=='MULTI-DELAY').every(n=>s.effects[n].enabled===true));
 assert.deepEqual(s.routing['MULTI-DELAY'],Array(8).fill(true));assert.equal(s.returns['MULTI-DELAY'],0);
});
test('MD-01 saved settings override new factory defaults, including frozen positions and velocities',()=>{
 const s=FX.parallelDefaults();const d=s.effects['MULTI-DELAY'];
 d.enabled=false;d.parameters.TIME=17;d.parameters.SPREAD=31;d.parameters.MIX=22;d.physics.speed=.03;
 d.physics.frozen=true;d.physics.balls[2]={x:.27,y:.64,vx:-.3,vy:.2};
 s.returns['MULTI-DELAY']=-8;s.routing['MULTI-DELAY'][7]=false;
 const v=FX.normalizeParallel(JSON.parse(JSON.stringify(s))).effects['MULTI-DELAY'];
 assert.equal(v.enabled,false);assert.equal(v.parameters.TIME,17);assert.equal(v.parameters.SPREAD,31);assert.equal(v.parameters.MIX,22);
 assert.equal(v.physics.speed,.03);assert.equal(v.physics.frozen,true);
 assert.deepEqual(v.physics.balls[2],{x:.27,y:.64,vx:-.3,vy:.2});
 const restored=FX.normalizeParallel(s);assert.equal(restored.returns['MULTI-DELAY'],-8);assert.equal(restored.routing['MULTI-DELAY'][7],false);
});
test('MD-01 frozen positioning neither throws balls nor advances simulation',()=>{
 assert.match(source,/if\(!state\.frozen\)\{/);assert.match(source,/if\(!c\.drag\.frozen&&arr\.length>1\)/);
 assert.match(source,/if\(e\.button!==0\)return;/);assert.doesNotMatch(source,/sfTapChaos/);
 assert.match(source,/c\.state\.frozen=!c\.state\.frozen/);
 assert.match(source,/api\.driveDelay\(track,v,state\)/);
});
test('MD-01 three-column layout and percentage readout share exact columns',()=>{
 assert.match(css,/\.sfTapSpeed,\.sfFxModule\[data-effect="MULTI-DELAY"\] \.sfMD01Params label/);
 assert.match(css,/grid-template-columns:78px minmax\(0,1fr\) 38px/);
 assert.match(source,/Number\(speed\.value\)\.toFixed\(0\)\+'%'/);
 assert.doesNotMatch(ui,/actions\.append\(audition\)/);
 assert.match(ui,/if\(name==='MULTI-DELAY'\)window\.DroneFXTapEditor\?\.attach\(card,0\)/);
 assert.match(ui,/sfV14TrackMatrix/);assert.match(ui,/sfV14Return/);
});
