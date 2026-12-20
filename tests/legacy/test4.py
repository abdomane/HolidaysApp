import json, time
from playwright.sync_api import sync_playwright
OUT = '/home/claude/build/shots'; now = int(time.time() * 1000)
JA = list(range(114, 77, -1))
v2 = {"v": 2, "pin": "1234", "cur": "k1", "kids": [{"id": "k1", "ok": True,
      "s": {"name": "Lina", "g": "f", "theme": "rasp", "start": "2026-12-19", "end": "2027-01-03", "per": 3, "cdl": 2, "goal": 3,
            "on": {"h": True, "j": True, "l": True, "e": False, "a": True}, "types": {"2026-12-22": "c"},
            "mem": {"n": 59, "a": 1, "b": 24}, "rev": {"t": "Juz Amma", "l": JA}},
      "d": {"2026-12-19": {"h": {"n": 3, "at": now, "p": "59:1"}, "j": [114, 113, 112], "l": [{"t": "القطة الصغيرة", "at": now}, {"t": "Le jardin", "at": now}, {"t": "", "at": now}],
                           "e": {"p": 1, "b": "Cahier"}, "a": {"k": ["voc", "gram"], "m": 20, "n": "the colours"}}},
      "rec": None, "old": [], "bonus": 0, "seen": ["perle1", "fleur1"],
      "rw": {"list": [{"id": "r1", "t": "Choisir le dessert du soir", "c": 6}, {"id": "r2", "t": "Une sortie au parc", "c": 20}, {"id": "r3", "t": "Cinéma avec Papa", "c": 25}], "req": [], "got": []}}]}
errs = []
def log(*a): print(*a, flush=True)
def pin(page):
    for k in '1234': page.click(f'[data-act="kp"][data-k="{k}"]')
    page.wait_for_timeout(450)
def ov(page): return page.evaluate('document.documentElement.scrollWidth - innerWidth')
def closer(page):
    page.wait_for_timeout(700)
    if page.locator('#sheet').is_visible() and page.locator('#shc [data-act="close"]').count():
        page.locator('#shc [data-act="close"]').first.click(); page.wait_for_timeout(300)
