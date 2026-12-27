// ---------- Ejercicio › Fotos: tu progreso en fotos (D-190) ----------
// La pestaña (#ej-fotos): "Agregar fotos", el antes y el ahora con una línea que
// se arrastra (y lo que pasó entre las dos: tiempo, peso, entrenos y fuerza), y
// tus fotos por fecha. El ojo las tapa en la pantalla; en ⋯, cada cuánto
// recordarte sacar otras. Solo tú las ves: ni el Feed, ni la IA, ni Tu año.
// Agregar, cámara y encuadre: js/ej-fotos-agregar.js; ver en grande, comparar,
// evolución y compartir: js/ej-fotos-ver.js (los dos se cargan al abrir la
// pestaña). Datos: js/ej-fotos-datos.js; lógica: js/ej-fotos-motor.js.
(function () {
"use strict";
const F = window.EjFotosMotor, D = window.EjFotosDatos, app = document.getElementById("pfo-app");
if (typeof ICONS === "object") {
  ICONS.candado = `<svg viewBox="0 0 24 24" ${ICON_ATTRS}><rect x="5" y="11" width="14" height="9.5" rx="2.5"/><path d="M8.2 11V8a3.8 3.8 0 0 1 7.6 0v3"/></svg>`;
  ICONS.voltear = `<svg viewBox="0 0 24 24" ${ICON_ATTRS}><path d="M4.5 12a7.5 7.5 0 0 1 12.8-5.3L19.5 9"/><path d="M19.5 4.5V9H15"/><path d="M19.5 12a7.5 7.5 0 0 1-12.8 5.3L4.5 15"/><path d="M4.5 19.5V15H9"/></svg>`;
  ICONS.encuadre = `<svg viewBox="0 0 24 24" ${ICON_ATTRS}><path d="M4 8.5V6a2 2 0 0 1 2-2h2.5M15.5 4H18a2 2 0 0 1 2 2v2.5M20 15.5V18a2 2 0 0 1-2 2h-2.5M8.5 20H6a2 2 0 0 1-2-2v-2.5"/><circle cx="12" cy="10" r="2"/><path d="M8.5 16c.5-2 1.8-3 3.5-3s3 1 3.5 3"/></svg>`;
  ICONS.compararFotos = `<svg viewBox="0 0 24 24" ${ICON_ATTRS}><rect x="3.5" y="5" width="17" height="14" rx="2.5"/><path d="M12 3v18"/><path d="M9 10l-2 2 2 2M15 10l2 2-2 2"/></svg>`;
  ICONS.reproducir = `<svg viewBox="0 0 24 24" fill="currentColor" stroke="none"><path d="M8 5.6v12.8a.9.9 0 0 0 1.4.75l9.6-6.4a.9.9 0 0 0 0-1.5L9.4 4.85A.9.9 0 0 0 8 5.6Z"/></svg>`;
  ICONS.pausar = `<svg viewBox="0 0 24 24" fill="currentColor" stroke="none"><rect x="6.5" y="5" width="3.8" height="14" rx="1.2"/><rect x="13.7" y="5" width="3.8" height="14" rx="1.2"/></svg>`;
  ICONS.compartirFoto = `<svg viewBox="0 0 24 24" ${ICON_ATTRS}><path d="M12 14.5V3.8"/><path d="M8.2 7.4 12 3.6l3.8 3.8"/><path d="M7 11H6a1.5 1.5 0 0 0-1.5 1.5V19A1.5 1.5 0 0 0 6 20.5h12a1.5 1.5 0 0 0 1.5-1.5v-6.5A1.5 1.5 0 0 0 18 11h-1"/></svg>`;
}
if (!F || !D || !app || !window.Lectura) return;
const { esc } = window.Lectura;
const iconos = el => { if (typeof renderIcons === "function") renderIcons(el); };
const ic = n => `<span class="pfo-ic" data-icon="${n}" aria-hidden="true"></span>`;
const enFotos = () => location.hash.replace(/^#/, "").split("/")[0] === "ej-fotos";

// ---------- Lo que se recuerda en este teléfono ----------
const TAPADAS = "manolo.fotos.tapadas", POSE = "manolo.fotos.pose";
const leer = k => { try { return localStorage.getItem(k) || ""; } catch (e) { return ""; } };
const escribir = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* sin almacenamiento */ } };
let tapadas = leer(TAPADAS) === "1", poseVista = leer(POSE), corte = 50, sinGuardar = 0;

// ---------- Aviso breve (con "Deshacer" 5 s) ----------
let toastT = null, alDeshacer = null, alVencer = null;
function toast() {
  let el = document.getElementById("pfo-toast");
  if (el) return el;
  el = document.createElement("div");
  el.id = "pfo-toast";
  el.className = "undo-toast lug-toast pfo-toast";
  el.setAttribute("role", "status");
  el.setAttribute("aria-live", "polite");
  el.hidden = true;
  el.innerHTML = `<span class="undo-toast-msg"></span><button type="button" class="undo-toast-btn">Deshacer</button><span class="undo-toast-bar"></span>`;
  el.querySelector("button").addEventListener("click", () => { const f = alDeshacer; alVencer = null; ocultarToast(); if (f) f(); });
  document.body.appendChild(el);
  return el;
}
function ocultarToast() {
  clearTimeout(toastT);
  const v = alVencer, el = toast();
  alDeshacer = alVencer = null;
  el.classList.remove("show");
  el.hidden = true;
  if (v) v();
}
// deshacer (opcional): qué hace "Deshacer"; vencer: corre si no lo tocaste.
function aviso(texto, deshacer, vencer) {
  if (alVencer) { const v = alVencer; alVencer = null; v(); }
  const el = toast();
  clearTimeout(toastT);
  alDeshacer = deshacer || null;
  alVencer = vencer || null;
  el.querySelector(".undo-toast-msg").textContent = texto;
  el.querySelector("button").hidden = !deshacer;
  el.classList.toggle("is-simple", !deshacer);
  el.hidden = false;
  el.classList.remove("show");
  void el.offsetWidth;
  el.classList.add("show");
  toastT = setTimeout(ocultarToast, deshacer ? 5000 : 3200);
}
const fallo = err => { console.warn("Fotos de progreso:", err); aviso("No se pudo guardar. Revisa tu conexión y vuelve a intentar."); };

// ---------- Hojas (desde abajo) y capas (toda la pantalla, oscuras) ----------
const abiertas = [];   // lo de encima, último: Escape cierra eso
const encima = el => { el.style.zIndex = String(960 + abiertas.length * 2); };
// Al cerrar una hoja el foco vuelve a donde estaba, salvo que ya se abrió otra cosa encima.
const volverFoco = v => setTimeout(() => {
  const arriba = abiertas[abiertas.length - 1];
  if (v && document.contains(v) && (!arriba || arriba.el.contains(v))) v.focus({ preventScroll: true });
}, 220);
function quitar(x) { const i = abiertas.indexOf(x); if (i >= 0) abiertas.splice(i, 1); }
const hojas = {};
function hoja(nombre) {
  if (hojas[nombre]) return hojas[nombre];
  const h = window.Lectura.hoja(nombre), cerrar = h.cerrar;
  h.el.classList.add("lug-hoja", "pfo-hoja");
  h.cerrar = () => {
    if (!h.abierta()) return;
    cerrar();
    quitar(h);
    const v = h.volver, f = h.alCerrar;
    h.volver = h.alCerrar = null;
    if (f) f();
    volverFoco(v);
  };
  h.mostrar = (titulo, html, enfocar) => {
    if (!h.abierta()) h.volver = document.activeElement;
    h.abrir(titulo, html);
    quitar(h);
    abiertas.push(h);
    encima(h.el);
    const destino = (enfocar && h.el.querySelector(enfocar)) || h.el.querySelector(".budget-sheet-close");
    if (destino) setTimeout(() => destino.focus({ preventScroll: true }), 60);
  };
  return (hojas[nombre] = h);
}
// Una capa: capa(clase, etiqueta, html, alCerrar) → { el, cerrar }.
function capa(clase, etiqueta, html, alCerrar) {
  const el = document.createElement("div"), volver = document.activeElement;
  el.className = `pfo-capa js-sheet ${clase}`;
  el.setAttribute("role", "dialog");
  el.setAttribute("aria-modal", "true");
  el.setAttribute("aria-label", etiqueta);
  el.innerHTML = html;
  document.body.appendChild(el);
  document.body.classList.add("sheet-open");
  iconos(el);
  // La foto ocupa todo lo que dejan los controles.
  const cab = el.querySelector(".pfo-capa-cab"), pie = el.querySelector(".pfo-capa-pie");
  if (cab && pie && window.ResizeObserver) new ResizeObserver(() => el.style.setProperty("--resto", `${cab.offsetHeight + pie.offsetHeight}px`)).observe(pie);
  let cerrada = false;
  const c = {
    el, capa: true,
    cerrar() {
      if (cerrada) return;
      cerrada = true;
      quitar(c);
      el.remove();
      document.body.classList.toggle("sheet-open", !!document.querySelector(".js-sheet:not([hidden])"));
      if (alCerrar) alCerrar();
      if (volver && document.contains(volver)) volver.focus({ preventScroll: true });
    }
  };
  el.addEventListener("click", e => { if (e.target.closest("[data-pfo-cerrar]")) c.cerrar(); });
  abiertas.push(c);
  encima(el);
  const primero = el.querySelector("[data-pfo-cerrar]");
  if (primero) setTimeout(() => primero.focus({ preventScroll: true }), 40);
  return c;
}
document.addEventListener("keydown", e => {
  if (e.key !== "Escape" || !abiertas.length) return;
  e.stopPropagation();
  abiertas[abiertas.length - 1].cerrar();
});
// Si sales de la pestaña (el gesto de volver del iPhone), se cierra todo.
window.addEventListener("hashchange", () => { if (!enFotos()) abiertas.slice().reverse().forEach(x => x.cerrar()); });

// ---------- Dibujar una foto en su marco de 3:4 ----------
const listas = new Map();   // las direcciones ya abiertas: al volver a dibujar no parpadean
// cual: "media" (grillas), "" (grande, se baja si falta) o "mini" (lo que haya).
function cuadro(f, cual, clase, extra) {
  const c = cual == null ? "media" : cual, src = listas.get(`${f.id}:${c}`) || f.mini;
  return `<span class="pfo-cuadro${clase ? ` ${clase}` : ""}"><img src="${esc(src)}" alt="" draggable="false" style="${F.estilo(f)}" data-pfo-foto="${esc(f.id)}" data-cual="${c}"${extra || ""}></span>`;
}
function subir(img) {
  const id = img.dataset.pfoFoto, cual = img.dataset.cual, clave = `${id}:${cual}`;
  if (cual === "mini" || listas.has(clave)) return Promise.resolve(true);
  // Las de la grilla, sin bajar nada: la miniatura alcanza.
  return D.url(id, cual, cual === "media").then(u => {
    if (!u) return false;
    listas.set(clave, u);
    if (img.dataset.pfoFoto === id) img.src = u;
    return true;
  });
}
const verFoto = "IntersectionObserver" in window ? new IntersectionObserver(es => es.forEach(e => {
  if (e.isIntersecting) { verFoto.unobserve(e.target); subir(e.target); }
}), { rootMargin: "300px" }) : null;
const fotos = raiz => raiz.querySelectorAll("img[data-pfo-foto]").forEach(img => { if (verFoto) verFoto.observe(img); else subir(img); });

// ---------- Una línea que se arrastra entre dos fotos ----------
// Sirve en la tarjeta y en "Comparar". Con el dedo de lado se mueve la línea; de
// arriba abajo la página se desplaza. El control (range) es para el teclado y
// VoiceOver. etiquetas (opcional): lo que va abajo en vez de las dos fechas.
function comparador(antes, ahora, cual, valor, etiquetas) {
  return `<div class="pfo-cmp" data-pfo-cmp style="--corte:${valor}%">
      ${cuadro(ahora, cual, "is-ahora")}${cuadro(antes, cual, "is-antes")}
      <span class="pfo-cmp-linea" aria-hidden="true"><i>${ic("chevronLeft")}${ic("chevronRight")}</i></span>
      ${etiquetas || `<span class="pfo-etq is-antes">${esc(F.fechaTexto(antes.fecha))}</span><span class="pfo-etq is-ahora">${esc(F.fechaTexto(ahora.fecha))}</span>`}
      <input type="range" class="pfo-cmp-rango" min="0" max="100" value="${valor}" aria-label="Mover la línea entre el antes y el ahora">
    </div>`;
}
function moverCorte(el, v) {
  const n = Math.max(0, Math.min(100, Math.round(v * 10) / 10)), r = el.querySelector(".pfo-cmp-rango");
  el.style.setProperty("--corte", `${n}%`);
  r.value = n;
  r.setAttribute("aria-valuetext", n >= 50 ? `Se ve ${Math.round(n)} por ciento del antes` : `Se ve ${Math.round(100 - n)} por ciento del ahora`);
  if (app.contains(el)) corte = n;
}
let arrastre = null;
document.addEventListener("pointerdown", e => {
  const el = e.target.closest && e.target.closest("[data-pfo-cmp]");
  if (!el || e.target.closest("select") || (e.pointerType === "mouse" && e.button !== 0)) return;
  arrastre = { el, id: e.pointerId, x: e.clientX, y: e.clientY, movio: false };
});
document.addEventListener("pointermove", e => {
  if (!arrastre || e.pointerId !== arrastre.id) return;
  const { el } = arrastre;
  if (!arrastre.movio) {
    if (Math.abs(e.clientX - arrastre.x) < 5) return;
    arrastre.movio = true;
    try { el.setPointerCapture(e.pointerId); } catch (err) { /* ya no está */ }
  }
  const r = el.getBoundingClientRect();
  moverCorte(el, ((e.clientX - r.left) / r.width) * 100);
});
document.addEventListener("pointerup", e => {
  if (!arrastre || e.pointerId !== arrastre.id) return;
  const { el, movio } = arrastre;
  arrastre = null;
  // Un toque: la línea va ahí.
  if (!movio) { const r = el.getBoundingClientRect(); moverCorte(el, ((e.clientX - r.left) / r.width) * 100); }
});
document.addEventListener("pointercancel", () => { arrastre = null; });
document.addEventListener("input", e => { if (e.target.classList && e.target.classList.contains("pfo-cmp-rango")) moverCorte(e.target.closest("[data-pfo-cmp]"), Number(e.target.value)); });

// ---------- Mover y acercar con los dedos (o el mouse y su rueda) ----------
// al({ dx, dy, zoom, px, py }, gesto): cuánto se movió y se acercó, en partes del
// marco (px, py: el punto entre los dedos, desde el centro). alSoltar(gesto):
// { dx, dy (px en total), dedos, ms }.
function gestos(el, al, alSoltar) {
  const dedos = new Map();
  let antes = null, g = null;
  const medir = () => {
    const p = [...dedos.values()], n = p.length;
    return { x: p.reduce((s, q) => s + q.x, 0) / n, y: p.reduce((s, q) => s + q.y, 0) / n, d: n > 1 ? Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y) : 0 };
  };
  const punto = (x, y) => { const r = el.getBoundingClientRect(); return { r, px: (x - r.left) / r.width - 0.5, py: (y - r.top) / r.height - 0.5 }; };
  el.addEventListener("pointerdown", e => {
    if ((e.pointerType === "mouse" && e.button !== 0) || e.target.closest("button, a, select, input")) return;
    dedos.set(e.pointerId, { x: e.clientX, y: e.clientY });
    try { el.setPointerCapture(e.pointerId); } catch (err) { /* ya se levantó */ }
    if (dedos.size === 1) g = Object.assign({ dx: 0, dy: 0, dedos: 1, ini: e.timeStamp }, punto(e.clientX, e.clientY));
    g.dedos = Math.max(g.dedos, dedos.size);
    antes = medir();
  });
  el.addEventListener("pointermove", e => {
    if (!dedos.has(e.pointerId)) return;
    dedos.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const m = medir(), p = punto(antes.x, antes.y);
    g.dx += m.x - antes.x;
    g.dy += m.y - antes.y;
    al({ dx: (m.x - antes.x) / p.r.width, dy: (m.y - antes.y) / p.r.height, zoom: antes.d && m.d ? m.d / antes.d : 1, px: p.px, py: p.py }, g);
    antes = m;
  });
  const soltar = e => {
    if (!dedos.delete(e.pointerId)) return;
    if (dedos.size) antes = medir();
    else if (alSoltar) alSoltar(Object.assign(g, { ms: e.timeStamp - g.ini, cortado: e.type === "pointercancel" }));
  };
  el.addEventListener("pointerup", soltar);
  el.addEventListener("pointercancel", soltar);
  el.addEventListener("wheel", e => {
    e.preventDefault();
    const p = punto(e.clientX, e.clientY);
    al({ dx: 0, dy: 0, zoom: Math.exp(-e.deltaY * 0.0016), px: p.px, py: p.py }, null);
  }, { passive: false });
}

