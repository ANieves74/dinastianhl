// Ejecutar en una pestaña de fantrax.com (javascript_tool), los lunes.
// Compara las plantillas de Fantrax (API oficial, clave de la liga) con las del Excel publicadas en GitHub (data.json)
// y deja en window.__R solo lo necesario para roster_ops.py / sort_rosters.py:
//   {"tx":[transacciones de los últimos 8 días de los jugadores que difieren], "ros":{ABBR:[[nombre,'C,LW',statusId],...]} (solo equipos con cambios),
//    "old":["ABBR: diferencia antigua sin transacción reciente", ...]}
// y en window.__RH su hash djb2. Devuelve [longitud, hash, nº de transacciones, nº de equipos, nº de diferencias antiguas].
(async()=>{
const L='jtxt8esymo42m2vg',K='apiKey=yxqclei0s1tsoelq';
const ALL={AIK:'6qx30znlmo42m2w1',ALS:'egetmg2kmo42m2w1',CAT:'4mf7nm98mo42m2w1',HAW:'r02rcafhmo42m2w1',CAN:'0ya29a3nmo42m2w1',ZAL:'iz8tcdkamo42m2w1',HCM:'mfcpq49amo42m2w1',VLP:'w80qs6c8mo42m2w1',ROL:'579c45wymo42m2w1',HRS:'kklpg1x1mo42m2w1',SHA:'7y27ranpmo42m2w1',SAL:'623r6bxvmo42m2w1',MEN:'xopxutrwmo42m2w1',JUR:'hww1xguemo42m2w1'};
const INV={};for(const k in ALL)INV[ALL[k]]=k;
const IGN=['ryanellis','toreykrug'];// retirados que siguen contando
const nn=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z]/g,'');
const lev=(s,t)=>{const m=s.length,n=t.length;let p=[...Array(n+1).keys()];for(let i=1;i<=m;i++){const c=[i];for(let j=1;j<=n;j++)c[j]=Math.min(p[j]+1,c[j-1]+1,p[j-1]+(s[i-1]===t[j-1]?0:1));p=c}return p[n]};
const same=(a,b)=>{const A=nn(a),B=nn(b);if(A===B)return true;const x=String(a).trim().split(/\s+/),y=String(b).trim().split(/\s+/);if(nn(x[x.length-1])===nn(y[y.length-1])&&A[0]===B[0])return true;return 1-lev(A,B)/Math.max(A.length,B.length)>0.85};
const req=async(method,data)=>(await fetch('/fxpa/req?leagueId='+L,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({msgs:[{method,data}]})}).then(r=>r.json())).responses[0].data;
// Excel publicado
const c=await fetch('https://api.github.com/repos/ANieves74/dinastianhl/commits?per_page=1&path=data.json&t='+Date.now(),{cache:'no-store'}).then(r=>r.json());
const D=await fetch('https://raw.githubusercontent.com/ANieves74/dinastianhl/'+c[0].sha+'/data.json',{cache:'no-store'}).then(r=>r.json());
const XL={};for(const t of D.teams)XL[t.abbr]=t.players.filter(p=>p.n).map(p=>({n:p.n,st:/^IR/.test(p.pos)?'IR':/^Min/.test(p.pos)?'Min':'Act'}));
// Fantrax (API)
const ros=await (await fetch(`/fxea/general/getTeamRosters?leagueId=${L}&${K}`)).json();
const ids=await (await fetch(`/fxea/general/getPlayerIds?sport=NHL&${K}`)).json();
const ST={ACTIVE:'Act',RESERVE:'Act',INJURED_RESERVE:'IR',MINORS:'Min'};
const FX={};for(const tid in ros.rosters){const ab=INV[tid];if(!ab)continue;FX[ab]=ros.rosters[tid].rosterItems.map(i=>{const p=ids[i.id]||{};const nm=String(p.name||i.id).split(', ');return {n:nm.length===2?nm[1]+' '+nm[0]:nm[0],st:ST[i.status]||'Act'}})}
const diff=[];// {ab,player,what}
for(const ab in ALL){const X=XL[ab]||[],F=FX[ab]||[];
 for(const f of F){const x=X.find(p=>same(p.n,f.n));if(!x)diff.push({ab,p:f.n,w:'solo Fantrax ('+f.st+')'});else if(x.st!==f.st)diff.push({ab,p:f.n,w:x.st+'->'+f.st})}
 for(const x of X){if(IGN.includes(nn(x.n)))continue;if(!F.find(f=>same(f.n,x.n)))diff.push({ab,p:x.n,w:'solo Excel'})}}
// transacciones de los últimos 8 días (solo de los jugadores que difieren)
const MON={Jan:1,Feb:2,Mar:3,Apr:4,May:5,Jun:6,Jul:7,Aug:8,Sep:9,Oct:10,Nov:11,Dec:12};
const pd=s=>{const m=String(s).match(/(\w{3}) (\d+), (\d{4})/);return m?m[3]+'-'+String(MON[m[1]]).padStart(2,'0')+'-'+m[2].padStart(2,'0'):''};
const d0=new Date(Date.now()-8*864e5).toISOString().slice(0,10);
const txAll=[];
if(diff.length)for(const V of ['CLAIM_DROP','LINEUP_CHANGE'])for(const pg of ['1','2']){
 const d=await req('getTransactionDetailsHistory',{leagueId:L,maxResultsPerPage:'200',view:V,pageNumber:pg});
 const rows=d.table?.rows||[];let tid='',date='',minseen='9999';
 for(const x of rows){const cc={};for(const k of x.cells||[])cc[k.key]=k;if(cc.team)tid=cc.team.teamId;if(cc.date)date=pd(cc.date.content);if(date<minseen)minseen=date;if(date<d0)continue;
  const o={date,team:INV[tid]||tid,player:x.scorer?.name,pos:x.scorer?.posShortNames};
  if(V==='CLAIM_DROP')o.kind=x.transactionType==='Claim'?'claim':x.transactionType==='Drop'?'drop':x.transactionType;
  else{o.kind='lineup';o.from=cc.from?.content||'';o.to=cc.to?.content||'';if(!/Inj Res|Minors/.test(o.from+o.to))continue}
  txAll.push(o)}
 if(minseen<d0||rows.length<200)break}
const tx=txAll.filter(t=>diff.some(d=>d.ab===t.team&&same(d.p,t.player)));
const teams=[...new Set(tx.map(t=>t.team))];
const out={tx,ros:{},old:diff.filter(d=>!tx.some(t=>t.team===d.ab&&same(t.player,d.p))).map(d=>d.ab+': '+d.p+' '+d.w)};
for(const ab of teams){const d=await req('getTeamRosterInfo',{leagueId:L,teamId:ALL[ab]});out.ros[ab]=[];for(const t of d.tables||[])for(const r of t.rows||[])if(r.scorer)out.ros[ab].push([r.scorer.name,r.scorer.posShortNames,r.statusId])}
window.__R=JSON.stringify(out);let h=5381;for(const ch of window.__R)h=((h*33)^ch.charCodeAt(0))>>>0;window.__RH=h;
return [window.__R.length,h,tx.length,teams.length,out.old.length]})()
