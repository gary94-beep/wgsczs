import {ensureXlsx} from './imports/helpers.js'
import {installerFields} from './installerSchema.js'
import {fetchInstallerExport} from '../api/installer.js'
export const installerExportFields=kind=>installerFields[kind].filter(f=>kind!=='orders'||f.field!=='installer_staff_id')
export function createInstallerWorkbook(X,kind,rows){
 const fields=installerExportFields(kind),book=X.utils.book_new(),sheet=X.utils.aoa_to_sheet([fields.map(f=>f.label),...rows.map(row=>fields.map(field=>{const value=row[field.field];if(value==null||value==='')return null;return field.type==='BigDecimal'?Number(value):String(value)}))])
 sheet['!cols']=fields.map(f=>({wch:f.field.includes('address')?46:f.field.includes('plan')?60:f.type==='Date'?22:20}))
 sheet['!autofilter']={ref:X.utils.encode_range({s:{r:0,c:0},e:{r:rows.length,c:fields.length-1}})}
 fields.forEach((f,c)=>{for(let r=1;r<=rows.length;r++){const cell=sheet[X.utils.encode_cell({r,c})];if(cell&&f.type==='BigDecimal')cell.z='0.00'}})
 X.utils.book_append_sheet(book,sheet,kind==='salary'?'装维薪酬':kind==='complaint'?'投诉单':'开通及提速单');return book
}
export async function collectInstallerExport(query,params,onProgress=()=>{},isCurrent=()=>true){
 const rows=[];let snapshot,total
 for(let page=1;page<=1000;page++){
  if(!isCurrent())throw new Error('登录状态或页面已变化，已停止导出')
  const data=await query({...params,page,pageSize:500,...(snapshot===undefined?{}:{snapshot,total})})
  if(!isCurrent())throw new Error('登录状态或页面已变化，已停止导出')
  if(data.regionPolicy!=='source-columns-shared-other-v1'||data.kind!==params.kind||!Array.isArray(data.rows)||!Number.isSafeInteger(Number(data.total))||Number(data.total)<0)throw new Error('导出接口未更新，请更新 wgzs_installer_api.js')
  if(snapshot===undefined){snapshot=Number(data.snapshot);total=Number(data.total)}
  if(Number(data.snapshot)!==snapshot||Number(data.total)!==total||Number(data.pagination?.page)!==page)throw new Error('数据已更新，请重新导出')
  rows.push(...data.rows);onProgress(rows.length,total)
  if(!data.pagination.hasMore){if(rows.length!==total)throw new Error('导出记录不完整，请重新导出');return rows}
  if(!data.rows.length)throw new Error('导出分页为空，请重试')
 }
 throw new Error('数据过多，请缩小筛选范围后导出')
}
export async function downloadInstallerData(params,token,onProgress,isCurrent=()=>true){
 const [rows]=await Promise.all([collectInstallerExport(p=>fetchInstallerExport(p,token),params,onProgress,isCurrent),ensureXlsx()])
 if(!isCurrent())throw new Error('页面已变化，已停止导出')
 if(!rows.length)throw new Error('当前筛选条件下暂无可导出数据')
 const kind=params.kind,name=kind==='salary'?'装维薪酬':kind==='complaint'?'投诉单':'开通及提速单',date=new Date(),stamp=`${date.getFullYear()}${String(date.getMonth()+1).padStart(2,'0')}${String(date.getDate()).padStart(2,'0')}`
 await window.XLSX.writeFile(createInstallerWorkbook(window.XLSX,kind,rows),`${name}_${kind==='salary'?params.month+'_':''}${stamp}.xlsx`,{compression:true})
 return rows.length
}
