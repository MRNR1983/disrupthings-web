import json
import re
from html import escape
from posixpath import dirname, relpath
from urllib.parse import quote
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = json.loads((ROOT / "content" / "proyectos.json").read_text(encoding="utf-8"))
SITE = "https://disrupthings.com/"
CSS_V = "2026123004"
TURNOS = json.loads((ROOT / "content" / "turnos.json").read_text(encoding="utf-8"))
VOZ = json.loads((ROOT / "content" / "disruptor.json").read_text(encoding="utf-8"))
AUTO = json.loads((ROOT / "content" / "automatizaciones.json").read_text(encoding="utf-8"))
PORTADA = json.loads((ROOT / "content" / "portada.json").read_text(encoding="utf-8"))
LENGUAS = ("es", "en", "pt", "ru")
SIGLAS = {"es": "ES", "en": "EN", "pt": "PT", "ru": "RU"}
RAICES = {"es": "", "en": "en/", "pt": "pt/", "ru": "ru/"}
OG_LAB = {"es": "og-lab.jpg", "en": "og-lab-en.jpg", "pt": "og-lab-pt.jpg", "ru": "og-lab-ru.jpg"}
OG = {"es": "og.png", "en": "og-en.png", "pt": "og-pt.png", "ru": "og-ru.png"}
LLEGADA = 'try{var p=sessionStorage.getItem("iris");if(p){sessionStorage.removeItem("iris");p=p.split(",");var r=document.documentElement;r.style.setProperty("--ix",p[0]+"px");r.style.setProperty("--iy",p[1]+"px");r.classList.add("llega");r.dataset.paso="1"}}catch(e){}'
VISIBLES = [p for p in DATA["proyectos"] if p["sitio"] != "guardada"]


def booking(slug, topic=None):
    url = DATA["booking_base"] + slug
    return url + "?a1=" + quote(topic) if topic else url


def dice(texto):
    return f' data-dice="{escape(texto, quote=True)}"'


def ruta(desde, a):
    base = dirname(desde) or "."
    if a == "" or a.endswith("/"):
        r = relpath(a or ".", base)
        return "./" if r == "." else r + "/"
    return relpath(a, base)


def robot_div(lang, desde, alts=None):
    ofrece = {"ofrece": {l: [PORTADA["ofrece"][l], ruta(desde, alts[l])] for l in LENGUAS if l != lang}} if alts else {}
    voz = escape(json.dumps({k: x for k, x in VOZ[lang].items() if k not in ("indice", "turnos", "etapas", "calma")} | {"agendar": PORTADA[lang]["boton"][0], "salidas": {k: ruta(desde, PORTADA[lang]["paginas"][k]["pagina"]) for k in ("cons", "lab")}} | ofrece, ensure_ascii=False), quote=True)
    return f'<div class="robot" data-robot="{ruta(desde, "assets/androide.bin")}?v={CSS_V}" data-voz="{voz}" aria-hidden="true"></div>'


def ver_trailer(lang, desde):
    x = PORTADA[lang]["trailer"]
    video, foto = (ruta(desde, f"assets/trailer/{lang}.{e}") for e in ("mp4", "webp"))
    return f'''<a class="btn ghost ver-trailer" data-emo="guino" href="{video}?v={CSS_V}" data-foto="{foto}?v={CSS_V}" data-cerrar="{escape(x['cerrar'], quote=True)}"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M7 4v16l13-8z"/></svg>{escape(x['boton'])}</a>'''


def destino(lang, desde, token, aqui=()):
    ini = PORTADA[lang]["inicio"]
    if token in ("@cons", "@lab"):
        clave = token[1:]
        return "#" + clave if clave in aqui else ruta(desde, PORTADA[lang]["paginas"][clave]["pagina"])
    if token == "@turnos":
        return ruta(desde, TURNOS["pagina"])
    if token in ("@como", "@contacto"):
        return "#" + ini["anclas"][token[1:]]
    return token


LETRA = {"es": "bricolage-grotesque-latin-opsz-normal.woff2", "ru": "onest-cyrillic-wght-normal.woff2"}
ESTACION = 'var q=new Date,m=q.getMonth()*100+q.getDate()+100,t=(/[?&]temporada=(\\w+)/.exec(location.search)||[])[1]||(m>=1201||m<=106?"navidad":m==201?"cumple":m>=320&&m<=620?"primavera":"normal");document.documentElement.dataset.estacion=t;var l=document.createElement("link");l.rel="preload";l.as="image";l.fetchPriority="high";l.href="%s-"+t+".webp";document.head.append(l)'


