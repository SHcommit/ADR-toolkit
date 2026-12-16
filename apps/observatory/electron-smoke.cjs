// Exercise the packaged renderer and real IPC, substituting only the folder picker.
const {_electron}=require('playwright');
const fs=require('node:fs/promises');
const path=require('node:path');
const os=require('node:os');
const assert=require('node:assert/strict');

(async()=>{
 const tmp=await fs.mkdtemp(path.join(os.tmpdir(),'adr-native-'));
 const root=path.join(tmp,'docs');
 const profile=path.join(tmp,'profile');
 const file=path.join(root,'decision.md');
 let desktop;
 try{
  await fs.mkdir(root);
  await fs.writeFile(file,'# Architecture\n## Evidence\nLocal operations');
  const packaged=process.argv[2];
  desktop=await _electron.launch({
   ...(packaged?{executablePath:packaged,env:{...process.env,ADR_TOOLKIT_PYTHON:path.join(tmp,'missing')}}:{}),
   args:['--user-data-dir='+profile,...(packaged?[]:[__dirname])],timeout:90000});
  assert.equal(await desktop.evaluate(({app})=>app.isPackaged),Boolean(packaged));
  const page=await desktop.firstWindow({timeout:15000});
  page.setDefaultTimeout(20000);
  await desktop.evaluate(({dialog},directory)=>{
   dialog.showOpenDialog=async()=>({canceled:false,filePaths:[directory]});
  },root);
  await page.click('#guide-next');
  await page.click('#guide-back');
  await page.click('#guide-skip');
  await page.click('#help');
  await page.keyboard.press('Escape');
  await page.click('#open');
  await page.waitForSelector('#reader .document-reading');
  if(['darwin','win32'].includes(process.platform)){
   await fs.writeFile(file,'# Architecture\n## Evidence\nLocal operations refreshed');
   await page.waitForFunction(()=>document.querySelector('#reader').innerText.includes('operations refreshed'));
  }
  const md=Buffer.from('# Preview\n**Strong**\n\n- One\n- Two\n\n<script>alert(1)</script>');
  await page.setInputFiles('#local-file',{name:'sample.md',mimeType:'text/markdown',buffer:md});
  await page.waitForSelector('#file-preview strong:text("Strong")');
  assert.equal(await page.locator('#file-preview li').count(),2);
  assert.equal(await page.locator('#file-preview script').count(),0);
  await page.keyboard.press('Escape');
  const content='BT /F1 16 Tf 20 120 Td (SearchableEvidence ADR-0001) Tj ET';
  const objects=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R 4 0 R] /Count 2 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 300 400] /Resources << >> >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 300 400] /Resources << /Font << /F1 6 0 R >> >> /Contents 5 0 R >>',
    '<< /Length '+content.length+' >>\nstream\n'+content+'\nendstream',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'];
  let pdf='%PDF-1.4\n',xref='xref\n0 7\n0000000000 65535 f \n';
  objects.forEach((obj,i)=>{xref+=String(pdf.length).padStart(10,'0')+' 00000 n \n';pdf+=(i+1)+' 0 obj\n'+obj+'\nendobj\n';});
  pdf+=xref+'trailer\n<< /Size 7 /Root 1 0 R >>\nstartxref\n'+pdf.length+'\n%%EOF';
  await page.setInputFiles('#local-file',{name:'test.pdf',mimeType:'application/pdf',buffer:Buffer.from(pdf)});
  await page.waitForFunction(()=>document.querySelector('#file-preview canvas')||document.querySelector('.file-body').innerText.includes('Cannot display'));
  assert.equal(await page.locator('#file-preview canvas').count(),1,await page.innerText('.file-body'));
  await page.click('#file-preview button:text("Next")');
  await page.waitForSelector('canvas[aria-label="PDF page 2"]');
  assert.ok(await pdfRow.evaluate(row=>row.isConnected&&row.matches('.selected')));
  await page.click('#file-preview button[aria-label="Zoom in"]');
  await page.waitForFunction(()=>document.querySelector('#file-preview nav').innerText.includes('125%'));
  await page.click('#file-preview .file-top button');
  await page.click('#overview');
  await page.waitForSelector('#atlas');
  assert.equal(await page.locator('.activity-bars button').count(),12);
  await page.click('#resume');
  await page.waitForSelector('#reader .document-reading');
  await page.fill('#search','operations');
  await page.click('#list button');
  await page.getByRole('button',{name:'Edit source'}).click();
  await page.fill('#editor','# Architecture\n## Evidence\nLocal operations updated');
  // Block only the disposable index, keeping the document directory writable.
  const cache=await desktop.evaluate(({app})=>app.getPath('userData'));
  assert.equal(await fs.realpath(cache),await fs.realpath(profile));
  const indexes=path.join(profile,'indexes');
  await fs.rename(indexes,path.join(profile,'previous'));
  await fs.writeFile(indexes,'fault');
  await page.click('#save');
  await page.getByRole('button',{name:'Retry indexing'}).waitFor();
  assert.match(await fs.readFile(file,'utf8'),/updated$/);
  await fs.unlink(indexes);
  await page.getByRole('button',{name:'Retry indexing'}).click();
  await page.getByRole('button',{name:'Edit source'}).waitFor();
  assert.equal(await page.inputValue('#search'),'operations');
  await page.waitForSelector('#list .search-snippet');
  await page.click('#diagnostics summary');
  await page.waitForSelector('.has-errors');
  const stats=await page.evaluate(()=>window.workspace.diagnostics());
  assert.equal(stats.stages.save.attempts,1);
  assert.equal(stats.stages.index.failures,1);
  await fs.writeFile(path.join(root,'brief.pdf'),Buffer.from(pdf));
  await fs.writeFile(file,'---\nid: ADR-0001\ntitle: Architecture\n---\n# Architecture\n[Brief](brief.pdf)');
  await page.click('#refresh');
  await page.waitForSelector('#refresh:enabled');
  await page.fill('#search','SearchableEvidence');
  await page.waitForSelector('#list .search-snippet');
  const pdfRow=await page.waitForSelector('#list button');
  await pdfRow.click();
  await page.waitForSelector('canvas[aria-label="PDF page 2"]');
  assert.ok(await pdfRow.evaluate(row=>row.isConnected&&row.matches('.selected')));
  await page.keyboard.press('Escape');
  await page.waitForSelector('.connection-list .connection-row');
  const relation=await page.innerText('.connection-type');
  assert.match(relation,/cites ADR/);
  assert.match(relation,/PDF link/);
  await page.click('#overview');
  await page.click('.switches button:text("PDF")');
  assert.ok(await page.locator('.star').count()>0);
  await page.click('#settings');
  await page.check('#preferences input[value="ko"]');
  await page.keyboard.press('Escape');
  assert.equal(await page.innerText('#overview'),'홈');
  assert.equal(await page.innerText('.map-top h2'),'의사결정 지도');
  assert.equal(await page.innerText('#diagnostics summary'),'로컬 진단');
  await page.click('#settings');
  await page.check('#preferences input[value="en"]');
  await page.keyboard.press('Escape');
  assert.equal(await page.innerText('#overview'),'Home');
  if(process.env.UI_SMOKE_OUTPUT){
   await page.evaluate(()=>document.querySelector('main').scrollTop=0);
   await page.screenshot({path:path.join(process.env.UI_SMOKE_OUTPUT,'native.png')});
  }
  console.log('Electron search, recovery, PDF page lookup, relationships and language switching passed');
 }finally{
  if(desktop)await desktop.close();
  await fs.rm(tmp,{recursive:true,force:true});
 }
})().catch(error=>{console.error(error);process.exitCode=1;});
