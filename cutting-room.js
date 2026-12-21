(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;root.CuttingRoom=api})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';let nextId=1;
 const clone=value=>JSON.parse(JSON.stringify(value));
 function create(duration=0){return {segments:duration>0?[segment(0,duration)]:[],selected:null,undo:[]}}
 function segment(start,duration){return {id:`cut-${nextId++}`,start,duration,reverse:false,flange:false,phase:false,fadeIn:0,fadeOut:0,crossfade:.02,stretch:1,preservePitch:true}}
 function checkpoint(model){model.undo.push(clone({segments:model.segments,selected:model.selected}));if(model.undo.length>32)model.undo.shift()}
 function split(model,time){const index=model.segments.findIndex(s=>time>s.start&&time<s.start+s.duration);if(index<0)return false;checkpoint(model);const current=model.segments[index],left={...current,id:`cut-${nextId++}`,duration:time-current.start,fadeOut:Math.min(current.crossfade,time-current.start)},right={...current,id:`cut-${nextId++}`,start:time,duration:current.start+current.duration-time,fadeIn:Math.min(current.crossfade,current.start+current.duration-time)};model.segments.splice(index,1,left,right);model.selected=right.id;return true}
 function select(model,id){if(model.segments.some(s=>s.id===id)){model.selected=id;return true}return false}
 function edit(model,patch){const index=model.segments.findIndex(s=>s.id===model.selected);if(index<0)return false;checkpoint(model);model.segments[index]={...model.segments[index],...patch};return true}
 function remove(model){const index=model.segments.findIndex(s=>s.id===model.selected);if(index<0)return false;checkpoint(model);model.segments.splice(index,1);model.selected=model.segments[index]?.id||model.segments[index-1]?.id||null;return true}
 function move(model,from,to){if(from<0||from>=model.segments.length||to<0||to>=model.segments.length||from===to)return false;checkpoint(model);const [item]=model.segments.splice(from,1);model.segments.splice(to,0,item);return true}
 function scramble(model,random=Math.random){if(model.segments.length<2)return false;checkpoint(model);for(let i=model.segments.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[model.segments[i],model.segments[j]]=[model.segments[j],model.segments[i]]}return true}
 function undo(model){const prior=model.undo.pop();if(!prior)return false;model.segments=prior.segments;model.selected=prior.selected;return true}
 function glue(model){if(!model.segments.length)return null;checkpoint(model);const total=model.segments.reduce((n,s)=>n+s.duration/Math.max(.25,s.stretch),0),glued=segment(0,total);model.segments=[glued];model.selected=glued.id;return glued}
 return {create,split,select,edit,remove,move,scramble,undo,glue};
});
