/* RC196: shared device preferences, independent of tape project files. */
(function(root){'use strict';
 const KEY='sound-factory.hardware.v1',limit=n=>Math.max(1,Math.min(32,Math.trunc(Number(n)||1)));
 const defaults=count=>Array.from({length:Math.floor(count/2)},(_,i)=>[i*2+1,i*2+2]);
 function profile(raw={}){const count=limit(raw.count??4),pairs=[];for(const p of Array.isArray(raw.pairs)?raw.pairs:defaults(count)){if(!Array.isArray(p)||p.length!==2)continue;const [l,r]=p;if(Number.isInteger(l)&&Number.isInteger(r)&&l>=1&&r>=1&&l<=count&&r<=count&&l!==r&&!pairs.some(q=>q[0]===l&&q[1]===r))pairs.push([l,r]);}return {count,pairs};}
 function normalize(raw={}){const profiles=Object.create(null);for(const [id,p] of Object.entries(raw?.profiles||{}))if(p&&typeof p==='object')profiles[id]=profile(p);return {version:1,audioDevice:typeof raw?.audioDevice==='string'?raw.audioDevice:'',midiDevice:typeof raw?.midiDevice==='string'?raw.midiDevice:'*',profiles};}
 function create(storage){let state=normalize();try{state=normalize(JSON.parse(storage?.getItem(KEY)||'null'));}catch{}const read=()=>normalize(state);return {read,profile:(id=state.audioDevice)=>profile(state.profiles[id]),save(next){const value=normalize(next);if(!storage)throw Error('Persistent settings unavailable');storage.setItem(KEY,JSON.stringify(value));state=value;return read();},acceptMidi:id=>state.midiDevice==='*'||state.midiDevice===id};}
 function constraints(device,count){return {audio:{...(device?{deviceId:{exact:device}}:{}),channelCount:{ideal:limit(count)},echoCancellation:false,noiseSuppression:false,autoGainControl:false}};}
 const api={KEY,profile,normalize,create,constraints};if(typeof module!=='undefined'&&module.exports)module.exports=api;else{root.SFHardwareCore=api;let storage;try{storage=root.localStorage}catch{}root.SFHardware=create(storage);}
})(typeof window==='undefined'?globalThis:window);
