import { importRecords, templateCsv, requiredText, teamTypes, importComment } from './monthlyTargets.js'

// 与导入网关 selfTeam 配置保持一致：manager_no 为看管人工号，staff_no 为本人或所管工号。
const columns = ['staff_no', 'branch_company', 'grid_name', 'staff_name', 'team_type', 'manager_name', 'manager_no']

export function selfTeamRows(data) {
  const rows = importRecords(data, columns, ['staff_no', 'branch_company', 'grid_name', 'staff_name', 'team_type', 'manager_no'])
  const seen = new Set()

  return rows.map(row => {
    for (const field of ['staff_no', 'branch_company', 'grid_name', 'staff_name', 'team_type', 'manager_no']) {
      requiredText(row, field, 32)
    }
    if (!teamTypes.includes(row.team_type)) throw new Error(`第${row._line}行 team_type须为行销经理、商企经理或装维随销`)
    if (seen.has(row.staff_no)) throw new Error(`第${row._line}行员工编号重复`)
    seen.add(row.staff_no)

    const { _line, ...record } = row
    return record
  })
}

export function selfTeamTemplateCsv() {
  return templateCsv(columns, [
    importComment + '：员工编号(必填,最长32字,唯一)',
    '分公司(必填,最长32字)',
    '网格(必填,最长32字)',
    '员工姓名(必填,最长32字)',
    '队伍类别(必填,行销经理/商企经理/装维随销)',
    '看管人姓名(最长32字)',
    '看管人工号(必填,最长32字)'
  ])
}
