"""PRUEBA: recalcula los partidos de la Copa sin Chrome ni IA y los compara con la web.
Solo lee: no toca la hoja, GitHub ni Fantrax.   Uso:  python prueba_copa.py  (o desde GitHub Actions)
"""
import html, json, re, datetime as dt, unicodedata, urllib.request, urllib.parse
RONDA = '1ª Ronda Copa 27'
DESDE, HASTA = '2026-12-14', '2026-12-30'
DIA1 = dt.date(2026, 9, 29)                      # periodo 1 de Fantrax
LIGA, KEY = 'jtxt8esymo42m2vg', 'yxqclei0s1tsoelq'  # clave ya publicada en la web
IDS = dict(AIK='6qx30znlmo42m2w1', ALS='egetmg2kmo42m2w1', CAT='4mf7nm98mo42m2w1', HAW='r02rcafhmo42m2w1',
           CAN='0ya29a3nmo42m2w1', ZAL='iz8tcdkamo42m2w1', HCM='mfcpq49amo42m2w1', VLP='w80qs6c8mo42m2w1',
           ROL='579c45wymo42m2w1', HRS='kklpg1x1mo42m2w1', SHA='7y27ranpmo42m2w1', SAL='623r6bxvmo42m2w1',
           MEN='xopxutrwmo42m2w1', JUR='hww1xguemo42m2w1')
AB = [('aik','AIK'),('almer','ALS'),('catal','CAT'),('heinek','HAW'),('blackhawk','HAW'),('canaria','CAN'),('zalec','ZAL'),
      ('chimin','HCM'),('pigs','HCM'),('villa','VLP'),('steam','ROL'),('rollers','ROL'),('starbury','HRS'),
      ('alhambra','SHA'),('sharks','SHA'),('salou','SAL'),('menorca','MEN'),('jurassic','JUR')]
TM = dict(LA='LAK', NJ='NJD', SJ='SJS', TB='TBL', UTH='UTA', UTAH='UTA', MON='MTL', WAS='WSH', CLS='CBJ',
          NAS='NSH', CAL='CGY', WIN='WPG', VEG='VGK')
LAB = ['G','A','PPG','BG4','PPA','SH','HIT','BLK','TK','Gv','FW','FL','TOI']

def get(url):
    req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
    with urllib.request.urlopen(req, timeout=60) as r:
        return json.load(r)

def clave(nombre):  # inicial + apellidos, sin acentos
    s = unicodedata.normalize('NFD', nombre).encode('ascii', 'ignore').decode().lower().split()
    return s[0][0] + re.sub('[^a-z]', '', ''.join(s[1:]))

def seg(t):
    m, s = (t or '0:00').split(':'); return int(m) * 60 + int(s)

FALLOS, FICHAS = [], {}

def toi_sh(gid):  # acta oficial (Event Summary): tiempo en inferioridad
    url = f'https://www.nhl.com/scores/htmlreports/20262027/ES{str(gid)[4:]}.HTM'
    try:
        req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
        with urllib.request.urlopen(req, timeout=60) as r:
            doc = r.read().decode('utf-8', 'replace')
    except Exception as e:
        FALLOS.append(f'acta {gid}: {e}')
        return {}
    res = {}
    for fila in re.findall(r'<tr class="(?:even|odd)Color">(.*?)</tr>', doc, re.S):
        c = [html.unescape(re.sub('<[^>]+>', '', x)).strip() for x in re.findall(r'<td[^>]*>(.*?)</td>', fila, re.S)]
        if len(c) > 14 and c[0].isdigit() and ',' in c[2]:
            ape, nom = c[2].split(',', 1)
            res[(int(c[0]), clave(nom.strip() + ' ' + ape.replace(' ', '')))] = seg(c[13]) if ':' in c[13] else 0
    if not res:
        FALLOS.append(f'acta {gid}: no se pudo leer')
    return res

def ficha(pid, gid):  # registro por partido del jugador: PPP y goles ganadores
    if pid not in FICHAS:
        r = get(f'https://api-web.nhle.com/v1/player/{pid}/game-log/20262027/2')
        FICHAS[pid] = {g['gameId']: g for g in r['gameLog']}
    return FICHAS[pid].get(gid, {})

def completa(x):
    if x['portero']:
        return x['v']
    v, f = list(x['v']), ficha(x['pid'], x['gid'])
    v[3] += f.get('gameWinningGoals', 0)
    v[4] = f.get('powerPlayPoints', 0) - f.get('powerPlayGoals', 0)
    return v

