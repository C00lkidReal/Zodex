const {ipcRenderer,contextBridge}=require('electron')
if(process.isMainFrame&&location.protocol==='app:')contextBridge.exposeInMainWorld('skyVoice',{
  control:(action,data)=>ipcRenderer.invoke('sky-control',action,data),
  onOpen:callback=>{
    ipcRenderer.on('sky-open',()=>callback())
    ipcRenderer.invoke('sky-control','open-ready')
  },
  transcript:callback=>ipcRenderer.on('sky-transcript',(_,text)=>callback(text))
})
