const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'../..');
const read=x=>fs.readFileSync(path.join(root,x),'utf8');
test('TS19: UFX-A-SCOPE is present with its existing fx canvas and controls',()=>{
 const html=read('index.html');
 assert.match(html, /data-scope-module="fxscope"/);
 assert.match(html, /<b>UFX-A-SCOPE<\/b>/);
 assert.match(html, /<canvas class="scope" data-kind="fx"><\/canvas>/);
 assert.match(html, /efexascope-engine\.js/);
});
test('TS19: compact UFX-A-SCOPE gets grid-row-relative 75px offset, not 645px',()=>{
 const css=read('visual/ts19-ufx-restore.css');
 assert.match(css, /\.scopeStack:not\(\.oscExpanded\):not\(\.deloExpanded\):not\(\.efxExpanded\) > \[data-scope-module="fxscope"\]/);
 assert.match(css, /top:75px!important/);
 const html=read('index.html');
 assert.match(html,/visual\/ts19-ufx-restore\.css/);
 assert.match(html,/visual\/ts19-checkpoint\.js/);
});
test('TS19: version and page title identify the same checkpoint',()=>{
 assert.match(read('index.html'),/<title>Sound Factory — Drone Machine DM-P06R-PC04-TS(?:19|20)/);
 assert.match(read('visual/ts19-checkpoint.js'),/DM-P06R-PC04-TS19/);
});
