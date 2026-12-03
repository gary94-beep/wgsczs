import {isMock,postHandle2} from './client.js'
const servicecode=import.meta.env.VITE_COMMON_SERVICE_CODE
const demoKey='wgsc-usage-log-demo-v1'
function demoRows(){try{return JSON.parse(localStorage.getItem(demoKey)||'[]')}catch{return []}}
function clock(){return new Date(Date.now()+8*3600000).toISOString().slice(0,19).replace('T',' ')}
async function request(funCode,params,token,recording=false){
 if(!servicecode)throw new Error('使用日志网关未配置，请检查通用网关配置')
 return postHandle2('ability_customize',{servicecode,token,params:{...params,funCode,token}},{timeoutMs:recording?6000:60000,requestToken:token,dispatchAuthExpired:!recording})
}
export async function recordUsageEvents(events,token,user){
 if(isMock){
  const rows=demoRows(),now=clock();let id=Number(rows.at(-1)?.id||0)
  rows.push(...events.map(e=>({...e,id:++id,user_phone:user.phone,user_name:user.name,action_time:now})))
  try{localStorage.setItem(demoKey,JSON.stringify(rows.slice(-10000)))}catch{}
  return {recorded:events.length}
 }
 return request('wgsc_recordUsage',{events:JSON.stringify(events)},token,true)
}
export async function fetchUsagePage(params,token,user){
 if(user?.isSuperAdmin!==true)throw new Error('仅超级管理员可导出使用日志')
 if(isMock){
  const rows=demoRows().filter(r=>r.action_time.slice(0,10)>=params.startDate&&r.action_time.slice(0,10)<=params.endDate&&(!params.phone||r.user_phone===params.phone))
  const snapshot=params.snapshot??Math.max(0,...rows.map(r=>r.id)),matched=rows.filter(r=>r.id<=snapshot),after=matched.filter(r=>r.id>(params.cursor||0)).slice(0,500)
  return {rows:after,total:matched.length,snapshot,nextCursor:after.at(-1)?.id||params.cursor||0,hasMore:matched.some(r=>r.id>(after.at(-1)?.id||params.cursor||0)),demo:true}
 }
 const {phone,...rest}=params
 return request('wgsc_exportUsageLogs',{...rest,filterPhone:phone||''},token)
}
