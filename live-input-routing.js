/* RC195 — physical input and lower-track record source identity.
 * Stage 3 will provide global per-device source configuration; this module accepts
 * the actual exposed channel count and optional user-defined ordered stereo pairs.
 */
(function(root){'use strict';
 const countOf=n=>Math.max(1,Math.min(32,Math.trunc(Number(n)||1)));
 function pairKey(l,r){return l<10&&r<10?`S${l}${r}`:`S${l}:${r}`;}
 function hardwareMode(value){const key=String(value||'').toUpperCase();let m=/^M([1-9]\d?)$/.exec(key);if(m&&+m[1]<=32){const n=+m[1];return {key:`M${n}`,label:`MONO ${n}`,channels:[n-1]};}m=/^S([1-9])([1-9])$/.exec(key)||/^S([1-9]\d?):([1-9]\d?)$/.exec(key);if(m){const l=+m[1],r=+m[2];if(l!==r&&l<=32&&r<=32)return {key:pairKey(l,r),label:`STEREO ${l}+${r}`,channels:[l-1,r-1]};}return null;}
 function hardwareModes(count,pairs){count=countOf(count);const modes=Array.from({length:count},(_,i)=>hardwareMode(`M${i+1}`));const selected=pairs??Array.from({length:Math.floor(count/2)},(_,i)=>[i*2+1,i*2+2]);for(const p of selected){if(!Array.isArray(p)||p.length!==2)continue;const l=Number(p[0]),r=Number(p[1]);if(!Number.isInteger(l)||!Number.isInteger(r)||l<1||r<1||l>count||r>count||l===r)continue;const mode=hardwareMode(pairKey(l,r));if(!modes.some(m=>m.key===mode.key))modes.push(mode);}return modes;}
 function internalMode(value,registry){const m=/^T([5-9])$/.exec(String(value||'').toUpperCase());if(!m)return null;const track=+m[1],def=track===9?registry.liveInput:registry.instruments[track-5];if(!def)return null;return {key:`T${track}`,label:`TRACK ${track} · ${def.name}`,channels:[0,1],internalIndex:track-5,available:!!def.installed};}
 function inputMode(value,registry){if(typeof value==='number')value=`M${value}`;return internalMode(value,registry)||hardwareMode(value)||hardwareMode('M1');}
 function choices(count,registry,pairs){return [...hardwareModes(count,pairs),...registry.instruments.filter(t=>t.installed).map(t=>internalMode(`T${t.track}`,registry)),...(registry.liveInput.installed?[internalMode('T9',registry)]:[])];}
 function assertExposed(mode,count){if(!mode||mode.internalIndex!==undefined||!mode.channels.every(i=>i>=0&&i<count))throw Error(`${mode?.label||'Selected input'} is not available. The current audio device exposes ${count} input channel${count===1?'':'s'}. Choose an available input.`);return mode;}
 // Explicit stereo merger preserves channel order, including mono duplicated to both
 // speakers. Never clamp unavailable physical channels to another input.
 function connectStereo(ctx,splitter,destination,mode,count){assertExposed(mode,count);const merger=ctx.createChannelMerger(2),left=mode.channels[0],right=mode.channels[1]??left;let disposed=false;try{splitter.connect(merger,left,0);splitter.connect(merger,right,1);merger.connect(destination);}catch(err){try{splitter.disconnect(merger)}catch{}try{merger.disconnect()}catch{}throw err;}return {mode,merger,dispose(){if(disposed)return;disposed=true;try{splitter.disconnect(merger,left,0)}catch{}try{splitter.disconnect(merger,right,1)}catch{}try{merger.disconnect(destination)}catch{}}};}
 const api=Object.freeze({hardwareMode,hardwareModes,internalMode,inputMode,choices,assertExposed,connectStereo});if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.SFTrackRouting=api;
})(typeof window==='undefined'?globalThis:window);
