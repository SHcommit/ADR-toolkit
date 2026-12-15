const {app,BrowserWindow,dialog,ipcMain,session}=require('electron');
const path=require('node:path');
const {loadWorkspace,saveRecord,moveRecord,readRecord}=require('./workspace.cjs');
let root;
const {Worker}=require('node:worker_threads');
function scan(){return new Promise((resolve,reject)=>{const worker=new Worker(path.join(__dirname,'scan-worker.cjs'),{workerData:root});const timer=setTimeout(()=>{worker.terminate();reject(Error('Scan timed out after 60 seconds'));},60000);worker.once('message',result=>{clearTimeout(timer);result.error?reject(Error(result.error)):resolve(result);});worker.once('error',e=>{clearTimeout(timer);reject(e);});});}
app.whenReady().then(()=>{
  session.defaultSession.setPermissionRequestHandler((_w,_p,callback)=>callback(false));
  const win=new BrowserWindow({width:1440,height:940,webPreferences:{preload:path.join(__dirname,'preload.cjs'),contextIsolation:true,nodeIntegration:false,sandbox:true}});
  win.webContents.setWindowOpenHandler(()=>({action:'deny'}));
  win.webContents.on('will-navigate',event=>event.preventDefault());
  ipcMain.handle('workspace:open',async()=>{
    const result=await dialog.showOpenDialog(win,{properties:['openDirectory']});
    if(result.canceled)return null;
    root=result.filePaths[0]; return scan();
  });
  ipcMain.handle('workspace:refresh',()=>root?scan():null);
  ipcMain.handle('workspace:save',(_event,payload)=>{if(!root)throw Error('Open a workspace first');return saveRecord(root,payload.path,payload.expected,payload.body).then(()=>scan());});
  ipcMain.handle('workspace:move',(_event,payload)=>{if(!root)throw Error('Open a workspace first');return moveRecord(root,payload.path,payload.destination,payload.expected).then(()=>scan());});
  ipcMain.handle('workspace:read',(_event,relative)=>{if(!root)throw Error('Open a workspace first');return readRecord(root,relative);});
  win.loadFile(path.join(__dirname,'dist/index.html'));
});
app.on('window-all-closed',()=>app.quit());
