from pathlib import Path
from io import BytesIO
from PIL import Image
from playwright.sync_api import sync_playwright
SALIDA = Path(__file__).resolve().parents[2] / "assets" / "pose"
SALIDA.mkdir(exist_ok=True)
W, H = 1400, 1000
POSES = {"portada": ("", 0.66, 0.5), "automatizaciones": ("consultoria.html", 0.64, 0.17)}
OCULTA = "html,body{background:transparent!important}body *{visibility:hidden!important;background:none!important}.robot canvas{visibility:visible!important}"
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
    for pose, (ruta, alto, x) in POSES.items():
        for estacion in (e for e in ("normal", "navidad", "cumple", "primavera") if not (SALIDA / f"{pose}-{e}.webp").exists()):
            g = b.new_page(viewport={"width": W, "height": H})
            g.goto(f"http://localhost:8123/{ruta}?temporada={estacion}")
            g.add_style_tag(content=OCULTA)
            g.wait_for_selector(".con-robot", state="attached", timeout=30000)
            g.wait_for_timeout(1500)
            pa = H * alto
            im = Image.open(BytesIO(g.screenshot(omit_background=True)))
            c = [W * x - pa * 0.45, H * 0.965 - pa * 1.15, W * x + pa * 0.45, H * 0.965 + pa * 0.09]
            im = im.crop([round(v) for v in c])
            im.save(SALIDA / f"{pose}-{estacion}.webp", quality=80, method=6)
            g.close()
    b.close()
