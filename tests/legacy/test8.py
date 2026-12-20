import json, time, datetime
from playwright.sync_api import sync_playwright
exec(open('/home/claude/build/test6.py').read().split("errs = []")[0].split("A = {")[0])  # helpers de données
now = int(time.time() * 1000)
T = datetime.date.today(); Y = T - datetime.timedelta(days=1)
A = {"v": 2, "pin": "1234", "cur": "k1", "kids": [kid("k1", "Lina", "f", "rasp", {"h": True, "j": True, "l": True, "e": True, "a": True}, {iso(Y): full(Y), iso(T): full(T)})],
     "sync": {"url": "https://exemple-default-rtdb.europe-west1.firebasedatabase.app", "fam": "CleDeFamilleExemple00000", "last": 0}}
errs = []
def pin(page):
    for k in '1234': page.click(f'[data-act="kp"][data-k="{k}"]')
    page.wait_for_timeout(500)
def run(b, url, name):
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, locale='fr-FR', timezone_id='Europe/Paris', has_touch=True)
    ctx.add_init_script("if(!sessionStorage.getItem('seeded')){localStorage.clear();localStorage.setItem('mesVacances.v2', %s);sessionStorage.setItem('seeded','1')}" % json.dumps(json.dumps(A)))
    p = ctx.new_page(); p.on('pageerror', lambda e: errs.append(name + ' pageerror: ' + str(e)))
    p.goto(url); p.wait_for_timeout(900)
    p.click('.tabs [data-v="parent"]'); p.wait_for_timeout(300)
    if p.locator('#sheet').is_visible(): pin(p)
    p.click('#c-fam [data-act="fam-inv"]'); p.wait_for_timeout(500)
    txt = p.evaluate("document.getElementById('shc').innerText")
    has_qr = p.locator('#shc .qrw svg').count()
    ta = p.locator('#shc textarea').first.input_value()
    print(name, '| QR:', has_qr, '| warn:', p.locator('#shc .warn').count(), '| textarea:', ta[:90])
    p.screenshot(path=f'/home/claude/build/shots/8_{name}.png')
    if name == 'file':
        p.click('#shc [data-act="fam-copy-code"]'); p.wait_for_timeout(400)
        print('  toast/sheet after copy:', p.evaluate("document.getElementById('toast').textContent"), '| sheet visible:', p.locator('#sheet').is_visible())
    ctx.close()
with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    run(b, 'file:///home/claude/app/index.html', 'file')
    run(b, 'http://127.0.0.1:8765/index.html', 'http')
print('ERRORS:', [e for e in errs if 'pageerror' in e])
