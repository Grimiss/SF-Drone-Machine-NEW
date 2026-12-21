const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const src=path.resolve(__dirname,'../../instruments/mikroseq/src');
const make=new Function(fs.readFileSync(path.join(src,'synth.js'),'utf8')+';return createMambEngine')();
const base={osc3On:true,wave1:'sine',wave2:'triangle',wave3:'ANALOG',shape3:0,semi3:7,tune3:0,level1:0,level2:0,level3:0,oct2:0,semi2:0,detune:0,thickness:0,velocitySensitivity:0,analogCharacter:0,drive:0,noise:0,ring:0,cross:0,sync:false,filter:'lp',cutoff:90,res:0,envAmt:0,keyTrack:0,aa:0,ad:0,as:100,ar:10,fa:0,fd:0,fs:0,fr:10,drift:0,vib:0,lfo:0,motion:0,pw:50,pwm:0,master:100,bend:0,voiceMode:'poly',lfo1Depth:0,lfo2Depth:0};
function render(p,notes=[60],factory=make){const e=factory({...base,...p},48000,12345);for(const note of notes)e.message({type:'on',note,velocity:1,source:'test'});const x=new Float32Array(24000);e.render(x);return x;}
function rms(x){return Math.sqrt(x.reduce((s,v)=>s+v*v,0)/x.length)}
function error(a,b,c){return rms(a.map((x,i)=>x-b[i]-c[i]))/rms(a)}
test('clean hybrid mix superposes at 17 and 29 percent, even with ageing',()=>{for(const l of [17,29])for(const analogCharacter of [0,30]){const p={analogCharacter};const a=render({...p,level1:l,level3:l}),b=render({...p,level1:l}),c=render({...p,level3:l});const e=error(a,b,c);console.log('level',l,'age',analogCharacter,'mix error',e,'rms',rms(a));assert.ok(e<1e-5);assert.ok(rms(a)>.015);}});
test('all wavetable families remain finite and bounded with full three-oscillator eight-note chords',()=>{for(const wave3 of ['ANALOG','GLASS','METAL','VOCAL','DIGITAL','TEXTURE','HOLLOW','SPECTRAL']){const a=render({wave3,shape3:75,level1:100,level2:100,level3:100,analogCharacter:30},[48,52,55,59,60,64,67,71]);assert.ok(a.every(x=>Number.isFinite(x)&&Math.abs(x)<=1));assert.ok(rms(a)>.02);}});
test('DRIVE is optional and audibly alters hybrid output',()=>{const p={level1:60,level2:60,level3:60};const a=render(p),b=render({...p,drive:80});assert.ok(rms(a.map((x,i)=>x-b[i]))>.01);});

test('RC192: adding sources at musical mixer levels does not normalize away existing hybrid voices',()=>{
 const p={osc3On:true,osc1On:true,osc2On:true,noiseOn:true,level1:60,level2:60,level3:60,oct2:1,noise:35};
 const full=render(p),a=render({...p,level2:0,level3:0,noise:0}),b=render({...p,level1:0,level3:0,noise:0}),c=render({...p,level1:0,level2:0,noise:0}),d=render({...p,level1:0,level2:0,level3:0});
 const deviation=rms(full.map((v,i)=>v-a[i]-b[i]-c[i]-d[i]))/rms(full);
 console.log('RC192 hybrid sum error:',deviation,'isolated RMS:',[a,b,c,d].map(rms),'combined RMS:',rms(full));
 assert.ok(deviation<.01);assert.ok(rms(full)>Math.max(...[a,b,c,d].map(rms)));
});
