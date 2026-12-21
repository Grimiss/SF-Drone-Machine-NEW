'use strict';
// Stage 3B: freeze a fully acknowledged temporary capture exactly once.
// Never publishes, changes loop length, or creates an audio buffer.
function freezeAcknowledgedCapture(owner, { acknowledged = false, token = null } = {}) {
  if (!owner || owner.kind !== 'new-polyloop' || !owner.sequential) throw new Error('new Polyloop capture required');
  if (!acknowledged || !token || owner.recordToken !== token) throw new Error('matching STOP ACK required');
  if (owner.captureFailed) throw new Error('failed capture cannot freeze');
  if (owner.finalised) return owner.finalAcceptedFrameCount;
  const count = owner.sequential.acceptedFrameCount;
  if (!Number.isSafeInteger(count) || count < 0 || count > owner.maximumCaptureFrames) throw new Error('invalid capture frame count');
  owner.finalAcceptedFrameCount = count;
  owner.finalised = true;
  return count;
}
const SoundFactoryPolyloopFreeze = { freezeAcknowledgedCapture };
if (typeof module !== 'undefined' && module.exports) module.exports = SoundFactoryPolyloopFreeze;
if (typeof window !== 'undefined') window.SoundFactoryPolyloopFreeze = SoundFactoryPolyloopFreeze;
