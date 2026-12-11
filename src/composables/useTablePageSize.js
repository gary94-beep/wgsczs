import {onMounted,onActivated,onDeactivated,onBeforeUnmount,watch} from 'vue'

// The viewport-sized scroll area is independent of row contents. In particular,
// loading placeholders and expanded rows must not change the requested page size.
export function useTablePageSize(target,{enabled=()=>true,rowHeight,defaultSize,onChange}){
 let active=true,observer,frame=0,lastSize=defaultSize,measuredRowHeight=rowHeight,measuredWidth=0
 const commit=size=>{if(size!==lastSize){lastSize=size;onChange(size)}}
 function measure(){
  frame=0
  if(!active)return
  if(!enabled()||window.innerWidth<=1100){commit(defaultSize);return}
  const el=target.value
  if(!el||el.clientHeight<=0||!el.isConnected)return
  const head=el.querySelector('thead')
  if(!head)return
  if(measuredWidth!==el.clientWidth){measuredWidth=el.clientWidth;measuredRowHeight=rowHeight}
  const rows=[...el.querySelectorAll('tbody>tr')].filter(row=>row.querySelector('th'))
  // Keep the largest wrapped row at this width to avoid page-size oscillation.
  if(rows.length)measuredRowHeight=Math.max(measuredRowHeight,...rows.map(row=>row.offsetHeight))
  commit(Math.max(1,Math.min(50,Math.floor((el.clientHeight-head.offsetHeight-2)/measuredRowHeight))))
 }
 function queue(){if(!frame&&active)frame=requestAnimationFrame(measure)}
 function stop(){observer?.disconnect();observer=null;window.removeEventListener('resize',queue);if(frame)cancelAnimationFrame(frame);frame=0}
 function start(){stop();if(!active)return;if(target.value){observer=new ResizeObserver(queue);observer.observe(target.value);const table=target.value.querySelector('table');if(table)observer.observe(table)}window.addEventListener('resize',queue);queue()}
 watch([target,enabled],start,{flush:'post'})
 onMounted(start)
 onActivated(()=>{active=true;start()})
 onDeactivated(()=>{active=false;stop()})
 onBeforeUnmount(()=>{active=false;stop()})
}
