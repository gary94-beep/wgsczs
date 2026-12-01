import { importRecords, templateCsv, requiredText, importComment } from './monthlyTargets.js'

const columns = ['channel_code', 'channel_name', 'manager_no', 'manager_name', 'manager_type', 'channel_type']

export function chnManagerRows(data) {
  const rows = importRecords(data, columns, ['channel_code', 'manager_no'])
  const seen = new Set()
  
  return rows.map(row => {
    requiredText(row, 'channel_code', 32)
    requiredText(row, 'channel_name', 256)
    requiredText(row, 'manager_no', 32)
    requiredText(row, 'manager_name', 64)
    
    if (seen.has(row.channel_code)) throw new Error(`第${row._line}行渠道编码重复`)
    seen.add(row.channel_code)
    
    const { _line, ...record } = row
    return record
  })
}

export function chnManagerTemplateCsv() {
  return templateCsv(columns, [
    importComment + '：渠道编码(必填,最长32字,唯一)',
    '渠道名称(最长256字)',
    '看管人NGBOSS(必填,最长32字)',
    '看管人姓名(最长64字)',
    '看管人岗位(最长32字)',
    '渠道类型(最长32字)'
  ])
}