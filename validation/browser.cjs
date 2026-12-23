// Run with Playwright installed and SpinLab served locally.
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch(process.env.EDGE?{channel:'msedge'}:{});
 try{
 const p=await browser.newPage({viewport:{width:1100,height:840}});
 await p.addInitScript(()=>{let n=73;Math.random=()=>((n=Math.imul(1664525,n)+1013904223>>>0)/4294967296)});
 await p.goto(process.argv[2]||'http://localhost:8080/');
 await p.locator('#contactBtn').click();
 for(const hand of ['right','left'])for(const id of [29,36,32,15,57,1]){
   await p.selectOption('#spinHand',hand);
   await p.selectOption('#reference',String(id-1));
   for(const view of [0,1,2,5]){
    await p.click('[data-view="'+view+'"]');
    await p.click('#contactBtn');
    await p.locator('#scrubber').press('Home');
    await p.screenshot({path:'captures/'+[hand,id,view,'ready'].join('-')+'.png'});
    await p.click('#contactBtn');
    let step=0;
    for(const target of [-7,-2,0,4]){
      while(step!==target){
        const dir=Math.sign(target-step);
        await p.click(dir>0?'#nextFrame':'#prevFrame');step+=dir;
      }
      await p.screenshot({path:'captures/'+[hand,id,view,target].join('-')+'.png'});
    }
   }
 }
 }finally{await browser.close()}
})();