// ---------- Qué pasó entre dos fotos ----------
function datosEntre(a, b) {
  const st = EjercicioDatos.estado;
  return F.entre(a, b, { pesajes: D.pesajes(), entrenos: st.registros.gimnasio, carreras: st.registros.running, fichaDe: ex => EjercicioDatos.resolver(ex.name, ex.exerciseId) });
}
const linea = xs => xs.map(t => `<span>${esc(t)}</span>`).join("");

// ---------- Los otros dos archivos (se cargan al abrir la pestaña) ----------
const cargas = {};
function traer(src) {
  return (cargas[src] = cargas[src] || new Promise((ok, mal) => {
    const s = document.createElement("script");
    s.src = src;
    s.onload = ok;
    s.onerror = () => { s.remove(); delete cargas[src]; mal(new Error("No se pudo cargar " + src)); };
    document.head.appendChild(s);
  }));
}
const agregar = () => traer("js/ej-fotos-agregar.js").then(() => window.EjFotosAgregar);
const ver = () => traer("js/ej-fotos-ver.js").then(() => window.EjFotosVer);
const usar = (cual, hacer) => cual().then(hacer).catch(err => { console.warn("Fotos de progreso:", err); aviso("No se pudo abrir. Revisa tu conexión y vuelve a intentar."); });

