<template>
  <div class="bb-tv-detail" :class="{'tb-grid-detail':isGridLevel}" :aria-busy="busy">
    <header class="tb-heading">
      <nav aria-label="宽带详情当前位置"><button type="button" @click="$emit('workbench')">工作台</button><span>›</span><button type="button" @click="$emit('overview')">宽带一号工程</button><span>›</span><span>{{ category?.name }}</span></nav>
      <div class="tb-title-row"><h2>{{ category?.name }} · 队伍详情</h2><span class="tb-scope">{{ grid || branch || (permission.role === 'city' ? '全市' : scope) }}</span><div class="tb-heading-actions"><em v-if="data?.demo">示例数据</em><span>数据截至 {{ data?.dateLabel || data?.statDate || '—' }}</span><button type="button" @click="$emit('overview')">← 返回总览</button><button type="button" :disabled="busy" @click="$emit('refresh')">↻ 刷新</button></div></div>
    </header>

    <div class="tb-toolbar">
      <label v-if="permission.role === 'city'">分公司<select :value="branch" :disabled="busy" aria-label="宽带一号工程专项分公司" @change="$emit('branch', $event.target.value)"><option value="">全市</option><option v-for="item in branches" :key="item.branchId" :value="item.branchName || item.branchId">{{ item.branchName || item.branchId }}</option></select></label>
      <label v-if="permission.role !== 'grid'">网格<select :value="grid" :disabled="busy || !branch" aria-label="宽带一号工程专项网格" @change="$emit('grid', $event.target.value)"><option value="">全部网格</option><option v-for="item in grids" :key="item.gridId" :value="item.gridName">{{ item.gridName }}</option></select></label>
      <span v-if="permission.role === 'grid'" class="tb-fixed-scope">{{ scope }}</span>
      <div class="tb-toolbar-actions"><button type="button" class="tb-focus-action" :disabled="busy" @click="$emit('focus')">查看重点对象</button><button type="button" :disabled="busy || exporting" @click="$emit('export')">{{ exporting ? '正在导出…' : '导出全部对象' }}</button></div>
    </div>
    <p v-if="error" class="tb-notice tb-error" role="alert">{{ error }} <button type="button" @click="$emit('refresh')">重试</button></p>
    <p v-if="exportError" class="tb-notice tb-error" role="alert">{{ exportError }}</p>
    <p v-for="warning in data?.warnings || []" :key="warning" class="tb-notice">{{ warning }}</p>
    <p v-if="busy && !data" class="tb-initial-loading" role="status">正在加载队伍详情…</p>

    <template v-if="data">
      <div class="tb-insights">
      <section class="tb-summary" :class="{'tb-panel':isGridLevel}" aria-label="产能概述"><header v-if="isGridLevel"><h3>产能概述</h3></header>
      <section class="tb-kpis" aria-label="专项核心指标">
        <article><svg viewBox="0 0 32 32" aria-hidden="true"><path d="M5 3h22l3 9c0 5-6 6-8 2-2 4-10 4-12 0-2 4-8 3-8-2zM5 17v12h22V17M12 29V19h8v10"/></svg><div><h3>{{ unit === '人' ? '人数' : unit === '商' ? '商家数' : '渠道数' }}</h3><strong>{{ format(stats.totalCount) }}<small>{{ unit }}</small></strong></div></article>
        <article><svg viewBox="0 0 32 32" aria-hidden="true"><rect x="6" y="5" width="21" height="25" rx="3"/><path d="M12 5V2h9v6h-9zM11 18l4 4 8-9"/></svg><div><h3>累计完成</h3><strong>{{ format(stats.production) }}<small>条</small></strong></div></article>
        <article class="tb-kpi-warning"><svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="12"/><circle cx="16" cy="16" r="7"/><path d="m16 16 12-12m-7 0h7v7"/></svg><div><h3>月目标完成率</h3><strong>{{ percent(stats.completionRate) }}</strong></div></article>
        <article class="tb-kpi-warning"><svg viewBox="0 0 32 32" aria-hidden="true"><path d="M14 4 2 26a2 2 0 0 0 2 3h24a2 2 0 0 0 2-3L18 4a2 2 0 0 0-4 0zM16 11v8m0 4v1"/></svg><div><h3>月目标缺口</h3><strong>{{ format(stats.gap) }}<small>条</small></strong></div></article>
      </section>

      <div class="tb-timing" aria-label="本月时序与目标"><span>本月时序 <b>{{ percent(data.clock?.timeProgress) }}</b></span><span>月目标 <b>{{ format(stats.monthlyTarget) }}</b> 条</span><span>时序应达 <b>{{ whole(stats.expected) }}</b> 条</span><span>时序达标 <b>{{ format(stats.reachedCount) }}/{{ format(stats.evaluatedCount) }}</b> {{ unit }}（{{ percent(stats.reachedRate) }}）</span></div>

      </section>
      <div class="tb-middle">
        <section v-if="!isGridLevel" class="tb-panel tb-regions" aria-label="区域进度对比">
          <header><h3>{{ regionLabel }}进度对比</h3><span>按月目标缺口排序</span></header>
          <div class="tb-region-scroll"><table><colgroup><col style="width:18%"/><col v-for="column in 6" :key="column"/><col style="width:26px"/></colgroup><thead><tr><th>{{ regionLabel }}</th><th>{{ unit === '人' ? '人数' : unit === '商' ? '商家数' : '渠道数' }}</th><th>累计完成</th><th>月目标</th><th>完成率</th><th>缺口</th><th>时序达标</th><th><span class="tv-sr-only">下钻</span></th></tr></thead><tbody>
            <tr v-for="region in regionRows" :key="region.id"><th><button v-if="canOpenRegion(region)" type="button" @click="$emit('region', region)">{{ shortBranch(region.name) }}</button><span v-else>{{ shortBranch(region.name) }}</span></th><td>{{ format(region.stats.totalCount) }}</td><td class="tb-cyan">{{ format(region.stats.production) }}</td><td>{{ format(region.stats.monthlyTarget) }}</td><td class="tb-amber">{{ percent(region.stats.completionRate) }}</td><td class="tb-amber">{{ format(region.stats.gap) }}</td><td>{{ format(region.stats.reachedCount) }}/{{ format(region.stats.evaluatedCount) }}</td><td><button v-if="canOpenRegion(region)" type="button" class="tb-chevron" :aria-label="`查看${region.name}详情`" @click="$emit('region', region)">›</button></td></tr>
          </tbody></table><p v-if="!regionRows.length" class="tb-empty">当前范围暂无可对比区域。</p></div>
        </section>

        <section class="tb-panel tb-distribution" aria-label="产能分层与同期对比">
          <header><h3>产能分层</h3><button v-if="tier" type="button" @click="$emit('tier', '')">清除 {{ tier }} 层筛选 ×</button></header>
          <div class="tb-segments" aria-label="产能分层占比"><button v-for="bin in bins" :key="bin.id" type="button" :class="`tb-bin-${bin.id}`" :style="{flexGrow: Math.max(0, Number(bin.rate) || 0)}" :disabled="!bin.count || busy" :aria-label="`查看${bin.id}层明细，占比${percent(bin.rate)}`" @click="$emit('tier', bin.id)"><span v-if="Number(bin.rate) >= 7">{{ percent(bin.rate) }}</span></button></div>
          <div class="tb-bin-labels"><button v-for="bin in bins" :key="bin.id" type="button" :class="{active:tier===bin.id}" :disabled="busy" :aria-label="`查看${bin.id}层明细`" @click="$emit('tier', bin.id)"><b>{{ bin.id }}层</b><small>{{ bin.id === 'E' ? '零产' : bin.label }}</small><strong>{{ format(bin.count) }}<small>{{ unit }}</small></strong></button></div>
          <div class="tb-focus"><strong>重点关注</strong><button type="button" class="tb-zero" :disabled="busy" @click="$emit('status', 'zero')">零产 <b>{{ format(stats.zeroCount) }}</b> {{ unit }}</button><button type="button" class="tb-low" :disabled="busy" @click="$emit('status', 'low')">低产 <b>{{ format(stats.lowCount) }}</b> {{ unit }}</button></div>
          <div class="tb-month-comparison"><strong>上月同期对比</strong><span>本月日均 <b>{{ format(stats.monthAverage) }}</b> 条/日</span><span>上月同期日均 <b>{{ format(stats.previousAverage) }}</b> 条/日</span><b :class="stats.monthChangeRate < 0 ? 'tb-amber' : 'tb-green'">{{ stats.monthChangeRate == null ? '暂无可比数据' : `${stats.monthChangeRate > 0 ? '+' : ''}${percent(stats.monthChangeRate)}` }}</b></div>
        </section>
      </div>

      </div>
      <section class="tb-panel tb-objects" ref="objectsSection" aria-label="宽带对象明细">
        <header><h3>对象明细</h3><div class="tb-object-controls"><div class="tb-status-tabs" role="group" aria-label="宽带一号工程专项明细筛选"><button v-for="item in statuses" :key="item.id" type="button" :class="{active:status === item.id}" :aria-pressed="status === item.id" :disabled="busy" @click="$emit('status', item.id)">{{ item.name }}</button></div><label class="tb-search"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15 15 7 7"/></svg><input :value="query" type="search" maxlength="100" :placeholder="unit === '人' ? '搜索姓名或工号' : '搜索商家名称或渠道编码'" aria-label="宽带一号工程专项搜索" @input="$emit('query', $event.target.value)"/></label></div></header>
        <div v-if="tier || status === 'missingData' || status === 'missingTarget'" class="tb-current-filter">当前筛选：{{ tier ? `${tier}层` : status === 'missingData' ? '异常产能' : '缺目标 / 零目标' }}<button type="button" @click="$emit('status', 'all')">清除筛选 ×</button></div>
        <div ref="objectsScroll" class="tb-object-scroll"><table><colgroup><col style="width:22%"/><col style="width:12%"/><col style="width:10%"/><col v-for="column in 5" :key="column"/></colgroup><thead><tr><th>{{ unit === '人' ? '人员名称' : unit === '商' ? '商家名称' : '渠道名称' }}</th><th>所属分公司</th><th>网格</th><th>本月完成</th><th>月目标</th><th>完成率</th><th>目标缺口</th><th>状态</th></tr></thead><tbody>
          <tr v-if="busy"><td colspan="8" class="tb-empty" role="status">正在查询对象…</td></tr>
          <template v-else-if="!error" v-for="row in rows" :key="rowKey(row)">
            <tr><th><button class="tb-object-name" type="button" :aria-expanded="expanded === rowKey(row)" @click="expanded = expanded === rowKey(row) ? '' : rowKey(row)">{{ row.name }}<small>{{ row.identity }}</small></button></th><td>{{ shortBranch(row.branch) || '—' }}</td><td>{{ row.grid || '—' }}</td><td class="tb-cyan">{{ format(row.production) }}</td><td>{{ format(row.monthlyTarget) }}</td><td class="tb-amber">{{ percent(row.completionRate) }}</td><td class="tb-amber">{{ format(row.gap) }}</td><td><span class="tb-status" :class="row.missingProduction || row.missingTarget ? 'tb-unknown' : row.zero ? 'tb-zero' : row.low ? 'tb-low' : row.reached ? 'tb-reached' : 'tb-behind'">{{ row.missingProduction ? '暂无数据' : row.missingTarget ? '缺目标' : row.zero ? '零产' : row.low ? '低产' : row.reached ? '达时序' : '未达时序' }}</span></td></tr>
            <tr v-if="expanded === rowKey(row)" class="tb-expanded-row"><td colspan="8"><span>岗位：{{ row.role || '—' }}</span><span>{{ unit === '人' ? '工号' : '编码' }}：{{ row.identity || '—' }}</span><span>时序应达：{{ whole(row.expected) }} 条</span><span>产能层级：{{ row.tier ? `${row.tier}层` : '—' }}</span><span v-if="row.location">服务点：{{ row.location }}</span></td></tr>
          </template>
          <tr v-if="!busy && (!rows.length || error)"><td colspan="8" class="tb-empty">{{ error ? '查询未完成，请重试。' : '当前筛选条件下暂无对象。' }}</td></tr>
        </tbody></table></div>
        <footer><span>共 {{ format(pagination?.total ?? 0) }} 个对象<span v-if="tier"> · {{ tier }}层</span></span><div class="tb-pagination" role="group" aria-label="对象明细分页"><button type="button" :disabled="busy || currentPage <= 1" aria-label="上一页" @click="$emit('page', currentPage - 1)">‹</button><template v-for="item in pageItems" :key="item"><span v-if="typeof item === 'string'">…</span><button v-else type="button" :disabled="busy" :class="{active:item===currentPage}" :aria-label="`第${item}页`" :aria-current="item === currentPage ? 'page' : undefined" @click="$emit('page',item)">{{ item }}</button></template><button type="button" :disabled="busy || !pagination?.hasMore" aria-label="下一页" @click="$emit('page',currentPage + 1)">›</button></div></footer>
      </section>
      <div v-if="stats.missingDataCount || stats.missingTargetCount" class="tb-quality" role="note">异常产能 {{ format(stats.missingDataCount) }} · 缺目标/零目标 {{ format(stats.missingTargetCount) }}；完成量、目标及同期对比按同批有效对象计算。<button type="button" @click="$emit('status', stats.missingDataCount ? 'missingData' : 'missingTarget')">查看待核实对象 ›</button></div>
    </template>
  </div>
