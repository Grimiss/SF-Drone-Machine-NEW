const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'../..'),code=fs.readFileSync(path.join(root,'fourtrack-wireframe.js'),'utf8'),css=fs.readFileSync(path.join(root,'style.css'),'utf8'),html=fs.readFileSync(path.join(root,'index.html'),'utf8'),prefs=fs.readFileSync(path.join(root,'user-preferences.js'),'utf8');
test('RC180u identity and baseline effect controls',()=>{
 assert.match(html,/DM-P06R-PC04 · VISUAL CORRECTIONS · PC TEST/);assert.match(html,/DRONE MACHINE/);
 for(const l of ['RATE','TIME','COLOUR','FEEDBACK','SPREAD'])assert.match(html,new RegExp('data-label="'+l+'"'));
 assert.doesNotMatch(html,/<button[^>]*>WIDTH RATE/);
 assert.match(code,/tremBase\*speedFactor\*rateMul\(0\)/);assert.match(code,/\.52:state\.frs==='RELAX'\?\.38:\.28\)\*rateMul\(1\)/);
});
test('per-track complementary shelves are independently instantiated ahead of recovered HP/LP',()=>{
 assert.match(code,/TRACK_TILT_EQ=\{lowHz:650,highHz:1450,maxDb:15,timeConstant:\.035\}/);
 assert.match(code,/trackEqLow\.type='lowshelf'/);assert.match(code,/trackEqHigh\.type='highshelf'/);
 assert.match(code,/smoothParam\(nodes\.trackEqLow\.gain,-db/);assert.match(code,/smoothParam\(nodes\.trackEqHigh\.gain,db/);
 assert.match(code,/input\.connect\(trackEqLow\)\.connect\(trackEqHigh\)/);
 assert.ok(code.indexOf('input.connect(trackEqLow).connect(trackEqHigh)')<code.indexOf('input.connect(legacyHp).connect(legacyLp)'));
 assert.match(code,/updateTrackTiltEq\(i\)/);assert.match(code,/tr\.eq=v;updateTrackTiltEq\(i\);save\(\)/);
});
test('filter retains permanent legacy nodes with new Q and HP bound',()=>{
 assert.match(code,/x2Q:8/);assert.match(code,/normal:320,x2:750/);
 assert.match(code,/normal:4500,x2:350/);assert.match(code,/tc=\.025/);
 assert.match(code,/legacyHp\.type='highpass';legacyLp\.type='lowpass'/);
});
test('Width SPREAD has original centre, stronger positive and narrow negative without rate conversion',()=>{
 assert.match(code,/const spread=knob\(4\)\/100/);
 assert.match(code,/spread<0\?1\+spread\*\.9:1\+spread\*2\.0/);
 assert.match(code,/leftSpreadTime=clamp\(\.020\*spreadFactor,\.002,\.085\)/);
 assert.match(code,/rightSpreadTime=clamp\(\.034\*spreadFactor,\.003,\.095\)/);
 assert.match(code,/widthRateL\*speedFactor,now/);
 assert.doesNotMatch(code,/widthRateL\*speedFactor\*rateMul\(4\)/);
 const factor=v=>v<0?1+v*.9:1+v*2;
 assert.equal(factor(-1),.09999999999999998);assert.equal(factor(0),1);assert.equal(factor(1),3);
});
test('RC180t Width RATE not repurposed on migration; spread defaults 0',()=>{
 assert.match(code,/state\.effects\.knobs\[4\]=clamp\(Number\(state\.effects\.widthSpread\)\|\|0,-100,100\)/);
 assert.match(code,/if\(i===4\)state\.effects\.widthSpread=v/);
 assert.match(prefs,/widthSpread:effects\.widthSpread\?\?0/);
 assert.match(prefs,/filter:t\.filter\?\?0,eq:t\.eq\?\?0/);
});
test('four mini-rack lanes have EQ FILTER AUX1 AUX2 in declared order',()=>{
 const m=code.match(/<div class="auxKnobRow">(.*?)<\/div><\/div><\/div><div class="utilityBlock">/);
 assert.ok(m);const row=m[1];const labels=['data-control="eq"','data-control="filter"','data-control="osc"','data-control="modo"'];
 let last=-1;for(const label of labels){const i=row.indexOf(label);assert.ok(i>last,label);last=i;}
 assert.match(css,/grid-template-columns:repeat\(4,minmax\(0,1fr\)\)/);
 assert.match(css,/\.rc180rControlStrip \.utilityBlock \.armBtn\{top:0/);
 assert.match(css,/\.rc180rControlStrip \.utilityBlock \.muteBtn\{top:66px/);
});
