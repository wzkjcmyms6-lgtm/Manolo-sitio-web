// ---------- El buscador de Manolo: la pantalla #buscar (D-176) ----------
// La lupa de arriba (y "Buscar" en el menú, la tecla / en la compu) abre
// #buscar: escribes y aparece lo que encontró en todas las secciones, por
// grupos (Perfumes, Lugares, Libros…), con lo más parecido primero. Tocar un
// resultado te lleva a su ficha (o abre su hoja). Lo último que buscaste
// queda para tocarlo de nuevo. Todo con lo que Manolo ya tiene en memoria
// (js/buscar-fuentes.js; el motor, js/buscar-motor.js): anda sin internet.
(function () {
"use strict";
const B = window.BuscarMotor, F = window.BuscarFuentes;
if (!B || !F) return;
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const RECIENTES = "manolo.buscar.recientes";
const $ = id => document.getElementById(id);

let indice = null;      // se arma al abrir (y de nuevo si cambian los datos)
let sucio = true;
let ultimaQ = "";
let abiertos = new Set();   // los grupos con "Ver más" tocado
let visibles = [];       // las cosas de la lista de ahora (por número)
let timer = 0, timerEstado = 0;
let volverA = "#inicio";

function leerRecientes() { try { return (JSON.parse(localStorage.getItem(RECIENTES) || "[]") || []).filter(x => typeof x === "string").slice(0, 6); } catch (e) { return []; } }
function guardarReciente(q) {
  const t = String(q || "").trim();
  if (t.length < 2) return;
  try { localStorage.setItem(RECIENTES, JSON.stringify([t].concat(leerRecientes().filter(x => B.normalizar(x) !== B.normalizar(t))).slice(0, 6))); } catch (e) { /* sin lugar */ }
}

function elIndice() {
  if (!indice || sucio) { indice = B.indexar(F.cosas()); sucio = false; }
  return indice;
}
F.alCambiar(() => { sucio = true; if (location.hash === "#buscar" && ultimaQ) pintar(); });

// ---- Pintar ----
function icono(c) {
  if (c.foto) return `<img src="${esc(c.foto)}" alt="" loading="lazy">`;
  return `<span data-icon="${esc(c.icono || "search")}"></span>`;
}
function filaHtml(c) {
  const k = visibles.push(c) - 1;
  const dentro = `<span class="bus-ico" aria-hidden="true">${icono(c)}</span><span class="bus-txt"><b>${esc(c.titulo)}</b>${c.sub ? `<small>${esc(c.sub)}</small>` : ""}</span><span class="bus-ir" aria-hidden="true" data-icon="chevronRight"></span>`;
  // Solo ir a una pantalla: un link de verdad. Abrir algo: un botón.
  return c.ir && c.ir.hash && !c.ir.abrir
    ? `<li><a class="bus-item" href="${esc(c.ir.hash)}" data-bus="${k}">${dentro}</a></li>`
    : `<li><button type="button" class="bus-item" data-bus="${k}">${dentro}</button></li>`;
}
function vacioHtml() {
  const r = leerRecientes();
  return `${r.length ? `<section class="bus-grupo" aria-labelledby="bus-rec-t"><h2 id="bus-rec-t">Lo último que buscaste</h2>
      <div class="bus-recientes">${r.map(x => `<button type="button" class="bus-reciente" data-bus-q="${esc(x)}">${esc(x)}</button>`).join("")}</div></section>` : ""}
    <p class="bus-ayuda">Busca en todas tus secciones: perfumes, ropa, lugares, libros y sus frases, la Biblia, hábitos, ejercicios, tus carreras, tus gastos y las pantallas de Manolo. Sin tildes ni mayúsculas, y vale escribir el principio de una palabra.</p>`;
}
function pintar() {
  const caja = $("bus-resultados");
  if (!caja) return;
  const q = ultimaQ.trim();
  visibles = [];
  const borrar = $("bus-borrar");
  if (borrar) borrar.hidden = !q;
  if (B.normalizar(q).replace(/ /g, "").length < 2) {
    caja.innerHTML = vacioHtml();
    anunciar(q ? "Escribe al menos 2 letras." : "");
    return;
  }
  const res = B.buscar(elIndice(), q).concat(F.segun(q).map(c => ({ cosa: c, puntaje: c.puntaje || 1 })));
  const grupos = B.agrupar(res, F.ORDEN, 5);
  // Solo "Buscar en la Biblia" (una acción, no algo tuyo): también dice que no encontró.
  const nada = !res.some(r => !r.cosa.accion);
  if (!grupos.length || nada) {
    caja.innerHTML = `<p class="bus-nada">No encontré «${esc(q)}» en tus cosas. Prueba con otra palabra o con menos letras.</p>${grupos.map(grupoHtml).join("")}`;
    if (typeof renderIcons === "function") renderIcons(caja);
    anunciar(`No encontré ${q}.`);
    return;
  }
  caja.innerHTML = grupos.map(grupoHtml).join("");
  if (typeof renderIcons === "function") renderIcons(caja);
  const n = res.filter(r => !r.cosa.accion).length;
  const ng = grupos.filter(g => g.todas.some(c => !c.accion)).length;
  anunciar(`${n === 1 ? "1 resultado" : `${n} resultados`}${ng > 1 ? ` en ${ng} grupos` : ""}.`);
}
function grupoHtml(g, i) {
  const todas = abiertos.has(g.grupo);
  const lista = todas ? g.todas : g.cosas;
  return `<section class="bus-grupo" aria-labelledby="bus-g-${i}">
      <h2 id="bus-g-${i}">${esc(g.grupo)} <span class="bus-n">${g.todas.length}</span></h2>
      <ul class="bus-lista">${lista.map(filaHtml).join("")}</ul>
      ${!todas && g.mas ? `<button type="button" class="bus-mas" data-bus-mas="${esc(g.grupo)}">Ver ${g.mas} más</button>` : ""}
    </section>`;
}
// Para VoiceOver: cuántos encontró (cuando dejas de escribir).
function anunciar(t) {
  clearTimeout(timerEstado);
  timerEstado = setTimeout(() => { const e = $("bus-estado"); if (e) e.textContent = t; }, 450);
}

// ---- Abrir lo que tocaste ----
function ir(c) {
  guardarReciente(ultimaQ);
  const r = c.ir || {};
  if (r.hash && location.hash !== r.hash) location.hash = r.hash;
  if (r.abrir) setTimeout(() => { try { r.abrir(); } catch (e) { console.warn("Buscar:", e); } }, r.hash ? 120 : 0);
}

// ---- La pantalla ----
function mostrar() {
  const input = $("bus-q");
  if (!input) return;
  const volver = $("bus-volver");
  if (volver) volver.setAttribute("href", volverA);
  if (input.value !== ultimaQ) input.value = ultimaQ;
  pintar();
  // El foco en el campo (en el iPhone, el teclado ya se abrió con la lupa).
  setTimeout(() => { if (location.hash === "#buscar" && document.activeElement !== input) input.focus({ preventScroll: true }); }, 30);
}
let hashAntes = location.hash;
window.addEventListener("hashchange", () => {
  if (location.hash === "#buscar") {
    if (hashAntes && hashAntes !== "#buscar") volverA = hashAntes;
    mostrar();
  }
  hashAntes = location.hash;
});

// En el iPhone, el teclado solo se abre si el foco va a un campo en el mismo
// toque: la lupa enfoca un campo invisible y después el foco pasa al de
// verdad (el teclado queda abierto).
let puenteFoco = null;
function abrirTeclado() {
  if (!puenteFoco) {
    puenteFoco = document.createElement("input");
    puenteFoco.type = "text";
    puenteFoco.className = "bus-puente";
    puenteFoco.setAttribute("aria-hidden", "true");
    puenteFoco.tabIndex = -1;
    document.body.appendChild(puenteFoco);
  }
  try { puenteFoco.focus({ preventScroll: true }); } catch (e) { /* nada */ }
}

document.addEventListener("click", e => {
  if (e.target.closest('a[href="#buscar"]')) { abrirTeclado(); return; }
  const panel = e.target.closest("#panel-buscar");
  if (!panel) return;
  const it = e.target.closest("[data-bus]");
  if (it) {
    const c = visibles[Number(it.dataset.bus)];
    if (!c) return;
    // Un link solo navega (y queda lo que buscaste); un botón abre su ficha.
    if (it.tagName === "A") { guardarReciente(ultimaQ); return; }
    e.preventDefault();
    ir(c);
    return;
  }
  const mas = e.target.closest("[data-bus-mas]");
  if (mas) { abiertos.add(mas.dataset.busMas); pintar(); return; }
  const rec = e.target.closest("[data-bus-q]");
  if (rec) { ultimaQ = rec.dataset.busQ; $("bus-q").value = ultimaQ; abiertos = new Set(); pintar(); $("bus-q").focus(); return; }
  if (e.target.closest("#bus-borrar")) { ultimaQ = ""; $("bus-q").value = ""; abiertos = new Set(); pintar(); $("bus-q").focus(); }
});
document.addEventListener("input", e => {
  if (e.target.id !== "bus-q") return;
  ultimaQ = e.target.value;
  abiertos = new Set();
  clearTimeout(timer);
  timer = setTimeout(pintar, 120);
});
document.addEventListener("submit", e => {
  if (e.target.id !== "bus-form") return;
  e.preventDefault();
  clearTimeout(timer);
  ultimaQ = $("bus-q").value;
  pintar();
  // Enter: lo primero que encontró (no "Buscar en la Biblia" si no encontró nada tuyo).
  const primero = Array.from($("bus-resultados").querySelectorAll(".bus-item")).find(el => { const c = visibles[Number(el.dataset.bus)]; return c && !c.accion; });
  if (primero) primero.click();
});
document.addEventListener("keydown", e => {
  // Escape en el campo: borra; si ya está vacío, vuelve.
  if (e.target && e.target.id === "bus-q" && e.key === "Escape") {
    e.preventDefault();
    if (e.target.value) { e.target.value = ""; ultimaQ = ""; pintar(); }
    else location.hash = volverA;
    return;
  }
  // "/" en la compu (fuera de un campo): abre el buscador.
  if (e.key === "/" && !e.metaKey && !e.ctrlKey && !e.altKey) {
    const t = e.target;
    if (t && (t.isContentEditable || /^(input|textarea|select)$/i.test(t.tagName))) return;
    if (document.querySelector(".js-sheet:not([hidden]), .hb-wrapped")) return;
    e.preventDefault();
    location.hash = "#buscar";
  }
});
if (location.hash === "#buscar") setTimeout(mostrar, 0);

window.BuscarUI = { mostrar, buscar: q => { ultimaQ = String(q || ""); if (location.hash !== "#buscar") location.hash = "#buscar"; else mostrar(); } };
})();
