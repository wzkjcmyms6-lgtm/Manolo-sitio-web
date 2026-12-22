// ---------- Ropa: la marca de cada prenda, de un toque (D-181) ----------
// El dueño quiere que cada prenda se llame "Jean Azul Gap" y decírselo así a
// su estilista. A las que no tienen la marca (la IA solo la pone si se lee en
// la foto) se les pone desde aquí: una por una, con su foto y las marcas que ya
// usas a un toque; o "No tiene marca" (no se vuelve a preguntar) o "Saltar".
// En el ropero, un renglón dice a cuántas les falta (el ✕ lo oculta hasta que
// haya más); en la ficha, "Ponerle la marca".
// window.RopaMarcas: avisoHTML(), abrir(desde, id), faltan().
// Lógica (y sus pruebas): js/ropa-motor.js (marca, sugerirMarcas, sinMarca).
(function () {
"use strict";
const M = window.RopaMotor, D = window.RopaDatos, A = () => window.RopaApp;
if (!M || !D || !window.Lectura) return;
const { esc } = window.Lectura;
if (typeof ICONS === "object") ICONS.etiqueta = `<svg viewBox="0 0 24 24" ${ICON_ATTRS}><path d="M12.6 3.5H19a1.5 1.5 0 0 1 1.5 1.5v6.4a2 2 0 0 1-.6 1.4l-7.3 7.3a1.8 1.8 0 0 1-2.6 0l-6.1-6.1a1.8 1.8 0 0 1 0-2.6l7.3-7.3a2 2 0 0 1 1.4-.6Z"/><circle cx="16" cy="8" r="1.4"/></svg>`;
const icono = n => `<span data-icon="${n}" aria-hidden="true"></span>`;
const pintarIconos = el => { if (typeof renderIcons === "function") renderIcons(el); };
const faltan = () => M.sinMarca(D.lista());

// ---------- El renglón del ropero ----------
const NO = "manolo.ropa.marcas.no";
const calladas = () => { try { return Number(localStorage.getItem(NO)) || 0; } catch (e) { return 0; } };
function callar(n) { try { localStorage.setItem(NO, String(n)); } catch (e) { /* sin lugar */ } }
function avisoHTML() {
  const xs = faltan();
  if (!xs.length || xs.length <= calladas()) return "";
  return `<div class="rma-aviso"><button type="button" class="rma-fila" data-rma="abrir" aria-haspopup="dialog">
      <span class="rma-ic">${icono("etiqueta")}</span>
      <span class="rma-txt"><b>${xs.length === 1 ? "A 1 prenda le falta la marca" : `A ${xs.length} prendas les falta la marca`}</b><small>Ponla y se llama, por ejemplo, «${esc(M.nombreBase({ tipo: xs[0].tipo, colores: xs[0].colores, marca: "Gap" }))}»</small></span></button>
    <button type="button" class="rpu-x" data-rma="ocultar" aria-label="Ocultar este aviso">${icono("close")}</button></div>`;
}
document.addEventListener("click", e => {
  const b = e.target.closest("[data-rma]");
  if (!b || b.closest(".budget-sheet")) return;
  if (b.dataset.rma === "abrir") abrir(b);
  else if (b.dataset.rma === "ocultar") { callar(faltan().length); if (A()) A().render(); }
});

// ---------- Una por una ----------
let e = null;   // { ids, i, puestas, hechas: Map(id → marca | null), una }
const hoja = () => A().hoja("ro-hoja-marcas");
const $ = s => hoja().el.querySelector(s);
const campo = () => $("[name=marca]");
function abrir(desde, id) {
  const ids = id ? [id] : faltan().map(p => p.id);
  if (!ids.length || !D.una(ids[0])) return;
  e = { ids, i: 0, puestas: 0, hechas: new Map(), una: !!id };
  const h = hoja();
  h.mostrar(id ? "La marca" : "La marca de cada una", `<form class="rma" novalidate>
    <div class="rma-avance"${id ? " hidden" : ""}><span data-rma-n></span><div class="rp-zap-barra" aria-hidden="true"><i data-rma-barra></i></div></div>
    <div class="rma-foto" data-rma-foto></div>
    <p class="rma-nombre" data-rma-nombre aria-live="polite"></p>
    <label class="visually-hidden" for="rma-marca">Marca</label>
    <input class="lib-input rma-campo" id="rma-marca" name="marca" maxlength="40" placeholder="Escribe la marca" autocomplete="off" autocapitalize="words" autocorrect="off" spellcheck="false" enterkeyhint="${id ? "done" : "next"}">
    <div class="rma-chips" data-rma-chips role="group" aria-label="Marcas para elegir"></div>
    <button type="submit" class="lib-btn rma-ok" data-rma-ok disabled>Guardar</button>
    <div class="rma-bot"><button type="button" class="link-btn" data-rma-h="ant">${icono("chevronLeft")}La anterior</button>
      <button type="button" class="link-btn" data-rma-h="no">No tiene marca</button>
      <button type="button" class="link-btn" data-rma-h="saltar"${id ? " hidden" : ""}>Saltar</button></div></form>`);
  if (desde) h.volver = desde;
  pintarIconos(h.el);
  h.el.onchange = null;
  h.el.oninput = ev => { if (e && ev.target.name === "marca") alEscribir(); };
  h.el.onsubmit = ev => { ev.preventDefault(); if (e && campo().value.trim()) guardar(campo().value); };
  h.el.onclick = ev => {
    const c = ev.target.closest("[data-rma-m]"), b = ev.target.closest("[data-rma-h]");
    if (!e) return;
    if (c) guardar(c.dataset.rmaM);
    else if (b && b.dataset.rmaH === "no") guardar(null);
    else if (b && b.dataset.rmaH === "saltar") ir(1);
    else if (b && b.dataset.rmaH === "ant") ir(-1);
  };
  h.alCerrar = () => { e = null; };
  pintar();
}
// Lo que cambia de una prenda a otra (el cuadro para escribir es el mismo: si
// estabas escribiendo, el teclado no se cierra).
function pintar() {
  const p = D.una(e.ids[e.i]), f = p && p.fotos[0];
  if (!p) { ir(1); return; }
  $("[data-rma-n]").textContent = `${e.i + 1} de ${e.ids.length}`;
  $("[data-rma-barra]").style.width = `${Math.round((e.i / e.ids.length) * 100)}%`;
  $("[data-rma-foto]").innerHTML = A().fotoHTML(p, "ro-foto").replace(/ alt="[^"]*"/, ' alt=""');
  pintarIconos($("[data-rma-foto]"));
  if (f && D.Fotos) D.Fotos.url(f.id, "").then(u => { const img = e && e.ids[e.i] === p.id && $("[data-rma-foto] img"); if (u && img) img.src = u; });
  const puesta = e.hechas.has(p.id) ? e.hechas.get(p.id) || "" : p.marca || "";
  campo().value = puesta;
  $('[data-rma-h="ant"]').hidden = e.i === 0;
  alEscribir();
}
function alEscribir() {
  const p = D.una(e.ids[e.i]), v = campo().value;
  if (!p) return;
  const m = M.marca(v);
  $("[data-rma-nombre]").innerHTML = `${esc(M.nombreBase({ tipo: p.tipo, colores: p.colores }))}${m ? ` <b>${esc(m)}</b>` : ""}`;
  $("[data-rma-ok]").disabled = !m;
  $("[data-rma-chips]").innerHTML = M.sugerirMarcas(v, D.lista().filter(x => x.id !== p.id).concat([...e.hechas].filter(x => x[1]).map(([id, marca]) => ({ marca, grupo: (D.una(id) || {}).grupo }))), p.grupo, 8)
    .map(x => `<button type="button" class="lug-chip" data-rma-m="${esc(x)}">${esc(x)}</button>`).join("");
}
function guardar(marca) {
  const id = e.ids[e.i], m = marca == null ? null : M.marca(marca);
  D.ponerMarca(id, m).catch(x => A().fallo(x));
  e.hechas.set(id, m);
  if (e.una) {
    const p = D.una(id), h = hoja();
    h.cerrar();
    const RC = window.RopaCatalogo, nombre = m && p ? M.nombreBase({ tipo: p.tipo, colores: p.colores, marca: m }) : "";
    if (nombre && RC && RC.disponible()) A().aviso(`Listo: ahora se llama ${nombre}. ¿La busco en la tienda?`, () => RC.abrir(id), null, "Buscar");
    else A().aviso(nombre ? `Listo: ahora se llama ${nombre}.` : "Listo: no tiene marca.");
    return;
  }
  ir(1);
}
function ir(paso) {
  e.i += paso;
  if (e.i < 0) e.i = 0;
  if (e.i < e.ids.length) { pintar(); return; }
  const n = [...e.hechas.values()].filter(Boolean).length, h = hoja();
  h.volver = null;
  h.cerrar();
  if (n) A().aviso(n === 1 ? "Listo: 1 marca puesta." : `Listo: ${n} marcas puestas.`);
}

window.RopaMarcas = { avisoHTML, abrir, faltan };
})();
