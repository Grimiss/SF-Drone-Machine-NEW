const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const html=fs.readFileSync(path.resolve(__dirname,'../../index.html'),'utf8');
const css=fs.readFileSync(path.resolve(__dirname,'../../style.css'),'utf8');
const js=fs.readFileSync(path.resolve(__dirname,'../../fourtrack-wireframe.js'),'utf8');
test('one outlined direction arrow appears above lanes, beside fixed playhead',()=>{
 assert.equal((html.match(/class="tosDirectionArrow"/g)||[]).length,1);
 assert.match(html,/<div class="tosBuiltHead">[\s\S]*?tosDirectionArrow[\s\S]*?<\/div>\s*<div class="tosOverview"/);
 assert.match(css,/\.tosDirectionArrow path\{fill:none;stroke:#f1efea/);
 assert.match(css,/left:calc\(50% - 51px\)/);
});
test('forward image scroll uses increasing phase; cached raster still independent of playhead position',()=>{
 assert.match(js,/const offset=\(\(\.5\+phase\)%1\+1\)%1\*r\.width/);
 assert.match(js,/const key=\[liveRec\|\|b,displayBuffer\?\.length/);
 assert.doesNotMatch(js,/const key=\[[^\n]*tr\.position/);
});
