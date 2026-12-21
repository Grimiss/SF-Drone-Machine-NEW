const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'../..');
const css=fs.readFileSync(path.join(root,'visual/ts24-physical-tape-rack.css'),'utf8');
const js=fs.readFileSync(path.join(root,'visual/ts23-tape-rack.js'),'utf8');
test('all cassette hit regions have transparent backgrounds including worn and degraded overrides',()=>{
 assert.match(css,/button\.ts23Spine\.degraded/);
 assert.match(css,/button\.ts23Spine\.worn/);
 assert.match(css,/background:transparent!important/);
 assert.match(css,/background-image:none!important/);
});
test('physical rack has a visible accessible close button wired to close the bay',()=>{
 assert.match(js,/<button type="button" class="ts23RackClose" aria-label="Close tape rack">CLOSE RACK<\/button>/);
 assert.match(js,/close\.onclick=\(\)=>openRack\(false\)/);
 assert.match(css,/\.ts23TapeRack \.ts23RackClose\s*\{\s*display:block!important/);
});
test('rack selection remains ten transparent interactive cassette positions',()=>{
 assert.match(js,/for\(let n=0;n<10;n\+\+\)/);
 assert.match(js,/api\.select\(n\)/);
 assert.match(css,/ts24-ga-tape-rack\.png/);
});
