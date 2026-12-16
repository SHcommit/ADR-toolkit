const {contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('workspace',{read:relative=>ipcRenderer.invoke('workspace:read',relative),save:payload=>ipcRenderer.invoke('workspace:save',payload),move:payload=>ipcRenderer.invoke('workspace:move',payload),open:()=>ipcRenderer.invoke('workspace:open'),refresh:()=>ipcRenderer.invoke('workspace:refresh')});
