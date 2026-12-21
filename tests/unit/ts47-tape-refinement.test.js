const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../../visual/ts35-new-assets-assembly.js'),'utf8');
// TS50 supersedes TS48/TS49 state-dependent head deformation, without modifying timing.
test('TS50 tape and blue splice share one thicker authoritative width',()=>{
 assert.match(source,/const TAPE_WIDTH=18;/);
 assert.match(source,/ts45TapeBody[^\n]*'stroke-width':TAPE_WIDTH/);
 assert.match(source,/ts45BlueSplice[^\n]*'stroke-width':TAPE_WIDTH/);
});
test('TS50 longer splice stays centered on the same authoritative phase',()=>{
 assert.match(source,/const SPLICE_LENGTH=108;/);
 assert.match(source,/start=at-SPLICE_LENGTH\/2/);
 assert.match(source,/getPointAtLength\(normalized\)/);
 assert.doesNotMatch(source,/setInterval\(|setTimeout\(/);
});
test('TS50 one fixed lower tape line independent of STOP PLAY RECORD',()=>{
 assert.match(source,/const LOWER_TAPE_Y = GUIDE_L\.y \+ GUIDE_L\.r/);
 assert.match(source,/function tapeD\(_data\)/);
 assert.match(source,/L \$\{point\(lBottom\)\}/);
 assert.doesNotMatch(source,/const face=/);
 assert.doesNotMatch(source,/const nipTop=/);
});
test('TS50 actual head artwork rises to fixed tape line, existing transport remains authoritative',()=>{
 assert.match(source,/erase:\{x:385,down:1198,up:1128/);
 assert.match(source,/play:\{x:818,down:1200,up:1128/);
 assert.match(source,/svg\.classList\.contains\('mechanismRecording'\)/);
 assert.match(source,/const eraseEngaged=recordEngagedUntilStop&&eraseMode!=='OFF'/);
});