def foto(lang):
    a, b = VOZ[lang]["calma"]
    return f'<div class="foto" aria-hidden="true"><p class="voz"><b>{escape(VOZ[lang]["nombre"])}</b><span class="tarda">{escape(a)}</span><span class="falla">{escape(b)}</span></p></div>'


def cabeza(lang, desde, titulo, desc, alts, og_titulo=None, og_desc=None, og=None, robots="", clase="", pose=""):
    foto = f"<script>{ESTACION % ruta(desde, 'assets/pose/' + pose)}</script>\n" if pose else ""
    a = lambda f: ruta(desde, "assets/" + f)
    otras = "".join(f'\n<link rel="alternate" hreflang="{DATA["ui"][l]["lang"]}" href="{SITE}{u}">' for l, u in alts.items())
    if alts:
        otras += f'\n<link rel="alternate" hreflang="x-default" href="{SITE}{alts["es"]}">'
    url = SITE + desde.replace("index.html", "")
    return f"""<!doctype html>
<html lang="{DATA['ui'][lang]['lang']}"{clase}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{escape(titulo)}</title>
<meta name="description" content="{escape(desc)}">
<link rel="canonical" href="{url}">{robots}{otras}
<meta property="og:type" content="website">
<meta property="og:site_name" content="Disrupthings">
<meta property="og:locale" content="{PORTADA[lang]['inicio']['locale']}">
<meta property="og:title" content="{escape(og_titulo or titulo)}">
<meta property="og:description" content="{escape(og_desc or desc)}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{SITE}assets/{og or OG[lang]}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:site" content="@disrupthings">
<meta name="theme-color" content="#F8F8F8" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#121214" media="(prefers-color-scheme: dark)">
<link rel="icon" href="{a('favicon.svg')}" type="image/svg+xml">
<link rel="apple-touch-icon" href="{a('apple-touch-icon.png')}">
{foto}<link rel="preload" href="{a('letras/' + LETRA.get(lang, LETRA['es']))}" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="{a('site.css')}?v={CSS_V}">
<script>{LLEGADA}</script>
</head>"""


def barra(lang, desde, alts, aqui=""):
    ini = PORTADA[lang]["inicio"]
    casa = "" if aqui is not None else ruta(desde, RAICES[lang])
    enlaces = "\n      ".join(
        f'<a{" class=" + chr(34) + "solo-ancho" + chr(34) if u in ("@como", "@contacto") else ""} href="{casa if u in ("@como", "@contacto") else ""}{destino(lang, desde, u, (aqui,))}">{escape(h)}</a>'
        for u, h, _ in PORTADA[lang]["lineas"] if u != "@turnos"
    )
    opciones = "".join(
        f'<a href="{ruta(desde, alts.get(l, RAICES[l]))}" hreflang="{DATA["ui"][l]["lang"]}" lang="{DATA["ui"][l]["lang"]}"{" aria-current=" + chr(34) + "true" + chr(34) if l == lang else ""}>{escape(DATA["ui"][l]["other_lang"])}</a>'
        for l in LENGUAS
    )
    return f"""<header class="top">
    <a class="mark" href="{ruta(desde, RAICES[lang])}">Disrupthings<span>.</span></a>
    <nav aria-label="{escape(ini['nav'])}">
      {enlaces}
      <details class="idiomas"><summary aria-label="{escape(ini['idioma'])}: {escape(DATA['ui'][lang]['other_lang'])}">{SIGLAS[lang]}</summary><div>{opciones}</div></details>
    </nav>
  </header>"""


def pie(lang, desde):
    ui = DATA["ui"][lang]
    es = "" if lang == "es" else ' hreflang="es-MX"'
    return f"""<footer>
    <span>{escape(ui['rights'])}</span>
    <nav aria-label="Legal"><a href="{ruta(desde, 'terminos.html')}"{es}>{escape(ui['terms'])}</a><a href="{ruta(desde, 'privacidad.html')}"{es}>{escape(ui['privacy'])}</a><a href="{ruta(desde, 'canales-oficiales.html')}"{es}>{escape(ui['channels'])}</a></nav>
  </footer>"""


AUTOMATA = """ defer onerror="document.documentElement.classList.add('sin-robot')\""""


def guiones(desde, *nombres):
    return "\n".join(f'<script src="{ruta(desde, "assets/" + n)}?v={CSS_V}"{AUTOMATA if n == "automata.js" else ""}></script>' for n in nombres)


def page_path(lang, p):
    return DATA["ui"][lang]["dir"] + "/" + p["slug"][lang] + ".html"


def status_label(p, lang):
    cls = "label live" if p["live"] else "label"
    return f'<span class="{cls}">{escape(p[lang]["status"])}</span>'


