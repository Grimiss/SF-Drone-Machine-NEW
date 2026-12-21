(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 root.FactoryWorkingLoop=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';

 const MAX_DURATION_SECONDS=60;
 const COMMIT_SCOPES=Object.freeze(['SOURCE','MODULE','FULL']);

 function finite(value,fallback=0){return Number.isFinite(Number(value))?Number(value):fallback}
 function sourceId(source){
  if(source.id)return String(source.id);
  return ['source',source.name||'untitled',finite(source.duration),finite(source.sampleRate),finite(source.channels,1)].join(':');
 }
 function describeSource(source={}){
  const duration=Math.max(0,finite(source.duration));
  return Object.freeze({
   id:sourceId(source),name:String(source.name||'UNTITLED SOURCE'),duration,
   sampleRate:Math.max(0,finite(source.sampleRate)),channels:Math.max(1,Math.floor(finite(source.channels,1))),
   origin:String(source.origin||'unknown')
  });
 }
 function create(){return {originalSource:null,originalContent:null,current:null,previous:null,revision:0}}
 function registerOriginal(model,source,{replace=false}={}){
  if(!model||typeof model!=='object')throw new TypeError('Working Loop model is required');
  if(model.originalSource&&!replace)return model.originalSource;
  model.originalSource=describeSource(source);model.originalContent=source.content??null;return model.originalSource;
 }
 function provenance(source,selection={}){
  const src=describeSource(source),start=Math.max(0,Math.min(src.duration,finite(selection.start))),available=Math.max(0,src.duration-start);
  const duration=Math.max(0,Math.min(MAX_DURATION_SECONDS,available,finite(selection.duration,available)));
  return Object.freeze({sourceId:src.id,sourceName:src.name,sourceDuration:src.duration,selectionStart:start,selectionDuration:duration});
 }
 function candidate(source,selection={},content=null,scope='SOURCE'){
  scope=String(scope).toUpperCase();if(!COMMIT_SCOPES.includes(scope))throw new RangeError(`Unknown commit scope: ${scope}`);
  const origin=describeSource(source),trace=provenance(origin,selection);
  if(trace.selectionDuration<=0)throw new RangeError('Working Loop selection must have a positive duration');
  return Object.freeze({content,duration:trace.selectionDuration,scope,provenance:trace});
 }
 function installCommitted(model,next){
  if(!model||typeof model!=='object')throw new TypeError('Working Loop model is required');
  if(!next||next.duration<=0||next.duration>MAX_DURATION_SECONDS)throw new RangeError('Working Loop must be between 0 and 60 seconds');
  model.previous=model.current;model.current=next;model.revision=(model.revision||0)+1;return model.current;
 }
 async function commit(model,{scope='MODULE',source,selection={},render}={}){
  scope=String(scope).toUpperCase();if(!COMMIT_SCOPES.includes(scope))throw new RangeError(`Unknown commit scope: ${scope}`);
  if(typeof render!=='function')throw new TypeError('A commit render adapter is required');
  const trace=provenance(source,selection);if(trace.selectionDuration<=0)throw new RangeError('Working Loop selection must have a positive duration');
  const content=await render(scope,{...trace});
  if(content==null)throw new Error('Commit renderer returned no content');
  const next=candidate(source,selection,content,scope),renderedDuration=Number(content.duration);
  return installCommitted(model,Number.isFinite(renderedDuration)&&renderedDuration>0&&renderedDuration<=MAX_DURATION_SECONDS?Object.freeze({...next,duration:renderedDuration}):next);
 }
 function snapshot(model){
  const strip=x=>x?{duration:x.duration,scope:x.scope,provenance:{...x.provenance}}:null;
  return {originalSource:model.originalSource?{...model.originalSource}:null,current:strip(model.current),previous:strip(model.previous),revision:model.revision||0};
 }
 return {MAX_DURATION_SECONDS,COMMIT_SCOPES,create,describeSource,registerOriginal,provenance,candidate,installCommitted,commit,snapshot};
});
