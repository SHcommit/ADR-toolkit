const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const os=require('node:os');
const path=require('node:path');
const vm=require('node:vm');

test('main IPC reaches Python search/validation and refuses stale source/workspace',async()=>{
  const temp=await fs.mkdtemp(path.join(os.tmpdir(),'adr-ipc-'));
  const root=path.join(temp,'source');await fs.mkdir(root);
  await fs.writeFile(path.join(root,'a.md'),'# Choice\n## Evidence\n결제 재시도');
  const handlers=new Map();let ready;
  const electron={app:{whenReady:()=>({then:fn=>{ready=Promise.resolve().then(fn);}}),
    getPath:()=>path.join(temp,'app-cache'),on:()=>{},quit:()=>{}},
    BrowserWindow:class{webContents={setWindowOpenHandler(){},on(){}};loadFile(){}},
    dialog:{showOpenDialog:async()=>({canceled:false,filePaths:[root]})},
    session:{defaultSession:{setPermissionRequestHandler(){}}},
    ipcMain:{handle:(name,fn)=>handlers.set(name,fn)}};
  try{
    const code=await fs.readFile(path.join(__dirname,'main.cjs'),'utf8');
    const bridge=require('./core-bridge.cjs');
    let failIndex=false;
    const injected={...bridge,loadWorkspace(...args){
      if(failIndex)throw Error('Simulated index fault');
      return bridge.loadWorkspace(...args);
    }};
    vm.runInNewContext(code,{require:name=>name==='electron'?electron:name==='./core-bridge.cjs'?injected:require(name),__dirname,Promise,process});
    await ready;
    const call=(name,payload)=>handlers.get('workspace:'+name)({},payload);
    const opened=await call('open');
    const result=await call('search',{root:opened.root,query:'결제'});
    assert.equal(result.total,1);assert.equal(result.results[0].line,2);
    const hit=result.results[0];
    assert.ok((await call('read',{root:opened.root,...hit})).includes('재시도'));
    await fs.writeFile(path.join(root,'a.md'),'# Changed on disk');
    await assert.rejects(call('read',{root:opened.root,...hit}),/changed since indexing/);
    await assert.rejects(call('read',{root:'wrong',path:'a.md'}),/Workspace changed/);
    const refreshed=await call('refresh');
    assert.equal((await call('search',{root:opened.root,query:'결제'})).total,0);
    failIndex=true;
    const saved=await call('save',{root:refreshed.root,path:'a.md',expected:'# Changed on disk',body:'# Revised'});
    assert.equal(saved.committed,'save');
    assert.equal(await fs.readFile(path.join(root,'a.md'),'utf8'),'# Revised');
    await assert.rejects(call('search',{root:opened.root,query:'private text'}),/Refresh/);
    await assert.rejects(call('refresh'),/Simulated/);
    failIndex=false;
    await call('refresh');
    const plan=await call('move-plan',{root:refreshed.root,path:'a.md',destination:'module/a.md'});
    assert.equal(plan.canMove,true);
    failIndex=true;
    const moved=await call('move',{root:refreshed.root,path:'a.md',destination:'module/a.md',expected:'# Revised'});
    assert.equal(moved.committed,'move');
    failIndex=false;
    await call('refresh');
    const stats=await call('diagnostics');
    assert.equal(stats.stages.save.attempts,1);
    assert.equal(stats.stages.move.attempts,1);
    assert.equal(stats.stages.index.failures,3);
    assert.equal(stats.stages.search.failures,1);
    assert.equal(stats.waiting,0);
    assert.ok(!JSON.stringify(stats).includes('private text'));
    assert.equal((await call('search',{root:opened.root,query:'Revised'})).results[0].path,'module/a.md');
    assert.equal(await fs.readFile(path.join(root,'module/a.md'),'utf8'),'# Revised');
  }finally{await fs.rm(temp,{recursive:true,force:true});}
});
