const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const os=require('node:os');
const path=require('node:path');
const {loadWorkspace,searchWorkspace}=require('./core-bridge.cjs');
test('real CLI bridge indexes document text and refreshes edits/deletions',async()=>{
  const temp=await fs.mkdtemp(path.join(os.tmpdir(),'adr-search-bridge-'));
  const root=path.join(temp,'source'),indexPath=path.join(temp,'cache.sqlite');
  try{
    await fs.mkdir(root);await fs.writeFile(path.join(root,'a.md'),'# Choice\n## Evidence\n결제취소시 C++ -prefix fetchUserProfile');
    const first=await loadWorkspace(root,{summary:true,indexPath});
    assert.equal(first.search.available,true);
    for(const query of ['결제','C++','-prefix','user profile']){
      const result=await searchWorkspace(root,indexPath,{query});
      assert.equal(result.total,1);assert.equal(result.results[0].heading,'Evidence');
    }
    await fs.unlink(path.join(root,'a.md'));await loadWorkspace(root,{summary:true,indexPath});
    assert.equal((await searchWorkspace(root,indexPath,{query:'결제'})).total,0);
  }finally{await fs.rm(temp,{recursive:true,force:true});}
});