def project_page(p, lang):
    ui = DATA["ui"][lang]
    t = p[lang]
    desde = page_path(lang, p)
    alts = {l: page_path(l, p) for l in LENGUAS}
    how = "\n".join(
        f'        <div><span class="label">0{i + 1}</span><h3>{escape(h)}</h3><p>{escape(d)}</p></div>'
        for i, (h, d) in enumerate(t["how"])
    )
    does = "\n".join(f"        <li>{escape(x)}</li>" for x in t["does"])
    extra = f'\n      <p class="fine">{escape(t["extra"])}</p>' if t.get("extra") else ""
    abrir = p.get("abrir", {}).get(lang)
    entrada = f'<a class="btn" href="{escape(abrir)}" target="_blank" rel="noopener">{escape(ui["open"])}</a>' if abrir else ""
    if p["demo"]:
        cta = (
            f'    <section class="cta" data-foco>\n'
            f'      <p>{escape(ui["demo_sub"])}</p>\n'
            f'      {'<div class="actions" style="margin-top:0">' + entrada if abrir else ""}<a class="btn{" ghost" if abrir else ""}" href="{escape(booking(DATA["diagnostico"], t["title"]))}" target="_blank" rel="noopener">{escape(ui["demo"])}</a>{"</div>" if abrir else ""}\n'
            f'    </section>'
        )
    else:
        cta = f'    <section class="cta">\n      <p>{escape(t["soon"])}</p>\n    </section>'
    otros = [q for q in VISIBLES if q["id"] != p["id"] and q["sitio"] == "publicada"]
    links = "\n".join(f'        <a href="{ruta(desde, page_path(lang, q))}">{escape(q[lang]["title"])}</a>' for q in otros)
    others = f"""
    <nav class="others" aria-label="{escape(ui['others'])}">
      <span class="label">{escape(ui['others'])}</span>
      <div>
{links}
      </div>
    </nav>""" if otros else ""
    robots = '\n<meta name="robots" content="noindex">' if p["sitio"] == "oculta" else ""
    return f"""{cabeza(lang, desde, t['title'] + ' | Disrupthings', t['lead'], alts, robots=robots)}
<body>
{robot_div(lang, desde)}
<div class="wrap">
  {barra(lang, desde, alts, None)}
  <main class="proj">
    <section class="proj-hero">
      {status_label(p, lang)}
      <h1>{escape(t['title'])}</h1>
      <p class="lead">{escape(t['lead'])}</p>
    </section>
    <section>
      <h2>{escape(ui['problem'])}</h2>
      <p class="body">{escape(t['problem'])}</p>
    </section>
    <section>
      <h2>{escape(ui['how'])}</h2>
      <div class="cols c3">
{how}
      </div>
    </section>
    <section>
      <h2>{escape(ui['does'])}</h2>
      <ul class="does">
{does}
      </ul>
    </section>
    <section>
      <h2>{escape(ui['care'])}</h2>
      <p class="promise">{escape(t['care'])}</p>{extra}
    </section>
{cta}{others}
  </main>
  {pie(lang, desde)}
</div>
{guiones(desde, 'site.js', 'puntos.js', 'automata.js')}
</body>
</html>
"""


def cols(items, numbered=False):
    return "\n".join(
        "        <div>" + (f'<span class="label">0{i + 1}</span>' if numbered else "") + f"<h3>{escape(h)}</h3><p>{escape(x)}</p></div>"
        for i, (h, x) in enumerate(items)
    )


def horario(lang):
    h, c = TURNOS["horario"][lang], TURNOS["calculo"]
    largo, corto = 8, 8 - (c["actual"] - c["maxima"])
    n = len(h["dias"])
    filas = [[0 if d == i else corto if d == (i + 1) % n else largo for d in range(n)] for i in range(n)]
    if any(sum(f) != c["maxima"] for f in filas):
        raise SystemExit("schedule does not add up")
    def celda(v):
        if v == 0:
            return f'<td class="off"><span class="sr-only">{escape(h["descanso"])}</span><span aria-hidden="true">·</span></td>'
        if v == corto:
            return f'<td class="corto">{v}<span class="sr-only"> {escape(h["corto"])}</span></td>'
        return f"<td>{v}</td>"
    head = "".join(f'<th scope="col">{escape(d)}</th>' for d in h["dias"])
    rows = "\n".join(f'          <tr><th scope="row">{i + 1}</th>{"".join(celda(v) for v in f)}<td class="sum">{sum(f)}</td></tr>' for i, f in enumerate(filas))
    pie = "".join(f"<td>{sum(f[d] for f in filas)}</td>" for d in range(n))
    return f"""      <figure class="horario">
        <figcaption>{escape(h['titulo'])}<span class="label"><i class="corto" aria-hidden="true"></i>{escape(h['corto'])}</span></figcaption>
        <table>
          <thead><tr><th scope="col"><span class="sr-only">{escape(h['persona'])}</span></th>{head}<th scope="col">{escape(h['total'])}</th></tr></thead>
          <tbody>
{rows}
          </tbody>
          <tfoot><tr><th scope="row">{escape(h['dia'])}</th>{pie}<td class="sum">{sum(map(sum, filas))}</td></tr></tfoot>
        </table>
        <p class="fine">{escape(h['nota'])}</p>
      </figure>"""


