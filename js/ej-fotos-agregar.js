// ---------- Fotos de progreso: agregar, la cámara con guía y el encuadre (D-190) ----------
// Se carga al abrir Ejercicio › Fotos (js/ej-fotos.js).
// - "Agregar fotos": sacarlas ahora (cámara con guía) o elegirlas de la galería
//   (varias a la vez; cada una con la fecha que trae adentro). Después, un
//   formulario por fecha: la pose de cada una, tu peso ese día y una nota.
// - La cámara: la foto anterior de esa pose se ve encima, transparente, para
//   repetir la postura; temporizador con pitidos y voz; las 3 seguidas sin
//   volver al teléfono.
// - El encuadre: mover y acercar la foto hasta que calce con la anterior. La foto
//   guardada queda entera (js/ej-fotos-motor.js: ajuste).
// Lo que elegiste y no guardaste queda en el teléfono ("sin guardar").
(function () {
"use strict";
const F = window.EjFotosMotor, D = window.EjFotosDatos, U = window.EjFotos;
if (!F || !D || !U || window.EjFotosAgregar) return;
const { esc } = window.Lectura, { ic } = U;
const MAX = 30, MAX_DIA = 24;   // a la vez; por día (las miniaturas de un día van en un documento de 1 MB)
const nombre = id => F.POSE[id].nombre;

let fotos = [];          // las elegidas: { id, mini, ancho, alto, creado, fecha, de, pose, ajuste }
let extras = {};         // { fecha: { kg, nota (lo escrito), tocoKg, tocoNota } }
let faltan = 0, malas = [], sobran = 0, guardando = false, fija = null;
const form = () => U.hoja("pfo-nuevas");
const guardarBorrador = () => D.anotarBorrador(fotos, extras);
async function traerBorrador() {
  const b = await D.borrador();
  fotos = F.repartir(b.fotos, F.ocupadas(D.dias()));
  extras = b.extras;
}

// ---------- Elegir cómo ----------
// o.fecha: agregar a ese día.
async function abrir(o) {
  fija = (o && o.fecha) || null;
  await traerBorrador();
  const deHoy = !fija || fija === D.hoy();
  U.hoja("pfo-agregar").mostrar(fija ? `Agregar al ${F.fechaTexto(fija)}` : "Agregar fotos", `<div class="run-mas-opciones">
      ${deHoy ? `<button type="button" class="run-mas-op" data-pfo-camara><span class="icon" data-icon="camera"></span><span><b>Sacarlas ahora</b><small>Con temporizador, y la anterior de guía para repetir la pose</small></span></button>` : ""}
      <label class="run-mas-op"><span class="icon" data-icon="imagen"></span><span><b>Elegirlas de la galería</b><small>Una o varias${fija ? "" : ". Manolo toma la fecha de cada una"}</small></span>
        <input type="file" accept="image/*" multiple class="lug-oculto" data-pfo-archivos></label>
    </div>`);
}
async function seguir() { fija = null; await traerBorrador(); if (fotos.length) pintar(); else U.contarSinGuardar(); }

// ---------- Llegan fotos ----------
async function recibir(archivos) {
  if (form().abierta()) aplicarFechas();
  const lista = [...(archivos || [])], entran = lista.slice(0, Math.max(0, MAX - fotos.length));
  if (!lista.length) return;
  sobran = lista.length - entran.length;
  malas = [];
  faltan = entran.length;
  U.hoja("pfo-agregar").cerrar();
  pintar();
  for (const a of entran) {
    try { fotos.push(await D.preparar(a, fija)); guardarBorrador(); }
    catch (err) { console.warn("Fotos de progreso:", err); malas.push(/quota/i.test(`${err && err.name} ${err && err.message}`) ? "espacio" : /\.hei[cf]$/i.test(a.name || "") ? "heic" : "otra"); }
    faltan--;
    const p = form().el.querySelector("[data-pfo-faltan]");
    if (p) p.textContent = preparando();
  }
  fotos = F.repartir(fotos, F.ocupadas(D.dias()));
  guardarBorrador();
  // Si la cerraste mientras se preparaban, no se abre sola: quedan "sin guardar".
  if (form().abierta()) pintar(); else U.contarSinGuardar();
}
const preparando = () => (faltan > 1 ? `Preparando ${faltan} fotos…` : "Preparando la foto…");
function avisoMalas() {
  const t = [];
  if (malas.includes("espacio")) t.push("Al teléfono no le queda espacio para guardar más fotos.");
  if (malas.includes("heic")) t.push(`${F.plural(malas.filter(x => x === "heic").length, "foto es HEIC", "fotos son HEIC")}: ese formato solo lo abre el iPhone. Agrégala desde ahí.`);
  if (malas.includes("otra")) t.push(`No pude abrir ${F.plural(malas.filter(x => x === "otra").length, "archivo", "archivos")}: prueba con otra foto.`);
  if (sobran > 0) t.push(`Entran hasta ${MAX} a la vez: ${sobran === 1 ? "quedó 1" : `quedaron ${sobran}`} afuera. Guarda estas y agrega las demás.`);
  return t;
}

// ---------- El formulario, por fecha ----------
const fechas = () => [...new Set(fotos.map(f => f.fecha))].sort().reverse();
function extra(fecha) {
  if (!extras[fecha]) {
    const d = D.dias().find(x => x.fecha === fecha), p = F.pesoDe(D.pesajes(), fecha, 0);
    extras[fecha] = { kg: p ? Decimal.texto(p.kg) : "", nota: d ? d.nota : "" };
  }
  return extras[fecha];
}
// Las que no traían su fecha adentro van marcadas: es la que hay que revisar.
const dudosa = f => f.de === "hoy" || f.de === "archivo";
function fotoHTML(f) {
  return `<div class="pfo-nueva" data-pfo-id="${esc(f.id)}">
      <button type="button" class="pfo-mini" data-pfo-encuadrar="${esc(f.id)}" aria-label="Encuadrar la foto (${nombre(f.pose)})">${U.cuadro(f, "media")}<i class="pfo-tocar">${ic("encuadre")}</i>${dudosa(f) ? `<i class="pfo-duda" title="No trae su fecha">?</i>` : ""}</button>
      <button type="button" class="pfo-quitar" data-pfo-quitar="${esc(f.id)}" aria-label="Quitar esta foto (${nombre(f.pose)})">${ic("close")}</button>
      <select class="lib-input" data-pfo-pose-de="${esc(f.id)}" aria-label="Pose">${F.POSES.map(p => `<option value="${p.id}"${p.id === f.pose ? " selected" : ""}>${p.nombre}</option>`).join("")}</select>
    </div>`;
}
function grupoHTML(fecha) {
  const fs = fotos.filter(f => f.fecha === fecha), e = extra(fecha), n = fs.filter(dudosa).length;
  const duda = n === fs.length ? (n === 1 ? "Esta foto no trae su fecha" : "Estas fotos no traen su fecha") : n === 1 ? "La marcada con ? no trae su fecha" : "Las marcadas con ? no traen su fecha";
  return `<fieldset class="pfo-grupo" data-pfo-grupo="${fecha}"><legend class="lug-oculto">Fotos del ${esc(F.fechaTexto(fecha))}</legend>
      <div class="lib-par">
        <label class="lib-campo"><span>Fecha</span><input type="date" class="lib-input" name="fecha" value="${fecha}" max="${D.hoy()}" required></label>
        <label class="lib-campo"><span>Tu peso ese día (kg)</span><input type="text" class="lib-input" name="kg" inputmode="decimal" autocomplete="off" data-decimal data-paso="0.1" value="${esc(e.kg)}" placeholder="Opcional"></label>
      </div>
      ${n ? `<p class="pfo-suave">${duda}: revisa que sea la correcta.${fs.length > 1 ? " Si es de otro día, tócala y cámbiala." : ""}</p>` : ""}
      <div class="pfo-minis">${fs.map(fotoHTML).join("")}</div>
      <label class="lib-campo"><span>Nota</span><input type="text" class="lib-input" name="nota" maxlength="300" autocomplete="off" value="${esc(e.nota)}" placeholder="Opcional: cómo te sentías…"></label>
    </fieldset>`;
}
function pintar() {
  const h = form(), n = fotos.length, panel = h.el.querySelector(".lib-hoja-panel"), arriba = panel ? panel.scrollTop : 0;
  if (!n && !faltan && !malas.length) { h.cerrar(); return; }
  const html = `<form class="lug-form pfo-form" novalidate>
      ${avisoMalas().map(t => `<p class="lug-borrador" role="alert">${esc(t)}</p>`).join("")}
      ${n ? `<p class="pfo-suave">Toca una foto para encuadrarla: así calza con la anterior cuando las compares.</p>` : ""}
      ${fechas().map(grupoHTML).join("")}
      ${faltan ? `<p class="pfo-cargando" role="status"><span class="lug-cargando-barra"></span><span data-pfo-faltan>${preparando()}</span></p>` : ""}
      <p class="lib-error" role="alert" hidden></p>
      ${faltan ? "" : `<div class="pfo-mas-fila">
        ${n < MAX ? `<label class="lib-btn-sec pfo-otra">${ic("imagen")}Más de la galería<input type="file" accept="image/*" multiple class="lug-oculto" data-pfo-archivos></label>
        <button type="button" class="lib-btn-sec pfo-otra" data-pfo-camara>${ic("camera")}Cámara</button>` : ""}</div>`}
      ${n && !faltan ? `<button type="submit" class="lib-btn lib-btn-ancho">${n === 1 ? "Guardar la foto" : `Guardar las ${n} fotos`}</button>` : ""}
    </form>`;
  if (h.abierta()) {
    h.el.querySelector(".lib-hoja-cuerpo").innerHTML = html;
    U.iconos(h.el);
    if (panel) panel.scrollTop = arriba;
  } else h.mostrar("Tus fotos nuevas", html);
  h.alCerrar = () => { malas = []; sobran = 0; U.contarSinGuardar(); };
  U.fotos(h.el);
}
// Las fechas cambiadas arriba de cada grupo. Se aplican al salir del campo (el
// calendario del iPhone avisa con cada giro de la rueda, y volver a dibujar lo
// cerraría) y antes de cualquier otra cosa. → si cambió algo
function aplicarFechas() {
  let cambio = false;
  // Primero se mira quiénes están en cada grupo: dos grupos pueden cambiar a la vez.
  [...form().el.querySelectorAll("[data-pfo-grupo]")].map(g => ({
    antes: g.dataset.pfoGrupo, campo: g.querySelector("[name=fecha]"), suyas: [...g.querySelectorAll("[data-pfo-id]")].map(x => x.dataset.pfoId)
  })).forEach(({ antes, campo, suyas }) => {
    const v = campo.value;
    if (v === antes) return;
    if (!F.fechaOk(v) || v > D.hoy()) { campo.value = antes; U.aviso("La fecha tiene que ser de hoy o antes."); return; }
    cambiarFecha(fotos.filter(f => suyas.includes(f.id)), v, antes);
    cambio = true;
  });
  return cambio;
}
// Las de un grupo (o una sola foto) van a ese día.
function cambiarFecha(cuales, fecha, antes) {
  cuales.forEach(f => { f.fecha = fecha; f.de = "mano"; });
  if (antes && antes !== fecha && !fotos.some(f => f.fecha === antes)) {
    // Lo que escribiste va con ellas (sin pisar lo que ese día ya tenía).
    const a = extras[antes], b = extra(fecha);
    if (a && a.tocoKg) { b.kg = a.kg; b.tocoKg = true; }
    if (a && a.tocoNota) { b.nota = a.nota; b.tocoNota = true; }
    delete extras[antes];
  }
  guardarBorrador();
}
function quitarFoto(id) {
  aplicarFechas();
  fotos = fotos.filter(f => f.id !== id);
  Object.keys(extras).forEach(k => { if (!fotos.some(f => f.fecha === k)) delete extras[k]; });
  D.tirarBorrador([id]);
  guardarBorrador();
  pintar();
}
async function guardar() {
  if (guardando || faltan || !fotos.length) return;
  if (aplicarFechas()) pintar();
  const f = form().el.querySelector("form"), errores = [], limpio = {};
  const campo = (g, n) => f.querySelector(`[data-pfo-grupo="${g}"] [name="${n}"]`);
  fechas().forEach(fecha => {
    const e = extra(fecha), o = limpio[fecha] = {}, d = D.dias().find(x => x.fecha === fecha);
    if (e.tocoKg) { const r = U.leerKg(e.kg); if (r.error) errores.push({ el: campo(fecha, "kg"), texto: r.error }); o.kg = r.kg; }
    if (e.tocoNota) o.nota = e.nota;
    if ((d ? d.fotos.length : 0) + fotos.filter(x => x.fecha === fecha).length > MAX_DIA) errores.push({ el: campo(fecha, "fecha"), texto: `En un día entran hasta ${MAX_DIA} fotos.` });
  });
  Lectura.errores(f, errores, e => e.el);
  if (errores.length) return;
  const boton = f.querySelector("[type=submit]"), dice = boton.textContent, n = fotos.length;
  guardando = true;
  boton.disabled = true;
  boton.textContent = "Guardando…";
  try {
    const r = await D.guardar(fotos, limpio);
    fotos = [];
    extras = {};
    malas = [];
    sobran = 0;
    form().cerrar();
    U.aviso(n === 1 ? "Foto guardada" : `${n} fotos guardadas`);
    U.contarSinGuardar();
    window.scrollTo({ top: 0 });
    r.nube.catch(err => { console.warn("Fotos de progreso:", err); U.contarSinGuardar(); U.aviso("No llegaron a tu cuenta. Siguen en este teléfono: toca «Seguir» para volver a intentar."); });
  } catch (err) {
    console.warn("Fotos de progreso:", err);
    await traerBorrador();
    U.contarSinGuardar();
    pintar();
    const g = form().el.querySelector("form");
    if (g) Lectura.errores(g, [{ texto: /^Una de/.test(err.message) ? err.message : "No se pudo guardar. Prueba otra vez." }], () => null);
  } finally {
    guardando = false;
    if (document.contains(boton)) { boton.disabled = false; boton.textContent = dice; }
  }
}

document.addEventListener("change", e => {
  const t = e.target;
  if (t.matches && t.matches("[data-pfo-archivos]")) { const a = [...t.files]; t.value = ""; recibir(a); return; }
  const f = t.dataset && t.dataset.pfoPoseDe && fotos.find(x => x.id === t.dataset.pfoPoseDe);
  if (f) { f.pose = t.value; aplicarFechas(); guardarBorrador(); pintar(); }
});
document.addEventListener("focusout", e => {
  if (e.target.name === "fecha" && e.target.closest(".pfo-form") && aplicarFechas()) pintar();
});
document.addEventListener("input", e => {
  const t = e.target, grupo = t.closest && t.closest("[data-pfo-grupo]");
  if (!grupo || (t.name !== "kg" && t.name !== "nota")) return;
  const x = extra(grupo.dataset.pfoGrupo);
  x[t.name] = t.value;
  x[t.name === "kg" ? "tocoKg" : "tocoNota"] = true;
  guardarBorrador();
});
document.addEventListener("submit", e => { if (e.target.classList && e.target.classList.contains("pfo-form")) { e.preventDefault(); guardar(); } });
document.addEventListener("click", e => {
  const b = e.target.closest && e.target.closest(".pfo-hoja button");
  if (!b) return;
  if ("pfoCamara" in b.dataset) { if (form().abierta()) aplicarFechas(); U.hoja("pfo-agregar").cerrar(); camara(); }
  else if (b.dataset.pfoQuitar) quitarFoto(b.dataset.pfoQuitar);
  else if (b.dataset.pfoEncuadrar) {
    const f = fotos.find(x => x.id === b.dataset.pfoEncuadrar);
    if (aplicarFechas()) pintar();
    if (f) editor(f, r => {
      f.pose = r.pose;
      f.ajuste = r.ajuste;
      if (r.fecha !== f.fecha) cambiarFecha([f], r.fecha, f.fecha); else guardarBorrador();
      pintar();
    });
  }
});

// ---------- El encuadre (y la pose y la fecha de una foto) ----------
const LINEAS = `<span class="pfo-lineas" aria-hidden="true"></span>`;
const cabecera = (titulo, derecha) => `<header class="pfo-capa-cab"><button type="button" class="pfo-redondo" data-pfo-cerrar aria-label="Cerrar">${ic("close")}</button><h2>${titulo}</h2>${derecha || "<span></span>"}</header>`;
// guiaFija (opcional): la foto con que se está comparando.
function editor(f, alListo, guiaFija) {
  let ajuste = F.ajusteOk(f.ajuste, f.ancho, f.alto), pose = f.pose, fecha = f.fecha, guia = null;
  const min = F.zoomMin(f.ancho, f.alto);
  const c = U.capa("pfo-enc", "Encuadrar la foto", `${cabecera("Encuadrar", `<button type="button" class="pfo-hecho" data-listo>Listo</button>`)}
    <div class="pfo-marco" data-marco tabindex="0" role="img" aria-label="La foto en su marco. Con las flechas la mueves; con más y menos la acercas.">
      ${U.cuadro(f, "")}<span class="pfo-guia" data-guia hidden></span>${LINEAS}</div>
    <div class="pfo-capa-pie">
      <p class="pfo-suave" data-ayuda></p>
      <label class="pfo-control" data-caja-guia hidden><span>La anterior</span><input type="range" min="0" max="90" value="45" data-fuerza aria-label="Cuánto se ve la foto anterior"></label>
      <label class="pfo-control"><span>Acercar</span><input type="range" min="0" max="100" step="0.5" data-zoom aria-label="Acercar la foto"></label>
      <div class="pfo-chips" role="group" aria-label="Pose">${F.POSES.map(p => `<button type="button" class="pfo-chip" data-pose="${p.id}">${p.nombre}</button>`).join("")}</div>
      <div class="pfo-enc-fila"><label class="lib-campo"><span>Fecha de la foto</span><input type="date" class="lib-input" data-fecha value="${fecha}" max="${D.hoy()}"></label>
        <button type="button" class="lib-btn-sec" data-normal>Volver al original</button></div>
    </div>`);
  const $ = s => c.el.querySelector(s), marco = $("[data-marco]"), img = marco.querySelector("img"), zoom = $("[data-zoom]"), caja = $("[data-guia]");
  const poner = () => {
    img.style.cssText = F.estilo({ ancho: f.ancho, alto: f.alto, ajuste });
    zoom.value = String((Math.log(ajuste.z / min) / Math.log(F.Z_MAX / min)) * 100);
  };
  const mover = m => { ajuste = F.mover(ajuste, f.ancho, f.alto, m); poner(); };
  // La anterior de esa pose, encima y transparente.
  const buscarGuia = () => {
    guia = guiaFija && guiaFija.pose === pose ? guiaFija : F.anterior(F.juntar(D.dias(), fotos), pose, fecha, f.id);
    caja.hidden = $("[data-caja-guia]").hidden = !guia;
    caja.innerHTML = guia ? U.cuadro(guia, "") : "";
    caja.style.opacity = $("[data-fuerza]").value / 100;
    U.fotos(caja);
    $("[data-ayuda]").textContent = guia ? `Mueve y acerca la foto con los dedos hasta que calce con la del ${F.fechaTexto(guia.fecha)}.` : "Mueve y acerca la foto con los dedos: la cabeza cerca de la línea de arriba y los pies en la de abajo.";
    c.el.querySelectorAll("[data-pose]").forEach(b => { const si = b.dataset.pose === pose; b.classList.toggle("is-sel", si); b.setAttribute("aria-pressed", si); });
  };
  U.gestos(marco, mover);
  marco.addEventListener("keydown", e => {
    const p = { ArrowLeft: { dx: -0.01 }, ArrowRight: { dx: 0.01 }, ArrowUp: { dy: -0.01 }, ArrowDown: { dy: 0.01 }, "+": { zoom: 1.03 }, "-": { zoom: 1 / 1.03 } }[e.key];
    if (p) { e.preventDefault(); mover(p); }
  });
  zoom.addEventListener("input", () => { const z = min * Math.pow(F.Z_MAX / min, zoom.value / 100); mover({ zoom: z / ajuste.z }); });
  $("[data-fuerza]").addEventListener("input", e => { caja.style.opacity = e.target.value / 100; });
  $("[data-fecha]").addEventListener("change", e => {
    const v = e.target.value;
    if (!F.fechaOk(v) || v > D.hoy()) { e.target.value = fecha; U.aviso("La fecha tiene que ser de hoy o antes."); return; }
    fecha = v;
    buscarGuia();
  });
  c.el.addEventListener("click", e => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.pose) { pose = b.dataset.pose; buscarGuia(); }
    else if ("normal" in b.dataset) { ajuste = F.ajusteOk(null, f.ancho, f.alto); poner(); }
    else if ("listo" in b.dataset) { c.cerrar(); alListo({ ajuste, pose, fecha }); }
  });
  poner();
  buscarGuia();
  U.fotos(marco);
  return c;
}
// Una ya guardada (desde "ver en grande" o "comparar").
function editar(id, guiaFija) {
  const f = F.una(D.dias(), id);
  if (!f) return;
  fotos = [];
  editor(f, r => {
    const igual = r.pose === f.pose && r.fecha === f.fecha && JSON.stringify(r.ajuste) === JSON.stringify(f.ajuste);
    if (!igual) { D.cambiar(id, r).catch(U.fallo); U.aviso("Guardado"); }
  }, guiaFija);
}

