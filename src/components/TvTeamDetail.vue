<template>
  <div class="tt-detail">
    <slot v-if="manager" name="manager-summary" />
    <section v-if="state.team === 'own' && !manager" class="tt-roles" aria-label="岗位筛选">
      <header><h3>岗位筛选</h3><select :value="state.role" aria-label="选择盯控岗位" :disabled="busy" @change="$emit('role',$event.target.value)"><option value="">全部岗位</option><option v-for="row in data.roles" :key="row.role" :value="row.role">{{ row.role }}</option></select><span>常用岗位</span><button v-if="state.role" type="button" @click="$emit('role','')">查看全部岗位 ›</button></header>
      <div class="tt-role-grid"><button v-for="row in data.roles.slice(0,4)" :key="row.role" type="button" :class="{active:state.role===row.role}" :disabled="busy" @click="$emit('role',state.role===row.role?'':row.role)"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="7" r="4"/><path d="M4 22v-3a8 8 0 0 1 16 0v3"/></svg><strong>{{ row.role }}</strong><span><small>规模</small><b>{{ format(row.stats.total) }}<em>人</em></b></span><span class="tt-count"><small>{{ modeLabel }}</small><b>{{ format(row.stats[state.filter]) }}<em>人</em></b></span><p>{{ modeLabel }}占比：{{ share(row.stats) }}</p></button></div>
    </section>
    <div v-if="manager" class="tt-relations" role="group" aria-label="经理看管关系"><button v-for="relation in ['本人','所管人员','所管渠道']" :key="relation" type="button" :class="{active:state.relation===relation}" :disabled="busy" @click="$emit('relation',relation)">{{ relation }}</button></div>
    <div v-if="state.team === 'people'" class="tt-jobs" role="group" aria-label="行随销岗位筛选"><button v-for="role in ['','行销经理','商企经理','装维随销']" :key="role" type="button" :class="{active:state.role===role}" :disabled="busy" @click="$emit('role',role)">{{ role || '全部岗位' }}</button></div>
    <section class="tt-results" aria-label="盯控对象明细">
      <header><h3>{{ channelView?'渠道明细':'人员明细' }}</h3><span>共 {{ format(data.pagination?.total) }} {{ channelView?'个对象':'人' }}</span><label class="tt-search"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15 15 7 7"/></svg><input :value="state.query" type="search" maxlength="100" aria-label="搜索盯控对象" :placeholder="channelView?'搜索渠道名称 / 编码':'搜索姓名 / 工号'" @input="$emit('query',$event.target.value)" /></label></header>
      <div ref="tableScroll" class="tt-table-scroll"><table :class="{'tt-change':state.filter==='change'}"><colgroup><col class="tt-col-name"/><col class="tt-col-role"/><col class="tt-col-area"/><col class="tt-col-grid"/><col class="tt-col-current"/><template v-if="state.filter==='change'"><col class="tt-col-previous"/><col class="tt-col-change"/></template><col class="tt-col-state"/><col class="tt-col-action"/></colgroup><thead><tr><th>{{ channelView?'名称 / 编码':'姓名 / 工号' }}</th><th>岗位</th><th>分公司</th><th>网格</th><th>本月产能（{{ unit }}）</th><template v-if="state.filter==='change'"><th>上月同期（{{ unit }}）</th><th>日均变化</th></template><th>状态</th><th>操作</th></tr></thead><tbody>
        <tr v-if="busy"><td :colspan="columns" class="tt-empty" role="status">正在查询对象…</td></tr>
        <template v-for="item in busy?[]:data.items" :key="item.key">
          <tr><th><span :title="item.name">{{ item.name || '名称未维护' }}</span><small v-if="showCode(item)">{{ item.code }}</small></th><td>{{ roleText(item.role) }}</td><td>{{ shortName(item.branchId) || '—' }}</td><td>{{ gridName(item.gridId) }}</td><td class="tt-cyan">{{ format(item.metric.month) }}</td><template v-if="state.filter==='change'"><td>{{ format(item.metric.previous) }}</td><td><span :class="item.metric.changeValue<0?'tt-decline':''">{{ signed(item.metric.changeValue) }}</span><small>{{ item.metric.changeRate==null?'变化率不适用':signed(item.metric.changeRate)+'%' }}</small></td></template><td><span v-if="item.metric.low" class="tt-badge" :class="item.metric.month===0?'tt-zero':'tt-low'">{{ item.metric.month===0?'零产':'低产' }}</span><span v-if="item.metric.change" class="tt-badge tt-zero">异动</span><span v-if="!item.metric.low&&!item.metric.change" class="tt-unknown">{{ item.metric.month==null?'暂无数据':'未触发预警' }}</span></td><td><button v-if="item.isOwn && !state.managerCode" type="button" class="tt-open" @click="$emit('manager',item.code)">查看本人及所管明细 ›</button><button v-else type="button" class="tt-open" :aria-expanded="expanded===item.key" @click="expanded=expanded===item.key?'':item.key">{{ expanded===item.key?'收起详情 ⌃':'查看详情 ›' }}</button></td></tr>
          <tr v-if="expanded===item.key" class="tt-expanded"><td :colspan="columns"><span>产品：{{ productName }}</span><span v-if="showCode(item)">{{ channelView?'编码':'工号' }}：{{ item.code }}</span><span v-if="item.managers?.length">看管人：{{ item.managers.map(m=>m.name+'（'+roleText(m.role)+'）').join('、') }}</span><span v-else-if="!item.isOwn">暂无看管信息</span><span v-if="item.isOwn">统计本人及当前所管对象</span><template v-if="state.filter==='change'"><span>本月日均：{{ format(item.metric.monthAverage) }} {{ unit }}/日</span><span>上月同期日均：{{ format(item.metric.previousAverage) }} {{ unit }}/日</span></template></td></tr>
        </template>
        <tr v-if="!busy&&!data.items?.length"><td :colspan="columns" class="tt-empty">当前条件下暂无匹配对象</td></tr>
      </tbody></table></div>
      <footer><span>共 {{ format(data.pagination?.total) }} {{ channelView?'个对象':'人' }}<template v-if="data.items?.length">，当前 {{ start }}–{{ end }} 条</template></span><div class="tt-pages" role="group" aria-label="盯控明细分页"><button type="button" :disabled="busy||state.page<=1" aria-label="上一页" @click="$emit('page',state.page-1)">‹</button><template v-for="entry in pageEntries" :key="entry"><span v-if="typeof entry==='string'">…</span><button v-else type="button" :disabled="busy" :class="{active:state.page===entry}" :aria-label="`第${entry}页`" :aria-current="state.page===entry?'page':undefined" @click="$emit('page',entry)">{{ entry }}</button></template><button type="button" :disabled="busy||!data.pagination?.hasMore" aria-label="下一页" @click="$emit('page',state.page+1)">›</button></div></footer>
    </section>
  </div>
