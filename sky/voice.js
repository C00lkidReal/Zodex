let capture
const isInput=device=>device.kind==='audioinput'&&device.deviceId&&!['default','communications'].includes(device.deviceId)
async function inputDevices(){
  try{return (await navigator.mediaDevices.enumerateDevices()).filter(isInput)}catch{return[]}
}
function pickUsb(inputs){
  const usb=inputs.filter(device=>/usb/i.test(device.label))
  return usb.find(device=>/\b5\s*-?\s*USB|USB\s*5\b/i.test(device.label))||(usb.length===1?usb[0]:null)
}
async function findUsbInput(){
  const selected=pickUsb(await inputDevices())
  return selected?{deviceId:selected.deviceId,label:selected.label}:null
}
async function listMicrophones(){
  let stream
  try{stream=await navigator.mediaDevices.getUserMedia({audio:true})}catch{}
  try{
    return (await navigator.mediaDevices.enumerateDevices()).filter(device=>device.kind==='audioinput').map(({deviceId,label})=>({deviceId,label}))
  }finally{stream?.getTracks().forEach(track=>track.stop())}
}
async function chooseMicrophone(prefs){
  const inputs=await inputDevices()
  const norm=value=>String(value||'').trim().toLowerCase()
  let selected=prefs?.deviceId?inputs.find(device=>device.deviceId===prefs.deviceId):null
  if(!selected&&prefs?.label){
    const wanted=norm(prefs.label)
    selected=inputs.find(device=>norm(device.label)===wanted)||inputs.find(device=>{const label=norm(device.label);return label&&(label.includes(wanted)||wanted.includes(label))})
  }
  if(!selected&&(prefs?.preferUsb||prefs?.deviceId))selected=pickUsb(inputs)
  return {selected,inputs}
}
function release(){
  const session=capture
  capture=null
  clearTimeout(session?.timeout)
  session?.stream?.getTracks().forEach(track=>track.stop())
  session?.context?.close()
  return session
}
function finish(){
  const session=release()
  if(!session)return
  if(session.voiced<5)return sky.send('error','No speech detected')
  const bytes=new Uint8Array(session.frames.length*640)
  session.frames.forEach((frame,index)=>bytes.set(frame,index*640))
  sky.send('audio',bytes)
}
async function listen(prefs){
  const session=capture={frames:[],voiced:0,last:0}
  try{
    session.timeout=setTimeout(finish,65000)
    const {selected}=await chooseMicrophone(prefs)
    if(capture!==session)return
    if(selected&&(selected.deviceId!==prefs?.deviceId||selected.label!==prefs?.label))sky.send('mic',{deviceId:selected.deviceId,label:selected.label})
    const constraints={channelCount:1,autoGainControl:true,echoCancellation:true,noiseSuppression:true}
    let stream
    try{
      stream=await navigator.mediaDevices.getUserMedia({audio:selected?{...constraints,deviceId:{exact:selected.deviceId}}:constraints})
    }catch(error){
      if(!selected||error.name!=='OverconstrainedError')throw error
      stream=await navigator.mediaDevices.getUserMedia({audio:constraints})
    }
    if(capture!==session)return stream.getTracks().forEach(track=>track.stop())
    session.stream=stream
    const context=session.context=new AudioContext({sampleRate:16000})
    await context.resume()
    await context.audioWorklet.addModule('audio.js')
    if(capture!==session)return
    const pcm=new AudioWorkletNode(context,'pcm')
    pcm.port.onmessage=({data})=>{
      if(capture!==session)return
      const count=session.frames.push(new Uint8Array(data))
      let energy=0
      for(const sample of new Int16Array(data))energy+=sample*sample
      const rms=Math.sqrt(energy/320)
      const el=document.querySelector('img')
  if(el)el.style.scale=1+Math.min(.16,rms/10000)
      if(rms>125){session.last=count;session.voiced++}
      if(count>=3000||(session.voiced>=8?count-session.last>26:count>600))finish()
    }
    context.createMediaStreamSource(stream).connect(pcm).connect(context.destination)
  }catch(error){if(capture===session){release();sky.send('error',({OverconstrainedError:'Select another microphone in Zylo settings',NotAllowedError:'Allow microphone access in Windows settings',NotReadableError:'Microphone is busy',NotFoundError:'No microphone found'})[error.name]||'Audio error: '+error.name)}}
}
sky.state((state,text,prefs)=>{
  release()
  document.body.dataset.state=state
  const label=document.querySelector('span')
  label.textContent=text
  label.animate([{opacity:.25},{opacity:1}],{duration:180})
  const img=document.querySelector('img')
  if(img)img.style.scale=1
  if(state==='listening')listen(prefs)
})
sky.stop(finish)
document.querySelector('button').onclick=()=>capture?finish():sky.send('close')
