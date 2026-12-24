import sys
from pathlib import Path
from playwright.sync_api import sync_playwright
RAIZ = Path(__file__).resolve().parents[2]
L = RAIZ / "assets" / "letras"
CUADRO = sys.argv[1]
T = {"": ("Laboratorio", "inventamos el futuro antes de que lo vean"), "-en": ("Lab", "we invent the future before you see it"),
     "-pt": None, "-ru": None}
import json
P = json.loads((RAIZ / "content" / "portada.json").read_text())
for k, l in (("", "es"), ("-en", "en"), ("-pt", "pt"), ("-ru", "ru")):
    T[k] = P[l]["titulares"]["laboratorio"]
with sync_playwright() as p:
    n = p.chromium.launch(executable_path="/usr/bin/google-chrome"); g = n.new_page(viewport={"width": 1200, "height": 630})
    for k, (a, b) in T.items():
        ru = "@font-face{font-family:O;src:url(file://%s/onest-cyrillic-wght-normal.woff2);font-weight:100 900}h1,p{font-family:O!important}h1{font-size:84px!important}" % L if k == "-ru" else ""
        Path("/tmp/lab.html").write_text(f"""<meta charset=utf-8><style>@font-face{{font-family:B;src:url(file://{L}/bricolage-grotesque-latin-opsz-normal.woff2);font-weight:200 800}}{ru}
*{{box-sizing:border-box}}body{{margin:0;width:1200px;height:630px;overflow:hidden;background:#07070A;color:#EDEDEF;font-family:B}}img{{position:absolute;right:-40px;top:-190px;width:790px}}i{{position:absolute;inset:0;background:linear-gradient(90deg,#07070A 38%,#07070A00 66%)}}
.m{{position:absolute;top:52px;left:68px;font:600 32px B}}b{{color:#FF5FB0}}section{{position:absolute;left:68px;bottom:64px;width:620px}}h1{{font:650 104px/1 B;letter-spacing:-.03em;margin:0 0 20px}}p{{font:500 40px/1.15 B;margin:0;color:#C9C9CF}}</style><img src="file://{CUADRO}"><i></i><div class=m>Disrupthings<b>.</b></div><section><h1>{a}</h1><p>{b}</p></section>""")
        g.goto("file:///tmp/lab.html"); g.evaluate("document.fonts.ready"); g.wait_for_timeout(300); g.screenshot(path=str(RAIZ / "assets" / f"og-lab{k}.jpg"), type="jpeg", quality=88)
    n.close()
