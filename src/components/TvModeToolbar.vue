<template>
 <aside class="tv-display-bar" aria-label="电视模式工具栏">
  <button type="button" class="tv-brand-home" aria-label="电视模式返回工作台" @click="$emit('navigate','workbench')"><TvBrand/></button>
  <nav class="tv-main-nav" aria-label="电视模式导航"><button v-for="item in items" :key="item.id" type="button" :class="{active:activeStage===item.id}" :aria-current="activeStage===item.id?'page':undefined" @click="$emit('navigate',item.id)"><svg viewBox="0 0 24 24" aria-hidden="true"><path :d="item.icon"/></svg><span>{{ item.name }}</span></button></nav>
  <div class="tv-sidebar-footer"><button v-if="stage!=='workbench'" class="tv-home-return" type="button" @click="$emit('navigate','workbench')"><span aria-hidden="true">←</span> 返回工作台</button><div class="tv-display-actions"><button v-if="fullscreenSupported" type="button" @click="$emit('fullscreen')">{{ fullscreen?'退出全屏':'全屏显示' }}</button><button type="button" class="tv-exit" @click="$emit('exit')">退出电视模式</button></div></div>
  <p v-if="hint" class="tv-fullscreen-hint" role="status">{{ hint }}</p>
 </aside>
</template>
<script setup>
import {computed} from 'vue'
import TvBrand from './TvBrand.vue'
const props=defineProps({stage:String,scope:String,admin:Boolean,fullscreen:Boolean,fullscreenSupported:Boolean,hint:String})
defineEmits(['navigate','fullscreen','exit'])
const items=computed(()=>[
 {id:'workbench',name:'工作台',icon:'m3 11 9-8 9 8M5 10v11h5v-7h4v7h5V10'},
 {id:'broadband',name:'宽带一号工程',icon:'M3 8a14 14 0 0 1 18 0M6 12a9 9 0 0 1 12 0M9 16a4 4 0 0 1 6 0M12 20h.01'},
 {id:'rollout',name:'宽带攻坚调度',icon:'M5 5h14v15H5zM5 10h14M8 2v6M16 2v6'},
 {id:'warnings',name:'队伍盯控',icon:'M15 21H3v-3a6 6 0 0 1 12 0v3ZM9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM16 4a4 4 0 0 1 0 7M18 14a5 5 0 0 1 3 5v2'},
 {id:'search',name:'产能速查',icon:'M16 16l6 6M19 10a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM5 11l3-3 3 3 4-5'},
 {id:'overview',name:'生产总览',icon:'M4 21V12M10 21V6M16 21V9M22 21V2'},
 {id:'installerOrders',name:'上门配餐',icon:'M6 2h8l5 5v15H6zM14 2v6h5M9 12h7m-7 4h7'},
 {id:'installerSalary',name:'装维薪酬',icon:'M20 5c0 4-16 4-16 0s16-4 16 0ZM4 5v14c0 4 16 4 16 0V5M4 12c0 4 16 4 16 0M4 17c0 4 16 4 16 0'},
 ...(props.admin?[{id:'imports',name:'数据导入',icon:'M12 16V2m-5 5 5-5 5 5M3 15v6h18v-6'}]:[])
])
const activeStage=computed(()=>['branches','grids'].includes(props.stage)?'overview':['warnings','monitor','alerts'].includes(props.stage)?'warnings':props.stage)
</script>
