const {test,expect}=require('@playwright/test');

test.beforeEach(async({page})=>{await page.goto('/');await expect(page.locator('#app')).toBeVisible()});

test('principal modules remain selectable and locked Loopbox controls remain present',async({page})=>{
 for(const module of ['field','loop','osc','drone','cutting']){await page.locator(`[data-module="${module}"]`).click();await expect(page.locator(`[data-module="${module}"]`)).toHaveClass(/active/)}
 await page.locator('[data-module="loop"]').click();
 for(const id of ['armL','armR','sosLoop','setLoop','clearLoop','trackReverse1','trackReverse2','scrubKnob','scrubSensKnob','spliceOn','splice45','splice90','rampOff','rampShort','rampLong','loopMicOn','loopSpeakerOn'])await expect(page.locator('#'+id)).toBeVisible();
});

test('source-only teardown preserves common-rack identity',async({page})=>{
 await page.evaluate(()=>window.__SF_TEST__.markCommonRack());
 expect(await page.evaluate(()=>window.__SF_TEST__.commonRackUnchanged())).toBe(true);
 await page.evaluate(()=>window.__SF_TEST__.sourceOnlyDisconnect());
 expect(await page.evaluate(()=>window.__SF_TEST__.commonRackUnchanged())).toBe(true);
});

test('shared rack order and master default remain locked',async({page})=>{
 const headings=await page.locator('#rack .rackSec h3').allTextContents();
 expect(headings.map(x=>x.trim().split(/\s+/)[0])).toEqual(['FRS','TAPE','TAPE','CHARACTER','EFFECTS','MASTER']);
 expect(await page.locator('[data-key="volume"]').inputValue()).toBe('50');
});

test('CP3 exposes explicit commit scopes and the authoritative shared rack order',async({page})=>{
 await expect(page.locator('#commitBtn')).toBeVisible();
 await page.locator('#commitBtn').click();
 await expect(page.locator('#dialog')).toContainText('COMMIT WORKING LOOP');
 for(const scope of ['SOURCE','MODULE','FULL'])await expect(page.locator('#dialog button',{hasText:scope})).toBeVisible();
 expect(await page.evaluate(()=>window.__SF_TEST__.sharedRackStages())).toEqual(['module','tapeType','tapeCondition','character','tremolo','delay','reverb','phaser','width','master']);
 expect(await page.evaluate(()=>window.__SF_TEST__.fullRenderDuration(58))).toBe(60);
});

test('CP4 module switching offers Commit, Leave Uncommitted and Cancel',async({page})=>{
 await page.locator('#recLevel').fill('64');
 await page.locator('[data-module="loop"]').click();
 await expect(page.locator('#dialog')).toContainText('UNCOMMITTED CHANGES');
 for(const choice of ['COMMIT','LEAVE UNCOMMITTED','CANCEL'])await expect(page.locator('#dialog button',{hasText:choice})).toBeVisible();
 await page.locator('#dialog button',{hasText:'LEAVE UNCOMMITTED'}).click();
 await expect(page.locator('[data-module="loop"]')).toHaveClass(/active/);
 const workspaces=await page.evaluate(()=>window.__SF_TEST__.workspaceSnapshot());
 expect(workspaces.modules.field).toEqual({dirty:true,suspended:true});
 expect(workspaces.modules.loop.suspended).toBe(false);
});

test('CP5 long sources require an explicit Working Loop choice',async({page})=>{
 await page.evaluate(()=>window.__SF_TEST__.showLongSourceChoice());
 await expect(page.locator('#dialog')).toContainText('LONG SOURCE');
 await expect(page.locator('#dialog button',{hasText:'USE CURRENT WORKING LOOP'})).toBeVisible();
 await expect(page.locator('#dialog button',{hasText:'CREATE NEW WORKING LOOP FROM SOURCE'})).toBeVisible();
});

test('CP6 D84M exposes approved assignments and commit controls',async({page})=>{
 await page.evaluate(()=>window.__SF_TEST__.showDroneAssignments());
 const values=await page.locator('.droneAssignCheck').evaluateAll(inputs=>inputs.map(x=>x.value));
 expect(values).toEqual(['CH1','CH2','CH3','CH4','CH1&2','CH3&4']);
 await page.locator('[data-act="cancel"]').click();await page.locator('[data-module="drone"]').click();
 await expect(page.locator('#droneCommitLoop')).toBeVisible();await expect(page.locator('#droneCommitMix')).toBeVisible();
});

test('CP7 capture offers long take durations and defaults tails on',async({page})=>{
 await page.locator('#captureBtn').click();await expect(page.locator('#dialog')).toContainText('PERFORMANCE CAPTURE');
 for(const duration of ['5 MIN','10 MIN','20 MIN','OPEN ENDED'])await expect(page.locator('#dialog button',{hasText:duration})).toBeVisible();
 await expect(page.locator('#captureTail')).toBeChecked();
});

test('CP8 exposes SAVE SESSION and CONTINUE restoration',async({page})=>{
 await page.locator('#sessionBtn').click();await expect(page.locator('#dialog')).toContainText('SESSION');
 await expect(page.locator('#dialog button',{hasText:'SAVE SESSION'})).toBeVisible();
 await expect(page.locator('#dialog button',{hasText:'CONTINUE LAST SESSION'})).toBeVisible();
});

test('CP9 Cutting Room functional wireframe exposes specified edit tools',async({page})=>{
 await page.locator('[data-module="cutting"]').click();await expect(page.locator('#cuttingPanel')).toBeVisible();
 for(const id of ['cutUseLoop','cutSplit','cutReverse','cutFlange','cutPhase','cutDelete','cutScramble','cutUndo','cutGlue','cutFadeIn','cutFadeOut','cutStretch','cutPreservePitch'])await expect(page.locator('#'+id)).toBeVisible();
});

test('CP10 D84M revision retains consolidated controls and omits standalone-only UI',async({page})=>{
 await page.locator('[data-module="drone"]').click();
 await expect(page.locator('[data-da="automix"]')).toBeVisible();
 await expect(page.locator('[data-drone-param="filter"]')).toHaveCount(4);
 for(const flight of ['takeOff','flightTime','landing'])await expect(page.locator(`[data-flight="${flight}"]`)).toBeVisible();
 await expect(page.locator('#droneLevelsBtn')).toBeVisible();await expect(page.locator('#droneScopeBtn')).toBeVisible();
 await expect(page.getByText('TV MODE',{exact:true})).toHaveCount(0);await expect(page.getByText('SOUNDSCAPE LOADING',{exact:true})).toHaveCount(0);
});
