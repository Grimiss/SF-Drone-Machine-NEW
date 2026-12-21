(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  if(root)root.SoundFactoryAuxRouting=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  function eligible(track,anySolo){
    return !!track && !track.mute && (!anySolo || !!track.solo);
  }
  function sendGain(track,anySolo){
    if(!eligible(track,anySolo))return 0;
    return clamp((Number(track.osc)||0)/100,0,1);
  }
  function sendGains(tracks){
    const anySolo=(tracks||[]).some(t=>t&&t.solo);
    return (tracks||[]).map(t=>sendGain(t,anySolo));
  }
  function busPeak(inputs,gains,headroom=.85){
    let sum=0;
    for(let i=0;i<Math.min(inputs.length,gains.length);i++)sum+=(Number(inputs[i])||0)*(Number(gains[i])||0);
    return sum*headroom;
  }
  return {eligible,sendGain,sendGains,busPeak};
});
