// ---------- Ropa: "Buscarla en la tienda" (D-184) ----------
// Pedido del dueño (2026-12-22): "si la prenda se ve conocida, o si yo le pongo
// la marca, que la IA busque cómo se ve en el catálogo de esa tienda". En la
// ficha de cada prenda: su marca y el código de la etiqueta de adentro (lo
// escribes o le sacas foto); la IA la busca y muestra lo que encontró al lado de
// tu foto. Con el código sale la exacta (en Gap, Levi's, Nike y otras, directo y
// casi gratis); sin él, hasta 4 parecidas. Nada cambia
// hasta que tocas "Es esta" (con Deshacer): queda la foto del catálogo (la tuya
// sigue guardada), el nombre del modelo y su link. Si una tienda no deja traer
// su foto, se abre su página y la subes tú. Solo busca cuando lo pides (cuesta
// entre 2 y 15 centavos de dólar). Si cierras mientras busca, sigue y te avisa.
// window.RopaCatalogo: disponible(), enFicha(p) (lo pinta js/ropa.js), abrir(
// id, desde).
// Lógica: js/ropa-catalogo-motor.js; la foto: js/ropa-foto.js (delCatalogo); la
// IA: js/ropa-ia.js (buscarCatalogo, puente versión 15).
(function () {
"use strict";
const M = window.RopaMotor, C = window.RopaCatalogoMotor, D = window.RopaDatos, L = window.Lectura;
if (!M || !C || !D || !L) return;
const { esc } = L;
const IA = () => window.RopaIA, A = () => window.RopaApp, RF = () => window.RopaFoto;
const icono = n => `<span data-icon="${n}" aria-hidden="true"></span>`;
const pintarIconos = el => { if (typeof renderIcons === "function") renderIcons(el); };
const disponible = () => !!(IA() && IA().catalogo && IA().catalogo());
const enPrenda = () => /^#ropa-prenda\//.test(location.hash);
const refrescar = () => { if (enPrenda()) A().renderFicha(); };
const H = () => A().hoja("rcg-hoja");

const trabajos = new Map();   // id de la prenda → { estado: "buscando" | "listo", pedido, res }
let f = null;                 // lo que se está llenando: { id, marca, codigo, etiqueta (registro), error, antes (lo que ya viste y no era: { marca, codigo, no }) }
let abierta = "";             // de qué prenda es la hoja
const mirando = id => abierta === id && H().abierta();

// ---------- En la ficha ----------
function enFicha(p) {
  const c = p.catalogo, t = trabajos.get(p.id), puede = disponible() && p.estado !== "fuera";
  if (!c && !puede) return "";
  const boton = (texto, clase) => `<button type="button" class="link-btn${clase || ""}" data-rcg-abrir="${esc(p.id)}" aria-haspopup="dialog">${texto}</button>`;
  const pide = !puede ? "" : t && t.estado === "buscando" ? `<p class="rft-hace" role="status"><span class="rsp-rueda" aria-hidden="true"></span>Buscándola en la tienda…</p>`
    : t ? boton(`${icono("search")}Ver lo que encontré`) : c ? boton("Buscarla de nuevo") : boton(`${icono("search")}Buscarla en la tienda${p.marca ? ` de ${esc(p.marca)}` : ""}`);
  return `<div class="rcg-ficha">${c ? `<p class="rcg-de">Es <b>${esc([p.marca, c.nombre].filter(Boolean).join(" "))}</b>${c.url ? ` · <a href="${esc(c.url)}" target="_blank" rel="noopener">Ver en ${esc(c.tienda || "la tienda")}${icono("externo")}</a>` : ""}</p>` : ""}${pide}</div>`;
}
document.addEventListener("click", e => {
  const b = e.target.closest("[data-rcg-abrir]");
  if (b) abrir(b.dataset.rcgAbrir, b);
});

// ---------- Qué buscar ----------
function abrir(id, desde) {
  const p = D.una(id), t = trabajos.get(id);
  if (!p) return;
  if (!disponible()) { A().aviso(IA() && IA().sinInternet() ? "Sin internet: para esto hace falta conexión." : "Para esto hace falta la IA (Ajustes de Ropa)."); return; }
  if (t) { mostrar(p, t, desde); return; }
  f = { id, marca: p.marca, codigo: p.catalogo ? p.catalogo.codigo : "", etiqueta: null, error: "" };
  formulario(desde);
}
// Tu foto, al lado: sin fondo si ya está así (se compara mejor); si no, la que sacaste.
const miaHTML = p => {
  const v = p.versiones, o = v.recorte || v.original || p.fotos[0];
  return o ? `<span class="ro-foto${v.recorte ? " is-limpia" : ""}"><img src="${esc((v.original || {}).mini || (p.fotos[0] && p.fotos[0].mini) || "")}" data-foto="${esc(o.id)}" alt="Tu foto de ${esc(M.titulo(p))}" decoding="async"></span>` : `<span class="ro-foto is-vacia" aria-hidden="true">${icono("ropa")}</span>`;
};
function preparar(h, id) {
  abierta = id;
  // Al cerrar, el foco vuelve al botón de la ficha (que se pudo volver a pintar).
  h.alCerrar = () => { abierta = ""; f = null; setTimeout(() => { const b = document.querySelector("[data-rcg-abrir]"); if (b && (!document.activeElement || document.activeElement === document.body)) b.focus({ preventScroll: true }); }, 240); };
  h.el.onclick = null; h.el.onchange = null; h.el.oninput = null; h.el.onsubmit = null;
  pintarIconos(h.el);
  h.el.querySelectorAll("img[data-foto]").forEach(img => { if (D.Fotos) D.Fotos.url(img.dataset.foto, "media").then(u => { if (u && img.isConnected) img.src = u; }); });
}
function formulario(desde, foco) {
  const p = D.una(f.id), h = H();
  if (!p) { h.cerrar(); return; }
  const marcas = M.sugerirMarcas("", D.lista(), p.grupo, 12).concat(M.MARCAS).filter((m, i, a) => a.indexOf(m) === i);
  h.mostrar("Buscarla en la tienda", `<form class="rin-form rcg-form" novalidate>
    <div class="rcg-mia">${miaHTML(p)}<b>${esc(M.titulo(p))}</b></div>
    <label class="rd-campo">Marca<input class="lib-input" name="marca" maxlength="40" list="rcg-marcas" value="${esc(f.marca)}" placeholder="Por ejemplo: Gap" autocomplete="off" autocapitalize="words" autocorrect="off" spellcheck="false"><datalist id="rcg-marcas">${marcas.map(m => `<option value="${esc(m)}">`).join("")}</datalist></label>
    <label class="rd-campo">Código de la etiqueta (si lo tienes)<input class="lib-input" name="codigo" maxlength="40" value="${esc(f.codigo)}" placeholder="Por ejemplo: ${esc(C.ejemplo(f.marca))}" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" enterkeyhint="search"></label>
    ${f.etiqueta ? `<div class="rcg-etq"><img src="${esc(f.etiqueta.mini)}" alt="La etiqueta"><span>${icono("check")}Leeré el código de aquí</span><button type="button" class="rpu-x" data-rcg="sin-etiqueta" aria-label="Quitar la foto de la etiqueta">${icono("close")}</button></div>`
    : `<label class="lib-btn-sec rcg-sacar">${icono("camera")}<span>O sácale foto a la etiqueta</span><input type="file" accept="image/*" class="lug-oculto" data-rcg-etiqueta aria-label="Foto de la etiqueta de adentro"></label>`}
    <p class="rd-nota">El código está adentro, en la etiqueta chiquita detrás de la de lavado (en Gap empieza con S/; el que dice RN no sirve). Con él sale la exacta; sin él, te muestro parecidas y tú eliges.</p>
    <p class="rin-error" data-rcg-error role="alert"${f.error ? "" : " hidden"}>${esc(f.error)}</p>
    <button type="submit" class="lib-btn rcg-buscar">${icono("search")}Buscar</button>
    <p class="rd-nota rpe-costo">Cuesta entre 2 y 15 centavos de dólar: con el código, casi siempre 2.</p></form>`, foco);
  if (desde) h.volver = desde;
  preparar(h, p.id);
  h.el.oninput = e => {
    if (!f) return;
    if (e.target.name === "marca") { f.marca = e.target.value; h.el.querySelector("[name=codigo]").placeholder = `Por ejemplo: ${C.ejemplo(f.marca)}`; }
    if (e.target.name === "codigo") f.codigo = e.target.value;
    const x = h.el.querySelector("[data-rcg-error]");
    if (x && !x.hidden) { f.error = ""; x.hidden = true; }
  };
  h.el.onchange = e => {
    const inp = e.target.closest("[data-rcg-etiqueta]"), mio = f;
    if (!inp || !inp.files || !inp.files[0] || !f || !D.Fotos) return;
    D.Fotos.preparar(inp.files[0], "borrador", { clase: "etiqueta" }).then(r => { if (f === mio) { f.etiqueta = r; f.error = ""; formulario(null, "[type=submit]"); } },
      x => { if (f === mio) { f.error = (x && x.message) || "No pude leer esa foto."; formulario(); } });
  };
  h.el.onclick = e => { if (f && e.target.closest('[data-rcg="sin-etiqueta"]')) { f.etiqueta = null; formulario(null, "[data-rcg-etiqueta]"); } };
  h.el.onsubmit = e => { e.preventDefault(); if (f) buscar(); };
}

// ---------- Buscar ----------
const aFoto = async (blob, lado) => {
  const chica = lado && window.FotosLocales && window.FotosLocales.achicar ? await window.FotosLocales.achicar(blob, lado, "#ffffff").catch(() => blob) : blob;
  return { imagen: await IA().aBase64(chica), tipo: chica.type || "image/jpeg" };
};
// Tu prenda para comparar: sin fondo si ya está así; si no, la que sacaste.
async function fotoDe(p) {
  for (const x of [p.versiones.recorte, p.versiones.original, p.versiones.catalogo ? null : p.fotos[0]].filter(Boolean)) {
    const r = await D.Fotos.leer(x.id).catch(() => null);
    if (r && r.blob) return aFoto(r.blob, 900);
  }
  const m = (p.versiones.original || {}).mini || (!p.versiones.catalogo && p.fotos[0] && p.fotos[0].mini);
  return m ? aFoto(await fetch(m).then(x => x.blob()), 900) : null;
}
async function buscar() {
  const p = D.una(f.id), etiqueta = f.etiqueta, llenado = f, a = f.antes;
  // Con lo mismo que la vez pasada, que no vuelva a traer las que no eran.
  let pedido = C.pedido(p, f);
  if (a && !etiqueta && a.marca === pedido.marca && a.codigo === pedido.codigo) pedido = C.pedido(p, Object.assign({}, f, { no: a.no }));
  if (!p.fotos.length && !pedido.codigo && !etiqueta) { f.error = "Escribe el código o sácale foto a la etiqueta."; formulario(null, "[name=codigo]"); return; }
  const t = { estado: "buscando", pedido, res: null };
  trabajos.set(p.id, t);
  mostrar(p, t);
  refrescar();
  const nombre = M.tuPrenda(p);
  try {
    const foto = p.fotos.length ? await fotoDe(p).catch(() => null) : null;
    const r = await IA().buscarCatalogo(Object.assign({}, pedido, foto ? { foto } : {}, etiqueta ? { etiqueta: await aFoto(etiqueta.blob) } : {}));
    t.res = C.respuesta(r);
    t.estado = "listo";
  } catch (x) {
    trabajos.delete(p.id);
    const mal = (x && x.message) || "La IA no pudo. Intenta de nuevo.";
    refrescar();
    if (mirando(p.id)) { f = Object.assign(llenado, { error: mal }); formulario(null, "[type=submit]"); } else A().aviso(mal);
    return;
  }
  refrescar();
  const ya = D.una(p.id);
  if (!ya) { trabajos.delete(p.id); if (mirando(p.id)) H().cerrar(); return; }   // la borraste mientras tanto (en otro teléfono)
  if (mirando(p.id)) { mostrar(ya, t); return; }
  const n = t.res.opciones.length;
  A().aviso(!n ? `No encontré ${nombre} en la tienda.` : t.res.opciones[0].es === "misma" || t.res.opciones[0].exacta ? `Encontré ${nombre} en la tienda.` : `Encontré ${n === 1 ? "una parecida" : `${n} parecidas`} a ${nombre}.`, () => abrir(p.id), null, "Ver");
}

// ---------- Lo que encontró ----------
const bajar = t => (/^\p{Lu}\p{Ll}/u.test(t) ? t.charAt(0).toLowerCase() + t.slice(1) : t);
function opcionHTML(p, o, k) {
  const d = C.dice(o), det = [o.color, o.codigo].filter(Boolean).join(" · ");
  return `<li class="rcg-op"><div class="rcg-par">
      <figure>${miaHTML(p)}<figcaption>La tuya</figcaption></figure>
      <figure>${o.foto ? `<span class="ro-foto is-limpia"><img src="data:${esc(o.foto.tipo)};base64,${esc(o.foto.imagen)}" alt="${esc(o.nombre)}, en ${esc(o.tienda)}"></span>` : `<span class="ro-foto rcg-sin"><span>Esta tienda no deja traer su foto</span></span>`}<figcaption>${esc(o.tienda)}</figcaption></figure></div>
    <p class="rcg-n"><b>${esc(o.nombre)}</b>${det ? `<small>${esc(det)}</small>` : ""}</p>
    <p class="rcg-es${d.tono ? ` is-${d.tono}` : ""}">${d.tono === "si" ? icono("check") : ""}<span><b>${esc(d.texto)}</b>${o.porque ? `: ${esc(bajar(o.porque))}` : ""}</span></p>
    <div class="rcg-bot"><button type="button" class="lib-btn" data-rcg="es" data-k="${k}" aria-label="Es esta: ${esc(o.nombre)}">Es esta</button>
      <a class="lib-btn-sec" href="${esc(o.url)}" target="_blank" rel="noopener">Ver en la tienda${icono("externo")}</a></div>
    ${o.foto ? "" : `<label class="link-btn rcg-subir">${icono("camera")}<span>Subir su foto</span><input type="file" accept="image/*" class="lug-oculto" data-rcg-subir="${k}" aria-label="Subir la foto de ${esc(o.nombre)}"></label>
      <p class="rd-nota">Abre la tienda, deja apretada la foto, toca «Guardar en Fotos» y súbela aquí.</p>`}</li>`;
}
function mostrar(p, t, desde) {
  const h = H(), r = t.res;
  if (t.estado === "buscando") {
    h.mostrar("Buscarla en la tienda", `<div class="ro-ia-espera rcg-espera" role="status"><div class="rcg-mia">${miaHTML(p)}</div>
      <p><span class="rsp-rueda" aria-hidden="true"></span><b>Buscándola${t.pedido.marca ? ` en ${esc(t.pedido.marca)}` : ""}…</b></p>
      <p class="rd-nota">Puede tardar un minuto. Si cierras, sigue y te aviso.</p></div>`);
    if (desde) h.volver = desde;
    preparar(h, p.id);
    return;
  }
  const tt = C.titular(r, !!(t.pedido.codigo || r.codigo)), costo = C.costo(r.costo);
  h.mostrar("Lo que encontré", `<div class="rcg-res">
    <p class="rcg-t" role="status"><b>${esc(tt.titulo)}</b>${tt.nota ? ` ${esc(tt.nota)}` : ""}</p>
    ${r.codigo && !t.pedido.codigo ? `<p class="rd-nota">En la etiqueta leí el código <b>${esc(r.codigo)}</b>.</p>` : ""}
    ${r.opciones.length ? `<ul class="rcg-ops">${r.opciones.map((o, k) => opcionHTML(p, o, k)).join("")}</ul>` : ""}
    <button type="button" class="lib-btn-sec rcg-otra" data-rcg="otra">${icono("search")}${r.opciones.length ? "Ninguna es: buscar de nuevo" : "Buscar de nuevo"}</button>
    ${costo ? `<p class="rd-nota rpe-costo">${costo}</p>` : ""}</div>`);
  if (desde) h.volver = desde;
  preparar(h, p.id);
  h.el.onclick = e => {
    const b = e.target.closest("[data-rcg]");
    if (!b || b.disabled) return;
    if (b.dataset.rcg === "es") elegir(p.id, Number(b.dataset.k));
    else if (b.dataset.rcg === "otra") {
      trabajos.delete(p.id);
      refrescar();
      const van = C.pedido(p, { marca: t.pedido.marca || r.marca, codigo: t.pedido.codigo || r.codigo });
      f = { id: p.id, marca: van.marca, codigo: van.codigo, etiqueta: null, error: "", antes: { marca: van.marca, codigo: van.codigo, no: (t.pedido.no || []).concat(r.opciones.map(o => o.url)) } };
      formulario(null, "[name=codigo]");
    }
  };
  h.el.onchange = e => { const inp = e.target.closest("[data-rcg-subir]"); if (inp && inp.files && inp.files[0]) elegir(p.id, Number(inp.dataset.rcgSubir), inp.files[0]); };
}
const deBase64 = foto => fetch(`data:${foto.tipo};base64,${foto.imagen}`).then(r => r.blob());

// ---------- "Es esta" ----------
async function elegir(id, k, subida) {
  const p = D.una(id), t = trabajos.get(id), o = t && t.res && t.res.opciones[k], h = H();
  if (!p || !o || t.poniendo) return;
  t.poniendo = true;
  h.el.querySelectorAll("[data-rcg]").forEach(b => { b.disabled = true; });
  const bot = h.el.querySelector(`[data-rcg="es"][data-k="${k}"]`);
  if (bot) bot.textContent = subida || o.foto ? "Poniendo su foto…" : "Guardando…";
  const antes = D.crudo(id);
  try {
    let x = null;
    if (subida || o.foto) x = await RF().delCatalogo(id, subida || await deBase64(o.foto), subida ? undefined : o.sola);
    D.ponerCatalogo(id, C.cambios(p, o, { marca: t.pedido.marca, codigo: t.pedido.codigo || t.res.codigo, deLaIA: t.res.marca, fecha: D.hoy() })).catch(A().fallo);
    trabajos.delete(id);
    if (mirando(id)) h.cerrar();
    refrescar();
    // Deshacer: la prenda como estaba (con sus fotos) y la nueva se borra.
    A().aviso(x ? "Listo: quedó con la foto de la tienda." : "Listo: quedó con su modelo.", () => { D.restaurar(id, antes).catch(A().fallo); if (x) D.borrarFotos([x.nueva]); }, () => { if (x) D.borrarFotos(x.viejas); });
  } catch (e) {
    t.poniendo = false;
    if (mirando(id)) mostrar(D.una(id) || p, t);
    A().aviso((e && e.message) || "No pude poner esa foto. Intenta de nuevo.");
  }
}

if (IA()) IA().alCambiar(refrescar);
window.RopaCatalogo = { disponible, enFicha, abrir };
})();
