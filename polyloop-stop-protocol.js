'use strict';
// RC180bq Stage 3A-1: deterministic protocol model only. No production wiring.
// A processor's ACK is valid only after all its final PCM has been posted on its ordered port.
function createStopProtocol(recordingIds) {
  if (!Array.isArray(recordingIds) || !recordingIds.length || recordingIds.some(x => typeof x !== 'string' || !x) || new Set(recordingIds).size !== recordingIds.length) throw new TypeError('unique nonempty recording ids required');
  const owners = new Map(recordingIds.map(id => [id, {state:'CAPTURING', blocks:[], cutoff:null, acknowledgements:0}]));
  let complete = false;
  const owner = id => owners.get(id);
  return {
    get complete() { return complete; },
    status(id) { const x=owner(id); return x ? {state:x.state,cutoff:x.cutoff,blockCount:x.blocks.length,acknowledgements:x.acknowledgements} : null; },
    receivePCM(id, quantum, frames) {
      const x=owner(id);
      if (!x || x.state==='DRAIN_COMPLETE' || !Number.isSafeInteger(quantum) || quantum<0 || !Number.isSafeInteger(frames) || frames<1) return false;
      if (x.blocks.length && quantum <= x.blocks[x.blocks.length-1].quantum) return false;
      x.blocks.push({quantum,frames});
      return true;
    },
    requestStop(id) {
      const x=owner(id); if (!x) return false;
      if (x.state!=='CAPTURING') return false;
      x.state='STOP_REQUESTED'; return true;
    },
    // Only a processor-issued acknowledgement, ordered after its final PCM, completes the drain.
    acknowledge(id, cutoffQuantum) {
      const x=owner(id);
      if (!x || x.state!=='STOP_REQUESTED' || !Number.isSafeInteger(cutoffQuantum) || cutoffQuantum<0) return false;
      if (x.blocks.length && x.blocks[x.blocks.length-1].quantum > cutoffQuantum) return false;
      x.cutoff=cutoffQuantum;
      x.state='DRAIN_COMPLETE';x.acknowledgements=1;
      complete=[...owners.values()].every(y=>y.state==='DRAIN_COMPLETE');
      return true;
    },
    // A failed recorder is not a successful drain.
    fail(id) { const x=owner(id); if (!x || x.state==='DRAIN_COMPLETE') return false; x.state='FAILED'; return true; }
  };
}
module.exports={createStopProtocol};
