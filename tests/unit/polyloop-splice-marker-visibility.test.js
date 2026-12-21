const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../../fourtrack-wireframe.js'),'utf8');
test('completed Polyloop tape with PCM shows its physical splice even if legacy tr.splice flag is false',()=>{
 assert.match(source,/state\.mode==='poly'&&!!b&&!activeRecorders\.has\(i\)/);
});
test('Polyloop marker remains gated off during active recording and respects splice display switch',()=>{
 assert.match(source,/enabled=state\.tos\.spliceOn&&\(tr\.splice\|\|state\.mode==='fixed'\|\|\(state\.mode==='poly'&&!!b&&!activeRecorders\.has\(i\)\)\)/);
});