def stars(page): return page.evaluate("document.getElementById('hstars').textContent")
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, locale='fr-FR', timezone_id='Europe/Paris', has_touch=True)
    ctx.grant_permissions(['clipboard-read', 'clipboard-write'], origin='http://127.0.0.1:8765')
    ctx.add_init_script("if(!sessionStorage.getItem('seeded')){localStorage.clear();localStorage.setItem('mesVacances.v2', %s);sessionStorage.setItem('seeded','1')}" % json.dumps(json.dumps(v2)))
    page = ctx.new_page()
    page.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))
    page.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
    page.goto('http://127.0.0.1:8765/index.html'); page.wait_for_timeout(900)
    log('1 V2->V3 titles:', page.locator('.pan h3').all_inner_texts(), '| stars:', stars(page), '| sheet:', page.locator('#sheet').is_visible())
    sto = page.evaluate("JSON.parse(localStorage.getItem('mesVacances.v2'))")
    log('  stored after load? lang' , sto.get('lang'), '| tasks', sto['kids'][0]['s'].get('tasks'), '| on' , sto['kids'][0]['s'].get('on'))
    # Passage en arabe depuis l'accueil
    page.click('#lgb'); page.wait_for_timeout(600)
    log('2 AR dir/lang:', page.evaluate('document.documentElement.dir'), page.evaluate('document.documentElement.lang'), '| hi:', page.locator('#hi').inner_text(), '| date:', page.locator('#hdate').inner_text())
    log('  nav:', page.locator('.tabs').inner_text().replace('\n', ' / '), '| title:', page.title())
    log('  titles:', page.locator('.pan h3').all_inner_texts(), '| subs:', page.locator('.pan .sub').all_inner_texts())
    log('  caption:', page.locator('#hcap').inner_text(), '| recit pill:', page.locator('#hrecit').inner_text(), '| count:', page.locator('#dcount').inner_text())
    page.screenshot(path=f'{OUT}/40_ar_today.png')
    page.screenshot(path=f'{OUT}/41_ar_today_full.png', full_page=True)
    log('  overflow today:', ov(page))
    # Jour passé (19 déc.) en arabe
    page.click('[data-act="prev"]'); page.wait_for_timeout(500)
    log('3 AR past day head:', page.locator('.dht h2').inner_text(), '|', page.locator('#dcount').inner_text(), '| panels:', page.locator('.pan h3').all_inner_texts())
    page.click('[data-act="go-today"]'); page.wait_for_timeout(400)
    # Sourate, Jardin, Étoiles en arabe
    page.click('.tabs [data-v="hashr"]'); page.wait_for_timeout(600)
    log('4 AR hashr:', page.locator('#hs-t').inner_text(), '| ar line hidden:', page.locator('#hs-ar').is_hidden(), '| sub:', page.locator('#hs-sub').inner_text(), '| figs:', page.locator('#hs-figs').inner_text().replace('\n', ' '))
    log('  first steps:', [t.replace('\n', ' | ') for t in page.locator('.tl li').all_inner_texts()[:3]], '| overflow:', ov(page))
    page.screenshot(path=f'{OUT}/42_ar_sourate.png')
    page.click('.tabs [data-v="jardin"]'); page.wait_for_timeout(600)
    log('5 AR jardin figs:', page.locator('#jfigs').inner_text().replace('\n', ' '), '| first days:', [t.replace('\n', ' ') for t in page.locator('.gd').all_inner_texts()[:3]], '| overflow:', ov(page))
    page.screenshot(path=f'{OUT}/43_ar_jardin.png')
    page.click('.tabs [data-v="tresor"]'); page.wait_for_timeout(600)
    log('6 AR tresor:', page.locator('#tr-n').inner_text(), page.locator('#tr-sub').inner_text(), '| rewards:', page.locator('.rw h3').all_inner_texts(), '| needs:', page.locator('.need').all_inner_texts()[:2])
    log('  badges:', page.locator('.bg b').all_inner_texts(), '| overflow:', ov(page))
    page.screenshot(path=f'{OUT}/44_ar_tresor.png', full_page=True)
    # Espace parent en arabe
    page.click('.tabs [data-v="parent"]'); page.wait_for_timeout(400)
    log('7 AR gate:', page.locator('#sht').inner_text(), '|', page.locator('#shc .lead').inner_text())
    page.screenshot(path=f'{OUT}/45_ar_gate.png')
    pin(page)
    log('  parent title:', page.locator('#v-parent h1').inner_text(), '| jump:', page.locator('.jump').inner_text().replace('\n', ' / '))
    log('  tasks rows:', [t.replace('\n', ' | ') for t in page.locator('.tk').all_inner_texts()], '| removed chips:', page.locator('#c-tasks [data-act="tk-on"]').all_inner_texts())
    page.screenshot(path=f'{OUT}/46_ar_parent.png')
    page.locator('#c-tasks').screenshot(path=f'{OUT}/47_ar_tasks_card.png')
    # Ajouter « اللغة العربية » via l'idée
    page.click('[data-act="tk-idea"][data-k="arabe"]'); page.wait_for_timeout(150)
    log('8 idea fill:', page.input_value('#tk-name'), '| icon:', page.evaluate("document.querySelector('input[name=tk-ic]:checked').value"), '| color:', page.evaluate("document.querySelector('input[name=tk-col]:checked').value"))
    page.check('#tk-note'); page.click('[data-act="tk-add"]'); page.wait_for_timeout(500)
    log('  tasks rows:', [t.split('\n')[0] for t in page.locator('.tk').all_inner_texts()], '| toast:', page.locator('#toast').inner_text())
    # Retirer « الإنجليزية » (a), remettre « الكتابة » (e), monter la nouvelle tâche
    page.click('[data-act="tk-del"][data-id="a"]'); page.wait_for_timeout(400)
    page.click('[data-act="tk-on"][data-id="e"]'); page.wait_for_timeout(400)
    cid = page.evaluate("JSON.parse(localStorage.getItem('mesVacances.v2')) && 0")
    page.wait_for_timeout(300)
    cid = page.evaluate("Object.keys(JSON.parse(localStorage.getItem('mesVacances.v2')).kids[0].s.cust)[0]")
    page.click(f'[data-act="tk-up"][data-id="{cid}"]'); page.wait_for_timeout(400)
    log('9 tasks rows:', [t.split('\n')[0] for t in page.locator('.tk').all_inner_texts()], '| removed:', page.locator('#c-tasks [data-act="tk-on"]').all_inner_texts())
    page.locator('#c-tasks').screenshot(path=f'{OUT}/48_ar_tasks_after.png')
    log('  parent cards:', page.evaluate("[...document.querySelectorAll('#pbody > .card')].map(c=>c.id||c.querySelector('h2').textContent)"), '| overflow:', ov(page))
    page.screenshot(path=f'{OUT}/49_ar_parent_full.png', full_page=True)
    # Missions avec la nouvelle tâche
    page.click('.tabs [data-v="aujourdhui"]'); page.wait_for_timeout(600)
    s0 = stars(page)
    log('10 AR panels:', page.locator('.pan h3').all_inner_texts(), '| petals:', page.locator('#dflower .pt').count(), '| stars:', s0)
    page.click(f'#pan-{cid} [data-act="x-k"]'); page.wait_for_timeout(700)
    page.fill(f'#xn-{cid}', 'قرأتُ درس الحروف'); page.wait_for_timeout(300)
    log('  after done:', page.locator(f'#pan-{cid} .st').inner_text(), '| class:', page.get_attribute(f'#pan-{cid}', 'class'), '| stars:', stars(page), '| y petals:', page.locator('#dflower .pt.y').count(), '| count:', page.locator('#dcount').inner_text())
    page.locator(f'#pan-{cid}').screenshot(path=f'{OUT}/50_ar_custom_panel.png')
    page.screenshot(path=f'{OUT}/51_ar_today_custom.png', full_page=True)
    # Le jour passé garde sa fleur (5 pétales de l'époque)
    page.click('.tabs [data-v="jardin"]'); page.wait_for_timeout(500)
    log('11 jardin 19 dec:', page.locator('.gd').first.inner_text().replace('\n', ' '), '| petals:', page.locator('.gd').first.locator('.pt').count(), '| figs:', page.locator('#jfigs').inner_text().replace('\n', ' '))
    # Bilan en arabe
    page.click('.tabs [data-v="parent"]'); page.wait_for_timeout(300)
    if page.locator('#sheet').is_visible(): pin(page)
    page.click('[data-act="bilan-copy"]'); page.wait_for_timeout(600)
    try: txt = page.evaluate('navigator.clipboard.readText()')
    except Exception as e: txt = 'clipboard failed: ' + str(e)
    log('12 AR bilan:\n' + txt)
    # Retour au français depuis les réglages
    page.click('input[name="p-lang"][value="fr"]', force=True); page.wait_for_timeout(600)
    log('13 FR dir:', page.evaluate('document.documentElement.dir'), '| title:', page.locator('#v-parent h1').inner_text(), '| tasks:', [t.split('\n')[0] for t in page.locator('.tk').all_inner_texts()])
    page.click('.tabs [data-v="aujourdhui"]'); page.wait_for_timeout(500)
    log('  FR panels:', page.locator('.pan h3').all_inner_texts(), '| hi:', page.locator('#hi').inner_text(), '| stars:', stars(page), '| overflow:', ov(page))
    page.screenshot(path=f'{OUT}/52_fr_today_custom.png', full_page=True)
    sto = page.evaluate("JSON.parse(localStorage.getItem('mesVacances.v2'))")
    k = sto['kids'][0]
    log('  stored: lang', sto['lang'], '| tasks', k['s']['tasks'], '| cust', k['s']['cust'], '| tk 19', k['d']['2026-12-19'].get('tk'), '| tk 20', k['d'].get('2026-12-20', {}).get('tk'), '| x 20', k['d'].get('2026-12-20', {}).get('x'))
    ctx.close()

    # Tablette paysage et portrait en arabe
    for (w, h, nm) in [(1280, 800, 'land'), (800, 1280, 'port')]:
        ctx = b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=1, locale='fr-FR', timezone_id='Europe/Paris', has_touch=True)
        v2b = json.loads(json.dumps(v2)); v2b['lang'] = 'ar'
        ctx.add_init_script("if(!sessionStorage.getItem('seeded')){localStorage.clear();localStorage.setItem('mesVacances.v2', %s);sessionStorage.setItem('seeded','1')}" % json.dumps(json.dumps(v2b)))
        page = ctx.new_page(); page.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))
        page.goto('http://127.0.0.1:8765/index.html'); page.wait_for_timeout(900)
        page.screenshot(path=f'{OUT}/53_ar_tab_{nm}_today.png')
        o1 = ov(page)
        page.click('.tabs [data-v="hashr"]'); page.wait_for_timeout(500); page.screenshot(path=f'{OUT}/54_ar_tab_{nm}_sourate.png'); o2 = ov(page)
        page.click('.tabs [data-v="parent"]'); page.wait_for_timeout(300); pin(page); page.screenshot(path=f'{OUT}/55_ar_tab_{nm}_parent.png'); o3 = ov(page)
        page.click('[data-act="jump"][data-v="c-plan"]'); page.wait_for_timeout(700); page.screenshot(path=f'{OUT}/56_ar_tab_{nm}_plan.png')
        log(f'14 tablet {nm} overflow:', o1, o2, o3)
        ctx.close()

    # Premier lancement : choisir l'arabe dans l'accueil
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, locale='fr-FR', timezone_id='Europe/Paris', has_touch=True)
    page = ctx.new_page(); page.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))
    page.goto('http://127.0.0.1:8765/index.html'); page.wait_for_timeout(700)
    page.fill('#ob-name', 'Lina'); page.click('input[name="ob-g"][value="m"]'); page.fill('#ob-pin', '4321')
    page.click('input[name="ob-lang"][value="ar"]', force=True); page.wait_for_timeout(500)
    log('15 onboarding AR:', page.locator('#sht').inner_text(), '| name kept:', page.input_value('#ob-name'), '| gender kept:', page.evaluate("document.querySelector('input[name=ob-g]:checked').value"), '| theme:', page.evaluate("document.querySelector('input[name=ob-th]:checked').value"), '| pin kept:', page.input_value('#ob-pin'), '| note:', page.locator('#ob-note').inner_text())
    page.screenshot(path=f'{OUT}/57_ar_onboarding.png')
    page.click('#ob button[type=submit]'); page.wait_for_timeout(600)
    log('  after start:', page.locator('#hi').inner_text(), '| titles:', page.locator('.pan h3').all_inner_texts(), '| subs:', page.locator('.pan .sub').all_inner_texts()[:2], '| overflow:', ov(page))
    page.screenshot(path=f'{OUT}/58_ar_boy_today.png')
    page.click('[data-act="juz"]'); page.wait_for_timeout(400)
    log('  juz sheet:', page.locator('#sht').inner_text(), '|', page.locator('#shc .lead').inner_text())
    page.click('.sb >> nth=0'); page.click('.sb >> nth=1'); page.wait_for_timeout(200)
    page.screenshot(path=f'{OUT}/59_ar_juz_sheet.png')
    page.click('#shc [data-act="close"]'); closer(page)
    log('  rev sub:', page.locator('#sub-j').inner_text(), '| stars:', stars(page))
    b.close()
log('ERRORS:', errs)
