const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');

function html(name='index.html'){
  return fs.readFileSync(path.join(__dirname,'..','..',name),'utf8');
}

function scopeStackBlock(text){
  const start=text.indexOf('<div class="scopeStack">');
  assert.ok(start>=0,'scopeStack exists');
  const nav=text.indexOf('<nav>',start);
  assert.ok(nav>start,'sidebar follows scopeStack');
  return text.slice(start,nav);
}

test('right-column modules remain in one scopeStack before sidebar',()=>{
  const block=scopeStackBlock(html());
  assert.equal((block.match(/data-scope-module="oscifilter"/g)||[]).length,1);
  assert.equal((block.match(/data-scope-module="modoscope"/g)||[]).length,1);
  assert.equal((block.match(/data-scope-module="fxscope"/g)||[]).length,1);
});

test('static-check keeps the same right-column containment',()=>{
  const block=scopeStackBlock(html('_static_check.html'));
  assert.equal((block.match(/data-scope-module=/g)||[]).length,3);
});

test('master geometry still fixes modulation panels and sidebar independently inside one machine scale',()=>{
  const css=fs.readFileSync(path.join(__dirname,'..','..','style.css'),'utf8');
  assert.match(css,/left:1270px!important;top:75px!important;\s*width:275px!important;height:267px!important/);
  assert.match(css,/left:1270px!important;top:349px!important;\s*width:275px!important;height:243px!important/);
  assert.match(css,/left:1270px!important;top:600px!important;\s*width:275px!important;height:264px!important/);
  assert.match(css,/nav\{[\s\S]*?left:1552px!important;top:75px!important;[\s\S]*?width:96px!important;height:789px!important/);
});
