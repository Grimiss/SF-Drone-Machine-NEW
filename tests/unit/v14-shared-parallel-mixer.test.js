const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const LAB=require('../../fxlab-phase1.js');
const root=path.join(__dirname,'../..');const wire=fs.readFileSync(path.join(root,'fourtrack-wireframe.js'),'utf8');
const ui=fs.readFileSync(path.join(root,'fxlab-phase1-ui.js'),'utf8');
class Param{constructor(v=0){this.value=v;}cancelScheduledValues(){}setTargetAtTime(v){this.value=v;}setValueAtTime(v){this.value=v;}}
class Node{constructor(kind='gain'){this.kind=kind;this.connections=[];this.gain=new Param(1);this.frequency=new Param();this.delayTime=new Param();this.pan=new Param();this.Q=new Param();this.threshold=new Param();this.ratio=new Param();this.knee=new Param();this.attack=new Param();this.release=new Param();}
 connect(other){this.connections.push(other);return other;}disconnect(dst){this.connections=dst?this.connections.filter(n=>n!==dst):[];}start(){}setPeriodicWave(){}getFloatTimeDomainData(buf){buf.fill(this.sample||0);}}
class Context{constructor(){this.currentTime=0;this.sampleRate=48000;this.nodes=[];this.destination=new Node('destination');}make(kind){const n=new Node(kind);this.nodes.push(n);return n;}
 createGain(){return this.make('gain');}createOscillator(){return this.make('osc');}createDelay(){return this.make('delay');}createBiquadFilter(){return this.make('filter');}createStereoPanner(){return this.make('pan');}createWaveShaper(){return this.make('shaper');}createChannelSplitter(){return this.make('split');}createChannelMerger(){return this.make('merge');}createDynamicsCompressor(){return this.make('compressor');}createPeriodicWave(){return {};}
 createAnalyser(){const n=this.make('analyser');n.fftSize=1024;return n;}}
function reach(a,b,seen=new Set()){if(a===b)return true;if(seen.has(a))return false;seen.add(a);return a.connections.some(n=>reach(n,b,seen));}

test('exactly 8 independently addressable track inputs and 48 real routing gain nodes',()=>{
 const ctx=new Context(),lab=LAB.createParallel(ctx);
 assert.equal(lab.inputs.length,8);assert.equal(Object.keys(lab.matrix).length,6);
 assert.equal(Object.values(lab.matrix).flat().length,48);
 assert.equal(new Set(lab.inputs).size,8);
 for(const name of LAB.NAMES){for(let i=0;i<8;i++){
   assert.equal(lab.matrix[name][i].gain.value,1,'all routing LEDs default ON');
   assert.ok(reach(lab.inputs[i],lab.matrix[name][i]),'selected source reaches the matching effect');
 }}
 assert.ok(lab.topology.includes('one stereo bus'));
});
test('routing switches gate only the corresponding source/effect and never rebuild the bus',()=>{
 const ctx=new Context(),lab=LAB.createParallel(ctx),s=LAB.normalizeParallel(lab.state),ret=lab.output;
 s.routing.REVERB[2]=false;s.routing.TREMOLO[7]=false;
 s.aux3[2]=85;s.aux3[7]=33;
 s.returns.REVERB=-6;s.outputLevelDb=6;lab.set(s);
 assert.equal(lab.matrix.REVERB[2].gain.value,0);
 assert.equal(lab.matrix.REVERB[1].gain.value,1);
 assert.equal(lab.matrix.CHORUS[2].gain.value,1);
 assert.equal(lab.matrix.TREMOLO[7].gain.value,0);
 assert.equal(lab.sends[2].gain.value,.85);
 assert.ok(Math.abs(lab.returns.REVERB.gain.value-.501187)<1e-4);
 assert.equal(lab.output,ret);
 assert.equal(lab.state.outputLevelDb,6);
});
test('six wet-only independent return nodes, with no return-to-source feedback',()=>{
 const ctx=new Context(),lab=LAB.createParallel(ctx);
 assert.equal(Object.keys(lab.returns).length,6);
 for(const effect of LAB.NAMES)assert.ok(reach(lab.returns[effect],lab.output));
 for(const source of lab.inputs)assert.equal(reach(lab.output,source),false);
 for(const effect of LAB.NAMES)assert.equal(reach(lab.returns[effect],lab.matrix[effect][0]),false);
 const n=ctx.nodes.filter(x=>x.kind==='analyser');assert.equal(n.length,4);
 n.forEach((ana,i)=>ana.sample=(i+1)*.1);
 assert.deepEqual(lab.readPeaks().input.map(v=>Math.round(v*10)),[1,2]);
 assert.deepEqual(lab.readPeaks().output.map(v=>Math.round(v*10)),[3,4]);
});
test('v1.4 session migration retains independent per-delay physics and 48 default routing LEDs',()=>{
 const old=LAB.defaults();old.effects['MULTI-DELAY'].delays[3].feedback=72;old.effects['MULTI-DELAY'].physics.speed=.02;
 const v14=LAB.normalizeParallel({effects:old.effects,aux3:[90,30,0,0]});
 assert.equal(v14.effects['MULTI-DELAY'].physics.speed,.02);
 assert.equal(v14.effects['MULTI-DELAY'].delays[3].feedback,72);
 assert.equal(v14.aux3[0],90);assert.equal(v14.aux3[4],0);
 assert.equal(Object.values(v14.routing).flat().length,48);
 assert.ok(Object.values(v14.routing).flat().every(Boolean));
});
test('the real tape path stays dry with post-level/pan AUX3, the lid mixer has independent stereo test generators',()=>{
 assert.match(wire,/trackOut\.connect\(rotationGain\)/);
 assert.match(wire,/insert\.output\.connect\(shared\.inputs\[i\]\)/);
 assert.match(wire,/post\.connect\(sharedFxLabAudio\.inputs\[i\+4\]\)/);
 assert.match(wire,/createChannelMerger\(2\)/);
 assert.match(wire,/testOn:false/);
 assert.match(wire,/v14Mixer:state\.v14Mixer\.map/);
 assert.match(ui,/sfV14TrackMatrix/);assert.match(ui,/sfV14RouteLed/);
 const closed=fs.readFileSync(path.join(root,'visual/v14-closed-lid-mixer.js'),'utf8');
 assert.match(closed,/getElementById\('lowerControlCover'\)/);
 assert.match(closed,/cover\.append\(wrapper\)/);
 assert.match(closed,/AUX 3|aux3/);
 assert.match(closed,/TEST OFF/);
 assert.doesNotMatch(closed,/appendChild\(.*automatronPanel/);
});
