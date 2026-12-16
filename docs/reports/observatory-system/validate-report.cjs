const {chromium}=require('../../../apps/observatory/node_modules/@playwright/test');
const fs=require('node:fs/promises');
const {pathToFileURL}=require('node:url');
const dir=__dirname;
(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.REPORT_CHROMIUM_EXECUTABLE?{executablePath:process.env.REPORT_CHROMIUM_EXECUTABLE}:{})});
 const page=await browser.newPage({viewport:{width:1440,height:1000},reducedMotion:'reduce'});
 const errors=[];page.on('pageerror',error=>errors.push(error.message));
 const blocked=[];await page.route('http://**/*',route=>{blocked.push(route.request().url());return route.abort();});await page.route('https://**/*',route=>{blocked.push(route.request().url());return route.abort();});
 const checks=[];
 try{
  await page.goto(pathToFileURL(dir+'/report.html').href,{waitUntil:'load'});
  const wf=page.locator('#workspace-screens');
  await wf.scrollIntoViewIfNeeded();
  for(const width of [390,700,1100,1440]){
   await page.setViewportSize({width,height:1000});
   await wf.locator('[data-wf-vp="'+(width<700?'mobile':'desktop')+'"]').click();
   let states=0;
   for(let i=0;i<4;i++){
    await wf.locator('[data-wf-tab="'+i+'"]').click();
    const screen=wf.locator('[data-wf-screen]').nth(i);
    const buttons=screen.locator('[data-wf-state-btn]');
    for(let j=0;j<await buttons.count();j++){
     const button=buttons.nth(j),state=await button.getAttribute('data-wf-state-btn');await button.click();
     if(await button.getAttribute('aria-pressed')!=='true')throw Error('State did not activate: '+state);
     if(!await screen.locator('[data-wf-state-desc="'+state+'"]').isVisible())throw Error('State explanation hidden: '+state);
     states++;
    }
   }
   await wf.locator('[data-wf-tab="0"]').click();await wf.locator('[data-wf-screen]').first().locator('[data-wf-state-btn="Normal"]').click();
   const metrics=await page.evaluate(()=>({width:innerWidth,scrollWidth:document.documentElement.scrollWidth,
    sequences:document.querySelectorAll('[data-runtime-sequence]').length,
    minSvgFont:Math.min(...[...document.querySelectorAll('svg text')].filter(e=>e.getBoundingClientRect().width&&e.getScreenCTM()).map(e=>parseFloat(getComputedStyle(e).fontSize)*Math.abs(e.getScreenCTM().a)))}));
   if(metrics.scrollWidth>width+1)throw Error('Page overflow at '+width+': '+metrics.scrollWidth);
   if(metrics.minSvgFont<12.5)throw Error('Effective SVG text too small at '+width+': '+metrics.minSvgFont);
   checks.push({...metrics,stateTransitions:states});
   if(width===1440||width===390)await wf.screenshot({path:dir+'/wireframe-'+width+'.png',animations:'disabled'});
  }
  await page.setViewportSize({width:1440,height:1000});
  const searchScreen=wf.locator('[data-wf-screen="0"]');
  const query=searchScreen.getByRole('searchbox',{name:'문서 검색',exact:true});
  await query.focus();
  if(await searchScreen.locator('.adr-search-field').evaluate(el=>getComputedStyle(el).boxShadow)==='none')throw Error('Search field has no focus feedback');
  await query.fill('Redis');
  await searchScreen.locator('[data-wf-state-btn="Empty"]').click();
  if(await query.inputValue()!=='Redis'||!await searchScreen.locator('.adr-search-view-empty').isVisible())throw Error('Empty state lost the search context');
  await searchScreen.locator('[data-wf-state-btn="Error"]').click();
  if(await query.inputValue()!=='Redis'||!await searchScreen.locator('.adr-search-view-error').isVisible())throw Error('Error state lost the search context');
  await searchScreen.getByRole('combobox',{name:'검색 상태 필터'}).selectOption('accepted');
  await searchScreen.locator('[data-wf-state-btn="Normal"]').click();
  if(await searchScreen.getByRole('combobox',{name:'검색 상태 필터'}).inputValue()!=='accepted')throw Error('State change reset filters');
  await query.fill('OTLP credential');
  await searchScreen.getByRole('combobox',{name:'검색 상태 필터'}).selectOption('all');
  await searchScreen.getByRole('button',{name:'Grafana Cloud 의사결정의 근거 읽기',exact:true}).click();
  if(await wf.locator('[data-wf-tab="1"]').getAttribute('aria-selected')!=='true')throw Error('Search result did not open its evidence screen');
  await page.locator('#workspace-user-flow [data-wf-ov-card]').nth(1).click();
  if(await wf.locator('[data-wf-tab="1"]').getAttribute('aria-selected')!=='true')throw Error('Flow card did not open target screen');
  if(!await page.locator('[data-runtime-sequence]').evaluateAll(nodes=>nodes.every(node=>node.classList.contains('rs-paused'))))throw Error('Reduced-motion scenario is not paused');
  await page.locator('#query-runtime').screenshot({path:dir+'/pipeline.png',animations:'disabled'});
  await page.emulateMedia({media:'print',reducedMotion:'reduce'});
  if(!await page.locator('#query-runtime .rs-row').last().isVisible())throw Error('Print hid execution steps');
  const nojs=await browser.newPage({javaScriptEnabled:false,viewport:{width:1100,height:1000}});
  await nojs.goto(pathToFileURL(dir+'/report.html').href);
  if(await nojs.locator('#query-runtime .rs-row').count()!==6||!await nojs.locator('#query-runtime .rs-row').last().isVisible())throw Error('Static fallback lost sequence');
  await nojs.close();
  if(errors.length||blocked.length)throw Error(JSON.stringify({errors,blocked}));
  await fs.writeFile(dir+'/browser-validation.json',JSON.stringify({ok:true,checks,flowNavigation:true,searchPrototype:{nativeInput:true,focusFeedback:true,queryAndFiltersPreserved:true,resultNavigation:true,resultsAreFixedExample:true},printSteps:true,reducedMotionPaused:true,noJavaScriptFallback:true,networkRequests:blocked,pageErrors:errors},null,2)+'\n');
  console.log(JSON.stringify({ok:true,checks,flowNavigation:true,searchPrototype:true,printSteps:true,reducedMotionPaused:true,noJavaScriptFallback:true}));
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
