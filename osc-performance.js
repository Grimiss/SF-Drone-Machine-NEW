(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.OscPerformance=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
 const LANE_ORDER=['scope','filter','pitch'];
 const clone=value=>value==null?null:JSON.parse(JSON.stringify(value));
 const makeLane=()=>({recording:false,saved:null,draft:null,undo:null,canUndo:false});
 const createLanes=()=>Object.fromEntries(LANE_ORDER.map(name=>[name,makeLane()]));
 const normalizePhase=value=>{const n=Number(value)||0;return ((n%1)+1)%1};
 const validLane=(lanes,name)=>{if(!lanes||!LANE_ORDER.includes(name)||!lanes[name])throw new Error(`Unknown performance lane: ${name}`);return lanes[name]};
 function begin(lanes,name){const lane=validLane(lanes,name);if(lane.recording)return false;lane.recording=true;lane.draft={events:[]};return true}
 function append(lanes,name,event,phase){const lane=validLane(lanes,name);if(!lane.recording||!lane.draft)return false;lane.draft.events.push({...clone(event),phase:normalizePhase(phase)});return true}
 function finish(lanes,name){const lane=validLane(lanes,name);if(!lane.recording)return false;const draft=lane.draft;lane.recording=false;lane.draft=null;if(!draft?.events?.length)return false;lane.undo=clone(lane.saved);lane.canUndo=true;lane.saved=clone(draft);return true}
 function clear(lanes,name){const lane=validLane(lanes,name),wasRecording=lane.recording,hadSaved=!!lane.saved;lane.recording=false;lane.draft=null;if(!hadSaved)return wasRecording;lane.undo=clone(lane.saved);lane.canUndo=true;lane.saved=null;return true}
 function undo(lanes,name){const lane=validLane(lanes,name);if(lane.recording||!lane.canUndo)return false;lane.saved=clone(lane.undo);lane.undo=null;lane.canUndo=false;return true}
 function phaseCrossed(previous,current,eventPhase){const p=normalizePhase(previous),c=normalizePhase(current),e=normalizePhase(eventPhase);if(p===c)return false;return p<c?(e>p&&e<=c):(e>p||e<=c)}
 function crossedEvents(lanes,previous,current,transform){const result=[];for(const name of LANE_ORDER){const lane=validLane(lanes,name);if(lane.recording)continue;const events=lane.saved?.events||[];for(let index=0;index<events.length;index++){const event=transform?transform(name,events[index],lane.saved):events[index];if(event&&phaseCrossed(previous,current,event.phase))result.push({lane:name,event,index})}}return result}
 return {LANE_ORDER,createLanes,normalizePhase,begin,append,finish,clear,undo,phaseCrossed,crossedEvents,clone};
});
