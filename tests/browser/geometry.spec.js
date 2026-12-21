const {test,expect}=require('@playwright/test');

test('locked shell regions retain their relationships',async({page})=>{
 await page.goto('/');await expect(page.locator('#app')).toBeVisible();
 const boxes=await page.evaluate(()=>Object.fromEntries(['app','bay','nav','rack'].map(id=>{const r=document.getElementById(id).getBoundingClientRect();return [id,{x:r.x,y:r.y,width:r.width,height:r.height,right:r.right,bottom:r.bottom}]})));
 expect(boxes.nav.x).toBeGreaterThanOrEqual(boxes.bay.right-1);
 expect(boxes.rack.y).toBeGreaterThanOrEqual(boxes.bay.bottom-1);
 expect(boxes.rack.right).toBeLessThanOrEqual(boxes.app.right+1);
 expect(boxes.rack.bottom).toBeLessThanOrEqual(boxes.app.bottom+1);
});

test('Oscillatron lane strip fits the fixed bay without overlap',async({page})=>{
 await page.goto('/');await page.locator('[data-module="osc"]').click();
 const result=await page.evaluate(()=>{const bay=document.querySelector('#bay').getBoundingClientRect(),panel=document.querySelector('#oscPanel').getBoundingClientRect(),lanes=document.querySelector('.oscLaneStrip').getBoundingClientRect(),transport=document.querySelector('.oscTransport').getBoundingClientRect(),rack=document.querySelector('#rack').getBoundingClientRect();return {inside:panel.left>=bay.left&&panel.right<=bay.right&&panel.top>=bay.top&&panel.bottom<=bay.bottom,ordered:lanes.bottom<=transport.top+1&&transport.bottom<=rack.top+1,overflow:[...document.querySelectorAll('.oscLane')].every(x=>x.scrollWidth<=x.clientWidth+1)}});
 expect(result.inside).toBe(true);expect(result.ordered).toBe(true);expect(result.overflow).toBe(true);
});
