const {contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('workspace',{
  initial:()=>ipcRenderer.invoke('workspace:initial'),
  onChange:callback=>ipcRenderer.on('workspace:changed',(_event,root,active)=>callback(root,active)),
  diagnostics:()=>ipcRenderer.invoke('workspace:diagnostics'),movePlan:payload=>ipcRenderer.invoke('workspace:move-plan',payload),search:payload=>ipcRenderer.invoke('workspace:search',payload),read:payload=>ipcRenderer.invoke('workspace:read',payload),save:payload=>ipcRenderer.invoke('workspace:save',payload),move:payload=>ipcRenderer.invoke('workspace:move',payload),exact:()=>ipcRenderer.invoke('workspace:open',true),open:()=>ipcRenderer.invoke('workspace:open'),refresh:()=>ipcRenderer.invoke('workspace:refresh')});
