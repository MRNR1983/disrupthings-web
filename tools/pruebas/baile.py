from io import BytesIO
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright
o = Image.new("RGB", (2000, 860), "gray")
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
    g = b.new_page(viewport={"width": 1000, "height": 700} if False else {"width": 1100, "height": 700})
    g.on("pageerror", lambda e: print("ERR", e))
    g.goto("http://localhost:8123/")
    g.wait_for_selector(".con-robot", state="attached")
    g.wait_for_timeout(4500)
    pa = 700 * 0.66
    y = 700 * 0.965 - pa + (1.643 + 0.65) * pa / 4.06
    g.mouse.move(550, y)
    g.mouse.down()
    for i in range(12):
        g.mouse.move(550 + (i + 1) * 34, y)
        g.wait_for_timeout(16)
    g.wait_for_timeout(300)
    g.mouse.up()
    g.wait_for_timeout(200)
    for i in range(10):
        if i == 1:
            g.mouse.click(550, y)
        g.wait_for_timeout(200 if i < 2 else 560)
        im = Image.open(BytesIO(g.screenshot())).convert("RGB").crop((330, 150, 770, 700)).resize((344, 430))
        o.paste(im, ((i % 5) * 400, i // 5 * 430))
    print(g.evaluate("document.querySelector('.robot>.voz span').textContent"))
    b.close()
Path("/tmp/ds").mkdir(exist_ok=True)
o.save("/tmp/ds/baile.png")