// ---------- La cámara ----------
const PREFS = "manolo.fotos.camara";
const prefs = Object.assign({ lado: "user", espera: 10, seguidas: true, guia: 35 }, (() => { try { return JSON.parse(localStorage.getItem(PREFS) || "{}"); } catch (e) { return {}; } })());
const recordar = () => { try { localStorage.setItem(PREFS, JSON.stringify(prefs)); } catch (e) { /* sin almacenamiento */ } };
const ESPERAS = [[0, "Ya"], [3, "3 s"], [5, "5 s"], [10, "10 s"]];
const pausa = ms => new Promise(ok => setTimeout(ok, ms));

function camara() {
  const lista = D.dias(), tomadas = {};   // pose → la foto de recién
  let pose = F.siguiente((F.ocupadas(lista)[D.hoy()] || []).concat(fotos.filter(f => f.fecha === D.hoy()).map(f => f.pose))) || "frente";
  let flujo = null, turno = 0, marcha = null, cerrada = false;
  const c = U.capa("pfo-cam", "Cámara", `${cabecera("Cámara", `<button type="button" class="pfo-redondo" data-voltear aria-label="Cambiar de cámara">${ic("voltear")}</button>`)}
    <div class="pfo-marco pfo-cam-marco" data-marco>
      <video playsinline muted autoplay></video><span class="pfo-guia" data-guia></span>${LINEAS}
      <p class="pfo-cam-pose" data-como></p><b class="pfo-cuenta" data-cuenta aria-live="assertive"></b><i class="pfo-flash" data-flash></i>
      <div class="pfo-cam-error" data-error hidden></div>
    </div>
    <div class="pfo-capa-pie">
      <div class="pfo-chips" role="group" aria-label="Pose">${F.POSES.map(p => `<button type="button" class="pfo-chip" data-pose="${p.id}">${p.nombre}</button>`).join("")}</div>
      <label class="pfo-control" data-caja-guia><span>La anterior</span><input type="range" min="0" max="80" value="${prefs.guia}" data-fuerza aria-label="Cuánto se ve la foto anterior"></label>
      <div class="pfo-cam-op"><div class="pfo-espera" role="group" aria-label="Temporizador">${ic("timer")}${ESPERAS.map(([n, t]) => `<button type="button" data-espera="${n}">${t}</button>`).join("")}</div>
        <button type="button" class="pfo-chip" data-seguidas>Las 3 seguidas</button></div>
      <div class="pfo-cam-fila"><span class="pfo-cam-tomadas" data-tomadas></span><button type="button" class="pfo-disparo" data-disparar aria-label="Sacar la foto"><i></i></button>
        <button type="button" class="pfo-hecho" data-terminar hidden></button></div>
    </div>`, cerro);
  const $ = s => c.el.querySelector(s), video = $("video"), marco = $("[data-marco]"), cuenta = $("[data-cuenta]");

  function elegir(p) {
    pose = p;
    const g = F.anterior(F.juntar(lista, Object.values(tomadas)), p, null, tomadas[p] && tomadas[p].id), caja = $("[data-guia]");
    caja.innerHTML = g ? U.cuadro(g, "") : p === "otra" ? "" : U.silueta(p);
    caja.classList.toggle("is-silueta", !g);
    U.fotos(caja);
    $("[data-caja-guia]").hidden = !g && p === "otra";
    $("[data-caja-guia] span").textContent = g ? `La del ${F.fechaCorta(g.fecha)}` : "Silueta";
    $("[data-como]").textContent = F.POSE[p].como;
    pintarCam();
  }
  function pintarCam() {
    const n = Object.keys(tomadas).length;
    marco.classList.toggle("is-espejo", prefs.lado === "user");
    $("[data-guia]").style.opacity = prefs.guia / 100;
    c.el.classList.toggle("is-contando", !!marcha);
    c.el.querySelectorAll("[data-pose]").forEach(b => {
      const si = b.dataset.pose === pose, ya = !!tomadas[b.dataset.pose];
      b.classList.toggle("is-sel", si);
      b.classList.toggle("is-ya", ya);
      b.setAttribute("aria-pressed", si);
      b.textContent = `${ya ? "✓ " : ""}${nombre(b.dataset.pose)}`;
    });
    c.el.querySelectorAll("[data-espera]").forEach(b => { const si = Number(b.dataset.espera) === prefs.espera; b.classList.toggle("is-sel", si); b.setAttribute("aria-pressed", si); });
    $("[data-seguidas]").classList.toggle("is-sel", prefs.seguidas);
    $("[data-seguidas]").setAttribute("aria-pressed", prefs.seguidas);
    $("[data-seguidas]").disabled = !prefs.espera;   // sin temporizador no hay tiempo para girar
    $("[data-disparar]").setAttribute("aria-label", marcha ? "Parar" : "Sacar la foto");
    $("[data-tomadas]").innerHTML = Object.values(tomadas).map(f => U.cuadro(f, "mini")).join("");
    $("[data-terminar]").hidden = !n || !!marcha;
    $("[data-terminar]").textContent = n === 1 ? "Ver la foto" : `Ver las ${n}`;
  }
  function error(texto) {
    const e = $("[data-error]");
    e.hidden = !texto;
    if (texto) {
      e.innerHTML = `<p>${texto}</p><label class="lib-btn pfo-otra">${ic("camera")}Usar la cámara del teléfono<input type="file" accept="image/*" capture="user" class="lug-oculto" data-propia></label><button type="button" class="lib-btn-sec" data-otra-vez>Volver a intentar</button>`;
      U.iconos(e);
    }
    $("[data-disparar]").disabled = !!texto;
  }
  function apagar() {
    if (flujo) flujo.getTracks().forEach(t => t.stop());
    flujo = null;
    video.srcObject = null;
  }
  async function prender() {
    const mio = ++turno;
    apagar();
    error("");
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { error("Este navegador no deja usar la cámara aquí."); return; }
    try {
      const f = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: prefs.lado }, width: { ideal: 1920 }, height: { ideal: 1080 } } });
      if (mio !== turno || cerrada) { f.getTracks().forEach(t => t.stop()); return; }
      flujo = f;
      video.srcObject = f;
      await video.play().catch(() => {});
    } catch (err) {
      if (mio !== turno || cerrada) return;
      console.warn("Fotos de progreso:", err);
      error(err && (err.name === "NotAllowedError" || err.name === "SecurityError") ? "No hay permiso para la cámara. Puedes darlo en Ajustes › Safari › Cámara." : "No pude abrir la cámara.");
    }
  }
  // La foto: lo que se ve en el marco (sin el espejo, como te ven los demás).
  function sacar() {
    const vw = video.videoWidth, vh = video.videoHeight;
    if (!flujo || !vw || !vh) return Promise.reject(new Error("La cámara todavía no está lista."));
    const w = Math.min(vw, vh * F.MARCO), h = w / F.MARCO, k = Math.min(1, F.LADO / h), lienzo = document.createElement("canvas");
    lienzo.width = Math.round(w * k);
    lienzo.height = Math.round(h * k);
    lienzo.getContext("2d").drawImage(video, (vw - w) / 2, (vh - h) / 2, w, h, 0, 0, lienzo.width, lienzo.height);
    return new Promise((ok, mal) => lienzo.toBlob(b => { lienzo.width = lienzo.height = 0; if (b) ok(b); else mal(new Error("No se pudo sacar la foto.")); }, "image/jpeg", 0.94));
  }
  async function guardarToma(archivo, p) {
    const f = Object.assign(await D.preparar(archivo, D.hoy()), { pose: p });
    if (tomadas[p]) { const vieja = tomadas[p].id; fotos = fotos.filter(x => x.id !== vieja); D.tirarBorrador([vieja]); }
    tomadas[p] = f;
    fotos.push(f);
    guardarBorrador();
  }
  async function contar(segundos, mia) {
    for (let s = segundos; s > 0; s--) {
      cuenta.textContent = s;
      if (s <= 3) Avisos.pitido("cuenta");
      await pausa(1000);
      if (marcha !== mia) return false;
    }
    cuenta.textContent = "";
    return marcha === mia;
  }
  function parar() { marcha = null; cuenta.textContent = ""; if (!cerrada) pintarCam(); }
  async function disparar() {
    if (marcha) { parar(); return; }
    Avisos.desbloquear();
    const quedan = F.PRINCIPALES.filter(p => !tomadas[p]);
    // Las 3 seguidas: desde la que está elegida, las que falten.
    const orden = prefs.seguidas && prefs.espera && quedan.includes(pose) ? [pose].concat(quedan.filter(p => p !== pose)) : [pose];
    const mia = marcha = {};
    for (const [i, p] of orden.entries()) {
      elegir(p);
      if (orden.length > 1) Avisos.hablar(i ? F.POSE[p].voz : `${F.POSE[p].voz}, en ${prefs.espera} segundos`);
      if (!(await contar(i ? Math.max(5, prefs.espera) : prefs.espera, mia))) return;
      try {
        const foto = await sacar();
        Avisos.pitido("cambio");
        const fl = $("[data-flash]");
        fl.classList.remove("is-on");
        void fl.offsetWidth;
        fl.classList.add("is-on");
        await guardarToma(foto, p);
      } catch (err) { console.warn("Fotos de progreso:", err); parar(); U.aviso(err.message || "No se pudo sacar la foto."); return; }
      if (marcha !== mia) return;
      pintarCam();
    }
    marcha = null;
    if (orden.length > 1) { Avisos.pitido("fin"); Avisos.hablar("Listo. Ya puedes ver tus fotos."); await pausa(700); if (!cerrada) c.cerrar(); return; }
    const sigue = F.siguiente(Object.keys(tomadas));
    if (sigue) elegir(sigue); else pintarCam();
  }
  // Al cerrar: las que sacaste van al formulario (no se pierde ninguna).
  function cerro() {
    cerrada = true;
    marcha = null;
    turno++;
    apagar();
    if (!document.body.classList.contains("act-en-curso")) Avisos.soltarPantalla();
    document.removeEventListener("visibilitychange", mirar);
    if (Object.keys(tomadas).length || form().abierta()) pintar();
    U.contarSinGuardar();
  }
  // Fuera de la app el iPhone corta la cámara: se vuelve a prender al regresar.
  function mirar() { if (document.hidden) { parar(); turno++; apagar(); } else if (!flujo) prender(); }
  document.addEventListener("visibilitychange", mirar);
  $("[data-fuerza]").addEventListener("input", e => { prefs.guia = Number(e.target.value); recordar(); $("[data-guia]").style.opacity = prefs.guia / 100; });
  c.el.addEventListener("change", e => {
    if (!e.target.matches("[data-propia]") || !e.target.files[0]) return;
    guardarToma(e.target.files[0], pose).then(() => { const s = F.siguiente(Object.keys(tomadas)); elegir(s || pose); }, err => U.aviso(err.message || "No pude leer esa foto."));
    e.target.value = "";
  });
  c.el.addEventListener("click", e => {
    const b = e.target.closest("button");
    if (!b) return;
    if ("disparar" in b.dataset) disparar();
    else if ("voltear" in b.dataset) { prefs.lado = prefs.lado === "user" ? "environment" : "user"; recordar(); pintarCam(); prender(); }
    else if (b.dataset.pose) { if (marcha) parar(); elegir(b.dataset.pose); }
    else if (b.dataset.espera) { prefs.espera = Number(b.dataset.espera); recordar(); pintarCam(); }
    else if ("seguidas" in b.dataset) { prefs.seguidas = !prefs.seguidas; recordar(); pintarCam(); }
    else if ("terminar" in b.dataset) c.cerrar();
    else if ("otraVez" in b.dataset) prender();
  });
  if (!document.body.classList.contains("act-en-curso")) Avisos.pedirPantalla();
  elegir(pose);
  prender();
  return c;
}

window.EjFotosAgregar = { abrir, seguir, editar, camara };
})();
