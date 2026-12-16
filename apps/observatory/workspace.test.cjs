const {test}=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs/promises');const os=require('node:os');const path=require('node:path');const {loadWorkspace}=require('./workspace.cjs');
test('lifecycle refusal leaves original bytes unchanged and malformed metadata emits warnings',async()=>{
  const {saveRecord}=require('./workspace.cjs');
  const root=await fs.mkdtemp(path.join(os.tmpdir(),'adr-protected-'));
  try {
    const original='---\nid: ADR-0001\nstatus: proposed\n---\n# Choice';
    await fs.writeFile(path.join(root,'a.md'),original);
    await assert.rejects(saveRecord(root,'a.md',original,original.replace('proposed','accepted')),/Protected ADR field/);
    assert.equal(await fs.readFile(path.join(root,'a.md'),'utf8'),original);
    await fs.writeFile(path.join(root,'b.md'),'---\nid: ADR-0002\nrelated: [ADR-0001]\n---\n# Imported');
    const workspace=await loadWorkspace(root,{summary:true});
    assert.equal(workspace.edges.length,0);
    assert.ok(workspace.warnings.some(w=>w.includes('Unsupported YAML value')));
    assert.equal(workspace.records.find(r=>r.path==='b.md').status,'Unspecified');
  } finally {await fs.rm(root,{recursive:true,force:true});}
});
test('desktop mutation refresh can be skipped and default returns lazy summaries',async()=>{
  const {saveRecord,moveRecord}=require('./workspace.cjs');
  const root=await fs.mkdtemp(path.join(os.tmpdir(),'adr-summary-'));
  try {
    await fs.writeFile(path.join(root,'a.md'),'# Original');
    assert.equal(await saveRecord(root,'a.md','# Original','# Updated',{refresh:false}),null);
    assert.equal(await fs.readFile(path.join(root,'a.md'),'utf8'),'# Updated');
    const result=await moveRecord(root,'a.md','module/a.md','# Updated');
    assert.equal(result.records[0].path,path.join('module','a.md'));
    assert.equal('body' in result.records[0],false);
  } finally {await fs.rm(root,{recursive:true,force:true});}
});
test('nested freeform records, duplicate identities, missing links and symlink exclusion',async()=>{const root=await fs.mkdtemp(path.join(os.tmpdir(),'adr-view-'));try{await fs.mkdir(path.join(root,'platform'));await fs.writeFile(path.join(root,'platform','choice.md'),'# Context without a template\n\nA long explanation.');await fs.writeFile(path.join(root,'one.md'),'---\nid: ADR-0001\nrelated:\n  - ADR-9999\n---\n# First');await fs.writeFile(path.join(root,'two.md'),'---\nid: ADR-0001\n---\n# Duplicate');await fs.symlink(os.tmpdir(),path.join(root,'outside'),process.platform==='win32'?'junction':'dir');const result=await loadWorkspace(root);assert.equal(result.records.length,3);assert.ok(result.records.some(r=>r.folder==='platform'&&r.status==='Unspecified'));assert.ok(result.warnings.some(w=>w.includes('Duplicate ID')));assert.ok(result.warnings.some(w=>w.includes('Missing target')));}finally{await fs.rm(root,{recursive:true,force:true});}});
test('save detects conflicts and move refuses overwrite and escapes',async()=>{const {saveRecord,moveRecord}=require('./workspace.cjs');const root=await fs.mkdtemp(path.join(os.tmpdir(),'adr-edit-'));try{await fs.writeFile(path.join(root,'a.md'),'# Original');await assert.rejects(saveRecord(root,'a.md','stale','# Edit'),/changed/);await saveRecord(root,'a.md','# Original','# Edited');await assert.rejects(moveRecord(root,'a.md','../escape.md','# Edited'),/escapes/);await fs.writeFile(path.join(root,'b.md'),'keep');await assert.rejects(moveRecord(root,'a.md','b.md','# Edited'));await moveRecord(root,'a.md','platform/a.md','# Edited');assert.equal(await fs.readFile(path.join(root,'platform/a.md'),'utf8'),'# Edited');assert.equal(await fs.readFile(path.join(root,'b.md'),'utf8'),'keep');}finally{await fs.rm(root,{recursive:true,force:true});}});
test('5001 records summary scan',async()=>{const root=await fs.mkdtemp(path.join(os.tmpdir(),'adr-scale-'));try{for(let m=0;m<10;m++){const dir=path.join(root,'module-'+m);await fs.mkdir(dir);for(let i=m;i<5001;i+=10)await fs.writeFile(path.join(dir,i+'.md'),`---\nid: ADR-${i}\nrelated:\n  - ADR-${(i+1)%5001}\n---\n# Decision ${i}\n${'Evidence '.repeat(100)}`);}const start=performance.now();const result=await loadWorkspace(root,{summary:true,indexPath:root+'.sqlite'});assert.equal(result.records.length,5001);assert.equal(result.edges.length,5001);assert.ok(result.records.every(r=>!('body'in r)));assert.equal(new Set(result.records.map(r=>r.module)).size,10);const found=await require('./core-bridge.cjs').searchWorkspace(root,root+'.sqlite',{query:'Evidence'});assert.equal(found.total,5001);assert.equal(found.results.length,50);console.log(JSON.stringify({documents:5001,indexAndQueryMs:Math.round(performance.now()-start),payloadBytes:Buffer.byteLength(JSON.stringify(result))}));}finally{await fs.rm(root,{recursive:true,force:true});for(const extra of ['', '-wal', '-shm'])await fs.rm(root+'.sqlite'+extra,{force:true});}});

test('resolve ADR directory before scanning project files',async()=>{
 const {decisionFolder}=require('./workspace.cjs');
 const tmp=await fs.mkdtemp(path.join(os.tmpdir(),'adr-root-'));
 try{
  const base=await fs.realpath(tmp);
  await fs.mkdir(path.join(base,'docs','decisions'),{recursive:true});
  assert.equal(await decisionFolder(base),path.join(base,'docs','decisions'));
  const config=path.join(base,'.adr-toolkit.json');
  await fs.mkdir(path.join(base,'custom'));
  await fs.writeFile(config,JSON.stringify({adr_dir:'custom'}));
  assert.equal(await decisionFolder(base),path.join(base,'custom'));
  await fs.writeFile(config,JSON.stringify({adr_dir:'../escape'}));
  await assert.rejects(decisionFolder(base),/relative/);
 }finally{await fs.rm(tmp,{recursive:true,force:true});}
});