// ---------- La pantalla ----------
const POSE_NOMBRE = id => F.POSE[id].nombre;
const CONSEJOS = [
  ["timer", "A la misma hora", "En la mañana, antes de comer, es cuando menos cambia el cuerpo de un día a otro."],
  ["home", "En el mismo lugar", "La misma luz y el mismo fondo. Mejor de frente a la ventana que con ella atrás."],
  ["camera", "A la misma distancia", "El teléfono apoyado a la altura de la cintura, a unos 2 metros, y que entres de pies a cabeza."],
  ["outfit", "Con ropa parecida", "Ajustada o deportiva, para que se note el cambio."]
];
const consejosHTML = () => `<ul class="pfo-consejos">${CONSEJOS.map(([i, t, x]) => `<li>${ic(i)}<div><b>${t}</b><p>${x}</p></div></li>`).join("")}</ul>`;
// Las siluetas del estado vacío y de la cámara: en un marco de 120 × 160 (3:4),
// de la línea de la cabeza a la de los pies. De frente (o de espalda), una mitad
// y su espejo.
const MEDIA = "M63.5 31v4.500c.5 3 5.500 4 9.500 5.500 5 1.500 7.500 5 8 10 1 9 3 16 4 23 1 6 2 11 2.300 16 .3 3.500-.8 7-2.500 7s-2.600-3.500-3-6.500c-.8-6.500-2.300-11.500-3.800-16.500-1.500-6-2.500-12-3.700-17-.5 7-2.100 13-2.700 18-.1 5 1.400 9 2 14 .6 9-.8 18-2.300 26 .3 8-.3 16-2 27l2.200 6c.3 2-2.500 2.500-7 2-1-.5-.5-3-.5-7 .3-9-.4-17-.7-26-.3-9-1.800-18-2.800-26h-.5";
const PERFIL = "M57.500 31.500c-1 4.500-4 7.500-5.500 12.500-1.700 7-.5 16 1.800 24 .8 5-1.800 10-2.800 16-.5 7 2 14 3.500 22 .8 6-1.200 13-.7 21 .5 7 1.800 12 1.500 17l-.8 5.500 14.500.5c1.500-.5.5-3-3-4.200-3.500-1.300-4-3.800-3.800-7.800 1.300-10 1.800-17 1.800-24 1.500-9 3.500-17 3.300-26-.3-8 1.200-14 1-21 1.500-7 2.200-12 .7-18-1.200-7-4-10-4.500-13l-.2-4.500M63 47c1.500 8 1 17-.3 25 .8 7 1.800 13 1.800 19 .2 3-1.500 5-3 4.500-1.300-.5-1.500-3-1.800-6-.8-6-2.500-11-3.200-17-.8-8-1-17 .5-25";
const silueta = id => `<svg class="pfo-silueta" viewBox="0 0 120 160" aria-hidden="true">${id === "lado"
  ? `<ellipse cx="61" cy="22.500" rx="8" ry="9.300"/><path d="${PERFIL}"/>`
  : `<ellipse cx="60" cy="22.500" rx="7.200" ry="9.300"/><path d="${MEDIA}"/><path d="${MEDIA}" transform="matrix(-1 0 0 1 120 0)"/>`}</svg>`;

