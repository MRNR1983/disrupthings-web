from pathlib import Path
from io import BytesIO
from PIL import Image
from playwright.sync_api import sync_playwright
import sys
R = "http://localhost:8123/"
o = Image.new("RGB", (2600, 1750), "gray")
DICE = "[document.querySelector('.robot > .voz').classList.contains('dice'), document.querySelector('.robot > .voz span').textContent]"
with sync_playwright() as p:
    A = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"]
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=A)
    x = 0
    for u, w, h in (("", 1280, 757), ("consultoria.html", 1280, 757), ("laboratorio.html", 1280, 757), ("", 390, 760), ("ru/", 360, 706), ("consultoria.html", 390, 760)):
        c = b.new_context(viewport={"width": w, "height": h}, is_mobile=w < 700, has_touch=w < 700)
        g = c.new_page()
        g.route("**/androide.bin*", lambda r: None)
        g.goto(R + u, wait_until="commit")
        g.wait_for_timeout(3600)
        im = Image.open(BytesIO(g.screenshot())).convert("RGB")
        e = 0.45
        im = im.resize((int(w * e), int(h * e)))
        o.paste(im, (x, 0))
        x += im.width + 8
        c.close()
    for fila, (w, h) in enumerate(((1280, 757), (390, 760))):
        c = b.new_context(viewport={"width": w, "height": h}, is_mobile=w < 700, has_touch=w < 700)
        g = c.new_page()
        g.on("pageerror", lambda e: print("ERR", e))
        g.goto(R)
        g.wait_for_selector(".con-robot", state="attached")
        g.wait_for_timeout(5500)
        pa = g.evaluate("innerWidth<1001?document.querySelector('.hueco').getBoundingClientRect().height*.97:Math.min(innerHeight,innerWidth*.72)*.66")
        py = g.evaluate("innerWidth<1001?document.querySelector('.hueco').getBoundingClientRect().top+4:innerHeight*.965") - (0 if w < 700 else pa)
        punto = lambda y: (w / 2, py + (1.643 - y) * pa / 4.06)
        x = 0
        def toca(y, nombre, ms=700):
            global x
            if y is not None:
                (g.touchscreen.tap if w < 700 else g.mouse.click)(*punto(y))
            g.wait_for_timeout(ms)
            print(w, nombre, g.evaluate(DICE))
            im = Image.open(BytesIO(g.screenshot())).convert("RGB")
            im = im.crop((int(w * 0.2), int(h * 0.15), int(w * 0.8), h)) if w > 700 else im.crop((0, 0, w, 480))
            im = im.resize((int(im.width * 420 / im.height), 420))
            if x + im.width < 2600:
                o.paste(im, (x, 440 + fila * 440))
            x += im.width + 6
        toca(-0.15, "panza")
        toca(-0.75, "intimo 1", 1500)
        toca(-0.75, "intimo 2", 1500)
        toca(-0.75, "intimo 3", 1300)
        toca(None, "camina", 2200)
        toca(None, "fuera", 4000)
        toca(None, "vuelve", 8500)
        c.close()
    b.close()
o.save("/tmp/ds/toques.png")