def turnos_page():
    t, c, k = TURNOS, TURNOS["calculo"], TURNOS["calc"]
    desde = t["pagina"]
    book = escape(booking(DATA["diagnostico"], t["titulo"]))
    filas = "\n".join(f"          <tr><th scope=\"row\">{escape(a)}</th><td>{escape(b)}</td></tr>" for a, b in t["precios"])
    fuentes = " · ".join(f'<a href="{escape(u)}" target="_blank" rel="noopener">{escape(n)}</a>' for n, u in t["fuentes"])
    return f"""{cabeza('es', desde, t['titulo'] + ' | Disrupthings', t['descripcion'], {}, og_titulo=t['h1'], og='og-turnos.png')}
<body>
{robot_div("es", desde)}
<div class="wrap">
  {barra('es', desde, {}, None)}
  <main class="proj">
    <section class="proj-hero">
      <h1>{escape(t['h1'])}</h1>
      <p class="lead">{escape(t['lead'])}</p>
      <div class="actions"><a class="btn" href="{book}" target="_blank" rel="noopener">{escape(t['cta'])}</a></div>
    </section>
    <section>
      <h2>{escape(k['titulo'])}</h2>
      <form class="calc" id="calc" data-foco data-actual="{c['actual']}" data-maxima="{c['maxima']}" data-factor="{c['factor']}" data-vacio="{escape(k['vacio'])}" data-precios="{escape(json.dumps(c['precios']))}" data-meses="{c['meses_maximos']}" data-retorno="{escape(json.dumps(k['retorno'], ensure_ascii=False))}">
        <div class="calc-in">
          <label>{escape(k['personas'])}<input id="personas" type="number" min="1" max="100000" step="1" value="{c['personas']}" inputmode="numeric"></label>
          <label>{escape(k['sueldo'])}<input id="sueldo" type="number" min="1" max="1000000" step="1" value="{c['sueldo']}" inputmode="numeric"></label>
        </div>
        <output for="personas sueldo"><span class="label">{escape(k['resultado'])}</span><strong id="costo"></strong><span class="retorno" id="retorno"></span></output>
      </form>
      <p class="fine">{escape(k['nota'])}</p>
    </section>
    <section>
      <h2>Qué recibes</h2>
{horario('es')}
      <div class="cols c2">
{cols(t['recibes'])}
      </div>
      <p class="fine">{escape(t['prueba'])}</p>
    </section>
    <section>
      <h2>Cuánto cuesta</h2>
      <table class="precios"><tbody>
{filas}
      </tbody></table>
      <p class="fine">{escape(t['precios_nota'])}</p>
    </section>
    <section>
      <h2>Lo que conviene saber</h2>
      <div class="cols c3">
{cols(t['conviene'])}
      </div>
      <p class="fine">Fuentes oficiales: {fuentes}.</p>
    </section>
    <section class="cta" data-foco>
      <p>30 minutos por videollamada. Trae cuántas personas tienes y a qué hora se te junta el trabajo.</p>
      <a class="btn" href="{book}" target="_blank" rel="noopener">{escape(t['cta'])}</a>
    </section>
  </main>
  {pie('es', desde)}
</div>
{guiones(desde, 'turnos.js', 'site.js', 'puntos.js', 'automata.js')}
</body>
</html>
"""


