import json
from playwright.sync_api import sync_playwright
BAD = '{"v":2,"kids":[{"id":"k1","s":{"name":"Lina"'   # JSON tronqué (corrompu)
with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    # --- Risque 1 : JSON corrompu écrasé par une nouvelle saisie
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, locale='fr-FR', timezone_id='Europe/Paris')
    ctx.add_init_script("if(!sessionStorage.getItem('s')){localStorage.clear();localStorage.setItem('mesVacances.v2', %s);sessionStorage.setItem('s','1')}" % json.dumps(BAD))
    p = ctx.new_page(); p.goto('http://127.0.0.1:8765/index.html'); p.wait_for_timeout(800)
    print('1a. après chargement, la valeur brute corrompue est conservée :', p.evaluate("localStorage.getItem('mesVacances.v2')") == BAD, '| écran de création de profil affiché :', p.locator('#ob').count() > 0)
    p.fill('#ob-name', 'Nouveau'); p.fill('#ob-pin', '1234'); p.click('#ob button[type=submit]'); p.wait_for_timeout(700)
    now = p.evaluate("localStorage.getItem('mesVacances.v2')")
    print('1b. après création d\'un profil, la valeur corrompue a été écrasée :', now != BAD and 'Lina' not in now, '| aucun message de récupération proposé')
    ctx.close()
    # --- Risque 2 : la sauvegarde contient PIN, clé de famille, identifiants d'enfants
    A = {"v": 2, "pin": "4321", "cur": "k1", "sync": {"url": "https://exemple-default-rtdb.europe-west1.firebasedatabase.app", "fam": "AbCdEfGhIjKlMnOpQrStUvWx", "last": 0},
         "kids": [{"id": "k1", "gid": "GIDSECRET001", "ok": True, "s": {"name": "Lina", "g": "f", "theme": "rasp", "start": "2026-12-19", "end": "2027-01-03"}}]}
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, locale='fr-FR', timezone_id='Europe/Paris')
    ctx.grant_permissions(['clipboard-read', 'clipboard-write'], origin='http://127.0.0.1:8765')
    ctx.add_init_script("if(!sessionStorage.getItem('s')){localStorage.clear();localStorage.setItem('mesVacances.v2', %s);sessionStorage.setItem('s','1')}" % json.dumps(json.dumps(A)))
    p = ctx.new_page(); p.goto('http://127.0.0.1:8765/index.html'); p.wait_for_timeout(800)
    p.click('.tabs [data-v="parent"]'); p.wait_for_timeout(300)
    if p.locator('#sheet').is_visible():
        for kk in '4321': p.click(f'[data-act="kp"][data-k="{kk}"]')
        p.wait_for_timeout(500)
    p.click('[data-act="bk-copy"]'); p.wait_for_timeout(400)
    clip = p.evaluate("navigator.clipboard.readText()")
    x = json.loads(clip)
    print('2. la sauvegarde copiée contient : pin =', repr(x.get('pin')), '| clé de famille =', (x.get('sync') or {}).get('fam'), '| gid enfant =', x['kids'][0].get('gid'))
