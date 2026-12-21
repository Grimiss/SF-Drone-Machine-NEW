const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const root=path.resolve(__dirname,'../..');
const js=fs.readFileSync(path.join(root,'fourtrack-wireframe.js'),'utf8');
const css=fs.readFileSync(path.join(root,'style.css'),'utf8');
function grab(name){const start=js.indexOf('function '+name+'(');assert.ok(start>0);let n=js.indexOf('{',start),d=0;for(let k=n;k<js.length;k++){if(js[k]==='{')d++;else if(js[k]==='}'&&--d===0)return js.slice(start,k+1)}throw Error('missing end')}
const source=grab('drawSourceFadeEditor');
function runDraw(gainY){
 const coords=[],handle={}; const classes=['.inlineFadeInHandle','.inlineFadeOutHandle','.inlineFadeInCurveHandle','.inlineFadeOutCurveHandle'];
 for(const key of classes)handle[key]={style:{},hidden:false};
 const ctx={clearRect(){},beginPath(){},moveTo(x,y){coords.push([x,y])},lineTo(x,y){coords.push([x,y])},stroke(){}};
 const canvas={width:100,height:100,getContext:()=>ctx};
 const ed={parentElement:{},getBoundingClientRect:()=>({top:100,width:100,height:100})};
 const $=(selector)=>selector==='.inlineFadeOverlay'?canvas:selector==='.sourceGainLine'?{getBoundingClientRect:()=>({top:100+gainY,height:2})}:handle[selector];
 const state={tracks:[{fadeInSeconds:2,fadeOutSeconds:2,fadeInCurve:0,fadeOutCurve:0,reverse:false}]};
 vm.runInNewContext(`${source};drawSourceFadeEditor(ed,0,{duration:10},{start:0,end:10})`,{$,state,clamp:(n,a,b)=>Math.max(a,Math.min(b,n)),ed});
 return {coords,handle};
}
test('fade lines begin at selected start/end bottom corners and reach live source-gain line',()=>{
 const a=runDraw(12),b=runDraw(30);
 assert.deepEqual(a.coords[0],[0,99]);assert.deepEqual(a.coords[25],[80,13]);
 assert.equal(parseFloat(a.handle['.inlineFadeInHandle'].style.top),13);
 assert.equal(parseFloat(a.handle['.inlineFadeOutHandle'].style.top),13);
 assert.equal(parseFloat(b.handle['.inlineFadeInHandle'].style.top),31);
 assert.equal(parseFloat(b.handle['.inlineFadeOutHandle'].style.top),31);
 assert.deepEqual(b.coords[0],[0,99]);
});
test('each fade handle has an independently validated horizontal gesture',()=>{
 const fn=grab('fadeCurveDragValue');
 const curve=(side,delta)=>vm.runInNewContext(`${fn};fadeCurveDragValue(${JSON.stringify(side)},0,${delta})`,{clamp:(x,a,b)=>Math.max(a,Math.min(b,x))});
 assert.match(js,/fadeCurveDragValue\(drag.side,drag.base,delta\)/);
 assert.ok(curve('in',.5)>0,'Fade In: right increases exponent');
 assert.ok(curve('in',-.5)<0,'Fade In: left decreases exponent');
 assert.ok(curve('out',.5)<0,'Fade Out: right decreases exponent');
 assert.ok(curve('out',-.5)>0,'Fade Out: left increases exponent');
 // Test the rendered fade envelope's early slope, not just a source-code sign.
 const attack=t=>Math.pow(.25,Math.pow(4,curve('in',t)));
 const release=t=>Math.pow(.75,Math.pow(4,curve('out',t)));
 assert.ok(attack(.5)<attack(0),'Fade In gets shallower near its start as handle moves right');
 assert.ok(attack(-.5)>attack(0),'Fade In gets steeper near its start as handle moves left');
 assert.ok(release(.5)>release(0),'Fade Out gets shallower near its start as handle moves right');
 assert.ok(release(-.5)<release(0),'Fade Out gets steeper near its start as handle moves left');
});
test('rotation LEDs and ALL/RND move together 5px, label stays anchored',()=>{
 assert.match(css,/\.rotationCells,\.rc180rSharedScreen \.rotationPresets\{transform:translateY\(5px\)!important\}/);
 assert.doesNotMatch(css,/\.rotationPatternLabel\{transform:translateY\(5px\)/);
});
test('TAPE VIEW title bottom aligns with arrow bottom at 20px',()=>{
 assert.match(css,/\.rc180rScreenTitle\{top:7px!important;line-height:13px!important\}/);
 assert.match(css,/\.rc180arDirectionArrow\{left:calc\(50% - 56px\)!important;top:4px!important/);
});

test('ROTATION PATTERN label has no dark background strip',()=>{ assert.match(css,/\.miniLane \.rotationPanel>\.rotationPatternLabel\{background:transparent!important;box-shadow:none!important\}/); });
