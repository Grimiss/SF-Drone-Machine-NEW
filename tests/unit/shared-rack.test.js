const test=require('node:test');
const assert=require('node:assert/strict');
const rack=require('../../shared-rack.js');

test('live and offline contexts share the authoritative rack stage order',()=>{
 assert.deepEqual(rack.STAGE_ORDER,['module','tapeType','tapeCondition','character','machineCharacter','tremolo','delay','reverb','phaser','width','master']);
 assert.equal(Object.isFrozen(rack.STAGE_ORDER),true);
});

test('FULL render tail policy stays inside the Factory Working Loop limit',()=>{
 assert.equal(rack.fullRenderDuration(20,4),24);
 assert.equal(rack.fullRenderDuration(58,4),60);
 assert.equal(rack.fullRenderDuration(60,4),60);
});
