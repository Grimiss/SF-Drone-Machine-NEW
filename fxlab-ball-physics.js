/* Deterministic, time-step bounded six-ball physics. No DOM/audio dependency. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;if(root)root.DroneFXBallPhysics=api;})(typeof globalThis!=='undefined'?globalThis:null,function(){'use strict';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const R=.065,MIN=.008,MAX=.75;
function separate(balls){for(let i=0;i<balls.length;i++)for(let j=i+1;j<balls.length;j++){
 const a=balls[i],b=balls[j],dx=b.x-a.x,dy=b.y-a.y,dist=Math.hypot(dx,dy)||.000001;if(dist>=2*R)continue;
 const nx=dist>.00001?dx/dist:(i%2?1:0),ny=dist>.00001?dy/dist:(i%2?0:1),overlap=(2*R-dist)/2+.00001;
 a.x-=nx*overlap;a.y-=ny*overlap;b.x+=nx*overlap;b.y+=ny*overlap;
 const approach=(b.vx-a.vx)*nx+(b.vy-a.vy)*ny;
 if(approach<0){a.vx+=approach*nx;a.vy+=approach*ny;b.vx-=approach*nx;b.vy-=approach*ny;}
 for(const o of [a,b]){o.x=clamp(o.x,R,1-R);o.y=clamp(o.y,R,1-R);}
 }}
function step(balls,seconds,held=-1){const dt=clamp(seconds,0,.025);for(let i=0;i<balls.length;i++){
 const b=balls[i];if(i===held)continue;b.x+=b.vx*dt;b.y+=b.vy*dt;
 if(b.x<R){b.x=2*R-b.x;b.vx=Math.abs(b.vx);}if(b.x>1-R){b.x=2*(1-R)-b.x;b.vx=-Math.abs(b.vx);}
 if(b.y<R){b.y=2*R-b.y;b.vy=Math.abs(b.vy);}if(b.y>1-R){b.y=2*(1-R)-b.y;b.vy=-Math.abs(b.vy);}
 const v=Math.hypot(b.vx,b.vy);if(v>MAX){b.vx*=MAX/v;b.vy*=MAX/v;}else if(v<MIN&&v>0){b.vx*=MIN/v;b.vy*=MIN/v;}
 }separate(balls);return balls;}
function sample(frames,time,duration){if(!frames?.length)return null;const t=((time%duration)+duration)%duration;let a=frames[0],b=frames[frames.length-1];for(let i=1;i<frames.length;i++){if(frames[i][0]>=t){b=frames[i];a=frames[i-1];break;}}let span=b[0]-a[0],fraction=span>0?(t-a[0])/span:0;
 if(t>frames[frames.length-1][0]){a=frames[frames.length-1];b=frames[0];span=duration-a[0];fraction=span>0?(t-a[0])/span:0;}
 // Blend gently across a short loop-boundary region; no parameter discontinuity.
 if(t<.12&&frames.length>1){const k=t/.12,last=frames[frames.length-1];return Array.from({length:6},(_,i)=>({
   x:clamp(last[1+2*i]*(1-k)+(a[1+2*i]*(1-fraction)+b[1+2*i]*fraction)*k,R,1-R),
   y:clamp(last[2+2*i]*(1-k)+(a[2+2*i]*(1-fraction)+b[2+2*i]*fraction)*k,R,1-R)
 }));}

 return Array.from({length:6},(_,i)=>({x:clamp(a[1+2*i]*(1-fraction)+b[1+2*i]*fraction,R,1-R),y:clamp(a[2+2*i]*(1-fraction)+b[2+2*i]*fraction,R,1-R)}));
}
return Object.freeze({step,sample,R});
});
