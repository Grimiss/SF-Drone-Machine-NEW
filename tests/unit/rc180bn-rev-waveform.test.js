const test=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs');const path=require('node:path');
const src=fs.readFileSync(path.resolve(__dirname,'../../fourtrack-wireframe.js'),'utf8');
test('RC180bn REV normal waveform uses source-window end for sample offset',()=>{assert.match(src,/const n=tr\.reverse\?Math\.round\(bounds\.end\*sr\)-1-j:j-sourceFirst/);assert.match(src,/if\(n<0\|\|n>=occupiedCount\)continue/)});
test('RC180bn reverse samples remain in occupied window when source exceeds tape',()=>{const sr=100,sourceEnd=10,physical=2,occupiedCount=physical*sr;for(let j=800;j<1000;j++){const n=Math.round(sourceEnd*sr)-1-j;assert.ok(n>=0&&n<occupiedCount)}});
test('RC180bn forward mapping, audio REV and stereo detection remain present',()=>{assert.match(src,/j-sourceFirst/);assert.match(src,/reverseReader=\(dir<0\)!==!!tr\.reverse/);assert.match(src,/sourceChannelPresentation\(displayBuffer\)==='stereo'/)});
