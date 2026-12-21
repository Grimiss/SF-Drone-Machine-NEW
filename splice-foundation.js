/* RC180af DSP audition prototype. Pure derived-PCM splice correction; source PCM is read-only. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;root.SoundFactorySpliceFoundation=api;})(typeof window!=='undefined'?window:globalThis,function(){
 'use strict';
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
 const smooth=u=>{u=clamp(u,0,1);return u*u*(3-2*u)};
 const hermite=(a,b,da,db,t)=>{const t2=t*t,t3=t2*t;return (2*t3-3*t2+1)*a+(t3-2*t2+t)*da+(-2*t3+3*t2)*b+(t3-t2)*db};
 function config(p={}){return {length:clamp(Number(p.length??40),2,200),character:clamp(Number(p.character??0),0,100),mix:clamp(Number(p.mix??0),0,100),lengthMode:p.lengthMode==='audible'?'audible':'physical'};}
 function windowSamples(n,sr,c,speed=1){const loopMs=n/sr*1000;const effectiveMs=clamp(c.length,2,Math.min(200,loopMs*.10));const factor=c.lengthMode==='audible'?Math.max(.001,Math.abs(speed)):1;return clamp(Math.round(effectiveMs*.001*sr*factor),2,Math.max(2,Math.floor(n*.10)))}
 // Both end and start remain in the same physical sample positions. A C1 local
 // correction equalises wrap value and first derivative, with no new reader.
 function clean(channels,{sampleRate,occupiedSamples=null,...params}={}){
  if(!Array.isArray(channels)||!channels.length)return [];
  const cfg=config(params),n=channels[0].length,sr=sampleRate||48000;
  if(!n)return channels.map(ch=>new Float32Array(ch));
  const w=windowSamples(n,sr,cfg,params.speed||1);
  const occupied=occupiedSamples==null?n:clamp(Math.floor(occupiedSamples),0,n);
  return channels.map(input=>{
   if(input.length!==n)throw Error('splice channels differ in length');
   const out=new Float32Array(input);if(n<8||occupied===0)return out;
   // Real blank tape after recorded source remains blank, without manufactured
   // crossfading of the SOURCE END to the beginning of its physical loop.
   if(occupied<n){
    const fade=Math.min(w,occupied);
    for(let k=0;k<fade;k++){const f=fade===1?0:smooth(k/(fade-1));out[k]=input[k]*f}
    return out;
   }
   const half=Math.min(w,Math.floor(n/4));if(half<2)return out;
   const seam=(input[0]+input[n-1])*.5;
   const seamSlope=((input[1]-input[0])+(input[n-1]-input[n-2]))*.5;
   const left0=n-half, right1=half-1;
   const startSlope=input[left0+1]-input[left0],endSlope=input[right1]-input[right1-1];
   for(let j=0;j<half;j++){
    const u=j/(half-1),ls=hermite(input[left0],seam,startSlope*(half-1),seamSlope*(half-1),u);
    out[left0+j]=ls;
    const rs=hermite(seam,input[right1],seamSlope*(half-1),endSlope*(half-1),u);
    out[j]=rs;
   }
   // enforce exact wrap sample equality after float32 conversion
   const exact=(out[0]+out[n-1])*.5;out[0]=exact;out[n-1]=exact;
   return out;
  });
 }
 function seedFrom(channels,track=0){let h=(0x811c9dc5 ^ track)>>>0;for(const a of channels){for(let i=0;i<a.length;i+=Math.max(1,Math.floor(a.length/127))){h=Math.imul(h^((a[i]*32768)|0),16777619)>>>0}}return h||1}
 return {config,windowSamples,clean,seedFrom};
});
