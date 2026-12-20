import json, time
from playwright.sync_api import sync_playwright
OUT = '/home/claude/build/shots'; now = int(time.time() * 1000)
v1 = {"v": 1, "ok": True, "s": {"name": "Lina", "start": "2026-12-20", "end": "2027-01-03", "total": 24, "per": 3, "cdl": 2, "goal": 3,
      "on": {"h": True, "j": True, "l": True, "e": True, "a": True}, "pin": "1234", "types": {"2026-12-22": "c"}},
      "d": {"2026-12-20": {"h": {"n": 3, "at": now}, "j": [114, 113], "l": [{"t": "Le petit nuage", "at": now}], "e": {"p": 2}, "a": {"k": ["voc"], "m": 15}}},
      "rec": None, "bonus": 0, "seen": ["perle1"], "rw": {"list": [{"id": "r1", "t": "Choisir le dessert du soir", "c": 6}], "req": [], "got": []}}
errs = []
def closer(page):
    page.wait_for_timeout(600)
    if page.locator('#sheet').is_visible() and page.locator('#shc [data-act="close"]').count():
        page.locator('#shc [data-act="close"]').first.click(); page.wait_for_timeout(250)
def pin(page):
    for k in '1234': page.click(f'[data-act="kp"][data-k="{k}"]')
    page.wait_for_timeout(400)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, locale='fr-FR', timezone_id='Europe/Paris', has_touch=True)
    ctx.add_init_script("if(!sessionStorage.getItem('seeded')){localStorage.setItem('mesVacances.v1', %s);sessionStorage.setItem('seeded','1')}" % json.dumps(json.dumps(v1)))
    page = ctx.new_page()
    page.on('pageerror', lambda e: errs.append(str(e)))
    page.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
    page.goto('http://127.0.0.1:8765/index.html'); page.wait_for_timeout(800)
    print('1 MIGRATION caption:', page.locator('#hcap').inner_text(), '| hi:', page.locator('#hi').inner_text(), '| stars:', page.locator('#hstars').inner_text(), '| sheet:', page.locator('#sheet').is_visible())
    stars_before = page.locator('#hstars').inner_text()
    # Parent + changement de sourate
    page.click('.tabs [data-v="parent"]'); page.wait_for_timeout(300); pin(page)
    print('2 parent view:', page.evaluate('location.hash'))
    page.select_option('#m-s', '67'); page.wait_for_timeout(150)
    print('  defaults after select:', page.input_value('#m-a'), page.input_value('#m-b'), '|', page.locator('#m-note').inner_text())
    page.fill('#m-b', '15'); page.click('[data-act="mem-ok"]'); page.wait_for_timeout(400)
    print('  confirm:', page.locator('#sht').inner_text() if page.locator('#sheet').is_visible() else 'none')
    page.click('[data-act="mem-yes"]'); page.wait_for_timeout(500)
    rows = page.locator('.prow').all_inner_texts()[:4]
    print('  plan rows:', [r.replace('\n', ' | ') for r in rows])
    # Révision : ajouter le juz 29
    page.click('[data-act="juzp"][data-k="29"]'); page.wait_for_timeout(300)
    print('3 REVISION name:', page.input_value('#r-t'), '| summary:', page.locator('#c-rev .small').first.inner_text())
    page.screenshot(path=f'{OUT}/30_parent_sourates.png', full_page=False, clip=None)
    page.locator('#c-sour').screenshot(path=f'{OUT}/31_card_sourate.png')
    page.locator('#c-rev').screenshot(path=f'{OUT}/32_card_revision.png')
    # Ajouter un enfant
    page.click('[data-act="kid-add"]'); page.wait_for_timeout(300)
    page.fill('#kf-name', 'Yanis'); page.click('input[name="kf-g"][value="m"]'); page.wait_for_timeout(100)
    print('4 theme auto for boy:', page.evaluate("document.querySelector('input[name=kf-th]:checked').value"))
    page.screenshot(path=f'{OUT}/33_add_kid.png')
    page.click('#kf button[type=submit]'); page.wait_for_timeout(500)
    print('  current color:', page.evaluate("getComputedStyle(document.documentElement).getPropertyValue('--rasp').trim()"), '| kids chips:', page.locator('.kch').all_inner_texts())
    page.locator('#c-kids').screenshot(path=f'{OUT}/34_card_kids.png')
    # Missions de Yanis
    page.click('.tabs [data-v="aujourdhui"]'); page.wait_for_timeout(500)
    print('5 Yanis caption:', page.locator('#hcap').inner_text(), '| stars:', page.locator('#hstars').inner_text(), '| mission titles:', page.locator('.pan h3').all_inner_texts())
    page.screenshot(path=f'{OUT}/35_yanis_today.png')
    page.click('[data-act="juz"]'); page.wait_for_timeout(300)
    print('  revision sheet buttons:', page.locator('.sb').count())
    page.click('#shc [data-act="close"]'); closer(page)
    page.click('.tabs [data-v="hashr"]'); page.wait_for_timeout(500)
    print('6 hashr title:', page.locator('#hs-t').inner_text(), '|', page.locator('#hs-ar').inner_text(), '|', page.locator('#hs-sub').inner_text())
    page.screenshot(path=f'{OUT}/36_yanis_sourate.png')
    # Rechargement : « Qui es-tu ? »
    page.reload(); page.wait_for_timeout(800)
    print('7 chooser:', page.locator('#sht').inner_text() if page.locator('#sheet').is_visible() else 'none', page.locator('.kid').all_inner_texts())
    page.screenshot(path=f'{OUT}/37_chooser.png')
    page.click('.kid:has-text("Lina")'); page.wait_for_timeout(500)
    print('  back to Lina:', page.locator('#hi').inner_text(), '| color:', page.evaluate("getComputedStyle(document.documentElement).getPropertyValue('--rasp').trim()"), '| caption:', page.locator('#hcap').inner_text(), '| stars:', page.locator('#hstars').inner_text(), '(before change:', stars_before + ')')
    print('  storage keys:', page.evaluate("Object.keys(localStorage)"), 'kids:', page.evaluate("JSON.parse(localStorage.getItem('mesVacances.v2')).kids.map(k=>k.s.name+':'+k.s.mem.n+':'+k.s.rev.l.length)"))
    print('  overflow:', page.evaluate('document.documentElement.scrollWidth - innerWidth'))
    ctx.close()
    # Premier lancement
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, locale='fr-FR', timezone_id='Europe/Paris', has_touch=True)
    page = ctx.new_page(); page.on('pageerror', lambda e: errs.append(str(e)))
    page.goto('http://127.0.0.1:8765/index.html'); page.wait_for_timeout(700)
    page.screenshot(path=f'{OUT}/38_onboarding.png', full_page=False)
    page.fill('#ob-name', 'Lina'); page.fill('#ob-pin', '1234'); page.click('#ob button[type=submit]'); page.wait_for_timeout(500)
    print('8 fresh start caption:', page.locator('#hcap').inner_text(), '| avatar hidden:', page.locator('#havb').is_hidden(), '| titles:', page.locator('.pan h3').all_inner_texts()[:2])
    b.close()
print('ERRORS:', errs)
