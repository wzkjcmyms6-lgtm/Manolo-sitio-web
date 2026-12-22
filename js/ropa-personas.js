// ---------- Ropa: personas que me inspiran (D-182) ----------
// Pedido del dueño (2026-12-22): que la IA de la ropa tenga la influencia de
// las personas que le gusta cómo se visten. En Inspiración, arriba: tus
// personas (un círculo con su foto o sus iniciales) y "Agregar". Si es alguien
// famoso (o un personaje), alcanza con el nombre; si es un amigo, unas 3 fotos
// de sus outfits (la IA mira solo la ropa, y su nombre no se manda) o lo que
// cuentes. Manolo resume cómo se viste y tú lo corriges. Al abrir una: cómo se
// viste, sus trucos, lo que suele llevar (qué tienes y qué te falta, con "A mi
// lista") y "Vísteme así hoy". En "¿Qué me pongo?" eliges a quién parecerte
// (js/ropa-outfits.js) y tu estilista la conoce (js/ropa-estilista.js).
// window.RopaPersonas: disponible(), html() (lo pinta Inspiración), agregar(
// desde), ver(id, desde), cara(p), ideaHTML(outfit, atributos).
// Lógica: js/ropa-personas-motor.js; datos: js/ropa-personas-datos.js; la IA:
// js/ropa-ia.js (persona, puente versión 14).
(function () {
"use strict";
const M = window.RopaMotor, P = window.RopaPersonasMotor, D = window.RopaDatos, DP = window.RopaPersonasDatos, I = window.RopaInspMotor, L = window.Lectura;
if (!M || !P || !D || !DP || !I || !L) return;
const { esc } = L;
const IA = () => window.RopaIA, A = () => window.RopaApp, DD = () => window.RopaComprasDatos, K = () => window.RopaComprasMotor;
const app = document.getElementById("rin-app");
const pantalla = () => location.hash.replace(/^#/, "").split("/")[0];
const icono = n => `<span data-icon="${n}" aria-hidden="true"></span>`;
const pintarIconos = el => { if (typeof renderIcons === "function") renderIcons(el); };
const aviso = (t, d, v) => A().aviso(t, d, v);
const fallo = e => A().fallo(e);
const disponible = () => !!(IA() && IA().personas && IA().personas());
const minuscula = t => (/^\p{Lu}\p{Ll}/u.test(t) && !/^(Tu|Tus) /.test(t) ? t.charAt(0).toLowerCase() + t.slice(1) : t.replace(/^Tu(s?) /, "tu$1 "));

// ---------- El círculo de cada una, y de quién sale un outfit ----------
const cara = p => `<span class="rpe-cara" aria-hidden="true">${p.fotos[0] && p.fotos[0].mini ? `<img src="${esc(p.fotos[0].mini)}" alt="" decoding="async">` : esc(P.iniciales(p.nombre))}</span>`;
// "Idea de David Beckham: polera blanca lisa con jean recto". o: { personas
// [ids], idea }; attrs: lo que lleva el botón (para abrir a esa persona).
function ideaHTML(o, attrs) {
  const xs = ((o && o.personas) || []).map(id => DP.una(id)).filter(Boolean);
  if (!xs.length) return "";
  const dentro = `<span class="rpe-caras">${xs.slice(0, 2).map(cara).join("")}</span><span>Idea de <b>${esc(P.enLista(xs.map(p => p.nombre)))}</b>${o.idea ? `: ${esc(minuscula(o.idea))}` : ""}</span>`;
  return `<button type="button" class="rof-insp rof-idea" ${attrs || ""} data-rpe-de="${esc(xs[0].id)}" aria-haspopup="dialog">${dentro}</button>`;
}

// ---------- En Inspiración ----------
function html() {
  const xs = DP.lista();
  if (!xs.length && !disponible()) return "";
  return `<section class="rpe" aria-labelledby="rpe-t"><h2 class="ro-sub" id="rpe-t">${icono("user")}Personas que me inspiran</h2>
    ${xs.length ? `<ul class="rpe-lista">${xs.map(p => `<li><button type="button" class="rpe-p" data-rpe-ver="${esc(p.id)}" aria-haspopup="dialog">${cara(p)}<span>${esc(p.nombre)}</span></button></li>`).join("")}
      ${disponible() && xs.length < P.MAX_PERSONAS ? `<li><button type="button" class="rpe-p is-mas" data-rpe-mas aria-haspopup="dialog"><span class="rpe-cara">${icono("plus")}</span><span>Agregar</span></button></li>` : ""}</ul>`
    : `<div class="rpe-vacio"><p>¿Te gusta cómo se viste alguien? Agrégalo (un famoso, un personaje o un amigo) y tu estilista toma su estilo, siempre con tu ropa.</p>
      <button type="button" class="lib-btn" data-rpe-mas aria-haspopup="dialog">${icono("plus")}Agregar a alguien</button></div>`}</section>`;
}
if (app) app.addEventListener("click", e => {
  const v = e.target.closest("[data-rpe-ver]"), m = e.target.closest("[data-rpe-mas]");
  if (v) ver(v.dataset.rpeVer, v);
  else if (m) agregar(m);
});

// ---------- Agregar (o hacerla de nuevo) ----------
let f = null;        // { id (si es de nuevo), nombre, texto, fotos [registros o las que tenía], pedirTexto, error, pensando }
let turno = 0;
const H = () => A().hoja("rpe-hoja");
function agregar(desde, id) {
  if (!disponible()) { aviso(IA() && IA().sinInternet() ? "Sin internet: para esto hace falta conexión." : "Para esto hace falta la IA (Ajustes de Ropa)."); return; }
  const p = id ? DP.una(id) : null;
  if (!p && DP.lista().length >= P.MAX_PERSONAS) { aviso(`Ya tienes ${P.MAX_PERSONAS} personas: borra una para agregar otra.`); return; }
  // Hacer de nuevo a una que contaste: desde lo que contaste, no por su nombre.
  const contada = !!p && p.fuente === "texto";
  f = { id: p ? p.id : "", nombre: p ? p.nombre : "", texto: contada ? p.resumen : "", fotos: p ? p.fotos.slice() : [], pedirTexto: contada, error: "", pensando: false };
  pintarForm(desde, "[name=nombre]");
}
function pintarForm(desde, foco) {
  const h = H();
  h.mostrar(f.id ? `De nuevo: ${f.nombre}` : "¿Quién te inspira?", f.pensando ? esperaHTML() : `<form class="rin-form rpe-form" novalidate>
    <label class="rd-campo">Su nombre<input class="lib-input" name="nombre" maxlength="50" value="${esc(f.nombre)}" placeholder="Por ejemplo: David Beckham" autocomplete="off" autocapitalize="words" autocorrect="off" spellcheck="false" enterkeyhint="done"></label>
    <div class="ro-campo"><span class="rpe-et">Fotos de sus outfits <small>(si no es alguien conocido)</small></span>
      <ul class="rpe-fotos">${f.fotos.map((x, i) => `<li><img src="${esc(x.mini)}" alt="Foto ${i + 1}"><button type="button" class="rpe-foto-x" data-rpe-f="quitar" data-i="${i}" aria-label="Quitar la foto ${i + 1}">${icono("close")}</button></li>`).join("")}
        ${f.fotos.length < P.MAX_FOTOS ? `<li><label class="rpe-foto-mas">${icono("camera")}<span>${f.fotos.length ? "Otra" : "Subir"}</span><input type="file" accept="image/*" multiple class="lug-oculto" data-rpe-fotos aria-label="Subir fotos de sus outfits"></label></li>` : ""}</ul></div>
    ${f.pedirTexto ? `<label class="rd-campo">O cuéntame cómo se viste<textarea class="lib-input" name="texto" rows="3" maxlength="600" placeholder="Por ejemplo: todo negro, poleras sueltas y zapatillas blancas">${esc(f.texto)}</textarea></label>` : ""}
    <p class="rd-nota">Si es famoso o un personaje, alcanza con el nombre. Si es un amigo, sube unas 3 fotos: la IA mira solo la ropa y no le mando su nombre.</p>
    <p class="rin-error" data-rpe-error role="alert"${f.error ? "" : " hidden"}>${esc(f.error)}</p>
    <button type="submit" class="lib-btn">${icono("sparkle")}Ver cómo se viste</button>
    <p class="rd-nota rpe-costo">Son unos centavos de dólar, una sola vez.</p></form>`, foco);
  if (desde) h.volver = desde;
  pintarIconos(h.el);
  h.alCerrar = () => { f = null; };
  h.el.oninput = e => {
    if (!f) return;
    if (e.target.name === "nombre") f.nombre = e.target.value;
    if (e.target.name === "texto") f.texto = e.target.value;
    const err = h.el.querySelector("[data-rpe-error]");
    if (err && !err.hidden) { f.error = ""; err.hidden = true; }
  };
  h.el.onchange = e => {
    const inp = e.target.closest("[data-rpe-fotos]");
    if (!inp || !inp.files || !inp.files.length || !f) return;
    const mio = f, archivos = [...inp.files].filter(x => /^image\//.test(x.type || "image/")).slice(0, P.MAX_FOTOS - f.fotos.length);
    DP.preparar(archivos).then(rs => { if (f !== mio) return; f.fotos = f.fotos.concat(rs).slice(0, P.MAX_FOTOS); f.error = ""; pintarForm(null, "[type=submit]"); },
      x => { if (f === mio) { f.error = (x && x.message) || "No pude leer esa foto."; pintarForm(); } });
  };
  h.el.onclick = e => {
    const b = e.target.closest("[data-rpe-f]");
    if (b && f && b.dataset.rpeF === "quitar") { f.fotos.splice(Number(b.dataset.i), 1); pintarForm(null, "[type=submit]"); }
  };
  h.el.onsubmit = e => { e.preventDefault(); if (f && !f.pensando) preguntar(); };
}
const esperaHTML = () => `<div class="ro-ia-espera rpe-espera" role="status">${cara({ nombre: f.nombre, fotos: f.fotos })}
  <p><span class="rsp-rueda" aria-hidden="true"></span><b>Mirando cómo se viste ${esc(M.mayusCada(f.nombre))}…</b></p>
  <p class="rd-nota">${f.fotos.length ? "Solo la ropa de las fotos." : "Si hace falta, lo busco en internet."} Tarda unos segundos; puedes cerrar y te aviso.</p></div>`;
// Una foto más chica alcanza para ver la ropa (y cuesta menos).
async function paraMirar(x) {
  const r = x.blob ? x : await DP.Fotos.leer(x.id).catch(() => null);
  const blob = r && r.blob ? r.blob : x.mini ? await fetch(x.mini).then(y => y.blob()) : null;
  if (!blob) return null;
  const chica = window.FotosLocales && window.FotosLocales.achicar ? await window.FotosLocales.achicar(blob, 1024, "#ffffff").catch(() => blob) : blob;
  return { imagen: await IA().aBase64(chica), tipo: chica.type || "image/jpeg" };
}
async function preguntar() {
  const nombre = M.mayusCada(f.nombre), texto = f.texto.replace(/\s+/g, " ").trim(), mio = f, este = ++turno;
  const mal = nombre.length < 2 ? "Escribe su nombre." : DP.lista().some(p => p.id !== f.id && M.plano(p.nombre) === M.plano(nombre)) ? "Ya la tienes en tus personas." : f.pedirTexto && !f.fotos.length && texto.length > 0 && texto.length < 10 ? "Cuéntame un poco más." : "";
  if (mal) { f.error = mal; pintarForm(null, "[name=nombre]"); return; }
  f.nombre = nombre; f.error = ""; f.pensando = true;
  pintarForm();
  H().alCerrar = () => { f = null; };
  const fuente = mio.fotos.length ? "fotos" : texto ? "texto" : "nombre";
  const sigue = () => f === mio && este === turno;   // la hoja sigue abierta con esto
  try {
    const fotos = fuente === "fotos" ? (await Promise.all(mio.fotos.map(paraMirar))).filter(Boolean) : [];
    const r = await IA().persona(fuente === "fotos" ? { fotos } : fuente === "texto" ? { texto } : { nombre });
    const e = P.estiloDe(r && r.persona);
    if (!e.conoce || !e.resumen) {
      throw Object.assign(new Error(fuente === "fotos" ? "En esas fotos no veo bien la ropa. Prueba con otras, de cuerpo entero." : `No sé bien cómo se viste ${nombre}. Sube unas 3 fotos de sus outfits o cuéntame cómo se viste.`), { pedirTexto: fuente !== "fotos" });
    }
    const datos = Object.assign(e, { nombre, fuente, fotos: mio.fotos });
    const id = mio.id ? await DP.cambiar(mio.id, datos) : await DP.crear(datos);
    if (sigue() && DP.una(id)) { f = null; ver(id, null, true); return; }
    if (sigue()) H().cerrar();
    aviso(`Listo: ya sé cómo se viste ${nombre}. Está en Inspiración.`);
  } catch (x) {
    const texto_ = (x && x.message) || "La IA no pudo. Intenta de nuevo.";
    if (sigue()) { f.pensando = false; f.error = texto_; if (x && x.pedirTexto) f.pedirTexto = true; pintarForm(null, x && x.pedirTexto ? "[name=texto]" : "[type=submit]"); }
    else aviso(texto_);
  }
}

// ---------- Una persona ----------
let abierta = null;   // { id, actualizando }
const chips = xs => (xs.length ? `<ul class="ro-infos">${xs.join("")}</ul>` : "");
const puntos = cs => `<span class="ro-puntos" aria-hidden="true">${cs.slice(0, 2).map(c => `<i style="background:${esc(M.COLOR[c] ? M.COLOR[c].hex : "#888")}"></i>`).join("")}</span>`;
function filaHTML(x, k) {
  const p = x.id ? D.una(x.id) : null;
  const ya = DD() && K() ? DD().deClave(K().clave(x)) : null;
  const pie = x.hay === "si" ? `Tienes: ${M.titulo(p)}` : x.hay === "casi" ? `Lo más cercano: ${M.titulo(p)}` : "Te falta";
  return `<li class="rpe-fila is-${x.hay}">
    ${p ? `<a class="rpe-mia" href="#ropa-prenda/${encodeURIComponent(p.id)}" data-rpe-ir aria-label="Ver ${esc(M.titulo(p))}">${A().fotoHTML(p, "ro-foto").replace(/ alt="[^"]*"/, ' alt=""')}</a>` : `<span class="rpe-mia is-falta" aria-hidden="true">${puntos(x.colores)}</span>`}
    <span class="rpe-fila-t"><b>${esc(x.nombre)}</b><small>${x.hay === "si" ? icono("check") : ""}${esc(pie)}</small></span>
    ${x.hay === "si" ? "" : `<span class="rpe-fila-b">${ya ? `<span class="rin-en-lista">${icono("check")}En tu lista</span>` : DD() && K() ? `<button type="button" class="rin-lista" data-rpe="lista" data-k="${k}">${icono("plus")}A mi lista<span class="visually-hidden"> de deseos: ${esc(x.nombre)}</span></button>` : ""}
      <a class="rin-buscar" href="${esc(I.buscarEnPinterest(x))}" target="_blank" rel="noopener">Ver ideas${icono("externo")}<span class="visually-hidden"> de ${esc(x.nombre)} en Pinterest (se abre aparte)</span></a></span>`}</li>`;
}
function hojaHTML(p, recien) {
  const c = P.comparar(p, D.lista());
  return `<div class="rpe-una">
    ${recien ? `<p class="tmp-ok rpe-ok" role="status">Listo. Así se viste, según ${p.fuente === "fotos" ? "sus fotos" : "la IA"}: si algo no es así, corrígelo.</p>` : ""}
    <div class="rpe-cab">${p.fotos.length ? `<ul class="rpe-tira">${p.fotos.map((x, i) => `<li><img src="${esc(x.mini)}" data-foto="${esc(x.id)}" alt="Outfit ${i + 1} de ${esc(p.nombre)}" decoding="async"></li>`).join("")}</ul>` : cara(p)}
      ${p.quien ? `<p class="rd-nota">${esc(p.quien)}</p>` : ""}</div>
    <p class="rpe-resumen">${esc(p.resumen)}</p>
    ${chips(p.claves.map(t => `<li class="ro-info">${esc(t)}</li>`))}
    ${chips(p.colores.map(id => `<li class="ro-info"><i class="ro-muestra" style="background:${esc(M.COLOR[id].hex)}" aria-hidden="true"></i>${esc(M.nombreColor(id))}</li>`))}
    <button type="button" class="lib-btn rpe-vestirme" data-rpe="vestirme">${icono("outfit")}Vísteme así hoy</button>
    ${p.consejos.length ? `<h4 class="ro-mas-t">Sus trucos</h4><ul class="rpe-trucos">${p.consejos.map(t => `<li>${esc(t)}</li>`).join("")}</ul>` : ""}
    ${c.total ? `<h4 class="ro-mas-t">Lo que suele llevar</h4><p class="rd-nota">${esc(P.frase(c))}</p><ul class="rpe-filas">${c.filas.map(filaHTML).join("")}</ul>` : ""}
    ${abierta && abierta.actualizando ? `<p class="rd-nota" role="status"><span class="rsp-rueda rin-rueda" aria-hidden="true"></span>Ordenando lo que corregiste…</p>` : ""}
    <div class="rpe-bot"><button type="button" class="link-btn" data-rpe="corregir">${icono("edit")}Corregir</button>
      ${disponible() ? `<button type="button" class="link-btn" data-rpe="otra">${icono("swap")}Hacerla de nuevo</button>` : ""}
      <button type="button" class="link-btn rpe-borrar" data-rpe="borrar">${icono("trash")}Borrar</button></div>
    ${p.corregido ? `<p class="rd-nota rpe-pie">Corregido por ti.</p>` : ""}</div>`;
}
function ver(id, desde, recien) {
  const p = DP.una(id);
  if (!p) return;
  const h = H();
  abierta = { id, actualizando: false };
  h.mostrar(p.nombre, hojaHTML(p, recien));
  if (desde) h.volver = desde;
  prepararHoja(h);
}
function prepararHoja(h) {
  h.alCerrar = () => { abierta = null; };
  pintarIconos(h.el);
  h.el.querySelectorAll("img[data-foto]").forEach(img => { if (D.Fotos) D.Fotos.url(img.dataset.foto, "media").then(u => { if (u) img.src = u; }); });
  h.el.onchange = null; h.el.onsubmit = null; h.el.oninput = null;
  h.el.onclick = e => {
    const p = abierta && DP.una(abierta.id);
    if (!p) return;
    if (e.target.closest("[data-rpe-ir]")) { h.volver = null; h.cerrar(); return; }
    const b = e.target.closest("[data-rpe]");
    if (!b) return;
    const a = b.dataset.rpe;
    if (a === "vestirme") { h.volver = null; h.cerrar(); if (window.RopaOutfits && window.RopaOutfits.como) window.RopaOutfits.como([p.id]); }
    else if (a === "lista") aMiLista(p, Number(b.dataset.k), b);
    else if (a === "corregir") corregir(p);
    else if (a === "otra") agregar(null, p.id);
    else if (a === "borrar") quitar(p);
  };
}
// Lo que cambió mientras está abierta (tu lista, tu ropa, lo que corregiste).
function repintar() {
  const h = H(), p = abierta && DP.una(abierta.id), c = h.abierta() && h.el.querySelector(".rpe-una");
  if (!p || !c) return;
  const y = h.el.querySelector(".budget-sheet-panel"), alto = y ? y.scrollTop : 0;
  c.outerHTML = hojaHTML(p);
  prepararHoja(h);
  if (y) y.scrollTop = alto;
}
function aMiLista(p, k, b) {
  const x = P.comparar(p, D.lista()).filas[k];
  if (!x || !DD()) return;
  b.disabled = true;
  DD().agregar({ grupo: x.grupo, tipo: x.tipo, colores: x.colores }, { origen: "persona", nota: `Para vestirme como ${p.nombre}` })
    .then(() => { repintar(); }, e => { b.disabled = false; fallo(e); });
}
function quitar(p) {
  const doc = DP.crudo(p.id), h = H();
  h.volver = null;
  h.cerrar();
  DP.borrar(p.id).catch(fallo);
  aviso(`Borraste a ${p.nombre}.`, () => DP.restaurar(p.id, doc).catch(fallo), () => DP.soltar(p.fotos));
}
// Corregir: su nombre y cómo se viste, con tus palabras. Si la IA está, ordena
// sola las prendas y los colores según lo que escribiste (tu texto queda igual).
function corregir(p) {
  const h = H();
  h.mostrar(`Corregir: ${p.nombre}`, `<form class="rin-form" novalidate>
    <label class="rd-campo">Su nombre<input class="lib-input" name="nombre" maxlength="50" value="${esc(p.nombre)}" autocomplete="off" autocapitalize="words" spellcheck="false"></label>
    <label class="rd-campo">Cómo se viste<textarea class="lib-input" name="resumen" rows="6" maxlength="600">${esc(p.resumen)}</textarea></label>
    <p class="rd-nota">Escríbelo como tú lo ves: así te visto. ${disponible() ? "Sus prendas y colores se ordenan solos con lo que escribas." : ""}</p>
    <p class="rin-error" data-rpe-error role="alert" hidden></p>
    <div class="ro-form-botones"><button type="button" class="lib-btn-sec" data-rpe="volver">Cancelar</button><button type="submit" class="lib-btn">Guardar</button></div></form>`, "[name=resumen]");
  h.alCerrar = null;
  h.el.onchange = null; h.el.oninput = null;
  h.el.onclick = e => { if (e.target.closest('[data-rpe="volver"]')) ver(p.id); };
  h.el.onsubmit = e => {
    e.preventDefault();
    const nombre = M.mayusCada(h.el.querySelector("[name=nombre]").value), resumen = h.el.querySelector("[name=resumen]").value.replace(/\s+/g, " ").trim().slice(0, 600);
    const mal = nombre.length < 2 ? "Escribe su nombre." : resumen.length < 10 ? "Cuéntame un poco más cómo se viste." : "", err = h.el.querySelector("[data-rpe-error]");
    if (mal) { err.textContent = mal; err.hidden = false; return; }
    const cambio = resumen !== p.resumen, datos = Object.assign({}, p, { nombre, resumen, corregido: p.corregido || cambio });
    DP.cambiar(p.id, datos).catch(fallo);
    ver(p.id);
    if (cambio && disponible()) ordenarCorregido(p.id, datos);
  };
}
let ordenadas = 0;
async function ordenarCorregido(id, datos) {
  const esta = ++ordenadas;
  if (abierta && abierta.id === id) { abierta.actualizando = true; repintar(); }
  try {
    const r = await IA().persona({ texto: datos.resumen }), e = P.estiloDe(r && r.persona), ya = DP.una(id);
    // Si la corregiste otra vez (o la borraste) mientras tanto, esto ya no va.
    if (e.resumen && ya && ya.resumen === P.estiloDe(datos).resumen) await DP.cambiar(id, Object.assign({}, ya, { claves: e.claves, colores: e.colores, prendas: e.prendas, estilo: e.estilo, formalidad: e.formalidad, consejos: e.consejos }));
  } catch (x) { aviso(`Guardé lo que escribiste. ${(x && x.message) || ""}`.trim()); }
  if (esta === ordenadas && abierta && abierta.id === id) { abierta.actualizando = false; repintar(); }
}

// ---------- Cuándo se pinta ----------
const inspiracion = () => { if (pantalla() === "ropa-inspiracion" && window.RopaInsp) window.RopaInsp.render(); };
DP.al(() => { inspiracion(); repintar(); });
if (DD()) DD().al(repintar);
if (IA()) IA().alCambiar(inspiracion);
// Desde cualquier lado: "Idea de …" abre a esa persona.
document.addEventListener("click", e => {
  const b = e.target.closest("[data-rpe-de]");
  if (b && !b.closest(".budget-sheet")) ver(b.dataset.rpeDe, b);
});

window.RopaPersonas = { disponible, html, agregar, ver, cara, ideaHTML };
})();
