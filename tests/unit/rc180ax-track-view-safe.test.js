const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'../..');
const js=fs.readFileSync(path.join(root,'fourtrack-wireframe.js'),'utf8');
const css=fs.readFileSync(path.join(root,'style.css'),'utf8');
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
test('visible hardware arrow retains position/shape and has 60% opacity',()=>{
 assert.match(css,/\.rc180arDirectionArrow\{opacity:\.6!important\}/);
 assert.match(html,/tosDirectionArrow/);
});
test('four rotation labels and sixteen selectors are preserved in each lane',()=>{
 assert.equal((html.match(/class="rotationPatternLabel"/g)||[]).length,4);
 assert.equal((html.match(/class="rotationCell"/g)||[]).length,64);
 assert.match(css,/rotationPatternLabel\{font-size:8\.6px!important/);
});
test('EDIT toggles the same inline lane and active button state, no separate DONE',()=>{
 assert.match(js,/if\(tosEditTrack===i\)\{closeInlineTosEditor\(\);return;\}/);
 assert.match(js,/\.laneEdit',lane\)\?\.classList\.add\('active'\)/);
 assert.match(js,/\.laneEdit',lane\)\?\.classList\.remove\('active'\)/);
 assert.doesNotMatch(html,/class="inlineDone"/);
 assert.match(html,/class="inlineEditor hidden"/);
});
test('existing original PCM, physical tape and source-gain visual semantics unchanged',()=>{
 assert.match(js,/function physicalPlaybackBuffer\(original,i\)/);
 assert.match(js,/const capacity=Math\.max\(0,Math\.min\(source\.duration-start,end-start,seconds\*rate\)\)/);
 assert.match(js,/const sourceDb=tr\.sourceGainDb\|\|0/);
 assert.match(js,/peak\*Math\.pow\(10,sourceDb\/20\)/);
 assert.match(js,/const physicalInputs=livePhysicalPreparationInputs\(buffer,i\);physicalInputs\.eraseHead=liveEraseHeadInputs\(i\);physicalInputs\.splice=liveSpliceInputs\(i,physicalInputs\);source\.buffer=physicalPlaybackBuffer\(buffer,i,physicalInputs\)/);
});
