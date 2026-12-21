const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),cp=require('node:child_process'),path=require('node:path');
const current=fs.readFileSync(path.resolve(__dirname,'../../fourtrack-wireframe.js'),'utf8');
const baseline=cp.execFileSync('unzip',['-p','/mnt/data/RC180bp-dev-stage4.zip','rc180bp_stage4_work/fourtrack-wireframe.js'],{encoding:'utf8'});
const Foundation=require('../../splice-foundation.js');
function segment(s){return s.slice(s.indexOf('function legacySplicePlaybackBufferPort('),s.indexOf('window.SFSplicePrototype='));}
function factory(s){return s.slice(s.indexOf('function liveSpliceInputs('),s.indexOf('function legacySplicePlaybackBufferPort('));}
class Buf{constructor(ch,n,sr){this.numberOfChannels=ch;this.length=n;this.sampleRate=sr;this.duration=n/sr;this.data=Array.from({length:ch},()=>new Float32Array(n))}getChannelData(c){return this.data[c]}copyToChannel(d,c){this.data[c].set(d)}}
function env(s,opts={}){const sr=opts.sr||8000,n=opts.n||8000,filled=opts.filled??n,source=new Buf(2,n,sr);for(let c=0;c<2;c++)for(let j=0;j<filled;j++)source.data[c][j]=Math.sin(j*.021+c)*.3;const state={mode:opts.poly?'poly':'fixed',tos:{spliceOn:opts.on!==false,spliceAngle:opts.angle||'45°',qualityAmount:opts.quality??50,mix:opts.mix??100},tracks:[{splice:opts.trackSplice!==false}]};const ctx={state,window:{SoundFactorySpliceFoundation:Foundation},audioCtx:{createBuffer:(ch,n,sr)=>new Buf(ch,n,sr)},trackAudioBuffers:[source],selectedSourceBounds:()=>({start:0,end:filled/sr}),trackLoopLength:()=>n/sr,effectiveTrackSpeed:()=>opts.speed||1,clamp:(x,a,b)=>Math.max(a,Math.min(b,x)),Math:Object.assign(Object.create(Math),{random:()=>.317}),Date:{now:()=>1234567}};vm.createContext(ctx);vm.runInContext((s===current?factory(s):'')+segment(s),ctx);vm.runInContext(`spliceAudition=${JSON.stringify(opts.audition||{enabled:false,length:40,character:0,mix:0,lengthMode:'physical'})}`,ctx);return {ctx,source}}
function output(f,options){return f.ctx.splicePlaybackBufferPort(f.source,0,options)}
function eq(a,b){assert.equal(a.length,b.length);assert.equal(a.sampleRate,b.sampleRate);assert.equal(a.numberOfChannels,b.numberOfChannels);for(let c=0;c<a.numberOfChannels;c++)assert.deepEqual(a.getChannelData(c),b.getChannelData(c))}
function compare(opts){const a=env(baseline,opts),b=env(current,opts),before=b.source.data.map(x=>x.slice());const old=output(a),now=output(b);eq(old,now);for(let c=0;c<2;c++)assert.deepEqual(b.source.data[c],before[c]);return b}
const cases=[
 ['OFF',{on:false}],['poly splice disabled',{poly:true,trackSplice:false}],
 ['legacy 45 CLEAN',{quality:0,angle:'45°'}],['legacy 90 CLEAN',{quality:0,angle:'90°'}],
 ['legacy 45 ROUGH',{quality:100,angle:'45°'}],['legacy 90 ROUGH',{quality:100,angle:'90°'}],
 ['legacy neutral MIX',{mix:0}],['legacy half MIX',{mix:50}],
 ['short blank tail',{filled:4000}],['fully blank',{filled:0}],
 ['poly loop',{poly:true}],['reduced speed',{speed:.5}],
 ['unified OFF',{audition:{enabled:true,length:40,character:0,mix:0,lengthMode:'physical'}}],
 ['unified CLEAN',{audition:{enabled:true,length:70,character:0,mix:100,lengthMode:'physical'}}],
 ['unified ROUGH',{audition:{enabled:true,length:70,character:80,mix:100,lengthMode:'physical'}}],
 ['unified mixed',{audition:{enabled:true,length:80,character:80,mix:45,lengthMode:'physical'}}],
 ['unified LENGTH short',{audition:{enabled:true,length:10,character:60,mix:80,lengthMode:'physical'}}],
 ['unified LENGTH long',{audition:{enabled:true,length:100,character:60,mix:80,lengthMode:'physical'}}],
 ['unified blank tail',{filled:4000,audition:{enabled:true,length:80,character:80,mix:80,lengthMode:'physical'}}],
 ['unified poly',{poly:true,audition:{enabled:true,length:60,character:70,mix:80,lengthMode:'physical'}}],
 ['unified reduced speed',{speed:.5,audition:{enabled:true,length:60,character:70,mix:80,lengthMode:'physical'}}],
];
for(const [name,opts] of cases)test('Stage 5 output equivalence: '+name,()=>compare(opts));
test('Stage 5 explicit ownership and live wiring',()=>{assert.match(current,/physicalInputs\.splice=liveSpliceInputs\(i,physicalInputs\)/);for(const name of ['tos','track','sourceBuffer','bounds','physicalLength','effectiveSpeed','createBuffer','random','now','foundation','audition'])assert.match(factory(current),new RegExp(name));});
test('Stage 5 one authoritative legacy and unified algorithm',()=>{assert.equal((current.match(/function legacySplicePlaybackBufferPort\(/g)||[]).length,1);assert.equal((current.match(/function splicePlaybackBufferPort\(/g)||[]).length,1);assert.doesNotMatch(current,/function (?:offlineSplice|bounceSplice)\(/);});
test('Stage 5 supplied random source is used only when legacy needs it',()=>{const f=env(current);let calls=0;const own=f.ctx.liveSpliceInputs(0);own.random=()=>{calls++;return .31};own.now=()=>1234;f.ctx.legacySplicePlaybackBufferPort(f.source,0,null,own);assert.equal(calls,1);const count=calls;f.ctx.legacySplicePlaybackBufferPort(f.source,0,{seed:123},own);assert.equal(calls,count);});
test('Stage 5 controlled random seed equivalence',()=>{const a=env(baseline),b=env(current),own=b.ctx.liveSpliceInputs(0);const seed=222;eq(a.ctx.legacySplicePlaybackBufferPort(a.source,0,{seed}),b.ctx.legacySplicePlaybackBufferPort(b.source,0,{seed},own));});
test('Stage 5 no random draw for disabled splice',()=>{const f=env(current,{on:false}),own=f.ctx.liveSpliceInputs(0);own.random=()=>{throw Error('random draw when OFF')};assert.equal(f.ctx.splicePlaybackBufferPort(f.source,0,own),f.source);});
test('Stage 5 supplied buffer factory used in legacy and unified',()=>{const f=env(current,{audition:{enabled:true,length:50,character:80,mix:70,lengthMode:'physical'}}),own=f.ctx.liveSpliceInputs(0);let n=0;const make=own.createBuffer;own.createBuffer=(...args)=>{n++;return make(...args)};f.ctx.splicePlaybackBufferPort(f.source,0,own);assert.ok(n>=3);});
test('Stage 5 preserves physical -> erase -> splice order',()=>assert.match(current,/let out=applyEraseHeadPlaybackPort\(buffer,i,eraseInputs\);return splicePlaybackBufferPort\(out,i,spliceInputs\)/));
test('Stage 5 preserves prior stages ownership',()=>{for(const k of ['sourceBuffer','track','bounds','physicalLength','createBuffer','effectiveSpeed'])assert.match(current.slice(current.indexOf('function livePhysicalPreparationInputs('),current.indexOf('function livePhysicalPreparationWithSplice(')),new RegExp(k));assert.match(current,/physicalInputs\.eraseHead=liveEraseHeadInputs\(i\)/);});
test('Stage 5 no offline renderer or bounce',()=>{assert.doesNotMatch(current,/new OfflineAudioContext\s*\(/);assert.doesNotMatch(current,/function bounceSplice\s*\(/);});
