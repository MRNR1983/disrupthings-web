(function () {
  var f = document.getElementById("ahorro");
  if (!f) return;
  var d = JSON.parse(f.dataset.datos);
  var t = JSON.parse(f.dataset.textos);
  var costo = f.querySelector("strong");
  var retorno = f.querySelector(".retorno");
  var formato = new Intl.NumberFormat(d.local, d.moneda ? { style: "currency", currency: d.moneda, maximumFractionDigits: 0 } : { maximumFractionDigits: 0 });
  var dicho = "";
  var espera = 0;
  function dinero(x) {
    var paso = x >= 1000 ? 100 : 1;
    return formato.format(Math.round(x / paso) * paso);
  }
  function llenar(texto, datos) {
    return texto.replace(/\{(\w+)\}/g, function (_, k) { return datos[k]; });
  }
  function pintar() {
    var n = +f.elements.personas.value;
    var h = +f.elements.horas.value;
    var s = +f.elements.sueldo.value;
    var hay = n > 0 && h > 0 && h <= d.semana && s > 0;
    var pasa = h > d.semana;
    var mensual = n * s * h / d.jornada;
    var ahorro = mensual * d.parte;
    var datos = { ahorro: dinero(ahorro), tope: dinero(ahorro * d.meses), meses: d.meses };
    var va = n * h >= d.minimo;
    costo.textContent = hay ? dinero(mensual) : pasa ? t.revisa : t.vacio;
    retorno.textContent = hay ? llenar(va ? t.si : t.no, datos) : pasa ? llenar(t.pasa, { semana: d.semana }) : "";
    dicho = hay ? llenar(va ? t.robot_si : t.robot_no, datos) : "";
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
