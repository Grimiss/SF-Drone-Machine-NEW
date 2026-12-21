const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const js=fs.readFileSync(path.resolve(__dirname,'../../fourtrack-wireframe.js'),'utf8');
const helper=js.slice(js.indexOf('function randomRotationPattern('),js.indexOf('function updateRotationGate('));
function context(random=()=>.2){const c={Math:Object.assign(Object.create(Math),{random}),Array};vm.createContext(c);vm.runInContext(helper,c);return c;}
function track(){return {rotationCount:0,playMode:'RND',rotationPattern:Array(16).fill(true),sourceStart:3,sourceEnd:9,sourceGainDb:-2};}
test('RC180bm: disposable Rotation starts at 1 and advances independently of source',()=>{
 const c=context(),live=track(),original=structuredClone(live),disposable=structuredClone(live);
 assert.equal(disposable.rotationCount+1,1);
 vm.runInContext('advanceRotationState(owner,0,3)',Object.assign(c,{owner:disposable}));
 assert.equal(disposable.rotationCount,3);assert.deepEqual(live,original);assert.notStrictEqual(disposable.rotationPattern,live.rotationPattern);
});
test('RC180bm: ALL remains audible at every position with authoritative decision',()=>{
 const c=context(),owner={...track(),playMode:'ALL'};c.owner=owner;
 for(let n=0;n<20;n++){assert.equal(vm.runInContext('rotationAudible(owner)',c),true);vm.runInContext('advanceRotationState(owner,0,1)',c)}
});
test('RC180bm: RND regeneration uses authoritative algorithm and independent owned array',()=>{
 const c=context(()=>.99),live=track(),original=structuredClone(live),owner=structuredClone(live);c.owner=owner;
 vm.runInContext('advanceRotationState(owner,0,16)',c);
 assert.equal(owner.rotationCount,16);assert.equal(owner.rotationPattern.length,16);assert.equal(owner.rotationPattern.filter(Boolean).length,1);
 assert.deepEqual(live,original);assert.notStrictEqual(owner.rotationPattern,live.rotationPattern);
});
test('RC180bm: RND boundary and isolated persistence do not touch live save path',()=>{
 const c=context(()=>.1),live=track(),original=structuredClone(live),owner=structuredClone(live);let liveSaves=0,localSaves=0;
 c.owner=owner;c.localSave=()=>localSaves++;c.liveSave=()=>liveSaves++;
 vm.runInContext('advanceRotationState(owner,0,8,{onRndPattern:localSave})',c);
 assert.equal(localSaves,0);assert.equal(owner.rotationCount,8);
 vm.runInContext('advanceRotationState(owner,8,16,{onRndPattern:localSave})',c);
 assert.equal(localSaves,1);assert.equal(liveSaves,0);assert.deepEqual(live,original);
});
test('RC180bm: no-op persistence callback leaves source/session snapshot untouched',()=>{
 const c=context(()=>.8),source=track(),persisted=structuredClone(source),owner=structuredClone(source);c.owner=owner;
 vm.runInContext('advanceRotationState(owner,0,32,{onRndPattern:()=>{}})',c);
 assert.equal(owner.rotationCount,32);assert.deepEqual(source,persisted);assert.notStrictEqual(owner.rotationPattern,source.rotationPattern);
});
test('RC180bm: live transport retains physical clock, per-track turn and synchronous save order',()=>{
 const transport=js.slice(js.indexOf('function transportSnapshot('),js.indexOf('function currentTransportVelocity('));
 assert.match(transport,/const physicalDelta=state\.transport==='PLAYING'/);
 assert.match(transport,/const turns=Math\.floor\(raw\/tl\),before=c\.lastTrackTurns\?\.\[i\]\|\|0/);
 assert.match(transport,/advanceRotationState\(tr,before,turns,\{onRndPattern:\(\)=>save\(\)\}\);\s*if\(!c\.lastTrackTurns\)/);
 assert.match(transport,/c\.lastTrackTurns\[i\]=turns;\s*updateRotationGate\(i\)/);
});
