<template>
 <section v-if="permission.isSuperAdmin" class="usage-log-export" aria-label="使用日志导出">
  <h3>使用日志</h3><p>按日期导出所有账号的登录及使用情况，包含账号汇总和操作明细。</p>
  <div class="usage-filters"><label>开始日期<input v-model="startDate" type="date" :disabled="busy"></label><label>结束日期<input v-model="endDate" type="date" :disabled="busy"></label></div>
  <label class="usage-phone">手机号（可不填）<input v-model.trim="phone" type="tel" maxlength="11" placeholder="留空导出全部账号" :disabled="busy"></label>
  <button type="button" :disabled="busy" @click="download">{{busy?'正在导出…':'导出使用日志'}}</button>
  <p v-if="message" role="status" class="usage-message" :class="{error:failed}">{{message}}</p>
 </section>
</template>
<script setup>
import {ref} from 'vue'
import {isMock} from '../api/client.js'
import {fetchUsagePage} from '../api/usageLogs.js'
import {downloadUsageLogs} from '../utils/usageLogExport.js'
import {notifyUsageExport} from '../utils/usageTracking.js'
const props=defineProps({permission:{type:Object,required:true},token:{type:String,required:true}})
const today=new Date(Date.now()+8*3600000).toISOString().slice(0,10)
const startDate=ref(today.slice(0,7)+'-01'),endDate=ref(today),phone=ref(''),busy=ref(false),message=ref(''),failed=ref(false)
async function download(){
 if(busy.value)return
 message.value='';failed.value=false
 if(props.permission.isSuperAdmin!==true)return
 if(!startDate.value||!endDate.value||startDate.value>endDate.value){failed.value=true;message.value='请选择有效的开始和结束日期';return}
 if(phone.value&&!/^1\d{10}$/.test(phone.value)){failed.value=true;message.value='请输入完整的11位手机号，或留空';return}
 const token=props.token,user={...props.permission},filters={startDate:startDate.value,endDate:endDate.value,phone:phone.value}
 busy.value=true
 try{
  const n=await downloadUsageLogs(p=>fetchUsagePage(p,token,user),filters,isMock,()=>props.token===token&&props.permission.isSuperAdmin===true)
  notifyUsageExport('数据导入');message.value=`已导出 ${n} 条日志（含账号汇总）`
 }catch(e){failed.value=true;message.value=e.message||'日志导出失败，请重试'}finally{busy.value=false}
}
</script>
<style scoped>
.usage-log-export{margin:24px 0;padding:20px;background:#fff;border:1px solid #bdd7f4;border-radius:14px;color:#163b60}.usage-log-export h3{margin:0 0 10px;font-size:20px}.usage-log-export p{font-size:14px;line-height:1.7;color:#65819b}.usage-filters{display:grid;grid-template-columns:1fr 1fr;gap:14px}.usage-log-export label{display:flex;flex-direction:column;gap:8px;font-size:15px;font-weight:600;min-width:0}.usage-log-export input{box-sizing:border-box;width:100%;min-width:0;padding:10px;border:1px solid #b9d4f3;border-radius:7px;background:white;color:#153d63;font:inherit}.usage-phone{margin:15px 0}.usage-log-export button{width:100%;padding:12px;border:0;border-radius:8px;background:#0877fb;color:#fff;font:inherit;font-weight:700}.usage-log-export button:disabled{opacity:.6}.usage-message.error{color:#d83f4b}
</style>
