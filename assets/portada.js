(function () {
  var piezas = Array.prototype.slice.call(document.querySelectorAll("[data-ajuste]"));
  function alturas() {
    document.querySelectorAll(".pagina .titular").forEach(function (t) {
      var c = t.parentElement.querySelector(".cuerpo");
      t.parentElement.style.setProperty("--titular", (t.offsetHeight + 26) + "px");
      if (c) t.parentElement.style.setProperty("--cuerpo", c.offsetHeight + "px");
    });
  }
  function ajustar() {
    var vista = document.documentElement.clientWidth;
    piezas.forEach(function (e) {
      var caja = e.closest(".pin").clientWidth;
      if (!caja) return;
      e.style.fontSize = "100px";
      var ancho = e.getBoundingClientRect().width;
      var tope = window.innerHeight * (e.closest(".revista") ? 0.3 : e.closest("[data-pose=como]") && window.innerHeight < 740 ? 0.19 : 0.265);
      e.style.fontSize = Math.min(100 * caja / ancho * (window.innerWidth > 1000 ? 1.01 : vista < 441 ? 0.88 : 0.985), tope).toFixed(1) + "px";
    });
    alturas();
  }
  ajustar();
  window.addEventListener("resize", ajustar);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () {
    ajustar();
    document.dispatchEvent(new Event("portada:lista"));
  });

  var feliz = document.querySelector(".feliz");
  var hoy = new Date();
  if (feliz && hoy >= new Date(2026, 11, 1) && hoy < new Date(2027, 0, 7)) feliz.hidden = false;
  var grupos = [".guia a", ".top nav > a"].map(function (c) {
    return Array.prototype.map.call(document.querySelectorAll(c), function (a) {
      var h = a.getAttribute("href");
      return { a: a, d: h.charAt(0) === "#" ? document.getElementById(h.slice(1)) : document.querySelector("[data-menu=\"" + h + "\"]") };
    });
  });
  function marcar() {
    var medio = window.innerHeight * 0.5;
    grupos.forEach(function (g) {
      var activo = null;
      g.forEach(function (x) { if (x.d && x.d.getBoundingClientRect().top < medio && (!activo || x.d.getBoundingClientRect().top > activo.d.getBoundingClientRect().top)) activo = x; });
      g.forEach(function (x) {
        if (x === activo) x.a.setAttribute("aria-current", "true");
        else x.a.removeAttribute("aria-current");
      });
    });
  }
  marcar();
  window.addEventListener("scroll", marcar, { passive: true });
  window.addEventListener("resize", marcar);
})();

(function () {
  var hero = document.querySelector(".revista");
  if (!hero || document.documentElement.dataset.paso === "1" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var originales = [];
  var n = 0;
  function azar() {
    n += 1;
    return Math.abs(Math.sin(n * 12.9898) * 43758.5453) % 1;
  }
  function partir(e, porLetra) {
    originales.push([e, e.innerHTML]);
    var texto = e.textContent;
    e.textContent = "";
    (porLetra ? texto.split("") : texto.split(/(\s+)/)).forEach(function (t) {
      if (!t.trim()) { e.appendChild(document.createTextNode(t)); return; }
      var s = document.createElement("i");
      s.textContent = t;
      s.style.setProperty("--x", ((azar() - 0.5) * (porLetra ? 520 : 60)).toFixed(0) + "px");
      s.style.setProperty("--y", ((azar() - 0.5) * (porLetra ? 420 : 40)).toFixed(0) + "px");
      s.style.setProperty("--r", ((azar() - 0.5) * (porLetra ? 140 : 0)).toFixed(0) + "deg");
      s.style.transitionDelay = (porLetra ? 150 + azar() * 650 : 900 + originales.length * 60 + e.childNodes.length * 18).toFixed(0) + "ms";
      e.appendChild(s);
    });
  }
  hero.querySelectorAll("h1 .linea > span").forEach(function (e) { partir(e, true); });
  hero.querySelectorAll(".frase, .texto, .indice strong, .indice .nota, .indice .label").forEach(function (e) { partir(e, false); });
  hero.classList.add("suelta");
  requestAnimationFrame(function () {
    requestAnimationFrame(function () { hero.classList.add("armada"); });
  });
  setTimeout(function () {
    originales.forEach(function (o) { o[0].innerHTML = o[1]; });
    hero.classList.remove("suelta", "armada");
    document.dispatchEvent(new Event("portada:lista"));
  }, 3400);
})();
