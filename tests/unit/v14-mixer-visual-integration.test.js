const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'../..'),get=p=>fs.readFileSync(path.join(root,p),'utf8');
const ui=get('fxlab-phase1-ui.js'),mixer=get('visual/v14-closed-lid-mixer.js'),css=get('visual/v14-closed-lid-mixer.css'),wire=get('fourtrack-wireframe.js');
test('original tape tracks have one full-size physical FX LAB knob, not the removed AUX 3 strip',()=>{
 assert.match(ui,/class="knob auxKnob sfFxSendKnob"/);assert.match(ui,/row\.append\(group\)/);
 assert.doesNotMatch(ui,/createElement\('div'\);panel\.className='sfFxLabStrip'/);
 assert.match(get('style.css'),/grid-template-columns:repeat\(5,minmax\(0,1fr\)\)/);
});
test('all eight EDIT buttons use one shared instance without creating processors',()=>{
 assert.match(ui,/DroneSharedFXEditorOpen=\(\)=>open\(0\)/);
 assert.match(ui,/sfFxLabEdit'\)\.onclick=\(\)=>open\(0\)/);
 assert.match(mixer,/DroneSharedFXEditorOpen\?\.\(\)/);
 assert.doesNotMatch(mixer,/createParallel|AudioContext|\.createGain\(/);
});
test('tape and lid FX LAB knobs exclusively send AUX3 independently',()=>{
 assert.match(ui,/DroneV14SharedFx\?\.setAux3\(trackIndex,value\)/);
 assert.match(mixer,/\['FX LAB','aux3'\]/);
 assert.match(mixer,/api\.update\(index,\{\[key\]:value\}\)/);
 assert.match(wire,/state\.sharedFx\.aux3\[i\]\/100/);
});
test('closed lid includes scribble names, fixed instrument launch panels, MIDI access, matching three rotaries, pan, level, meter and mute solo',()=>{
 for(const word of ['v14Scribble','sfInstrumentLaunch','sfInstrumentIcon','v14Midi','v14Knob','v14Pan','v14Level','v14LedMeter','v14Mute','v14Solo','v14FxEdit'])assert.ok(mixer.includes(word),word);
 assert.match(mixer,/def=registry\.instruments\[i\]/);assert.match(mixer,/live=i===4/);assert.match(mixer,/aria-label="Track 9 hardware input"/);assert.doesNotMatch(mixer,/TEST OSC|STEREO TEST|HARDWARE \(PHASE 2\)/);
 assert.match(css,/v14Channel h3/);assert.match(css,/v14Level::-webkit-slider-thumb/);
 assert.match(mixer,/getElementById\('lowerControlCover'\)/);
});
test('scribble names persist safely through state updates and tape session save/load',()=>{
 assert.match(mixer,/name:e\.target\.value/);
 assert.match(wire,/key==='name'\?String\(value\?\?''\)\.slice\(0,18\)/);
 assert.match(wire,/v14Mixer:state\.v14Mixer\.map/);
 assert.match(wire,/SF_INST\.normalizeMixer\(saved\.v14Mixer\)/);
});
