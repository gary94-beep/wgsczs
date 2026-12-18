// 统一分批导入执行器：默认按 200 行一批写入，并逐批上报进度。
// 网关侧各表均按唯一键 upsert（或 ON DUPLICATE KEY UPDATE），分批不会丢失前批数据；
// 唯一例外是产能导入，它需在 App.vue 中按“首批清空、后续追加”调用 importCapacity，故不复用本执行器。
export const BATCH_SIZE = 200
// 装维逐行写入网关的保守批次。薪酬导入曾在平台报“自定义函数错误，未定义了事务回滚”，
// 经本地直接执行脚本验证并非脚本逻辑或 SQL 调用量问题（50 行本地 101 次调用全部成功）。
// 根因定位为平台对薪酬 UPDATE 写库的事务保护，已在网关改为 DELETE+INSERT 覆盖写入。
// 保留较小批次仅为降低单次请求体积，非根因修复。
export const INSTALLER_BATCH_SIZE = 50

/**
 * @param {Array} rows 全量待导入行
 * @param {(batch:Array, batchNo:number)=>Promise<any>} runBatch 单批写入（返回网关/.mock 的结果）
 * @param {(current:number, total:number)=>void} [onProgress] 进度回调（可选，向后兼容）
 * @param {number} [batchSize] 自定义批次大小（可选，默认 200，向后兼容）
 * @returns {Promise<{total:number,success:number,skipped:number,imported:number,failed:number,errors:Array,interrupted:boolean,totalBatches:number}>}
 */
export async function runBatched(rows, runBatch, onProgress, batchSize) {
  const size = Number(batchSize) > 0 ? Math.floor(Number(batchSize)) : BATCH_SIZE
  const total = Array.isArray(rows) ? rows.length : 0
  const totalBatches = Math.ceil(total / size)
  const result = { total, success: 0, skipped: 0, imported: 0, failed: 0, errors: [], interrupted: false, totalBatches }
  for (let start = 0; start < total; start += size) {
    const batchNo = Math.floor(start / size) + 1
    if (typeof onProgress === 'function') onProgress(batchNo, totalBatches)
    const batch = rows.slice(start, start + size)
    try {
      const value = await runBatch(batch, batchNo)
      if (value?.success != null) result.success += Number(value.success) || 0
      else if (value?.imported != null) result.success += Number(value.imported) || 0
      result.skipped += Number(value?.skipped) || 0
      result.imported += Number(value?.imported) || 0
      if (Number(value?.failed) > 0 || value?.errors?.length) {
        result.errors.push(...(value.errors || [`第 ${batchNo} 批有记录写入失败`]))
        break
      }
    } catch (e) {
      result.errors.push(`第${batchNo}批：${e.message}`)
      break
    }
  }
  result.failed = Math.max(0, result.total - result.success - result.skipped)
  result.interrupted = result.failed > 0
  return result
}
