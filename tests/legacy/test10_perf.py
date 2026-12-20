import json, time, datetime, gzip, os
from playwright.sync_api import sync_playwright
exec(open('/home/claude/build/test6.py').read().split("errs = []")[0].split("A = {")[0])
T = datetime.date.today()
days = {}
for i in range(60, -1, -1):
    d = T - datetime.timedelta(days=i); days[iso(d)] = full(d)
kids = []
for n in range(8):
    k = kid(f"k{n+1}", f"Enfant{n+1}", "f" if n % 2 else "m", "rasp", {"h": True, "j": True, "l": True, "e": True, "a": True}, dict(days))
    k["gid"] = f"GID{n:09d}"; k["s"]["start"] = iso(T - datetime.timedelta(days=60)); k["s"]["end"] = iso(T + datetime.timedelta(days=1))
    k["rw"]["got"] = [{"id": f"g{i}", "t": "Cadeau", "c": 3} for i in range(10)]
    kids.append(k)
gids = [k["gid"] for k in kids]
defis = {f"dfaaaa{i:04d}": {"id": f"dfaaaa{i:04d}", "t": f"Défi {i}", "ty": "c" if i % 2 else "e", "d1": iso(T - datetime.timedelta(days=30)), "d2": iso(T + datetime.timedelta(days=10)), "k": gids, "pr": "x", "b": 5, "o": 50, "u": now, "x": 0, "fin": None} for i in range(8)}
A = {"v": 2, "pin": "1234", "cur": "k1", "kids": kids, "fam": {"defis": defis, "malus": {}, "enfants": {}}}
raw = json.dumps(A); print('taille du JSON de stockage (8 enfants x 61 jours, 8 défis): %.0f Ko' % (len(raw) / 1024))
for f in ['index.html', 'fonts.css', 'sw.js', 'manifest.json']:
    b = open('/home/claude/app/' + f, 'rb').read(); print(f'{f:14s} {len(b)/1024:7.1f} Ko   gzip {len(gzip.compress(b, 9))/1024:6.1f} Ko')
with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, locale='fr-FR', timezone_id='Europe/Paris', has_touch=True)
    ctx.add_init_script("if(!sessionStorage.getItem('seeded')){localStorage.clear();localStorage.setItem('mesVacances.v2', %s);sessionStorage.setItem('seeded','1')}" % json.dumps(raw))
    cdp = ctx.new_cdp_session(ctx.new_page()) if False else None
    p = ctx.new_page(); errs = []; p.on('pageerror', lambda e: errs.append(str(e)))
    t0 = time.time(); p.goto('http://127.0.0.1:8765/index.html'); p.wait_for_selector('#panels', state='attached'); 
    nav = p.evaluate("(()=>{const n=performance.getEntriesByType('navigation')[0];const f=performance.getEntriesByName('first-contentful-paint')[0];return {dcl:Math.round(n.domContentLoadedEventEnd),load:Math.round(n.loadEventEnd),fcp:f?Math.round(f.startTime):null}})()")
    print('chargement (localhost, sans réseau) ms:', nav)
    p.wait_for_timeout(600)
    p.evaluate("document.querySelectorAll('#sheet [data-act=close]').forEach(b=>b.click())")
    def timed(label, sel):
        p.evaluate("window.__t=performance.now()")
        p.click(sel)
        ms = p.evaluate("new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(Math.round(performance.now()-window.__t)))))")
        print(f'  {label:28s} {ms:4d} ms'); return ms
    for v in ['hashr', 'jardin', 'tresor', 'defis', 'aujourdhui']:
        if p.locator(f'.tabs [data-v="{v}"]:visible').count(): timed('onglet ' + v, f'.tabs [data-v="{v}"]')
    p.click('.tabs [data-v="parent"]'); p.wait_for_timeout(300)
    if p.locator('#sheet').is_visible():
        for kk in '1234': p.click(f'[data-act="kp"][data-k="{kk}"]')
        p.wait_for_timeout(600)
    p.evaluate("window.__t=performance.now()"); p.evaluate("document.querySelector('.tabs [data-v=\"defis\"]').click()")
    # marquer une mission pour mesurer une action courante
    p.click('.tabs [data-v="aujourdhui"]'); p.wait_for_timeout(300)
    n = p.locator('#panels .pan').count(); print('panneaux de missions affichés:', n)
    ms = []
    for i in range(5):
        p.evaluate("window.__t=performance.now()")
        p.evaluate("document.querySelector('.tabs [data-v=\"defis\"]').click()")
        ms.append(p.evaluate("new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(Math.round(performance.now()-window.__t)))))"))
        p.evaluate("document.querySelector('.tabs [data-v=\"aujourdhui\"]').click()")
    print('Défis (8 défis x 8 enfants), 5 mesures ms:', ms)
    mem = p.evaluate("performance.memory ? Math.round(performance.memory.usedJSHeapSize/1048576) : null"); print('mémoire JS utilisée (Mo):', mem)
    print('erreurs:', errs[:2])
