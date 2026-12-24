from playwright.sync_api import sync_playwright
CASOS = [("100", "10000"), ("250", "10000"), ("300", "12000"), ("10", "9000"), ("1", "9000"), ("100", "")]
VOZ = "(()=>{const v=document.querySelector('.robot>.voz');return v?[getComputedStyle(v).opacity,v.querySelector('span').textContent]:null})()"
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
    for w, h in ((1280, 800), (390, 844)):
        for idioma in ("es-MX", "en-US"):
            g = b.new_page(viewport={"width": w, "height": h}, locale=idioma)
            errores = []
            g.on("pageerror", lambda e: errores.append(str(e)))
            g.goto("http://localhost:8123/turnos-46-horas.html")
            g.wait_for_timeout(5000)
            g.locator("#calc").scroll_into_view_if_needed()
            for n, s in CASOS:
                g.fill("#personas", n)
                g.fill("#sueldo", s)
                g.wait_for_timeout(1900)
                if idioma == "es-MX":
                    print(w, n, s, g.inner_text("#costo"), "|", g.inner_text("#retorno"), "|", g.evaluate(VOZ))
                if (n, s) == CASOS[0]:
                    g.screenshot(path=f"/tmp/ds-retorno-{w}.png")
            print(w, idioma, "desborda", g.evaluate("document.documentElement.scrollWidth>innerWidth"), "errores", errores)
            g.close()
    b.close()
