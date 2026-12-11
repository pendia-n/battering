export const PERIOD=168*3600*1000;
// 12 December 2026 00:05 UTC+3. Every period boundary is the same local time.
export const ANCHOR=Date.UTC(2026,11,11,21,5);
export const periodOf=(now=Date.now())=>Math.floor((now-ANCHOR)/PERIOD);
export const periodEnd=p=>ANCHOR+(p+1)*PERIOD;
export const prizes=[120,116,113,109,105,102,98,94,91,87,83,79,76,72,68,65,61,57,54,50];
export const prize=rank=>prizes[rank-1]||0;
export const rewardDay=now=>new Date(now+175*60000).toISOString().slice(0,10);
export function compare(a,b){return b.cleared-a.cleared||((b.survived/b.spawned)-(a.survived/a.spawned))||b.kills-a.kills}
export function standings(rows){const sorted=[...rows].sort((a,b)=>compare(a,b)||a.user_id.localeCompare(b.user_id));const out=[];for(let i=0;i<sorted.length;){let j=i+1;while(j<sorted.length&&compare(sorted[i],sorted[j])===0)j++;const pot=Array.from({length:j-i},(_,n)=>prize(i+n+1)).reduce((a,b)=>a+b,0),base=Math.floor(pot/(j-i)),extra=pot%(j-i);for(let n=i;n<j;n++)out.push({...sorted[n],rank:i+1,reward:base+(n-i<extra?1:0)});i=j}return out}
export function validateClear(run,data,now){if(run.closed)throw Error('This run has ended.');if(periodOf(now)!==run.period)throw Error('Competition ended; start a new ranked run.');if(data.level!==run.next_level)throw Error('Round sequence mismatch.');const duration=180000;if(now-run.round_started<duration-1000)throw Error('Round finished too early.');for(const key of ['spawned','survived','kills'])if(!Number.isSafeInteger(data[key])||data[key]<0)throw Error('Invalid round statistics.');if(data.spawned<15||data.spawned>18||data.survived>data.spawned||data.kills>1000)throw Error('Invalid round statistics.');const fail=Math.max(1,Math.floor(data.spawned*(.95-.65*Math.max(0,Math.min(1,(data.level-1)/19)))))+1;if(data.spawned-data.survived>=fail)throw Error('NPC loss limit reached.');return true}
