(function () {
  var focos = Array.prototype.slice.call(document.querySelectorAll("[data-foco]"));
  var lienzo = document.createElement("canvas");
  var ctx = lienzo.getContext && lienzo.getContext("2d");
  if (!ctx || !focos.length) return;
  var PASO_FINO = 5;
  var PUNTOS_MAX = 34000;
  var PASO = PASO_FINO;
  var AIRE = 14;
  var CURVA = 4;
  var ALCANCE = 4;
  var MARGEN = 36;
  var IMAN = 40;
  var RADIO = 150;
  var FUERZA = 0.016;
  var FRENO = 0.83;
  var SEGUIR = 28;
  var CUADRO = 1000 / 60;
  var CELDA = 4;
  var UNO_DE = 10000;
  var TONOS = 10;
  var MALLA = 5;
  var LEJOS = 150;
  var LETRA = 50;
  var AUREO = Math.PI * (3 - Math.sqrt(5));
  var titulos = [];
  var quieto = window.matchMedia("(prefers-reduced-motion: reduce)");
  var oscuro = window.matchMedia("(prefers-color-scheme: dark)");
  var raiz = document.documentElement;
  var ancho, alto, largo, escala, filas, total, hx, hy, ini;
  var bx, by, ex, ey, vx, vy, mx, my, op, rosas;
  var mascara, mancho, malto;
  var tinta = "", rosa = "", base = 0.2, cubos = [], cuenta = new Int32Array(TONOS);
  var caja = null, activo = null, enfocado = null, raton = null;
  var onda = null, mano = null, pozo = null;
  var calma = false;
  var vivo = false, antes = 0, resto = 0, vista0 = 0, vista1 = -1;

  lienzo.className = "puntos";
  lienzo.setAttribute("aria-hidden", "true");
  document.body.insertBefore(lienzo, document.body.firstChild);
  raiz.classList.add("con-puntos");

  function colores() {
    var c = getComputedStyle(raiz);
    tinta = c.getPropertyValue("--trazo").trim();
    rosa = c.getPropertyValue("--dot").trim();
    base = Number(c.getPropertyValue("--sombra")) || 0.2;
  }
  function campo(b) {
    var holgura = Math.pow(2, 1 / CURVA);
    return {
      cx: (b.x0 + b.x1) / 2, cy: (b.y0 + b.y1) / 2,
      a: (b.x1 - b.x0) / 2 * holgura, b: (b.y1 - b.y0) / 2 * holgura
    };
  }
  function destino(k, x, y) {
    var dx = x - k.cx || 0.5;
    var dy = y - k.cy || 0.5;
    var r = Math.pow(Math.pow(Math.abs(dx) / k.a, CURVA) + Math.pow(Math.abs(dy) / k.b, CURVA), 1 / CURVA);
    if (r >= ALCANCE) return 0;
    var t = Math.max(0, (r - 1) / (ALCANCE - 1));
    return (Math.sqrt(r * r + 1) - r) * (1 - t * t * (3 - 2 * t)) / r;
  }
  function girasol() {
    var orilla = MARGEN * PASO;
    var periodo = alto * 2;
    var cx = ancho / 2;
    var paso = PASO / Math.sqrt(Math.PI);
    var ultimo = Math.ceil((Math.pow(cx + orilla, 2) + alto * alto) / (paso * paso));
    var xs = [], ys = [];
    for (var n = 0; n < ultimo; n++) {
      var r = paso * Math.sqrt(n + 0.5);
      var y = r * Math.sin(n * AUREO);
      if (y < -alto || y >= alto) continue;
      var x = cx + r * Math.cos(n * AUREO);
      if (x < -orilla || x > ancho + orilla) continue;
      xs.push(x);
      ys.push(y);
    }
    filas = Math.ceil(largo / PASO) + MARGEN * 2;
    ini = new Int32Array(filas + 1);
    var centros = [];
    for (var c = alto * 0.5; c - alto < largo + orilla; c += periodo) centros.push(c);
    function fila(y) { return Math.floor(y / PASO) + MARGEN; }
    function cada(hace) {
      centros.forEach(function (c0) {
        for (var i = 0; i < xs.length; i++) {
          var f = fila(ys[i] + c0);
          if (f >= 0 && f < filas) hace(f, xs[i], ys[i] + c0);
        }
      });
    }
    cada(function (f) { ini[f + 1]++; });
    for (var f = 0; f < filas; f++) ini[f + 1] += ini[f];
    total = ini[filas];
    hx = new Float32Array(total);
    hy = new Float32Array(total);
    var va = ini.slice();
    cada(function (f, x, y) { hx[va[f]] = x; hy[va[f]++] = y; });
  }
  function medidas(f) {
    var q = f.getBoundingClientRect();
    return {
      x0: Math.max(3, q.left - AIRE), x1: Math.min(ancho - 3, q.right + AIRE),
      y0: q.top + window.scrollY - AIRE, y1: q.bottom + window.scrollY + AIRE
    };
  }
  function tapado(x, y) {
    if (x < 0 || y < 0 || x >= ancho || y >= largo) return false;
    return mascara[Math.floor(y / CELDA) * mancho + Math.floor(x / CELDA)] === 1;
  }
  function distancias(dentro, n, m) {
    var d = new Float32Array(n * m);
    var g = 1.4142;
    var i, x, y;
    for (i = 0; i < d.length; i++) d[i] = dentro[i] ? 0 : 1e5;
    for (y = 1; y < m - 1; y++) for (x = 1; x < n - 1; x++) {
      i = y * n + x;
      d[i] = Math.min(d[i], d[i - 1] + 1, d[i - n] + 1, d[i - n - 1] + g, d[i - n + 1] + g);
    }
    for (y = m - 2; y > 0; y--) for (x = n - 2; x > 0; x--) {
      i = y * n + x;
      d[i] = Math.min(d[i], d[i + 1] + 1, d[i + n] + 1, d[i + n + 1] + g, d[i + n - 1] + g);
    }
    return d;
  }
  function suave(d, n, m, r) {
    var o = new Float32Array(n * m);
    function pasa(a, b, largo, salto, otros, brinco) {
      for (var j = 0; j < otros; j++) {
        var base = j * brinco;
        var suma = 0;
        for (var k = -r; k <= r; k++) suma += a[base + Math.max(0, Math.min(largo - 1, k)) * salto];
        for (var i = 0; i < largo; i++) {
          b[base + i * salto] = suma / (2 * r + 1);
          suma += a[base + Math.min(largo - 1, i + r + 1) * salto] - a[base + Math.max(0, i - r) * salto];
        }
      }
    }
    for (var v = 0; v < 2; v++) { pasa(d, o, n, 1, m, n); pasa(o, d, m, n, n, 1); }
    return d;
  }
  function campoTitulo(e) {
    var r = e.getBoundingClientRect();
    if (!r.width || e.closest(".suelta")) return null;
    var letras = [];
    var x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    var rango = document.createRange();
    var pasea = document.createTreeWalker(e, NodeFilter.SHOW_TEXT);
    while (pasea.nextNode()) {
      var nodo = pasea.currentNode;
      var estilo = getComputedStyle(nodo.parentElement);
      for (var j = 0; j < nodo.length; j++) {
        if (!nodo.data[j].trim()) continue;
        rango.setStart(nodo, j);
        rango.setEnd(nodo, j + 1);
        var q = rango.getBoundingClientRect();
        letras.push({ t: nodo.data[j], x: q.left, y: q.top, f: estilo.fontWeight + " " + estilo.fontSize + " " + estilo.fontFamily });
        x0 = Math.min(x0, q.left); x1 = Math.max(x1, q.right);
        y0 = Math.min(y0, q.top); y1 = Math.max(y1, q.bottom);
      }
    }
    if (!letras.length) return null;
    x0 -= LEJOS; y0 -= LEJOS;
    var n = Math.ceil((x1 + LEJOS - x0) / MALLA) + 2;
    var m = Math.ceil((y1 + LEJOS - y0) / MALLA) + 2;
    var c = document.createElement("canvas");
    c.width = n; c.height = m;
    var g = c.getContext("2d", { willReadFrequently: true });
    g.scale(1 / MALLA, 1 / MALLA);
    letras.forEach(function (l) {
      if (g.font !== l.f) g.font = l.f;
      g.fillText(l.t, l.x - x0, l.y - y0 + g.measureText(l.t).fontBoundingBoxAscent);
    });
    var pix = g.getImageData(0, 0, n, m).data;
    var tinta = new Uint8Array(n * m);
    var hueco = new Uint8Array(n * m);
    for (var i = 0; i < tinta.length; i++) { tinta[i] = pix[i * 4 + 3] > 110 ? 1 : 0; hueco[i] = 1 - tinta[i]; }
    var fuera = distancias(tinta, n, m);
    var dentro = distancias(hueco, n, m);
    for (i = 0; i < fuera.length; i++) fuera[i] = (fuera[i] - dentro[i]) * MALLA;
    return { e: e, n: n, m: m, d: fuera, l: suave(fuera.slice(), n, m, 5), ox: x0 - r.left, oy: y0 - r.top, x: 0, y: 0, ve: false };
  }
  function leerTitulos() {
    titulos = Array.prototype.map.call(document.querySelectorAll(".revista h1, .titular"), campoTitulo).filter(Boolean);
  }
  function lejosDe(t, x, y) {
    var c = Math.floor((x - t.x) / MALLA);
    var f = Math.floor((y - t.y) / MALLA);
    return c < 1 || f < 1 || c >= t.n - 1 || f >= t.m - 1 ? 1e4 : t.d[f * t.n + c];
  }
  var salida = [0, 0];
  function rodear(t, x, y, s) {
    var u = (x - t.x) / MALLA - 0.5;
    var v = (y - t.y) / MALLA - 0.5;
    var c = Math.floor(u);
    var f = Math.floor(v);
    salida[0] = salida[1] = 0;
    if (c < 1 || f < 1 || c >= t.n - 2 || f >= t.m - 2) return;
    u -= c; v -= f;
    var i = f * t.n + c;
    var p = t.l[i], q = t.l[i + 1], r = t.l[i + t.n], w = t.l[i + t.n + 1];
    var d = Math.max(0, (p * (1 - u) + q * u) * (1 - v) + (r * (1 - u) + w * u) * v);
    var k = d / (LEJOS - 12);
    if (k >= 1) return;
    var gx = ((q - p) * (1 - v) + (w - r) * v) / MALLA;
    var gy = ((r - p) * (1 - u) + (w - q) * u) / MALLA;
    var cae = 1 - k * k * (3 - 2 * k);
    var fuera = (Math.sqrt(d * d + LETRA * LETRA) - d) * cae;
    fuera += Math.sin(d * 0.045 - s * 1.3 + x * 0.007) * 12 * cae;
    var gira = Math.sin(s * 0.7 + x * 0.009) * 12 * cae;
    salida[0] = gx * fuera - gy * gira;
    salida[1] = gy * fuera + gx * gira;
  }
  function leer() {
    leerTitulos();
    mancho = Math.ceil(ancho / CELDA) + 1;
    malto = Math.ceil(largo / CELDA) + 1;
    mascara = new Uint8Array(mancho * malto);
    var rango = document.createRange();
    document.querySelectorAll("h1,h2,h3,p,li,label,code,th,td,figcaption,dt,dd,strong,.der span,.wrap a,.label,.ir,footer span").forEach(function (n) {
      if (n.matches(".revista h1, .titular")) return;
      rango.selectNodeContents(n);
      Array.prototype.forEach.call(rango.getClientRects(), function (q) {
        if (q.width < 3) return;
        var a = Math.max(0, Math.floor((q.left - 5) / CELDA));
        var z = Math.min(mancho - 1, Math.floor((q.right + 5) / CELDA));
        var f1 = Math.min(malto - 1, Math.floor((q.bottom + window.scrollY + 1) / CELDA));
        for (var f = Math.max(0, Math.floor((q.top + window.scrollY - 1) / CELDA)); f <= f1; f++) mascara.fill(1, f * mancho + a, f * mancho + z + 1);
      });
    });
  }
  function elegirRosas() {
    rosas = new Set();
    var porFila = Math.ceil(ancho / PASO);
    var filasBloque = Math.max(1, Math.round(UNO_DE / porFila));
    var visibles = Math.floor(largo / PASO);
    var cajas = focos.map(medidas);
    for (var b = 0; b * filasBloque < visibles; b++) {
      var y0 = b * filasBloque * PASO;
      var y1 = y0 + filasBloque * PASO;
      var foco = cajas.filter(function (q) { return q.y0 >= y0 + PASO * 4 && q.y1 < y1 - PASO * 4; })[0];
      if (!foco) continue;
      var k = campo(foco);
      var mejor = -1;
      var min = Infinity;
      for (var f = MARGEN + b * filasBloque; f < Math.min(filas, MARGEN + (b + 1) * filasBloque); f++) {
        for (var c = ini[f]; c < ini[f + 1]; c++) {
          var x = hx[c];
          var y = hy[c];
          var e = destino(k, x, y);
          x += (x - k.cx) * e;
          y += (y - k.cy) * e;
          if (x < 5 || x > foco.x0 + 9 || tapado(x, y)) continue;
          var d = Math.abs(x - foco.x0) + Math.abs(y - k.cy);
          if (d < min) { min = d; mejor = c; }
        }
      }
      if (mejor >= 0) rosas.add(mejor);
    }
  }
  var NADA = [0, 0];
  function repeler(dx, dy) {
    if (dx >= RADIO || dx <= -RADIO || dy >= RADIO || dy <= -RADIO) return NADA;
    var d = Math.sqrt(dx * dx + dy * dy) || 0.5;
    if (d >= RADIO) return NADA;
    var q = d / RADIO;
    var e = (Math.sqrt(d * d + IMAN * IMAN) - d) * (1 - q * q * (3 - 2 * q)) / d;
    return [dx * e, dy * e];
  }
  function empujar() {
    if (!caja) { bx.fill(0); by.fill(0); return; }
    var k = campo(caja);
    for (var i = 0; i < total; i++) {
      var e = destino(k, hx[i], hy[i]);
      bx[i] = (hx[i] - k.cx) * e;
      by[i] = (hy[i] - k.cy) * e;
    }
  }
  function medir() {
    escala = Math.min(window.devicePixelRatio || 1, 2);
    ancho = raiz.clientWidth;
    alto = window.innerHeight;
    PASO = Math.max(PASO_FINO, Math.sqrt(ancho * alto / PUNTOS_MAX));
    largo = Math.max(document.body.scrollHeight, alto);
    lienzo.width = ancho * escala;
    lienzo.height = alto * escala;
    girasol();
    bx = new Float32Array(total);
    by = new Float32Array(total);
    ex = new Float32Array(total);
    ey = new Float32Array(total);
    vx = new Float32Array(total);
    vy = new Float32Array(total);
    mx = new Float32Array(total);
    my = new Float32Array(total);
    op = new Float32Array(total).fill(1);
  }
  function elegir() {
    var mejor = null;
    var min = Infinity;
    focos.forEach(function (f) {
      var q = f.getBoundingClientRect();
      if (q.bottom < 0 || q.top > alto) return;
      var d = Math.abs((q.top + q.bottom) / 2 - alto / 2);
      if (d < min - 8) { min = d; mejor = f; }
    });
    mejor = enfocado || mejor;
    if (mejor === activo) return;
    activo = mejor;
    caja = activo ? medidas(activo) : null;
    empujar();
  }
  function pintar(ahora) {
    if (calma && antes && ahora - antes < 30) { requestAnimationFrame(pintar); return; }
    var dt = antes ? Math.min(50, ahora - antes) : CUADRO;
    antes = ahora;
    resto += dt;
    var pasos = Math.min(3, Math.floor(resto / CUADRO + 0.02));
    resto = Math.max(0, resto - pasos * CUADRO);
    var fijo = quieto.matches;
    var sigueRaton = 1 - Math.exp(-dt / SEGUIR);
    var y0 = window.scrollY;
    var f0 = Math.max(0, Math.floor(y0 / PASO));
    var f1 = Math.min(filas - 1, Math.ceil((y0 + alto) / PASO) + MARGEN * 2);
    var sigue = false;
    var radioOnda = 0;
    var fuerzaOnda = 0;
    if (onda) {
      if (!onda.t) onda.t = ahora;
      var pasa = (ahora - onda.t) / 1100;
      if (pasa >= 1) onda = null;
      else { radioOnda = 1100 * (1 - Math.pow(1 - pasa, 2)); fuerzaOnda = 46 * (1 - pasa); sigue = true; }
    }
    var px = raton ? raton.x : 0;
    var py = raton ? raton.y + y0 : 0;
    cuenta.fill(0);
    var rosadas = [];
    var cerca = titulos.filter(function (t) {
      var r = t.e.getBoundingClientRect();
      t.x = r.left + t.ox;
      t.y = r.top + t.oy;
      return t.y < alto && t.y + t.m * MALLA > 0;
    });
    var s = fijo ? 0 : ahora / 1000;
    ctx.setTransform(escala, 0, 0, escala, 0, 0);
    ctx.clearRect(0, 0, ancho, alto);
    for (var f = f0; f <= f1; f++) {
      var nueva = fijo || f < vista0 || f > vista1;
      for (var i = ini[f]; i < ini[f + 1]; i++) {
        if (nueva && vista1 >= 0) { ex[i] = bx[i]; ey[i] = by[i]; vx[i] = vy[i] = 0; }
        else {
          for (var p = 0; p < pasos; p++) {
            vx[i] = (vx[i] + (bx[i] - ex[i]) * FUERZA) * FRENO;
            vy[i] = (vy[i] + (by[i] - ey[i]) * FUERZA) * FRENO;
            ex[i] += vx[i];
            ey[i] += vy[i];
          }
          if (Math.abs(bx[i] - ex[i]) + Math.abs(by[i] - ey[i]) + Math.abs(vx[i]) + Math.abs(vy[i]) > 0.05) sigue = true;
          else { ex[i] = bx[i]; ey[i] = by[i]; vx[i] = vy[i] = 0; }
        }
        var x = hx[i] + ex[i];
        var y = hy[i] + ey[i];
        var tx = 0;
        var ty = 0;
        if (raton) {
          var t = repeler(x - px, y - py);
          tx = t[0];
          ty = t[1];
        }
        for (var n = 0; n < cerca.length; n++) {
          rodear(cerca[n], x, y - y0, s);
          tx += salida[0];
          ty += salida[1];
        }
        if (mano) {
          var tm = repeler(x - mano.x, y - mano.y - y0);
          tx += tm[0] * 1.35;
          ty += tm[1] * 1.35;
        }
        if (pozo) {
          var ax = x - pozo.x;
          var ay = y - pozo.y - y0;
          var ad = Math.sqrt(ax * ax + ay * ay) || 1;
          var jala = pozo.k * 0.62 / (1 + Math.pow(ad / 330, 2));
          var vuelta = pozo.k * 0.85 / (1 + Math.pow(ad / 230, 2));
          var co = Math.cos(vuelta) * (1 - jala);
          var se = Math.sin(vuelta) * (1 - jala);
          tx += ax * co - ay * se - ax;
          ty += ax * se + ay * co - ay;
          sigue = true;
        }
        if (onda) {
          var ox = x - onda.x;
          var oy = y - onda.y;
          var od = Math.sqrt(ox * ox + oy * oy) || 1;
          var franja = 1 - Math.abs(od - radioOnda) / 90;
          if (franja > 0) {
            var em = franja * franja * fuerzaOnda / od;
            tx += ox * em;
            ty += oy * em;
          }
        }
        if (tx || ty || mx[i] || my[i]) {
          mx[i] += (tx - mx[i]) * sigueRaton;
          my[i] += (ty - my[i]) * sigueRaton;
          if (fijo) { mx[i] = tx; my[i] = ty; }
          if (Math.abs(tx - mx[i]) + Math.abs(ty - my[i]) > 0.05) sigue = true;
          else { mx[i] = tx; my[i] = ty; }
          x += mx[i];
          y += my[i];
        }
        if (x < -3 || x > ancho + 3 || y < y0 - 3 || y > y0 + alto + 3) continue;
        var ver = tapado(x, y) ? 0 : 1;
        for (n = 0; ver && n < cerca.length; n++) if (lejosDe(cerca[n], x, y - y0) < 6) ver = 0;
        if (op[i] !== ver) {
          op[i] += (ver - op[i]) * (nueva ? 1 : 0.25);
          if (Math.abs(ver - op[i]) < 0.03) op[i] = ver;
          else sigue = true;
        }
        if (!op[i]) continue;
        var sx = x - hx[i];
        var sy = y - hy[i];
        if (rosas.has(i)) { rosadas.push(x, y - y0, op[i]); continue; }
        var luz = op[i] * (base + (1 - base) * Math.min(1, Math.sqrt(sx * sx + sy * sy) / 44));
        var tono = Math.min(TONOS - 1, Math.floor(luz * TONOS));
        var cubo = cubos[tono] || (cubos[tono] = new Float32Array(2));
        if (cuenta[tono] + 2 > cubo.length) { var mas = new Float32Array(cubo.length * 2); mas.set(cubo); cubo = cubos[tono] = mas; }
        cubo[cuenta[tono]++] = x;
        cubo[cuenta[tono]++] = y - y0;
      }
    }
    ctx.fillStyle = tinta;
    for (var u = 0; u < TONOS; u++) {
      var talla = 0.34 + u * 0.012;
      ctx.globalAlpha = (u + 0.6) / TONOS * 0.9;
      for (var a = 0, z = cubos[u]; a < cuenta[u]; a += 2) ctx.fillRect(z[a] - talla / 2, z[a + 1] - talla / 2, talla, talla);
    }
    ctx.fillStyle = rosa;
    for (a = 0; a < rosadas.length; a += 3) {
      ctx.globalAlpha = rosadas[a + 2];
      ctx.beginPath();
      ctx.arc(rosadas[a], rosadas[a + 1], 0.7, 0, 6.2832);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    vista0 = f0;
    vista1 = f1;
    calma = !raton && !mano && !onda && !pozo && cerca.length > 0;
    if (cerca.length && !fijo && !document.hidden) sigue = true;
    vivo = sigue;
    if (sigue) requestAnimationFrame(pintar);
    else antes = 0;
  }
  function mover() {
    elegir();
    if (!vivo) { vivo = true; requestAnimationFrame(pintar); }
  }
  function todo() {
    var inicio = vista1 < 0;
    medir();
    colores();
    leer();
    elegirRosas();
    activo = null;
    elegir();
    if (!inicio) { ex.set(bx); ey.set(by); }
    mover();
  }

  focos.forEach(function (f) {
    f.addEventListener("focusin", function (e) { if (e.target.matches(":focus-visible")) { enfocado = f; mover(); } });
    f.addEventListener("focusout", function () { enfocado = null; mover(); });
  });
  window.addEventListener("pointermove", function (e) {
    if (e.pointerType !== "mouse" || quieto.matches) return;
    raton = { x: e.clientX, y: e.clientY };
    mover();
  }, { passive: true });
  raiz.addEventListener("pointerleave", function () { raton = null; mover(); });
  window.addEventListener("scroll", mover, { passive: true });
  document.addEventListener("visibilitychange", mover);
  document.addEventListener("puntos:mano", function (e) {
    if (quieto.matches) return;
    mano = e.detail;
    mover();
  });
  document.addEventListener("puntos:pozo", function (e) {
    if (quieto.matches) return;
    pozo = e.detail;
    mover();
  });
  document.addEventListener("puntos:onda", function (e) {
    if (quieto.matches) return;
    onda = { x: e.detail.x, y: e.detail.y + window.scrollY, t: 0 };
    mover();
  });
  document.addEventListener("portada:lista", function () { leer(); mover(); });
  window.addEventListener("resize", function () {
    if (raiz.clientWidth !== ancho || window.innerHeight > alto) todo();
  });
  if (oscuro.addEventListener) oscuro.addEventListener("change", todo);
  todo();
  if (window.ResizeObserver) new ResizeObserver(function () { if (Math.abs(document.body.scrollHeight - largo) > 1) todo(); }).observe(document.body);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(todo);
})();
