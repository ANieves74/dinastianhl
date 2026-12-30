// Ejecutar en la pestaña de api-web.nhle.com (misma pestaña, después de cupgames_fantrax.js, que dejó los datos en window.name).
// Empareja con boxscores y play-by-play (SH, FW, FL, SA) y deja:
//   window.__G  = {ABBR:{hueco:[[MM-DD,jugador,NHL,rival,...stats]]}}  (completo, para revisar sumas)
//   window.__C  = JSON compacto para raw/cupgames.json -> {"N":["Jugador|NHL",...],"o":{ABBR:{hueco:"MM-DD idx rival v1 v2...;..."}}}
//   window.__CH = hash djb2 de __C (para comprobar la copia al unirla en python)
// Devuelve [longitud de __C, avisos]. Patinadores: G A PPG BG4 PPA SH HIT BLK TK Gv FW FL TOIsh(seg). Porteros: W GAA SV SA.
(async()=>{
const FX=JSON.parse(window.name.slice(2));
const TM={LA:'LAK',NJ:'NJD',SJ:'SJS',TB:'TBL',UTAH:'UTA',UTH:'UTA',MON:'MTL',WAS:'WSH',CLS:'CBJ',CMB:'CBJ',NAS:'NSH',CAL:'CGY',WIN:'WPG',VEG:'VGK',ARI:'UTA'};
const deacc=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const nk=s=>{s=deacc(s);const i=s[0];const rest=s.replace(/^[a-z]+\.?\s*/,'');return i+rest.replace(/[^a-z]/g,'')};
const dates=new Set();for(const a in FX)for(const s in FX[a])for(const g of FX[a][s])dates.add(g.dt);
const B={};
for(const dt of [...dates].sort()){
 const sc=await fetch('/v1/score/'+dt).then(r=>r.json());
 await Promise.all((sc.games||[]).filter(gm=>!gm.gameDate||gm.gameDate===dt).map(async gm=>{
  const [bx,pb]=await Promise.all([fetch('/v1/gamecenter/'+gm.id+'/boxscore').then(r=>r.json()),fetch('/v1/gamecenter/'+gm.id+'/play-by-play').then(r=>r.json())]);
  const fw={},fl={};for(const p of pb.plays||[])if(p.typeDescKey==='faceoff'){const w=p.details?.winningPlayerId,l=p.details?.losingPlayerId;if(w)fw[w]=(fw[w]||0)+1;if(l)fl[l]=(fl[l]||0)+1}
  for(const side of ['awayTeam','homeTeam']){const ab=bx[side].abbrev;const opp=bx[side==='awayTeam'?'homeTeam':'awayTeam'].abbrev;const ps=bx.playerByGameStats[side];
   for(const grp of ['forwards','defense','goalies'])for(const p of ps[grp]||[]){
    const k=dt+'|'+ab+'|'+nk(p.name.default);(B[k]=B[k]||[]).push({grp,ab,vs:(side==='awayTeam'?'@':'')+opp,sog:p.sog,g:p.goals,hit:p.hits,blk:p.blockedShots,fw:fw[p.playerId]||0,fl:fl[p.playerId]||0,sa:p.saveShotsAgainst})}}
 }))}
const res={},warn=[];const toS=t=>{if(!t)return 0;const [m,s]=t.split(':').map(Number);return m*60+s};
for(const a in FX){res[a]={};for(const s in FX[a])res[a][s]=FX[a][s].map(g=>{
  const tm=TM[g.tm]||g.tm;const ws=deacc(g.name).split(' ');const key=g.dt+'|'+tm+'|'+ws[0][0]+ws.slice(1).join('').replace(/[^a-z]/g,'');
  let c=B[key]||[];
  if(c.length>1){const isD=s[0]=='D',isG=s=='G';c=c.filter(x=>isG?x.grp=='goalies':(isD?x.grp=='defense':x.grp=='forwards'));if(c.length>1)c=c.filter(x=>x.hit==+g.HIT&&x.blk==+g.BLK)}
  if(c.length!=1){warn.push('NF '+a+s+' '+g.dt.slice(5));return null}
  const x=c[0],d=g.dt.slice(5);
  if(s=='G'){const [sv,sa]=(x.sa||'0/0').split('/').map(Number);if(sv!=+g.SV)warn.push('SV '+a+' '+d);return [d,g.name,x.ab,x.vs,+(g.W||0),+g.GAA,+g.SV,sa]}
  if(x.g!=+g.G||x.hit!=+g.HIT||x.blk!=+g.BLK)warn.push('MM '+a+s+' '+d);
  return [d,g.name,x.ab,x.vs,+g.G,+g.A,+g.PPG,+g.BG4,+g.PPA,x.sog,+g.HIT,+g.BLK,+g.TK,+g.Gv,x.fw,x.fl,toS(g.TOI)]})}
window.__G=JSON.stringify(res);
const N=[],ix=n=>{let i=N.indexOf(n);if(i<0){N.push(n);i=N.length-1}return i};const o={};
for(const a in res){o[a]={};for(const s in res[a])o[a][s]=res[a][s].filter(Boolean).map(g=>[g[0],ix(g[1]+'|'+g[2]),g[3],...g.slice(4)].join(' ')).join(';')}
window.__C=JSON.stringify({N,o});let h=5381;for(const ch of window.__C)h=((h*33)^ch.charCodeAt(0))>>>0;window.__CH=h;
return [window.__C.length,warn.join(' ; ').replace(/[^A-Za-z0-9 ;-]/g,'')]})()
