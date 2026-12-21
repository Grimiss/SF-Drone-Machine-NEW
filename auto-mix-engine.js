/* RC178: donor AutomationManager long-form mix decisions, adapted to existing 4-track controls.
 * No AudioNode creation; all parameter writes pass through the current track setters. */
(function(root){'use strict';
const keys=['level','pan','filter','osc','modo'],fx=['tremolo','delay','reverb','phaser','width'];
const clamp=(v,a,b)=>Math.min(b,Math.max(a,Number(v)||0));
const DEFAULT_ELIGIBILITY={mix:Array.from({length:4},()=>({level:true,pan:true,filter:true,osc:true,modo:true})),fx:Object.fromEntries(fx.map(n=>[n,true]))};
const makeEligibility=()=>JSON.parse(JSON.stringify(DEFAULT_ELIGIBILITY));
class AutoMixEngine{
 constructor({settings,eligibility,tracks,write,now=()=>performance.now(),random=Math.random,reserved=()=>false}){this.settings=settings;this.eligibility=eligibility;this.tracks=tracks;this.write=write;this.now=now;this.random=random;this.reserved=reserved;this.transport='STOPPED';this.frs='FOCUS';this.phaseAt=0;this.homeAt=0;this.home=null;this.target=new Map();this.moves=new Map();this.schedule=new Map();this.protectedUntil=new Map();this.lastTime=null;this.lastPattern='';}
 rand(a,b){return a+this.random()*(b-a)}
 id(i,key){return `${i}:${key}`}
 eligible(i,key,t=this.now()){const track=this.tracks()[i];return !!(this.settings.enabled&&!this.reserved(key)&&this.eligibility.mix?.[i]?.[key]!==false&&track&&!track.mute&&!track.arm&&(key!=='osc'&&key!=='modo'||Number(track[key])>0)&&t>=(this.protectedUntil.get(this.id(i,key))||0))}
 releaseReserved(key,t=this.now()){for(let i=0;i<4;i++){const id=this.id(i,key);this.moves.delete(id);this.target.set(id,Number(this.tracks()[i]?.[key])||0);this.schedule.set(id,t+this.interval())}}
 manual(i,key,value,t=this.now()){const id=this.id(i,key);this.protectedUntil.set(id,t+this.rand(5000,8000));this.moves.delete(id);this.target.set(id,Number(value));this.schedule.set(id,t+this.interval());}
 interval(){const speed=this.frs==='SLEEP'?.5:this.frs==='RELAX'?.75:1;const rate={LOW:.65,MED:1,HIGH:1.35}[this.settings.rate]||1;return this.rand(16000,32000)/Math.max(.15,speed*rate)}
 nextPhaseDelay(){return this.frs==='SLEEP'?this.rand(105000,190000):this.frs==='RELAX'?this.rand(80000,155000):this.rand(60000,125000)}
 start(t){this.home=this.tracks().map(tr=>Object.fromEntries(keys.map(k=>[k,Number(tr[k])||0])));this.homeAt=t+this.rand(900000,1200000);this.phaseAt=0;this.moves.clear();this.schedule.clear();for(let i=0;i<4;i++)for(const k of keys)this.schedule.set(this.id(i,k),t+this.interval())}
 pattern(t){const tracks=this.tracks(),mode=this.settings.rate||'MED',scale={LOW:.58,MED:.90,HIGH:1.22}[mode]||.90;const roll=this.random(),idx=[0,1,2,3].sort(()=>this.random()-.5),levels=tracks.map(tr=>clamp(tr.level/100,0,1)),out=[...levels];const down=(i,deep=false)=>{const v=deep&&this.random()<.55?this.rand(.025,.14):Math.max(.025,levels[i]-this.rand(.18,.48));out[i]=clamp(levels[i]+(v-levels[i])*scale,.02,.98)};
 const up=(i,strong=false)=>{const v=this.rand(Math.min(.98,Math.max(strong?.72:.56,levels[i]+.10)),.98);out[i]=clamp(levels[i]+(v-levels[i])*scale,.02,.98)};
 const drift=(i,a=.25)=>{out[i]=clamp(levels[i]+this.rand(-a,a)*scale,.02,.98)};
 if(roll<.18){this.lastPattern='SPARSE';const n=this.random()<.58?1:2;idx.slice(0,n).forEach(i=>down(i,true));if(this.random()<.52)up(idx[n],this.random()<.35)}
 else if(roll<.34){this.lastPattern='INTENSE';const n=2+Math.floor(this.random()*3);idx.slice(0,n).forEach(i=>up(i,true));if(n<4&&this.random()<.55)down(idx[n])}
 else if(roll<.56){this.lastPattern='REDISTRIBUTION';const n=this.random()<.55?1:2,m=this.random()<.58?1:2;idx.slice(0,n).forEach(i=>down(i,this.random()<.35));idx.slice(n,n+m).forEach(i=>up(i,this.random()<.35))}
 else if(roll<.72){this.lastPattern='FEATURED';up(idx[0],true);down(idx[1],true);if(this.random()<.65)down(idx[2],true);if(this.random()<.35)drift(idx[3],.18)}
 else if(roll<.86){this.lastPattern='EBB';idx.forEach(i=>down(i,this.random()<.28))}
 else{this.lastPattern='FREE DRIFT';idx.forEach(i=>drift(i,.34))}
 const home=t>=this.homeAt;if(home)this.homeAt=t+this.rand(900000,1200000);
 for(let i=0;i<4;i++){
  this.target.set(this.id(i,'level'),home?clamp(this.home[i].level+this.rand(-7,7),2,98):out[i]*100);
  const pan=clamp(tracks[i].pan/100+this.rand(-.65,.65)*scale,-1,1);
  this.target.set(this.id(i,'pan'),home?clamp(this.home[i].pan+this.rand(-14,14),-100,100):clamp((this.random()<.14?this.rand(-.85,.85):pan)*100,-100,100));
  // RC180ad: existing bipolar track FILTER participates in normal mix evolution.
  const filter=clamp(Number(tracks[i].filter)||0,-100,100);
  this.target.set(this.id(i,'filter'),home?clamp(this.home[i].filter+this.rand(-12,12),-100,100):clamp(filter+this.rand(-38,38)*scale,-100,100));
  // New RC178 adaptation: independent restrained AUX drifting toward fresh targets.
  for(const key of ['osc','modo']){const value=Number(tracks[i][key])||0;if(value<=0){this.target.set(this.id(i,key),0);continue}const delta=this.rand(-.26,.26)*scale*100;this.target.set(this.id(i,key),clamp(home?this.home[i][key]+this.rand(-7,7):value+delta,1,100))}
 }
 this.phaseAt=t+this.nextPhaseDelay();}
 tick(t=this.now(),transport=this.transport,frs=this.frs){if(transport!==this.transport){this.transport=transport;this.lastTime=null}this.frs=String(frs).toUpperCase();if(!this.settings.enabled||transport!=='PLAYING'){this.lastTime=t;return}if(this.lastTime===null){this.start(t);this.lastTime=t;return}if(!this.phaseAt||t>=this.phaseAt)this.pattern(t);
 for(let i=0;i<4;i++)for(const key of keys){const id=this.id(i,key),tr=this.tracks()[i];if(!tr)continue;if(!this.eligible(i,key,t)){this.moves.delete(id);continue}const move=this.moves.get(id);if(move){const p=clamp((t-move.t)/move.duration,0,1),ease=p*p*(3-2*p);this.write(i,key,move.start+(move.end-move.start)*ease);if(p>=1)this.moves.delete(id);continue}if(t<(this.schedule.get(id)||0))continue;const current=Number(tr[key]),target=this.target.get(id)??current;if(Math.abs(target-current)>=.25)this.moves.set(id,{start:current,end:target,t,duration:this.rand(18000,43000)});this.schedule.set(id,t+this.interval())}this.lastTime=t}
 gameEvent(color){const index={red:0,green:1,blue:2,yellow:3}[String(color).toLowerCase()];if(index===undefined)return false;const t=this.now();for(const k of ['level','pan'])if(this.eligible(index,k,t)){this.target.set(this.id(index,k),k==='level'?clamp(this.tracks()[index].level+this.rand(-18,18),2,98):clamp(this.tracks()[index].pan+this.rand(-40,40),-100,100));this.schedule.set(this.id(index,k),t)}return true}
}
// RC180bn: disposable owner uses the SAME AutoMixEngine, with no live callbacks.
function createDisposableAutoMixOwner({tracks,settings,eligibility,reservations={},now,random}={}){
 if(!Array.isArray(tracks)||tracks.length!==4)throw new TypeError('Four track snapshots required');
 const copy=x=>JSON.parse(JSON.stringify(x));
 const ownedTracks=tracks.map(tr=>Object.assign({},copy(tr)));
 const ownedSettings=copy(settings||{}),ownedEligibility=copy(eligibility||makeEligibility());
 const ownedReservations=copy(reservations);
 const engine=new AutoMixEngine({settings:ownedSettings,eligibility:ownedEligibility,
  tracks:()=>ownedTracks,
  write:(i,key,value)=>{if(!ownedTracks[i]||!keys.includes(key))return;ownedTracks[i][key]=value},
  reserved:key=>!!ownedReservations[key],
  ...(now?{now}:{}),...(random?{random}:{})});
 return {engine,tracks:ownedTracks,settings:ownedSettings,eligibility:ownedEligibility,reservations:ownedReservations};
}
root.SoundFactoryAutoMix={AutoMixEngine,createDisposableAutoMixOwner,makeEligibility,keys,fx};
})(typeof window==='undefined'?globalThis:window);
