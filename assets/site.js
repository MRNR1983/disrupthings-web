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

(function () {
  var btn = document.querySelector(".ver-trailer");
  if (!btn || !window.HTMLDialogElement) return;
  var caja, video;
  btn.addEventListener("click", function (e) {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    e.stopPropagation();
    if (!caja) {
      caja = document.createElement("dialog");
      caja.className = "trailer";
      caja.setAttribute("aria-label", btn.textContent.trim());
      video = document.createElement("video");
      video.controls = true;
      video.playsInline = true;
      video.poster = btn.dataset.foto;
      video.src = btn.href;
      var x = document.createElement("button");
      x.type = "button";
      x.setAttribute("aria-label", btn.dataset.cerrar);
      x.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
      x.addEventListener("click", function () { caja.close(); });
      caja.append(video, x);
      caja.addEventListener("click", function (e) { e.stopPropagation(); if (e.target === caja) caja.close(); });
      caja.addEventListener("close", function () { video.pause(); btn.focus({ preventScroll: true }); });
      document.body.append(caja);
    }
    caja.showModal();
    video.currentTime = 0;
    var p = video.play();
    if (p) p.catch(function () {});
  });
})();

(function () {
  var campos = ["utm_source", "utm_medium", "utm_campaign"], origen = {};
  var url = new URLSearchParams(location.search);
  try { origen = JSON.parse(sessionStorage.getItem("origen") || "{}"); } catch (e) {}
  campos.forEach(function (c) { var v = url.get(c); if (v && /^[\w-]{1,40}$/.test(v)) origen[c] = v; });
  if (!Object.keys(origen).length) return;
  try { sessionStorage.setItem("origen", JSON.stringify(origen)); } catch (e) {}
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest('a[href^="https://calendly.com/"]');
    if (!a) return;
    if (a.href.indexOf("utm_") > 0) return;
    a.href += (a.href.indexOf("?") > 0 ? "&" : "?") + campos.filter(function (c) { return origen[c]; }).map(function (c) { return c + "=" + origen[c]; }).join("&");
  }, true);
})();
