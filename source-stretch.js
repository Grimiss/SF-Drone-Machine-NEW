/* RC180bs: deterministic, linked-channel WSOLA derived-material processor.
   Input PCM is read only. Output is never used as input for a new regeneration. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;root.SoundFactorySourceStretch=api})(typeof window!=='undefined'?window:globalThis,function(){
'use strict';
function stretch(channels,ratio,sampleRate){
 if(!Array.isArray(channels)||!channels.length)throw Error('WSOLA requires PCM channels');
 if(!(ratio>=.5&&ratio<=2))throw Error('STRETCH outside 50–200%');
 const length=channels[0].length;
 if(!channels.every(c=>c.length===length))throw Error('Stereo channel length mismatch');
 if(!channels.every(c=>c.every(Number.isFinite)))throw Error('Invalid source PCM');
 if(ratio===1)return channels;
 const target=Math.max(1,Math.round(length*ratio));
 if(length<128)throw Error('Source is too short for pitch-preserving WSOLA (minimum 128 samples)');
 const windowSize=Math.min(2048,Math.max(256,Math.round(sampleRate*.032/2)*2));
 const hop=Math.floor(windowSize/2),search=Math.floor(windowSize/4);
 const outputs=channels.map(()=>new Float32Array(target+windowSize));
 const weights=new Float32Array(target+windowSize);
 // Hann overlap-add windows; linked channels share one candidate alignment.
 const win=new Float32Array(windowSize);
 for(let n=0;n<windowSize;n++)win[n]=.5-.5*Math.cos(2*Math.PI*(n+.5)/windowSize);
 let previousInput=0,outputAt=0,step=0;
 const maxSteps=Math.ceil((target+windowSize)/hop)+3;
 while(outputAt<target&&step++<maxSteps){
  const predicted=step===1?0:outputAt/ratio;
  const lo=step===1?0:Math.min(Math.max(0,length-windowSize),Math.max(previousInput,Math.floor(predicted-search)));
  const hi=step===1?0:Math.min(Math.max(0,length-windowSize),Math.ceil(predicted+search));
  let best=lo,bestScore=-Infinity;
  if(step>1){
   // Search for coherent overlap against the previous analysis window.
   // Use all channels in the same correlation decision to avoid L/R drift.
   for(let candidate=lo;candidate<=hi;candidate+=4){
    let cross=0,aa=1e-12,bb=1e-12;
    for(let c=0;c<channels.length;c++){
     const input=channels[c];
     for(let j=0;j<hop;j+=8){
      const a=input[Math.min(length-1,previousInput+hop+j)]||0;
      const b=input[Math.min(length-1,candidate+j)]||0;
      cross+=a*b;aa+=a*a;bb+=b*b;
     }
    }
    const score=cross/Math.sqrt(aa*bb)-Math.abs(candidate-predicted)*.00005;
    if(score>bestScore){bestScore=score;best=candidate}
   }
  }
  previousInput=best;
  const available=Math.min(windowSize,length-best,target-outputAt);
  for(let n=0;n<available;n++){
   const w=win[n],idx=outputAt+n;
   weights[idx]+=w;
   for(let c=0;c<channels.length;c++)outputs[c][idx]+=(channels[c][best+n]||0)*w;
  }
  outputAt+=hop;
 }
 return outputs.map(out=>{const result=new Float32Array(target);for(let i=0;i<target;i++)result[i]=weights[i]>1e-8?out[i]/weights[i]:0;return result});
}
return {stretch};
});
