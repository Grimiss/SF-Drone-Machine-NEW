'use strict';
const test=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs');const path=require('node:path');
const root=path.join(__dirname,'../..');const visual=name=>fs.readFileSync(path.join(root,'visual',name),'utf8');
const script=visual('ts31-bay-mechanism.js'), css=visual('ts32-bay-mechanism.css'),rack=visual('ts23-tape-rack.js');
test('TS32 roller derives STOP separation and PLAY contact from one fixed capstan',()=>{
 assert.match(script,/const rollerContactY=cap\.y\+4\.3\+pinchRadius\+0\.65/);
 assert.match(script,/const rollerStopY=rollerContactY\+13/);
 assert.match(script,/const rollerY=playing\?rollerContactY:rollerStopY/);
 assert.match(script,/const pinch=Object\.freeze\(\{x:cap\.x,y:rollerStopY\}\)/);
});
test('TS32 complete reel artwork and drive rotations share TS31 axes',()=>{
 assert.match(script,/const radius=45\*scale/);assert.match(script,/ts32-reel-\$\{id\}-\$\{i\}\.png/);
 assert.match(script,/\.ts31DriveRotation,\.ts31SpindleRotation,\.ts31ReelRotation/);
 assert.match(script,/const angles=\[read\('left'\),read\('right'\)\]/);
});
test('TS32 tape cue follows existing authoritative motion path offset, no animation clock',()=>{
 assert.match(script,/document\.querySelector\('#tapeMotionPath'\)/);
 assert.match(script,/getPointAtLength/);
 assert.match(script,/\.ts32TapeTravel/);
 assert.doesNotMatch(script,/setInterval|setTimeout|requestAnimationFrame/);
});
test('TS32 one persistent EJECT / CLOSE COVER action and double click',()=>{
 assert.match(rack,/bay\.innerHTML=open\?'CLOSE COVER'/);
 assert.match(rack,/bay\.onclick=\(\)=>openRack/);
 assert.match(css,/visibility:visible !important/);
 assert.match(script,/\.ts31CassetteHit'\)\.addEventListener\('dblclick'/);
});
test('TS32 preserves separate erase vs play head ownership',()=>{
 assert.match(script,/\.ts31EraseHead.*recording\?-7:0/);
 assert.match(script,/\.ts31PlayHead.*playing\?-7:0/);
});
