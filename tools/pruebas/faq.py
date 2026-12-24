from io import BytesIO
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright
o = Image.new("RGB", (2130, 1200), "gray")
V = "(()=>{const g=document.querySelector('.robot>.voz'),d=document.querySelector('.faq details[open]');return [getComputedStyle(g).opacity>0.5&&g.querySelector('span').textContent.slice(0,24), d&&d.classList.contains('junto')]})()"
fallas, n = 0, 0
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
    for u, w, h in (("", 1470, 801), ("ru/", 1288, 690), ("en/", 1920, 1000)):
        g = b.new_page(viewport={"width": w, "height": h}, color_scheme="dark", locale={"": "es-MX", "ru/": "ru-RU", "en/": "en-US"}[u])
        g.on("pageerror", lambda e: print("ERR", e))
        g.goto("http://localhost:8123/" + u)
        g.wait_for_selector(".con-robot", state="attached")
        for baja in (0, 0.25, 0.4):
            g.evaluate("b=>{scrollTo({top:document.querySelector('[data-pose=dos]').getBoundingClientRect().top+scrollY+innerHeight*b,behavior:'instant'})}", baja)
            g.wait_for_timeout(700)
            for i in (2, 5):
                s = g.locator(".faq summary").nth(i)
                c = s.bounding_box()
                if not (70 < c["y"] < h - 30):
                    continue
                s.click()
                g.wait_for_timeout(1300)
                r = g.evaluate(V)
                q = s.get_attribute("data-dice").split("|")[1][:24]
                bien = r[0] == q or r[1]
                fallas += not bien
                print(u or "es", w, baja, i, "bien" if bien else "CALLADO", r)
                if n < 9 and i == 2 and baja != -0.12:
                    im = Image.open(BytesIO(g.screenshot())).convert("RGB").resize((704, int(704 * h / w)))
                    o.paste(im, (n % 3 * 710, n // 3 * 395))
                    n += 1
        g.wait_for_timeout(9000)
        print("despues de 11 s", g.evaluate(V))
        g.close()
    b.close()
print("callados", fallas)
Path("/tmp/ds").mkdir(exist_ok=True)
o.save("/tmp/ds/faq.png")