</template>
<script setup>
import {computed,ref,watch} from 'vue'
import {useTablePageSize} from '../composables/useTablePageSize.js'
const props=defineProps({data:{type:Object,required:true},state:{type:Object,required:true},manager:Object,activeTeam:Object,productName:String,unit:String,busy:Boolean,organization:Object})
const emit=defineEmits(['role','relation','query','manager','page','page-size'])
const tableScroll=ref(null)
useTablePageSize(tableScroll,{rowHeight:50,defaultSize:6,onChange:size=>emit('page-size',size)})
const expanded=ref('')
watch(()=>props.data.items,()=>{expanded.value=''})
const modeLabel=computed(()=>props.state.filter==='change'?'异动':'低产')
const channelView=computed(()=>props.state.managerCode?props.state.relation==='所管渠道':!['own','people'].includes(props.state.team))
const format=value=>value==null||!Number.isFinite(Number(value))?'—':Number(value).toLocaleString('zh-CN',{maximumFractionDigits:2})
const roleText=value=>value==='商企经理1'?'商企经理':value||'—'
const shortName=value=>String(value||'').replace(/分公司$/,'')
const gridName=id=>props.organization?.grids?.find(g=>g.gridId===id)?.gridName||String(id||'').split('::').slice(1).join('::')||'网格未维护'
const share=stats=>stats.total>0&&stats[props.state.filter]!=null?`${(stats[props.state.filter]/stats.total*100).toFixed(1)}%`:'—'
const signed=value=>value==null?'—':`${value>0?'+':''}${format(value)}`
const showCode=item=>item.code&&!String(item.code).startsWith('tail:')&&item.role!=='末梢渠道'
const columns=computed(()=>props.state.filter==='change'?9:7)
const size=computed(()=>props.data.pagination?.pageSize||6)
const start=computed(()=>(props.state.page-1)*size.value+1),end=computed(()=>start.value+(props.data.items?.length||0)-1)
const pages=computed(()=>Math.max(1,Math.ceil((props.data.pagination?.total||0)/size.value)))
const pageEntries=computed(()=>{const last=pages.value,current=props.state.page;if(last<=7)return Array.from({length:last},(_,i)=>i+1);const list=[1];if(current>3)list.push('before');for(let p=Math.max(2,current-1);p<=Math.min(last-1,current+1);p++)list.push(p);if(current<last-2)list.push('after');list.push(last);return list})
</script>
