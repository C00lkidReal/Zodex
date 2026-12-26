const {spawn}=require('child_process')
const path=require('path')
const root=path.resolve(__dirname,'..')
let worker,pending,idleTimer
function releaseIdleWorker(){
  clearTimeout(idleTimer)
  if(worker&&!pending)idleTimer=setTimeout(()=>{
    if(!pending){worker?.kill();worker=null}
  },90000).unref()
}
function start(){
  clearTimeout(idleTimer)
  if(worker)return
  const proc=worker=spawn(process.env.SKY_PYTHON||'python',['-B',path.join(__dirname,'speech.py')],{cwd:root,windowsHide:true})
  proc.stderr.resume()
  const fail=()=>{
    if(worker!==proc)return
    worker=null
    pending?.reject(Error('Speech worker stopped'))
    pending=null
  }
  proc.on('error',fail).on('close',fail)
  proc.stdin.on('error',fail)
  require('readline').createInterface({input:proc.stdout}).on('line',line=>{
    if(worker!==proc||line==='ready'||!pending)return
    try{
      const result=JSON.parse(line)
      if(typeof result==='string')pending.resolve(result)
      else pending.reject(Error('Recognition failed'))
    }catch(error){pending.reject(error)}
    pending=null
  })
}
function cancel(){
  if(!pending)return
  const proc=worker
  worker=null
  pending.reject(Error('Recognition cancelled'))
  pending=null
  proc?.kill()
}
function transcribe(bytes,language){
  cancel()
  start()
  let timer
  return new Promise((resolve,reject)=>{
    pending={resolve,reject}
    timer=setTimeout(cancel,bytes.length>640000?45000:30000)
    worker.stdin.write(JSON.stringify({language,pcm:Buffer.from(bytes).toString('base64')})+'\n')
  }).finally(()=>{clearTimeout(timer);releaseIdleWorker()})
}
module.exports={start,transcribe,cancel,stop:()=>worker?.kill()}
