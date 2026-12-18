import {ensureXlsx,parseCsv} from './helpers.js'
import {installerFields} from '../installerSchema.js'
import {normalizeInstallerSalaryMonth} from '../installerDisplay.js'
function month(value){const normalized=normalizeInstallerSalaryMonth(value);if(!normalized)throw new Error('月份无效，请填写YYYY-MM');return normalized}
function date(value,time){
 if(value==null||value==='')return ''
 let s
 if(value instanceof Date){s=`${value.getFullYear()}-${String(value.getMonth()+1).padStart(2,'0')}-${String(value.getDate()).padStart(2,'0')} ${String(value.getHours()).padStart(2,'0')}:${String(value.getMinutes()).padStart(2,'0')}:${String(value.getSeconds()).padStart(2,'0')}`}
 else if(typeof value==='number'){const d=new Date(Math.round((value-25569)*86400000));s=d.toISOString().replace('T',' ').slice(0,19)}
 else{s=String(value).trim().replace(/[年/]/g,'-').replace('月','-').replace('日','').replace('T',' ');const m=s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:\s+(\d{1,2}):(\d{1,2})(?::(\d{1,2}))?)?$/);if(!m)throw new Error('日期格式无效');s=`${m[1]}-${m[2].padStart(2,'0')}-${m[3].padStart(2,'0')} ${(m[4]||'0').padStart(2,'0')}:${(m[5]||'0').padStart(2,'0')}:${(m[6]||'0').padStart(2,'0')}`}
 const d=new Date(s.replace(' ','T')+'Z');if(Number.isNaN(d.getTime())||d.toISOString().slice(0,19).replace('T',' ')!==s)throw new Error('日期不存在');return time?s:s.slice(0,10)
}
export function installerHeaderPositions(kind,header){const spec=installerFields[kind],used=new Set();
 return spec.map((field,index)=>{
  let position=header.findIndex((label,i)=>!used.has(i)&&label===field.field)
  if(position<0)position=header.findIndex((label,i)=>!used.has(i)&&label===field.label)
  if(position<0&&kind==='salary'&&index>=17&&index<=19)position=header.findIndex((label,i)=>!used.has(i)&&/^\d{1,2}月.*补[发扣]/.test(label))
  if(position<0&&kind==='orders'&&field.field==='installer_staff_id')return -1
  if(position<0)throw new Error(`缺少“${field.label}”列，请保留原表表头`)
  used.add(position);return position
 })

}
// Excel 空日期占位：1900/01/00、1900-01-00、1900年01月00日 或数值 0
function isPlaceholderDate(value){
 if(value==null||value==='')return false
 if(typeof value==='number')return value===0
 if(value instanceof Date){const d=value;return d.getFullYear()===1900&&d.getMonth()===0&&d.getDate()<=1}
 const s=String(value).trim().replace(/[年月/]/g,'-').replace(/日/g,'')
 return /^1900-0?1-0?0(?:[\sT]|$)/.test(s)
}
function parse(kind,data){
 if(!Array.isArray(data)||data.length<2)throw new Error('文件内容为空')
 const spec=installerFields[kind],header=data[0].map(v=>String(v??'').trim()),seen=new Set(),result=[],used=new Set()
 const positions=installerHeaderPositions(kind,header)
 // 所有 Date 类型列都要判空日期占位：投诉单的“工单创建时间”同样可能是 1900/1/0 0:00，
 // 只判首约时间会漏掉该列，导致 date() 抛“日期不存在”中断整批导入
 const dateIndexes=spec.map((field,index)=>field.type==='Date'&&positions[index]>=0?positions[index]:-1).filter(index=>index>=0)

 for(let i=1;i<data.length;i++){
  const source=data[i];if(!source.some(v=>v!=null&&String(v).trim()!==''))continue
  // 任一日期列为 1900/01/00（Excel 空日期占位）的行视为无效记录，直接剔除
  if(dateIndexes.some(index=>isPlaceholderDate(source[index])))continue
  const record={};try{spec.forEach((field,index)=>{let v=positions[index]<0?'':source[positions[index]];if(field.type==='BigDecimal'){if(v==null||['','-','—'].includes(String(v).trim()))v=(field.field==='main_package_price'||field.field==='main_pkg_price')?0:null;else{const text=String(v).replace(/[,，￥¥元\s]/g,'');if(!/^[+-]?\d+(?:\.\d{1,2})?$/.test(text))throw new Error(`${field.label}须为最多两位小数的金额`);v=Number(text)}}else if(field.type==='Date')v=date(v,['dispatch_time','first_appointment_date','order_create_time','first_appt_date'].includes(field.field));else{v=String(v??'').trim();if(v.length>field.length)throw new Error(`${field.label}超出长度限制`)}record[field.field]=v});if(kind==='salary'){record.salary_month=month(record.salary_month);if(!record.staff_id)throw new Error('工号不能为空');const key=record.staff_id+'::'+record.salary_month;if(seen.has(key))throw new Error('同一工号同一月份重复');seen.add(key)}else if(kind==='orders'&&(!record.dispatch_time||!record.broadband_account))throw new Error('派单日期和宽带账号不能为空');result.push(record)}catch(e){throw new Error(`第${i+1}行：${e.message}`)}
 }
 if(!result.length)throw new Error('没有可导入记录');return result
}
export const installerComplaintRows=data=>parse('complaint',data)
export const installerOrderRows=data=>parse('orders',data)
export const installerSalaryRows=data=>parse('salary',data)
export const installerTemplate=kind=>'\ufeff'+installerFields[kind].filter(f=>kind!=='orders'||f.field!=='installer_staff_id').map(f=>'"'+f.label.replaceAll('"','""')+'"').join(',')+'\r\n'

export async function parseInstallerFile(file,kind){
 function matching(data){for(let i=0;i<Math.min(data.length,50);i++){try{installerHeaderPositions(kind,data[i].map(v=>String(v??'').replace(/^\ufeff/,'').trim()));return data.slice(i)}catch{}}return null}
 if(/\.csv$/i.test(file.name||'')){const result=matching(parseCsv((await file.text()).replace(/^\ufeff/,'')));if(!result)throw new Error('没有找到当前模块对应的表头，请使用对应模板');return result}
 await ensureXlsx();const X=window.XLSX,book=X.read(await file.arrayBuffer(),{type:'array'});for(const name of book.SheetNames){const result=matching(X.utils.sheet_to_json(book.Sheets[name],{header:1,defval:''}));if(result)return result}throw new Error('文件中没有找到当前模块对应的数据表，请检查工作表和表头')
}
