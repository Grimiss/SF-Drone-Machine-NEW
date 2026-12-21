(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;root.SessionStore=api})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 const DB='sound-factory-sessions',STORE='sessions',LAST='last';
 function packAudio(buffer){if(!buffer)return null;return {sampleRate:buffer.sampleRate,length:buffer.length,channels:Array.from({length:buffer.numberOfChannels},(_,i)=>new Float32Array(buffer.getChannelData(i)))}}
 function unpackAudio(packed,context){if(!packed)return null;const buffer=context.createBuffer(packed.channels.length,packed.length,packed.sampleRate);packed.channels.forEach((data,i)=>buffer.copyToChannel(data,i));return buffer}
 function open(){return new Promise((resolve,reject)=>{const request=indexedDB.open(DB,1);request.onupgradeneeded=()=>request.result.createObjectStore(STORE);request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error)})}
 async function save(value){const db=await open();return new Promise((resolve,reject)=>{const tx=db.transaction(STORE,'readwrite');tx.objectStore(STORE).put(value,LAST);tx.oncomplete=()=>{db.close();resolve(true)};tx.onerror=()=>reject(tx.error)})}
 async function load(){const db=await open();return new Promise((resolve,reject)=>{const tx=db.transaction(STORE,'readonly'),request=tx.objectStore(STORE).get(LAST);request.onsuccess=()=>resolve(request.result||null);request.onerror=()=>reject(request.error);tx.oncomplete=()=>db.close()})}
 return {packAudio,unpackAudio,save,load};
});
