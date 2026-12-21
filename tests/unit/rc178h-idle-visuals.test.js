const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../../fourtrack-wireframe.js'),'utf8');
const osc=source.slice(source.indexOf('function drawAux1ScopeCanvas('),source.indexOf('function drawAux1Scopes('));
const delo=source.slice(source.indexOf('function drawDelometerCRT('),source.indexOf('function hexAlpha('));
test('Oscillifilter keeps a dim straight trace for each track at zero input',()=>{
 assert.match(osc,/signal=send>\.0001&&peak>=\.0005/);
 assert.match(osc,/signal&&data\?\(data\[idx\]\|\|0\):0/);
 assert.match(osc,/const lane=rackNodes\.oscLanes\?\.\[i\]/);
 assert.match(source,/if\(kind==='osc'\)\{drawAux1ScopeCanvas\(c\);return\}/);
 assert.match(osc,/globalAlpha=signal\?.*:\.25/);
 assert.doesNotMatch(osc,/if\(send<=\.0001\|\|peak<\.0005\)continue/);
});
test('Oscillifilter increases glow with signal level',()=>{
 assert.match(osc,/shadowBlur=signal\?3\+activity\*22:0/);
 assert.match(osc,/shadowColor=colours\[i\]/);
});
test('Delometer keeps inactive dots fixed, dim and without trails',()=>{
 assert.match(delo,/active\?o\.x:\.22\+i\*\.185/);
 assert.match(delo,/active\?o\.y:\.22\+i\*\.145/);
 assert.match(delo,/hexAlpha\(col,\.32\)/);
 assert.doesNotMatch(delo,/trailAlpha|\.trail\|\|\[\]/);
});
