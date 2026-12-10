export const installerBranches=['城区分公司','高新分公司','东部分公司','南部分公司','北部分公司']
export const installerSourceBranch=value=>installerBranches.find(branch=>String(value??'').trim().slice(0,2)===branch.slice(0,2))||'其他'
export const installerSourceTown=value=>String(value??'').trim()
export function installerRegionOptions(rows,kind){const branches=new Map(),grids=new Map();for(const row of rows){const rawBranch=kind==='salary'?row.branch:kind==='complaint'?row.source_branch??row.branch:row.center,b=installerSourceBranch(rawBranch),g=installerTownLabel(kind==='salary'?row.grid:row.town);if(!branches.has(b))branches.set(b,{branchId:b,branchName:b});if(g)grids.set(b+'::'+g,{branchId:b,gridId:b+'::'+g,gridName:g})}return {branches:[...branches.values()],grids:[...grids.values()]}}

export function installerTownLabel(value){const text=String(value??'').trim();return ['', '其他','未知','未匹配','未分配','未确定','待匹配','暂无','未提供','-','--','—','null','NULL','undefined'].includes(text)?'未知':text}
export const installerBranchLabel=(value,salary=false)=>installerSourceBranch(value)==='其他'?'未知':salary?String(value??'').trim():installerSourceBranch(value).slice(0,2)

export function installerRegionalScope(permission){
 const branch=installerSourceBranch(permission?.branchName||permission?.branchId)
 return branch==='其他'?'未知':branch
}

export function installerBranchChoices(organization,permission){
 const regional=['branch','grid'].includes(permission?.role),own=installerSourceBranch(permission?.branchName||permission?.branchId),choices=new Map()
 for(const row of organization?.branches||[]){const id=installerSourceBranch(row.branchId);if(regional&&id!==own&&id!=='其他')continue;choices.set(id,{branchId:id,branchName:id})}
 if(regional&&own!=='其他')choices.set(own,{branchId:own,branchName:own})
 return [...choices.values()].sort((a,b)=>[...installerBranches,'其他'].indexOf(a.branchId)-[...installerBranches,'其他'].indexOf(b.branchId))
}
export function installerSelectedBranch(value,permission,choices){
 const regional=['branch','grid'].includes(permission?.role),own=installerSourceBranch(permission?.branchName||permission?.branchId)
 const selected=value?installerSourceBranch(value):''
 if(selected&&choices.some(row=>row.branchId===selected)&&(!regional||selected===own||selected==='其他'))return selected
 return regional&&own!=='其他'?own:''
}
