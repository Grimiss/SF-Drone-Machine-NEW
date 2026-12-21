'use strict';

// RC180bq Stage 2A: isolated, non-production physical PCM destination primitive.
// Inputs are already-generated physical PCM frames. No audio-clock or DSP logic.
function createBoundedSequentialCapture({ channels, frameCapacity, pcm } = {}) {
  if (!Number.isInteger(channels) || (channels !== 1 && channels !== 2)) throw new RangeError('channels must be 1 or 2');
  if (!Number.isSafeInteger(frameCapacity) || frameCapacity <= 0) throw new RangeError('frameCapacity must be a positive safe integer');
  const arrays = pcm === undefined
    ? Array.from({ length: channels }, () => new Float32Array(frameCapacity))
    : pcm;
  if (!Array.isArray(arrays) || arrays.length !== channels || arrays.some(a => !(a instanceof Float32Array) || a.length !== frameCapacity)) {
    throw new TypeError('PCM must contain one Float32Array of frameCapacity per channel');
  }
  let acceptedFrameCount = 0;
  let disposed = false;
  return {
    get channels() { return channels; },
    get frameCapacity() { return frameCapacity; },
    get acceptedFrameCount() { return acceptedFrameCount; },
    get capacityComplete() { return acceptedFrameCount === frameCapacity; },
    get disposed() { return disposed; },
    get pcm() { return disposed ? null : arrays; },
    appendPhysicalFrames(block) {
      if (disposed) throw new Error('capture has been disposed');
      if (!Array.isArray(block) || block.length !== channels || block.some(a => !(a instanceof Float32Array))) {
        throw new TypeError('block must contain a Float32Array per channel');
      }
      const requested = block[0].length;
      if (block.some(a => a.length !== requested)) throw new RangeError('channel block lengths must match');
      const accepted = Math.min(requested, frameCapacity - acceptedFrameCount);
      for (let c = 0; c < channels; c++) arrays[c].set(block[c].subarray(0, accepted), acceptedFrameCount);
      acceptedFrameCount += accepted;
      return { requested, accepted, rejected: requested - accepted, acceptedFrameCount, capacityComplete: acceptedFrameCount === frameCapacity };
    },
    dispose() {
      if (disposed) return;
      for (let c = 0; c < arrays.length; c++) arrays[c] = null;
      disposed = true;
    }
  };
}

// Shared implementation for Node unit tests and direct browser script loading.
const SoundFactorySequentialCapture = { createBoundedSequentialCapture };
if (typeof module !== 'undefined' && module.exports) module.exports = SoundFactorySequentialCapture;
if (typeof window !== 'undefined') window.SoundFactorySequentialCapture = SoundFactorySequentialCapture;
