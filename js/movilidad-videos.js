// ---------- Videos de Movilidad (D-193) ----------
// Cada movimiento de las rutinas (campo `video` en js/movilidad-rutinas.js)
// tiene un video corto en bucle y sin sonido que muestra cómo se hace:
//   img/movilidad/{id}.mp4    4 a 10 s, 16:10, 160 a 380 KB
//   img/movilidad/{id}.webp   su foto fija
// Los genera scripts/build-mov-videos.mjs desde DVIDS (dominio público) y cada
// uno se verificó cuadro por cuadro. Un movimiento sin un video correcto se
// queda con su texto: mejor ninguno que uno equivocado.
// - Sin sonido: no cortan tu música.
// - No van en el precache del service worker: se guardan aparte
//   ("manolo-videos") al entrar a Entrenamiento y se ven sin conexión.
// - Con "reducir movimiento" o ahorro de datos se ve la foto y un botón.
// - Un solo <video> por pantalla, que se reusa: el toque en "Empezar" lo deja
//   habilitado para los que siguen, también con el iPhone en ahorro de batería.
// - Se abren desde la memoria (blob); si eso falla, desde su dirección.
// La parte sin DOM se prueba en tests/movilidad-videos.test.js.
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.MovilidadVideos = api;
})(typeof self !== "undefined" ? self : this, function () {
"use strict";

const VERSION = "1"; // subir si se regenera alguno (nueva URL = nueva copia)
const CARPETA = "img/movilidad/";
const CREDITO = "Videos: DVIDS, dominio público. Que aparezcan aquí no implica el respaldo del Departamento de Guerra de EE. UU.";

// De dónde sale cada uno (número de DVIDS, título y autoría).
const TECOM = "Capt. Matthew Holfinger, U.S. Marine Corps Training and Education Command";
const INCIRLIK = "Senior Airman Trevor Gordnier, 39th Air Base Wing";
const FUENTES = {
  "gato-vaca": { dvids: 753723, titulo: "Cat Camel", autor: TECOM },
  "postura-del-nino": { dvids: 715542, titulo: "OST-Static Stretching", autor: INCIRLIK },
  "perro-pedaleando": { dvids: 154436, titulo: "Fit for Duty: Yoga For Runners", autor: "War.gov" },
  "zancada-con-giro": { dvids: 754741, titulo: "Warrior Stretch", autor: TECOM },
  "sentadilla-profunda": { dvids: 699179, titulo: "Sumo Stretch", autor: TECOM },
  "hombros-y-cuello": { dvids: 154524, titulo: "Fit for Duty: Aerobic/Muscle Conditioning", autor: "War.gov" },
  "gemelos-en-la-pared": { dvids: 715542, titulo: "OST-Static Stretching", autor: INCIRLIK },
  "cuadriceps-de-pie": { dvids: 551863, titulo: "Walking Quad Stretch", autor: TECOM },
  "isquiotibiales": { dvids: 154348, titulo: "Fit for Duty: High-Energy, Low-Impact Aerobics", autor: "War.gov" },
  "flexor-de-cadera": { dvids: 154436, titulo: "Fit for Duty: Yoga For Runners", autor: "War.gov" },
  "gluteo-en-figura-4": { dvids: 715542, titulo: "OST-Static Stretching", autor: INCIRLIK }
};

const tiene = id => !!id && Object.prototype.hasOwnProperty.call(FUENTES, id);
const rutas = id => ({ video: `${CARPETA}${id}.mp4?v=${VERSION}`, foto: `${CARPETA}${id}.webp?v=${VERSION}` });
const enlace = id => `https://www.dvidshub.net/video/${FUENTES[id].dvids}`;
// Los videos de una o varias rutinas, en orden y sin repetir.
function deRutinas(rutinas) {
  const out = [];
  [].concat(rutinas || []).forEach(r => ((r && r.partes) || []).forEach(p => (p.ejercicios || []).forEach(e => {
    if (tiene(e.video) && !out.includes(e.video)) out.push(e.video);
  })));
  return out;
}

// ---- Navegador ----
const ahorro = () => !!(navigator.connection && navigator.connection.saveData);
const quieto = () => ahorro() || !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);

// En memoria: id → dirección blob: (así cambia de ejercicio sin esperar).
const urls = new Map(), pedidos = new Map();
function cargar(id) {
  if (urls.has(id)) return Promise.resolve(urls.get(id));
  if (!pedidos.has(id)) {
    pedidos.set(id, fetch(rutas(id).video)
      .then(r => { if (!r.ok) throw new Error(`video ${r.status}`); return r.blob(); })
      .then(b => {
        const url = URL.createObjectURL(/^video\//.test(b.type) ? b : new Blob([b], { type: "video/mp4" }));
        urls.set(id, url);
        return url;
      })
      .finally(() => pedidos.delete(id)));
  }
  return pedidos.get(id);
}
// Uno tras otro, para que el primero llegue antes.
function precargar(ids) {
  if (ahorro()) return Promise.resolve();
  return ids.filter(tiene).reduce((p, id) => p.then(() => cargar(id)).catch(() => {}), Promise.resolve());
}
// Pide al service worker que los guarde para verlos sin conexión (una vez
// por visita; los que ya tiene no los vuelve a bajar).
let guardados = false;
function guardar(ids) {
  if (guardados || ahorro() || !navigator.serviceWorker || !ids.length) return;
  guardados = true;
  const lista = ids.flatMap(id => Object.values(rutas(id))).map(u => new URL(u, location.href).href);
  navigator.serviceWorker.ready.then(reg => { if (reg.active) reg.active.postMessage({ tipo: "videos", urls: lista }); }).catch(() => { guardados = false; });
}

// El recuadro con el video. o.pedido: se abrió tocándolo (se ve aunque el
// teléfono pida menos movimiento, y no lleva botón propio).
function reproductor(o) {
  const pedido = !!(o && o.pedido);
  const el = document.createElement("div");
  el.className = "mov-vid";
  el.hidden = true;
  el.innerHTML = `<img class="mov-vid-foto" alt="" decoding="async">
    <video class="mov-vid-video" muted loop playsinline webkit-playsinline disablepictureinpicture disableremoteplayback preload="auto" tabindex="-1" aria-hidden="true"></video>
    ${pedido ? "" : `<button type="button" class="mov-vid-ver" hidden>Ver el movimiento</button>`}
    <p class="mov-vid-sinred" hidden>El video se verá cuando haya conexión.</p>`;
  const [foto, v, boton, sinred] = [".mov-vid-foto", ".mov-vid-video", ".mov-vid-ver", ".mov-vid-sinred"].map(s => el.querySelector(s));
  v.muted = v.defaultMuted = true;
  let actual = "", fuente = "", corre = false, quiere = pedido;

  const ofrecer = si => { if (boton) boton.hidden = !si; };
  function tocar() {
    if (!fuente || !corre) return;
    if (!quiere && quieto()) { ofrecer(true); return; }
    const p = v.play();
    // El iPhone no lo deja andar solo (ahorro de batería): queda la foto y el botón.
    if (p && p.catch) p.catch(e => { if (e && e.name === "NotAllowedError") ofrecer(true); });
  }
  function usar(src) { fuente = src; v.src = src; tocar(); }
  v.addEventListener("playing", () => { el.classList.add("is-viva"); ofrecer(false); });
  v.addEventListener("error", () => {
    if (!actual || !fuente) return;
    const directa = rutas(actual).video;
    if (fuente !== directa) usar(directa);   // desde la memoria no pudo: por su dirección
    else el.classList.remove("is-viva");     // tampoco: queda la foto
  });
  foto.addEventListener("error", () => { sinred.hidden = false; el.classList.add("is-sinred"); });
  foto.addEventListener("load", () => { sinred.hidden = true; el.classList.remove("is-sinred"); });
  if (boton) boton.addEventListener("click", () => { quiere = true; corre = true; ofrecer(false); tocar(); });
  document.addEventListener("visibilitychange", () => { if (!document.hidden) tocar(); });

  function soltar() {
    corre = false; quiere = pedido; actual = ""; fuente = "";
    v.pause();
    v.removeAttribute("src");
    v.load();
    el.classList.remove("is-viva", "is-espejo");
    el.hidden = true;
    ofrecer(false);
  }
  return {
    el, video: v,
    actual: () => actual,
    poner(id) {
      if (id === actual) return;
      if (!tiene(id)) { soltar(); return; }
      actual = id; fuente = "";
      v.pause();
      el.classList.remove("is-viva");
      ofrecer(false);
      foto.src = rutas(id).foto;
      el.hidden = false;
      if (urls.has(id)) { usar(urls.get(id)); return; }
      cargar(id).catch(() => rutas(id).video).then(src => { if (actual === id) usar(src); });
    },
    // El otro lado: el mismo video, en espejo.
    espejo(si) { el.classList.toggle("is-espejo", !!si); },
    seguir() { if (corre) return; corre = true; tocar(); },
    pausar() { if (!corre) return; corre = false; v.pause(); },
    // Se llama dentro de un toque: deja este <video> habilitado para después.
    habilitar() { const p = v.play(); if (p && p.catch) p.catch(() => {}); },
    soltar
  };
}

return { VERSION, CREDITO, FUENTES, tiene, rutas, enlace, deRutinas, precargar, guardar, reproductor };
});
