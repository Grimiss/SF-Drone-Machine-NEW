const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const css=read('visual/ts06-track-font-pan.css'),html=read('index.html');
test('TS06 stylesheet follows TS05 and checkpoint title is updated',()=>{assert.ok(html.indexOf('ts06-track-font-pan.css')>html.indexOf('ts05-six-track-fixes.css'));assert.match(html,/DM-P06R-PC04-TS06/)});
test('real bundled Orbitron Black face is assigned exclusively to physical h3',()=>{assert.match(css,/Orbitron-Black\.ttf/);assert.match(css,/font-family: 'DMTrackOrbitronBlack' !important/);assert.match(css,/font-weight: 900 !important/);assert.match(css,/\.rc180zControlBay > h3/);assert.doesNotMatch(css,/track-name-display|\.miniLane|\.trackToggle/)});
test('PAN centre tick is above slider and old native-track white stripe is removed',()=>{assert.match(css,/\.panRow::after/);assert.match(css,/top: 10px !important/);assert.match(css,/height: 5px !important/);assert.match(css,/background: #1b1f20 !important/);});
