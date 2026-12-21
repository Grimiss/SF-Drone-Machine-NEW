/* FX-IE-02 lightweight physical interaction, independent of the sound engines. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;if(root)root.SFEvolutionPhysics=api;})(typeof window!=='undefined'?window:null,function(){'use strict';
const TAU=Math.PI*2,clamp=(v,a,b)=>Math.max(a,Math.min(b,Number.isFinite(+v)?+v:a));
function wrap(v){return ((v+Math.PI)%TAU+TAU)%TAU-Math.PI;}
function angleDelta(a,b){return wrap(a-b);}
function recentVelocity(samples,now,kind){const valid=samples.filter(p=>now-p.t<=100);if(valid.length<2)return {x:0,y:0,a:0};const a=valid[0],b=valid[valid.length-1],dt=(b.t-a.t)/1000;if(dt<=.005||now-b.t>75)return {x:0,y:0,a:0};return {x:clamp((b.x-a.x)/dt,-3,3),y:clamp((b.y-a.y)/dt,-3,3),a:clamp((b.a-a.a)/dt,-12,12)};}
function rotor(raw={}){return {angle:Number.isFinite(raw.angle)?raw.angle:0,omega:clamp(raw.omega??0,-6,6),radius:clamp(raw.radius??.65,.12,1),rvel:0,drive:clamp(raw.drive??0,-1,1)};}
function spring(raw={}){return {x:clamp(raw.x??0,-1,1),y:clamp(raw.y??0,-1,1),vx:clamp(raw.vx??0,-3,3),vy:clamp(raw.vy??0,-3,3),ampX:clamp(raw.ampX??raw.x??.08,-1,1),ampY:clamp(raw.ampY??raw.y??.08,-1,1),cycle:Number.isFinite(raw.cycle)?raw.cycle:0,frequency:clamp(raw.frequency??1,0.3,3)};}
// FX-IE-03: a thrown rotor retains its signed angular velocity. No friction,
// fixed attractor or autonomous force may undo the performer's gesture.
function advanceRotor(p,dt,speed){const f=clamp(dt,0,.05);if(speed<=0)return p;p.angle+=p.omega*f*Math.pow(speed/50,.7);return p;}
// Oscillation goes from the exact released displacement to rest and back,
// repeatedly. The oscillation amplitude never decays until RESET.
function advanceSpring(p,dt,speed){const f=clamp(dt,0,.05);if(speed<=0)return p;const rate=clamp(p.frequency??1,.3,3)*(.16+1.1*Math.pow(speed/100,1.35));p.cycle=(p.cycle??0)+f*rate*TAU;const envelope=(1+Math.cos(p.cycle))/2;p.x=clamp((p.ampX??0)*envelope,-1,1);p.y=clamp((p.ampY??0)*envelope,-1,1);return p;}

return Object.freeze({TAU,clamp,wrap,angleDelta,recentVelocity,rotor,spring,advanceRotor,advanceSpring});
});
