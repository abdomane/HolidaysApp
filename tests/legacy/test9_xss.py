import json, time, datetime
from playwright.sync_api import sync_playwright
exec(open('/home/claude/build/test6.py').read().split("errs = []")[0].split("A = {")[0])
T = datetime.date.today(); Y = T - datetime.timedelta(days=1)
H = '<img src=x onerror="window.__xss=(window.__xss||0)+1">'
HB = '"><svg onload="window.__xss=(window.__xss||0)+1">'
k = kid("k1", H, "f", "rasp", {"h": True, "j": True, "l": True, "e": True, "a": True}, {iso(Y): full(Y), iso(T): full(T)})
k["gid"] = "AAAAAAAAAAAA"; k["s"]["cust"] = {"cxx": {"t": H, "ic": "star", "col": "rose", "note": False, "k": ""}}; k["s"]["tasks"] = ["h", "j", "l", "e", "a", "cxx"]
k["rw"]["list"] = [{"id": "r1", "t": H, "c": 3}]; k["prix"] = [{"id": "pzaaaaaa01", "t": H, "v": 5, "at": now}]
A = {"v": 2, "pin": "1234", "cur": "k1", "kids": [k], "mty": [{"id": "m1", "k": "", "t": H, "v": 2}],
     "fam": {"enfants": {"BBBBBBBBBBBB": {"p": {"n": HB, "g": "m", "th": "ocean"}, "j": {iso(T): [1, 5, 0]}, "u": now}},
             "defis": {"dfaaaaaa01": {"id": "dfaaaaaa01", "t": H, "ty": "c", "d1": iso(Y), "d2": iso(T + datetime.timedelta(days=5)), "k": ["AAAAAAAAAAAA", "BBBBBBBBBBBB"], "pr": HB, "b": 5, "o": 20, "u": now, "x": 0, "fin": None},
                       "dfaaaaaa02": {"id": "dfaaaaaa02", "t": HB, "ty": "e", "d1": iso(Y), "d2": iso(T), "k": ["AAAAAAAAAAAA", "BBBBBBBBBBBB"], "pr": H, "b": 5, "o": 2, "u": now, "x": 0, "fin": {"at": now, "ok": True, "w": ["AAAAAAAAAAAA"], "cl": []}}},
             "malus": {"AAAAAAAAAAAA": {"mlaaaaaa01": {"id": "mlaaaaaa01", "d": iso(T), "k": "", "t": H, "v": 2, "r": 0, "x": 0, "at": now, "u": now}}}}}
with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    ctx = b.new_context(viewport={'width': 1024, 'height': 800}, locale='fr-FR', timezone_id='Europe/Paris')
    ctx.add_init_script("if(!sessionStorage.getItem('seeded')){localStorage.clear();localStorage.setItem('mesVacances.v2', %s);sessionStorage.setItem('seeded','1')}" % json.dumps(json.dumps(A)))
    p = ctx.new_page(); errs = []; p.on('pageerror', lambda e: errs.append(str(e)))
    p.goto('http://127.0.0.1:8765/index.html'); p.wait_for_timeout(900)
    def chk(label):
        v = p.evaluate("window.__xss||0"); print(f'{label:34s} xss={v}')
    chk('au démarrage')
    for v in ['aujourdhui', 'hashr', 'jardin', 'tresor', 'defis']:
        p.wait_for_timeout(100)
        if p.locator(f'.tabs [data-v="{v}"]:visible').count():
            p.click(f'.tabs [data-v="{v}"]'); p.wait_for_timeout(400); chk('vue ' + v)
    p.click('.tabs [data-v="parent"]'); p.wait_for_timeout(300)
    if p.locator('#sheet').is_visible():
        for kk in '1234': p.click(f'[data-act="kp"][data-k="{kk}"]')
        p.wait_for_timeout(500)
    chk('espace parent')
    for act in ['mal-new', 'df-new', 'fam-inv', 'bk-copy']:
        pass
    # ouvrir quelques feuilles : le sélecteur d'enfant, la fiche de bilan
    for sel in ['[data-act="tk-edit"]', '[data-act="rw-edit"]', '[data-act="mal-open"]']:
        pass
    print('pageerror:', errs[:3])
    print('textes bruts visibles (devrait contenir la balise en clair):', p.evaluate("document.body.innerText.includes('<img src=x')"))
