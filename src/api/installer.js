import {isMock,postHandle2} from './client.js'
import {mockInstaller} from './mockInstaller.js'
const servicecode=import.meta.env.VITE_INSTALLER_SERVICE_CODE||'Fe23298d0b981b1c'
async function call(funCode,params,token){
 if(isMock)return mockInstaller(funCode,params)
 if(!token)throw new Error('登录已过期，请重新登录')
 return postHandle2('ability_customize',{servicecode,token,params:{...params,funCode,token}})
}
function salaryScope(data){if(data?.salaryScopePolicy!=='permission-grid-v1')throw new Error('薪酬网格权限规则已更新，请更新 wgzs_installer_api.js 后重试');return data}
export const fetchInstallerMeta=async(params,token)=>{const data=await call('wgsc_instMeta',params,token);if(params.module==='salary')salaryScope(data);if(data.regionPolicy!=='source-columns-shared-other-v1'||data.organization?.branchOptionsPolicy!=='present-in-source-v1')throw new Error('装维分公司筛选规则已更新，请更新 wgzs_installer_api.js 后重试');return data}
async function sortedList(funCode,params,token){const data=await call(funCode,params,token),orders=funCode==='wgsc_instOrders',type=params.orderType||'activation',field=orders?(type==='complaint'?'first_appt_date':'first_appointment_date'):'month_cost_total';if(data.regionPolicy!=='source-columns-shared-other-v1'||data.sortOrder!==params.sortOrder||data.sortField!==field||orders&&data.orderType!==type)throw new Error('装维网关版本未更新，请更新 wgzs_installer_api.js 后重试');if(!orders)salaryScope(data);return data}
export const fetchInstallerOrders=(params,token)=>sortedList('wgsc_instOrders',params,token)
export const fetchInstallerOrder=(params,token)=>call('wgsc_instOrder',params,token)
export const fetchInstallerSalaryList=(params,token)=>sortedList('wgsc_instSalaryList',params,token)
export const fetchInstallerSalary=async(params,token)=>salaryScope(await call('wgsc_instSalary',params,token))
export async function importInstallerData(kind,rows,token,phone){
 const result={total:rows.length,success:0,skipped:0,failed:0,errors:[]}
 for(let start=0;start<rows.length;start+=200){
  try{const value=await call('wgsc_instImport',{kind,rows:JSON.stringify(rows.slice(start,start+200)),phone},token);result.success+=Number(value.success)||0;result.skipped+=Number(value.skipped)||0;if(value.failed||value.errors?.length){result.errors.push(...(value.errors||['部分记录导入失败']));break}}
  catch(e){result.errors.push(`第${Math.floor(start/200)+1}批：${e.message}`);break}
 }
 result.failed=result.total-result.success-result.skipped;result.interrupted=result.failed>0;return result
}

export const fetchInstallerExport=async(params,token)=>{const data=await call('wgsc_instExport',params,token);return params.kind==='salary'?salaryScope(data):data}

export const clearInstallerData=(kind,token,phone)=>call('wgsc_instClear',{kind,confirm:'clear-'+kind,phone},token)
