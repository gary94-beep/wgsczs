import { dailyDate } from './dailyReporting.js'
import { buildMonthToDatePeriods } from './reportingPeriod.js'
import { normalizeChannelType } from './channelTypes.js'

const numeric = value => typeof value === 'number' && Number.isFinite(value) && value >= 0
const keyOf = row => JSON.stringify([row.gridId, row.productId, normalizeChannelType(row.channelType), normalizeChannelType(row.channelType) === '直销队伍' ? row.staffId : row.channelCode || JSON.stringify([row.serviceProvider, row.microChannelName || row.channel])])
const sourceOf = row => ['三星+渠道', '营业厅'].includes(normalizeChannelType(row.channelType)) ? 'channel' : 'staff'

export function buildAlertExport({ data, result, product, filters, demo = false }) {
  const day = filters.kind !== 'change' && filters.period === 'day'
  const sourceAware = !!(result?.sourceDates && result?.sourceBatches)
  const reportDate = sourceAware ? result.statDate || '按各源日期' : day ? dailyDate(data) : data.statDate
  if (!result || !product || (!sourceAware && (!reportDate || result.statDate !== reportDate || (result.comparisonStatDate && result.comparisonStatDate !== data.statDate)))) throw new Error('预警与看板日期不一致，请刷新后导出')
  const allowed = new Set(data.organization.grids.map(row => row.gridId))
  const ids = new Set(filters.gridIds)
  if ([...ids].some(id => !allowed.has(id))) throw new Error('无权导出该网格')
  const records = [...(result.people || []), ...(result.channels || [])]
  if (records.some(row => !ids.has(row.gridId) || row.productId !== product.productId || (filters.channel && row.channel !== filters.channel))) throw new Error('预警结果与筛选范围不一致，请重新查询')
  if (sourceAware) {
    const keys = [...new Set(records.map(sourceOf))]
    for (const key of keys) {
      const source = result.sourceDates, snapshot = data.sourceDates
      if (!snapshot || source[key] !== snapshot[key] || (day && (source.daily[key] !== snapshot.daily[key] || source.dailyHours[key] !== snapshot.dailyHours[key] || (data.sourceBatches && result.sourceBatches[key] !== data.sourceBatches[key])))) throw new Error('预警与看板源日期或批次不一致，请刷新后导出')
    }
    for (const row of records) {
      const key = sourceOf(row), source = result.sourceDates
      if (!row.statDate || row.statDate !== (day ? source.daily[key] : source[key]) || row.comparisonStatDate !== source[key] || row.dailyStatDate !== source.daily[key] || row.dailyStatHour !== source.dailyHours[key]) throw new Error('预警行源日期或批次不一致，请重新查询')
      buildMonthToDatePeriods(row.statDate)
    }
  }
  const comparisonDate = sourceAware ? result.comparisonStatDate : data.statDate
  const dates = comparisonDate ? buildMonthToDatePeriods(comparisonDate) : null
  const totals = new Map()
  const add = (row, previous) => {
    if (!ids.has(row.gridId) || row.productId !== product.productId) return
    if (sourceAware && (!row.comparisonStatDate || row.comparisonStatDate !== result.sourceDates[sourceOf(row)])) return
    const key = keyOf(row), entry = totals.get(key) || { current: null, previous: null, invalid: false }
    if (!numeric(row.production)) entry.invalid = true
    else { const field = previous ? 'previous' : 'current'; entry[field] = (entry[field] ?? 0) + row.production }
    totals.set(key, entry)
  }
  if (data.periodRows) {
    for (const row of data.periodRows) if (['mon', 'last_mon'].includes(row.period)) add(row, row.period === 'last_mon')
  } else {
    for (const row of data.rows) add(row, false)
    for (const row of data.dailyRows || []) if (dates && row.date >= dates.previous.startDate && row.date <= dates.previous.endDate) add(row, true)
  }
  const headers = ['统计日期', '数据性质', '预警类型', '分公司', '网格', '产品', '对象类型', '姓名/渠道名称', '人员岗位', '员工编号', '渠道编码', '渠道星级', '区域服务商', '统计周期', '产能', '单位', '本月日均', '上月同期日均', '日均变化值', '日均变化率', '预警状态', '跟进状态', '负责人', '跟进措施', '备注', '日数据统计小时', '同期比较截止日']
  const rows = records.map(row => {
    const type = normalizeChannelType(row.channelType), total = totals.get(keyOf(row))
    const rowDates = sourceAware ? row.comparisonStatDate ? buildMonthToDatePeriods(row.comparisonStatDate) : null : dates
    const days = rowDates ? Number(rowDates.current.endDate.slice(-2)) : 0, previousDays = rowDates ? Number(rowDates.previous.endDate.slice(-2)) : 0
    const monthAverage = numeric(row.monthAverage) ? row.monthAverage : days && total && !total.invalid && total.current !== null ? total.current / days : null
    const previousAverage = numeric(row.previousAverage) ? row.previousAverage : previousDays && total && !total.invalid && total.previous !== null ? total.previous / previousDays : null
    const difference = monthAverage !== null && previousAverage !== null ? monthAverage - previousAverage : null
    const percent = difference !== null && previousAverage > 0 ? difference / previousAverage : null
    return [sourceAware ? row.statDate : reportDate, demo ? '模拟数据' : '系统数据', filters.kind === 'change' ? '异动预警' : '低产预警',
      data.organization.branches.find(branch => branch.branchId === row.branchId)?.branchName || row.branchId,
      data.organization.grids.find(grid => grid.gridId === row.gridId)?.gridName || row.gridId, product.productName,
      type === '直销队伍' ? '直销人员' : type === '三星+渠道' ? '3星+渠道' : type === '营业厅' ? '营业厅' : '末梢渠道',
      type === '直销队伍' ? row.staffName || '' : row.microChannelName || row.channel || '',
      type === '直销队伍' ? row.staffRole || '' : '', type === '直销队伍' ? String(row.staffId || '') : '',
      ['三星+渠道','营业厅'].includes(type) ? String(row.channelCode || '') : '', type === '三星+渠道' ? row.channelStar ?? '' : '',
      type === '末梢渠道' ? row.serviceProvider || '' : '', filters.kind === 'change' || filters.period === 'month' ? '本月' : '当日',
      numeric(row.production) ? row.production : null, product.unit, monthAverage, previousAverage, difference, percent,
      filters.kind === 'change' ? '异动' : row.production === 0 ? '零产' : '低产', row.followUpStatus || '未登记', row.followUpOwner || '', row.followUpAction || '',
      difference === null ? '同期数据不足，日均变化未计算' : previousAverage === 0 ? '上月同期日均为0，变化率不适用' : '', sourceAware ? row.dailyStatHour : data.dailyStatHour ?? '', sourceAware ? row.comparisonStatDate : data.statDate]
  })
  const scope = filters.scope || '当前权限范围'
  const metadata = [['筛选条件', '取值'], ['数据截止日', reportDate], ['日数据统计小时', sourceAware ? result.dailyStatHour || '按各源批次' : data.dailyStatHour ?? ''], ['同期比较截止日', comparisonDate || '按各源日期'], ['数据性质', demo ? '模拟数据' : '系统数据'], ['组织范围', scope],
    ['网格', [...ids].map(id => data.organization.grids.find(grid => grid.gridId === id)?.gridName || id).join('、')], ['产品', product.productName],
    ['预警类型', filters.kind === 'change' ? '异动预警' : '低产预警'], ['统计周期', filters.kind === 'change' || filters.period === 'month' ? '本月' : '当日'], ['渠道', filters.channel || '全部渠道'],
    ['低产阈值', filters.kind === 'change' ? '' : filters.threshold], ['日均减少率阈值（%）', filters.kind === 'change' ? filters.declineRate : ''], ['日均减少值阈值', filters.kind === 'change' ? filters.declineValue : ''],
    ['本月范围', dates ? `${dates.current.startDate}至${dates.current.endDate}` : '按各源日期'], ['上月同期范围', dates ? `${dates.previous.startDate}至${dates.previous.endDate}` : '按各源日期'], ['导出记录数', rows.length],
    ['跟进状态口径', '未登记表示尚无系统跟进记录；在Excel填写的状态不会自动回写系统'], ['日均单位', `${product.unit}/日`]]
  if (sourceAware) for (const [key, label] of [['staff', '工号'], ['channel', '渠道']]) {
    const cutoff = result.sourceDates[key], periods = cutoff ? buildMonthToDatePeriods(cutoff) : null
    metadata.push([`${label}周期截止日`, cutoff || '未知'], [`${label}日批次`, result.sourceBatches[key] || '未知'], [`${label}上月同期范围`, periods ? `${periods.previous.startDate}至${periods.previous.endDate}` : '未知'])
  }
  const filename = `${filters.kind === 'change' ? '异动预警' : '低产预警'}_${scope}_${product.productName}_${reportDate}${demo ? '_模拟' : ''}.xlsx`.replace(/[\\/:*?"<>|]/g, '_')
  return { filename, rows: [headers, ...rows], metadata }
}

export function createAlertWorkbook(XLSX, model) {
  const workbook = XLSX.utils.book_new()
  const sheet = XLSX.utils.aoa_to_sheet(model.rows)
  sheet['!cols'] = [12, 12, 12, 18, 18, 18, 14, 24, 16, 18, 22, 12, 24, 12, 12, 10, 16, 18, 18, 16, 12, 14, 16, 32, 40, 18, 18].map(wch => ({ wch }))
  sheet['!autofilter'] = { ref: XLSX.utils.encode_range({ s: { r: 0, c: 0 }, e: { r: model.rows.length - 1, c: model.rows[0].length - 1 } }) }
  for (let row = 1; row < model.rows.length; row++) {
    for (const column of [14, 16, 17]) { const cell = sheet[XLSX.utils.encode_cell({ r: row, c: column })]; if (cell?.t === 'n') cell.z = '0.00' }
    const change = sheet[XLSX.utils.encode_cell({ r: row, c: 18 })]; if (change?.t === 'n') change.z = '+0.00;-0.00;0.00'
    const percent = sheet[XLSX.utils.encode_cell({ r: row, c: 19 })]; if (percent?.t === 'n') percent.z = '+0.00%;-0.00%;0.00%'
  }
  XLSX.utils.book_append_sheet(workbook, sheet, '预警结果')
  const filterSheet = XLSX.utils.aoa_to_sheet(model.metadata)
  filterSheet['!cols'] = [{ wch: 26 }, { wch: 85 }]
  XLSX.utils.book_append_sheet(workbook, filterSheet, '筛选条件')
  return workbook
}
