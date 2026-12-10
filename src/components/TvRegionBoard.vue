<template>
 <section class="tv-region-board tv-region-multi" :class="{'tv-region-city':level==='city','tv-region-capacity-only':!showTargets,'tv-region-fit':regions.length<=5}" aria-label="区域产能对比">
  <header><h3>{{ title||(level==='city'?'分公司':'网格')+'产能对比' }}</h3><span class="tv-region-all-products">放号 · 高套 · 手宽新增</span></header>
  <div class="tv-region-table-scroll">
   <table v-if="regions.length===1" class="tv-region-single-table" aria-label="三项产品产能明细">
    <colgroup><col :style="{width:showTargets?'20%':'50%'}"><col :style="{width:showTargets?'14%':'50%'}"><template v-if="showTargets"><col v-for="n in 6" :key="n"></template></colgroup>
    <thead><tr><th :rowspan="showTargets?2:1" scope="col">产品</th><th :rowspan="showTargets?2:1" scope="col">{{ productionLabel }}</th><th v-for="tier in showTargets?tiers:[]" :key="tier.key" colspan="2" scope="colgroup" class="tv-region-tier-heading" :class="'tv-region-tier-'+tier.key">{{ tier.label }}</th></tr><tr v-if="showTargets"><template v-for="tier in tiers" :key="tier.key"><th scope="col" class="tv-region-tier-start">完成率</th><th scope="col">缺口</th></template></tr></thead>
    <tbody><tr v-for="group in displayGroups" :key="group.productId"><th scope="row">{{ productName(group) }}</th><td>{{ format(value(regions[0],group).production) }}<small v-if="value(regions[0],group).production!=null">{{ group.unit }}</small></td><template v-for="tier in showTargets?tiers:[]" :key="tier.key"><td class="tv-region-rate tv-region-tier-start" :class="completionTone(value(regions[0],group),cityValue(group),tier.key)">{{ completion(value(regions[0],group),tier.key) }}</td><td class="tv-region-gap" :class="{'tv-warning':value(regions[0],group)[tier.key+'Gap']>0}">{{ format(value(regions[0],group)[tier.key+'Gap']) }}<small v-if="value(regions[0],group)[tier.key+'Gap']!=null">{{ group.unit }}</small></td></template></tr></tbody>
   </table>
   <table v-else class="tv-region-products-table" aria-label="三项产品区域对比">
    <colgroup><col :style="{width:showTargets?'9%':'22%'}"><template v-for="group in displayGroups" :key="group.productId"><col v-for="n in showTargets?7:1" :key="n"></template></colgroup>
    <thead><tr><th scope="col" :rowspan="showTargets?3:2">{{ level==='city'?'分公司':'网格' }}</th><th v-for="group in displayGroups" :key="group.productId" scope="colgroup" :colspan="showTargets?7:1" class="tv-region-product-heading">{{ productName(group) }}</th></tr><tr><template v-for="group in displayGroups" :key="group.productId"><th scope="col" :rowspan="showTargets?2:1" class="tv-region-product-start">{{ productionLabel }}</th><th v-for="tier in showTargets?tiers:[]" :key="tier.key" scope="colgroup" colspan="2" class="tv-region-tier-heading" :class="'tv-region-tier-'+tier.key">{{ tier.label }}</th></template></tr><tr v-if="showTargets"><template v-for="group in displayGroups" :key="group.productId"><template v-for="tier in tiers" :key="tier.key"><th scope="col" class="tv-region-tier-start">完成率</th><th scope="col">缺口</th></template></template></tr></thead>
    <tbody><tr v-for="region in regions" :key="region.id"><th scope="row">{{ String(region.name||'未提供').replace(/分公司$/,'') }}</th><template v-for="group in displayGroups" :key="group.productId"><td class="tv-region-product-start">{{ format(value(region,group).production) }}</td><template v-for="tier in showTargets?tiers:[]" :key="tier.key"><td class="tv-region-rate tv-region-tier-start" :class="completionTone(value(region,group),cityValue(group),tier.key)">{{ completion(value(region,group),tier.key) }}</td><td class="tv-region-gap" :class="{'tv-warning':value(region,group)[tier.key+'Gap']>0}">{{ format(value(region,group)[tier.key+'Gap']) }}</td></template></template></tr></tbody>
   </table>
  </div>
  <p v-if="!regions.length" class="tv-region-empty">当前范围暂无区域产能</p>
  <footer><span>{{ period==='day'?'日目标':'月目标' }}读取对应区域配置 · 单位：户</span><span v-if="showTargets" class="tv-comparison-legend">同产品、同周期、同档目标与全市完成率比较：<b class="tv-legend-below">低于标红</b> · <b class="tv-legend-above">高于标绿</b> · 持平不标色</span></footer>
 </section>
</template>
<script setup>
import {computed} from 'vue'
import {completionTone} from '../utils/completionComparison.js'
const props=defineProps({groups:{type:Array,default:()=>[]},period:String,level:String,showTargets:Boolean,title:String})
const tiers=[{key:'min',label:'底线值'},{key:'base',label:'基础值'},{key:'challenge',label:'挑战值'}]
const displayGroups=computed(()=>['newNumbers','plan119','homeBroadband'].map(id=>props.groups.find(group=>group.productId===id)).filter(Boolean))
const regions=computed(()=>{const result=new Map();for(const group of displayGroups.value)for(const row of group.rows||[])if(!result.has(row.id))result.set(row.id,{id:row.id,name:row.name});return [...result.values()]})
const productionLabel=computed(()=>props.period==='day'?'当日完成':'本月累计')
const productName=group=>String(group.productName||'').replace(/^129\+\s*/,'')
const value=(region,group)=>{const row=(group.rows||[]).find(row=>row.id===region.id);return (props.period==='day'?row?.daily:row)||{}}
const cityValue=group=>props.period==='day'?group.baseline?.daily:group.baseline
const format=value=>value==null?'—':Number(value).toLocaleString('zh-CN',{maximumFractionDigits:1})
const completion=(row,tier)=>row[tier+'Target']==null?'未设目标':row[tier+'Target']===0?'基数为0':row[tier+'CompletionRate']==null?'暂无数据':format(row[tier+'CompletionRate'])+'%'
</script>
