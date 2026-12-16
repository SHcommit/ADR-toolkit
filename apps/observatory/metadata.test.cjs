const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const os=require('node:os');
const path=require('node:path');
const {loadWorkspace,validateDocument}=require('./core-bridge.cjs');
for(const fixture of require('./metadata-contract.json'))test(fixture.name,async()=>{
  const root=await fs.mkdtemp(path.join(os.tmpdir(),'adr-core-contract-'));
  try{
    await fs.writeFile(path.join(root,'a.md'),fixture.text);
    const result=await loadWorkspace(root,{summary:true});
    assert.deepEqual(result.records[0].metadata,fixture.expected);
    assert.equal(result.warnings.filter(w=>w.includes('Metadata requires review')).length,0);
  }finally{await fs.rm(root,{recursive:true,force:true});}
});
test('Python core guards lifecycle fields and preserves unsupported imported headers',async()=>{
  const original='---\nid: ADR-0001\nstatus: proposed\n---\n# Choice';
  await assert.rejects(validateDocument(os.tmpdir(),original,original.replace('proposed','accepted')),/Protected ADR field/);
  const imported='---\ntags: [auth, security]\n---\n# Before';
  assert.equal((await validateDocument(os.tmpdir(),imported,imported.replace('# Before','# After'))).valid,true);
  await assert.rejects(validateDocument(os.tmpdir(),imported,imported.replace('auth','payment')),/Unsupported metadata/);
});
