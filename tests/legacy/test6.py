import json, time, datetime, urllib.request, cv2, numpy as np, zxingcpp
from playwright.sync_api import sync_playwright
OUT = '/home/claude/build/shots'; now = int(time.time() * 1000)
APP = 'http://127.0.0.1:8765/index.html'; FB = 'http://127.0.0.1:8766'
T = datetime.date.today(); Y = T - datetime.timedelta(days=1)
iso = lambda d: d.isoformat()
END = iso(T + datetime.timedelta(days=13))
JA = list(range(114, 77, -1))
def full(d):
    return {"h": {"n": 3, "at": now, "p": "59:1"}, "j": [114, 113, 112], "l": [{"t": "A", "at": now}, {"t": "B", "at": now}, {"t": "C", "at": now}],
            "e": {"p": 1, "b": "Cahier"}, "a": {"k": ["voc", "gram"], "m": 20, "n": "x"}}
def kid(i, name, g, theme, on, days):
    return {"id": i, "ok": True, "s": {"name": name, "g": g, "theme": theme, "start": iso(Y), "end": END, "per": 3, "cdl": 2, "goal": 3, "on": on, "types": {},
            "mem": {"n": 59, "a": 1, "b": 24}, "rev": {"t": "Juz Amma", "l": JA}}, "d": days, "rec": None, "old": [], "bonus": 0, "seen": [],
            "rw": {"list": [{"id": "r1", "t": "Dessert", "c": 6}], "req": [], "got": []}}
A = {"v": 2, "pin": "1234", "cur": "k1", "kids": [kid("k1", "Lina", "f", "rasp", {"h": True, "j": True, "l": True, "e": True, "a": True}, {iso(Y): full(Y), iso(T): full(T)})]}
Bd = {"j": [114, 113, 112], "l": [{"t": "A", "at": now}, {"t": "B", "at": now}, {"t": "C", "at": now}]}
B = {"v": 2, "pin": "1234", "cur": "k1", "kids": [kid("k1", "Yanis", "m", "ocean", {"h": False, "j": True, "l": True, "e": True, "a": False}, {iso(Y): Bd})]}
errs = []
def log(*a): print(*a, flush=True)
def pin(page):
    for k in '1234': page.click(f'[data-act="kp"][data-k="{k}"]')
    page.wait_for_timeout(500)
def ov(page): return page.evaluate('document.documentElement.scrollWidth - innerWidth')
def clear(page):
    for _ in range(4):
        if page.locator('#sheet').is_visible():
            c = page.locator('#shc [data-act="close"]')
            (c.first.click() if c.count() else page.keyboard.press('Escape')); page.wait_for_timeout(400)
def stars(page):
    clear(page); page.click('.tabs [data-v="aujourdhui"]'); page.wait_for_timeout(350)
    return page.evaluate("document.getElementById('hstars').textContent")
def sto(page): return page.evaluate("JSON.parse(localStorage.getItem('mesVacances.v2'))")
def ctl(x): return urllib.request.urlopen(f'{FB}/__ctl/{x}').read()
ctl('reset')
def mk(b, name, data, vw=(390, 844)):
    ctx = b.new_context(viewport={'width': vw[0], 'height': vw[1]}, device_scale_factor=2, locale='fr-FR', timezone_id='Europe/Paris', has_touch=True)
    ctx.grant_permissions(['clipboard-read', 'clipboard-write'], origin='http://127.0.0.1:8765')
    ctx.add_init_script("if(!sessionStorage.getItem('seeded')){localStorage.clear();localStorage.setItem('mesVacances.v2', %s);sessionStorage.setItem('seeded','1')}" % json.dumps(json.dumps(data)))
    p = ctx.new_page(); p.on('pageerror', lambda e: errs.append(name + ' pageerror: ' + str(e)))
    p.on('console', lambda m: errs.append(name + ' ' + m.text) if m.type == 'error' else None)
    return ctx, p
def parent(page):
    clear(page)
    page.click('.tabs [data-v="parent"]'); page.wait_for_timeout(300)
    if page.locator('#sheet').is_visible(): pin(page)
