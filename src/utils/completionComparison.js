// Compare raw rates against the authoritative city total, never an average of rows.
export function completionTone(value, city, tier='base') {
 const rate=value?.[`${tier}CompletionRate`],baseline=city?.[`${tier}CompletionRate`]
 if(!Number.isFinite(value?.[`${tier}Target`])||value[`${tier}Target`]<=0||!Number.isFinite(city?.[`${tier}Target`])||city[`${tier}Target`]<=0||!Number.isFinite(rate)||!Number.isFinite(baseline))return ''
 const difference=rate-baseline
 return Math.abs(difference)<1e-9?'':difference<0?'tv-completion-below':'tv-completion-above'
}
