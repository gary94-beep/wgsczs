import {ensureXlsx} from './imports/helpers.js'
export async function collectUsageLogs(query,filters){
 const rows=[];let cursor=0,snapshot,total
 for(let page=0;page<201;page++){
  const data=await query({...filters,cursor,...(snapshot===undefined?{}:{snapshot})})
  if(!Array.isArray(data.rows)||!Number.isSafeInteger(Number(data.total))||Number(data.total)<0||!Number.isSafeInteger(Number(data.snapshot)))throw new Error('使用日志返回格式异常')
  if(snapshot===undefined){snapshot=Number(data.snapshot);total=Number(data.total);if(total>100000)throw new Error('日志超过10万条，请缩小日期或账号范围后导出')}
  if(Number(data.snapshot)!==snapshot||Number(data.total)!==total)throw new Error('日志数据已变化，请重新导出')
  for(const r of data.rows){const id=Number(r.id);if(!Number.isSafeInteger(id)||id<=cursor||id>snapshot)throw new Error('日志分页顺序异常');cursor=id;rows.push(r)}
  if(Number(data.nextCursor)!==cursor)throw new Error('日志分页游标异常')
  if(!data.hasMore){if(rows.length!==total)throw new Error('日志记录不完整，请重新导出');return rows}
  if(!data.rows.length)throw new Error('日志分页为空，已停止导出')
 }
 throw new Error('日志过多，请缩小日期范围')
}
export function usageLogSheets(rows,filters,demo=false){
 const people=new Map()
 for(const r of rows){
  const key=String(r.user_phone),p=people.get(key)||{phone:key,name:r.user_name||'',登录:0,打开应用:0,进入模块:0,导出:0,days:new Set(),modules:new Set(),last:''}
  if(Object.hasOwn(p,r.action_type))p[r.action_type]++
  if(['打开应用','进入模块'].includes(r.action_type))p.days.add(String(r.action_time).slice(0,10))
  if(r.action_type==='进入模块')p.modules.add(r.module_name)
  if(String(r.action_time)>=p.last){p.last=String(r.action_time);p.name=r.user_name||p.name}
  people.set(key,p)
 }
 return [
  {name:'账号汇总',rows:[['手机号','姓名','登录次数','打开应用次数','模块访问次数','导出次数','使用天数','最近操作时间','使用过的模块'],...[...people.values()].map(p=>[p.phone,p.name,p.登录,p.打开应用,p.进入模块,p.导出,p.days.size,p.last,[...p.modules].join('、')])]},
  {name:'操作明细',rows:[['编号','手机号','姓名','操作类型','模块名称','操作时间'],...rows.map(r=>[r.id,String(r.user_phone),r.user_name||'',r.action_type,r.module_name,String(r.action_time)])]},
  {name:'统计说明',rows:[['项目','说明'],['日期范围',`${filters.startDate} 至 ${filters.endDate}（北京时间，含首尾日）`],['账号筛选',filters.phone||'全部账号'],['数据性质',demo?'本机演示日志，不代表平台数据':'平台使用日志'],['登录次数','完成登录认证；恢复已保存的登录状态不重复算登录'],['使用天数','有打开应用或进入模块记录的日期去重'],['导出次数','文件已生成并触发下载，不代表用户已保存文件'],['历史范围','仅包含日志启用后成功写入的记录'],['字段范围','简版表仅保存手机号、姓名和操作，不含组织历史快照'],['本次导出','本次导出日志的操作在完成后记录，不包含在本文件中']]}]
}
export async function downloadUsageLogs(query,filters,demo=false,isCurrent=()=>true){
 const [rows]=await Promise.all([collectUsageLogs(query,filters),ensureXlsx()])
 if(!isCurrent())throw new Error('登录状态已变化，请重新导出')
 const X=window.XLSX,book=X.utils.book_new()
 for(const item of usageLogSheets(rows,filters,demo)){
  const sheet=X.utils.aoa_to_sheet(item.rows);sheet['!cols']=item.rows[0].map((_,i)=>({wch:i===0?18:24}))
  X.utils.book_append_sheet(book,sheet,item.name)
 }
 await X.writeFile(book,`人员使用日志_${filters.startDate}_${filters.endDate}.xlsx`,{compression:true})
 return rows.length
}
