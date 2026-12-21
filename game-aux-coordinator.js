/* RC180g: temporary Tape Arcade AUX ownership; no persistent fields or audio nodes. */
(function(root){'use strict';
const BANK={block:'osc',alien:'modo'};
const smooth=x=>x*x*(3-2*x);
class GameAuxCoordinator{
 constructor({tracks,write,now=()=>performance.now(),onOwnership=()=>{}}){this.tracks=tracks;this.write=write;this.now=now;this.onOwnership=onOwnership;this.banks=new Map();this.active=null;this.nextId=0;}
 reserved(key){return this.banks.has(key)}
 original(i,key){return this.banks.get(key)?.baseline[i]}
 snapshot(source){if(!this.banks.size)return source;const copy={...source,tracks:source.tracks.map((tr,i)=>{const out={...tr};for(const [key,bank] of this.banks)out[key]=bank.baseline[i];return out})};return copy}
 acquire(game){const key=BANK[game];if(!key){this.exit();return}if(this.active?.game===game)return;
  this.exit();let bank=this.banks.get(key);
  if(bank){ // Cancel restoration without ever recapturing temporary values.
   bank.phase='hold';bank.move=null;bank.opened=false;bank.paused=false;
  }else{bank={key,baseline:this.tracks().map(t=>Number(t[key])||0),phase:'hold',move:null,opened:false,id:++this.nextId};this.banks.set(key,bank);this.onOwnership(key,true)}
  this.active={game,key,id:bank.id};
 }
 hit(game){if(!this.active||this.active.game!==game)return false;const b=this.banks.get(this.active.key);if(!b||b.opened)return false;b.opened=true;
  const from=this.tracks().map(t=>Number(t[b.key])||0);b.move={from,to:from.map(v=>Math.max(v,50)),elapsed:0,duration:2000};b.phase='opening';return true;
 }
 pause(paused){if(!this.active)return;const b=this.banks.get(this.active.key);if(b)b.paused=!!paused}
 exit(){if(!this.active)return;const b=this.banks.get(this.active.key);this.active=null;if(!b)return;b.paused=false;
  const from=this.tracks().map(t=>Number(t[b.key])||0);b.move={from,to:[...b.baseline],elapsed:0,duration:3000};b.phase='restoring';
 }
 restart(game){this.exit();this.acquire(game)}
 tick(dt){if(!Number.isFinite(dt)||dt<=0)return;for(const [key,b] of [...this.banks]){if(!b.move||b.paused)continue;const m=b.move;m.elapsed=Math.min(m.duration,m.elapsed+dt);const p=smooth(m.elapsed/m.duration);
   for(let i=0;i<4;i++)this.write(i,key,m.from[i]+(m.to[i]-m.from[i])*p);
   if(m.elapsed>=m.duration){b.move=null;if(b.phase==='restoring'&&!this.active?.key){this.banks.delete(key);this.onOwnership(key,false)}else if(b.phase==='restoring'&&this.active.key!==key){this.banks.delete(key);this.onOwnership(key,false)}else b.phase='hold';}
  }}
}
root.SoundFactoryGameAux={GameAuxCoordinator};
})(typeof window==='undefined'?globalThis:window);
