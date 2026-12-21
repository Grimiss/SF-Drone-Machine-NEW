const test=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs');
const html=fs.readFileSync('index.html','utf8'),js=fs.readFileSync('visual/ts16-settings-relocation.js','utf8');
test('TS16 uses existing authoritative control nodes and keeps handlers intact',()=>{
 for(const id of ['saveUserPreferences','expNoiseGate','expSpliceQuality','expSpliceMix'])assert.match(html,new RegExp('id="'+id+'"'));
 assert.match(js,/nav\.insertBefore\(save/);assert.match(js,/machine\.appendChild\(gate\)/);assert.match(js,/dialog\.append\(close,splice\)/);
 assert.doesNotMatch(js,/cloneNode|\.innerHTML\s*=.*expSplice/);
});
test('TS16 provides a modal launch and dismissal without rewriting state',()=>{
 assert.match(js,/ts16SpliceSettings/);assert.match(js,/ts16SpliceModal/);assert.match(js,/Escape/);
 assert.doesNotMatch(js,/state\.tos\.|state\.character\./);
});
