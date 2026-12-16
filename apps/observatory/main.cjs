const {app,BrowserWindow,dialog,ipcMain,session}=require('electron');
const path=require('node:path');
const fs=require('node:fs/promises');
const {createHash}=require('node:crypto');
const {saveRecord,moveRecord,readRecord,readPDF,decisionFolder}=require('./workspace.cjs');
const {loadWorkspace,searchWorkspace,planMove}=require('./core-bridge.cjs');
let root;
const {exclusive, measure, snapshot}=require('./diagnostics.cjs').createDiagnostics();
let recovery;
async function commit(method,payload) {
  const directory=requireWorkspace(payload);
  const {path:source,expected,body,destination}=payload;
  await measure(method,()=>method==='save'
    ? saveRecord(directory,source,expected,body,{refresh:false})
    : moveRecord(directory,source,destination,expected,{refresh:false}));
  try { return await scan(directory); }
  catch(error) {
    recovery={committed:method,path:method==='move'?destination:source,indexError:error.message};
    return recovery;
  }
}
function cacheFor(directory){return path.join(app.getPath('userData'),'indexes',createHash('sha256').update(process.platform==='win32'?directory.toLowerCase():directory).digest('hex')+'.sqlite');}
async function scan(directory=root){return measure('index',async()=>{const canonical=await fs.realpath(directory);const loaded=await loadWorkspace(canonical,{summary:true,indexPath:cacheFor(canonical)});
  loaded.gitDays=await require('./workspace.cjs').gitDays(canonical,loaded.records);
  return loaded;});}
function requireWorkspace(payload){if(recovery)throw Error("Refresh the index before continuing.");if(!root||payload?.root!==root)throw Error('Workspace changed. Reopen the document before continuing.');return root;}
app.whenReady().then(()=>{
  session.defaultSession.setPermissionRequestHandler((_w,_p,callback)=>callback(false));
  const win=new BrowserWindow({width:1440,height:940,backgroundColor:'#0c0d11',webPreferences:{preload:path.join(__dirname,'preload.cjs'),contextIsolation:true,nodeIntegration:false,sandbox:true}});
  win.webContents.setWindowOpenHandler(()=>({action:'deny'}));
  win.webContents.on('will-navigate',event=>event.preventDefault());
  let watcher,changeTimer;
  function stopWatching(){
    if(changeTimer)clearTimeout(changeTimer);
    watcher?.close();
    watcher=null;
  }
  function watchWorkspace(directory){
    stopWatching();
    if(!['darwin','win32'].includes(process.platform)||!win.webContents.send)return false;
    try{
      const current=require('node:fs').watch(directory,{recursive:true,persistent:false},(_event,file)=>{
        if(current!==watcher||!file||!/\.(md|pdf)$/i.test(file))return;
        if(file.split(/[\\/]/).some(part=>part.startsWith('.')||part==='node_modules'))return;
        if(changeTimer)clearTimeout(changeTimer);
        changeTimer=setTimeout(()=>{
          if(current===watcher&&!win.isDestroyed())win.webContents.send('workspace:changed',directory,true);
        },650);
      });
      watcher=current;
      current.on('error',()=>{
        if(current!==watcher)return;
        stopWatching();
        if(!win.isDestroyed())win.webContents.send('workspace:changed',directory,false);
      });
      return true;
    }catch{return false;}
  }
  win.once?.('closed',stopWatching);
  ipcMain.handle('workspace:diagnostics',snapshot);
  async function openFolder(directory,exact=false){
    const loaded=await scan(exact?directory:await decisionFolder(directory));
    loaded.project=path.basename(directory);
    recovery=null;
    root=loaded.root;
    loaded.watching=watchWorkspace(root);
    return loaded;
  }
  const initial=!app.isPackaged&&process.argv.find(arg=>arg.startsWith('--adr-folder='));
  ipcMain.handle('workspace:initial',()=>exclusive(()=>!root&&initial?openFolder(initial.slice(13)):null));
  ipcMain.handle('workspace:open',(_event,exact)=>exclusive(async()=>{
    const result=await dialog.showOpenDialog(win,{properties:['openDirectory']});
    if(result.canceled)return null;
    return openFolder(result.filePaths[0],exact===true);
  }));
  ipcMain.handle('workspace:refresh',()=>exclusive(async()=>{
    if(!root)return null;
    const loaded=await scan();
    recovery=null;
    return loaded;
  }));
  for(const method of ['save','move']){
    ipcMain.handle('workspace:'+method,(_event,payload)=>exclusive(()=>commit(method,payload)));
  }
  ipcMain.handle('workspace:read',(_event,payload)=>exclusive(()=>measure('read',async()=>{const directory=requireWorkspace(payload);const body=await (/\.pdf$/i.test(payload.path)?readPDF:readRecord)(directory,payload.path);if(payload.contentHash&&createHash('sha256').update(body).digest('hex')!==payload.contentHash)throw Error('Document changed since indexing. Refresh files before reading this result.');return body;})));
  ipcMain.handle('workspace:search',(_event,payload)=>exclusive(()=>measure('search',()=>{const directory=requireWorkspace(payload);return searchWorkspace(directory,cacheFor(directory),payload);})));
  ipcMain.handle('workspace:move-plan',(_event,payload)=>exclusive(()=>measure('preview',()=>planMove(requireWorkspace(payload),payload.path,payload.destination))));
  win.loadFile(path.join(__dirname,'dist/index.html'));
});
app.on('window-all-closed',()=>app.quit());
