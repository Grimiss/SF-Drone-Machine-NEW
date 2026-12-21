const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const css=fs.readFileSync(require('node:path').join(__dirname,'../../style.css'),'utf8');
const html=fs.readFileSync(require('node:path').join(__dirname,'../../index.html'),'utf8');
const patch=css.slice(css.lastIndexOf('/* RC180x —'),css.indexOf('/* RC180ac —'));

test('RC180x retains whole-machine dimensions and expands only main left slot into unused bottom margin',()=>{
 assert.match(css,/width:1672px!important;height:941px!important/);
 assert.match(patch,/\.mainLeftViewSlot\{\s*height:865px!important/);
});
test('RC180x keeps each of four control strips aligned with its shared display lane',()=>{
 assert.match(patch,/\.tracks\{\s*height:552px!important/);
 assert.match(patch,/\.track\.rc180rControlStrip\{\s*height:138px!important/);
 for(const [i,top] of [0,138,276,414].entries()) assert.match(patch,new RegExp(`nth-child\\(${i+1}\\)\\{top:${top}${top===0?"":"px"}!important`));
 assert.match(patch,/\.rc180rSharedScreen\{\s*height:552px!important/);
});
test('RC180x shifts existing bottom panel bank without changing individual panel dimensions',()=>{
 assert.match(patch,/\.rc180qBottomBank\{\s*top:559px!important/);
 assert.doesNotMatch(patch,/(?:\.toneRow\.tapeProcessing|\.automationRow|\.master)\s*\{/);
 assert.match(css,/\.rc180qBottomBank>\.toneRow\.tapeProcessing\{[\s\S]*?height:290px!important/);
 assert.match(html,/DM-P06R-PC04 · VISUAL CORRECTIONS · PC TEST/);
});
