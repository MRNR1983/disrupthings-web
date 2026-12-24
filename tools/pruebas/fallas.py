from pathlib import Path
RAIZ = Path(__file__).resolve().parents[2]
SALIDA = Path('/tmp/ds')
SALIDA.mkdir(exist_ok=True)
from playwright.sync_api import sync_playwright
from PIL import Image
import io
with sync_playwright() as p:
    o=Image.new('RGB',(1800,900),'gray')
    A=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--disable-gpu','--disable-3d-apis'])
    for i,(w,h,x) in enumerate(((1280,757,0),(390,844,1100))):
        g=b.new_context(viewport={'width':w,'height':h},color_scheme='dark' if i else 'light').new_page(); g.goto('http://localhost:8123/'); g.wait_for_timeout(3000)
        im=Image.open(io.BytesIO(g.screenshot())); o.paste(im.resize((int(w*.84),int(h*.84))),(x,0))
    b.close(); b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=A); g=b.new_page(viewport={'width':1280,'height':757}); n=[0]
    g.on('load',lambda *_:n.__setitem__(0,n[0]+1)); g.on('pageerror',lambda e:print('ERR',e))
    g.goto('http://localhost:8123/'); g.wait_for_timeout(5000)
    L="(()=>{const c=document.querySelector('[data-robot] canvas');(c.getContext('webgl2')).getExtension('WEBGL_lose_context').loseContext()})()"
    S="[document.documentElement.classList.contains('sin-robot'),!!document.querySelector('[data-robot] canvas')]"
    g.evaluate(L); g.wait_for_timeout(6000); print('primera perdida: cargas',n[0],g.evaluate(S))
    g.evaluate(L); g.wait_for_timeout(2500); print('segunda: cargas',n[0],g.evaluate(S)); o.paste(Image.open(io.BytesIO(g.screenshot())).resize((400,236)),(1420,660))
    g=b.new_page(viewport={'width':1280,'height':757}); f=[0]
    def r(x):
        f[0]+=1
        x.abort() if f[0]<3 else x.continue_()
    g.route('**/androide.bin*',r); g.goto('http://localhost:8123/'); g.wait_for_timeout(7000); print('red falla 2 veces',f[0],g.evaluate(S))
    g.click('text=Laboratorio >> nth=0'); g.wait_for_timeout(5000); g.go_back(); g.wait_for_timeout(6000); print('atras',g.url,g.evaluate(S)); b.close()
    o.save(str(SALIDA) + '/fallas.png')
