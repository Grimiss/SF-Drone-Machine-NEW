const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const css=fs.readFileSync(path.join(__dirname,'../../style.css'),'utf8');
const js=fs.readFileSync(path.join(__dirname,'../../fourtrack-wireframe.js'),'utf8');
const y=css.slice(css.indexOf('/* RC180y —'),css.indexOf('/* RC180z —')); 
test('RC180y separates upper input/pan band from rotary bank in fixed-height lanes',()=>{
 assert.match(y,/\.rc180rControlStrip>\.auxBox\{\s*top:58px!important/);
 assert.match(y,/\.rc180rControlStrip>\.panRow\{top:25px!important/);
 assert.match(y,/\.rc180rControlStrip>\.name\{\s*top:126px!important/);
 assert.match(css,/\.track\.rc180rControlStrip\{\s*height:138px!important/);
});
test('RC180y labels all four existing knobs above controls, with no cloned knobs',()=>{
 for(const [n,label] of [['1','EQ'],['2','FILTER'],['3','AUX 1'],['4','AUX 2']])
 assert.ok(y.includes(`nth-child(${n})::before{content:'${label}'}`));
 assert.match(js,/for\(let i=0;i<4;i\+\+\) tracks\.insertAdjacentHTML/);
 assert.equal((js.match(/class="knobControl/g)||[]).length,4);
});
test('RC180y leaves lower bank and DSP files unchanged in scope',()=>{
 assert.doesNotMatch(y,/\.rc180qBottomBank\s*\{/);
 assert.doesNotMatch(y,/\.toneRow\.tapeProcessing|\.masterPanel/);
 assert.match(css,/\.rc180qBottomBank\{\s*top:559px!important/);
});