</template>

<script setup>
import {computed,ref,watch} from 'vue'
import '../styles/tv-broadband-detail.css'
import {finiteValue,percent} from '../utils/broadbandDisplay.js'
import {useTablePageSize} from '../composables/useTablePageSize.js'
const props=defineProps({data:Object,category:Object,permission:{type:Object,required:true},scope:String,branch:String,grid:String,branches:Array,grids:Array,rows:{type:Array,default:()=>[]},pagination:Object,status:String,tier:String,query:String,busy:Boolean,error:String,exporting:Boolean,exportError:String})
const emit=defineEmits(['workbench','overview','refresh','branch','grid','focus','export','region','tier','status','query','page','page-size'])
// data.level describes the comparison rows; a selected grid or grid-role account
// identifies the actual grid scope. Branch-level grid comparisons keep their layout.
const isGridLevel=computed(()=>Boolean(String(props.grid||'').trim())||props.permission.role==='grid')
const stats=computed(()=>props.data?.stats||{}),unit=computed(()=>props.category?.unit||'人')
const bins=computed(()=>props.data?.distribution||[])
const regionLabel=computed(()=>props.data?.level==='branch'?'分公司':'网格')
const regionRows=computed(()=>props.data?.regions|| (props.data?[{id:'current',name:props.grid||props.branch||props.scope,stats:stats.value}]:[]))
const canOpenRegion=region=>region.id!=='current'&&props.permission.role!=='grid'&&!props.busy
const statuses=[{id:'all',name:'全部'},{id:'focus',name:'重点关注'},{id:'behind',name:'未达时序'},{id:'zero',name:'零产'},{id:'low',name:'低产'}]
const format=value=>finiteValue(value)===null?'—':finiteValue(value).toLocaleString('zh-CN',{maximumFractionDigits:2})
const whole=value=>finiteValue(value)===null?'—':Math.round(finiteValue(value)).toLocaleString('zh-CN')
const shortBranch=value=>String(value||'').replace(/分公司$/,'')
const rowKey=row=>JSON.stringify([row.branch,row.grid,row.identity])
const expanded=ref(''),objectsSection=ref(null),objectsScroll=ref(null)
useTablePageSize(objectsScroll,{rowHeight:46,defaultSize:4,onChange:size=>emit('page-size',size)})
watch(()=>props.rows,()=>{expanded.value=''})
const currentPage=computed(()=>props.pagination?.page||1)
const totalPages=computed(()=>Math.max(1,Math.ceil((props.pagination?.total||0)/(props.pagination?.pageSize||4))))
const pageItems=computed(()=>{const current=currentPage.value,total=totalPages.value;if(total<=7)return Array.from({length:total},(_,i)=>i+1);const result=[1];if(current>3)result.push('before');for(let page=Math.max(2,current-1);page<=Math.min(total-1,current+1);page++)result.push(page);if(current<total-2)result.push('after');result.push(total);return result})
defineExpose({scrollToObjects(){objectsSection.value?.scrollIntoView({behavior:'smooth',block:'nearest'})}})
</script>
