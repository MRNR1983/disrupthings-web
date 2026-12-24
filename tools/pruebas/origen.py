from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    n = p.chromium.launch(executable_path="/usr/bin/google-chrome"); c = n.new_context(viewport={"width": 1280, "height": 800}); g = c.new_page(); e = []
    g.on("pageerror", lambda x: e.append(x.stack or str(x)))
    c.route("https://calendly.com/**", lambda r: r.fulfill(body="ok"))
    g.goto("http://localhost:8123/?utm_source=linkedin&utm_campaign=trailer&utm_medium=%3Cx%3E"); g.goto("http://localhost:8123/turnos-46-horas.html"); g.wait_for_timeout(800)
    a = g.locator('a[href^="https://calendly.com/"]').last; a.evaluate("x=>{x.addEventListener('click',e=>e.preventDefault());x.click()}"); print(a.get_attribute("href"))
    for r in ("turnos-46-horas.html", "proyectos/agentes-para-escuelas.html", "consultoria.html"):
        g.goto("http://localhost:8123/" + r); g.wait_for_timeout(5000); print(r, g.evaluate("[...document.querySelectorAll('.globo,.burbuja,[data-dicho]')].map(x=>x.innerText).join(' ').slice(0,120)"))
    d = n.new_page(); d.goto("http://localhost:8123/turnos-46-horas.html"); b = d.locator('a[href^="https://calendly.com/"]').last; b.evaluate("x=>{x.addEventListener('click',e=>e.preventDefault());x.click()}"); print("sin origen", b.get_attribute("href")); print("errores", e); n.close()
