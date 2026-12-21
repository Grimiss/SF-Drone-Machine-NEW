const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'../..'),js=fs.readFileSync(path.join(root,'fourtrack-wireframe.js'),'utf8'),css=fs.readFileSync(path.join(root,'style.css'),'utf8');
test('RC180v stronger EQ stays neutral at centre, preserves complementary shelves',()=>{assert.match(js,/TRACK_TILT_EQ=\{lowHz:650,highHz:1450,maxDb:15,timeConstant:\.035\}/);assert.match(js,/trackEqLow\.gain,-db/);assert.match(js,/trackEqHigh\.gain,db/)});
test('RC180v more resonant without raising HP ceiling',()=>{assert.match(js,/x2Q:8/);assert.match(js,/normal:320,x2:750/);assert.match(js,/normal:4500,x2:350/);assert.match(js,/tc=\.025/)});
test('four track control strips share updated collision-free geometry',()=>{assert.match(css,/RC180v — keep the input and PAN on the upper row/);assert.match(css,/>\.auxBox\{[\s\S]*?top:64px!important/);assert.match(css,/>\.name\{[\s\S]*?top:111px!important/)});
