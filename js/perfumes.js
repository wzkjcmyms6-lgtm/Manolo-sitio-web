// ---------- Perfumes: tu colección y la ficha de cada perfume (D-169) ----------
// Sub-panel de Inicio (#perfumes) con barra propia: Colección · Hoy · "+" ·
// Quiero · Números. Aquí: la colección (buscar, formatos, filtros en chips,
// orden y la grilla; abajo, los que probaste y los que ya no tienes), la
// ficha de cada perfume (#perf-ficha/{id}: tu nota y tus calificaciones,
// "Me lo puse hoy", cuánto lo usas y cuánto te queda, cuándo usarlo, sus
// notas y lo demás) y la tarjeta de Inicio. Agregar, editar y calificar:
// js/perfumes-form.js. Hoy: js/perfumes-hoy.js. Quiero y Números:
// js/perfumes-quiero.js. Datos: js/perfumes-datos.js; lógica:
// js/perfumes-motor.js.
(function () {
"use strict";
// Íconos (mismo trazo que js/icons.js); se registran antes de renderIcons().
if (typeof ICONS === "object") {
  ICONS.perfume = `<svg viewBox="0 0 24 24" ${ICON_ATTRS}><rect x="9.5" y="2.5" width="5" height="3.5" rx="1"/><path d="M14.5 4.25h2"/><path d="M18.6 3h.01M19.9 4.25h.01M18.6 5.5h.01"/><path d="M10.5 6v2.5M13.5 6v2.5"/><rect x="5" y="8.5" width="14" height="13" rx="3"/><rect x="8.5" y="12.5" width="7" height="5" rx="1"/></svg>`;
  if (!ICONS.corazon) ICONS.corazon = `<svg viewBox="0 0 24 24" ${ICON_ATTRS}><path d="M12 20.3c-.3 0-.6-.1-.8-.3C8.3 17.6 3 13.2 3 8.9 3 6.2 5.1 4.2 7.6 4.2c1.8 0 3.3.9 4.4 2.4 1.1-1.5 2.6-2.4 4.4-2.4 2.5 0 4.6 2 4.6 4.7 0 4.3-5.3 8.7-8.2 11.1-.2.2-.5.3-.8.3Z"/></svg>`;
  if (!ICONS.corazonLleno) ICONS.corazonLleno = `<svg viewBox="0 0 24 24" fill="currentColor" stroke="none"><path d="M12 20.3c-.3 0-.6-.1-.8-.3C8.3 17.6 3 13.2 3 8.9 3 6.2 5.1 4.2 7.6 4.2c1.8 0 3.3.9 4.4 2.4 1.1-1.5 2.6-2.4 4.4-2.4 2.5 0 4.6 2 4.6 4.7 0 4.3-5.3 8.7-8.2 11.1-.2.2-.5.3-.8.3Z"/></svg>`;
}
const M = window.PerfumesMotor, D = window.PerfumesDatos;
const app = document.getElementById("pf-app"), ficha = document.getElementById("pf-ficha");
if (!M || !D || !app || !window.Lectura) return;
const { esc } = window.Lectura;
const pintarIconos = el => { if (typeof renderIcons === "function") renderIcons(el); };
const pantalla = () => location.hash.replace(/^#/, "").split("/")[0];
const icono = n => `<span data-icon="${n}" aria-hidden="true"></span>`;
const plural = (n, uno, varios) => `${n.toLocaleString("es-BO")} ${n === 1 ? uno : varios}`;
const plata = n => `Bs ${Number(n).toLocaleString("es-BO", { maximumFractionDigits: 2 })}`;
const num = n => Number(n).toLocaleString("es-BO", { maximumFractionDigits: 1 });

// ---------- Aviso breve (con "Deshacer" 5 s) ----------
let toastT = null, toastDeshacer = null, toastVencer = null;
function toastEl() {
  let el = document.getElementById("pf-toast");
  if (el) return el;
  el = document.createElement("div");
  el.id = "pf-toast";
  el.className = "undo-toast lug-toast";
  el.setAttribute("role", "status");
  el.setAttribute("aria-live", "polite");
  el.hidden = true;
  el.innerHTML = `<span class="undo-toast-msg"></span><button type="button" class="undo-toast-btn">Deshacer</button><span class="undo-toast-bar"></span>`;
  el.querySelector("button").addEventListener("click", () => { const f = toastDeshacer; toastVencer = null; ocultarToast(); if (f) f(); });
  document.body.appendChild(el);
  return el;
}
function ocultarToast() {
  clearTimeout(toastT);
  const v = toastVencer;
  toastDeshacer = null; toastVencer = null;
  const el = document.getElementById("pf-toast");
  if (el) { el.classList.remove("show"); el.hidden = true; }
  if (v) v();
}
// aviso(texto) o aviso(texto, deshacer, alVencer): alVencer corre si no deshiciste.
function aviso(texto, deshacer, alVencer) {
  if (toastVencer) { const v = toastVencer; toastVencer = null; v(); }
  const el = toastEl();
  clearTimeout(toastT);
  toastDeshacer = deshacer || null;
  toastVencer = alVencer || null;
  el.querySelector(".undo-toast-msg").textContent = texto;
  el.querySelector("button").hidden = !deshacer;
  el.classList.toggle("is-simple", !deshacer);
  el.hidden = false;
  el.classList.remove("show");
  void el.offsetWidth;
  el.classList.add("show");
  toastT = setTimeout(ocultarToast, deshacer ? 5000 : 2600);
}
const fallo = err => { console.warn("Perfumes:", err); aviso("No se pudo guardar. Revisa tu conexión: se reintenta solo."); };

// ---------- Hojas (con el foco bien puesto) ----------
const hojas = {};
function hoja(nombre) {
  if (hojas[nombre]) return hojas[nombre];
  const h = window.Lectura.hoja(nombre);
  h.el.classList.add("lug-hoja", "ro-hoja", "pf-hoja", "pf-zona");
  const cerrar = h.cerrar;
  h.cerrar = () => { cerrar(); const v = h.volver; h.volver = null; if (h.alCerrar) { const f = h.alCerrar; h.alCerrar = null; f(); } if (v && document.contains(v)) setTimeout(() => v.focus(), 220); };
  h.mostrar = (titulo, html, enfocar) => {
    if (!h.abierta()) h.volver = document.activeElement;
    h.abrir(titulo, html);
    const destino = (enfocar && h.el.querySelector(enfocar)) || h.el.querySelector(".budget-sheet-close");
    if (destino) setTimeout(() => destino.focus({ preventScroll: true }), 60);
  };
  hojas[nombre] = h;
  return h;
}
document.addEventListener("keydown", e => {
  if (e.key !== "Escape") return;
  const abiertas = Object.values(hojas).filter(h => h.abierta());
  if (abiertas.length) abiertas[abiertas.length - 1].cerrar();
});

// ---------- Fotos: la miniatura al toque y la grande cuando se ve ----------
const verFoto = "IntersectionObserver" in window ? new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return;
  verFoto.unobserve(e.target);
  subirFoto(e.target);
}), { rootMargin: "200px" }) : null;
function subirFoto(img) {
  const id = img.dataset.foto;
  if (!id || !D.Fotos) return;
  D.Fotos.url(id, img.dataset.tam === "grande" ? "" : "media").then(u => { if (u && img.dataset.foto === id) img.src = u; });
}
function fotosGrandes(raiz) {
  raiz.querySelectorAll("img[data-foto]").forEach(img => { if (verFoto) verFoto.observe(img); else subirFoto(img); });
}
function fotoHTML(p, clase, grande) {
  const f = p.fotos[0];
  if (!f) return `<span class="${clase} is-vacia" aria-hidden="true"><span data-icon="perfume"></span></span>`;
  const forma = grande && f.ancho > 0 && f.alto > 0 ? ` style="aspect-ratio:${f.ancho} / ${f.alto};width:min(100%, calc(60vh * ${Math.round((f.ancho / f.alto) * 1000) / 1000}))"` : "";
  return `<span class="${clase}"${forma}><img src="${esc(f.mini || "")}" data-foto="${esc(f.id)}"${grande ? ' data-tam="grande"' : ""} alt="${esc(p.nombre)}" decoding="async"${grande ? "" : ' loading="lazy"'}></span>`;
}
// Los puntitos de color de sus familias.
const puntos = p => (p.familias.length ? `<span class="ro-puntos" aria-hidden="true">${p.familias.map(f => `<i style="background:${esc(M.FAMILIA[f].hex)}"></i>`).join("")}</span>` : "");
const notaTag = p => { const v = M.nota(p); return v == null ? "" : `<span class="pf-nota-tag"><span class="visually-hidden">Nota </span>${esc(M.notaTexto(v))}</span>`; };
// Lo que dice debajo de cada tarjeta, según la lista.
function metaDe(p) {
  const u = D.usosDe(p.id);
  if (p.estado === "quiero") return [p.precioObjetivo != null ? plata(p.precioObjetivo) : "", p.prioridad ? `Prioridad ${M.PRIORIDADES[p.prioridad].toLowerCase()}` : ""].filter(Boolean).join(" · ") || "Lo quieres";
  if (p.estado === "probado") return p.probado ? `Lo probaste ${M.hace(p.probado, D.hoy()).toLowerCase()}` : "Lo probaste";
  if (p.estado === "fuera") return M.nombreDe(M.MOTIVOS_FUERA, p.fueraMotivo) || "Ya no lo tienes";
  const partes = [];
  if (p.formato !== "frasco") partes.push(M.nombreDe(M.FORMATOS, p.formato));
  if (p.nivel != null && p.nivel <= 20) partes.push(`Queda ${p.nivel}\u00a0%`);
  else partes.push(u.n ? plural(u.n, "vez", "veces") : "Sin usar");
  return partes.join(" · ");
}
function cardHTML(p) {
  return `<li><a class="ro-card pf-card" href="#perf-ficha/${encodeURIComponent(p.id)}">
    ${fotoHTML(p, "ro-foto pf-foto")}
    ${notaTag(p)}
    ${p.favorito ? `<span class="pf-fav-tag"><span data-icon="corazonLleno" aria-hidden="true"></span><span class="visually-hidden">Favorito</span></span>` : ""}
    <span class="ro-card-t">${esc(p.nombre)}</span>
    ${p.marca ? `<span class="pf-card-marca">${esc(p.marca)}</span>` : ""}
    <span class="ro-card-m">${puntos(p)}<span>${esc(metaDe(p))}</span></span>
  </a></li>`;
}

