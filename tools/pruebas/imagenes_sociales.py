from pathlib import Path
RAIZ = Path(__file__).resolve().parents[2]
SALIDA = Path('/tmp/ds')
SALIDA.mkdir(exist_ok=True)
from playwright.sync_api import sync_playwright
import re,glob
RU=glob.glob('/tmp/ds/node_modules/@fontsource-variable/onest/files/onest-cyrillic-wght-normal.woff2')[0]
RP=glob.glob('/tmp/ds/node_modules/@fontsource/ibm-plex-sans/files/ibm-plex-sans-cyrillic-400-normal.woff2')[0]
F='/tmp/ds/node_modules/'
A=str(RAIZ / 'assets') + '/'
T={'og.png':('Automatizamos empresas y creamos productos para todos.','Consultoría y laboratorio de IA · Ciudad de México'),
'og-en.png':('We automate companies and create products for everyone.','AI consulting and lab · Mexico City'),
'og-pt.png':('Automatizamos empresas e criamos produtos para todos.','Consultoria e laboratório de IA · Cidade do México'),
'og-ru.png':('Автоматизируем компании и создаём продукты для всех.','Консалтинг и лаборатория ИИ · Мехико')}
def grid():
    o=''
    for i in range(7):
        for d in range(7):
            v='' if d==i else '6' if d==(i+1)%7 else '8'
            o+=f'<i class="{"o" if v=="" else "c" if v=="6" else ""}">{v}</i>'
    return o
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome'); g=b.new_page(viewport={'width':1200,'height':630})
    for f,(h,s) in T.items():
        open(str(SALIDA) + '/og.html','w').write(f'''<meta charset=utf-8><style>@font-face{{font-family:B;src:url(file://{F}@fontsource-variable/bricolage-grotesque/files/bricolage-grotesque-latin-wght-normal.woff2);font-weight:200 800}}@font-face{{font-family:P;src:url(file://{F}@fontsource/ibm-plex-sans/files/ibm-plex-sans-latin-400-normal.woff2)}}
*{{box-sizing:border-box}}body{{margin:0;width:1200px;height:630px;background:#F8F8F8;color:#161618;font-family:P;padding:64px 72px;display:grid;grid-template-columns:1fr 400px;gap:56px;align-items:center}}
.m{{position:absolute;top:56px;left:72px;font:600 34px B}}.m b{{color:#C8006E}}h1{{font:500 60px/1.06 B;letter-spacing:-.02em;margin:40px 0 24px}}p{{font-size:27px;line-height:1.4;color:#5a6561;margin:0}}
div.g{{display:grid;grid-template-columns:repeat(7,1fr);gap:8px;margin-top:30px}}i{{font:500 22px B;height:50px;display:grid;place-items:center;background:#DADADD;border-radius:8px}}i.o{{background:none}}i.c{{background:#fff;box-shadow:inset 0 0 0 3px #C8006E}}{'@font-face{font-family:O;src:url(file://'+RU+')}@font-face{font-family:Q;src:url(file://'+RP+')}h1{font-family:O!important;font-size:50px!important}p{font-family:Q!important}' if 'ru' in f else ''}</style><div class=m>Disrupthings<b>.</b></div><section><h1>{h}</h1><p>{s}</p></section><img src=disruptor.png style="height:590px;justify-self:center">''')
        g.goto('file:///tmp/ds/og.html'); g.evaluate('document.fonts.ready'); g.wait_for_timeout(200); g.screenshot(path=A+f)
    b.close()
