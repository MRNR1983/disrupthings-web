(function () {
  var f = document.getElementById("calc");
  if (!f) return;
  var personas = document.getElementById("personas");
  var sueldo = document.getElementById("sueldo");
  var costo = document.getElementById("costo");
  var actual = +f.dataset.actual;
  var maxima = +f.dataset.maxima;
  var factor = +f.dataset.factor;
  var pesos = new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN", maximumFractionDigits: 0 });
  var retorno = document.getElementById("retorno");
  var precios = JSON.parse(f.dataset.precios);
  var textos = JSON.parse(f.dataset.retorno);
  var limite = +f.dataset.meses;
  var dicho = "";
  var espera = 0;
  function llenar(texto, datos) {
    return texto.replace(/\{(\w+)\}/g, function (_, k) { return datos[k]; });
  }
  function recuperar(n, mensual) {
    var tramo = precios.find(function (p) { return p[0] === null || n <= p[0]; });
    var meses = tramo[1] / mensual;
    var semanas = Math.max(1, Math.ceil(meses * 52 / 12));
    var precio = pesos.format(tramo[1]);
    var abierto = tramo[0] === null;
    var tiempo = semanas === 1 ? textos.semana : semanas < 9 ? llenar(textos.semanas, { n: semanas }) : llenar(textos.meses, { n: Math.ceil(meses).toLocaleString("es-MX") });
    var datos = {
      personas: n === 1 ? textos.persona : llenar(textos.personas, { n: n.toLocaleString("es-MX") }),
      precio: abierto ? llenar(textos.desde, { precio: precio }) : precio,
      tiempo: abierto ? llenar(textos.minimo, { tiempo: tiempo }) : tiempo
    };
    var va = meses <= limite;
    dicho = llenar(va ? textos.robot_si : textos.robot_no, datos);
    return llenar(va ? textos.si : textos.no, datos);
  }
  function pintar() {
    var n = +personas.value;
    var s = +sueldo.value;
    var mensual = n * (actual - maxima) * factor * (s / 30 * 7 / maxima) * 52 / 12;
    var hay = n > 0 && s > 0;
    dicho = "";
    costo.textContent = hay ? pesos.format(Math.round(mensual / 100) * 100) : f.dataset.vacio;
    retorno.textContent = hay ? recuperar(n, mensual) : "";
  }
  f.addEventListener("input", function () {
    pintar();
    clearTimeout(espera);
    espera = setTimeout(function () {
      document.dispatchEvent(new CustomEvent("disruptor:dice", { detail: dicho }));
    }, 700);
  });
  f.addEventListener("submit", function (e) { e.preventDefault(); });
  pintar();
})();