def lab_panel(lang, desde, muestra=False):
    ui = DATA["ui"][lang]
    primero = None if lang == "es" else next(p for p in VISIBLES if p["id"] == "escuelas")
    elegidos = [p for p in VISIBLES if p is not primero and (p["live"] if not muestra else p["id"] in PORTADA["muestra" if lang == "es" else "muestra_fuera"])]
    viene = ""
    if not muestra:
        filas = "\n".join(f'            <li><a href="{ruta(desde, page_path(lang, p))}"{dice(VOZ[lang]["etapas"][p[lang]["status"]])}>{escape(p[lang]["title"])}</a><span class="label">{escape(p[lang]["status"])}</span></li>' for p in VISIBLES if not p["live"])
        viene = f'\n        <div class="viene{" ancha" if len(elegidos) % 2 == 0 else ""}">\n          <h2>{escape(PORTADA[lang]["inicio"]["viene"])}</h2>\n          <ul>\n{filas}\n          </ul>\n        </div>'
    cards = "\n".join(
        f"""        <div class="pieza" data-emo="{p['emocion']}"{dice(VOZ[lang]['etapas'][p[lang]['status']])}>
          {status_label(p, lang)}
          <h2>{escape(p[lang]['title'])}</h2>
          <p>{escape(p[lang]['lead'])}</p>
          <a href="{ruta(desde, page_path(lang, p))}">{escape(ui['more'])}</a>
        </div>"""
        for p in elegidos
    )
    d = DATA["destacado"][lang]
    extra = "" if lang == "es" else ' hreflang="es-MX"'
    todo = ruta(desde, PORTADA[lang]["paginas"]["lab"]["pagina"])
    marca = f' data-menu="{todo}"' if muestra else ' id="lab"'
    sub = "" if muestra else f'<div class="head"><p class="sub">{escape(PORTADA[lang]["paginas"]["lab"]["sub"])}</p></div>'
    if not muestra:
        sub += f'''
      <div class="actions tras">{ver_trailer(lang, desde)}</div>'''
    ver = f'\n      <div class="actions"><a class="btn ghost" href="{todo}">{escape(PORTADA[lang]["inicio"]["ver_lab"])}</a></div>' if muestra else ""
    turnos = f'''      <a class="destacado" data-emo="atento"{dice(VOZ[lang]['turnos'])} href="{ruta(desde, TURNOS['pagina'])}"{extra} data-foco>
        <span><span class="label live">{escape(d['status'])}</span><strong class="nombre">{escape(d['title'])}</strong></span>
        <span><span class="texto">{escape(d['lead'])}</span><span class="ir">{escape(d['go'])}</span></span>
      </a>'''
    arriba, abajo = turnos, ""
    if primero:
        x = primero[lang]
        arriba = f'''      <a class="destacado" data-emo="{primero['emocion']}"{dice(VOZ[lang]['etapas'][x['status']])} href="{ruta(desde, page_path(lang, primero))}" data-foco>
        <span><span class="label live">{escape(x['status'])}</span><strong class="nombre">{escape(x['title'])}</strong></span>
        <span><span class="texto">{escape(x['lead'])}</span><span class="ir">{escape(ui['more'])}</span></span>
      </a>'''
        abajo = "" if muestra else "\n" + turnos.replace(" data-foco", "").replace('class="destacado"', 'class="destacado final"')
    return f"""    <section data-name="{escape(ui['section'])}" class="panel block pagina izquierda{" muestra" if muestra else ""}" data-pose="laboratorio"{marca}><div class="pin">
      {titular(lang, 'muestra' if muestra else 'laboratorio', 'h2' if muestra else 'h1')}
      <div class="hueco" aria-hidden="true"></div>
      {sub}
{arriba}
      <div class="cols c3">
{cards}{viene}
      </div>{abajo}{ver}
    </div></section>"""


def respuesta(lang, frase):
    partes = frase.split("|", 1)[-1].replace("]]", "[[").split("[[")
    enlace = escape(PORTADA[lang]["boton"][0], quote=True)
    return "".join(f'<a href="{enlace}" target="_blank" rel="noopener">{escape(x)}</a>' if i % 2 else escape(x) for i, x in enumerate(partes))


def preguntas(lang, lista, grupo):
    return "\n".join(
        f'            <details name="{grupo}"><summary data-emo="{r.split("|", 1)[0]}" data-dice="{escape(r, quote=True)}">{escape(q)}</summary><p class="dijo"><b>{escape(VOZ[lang]["nombre"])}</b><span>{respuesta(lang, r)}</span></p></details>'
        for q, r in lista
    )


def dos_panel(lang, desde):
    t = PORTADA[lang]["dos"]
    lados = [
        f"""        <div class="lado" data-emo="{x['emo']}">
          <h3>{escape(x['titulo'])}</h3>
          <p>{escape(x['que'])}</p>
          <p class="dato"><span class="label">{escape(x['dato'][0])}</span> {escape(x['dato'][1])}</p>
          <div class="faq">
            <p class="label">{escape(t['pregunta'])}</p>
{preguntas(lang, x['preguntas'], 'faq')}
          </div>
          <a href="{destino(lang, desde, x['ir'][0])}">{escape(x['ir'][1])}</a>
        </div>"""
        for i, x in enumerate(t["lados"])
    ]
    return f"""    <section data-name="{escape(t['nombre'])}" class="panel block pagina" data-pose="dos" id="{t['id']}"><div class="pin">
      {titular(lang, 'dos')}
      <div class="dos">
{lados[0]}
        <div class="hueco" aria-hidden="true"></div>
{lados[1]}
      </div>
    </div></section>"""


