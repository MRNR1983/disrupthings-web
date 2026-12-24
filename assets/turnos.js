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
  function pintar() {
    var n = +personas.value;
    var s = +sueldo.value;
    var hora = s / 30 * 7 / maxima;
    costo.textContent = n > 0 && s > 0 ? pesos.format(Math.round(n * (actual - maxima) * factor * hora * 52 / 12 / 100) * 100) : f.dataset.vacio;
  }
  f.addEventListener("input", pintar);
  f.addEventListener("submit", function (e) { e.preventDefault(); });
  pintar();
})();
