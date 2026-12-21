const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const code=fs.readFileSync(path.join(__dirname,'../../fourtrack-wireframe.js'),'utf8');
const html=fs.readFileSync(path.join(__dirname,'../../index.html'),'utf8');
const css=fs.readFileSync(path.join(__dirname,'../../style.css'),'utf8');
const helper=code.slice(code.indexOf('function tapeEditAudibleSourcePosition('),code.indexOf('function drawInlineSourceEditor(){')); 
test('EDIT indicator is present in all four inline lanes and absent from normal tape raster',()=>{
 assert.equal((html.match(/class="inlinePlayPosition"/g)||[]).length,4);
 assert.match(css,/\.inlineEditor \.inlinePlayPosition\{[^}]*width:1px;[^}]*background:#55aaff/);
 assert.match(css,/pointer-events:none/);
});
test('EDIT play position is derived from occupied physical buffer and source window',()=>{
 assert.match(code,/function tapeEditAudibleSourcePosition\(i\)/);
 assert.match(code,/selectedSourceBounds\(i,buffer\)/);
 assert.match(code,/const count=Math.max/);
 assert.match(code,/if\(readSample>=count\|\|count===0\)return null/);
 assert.match(code,/tr.reverse\?from\+count-1-readSample:from\+readSample/);
 assert.doesNotMatch(code.slice(code.indexOf('function tapeEditAudibleSourcePosition('),code.indexOf('function updateTapeEditPlayPosition(')),/performance\.now|Date\.now/);
});
test('EDIT indicator remains visible across stretched source and blank physical tape',()=>{
 assert.match(code,/const position=tapeEditPhysicalPlayPosition\(i\)/);
 assert.match(code,/inline.style.display=position===null\?'none':'block'/);
 assert.match(code,/position\/Math.max\(\.001,reg.duration\)/);
 assert.match(code,/if\(tosEditTrack!==i\)return/);
 assert.match(code,/const sourceAtHead=tapeEditPhysicalPlayPosition\(i\)/);
});
test('RC180bg normal waveform REV raster and offset remain intact',()=>{
 assert.match(code,/if\(moving&&tr\.reverse&&!liveRec\)/);
 assert.match(code,/const visualOffset=tr\.reverse&&!liveRec\?\(\(\.5-phase\)%1\+1\)%1\*r\.width:offset/);
 assert.match(code,/const offset=\(\(\.5\+phase\)%1\+1\)%1\*r\.width/);
});
test('transport audio and recorder functions remain separate from indicator',()=>{
 assert.doesNotMatch(helper,/transportSnapshot|physicalPlaybackBuffer|writePcmFrame|AudioWorklet|startTrackRecording|sourceGainDb|tapeEditSet/);
 assert.match(html,/DM-P06R-PC04 · VISUAL CORRECTIONS · PC TEST/);
 assert.match(html,/<title>Sound Factory — Drone Machine DM-P06R-PC04[^<]+<\/title>/);
});
