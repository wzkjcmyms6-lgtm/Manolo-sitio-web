// ---------- Perfumes: Hoy (D-169) ----------
// #perf-hoy: "¿Qué me pongo hoy?" (el clima de hoy en tu ciudad, la ocasión
// y si es de día o de noche → los 3 que mejor van, con por qué; "Me lo
// pongo" lo anota) y tu diario (cada vez que te pusiste uno; tocarlo cambia
// cómo te fue o lo borra). El clima es el mismo de Ropa (js/ropa-clima.js,
// Open-Meteo, la ciudad de Ajustes de Ropa o La Paz; nunca tu ubicación) y
// comparte su caché de una hora.
(function () {
"use strict";
const M = window.PerfumesMotor, D = window.PerfumesDatos, A = () => window.PerfumesApp, C = window.RopaClima;
const app = document.getElementById("pf-hoy");
if (!M || !D || !app || !window.Lectura) return;
const { esc } = window.Lectura;
const pantalla = () => location.hash.replace(/^#/, "").split("/")[0];

// ---------- Lo que elegiste (se recuerda la ocasión) ----------
const EST = "manolo.perfumes.hoy";
const est = Object.assign({ ocasion: "", momento: "", clima: "" }, leerEst());
function leerEst() { try { const o = JSON.parse(localStorage.getItem(EST) || "{}"); return { ocasion: o.ocasion || "" }; } catch (e) { return {}; } }
function guardarEst() { try { localStorage.setItem(EST, JSON.stringify({ ocasion: est.ocasion })); } catch (e) { /* sin almacenamiento */ } }
const momentoAhora = () => (new Date().getHours() >= 18 || new Date().getHours() < 5 ? "noche" : "dia");
let verTodos = false, masOpciones = false;

// ---------- El clima (caché de una hora, compartida con Ropa) ----------
const CACHE = "manolo.ropa.clima";
const ajustesRopa = () => { const DI = window.RopaInspDatos; return (DI && DI.ajustes && DI.ajustes()) || {}; };
const ciudad = () => (C ? C.ciudad(ajustesRopa().ciudad || C.LA_PAZ) : null);
const sensacion = () => (["friolento", "normal", "caluroso"].includes(ajustesRopa().sensacion) ? ajustesRopa().sensacion : "normal");
const leerLocal = k => { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch (e) { return null; } };
const guardarLocal = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* sin almacenamiento */ } };
let clima = null, pidiendo = null, climaError = "", intento = 0;
const claveCiudad = () => { const c = ciudad(); return c ? `${c.lat},${c.lon}` : ""; };
// Lo guardado (aunque sea viejo, para Inicio): { dias, offset, k, hora }.
function climaGuardado() {
  const g = leerLocal(CACHE);
  return g && g.json && g.k === claveCiudad() ? { dias: C.leer(g.json), offset: g.json.utc_offset_seconds || 0, k: g.k, hora: g.hora } : null;
}
function pedirClima() {
  if (!C) return Promise.resolve(null);
  const k = claveCiudad();
  if (clima && clima.k === k && Date.now() - clima.hora < 3600e3) return Promise.resolve(clima);
  const g = climaGuardado();
  if (g && Date.now() - g.hora < 3600e3) { clima = g; return Promise.resolve(clima); }
  if (pidiendo) return pidiendo;
  const c = ciudad();
  pidiendo = fetch(C.urlPronostico(c.lat, c.lon))
    .then(r => { if (!r.ok) throw new Error(`clima ${r.status}`); return r.json(); })
    .then(json => {
      // Mientras llegaba, cambió la ciudad: no sirve; se pide la nueva enseguida.
      if (k !== claveCiudad()) { intento = 0; return null; }
      guardarLocal(CACHE, { k, hora: Date.now(), json });
      clima = { dias: C.leer(json), offset: json.utc_offset_seconds || 0, k, hora: Date.now() };
      climaError = "";
      return clima;
    })
    .catch(e => {
      console.warn("Perfumes (clima):", e);
      clima = g || null;
      climaError = clima ? "" : navigator.onLine === false ? "Sin internet: no tengo el clima de hoy." : "No pude traer el clima.";
      return clima;
    })
    .then(x => { pidiendo = null; if (pantalla() === "perf-hoy") render(); if (window.PerfumesApp) window.PerfumesApp.inicio(); return x; });
  return pidiendo;
}
// El día de hoy en la ciudad → { d, clima ("frio" | "templado" | "calor") } o null.
function hoyClima(x) {
  if (!x || !x.dias || !x.dias.length || !C) return null;
  const ahora = C.enLaCiudad(x.offset);
  const d = C.diaDe(x.dias, ahora.fecha);
  if (!d) return null;
  const nec = C.necesidades(d, sensacion());
  return { d, clima: nec.base };
}

// ---------- Las sugerencias ----------
function contexto() {
  const hc = hoyClima(clima);
  return { hoy: D.hoy(), clima: est.clima || (hc ? hc.clima : null), momento: est.momento || momentoAhora(), ocasion: est.ocasion };
}
const sugerencias = ctx => M.sugerir(D.lista(), D.usosMap(), ctx || contexto());
// Para la tarjeta de Inicio: la primera, con el mismo clima que Hoy (así
// Inicio y Hoy dicen el mismo). Si no está, se pide una vez (caché de una
// hora) y la tarjeta se actualiza al llegar.
function primera() {
  if (!clima && !pidiendo && C && Date.now() - intento > 60000) { intento = Date.now(); pedirClima(); }
  const hc = hoyClima(clima || (C ? climaGuardado() : null));
  const xs = M.sugerir(D.lista(), D.usosMap(), { hoy: D.hoy(), clima: hc ? hc.clima : null, momento: momentoAhora(), ocasion: est.ocasion });
  return xs.length && !xs[0].razones.includes("Ya te lo pusiste hoy") ? xs[0].p : null;
}

// ---------- La pantalla ----------
const chip = (grupo, v, t, sel) => `<button type="button" class="lug-chip${sel ? " is-activo" : ""}" data-pfh-${grupo}="${esc(v)}" aria-pressed="${sel}">${esc(t)}</button>`;
function climaHTML() {
  const hc = hoyClima(clima), c = ciudad();
  let linea;
  if (hc) linea = `${esc(c.nombre)}: ${Math.round(hc.d.min)}° a ${Math.round(hc.d.max)}°${C.descripcion(hc.d.codigo) ? ` · ${esc(C.descripcion(hc.d.codigo))}` : ""}`;
  else if (pidiendo) linea = "Mirando el clima de hoy…";
  else linea = esc(climaError || "Sin el clima de hoy: elige tú.");
  const actual = contexto().clima;
  return `<p class="pf-clima"><span data-icon="clima" aria-hidden="true"></span>${linea}</p>
    <div class="lug-chips pf-hoy-chips" role="group" aria-label="Clima">${M.CLIMAS.map(([v, t]) => chip("clima", v, t, actual === v)).join("")}</div>`;
}
function sugHTML(x) {
  const p = x.p, v = M.nota(p), hoyU = D.usoHoy(p.id);
  return `<li class="pf-sug">
    <a class="pf-sug-foto" href="#perf-ficha/${encodeURIComponent(p.id)}" tabindex="-1" aria-hidden="true">${A().fotoHTML(p, "ro-foto pf-foto")}</a>
    <div class="pf-sug-cuerpo">
      <a class="pf-sug-n" href="#perf-ficha/${encodeURIComponent(p.id)}">${esc(p.nombre)}</a>
      <span class="pf-sug-m">${[p.marca, v != null ? `Nota ${M.notaTexto(v)}` : ""].filter(Boolean).map(esc).join(" · ")}</span>
      ${x.razones.length ? `<ul class="pf-razones">${x.razones.map(r => `<li>${esc(r)}</li>`).join("")}</ul>` : ""}
    </div>
    <button type="button" class="lib-btn-sec pf-sug-b${hoyU ? " is-on" : ""}" data-pfh-poner="${esc(p.id)}" aria-pressed="${!!hoyU}">${hoyU ? `<span data-icon="check" aria-hidden="true"></span>Puesto` : "Me lo pongo"}</button>
  </li>`;
}
function diarioHTML() {
  const usos = D.usos();
  const hoy = D.hoy(), mes = hoy.slice(0, 7);
  const delMes = usos.filter(u => u.fecha.slice(0, 7) === mes);
  const cabeza = `<div class="pf-diario-cabeza"><h2 class="ro-sub" id="pf-diario-t">Tu diario</h2>
    <button type="button" class="lib-btn-sec" data-pfh-anotar><span data-icon="plus" aria-hidden="true"></span>Anotar</button></div>`;
  if (!usos.length) return `<section class="pf-diario" aria-labelledby="pf-diario-t">${cabeza}
    <p class="rd-nota">Cada vez que te pongas un perfume, toca «Me lo pongo» (aquí) o «Me lo puse hoy» (en su ficha). Así sabrás cuál usas más, cuánto te dura y con cuál te dicen más cumplidos.</p></section>`;
  const visibles = verTodos ? usos : usos.slice(0, 40);
  const porMes = [];
  visibles.forEach(u => { const k = u.fecha.slice(0, 7); let g = porMes.find(x => x.k === k); if (!g) { g = { k, us: [] }; porMes.push(g); } g.us.push(u); });
  return `<section class="pf-diario" aria-labelledby="pf-diario-t">${cabeza}
    ${delMes.length ? `<p class="rd-nota">Este mes: ${A().plural(delMes.length, "vez", "veces")} · ${A().plural(new Set(delMes.map(u => u.perfumeId)).size, "perfume distinto", "perfumes distintos")}.</p>` : ""}
    ${porMes.map(g => `<h3 class="pf-mes">${esc(M.nombreMes(g.k))}</h3><ul class="pf-dias">${g.us.map(u => {
      const p = D.una(u.perfumeId);
      const det = [M.nombreDe(M.OCASIONES, u.ocasion), u.horas != null ? `${A().num(u.horas)} h` : "", u.cumplidos ? A().plural(u.cumplidos, "cumplido", "cumplidos") : "", u.rociadas ? A().plural(u.rociadas, "rociada", "rociadas") : ""].filter(Boolean).join(" · ");
      return `<li><button type="button" class="pf-dia" data-pfh-uso="${esc(u.id)}">
        <span class="pf-dia-f">${esc(M.fechaDiario(u.fecha, hoy))}</span>
        ${p ? A().fotoHTML(p, "ro-foto pf-foto pf-dia-foto") : `<span class="ro-foto pf-foto pf-dia-foto is-vacia" aria-hidden="true"><span data-icon="perfume"></span></span>`}
        <span class="pf-dia-t"><b>${esc(p ? p.nombre : "Un perfume que borraste")}</b>${det ? `<small>${esc(det)}</small>` : `<small>Toca para contar cómo te fue</small>`}${u.comentario ? `<small class="pf-dia-c">«${esc(u.comentario)}»</small>` : ""}</span>
      </button></li>`;
    }).join("")}</ul>`).join("")}
    ${!verTodos && usos.length > 40 ? `<button type="button" class="lib-btn-sec lib-btn-ancho" data-pfh-todos>Ver todo (${usos.length})</button>` : ""}
  </section>`;
}
function render() {
  if (!D.cargada()) { app.innerHTML = D.error() ? `<p class="rd-nota">No pude leer tus perfumes. Revisa tu conexión.</p>` : `<p class="rd-nota">Cargando…</p>`; return; }
  const tengo = D.lista().filter(p => p.estado === "tengo");
  // Sin clima: se pide (y si falla, se reintenta recién al minuto).
  if (!clima && !pidiendo && C && Date.now() - intento > 60000) { intento = Date.now(); pedirClima(); }
  const ctx = contexto();
  const xs = sugerencias(ctx);
  const puestos = D.usos().filter(u => u.fecha === D.hoy()).map(u => ({ u, p: D.una(u.perfumeId) })).filter(x => x.p);
  const n = masOpciones ? 6 : 3;
  app.innerHTML = `
    ${puestos.length ? `<section class="pf-caja pf-hoy-puesto" aria-label="Lo que te pusiste hoy">${puestos.map(x => `<div class="pf-puesto-fila">
      <span class="pf-puesto-t">Hoy te pusiste <a href="#perf-ficha/${encodeURIComponent(x.p.id)}">${esc(x.p.nombre)}</a></span>
      <button type="button" class="link-btn pf-contar" data-pfh-uso="${esc(x.u.id)}">${x.u.horas != null || x.u.cumplidos != null || x.u.ocasion ? "Cambiar cómo te fue" : "Contar cómo te fue"}</button></div>`).join("")}</section>` : ""}
    <section class="pf-caja pf-hoy-sug" aria-labelledby="pf-hoy-t">
      <h2 class="ro-sub" id="pf-hoy-t">${puestos.length && ctx.momento === "noche" ? "¿Y para la noche?" : "¿Qué me pongo hoy?"}</h2>
      ${tengo.length ? `${climaHTML()}
      <div class="lug-chips pf-hoy-chips" role="group" aria-label="Ocasión">${chip("ocasion", "", "Cualquiera", !est.ocasion)}${M.OCASIONES.map(([v, t]) => chip("ocasion", v, t, est.ocasion === v)).join("")}</div>
      <div class="lug-chips pf-hoy-chips" role="group" aria-label="Momento">${M.MOMENTOS.map(([v, t]) => chip("momento", v, t, ctx.momento === v)).join("")}</div>
      ${xs.length ? `<ol class="pf-sug-lista">${xs.slice(0, n).map(sugHTML).join("")}</ol>
        ${xs.length > 3 ? `<button type="button" class="link-btn pf-mas-op" data-pfh-mas>${masOpciones ? "Ver menos" : "Ver más opciones"}</button>` : ""}`
        : `<p class="rd-nota">A tus perfumes no les queda nada. Cuéntame cuánto les queda en su ficha.</p>`}`
      : `<p class="rd-nota">Agrega los perfumes que tienes y te digo cuál va mejor cada día, según el clima, la ocasión y lo que no usas hace rato.</p>
        <button type="button" class="lib-btn" data-pfh-agregar>Agregar un perfume</button>`}
    </section>
    ${diarioHTML()}`;
  if (typeof renderIcons === "function") renderIcons(app);
  A().fotosGrandes(app);
}
app.addEventListener("click", e => {
  const t = e.target.closest("button");
  if (!t) return;
  const F = window.PerfumesForm;
  if (t.dataset.pfhClima != null) { est.clima = contexto().clima === t.dataset.pfhClima ? "" : t.dataset.pfhClima; render(); }
  else if (t.dataset.pfhOcasion != null) { est.ocasion = t.dataset.pfhOcasion; guardarEst(); render(); A().inicio(); }
  else if (t.dataset.pfhMomento != null) { est.momento = t.dataset.pfhMomento; render(); }
  else if (t.dataset.pfhPoner) {
    const p = D.una(t.dataset.pfhPoner);
    if (!p) return;
    const u = D.usoHoy(p.id);
    if (u) { if (F) F.uso(u.id, null, t); return; }
    const ult = D.usos().find(x => x.perfumeId === p.id && x.rociadas);
    D.anotar({ perfumeId: p.id, fecha: D.hoy(), ocasion: est.ocasion || "", rociadas: ult ? ult.rociadas : null }).catch(A().fallo);
    A().aviso(`Anotado: te pusiste ${p.nombre} hoy.`);
  }
  else if (t.dataset.pfhUso) { if (F) F.uso(t.dataset.pfhUso, null, t); }
  else if (t.hasAttribute("data-pfh-anotar")) { if (F) F.uso(null, {}, t); }
  else if (t.hasAttribute("data-pfh-agregar")) { if (F) F.agregar(t); }
  else if (t.hasAttribute("data-pfh-todos")) { verTodos = true; render(); }
  else if (t.hasAttribute("data-pfh-mas")) { masOpciones = !masOpciones; render(); }
});

D.al(() => { if (pantalla() === "perf-hoy") render(); });
window.addEventListener("hashchange", () => { if (pantalla() === "perf-hoy") { verTodos = false; render(); } });
document.addEventListener("DOMContentLoaded", () => { if (pantalla() === "perf-hoy") render(); });
// Cambió la ciudad en Ajustes de Ropa: el clima de antes no sirve.
if (window.RopaInspDatos && window.RopaInspDatos.al) window.RopaInspDatos.al(() => {
  if (clima && clima.k !== claveCiudad()) {
    clima = null; intento = 0;
    if (pantalla() === "perf-hoy") render();
    if (window.PerfumesApp) window.PerfumesApp.inicio();
  }
});
window.PerfumesHoy = { render, primera };
})();
