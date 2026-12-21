const test=require('node:test');
const assert=require('node:assert/strict');
const WorkingLoop=require('../../working-loop.js');

const source=(name='Long take',duration=150)=>({id:'source-1',name,duration,sampleRate:48000,channels:2,origin:'file'});

test('Factory working-loop state begins empty and owns source identity',()=>{
 const model=WorkingLoop.create();
 const original=WorkingLoop.registerOriginal(model,source());
 assert.equal(original.id,'source-1');
 assert.equal(model.current,null);assert.equal(model.previous,null);
 assert.equal(WorkingLoop.registerOriginal(model,source('replacement',12)),original);
});

test('creating a candidate does not silently change the committed Working Loop',()=>{
 const model=WorkingLoop.create(),next=WorkingLoop.candidate(source(),{start:65,duration:40},{buffer:'private'});
 assert.equal(model.current,null);
 assert.deepEqual(next.provenance,{sourceId:'source-1',sourceName:'Long take',sourceDuration:150,selectionStart:65,selectionDuration:40});
});

test('provenance clamps a selected region to source and 60-second limits',()=>{
 assert.deepEqual(WorkingLoop.provenance(source(),{start:120,duration:90}),{
  sourceId:'source-1',sourceName:'Long take',sourceDuration:150,selectionStart:120,selectionDuration:30
 });
 assert.equal(WorkingLoop.candidate(source(),{start:10,duration:90}).duration,60);
});

test('explicit installation retains current and one previous committed object',()=>{
 const model=WorkingLoop.create(),first=WorkingLoop.candidate(source(),{start:0,duration:20},'one'),second=WorkingLoop.candidate(source(),{start:30,duration:25},'two');
 WorkingLoop.installCommitted(model,first);WorkingLoop.installCommitted(model,second);
 assert.equal(model.current,second);assert.equal(model.previous,first);
 assert.equal(model.originalSource,null);
});

test('snapshots omit platform audio objects while retaining provenance',()=>{
 const model=WorkingLoop.create();WorkingLoop.registerOriginal(model,source());WorkingLoop.installCommitted(model,WorkingLoop.candidate(source(),{start:5,duration:10},{audio:'opaque'}));
 const saved=WorkingLoop.snapshot(model);
 assert.equal(saved.current.content,undefined);assert.equal(saved.current.provenance.selectionStart,5);
});

test('commit scopes are explicit and the renderer receives the selected scope',async()=>{
 const model=WorkingLoop.create(),calls=[];
 for(const scope of WorkingLoop.COMMIT_SCOPES){
  await WorkingLoop.commit(model,{scope,source:source(),selection:{start:2,duration:8},render:async(kind,trace)=>{calls.push([kind,trace.selectionStart]);return {kind}}});
  assert.equal(model.current.scope,scope);assert.equal(model.current.content.kind,scope);
 }
 assert.deepEqual(calls,[['SOURCE',2],['MODULE',2],['FULL',2]]);assert.equal(model.revision,3);
});

test('a failed render is transactional and leaves version history untouched',async()=>{
 const model=WorkingLoop.create(),first=WorkingLoop.candidate(source(),{duration:5},'safe','MODULE');WorkingLoop.installCommitted(model,first);
 await assert.rejects(WorkingLoop.commit(model,{scope:'FULL',source:source(),selection:{duration:5},render:async()=>{throw new Error('render failed')}}),/render failed/);
 assert.equal(model.current,first);assert.equal(model.previous,null);assert.equal(model.revision,1);
});

test('original audio content survives subsequent commits',async()=>{
 const model=WorkingLoop.create(),audio={immutable:'original'};WorkingLoop.registerOriginal(model,{...source(),content:audio});
 await WorkingLoop.commit(model,{source:source(),selection:{duration:12},render:async()=>({rendered:true})});
 assert.equal(model.originalContent,audio);assert.notEqual(model.current.content,audio);
});

test('an explicitly chosen new long source replaces provenance without implicit selection',()=>{
 const model=WorkingLoop.create();WorkingLoop.registerOriginal(model,{...source(),content:'first'});
 WorkingLoop.registerOriginal(model,{id:'source-2',name:'New reel',duration:240,content:'second'},{replace:true});
 assert.equal(model.originalSource.id,'source-2');assert.equal(model.originalContent,'second');assert.equal(model.current,null);
 assert.throws(()=>WorkingLoop.candidate(model.originalSource,{start:240,duration:0}),/positive duration/);
});
