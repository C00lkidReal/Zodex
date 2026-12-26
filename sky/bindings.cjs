const fs=require('node:fs')
module.exports=(registry,file,handlers)=>{
  const defaults={voice:'Control+Space',screen:'Control+Alt+Space'}
  const valid=value=>typeof value==='string'&&(!value||/^(Control|Alt|Control\+Shift|Alt\+Shift|Control\+Alt|Control\+Alt\+Shift)\+(Space|[A-Z0-9]|F[1-9]|F1[0-2])$/.test(value))
  const saved={...defaults},active={}
  let stored={}
  try{stored=JSON.parse(fs.readFileSync(file,'utf8'))}catch{}
  function register(name,key){
    if(!key)return true
    try{return !registry.isRegistered(key)&&registry.register(key,handlers[name])}catch{return false}
  }
  for(const name of Object.keys(defaults)){
    if(valid(stored?.[name]))saved[name]=stored[name]
    active[name]=register(name,saved[name])?saved[name]:''
  }
  const state=error=>({saved:{...saved},active:{...active},error})
  return data=>{
    if(!data)return state()
    const name=data.name
    if(typeof name!=='string'||!Object.hasOwn(defaults,name))return state('Unknown shortcut.')
    const key=data.reset?defaults[name]:data.key
    if(!valid(key))return state('Invalid shortcut.')
    if(key&&key===saved[name==='voice'?'screen':'voice'])return state('Already assigned to Skydive.')
    const old=active[name]
    if(key===old&&key===saved[name])return state()
    if(!register(name,key))return state('Shortcut unavailable. Try another combination.')
    try{
      fs.writeFileSync(file+'.tmp',JSON.stringify({...saved,[name]:key}))
      fs.renameSync(file+'.tmp',file)
    }catch{
      if(key)registry.unregister(key)
      return state('Could not save shortcut.')
    }
    if(old)registry.unregister(old)
    active[name]=saved[name]=key
    return state()
  }
}
