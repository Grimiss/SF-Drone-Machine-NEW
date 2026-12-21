const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');

const root=path.join(__dirname,'..','..');

function get(name){return fs.readFileSync(path.join(root,name),'utf8')}

function scopeStackSlice(html){
  const a=html.indexOf('<div class="scopeStack">');
  const b=html.indexOf('<nav>',a);
  assert.ok(a>=0&&b>a,'scopeStack must precede sidebar');
  return html.slice(a,b);
}

test('all three modulation panels are children of the same scopeStack in main HTML',()=>{
  const block=scopeStackSlice(get('index.html'));
  assert.equal((block.match(/data-scope-module="oscifilter"/g)||[]).length,1);
  assert.equal((block.match(/data-scope-module="modoscope"/g)||[]).length,1);
  assert.equal((block.match(/data-scope-module="fxscope"/g)||[]).length,1);
  const order=[
    block.indexOf('data-scope-module="oscifilter"'),
    block.indexOf('data-scope-module="modoscope"'),
    block.indexOf('data-scope-module="fxscope"')
  ];
  assert.ok(order[0]<order[1]&&order[1]<order[2]);
});

test('static-check preserves the same scopeStack hierarchy',()=>{
  const block=scopeStackSlice(get('_static_check.html'));
  assert.equal((block.match(/data-scope-module=/g)||[]).length,3);
});

test('sidebar remains at exact established fixed geometry and cannot flex-shrink',()=>{
  const css=get('style.css');
  assert.match(css,/nav\{[\s\S]*?left:1552px!important;top:75px!important;[\s\S]*?width:96px!important;height:789px!important/);
  assert.match(css,/min-width:96px!important;max-width:96px!important;/);
  assert.match(css,/flex:0 0 96px!important;/);
});

test('Effexascope has explicit fixed compact geometry and paint containment',()=>{
  const css=get('style.css');
  assert.match(css,/\[data-scope-module="fxscope"\][\s\S]*?left:1270px!important;top:600px!important;[\s\S]*?width:275px!important;height:264px!important/);
  assert.match(css,/\[data-scope-module="fxscope"\][\s\S]*?contain:layout paint size!important/);
  assert.match(css,/\[data-scope-module="fxscope"\] canvas,[\s\S]*?width:100%!important;height:100%!important/);
});

test('Delometer OPEN hides only sibling UIs and retains exact modulation-column geometry',()=>{
  const css=get('style.css');
  assert.match(css,/scopeStack\.deloExpanded>\[data-scope-module="oscifilter"\],[\s\S]*?\[data-scope-module="fxscope"\][\s\S]*?display:none!important/);
  assert.match(css,/scopeStack\.deloExpanded>\[data-scope-module="modoscope"\][\s\S]*?left:1270px!important;top:75px!important;[\s\S]*?width:275px!important;height:789px!important/);
});

test('RC175 Delometer DSP implementation is untouched by RC175a layout repair',()=>{
  const js=get('fourtrack-wireframe.js');
  assert.match(js,/function makeDelometerLane/);
  assert.match(js,/function connectAux2FromTrack/);
  assert.match(js,/function drawDelometerCRT/);
  assert.match(js,/function startDelometerLoop/);
});
