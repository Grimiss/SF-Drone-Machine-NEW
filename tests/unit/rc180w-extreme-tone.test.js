const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.join(__dirname,'../..'),js=fs.readFileSync(path.join(root,'fourtrack-wireframe.js'),'utf8');
const get=(start,end)=>js.slice(js.indexOf(start),js.indexOf(end,js.indexOf(start)));
const snippet=get('const LEGACY_FILTER=', 'function updateTrackTiltEq(');
const calls=[],param=name=>({name}),context={audioCtx:{currentTime:11},clamp:(v,min,max)=>Math.max(min,Math.min(v,max)),smoothParam:(p,value,now,tc)=>calls.push({name:p.name,value,tc})};
vm.createContext(context);vm.runInContext(snippet,context);
const nodes={legacyHp:{frequency:param('hpHz'),Q:param('hpQ')},legacyLp:{frequency:param('lpHz'),Q:param('lpQ')},trackEqLow:{gain:param('lowGain')},trackEqHigh:{gain:param('highGain')}};
const params=(f,v)=>{calls.length=0;context[f](nodes,v,true);return Object.fromEntries(calls.map(c=>[c.name,c.value]))};
test('RC180w EQ values are neutral at centre and complementary ±15 dB',()=>{
 const centre=params('applyTrackTiltEq',0);assert(Math.abs(centre.lowGain)<1e-12);assert(Math.abs(centre.highGain)<1e-12);
 assert.deepEqual(params('applyTrackTiltEq',-100),{lowGain:15,highGain:-15});
 assert.deepEqual(params('applyTrackTiltEq',100),{lowGain:-15,highGain:15});
 assert.match(js,/TRACK_TILT_EQ=\{lowHz:650,highHz:1450,maxDb:15,timeConstant:\.035\}/);
});
test('RC180w filter cutoff extremes and resonance are actual DSP parameter targets',()=>{
 const lp=params('applyLegacyTrackFilter',-100);assert(Math.abs(lp.lpHz-350)<.0001);assert.equal(lp.lpQ,8);assert.equal(lp.hpHz,20);assert.equal(lp.hpQ,.7);
 const hp=params('applyLegacyTrackFilter',100);assert.equal(hp.hpHz,750);assert.equal(hp.hpQ,8);assert.equal(hp.lpHz,20000);
 const mid=params('applyLegacyTrackFilter',0);assert.equal(mid.hpHz,20);assert.equal(mid.lpHz,20000);assert.equal(mid.hpQ,.7);assert.equal(mid.lpQ,.7);
});
test('RC180w filter keeps intermediate original mapping and smooth transitions',()=>{
 const lp=params('applyLegacyTrackFilter',-55);assert(Math.abs(lp.lpHz-4500)<.001);assert.equal(lp.lpQ,1);
 const hp=params('applyLegacyTrackFilter',55);assert(Math.abs(hp.hpHz-320)<.001);assert.equal(hp.hpQ,1);
 calls.length=0;context.applyLegacyTrackFilter(nodes,100);assert(calls.every(c=>c.tc===.025));
});
