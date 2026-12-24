(function () {
  var raiz = document.documentElement;
  var quieto = window.matchMedia("(prefers-reduced-motion: reduce)");
  var saliendo = false;
  raiz.addEventListener("animationend", function (e) {
    if (e.animationName === "iris-abre") raiz.classList.remove("llega");
  });
  window.addEventListener("pageshow", function (e) {
    saliendo = false;
    if (e.persisted) raiz.classList.remove("sale", "llega");
  });
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("a[href]");
    if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target || quieto.matches) return;
    var u = new URL(a.href, location.href);
    if (u.origin !== location.origin || u.pathname === location.pathname) return;
    e.preventDefault();
    if (saliendo) return;
    saliendo = true;
    var robot = document.querySelector(".robot");
    var c = robot && robot.centro;
    var x = Math.round(c ? c.x : e.clientX || innerWidth / 2);
    var y = Math.round(c ? c.y : e.clientY || innerHeight / 2);
    raiz.style.setProperty("--ix", x + "px");
    raiz.style.setProperty("--iy", y + "px");
    raiz.classList.remove("llega");
    raiz.classList.add("sale");
    try { sessionStorage.setItem("iris", x + "," + y); } catch (f) {}
    setTimeout(function () { location.href = a.href; }, 400);
    setTimeout(function () { raiz.classList.remove("sale"); saliendo = false; }, 6000);
  });
})();

(function () {
  var menu = document.querySelector(".idiomas");
  if (!menu) return;
  document.addEventListener("click", function (e) { if (!menu.contains(e.target)) menu.open = false; });
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape" || !menu.open) return;
    menu.open = false;
    menu.querySelector("summary").focus();
  });
})();

(function () {
  var btn = document.getElementById("copy");
  if (!btn) return;
  var label = document.getElementById("copy-label");
  var mail = document.getElementById("mail");
  var idle = btn.getAttribute("data-idle");
  var copied = btn.getAttribute("data-copied");
  var manual = btn.getAttribute("data-manual");
  btn.addEventListener("click", function () {
    var text = mail.textContent.trim();
    var done = function () { label.textContent = copied; setTimeout(function () { label.textContent = idle; }, 1800); };
    var fallback = function () {
      var range = document.createRange();
      range.selectNodeContents(mail);
      var sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(range);
      label.textContent = manual;
    };
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, fallback);
      else fallback();
    } catch (e) { fallback(); }
  });
})();
