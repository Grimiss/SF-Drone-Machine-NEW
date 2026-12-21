(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  if(root)root.SoundFactoryPreferences=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  const STORAGE_KEY='sound-factory-user-preferences';
  const VERSION=2;
  const clone=v=>v==null?v:JSON.parse(JSON.stringify(v));
  const pick=(obj,key,fallback)=>obj&&Object.prototype.hasOwnProperty.call(obj,key)?obj[key]:fallback;

  function snapshot(state){
    const s=state||{};
    const tos=s.tos||{},master=s.master||{},character=s.character||{},effects=s.effects||{};
    return {
      version:VERSION,
      settings:{
        mode:s.mode,
        loopLength:s.loopLength,
        tapeType:s.tapeType,
        tapeTypeEnabled:s.tapeTypeEnabled,
        frs:s.frs,
        speedOverride:s.speedOverride,
        scrubSens:s.scrubSens,
        condition:s.condition,
        conditionEnabled:s.conditionEnabled,
        master:{tone:master.tone,volume:master.volume,mute:master.mute},
        character:{enabled:character.enabled,age:character.age,hiss:character.hiss,wf:character.wf,gain:character.gain,noiseGate:character.noiseGate!==false},
        machineCharacter:{...clone(s.machineCharacter||{micSim:0,micSimOn:false,speakerSim:0,speakerSimOn:false}),age:character.age??25},
        effects:{enabled:effects.enabled,intensity:effects.intensity,speed:effects.speed,items:clone(effects.items||[]),knobs:clone(effects.knobs||[0,0,0,0,0]),widthSpread:effects.widthSpread??0,on:clone(effects.on||[])},
        autoEligibility:clone(s.autoEligibility||null),
        tos:{
          ramp:tos.ramp,pass:tos.pass,metronome:tos.metronome,vol:tos.vol,bpm:tos.bpm,
          countIn:tos.countIn,countBars:tos.countBars,countMeter:tos.countMeter,
          eraseHead:tos.eraseHead,eraseHeadPosition:tos.eraseHeadPosition,
          spliceOn:tos.spliceOn,spliceAngle:tos.spliceAngle,qualityAmount:tos.qualityAmount,mix:tos.mix,
          scrubMix:tos.scrubMix
        },
        tracks:(s.tracks||[]).map(t=>({
          input:t.input,playMode:t.playMode,xfade:t.xfade,
          filter:t.filter??0,eq:t.eq??0
        }))
      }
    };
  }

  function applySettings(factoryDefaults,settings){
    const out=clone(factoryDefaults||{}),p=settings||{};
    const scalar=['mode','loopLength','tapeType','tapeTypeEnabled','frs','speedOverride','scrubSens','condition','conditionEnabled'];
    scalar.forEach(k=>{if(Object.prototype.hasOwnProperty.call(p,k))out[k]=clone(p[k])});
    ['master','character','effects','tos','autoEligibility'].forEach(k=>{if(p[k]&&typeof p[k]==='object')out[k]={...(out[k]||{}),...clone(p[k])}});
    if(Array.isArray(p.tracks)&&Array.isArray(out.tracks)){
      out.tracks=out.tracks.map((t,i)=>p.tracks[i]&&typeof p.tracks[i]==='object'?{...t,...clone(p.tracks[i])}:t);
    }
    const incoming=p.machineCharacter;
    out.machineCharacter=incoming&&typeof incoming==='object'?{age:Number(incoming.age??out.character?.age??25),ageOn:incoming.ageOn!==false,micSim:Math.max(0,Math.min(100,Number(incoming.micSim)||0)),micSimOn:incoming.micSimOn===true,speakerSim:Math.max(0,Math.min(100,Number(incoming.speakerSim)||0)),speakerSimOn:incoming.speakerSimOn===true}:{age:Number(out.character?.age??25),ageOn:true,micSim:0,micSimOn:false,speakerSim:0,speakerSimOn:false};
    out.character.age=out.machineCharacter.age;
    out.tracks?.forEach(t=>{delete t.mic;delete t.micOn;delete t.speaker;delete t.speakerOn});
    return out;
  }

  function load(storage){
    try{
      const raw=storage&&storage.getItem(STORAGE_KEY);
      if(!raw)return null;
      const parsed=JSON.parse(raw);
      if(!parsed||typeof parsed!=='object'||!parsed.settings||typeof parsed.settings!=='object')return null;
      return parsed;
    }catch{return null}
  }

  function save(state,storage){
    const prefs=snapshot(state);
    if(!storage||typeof storage.setItem!=='function')throw new Error('Persistent preference storage unavailable.');
    storage.setItem(STORAGE_KEY,JSON.stringify(prefs));
    return prefs;
  }

  function initialiseState(factoryDefaults,storage,sessionState){
    // Explicit/restored session always wins over user preferences.
    if(sessionState)return clone(sessionState);
    const prefs=load(storage);
    return prefs?applySettings(factoryDefaults,prefs.settings):clone(factoryDefaults);
  }

  return {STORAGE_KEY,VERSION,snapshot,applySettings,load,save,initialiseState};
});
