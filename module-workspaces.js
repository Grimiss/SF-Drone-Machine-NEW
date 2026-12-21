(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;root.ModuleWorkspaces=api})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 function create(names,active){const modules={};for(const name of names)modules[name]={dirty:false,suspended:name!==active};return {active,modules}}
 function markDirty(model,name){if(model.modules[name])model.modules[name].dirty=true}
 function markCommitted(model,name){if(model.modules[name])model.modules[name].dirty=false}
 function switchIntent(model,to){if(!model.modules[to])throw new RangeError(`Unknown module: ${to}`);if(to===model.active)return {kind:'noop',from:model.active,to};return {kind:model.modules[model.active].dirty?'decision':'switch',from:model.active,to}}
 async function resolve(model,intent,choice,{commit}={}){
  if(intent.kind==='noop')return false;if(intent.from!==model.active)throw new Error('Stale module switch intent');
  if(intent.kind==='decision'){
   if(choice==='cancel')return false;
   if(choice==='commit'){if(typeof commit!=='function')throw new TypeError('Commit callback required');await commit(intent.from);markCommitted(model,intent.from)}
   else if(choice!=='leave')throw new RangeError(`Unknown switch choice: ${choice}`);
  }
  model.modules[intent.from].suspended=true;model.modules[intent.to].suspended=false;model.active=intent.to;return true;
 }
 return {create,markDirty,markCommitted,switchIntent,resolve};
});
