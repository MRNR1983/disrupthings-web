from io import BytesIO
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright
o = Image.new("RGB", (2120, 1240), "gray")
VE = "(()=>{const f=[...document.querySelectorAll('.foto')].map(e=>e.getBoundingClientRect()).find(r=>r.width);return f?[Math.round(f.left),Math.round(f.top),Math.round(f.bottom)]:null})()"
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
    n = 0
    for w, h in ((1470, 801), (390, 760)):
        for u in ("consultoria.html", "", "laboratorio.html"):
            c = b.new_context(viewport={"width": w, "height": h}, is_mobile=w < 700, color_scheme="dark")
            g = c.new_page()
            lento = {"si": False}
            g.route("**/androide.bin*", lambda r: r.abort("timedout") if lento["si"] == "nunca" else r.continue_())
            g.goto("http://localhost:8123/" + u)
            g.wait_for_selector(".con-robot", state="attached")
            for donde in ("como", "arriba"):
                lento["si"] = False
                if donde == "como":
                    g.evaluate("scrollTo({top:document.querySelector('[data-pose=como]').getBoundingClientRect().top+scrollY+60,behavior:'instant'})")
                else:
                    g.evaluate("scrollTo({top:0,behavior:'instant'})")
                g.wait_for_timeout(400)
                lento["si"] = "nunca"
                g.reload(wait_until="load")
                g.wait_for_timeout(900)
                print(w, u or "portada", donde, "scroll", g.evaluate("Math.round(scrollY)"), "foto", g.evaluate(VE), "desborde", g.evaluate("document.documentElement.scrollWidth-innerWidth"))
                im = Image.open(BytesIO(g.screenshot())).convert("RGB")
                im = im.resize((int(w * 300 / h), 300))
                if w > 700:
                    o.paste(im, ((n % 3) * 560, n // 3 * 310))
                else:
                    o.paste(im, (((n - 6)) * 170, 640))
                n += 1
            c.close()
    b.close()
Path("/tmp/ds").mkdir(exist_ok=True)
o.save("/tmp/ds/recarga.png")