def ahorro_calc(k):
    d = k["datos"]
    campo = lambda n, tope: f'<label>{escape(k[n])}<input name="{n}" type="number" min="1" max="{tope}" step="1" value="{d[n]}" inputmode="numeric"></label>'
    textos = {n: k[n] for n in ("vacio", "revisa", "pasa", "si", "no", "robot_si", "robot_no")}
    return f"""      <h2 class="aparte" id="retorno">{escape(k['titulo'])}</h2>
      <form class="calc" id="ahorro" data-foco data-datos="{escape(json.dumps(d))}" data-textos="{escape(json.dumps(textos, ensure_ascii=False))}">
        <div class="calc-in">
          {campo("personas", 100000)}
          {campo("horas", d["semana"])}
          {campo("sueldo", 10000000)}
        </div>
        <output><span class="label">{escape(k['resultado'])}</span><strong></strong><span class="retorno"></span></output>
      </form>
      <p class="fine">{escape(k['nota'])}</p>"""


def auto_panel(lang, desde):
    t = AUTO[lang]
    c = t["cpo"]
    pregunta, muestra = c["muestra"]
    fuerte, texto = t["promesa"]
    lista = "\n".join(f'        <div data-emo="{AUTO["emociones"][i]}"><span class="label">0{i + 1}</span><h2>{escape(h)}</h2><p>{escape(d)}</p></div>' for i, (h, d) in enumerate(t["items"]))
    return f"""    <section data-name="{escape(PORTADA[lang]['titulares']['automatizaciones'][0])}" class="panel block pagina derecha larga" data-pose="automatizaciones" id="cons"><div class="pin">
      {titular(lang, 'automatizaciones', 'h1')}
      <div class="cuerpo">
      <div class="hueco" aria-hidden="true"></div>
      <div class="head"><p class="sub">{escape(PORTADA[lang]['paginas']['cons']['sub'])}</p></div>
      <div class="cols c3" data-foco>
{lista}
      </div>
      <p class="promise"><strong>{escape(fuerte)}</strong> {escape(texto)}</p>
{ahorro_calc(t['ahorro'])}
      <h2 class="aparte">{escape(c['titulo'])}</h2>
      <p class="sub">{escape(c['sub'])}</p>
      <div class="cols modos">
{cols(c['modos'])}
      </div>
      <h3 class="casos">{escape(c['casos'])}</h3>
      <ul class="industrias">{"".join(f"<li>{escape(x)}</li>" for x in c['lista'])}</ul>
      <p class="muestra">{escape(pregunta)} <a href="{destino(lang, desde, '@lab')}">{escape(muestra)}</a></p>
      <h2 class="aparte">{escape(t['quien'])}</h2>
      <p class="sub">{escape(t['quien_sub'])}</p>
      <ul class="industrias">{"".join(f"<li>{escape(x)}</li>" for x in t['industrias'])}</ul>
      </div>
    </div></section>"""


def como_panel(lang):
    ini = PORTADA[lang]["inicio"]
    pasos = "\n".join(
        f'        <li data-paso="{escape(voz, quote=True)}"><span class="label">{escape(cuando)}</span><div><h3><button type="button">{escape(h)}</button></h3><p>{escape(d)}</p><p class="dijo"><b>{escape(VOZ[lang]["nombre"])}</b>{escape(voz.split("|", 1)[-1])}</p></div></li>'
        for cuando, h, d, voz in ini["como"]
    )
    return f"""    <section data-name="{escape(ini['como_nombre'])}" class="panel block pagina izquierda" data-pose="como" id="{ini['anclas']['como']}"><div class="pin">
      {titular(lang, 'como')}
      <div class="cuerpo">
      <div class="hueco" aria-hidden="true"></div>
      <div class="head"><p class="sub">{escape(ini['como_sub'])}</p></div>
      <ol class="pasos">
{pasos}
      </ol>
      </div>
    </div></section>"""


