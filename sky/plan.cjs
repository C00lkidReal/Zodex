const SYNONYMS={launch:'open',start:'open',switch:'focus',write:'type',type_text:'type',press_key:'press',key:'press',mouse_move:'move_mouse',send_message:'message',discord_message:'message',dm:'message',read_dm:'read_discord',read_message:'read_discord',call:'call_discord',hangup:'hangup_discord',searchfiles:'search_files',find_files:'search_files',youtube:'search_youtube',search:'search_web',web_search:'search_web',doubleclick:'double_click',rightclick:'right_click',sleep:'wait',copy_path:'copy_file',move:'move_file'}
const SHORTCUTS={copy:'Ctrl+C',paste:'Ctrl+V',cut:'Ctrl+X',undo:'Ctrl+Z',select_all:'Ctrl+A',selectall:'Ctrl+A'}
function resolveFriend(value){return String(value||'').trim()}
function normalizeAction(raw){
  let name=String(raw.name||'').trim().toLowerCase().replace(/[\s-]+/g,'_')
  if(SHORTCUTS[name])return {name:'hotkey',combo:SHORTCUTS[name]}
  if(SYNONYMS[name])name=SYNONYMS[name]
  if(name==='volume_up')return {name:'volume',direction:'up',amount:raw.amount}
  if(name==='volume_down')return {name:'volume',direction:'down',amount:raw.amount}
  if(name==='mute')return {name:'volume',direction:'mute'}
  if(['play','pause','next','previous','prev','playpause'].includes(name))return {name:'media',action:name}
  const out={...raw,name}
  if(name==='message'){out.friend=resolveFriend(raw.friend||raw.displayName||raw.user||'');out.text=raw.text==null?(raw.message==null?'':String(raw.message)):String(raw.text)}
  if(name==='read_discord'||name==='call_discord'){out.friend=resolveFriend(raw.friend||raw.displayName||raw.user||'')}
  if(name==='open_dm'||name==='discord_dm'){out.name='open_dm';out.friend=resolveFriend(raw.friend||raw.displayName||raw.user||'')}
  if(name==='search_files'){out.query=raw.query==null?(raw.text==null?'':String(raw.text)):String(raw.query)}
  if(name==='type')out.text=raw.text==null?'':String(raw.text)
  if(name==='press')out.key=String(raw.key||raw.keys||'')
  if(name==='hotkey')out.combo=String(raw.combo||raw.keys||'')
  if(name==='wait'){const s=Number(raw.seconds??raw.amount??1);out.seconds=Number.isFinite(s)?Math.min(30,Math.max(0,s)):1}
  if(name==='double_click'&&out.count==null)out.count=2
  if(name==='right_click')out.button='right'
  return out
}

function prepareActions(rawActions,toPhysical){
  const mapped=[]
  for(const raw of Array.isArray(rawActions)?rawActions:[]){
    if(!raw||typeof raw!=='object')continue
    const action=normalizeAction(raw)
    const point=Array.isArray(action.point)?action.point:null
    if(action.name==='click'||action.name==='double_click'||action.name==='right_click'||action.name==='move_mouse'){
      if(point&&typeof toPhysical==='function'){
        const phys=toPhysical(point)
        if(phys){action.x=phys.x;action.y=phys.y}
      }
    }
    if(action.name==='drag'){
      const from=Array.isArray(action.from)?action.from:(Array.isArray(action.from_point)?action.from_point:null)
      const to=Array.isArray(action.to)?action.to:(Array.isArray(action.to_point)?action.to_point:null)
      const p1=from&&typeof toPhysical==='function'?toPhysical(from):null
      const p2=to&&typeof toPhysical==='function'?toPhysical(to):null
      if(p1&&p2){action.x1=p1.x;action.y1=p1.y;action.x2=p2.x;action.y2=p2.y}
    }
    mapped.push(action)
  }
  const expanded=[]
  for(let i=0;i<mapped.length;i++){
    expanded.push(mapped[i])
    const next=mapped[i+1]
    if((mapped[i].name==='open'||mapped[i].name==='focus')&&next&&['type','press','hotkey'].includes(next.name)){
      expanded.push({name:'wait',seconds:0.35})
    }
  }
  return expanded
}

function actionLabel(action){
  const app=action.app||'app'
  switch(action.name){
    case 'open':return 'Opening '+app
    case 'focus':return 'Focusing '+app
    case 'close':return 'Closing '+app
    case 'minimize':return 'Minimizing '+app
    case 'maximize':return 'Maximizing '+app
    case 'open_url':return 'Opening link'
    case 'search_web':return 'Searching web'
    case 'search_youtube':return 'Searching YouTube'
    case 'message':return 'Messaging '+(action.friend||'Discord')
    case 'open_dm':return 'Opening chat with '+(action.friend||'Discord')
    case 'read_discord':return 'Reading Discord'
    case 'call_discord':return 'Calling '+(action.friend||'Discord')
    case 'hangup_discord':return 'Ending Discord call'
    case 'search_files':return 'Searching files'
    case 'restore':return 'Restoring '+(action.app||'window')
    case 'list_windows':return 'Checking open windows'
    case 'time':case 'date':case 'battery':return 'Checking'
    case 'create_file':return 'Creating file'
    case 'read_file':return 'Reading file'
    case 'list_folder':return 'Listing folder'
    case 'open_recycle_bin':return 'Opening Recycle Bin'
    case 'open_downloads':case 'open_documents':case 'open_desktop':case 'open_pictures':case 'open_music':case 'open_videos':case 'open_home':return 'Opening folder'
    case 'type':return 'Typing'
    case 'press':return 'Pressing '+(action.key||'key')
    case 'hotkey':return 'Pressing '+(action.combo||'hotkey')
    case 'click':return 'Clicking'
    case 'double_click':return 'Double-clicking'
    case 'right_click':return 'Right-clicking'
    case 'move_mouse':return 'Moving mouse'
    case 'drag':return 'Dragging'
    case 'scroll':return 'Scrolling'
    case 'volume':return 'Changing volume'
    case 'media':return 'Media '+(action.action||'')
    case 'clipboard_set':return 'Copying to clipboard'
    case 'clipboard_get':return 'Reading clipboard'
    case 'screenshot':return 'Taking screenshot'
    case 'lock':return 'Locking PC'
    case 'wait':return 'Waiting'
    case 'run':return 'Opening '+(action.command||'app')
    case 'open_explorer':return 'Opening Explorer'
    case 'create_folder':return 'Creating folder'
    case 'rename':return 'Renaming'
    case 'move_file':return 'Moving file'
    case 'copy_file':return 'Copying file'
    case 'delete_file':return 'Deleting'
    default:return 'Working'
  }
}

module.exports={normalizeAction,prepareActions,actionLabel}
