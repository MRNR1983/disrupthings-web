from playwright.sync_api import sync_playwright
PAGINAS = {"consultoria.html": "es-MX", "en/consulting.html": "en-US", "pt/consultoria.html": "pt-BR", "ru/konsalting.html": "ru-RU"}
CASOS = [("2", "10", None), ("5", "20", None), ("1", "4", None), ("2", "", None), ("2", "60", None), ("2", "1500", None)]
VOZ = "(()=>{const v=document.querySelector('.robot>.voz');return v?getComputedStyle(v).opacity+' '+v.querySelector('span').textContent:''})()"
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
    for w, h in ((1280, 800), (390, 844)):
        for ruta, idioma in PAGINAS.items():
            g = b.new_page(viewport={"width": w, "height": h}, locale=idioma)
            errores = []
            g.on("pageerror", lambda e: errores.append(str(e)))
            g.goto("http://localhost:8123/" + ruta)
            g.wait_for_timeout(4500)
            g.evaluate("scrollTo({top:document.getElementById('retorno').getBoundingClientRect().top+scrollY-110,behavior:'instant'})")
            g.wait_for_timeout(1500)
            for n, x, _ in CASOS:
                g.fill("#ahorro [name=personas]", n)
                g.fill("#ahorro [name=horas]", x)
                g.wait_for_timeout(1700)
                print(w, ruta, n, x, g.inner_text("#ahorro output").replace("\n", " | "), "|", g.evaluate(VOZ))
                if n == "5":
                    g.screenshot(path=f"/tmp/ah-{w}-{idioma[:2]}.png")
            g.fill("#ahorro [name=personas]", "2")
            g.fill("#ahorro [name=horas]", "")
            pasos = []
            for tecla in ("1", "5", "0", "0", "Backspace", "Backspace"):
                g.press("#ahorro [name=horas]", tecla)
                pasos.append(g.inner_text("#ahorro strong"))
            print(w, ruta, "tecla por tecla", pasos)
            assert len(set(pasos[:3])) == 3 and pasos[-1] == pasos[1] and pasos[4] == pasos[2]
            print(w, ruta, "desborda", g.evaluate("document.documentElement.scrollWidth>innerWidth"), "errores", errores)
            g.close()
    b.close()