// ---------- Lo que estás mirando (se recuerda en este teléfono) ----------
const VISTA = "manolo.perfumes.vista";
const vista = Object.assign({ formato: "", familia: "", clima: "", ocasion: "", orden: "nota", favoritos: false, lista: "tengo", q: "" }, leerVista());
function leerVista() { try { return JSON.parse(localStorage.getItem(VISTA) || "{}"); } catch (e) { return {}; } }
function guardarVista() { try { localStorage.setItem(VISTA, JSON.stringify(Object.assign({}, vista, { q: "", lista: "tengo" }))); } catch (e) { /* sin almacenamiento */ } }
vista.q = ""; vista.lista = "tengo";
if (!M.ORDENES.some(o => o[0] === vista.orden)) vista.orden = "nota";

// ---------- La colección ----------
app.innerHTML = `
  <p class="ro-resumen" id="pf-resumen" aria-live="polite"></p>
  <label class="lug-buscar ro-buscar">
    <span class="lug-buscar-ic" data-icon="search" aria-hidden="true"></span>
    <input type="search" class="lib-input" id="pf-q" placeholder="Nombre, marca o nota" aria-label="Buscar en tus perfumes por nombre, marca o nota" autocomplete="off" enterkeyhint="search">
  </label>
  <h2 class="visually-hidden" id="pf-lista-t">Tu colección</h2>
  <div class="lug-chips ro-grupos" id="pf-grupos" role="toolbar" aria-label="Formatos"></div>
  <div class="lug-chips" id="pf-chips" role="toolbar" aria-label="Filtros y orden"></div>
  <div id="pf-lista" aria-live="polite"></div>
  <div class="ro-pie pf-pie" id="pf-pie"></div>`;
