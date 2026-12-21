const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'../..');
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
test('TS14: no second printed TRACK label is appended by pc03',()=>{
 const source=read('visual/pc03.js');
 assert.doesNotMatch(source,/createElement\('span'\);label\.className='printed-track-id'/);
 assert.match(read('fourtrack-wireframe.js'),/<h3>TRACK \$\{i\+1\}<\/h3>/);
});
test('TS14: BASS TREB and LP HP share one explicit font rule',()=>{
 const css=read('visual/ts13-track-printing.css');
 assert.match(css,/\.eqExtremes span,\s*#app[^{}]+\.filterExtremes span\s*\{[^}]*font-size:8px!important/);
});
