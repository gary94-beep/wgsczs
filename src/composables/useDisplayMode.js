import {computed,onMounted,onUnmounted,ref,watch} from 'vue'

const storageKey='wgsc-display-mode-v1'
export function useDisplayMode(authenticated){
 let saved='normal'
 try{if(window.localStorage.getItem(storageKey)==='tv')saved='tv'}catch{/* Display choice works without storage. */}
 const mode=ref(saved),width=ref(typeof window==='undefined'?1920:window.innerWidth)
 const fullscreen=ref(false),fullscreenHint=ref('')
 let ownsFullscreen=false
 const tvSelected=computed(()=>mode.value==='tv')
 const tvActive=computed(()=>authenticated.value&&tvSelected.value)
 // Keep a 1920px logical layout on 4K displays, including the text in existing modules.
 const tvScale=computed(()=>Math.max(1,Math.min(2.5,width.value/1920)))
 const tvShellStyle=computed(()=>tvSelected.value?{'--tv-scale':tvScale.value}:null)
 const fullscreenSupported=typeof document!=='undefined'&&typeof document.documentElement.requestFullscreen==='function'
 const updateSize=()=>{width.value=window.innerWidth}
 const updateFullscreen=()=>{fullscreen.value=!!document.fullscreenElement;if(!fullscreen.value)ownsFullscreen=false}
 function enterTv(){mode.value='tv';fullscreenHint.value='';window.scrollTo({top:0,behavior:'instant'})}
 async function leaveFullscreen(){if(ownsFullscreen&&document.fullscreenElement){try{await document.exitFullscreen()}catch{/* The browser may already have exited. */}}ownsFullscreen=false;fullscreen.value=!!document.fullscreenElement}
 async function leaveTv(){mode.value='normal';fullscreenHint.value='';await leaveFullscreen();window.scrollTo({top:0,behavior:'instant'})}
 async function toggleFullscreen(){
  fullscreenHint.value=''
  try{
   if(document.fullscreenElement)await document.exitFullscreen()
   else{await document.documentElement.requestFullscreen();ownsFullscreen=true}
   updateFullscreen()
  }catch{fullscreenHint.value='当前浏览器未能进入全屏，可使用浏览器的全屏功能。'}
 }
 watch(mode,value=>{try{window.localStorage.setItem(storageKey,value)}catch{/* Ignore unavailable storage. */}})
 watch(tvActive,active=>{if(!active)void leaveFullscreen()})
 onMounted(()=>{updateSize();updateFullscreen();window.addEventListener('resize',updateSize);document.addEventListener('fullscreenchange',updateFullscreen)})
 onUnmounted(()=>{window.removeEventListener('resize',updateSize);document.removeEventListener('fullscreenchange',updateFullscreen)})
 return {tvActive,tvSelected,tvShellStyle,fullscreen,fullscreenHint,fullscreenSupported,enterTv,leaveTv,toggleFullscreen}
}
