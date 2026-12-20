import json, time, datetime
from playwright.sync_api import sync_playwright
OUT = '/home/claude/build/shots'; now = int(time.time() * 1000)
APP = 'http://127.0.0.1:8765/index.html'
T = datetime.date.today(); Y = T - datetime.timedelta(days=1); iso = lambda d: d.isoformat(); END = iso(T + datetime.timedelta(days=13))
JA = list(range(114, 77, -1))
def full(): return {"h": {"n": 3, "at": now, "p": "59:1"}, "j": [114, 113, 112], "l": [{"t": "A", "at": now}, {"t": "B", "at": now}, {"t": "C", "at": now}], "e": {"p": 1, "b": "C"}, "a": {"k": ["voc"], "m": 20, "n": "x"}}
def kid(i, name, g, th, on, days):
    return {"id": i, "ok": True, "s": {"name": name, "g": g, "theme": th, "start": iso(Y), "end": END, "per": 3, "cdl": 2, "goal": 3, "on": on, "types": {}, "mem": {"n": 59, "a": 1, "b": 24}, "rev": {"t": "Juz Amma", "l": JA}},
            "d": days, "rec": None, "old": [], "bonus": 0, "seen": [], "rw": {"list": [{"id": "r1", "t": "Dessert", "c": 6}], "req": [], "got": []}}
ALL = {"h": True, "j": True, "l": True, "e": True, "a": True}
store = {"v": 2, "pin": "1234", "cur": "k1", "kids": [kid("k1", "Lina", "f", "rasp", ALL, {iso(Y): full(), iso(T): full()}), kid("k2", "Yanis", "m", "ocean", {"h": False, "j": True, "l": True, "e": True, "a": False}, {iso(Y): {"j": [114, 113, 112]}})]}
errs = []
def log(*a): print(*a, flush=True)
def pin(page):
    for k in '1234': page.click(f'[data-act="kp"][data-k="{k}"]')
    page.wait_for_timeout(500)
def clear(page):
    for _ in range(4):
        if page.locator('#sheet').is_visible():
            c = page.locator('#shc [data-act="close"]'); (c.first.click() if c.count() else page.keyboard.press('Escape')); page.wait_for_timeout(400)
def tab(page, v): clear(page); page.click(f'.tabs [data-v="{v}"]'); page.wait_for_timeout(350)
def parent(page):
    clear(page); page.click('.tabs [data-v="parent"]'); page.wait_for_timeout(300)
    if page.locator('#sheet').is_visible(): pin(page)
def stars(page): tab(page, 'aujourdhui'); return page.evaluate("document.getElementById('hstars').textContent")
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, locale='fr-FR', timezone_id='Europe/Paris', has_touch=True)
    ctx.add_init_script("if(!sessionStorage.getItem('seeded')){localStorage.clear();localStorage.setItem('mesVacances.v2', %s);sessionStorage.setItem('seeded','1')}" % json.dumps(json.dumps(store)))
    a = ctx.new_page(); a.on('pageerror', lambda e: errs.append('pageerror ' + str(e))); a.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
    a.goto(APP); a.wait_for_timeout(900)
    log('1 chooser:', a.locator('#shc h2').inner_text() if a.locator('#sheet').is_visible() else None)
    a.click('.kid:has-text("Lina")'); a.wait_for_timeout(500)
    log('  tabs (no defi yet):', a.locator('.tabs button:visible').all_inner_texts(), '| stars', stars(a))
    parent(a)
    log('2 cards:', a.evaluate("[...document.querySelectorAll('#pbody > .card')].map(c=>c.id).filter(x=>/malus|defis|fam/.test(x))"), '| kids checked:', a.locator('input[name="df-k"]:checked').count(), '| fam hint:', a.locator('#c-defis .small').count())
    a.fill('#df-t', 'Duel du salon'); a.click('[data-act="df-add"]'); a.wait_for_timeout(700)
    log('3 defi toast:', a.evaluate("document.getElementById('toast').textContent"))
    log('  tabs:', a.locator('.tabs button:visible').all_inner_texts())
    tab(a, 'defis'); log('  ranking Lina view:', [x.replace('\n', ' ') for x in a.locator('#df-body .rk').all_inner_texts()], '| fresh line:', a.locator('.fresh').count())
    # malus local
    parent(a); a.locator('[data-act="mk"]').filter(has_text='Yanis').click(); a.wait_for_timeout(250); a.locator('[data-act="mal-add"]').nth(1).click(); a.wait_for_timeout(500)
    log('4 malus Yanis:', [x.replace('\n', ' ') for x in a.locator('#c-malus .mh').all_inner_texts()])
    # Basculer sur Yanis
    tab(a, 'aujourdhui'); a.click('#havb'); a.wait_for_timeout(500); a.click('.kid:has-text("Yanis")'); a.wait_for_timeout(500)
    tab(a, 'defis'); log('5 Yanis defis:', a.locator('#df-body .dfc h2').all_inner_texts(), '|', [x.replace('\n', ' ') for x in a.locator('#df-body .rk').all_inner_texts()])
    tab(a, 'tresor'); log('  Yanis malus:', a.locator('#tr-mal').inner_text().replace('\n', ' | ')[:100])
    # Clôture sans synchro
    parent(a); a.locator('[data-act="df-close"]').first.click(); a.wait_for_timeout(300); a.click('[data-act="df-close-ok"]'); a.wait_for_timeout(2000); clear(a)
    sto = a.evaluate("JSON.parse(localStorage.getItem('mesVacances.v2'))")
    log('6 closed w:', [d['fin']['w'] for d in sto['fam']['defis'].values()], '| prix Lina:', sto['kids'][0]['prix'], '| prix Yanis:', sto['kids'][1]['prix'])
    # Invitations invalides
    parent(a)
    a.fill('#fb-url', 'http://evil.example.com'); a.click('[data-act="fam-create"]'); a.wait_for_timeout(500); log('7 bad url toast:', a.evaluate("document.getElementById('toast').textContent"))
    a.fill('#fb-url', 'https://x.firebasedatabase.app'); a.click('[data-act="fam-create"]'); a.wait_for_timeout(1500); log('  unreachable toast:', a.evaluate("document.getElementById('toast').textContent"))
    a.fill('#fb-join', 'http://127.0.0.1:8766~short'); a.click('[data-act="fam-join"]'); a.wait_for_timeout(500); log('  short key toast:', a.evaluate("document.getElementById('toast').textContent"))
    a.fill('#fb-join', 'http://127.0.0.1:8766~abcdefghijklmnopqrstuvwx'); a.click('[data-act="fam-join"]'); a.wait_for_timeout(1200); log('  unknown family toast:', a.evaluate("document.getElementById('toast').textContent"), '| sync:', a.evaluate("JSON.parse(localStorage.getItem('mesVacances.v2')).sync"))
    log('  overflow:', a.evaluate('document.documentElement.scrollWidth - innerWidth'))
    a.screenshot(path=f'{OUT}/73_parent_malus_local.png', full_page=True)
    # Cartes parent en FR puis AR (famille non connectée : on se déconnecte de la fausse famille)
    a.evaluate("1")
    for cid in ('c-malus', 'c-defis', 'c-fam'): a.locator('#' + cid).screenshot(path=f'{OUT}/7x_{cid}_fr.png')
    tab(a, 'aujourdhui'); a.click('#lgb'); a.wait_for_timeout(600); parent(a)
    for cid in ('c-malus', 'c-defis', 'c-fam'): a.locator('#' + cid).screenshot(path=f'{OUT}/7x_{cid}_ar.png')
    log('ERRORS:', errs)
    b.close()
