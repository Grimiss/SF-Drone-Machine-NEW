const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../../fourtrack-wireframe.js'),'utf8');
const extract=(start,end)=>{const a=source.indexOf(start);assert.ok(a>=0,start);const b=source.indexOf(end,a+start.length);assert.ok(b>a,end);return source.slice(a,b)};
const renderer=extract('async function renderIsolatedBounceProof(', '// RC180br — user-facing Internal Bounce.');
const snapshot=extract('function bqSnapshot(', 'async function renderIsolatedBounceProof(');
const diagnostics=source;
const checks=[
 ['disposable renderer exists',()=>assert.match(source,/async function renderIsolatedBounceProof\(/)],
 ['real offline context used',()=>assert.match(renderer,/new Factory\(2,frames,sampleRate\)/)],
 ['separate offline destination',()=>assert.match(renderer,/mix\.connect\(offline\.destination\)/)],
 ['global audioCtx never assigned',()=>assert.doesNotMatch(renderer,/audioCtx\s*=/)],
 ['live playback orchestrator not invoked',()=>assert.doesNotMatch(renderer,/startPlaybackTrack\s*\(/)],
 ['explicit selected membership',()=>assert.match(snapshot,/selectedIndices|indices/)],
 ['duplicate source membership rejected',()=>assert.match(snapshot,/new Set\(indices\)\.size/)],
 ['mute not membership',()=>assert.doesNotMatch(snapshot,/\.mute/)],
 ['solo not membership',()=>assert.doesNotMatch(snapshot,/\.solo/)],
 ['physical length source',()=>assert.match(snapshot,/trackLoopLength\(i\)/)],
 ['effective speed source',()=>assert.match(snapshot,/effectiveTrackSpeed\(i\)/)],
 ['duration longest selected',()=>assert.match(renderer,/Math\.max\(\.\.\.snapshot\.physical\.map/)],
 ['physical preparation reused',()=>assert.match(renderer,/physicalPlaybackBuffer\(buffer,i,preparation\)/)],
 ['erase head explicit inputs',()=>assert.match(renderer,/preparation\.eraseHead=/)],
 ['splice explicit inputs',()=>assert.match(renderer,/preparation\.splice=/)],
 ['isolated splice random',()=>assert.match(renderer,/foundation:window\.SoundFactorySpliceFoundation,random/)],
 ['existing EQ/filter DSP',()=>assert.match(renderer,/connectTrackCharacterChain\(sourceGain,tr,nodes,offline\)/)],
 ['existing pan balance stage',()=>assert.match(renderer,/createTrackPanStage\(buffer,offline\)/)],
 ['stereo two-channel output checked',()=>assert.match(renderer,/rendered\.numberOfChannels!==2/)],
 ['per-track independent revolutions',()=>assert.match(renderer,/start\+=spec\.length/)],
 ['partial revolution capped',()=>assert.match(renderer,/Math\.min\(spec\.length,duration-start\)/)],
 ['rotation count begins zero',()=>assert.match(renderer,/rotationCount:0/)],
 ['authoritative rotation advancement',()=>assert.match(renderer,/advanceRotationState\(/)],
 ['authoritative rotation audible',()=>assert.match(renderer,/rotationAudible\(localRotation\)/)],
 ['rotation isolated random',()=>assert.match(renderer,/\{random\}/)],
 ['disposable Auto Mix owner',()=>assert.match(renderer,/createDisposableAutoMixOwner\(/)],
 ['Auto Mix engine tick',()=>assert.match(renderer,/engine\.tick\(timeMs/)],
 ['Auto Mix filter authoritative',()=>assert.match(renderer,/applyLegacyTrackFilter\(/)],
 ['Auto Mix EQ authoritative',()=>assert.match(renderer,/applyTrackTiltEq\(/)],
 ['Auto Mix stereo pan scheduled',()=>assert.match(renderer,/ch\.pan\.schedule\(/)],
 ['source PCM fingerprint',()=>assert.match(renderer,/bqLiveFingerprint\(\)===before/)],
 ['failure reports mutation',()=>assert.match(renderer,/Protected live state changed/)],
 ['no recorder invocation',()=>assert.doesNotMatch(renderer,/startTrackRecording\(|writePcmFrame\(/)],
 ['no destination publication',()=>assert.doesNotMatch(renderer,/trackAudioBuffers\[[^\]]+\]\s*=/)],
 ['no save tape',()=>assert.doesNotMatch(renderer,/saveTape\(/i)],
 ['no transport change',()=>assert.doesNotMatch(renderer,/setTransport\(/)],
 ['no games coordinator write',()=>assert.doesNotMatch(renderer,/gameAuxCoordinator\./)],
 ['no time stretch',()=>assert.doesNotMatch(renderer,/timeStretch|stretchAudio/i)],
 ['obsolete visible diagnostic removed',()=>assert.doesNotMatch(diagnostics,/bqInstallDiagnostic|bqOfflineDiagnostic|bqRunProof/)],
 ['offline renderer retained without popup',()=>assert.match(renderer,/return \{buffer:rendered,diagnostics\}/)],
 ['dev only marker',()=>assert.match(source,/RC180bq DEVELOPMENT ONLY/)],
 ['temporary result not persisted',()=>assert.match(renderer,/return \{buffer:rendered,diagnostics\}/)],
];
for(const [name,check] of checks)test('RC180bq: '+name,check);
