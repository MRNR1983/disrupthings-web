import film, time
from playwright.sync_api import sync_playwright
film.CSS += "html,body{background:transparent!important}canvas:not(.robot canvas){visibility:hidden!important}.cine{display:none}"
film.ESCENA = """()=>{const c=HTML_;const T=[0,2.0,4.4,99],E=[['neutro',2],['guino',2.3],['feliz',6]];let v=-1;const t0=__t();window.__escena=()=>{const t=(__t()-t0)/1000;let i=0;while(t>=T[i+1])i++;if(i!==v){v=i;__ds.sentir(E[i][0],E[i][1]*1000)}}}"""
with sync_playwright() as p:
    b, g = film.abre(p)
    t = time.time()
    for f in range(306):
        g.evaluate("__paso(33.3333)")
        g.screenshot(path=f"robot2/{f:03d}.png", omit_background=True)
        if f == 5: print("ritmo", time.time() - t, flush=True)
    print("fin", time.time() - t)
    b.close()
