const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'../..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
test('TS22: each track has one separate input readout and one SEL action button',()=>{
 const js=read('fourtrack-wireframe.js');
 assert.match(js,/<span class="inputModeLabel">INPUT: IN1<\/span><button class="inputSelect" type="button" aria-label="Select next track input">SEL<\/button>/);
 assert.match(js,/for\(let i=0;i<4;i\+\+\) tracks\.insertAdjacentHTML/);
 assert.match(js,/\$\('\.inputModeLabel',el\)\.textContent='INPUT: '\+mode\.label/);
});
test('TS22: SEL cycles existing input modes with existing recording lock and persistence',()=>{
 const js=read('fourtrack-wireframe.js');
 assert.match(js,/\$\('\.inputSelect',el\)\.onclick=\(\)=>\{if\(recordingControlLocked\(\)\)return;const choices=inputChoices\(\),current=normalizeInputMode\(tr\.input\)/);
 assert.match(js,/tr\.input=choices\[\(idx\+1\)%choices\.length\]\.key;releaseTrack9IfIdle\(\);syncTrack\(i\);if\(tr\.arm\)ensureInputMeter\(i\);save\(\)/);
 assert.match(js,/\['\.armBtn','\.sosBtn','\.inputSelect'\]\.forEach/);
});
test('TS22: Noise Gate-style fascia is scoped to the original track input area',()=>{
 const css=read('visual/ts22-input-select.css'),html=read('index.html');
 assert.match(css,/\.rc180zInputPanRow > \.inputRow > \.inputSelect/);
 assert.match(css,/\.rc180zInputPanRow > \.inputRow > \.inputModeLabel/);
 assert.match(css,/width:124px!important/);
 assert.match(css,/height:22px!important/);
 assert.match(css,/color:#d2d7d5!important/);
 assert.match(html,/visual\/ts22-input-select\.css/);
 assert.match(html,/visual\/ts22-checkpoint\.js/);
});
