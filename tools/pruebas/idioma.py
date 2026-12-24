from io import BytesIO
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright
o = Image.new("RGB", (2130, 830), "gray")
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
    def foto(g, x, y):
        im = Image.open(BytesIO(g.screenshot())).convert("RGB")
        o.paste(im.resize((int(im.width * 400 / im.height), 400)), (x, y))
    D = "document.querySelector('.robot>.voz span').textContent"
    for i, (loc, u) in enumerate((("ru-RU", ""), ("es-MX", ""), ("es-MX", "ru/"))):
        c = b.new_context(viewport={"width": 1280, "height": 757}, locale=loc, color_scheme="dark")
        g = c.new_page()
        g.on("pageerror", lambda e: print("ERR", e))
        g.goto("http://localhost:8123/" + u)
        g.wait_for_selector(".con-robot", state="attached")
        g.wait_for_timeout(4500)
        print(loc, u, g.evaluate(D))
        foto(g, i * 700, 0)
        if i == 0:
            g.locator(".robot > .voz a").click()
            g.wait_for_timeout(2500)
            print("llega a", g.url)
            g.goto("http://localhost:8123/")
            g.wait_for_timeout(5000)
            print("segunda vez", g.evaluate(D))
        c.close()
    for i, (u, s) in enumerate((("en/", "laboratorio"), ("ru/laboratoriya.html", "laboratorio"), ("pt/", "portada"))):
        g = b.new_page(viewport={"width": 1280, "height": 757})
        g.goto("http://localhost:8123/" + u)
        g.wait_for_selector(".con-robot", state="attached")
        g.evaluate("s=>scrollTo({top:document.querySelector(`[data-pose=${s}]`).getBoundingClientRect().top+scrollY,behavior:'instant'})", s)
        g.wait_for_timeout(3000)
        foto(g, i * 700, 415)
    b.close()
Path("/tmp/ds").mkdir(exist_ok=True)
o.save("/tmp/ds/idioma.png")
