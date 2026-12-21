const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.join(__dirname,'../..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const html=read('index.html'),js=read('visual/transport-scrub-settings.js'),controller=read('fourtrack-wireframe.js');
test('TS02 uses exactly one existing scrub and recording control set',()=>{
 for(const id of ['expScrubRec','expScrubMix','expEraseScrub','expOnePass','expContinuous','expErasePosition'])
  assert.equal((html.match(new RegExp('id="'+id+'"','g'))||[]).length,1,id);
 assert.match(js,/appendChild\(recording\)/);
 assert.match(js,/appendChild\(scrub\)/);
 assert.doesNotMatch(js,/state\.tos\s*=/);
});
test('TS02 retains the original controller handlers and recording state',()=>{
 for(const id of ['expScrubRec','expScrubMix','expEraseScrub','expOnePass','expContinuous','expErasePosition'])assert.ok(controller.includes(id),id);
 for(const kind of ['data-erase-head','data-ramp'])assert.ok(html.includes(kind),kind);
 assert.match(js,/transportMetroBody/);
});
test('TS02 positions scrub settings after SENS and bounce below the scrub section',()=>{
 assert.ok(js.includes('SCRUB SENS'));
 assert.match(js,/insertAdjacentElement\('afterend',button\)/);
 assert.match(js,/window\.addEventListener\('load',moveBounce/);
 assert.match(js,/scrubPanel\.appendChild\(bounce\)/);
 assert.match(js,/aria-modal/);
 assert.match(js,/event\.key==='Escape'/);
});
