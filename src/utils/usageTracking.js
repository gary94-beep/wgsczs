// Logging is deliberately independent of business requests and never blocks them.
export function createUsageTracker(send, {delay=150, schedule=setTimeout, cancel=clearTimeout, onError=()=>{}}={}) {
 let current=null, queue=[], timer=null, opened=false
 function flush(){
  timer=null
  const batch=queue.splice(0,20),session=current
  if(!session || !batch.length)return Promise.resolve()
  if(queue.length)timer=schedule(flush,delay)
  return Promise.resolve().then(()=>send(batch,session.token,session.user)).catch(onError)
 }
 function record(action_type,module_name){
  if(!current)return
  if(queue.length>=100)return
  queue.push({action_type,module_name})
  if(timer===null)timer=schedule(flush,delay)
 }
 return {
  start({token,user,login=false}){
   if(current?.token!==token || current?.user.phone!==user.phone){this.reset();current={token,user:{...user}}}
   if(login)record('登录','登录')
   if(!opened){opened=true;record('打开应用','工作台')}
  },
  record,flush,
  reset(){if(timer!==null)cancel(timer);timer=null;queue=[];current=null;opened=false}
 }
}

export function notifyUsageExport(moduleName){
 if(typeof window!=='undefined')window.dispatchEvent(new CustomEvent('wgsc-usage-export',{detail:{moduleName}}))
}
