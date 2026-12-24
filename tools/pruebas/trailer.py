import sys
from playwright.sync_api import sync_playwright
B = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:8123/"
with sync_playwright() as p:
    n = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--autoplay-policy=no-user-gesture-required"])
    errores = []
    TODAS = (("laboratorio.html", 1440, 800), ("laboratorio.html", 390, 844), ("en/lab.html", 1440, 800), ("pt/laboratorio.html", 390, 844), ("ru/", 390, 844))
    for ruta, ancho, alto in (TODAS if len(sys.argv) < 3 else TODAS[int(sys.argv[2]):]):
        c = n.new_context(viewport={"width": ancho, "height": alto}, has_touch=ancho < 500)
        g = c.new_page(); g.on("pageerror", lambda e: errores.append(str(e))); pedidos = []
        g.on("request", lambda r: pedidos.append(r.url))
        if ruta == "ru/":
            g.goto(B + ruta); ruta = g.evaluate("document.querySelector('a[href*=lab], a[href*=\"@lab\"]')?.getAttribute('href')"); g.goto(B + "ru/" + ruta.split('/')[-1])
        else: g.goto(B + ruta)
        g.wait_for_timeout(2500); antes = any(".mp4" in x for x in pedidos)
        b = g.locator(".ver-trailer"); b.scroll_into_view_if_needed(); g.wait_for_timeout(600)
        g.screenshot(path=f"/tmp/tb_{len(pedidos)}_{ancho}.png"); print("/tmp/tb_%d_%d.png" % (len(pedidos), ancho))
        b.click(); g.wait_for_timeout(2500)
        v = g.evaluate("(()=>{const d=document.querySelector('dialog.trailer'),v=d.querySelector('video'),r=d.getBoundingClientRect();return [d.open,v.currentTime>0,v.error&&v.error.code,Math.round(r.width),Math.round(r.height),v.src.split('/').pop()]})()")
        if ruta == "laboratorio.html": g.screenshot(path=f"/tmp/td_{ancho}.png")
        g.locator("dialog.trailer button").click(); g.wait_for_timeout(200)
        cerrado = g.evaluate("!document.querySelector('dialog.trailer').open && document.querySelector('dialog.trailer video').paused")
        print(ruta, ancho, "pide video antes", antes, v, "cierra", cerrado, "desborda", g.evaluate("document.documentElement.scrollWidth>innerWidth"))
    print("errores", errores); n.close()
