// ---------- Perfumes: agregar, editar, calificar y anotar (D-169) ----------
// El "+" de la barra: Lo tengo · Lo probé · Lo quiero (y "Anotar que me puse
// uno"). El formulario (con foto, marca, concentración, familias, notas de
// salida, corazón y fondo, cuándo usarlo, lo de cada lista y, si quieres,
// calificarlo ahí mismo). Calificar: del 1 al 10 en cada aspecto (tocar de
// nuevo el mismo número la quita) y, si quieres, tu propia nota. Cuánto le
// queda al frasco. Cada vez que te lo pones: la fecha, la ocasión, cuánto
// duró, las rociadas, los cumplidos y un comentario. "Lo compré" (pasa a tu
// colección y, si quieres, a Finanzas), "Ya no lo tengo" (y volver a
// comprarlo) y "Volver a comprarlo" (a lo que quieres).
// "Buscar sus datos en internet" (D-170): con el nombre, la IA (por el
// puente) trae la foto, las notas, la reseña promedio de la comunidad, para
// qué clima, momento y ocasión es mejor y más; llena solo lo vacío y tú lo
// revisas antes de guardar.
(function () {
"use strict";
const M = window.PerfumesMotor, D = window.PerfumesDatos, A = () => window.PerfumesApp;
if (!M || !D || !window.Lectura || !document.getElementById("pf-app")) return;
const { esc } = window.Lectura;
const icono = n => `<span data-icon="${n}" aria-hidden="true"></span>`;
const err = campo => `<small class="lug-err" data-err="${campo}" hidden></small>`;
// Chips: radio (uno, obligatorio), check (varios) y uno (uno o ninguno: tocarlo de nuevo lo quita).
const radio = (nombre, v, t, sel) => `<label class="ro-op-chip"><input type="radio" name="${nombre}" value="${esc(v)}"${sel ? " checked" : ""}><span>${esc(t)}</span></label>`;
const check = (nombre, v, t, sel, hex) => `<label class="ro-op-chip"><input type="checkbox" name="${nombre}" value="${esc(v)}"${sel ? " checked" : ""}><span>${hex ? `<i class="ro-muestra pf-chip-punto" style="background:${esc(hex)}" aria-hidden="true"></i>` : ""}${esc(t)}</span></label>`;
const uno = (nombre, v, t, sel) => `<label class="ro-op-chip"><input type="checkbox" name="${nombre}" value="${esc(v)}" data-uno${sel ? " checked" : ""}><span>${esc(t)}</span></label>`;
// Un contador con − y + (rociadas, cumplidos, tu nota).
function contador(nombre, valor, o) {
  return `<div class="pf-paso" data-pf-paso="${nombre}" data-min="${o.min}" data-max="${o.max}" data-salto="${o.salto || 1}" data-inicio="${o.inicio}" data-v="${valor == null ? "" : valor}" role="group" aria-label="${esc(o.etiqueta)}">
    <button type="button" class="pf-paso-b" data-pf-menos aria-label="Menos ${esc(o.etiqueta.toLowerCase())}">−</button>
    <output class="pf-paso-v" aria-live="polite">${valor == null ? "—" : esc(M.notaTexto(valor))}</output>
    <button type="button" class="pf-paso-b" data-pf-mas aria-label="Más ${esc(o.etiqueta.toLowerCase())}">+</button></div>`;
}
const leerPaso = (raiz, nombre) => { const c = raiz.querySelector(`[data-pf-paso="${nombre}"]`); return c && c.dataset.v !== "" ? Number(c.dataset.v) : null; };
function moverPaso(caja, dir) {
  const min = Number(caja.dataset.min), max = Number(caja.dataset.max), salto = Number(caja.dataset.salto);
  const actual = caja.dataset.v === "" ? null : Number(caja.dataset.v);
  // Sin nada todavía: "+" empieza en lo de siempre y "−", en el mínimo.
  let v = actual == null ? (dir < 0 ? min : Number(caja.dataset.inicio)) : Math.round((actual + dir * salto) * 10) / 10;
  v = Math.max(min, Math.min(max, v));
  caja.dataset.v = String(v);
  caja.querySelector(".pf-paso-v").textContent = M.notaTexto(v);
  return v;
}
// Los clics comunes de las hojas: contadores y chips de "uno o ninguno".
function comunes(e) {
  const b = e.target.closest("[data-pf-menos], [data-pf-mas]");
  if (b) { moverPaso(b.closest("[data-pf-paso]"), b.hasAttribute("data-pf-mas") ? 1 : -1); return true; }
  return false;
}
function unoSolo(e) {
  const x = e.target;
  if (!x.matches || !x.matches("input[data-uno]") || !x.checked) return;
  const f = x.form || x.closest(".pf-hoja");
  f.querySelectorAll(`input[data-uno][name="${x.name}"]`).forEach(y => { if (y !== x) y.checked = false; });
}

// ---------- Calificar: del 1 al 10 en cada aspecto ----------
function escalaHTML(a, v) {
  return `<div class="pf-cal-fila${v == null ? " is-vacio" : ""}" data-aspecto="${a.id}">
    <div class="pf-cal-cabeza"><span class="pf-cal-n" id="pf-cal-${a.id}">${esc(a.nombre)}</span><span class="pf-cal-v" data-v>${v == null ? "Sin nota" : `${v}`}</span></div>
    <p class="pf-cal-q">${esc(a.pregunta)}</p>
    <div class="pf-escala" role="radiogroup" aria-labelledby="pf-cal-${a.id}">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(n => `<button type="button" role="radio" class="pf-esc${v != null && n <= v ? " is-lleno" : ""}${n === v ? " is-sel" : ""}" aria-checked="${n === v}" data-pf-n="${n}" aria-label="${n}${n === 1 ? ` (${esc(a.bajo.toLowerCase())})` : n === 10 ? ` (${esc(a.alto.toLowerCase())})` : ""}">${n}</button>`).join("")}</div>
    <div class="pf-cal-extremos" aria-hidden="true"><span>${esc(a.bajo)}</span><span>${esc(a.alto)}</span></div>
  </div>`;
}
function calificarHTML(cal, nota) {
  const prom = M.notaCalculada(cal);
  return `<div class="pf-cal" data-pf-cal>
    <p class="rd-nota pf-cal-ayuda">Califica lo que sepas. Toca el mismo número de nuevo para quitarlo.</p>
    ${M.ASPECTOS.map(a => escalaHTML(a, cal[a.id] != null ? cal[a.id] : null)).join("")}
    <div class="pf-cal-total">
      <p class="pf-cal-total-t">Nota: <b data-pf-total>${prom == null && nota == null ? "—" : esc(M.notaTexto(nota != null ? nota : prom))}</b> <span class="rd-nota" data-pf-total-de>${nota != null ? "(la tuya)" : prom != null ? "(el promedio; el olor pesa más)" : ""}</span></p>
      <label class="pf-check"><input type="checkbox" data-pf-mia${nota != null ? " checked" : ""}><span>Ponerle mi propia nota</span></label>
      <div class="pf-cal-mia" data-pf-mia-caja${nota != null ? "" : " hidden"}>${contador("mia", nota != null ? nota : null, { min: 1, max: 10, salto: 0.5, inicio: prom != null ? Math.round(prom * 2) / 2 : 7, etiqueta: "Tu nota" })}</div>
    </div>
  </div>`;
}
// Lo marcado en un bloque de calificar → { cal, nota }.
function leerCal(raiz) {
  const cal = {};
  raiz.querySelectorAll(".pf-cal-fila").forEach(f => {
    const sel = f.querySelector(".pf-esc.is-sel");
    if (sel) cal[f.dataset.aspecto] = Number(sel.dataset.pfN);
  });
  const mia = raiz.querySelector("[data-pf-mia]");
  return { cal, nota: mia && mia.checked ? leerPaso(raiz, "mia") : null };
}
// Tocar un número (o el mismo para quitarlo) y la nota de abajo, al día.
function clicCal(e, raiz) {
  const n = e.target.closest("[data-pf-n]");
  if (n) {
    const fila = n.closest(".pf-cal-fila");
    const v = Number(n.dataset.pfN);
    const yaEra = n.classList.contains("is-sel");
    fila.querySelectorAll(".pf-esc").forEach(b => {
      const k = Number(b.dataset.pfN);
      b.classList.toggle("is-sel", !yaEra && k === v);
      b.classList.toggle("is-lleno", !yaEra && k <= v);
      b.setAttribute("aria-checked", String(!yaEra && k === v));
    });
    fila.classList.toggle("is-vacio", yaEra);
    fila.querySelector("[data-v]").textContent = yaEra ? "Sin nota" : String(v);
    total(raiz);
    return true;
  }
  if (e.target.closest("[data-pf-paso='mia']") && comunes(e)) { total(raiz); return true; }
  return false;
}
// Con el teclado (en la compu): ← y → pasan de un número al otro.
function flechas(e) {
  const b = e.target.closest && e.target.closest(".pf-esc");
  if (!b || (e.key !== "ArrowRight" && e.key !== "ArrowLeft")) return false;
  const x = e.key === "ArrowRight" ? b.nextElementSibling : b.previousElementSibling;
  if (x) { e.preventDefault(); x.focus(); }
  return true;
}
function total(raiz) {
  const { cal, nota } = leerCal(raiz);
  const mia = raiz.querySelector("[data-pf-mia]");
  const prom = M.notaCalculada(cal);
  const v = mia && mia.checked ? nota : prom;
  raiz.querySelector("[data-pf-total]").textContent = v == null ? "—" : M.notaTexto(v);
  raiz.querySelector("[data-pf-total-de]").textContent = mia && mia.checked ? "(la tuya)" : prom != null ? "(el promedio; el olor pesa más)" : "";
}
function cambioCal(e, raiz) {
  if (!e.target.matches("[data-pf-mia]")) return false;
  const caja = raiz.querySelector("[data-pf-mia-caja]");
  caja.hidden = !e.target.checked;
  if (e.target.checked && leerPaso(raiz, "mia") == null) {
    const paso = caja.querySelector("[data-pf-paso]");
    const prom = M.notaCalculada(leerCal(raiz).cal);
    paso.dataset.inicio = String(prom != null ? Math.round(prom * 2) / 2 : 7);
    moverPaso(paso, 0);
  }
  total(raiz);
  return true;
}

// La hoja de calificar (desde la ficha).
function calificar(id, desde) {
  const p = D.una(id);
  if (!p) return;
  const h = A().hoja("pf-hoja-cal");
  h.mostrar(`Calificar ${p.nombre}`, `<form class="ro-form" novalidate>${calificarHTML(p.cal, p.nota)}
    <div class="ro-form-botones"><button type="button" class="lib-btn-sec" data-cerrar-hoja>Cancelar</button><button type="submit" class="lib-btn">Guardar</button></div></form>`, ".pf-esc.is-sel");
  if (desde) h.volver = desde;
  const raiz = h.el.querySelector("[data-pf-cal]");
  h.el.onclick = e => { clicCal(e, raiz); };
  h.el.onchange = e => { cambioCal(e, raiz); };
  h.el.onkeydown = flechas;
  h.el.onsubmit = e => {
    e.preventDefault();
    const { cal, nota } = leerCal(raiz);
    D.cambiar(id, { cal, nota }).catch(A().fallo);
    h.cerrar();
    const v = nota != null ? nota : M.notaCalculada(cal);
    A().aviso(v != null ? `${p.nombre}: ${M.notaTexto(v)} · ${M.notaPalabra(v)}.` : "Guardado.");
  };
}

// ---------- El "+" ----------
function agregar(desde) {
  const h = A().hoja("pf-hoja-mas");
  const hay = D.lista().some(p => p.estado === "tengo");
  h.mostrar("Agregar", `<div class="run-mas-opciones ro-mas-ops pf-mas-ops">
    <button type="button" class="run-mas-op" data-pf-nuevo="tengo"><span class="icon" data-icon="perfume"></span><span><b>Lo tengo</b><small>Un frasco, un decant o una muestra</small></span></button>
    <button type="button" class="run-mas-op" data-pf-nuevo="probado"><span class="icon" data-icon="star"></span><span><b>Lo probé</b><small>Lo oliste en una tienda o en alguien: califícalo</small></span></button>
    <button type="button" class="run-mas-op" data-pf-nuevo="quiero"><span class="icon" data-icon="gift"></span><span><b>Lo quiero</b><small>A tu lista de deseos</small></span></button>
    ${hay ? `<button type="button" class="run-mas-op" data-pf-anotar><span class="icon" data-icon="check"></span><span><b>Me puse uno</b><small>Anótalo en tu diario (hoy u otro día)</small></span></button>` : ""}
  </div>`);
  if (desde) h.volver = desde;
  h.el.onclick = e => {
    const b = e.target.closest("[data-pf-nuevo]");
    if (b) { h.cerrar(); setTimeout(() => nuevo(b.dataset.pfNuevo), 230); return; }
    if (e.target.closest("[data-pf-anotar]")) { h.cerrar(); setTimeout(() => uso(null, {}), 230); }
  };
}
document.addEventListener("click", e => {
  const b = e.target.closest("[data-perf-mas]");
  if (!b) return;
  e.preventDefault();
  agregar(b);
});

// ---------- El formulario de un perfume ----------
let datos = null, editando = null, fotoNueva = null, fotoVieja = null, alGuardar = null, guardando = false;
// La búsqueda con la IA: los datos que se están buscando, lo que llenó (para
// decírtelo) y lo que salió mal.
let buscando = null, iaHecho = null, iaError = "";
// La foto que encontró cuando el perfume ya tenía una (D-171): se ofrece; no se pone sola.
let fotoOferta = null;
const soltarOferta = () => { if (fotoOferta && D.Fotos) D.Fotos.borrar(fotoOferta.id).catch(() => {}); fotoOferta = null; };
const vacio = estado => ({
  estado, nombre: "", marca: "", concentracion: "", anio: "", perfumista: "", genero: "", familias: [],
  notas: { salida: [], corazon: [], fondo: [] }, clima: [], momento: [], ocasiones: [],
  formato: "frasco", ml: "", nivel: estado === "tengo" ? 100 : "", compra: estado === "tengo" ? "" : "", precio: "", tienda: "",
  prioridad: estado === "quiero" ? 2 : "", precioObjetivo: "", donde: "", probado: estado === "probado" ? D.hoy() : "", probadoDonde: "",
  comentario: "", fotos: [], cal: {}, nota: null
});
const s = v => (v == null ? "" : String(v));
function deP(p) {
  return {
    estado: p.estado, nombre: p.nombre, marca: p.marca, concentracion: p.concentracion, anio: s(p.anio), perfumista: p.perfumista, genero: p.genero,
    familias: p.familias.slice(), notas: { salida: p.notas.salida.slice(), corazon: p.notas.corazon.slice(), fondo: p.notas.fondo.slice() },
    clima: p.clima.slice(), momento: p.momento.slice(), ocasiones: p.ocasiones.slice(), formato: p.formato, ml: s(p.ml), nivel: p.nivel,
    compra: p.compra, precio: s(p.precio), tienda: p.tienda, prioridad: p.prioridad || "", precioObjetivo: s(p.precioObjetivo), donde: p.donde,
    probado: p.probado, probadoDonde: p.probadoDonde, comentario: p.comentario, fotos: p.fotos.slice(), cal: Object.assign({}, p.cal), nota: p.nota,
    // Lo que trajo la IA (si ya se buscó): se ve en el formulario y se guarda igual.
    ...(p.ia ? Object.fromEntries(M.DE_LA_COMUNIDAD.map(k => [k, Array.isArray(p[k]) ? p[k].slice() : p[k]])) : {})
  };
}
function nuevo(estado, prefill, despues) {
  editando = null; fotoNueva = null; fotoVieja = null; alGuardar = despues || null;
  buscando = null; iaHecho = null; iaError = ""; soltarOferta();
  datos = Object.assign(vacio(estado), prefill || {});
  formulario();
}
// o.buscar: abre y busca sus datos en internet enseguida (desde la ficha).
function editar(id, desde, o) {
  const p = D.una(id);
  if (!p) return;
  editando = id; fotoNueva = null; fotoVieja = null; alGuardar = null;
  buscando = null; iaHecho = null; iaError = ""; soltarOferta();
  datos = deP(p);
  formulario(desde);
  if (o && o.buscar) buscar();
}
const H = () => A().hoja("pf-hoja-form");
const TITULO = { tengo: "Nuevo en tu colección", probado: "Lo probaste", quiero: "Lo quieres", fuera: "Editar perfume" };
// Las marcas que ya usaste y las conocidas (para sugerir al escribir).
const MARCAS = ["Acqua di Parma", "Afnan", "Al Haramain", "Amouage", "Antonio Banderas", "Armaf", "Azzaro", "Burberry", "Byredo", "Bvlgari", "Calvin Klein",
  "Carolina Herrera", "Chanel", "Creed", "Davidoff", "Diptyque", "Dior", "Dolce & Gabbana", "Ésika", "Giorgio Armani", "Givenchy", "Guerlain", "Hermès",
  "Hugo Boss", "Initio", "Issey Miyake", "Jean Paul Gaultier", "Jo Malone", "Kenzo", "Kilian", "L'Bel", "Lacoste", "Lancôme", "Lattafa", "Le Labo",
  "Maison Francis Kurkdjian", "Maison Margiela", "Mancera", "Montale", "Montblanc", "Mugler", "Narciso Rodriguez", "Natura", "Nishane", "Paco Rabanne",
  "Parfums de Marly", "Prada", "Ralph Lauren", "Rasasi", "Tom Ford", "Tommy Hilfiger", "Valentino", "Versace", "Viktor & Rolf", "Xerjoff", "Yanbal",
  "Yves Saint Laurent", "Zara"];
function marcas() {
  const usadas = D.lista().map(p => p.marca).filter(Boolean);
  return [...new Set(usadas.concat(MARCAS))].sort((a, b) => a.localeCompare(b, "es", { sensitivity: "base" }));
}
function notasConocidas() {
  const usadas = D.lista().flatMap(p => M.todasLasNotas(p));
  const vistas = new Set();
  return usadas.concat(M.NOTAS.map(n => n[0])).filter(n => { const k = M.plano(n); if (vistas.has(k)) return false; vistas.add(k); return true; })
    .sort((a, b) => a.localeCompare(b, "es", { sensitivity: "base" }));
}
const PISOS = [["salida", "Salida", "lo primero que hueles"], ["corazon", "Corazón", "a los minutos"], ["fondo", "Fondo", "lo que queda horas después"]];
function pisoHTML(k) {
  return datos.notas[k].map((n, i) => `<span class="pf-nota-sel">${esc(n)}<button type="button" class="ro-quitar" data-pf-nota-quitar="${k}:${i}" aria-label="Quitar ${esc(n)}">${icono("close")}</button></span>`).join("")
    || `<span class="rd-nota pf-nota-nada">Ninguna todavía.</span>`;
}
// Lo de cada lista: tu frasco, dónde lo probaste o lo que quieres pagar.
function porEstadoHTML(d) {
  if (d.estado === "tengo" || d.estado === "fuera") return `
    <fieldset class="ro-campo"><legend>Formato</legend><div class="ro-opciones">${M.FORMATOS.map(([v, t]) => radio("formato", v, t, d.formato === v)).join("")}</div></fieldset>
    <div class="pf-dos"><label class="rd-campo">Tamaño (ml)<input class="lib-input" name="ml" inputmode="decimal" value="${esc(d.ml)}" placeholder="Ej.: 100">${err("ml")}</label>
      <label class="rd-campo">Precio (Bs)<input class="lib-input" name="precio" inputmode="decimal" value="${esc(d.precio)}">${err("precio")}</label></div>
    ${d.estado === "tengo" ? `<div class="ro-campo pf-nivel-campo"><span class="pf-etq">Cuánto le queda: <b data-pf-nivel-v>${d.nivel === "" || d.nivel == null ? "—" : `${d.nivel}\u00a0%`}</b></span>
      <div class="ro-opciones">${[100, 75, 50, 25, 10].map(n => uno("nivel", n, n === 100 ? "Lleno" : `${n}\u00a0%`, Number(d.nivel) === n)).join("")}</div>
      ${d.nivel !== "" && d.nivel != null && ![100, 75, 50, 25, 10].includes(Number(d.nivel)) ? `<small class="rd-nota">Ahora: ${esc(d.nivel)}\u00a0%. Elige otro o déjalo así.</small>` : ""}</div>` : ""}
    <div class="pf-dos"><label class="rd-campo">Cuándo lo compraste<input class="lib-input" type="date" name="compra" value="${esc(d.compra)}" max="${D.hoy()}"></label>
      <label class="rd-campo">Tienda<input class="lib-input" name="tienda" maxlength="60" value="${esc(d.tienda)}" autocomplete="off"></label></div>`;
  if (d.estado === "probado") return `
    <div class="pf-dos"><label class="rd-campo">Cuándo lo probaste<input class="lib-input" type="date" name="probado" value="${esc(d.probado)}" max="${D.hoy()}"></label>
      <label class="rd-campo">Dónde<input class="lib-input" name="probadoDonde" maxlength="60" value="${esc(d.probadoDonde)}" placeholder="Ej.: En una tienda" autocomplete="off"></label></div>`;
  return `
    <fieldset class="ro-campo"><legend>Prioridad</legend><div class="ro-opciones">${[3, 2, 1].map(n => radio("prioridad", n, M.PRIORIDADES[n], Number(d.prioridad) === n)).join("")}</div></fieldset>
    <label class="rd-campo">Precio que esperas pagar (Bs)<input class="lib-input" name="precioObjetivo" inputmode="decimal" value="${esc(d.precioObjetivo)}">${err("precioObjetivo")}</label>
    <label class="rd-campo">Dónde comprarlo (tienda o link)<input class="lib-input" name="donde" maxlength="120" value="${esc(d.donde)}" autocomplete="off" placeholder="Ej.: Una tienda o un link"></label>`;
}
function formulario(desde) {
  const d = datos;
  const foto = d.fotos[0];
  const sugeridas = M.familiasDeNotas([...d.notas.salida, ...d.notas.corazon, ...d.notas.fondo]).filter(f => !d.familias.includes(f));
  const html = `<form class="ro-form pf-form" novalidate>
    <div class="pf-form-foto">${foto ? `<span class="pf-form-img"><img src="${esc(foto.mini)}" data-foto="${esc(foto.id)}" alt="La foto del perfume"></span>` : ""}
      <label class="lib-btn-sec ro-cambiar-foto">${icono("camera")}${foto ? "Cambiar la foto" : "Poner una foto"}<input type="file" accept="image/*" class="lug-oculto" data-pf-foto aria-label="${foto ? "Cambiar la foto del perfume" : "Poner una foto del perfume"}"></label>
      ${foto ? `<button type="button" class="link-btn pf-foto-quitar" data-pf-foto-quitar>Quitar la foto</button>` : ""}</div>
    <p class="lib-error" data-pf-foto-error hidden></p>
    <label class="rd-campo">Nombre<input class="lib-input" name="nombre" maxlength="80" value="${esc(d.nombre)}" placeholder="Ej.: Bleu de Chanel" autocomplete="off" autocapitalize="words">${err("nombre")}</label>
    <label class="rd-campo">Marca<input class="lib-input" name="marca" maxlength="60" list="pf-marcas" value="${esc(d.marca)}" placeholder="Ej.: Chanel" autocomplete="off" autocapitalize="words"><datalist id="pf-marcas">${marcas().map(m => `<option value="${esc(m)}">`).join("")}</datalist></label>
    <div class="pf-ia" data-pf-ia>${iaHTML()}</div>
    <fieldset class="ro-campo"><legend>Concentración</legend><div class="ro-opciones">${M.CONCENTRACIONES.map(([v, , c]) => uno("concentracion", v, c, d.concentracion === v)).join("")}</div></fieldset>
    ${porEstadoHTML(d)}
    <fieldset class="ro-campo pf-notas-campo"><legend>Notas <small>(lo que dice la caja o la página del perfume)</small></legend>
      ${PISOS.map(([k, t, sub]) => `<div class="pf-nota-piso" data-piso="${k}"><p class="pf-piso-t">${t} <small>${sub}</small></p>
        <div class="pf-nota-chips" data-pf-notas="${k}">${pisoHTML(k)}</div>
        <div class="pf-nota-agregar"><input class="lib-input" list="pf-notas-lista" maxlength="40" placeholder="Agregar una nota" aria-label="Agregar una nota de ${t.toLowerCase()}" data-pf-nota-input="${k}" enterkeyhint="done" autocomplete="off">
          <button type="button" class="lib-btn-sec pf-nota-mas" data-pf-nota-mas="${k}" aria-label="Agregar a ${t.toLowerCase()}">${icono("plus")}</button></div></div>`).join("")}
      <datalist id="pf-notas-lista">${notasConocidas().map(n => `<option value="${esc(n)}">`).join("")}</datalist></fieldset>
    <fieldset class="ro-campo"><legend>Familias <small>(hasta 4)</small></legend>
      <p class="pf-sug-fam" data-pf-sug-fam${sugeridas.length ? "" : " hidden"}>${sugeridas.length ? `Por sus notas: ${esc(sugeridas.map(f => M.FAMILIA[f].nombre).join(", "))}. <button type="button" class="link-btn" data-pf-usar-fam>Marcarlas</button>` : ""}</p>
      <div class="ro-opciones">${M.FAMILIAS.map(f => check("familias", f.id, f.nombre, d.familias.includes(f.id), f.hex)).join("")}</div>${err("familias")}</fieldset>
    <fieldset class="ro-campo"><legend>Para qué clima</legend><div class="ro-opciones">${M.CLIMAS.map(([v, t]) => check("clima", v, t, d.clima.includes(v))).join("")}</div></fieldset>
    <fieldset class="ro-campo"><legend>¿De día o de noche?</legend><div class="ro-opciones">${M.MOMENTOS.map(([v, t]) => check("momento", v, t, d.momento.includes(v))).join("")}</div>
      <small class="rd-nota">Si no eliges el clima o el momento, uso lo de sus familias.</small></fieldset>
    <fieldset class="ro-campo"><legend>Para qué ocasiones</legend><div class="ro-opciones">${M.OCASIONES.map(([v, t]) => check("ocasiones", v, t, d.ocasiones.includes(v))).join("")}</div></fieldset>
    <details class="ro-mas pf-cal-det"${d.estado === "probado" && !editando ? " open" : ""}><summary>${editando ? "Tus calificaciones" : "Calificarlo ahora (si quieres)"}</summary>${calificarHTML(d.cal, d.nota)}</details>
    <details class="ro-mas"${d.anio || d.perfumista || d.genero || d.comentario ? " open" : ""}><summary>Más datos (si quieres)</summary>
      <div class="pf-dos"><label class="rd-campo">Año<input class="lib-input" name="anio" inputmode="numeric" maxlength="4" value="${esc(d.anio)}" placeholder="Ej.: 2010">${err("anio")}</label>
        <label class="rd-campo">Perfumista<input class="lib-input" name="perfumista" maxlength="80" value="${esc(d.perfumista)}" autocomplete="off"></label></div>
      <fieldset class="ro-campo"><legend>Hecho para</legend><div class="ro-opciones">${M.GENEROS.map(([v, t]) => uno("genero", v, t, d.genero === v)).join("")}</div></fieldset>
      <label class="rd-campo">Lo que piensas de él<textarea class="lib-input" name="comentario" rows="3" maxlength="600" placeholder="Ej.: Huele a limpio; ideal para la oficina">${esc(d.comentario)}</textarea></label>
    </details>
    <p class="lib-error" data-pf-resumen hidden></p>
    <p class="visually-hidden" role="status" aria-live="polite" data-pf-ia-voz></p>
    <div class="ro-form-botones"><button type="button" class="lib-btn-sec" data-cerrar-hoja>Cancelar</button><button type="submit" class="lib-btn">Guardar</button></div>
  </form>`;
  const h = H();
  h.mostrar(editando ? `Editar ${d.nombre}` : TITULO[d.estado], html, editando ? null : "[name=nombre]");
  if (desde) h.volver = desde;
  h.alCerrar = descartar;
  const panel = h.el.querySelector(".budget-sheet-panel");
  if (panel) panel.scrollTop = 0;
  const img = h.el.querySelector("img[data-foto]");
  if (img && D.Fotos) D.Fotos.url(img.dataset.foto).then(u => { if (u && img.isConnected) img.src = u; });
  h.el.onchange = alCambiar;
  h.el.oninput = e => { if (e.target.name) quitarError(e.target.name); };
  h.el.onclick = alClic;
  h.el.onkeydown = e => {
    if (flechas(e)) return;
    const inp = e.target.closest("[data-pf-nota-input]");
    if (inp && e.key === "Enter") { e.preventDefault(); agregarNota(inp.dataset.pfNotaInput); }
  };
  h.el.onsubmit = e => { e.preventDefault(); guardar(); };
}
const form = () => H().el.querySelector(".pf-form");
function quitarError(campo) { const m = form() && form().querySelector(`[data-err="${campo}"]`); if (m) { m.hidden = true; m.textContent = ""; } }
function ponerError(campo, texto) { const m = form() && form().querySelector(`[data-err="${campo}"]`); if (m) { m.hidden = false; m.textContent = texto; } }
// Lo escrito → datos (sin perder lo que no está en el formulario).
function leer() {
  const f = form();
  if (!f) return datos;
  const v = n => (f.elements[n] && f.elements[n].value != null ? String(f.elements[n].value) : null);
  const marcadas = n => [...f.querySelectorAll(`input[name="${n}"]:checked`)].map(x => x.value);
  const una = n => (f.querySelector(`input[name="${n}"]:checked`) || {}).value || "";
  const numTxt = n => (v(n) == null ? datos[n] : v(n).replace(",", ".").trim());
  const nivelSel = una("nivel");
  Object.assign(datos, {
    nombre: M.mayus(v("nombre").trim()), marca: M.mayus(v("marca").trim()), concentracion: una("concentracion"),
    familias: marcadas("familias"), clima: marcadas("clima"), momento: marcadas("momento"), ocasiones: marcadas("ocasiones"),
    anio: numTxt("anio"), perfumista: (v("perfumista") || "").trim(), genero: una("genero"), comentario: (v("comentario") || "").trim()
  });
  if (datos.estado === "tengo" || datos.estado === "fuera") {
    Object.assign(datos, { formato: una("formato") || "frasco", ml: numTxt("ml"), precio: numTxt("precio"), compra: v("compra") || "", tienda: (v("tienda") || "").trim() });
    if (datos.estado === "tengo" && nivelSel) datos.nivel = Number(nivelSel);
  } else if (datos.estado === "probado") Object.assign(datos, { probado: v("probado") || "", probadoDonde: (v("probadoDonde") || "").trim() });
  else Object.assign(datos, { prioridad: Number(una("prioridad")) || "", precioObjetivo: numTxt("precioObjetivo"), donde: (v("donde") || "").trim() });
  const c = leerCal(f.querySelector("[data-pf-cal]"));
  datos.cal = c.cal; datos.nota = c.nota;
  return datos;
}
function alCambiar(e) {
  unoSolo(e);
  const f = form();
  if (e.target.matches("[data-pf-foto]")) { ponerFoto(e.target); return; }
  if (f && cambioCal(e, f.querySelector("[data-pf-cal]"))) return;
  if (e.target.name === "familias") {
    const marcadas = f.querySelectorAll('input[name="familias"]:checked');
    if (marcadas.length > 4) { e.target.checked = false; ponerError("familias", "Hasta 4 familias: quita una para marcar otra."); }
    else quitarError("familias");
  }
  if (e.target.name === "nivel") {
    const sel = f.querySelector('input[name="nivel"]:checked');
    f.querySelector("[data-pf-nivel-v]").textContent = sel ? `${sel.value}\u00a0%` : (datos.nivel === "" || datos.nivel == null ? "—" : `${datos.nivel}\u00a0%`);
  }
}
function alClic(e) {
  const f = form();
  if (!f) return;
  if (clicCal(e, f.querySelector("[data-pf-cal]"))) return;
  if (e.target.closest("[data-pf-buscar]")) { buscar(); return; }
  if (e.target.closest("[data-pf-usar-foto]")) { usarOferta(); return; }
  const mas = e.target.closest("[data-pf-nota-mas]");
  if (mas) { agregarNota(mas.dataset.pfNotaMas); return; }
  const q = e.target.closest("[data-pf-nota-quitar]");
  if (q) {
    const [k, i] = q.dataset.pfNotaQuitar.split(":");
    leer();
    datos.notas[k].splice(Number(i), 1);
    pintarPiso(k);
    const inp = f.querySelector(`[data-pf-nota-input="${k}"]`);
    if (inp) inp.focus();
    return;
  }
  if (e.target.closest("[data-pf-usar-fam]")) {
    leer();
    const sug = M.familiasDeNotas(M.todasLasNotas(datos)).filter(x => !datos.familias.includes(x));
    sug.forEach(x => { if (datos.familias.length < 4) { datos.familias.push(x); const c = f.querySelector(`input[name="familias"][value="${x}"]`); if (c) c.checked = true; } });
    actualizarSugerencia();
    return;
  }
  if (e.target.closest("[data-pf-foto-quitar]")) {
    leer();
    if (fotoNueva) { D.Fotos && D.Fotos.borrar(fotoNueva.id).catch(() => {}); fotoNueva = null; }
    else if (datos.fotos[0]) fotoVieja = datos.fotos[0];
    datos.fotos = [];
    formulario();
  }
}
function agregarNota(k) {
  const f = form();
  const inp = f && f.querySelector(`[data-pf-nota-input="${k}"]`);
  if (!inp) return;
  const t = M.mayus(inp.value.replace(/\s+/g, " ").trim().slice(0, 40));
  // Varias de una vez, separadas por coma ("Bergamota, Limón").
  const nuevas = t.split(/\s*[,;]\s*/).map(x => M.mayus(x)).filter(Boolean);
  if (!nuevas.length) { inp.focus(); return; }
  nuevas.forEach(n => {
    if (datos.notas[k].length < 15 && !datos.notas[k].some(x => M.plano(x) === M.plano(n))) datos.notas[k].push(n);
  });
  inp.value = "";
  pintarPiso(k);
  actualizarSugerencia();
  inp.focus();
}
function pintarPiso(k) {
  const caja = form() && form().querySelector(`[data-pf-notas="${k}"]`);
  if (!caja) return;
  caja.innerHTML = pisoHTML(k);
  if (typeof renderIcons === "function") renderIcons(caja);
}
function actualizarSugerencia() {
  const f = form();
  const p = f && f.querySelector("[data-pf-sug-fam]");
  if (!p) return;
  const marcadas = [...f.querySelectorAll('input[name="familias"]:checked')].map(x => x.value);
  const sug = M.familiasDeNotas(M.todasLasNotas(datos)).filter(x => !marcadas.includes(x));
  p.hidden = !sug.length;
  p.innerHTML = sug.length ? `Por sus notas: ${esc(sug.map(x => M.FAMILIA[x].nombre).join(", "))}. <button type="button" class="link-btn" data-pf-usar-fam>Marcarlas</button>` : "";
}
// La foto: se achica en el teléfono y se guarda como borrador hasta que guardes.
function ponerFoto(inp) {
  const archivo = inp.files && inp.files[0];
  inp.value = "";
  if (!archivo || !D.Fotos) return;
  leer();
  const caja = form().querySelector("[data-pf-foto-error]");
  D.Fotos.preparar(archivo, "borrador").then(reg => D.Fotos.guardar(reg).then(() => reg, () => reg)).then(reg => {
    if (fotoNueva) D.Fotos.borrar(fotoNueva.id).catch(() => {});
    else if (datos.fotos[0]) fotoVieja = datos.fotos[0];
    fotoNueva = reg;
    datos.fotos = [{ id: reg.id, mini: reg.mini, ancho: reg.ancho, alto: reg.alto }];
    formulario();
  }).catch(e => { if (caja) { caja.hidden = false; caja.textContent = (e && e.message) || "No pude leer esa foto."; } });
}
// Al cerrar sin guardar: la foto nueva se borra del teléfono.
function descartar() {
  buscando = null;
  soltarOferta();
  if (guardando) return;
  if (fotoNueva && D.Fotos) D.Fotos.borrar(fotoNueva.id).catch(() => {});
  fotoNueva = null; fotoVieja = null;
}
function guardar() {
  const d = leer();
  const f = form();
  ["nombre", "anio", "ml", "precio", "precioObjetivo"].forEach(quitarError);
  const e = M.validar({ nombre: d.nombre, anio: d.anio === "" ? null : Number(d.anio), ml: d.ml === "" ? null : Number(d.ml), precio: d.precio === "" ? null : Number(d.precio), precioObjetivo: d.precioObjetivo === "" ? null : Number(d.precioObjetivo) });
  const resumen = f.querySelector("[data-pf-resumen]");
  if (e) {
    const campo = /nombre/.test(e) ? "nombre" : /año/.test(e) ? "anio" : /ml/.test(e) ? "ml" : d.estado === "quiero" ? "precioObjetivo" : "precio";
    ponerError(campo, e);
    resumen.hidden = false; resumen.textContent = e;
    const inp = f.elements[campo];
    if (inp) { const det = inp.closest("details"); if (det) det.open = true; inp.focus(); }
    return;
  }
  resumen.hidden = true;
  const id = editando;
  const vieja = fotoVieja;
  // Sin esperar a la nube (sin internet, se sube sola después).
  const nuevoId = id || D.nuevoId();
  D.guardar(id, d, id ? null : nuevoId).catch(A().fallo);
  guardando = true;
  fotoNueva = null; fotoVieja = null;
  H().cerrar();
  guardando = false;
  if (vieja && D.Fotos) D.Fotos.borrar(vieja.id).catch(() => {});
  if (id) { A().aviso(`Guardaste ${d.nombre}.`); return; }
  const donde = { tengo: "a tu colección", probado: "a los que probaste", quiero: "a lo que quieres" }[d.estado];
  A().aviso(`${d.nombre}: agregado ${donde}.`);
  if (alGuardar) { const f2 = alGuardar; alGuardar = null; f2(nuevoId, d); }
  else location.hash = `perf-ficha/${encodeURIComponent(nuevoId)}`;
  // Una compra de estos días: ¿la pasas a Finanzas?
  const dias = d.compra ? M.diasEntre(d.compra, D.hoy()) : null;
  if (d.estado === "tengo" && Number(d.precio) > 0 && dias != null && dias >= 0 && dias <= 7) setTimeout(() => ofrecerFinanzas(d.nombre, Number(d.precio), d.compra), 400);
}

// ---------- Sus datos de internet, con la IA (D-170) ----------
const IA = () => window.RopaIA;
// Lista y con internet (sin internet, lo avisa en vez del botón).
const sinRed = () => !!(IA() && IA().sinInternet && IA().sinInternet());
const puedeIA = () => !!(IA() && IA().perfumes && IA().perfumes()) && !sinRed();
const usd = v => (v < 0.01 ? "menos de US$\u00a00,01" : `US$\u00a0${v.toFixed(2).replace(".", ",")}`);
// Lo que dice la comunidad (lo que trajo la IA), en corto.
function comunidadMini(d) {
  const c = d.comunidad;
  const dura = M.nombreDe(M.DURACIONES, d.duracionComunidad), estela = M.nombreDe(M.ESTELAS, d.estelaComunidad);
  const sims = M.similaresDe({ similares: d.similares, parecidos: d.parecidos }).map(x => x.nombre);
  if (!c && !dura && !estela && !d.situacion && !sims.length) return "";
  const de = c ? [M.votosTexto(c), c.fuente ? `en ${c.fuente}` : ""].filter(Boolean).join(" ") : "";
  return `<div class="pf-com-mini">
    <p class="pf-com-mini-t">Lo que dice la comunidad</p>
    ${c ? `<p><b class="pf-com-mini-v">${esc(M.comunidadTexto(c))}</b>${de ? ` <span class="rd-nota">(${esc(de)})</span>` : ""}</p>` : ""}
    ${dura || estela ? `<p class="rd-nota">${esc([dura ? `Dura: ${dura.toLowerCase()}` : "", estela ? `Estela: ${estela.toLowerCase()}` : ""].filter(Boolean).join(" · "))}</p>` : ""}
    ${d.situacion ? `<p class="rd-nota">${esc(d.situacion)}</p>` : ""}
    ${sims.length ? `<p class="rd-nota">Se parece a: ${esc(A().lista(sims))}.</p>` : ""}
  </div>`;
}
// La caja debajo del nombre y la marca: el botón, "Buscando…", lo que llenó o lo que salió mal.
function iaHTML() {
  const d = datos;
  if (!d) return "";
  const partes = [];
  if (iaHecho) partes.push(`<p class="ro-ia-aviso">${icono("sparkle")}Lo llenó la IA con lo que encontró en internet: revísalo antes de guardar.</p>
    <p class="rd-nota pf-ia-detalle">${iaHecho.llenos.length ? `Puso ${esc(A().lista(iaHecho.llenos))}.` : "Lo tuyo ya estaba completo: solo trajo lo de la comunidad."}${iaHecho.sinFoto ? " No encontré una foto segura de este perfume: ponle una tú." : ""}${iaHecho.costo != null ? ` Esta búsqueda costó ${esc(usd(iaHecho.costo))}.` : ""}</p>`);
  if (fotoOferta) partes.push(`<div class="pf-ia-oferta"><span class="pf-ia-oferta-img"><img src="${esc(fotoOferta.mini)}" alt="La foto del frasco que encontré"></span>
    <div><p class="rd-nota">Encontré esta foto del frasco. ¿La usas en vez de la que tiene?</p><button type="button" class="lib-btn-sec pf-ia-btn" data-pf-usar-foto>Usar esta foto</button></div></div>`);
  partes.push(comunidadMini(d));
  if (buscando === d) partes.push(`<p class="pf-ia-espera"><span class="rsp-rueda rsp-rueda-chica" aria-hidden="true"></span><span>Buscando «${esc(d.nombre)}» en internet… Puede tardar un minuto.</span></p>`);
  else if (puedeIA()) partes.push(`<button type="button" class="lib-btn-sec lib-btn-ancho pf-ia-btn" data-pf-buscar>${icono("sparkle")}${d.ia ? "Buscar de nuevo en internet" : "Buscar sus datos en internet"}</button>
    ${d.ia || iaHecho ? "" : `<small class="rd-nota">Con el nombre (y la marca, si la sabes), la IA trae la foto, las notas, la reseña promedio y para qué es mejor.</small>`}`);
  else if (sinRed()) partes.push(`<p class="rd-nota">Sin internet: para buscar sus datos hace falta conexión.</p>`);
  if (iaError) partes.push(`<p class="lib-error">${esc(iaError)}</p>`);
  return partes.join("");
}
function pintarIA() {
  const caja = form() && form().querySelector("[data-pf-ia]");
  if (!caja) return;
  caja.innerHTML = iaHTML();
  if (typeof renderIcons === "function") renderIcons(caja);
}
// Lo que se lee en voz alta (VoiceOver) mientras busca y cuando termina.
function anunciar(texto) {
  const v = form() && form().querySelector("[data-pf-ia-voz]");
  if (v) { v.textContent = ""; setTimeout(() => { if (v.isConnected) v.textContent = texto; }, 60); }
}
// La foto que trajo (base64) → un archivo, como si la hubieras elegido.
function blobDe(f) {
  const bin = atob(f.datos);
  const u8 = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
  return new Blob([u8], { type: f.tipo || "image/jpeg" });
}
function buscar() {
  if (buscando || !form()) return;
  leer();
  const d = datos;
  iaError = "";
  if (d.nombre.replace(/\s+/g, "").length < 2) {
    ponerError("nombre", "Escribe el nombre del perfume para buscarlo.");
    const inp = form().elements.nombre;
    if (inp) inp.focus();
    return;
  }
  if (!puedeIA()) { iaError = sinRed() ? "Sin internet: para buscar hace falta conexión." : "La IA no está disponible ahora."; pintarIA(); return; }
  buscando = d;
  pintarIA();
  anunciar(`Buscando ${d.nombre} en internet. Puede tardar un minuto.`);
  IA().perfume({ nombre: d.nombre, marca: d.marca, concentracion: d.concentracion })
    .then(r => traer(d, r))
    .catch(e => {
      if (datos !== d) return;
      buscando = null;
      const costo = e && e.datos && typeof e.datos.costo === "number" ? e.datos.costo : null;
      iaError = ((e && e.message) || "La IA no pudo. Intenta de nuevo.") + (costo != null ? ` (Esta búsqueda costó ${usd(costo)}.)` : "");
      if (datos === d && H().abierta()) { pintarIA(); anunciar(iaError); }
    });
}
// Lo que contestó → el formulario (solo lo vacío) y, si no tiene, la foto.
async function traer(d, r) {
  const sigue = () => buscando === d && datos === d && H().abierta();
  if (!sigue()) return;
  let reg = null;
  if (r && r.foto && r.foto.datos && D.Fotos) {
    try {
      reg = await D.Fotos.preparar(blobDe(r.foto), "borrador");
      await D.Fotos.guardar(reg).catch(() => {});
    } catch (e) { reg = null; }
  }
  if (!sigue()) { if (reg) D.Fotos.borrar(reg.id).catch(() => {}); return; }
  buscando = null;
  leer();
  const { cambios, llenos } = M.rellenar(datos, M.deInternet(r, D.hoy()));
  if ("anio" in cambios) cambios.anio = cambios.anio == null ? "" : String(cambios.anio);
  Object.assign(datos, cambios);
  soltarOferta();
  if (reg && !datos.fotos.length) {
    fotoNueva = reg;
    datos.fotos = [{ id: reg.id, mini: reg.mini, ancho: reg.ancho, alto: reg.alto }];
    llenos.unshift("la foto");
  } else if (reg) fotoOferta = reg;
  iaHecho = { llenos, sinFoto: !reg && !datos.fotos.length, costo: r && typeof r.costo === "number" ? r.costo : null };
  formulario();
  anunciar(`Listo: lo llenó la IA. ${llenos.length ? `Puso ${A().lista(llenos)}.` : ""} Revísalo antes de guardar.`);
}
// "Usar esta foto": la que encontró pasa a ser la del perfume (la de antes se borra al guardar).
function usarOferta() {
  if (!fotoOferta) return;
  leer();
  const reg = fotoOferta;
  fotoOferta = null;
  if (fotoNueva) D.Fotos.borrar(fotoNueva.id).catch(() => {});
  else if (datos.fotos[0]) fotoVieja = datos.fotos[0];
  fotoNueva = reg;
  datos.fotos = [{ id: reg.id, mini: reg.mini, ancho: reg.ancho, alto: reg.alto }];
  if (iaHecho) iaHecho.llenos = ["la foto"].concat(iaHecho.llenos.filter(x => x !== "la foto"));
  formulario();
  anunciar("Listo: le puse la foto que encontré.");
}
if (IA() && IA().alCambiar) IA().alCambiar(() => { if (datos && !buscando && H().abierta()) pintarIA(); });

// ---------- Cuánto le queda ----------
function nivel(id, desde) {
  const p = D.una(id);
  if (!p) return;
  const h = A().hoja("pf-hoja-nivel");
  const v0 = p.nivel == null ? 100 : p.nivel;
  h.mostrar(`Cuánto le queda`, `<form class="ro-form" novalidate>
    <p class="rd-nota">Mira el frasco a contraluz. Toca una opción o ajústalo de a 5 %.</p>
    <div class="pf-nivel-grande"><span class="pf-nivel-barra" aria-hidden="true"><i data-pf-nivel-i style="width:${v0}%"></i></span></div>
    ${contador("nivel", v0, { min: 0, max: 100, salto: 5, inicio: v0, etiqueta: "Lo que queda (%)" })}
    <div class="ro-opciones pf-nivel-ops">${[[100, "Lleno"], [75, "¾"], [50, "La mitad"], [25, "¼"], [10, "Casi nada"]].map(([n, t]) => `<button type="button" class="lug-chip" data-pf-nivel="${n}">${t}</button>`).join("")}</div>
    <div class="ro-form-botones"><button type="button" class="lib-btn-sec" data-cerrar-hoja>Cancelar</button><button type="submit" class="lib-btn">Guardar</button></div></form>`, "[data-pf-mas]");
  if (desde) h.volver = desde;
  const pintar = v => {
    const c = h.el.querySelector("[data-pf-paso]");
    c.dataset.v = String(v);
    c.querySelector(".pf-paso-v").textContent = `${v}`;
    h.el.querySelector("[data-pf-nivel-i]").style.width = `${v}%`;
  };
  pintar(v0);
  h.el.onclick = e => {
    const b = e.target.closest("[data-pf-nivel]");
    if (b) { pintar(Number(b.dataset.pfNivel)); return; }
    if (comunes(e)) pintar(leerPaso(h.el, "nivel"));
  };
  h.el.onsubmit = e => {
    e.preventDefault();
    const v = leerPaso(h.el, "nivel");
    D.cambiar(id, { nivel: v }).catch(A().fallo);
    h.cerrar();
    A().aviso(v === 0 ? `${p.nombre}: se terminó. Si ya no lo tienes, toca «Ya no lo tengo».` : `${p.nombre}: le queda ${v}\u00a0%.`);
  };
}

// ---------- Cada vez que te lo pones ----------
// usoId: editar ese; si no, uno nuevo con prefill { perfumeId, fecha, ocasion }.
const HORAS = [2, 4, 6, 8, 10, 12];
function uso(usoId, prefill, desde) {
  const u = usoId ? D.uso(usoId) : null;
  if (usoId && !u) return;
  const d = Object.assign({ perfumeId: "", fecha: D.hoy(), ocasion: "", horas: null, rociadas: null, cumplidos: null, comentario: "" }, u || prefill || {});
  const tengo = D.lista().filter(p => p.estado === "tengo" || p.id === d.perfumeId).sort((a, b) => a.nombre.localeCompare(b.nombre, "es", { sensitivity: "base" }));
  if (!tengo.length) { A().aviso("Primero agrega un perfume a tu colección."); return; }
  // El de un perfume que ya borraste sigue siendo de ese (no se pasa a otro).
  const fijo = d.perfumeId ? (D.una(d.perfumeId) || (u ? { id: d.perfumeId, nombre: "Un perfume que borraste", fotos: [], familias: [] } : null)) : null;
  if (d.rociadas == null && !u) { const ult = D.usos().find(x => x.perfumeId === d.perfumeId && x.rociadas); if (ult) d.rociadas = ult.rociadas; }
  const horasSel = d.horas == null ? null : HORAS.reduce((a, b) => (Math.abs(b - d.horas) < Math.abs(a - d.horas) ? b : a));
  const h = A().hoja("pf-hoja-uso");
  h.mostrar(u ? "Cómo te fue" : "Me puse un perfume", `<form class="ro-form pf-uso-form" novalidate>
    ${fijo ? `<p class="pf-uso-perfume">${A().fotoHTML(fijo, "ro-foto pf-uso-foto")}<b>${esc(fijo.nombre)}</b></p>`
      : `<label class="rd-campo">Perfume<select class="lib-input" name="perfumeId">${tengo.map(p => `<option value="${esc(p.id)}"${p.id === d.perfumeId ? " selected" : ""}>${esc(p.nombre)}${p.marca ? ` · ${esc(p.marca)}` : ""}</option>`).join("")}</select></label>`}
    <label class="rd-campo">Fecha<input class="lib-input" type="date" name="fecha" value="${esc(d.fecha)}" max="${D.hoy()}">${err("fecha")}</label>
    <fieldset class="ro-campo"><legend>Ocasión</legend><div class="ro-opciones">${M.OCASIONES.map(([v, t]) => uno("ocasion", v, t, d.ocasion === v)).join("")}</div></fieldset>
    <fieldset class="ro-campo"><legend>¿Cuánto te duró?</legend><div class="ro-opciones">${HORAS.map(n => uno("horas", n, n === 12 ? "12 h o más" : `${n} h`, horasSel === n)).join("")}</div></fieldset>
    <div class="pf-dos">
      <div class="ro-campo"><span class="pf-etq">Rociadas</span>${contador("rociadas", d.rociadas, { min: 1, max: 30, salto: 1, inicio: 4, etiqueta: "Rociadas" })}</div>
      <div class="ro-campo"><span class="pf-etq">Cumplidos</span>${contador("cumplidos", d.cumplidos, { min: 0, max: 99, salto: 1, inicio: 1, etiqueta: "Cumplidos" })}</div>
    </div>
    <label class="rd-campo">Comentario<textarea class="lib-input" name="comentario" rows="2" maxlength="300" placeholder="Ej.: Me preguntaron cuál era">${esc(d.comentario)}</textarea></label>
    <div class="ro-form-botones">${u ? `<button type="button" class="lib-btn-peligro" data-pf-uso-borrar>${icono("trash")}Borrar</button>` : `<button type="button" class="lib-btn-sec" data-cerrar-hoja>Cancelar</button>`}<button type="submit" class="lib-btn">Guardar</button></div>
  </form>`, u ? null : "[name=perfumeId]");
  if (desde) h.volver = desde;
  h.el.onchange = unoSolo;
  h.el.onclick = e => {
    if (comunes(e)) return;
    if (e.target.closest("[data-pf-uso-borrar]")) {
      const doc = D.usoCrudo(u.id);
      D.borrarUso(u.id).catch(A().fallo);
      h.cerrar();
      A().aviso("Lo borraste de tu diario.", () => D.restaurarUso(u.id, doc).catch(A().fallo));
    }
  };
  h.el.onsubmit = e => {
    e.preventDefault();
    const f = h.el.querySelector("form");
    const fecha = f.elements.fecha.value;
    if (!fecha || fecha > D.hoy()) { const m = f.querySelector('[data-err="fecha"]'); m.hidden = false; m.textContent = "Elige una fecha de hoy o de antes."; return; }
    const horas = (f.querySelector('input[name="horas"]:checked') || {}).value;
    const nuevo = {
      perfumeId: fijo ? fijo.id : f.elements.perfumeId.value, fecha,
      ocasion: (f.querySelector('input[name="ocasion"]:checked') || {}).value || "",
      horas: horas ? (u && u.horas != null && horasSel === Number(horas) ? u.horas : Number(horas)) : null,
      rociadas: leerPaso(f, "rociadas"), cumplidos: leerPaso(f, "cumplidos"), comentario: f.elements.comentario.value
    };
    (u ? D.editarUso(u.id, nuevo) : D.anotar(nuevo)).catch(A().fallo);
    h.cerrar();
    const p = D.una(nuevo.perfumeId);
    A().aviso(u ? "Guardado en tu diario." : `Anotado: ${p ? p.nombre : "tu perfume"}, ${M.fechaCorta(fecha, D.hoy()).toLowerCase()}.`);
  };
}

// ---------- Lo compré (de lo que quieres o probaste) ----------
function comprar(id, desde) {
  const p = D.una(id);
  if (!p) return;
  const h = A().hoja("pf-hoja-compre");
  const tienda = /^https?:\/\//i.test(p.donde) ? "" : p.donde;
  h.mostrar("¡Lo compraste!", `<form class="ro-form" novalidate>
    <p class="rd-nota">${esc(p.nombre)} pasa a tu colección con tus notas y calificaciones.</p>
    <fieldset class="ro-campo"><legend>Formato</legend><div class="ro-opciones">${M.FORMATOS.map(([v, t]) => radio("formato", v, t, v === "frasco")).join("")}</div></fieldset>
    <div class="pf-dos"><label class="rd-campo">Tamaño (ml)<input class="lib-input" name="ml" inputmode="decimal" placeholder="Ej.: 100">${err("ml")}</label>
      <label class="rd-campo">Lo que pagaste (Bs)<input class="lib-input" name="precio" inputmode="decimal" value="${p.precioObjetivo != null ? esc(String(p.precioObjetivo)) : ""}">${err("precio")}</label></div>
    <div class="pf-dos"><label class="rd-campo">Cuándo<input class="lib-input" type="date" name="compra" value="${D.hoy()}" max="${D.hoy()}"></label>
      <label class="rd-campo">Tienda<input class="lib-input" name="tienda" maxlength="60" value="${esc(tienda.slice(0, 60))}" autocomplete="off"></label></div>
    <div class="ro-form-botones"><button type="button" class="lib-btn-sec" data-cerrar-hoja>Cancelar</button><button type="submit" class="lib-btn">Guardar</button></div></form>`, "[name=ml]");
  if (desde) h.volver = desde;
  h.el.onsubmit = e => {
    e.preventDefault();
    const f = h.el.querySelector("form");
    const n = x => { const t = String(f.elements[x].value || "").replace(",", ".").trim(); return t === "" ? null : Number(t); };
    const ml = n("ml"), precio = n("precio");
    const er = M.validar({ nombre: p.nombre, ml, precio });
    if (er) { const campo = /ml/.test(er) ? "ml" : "precio"; const m = f.querySelector(`[data-err="${campo}"]`); m.hidden = false; m.textContent = er; f.elements[campo].focus(); return; }
    const compra = f.elements.compra.value || D.hoy();
    const cambios = { estado: "tengo", formato: (f.querySelector('input[name="formato"]:checked') || {}).value || "frasco", nivel: 100, compra, comprado: D.hoy(), tienda: M.mayus(f.elements.tienda.value.trim().slice(0, 60)) };
    if (ml != null) cambios.ml = Math.round(ml * 10) / 10;
    if (precio != null) cambios.precio = Math.round(precio * 100) / 100;
    D.cambiar(id, cambios).catch(A().fallo);
    h.cerrar();
    A().aviso(`¡${p.nombre} ya está en tu colección!`);
    if (precio > 0) setTimeout(() => ofrecerFinanzas(p.nombre, precio, compra), 400);
  };
}
// ---------- ¿Lo pasas a Finanzas? (solo si confirmas) ----------
function ofrecerFinanzas(nombre, precio, fecha) {
  if (!window.FinanzasNuevo) return;
  const h = A().hoja("pf-hoja-fin");
  h.mostrar("¿Lo pasas a Finanzas?", `<div class="lug-fin">
    <p>Pagaste <strong class="an-num">${esc(A().plata(precio))}</strong> por «${esc(nombre)}».</p>
    <p class="lib-ayuda">Se abre la hoja de Finanzas ya llena (Higiene y fragancias): elige la cartera y toca Guardar. Si no, no se anota nada.</p>
    <button type="button" class="lib-btn lib-btn-ancho" data-fin="si">Agregar a Finanzas</button>
    <button type="button" class="lib-btn-sec lib-btn-ancho" data-fin="no">Ahora no</button>
  </div>`, '[data-fin="si"]');
  h.el.onclick = e => {
    const b = e.target.closest("[data-fin]");
    if (!b) return;
    h.cerrar();
    if (b.dataset.fin === "si") setTimeout(() => window.FinanzasNuevo.gasto({ montoCent: Math.round(precio * 100), fecha, nota: `Perfume: ${nombre}`, categoria: "higiene" }), 230);
  };
}

// ---------- Ya no lo tengo ----------
function fuera(id, desde) {
  const p = D.una(id);
  if (!p) return;
  const h = A().hoja("pf-hoja-fuera");
  const bueno = (M.nota(p) || 0) >= 7;
  h.mostrar("Ya no lo tengo", `<form class="ro-form" novalidate>
    <fieldset class="ro-campo"><legend>¿Qué pasó?</legend><div class="ro-opciones">${M.MOTIVOS_FUERA.map(([v, t]) => radio("motivo", v, t, v === "termine")).join("")}</div></fieldset>
    <label class="pf-check"><input type="checkbox" name="recomprar"${bueno ? " checked" : ""}><span>Agregarlo a lo que quiero (para volver a comprarlo)</span></label>
    <p class="rd-nota">Su historial, tus notas y tus calificaciones quedan guardados.</p>
    <div class="ro-form-botones"><button type="button" class="lib-btn-sec" data-cerrar-hoja>Cancelar</button><button type="submit" class="lib-btn">Guardar</button></div></form>`, 'input[name="motivo"]:checked');
  if (desde) h.volver = desde;
  h.el.onsubmit = e => {
    e.preventDefault();
    const f = h.el.querySelector("form");
    const motivo = (f.querySelector('input[name="motivo"]:checked') || {}).value || "otro";
    const cambios = { estado: "fuera", fueraFecha: D.hoy(), fueraMotivo: motivo };
    if (motivo === "termine") cambios.nivel = 0;
    D.cambiar(id, cambios).catch(A().fallo);
    h.cerrar();
    const deshacer = () => D.cambiar(id, { estado: p.estado, fueraFecha: null, fueraMotivo: null, nivel: p.nivel }).catch(A().fallo);
    if (f.elements.recomprar.checked) recomprar(id, deshacer);
    else A().aviso(`${p.nombre} salió de tu colección.`, deshacer);
  };
}
// Una copia en lo que quieres (con tus notas y calificaciones).
function recomprar(id, deshacerAntes) {
  const p = D.una(id);
  if (!p) return;
  const ya = D.lista().find(x => x.estado === "quiero" && M.plano(x.nombre) === M.plano(p.nombre) && M.plano(x.marca) === M.plano(p.marca));
  if (ya) { A().aviso(`${p.nombre} ya está en lo que quieres.`, deshacerAntes); return; }
  const d = Object.assign(deP(p), { estado: "quiero", prioridad: 3, precioObjetivo: p.precio != null ? String(p.precio) : "", donde: p.tienda, fotos: [], nivel: "", ml: "", compra: "", precio: "", tienda: "" });
  const nuevoId = D.nuevoId();
  D.guardar(null, d, nuevoId).catch(A().fallo);
  A().aviso(`${p.nombre}: lo agregué a lo que quieres.`, () => { D.borrar(nuevoId).catch(A().fallo); if (deshacerAntes) deshacerAntes(); });
}

window.PerfumesForm = { agregar, nuevo, editar, calificar, nivel, uso, comprar, fuera, recomprar };
})();
