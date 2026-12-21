const {test,expect}=require('@playwright/test');
test('RC179b: Expansion and Games have the same true view slot and do not cover fixed columns',async({page})=>{
 await page.goto('/');
 for(const [w,h] of [[1672,941],[1200,700]]){
  await page.setViewportSize({width:w,height:h});
  await page.locator('#expansionBtn').click();
  const expansion=await page.locator('#expansionSurface').boundingBox();
  await page.locator('#gamesBtn').click();
  const games=await page.locator('#droneGamesSurface').boundingBox();
  expect(expansion).not.toBeNull();expect(games).not.toBeNull();
  for(const k of ['x','y','width','height'])expect(Math.abs(expansion[k]-games[k])).toBeLessThan(.6);
  expect(await page.locator('#fourTrackView').isVisible()).toBe(false);
  for(const sel of ['.globalEffects','.toneRow','[data-scope-module="oscifilter"]','[data-scope-module="modoscope"]','[data-scope-module="fxscope"]','nav'])expect(await page.locator(sel).isVisible()).toBe(true);
  const crt=await page.locator('#droneCrtViewport').boundingBox();
  expect(Math.abs(crt.width/crt.height-4/3)).toBeLessThan(.02);
  await page.locator('#fourTrackBtn').click();expect(await page.locator('#fourTrackView').isVisible()).toBe(true);
 }
});
