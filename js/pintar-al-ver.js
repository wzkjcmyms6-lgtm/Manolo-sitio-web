// ---------- Pintar solo lo que se ve (D-177) ----------
// Al abrir Manolo llegan todos tus datos juntos y cada sección se volvía a
// dibujar aunque no la estuvieras viendo (Running, Bici, Medir tiempos…): en
// el teléfono eran segundos de trabajo que no veías, justo cuando abrías la
// app. Con esto, una pantalla oculta queda "pendiente" y se dibuja justo
// antes de mostrarse (el observador corre antes de que se pinte).
//
//   const pintarLuego = PintarAlVer("panel-running", pintar);
//   pintarLuego();   // si el panel se ve, pinta ya; si no, cuando se vea
//   PintarAlVer(["panel-ejercicio", "panel-gimnasio"], render)  // si se ve alguno
//
// Solo mira el atributo hidden de cada panel (el que mueve js/modules.js).
(function () {
"use strict";
function PintarAlVer(paneles, fn) {
  const els = [].concat(paneles).map(p => (typeof p === "string" ? document.getElementById(p) : p)).filter(Boolean);
  if (!els.length || typeof MutationObserver !== "function") return fn; // sin panel: como antes
  let pendiente = false;
  const seVe = () => els.some(el => !el.hidden);
  const mirar = new MutationObserver(() => {
    if (pendiente && seVe()) { pendiente = false; fn(); }
  });
  els.forEach(el => mirar.observe(el, { attributes: true, attributeFilter: ["hidden"] }));
  return function () {
    if (seVe()) { pendiente = false; return fn.apply(this, arguments); }
    pendiente = true;
    return undefined;
  };
}
window.PintarAlVer = PintarAlVer;
})();
