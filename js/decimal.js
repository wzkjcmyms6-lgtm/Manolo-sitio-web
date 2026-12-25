// ---------- Campos con decimales: que siempre acepten la coma (D-188) ----------
// Un <input type="number"> pierde la coma: al escribir «22,5» queda «225» (o
// vacío), según el idioma y la región del teléfono. Por eso los campos con
// decimales son de texto con teclado de números:
//   <input type="text" inputmode="decimal" autocomplete="off" data-decimal>
// y aquí se cuida lo que se escribe: solo números y una coma o un punto. Se
// leen con Decimal.leer() y se muestran con Decimal.texto(), siempre con coma.
// Un solo oyente para toda la app, también para los campos que se dibujan
// después. data-paso: cuánto suman las flechas ↑ ↓ en la computadora (1).
// Pruebas: tests/decimal.test.js.
(function (root, factory) {
  const D = factory();
  if (typeof module === "object" && module.exports) module.exports = D;
  else { root.Decimal = D; D.cuidar(root.document); }
})(typeof self !== "undefined" ? self : this, function () {
"use strict";

// Solo números y una coma: "22.5" → "22,5" · " 22,5 kg" → "22,5" · "1,2,3" → "1,23".
function limpiar(t) {
  const s = String(t == null ? "" : t).replace(/[^\d.,]/g, "").replace(/\./g, ",");
  const i = s.indexOf(",");
  return i < 0 ? s : s.slice(0, i + 1) + s.slice(i + 1).replace(/,/g, "");
}

// El número escrito: "22,5" → 22.5 · "22," → 22 · ",5" → 0.5 · vacío → NaN.
function leer(t) {
  if (typeof t === "number") return t;
  const s = limpiar(t);
  return /\d/.test(s) ? Number(s.replace(",", ".")) : NaN;
}

// Un número guardado, para mostrarlo en el campo: 22.5 → "22,5" (hasta 3
// decimales). Lo que ya es texto se limpia; sin número, vacío.
function texto(n) {
  if (typeof n === "string") return limpiar(n);
  return typeof n === "number" && Number.isFinite(n) ? String(Math.round(n * 1000) / 1000).replace(".", ",") : "";
}

// Lo que queda al salir del campo: "22," → "22" · ",5" → "0,5" · "," → "".
function alSalir(t) {
  const s = limpiar(t).replace(/,$/, "");
  return s[0] === "," ? "0" + s : s;
}

// ¿Lo escrito va camino de ser un número? ("22," sí; "2,2,5" y "2a" no.)
const valido = t => /^\d*[.,]?\d*$/.test(t);
// Lo que entra de un texto pegado o escrito entre lo que ya hay a cada lado.
function queEntra(antes, nuevo, despues) {
  const s = limpiar(nuevo);
  return /[.,]/.test(antes + despues) ? s.replace(",", "") : s;
}

function cuidar(doc) {
  if (!doc) return;
  const campo = e => (e.target && e.target.matches && e.target.matches("input[data-decimal]") ? e.target : null);
  const avisar = t => ["input", "change"].forEach(tipo => t.dispatchEvent(new Event(tipo, { bubbles: true })));
  // Se frena antes de que entre (sin cambiar el valor a mano): así el cursor
  // no salta y el aviso de cambio del navegador llega igual al salir.
  doc.addEventListener("beforeinput", e => {
    const t = campo(e);
    if (!t || e.data == null || !/^insert/.test(e.inputType)) return;
    const antes = t.value.slice(0, t.selectionStart), despues = t.value.slice(t.selectionEnd);
    if (valido(antes + e.data + despues)) return;
    e.preventDefault();
    const s = queEntra(antes, e.data, despues);
    if (!s || !valido(antes + s + despues) || doc.execCommand("insertText", false, s)) return;
    t.setRangeText(s, t.selectionStart, t.selectionEnd, "end");
    avisar(t);
  }, true);
  doc.addEventListener("change", e => {
    const t = campo(e);
    if (t && t.value !== alSalir(t.value)) t.value = alSalir(t.value);
  }, true);
  // Las flechas ↑ ↓ del teclado, como en un campo de números.
  doc.addEventListener("keydown", e => {
    const t = campo(e);
    const hacia = e.key === "ArrowUp" ? 1 : e.key === "ArrowDown" ? -1 : 0;
    if (!t || !hacia) return;
    e.preventDefault();
    t.value = texto(Math.max(0, (leer(t.value) || 0) + hacia * (Number(t.dataset.paso) || 1)));
    avisar(t);
  });
}

return { limpiar, leer, texto, alSalir, valido, queEntra, cuidar };
});