def toast(page): return page.evaluate("document.getElementById('toast').textContent")
def sync(page):
    parent(page) if not page.locator('#v-parent').is_visible() else None
    page.click('#c-fam [data-act="fam-sync"]'); page.wait_for_timeout(900)
def tab(page, v):
    clear(page)
    page.click(f'.tabs [data-v="{v}"]'); page.wait_for_timeout(350)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    ctxA, a = mk(b, 'A', A); ctxB, bb = mk(b, 'B', B)
    a.goto(APP); a.wait_for_timeout(900)
    log('1 A tabs:', a.locator('.tabs button:visible').all_inner_texts(), '| stars', stars(a))
    parent(a)
    log('  parent cards:', a.evaluate("[...document.querySelectorAll('#pbody > .card')].map(c=>c.id||c.querySelector('h2').textContent)"), '| overflow', ov(a))
    a.screenshot(path=f'{OUT}/60_parent_nofam.png', full_page=True)
    # Créer la famille
    a.fill('#fb-url', 'http://127.0.0.1:8766'); a.click('[data-act="fam-create"]'); a.wait_for_timeout(1800)
    sa = sto(a); fam = sa['sync']['fam'] if sa.get('sync') else None
    log('2 create:', 'fam len', len(fam or ''), '| toast:', toast(a), '| db keys:', list((json.loads(ctl('dump')).get('familles', {}).get(fam, {}) or {}).keys()))
    # QR d'invitation
    a.click('[data-act="fam-inv"]'); a.wait_for_timeout(600)
    link = a.locator('#shc textarea').input_value()
    a.locator('.qrw').screenshot(path=f'{OUT}/61_qr.png'); a.screenshot(path=f'{OUT}/62_invite_sheet.png')
    img = cv2.imread(f'{OUT}/61_qr.png'); dec = zxingcpp.read_barcodes(img)
    cvd, _, _ = cv2.QRCodeDetector().detectAndDecode(img)
    log('3 link:', link[:70], '... len', len(link), '| zxing ok:', bool(dec) and dec[0].text == link, '| opencv ok:', cvd == link)
    a.click('#shx'); a.wait_for_timeout(300)
    # B rejoint par le lien
    bb.goto(link); bb.wait_for_timeout(1500)
    log('4 B sheet:', bb.locator('#shc h2').inner_text() if bb.locator('#sheet').is_visible() else None, '| hash:', bb.evaluate('location.hash'))
    pin(bb); bb.wait_for_timeout(500)
    log('  B sheet 2:', bb.locator('#shc h2').inner_text() if bb.locator('#sheet').is_visible() else None, '|', bb.locator('#shc .lead').inner_text() if bb.locator('#sheet').is_visible() else '')
    bb.screenshot(path=f'{OUT}/63_join_sheet.png')
    bb.click('[data-act="join-ok"]'); bb.wait_for_timeout(2000)
    sb = sto(bb); log('  B sync:', (sb.get('sync') or {}).get('fam') == fam, '| B sees kids:', [e['p']['n'] for e in sb['fam']['enfants'].values()], '| toast:', toast(bb))
    # A voit Yanis
    sync(a); sa = sto(a)
    log('5 A sees:', [e['p']['n'] for e in sa['fam']['enfants'].values()], '| db enfants:', [v['p']['n'] for v in json.loads(ctl('dump'))['familles'][fam]['enfants'].values()])
    # Défi classement + défi d'équipe
    def new_defi(page, ty, title, d1, d2):
        parent(page) if not page.locator('#v-parent').is_visible() else None
        page.locator(f'input[name="df-ty"][value="{ty}"]').check(); page.wait_for_timeout(250)
        page.fill('#df-d1', iso(d1)); page.wait_for_timeout(200); page.fill('#df-d2', iso(d2)); page.wait_for_timeout(250)
        page.fill('#df-t', title); page.fill('#df-pr', 'Choisir la sortie');
        n = page.locator('input[name="df-k"]:checked').count()
        page.click('[data-act="df-add"]'); page.wait_for_timeout(1500)
        return n
    n1 = new_defi(a, 'c', 'Compétition test', Y, T + datetime.timedelta(days=13))
    n2 = new_defi(a, 'e', 'Défi des cousins', Y, T)
    sd = sto(a)['fam']['defis']; log('6 defis A:', [(d['t'], d['ty'], d['o'], len(d['k'])) for d in sd.values()], '| kids checked', n1, n2, '| overflow', ov(a))
    a.screenshot(path=f'{OUT}/64_parent_defis.png', full_page=True)
    log('  A tabs:', a.locator('.tabs button:visible').all_inner_texts())
    tab(a, 'defis'); a.screenshot(path=f'{OUT}/65_A_defis.png', full_page=True)
    log('  A defis:', a.locator('#df-body .dfc h2').all_inner_texts(), '| ranks:', a.locator('#df-body .rk').all_inner_texts()[:2], '| ov', ov(a))
    # B reçoit
    sync(a); sync(bb); log('7 B tabs:', bb.locator('.tabs button:visible').all_inner_texts())
    tab(bb, 'defis'); bb.screenshot(path=f'{OUT}/66_B_defis.png', full_page=True)
    log('  B defis:', bb.locator('#df-body .dfc h2').all_inner_texts(), '| ranks:', [x.replace('\n', ' ') for x in bb.locator('#df-body .rk').all_inner_texts()], '| team:', bb.locator('#df-body .tmn').all_inner_texts(), '| ov', ov(bb))
    # Malus : A donne un malus à Yanis
    parent(a); a.locator('[data-act="mk"]').filter(has_text='Yanis').click(); a.wait_for_timeout(300)
    a.locator('[data-act="mal-add"]').first.click(); a.wait_for_timeout(1500)
    log('8 malus A:', toast(a), '| history:', [x.replace('\n', ' ') for x in a.locator('#c-malus .mh').all_inner_texts()])
    s0 = stars(bb); sync(a); sync(bb); tab(bb, 'tresor')
    bb.screenshot(path=f'{OUT}/67_B_tresor_malus.png', full_page=True); trs = bb.locator('#tr-sub').inner_text(); trm = bb.locator('#tr-mal').inner_text().replace('\n', ' | ')
    log('  B stars before/after:', s0, stars(bb), '| tr-sub:', trs, '| tr-mal:', trm[:90], '| legend:', bb.locator('#e-mal').is_visible())
    # Rattrapé
    parent(a); a.locator('[data-act="mal-r"]').first.click(); a.wait_for_timeout(1500); sync(a); sync(bb)
    log('9 rattrapé -> B stars:', stars(bb), '| mal line:', bb.locator('#e-mal').inner_text() if bb.locator('#e-mal').is_visible() else None)
    # Supprimer
    parent(a); a.locator('[data-act="mal-del"]').first.click(); a.wait_for_timeout(1500); sync(a); sync(bb)
    log('10 supprimé -> B stars:', stars(bb), '| mal visible:', bb.locator('#e-mal').is_visible(), '| ov', ov(bb))
    # Re-donner un malus pour la suite (sur Lina, via A)
    parent(a); a.locator('[data-act="mk"]').filter(has_text='Lina').click(); a.wait_for_timeout(200); a.locator('[data-act="mal-add"]').nth(1).click(); a.wait_for_timeout(600)
    # Clôturer les défis
    sA0 = stars(a); parent(a)
    for _ in range(2):
        btn = a.locator('[data-act="df-close"]').first
        if btn.count(): btn.click(); a.wait_for_timeout(300); a.click('[data-act="df-close-ok"]'); a.wait_for_timeout(2200); (a.screenshot(path=f'{OUT}/72_prize_sheet.png') if a.locator('#sheet').is_visible() else None); log('  prize sheet:', a.locator('#shc h2').inner_text() if a.locator('#sheet').is_visible() else None); clear(a); parent(a)
    fins = [(d['t'], d['fin']['ok'], d['fin']['w'], d['fin']['cl']) for d in sto(a)['fam']['defis'].values() if d.get('fin')]
    log('11 closed:', fins)
    log('  A stars before/after:', sA0, stars(a), '| prix:', sto(a)['kids'][0]['prix'])
    sync(a); sync(bb); tab(bb, 'defis'); log('  B prix:', sto(bb)['kids'][0]['prix'], '| B stars:', stars(bb), '| results:', bb.locator('#df-body .dfr').all_inner_texts())
    bb.screenshot(path=f'{OUT}/68_B_defis_fin.png', full_page=True)
    # Hors connexion
    ctl('down'); sync(bb); log('12 offline toast:', toast(bb), '| SY warn:', bb.locator('#c-fam .warn').count()); tab(bb, 'defis'); log('  defis fresh line:', bb.locator('.fresh span').inner_text())
    ctl('up'); sync(a); sync(bb); log('  back online toast:', toast(bb))
    # Arabe
    tab(a, 'aujourdhui')
    a.click('#lgb'); a.wait_for_timeout(600); tab(a, 'defis'); a.screenshot(path=f'{OUT}/69_A_defis_ar.png', full_page=True)
    log('13 AR defis dir:', a.evaluate('document.documentElement.dir'), '| titles:', a.locator('#df-body .dfc h2').all_inner_texts(), '| ov', ov(a))
    parent(a); a.screenshot(path=f'{OUT}/70_A_parent_ar.png', full_page=True); log('  AR parent ov', ov(a), '| cards', a.evaluate("[...document.querySelectorAll('#pbody > .card')].map(c=>c.id)"))
    # Tablette paysage
    a.set_viewport_size({'width': 1024, 'height': 700}); a.wait_for_timeout(400)
    log('14 tablet ov parent:', ov(a)); tab(a, 'defis'); log('  tablet ov defis:', ov(a)); a.screenshot(path=f'{OUT}/71_A_defis_tablet.png')
    # Quitter la famille
    parent(bb); bb.click('[data-act="fam-quit"]'); bb.wait_for_timeout(300); bb.click('[data-act="fam-quit-ok"]'); bb.wait_for_timeout(500)
    sb = sto(bb); log('15 B quit: sync', sb.get('sync'), '| defis kept:', len(sb['fam']['defis']), '| tabs:', bb.locator('.tabs button:visible').all_inner_texts())
    d = json.loads(ctl('dump'))['familles'][fam]
    log('  cloud after B quit: enfants', [v['p']['n'] for v in d.get('enfants', {}).values()], '| defis k:', [(v['t'], len(v.get('k', [])), v.get('x', 0)) for v in d['defis'].values()], '| malus keys:', list(d.get('malus', {}).keys()))
    # A voit le départ ; une 3e tablette arrive puis est retirée
    sync(a); log('16 A kids after quit:', [e['p']['n'] for e in sto(a)['fam']['enfants'].values()])
    C = {"v": 2, "pin": "1234", "cur": "k1", "kids": [kid("k1", "Sami", "m", "ocean", {"h": False, "j": True, "l": True, "e": False, "a": False}, {})]}
    ctxC, c = mk(b, 'C', C); c.goto(link); c.wait_for_timeout(1500); pin(c); c.click('[data-act="join-ok"]'); c.wait_for_timeout(2000)
    sync(a); parent(a)
    log('17 A chips:', [x.replace('\n', ' ') for x in a.locator('#c-fam .kch').all_inner_texts()], '| kick buttons:', a.locator('#c-fam [data-act="fam-kick"]').count())
    a.set_viewport_size({'width': 390, 'height': 844}); a.wait_for_timeout(300); a.locator('#c-fam').screenshot(path=f'{OUT}/75_fam_card_chips.png')
    a.locator('#c-fam [data-act="fam-kick"]').first.click(); a.wait_for_timeout(300); log('  kick sheet:', a.locator('#shc h2').inner_text()); a.click('#shc [data-act="fam-kick-ok"]'); a.wait_for_timeout(1800); sync(a)
    d = json.loads(ctl('dump'))['familles'][fam]; log('  cloud enfants after kick:', [v['p']['n'] for v in d.get('enfants', {}).values()], '| A chips:', a.locator('#c-fam .kch').count(), '| ov', ov(a))
    a.locator('#c-fam').screenshot(path=f'{OUT}/74_fam_card_synced.png')
    log('ERRORS:', errs)
    b.close()
