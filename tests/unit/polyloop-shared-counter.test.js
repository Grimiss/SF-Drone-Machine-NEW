const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../../fourtrack-wireframe.js'),'utf8');
test('Polyloop counter derives its period from longest published track only',()=>{
 assert.match(source,/function displayTapeLoop\(\)/);
 assert.match(source,/state\.mode!=='poly'\)return effectiveLoop\(\)/);
 assert.match(source,/trackAudioBuffers\[i\]\?trackLoopLength\(i\):0/);
 assert.match(source,/Math\.max\(\.\.\.lengths\)/);
 assert.match(source,/function displayTapePosition\(\)/);
 assert.match(source,/trackAudioBuffers\[i\]/);
 assert.match(source,/formatTime\(displayTapePosition\(\)\)/);
 assert.match(source,/formatTime\(displayTapeLoop\(\)\)/);
});
