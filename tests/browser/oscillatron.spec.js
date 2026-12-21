const {test,expect}=require('@playwright/test');

test.beforeEach(async({page})=>{
 await page.goto('/');
 await expect(page.locator('[data-module="osc"]')).toBeVisible();
 await page.evaluate(()=>window.__SF_TEST__.installOscBuffer(1));
});

test('shows independent lane controls and preserves existing Oscillatron controls',async({page})=>{
 for(const id of ['oscScopeRec','oscScopeUndo','oscScopeClear','oscFilterRec','oscFilterUndo','oscFilterClear','oscPitchRec','oscPitchUndo','oscPitchClear'])await expect(page.locator('#'+id)).toBeVisible();
 await expect(page.locator('#oscRec')).toHaveCount(0);
 await expect(page.locator('#oscClear')).toHaveCount(0);
 await expect(page.locator('.oscFxOn')).toHaveCount(5);
 await expect(page.locator('.oscFilterModel')).toHaveCount(4);
 for(const id of ['oscWaveAttack','oscWaveTime','oscWaveRelease','oscWaveSensitivity','oscWaveBlend','oscWaveSize','oscWaveGranularity','oscFilterBlend','oscHold','oscPoly3','oscSlide','oscBlend','oscGlide'])await expect(page.locator('#'+id)).toBeVisible();
 await expect(page.locator('.oscPitchMode')).toHaveCount(2);
});

test('records lanes simultaneously and empty recording is a no-op',async({page})=>{
 await page.locator('#oscScopeRec').click();
 await page.locator('#oscPitchRec').click();
 await expect(page.locator('#oscScopeRec')).toHaveClass(/active/);
 await expect(page.locator('#oscPitchRec')).toHaveClass(/active/);
 await expect(page.locator('#oscFilterRec')).not.toHaveClass(/active/);
 await page.evaluate(()=>{window.__SF_TEST__.appendLaneEvent('scope',{type:'wave',x:.5,y:0},.25);window.__SF_TEST__.appendLaneEvent('pitch',{type:'note',note:'n4',octave:0},.5)});
 await page.locator('#oscScopeRec').click();await page.locator('#oscPitchRec').click();
 let state=await page.evaluate(()=>window.__SF_TEST__.snapshot().osc.performanceLanes);
 expect(state.scope.saved.events[0].phase).toBe(.25);expect(state.pitch.saved.events[0].phase).toBe(.5);expect(state.filter.saved).toBeNull();
 const before=JSON.stringify(state.scope);
 await page.locator('#oscScopeRec').click();await page.locator('#oscScopeRec').click();
 state=await page.evaluate(()=>window.__SF_TEST__.snapshot().osc.performanceLanes);
 expect(JSON.stringify(state.scope)).toBe(before);
});

test('clear and undo remain lane local',async({page})=>{
 for(const [lane,type] of [['scope','wave'],['filter','filter'],['pitch','note']]){const cap=lane[0].toUpperCase()+lane.slice(1);await page.locator(`#osc${cap}Rec`).click();await page.evaluate(({lane,type})=>window.__SF_TEST__.appendLaneEvent(lane,{type},.4),{lane,type});await page.locator(`#osc${cap}Rec`).click()}
 const before=await page.evaluate(()=>window.__SF_TEST__.snapshot().osc.performanceLanes);
 await page.locator('#oscFilterClear').click();
 let after=await page.evaluate(()=>window.__SF_TEST__.snapshot().osc.performanceLanes);
 expect(after.filter.saved).toBeNull();expect(after.scope.saved).toEqual(before.scope.saved);expect(after.pitch.saved).toEqual(before.pitch.saved);
 await page.locator('#oscFilterUndo').click();
 after=await page.evaluate(()=>window.__SF_TEST__.snapshot().osc.performanceLanes);
 expect(after.filter.saved).toEqual(before.filter.saved);expect(after.scope.saved).toEqual(before.scope.saved);expect(after.pitch.saved).toEqual(before.pitch.saved);
});

test('scope modulation remains bipolar around its rack baseline',async({page})=>{
 const result=await page.evaluate(()=>window.__SF_TEST__.characterizeBipolar());
 expect(result.high).toBeGreaterThan(50);expect(result.low).toBeLessThan(50);
});

test('loop boundary and moving splice use the same phase',async({page})=>{
 await page.evaluate(()=>window.__SF_TEST__.setOscPhase(.375));
 const phases=await page.evaluate(()=>({boundary:+document.querySelector('#oscLoopBoundary').dataset.phase,splice:+document.querySelector('#oscSpliceMarker').dataset.phase}));
 expect(phases.boundary).toBeCloseTo(.375,4);expect(phases.splice).toBeCloseTo(.375,4);
});
