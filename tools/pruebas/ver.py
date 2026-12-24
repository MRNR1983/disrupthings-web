from pathlib import Path
RAIZ = Path(__file__).resolve().parents[2]
SALIDA = Path('/tmp/ds')
SALIDA.mkdir(exist_ok=True)
import sys
from playwright.sync_api import sync_playwright
B='http://localhost:8123/'
import glob,os
os.chdir(RAIZ)
P=['','en/','pt/','ru/']+[x for x in sorted(glob.glob('**/*.html',recursive=True)) if not x.endswith('index.html')]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--disable-gpu','--disable-3d-apis'])
    for w,h,dark in ((390,844,False),(1280,800,False),(390,844,True)):
        c=b.new_context(viewport={'width':w,'height':h},color_scheme='dark' if dark else 'light'); g=c.new_page(); er=[]
        g.on('pageerror',lambda e:er.append(str(e))); g.on('response',lambda r:er.append(f'{r.status} {r.url}') if r.status>=400 and 'localhost' in r.url else None)
        for u in P:
            g.goto(B+u,wait_until='load'); g.wait_for_timeout(250)
            ov=g.evaluate('document.documentElement.scrollWidth-innerWidth')
            if ov>0: er.append(f'overflow {u} {ov}')
            if u in ('','turnos-46-horas.html') : g.screenshot(path=str(SALIDA) + f'/{w}{"d" if dark else ""}_{u[:6] or "home"}.png',full_page=True)
            for a in g.eval_on_selector_all('a[href]','x=>x.map(e=>e.href)'):
                if a.startswith(B):
                    r=c.request.get(a.split('#')[0]); 
                    if r.status>=400: er.append('roto '+a)
        if not dark:
            g.goto(B+'turnos-46-horas.html'); r=[g.inner_text('#costo')]
            g.fill('#personas','250'); r.append(g.inner_text('#costo')); g.fill('#sueldo',''); r.append(g.inner_text('#costo')); print(w,r)
        print(w,dark,'errores',er)
    b.close()
