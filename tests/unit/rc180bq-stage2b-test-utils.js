const assert=require('node:assert/strict');
const additions=[
  ['  // RC180bq Stage 2B: one physical sample-generation path, two placement policies.\n  // rec.pcm remains the compatibility publication ring; this temporary capture\n  // is never published, played, saved or used to assign a physical loop length.\n  const sequential=rec.captureOwnership?.kind===\'new-polyloop\'?rec.captureOwnership.sequential:null;\n  const generated=sequential?Array.from({length:rec.channels},()=>new Float32Array(physicalCount)):null;\n',''],
  ['      if(generated)generated[c][n]=v; // Same physical frame, before circular placement/SOS.\n',''],
  ['  if(sequential)sequential.appendPhysicalFrames(generated);\n',''],
  ["if(state.tos.pass==='ONE PASS'&&!sequential&&!recordingStopRequested", "if(state.tos.pass==='ONE PASS'&&!recordingStopRequested"]
];
function stripStage2BWriter(src){
  // Stage 4: remove only the new capacity guard before checking the historical writer.
  src=src.replace(/  const requestedPhysicalCount=[\s\S]*?  \}\n  \/\/ RC180bq Stage 2B:/, "  const physicalCount=Math.max(1,Math.round(inLen*rate)),loopSamples=rec.loopSamples,beforeWrap=Math.floor(rec.writeSample/loopSamples);\n  // RC180bq Stage 2B:");
  src=src.replace(/  if\(sequential\)\{\n    const result=sequential\.appendPhysicalFrames\(generated\);[\s\S]*?\n  \}/,"  if(sequential)sequential.appendPhysicalFrames(generated);");for(const [a,b] of additions){assert.equal(src.split(a).length,2,'Stage2B authorized branch missing or repeated');src=src.replace(a,b)}return src}
module.exports={stripStage2BWriter};
