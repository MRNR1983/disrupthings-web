import shutil,base64,json,re,sys,subprocess
from pathlib import Path
O=Path(__file__).resolve().parents[2]; D=Path(sys.argv[1]); assert not D.exists()
fs=[f for f in subprocess.check_output(['git','ls-files'],cwd=O,text=True).split('\n') if f and not f.startswith(('content/','tools/','docs/','.'))]
for f in fs:
    if Path(f).suffix in ('.md','.py','.bin','.xml','.txt') or '/' not in f and Path(f).suffix not in ('.html','.svg','.png','.ico'): print('fuera',f); continue
    (D/f).parent.mkdir(parents=True,exist_ok=True); shutil.copy(O/f,D/f)
(D/'assets/androide.json').write_text(json.dumps(base64.b64encode((O/'assets/androide.bin').read_bytes()).decode()))
PUERTAS={'consultoria':'consultoria.html','lab':'laboratorio.html','turnos':'turnos-46-horas.html','en':'en/index.html','en-consulting':'en/consulting.html','en-lab':'en/lab.html','pt':'pt/index.html','pt-consultoria':'pt/consultoria.html','pt-lab':'pt/laboratorio.html','ru':'ru/index.html','ru-konsalting':'ru/konsalting.html','ru-lab':'ru/laboratoriya.html'}
for f in D.rglob('*.html'):
    s=f.read_text().replace('androide.bin','androide.json')
    s=re.sub(r'(href=")((?:\.\./|\./|en/|pt/|ru/)+)(#[^"]*)?"',lambda m:f'{m[1]}{m[2]}index.html{m[3] or ""}"',s)
    if f==D/'index.html': s=s.replace('</title>','</title>\n<meta name="claude:search" content="Vista previa del sitio de Disrupthings, laboratorio de IA. Portada con Disruptor, el androide de metal líquido; páginas de Consultoría y Laboratorio, método en 3 semanas, proyectos y contacto, en español, inglés, portugués y ruso.">',1)
    if f==D/'index.html': s=s.replace('<head>','<head>\n<script>(function(){var p='+json.dumps(PUERTAS)+';function v(){var u=p[location.hash.slice(1)];if(u)location.replace(u);}v();addEventListener("hashchange",v);})();</script>',1)
    f.write_text(s)
bad=[(str(f),u) for f in D.rglob('*.html') for u in re.findall(r'(?:href|src|data-robot)="([^"#?:]+)[?#"]',f.read_text()) if not (f.parent/u).exists()]
print('rotos',bad)