def contacto_panel(lang, desde, tema=None):
    t = PORTADA[lang]
    ini = t["inicio"]
    copiar, copiado, manual = ini["copiar"]
    fuerte, resto = ini["atiende"]
    return f"""    <section data-name="{escape(ini['contacto'])}" class="panel block contact pagina izquierda" data-pose="contacto" id="{ini['anclas']['contacto']}"><div class="pin">
      {titular(lang, 'contacto')}
      <div class="hueco" aria-hidden="true"></div>
      <p class="atiende"><strong>{escape(fuerte)}</strong> {escape(resto)}</p>
      <div class="contact-row" data-foco>
        <code id="mail">hola@disrupthings.com</code>
        <button class="copy" data-emo="guino" id="copy" type="button" data-idle="{escape(copiar)}" data-copied="{escape(copiado)}" data-manual="{escape(manual)}"><span id="copy-label">{escape(copiar)}</span></button>
        <a class="btn" data-emo="feliz" id="book" href="{escape(booking(DATA['diagnostico'], tema))}" target="_blank" rel="noopener">{escape(t['boton'][1])}</a>
      </div>
      <p class="feliz" hidden>{escape(ini['feliz'])}</p>
      {pie(lang, desde)}
    </div></section>"""


def titular(lang, clave, nivel="h2"):
    atras, frente = PORTADA[lang]["titulares"][clave]
    if isinstance(frente, list):
        mitades = lambda xs: " ".join(f"<span>{escape(x)}</span>" for x in xs)
        return f'<{nivel} class="titular partido"><span class="atras" data-ajuste>{mitades(atras.split(" ", 1))}</span> <span class="frente">{mitades(frente)}</span></{nivel}>'
    return f'<{nivel} class="titular"><span class="atras" data-ajuste>{escape(atras)}</span> <span class="frente">{escape(frente)}</span></{nivel}>'


def hero_panel(lang, desde):
    t = PORTADA[lang]
    palabras = lambda xs: " ".join(f"<span>{escape(x)}</span>" for x in xs)
    es = lambda u: "" if lang == "es" or u != "@turnos" else ' hreflang="es-MX"'
    lineas = "\n".join(
        f'          <li><a data-emo="{PORTADA["emociones"][i - 1]}"{dice(VOZ[lang]["indice"][i - 1])} href="{destino(lang, desde, u)}"{es(u)}><span class="num">{n:02d}</span><strong>{escape(h)}</strong><span class="nota">{escape(x)}</span></a></li>'
        for n, (i, (u, h, x)) in enumerate(((i, r) for i, r in enumerate(t["lineas"], 1) if lang == "es" or r[0] != "@turnos"), 1)
    )
    return f"""    <section data-name="{escape(t['inicio']['portada'])}" class="panel hero revista" data-pose="portada"><div class="pin">
      <h1 aria-label="{escape(t['leer'])}"><span class="linea atras" data-ajuste aria-hidden="true">{palabras(t['titulo'])}</span> <span class="linea frente" aria-hidden="true">{palabras(t['titulo2'])}</span></h1>
      <div class="hueco" aria-hidden="true"></div>
      <div class="izq">
        <p class="frase">{escape(t['frase'])}</p>
        <p class="texto">{escape(t['texto'])}</p>
        <div class="actions" data-foco><a class="btn" data-emo="feliz" href="{t['boton'][0]}" target="_blank" rel="noopener">{escape(t['boton'][1])}</a><a class="btn ghost" href="{destino(lang, desde, t['boton2'][0])}">{escape(t['boton2'][1])}</a>{ver_trailer(lang, desde)}</div>
      </div>
      <nav class="indice" aria-label="{escape(t['indice'])}">
        <p class="label">{escape(t['indice'])}</p>
        <ol>
{lineas}
        </ol>
      </nav>
    </div></section>"""


def guia(lang, desde, aqui):
    t = PORTADA[lang]
    return '<nav class="guia" aria-label="' + escape(t["indice"]) + '">' + "".join(
        f'<a href="{destino(lang, desde, u, (aqui,))}"><b>{escape(h)}</b></a>' for u, h, _ in t["lineas"] if u != "@turnos"
    ) + "</nav>"


