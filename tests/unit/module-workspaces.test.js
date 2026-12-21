const test=require('node:test');
const assert=require('node:assert/strict');
const Workspaces=require('../../module-workspaces.js');

test('inactive modules begin suspended and retain independent dirty state',()=>{
 const model=Workspaces.create(['field','loop','osc'],'field');Workspaces.markDirty(model,'field');Workspaces.markDirty(model,'osc');
 assert.deepEqual(model.modules,{field:{dirty:true,suspended:false},loop:{dirty:false,suspended:true},osc:{dirty:true,suspended:true}});
});

test('Leave Uncommitted switches and preserves the private experiment',async()=>{
 const model=Workspaces.create(['field','loop'],'field');Workspaces.markDirty(model,'field');const intent=Workspaces.switchIntent(model,'loop');
 assert.equal(intent.kind,'decision');assert.equal(await Workspaces.resolve(model,intent,'leave'),true);
 assert.equal(model.modules.field.dirty,true);assert.equal(model.modules.field.suspended,true);assert.equal(model.modules.loop.suspended,false);
});

test('Cancel leaves active module and processing ownership unchanged',async()=>{
 const model=Workspaces.create(['field','loop'],'field');Workspaces.markDirty(model,'field');
 assert.equal(await Workspaces.resolve(model,Workspaces.switchIntent(model,'loop'),'cancel'),false);assert.equal(model.active,'field');assert.equal(model.modules.field.suspended,false);
});

test('Commit clears dirty state only after a successful commit',async()=>{
 const model=Workspaces.create(['field','loop'],'field');Workspaces.markDirty(model,'field');let called=0;
 await Workspaces.resolve(model,Workspaces.switchIntent(model,'loop'),'commit',{commit:async()=>{called++}});assert.equal(called,1);assert.equal(model.modules.field.dirty,false);assert.equal(model.active,'loop');
 Workspaces.markDirty(model,'loop');await assert.rejects(Workspaces.resolve(model,Workspaces.switchIntent(model,'field'),'commit',{commit:async()=>{throw new Error('no render')}}),/no render/);assert.equal(model.active,'loop');assert.equal(model.modules.loop.dirty,true);
});
