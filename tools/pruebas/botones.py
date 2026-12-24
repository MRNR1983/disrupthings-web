from io import BytesIO
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright
o = Image.new("RGB", (2140, 1240), "gray")
V = "(()=>{const g=document.querySelector('.robot>.voz');return [Number(getComputedStyle(g).opacity)>0.5,g.querySelector('span').textContent,[...g.querySelectorAll('a')].map(a=>a.getAttribute('href')+' '+Math.round(a.getBoundingClientRect().height))]})()"
C = "(()=>{const c=document.querySelector('.robot').centro;return c&&[c.x,c.y]})()"
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
    n = 0
    for u, loc, w, h in (("", "es-MX", 1470, 801), ("ru/", "ru-RU", 390, 780)):
        c = b.new_context(viewport={"width": w, "height": h}, is_mobile=w < 700, has_touch=w < 700, color_scheme="dark", locale=loc)
        g = c.new_page()
        g.on("pageerror", lambda e: print("ERR", e))
        g.goto("http://localhost:8123/" + u)
        g.wait_for_selector(".con-robot", state="attached")
        toca = g.touchscreen.tap if w < 700 else g.mouse.click
        for i, k in enumerate(("portada", "dos", "como", "laboratorio", "contacto")):
            g.evaluate("([k,m])=>{const s=document.querySelector(`[data-pose=${k}]`),e=m&&k!='portada'?s.querySelector('.hueco'):s;scrollTo({top:e.getBoundingClientRect().top+scrollY-(m&&k!='portada'?220:0)+(k=='como'&&!m?200:0),behavior:'instant'})}", [k, w < 700])
            g.wait_for_timeout(2600)
            x, y = g.evaluate(C)
            pa = g.evaluate("k=>innerWidth<1001?document.querySelector(`[data-pose=${k}] .hueco`).getBoundingClientRect().height*.97:Math.min(innerHeight,innerWidth*.72)*({portada:.66,dos:.56,laboratorio:.6}[k]||.64)", k)
            toca(x, y - 0.75 * pa / 4.06)
            g.wait_for_timeout(1100)
            r = g.evaluate(V)
            print(w, k, r)
            im = Image.open(BytesIO(g.screenshot())).convert("RGB")
            im = im.resize((int(w * (380 if w > 700 else 440) / h), 380 if w > 700 else 440))
            o.paste(im, ((n % 3) * 710, n // 3 * 390) if w > 700 else (i * 235 + 720, 790) if False else (i * 230, 790))
            n += 1
        c.close()
    for w, h, d in ((1470, 801, 1), (390, 780, 1)):
        c = b.new_context(viewport={"width": w, "height": h}, is_mobile=w < 700, has_touch=w < 700, locale="es-MX")
        g = c.new_page()
        g.goto("http://localhost:8123/")
        g.wait_for_selector(".con-robot", state="attached")
        g.wait_for_timeout(3500)
        x, y = g.evaluate(C)
        pa = g.evaluate("innerWidth<1001?document.querySelector('.hueco').getBoundingClientRect().height*.97:Math.min(innerHeight,innerWidth*.72)*.66")
        toca = g.touchscreen.tap if w < 700 else g.mouse.click
        for z in range(5):
            toca(x + 0.42 * pa / 4.06, y + 0.55 * pa / 4.06)
            g.wait_for_timeout(180)
        g.wait_for_timeout(900)
        print(w, "cinco toques al brazo", g.evaluate(V)[1])
        toca(x, y - 0.75 * pa / 4.06)
        g.wait_for_timeout(900)
        q = g.locator(".robot>.voz a").nth(1).bounding_box()
        toca(q["x"] + 20, q["y"] + q["height"] / 2)
        g.wait_for_timeout(2500)
        print(w, "opcion 2 lleva a", g.url)
        c.close()
    b.close()
Path("/tmp/ds").mkdir(exist_ok=True)
o.save("/tmp/ds/botones.png")
