const {test,expect}=require('@playwright/test');
// Browser DSP validation: uses real OfflineAudioContext samples, not mock nodes
// or slider/display state. No recorded PCM or application storage is changed.
test('mono/stereo actual audio and post-bypass fader gains',async({page})=>{
 await page.goto('/');
 const result=await page.evaluate(async()=>{
   const sr=44100,N=sr,FX=window.DroneFXLabPhase1;
   async function run(channels,enabled,db){
     const ctx=new OfflineAudioContext(2,N,sr),s=FX.defaults();
     s.enabled=enabled;s.outputLevelDb=db;
     const lab=FX.create(ctx,s,0);lab.output.connect(ctx.destination);
     const buffer=ctx.createBuffer(channels,N,sr);
     for(let ch=0;ch<channels;ch++){
       const a=buffer.getChannelData(ch),amp=ch===0?.2:.07;
       for(let i=0;i<N;i++)a[i]=amp*Math.sin(2*Math.PI*440*i/sr);
     }
     const source=ctx.createBufferSource();source.buffer=buffer;source.connect(lab.input);source.start();
     const out=await ctx.startRendering();
     return [0,1].map(ch=>{
       const a=out.getChannelData(ch);let sum=0;
       for(let i=N/2;i<N;i++)sum+=a[i]*a[i];
       return Math.sqrt(sum/(N/2));
     });
   }
   return {mono0:await run(1,false,0),monoOn:await run(1,true,0),minus:await run(1,false,-6),plus:await run(1,false,6),muteOff:await run(1,false,-60),muteOn:await run(1,true,-60),stereo0:await run(2,false,0),stereoMinus:await run(2,false,-6)};
 });
 const near=(actual,expected,tolerance=.06)=>expect(Math.abs(actual-expected)).toBeLessThan(tolerance*Math.abs(expected));
 expect(result.mono0[0]).toBeGreaterThan(.1);
 near(result.mono0[1],result.mono0[0],.005);
 near(result.monoOn[0],result.mono0[0]);near(result.monoOn[1],result.mono0[1]);
 near(result.minus[0]/result.mono0[0],10**(-6/20));
 near(result.plus[0]/result.mono0[0],10**(6/20));
 expect(Math.max(...result.muteOff,...result.muteOn)).toBeLessThan(1e-7);
 near(result.stereo0[0]/result.stereo0[1],.2/.07,.03);
 near(result.stereoMinus[0]/result.stereo0[0],10**(-6/20));
 near(result.stereoMinus[1]/result.stereo0[1],10**(-6/20));
});