pintarIconos(app);
const $ = id => document.getElementById(id);
const hayFiltros = () => !!(vista.formato || vista.familia || vista.clima || vista.ocasion || vista.favoritos);
function textoChip(c) {
  if (c === "familia") return vista.familia ? M.FAMILIA[vista.familia].nombre : "Familia";
  if (c === "clima") return vista.clima ? M.nombreDe(M.CLIMAS, vista.clima) : "Clima";
  if (c === "ocasion") return vista.ocasion ? M.nombreDe(M.OCASIONES, vista.ocasion) : "Ocasión";
  return M.nombreDe(M.ORDENES, vista.orden) || "Mejor nota";
}
const TITULOS = { tengo: "Tu colección", probado: "Los que probaste", fuera: "Los que ya no tienes" };
function render() {
  if (!D.cargada()) {
    $("pf-resumen").textContent = "";
    $("pf-lista").innerHTML = D.error() ? `<p class="rd-nota">No pude leer tus perfumes. Revisa tu conexión.</p>` : `<p class="rd-nota">Cargando…</p>`;
    $("pf-grupos").innerHTML = ""; $("pf-chips").innerHTML = ""; $("pf-pie").innerHTML = "";
    return;
  }
  const todos = D.lista();
  const r = M.resumen(todos);
  $("pf-resumen").textContent = r.tengo ? `${plural(r.tengo, "perfume", "perfumes")} en tu colección${r.quiero ? ` · ${plural(r.quiero, "que quieres", "que quieres")}` : ""}` : "";
  $("pf-lista-t").textContent = TITULOS[vista.lista];
  if (!todos.length) {
    $("pf-grupos").innerHTML = ""; $("pf-chips").innerHTML = ""; $("pf-pie").innerHTML = "";
    $("pf-lista").innerHTML = `<div class="run-vacio ro-vacio pf-vacio"><span class="icon" data-icon="perfume"></span>
      <p><b>Todavía no tienes perfumes aquí.</b></p>
      <p>Agrega los que tienes, los que probaste y los que quieres comprar. Califícalos y anota cuándo te los pones: Manolo te dice cuál ponerte cada día.</p>
      <button type="button" class="lib-btn" data-pf="agregar">Agregar un perfume</button></div>`;
    pintarIconos($("pf-lista"));
    inicio();
    return;
  }
  const enLista = M.filtrar(todos, { estado: vista.lista });
  // Formatos (solo en tu colección y si hay más de uno).
  const formatos = M.FORMATOS.filter(f => r[f[0]] > 0);
  $("pf-grupos").innerHTML = vista.lista === "tengo" && formatos.length > 1
    ? [["", "Todo", r.tengo]].concat(formatos.map(f => [f[0], f[0] === "frasco" ? "Frascos" : f[0] === "decant" ? "Decants" : "Muestras", r[f[0]]])).map(([id, t, n]) => {
      const sel = vista.formato === id;
      return `<button type="button" class="lug-chip ro-grupo${sel ? " is-activo" : ""}" data-pf-formato="${id}" aria-pressed="${sel}">${esc(t)}<span class="ro-n">${n}</span></button>`;
    }).join("") : "";
  $("pf-chips").innerHTML = enLista.length || hayFiltros() ? ["familia", "clima", "ocasion", "orden"].map(c => `<button type="button" class="lug-chip${c === "orden" ? " is-orden" : ""}${c !== "orden" && vista[c] ? " is-activo" : ""}" data-pf-chip="${c}" aria-haspopup="dialog">${esc(textoChip(c))}<span class="lug-chip-ic" data-icon="chevronDown" aria-hidden="true"></span></button>`).join("")
    + (r.favoritos || vista.favoritos ? `<button type="button" class="lug-chip${vista.favoritos ? " is-activo" : ""}" data-pf="favoritos" aria-pressed="${vista.favoritos}"><span class="lug-chip-ic" data-icon="corazon" aria-hidden="true"></span>Favoritos</button>` : "")
    + (hayFiltros() ? `<button type="button" class="lug-chip is-limpiar" data-pf="limpiar">Quitar filtros</button>` : "") : "";
  const formato = vista.lista === "tengo" && formatos.length > 1 ? vista.formato : "";
  const xs = M.ordenar(M.buscar(M.filtrar(enLista, { formato, familia: vista.familia, clima: vista.clima, ocasion: vista.ocasion, favoritos: vista.favoritos }), vista.q), vista.orden, D.usosMap());
  const cabeza = vista.lista !== "tengo" ? `<h2 class="ro-sub">${esc(TITULOS[vista.lista])}</h2><p class="rd-nota">${vista.lista === "probado" ? "Los que olíste en una tienda o en alguien: tu nota queda guardada para cuando quieras comprar." : "Su historial y tus notas quedan guardados. Ábrelo para volver a tenerlo."}</p>` : "";
  let cuerpo;
  if (xs.length) cuerpo = `<ul class="ro-grilla pf-grilla">${xs.map(cardHTML).join("")}</ul>`;
  else if (!enLista.length) cuerpo = vista.lista === "tengo"
    ? `<div class="run-vacio pf-vacio"><p><b>Tu colección está vacía.</b></p><p>Agrega los perfumes que tienes: frascos, decants o muestras.</p><button type="button" class="lib-btn" data-pf="agregar">Agregar un perfume</button></div>`
    : `<div class="run-vacio"><p><b>No hay nada aquí todavía.</b></p></div>`;
  else cuerpo = `<div class="run-vacio"><p><b>${vista.q ? "No encontré nada con eso." : "No hay perfumes con esos filtros."}</b></p>${hayFiltros() || vista.q ? `<button type="button" class="lib-btn-sec" data-pf="limpiar">Quitar filtros</button>` : ""}</div>`;
  // Al buscar: lo que está en otras listas (lo que quieres, probaste o ya no tienes).
  const EN = { tengo: "en tu colección", probado: "lo probaste", quiero: "lo quieres", fuera: "ya no lo tienes" };
  const otros = vista.q ? M.buscar(todos.filter(p => p.estado !== vista.lista), vista.q).slice(0, 5) : [];
  if (otros.length) cuerpo += `<div class="pf-otros"><p class="rd-nota">También encontré:</p><ul class="pf-lista-simple">${otros.map(p => `<li><a href="#perf-ficha/${encodeURIComponent(p.id)}">${esc(p.nombre)}</a><span class="pf-lista-det">${esc(EN[p.estado])}</span></li>`).join("")}</ul></div>`;
  $("pf-lista").innerHTML = cabeza + cuerpo;
  $("pf-pie").innerHTML = vista.lista !== "tengo"
    ? `<button type="button" class="lib-btn-sec" data-pf-lista="tengo">Volver a tu colección</button>`
    : [r.probado ? `<button type="button" class="link-btn ro-fuera-btn" data-pf-lista="probado">Los que probaste (${r.probado})</button>` : "",
      r.fuera ? `<button type="button" class="link-btn ro-fuera-btn" data-pf-lista="fuera">Ya no los tengo (${r.fuera})</button>` : ""].join("");
  pintarIconos(app);
  fotosGrandes($("pf-lista"));
  inicio();
}

