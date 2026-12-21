const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'../..');
const css=fs.readFileSync(path.join(root,'visual/ts07-heading-occlusion.css'),'utf8');
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const base=fs.readFileSync(path.join(root,'visual/ts06-track-font-pan.css'),'utf8');
test('TS07 addresses nameplate occlusion by positioning the actual physical h3 text, not digital track name',()=>{
 assert.match(css,/\.rc180zControlBay\s*>\s*h3/);
 assert.match(css,/padding-left:\s*137px\s*!important/);
 assert.doesNotMatch(css,/track-name-display|\.name\b|\.miniLane/);
});
test('TS07 loads the actual locally bundled Black face and explicitly sizes the physical heading',()=>{
 assert.match(css,/font-family:\s*'DMTrackOrbitronBlack'\s*!important/);
 assert.match(css,/font-weight:\s*900\s*!important/);
 assert.match(css,/font-size:\s*23px\s*!important/);
 assert.match(base,/Orbitron-Black\.ttf/);
 assert.ok(fs.existsSync(path.join(root,'visual/orbitron/Orbitron-Black.ttf')));
});
test('TS07 is loaded after TS06 without modifying display, audio or controls',()=>{
 assert.ok(html.indexOf('visual/ts07-heading-occlusion.css')>html.indexOf('visual/ts06-track-font-pan.css'));
 assert.match(html,/<title>Sound Factory — Drone Machine DM-P06R-PC04-TS14 · Track Printing UAT<\/title>/);
});
