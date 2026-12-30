// Ejecutar en la pestaña de api-web.nhle.com DESPUÉS de cupgames_nhl.js (que dejó window.__G).
// Antes, definir window.__CG_TAB = nombre exacto de la pestaña de la ronda (p. ej. '1ª Ronda Copa 27').
// Compara los partidos recalculados (__G) con el detalle ya publicado en GitHub (data.json) y deja en
// window.__D solo los puestos que han cambiado: {"tab":..., "d":{ABBR:{puesto:[[MM-DD,jugador,NHL,rival,...stats]]}}}
// y en window.__DH su hash djb2. Devuelve [longitud, hash, nº de puestos cambiados, resumen].
(async()=>{
const G=JSON.parse(window.__G);const TAB=window.__CG_TAB;
const AB=[['aik','AIK'],['almer','ALS'],['catal','CAT'],['heinek','HAW'],['blackhawk','HAW'],['canaria','CAN'],['zalec','ZAL'],['chimin','HCM'],['pigs','HCM'],['villar','VLP'],['villa','VLP'],['steam','ROL'],['rollers','ROL'],['starbury','HRS'],['alhambra','SHA'],['sharks','SHA'],['salou','SAL'],['menorca','MEN'],['jurassic','JUR']];
const ab=n=>{const k=(n||'').toLowerCase().replace(/[^a-z]/g,'');const x=AB.find(([w])=>k.includes(w));return x?x[1]:null};
const c=await fetch('https://api.github.com/repos/ANieves74/dinastianhl/commits?per_page=1&path=data.json',{cache:'no-store'}).then(r=>r.json());
const D=await fetch('https://raw.githubusercontent.com/ANieves74/dinastianhl/'+c[0].sha+'/data.json',{cache:'no-store'}).then(r=>r.json());
const pub={};
for(const cp of D.copas||[])for(const r of cp.rounds||[])if(r.tab===TAB)for(const m of r.matches||[]){if(m.a&&m.ga)pub[ab(m.a)]=m.ga;if(m.b&&m.gb)pub[ab(m.b)]=m.gb}
const key=rows=>(rows||[]).filter(Boolean).map(g=>g.map(v=>typeof v==='number'||/^-?[\d.]+$/.test(String(v))?String(+v):String(v)).join(' ')).join(';');
const d={};let n=0;const sum=[];
for(const a in G){const P=pub[a]||{};const slots=new Set([...Object.keys(G[a]),...Object.keys(P)]);
 for(const s of slots){const nw=(G[a][s]||[]).filter(Boolean);if(key(nw)!==key(P[s])){(d[a]=d[a]||{})[s]=nw;n++;sum.push(a+s+':'+(P[s]||[]).length+'>'+nw.length)}}}
window.__D=JSON.stringify({tab:TAB,d});let h=5381;for(const ch of window.__D)h=((h*33)^ch.charCodeAt(0))>>>0;window.__DH=h;
return [window.__D.length,h,n,sum.join(' ')]})()
