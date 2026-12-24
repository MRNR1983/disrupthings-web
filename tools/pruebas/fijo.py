from pathlib import Path
RAIZ = Path(__file__).resolve().parents[2]
SALIDA = Path('/tmp/ds')
SALIDA.mkdir(exist_ok=True)
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--disable-gpu','--disable-3d-apis'])
    for w,h in ((1280,757),(1470,701),(1920,1080)):
        g=b.new_context(viewport={'width':w,'height':h},reduced_motion='reduce').new_page(); g.goto('http://localhost:8123/'); g.wait_for_timeout(1200)
        print(w,h,g.evaluate("""async()=>{let mal=0,sep=new Set(),cort=0;for(let y=0;y<document.documentElement.scrollHeight;y+=60){scrollTo({top:y,behavior:'instant'});await new Promise(r=>requestAnimationFrame(r));
        document.querySelectorAll('.pagina .cuerpo').forEach(c=>{const t=c.parentElement.querySelector('.titular');const d=Math.round(c.getBoundingClientRect().top-t.getBoundingClientRect().bottom);sep.add(d);if(d<0)mal++})}
        document.querySelectorAll('.pagina .cuerpo').forEach(c=>{const f=c.offsetHeight+c.parentElement.querySelector('.titular').offsetHeight+26+60+innerHeight*.014;cort=Math.max(cort,Math.round(f-(innerHeight-14)))});return {mal,sep:[...sep],sobra:cort}}"""))
    b.close()
