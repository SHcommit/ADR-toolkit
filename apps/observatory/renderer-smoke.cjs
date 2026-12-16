// Isolated renderer checks, not a native Electron/OS dialog usability study.
const {chromium}=require('@playwright/test');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const path=require('node:path');
const http=require('node:http');
const os=require('node:os');
const dist=path.join(__dirname,'dist');

(async()=>{
 const output=process.env.UI_SMOKE_OUTPUT||await fs.mkdtemp(path.join(os.tmpdir(),'adr-renderer-'));
 await fs.mkdir(output,{recursive:true});
 const server=http.createServer(async(req,res)=>{
  try{
   const relative=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
   const target=path.resolve(dist,'.'+(relative==='/'?'/index.html':relative));
   if(!target.startsWith(dist+path.sep)){res.writeHead(403);res.end();return;}
   res.setHeader('Content-Type',target.endsWith('.js')?'text/javascript':target.endsWith('.css')?'text/css':'text/html');
   res.end(await fs.readFile(target));
  }catch{res.writeHead(404);res.end();}
 });
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 let browser;
 try{
  browser=await chromium.launch({headless:true,...(process.env.UI_CHROMIUM_EXECUTABLE?{executablePath:process.env.UI_CHROMIUM_EXECUTABLE}:{})});
  const page=await browser.newPage({viewport:{width:1440,height:950},reducedMotion:'reduce'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{
   const record={id:'ADR-0042',title:'Keep architecture decisions readable as the repository grows',path:'0042-readable-decisions.md',folder:'.',module:'.',status:'accepted',metadata:{}};
   window.__fixture={root:'/example/docs',records:[record],edges:[],warnings:[]};
   window.workspace={
    onChange:fn=>{window.__changed=fn;},
    open:async()=>{if(window.__failOpen)throw Error('Python runtime unavailable in test');return new Promise(resolve=>{window.__finishOpen=()=>resolve(structuredClone(window.__fixture));});},
    diagnostics:async()=>({running:false,waiting:0,oldestMs:0,stages:{index:{attempts:2,failures:1}}}),
    save:async({path})=>{window.__writes=(window.__writes||0)+1;return {committed:'save',path,indexError:'Index busy'};},
    refresh:async()=>{if(window.__blocked)throw Error('Still busy');return structuredClone(window.__fixture);},
    read:async()=> '# Readable architecture\n\nArchitecture and constraints evidence.\n\n## Consequences\nKeep the source available and explain the accepted cost.',
    search:async({query})=>({results:query.startsWith('no-result')?[]:[{...record,heading:'Consequences',line:5,matchLine:6,snippet:'Explain the accepted cost.'}],total:query.startsWith('no-result')?0:1})
   };
  });
  await page.goto('http://127.0.0.1:'+server.address().port);
  await page.click('#guide-next');
  await page.click('#guide-back');
  await page.click('#guide-skip');
  await page.click('#help');
  await page.keyboard.press('Escape');
  await page.getByRole('button',{name:'Open documentation folder',exact:true}).waitFor();
  assert.equal(await page.locator('#metrics').isVisible(),false);
  assert.equal(await page.locator('#refresh').isDisabled(),true);
  assert.equal(await page.getByRole('button',{name:'Filter by status'}).isDisabled(),true);
  if(process.env.UI_SMOKE_OUTPUT)await page.screenshot({path:path.join(output,'product-welcome.png'),animations:'disabled'});
  await page.locator('#welcome-action').focus();await page.keyboard.press('Enter');
  assert.equal(await page.locator('#reader').evaluate(el=>el.inert),true);
  assert.ok((await page.locator('#workspace-notice').innerText()).includes('Opening documents'));
  await page.evaluate(()=>window.__finishOpen());
  await page.locator('#reader .document-reading').waitFor();
  assert.equal(await page.locator('.rail #refresh').count(),1);
  await page.locator('#diagnostics summary').click();
  await page.locator('#list button').first().click();
  await page.waitForFunction(()=>!document.querySelector('#diagnostics').open);
  await page.getByRole('heading',{name:'Keep architecture decisions readable as the repository grows',exact:true,level:2}).waitFor();
  assert.ok((await page.locator('#reader').boundingBox()).y<(await page.locator('#graph').boundingBox()).y);
  assert.equal(await page.locator('#editor').isVisible(),false);
  assert.ok(await page.locator('.document-reading .prose').first().evaluate(el=>parseFloat(getComputedStyle(el).fontSize))>=16);
  const widths=[];
  for(const width of [390,420,700,768,900,1024,1100,1440]){
   await page.setViewportSize({width,height:950});
   await page.locator('#diagnostics summary').click();
   await page.locator('#diagnostics tbody tr').waitFor();
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   if(width===1440)if(process.env.UI_SMOKE_OUTPUT)await page.screenshot({path:path.join(output,'diagnostics.png')});
   await page.locator('#diagnostics summary').click();
   const measured=await page.evaluate(()=>({width:innerWidth,scrollWidth:document.documentElement.scrollWidth}));
   assert.ok(measured.scrollWidth<=width+1,JSON.stringify(measured));widths.push(measured);
   if(width===390||width===1440)if(process.env.UI_SMOKE_OUTPUT)await page.screenshot({path:path.join(output,'product-read-'+width+'.png'),animations:'disabled'});
  }
  await page.getByRole('button',{name:'Filter by status'}).click();
  await page.keyboard.press('ArrowDown');await page.keyboard.press('Enter');
  assert.ok((await page.getByRole('button',{name:'Filter by status'}).innerText()).includes('accepted'));
  await page.locator('#search').fill('no-result');
  await page.getByRole('button',{name:'Clear search',exact:true}).click();
  assert.equal(await page.locator('#search').inputValue(),'');
  await page.getByRole('button',{name:'Edit source',exact:true}).click();
  assert.equal(await page.locator('#editor').isVisible(),true);
  await page.getByRole('button',{name:'Read saved version',exact:true}).click();
  await page.getByRole('button',{name:'Edit source',exact:true}).click();
  await page.locator('#editor').fill('# Updated');
  await page.evaluate(()=>window.__changed(window.__fixture.root,true));
  assert.equal(await page.inputValue('#editor'),'# Updated');
  assert.match(await page.innerText('#freshness'),/after editing/);
  await page.locator('#save').click();
  const retry=page.getByRole('button',{name:'Retry indexing'});
  await retry.waitFor();
  assert.ok(await page.locator('#search').isDisabled());
  await page.evaluate(()=>window.__blocked=true);
  await retry.click();
  await page.waitForFunction(()=>document.querySelector('#workspace-notice').textContent.includes('Still busy'));
  await page.evaluate(()=>window.__blocked=false);
  await retry.click();
  await page.getByRole('button',{name:'Edit source',exact:true}).waitFor();
  assert.equal(await page.evaluate(()=>window.__writes),1);
  assert.ok(await page.locator('#search').isEnabled());
  await page.evaluate(()=>{
   const {records,edges}=window.__fixture;
   for(const module of ['Billing','Identity']){
    records.push({...records[0],module,title:module,id:module,path:module+'.md'});
    edges.push({source:records[0].id,target:module,type:'related'});
   }
  });
  await page.click('#refresh');
  await page.getByLabel('Filter connections by module').selectOption('Billing');
  assert.equal(await page.locator('.connection-row').count(),1);
  assert.match(await page.locator('.connection-row').innerText(),/Billing/);
  await page.click('#overview');
  await page.locator('.folder-tree summary').first().click();
  await page.locator('.branches button').first().click();
  await page.waitForSelector('#reader .document-reading');
  await page.fill('#search','no-result second');
  await page.getByRole('button',{name:'Search first term only'}).click();
  assert.equal(await page.inputValue('#search'),'no-result');
  await page.evaluate(()=>window.__fixture={root:'/example/empty',records:[],edges:[],warnings:[]});
  await page.locator('#open').click();await page.evaluate(()=>window.__finishOpen());
  await page.getByRole('heading',{name:'No Markdown documents found',exact:true}).waitFor();
  assert.ok(!(await page.locator('#reader').innerText()).includes('Architecture and constraints evidence'));
  await page.evaluate(()=>window.__failOpen=true);await page.locator('#open').click();
  await page.locator('#workspace-notice[role="alert"]').waitFor();
  assert.ok((await page.locator('#workspace-notice').innerText()).includes('try again'));
  assert.equal(await page.locator('#open').isEnabled(),true);
  assert.deepEqual(errors,[]);
  const result={ok:true,scope:'Built renderer with mocked workspace bridge; no native Electron window or OS dialog',widths,
   keyboardOpen:true,keyboardStatusFilter:true,readerFirst:true,readFontAtLeast16:true,loadingBlocksEditing:true,
   diagnostics:true,indexRetryWithoutRewrite:true,emptySearchRecovery:true,emptyWorkspaceClearsOldDocument:true,errorAnnouncement:true,pageErrors:errors};
  await fs.writeFile(path.join(output,'renderer-review.json'),JSON.stringify(result,null,2)+'\n');
  console.log(JSON.stringify({...result,output}));
 }finally{if(browser)await browser.close();await new Promise(resolve=>server.close(resolve));}
})().catch(error=>{console.error(error);process.exitCode=1;});
