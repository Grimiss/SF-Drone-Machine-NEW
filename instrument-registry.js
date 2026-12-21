/* RC194: stable instrument IDs are deliberately distinct from display names.
 * DSM-9 was DS-9 / DS9; SF Poly 12 was SPECTRA-12 / SF Poly.
 * Preserve internal identifiers and legacy aliases for saved projects and future adapters.
 */
(function(root){'use strict';
 const architectureVersion=2;
 const instruments=Object.freeze([
  {track:5,id:'ds9',source:'DSM9',name:'DSM-9',aliases:['DS-9','DS9','DSM9'],colour:'#d95757',icon:'Assets/instrument-icons/dsm9.png',installed:false},
  {track:6,id:'mikroseq',source:'MIKROSEQ',name:'mikroSEQ',aliases:['microSEQ','MS-08'],colour:'#5ebf75',icon:'Assets/instrument-icons/mikroseq.png',installed:true},
  {track:7,id:'spectra12',source:'SFPOLY12',name:'SF Poly 12',aliases:['SPECTRA-12','SF Poly','SF POLY 12'],colour:'#5a8fd8',icon:'Assets/instrument-icons/sf-poly-12.png',installed:false},
  {track:8,id:'gmc9000',source:'GMC9000',name:'GMC-9000',aliases:['GMC 9000'],colour:'#d6c24f',icon:'Assets/instrument-icons/gmc9000.png',installed:false}
 ].map(x=>Object.freeze({...x,aliases:Object.freeze(x.aliases)})));
 const liveInput=Object.freeze({track:9,id:'live-input',name:'LIVE INPUT',type:'external-audio',channels:2,installed:true,colour:'#aab0b1'});
 const mikroseq=instruments.find(x=>x.id==='mikroseq'), index=mikroseq.track-5, recordSource=`T${mikroseq.track}`;
 const clone=v=>v==null?v:JSON.parse(JSON.stringify(v));
 function mixerDefaults(){const defaults={level:60,pan:0,eq:0,filter:0,mute:false,solo:false,aux1:0,aux2:0,aux3:0};return [...instruments.map(x=>({...defaults,source:x.source,instrument:x.id,name:x.name})),{...defaults,source:'LIVE',instrument:null,name:liveInput.name,input:'S12',monitor:false}];}
 function normalizeMixer(raw){return mixerDefaults().map((d,i)=>{const t={...d,...raw?.[i],source:d.source,instrument:d.instrument,name:String(raw?.[i]?.name??d.name).slice(0,18)};if(i===4){t.input=typeof t.input==='string'?t.input:'S12';t.monitor=false;}return t;});}
 // Older projects had an experimental Track 5 synth, Track 6 hardware mixer,
 // Track 6/7/8 MIDI tabs respectively labelled DRUM/PAD/POLY. Move the synth's
 // mixer/rack/send to 6; preserve displaced/obsolete hardware data in metadata.
 // Do not touch tape PCM or modify the original input object.
 function migrateProject(saved){
  if(!saved||saved.instrumentArchitecture===architectureVersion)return saved;
  if(saved.instrumentArchitecture!=null&&saved.instrumentArchitecture!==1)throw Error('Unsupported instrument architecture version');
  // RC194 already relocated mikroSEQ. Expand only; never relocate it twice.
  if(saved.instrumentArchitecture===1)return {...saved,instrumentArchitecture:architectureVersion,v14Mixer:normalizeMixer(saved.v14Mixer)};
  const out={...saved,instrumentArchitecture:architectureVersion};
  const old=Array.isArray(saved.v14Mixer)&&saved.v14Mixer.length===4?saved.v14Mixer:null;
  const oldFx=saved.insertFx?.tracks,oldSends=saved.sharedFx?.aux3;
  if(old){
   out.legacyLowerChannels={version:1,mixer:clone(old),insertTracks:clone(oldFx?.slice(4,8)),aux3:clone(oldSends?.slice(4,8))};
   const first={...old[0]};if(!first.name||first.name==='TRACK 5')first.name=mikroseq.name;
   out.v14Mixer=normalizeMixer([undefined,first,old[2],old[3]]);
   if(Array.isArray(oldFx)&&oldFx.length>=8){const tracks=oldFx.slice();tracks[5]=tracks[4];tracks[4]=null;out.insertFx={...saved.insertFx,tracks};}
   if(Array.isArray(oldSends)&&oldSends.length>=8){const aux3=oldSends.slice();aux3[5]=aux3[4];aux3[4]=0;out.sharedFx={...saved.sharedFx,aux3};}
   if(saved.sharedFx?.routing){out.legacyLowerChannels.routing=clone(saved.sharedFx.routing);out.sharedFx={...saved.sharedFx,...out.sharedFx,routing:Object.fromEntries(Object.entries(saved.sharedFx.routing).map(([name,row])=>{if(!Array.isArray(row))return [name,row];const next=row.slice();next[5]=next[4];next[4]=true;return [name,next];}))};}
  } else out.v14Mixer=mixerDefaults();
  if(Array.isArray(saved.midiDocuments)&&saved.midiDocuments.length===4){const d=saved.midiDocuments;out.midiDocuments=[d[1],d[0],d[3],d[2]];}
  if(Array.isArray(saved.tracks))out.tracks=saved.tracks.map(t=>({...t,...(t.internalSource===true||t.internalSource==='T5'||t.input==='T5'?{internalSource:recordSource,input:recordSource}:{})}));
  return out;
 }
 const api=Object.freeze({architectureVersion,instruments,liveInput,mikroseq,index,recordSource,mixerDefaults,normalizeMixer,migrateProject});
 if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.SFInstruments=api;
})(typeof window==='undefined'?globalThis:window);
