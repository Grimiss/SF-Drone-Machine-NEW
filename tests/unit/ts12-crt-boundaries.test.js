const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
const root=path.resolve(__dirname,'../..'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
const js=read('visual/ts08-scope-icons.js'),css=read('visual/ts12-crt-boundaries.css'),html=read('index.html');
test('TS12 reel and cassette use one canvas-matched overlay each',()=>{assert.match(js,/overlay\.className='scope-gesture-crt-window'/);assert.match(js,/overlay\.append\(icon\)/);assert.match(js,/parent\.append\(overlay\)/);assert.match(js,/o\.overlay\.style\.width=\(r\.width\*sx\)/);assert.match(js,/o\.overlay\.style\.height=\(r\.height\*sy\)/)});
test('TS12 icon coordinates are overlay-local rather than parent-relative',()=>{assert.match(js,/o\.x\*o\.overlay\.clientWidth/);assert.match(js,/o\.y\*o\.overlay\.clientHeight/);assert.doesNotMatch(js,/r\.left-pr\.left\+o\.x\*r\.width/)});
test('TS12 clipping applies to the CRT overlay and not the bezel',()=>{assert.match(css,/overflow:hidden/);assert.match(css,/pointer-events:none/);assert.match(css,/pointer-events:auto/)});
test('TS12 retains previous physics and bezel controls',()=>{assert.match(js,/collideDelometerDots/);assert.match(js,/__scopeStrike/);assert.match(js,/min="2" max="200"/);assert.match(html,/ts12-crt-boundaries\.css/)});
