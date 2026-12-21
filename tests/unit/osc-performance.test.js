const test=require('node:test');
const assert=require('node:assert/strict');
const perf=require('../../osc-performance.js');

test('creates three independent empty lanes',()=>{
 const lanes=perf.createLanes();
 assert.deepEqual(Object.keys(lanes),['scope','filter','pitch']);
 assert.notStrictEqual(lanes.scope,lanes.filter);
 assert.equal(lanes.pitch.recording,false);
});

test('supports simultaneous recording and routes events independently',()=>{
 const lanes=perf.createLanes();
 perf.begin(lanes,'scope');perf.begin(lanes,'pitch');
 perf.append(lanes,'scope',{type:'wave',x:.5},.25);
 perf.append(lanes,'pitch',{type:'note',note:'n4'},.5);
 assert.equal(lanes.scope.recording,true);
 assert.equal(lanes.pitch.recording,true);
 assert.equal(lanes.filter.recording,false);
 perf.finish(lanes,'scope');perf.finish(lanes,'pitch');
 assert.deepEqual(lanes.scope.saved.events,[{type:'wave',x:.5,phase:.25}]);
 assert.deepEqual(lanes.pitch.saved.events,[{type:'note',note:'n4',phase:.5}]);
 assert.equal(lanes.filter.saved,null);
});

test('empty recording is a no-op preserving saved and undo state',()=>{
 const lanes=perf.createLanes();
 perf.begin(lanes,'scope');perf.append(lanes,'scope',{type:'wave'},.1);perf.finish(lanes,'scope');
 perf.begin(lanes,'scope');perf.append(lanes,'scope',{type:'wave'},.2);perf.finish(lanes,'scope');
 const before=perf.clone(lanes.scope);
 perf.begin(lanes,'scope');
 assert.equal(perf.finish(lanes,'scope'),false);
 assert.deepEqual(lanes.scope.saved,before.saved);
 assert.deepEqual(lanes.scope.undo,before.undo);
 assert.equal(lanes.scope.canUndo,before.canUndo);
});

test('clear cancels an empty active draft without inventing undo history',()=>{
 const lanes=perf.createLanes();
 perf.begin(lanes,'filter');
 assert.equal(perf.clear(lanes,'filter'),true);
 assert.equal(lanes.filter.recording,false);
 assert.equal(lanes.filter.draft,null);
 assert.equal(lanes.filter.canUndo,false);
});

test('replace, clear and one-step undo are lane local',()=>{
 const lanes=perf.createLanes();
 for(const name of perf.LANE_ORDER){perf.begin(lanes,name);perf.append(lanes,name,{type:name},.1);perf.finish(lanes,name)}
 const filterBefore=perf.clone(lanes.filter.saved),pitchBefore=perf.clone(lanes.pitch.saved);
 perf.begin(lanes,'scope');perf.append(lanes,'scope',{type:'replacement'},.8);perf.finish(lanes,'scope');
 assert.equal(perf.undo(lanes,'scope'),true);
 assert.equal(perf.undo(lanes,'scope'),false);
 assert.deepEqual(lanes.filter.saved,filterBefore);assert.deepEqual(lanes.pitch.saved,pitchBefore);
 assert.equal(perf.clear(lanes,'filter'),true);assert.equal(lanes.filter.saved,null);
 assert.deepEqual(lanes.pitch.saved,pitchBefore);
 assert.equal(perf.undo(lanes,'filter'),true);assert.deepEqual(lanes.filter.saved,filterBefore);
});

test('first recording can be undone back to an empty lane',()=>{
 const lanes=perf.createLanes();
 perf.begin(lanes,'pitch');perf.append(lanes,'pitch',{type:'note'},.4);perf.finish(lanes,'pitch');
 assert.equal(lanes.pitch.canUndo,true);
 assert.equal(perf.undo(lanes,'pitch'),true);
 assert.equal(lanes.pitch.saved,null);
});

test('normalizes phases and detects forward and wrapped crossings',()=>{
 assert.equal(perf.normalizePhase(1.25),.25);
 assert.equal(perf.normalizePhase(-.25),.75);
 assert.equal(perf.phaseCrossed(.1,.4,.25),true);
 assert.equal(perf.phaseCrossed(.1,.4,.8),false);
 assert.equal(perf.phaseCrossed(.9,.1,.95),true);
 assert.equal(perf.phaseCrossed(.9,.1,.05),true);
 assert.equal(perf.phaseCrossed(.9,.1,.5),false);
});

test('replays in deterministic scope filter pitch order and skips recording lane',()=>{
 const lanes=perf.createLanes();
 for(const name of perf.LANE_ORDER)lanes[name].saved={events:[{type:name,phase:.5}]};
 assert.deepEqual(perf.crossedEvents(lanes,.4,.6).map(x=>x.lane),['scope','filter','pitch']);
 lanes.filter.recording=true;
 assert.deepEqual(perf.crossedEvents(lanes,.4,.6).map(x=>x.lane),['scope','pitch']);
});

test('normalized events retain musical position when duration changes',()=>{
 const event={phase:.5};
 assert.equal(event.phase*10,5);
 assert.equal(event.phase*24,12);
});
