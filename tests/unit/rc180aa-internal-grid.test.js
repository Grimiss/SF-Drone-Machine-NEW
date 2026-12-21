const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'../..');
const css=fs.readFileSync(path.join(root,'style.css'),'utf8');
const js=fs.readFileSync(path.join(root,'fourtrack-wireframe.js'),'utf8');
const aa=css.slice(css.indexOf('/* RC180aa —'));
test('RC180aa retains approved outer hardware bays and fixes inner grid order',()=>{
 assert.match(js,/bay\.append\(header,top,knobs,status\)/);
 assert.match(js,/top\.append\(input,pan\)/);
 for(const c of ['rc180zControlBay','rc180zLevelBay','rc180zMeterBay','rc180zButtonBay'])assert.ok(js.includes(c));
 assert.match(aa,/grid-template-rows:26px 24px minmax\(0,1fr\) 10px!important/);
 assert.match(aa,/grid-row:1!important;grid-column:2!important;height:22px!important/);
 assert.match(aa,/grid-template-areas:'title left slider right'!important/);
 assert.match(aa,/grid-column:1!important;grid-row:3!important/);
});
test('Stage 1 retains functional four-track rotary controls and removes obsolete lower legends',()=>{
 for(const n of ['data-control="eq"','data-control="filter"','data-control="osc"','data-control="modo"']) assert.ok(js.includes(n));
 for(const legend of ['class="eqExtremes"','class="filterExtremes"','<small>FILTOSCILL</small>','<small>DELOMETER</small>']) assert.ok(!js.includes(legend),`obsolete legend: ${legend}`);
 assert.match(css,/nth-child\(3\)::before\{content:'FILTO'\}/);
 assert.match(css,/nth-child\(4\)::before\{content:'DELO'\}/);
 assert.match(css,/nth-child\(5\)::before\{content:'FX LAB'\}/);
 assert.match(css,/grid-template-columns:repeat\(5,minmax\(0,1fr\)\)/);
 const fx=fs.readFileSync(path.join(root,'fxlab-phase1-ui.js'),'utf8');
 assert.match(fx,/group\.className='knobControl sfFxSendControl'/);
 assert.match(fx,/row\.append\(group\)/);
 assert.match(fx,/wireSendKnob\(knob,i\)/);
 assert.match(fx,/group\.querySelector\('\.sfFxLabEdit'\)\.onclick=\(\)=>open\(0\)/);
 assert.match(fx,/SoundFactoryDecorateKnob\?\.\(knob,100\+i\)/);
 const refinement=fs.readFileSync(path.join(root,'visual/refinement.js'),'utf8');
 assert.match(refinement,/if\(eq\)eq\.innerHTML/);
 assert.match(refinement,/window\.SoundFactoryDecorateKnob=/);

});
test('RC180aa preserves existing track width and Track-O-View dimensions',()=>{
 const z=css.slice(css.indexOf('/* RC180z —'),css.indexOf('/* RC180aa —'));
 assert.match(z,/width:425px!important;height:138px!important/);
 assert.match(z,/left:425px!important;width:491px!important;height:552px!important/);
 assert.doesNotMatch(aa.slice(0,aa.indexOf("/* GUI PASS 01")),/rc180zMeterBay\s*\{|rc180zButtonBay\s*\{/);
});
