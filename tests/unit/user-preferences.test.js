const test=require('node:test');
const assert=require('node:assert/strict');
const Prefs=require('../../user-preferences.js');

function storage(){
  const m=new Map();
  return {getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k),_m:m};
}
function defaults(){
  return {
    mode:'fixed',transport:'STOPPED',position:0,loopLength:60,tapeType:'NORMAL',tapeTypeEnabled:true,
    frs:'FOCUS',speedOverride:0,scrub:50,scrubSens:50,condition:'NEW',conditionEnabled:true,
    master:{tone:50,volume:50,mute:false},character:{enabled:true,age:25,hiss:18,wf:12,gain:35},
    effects:{enabled:true,intensity:50,speed:0,items:[0,0,0,0,0],on:[true,true,true,true,true]},
    tos:{loopOn:true,ramp:'SHORT',pass:'ONE PASS',metronome:false,vol:35,bpm:80,countIn:true,countBars:1,countMeter:4,eraseHead:'OFF',eraseHeadPosition:0,spliceOn:true,spliceAngle:'45°',qualityAmount:50,mix:100,scrubRec:true,scrubMix:100},
    tracks:Array.from({length:4},()=>({input:1,playMode:'LOOP',xfade:0,micOn:false,mic:50,speakerOn:false,speaker:50,arm:false,mute:false,solo:false,position:0,loopStart:0,loopLength:60,name:'EMPTY'}))
  };
}

test('first use falls back to factory defaults',()=>{
  const d=defaults(),s=storage();
  assert.deepEqual(Prefs.initialiseState(d,s,null),d);
});

test('preference snapshot keeps configuration but excludes session/tape/transient state',()=>{
  const st=defaults();
  st.mode='poly';st.transport='RECORDING';st.position=12.5;st.tapeType='METAL';st.frs='SLEEP';st.scrub=88;st.scrubSens=72;
  st.tracks[0].input=3;st.tracks[0].playMode='RND';st.tracks[0].xfade=2;st.tracks[0].micOn=true;st.tracks[0].mic=77;st.tracks[0].arm=true;st.tracks[0].position=9;st.tracks[0].name='TRACK 1 · RECORDED';
  st.tos.scrubRec=true;st.tos.scrubMix=64;
  const snap=Prefs.snapshot(st);
  assert.equal(snap.version,2);
  assert.equal(snap.settings.mode,'poly');
  assert.equal(snap.settings.tapeType,'METAL');
  assert.equal(snap.settings.scrubSens,72);
  assert.equal(snap.settings.tracks[0].input,3);
  assert.equal(snap.settings.tracks[0].playMode,'RND');
  assert.equal('mic' in snap.settings.tracks[0],false);assert.equal(snap.settings.machineCharacter.micSim,0);
  assert.equal(snap.settings.tos.scrubMix,64);
  assert.equal('transport' in snap.settings,false);
  assert.equal('position' in snap.settings,false);
  assert.equal('scrub' in snap.settings,false);
  assert.equal('arm' in snap.settings.tracks[0],false);
  assert.equal('position' in snap.settings.tracks[0],false);
  assert.equal('name' in snap.settings.tracks[0],false);
  assert.equal('scrubRec' in snap.settings.tos,false);
});

test('saved preferences persist and initialise a fresh machine without tape contents',()=>{
  const d=defaults(),s=storage(),current=defaults();
  current.tapeType='CHROME';current.tos.ramp='LONG';current.tos.bpm=117;current.tos.qualityAmount=83;current.effects.items[2]=71;current.tracks[1].mic=66;
  current.position=28;current.transport='PLAYING';current.tracks[1].arm=true;current.tracks[1].name='TRACK 2 · RECORDED';
  Prefs.save(current,s);
  const fresh=Prefs.initialiseState(d,s,null);
  assert.equal(fresh.tapeType,'CHROME');assert.equal(fresh.tos.ramp,'LONG');assert.equal(fresh.tos.bpm,117);assert.equal(fresh.tos.qualityAmount,83);assert.equal(fresh.effects.items[2],71);assert.equal(fresh.machineCharacter.micSim,0);assert.equal('mic' in fresh.tracks[1],false);
  assert.equal(fresh.position,0);assert.equal(fresh.transport,'STOPPED');assert.equal(fresh.tracks[1].arm,false);assert.equal(fresh.tracks[1].name,'EMPTY');
});

test('overwrite replaces earlier preferences',()=>{
  const d=defaults(),s=storage(),a=defaults(),b=defaults();
  a.tapeType='CHROME';Prefs.save(a,s);
  b.tapeType='METAL';b.tos.bpm=132;Prefs.save(b,s);
  const fresh=Prefs.initialiseState(d,s,null);
  assert.equal(fresh.tapeType,'METAL');assert.equal(fresh.tos.bpm,132);
});

test('missing fields in older preferences fall back to current factory defaults',()=>{
  const d=defaults(),s=storage();
  s.setItem(Prefs.STORAGE_KEY,JSON.stringify({version:1,settings:{tapeType:'METAL',tos:{bpm:99},tracks:[{mic:81}]}}));
  const fresh=Prefs.initialiseState(d,s,null);
  assert.equal(fresh.tapeType,'METAL');assert.equal(fresh.tos.bpm,99);assert.equal(fresh.tos.ramp,'SHORT');assert.equal(fresh.machineCharacter.micSim,0);assert.equal(fresh.machineCharacter.micSimOn,false);assert.equal(fresh.machineCharacter.speakerSim,0);assert.equal('mic' in fresh.tracks[0],false);assert.equal(fresh.condition,'NEW');
});

test('restored session state takes precedence over user preferences',()=>{
  const d=defaults(),s=storage(),pref=defaults(),session=defaults();
  pref.tapeType='METAL';Prefs.save(pref,s);
  session.tapeType='CHROME';session.position=31;session.transport='PAUSED';
  const restored=Prefs.initialiseState(d,s,session);
  assert.equal(restored.tapeType,'CHROME');assert.equal(restored.position,31);assert.equal(restored.transport,'PAUSED');
});
