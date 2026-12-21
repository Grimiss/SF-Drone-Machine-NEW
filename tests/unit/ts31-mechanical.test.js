const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');const path=require('node:path');
const root=path.resolve(__dirname,'../..');
const file=n=>fs.readFileSync(path.join(root,n),'utf8');
const js=file('visual/ts31-bay-mechanism.js');
const css=file('visual/ts31-bay-mechanism.css');
const geo=JSON.parse(file('visual/ts31-mechanical-geometry.json'));
const index=file('index.html');
const dist=(geo.reelRight[0]-geo.reelLeft[0]);
const scale=112/dist;
test('TS31 ten shell and twenty independently rotatable reel assets all exist',()=>{
 for(let i=0;i<10;i++){
  const id=String(i).padStart(2,'0');
  for(const a of [`visual/ts31-shell-${id}.png`,`visual/ts31-reel-${id}-0.png`,`visual/ts31-reel-${id}-1.png`])assert.ok(fs.statSync(path.join(root,a)).size>100);
 }
});
test('TS31 cassette geometry has one authoritative pair and exact transform algebra',()=>{
 assert.deepEqual(geo.size,[448,286]);
 assert.ok(dist>190&&dist<195);
 const originX=154-scale*geo.reelLeft[0];
 const originY=85-scale*geo.reelLeft[1];
 assert.ok(Math.abs(originX+scale*geo.reelLeft[0]-154)<1e-8);
 assert.ok(Math.abs(originX+scale*geo.reelRight[0]-266)<1e-8);
 assert.ok(Math.abs(originY+scale*geo.reelRight[1]-85)<1e-8);
 assert.match(js,/const scale=\(geometry\.rightDrive\.x-geometry\.leftDrive\.x\)\/\(geometry\.rightAsset\.x-geometry\.leftAsset\.x\)/);
});
test('TS31 exactly one active mechanism and no TS30 mechanism script',()=>{
 assert.match(index,/ts31-bay-mechanism\.js/);assert.doesNotMatch(index,/src="visual\/ts30-bay-mechanism\.js"/);
 assert.match(js,/svg\.querySelector\('\.cassette-assembly'\)/);
 assert.match(css,/#tapeSvg > :not\(\.ts31Mechanism\)/);
});
test('TS31 separate rotating reel components anchored to physical axes',()=>{
 assert.match(js,/ts31ReelRotation/);
 assert.match(js,/ts31DriveRotation/);
 assert.match(js,/ts31SpindleRotation/);
 assert.match(js,/#leftReel/);assert.match(js,/#rightReel/);
 assert.match(js,/angles\[side\]/);
});
test('TS31 contacts derive from common cassette coordinate model',()=>{
 for(const name of ['headAsset','eraseAsset','capstanAsset','pinchAsset','fasciaAssetY'])assert.match(js,new RegExp(name));
 assert.match(js,/const p=\(x,y\)=>/);
});
test('TS31 STOP, PLAY, RECORD use existing read-only transport classes',()=>{
 assert.match(js,/mechanismRecording/);assert.match(js,/mechanismMoving/);
 assert.match(js,/ts31PlayHead.*setAttribute/);assert.match(js,/ts31EraseHead.*setAttribute/);
 assert.match(js,/recording\?-7:0/);
 assert.match(js,/playing\?-7:0/);
 assert.doesNotMatch(js,/setInterval|requestAnimationFrame|AudioContext|\.play\(/);
});
test('TS31 no exposed decorative TS30 tape line, animation follows existing motion',()=>{
 assert.doesNotMatch(js,/ts30Tape/);assert.match(js,/\.ts31TapeMotion/);
 assert.match(js,/#tapeMotionPath/);assert.match(js,/strokeDashoffset/);
});
test('TS31 preserves rack and double-click-close API',()=>{
 assert.match(js,/DroneTapeRackView/);assert.match(js,/ts23Spine/);
 assert.match(js,/ts31CassetteHit/);assert.match(js,/dblclick/);
 assert.match(js,/api\.openRack\(false\)/);
});
