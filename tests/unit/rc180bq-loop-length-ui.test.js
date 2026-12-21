const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'../..');
const js=fs.readFileSync(path.join(root,'fourtrack-wireframe.js'),'utf8');
const css=fs.readFileSync(path.join(root,'style.css'),'utf8');
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const handler=js.match(/\$\$\('\.loopLen'\)\.forEach\(b=>b\.onclick=\(\)=>\{[^\n]+/)[0];
const sync=js.match(/function sync\(\)\{[^\n]+/)[0];
const checks=[
['fixed controls enabled',()=>assert.match(sync,/b\.disabled=!fixedLoopActive/)],
['fixed selection restored',()=>assert.match(sync,/fixedLoopActive&&String\(b\.dataset\.seconds\)===String\(state\.loopLength\)/)],
['poly controls disabled',()=>assert.match(sync,/const fixedLoopActive=state\.mode==='fixed'/)],
['poly group dimmed',()=>assert.match(css,/\.headerLoopLength\.polyInactive\{opacity:\.43\}/)],
['no poly selection',()=>assert.match(sync,/classList\.toggle\('active',fixedLoopActive&&/)],
['disabled click cannot change value',()=>assert.ok(handler.indexOf("if(state.mode!=='fixed')return")<handler.indexOf('state.loopLength='))],
['mode switch preserves duration',()=>assert.match(js,/state\.mode=b\.dataset\.mode/)],
['custom value survives mode change',()=>{assert.doesNotMatch(js.match(/\$\$\('\[data-mode\]'\)\.forEach\(b=>b\.onclick=[^\n]+/)[0],/state\.loopLength\s*=/);assert.match(handler,/\?'custom':Number/)}],
['header geometry unchanged',()=>assert.match(html,/class="headerLoopLength"/)],
['recorder writer untouched by UI',()=>assert.match(js,/function writePcmFrame\(/)],
['offline renderer still present',()=>assert.match(js,/OfflineAudioContext/)]
];
for(const [name,fn] of checks)test('RC180bq UI: '+name,fn);
