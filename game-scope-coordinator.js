/* RC180h — transient Tape Arcade scope events. Never writes persistent scope configuration. */
(function(root){'use strict';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,Number(v)||0));
const ease=p=>p*p*(3-2*p);
class GameScopeCoordinator{
 constructor({osc,delay,flight,finishFlight=()=>{},onEnd=()=>{}}){Object.assign(this,{osc,delay,flight,finishFlight,onEnd});this.game=null;this.epoch=0;this.paused=false;this.oscEvent=null;this.delayEvent=null;this.flightActive=false;this.flightTime=0;this.generation=0}
 activate(game){if(this.game===game)return;this.cancel();this.game=game;this.epoch++;this.paused=false}
 valid(game){return this.game===game&&!this.paused}
 pause(on){this.paused=!!on}
 cancel(){this.generation++;this.oscEvent=null;this.delayEvent=null;if(this.flightActive){this.finishFlight();this.flightActive=false}this.osc?.(null);this.delay?.(null);this.game=null;this.paused=false;this.onEnd()}
 hit(game){if(!this.valid(game))return false;if(game==='block'){this.oscEvent={elapsed:0,duration:1800};return true}if(game==='alien'){this.delayEvent={elapsed:0,duration:1600};return true}if(game==='mushroom'){if(this.flightActive)return false;this.flightActive=!!this.flight?.();this.flightTime=0;return this.flightActive}return false}
 tick(dt){if(this.paused||!this.game||!Number.isFinite(dt)||dt<=0)return;dt=Math.min(dt,100);if(this.oscEvent){const e=this.oscEvent;e.elapsed+=dt;const positions=Array.from({length:4},(_,i)=>{const t=clamp((e.elapsed-i*120)/850,0,1);return t>0&&t<1?Math.sin(Math.PI*t)*.56:0});this.osc(positions);if(e.elapsed>=e.duration){this.oscEvent=null;this.osc(null)}}if(this.delayEvent){const e=this.delayEvent;e.elapsed+=dt;const t=clamp(e.elapsed/e.duration,0,1),env=Math.sin(Math.PI*t);this.delay({head:.16*env,modulation:19*env});if(t>=1){this.delayEvent=null;this.delay(null)}}if(this.flightActive){this.flightTime+=dt;this.flight?.(this.flightTime);}}
 flightEnded(){this.flightActive=false}
}
root.SoundFactoryGameScope={GameScopeCoordinator};
})(typeof window==='undefined'?globalThis:window);
