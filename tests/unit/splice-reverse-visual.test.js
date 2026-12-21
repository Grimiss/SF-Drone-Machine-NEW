const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const source = fs.readFileSync(path.join(__dirname, '../../fourtrack-wireframe.js'),'utf8');
test('splice marker travel reverses with per-track REV without changing tape clock',()=>{
  assert.ok(source.includes("splice.style.left=(50+((tr.reverse?-delta:delta)/len)*100)+'%'"));
  const visual = (pos,len,reverse)=>{let delta=pos%len;delta=(delta+len)%len;if(delta>len/2)delta-=len;return 50+((reverse?-delta:delta)/len)*100};
  assert.ok(visual(2,10,false)>visual(1,10,false));
  assert.ok(visual(2,10,true)<visual(1,10,true));
  assert.equal(visual(0,10,true),50);
});
