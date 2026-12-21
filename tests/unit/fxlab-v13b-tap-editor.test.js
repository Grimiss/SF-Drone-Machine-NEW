const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const FX=require('../../fxlab-phase1.js');
const physics=require('../../fxlab-ball-physics.js');
const src=fs.readFileSync(path.join(__dirname,'../../fxlab-tap-editor.js'),'utf8');
const ui=fs.readFileSync(path.join(__dirname,'../../fxlab-phase1-ui.js'),'utf8');
const css=fs.readFileSync(path.join(__dirname,'../../fxlab-tap-editor.css'),'utf8');
test('six independent pan/feedback taps and physics persist independently by track',()=>{
 const states=Array.from({length:4},()=>FX.defaults());
 const one=states[0].effects['MULTI-DELAY'];
 one.delays[3].feedback=82;one.delays[3].pan=-.67;
 one.physics.balls[3]={x:.17,y:.82,vx:.3,vy:-.1};one.physics.speed=2.5;
 const restored=FX.normalize(JSON.parse(JSON.stringify(states[0])));
 assert.equal(restored.effects['MULTI-DELAY'].delays[3].feedback,82);
 assert.equal(restored.effects['MULTI-DELAY'].physics.balls[3].vx,.3);
 assert.ok(Math.abs(restored.effects['MULTI-DELAY'].physics.speed-(.02*Math.pow(50,.8)))<1e-10);
 assert.ok(Math.abs(states[1].effects['MULTI-DELAY'].physics.speed-(.02*Math.pow(50,.4)))<1e-10);
});
test('old shared FEEDBACK is migrated to independent feedback coefficients',()=>{
 const old=FX.defaults();old.effects['MULTI-DELAY'].parameters.FEEDBACK=48;
 delete old.effects['MULTI-DELAY'].delays;delete old.effects['MULTI-DELAY'].physics;
 const d=FX.normalize(old).effects['MULTI-DELAY'];
 assert.ok(d.delays.every(x=>x.feedback===48));
 assert.equal(d.physics.mode,'LIVE');
});
test('square instrument, FREEZE and BALL SPEED embedded directly without popup',()=>{
 assert.match(ui,/DroneFXTapEditor\?\.attach\(card,0\)/);
 assert.doesNotMatch(ui,/sfFxTapOpen|DroneFXTapEditor\?\.open/);
 assert.match(css,/aspect-ratio:1\/1/);
 assert.match(src,/card\.append\(panel\)/);
 assert.doesNotMatch(src,/sfTapChaos/);assert.match(src,/sfTapFreeze/);assert.doesNotMatch(src,/sfTapRec/);assert.match(src,/sfTapSpeed/);
 assert.match(src,/api\.driveDelay\(track,v,state\)/);
 assert.doesNotMatch(src,/document\.body\.append\(panel\)/);
 const html=fs.readFileSync(path.join(__dirname,'../../index.html'),'utf8');
 assert.match(html,/fxlab-ball-physics\.js/);
});
test('physics wall reflections and equal mass collisions remain bounded',()=>{
 const v=[{x:.92,y:.4,vx:.5,vy:0},{x:.24,y:.5,vx:.3,vy:0},{x:.36,y:.5,vx:-.3,vy:0}];
 for(let i=0;i<1500;i++)physics.step(v,.016);
 for(const b of v){assert.ok(b.x>=physics.R-1e-6&&b.x<=1-physics.R+1e-6);assert.ok(b.y>=physics.R-1e-6&&b.y<=1-physics.R+1e-6);assert.ok(Number.isFinite(b.vx)&&Number.isFinite(b.vy));}
});
test('recording sample interpolates actual XY trajectories',()=>{
 const frames=[[0,.1,.2,.1,.2,.1,.2,.1,.2,.1,.2,.1,.2],[1,.8,.7,.8,.7,.8,.7,.8,.7,.8,.7,.8,.7]];
 const mid=physics.sample(frames,.5,1);assert.ok(mid[0].x>.4&&mid[0].x<.6);
});

test('default balls move in LIVE and freeze survives persistence',()=>{
 const v=FX.defaults();const physics=v.effects['MULTI-DELAY'].physics;
 assert.ok(physics.balls.every(b=>Number.isFinite(b.vx)&&Number.isFinite(b.vy)&&Math.hypot(b.vx,b.vy)>0));
 physics.frozen=true;physics.balls[0].vx=.3;
 const restored=FX.normalize(JSON.parse(JSON.stringify(v))).effects['MULTI-DELAY'].physics;
 assert.equal(restored.frozen,true);assert.equal(restored.balls[0].vx,.3);
});
test('stationary ball picks up momentum from a moving ball, while untouched balls remain at rest',()=>{
 const balls=[{x:.3,y:.5,vx:.4,vy:0},{x:.44,y:.5,vx:0,vy:0},{x:.8,y:.8,vx:0,vy:0}];
 for(let i=0;i<8;i++)physics.step(balls,.02);
 assert.ok(balls[1].vx>.1);assert.equal(balls[2].vx,0);
});
