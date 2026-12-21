// STAB visual contract. No production source or asset changes.
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'../..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const assetHash=JSON.parse(read('tests/stabilisation/affinity-asset-hashes.json'));
test('STAB: existing Affinity cassette and mechanism PNGs are bit-for-bit unchanged',()=>{
 assert.ok(Object.keys(assetHash).length>=20);
 for(const [name,expected] of Object.entries(assetHash)){
  const actual=crypto.createHash('sha256').update(fs.readFileSync(path.join(root,name))).digest('hex');
  assert.equal(actual,expected,`${name} differs from approved source checkpoint`);
 }
});
test('STAB: authoritative cassette geometry, reel axes and fixed lower tape remain locked',()=>{
 const s=read('visual/ts35-new-assets-assembly.js');
 assert.match(s,/width:1860,height:1176/);
 assert.match(s,/x:550\.77,y:531\.81/);
 assert.match(s,/x:1311\.39,y:532\.87/);
 assert.match(s,/const BAY=Object\.freeze\(\{x:210,y:91,width:261\}\)/);
 assert.match(s,/const REEL_L=\{x:SOURCE\.left\.x,y:SOURCE\.left\.y,r:211\}/);
 assert.match(s,/const REEL_R=\{x:SOURCE\.right\.x,y:SOURCE\.right\.y,r:211\}/);
 assert.match(s,/const GUIDE_L=\{x:220,y:1050,r:84\}/);
 assert.match(s,/const GUIDE_R=\{x:1641,y:1050,r:84\}/);
 assert.match(s,/const TAPE_WIDTH=18/);
 assert.match(s,/const LOWER_TAPE_Y = GUIDE_L\.y \+ GUIDE_L\.r/);
 assert.match(s,/wheelCx:1383,wheelCyDown:1318,wheelCyUp:1235,wheelR:92/);
});
test('STAB: cassette layer order and engine telemetry input remain protected',()=>{
 const s=read('visual/ts35-new-assets-assembly.js');
 const idx=names=>names.map(n=>s.indexOf(n));
 const layers=idx(["const mechanism=make(","const tapeLayer=make(","const guideRollerLayer=make(","const reelImages=reelCenters", "const shell=make(","const label=make("]);
 assert.ok(layers.every(n=>n>=0));assert.deepEqual(layers,[...layers].sort((a,b)=>a-b));
 assert.match(s,/svg\.addEventListener\('drone-physical-tape-phase',event=>applyTape\(event\.detail\)\)/);
 assert.doesNotMatch(s,/setInterval\(|requestAnimationFrame\(/);
});
test('STAB: FX Lab editor and all six approved v1.1 effects remain present',()=>{
 const ui=read('fxlab-phase1-ui.js'),main=read('index.html');
 assert.match(main,/fxlab-phase1\.js/);assert.match(main,/fxlab-phase1-ui\.js/);
 assert.match(ui,/\.sfFxLabEditorTitle/);assert.match(ui,/\.sfFxLabEffectList/);
 assert.match(ui,/\.sfFxLabEdit/);assert.match(ui,/\.sfFxSendKnob/);assert.doesNotMatch(ui,/class=\"sfFxLabStrip\"/);
 assert.deepEqual(require('../../fxlab-phase1.js').NAMES,['PHASE / FLANGE','MULTI-DELAY','REVERB','CHORUS','TAPE SATURATION','TREMOLO']);
});
