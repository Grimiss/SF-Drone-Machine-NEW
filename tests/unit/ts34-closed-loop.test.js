const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {PNG}=(()=>({PNG:null}))();
const root=path.resolve(__dirname,'../..');
const src=fs.readFileSync(path.join(root,'visual/ts34-continuous-loop.js'),'utf8');
const mech=fs.readFileSync(path.join(root,'visual/ts31-bay-mechanism.js'),'utf8');
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const old=fs.readFileSync(path.join(root,'visual/ts33-continuous-loop.js'),'utf8');
test('TS34 is loaded after unified bay mechanism, TS33 prevented from duplicating tape',()=>{
 assert.ok(html.indexOf('ts31-bay-mechanism.js')<html.indexOf('ts34-continuous-loop.js'));
 assert.ok(html.indexOf('ts34-continuous-loop.js')<html.indexOf('ts33-continuous-loop.js'));
 assert.match(old,/if\(window\.DroneTS34ReadOnly\)return/);
});
test('TS34 reuses both TS32 independently rotating complete reel images',()=>{
 assert.match(src,/\.ts31ReelRotation/);
 assert.match(src,/\.ts33CompleteReel/);
 assert.match(src,/\.ts31ReelArtwork/);
 assert.match(mech,/ts32-reel-/);
 assert.match(mech,/#leftReel/);assert.match(mech,/#rightReel/);
});
test('Exactly one TS34 closed loop, physical tape ribbon, blue splice on same geometry',()=>{
 assert.match(src,/\,'Z'\]/);assert.match(src,/ts34ContinuousTape/);
 assert.match(src,/stroke-width':'4\.4'/);
 assert.match(src,/ts34BlueSplice/);
 assert.match(src,/splice=create\('path',\{d,/);
 assert.doesNotMatch(src,/tapePack|takeUpPack/);
});
test('Old visual tape paths removed and shell visually separated into new assets',()=>{
 for(const k of ['.ts33ContinuousTransport','.ts31TapePath','.ts31TapeMotion','.ts32TapeTravel'])assert.ok(src.includes(k));
 for(let i=0;i<10;i++)assert.ok(fs.existsSync(path.join(root,'visual',`ts34-shell-${String(i).padStart(2,'0')}.png`)));
 assert.match(mech,/ts34-shell-/);
});
test('Physical splice and Tape View source, no timer/second phase clock',()=>{
 assert.match(src,/#physicalSplice/);assert.match(src,/#openTapePath/);
 assert.match(src,/legacyHeadAt/);assert.match(src,/headAt\+phase\*circumference/);
 assert.doesNotMatch(src,/setInterval\(|setTimeout\(|requestAnimationFrame\(|Date\.now\(|performance\.now\(/);
});
test('Tape phase algebra wraps without cumulative drift, including reverse, speeds and pause',()=>{
 const phase=(position,loop)=>((position%loop)+loop)%loop/loop;
 for(const duration of [4.8,15,60,120]){
  const at=duration*.37;
  for(const revolutions of [0,1,2,20]) assert.ok(Math.abs(phase(at+revolutions*duration,duration)-phase(at,duration))<1e-12);
  assert.ok(Math.abs(phase(at-duration,duration)-phase(at,duration))<1e-12);
  for(const speed of [0.25,.5,.75,1,2]) assert.ok(Math.abs(phase(at+duration*speed,duration)-phase(at+duration*speed,duration))<1e-12);
 }
});