// ---------- Filtros en hojas ----------
function elegir(c) {
  const h = hoja("pf-hoja-filtro");
  let ops = [];
  if (c === "familia") ops = [["", "Todas las familias", null]].concat(M.FAMILIAS.map(f => [f.id, f.nombre, f.hex]));
  else if (c === "clima") ops = [["", "Cualquier clima"]].concat(M.CLIMAS);
  else if (c === "ocasion") ops = [["", "Cualquier ocasión"]].concat(M.OCASIONES);
  else ops = M.ORDENES;
  const actual = c === "orden" ? vista.orden : vista[c];
  const titulos = { familia: "Familia", clima: "Clima", ocasion: "Ocasión", orden: "Ordenar" };
  h.mostrar(titulos[c], `<div class="ro-ops" role="radiogroup" aria-label="${esc(titulos[c])}">${ops.map(([v, t, hex]) => `<button type="button" class="ro-op${String(actual || "") === v ? " is-sel" : ""}" role="radio" aria-checked="${String(actual || "") === v}" data-pf-valor="${esc(v)}">${hex ? `<i class="ro-muestra" style="background:${esc(hex)}" aria-hidden="true"></i>` : ""}<span>${esc(t)}</span></button>`).join("")}</div>
    ${c === "clima" ? `<p class="rd-nota">Si no le dijiste el clima a un perfume, cuenta el de sus familias.</p>` : ""}`, ".ro-op.is-sel");
  h.el.onclick = e => {
    const b = e.target.closest("[data-pf-valor]");
    if (!b) return;
    if (c === "orden") vista.orden = b.dataset.pfValor || "nota"; else vista[c] = b.dataset.pfValor;
    guardarVista();
    h.cerrar();
    render();
  };
}

app.addEventListener("click", e => {
  const f = e.target.closest("[data-pf-formato]");
  if (f) { vista.formato = f.dataset.pfFormato; guardarVista(); render(); return; }
  const c = e.target.closest("[data-pf-chip]");
  if (c) { elegir(c.dataset.pfChip); return; }
  const l = e.target.closest("[data-pf-lista]");
  if (l) { vista.lista = l.dataset.pfLista; render(); window.scrollTo(0, 0); return; }
  const b = e.target.closest("[data-pf]");
  if (!b) return;
  const a = b.dataset.pf;
  if (a === "agregar") { if (window.PerfumesForm) window.PerfumesForm.agregar(b); }
  else if (a === "favoritos") { vista.favoritos = !vista.favoritos; guardarVista(); render(); }
  else if (a === "limpiar") { Object.assign(vista, { formato: "", familia: "", clima: "", ocasion: "", favoritos: false, q: "" }); $("pf-q").value = ""; guardarVista(); render(); }
});
let buscarT = null;
$("pf-q").addEventListener("input", e => { clearTimeout(buscarT); buscarT = setTimeout(() => { vista.q = e.target.value; render(); }, 120); });

