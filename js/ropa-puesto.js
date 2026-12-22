// ---------- Ropa: "¿Qué llevo puesto?" (D-180) ----------
// Te sacas una foto y la IA dice qué prendas de TU ropero llevas; tú lo
// revisas (cambiar, quitar, sumar) y queda anotado ese día: cuántas veces te
// pusiste cada una, cuánto te sale cada vez, tus números, tu calendario.
// A la IA le llega la foto, tu ropero en datos y unas láminas con la foto
// chiquita de cada prenda (para comparar con los ojos); de ti no dice nada y
// el puente no guarda nada. La foto, si quieres, queda en tu calendario, solo
// en este teléfono. Lo que lleva cuentas: js/ropa-puesto-motor.js.
// Se abre del "+" de Ropa y desde Outfits.
// window.RopaPuesto: disponible(), abrir(desde, fecha), fotoDe(fecha).
(function () {
"use strict";
const PM = window.RopaPuestoMotor, M = window.RopaMotor, D = window.RopaDatos, DO = window.RopaOutfitsDatos, L = window.Lectura;
if (!PM || !M || !D || !D.Fotos || !DO || !L) return;
const { esc } = L;
const IA = () => window.RopaIA, A = () => window.RopaApp;
const icono = n => `<span data-icon="${n}" aria-hidden="true"></span>`;
const disponible = () => !!(IA() && IA().quePuse && IA().quePuse());
const activas = () => D.lista().filter(p => p.estado !== "fuera");

// ---------- Estado ----------
let e = null;   // { paso, reg (tu foto), url, lista, nota, costo, fecha, guardar, eligiendo, error, turno, resultado }
let turno = 0;
const RECUERDA = "manolo.ropa.puesto.foto";
const guardarFoto = () => { try { return localStorage.getItem(RECUERDA) !== "no"; } catch (x) { return true; } };
const ayerDe = f => { const d = new Date(`${f}T12:00:00Z`); d.setUTCDate(d.getUTCDate() - 1); return d.toISOString().slice(0, 10); };
const yaDe = f => { const u = D.usosDocs()[f]; return (u && Array.isArray(u.prendas) ? u.prendas : []).filter(id => D.una(id)); };
const H = () => A().hoja("rpu-hoja");
function soltarFoto() { if (e && e.url) URL.revokeObjectURL(e.url); }
function terminar() { turno++; soltarFoto(); e = null; }

// ---------- Las láminas (en el teléfono) ----------
function imagenDe(src) {
  return new Promise(res => { const img = new Image(); img.onload = () => res(img); img.onerror = () => res(null); img.src = src; });
}
async function fotoCelda(f, celda) {
  if (celda > 200) {
    const u = await D.Fotos.url(f.id, "media").catch(() => null);
    const img = u && await imagenDe(u);
    if (img) return img;
  }
  return imagenDe(f.mini);
}
async function dibujar(l) {
  const c = document.createElement("canvas"), g = c.getContext("2d");
  c.width = l.ancho; c.height = l.alto;
  g.fillStyle = "#ffffff";
  g.fillRect(0, 0, l.ancho, l.alto);
  g.imageSmoothingQuality = "high";
  for (const x of l.celdas) {
    const img = await fotoCelda(x.foto, l.celda), s = l.celda;
    if (img) {
      const k = Math.min((s - 8) / img.naturalWidth, (s - 8) / img.naturalHeight), w = img.naturalWidth * k, h = img.naturalHeight * k;
      g.drawImage(img, x.x + (s - w) / 2, x.y + (s - h) / 2, w, h);
    }
    g.strokeStyle = "#d0d0d0";
    g.strokeRect(x.x + 0.5, x.y + 0.5, s - 1, s - 1);
    const t = String(x.n), alto = Math.round(s * 0.14), ancho = alto * (0.7 + t.length * 0.55);
    g.fillStyle = "#000000";
    g.fillRect(x.x, x.y, ancho, alto + 4);
    g.fillStyle = "#ffffff";
    g.font = `bold ${alto}px sans-serif`;
    g.textBaseline = "middle"; g.textAlign = "center";
    g.fillText(t, x.x + ancho / 2, x.y + alto / 2 + 3);
  }
  const blob = await new Promise((res, rej) => c.toBlob(b => (b ? res(b) : rej(new Error("No pude armar la hoja de tu ropero."))), "image/jpeg", 0.82));
  c.width = c.height = 0;
  return { imagen: await IA().aBase64(blob), tipo: "image/jpeg", ids: l.ids };
}

// ---------- Paso 1: la foto ----------
function abrir(desde, fecha) {
  if (!activas().length) { A().aviso("Primero agrega prendas a tu ropero."); return; }
  terminar();
  e = { paso: "foto", fecha: fecha || D.hoy(), guardar: guardarFoto(), lista: [] };
  mostrarFoto(desde);
}
function mostrarFoto(desde) {
  const h = H();
  h.mostrar("¿Qué llevo puesto?", `<p class="rpu-que">Sácate una foto y te digo qué prendas tuyas llevas. Las revisas y quedan anotadas en tus números.</p>
    ${e.error ? `<p class="ro-ia-ojo" role="alert">${esc(e.error)}</p>` : ""}
    <div class="run-mas-opciones ro-mas-ops"><label class="run-mas-op ro-mas-foto"><span class="icon" data-icon="camera"></span><span><b>Sacar o elegir la foto</b><small>En el espejo sirve; de cuerpo entero es mejor</small></span>
      <input type="file" accept="image/*" class="lug-oculto" data-rpu-foto aria-label="Sacar o elegir tu foto"></label></div>
    <p class="rd-nota">Si no quieres que salga tu cara, no hace falta. La IA solo mira la ropa y no se guarda en ningún servidor. Son unos 4 centavos de dólar.</p>`);
  if (desde) h.volver = desde;
  h.alCerrar = descartar;
  h.el.onchange = alCambiar;
  h.el.onclick = alClic;
}
// Se cerró sin anotar: la foto nunca se guardó (solo se guarda al anotar, si quieres).
const descartar = () => terminar();

// ---------- Paso 2: la IA mira ----------
async function mirar(archivo) {
  const mio = ++turno;
  const sigue = () => mio === turno && e;
  e.paso = "mirando"; e.error = "";
  mostrarEspera();
  try {
    const reg = await D.Fotos.preparar(archivo, "borrador", { clase: "puesto" });
    if (!sigue()) return;
    e.reg = reg; soltarFoto(); e.url = URL.createObjectURL(reg.blob);
    mostrarEspera();
    const prendas = activas(), laminas = [];
    for (const l of PM.laminas(prendas)) laminas.push(await dibujar(l));
    if (!sigue()) return;
    const r = await IA().puesto({ imagen: await IA().aBase64(reg.blob), tipo: "image/jpeg", ropero: PM.paraIA(prendas), laminas });
    if (!sigue()) return;
    e.lista = PM.propuesta(r, D.lista(), yaDe(e.fecha));
    e.nota = r.nota || "";
    if (r.hayPersona === false && !e.lista.length) throw Object.assign(new Error("No veo ropa puesta en esa foto. Prueba con otra."), { codigo: "sin-ropa" });
    e.paso = "revisar";
    revisar();
  } catch (err) {
    if (!sigue()) return;
    e.paso = "foto"; e.reg = null;
    e.error = (err && err.message) || "La IA no pudo mirar la foto. Intenta de nuevo.";
    mostrarFoto();
  }
}
const miFoto = clase => (e.url ? `<img class="${clase}" src="${esc(e.url)}" alt="Tu foto">` : "");
function mostrarEspera() {
  pintar(`<div class="ro-ia-espera rpu-espera" role="status">${miFoto("rpu-mia is-grande")}<span class="rsp-rueda" aria-hidden="true"></span>
    <p><b>Mirando qué llevas…</b></p><p class="rd-nota">Comparo la foto con cada prenda de tu ropero. Tarda unos segundos.</p></div>`);
}
// El contenido de la hoja, sin cerrarla ni mover el foco afuera.
function pintar(html, foco) {
  const h = H(), cuerpo = h.abierta() && h.el.querySelector(".rpu-cuerpo");
  if (cuerpo) cuerpo.innerHTML = html;
  else { h.mostrar("¿Qué llevo puesto?", `<div class="rpu-cuerpo">${html}</div>`); h.alCerrar = descartar; h.el.onchange = alCambiar; h.el.onclick = alClic; }
  if (typeof renderIcons === "function") renderIcons(h.el);
  const b = foco && h.el.querySelector(foco);
  if (b) b.focus({ preventScroll: true });
}

// ---------- Paso 3: revisar ----------
const SEGURO = { alto: "La reconocí", medio: "Creo que es esta" };
function filaHTML(x, i) {
  const p = x.id && D.una(x.id);
  const quitar = `<button type="button" class="rpu-x" data-rpu="quitar" data-i="${i}" aria-label="Quitar ${esc(p ? M.titulo(p) : PM.nombreDe(x))}">${icono("close")}</button>`;
  if (p) {
    return `<li class="rpu-fila">${A().fotoHTML(p, "ro-foto").replace(/ alt="[^"]*"/, ' alt=""')}
      <span class="rpu-t"><b>${esc(M.titulo(p))}</b><small class="${x.seguro === "medio" ? "is-duda" : ""}">${x.ya ? "Ya la tenías anotada" : SEGURO[x.seguro] || "La elegiste tú"}</small>
        <button type="button" class="link-btn" data-rpu="cambiar" data-i="${i}">Es otra</button></span>${quitar}</li>`;
  }
  return `<li class="rpu-fila is-no"><span class="ro-foto is-vacia" aria-hidden="true">${icono("ropa")}</span>
    <span class="rpu-t"><b>${esc(PM.nombreDe(x))}</b><small class="is-duda">${x.otras.length ? "¿Cuál de estas es?" : "No la encontré en tu ropero"}</small>
      <span class="rpu-dos"><button type="button" class="link-btn" data-rpu="cambiar" data-i="${i}">Elegir cuál es</button><button type="button" class="link-btn" data-rpu="nueva" data-i="${i}">Agregarla</button></span></span>${quitar}</li>`;
}
function revisar(foco) {
  const hoy = D.hoy(), ayer = ayerDe(hoy), otro = e.fecha !== hoy && e.fecha !== ayer;
  const n = PM.ids(e.lista).length;
  const dia = (v, t, si) => `<label class="ro-op-chip"><input type="radio" name="rpu-dia" value="${v}"${si ? " checked" : ""}><span>${t}</span></label>`;
  pintar(`<div class="rpu-cab">${miFoto("rpu-mia")}<div><p class="rpu-frase"><b>${esc(PM.frase(e.lista))}</b></p>${e.nota ? `<p class="rd-nota">${esc(e.nota)}</p>` : ""}</div></div>
    <ul class="rpu-lista">${e.lista.map(filaHTML).join("")}</ul>
    <button type="button" class="lug-chip rpu-mas" data-rpu="mas">${icono("plus")}Falta una prenda</button>
    <fieldset class="ro-campo rpu-dia"><legend>Qué día</legend><div class="ro-opciones">${dia("hoy", "Hoy", e.fecha === hoy)}${dia("ayer", "Ayer", e.fecha === ayer)}${dia("otro", "Otro día", otro)}</div>
      <input class="lib-input" type="date" name="rpu-fecha" max="${hoy}" value="${e.fecha}" aria-label="Qué día te la pusiste"${otro ? "" : " hidden"}></fieldset>
    ${e.reg ? `<label class="rpu-guardar"><input type="checkbox" name="rpu-guardar"${e.guardar ? " checked" : ""}><span>Guardar la foto en tu calendario<small>Solo en este teléfono.</small></span></label>` : ""}
    ${e.error ? `<p class="lib-error" role="alert">${esc(e.error)}</p>` : ""}
    <button type="button" class="lib-btn rpu-listo" data-rpu="listo"${n ? "" : " disabled"}>${n ? `Anotar ${n === 1 ? "1 prenda" : `${n} prendas`}` : "Elige al menos una prenda"}</button>`, foco);
}
// Elegir una de las tuyas (para una fila, o para sumar una que falta).
function elegir(i) {
  const x = i == null ? { grupo: e.grupo || "", tipo: "", colores: [], otras: [] } : e.lista[i];
  e.paso = "elegir"; e.eligiendo = i;
  const usadas = PM.ids(e.lista), g = i == null ? e.grupo || "" : e.grupo == null ? x.grupo : e.grupo;
  const lista = PM.parecidas(Object.assign({}, x, { grupo: g }), D.lista(), usadas);
  const grupos = M.GRUPOS.filter(k => activas().some(p => p.grupo === k.id));
  pintar(`<button type="button" class="link-btn rpu-volver" data-rpu="volver">${icono("chevronLeft")}Volver</button>
    <p class="rpu-que"><b>${i == null ? "¿Cuál falta?" : `¿Cuál es ${esc(x.id && D.una(x.id) ? "en vez de " + M.titulo(D.una(x.id)).toLowerCase() : PM.nombreDe(x).toLowerCase())}?`}</b></p>
    <div class="lug-chips rpu-grupos" role="toolbar" aria-label="Grupos de prendas"><button type="button" class="lug-chip${g ? "" : " is-activo"}" data-rpu-grupo="" aria-pressed="${!g}">Todo</button>${grupos.map(k => `<button type="button" class="lug-chip${g === k.id ? " is-activo" : ""}" data-rpu-grupo="${k.id}" aria-pressed="${g === k.id}">${esc(k.nombre)}</button>`).join("")}</div>
    ${lista.length ? `<ul class="rpu-elegir">${lista.map(p => `<li><button type="button" data-rpu-p="${esc(p.id)}">${A().fotoHTML(p, "ro-foto").replace(/ alt="[^"]*"/, ' alt=""')}<span>${esc(M.titulo(p))}</span></button></li>`).join("")}</ul>` : `<p class="rd-nota">No tienes otras de este grupo.</p>`}`, ".rpu-volver");
  const panel = H().el.querySelector(".budget-sheet-panel");
  if (panel) panel.scrollTop = 0;
}

// ---------- Paso 4: anotado ----------
// La foto para el calendario, más liviana (800 px).
async function fotoChica(reg) {
  const u = URL.createObjectURL(reg.blob), img = await imagenDe(u);
  if (!img) { URL.revokeObjectURL(u); return reg; }
  const hacer = (max, q) => {
    const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement("canvas");
    c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
    c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
    return new Promise(res => c.toBlob(b => res({ b, ancho: c.width, alto: c.height }), "image/jpeg", q));
  };
  const [g, m] = [await hacer(800, 0.75), await hacer(480, 0.72)];
  URL.revokeObjectURL(u);
  return g.b ? Object.assign({}, reg, { blob: g.b, media: m.b || g.b, ancho: g.ancho, alto: g.alto }) : reg;
}
async function anotar() {
  if (e.guardando) return;
  const mio = e, ids = PM.ids(e.lista).filter(id => D.una(id)), f = e.fecha, antes = yaDe(f);
  if (!ids.length) return;
  e.guardando = true;
  const c = PM.cambios(antes, ids);
  let foto = null;
  if (e.reg && e.guardar) {
    foto = Object.assign(await fotoChica(e.reg), { [D.Fotos.CAMPO]: f, clase: "puesto", mini: "" });
    await D.Fotos.guardar(foto).catch(() => { foto = null; });
    // Se cerró la hoja mientras se guardaba la foto: no se anota nada.
    if (e !== mio) { if (foto) D.Fotos.borrar(foto.id).catch(() => {}); return; }
  }
  const vieja = ((D.usosDocs()[f] || {}).foto || {}).id;
  // Las veces de cada una, contando esta (si ese día no estaba).
  const veces = ids.map(id => ({ id, n: D.usosDe(id).n + (c.poner.includes(id) ? 1 : 0) }));
  const r = DO.anotarDia(ids, f, { foto: foto ? { id: foto.id } : null });
  r.promesa.catch(err => A().fallo(err));
  e.paso = "listo";
  e.resultado = { veces, f, foto, vieja: foto && vieja && vieja !== foto.id ? vieja : "", deshacer: r.deshacer };
  listo();
}
const plata = n => `Bs ${n.toLocaleString("es-BO", { maximumFractionDigits: 2 })}`;
function listo() {
  const { veces, f } = e.resultado, hoy = D.hoy();
  const dia = f === hoy ? "Hoy" : f === ayerDe(hoy) ? "Ayer" : `El ${M.fechaLarga(f)}`;
  pintar(`<p class="rpu-ok">${icono("check")}<b>Anotado. ${esc(dia)} te pusiste:</b></p>
    <ul class="rpu-lista">${veces.map(({ id, n }) => { const p = D.una(id), cpu = M.costoPorUso(p.precio, n); return `<li class="rpu-fila">${A().fotoHTML(p, "ro-foto").replace(/ alt="[^"]*"/, ' alt=""')}<span class="rpu-t"><b>${esc(M.titulo(p))}</b><small>${n === 1 ? "Es la primera vez que la anotas" : `Ya van ${n} veces`}${cpu != null ? ` · te sale a ${esc(plata(cpu))} cada vez` : ""}</small></span></li>`; }).join("")}</ul>
    <div class="ro-acciones rpu-fin"><a class="lib-btn-sec" href="#ropa-numeros" data-rpu="ir">${icono("chart")}Tus números</a><button type="button" class="lib-btn-sec" data-rpu="deshacer">Deshacer</button><button type="button" class="lib-btn" data-rpu="cerrar">Listo</button></div>`, '[data-rpu="cerrar"]');
  H().alCerrar = () => {
    // Al cerrar ya no se deshace: la foto que reemplazó se borra.
    const r = e && e.resultado;
    if (r && r.vieja) D.Fotos.borrar(r.vieja).catch(() => {});
    terminar();
  };
}
function deshacer() {
  const r = e.resultado;
  r.deshacer().catch(err => A().fallo(err));
  if (r.foto) D.Fotos.borrar(r.foto.id).catch(() => {});
  r.vieja = "";
  H().cerrar();
  A().aviso("Listo: no quedó anotado.");
}

// ---------- Los toques ----------
function alCambiar(ev) {
  const t = ev.target;
  if (!e) return;
  if (t.matches("[data-rpu-foto]")) {
    const f = t.files && t.files[0];
    t.value = "";
    if (f) mirar(f);
  } else if (t.name === "rpu-dia") {
    const hoy = D.hoy();
    if (t.value === "otro") { const c = H().el.querySelector('[name="rpu-fecha"]'); c.hidden = false; c.focus(); return; }
    cambiarDia(t.value === "hoy" ? hoy : ayerDe(hoy));
  } else if (t.name === "rpu-fecha") {
    if (/^\d{4}-\d{2}-\d{2}$/.test(t.value) && t.value <= D.hoy()) cambiarDia(t.value);
  } else if (t.name === "rpu-guardar") {
    e.guardar = t.checked;
    try { localStorage.setItem(RECUERDA, t.checked ? "si" : "no"); } catch (x) { /* sin lugar */ }
  }
}
// Otro día: se van las que solo estaban porque ya estaban anotadas, y vienen las de ese.
function cambiarDia(f) {
  if (f === e.fecha) return;
  e.fecha = f;
  const ya = yaDe(f);
  e.lista = e.lista.filter(x => !(x.ya && !x.seguro)).map(x => Object.assign({}, x, { ya: !!x.id && ya.includes(x.id) }));
  ya.filter(id => !e.lista.some(x => x.id === id)).forEach(id => { e.lista = PM.sumar(e.lista, D.una(id)); e.lista[e.lista.length - 1].ya = true; });
  const hoy = D.hoy();
  revisar(`[name="rpu-dia"][value="${f === hoy ? "hoy" : f === ayerDe(hoy) ? "ayer" : "otro"}"]`);
}
function alClic(ev) {
  if (!e) return;
  const g = ev.target.closest("[data-rpu-grupo]");
  if (g) { e.grupo = g.dataset.rpuGrupo; elegir(e.eligiendo); return; }
  const p = ev.target.closest("[data-rpu-p]");
  if (p) {
    const una = D.una(p.dataset.rpuP), i = e.eligiendo;
    if (una) e.lista = i == null ? PM.sumar(e.lista, una) : PM.poner(e.lista, i, una);
    e.paso = "revisar"; e.grupo = null;
    revisar('[data-rpu="listo"]');
    return;
  }
  const b = ev.target.closest("[data-rpu]");
  if (!b) return;
  const a = b.dataset.rpu, i = Number(b.dataset.i);
  if (a === "quitar") { e.lista = PM.quitar(e.lista, i); revisar('[data-rpu="mas"]'); }
  else if (a === "cambiar") { e.grupo = null; elegir(i); }
  else if (a === "mas") { e.grupo = ""; elegir(null); }
  else if (a === "volver") { e.paso = "revisar"; e.grupo = null; revisar('[data-rpu="mas"]'); }
  else if (a === "nueva") agregarNueva(i);
  else if (a === "listo") anotar();
  else if (a === "deshacer") deshacer();
  else if (a === "cerrar") H().cerrar();
  else if (a === "ir") { H().volver = null; H().cerrar(); }
}
// Una que no está en tu ropero: el formulario de siempre, con lo que se vio; al
// guardarla, vuelve aquí ya elegida.
function agregarNueva(i) {
  const x = e.lista[i], guardado = e;
  if (!x || !window.RopaForm || !window.RopaForm.nueva) return;
  const h = H();
  h.alCerrar = null; h.volver = null;
  h.cerrar();
  setTimeout(() => window.RopaForm.nueva({ grupo: x.grupo, tipo: x.tipo, colores: x.colores.map(id => ({ id })) }, id => {
    if (e !== guardado) return;
    const poner = () => {
      const p = D.una(id);
      if (!p) { setTimeout(poner, 150); return; }
      e.lista = PM.poner(e.lista, i, p);
      revisar();
    };
    setTimeout(poner, 260);
  }, () => { if (e === guardado) setTimeout(() => revisar(), 260); }), 230);
}
// La foto que guardaste de un día (en este teléfono) → { id } o null.
const fotoDe = f => { const x = (D.usosDocs()[f] || {}).foto; return x && typeof x.id === "string" ? x : null; };

window.RopaPuesto = { disponible, abrir, fotoDe };
})();
