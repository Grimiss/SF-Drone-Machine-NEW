const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'../..'),code=fs.readFileSync(path.join(root,'fourtrack-wireframe.js'),'utf8'),html=fs.readFileSync(path.join(root,'index.html'),'utf8'),css=fs.readFileSync(path.join(root,'style.css'),'utf8'),prefs=fs.readFileSync(path.join(root,'user-preferences.js'),'utf8');
test('five new effect knobs in specified order under original faders',()=>{
 const cells=[...html.matchAll(/<div class="effectCell">([^\n]*)/g)].map(m=>m[1]);
 assert.equal(cells.length,5);
 ['RATE','TIME','COLOUR','FEEDBACK','SPREAD'].forEach((label,i)=>{
  assert.match(cells[i],new RegExp('<input class="fxFader"[^>]*><div class="fxKnobControl"><div class="knob fxKnob bipolarKnob"[^>]*data-label="'+label+'"'));
 });
});
test('new bipolar interaction uses signed -100..100 with centre-reset, wheel and drag',()=>{
 assert.match(code,/function setupBipolarKnob/);assert.match(code,/clamp\(startValue\+\(startY-e.clientY\)\*1\.1,-100,100\)/);
 assert.match(code,/addEventListener\('dblclick',\(\)=>\{value=0;change\(\)\}\)/);assert.match(code,/addEventListener\('wheel'/);
});
test('five knob mappings retain original defaults and stereo DSP graph',()=>{
 assert.match(code,/rateMul=i=>Math\.pow\(2,knob\(i\)\/100\)/);
 assert.match(code,/tremBase\*speedFactor\*rateMul\(0\)/);
 assert.match(code,/\.52:state\.frs==='RELAX'\?\.38:\.28\)\*rateMul\(1\)/);
 assert.match(code,/clamp\(-9\+14\*rv\+knob\(2\)\*\.09,-18,14\)/);
 assert.match(code,/\.12\*\(1\+knob\(3\)\/100\)/);
 assert.match(code,/\.105\*\(1\+knob\(3\)\/100\)/);
 assert.doesNotMatch(code,/ph\*\.24/);assert.doesNotMatch(code,/ph\*\.21/);
 assert.match(code,/widthRateL\*speedFactor/);
});
test('all five effect faders unchanged and parameter changes reuse fixed graph',()=>{
 assert.equal((html.match(/class="fxFader"/g)||[]).length,5);assert.equal((html.match(/class="knob fxKnob bipolarKnob"/g)||[]).length,5);
 assert.match(code,/function applyRackParams\(\)/);assert.doesNotMatch(code,/setupBipolarKnob[\s\S]{0,400}ensureGlobalRack\(/);
});
test('original highpass + lowpass topology and CP02 exact filter constants',()=>{
 for(const text of ['neutralQ:.7','normalQ:1','x2Q:8','normalStrength:.55','neutral:20,normal:320,x2:750','neutral:20000,normal:4500,x2:350'])assert.ok(code.includes(text),text);
 assert.match(code,/input\.connect\(legacyHp\)\.connect\(legacyLp\)/);
 assert.match(code,/legacyHp\.type='highpass';legacyLp\.type='lowpass'/);
 assert.match(code,/tc=\.025/);
 assert.match(code,/if\(strength>=\.001\)/);
});
test('four independent filter instances and controls, updated in place',()=>{
 assert.match(code,/for\(let i=0;i<4;i\+\+\) tracks\.insertAdjacentHTML/);
 assert.match(code,/data-control="filter" data-value="0"/);
 assert.match(code,/const legacyHp=context\.createBiquadFilter\(\),legacyLp=context\.createBiquadFilter\(\)/);
 assert.match(code,/updateLegacyTrackFilter\(i\)/);
 assert.match(code,/nodes.legacyHp=legacyHp;nodes.legacyLp=legacyLp/);
});
test('preserved state and backwards-compatible defaults',()=>{
 assert.match(code,/knobs:\[0,0,0,0,0\]/);assert.match(code,/filter:0,eq:0,level:75/);
 assert.match(code,/state\.effects\.knobs\?\.\[i\]\?\?0/);
 assert.match(prefs,/knobs:clone\(effects\.knobs\|\|\[0,0,0,0,0\]\)/);
 assert.match(prefs,/filter:t\.filter\?\?0/);
});
test('Master TONE remains highshelf, not falsely mapped as bipolar tilt',()=>{
 assert.match(code,/masterTone\.type='highshelf';masterTone\.frequency\.value=2500/);
 assert.match(code,/trackTiltEqLow|trackEqLow/);
});
