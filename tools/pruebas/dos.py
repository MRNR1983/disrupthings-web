from pathlib import Path
from io import BytesIO
from PIL import Image
from playwright.sync_api import sync_playwright
o = Image.new("RGB", (2400, 1900), "gray")
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
    for i, (u, w, h, n) in enumerate((("", 1288, 690, 1), ("ru/", 1470, 801, 5), ("en/", 1280, 757, 6), ("pt/", 1920, 1000, 3), ("", 390, 1500, 1), ("ru/", 360, 1500, 5))):
        c = b.new_context(viewport={"width": w, "height": h}, is_mobile=w < 700, has_touch=w < 700, color_scheme="light" if i % 2 else "dark")
        g = c.new_page()
        g.on("pageerror", lambda e: print("ERR", e))
        g.goto("http://localhost:8123/" + u)
        g.wait_for_selector(".con-robot", state="attached")
        g.evaluate("document.querySelector('[data-pose=dos]').scrollIntoView({behavior:'instant'})")
        g.wait_for_timeout(2500)
        g.locator(".faq summary").nth(n).click()
        g.wait_for_timeout(1500)
        print(u, w, g.evaluate("[document.querySelector('.robot>.voz').className,document.querySelector('.robot>.voz span').textContent,document.documentElement.scrollWidth-innerWidth,Math.round(document.querySelector('.dos').getBoundingClientRect().bottom)-innerHeight]"))
        im = Image.open(BytesIO(g.screenshot())).convert("RGB")
        if w > 700:
            im = im.resize((900, int(h * 900 / w)))
            o.paste(im, (i % 2 * 910, i // 2 * 520))
        else:
            im = im.resize((int(w * 0.72), int(h * 0.72)))
            o.paste(im, (1830 + (i - 4) * 288, 0))
        c.close()
    b.close()
Path("/tmp/ds").mkdir(exist_ok=True)
o.save("/tmp/ds/dos.png")
