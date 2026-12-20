import json, time
from playwright.sync_api import sync_playwright
OUT = '/home/claude/build/shots'
now = int(time.time() * 1000)
base = {"v": 1, "ok": True, "s": {"name": "Lina", "start": "2026-12-20", "end": "2027-01-03", "total": 24, "per": 3, "cdl": 2, "goal": 3,
        "on": {"h": True, "j": True, "l": True, "e": True, "a": True}, "pin": "1234",
        "types": {"2026-12-22": "c", "2026-12-23": "c", "2026-12-24": "d", "2026-12-25": "r"}},
        "d": {"2026-12-20": {"h": {"n": 3, "at": now}, "j": [114, 113, 112], "l": [{"t": "Le petit nuage", "at": now}], "e": {"p": 2, "b": "Mon cahier"}, "a": {"k": ["voc"], "n": "the colours", "m": 15}}},
        "rec": None, "bonus": 0, "seen": ["perle1"]}
errs = []
def seed(page, state):
    page.context.add_init_script("if(!sessionStorage.getItem('seeded')){localStorage.setItem('mesVacances.v1', %s);sessionStorage.setItem('seeded','1')}" % json.dumps(json.dumps(state)))
    page.goto('http://127.0.0.1:8765/index.html#aujourdhui'); page.wait_for_timeout(800)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    for name, vp in (('tab_land', {'width': 1280, 'height': 800}), ('tab_port', {'width': 800, 'height': 1280}), ('phone', {'width': 390, 'height': 844})):
        ctx = b.new_context(viewport=vp, device_scale_factor=1 if name != 'phone' else 2, locale='fr-FR', timezone_id='Europe/Paris', has_touch=True)
        page = ctx.new_page()
        page.on('pageerror', lambda e: errs.append(str(e)))
        page.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
        seed(page, base)
        page.screenshot(path=f'{OUT}/20_{name}_today.png')
        if name != 'phone':
            page.click('.tabs [data-v="hashr"]'); page.wait_for_timeout(400); page.screenshot(path=f'{OUT}/21_{name}_hashr.png')
            page.click('.tabs [data-v="tresor"]'); page.wait_for_timeout(400); page.screenshot(path=f'{OUT}/22_{name}_etoiles.png')
        print(name, 'overflow:', page.evaluate('document.documentElement.scrollWidth - innerWidth'))
        ctx.close()
    # Week-end de récitation : 24 versets appris, on simule le samedi 2 janvier
    full = json.loads(json.dumps(base))
    days = ['2026-12-21', '2026-12-22', '2026-12-23', '2026-12-26', '2026-12-27', '2026-12-28', '2026-12-29', '2026-12-30']
    ns = [3, 2, 2, 3, 3, 3, 3, 2]
    for d, n in zip(days, ns): full['d'][d] = {"h": {"n": n, "at": now}}
    full['seen'] = ['perle1', 'perle12', 'perle24']
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, locale='fr-FR', timezone_id='Europe/Paris', has_touch=True)
    page = ctx.new_page()
    page.on('pageerror', lambda e: errs.append(str(e)))
    page.clock.set_fixed_time('2027-01-02T10:00:00+01:00')
    seed(page, full)
    print('sum learned:', sum(ns) + 3, '| caption:', page.locator('#hcap').inner_text(), '| sub:', page.locator('#sub-h').inner_text())
    page.screenshot(path=f'{OUT}/23_recit_day.png')
    page.click('[data-act="recite"]'); page.wait_for_timeout(300)
    for k in '1234': page.click(f'[data-act="kp"][data-k="{k}"]')
    page.wait_for_timeout(800)
    print('celebration:', page.locator('#sht').inner_text() if page.locator('#sheet').is_visible() else 'none')
    page.screenshot(path=f'{OUT}/24_recit_celebration.png')
    page.click('#shc [data-act="see-cert"]'); page.wait_for_timeout(900)
    page.screenshot(path=f'{OUT}/25_certificate.png')
    print('stars after recitation:', page.evaluate("JSON.parse(localStorage.getItem('mesVacances.v1')).rec"))
    ctx.close(); b.close()
print('ERRORS:', errs)
