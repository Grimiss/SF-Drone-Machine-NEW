const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'../..'),read=name=>fs.readFileSync(path.join(root,name),'utf8');
const html=read('index.html'),js=read('fourtrack-wireframe.js'),rack=read('shared-rack.js');
test('Drone Machine has three view switches sharing the live machine',()=>{
 assert.match(html,/<b class="shell-product-name">DRONE MACHINE<\/b>/);
 assert.match(html,/class="shell-rgby"/);
 assert.match(html,/class="shell-model">D84M<\/div>/);
 assert.match(html,/class="shell-descriptor">4-TRACK TAPE \/ LOOP MACHINE<\/div>/);
 assert.match(html,/<div class="navGroupTitle">DRONE MACHINE<\/div>/);
 assert.match(html,/<button id="gamesBtn">GAMES<\/button>/);
 assert.match(js,/gamesView\.enter\(\)/);
 assert.match(js,/gamesView\.leave\(\)/);
 assert.doesNotMatch(html,/id="droneBtn"/);
 assert.match(js,/function showMainMachine\(\)/);
 assert.match(js,/function showExpansionModule\(\)/);
});
test('AUTOMATRON naming remains consistent in user-facing UI',()=>{assert.match(html,/AUTOMATRON<\/div>/);assert.doesNotMatch(html,/id="automatronSettingsBtn"/);assert.doesNotMatch(html,/AUTOMA-TRON/);assert.doesNotMatch(js,/AUTOMA-TRON/)});
test('noise gate defaults on, is a single expansion control and persists to preferences',()=>{
 assert.match(js,/character:\{enabled:true,age:25,hiss:18,wf:12,gain:35,noiseGate:true\}/);
 assert.equal((html.match(/id="expNoiseGate"/g)||[]).length,1);
 assert.match(read('user-preferences.js'),/noiseGate:character.noiseGate!==false/);
 assert.match(js,/state\.character\.noiseGate=state\.character\.noiseGate!==false/);
});
test('gate acts on only Character noise-source gain stages using smooth transitions',()=>{
 assert.match(rack,/ageNoiseGain\.connect\(ageLow\);hissGain\.connect\(characterOutput\)/);
 assert.match(js,/noiseAllowed=state\.character\.noiseGate===false\|\|tapeMoving/);
 assert.match(js,/rackAssets\.age&&noiseAllowed\?age\*1\.00:0,now,\.025/);
 assert.match(js,/rackAssets\.hiss&&noiseAllowed\?/);
 assert.match(js,/n\.ageNoiseGain\.gain\.setTargetAtTime/);
 assert.match(js,/n\.hissGain\.gain\.setTargetAtTime/);
 assert.match(rack,/machineSpeaker\.output\.connect\(tremoloInput\)/);
});
