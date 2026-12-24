from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
    for w, h in ((390, 760), (1280, 757)):
        c = b.new_context(viewport={"width": w, "height": h}, is_mobile=w < 700, has_touch=w < 700, locale="es-MX")
        g = c.new_page()
        g.goto("http://localhost:8123/")
        g.wait_for_selector(".con-robot", state="attached")
        g.wait_for_timeout(4500)
        pa = g.evaluate("innerWidth<1001?document.querySelector('.hueco').getBoundingClientRect().height*.97:Math.min(innerHeight,innerWidth*.72)*.66")
        py = g.evaluate("innerWidth<1001?document.querySelector('.hueco').getBoundingClientRect().top+4:innerHeight*.965") - (0 if w < 700 else pa)
        print(w, "pixeles por unidad", round(pa / 4.06))
        for y in (0.05, -0.1, -0.25, -0.4, -0.58, -0.8):
            g.wait_for_timeout(1500)
            (g.touchscreen.tap if w < 700 else g.mouse.click)(w / 2, py + (1.643 - y) * pa / 4.06)
            g.wait_for_timeout(300)
            print(w, y, g.evaluate("document.querySelector('.robot>.voz span').textContent"))
        c.close()
    b.close()
