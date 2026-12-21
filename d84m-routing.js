(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;root.D84MRouting=api})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 const TARGETS=Object.freeze({'CH1':[0],'CH2':[1],'CH3':[2],'CH4':[3],'CH1&2':[0,1],'CH3&4':[2,3]});
 function channels(target){const value=TARGETS[target];if(!value)throw new RangeError(`Unknown D84M assignment: ${target}`);return [...value]}
 function assign(trackState,target,content,name='WORKING LOOP'){const selected=channels(target);for(const index of selected)trackState[index]={...trackState[index],content,name};return selected}
 function contribution(trackState,indices){return indices.filter(index=>trackState[index]?.content!=null).map(index=>({index,content:trackState[index].content}))}
 return {TARGETS,channels,assign,contribution};
});
