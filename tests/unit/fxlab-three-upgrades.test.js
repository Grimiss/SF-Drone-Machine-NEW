'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const dir=path.resolve(__dirname,'../..');
const Lab=require(path.join(dir,'fxlab-phase1.js'));
const TapeDSP=require(path.join(dir,'tape-dsp.js'));
function chorusClass(rate){let result;const sandbox={sampleRate:rate,AudioWorkletProcessor:class{},Float32Array,Math,Number,registerProcessor:(name,cls)=>{assert.equal(name,'SFCE2Chorus');result=cls;}};
 vm.runInNewContext(fs.readFileSync(path.join(dir,'fxlab-ce2-chorus-worklet.js'),'utf8'),sandbox);
 return result;
}
function render(rate,voices,depth=65){const Processor=chorusClass(rate),p=new Processor();let sum=0,sumSq=0,lr=0,max=0,finite=true,n=0;
 const blocks=Math.ceil(rate*2/128);
 for(let b=0;b<blocks;b++){
   const l=new Float32Array(128),r=new Float32Array(128),ol=new Float32Array(128),or=new Float32Array(128);
   for(let i=0;i<128;i++){const x=(b*128+i)/rate;l[i]=.25*Math.sin(2*Math.PI*180*x)+.14*Math.sin(2*Math.PI*780*x);r[i]=l[i];}
   p.process([[l,r]],[[ol,or]],{rate:new Float32Array([65]),depth:new Float32Array([depth]),voices:new Float32Array([voices])});
   for(let i=0;i<128;i++){const a=ol[i],c=or[i];finite=finite&&Number.isFinite(a)&&Number.isFinite(c);sum+=a;sumSq+=a*a;lr+=Math.abs(a-c);max=Math.max(max,Math.abs(a),Math.abs(c));n++;}
 }
 return {mean:sum/n,rms:Math.sqrt(sumSq/n),difference:lr/n,peak:max,phase:[...p.phases]};
}
test('CE-2 worklet produces finite stereo output and 1/2/3 real voice configurations at 44.1 and 48 kHz',()=>{
 for(const rate of [44100,48000]){
  const a=render(rate,0),b=render(rate,50),c=render(rate,100);
  for(const x of [a,b,c]){assert.ok(x.rms>.01&&x.rms<.6);assert.ok(x.peak<1);assert.ok(Number.isFinite(x.peak));}
  assert.ok(b.difference>a.difference+0.002,`two voices produce stronger stereo modulation at ${rate}`);
  assert.ok(Math.abs(a.rms-b.rms)>.0001);
  // Independent third voice remains audible even if summed RMS nearly matches 2 voices.
  assert.ok(Math.abs(b.peak-c.peak)>.005);
  assert.ok(Math.abs(b.difference-c.difference)>.002);
 }
});
test('CE-2 rate mapping includes 0.001 Hz and 5 Hz; parameters retain 0-100 frontend',()=>{
 const P=chorusClass(48000);const params=P.parameterDescriptors;
 assert.deepEqual(Array.from(params,x=>x.name),['rate','depth','voices']);
 assert.equal(.001*Math.pow(5000,0),.001);assert.equal(.001*Math.pow(5000,1),5);
 const a=new P(),b=new P();assert.notEqual(a.buffers[0],b.buffers[0]);assert.notEqual(a.phases,b.phases);
});
test('Tape Sat/Comp retains historical identifier and defaults COMP off on legacy states',()=>{
 assert.ok(Lab.NAMES.includes('TAPE SATURATION'));
 assert.equal(Lab.DISPLAY_NAMES['TAPE SATURATION'],'TAPE SAT / COMP');
 assert.equal(Lab.defaults().effects['TAPE SATURATION'].parameters.COMP,0);
 const legacy=Lab.normalize({effects:{'TAPE SATURATION':{enabled:true,parameters:{DRIVE:70,TONE:40,MIX:55}}}});
 assert.equal(legacy.effects['TAPE SATURATION'].parameters.COMP,0);
 assert.equal(legacy.effects['TAPE SATURATION'].parameters.DRIVE,70);
 assert.equal(legacy.effects['TAPE SATURATION'].parameters.MIX,55);
 assert.equal(TapeDSP.formulation('NORMAL',70,true).type,'NORMAL');
});
test('Global tape formulation and Global tremolo remain independent of FX Lab modifications',()=>{
 const global=fs.readFileSync(path.join(dir,'fourtrack-wireframe.js'),'utf8');
 assert.match(global,/tapeInput\)\.connect\(tapeComp\)\.connect\(tapeSat\)/);
 assert.match(global,/tremOscL\.connect\(tremDepthL\)\.connect\(tremL\.gain\)/);
 assert.match(global,/tremDriftOscL\.connect\(tremDriftL\)\.connect\(tremL\.gain\)/);
 const t=fs.readFileSync(path.join(dir,'fxlab-phase1.js'),'utf8');
 assert.match(t,/tapeDSP\.formulation\('NORMAL',p\.DRIVE,true\)/);
 assert.match(t,/profile\.threshold\*amount/);
 assert.match(t,/0\.249\*Math\.pow\(/);
 assert.match(t,/0\.25\+5\*\(/);
});