function vistaVacia() {
  return `<section class="pfo-vacio">
      <div class="pfo-vacio-marcos" aria-hidden="true">${F.PRINCIPALES.map(p => `<span class="pfo-cuadro">${silueta(p)}<em>${POSE_NOMBRE(p)}</em></span>`).join("")}</div>
      <h2>Mira cómo vas cambiando</h2>
      <p>Sácate 3 fotos hoy (de frente, de lado y de espalda) y repítelas cada 4 semanas. Aquí las vas a ver lado a lado, con lo que pesabas y lo que entrenaste entre una y otra.</p>
    </section>
    <section class="pfo-caja"><h2 class="pfo-h">Para que el cambio se note</h2>${consejosHTML()}</section>`;
}
function tarjetaAntes() {
  const lista = D.dias(), poses = F.comparables(lista);
  if (!poses.length) {
    const p = F.proxima(D.ajustes(), D.hoy()), solo = lista.length === 1;
    return `<section class="pfo-caja pfo-partida"><h2 class="pfo-h">${solo ? "Tu punto de partida" : "Falta una para comparar"}</h2>
      <p>${solo ? `Son del ${esc(F.fechaTexto(lista[0].fecha))}.` : "Todavía no tienes la misma pose en dos fechas."} ${solo && p.fecha && !p.toca ? `Vuelve a sacarlas el ${esc(F.fechaCorta(p.fecha))} y aquí vas a ver el antes y el ahora.` : "Cuando repitas una pose otro día, aquí vas a ver el antes y el ahora."}</p>
      <p class="pfo-suave">¿Tienes fotos de antes en tu galería? Agrégalas: Manolo toma la fecha de cada una.</p></section>`;
  }
  const pose = poses.includes(poseVista) ? poseVista : poses[0], { antes, ahora } = F.antesYAhora(lista, pose);
  const cuantas = F.dePose(lista, pose).length;
  return `<section class="pfo-caja pfo-ay" aria-labelledby="pfo-ay-t">
      <div class="pfo-cab"><h2 class="pfo-h" id="pfo-ay-t">Antes y ahora</h2><strong>${esc(F.pasaron(antes.fecha, ahora.fecha))}</strong></div>
      ${poses.length > 1 ? `<div class="pfo-chips" role="group" aria-label="Pose">${poses.map(p => `<button type="button" class="pfo-chip${p === pose ? " is-sel" : ""}" data-pfo-pose="${p}" aria-pressed="${p === pose}">${POSE_NOMBRE(p)}</button>`).join("")}</div>` : ""}
      ${comparador(antes, ahora, "", corte)}
      <p class="pfo-datos">${linea(F.datosEntre(datosEntre(antes.fecha, ahora.fecha)).slice(1)) || "<span>Anota tu peso y tus entrenos, y aquí sale lo que cambió.</span>"}</p>
      <div class="pfo-botones">
        <button type="button" class="lib-btn-sec" data-pfo-comparar="${pose}">${ic("compararFotos")}Comparar</button>
        ${cuantas > 2 ? `<button type="button" class="lib-btn-sec" data-pfo-evolucion="${pose}">${ic("reproducir")}Ver evolución</button>` : `<button type="button" class="lib-btn-sec" data-pfo-compartir="${pose}">${ic("compartirFoto")}Compartir</button>`}
      </div>
    </section>`;
}
function dia(d) {
  const peso = F.pesoDe(D.pesajes(), d.fecha, 0), hoy = D.hoy(), pose = f => POSE_NOMBRE(f.pose) + F.numero(D.dias(), f);
  return `<article class="pfo-dia" aria-labelledby="pfo-d-${d.fecha}">
      <header><div><h3 id="pfo-d-${d.fecha}">${esc(F.fechaTexto(d.fecha))}</h3><p>${esc([F.haceCuanto(d.fecha, hoy), peso ? F.kgTxt(peso.kg) : ""].filter(Boolean).join(" · "))}</p></div>
        <button type="button" class="pfo-redondo" data-pfo-dia="${d.fecha}" aria-label="Opciones de las fotos del ${esc(F.fechaTexto(d.fecha))}">${ic("moreV")}</button></header>
      <div class="pfo-minis">${d.fotos.map(f => `<button type="button" class="pfo-mini" data-pfo-ver="${esc(f.id)}" aria-label="${esc(`${pose(f)}, ${F.fechaTexto(f.fecha)}: ver en grande`)}">${cuadro(f, "media")}<span>${pose(f)}</span></button>`).join("")}</div>
      ${d.nota ? `<p class="pfo-nota">${esc(d.nota)}</p>` : ""}
    </article>`;
}
function html() {
  const lista = D.dias(), hay = lista.length > 0, p = F.proxima(D.ajustes(), D.hoy());
  const cab = `<div class="pfo-titulo"><h1 class="page-title">Fotos</h1>
      ${hay ? `<button type="button" class="pfo-redondo" data-pfo-tapar aria-pressed="${tapadas}" aria-label="${tapadas ? "Mostrar las fotos" : "Tapar las fotos"}">${ic(tapadas ? "eyeOff" : "eye")}</button>
      <button type="button" class="pfo-redondo" data-pfo-opciones aria-label="Recordatorio, consejos y privacidad">${ic("moreV")}</button>` : ""}</div>
    <p class="pfo-solo">${ic("candado")}<span>Solo tú las ves. No van al Feed ni a la IA.</span></p>`;
  if (!D.cargado()) return `${cab}<div class="pfo-cargando" role="status"><span class="lug-cargando-barra"></span>Buscando tus fotos…</div>`;
  if (D.faltaInternet()) return `${cab}<div class="pfo-vacio"><h2>Falta internet</h2><p>Tus fotos están en tu cuenta. Aparecen aquí apenas vuelva la conexión.</p></div>`;
  if (D.error() && !hay) return `${cab}<div class="pfo-vacio"><h2>No pude abrir tus fotos</h2><p>Revisa tu conexión. No se perdió nada: están en tu cuenta.</p><button type="button" class="lib-btn" data-pfo-reintentar>Volver a intentar</button></div>`;
  return `${cab}
    ${sinGuardar ? `<div class="pfo-aviso is-borrador"><p><b>Tienes ${F.plural(sinGuardar, "foto", "fotos")} sin guardar</b></p><div><button type="button" class="lib-btn lib-btn-chico" data-pfo-seguir>Seguir</button><button type="button" class="lib-btn-sec lib-btn-chico" data-pfo-descartar>Descartar</button></div></div>` : ""}
    ${p.toca && hay && !sinGuardar ? `<p class="pfo-aviso">${ic("calendar")}<span><b>Ya tocan fotos nuevas.</b> Las últimas son de ${esc(F.haceCuanto(D.ajustes().ultima, D.hoy()))}.</span></p>` : ""}
    <button type="button" class="lib-btn lib-btn-ancho pfo-boton" data-pfo-agregar>${ic("camera")}${hay ? "Agregar fotos" : "Agregar mis primeras fotos"}</button>
    ${D.subiendo() ? `<p class="pfo-suave pfo-subiendo" role="status">Subiendo a tu cuenta… Puedes seguir usando Manolo.</p>` : ""}
    ${hay ? `${tarjetaAntes()}<section class="pfo-hist" aria-labelledby="pfo-h-t"><h2 class="pfo-h" id="pfo-h-t">Tus fotos <small>${F.cuantas(lista)}</small></h2>${lista.map(dia).join("")}</section>` : vistaVacia()}`;
}
let dibujado = "";
function pintar() {
  const nuevo = html();
  app.classList.toggle("is-tapadas", tapadas);
  if (nuevo === dibujado) return;
  dibujado = nuevo;
  const foco = document.activeElement && app.contains(document.activeElement) ? document.activeElement : null;
  const llave = foco && [...foco.attributes].find(a => a.name.startsWith("data-pfo"));
  app.innerHTML = nuevo;
  iconos(app);
  fotos(app);
  if (llave) { const x = [...app.querySelectorAll(`[${llave.name}]`)].find(b => b.getAttribute(llave.name) === llave.value); if (x) x.focus({ preventScroll: true }); }
}
const pintarLuego = typeof PintarAlVer === "function" ? PintarAlVer("panel-ej-fotos", pintar) : pintar;
// Las que elegiste y no guardaste (el iPhone puede cerrar la app a medio camino).
function contarSinGuardar() {
  return D.Fotos.deGrupo("borrador").then(r => r.length, () => 0).then(n => { if (n !== sinGuardar) { sinGuardar = n; pintarLuego(); } });
}

