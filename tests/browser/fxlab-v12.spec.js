const {test,expect}=require('@playwright/test');
test.beforeEach(async({page})=>{
  await page.goto('/');
  await expect(page.locator('.sfFxLabStrip')).toHaveCount(4);
});
test('FX Lab v1.2 renders four independent peak meter channels and output fader',async({page})=>{
  await page.locator('.sfFxLabEdit').first().click();
  await expect(page.locator('.sfFxMeterSection[data-kind="input"] .sfFxMeterChannel')).toHaveCount(2);
  await expect(page.locator('.sfFxMeterSection[data-kind="output"] .sfFxMeterChannel')).toHaveCount(2);
  await expect(page.locator('.sfFxLed')).toHaveCount(56);
  await expect(page.locator('.sfFxOutputLevel')).toHaveValue('0');
  await expect(page.locator('.sfFxLabEditorTitle')).toContainText('v1.2');
  await expect(page.locator('.sfFxModule')).toHaveCount(6);
});
test('FX Lab master ON by default and fader is saved independently for four tracks',async({page})=>{
  for(let i=0;i<4;i++){
    const data=await page.evaluate(i=>window.DroneFXLabAccess.read(i),i);
    expect(data.enabled).toBe(true);
    expect(data.outputLevelDb).toBe(0);
    expect(Object.values(data.effects).every(e=>e.enabled===false)).toBe(true);
  }
  await page.locator('.sfFxLabEdit').first().click();
  await page.locator('.sfFxOutputLevel').evaluate(el=>{el.value='-6';el.dispatchEvent(new Event('input',{bubbles:true}));});
  const states=await page.evaluate(()=>[0,1].map(i=>window.DroneFXLabAccess.read(i)));
  expect(states[0].outputLevelDb).toBe(-6);
  expect(states[1].outputLevelDb).toBe(0);
});
test('module drag actually changes track DSP order and persists in application state',async({page})=>{
  await page.locator('.sfFxLabEdit').first().click();
  const source=page.locator('.sfFxModule').nth(2).locator('.sfFxModuleHead');
  const target=page.locator('.sfFxModule').first();
  await source.dragTo(target);
  await expect(page.locator('.sfFxModuleTitle').first()).toHaveText('REVERB');
  const order=await page.evaluate(()=>window.DroneFXLabAccess.read(0).order);
  expect(order[0]).toBe('REVERB');
  const other=await page.evaluate(()=>window.DroneFXLabAccess.read(1).order);
  expect(other[0]).toBe('PHASE / FLANGE');
});