def pagina_viva(lang, aqui):
    t = PORTADA[lang]
    ini = t["inicio"]
    camino = lambda l: PORTADA[l]["paginas"][aqui]["pagina"] if aqui else RAICES[l]
    desde = camino(lang) if aqui else RAICES[lang] + "index.html"
    alts = {l: camino(l) for l in LENGUAS}
    if aqui:
        p = t["paginas"][aqui]
        frente = t["titulares"]["automatizaciones" if aqui == "cons" else "laboratorio"][1]
        head = cabeza(lang, desde, p["titulo"] + " | Disrupthings", p["sub"], alts, og_titulo=frente[0].upper() + frente[1:], clase=' class="home"', og=OG_LAB[lang] if aqui == "lab" else None, pose="automatizaciones" if aqui == "cons" else "portada")
        cuerpo = [auto_panel(lang, desde) if aqui == "cons" else lab_panel(lang, desde)]
        tema = p["titulo"]
    else:
        head = cabeza(lang, desde, ini["meta"], ini["descripcion"], alts, og_desc=ini["og"], clase=' class="home"', pose="portada")
        cuerpo = [hero_panel(lang, desde), dos_panel(lang, desde)]
        tema = None
    cuerpo += [como_panel(lang)] + ([] if aqui else [lab_panel(lang, desde, True)]) + [contacto_panel(lang, desde, tema)]
    lados = {"": ("como", "contacto"), "cons": ("contacto",), "lab": ("como",)}[aqui or ""]
    for i, c in enumerate(cuerpo):
        if any(f'data-pose="{x}"' in c for x in lados):
            cuerpo[i] = c.replace("pagina izquierda", "pagina derecha", 1)
    cuerpo[0] = cuerpo[0].replace('<div class="hueco" aria-hidden="true"></div>', f'<div class="hueco" aria-hidden="true">{foto(lang)}</div>', 1)
    paneles = "\n\n".join(cuerpo)
    return desde, f"""{head}
<body class="home">
{robot_div(lang, desde, alts)}
<div class="antes" aria-hidden="true">{foto(lang)}</div>
<div class="app">
  {barra(lang, desde, alts, aqui)}
  <main class="track" id="track" aria-label="{escape(ini['contenido'])}">
{paneles}
  </main>
  {guia(lang, desde, aqui)}
</div>
{guiones(desde, *(['ahorro.js'] if aqui == 'cons' else []), 'site.js', 'portada.js', 'puntos.js', 'automata.js')}
</body>
</html>
"""


def sitemap():
    lines = ['<?xml version="1.0" encoding="UTF-8"?>',
             '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">']
    day = TURNOS["revisado"]
    grupos = [RAICES] + [{l: PORTADA[l]["paginas"][k]["pagina"] for l in LENGUAS} for k in ("cons", "lab")]
    grupos += [{l: page_path(l, p) for l in LENGUAS} for p in VISIBLES if p["sitio"] == "publicada"]
    for g in grupos:
        for loc in g.values():
            lines.append(f"  <url><loc>{SITE}{loc}</loc><lastmod>{day}</lastmod>")
            lines += [f'    <xhtml:link rel="alternate" hreflang="{DATA["ui"][l]["lang"]}" href="{SITE}{u}"/>' for l, u in g.items()]
            lines[-1] += "</url>"
    lines.append(f"  <url><loc>{SITE}{TURNOS['pagina']}</loc><lastmod>{day}</lastmod></url>")
    for legal in ("privacidad.html", "terminos.html", "canales-oficiales.html"):
        lines.append(f"  <url><loc>{SITE}{legal}</loc><lastmod>2026-10-23</lastmod></url>")
    lines.append("</urlset>")
    (ROOT / "sitemap.xml").write_text("\n".join(lines) + "\n", encoding="utf-8")


def puntos(html):
    html = html.replace('<span class="pt">.</span>', ".")
    cabecera, cuerpo = html.split("</head>", 1)
    salida, mudo = [], ""
    for t in re.split(r"(<[^>]+>)", cuerpo):
        if t.startswith("<"):
            m = re.match(r"<(/?)(script|style|textarea|option)\b", t)
            if m:
                mudo = "" if m[1] else m[2]
        elif not mudo:
            t = re.sub(r"\.(?=\s|$)", '<span class="pt">.</span>', t)
        salida.append(t)
    return cabecera + "</head>" + "".join(salida)


def main():
    for lang in LENGUAS:
        out = ROOT / DATA["ui"][lang]["dir"]
        out.mkdir(parents=True, exist_ok=True)
        for p in DATA["proyectos"]:
            page = ROOT / page_path(lang, p)
            if p["sitio"] == "guardada":
                page.unlink(missing_ok=True)
            else:
                page.write_text(puntos(project_page(p, lang)), encoding="utf-8")
    (ROOT / TURNOS["pagina"]).write_text(puntos(turnos_page()), encoding="utf-8")
    for lang in LENGUAS:
        for aqui in ("", "cons", "lab"):
            camino, html = pagina_viva(lang, aqui)
            (ROOT / camino).write_text(puntos(html), encoding="utf-8")
    sitemap()
    for f in ("privacidad.html", "terminos.html", "canales-oficiales.html", "404.html"):
        fp = ROOT / f
        fp.write_text(puntos(re.sub(r'site\.css\?v=\d+', f"site.css?v={CSS_V}", fp.read_text(encoding="utf-8"))), encoding="utf-8")
    print("ok")


if __name__ == "__main__":
    main()