// ---------- La ficha de un perfume ----------
const idDeHash = () => { const p = location.hash.replace(/^#/, "").split("/"); return p[0] === "perf-ficha" ? decodeURIComponent(p.slice(1).join("/")) : null; };
let fichaId = null;
const ESTADO_T = { tengo: "En tu colección", probado: "Lo probaste", quiero: "Lo quieres", fuera: "Ya no lo tienes" };
// Tu nota: el anillo, la palabra y de dónde sale; debajo, cada calificación.
function puntajeHTML(p) {
  const v = M.nota(p), n = M.calificados(p.cal);
  const barras = M.ASPECTOS.filter(a => p.cal[a.id] != null).map(a => `<li><span class="pf-barra-n">${esc(a.nombre)}</span><span class="pf-barra" aria-hidden="true"><i style="width:${p.cal[a.id] * 10}%"></i></span><b class="pf-barra-v">${p.cal[a.id]}<span class="visually-hidden"> de 10</span></b></li>`).join("");
  if (v == null) return `<section class="pf-caja pf-puntaje is-vacio" aria-labelledby="pf-nota-t">
      <h2 class="ro-sub" id="pf-nota-t">Tu nota</h2>
      <p class="rd-nota">${p.estado === "quiero" ? "Si ya lo oliste, califícalo: así sabes si de verdad lo quieres." : "Todavía no lo calificaste: el olor, cuánto dura, la proyección, los cumplidos y más, del 1 al 10."}</p>
      <button type="button" class="${p.estado === "quiero" ? "lib-btn-sec" : "lib-btn"} lib-btn-ancho" data-pff="calificar">${icono("star")}Calificar</button></section>`;
  return `<section class="pf-caja pf-puntaje" aria-labelledby="pf-nota-t">
    <h2 class="visually-hidden" id="pf-nota-t">Tu nota</h2>
    <div class="pf-puntaje-fila">
      <div class="pf-anillo" style="--v:${Math.round(v * 10)}" role="img" aria-label="Nota ${esc(M.notaTexto(v))} de 10"><b>${esc(M.notaTexto(v))}</b></div>
      <div class="pf-puntaje-txt"><p class="pf-palabra">${esc(M.notaPalabra(v))}</p>
        <p class="rd-nota">${p.nota != null ? "Tu nota" : `El promedio de ${n === 1 ? "lo que calificaste" : `${n} aspectos`} (el olor pesa más)`}</p></div>
    </div>
    ${barras ? `<ul class="pf-barras">${barras}</ul>` : ""}
    <button type="button" class="lib-btn-sec lib-btn-ancho" data-pff="calificar">${icono("star")}${n < M.ASPECTOS.length ? "Calificar más" : "Cambiar la calificación"}</button>
  </section>`;
}
// Cuánto lo usas, cuánto dura en tu piel y cuánto te queda.
function usoHTML(p) {
  const u = D.usosDe(p.id), hoy = D.hoy();
  const lineas = [];
  lineas.push(`<p class="pf-uso-n">${u.n ? `Te lo pusiste <b>${plural(u.n, "vez", "veces")}</b>` : "Todavía no te lo pusiste."}</p>`);
  if (u.ultima) lineas.push(`<p class="rd-nota">La última, ${esc(M.fechaCorta(u.ultima, hoy).toLowerCase() === "hoy" ? "hoy" : `el ${M.fechaLarga(u.ultima)}`)}.</p>`);
  if (u.horas != null) lineas.push(`<p class="rd-nota">En tu piel dura <b>${esc(num(u.horas))} h</b> en promedio${u.nHoras > 1 ? ` (de ${u.nHoras} veces)` : ""}.</p>`);
  if (u.cumplidos) lineas.push(`<p class="rd-nota">Te dijeron <b>${plural(u.cumplidos, "cumplido", "cumplidos")}</b>.</p>`);
  const cpu = M.costoPorUso(p.precio, u.n);
  if (cpu != null) lineas.push(`<p class="rd-nota">Te sale a <b>${esc(plata(cpu))}</b> cada vez.</p>`);
  return `<section class="pf-caja" aria-labelledby="pf-uso-t"><h2 class="ro-sub" id="pf-uso-t">Cuánto lo usas</h2>${lineas.join("")}
    ${u.n ? `<a class="link-btn pf-link" href="#perf-hoy">Ver tu diario</a>` : ""}</section>`;
}
function nivelHTML(p) {
  const u = D.usosDe(p.id), al = M.alcanza(p, u);
  if (p.nivel == null) return `<section class="pf-caja" aria-labelledby="pf-nivel-t"><h2 class="ro-sub" id="pf-nivel-t">Cuánto te queda</h2>
    <p class="rd-nota">Dile cuánto le queda al frasco y te digo para cuántas veces más te alcanza.</p>
    <button type="button" class="lib-btn-sec lib-btn-ancho" data-pff="nivel">Poner cuánto queda</button></section>`;
  const poco = p.nivel <= 20;
  return `<section class="pf-caja" aria-labelledby="pf-nivel-t"><h2 class="ro-sub" id="pf-nivel-t">Cuánto te queda</h2>
    <div class="pf-nivel${poco ? " is-poco" : ""}"><span class="pf-nivel-barra" aria-hidden="true"><i style="width:${p.nivel}%"></i></span><b>${p.nivel}\u00a0%</b></div>
    ${al ? `<p class="rd-nota">Unos <b>${esc(num(al.ml))} ml</b>: te alcanza para unas <b>${plural(al.veces, "vez", "veces")}</b> más (con ${esc(num(al.porVez))} rociadas cada vez).</p>` : ""}
    ${poco ? `<p class="pf-aviso">Se está acabando.</p>` : ""}
    <div class="pf-fila-botones"><button type="button" class="lib-btn-sec" data-pff="nivel">Cambiar</button>
      ${poco ? `<button type="button" class="lib-btn-sec" data-pff="recomprar">Volver a comprarlo</button>` : ""}</div></section>`;
}
// Cuándo usarlo: lo que dijiste o lo de sus familias.
function cuandoHTML(p) {
  const c = M.cuando(p);
  const chips = [
    ...c.clima.map(x => `<li class="ro-info">${esc(M.nombreDe(M.CLIMAS, x))}</li>`),
    ...c.momento.map(x => `<li class="ro-info">${esc(M.nombreDe(M.MOMENTOS, x))}</li>`),
    ...p.ocasiones.map(x => `<li class="ro-info">${esc(M.nombreDe(M.OCASIONES, x))}</li>`)
  ].join("");
  if (!chips) return "";
  return `<section class="pf-bloque" aria-labelledby="pf-cuando-t"><h2 class="ro-sub" id="pf-cuando-t">Cuándo usarlo</h2>
    <ul class="ro-infos">${chips}</ul>${c.climaInferido || c.momentoInferido ? `<p class="rd-nota pf-inferido">El clima${c.momentoInferido ? " y el momento" : ""} salen de sus familias. Edítalo para decirlo tú.</p>` : ""}</section>`;
}
function notasHTML(p) {
  const pisos = [["salida", "Salida", "Lo primero que hueles"], ["corazon", "Corazón", "Después de unos minutos"], ["fondo", "Fondo", "Lo que queda horas después"]];
  const fams = p.familias.map(f => `<li class="ro-info"><i class="ro-muestra" style="background:${esc(M.FAMILIA[f].hex)}" aria-hidden="true"></i>${esc(M.FAMILIA[f].nombre)}</li>`).join("");
  const hay = pisos.some(([k]) => p.notas[k].length);
  if (!fams && !hay) return "";
  return `<section class="pf-bloque" aria-labelledby="pf-notas-t"><h2 class="ro-sub" id="pf-notas-t">Cómo huele</h2>
    ${fams ? `<ul class="ro-infos">${fams}</ul>` : ""}
    ${hay ? `<div class="pf-piramide">${pisos.filter(([k]) => p.notas[k].length).map(([k, t, s]) => `<div class="pf-piso pf-piso-${k}"><p class="pf-piso-t">${t} <small>${s}</small></p><p class="pf-piso-notas">${p.notas[k].map(esc).join(" · ")}</p></div>`).join("")}</div>` : ""}
  </section>`;
}
// Lo que dice la comunidad (D-170): lo que trajo la IA de internet (la
// reseña promedio, cuánto dura, la estela, para qué es mejor, a qué se parece
// y de dónde lo sacó). Sin eso y con la IA lista: el botón para buscarlo.
function comunidadHTML(p) {
  const IA = window.RopaIA;
  const sinRed = !!(IA && IA.sinInternet && IA.sinInternet());
  const puede = !sinRed && !!(IA && IA.perfumes && IA.perfumes());
  const c = p.comunidad;
  const boton = t => (puede ? `<button type="button" class="lib-btn-sec lib-btn-ancho" data-pff="buscar">${icono("sparkle")}${t}</button>`
    : sinRed ? `<p class="rd-nota">Sin internet: para buscar sus datos hace falta conexión.</p>` : "");
  if (!p.ia) {
    const b = boton("Buscar sus datos con IA");
    return b ? `<section class="pf-caja pf-com is-vacio" aria-labelledby="pf-com-t"><h2 class="ro-sub" id="pf-com-t">Lo que dice la comunidad</h2>
      <p class="rd-nota">La IA busca en internet su reseña promedio, cuánto dura, para qué clima y ocasión es mejor y sus notas${p.fotos.length ? "" : " (y su foto)"}. Tú lo revisas antes de guardar.</p>${b}</section>` : "";
  }
  const dura = M.nombreDe(M.DURACIONES, p.duracionComunidad), estela = M.nombreDe(M.ESTELAS, p.estelaComunidad);
  const filas = [["Dura", dura], ["Estela", estela]].filter(x => x[1]);
  const de = c ? [M.votosTexto(c), c.fuente ? `en ${c.fuente}` : ""].filter(Boolean).join(" ") : "";
  return `<section class="pf-caja pf-com" aria-labelledby="pf-com-t"><h2 class="ro-sub" id="pf-com-t">Lo que dice la comunidad</h2>
    ${c ? `<div class="pf-com-fila"><b class="pf-com-v">${esc(M.comunidadTexto(c))}</b><span class="pf-barra" aria-hidden="true"><i style="width:${Math.round((c.valor / c.escala) * 100)}%"></i></span></div>
      ${de ? `<p class="rd-nota pf-com-de">${c.url ? `<a href="${esc(c.url)}" target="_blank" rel="noopener noreferrer">${esc(de)}</a>` : esc(de)}</p>` : ""}` : `<p class="rd-nota">No encontró su reseña promedio.</p>`}
    ${filas.length ? `<dl class="ro-datos pf-com-datos">${filas.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>` : ""}
    ${p.situacion ? `<p class="pf-com-desc"><b>Ideal para:</b> ${esc(p.situacion)}</p>` : ""}
    ${p.descripcion ? `<p class="pf-com-desc">${esc(p.descripcion)}</p>` : ""}
    ${p.fuentes.length ? `<p class="pf-fuentes"><span class="rd-nota">De:</span> ${p.fuentes.map(f => `<a href="${esc(f.url)}" target="_blank" rel="noopener noreferrer" title="${esc(f.titulo)}">${esc(M.dominio(f.url) || f.titulo)}</a>`).join(" ")}</p>` : ""}
    <p class="rd-nota pf-inferido">Lo trajo la IA de internet el ${esc(M.fechaLarga(p.ia.fecha))}: puede equivocarse.</p>
    ${boton("Buscar de nuevo")}
  </section>`;
}
// Los perfumes parecidos (D-172): el nombre, la marca y en qué se parece cada
// uno; si alguno está en tus listas, el link a su ficha.
const ESTADO_SIM = { tengo: "Lo tienes", quiero: "Lo quieres", probado: "Lo probaste", fuera: "Lo tuviste" };
function parecidosHTML(p) {
  const xs = M.similaresDe(p);
  if (!xs.length) return "";
  const IA = window.RopaIA;
  const sinFrase = xs.every(x => !x.descripcion);
  return `<section class="pf-caja pf-sims" aria-labelledby="pf-sims-t"><h2 class="ro-sub" id="pf-sims-t">Perfumes parecidos</h2>
    <p class="rd-nota pf-sims-sub">Los que la comunidad dice que se le parecen.</p>
    <ul class="pf-sim-lista">${xs.map(x => {
      const t = M.deTuLista(D.lista(), x, p.id);
      const que = t ? ESTADO_SIM[t.estado] || "Está en tus perfumes" : "";
      return `<li class="pf-sim">
        <p class="pf-sim-cab"><b class="pf-sim-n">${esc(x.nombre)}</b>${x.marca ? `<span class="pf-sim-marca">${esc(x.marca)}</span>` : ""}</p>
        ${x.descripcion ? `<p class="pf-sim-d">${esc(x.descripcion)}</p>` : ""}
        ${t ? `<a class="pf-sim-tuyo" href="#perf-ficha/${encodeURIComponent(t.id)}" aria-label="${esc(`${que}: ${t.nombre}. Ver su ficha`)}">${esc(que)} ›</a>` : ""}
      </li>`;
    }).join("")}</ul>
    ${sinFrase && IA && IA.perfumes && IA.perfumes() ? `<p class="rd-nota pf-inferido">Toca «Buscar de nuevo» (arriba) para ver en qué se parece cada uno.</p>` : ""}
  </section>`;
}
function datosHTML(p) {
  const pm = M.precioMl(p);
  const esUrl = /^https?:\/\//i.test(p.donde);
  const filas = [
    ["Concentración", M.nombreDe(M.CONCENTRACIONES, p.concentracion)], ["Año", p.anio ? String(p.anio) : ""], ["Perfumista", p.perfumista],
    ["Género", M.nombreDe(M.GENEROS, p.genero)],
    ...(p.estado === "tengo" || p.estado === "fuera" ? [["Formato", p.formato !== "frasco" || p.ml ? M.nombreDe(M.FORMATOS, p.formato) : ""], ["Tamaño", p.ml ? `${num(p.ml)} ml` : ""],
      ["Lo compraste", p.compra ? M.fechaLarga(p.compra) : ""], ["Precio", p.precio != null ? plata(p.precio) : ""], ["Precio por ml", pm != null ? plata(pm) : ""], ["Tienda", p.tienda]] : []),
    ...(p.estado === "probado" ? [["Lo probaste", p.probado ? M.fechaLarga(p.probado) : ""], ["Dónde", p.probadoDonde]] : []),
    ...(p.estado === "quiero" ? [["Prioridad", p.prioridad ? M.PRIORIDADES[p.prioridad] : ""], ["Precio que esperas", p.precioObjetivo != null ? plata(p.precioObjetivo) : ""], ["Dónde comprarlo", esUrl ? "" : p.donde]] : []),
    ...(p.estado === "fuera" ? [["Ya no lo tienes desde", p.fueraFecha ? M.fechaLarga(p.fueraFecha) : ""], ["Por qué", M.nombreDe(M.MOTIVOS_FUERA, p.fueraMotivo)]] : [])
  ].filter(x => x[1]);
  return (filas.length ? `<dl class="ro-datos">${filas.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>` : "")
    + (p.estado === "quiero" && esUrl ? `<p><a class="lib-btn-sec lib-btn-ancho pf-link-compra" href="${esc(p.donde)}" target="_blank" rel="noopener noreferrer">${icono("enlace")}Abrir dónde comprarlo</a></p>` : "")
    + (p.comentario ? `<section class="pf-bloque"><h2 class="ro-sub">Lo que piensas</h2><p class="pf-comentario">${esc(p.comentario)}</p></section>` : "");
}
// ¿Va con tu gusto? (en lo que quieres o probaste).
function gustoHTML(p) {
  if (p.estado !== "quiero" && p.estado !== "probado") return "";
  const g = window.PerfumesQuiero ? window.PerfumesQuiero.gusto() : null;
  const af = g ? M.afinidad(p, g) : null;
  if (!af) return "";
  return `<section class="pf-caja pf-afin" aria-labelledby="pf-afin-t"><h2 class="ro-sub" id="pf-afin-t">¿Va con tu gusto?</h2>
    <div class="pf-afin-fila"><b class="pf-afin-v">${af.valor}\u00a0%</b><span class="pf-barra" aria-hidden="true"><i style="width:${af.valor}%"></i></span></div>
    ${af.gustan.length ? `<p class="rd-nota">Tiene ${esc(lista(af.gustan))}, que te gusta${af.gustan.length > 1 ? "n" : ""}.</p>` : ""}
    ${af.noGustan.length ? `<p class="rd-nota">Ojo: ${esc(lista(af.noGustan))} no te gusta${af.noGustan.length > 1 ? "n" : ""} tanto.</p>` : ""}
    <p class="rd-nota pf-inferido">Sale de cómo calificaste tus perfumes.</p></section>`;
}
const lista = xs => (xs.length > 1 ? `${xs.slice(0, -1).join(", ")} y ${xs[xs.length - 1]}` : xs[0] || "");
function accionesHTML(p) {
  const b = (a, t, ic, clase) => `<button type="button" class="${clase || "lib-btn-sec"}" data-pff="${a}">${ic ? icono(ic) : ""}${t}</button>`;
  const porEstado = {
    tengo: [b("fuera", "Ya no lo tengo")],
    probado: [b("quiero", "Lo quiero", "gift")],
    quiero: [b("probado", "Ya lo probé")],
    fuera: [b("volver", "Lo volví a tener")]
  }[p.estado];
  return `<div class="ro-acciones pf-acciones">
    <button type="button" class="lib-btn-sec pf-fav${p.favorito ? " is-on" : ""}" data-pff="favorito" aria-pressed="${p.favorito}">${icono(p.favorito ? "corazonLleno" : "corazon")}${p.favorito ? "Favorito" : "Hacerlo favorito"}</button>
    ${b("editar", "Editar", "edit")}${porEstado.join("")}
    ${b("borrar", "Borrar", "trash", "lib-btn-peligro")}
  </div>`;
}
function renderFicha() {
  const id = idDeHash();
  if (!id || !ficha) return;
  if (!D.cargada()) { ficha.innerHTML = `<p class="rd-nota">Cargando…</p>`; return; }
  const p = D.una(id);
  if (!p && D.recien(id)) { ficha.innerHTML = `<p class="rd-nota">Cargando…</p>`; return; }
  if (!p) { ficha.innerHTML = `<p class="rd-nota">Este perfume ya no está en Manolo.</p><a class="lib-btn-sec" href="#perfumes">Ir a tus perfumes</a>`; fichaId = null; return; }
  const hoyU = D.usoHoy(p.id);
  // "‹ Lo que quiero" en lo que quieres; "‹ Perfumes" en lo demás.
  const volver = document.querySelector("#panel-perf-ficha .back-link");
  if (volver) {
    const q = p.estado === "quiero";
    volver.setAttribute("href", q ? "#perf-quiero" : "#perfumes");
    volver.lastChild.textContent = q ? "Lo que quiero" : "Perfumes";
  }
  const mismo = fichaId === id;
  fichaId = id;
  const det = M.detalle(p);
  ficha.innerHTML = `
    ${fotoHTML(p, "ro-ficha-foto pf-ficha-foto", true)}
    <h1 class="page-title ro-ficha-t">${esc(p.nombre)}</h1>
    <p class="ro-ficha-sub">${det ? `${esc(det)} · ` : ""}<span class="pf-estado pf-estado-${p.estado}">${esc(ESTADO_T[p.estado])}</span></p>
    ${p.estado === "tengo" ? `<button type="button" class="ro-puse pf-puse${hoyU ? " is-on" : ""}" data-pff="puse" aria-pressed="${!!hoyU}">${icono("check")}${hoyU ? "Te lo pusiste hoy" : "Me lo puse hoy"}</button>
      ${hoyU ? `<button type="button" class="link-btn pf-contar" data-pff="contar">${hoyU.horas != null || hoyU.cumplidos != null || hoyU.ocasion ? "Cambiar cómo te fue hoy" : "Contar cómo te fue (cuánto duró, cumplidos…)"}</button>` : ""}` : ""}
    ${p.estado === "quiero" || p.estado === "probado" ? `<button type="button" class="lib-btn lib-btn-ancho pf-compre" data-pff="comprar">${icono("check")}Lo compré</button>` : ""}
    ${puntajeHTML(p)}
    ${gustoHTML(p)}
    ${p.estado === "tengo" ? usoHTML(p) + nivelHTML(p) : (D.usosDe(p.id).n ? usoHTML(p) : "")}
    ${cuandoHTML(p)}
    ${notasHTML(p)}
    ${comunidadHTML(p)}
    ${parecidosHTML(p)}
    ${datosHTML(p)}
    ${accionesHTML(p)}`;
  pintarIconos(ficha);
  fotosGrandes(ficha);
  if (!mismo) window.scrollTo(0, 0);
}
if (ficha) ficha.addEventListener("click", e => {
  const b = e.target.closest("[data-pff]");
  const p = fichaId && D.una(fichaId);
  if (!b || !p) return;
  const a = b.dataset.pff, F = window.PerfumesForm;
  if (a === "puse") {
    const u = D.usoHoy(p.id);
    if (u) {
      const doc = D.usoCrudo(u.id);
      D.borrarUso(u.id).catch(fallo);
      aviso(`Quitaste ${p.nombre} de hoy.`, () => D.restaurarUso(u.id, doc).catch(fallo));
    } else {
      const ultimo = D.usos().find(x => x.perfumeId === p.id && x.rociadas);
      D.anotar({ perfumeId: p.id, fecha: D.hoy(), rociadas: ultimo ? ultimo.rociadas : null }).catch(fallo);
      aviso(`Anotado: te pusiste ${p.nombre} hoy.`);
    }
  }
  else if (a === "contar") { const u = D.usoHoy(p.id); if (u && F) F.uso(u.id, null, b); }
  else if (a === "calificar") { if (F) F.calificar(p.id, b); }
  else if (a === "nivel") { if (F) F.nivel(p.id, b); }
  else if (a === "recomprar") { if (F) F.recomprar(p.id); }
  else if (a === "editar") { if (F) F.editar(p.id, b); }
  else if (a === "buscar") { if (F) F.editar(p.id, b, { buscar: true }); }
  else if (a === "comprar") { if (F) F.comprar(p.id, b); }
  else if (a === "fuera") { if (F) F.fuera(p.id, b); }
  else if (a === "favorito") D.cambiar(p.id, { favorito: !p.favorito }).catch(fallo);
  else if (a === "quiero") { D.cambiar(p.id, { estado: "quiero" }).catch(fallo); aviso(`${p.nombre} pasó a lo que quieres.`, () => D.cambiar(p.id, { estado: p.estado }).catch(fallo)); }
  else if (a === "probado") { D.cambiar(p.id, { estado: "probado", probado: D.hoy() }).catch(fallo); aviso(`${p.nombre} pasó a los que probaste.`, () => D.cambiar(p.id, { estado: p.estado, probado: p.probado || null }).catch(fallo)); }
  else if (a === "volver") { D.cambiar(p.id, { estado: "tengo", fueraFecha: null, fueraMotivo: null }).catch(fallo); aviso(`${p.nombre} volvió a tu colección.`); }
  else if (a === "borrar") {
    const doc = D.crudo(p.id);
    const fotos = p.fotos.map(f => f.id);
    D.borrar(p.id).catch(fallo);
    location.hash = p.estado === "quiero" ? "perf-quiero" : "perfumes";
    aviso(`Borraste ${p.nombre}.`, () => D.restaurar(p.id, doc).catch(fallo),
      () => { if (D.Fotos) fotos.forEach(id => D.Fotos.borrar(id).catch(() => {})); });
  }
});

// ---------- Tarjeta de Inicio ----------
// Cuántos tienes y, si ya está, el de hoy (o el que te sugiere Hoy).
function inicio() {
  const el = document.getElementById("perfumes-inicio");
  if (!el || !D.cargada()) return;
  const r = M.resumen(D.lista());
  const puesto = D.usos().find(u => u.fecha === D.hoy());
  const pHoy = puesto && D.una(puesto.perfumeId);
  const sug = !pHoy && r.tengo && window.PerfumesHoy ? window.PerfumesHoy.primera() : null;
  el.textContent = r.tengo || r.quiero
    ? `${r.tengo ? `${plural(r.tengo, "perfume", "perfumes")} en tu colección` : "Tu colección, vacía"}${r.quiero ? ` · ${plural(r.quiero, "que quieres", "que quieres")}` : ""}.`
    : "Tu colección, lo que quieres y qué ponerte hoy.";
  const card = el.closest("a.card");
  if (!card) return;
  let hoyEl = card.querySelector(".pf-ini-hoy");
  const que = pHoy ? `Hoy te pusiste ${pHoy.nombre}.` : sug ? `¿Qué te pones hoy? ${sug.nombre}.` : "";
  card.setAttribute("href", que ? "#perf-hoy" : "#perfumes");
  if (!que) { if (hoyEl) hoyEl.remove(); return; }
  if (!hoyEl) { hoyEl = document.createElement("span"); hoyEl.className = "pf-ini-hoy"; card.appendChild(hoyEl); }
  hoyEl.textContent = que;
}

D.al(() => {
  inicio();
  if (pantalla() === "perfumes") render();
  else if (pantalla() === "perf-ficha") renderFicha();
});
// La IA lista (o sin internet): el botón de "Buscar sus datos" aparece o se va.
if (window.RopaIA && window.RopaIA.alCambiar) window.RopaIA.alCambiar(() => { if (pantalla() === "perf-ficha") renderFicha(); });
window.addEventListener("hashchange", () => {
  if (pantalla() === "perfumes") render();
  else if (pantalla() === "perf-ficha") renderFicha();
  else fichaId = null;
});
document.addEventListener("DOMContentLoaded", () => { if (pantalla() === "perfumes") render(); else if (pantalla() === "perf-ficha") renderFicha(); });
render();
window.PerfumesApp = { aviso, fallo, hoja, render, renderFicha, inicio, fotoHTML, fotosGrandes, puntos, notaTag, cardHTML, plata, plural, num, icono, lista };
})();