// ---------- Opciones: recordatorio, consejos y privacidad ----------
const CADA = [[14, "2 semanas"], [28, "4 semanas"], [42, "6 semanas"], [0, "No"]];
function opciones() {
  const h = hoja("pfo-opciones"), cada = F.proxima(D.ajustes(), D.hoy()).cada;
  h.mostrar("Tus fotos de progreso", `
    <h4 class="pfo-h">Recordarme sacar otras cada</h4>
    <div class="lug-seg pfo-seg" role="radiogroup" aria-label="Cada cuánto recordarme">${CADA.map(([n, t]) => `<button type="button" class="lug-seg-op${n === cada ? " is-sel" : ""}" role="radio" aria-checked="${n === cada}" data-pfo-cada="${n}">${t}</button>`).join("")}</div>
    <p class="pfo-suave">Te aviso en «Mi día» (Inicio) y aquí. Cada 4 semanas es lo mejor: antes casi no se nota el cambio.</p>
    <h4 class="pfo-h">Para que el cambio se note</h4>${consejosHTML()}
    <h4 class="pfo-h">Quién las ve</h4>
    <p class="pfo-suave">Solo tú, entrando con tu cuenta. Se guardan en tu cuenta de Manolo (para que no se pierdan y también las veas en la computadora) y en este teléfono. No van al Feed, ni a la IA, ni a Tu año. Con el ojo de arriba las tapas en la pantalla, por si hay alguien al lado.</p>`);
}
// Las opciones de un día.
function opcionesDia(fecha) {
  const d = D.dias().find(x => x.fecha === fecha);
  if (!d) return;
  const op = (dato, icono, t, x) => `<button type="button" class="run-mas-op" ${dato}="${fecha}"><span class="icon" data-icon="${icono}"></span><span><b>${t}</b><small>${x}</small></span></button>`;
  hoja("pfo-dia-op").mostrar(F.fechaTexto(fecha), `<div class="run-mas-opciones">
      ${op("data-pfo-dia-mas", "plus", "Agregar fotos a este día", "Otra pose, o una que faltó")}
      ${op("data-pfo-dia-datos", "edit", "Tu peso y la nota", "Lo que pesabas y cómo te sentías")}
      ${op("data-pfo-dia-borrar", "trash", d.fotos.length === 1 ? "Borrar la foto" : `Borrar las ${d.fotos.length} fotos`, "De este teléfono y de tu cuenta")}
    </div>`);
}
function datosDia(fecha) {
  const d = D.dias().find(x => x.fecha === fecha), h = hoja("pfo-dia-op");
  if (!d) return;
  const peso = F.pesoDe(D.pesajes(), fecha, 0);
  h.mostrar(F.fechaTexto(fecha), `<form class="lug-form" data-pfo-datos-form="${fecha}" novalidate>
      <label class="lib-campo"><span>Tu peso ese día (kg)</span><input class="lib-input" type="text" name="kg" inputmode="decimal" autocomplete="off" data-decimal data-paso="0.1" value="${peso ? Decimal.texto(peso.kg) : ""}" placeholder="Opcional"></label>
      <label class="lib-campo"><span>Nota</span><textarea class="lib-input" name="nota" rows="3" maxlength="300" placeholder="Opcional: cómo te sentías, qué estabas haciendo…">${esc(d.nota)}</textarea></label>
      <p class="lib-error" role="alert" hidden></p>
      <button type="submit" class="lib-btn lib-btn-ancho">Guardar</button></form>`, "[name=kg]");
}
// El peso escrito → { kg } o { error }. Vacío: null.
function leerKg(texto) {
  if (!String(texto || "").trim()) return { kg: null };
  const kg = Decimal.leer(texto);
  return kg >= 20 && kg <= 300 ? { kg: Math.round(kg * 10) / 10 } : { error: "El peso va en kilos, entre 20 y 300 (ejemplo: 78,5)." };
}
// Borrar fotos, con Deshacer.
function borrar(ids) {
  const b = D.borrar(ids);
  b.listo.catch(fallo);
  aviso(ids.length === 1 ? "Foto borrada" : `${ids.length} fotos borradas`, () => b.deshacer().catch(fallo), b.vencer);
}

