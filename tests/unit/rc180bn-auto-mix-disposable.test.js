const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const source=fs.readFileSync(path.resolve(__dirname,'../../auto-mix-engine.js'),'utf8');
const scope={performance:{now:()=>0},Math};vm.createContext(scope);vm.runInContext(source,scope);
const {AutoMixEngine,createDisposableAutoMixOwner,makeEligibility}=scope.SoundFactoryAutoMix;
const track=()=>({level:50,pan:0,filter:0,osc:30,modo:20,mute:false,arm:false});
const tracks=()=>Array.from({length:4},track);
const settings=()=>({enabled:true,rate:'HIGH'});
function setup(){let time=0,liveWrites=0,liveRandomCalls=0,liveReservations=0;const liveTracks=tracks(),liveSettings=settings(),liveEligibility=makeEligibility();
 const live=new AutoMixEngine({settings:liveSettings,eligibility:liveEligibility,tracks:()=>liveTracks,write:()=>{liveWrites++},now:()=>time,random:()=>{liveRandomCalls++;return .42},reserved:()=>{liveReservations++;return false}});
 const disposable=createDisposableAutoMixOwner({tracks:liveTracks,settings:liveSettings,eligibility:liveEligibility,reservations:{osc:true},now:()=>time,random:()=>.91});
 return {live,disposable,liveTracks,liveSettings,liveEligibility,step:t=>{time=t},counts:()=>({liveWrites,liveRandomCalls,liveReservations})};}
function evolve(d){d.engine.tick(0,'PLAYING','FOCUS');d.engine.tick(200000,'PLAYING','FOCUS');d.engine.tick(250000,'PLAYING','FOCUS');d.engine.tick(300000,'PLAYING','FOCUS')}
test('RC180bn independent track snapshots evolve without touching live tracks',()=>{const s=setup(),before=JSON.stringify(s.liveTracks);evolve(s.disposable);assert.equal(JSON.stringify(s.liveTracks),before);assert.notEqual(JSON.stringify(s.disposable.tracks),before)});
test('RC180bn engine runtime schedules, targets, moves and phases stay independent',()=>{const s=setup(),before={schedule:s.live.schedule.size,target:s.live.target.size,phase:s.live.phaseAt,last:s.live.lastTime};evolve(s.disposable);assert.deepEqual({schedule:s.live.schedule.size,target:s.live.target.size,phase:s.live.phaseAt,last:s.live.lastTime},before);assert.ok(s.disposable.engine.schedule.size>0)});
test('RC180bn disposable RNG does not consume live RNG',()=>{const s=setup();evolve(s.disposable);assert.equal(s.counts().liveRandomCalls,0)});
test('RC180bn manual protection is independent in both directions',()=>{const s=setup();s.disposable.engine.manual(0,'level',20,100);assert.equal(s.live.protectedUntil.size,0);s.live.manual(1,'pan',10,100);assert.equal(s.disposable.engine.protectedUntil.size,1);assert.equal(s.disposable.engine.protectedUntil.has('1:pan'),false)});
test('RC180bn eligibility snapshots cannot modify live eligibility',()=>{const s=setup();s.disposable.eligibility.mix[0].level=false;assert.equal(s.liveEligibility.mix[0].level,true);assert.equal(s.disposable.engine.eligible(0,'level',100),false)});
test('RC180bn reservation snapshot does not touch live Games AUX coordinator',()=>{const s=setup();evolve(s.disposable);assert.equal(s.counts().liveReservations,0);assert.equal(s.disposable.engine.eligible(0,'osc',300000),false)});
test('RC180bn disposable writer cannot invoke live DSP UI or persistence',()=>{const s=setup();evolve(s.disposable);assert.equal(s.counts().liveWrites,0)});
test('RC180bn disposal requires no live cleanup and leaves live state unchanged',()=>{const s=setup(),before=JSON.stringify(s.liveTracks);evolve(s.disposable);s.disposable.engine.manual(0,'level',22);assert.equal(JSON.stringify(s.liveTracks),before);assert.equal(s.live.moves.size,0)});
