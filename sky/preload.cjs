const {contextBridge,ipcRenderer}=require('electron')
contextBridge.exposeInMainWorld('sky',{
  send:(action,data)=>ipcRenderer.send('sky-action',action,data),
  state:callback=>ipcRenderer.on('sky-state',(_,state,text,prefs)=>callback(state,text,prefs)),
  stop:callback=>ipcRenderer.on('sky-stop',()=>callback())
})
