const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const registry=require('../../instrument-registry.js'),midi=require('../../shared-midi/midi-core.js');
const doc=(id)=>({...midi.defaults(),notes:[{id,pitch:60,start:0,duration:960,velocity:1}]});
test('RC194 fixed assignments, stable historical identifiers and future Track 9',()=>{
 assert.deepEqual(registry.instruments.map(t=>[t.track,t.name]),[[5,'DSM-9'],[6,'mikroSEQ'],[7,'SF Poly 12'],[8,'GMC-9000']]);
 assert.equal(registry.index,1);assert.equal(registry.recordSource,'T6');assert.equal(registry.liveInput.track,9);assert.equal(registry.liveInput.channels,2);
 assert.equal(registry.instruments[0].aliases.includes('DS-9'),true);assert.equal(registry.instruments[2].aliases.includes('SPECTRA-12'),true);assert.deepEqual(registry.instruments.filter(t=>t.installed).map(t=>t.track),[6]);
});
test('RC194 mixer normalization cannot substitute a hardware source or other instrument',()=>{
 const raw=[{source:'M1',instrument:'mikroseq',level:27},{source:'S34',instrument:'ds9',pan:34},{source:'MIKROSEQ',instrument:'mikroseq'},{source:'M4'}];const out=registry.normalizeMixer(raw);
 assert.deepEqual(out.map(t=>t.source),['DSM9','MIKROSEQ','SFPOLY12','GMC9000','LIVE']);assert.deepEqual(out.map(t=>t.instrument),['ds9','mikroseq','spectra12','gmc9000',null]);assert.equal(out[0].level,27);assert.equal(out[1].pan,34);
});
test('RC194 legacy project migration moves mixer/FX/send/MIDI/internal tape source without altering source file or PCM',()=>{
 const pcm=new Float32Array([.25,-.25]);const mixer=registry.mixerDefaults().slice(0,4);mixer[0]={source:'MIKROSEQ',name:'MY SYNTH',level:27,pan:-42,aux1:67,aux2:12,aux3:82,mute:true,solo:false,eq:33,filter:40};mixer[1]={source:'S34',name:'MY GUITAR',level:38};
 const racks=Array.from({length:8},(_,i)=>({rackLevel:i,slots:[{algorithm:'FX'+i}]}));const old={version:1,mode:'fixed',tracks:[{internalSource:true,audio:{channels:[pcm]}},{internalSource:false,input:'M2'},{input:'T5'},{internalSource:false}],v14Mixer:mixer,insertFx:{tracks:racks},sharedFx:{aux3:[0,1,2,3,82,55,6,7]},mikroseq:{name:'Legacy synth',midi:doc('live')},midiDocuments:[doc('synth'),doc('drum'),doc('pad'),doc('poly')]};
 const result=registry.migrateProject(old);
 assert.equal(result.instrumentArchitecture,2);assert.equal(result.v14Mixer[1].name,'MY SYNTH');assert.equal(result.v14Mixer[1].level,27);assert.equal(result.v14Mixer[1].pan,-42);assert.equal(result.v14Mixer[1].aux1,67);assert.equal(result.v14Mixer[1].source,'MIKROSEQ');assert.equal(result.v14Mixer[0].source,'DSM9');assert.equal(result.v14Mixer[0].level,60);
 assert.equal(result.insertFx.tracks[5],racks[4]);assert.equal(result.insertFx.tracks[4],null);assert.deepEqual(result.sharedFx.aux3,[0,1,2,3,0,82,6,7]);assert.deepEqual(result.midiDocuments.map(d=>d.notes[0].id),['drum','synth','poly','pad']);
 assert.equal(result.tracks[0].internalSource,'T6');assert.equal(result.tracks[2].input,'T6');assert.equal(result.tracks[1].input,'M2');assert.equal(result.tracks[0].audio.channels[0],pcm);
 assert.equal(result.legacyLowerChannels.mixer[1].name,'MY GUITAR');assert.equal(result.legacyLowerChannels.insertTracks[1].rackLevel,5);assert.equal(old.v14Mixer[0].source,'MIKROSEQ');assert.equal(old.tracks[0].internalSource,true);assert.equal(old.insertFx.tracks[5].rackLevel,5);assert.equal(result.mikroseq,old.mikroseq);assert.equal(registry.migrateProject(result),result);
});
test('RC194 old tape-only projects retain original tape tracks and do not invent hardware routes',()=>{
 const raw={version:1,mode:'fixed',tracks:Array.from({length:4},()=>({input:'M1'}))};const out=registry.migrateProject(raw);assert.equal(out.instrumentArchitecture,2);assert.deepEqual(out.tracks,raw.tracks);assert.equal(out.v14Mixer[1].source,'MIKROSEQ');assert.equal(out.legacyLowerChannels,undefined);assert.throws(()=>registry.migrateProject({...raw,instrumentArchitecture:99}));
});
test('RC194 all supplied icon assets exist and the host references the track registry',()=>{
 const base=path.resolve(__dirname,'../..');for(const t of registry.instruments)assert.ok(fs.statSync(path.join(base,t.icon)).size>5000);const host=fs.readFileSync(path.join(base,'fourtrack-wireframe.js'),'utf8');assert.ok(host.includes('v14MixerAudio[mode.internalIndex].recordTap'));assert.ok(!host.includes('v14MixerAudio[0].recordTap'));const html=fs.readFileSync(path.join(base,'index.html'),'utf8');assert.ok(html.indexOf('instrument-registry.js')<html.indexOf('mikroseq-host.js'));
});
