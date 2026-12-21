const test=require('node:test');
const assert=require('node:assert/strict');
const M=require('../../tape-mechanism.js');

test('5s loop places reels closest together and 120s farthest apart',()=>{
  const a=M.geometry(5),b=M.geometry(120);
  assert.ok(a.leftX>b.leftX);
  assert.ok(a.rightX<b.rightX);
});

test('10s default geometry is between 5s and longer loop geometry',()=>{
  const a=M.geometry(5),b=M.geometry(10),c=M.geometry(60);
  assert.ok(b.leftX<a.leftX && b.leftX>c.leftX);
  assert.ok(b.rightX>a.rightX && b.rightX<c.rightX);
});

test('splice phase wraps continuously for signed positions',()=>{
  assert.equal(M.phase(0,10),0);
  assert.ok(Math.abs(M.phase(12.5,10)-.25)<1e-9);
  assert.ok(Math.abs(M.phase(-2.5,10)-.75)<1e-9);
});

test('reel angle reverses sign when physical travel reverses',()=>{
  assert.ok(M.reelAngle(1)<0);
  assert.ok(M.reelAngle(-1)>0);
});

test('tape texture offset follows signed physical travel',()=>{
  assert.ok(M.tapeOffset(1)<0);
  assert.ok(M.tapeOffset(-1)>0);
});

test('anchored splice path distance puts phase zero at playhead anchor',()=>{
  assert.equal(M.anchoredPathDistance(0,100,37),37);
  assert.equal(M.anchoredPathDistance(.25,100,37),62);
});

test('anchored splice path distance wraps without a phase jump',()=>{
  assert.equal(M.anchoredPathDistance(.75,100,37),12);
  assert.ok(Math.abs(M.anchoredPathDistance(.999,100,37)-36.9)<1e-9);
  assert.equal(M.anchoredPathDistance(1,100,37),37);
});

test('corrected path uses reel half-wrap arcs and a clear lower transport run',()=>{
  const d=M.pathD(130,290);
  assert.match(d,/A31 31 0 0 0 290 47/);
  assert.match(d,/A31 31 0 0 0 130 109/);
  assert.match(d,/L176 145 L194 145 L212 145/);
});

test('corrected path remains parametric as reel spacing changes',()=>{
  const shortD=M.pathD(M.geometry(5).leftX,M.geometry(5).rightX);
  const longD=M.pathD(M.geometry(120).leftX,M.geometry(120).rightX);
  assert.notEqual(shortD,longD);
  assert.match(shortD,/Q226 141 235 143 Q246 147 257 145/);
  assert.match(longD,/Q226 141 235 143 Q246 147 257 145/);
});

test('transport components align to unchanged RC173c path contacts',()=>{
  const g=M.geometry(10),h=M.componentGeometry(g.leftX,g.rightX);
  assert.equal(h.recordContactX,166);
  assert.equal(h.recordTapeY,145);
  assert.equal(h.pinchContactX,228);
  assert.equal(h.pinchTapeY,145);
  assert.equal(h.capstanContactX,257);
  assert.equal(h.capstanTapeY,145);
});

test('record/capstan contacts follow path-derived reel-spacing transitions',()=>{
  const short=M.geometry(5),long=M.geometry(120);
  const a=M.componentGeometry(short.leftX,short.rightX);
  const b=M.componentGeometry(long.leftX,long.rightX);
  assert.equal(a.recordContactX,166);
  assert.ok(b.recordContactX<a.recordContactX);
  assert.equal(a.capstanContactX,257);
  assert.ok(b.capstanContactX>a.capstanContactX);
  assert.equal(a.pinchContactX,b.pinchContactX);
});