// ---------- Tocar ----------
app.addEventListener("click", e => {
  const b = e.target.closest("button");
  if (!b) return;
  const x = b.dataset;
  if ("pfoAgregar" in x) usar(agregar, A => A.abrir());
  else if ("pfoSeguir" in x) usar(agregar, A => A.seguir());
  else if ("pfoDescartar" in x) {
    if (!confirm(`¿Descartar ${sinGuardar === 1 ? "la foto" : `las ${sinGuardar} fotos`} sin guardar?`)) return;
    D.tirarBorrador().then(contarSinGuardar);
  } else if ("pfoTapar" in x) { tapadas = !tapadas; escribir(TAPADAS, tapadas ? "1" : ""); pintar(); }
  else if ("pfoOpciones" in x) opciones();
  else if ("pfoReintentar" in x) D.empezar();
  else if (x.pfoPose) { poseVista = x.pfoPose; escribir(POSE, poseVista); pintar(); }
  else if (x.pfoVer) usar(ver, V => V.abrir(x.pfoVer));
  else if (x.pfoComparar) usar(ver, V => V.comparar(x.pfoComparar));
  else if (x.pfoEvolucion) usar(ver, V => V.evolucion(x.pfoEvolucion));
  else if (x.pfoCompartir) usar(ver, V => V.compartir(x.pfoCompartir));
  else if (x.pfoDia) opcionesDia(x.pfoDia);
});
document.addEventListener("click", e => {
  const b = e.target.closest && e.target.closest(".pfo-hoja button");
  if (!b) return;
  const x = b.dataset;
  if (x.pfoCada != null) {
    const cada = Number(x.pfoCada);
    D.guardarAjustes({ cada }).catch(fallo);
    b.parentElement.querySelectorAll("button").forEach(o => { o.classList.toggle("is-sel", o === b); o.setAttribute("aria-checked", o === b); });
    pintarLuego();
    document.dispatchEvent(new Event("ejercicio:ajustes"));   // Mi día
  } else if (x.pfoDiaMas) { hoja("pfo-dia-op").cerrar(); usar(agregar, A => A.abrir({ fecha: x.pfoDiaMas })); }
  else if (x.pfoDiaDatos) datosDia(x.pfoDiaDatos);
  else if (x.pfoDiaBorrar) {
    const d = D.dias().find(o => o.fecha === x.pfoDiaBorrar);
    hoja("pfo-dia-op").cerrar();
    if (d) borrar(d.fotos.map(f => f.id));
  }
});
document.addEventListener("submit", e => {
  const form = e.target.closest && e.target.closest("[data-pfo-datos-form]");
  if (!form) return;
  e.preventDefault();
  const r = leerKg(form.elements.kg.value);
  Lectura.errores(form, r.error ? [{ campo: "kg", texto: r.error }] : []);
  if (r.error) return;
  D.anotar(form.dataset.pfoDatosForm, { kg: r.kg, nota: form.elements.nota.value }).catch(fallo);
  hoja("pfo-dia-op").cerrar();
  aviso("Guardado");
});

// ---------- Al abrir la pestaña ----------
function entrar() {
  if (!enFotos()) return;
  onAuthReady(() => { D.empezar(); contarSinGuardar(); });
  pintarLuego();
  // Lo demás se va cargando: cuando toques, ya está.
  setTimeout(() => { agregar().catch(() => {}); ver().catch(() => {}); }, 300);
}
D.al(() => { pintarLuego(); contarSinGuardar(); });
EjercicioDatos.onCambio(pintarLuego);
window.addEventListener("hashchange", entrar);
entrar();

window.EjFotos = { hoja, capa, aviso, fallo, borrar, cuadro, fotos, subir, comparador, gestos, datosEntre, linea, leerKg, silueta, ic, iconos, usar, agregar, ver, contarSinGuardar, pintar: pintarLuego };
})();
