// Ejecutar en la pestaña de fantrax.com (javascript_tool). Antes, definir:
//   window.__CG_TEAMS = ['VLP','ALS','HAW','AIK'];          // equipos de los cruces de la ronda
//   window.__CG_DATES = ['2026-12-14', ..., 'ayer'];        // días del periodo hasta ayer (fechas EE.UU.)
// Deja en window.name los 4 primeros partidos jugados de cada hueco y devuelve su longitud.
(async()=>{
const ALL={AIK:'6qx30znlmo42m2w1',ALS:'egetmg2kmo42m2w1',CAT:'4mf7nm98mo42m2w1',HAW:'r02rcafhmo42m2w1',CAN:'0ya29a3nmo42m2w1',ZAL:'iz8tcdkamo42m2w1',HCM:'mfcpq49amo42m2w1',VLP:'w80qs6c8mo42m2w1',ROL:'579c45wymo42m2w1',HRS:'kklpg1x1mo42m2w1',SHA:'7y27ranpmo42m2w1',SAL:'623r6bxvmo42m2w1',MEN:'xopxutrwmo42m2w1',JUR:'hww1xguemo42m2w1'};
const T={};for(const a of window.__CG_TEAMS)T[a]=ALL[a];
const P={206:'C1',221:'C2',224:'C3',225:'C4',203:'LW1',222:'LW2',226:'LW3',227:'LW4',204:'RW1',223:'RW2',228:'RW3',229:'RW4',202:'D1',215:'D2',216:'D3',230:'D4',231:'D5',232:'D6',201:'G'};
const C={'2130':'G','2090':'A','2210':'PPG','232z':'BG4','2200':'PPA','2147':'HIT','2092':'BLK','2295':'TK','2125':'Gv','234i':'TOI','231b':'W','2320':'GAA','2230':'SV'};
const out={};for(const a in T)out[a]={};
for(const dt of window.__CG_DATES){
 const r=await fetch('/fxpa/req?leagueId=jtxt8esymo42m2vg',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({msgs:[{method:'getLiveScoringStats',data:{leagueId:'jtxt8esymo42m2vg',newView:true,teamId:Object.values(T)[0],date:dt}}]})}).then(r=>r.json());
 const d=r.responses[0].data;
 for(const a in T){const tid=T[a];
  for(const g of ['2010','2020']){const L=((d.scorerMap||{}).ACTIVE||{})[tid]?.[g]||[];
   for(const e of L){const slot=P[e.posId];if(!slot)continue;const s=e.scorer;
    const sm=d.statsPerTeam?.allTeamsStats?.[tid]?.ACTIVE?.statsMap?.[s.scorerId]?.object2||[];
    const st={};let any=false;
    for(const x of sm)for(const c in C)if(x.scipId.includes(c)&&x.sv!==''&&x.sv!=null){st[C[c]]=x.sv;any=true}
    if(!any)continue;
    (out[a][slot]=out[a][slot]||[]).push({dt,name:s.name,tm:s.teamShortName,...st});
 }}}}
const o={};for(const a in out){o[a]={};for(const s in out[a])o[a][s]=out[a][s].slice(0,4)}
window.name='FX'+JSON.stringify(o);return window.name.length})()
