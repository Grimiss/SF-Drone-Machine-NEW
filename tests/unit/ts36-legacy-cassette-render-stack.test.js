/* TS36: the Affinity cassette remains the sole visible cassette; legacy telemetry is retained. */
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'../..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const html=read('index.html');
const refinement=read('visual/refinement.js');
const assembly=read('visual/ts35-new-assets-assembly.js');
const assemblyCss=read('visual/ts35-new-assets-assembly.css');
test('TS36: historical green cassette group is not appended to visible tape SVG',()=>{
 assert.match(refinement,/assembly\.classList\.add\('cassette-assembly'\)/);
 assert.doesNotMatch(refinement,/deck\.append\(assembly\)/);
 assert.match(refinement,/historical cassette artwork intentionally DETACHED/);
});
test('TS36: retained bay lid/button and historic reel telemetry remain working',()=>{
 assert.match(refinement,/machine\.append\(door\)/);
 assert.match(refinement,/machine\.append\(bt\)/);
 assert.match(refinement,/new MutationObserver\(sync\)/);
 assert.match(assembly,/readRotation\(i\?'rightReel':'leftReel'\)/);
});
test('TS36: new supplied asset assembly retains its own layer order and one-scale mapping',()=>{
 const left=assembly.indexOf('const reelImages=');
 const shell=assembly.indexOf("const shell=make('image'");
 const label=assembly.indexOf("const label=make('image'");
 assert.ok(left>=0 && left<shell && shell<label);
 assert.match(assembly,/scale\(\$\{scale\}\)/);
 assert.match(assembly,/labelBay\.x-SOURCE\.labelSize\.width\/2/);
});
test('TS36: older cassette-generation scripts are not loaded by index',()=>{
 assert.match(html,/src="visual\/ts35-new-assets-assembly\.js"/);
 for(const legacy of ['ts27-bay-rack.js','ts29-cassette-occlusion.js','ts30-bay-mechanism.js','ts31-bay-mechanism.js','ts33-continuous-loop.js','ts34-continuous-loop.js'])
  assert.ok(!html.includes('src="visual/'+legacy+'"'),legacy);
 assert.match(assemblyCss,/#tapeSvg > :not\(\.ts35NewCassette\):not\(defs\)/);
});