def nhl_dia(dia):
    jug = {}
    for g in get(f'https://api-web.nhle.com/v1/score/{dia}')['games']:
        base = f"https://api-web.nhle.com/v1/gamecenter/{g['id']}"
        box, pbp = get(base + '/boxscore'), get(base + '/play-by-play')
        sh = toi_sh(g['id'])
        fw, fl, extra = {}, {}, {}
        for p in pbp.get('plays', []):
            d, tipo = p.get('details', {}), p.get('typeDescKey')
            if tipo == 'faceoff':
                fw[d.get('winningPlayerId')] = fw.get(d.get('winningPlayerId'), 0) + 1
                fl[d.get('losingPlayerId')] = fl.get(d.get('losingPlayerId'), 0) + 1
            if tipo == 'goal' and (p.get('periodDescriptor', {}).get('periodType') == 'SO'
                                   or p.get('situationCode') in ('0101', '1010')):  # shootout o penalti
                extra[d.get('scoringPlayerId')] = extra.get(d.get('scoringPlayerId'), 0) + 1
        for lado, otro in (('awayTeam', 'homeTeam'), ('homeTeam', 'awayTeam')):
            rival = ('@' if lado == 'awayTeam' else '') + box[otro]['abbrev']
            for grupo, lista in box['playerByGameStats'][lado].items():
                for p in lista:
                    if not seg(p.get('toi')):
                        continue
                    i = p['playerId']
                    x = dict(tm=box[lado]['abbrev'], rival=rival, portero=grupo == 'goalies', defensa=grupo == 'defense')
                    if x['portero']:
                        x['v'] = [int(p.get('decision') == 'W'),
                                  round(p.get('goalsAgainst', 0) * 3600 / seg(p['toi']), 2),
                                  p.get('saves', 0), p.get('shotsAgainst', 0)]
                    else:
                        x.update(pid=i, gid=g['id'])
                        x['v'] = [p.get('goals', 0), p.get('assists', 0), p.get('powerPlayGoals', 0),
                                  extra.get(i, 0), 0, p.get('sog', 0), p.get('hits', 0),
                                  p.get('blockedShots', 0), p.get('takeaways', 0), p.get('giveaways', 0),
                                  fw.get(i, 0), fl.get(i, 0),
                                  sh.get((p.get('sweaterNumber'), clave_box(i, p)), 0)]
                    jug.setdefault(clave_box(i, p), []).append(x)
    return jug

def clave_box(i, p):  # el boxscore trae "J. Kulich"
    return clave(p['name']['default'].replace('.', '. '))

def main():
    web = get('https://raw.githubusercontent.com/ANieves74/dinastianhl/main/data.json')
    ronda = next(r for c in web['copas'] for r in c['rounds'] if r.get('tab') == RONDA)
    pub = {}
    for m in ronda['matches']:
        for lado, g in (('a', 'ga'), ('b', 'gb')):
            if m.get(lado):
                n = re.sub('[^a-z]', '', m[lado].lower())
                pub[next(a for k, a in AB if k in n)] = m.get(g) or {}
    fich = get(f'https://www.fantrax.com/fxea/general/getPlayerIds?sport=NHL&apiKey={KEY}')
    mio = {a: {} for a in pub}
    d, fin, avisos = dt.date.fromisoformat(DESDE), dt.date.fromisoformat(HASTA), []
    while d <= fin:
        print('Leyendo', d, flush=True)
        ros = get(f'https://www.fantrax.com/fxea/general/getTeamRosters?leagueId={LIGA}&apiKey={KEY}'
                  f'&period={(d - DIA1).days + 1}')['rosters']
        nhl = nhl_dia(d.isoformat())
        for a in pub:
            for it in ros[IDS[a]]['rosterItems']:
                if it['status'] != 'ACTIVE':
                    continue
                hueco = it['position'] if it['position'] == 'G' or it['position'][-1].isdigit() else it['position'] + '1'
                f = fich.get(it['id'], {})
                nombre = ' '.join(reversed(str(f.get('name', it['id'])).split(', ')))
                c = [x for x in nhl.get(clave(nombre), []) if x['portero'] == (hueco == 'G')] if ' ' in nombre else []
                if len(c) > 1:
                    c = [x for x in c if x['tm'] == TM.get(f.get('team'), f.get('team'))]
                    if len(c) > 1:  # dos del mismo equipo: defensa o delantero
                        c = [x for x in c if x['defensa'] == (hueco[0] == 'D')]
                    if len(c) != 1:
                        avisos.append(f'nombre ambiguo: {a} {hueco} {nombre} {d}')
                        continue
                filas = mio[a].setdefault(hueco, [])
                if c and len(filas) < 4:
                    filas.append([d.strftime('%m-%d'), nombre, c[0]['tm'], c[0]['rival'], *completa(c[0])])
        d += dt.timedelta(1)

    iguales, total, difs = 0, 0, []
    for a in pub:
        for h in sorted(set(pub[a]) | set(mio[a])):
            w = {g[0]: g for g in pub[a].get(h, []) if g}
            m = {g[0]: g for g in mio[a].get(h, [])}
            for f in sorted(set(w) | set(m)):
                total += 1
                if f not in w or f not in m:
                    x = w.get(f) or m.get(f)
                    difs.append(f"{a} {h} {f} {x[1]}: solo en {'la web' if f in w else 'la prueba'}")
                    continue
                labs = ['W', 'GAA', 'SV', 'SA'] if h == 'G' else LAB
                ch = [f'{l} web={w[f][4+i]} prueba={m[f][4+i]}' for i, l in enumerate(labs)
                      if abs(float(w[f][4+i]) - float(m[f][4+i])) > 0.011]
                if ch:
                    difs.append(f'{a} {h} {f} {w[f][1]}: ' + ', '.join(ch))
                else:
                    iguales += 1
    texto = '\n'.join([f'RESULTADO: {iguales} de {total} partidos identicos', *FALLOS, *difs, *avisos])
    print('\n' + texto)
    open('resultado_prueba.txt', 'w', encoding='utf-8').write(texto)

if __name__ == '__main__':
    main()
