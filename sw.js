// Service worker de Manolo: guarda la app en el teléfono para que abra y
// funcione sin conexión. Los datos (entrenos, finanzas…) los guarda
// Firestore en su propio caché offline (ver js/firebase-init.js).
//
// Cómo funciona:
// - Al instalarse, descarga index.html y TODO lo que index.html carga (css,
//   js, fuentes, Firebase, íconos) y lo guarda en un caché con el número de
//   VERSION. Así la app abre en modo avión desde la primera visita completa.
// - La app se sirve siempre desde ese caché (rápido y sin red). Cuando se
//   publica una versión nueva (VERSION distinta), el teléfono la descarga en
//   segundo plano y Manolo muestra "Nueva versión disponible · Actualizar".
// - Al activarse una versión, se borran los cachés viejos.
// - Las demos de los ejercicios (img/ejercicios/…) NO van en ese caché: se
//   descargan al abrir una ficha y quedan en "manolo-demos" (con límite: las
//   más viejas se borran). Las de los ejercicios de tus rutinas se guardan
//   aparte, en "manolo-demos-rutinas", para verlas sin señal (D-091).
// - Los videos de Movilidad (img/movilidad/…, ~3 MB) tampoco: se guardan en
//   "manolo-videos" al entrar a Entrenamiento y no se borran al actualizar la
//   app. El iPhone pide los videos por partes (Range): se le da ese pedazo de
//   la copia guardada (D-193).
// - El texto de la Biblia (data/biblia/…, ~4 MB) tampoco va en el precache:
//   cada libro se guarda en "manolo-biblia" al abrirlo (o todos con
//   "Descargar la Biblia") y no se borra al actualizar la app (D-102).
// - El tipo de cambio (data/tipo-cambio.json) y los precios de Inversiones
//   (data/precios.json) van primero a la red y, sin conexión, usan la
//   última copia.
//
// IMPORTANTE: cada entrega que cambie la app debe subir VERSION y HUELLA con
// `npm run sw` (el test tests/sw-version.test.js falla si alguien lo olvida).
const VERSION = "2026-12-28.5";
const HUELLA = "f40308abd30f";
const PREFIJO = "manolo-app-";
const CACHE = PREFIJO + VERSION;
const DATOS = "manolo-datos"; // copias de respaldo de datos que cambian solos (tipo de cambio, precios)
const DATOS_VIVOS = /\/data\/(tipo-cambio|precios)\.json/;
const DEMOS = "manolo-demos";                 // demos vistas (con límite)
const DEMOS_RUTINAS = "manolo-demos-rutinas"; // demos de tus rutinas (sin señal en el gimnasio)
const DEMOS_MAX = 240;                        // imágenes (~3,4 MB)
const DEMOS_RUTINAS_MAX = 240;
const ES_DEMO = /\/img\/ejercicios\//;
const VIDEOS = "manolo-videos";               // los de Movilidad y sus fotos (D-193)
const ES_VIDEO = /\/img\/movilidad\//;
const BIBLIA = "manolo-biblia";               // libros de la Biblia abiertos o descargados
const ES_BIBLIA = /\/data\/biblia\//;

// Archivos que no aparecen en index.html pero la app necesita (biblia-motor
// y biblia-texto van en el paquete, pero el Worker de la búsqueda los carga
// sueltos, D-127).
const EXTRAS = ["./", "manifest.json", "icons/icon-180.png", "icons/icon-192.png", "icons/icon-512.png", "js/importar-rutinas.js", "js/importar-ui.js", "js/ej-fotos-agregar.js", "js/ej-fotos-ver.js", "js/biblia-buscar-worker.js", "js/biblia-motor.js", "js/biblia-texto.js", "js/libros-isbn.js", "vendor/leaflet-1.9.4/leaflet.js", "vendor/leaflet-1.9.4/leaflet.css"];

function propio(url) {
  return new URL(url, self.location.href).origin === self.location.origin;
}

// Rutas locales que carga un HTML (src/href) o un CSS (url(...)).
function recursosDe(texto, base) {
  const out = new Set();
  const re = /(?:src|href)\s*=\s*"([^"#]+)"|url\(\s*['"]?([^'")]+)['"]?\s*\)/g;
  let m;
  while ((m = re.exec(texto))) {
    const ruta = m[1] || m[2];
    if (!ruta || /^(#|data:|mailto:|tel:|javascript:)/.test(ruta)) continue;
    const abs = new URL(ruta, base).href;
    if (propio(abs)) out.add(abs);
  }
  return out;
}
// Datos con versión que pide el JS (ej. data/ejercicios.json?v=…).
function datosDeJs(texto) {
  const out = new Set();
  const re = /\\?["'](data\/[\w.\/-]+\.json\?v=[\w.-]+)\\?["']/g;
  let m;
  while ((m = re.exec(texto))) out.add(new URL(m[1], self.location.href).href);
  return out;
}

async function precargar() {
  const cache = await caches.open(CACHE);
  const base = new URL("index.html", self.location.href).href;
  const pagina = await fetch(base, { cache: "reload" });
  if (!pagina.ok) throw new Error("No se pudo descargar index.html");
  const html = await pagina.clone().text();
  await cache.put(base, pagina);

  const pendientes = recursosDe(html, base);
  EXTRAS.forEach(r => pendientes.add(new URL(r, self.location.href).href));
  pendientes.delete(base);
  // Lo que pide index.html (y EXTRAS) es obligatorio; lo que aparece dentro de
  // un CSS o un JS (fuentes, imágenes, datos) no: si falta uno, la versión
  // nueva igual se instala (antes, una imagen de Leaflet que no está en el
  // repo frenaba todas las actualizaciones).
  const obligatorios = new Set(pendientes);
  const hechos = new Set([base]);
  // Los CSS pueden traer fuentes y los JS, datos: se revisan también.
  while (pendientes.size) {
    const lote = Array.from(pendientes);
    pendientes.clear();
    await Promise.all(lote.map(async url => {
      if (hechos.has(url)) return;
      hechos.add(url);
      let res = null;
      try { res = await fetch(url, { cache: "reload" }); } catch (err) { if (obligatorios.has(url)) throw err; return; }
      if (!res.ok) { if (obligatorios.has(url)) throw new Error("No se pudo descargar " + url); return; }
      const ruta = new URL(url).pathname;
      // El CSS de librerías (vendor) no se revisa: trae imágenes que no se usan.
      if (/\.css$/.test(ruta) && !/\/vendor\//.test(ruta)) recursosDe(await res.clone().text(), url).forEach(u => pendientes.add(u));
      else if (/\.js$/.test(ruta) && !/\/vendor\//.test(ruta)) datosDeJs(await res.clone().text()).forEach(u => pendientes.add(u));
      await cache.put(url, res);
    }));
  }
}

self.addEventListener("install", e => {
  // No se activa sola: espera a que la persona toque "Actualizar" (o a que
  // cierre la app). La primera instalación se activa enseguida igual,
  // porque no hay otra versión en uso.
  e.waitUntil(precargar());
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys()
      .then(nombres => Promise.all(nombres
        .filter(n => n.startsWith(PREFIJO) && n !== CACHE)
        .map(n => caches.delete(n))))
      .then(() => self.clients.claim())
  );
});

// La página pide activar la versión nueva ("Actualizar") o guardar archivos
// que cargó después (por si alguno no estaba en la lista).
async function guardarLista(urls) {
  const cache = await caches.open(CACHE);
  await Promise.all((urls || []).filter(propio).map(async url => {
    if (DATOS_VIVOS.test(url) || /\/sw\.js/.test(url)) return;
    if ([ES_DEMO, ES_VIDEO, ES_BIBLIA].some(r => r.test(url))) return; // tienen su copia aparte
    if (await cache.match(url)) return;
    try {
      const res = await fetch(url, { credentials: "same-origin" });
      if (res.ok) await cache.put(url, res);
    } catch (err) { /* sin conexión: se intentará la próxima vez */ }
  }));
}

self.addEventListener("message", e => {
  const d = e.data || {};
  if (d.tipo === "activar") self.skipWaiting();
  else if (d.tipo === "guardar") e.waitUntil(guardarLista(d.urls));
  else if (d.tipo === "version" && e.source) e.source.postMessage({ tipo: "version", version: VERSION });
  else if (d.tipo === "demos") e.waitUntil(precargarDemos(d.urls));
  else if (d.tipo === "videos") e.waitUntil(precargarVideos(d.urls));
});

async function desdeCache(req) {
  const cache = await caches.open(CACHE);
  const copia = await cache.match(req, { ignoreVary: true });
  if (copia) return copia;
  const res = await fetch(req);
  if (res.ok && res.type === "basic") cache.put(req, res.clone());
  return res;
}

// Navegar a la app: siempre la versión guardada (abre al instante y sin red).
async function pagina(req) {
  const cache = await caches.open(CACHE);
  const indice = new URL("index.html", self.location.href).href;
  const ruta = new URL(req.url).pathname;
  const esIndice = ruta.endsWith("/") || ruta.endsWith("/index.html");
  if (esIndice) {
    const copia = await cache.match(indice);
    if (copia) return copia;
  }
  try {
    return await fetch(req);
  } catch (err) {
    return (await cache.match(req, { ignoreSearch: true })) || (await cache.match(indice)) || Response.error();
  }
}

// Tipo de cambio y precios: primero la red; sin conexión, la última copia
// (una sola, sin importar el ?t= que agrega la página).
async function redPrimero(req) {
  const cache = await caches.open(DATOS);
  const clave = new URL(req.url).origin + new URL(req.url).pathname;
  try {
    const res = await fetch(req);
    if (res.ok) await cache.put(clave, res.clone());
    return res;
  } catch (err) {
    return (await cache.match(clave)) || Response.error();
  }
}

// Demos: primero la copia (de tus rutinas o de las vistas); si no, la red, y
// se guarda. Al pasar el límite se borran las más viejas.
async function demo(req) {
  const clave = req.url;
  const fija = await (await caches.open(DEMOS_RUTINAS)).match(clave);
  if (fija) return fija;
  const cache = await caches.open(DEMOS);
  const copia = await cache.match(clave);
  if (copia) return copia;
  const res = await fetch(req);
  if (res.ok) { await cache.put(clave, res.clone()); await recortar(cache, DEMOS_MAX); }
  return res;
}
// Biblia: primero la copia guardada; si no, la red, y se guarda (sin límite:
// son 66 archivos y los pide la persona).
async function biblia(req) {
  const cache = await caches.open(BIBLIA);
  const copia = await cache.match(req.url);
  if (copia) return copia;
  const res = await fetch(req);
  if (res.ok) await cache.put(req.url, res.clone());
  return res;
}
// Videos de Movilidad: primero la copia; si no, la red (el video entero,
// aunque se pida un pedazo), y se guarda.
async function video(req) {
  const cache = await caches.open(VIDEOS);
  let res = await cache.match(req.url);
  if (!res) {
    res = await fetch(req.url);
    if (!res.ok) return res;
    await cache.put(req.url, res.clone()).catch(() => {}); // teléfono lleno: se ve igual
  }
  return pedazo(req.headers.get("range"), res);
}
// Un pedazo de un archivo completo ("bytes=0-1", "bytes=500-", "bytes=-200").
async function pedazo(rango, res) {
  const r = /^bytes=(\d*)-(\d*)$/.exec(rango || "");
  if (!r || (!r[1] && !r[2])) return res;
  const todo = await res.arrayBuffer(), total = todo.byteLength;
  const ini = r[1] ? Number(r[1]) : Math.max(0, total - Number(r[2]));
  const fin = r[1] && r[2] ? Math.min(Number(r[2]), total - 1) : total - 1;
  if (ini >= total || ini > fin) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${total}` } });
  return new Response(todo.slice(ini, fin + 1), { status: 206, statusText: "Partial Content", headers: {
    "Content-Type": res.headers.get("Content-Type") || "video/mp4", "Accept-Ranges": "bytes",
    "Content-Range": `bytes ${ini}-${fin}/${total}`, "Content-Length": String(fin - ini + 1)
  } });
}
// La página manda la lista completa: se bajan los que faltan y se borran los
// de una versión anterior.
async function precargarVideos(urls) {
  const quiero = (urls || []).map(u => new URL(u, self.location.href).href).filter(u => propio(u) && ES_VIDEO.test(new URL(u).pathname));
  if (!quiero.length) return;
  const cache = await caches.open(VIDEOS);
  for (const k of await cache.keys()) if (!quiero.includes(k.url)) await cache.delete(k);
  for (const url of quiero) {
    if (await cache.match(url)) continue;
    try {
      const res = await fetch(url);
      if (res.ok) await cache.put(url, res);
    } catch (err) { return; } // sin conexión: se completa la próxima vez
  }
}
async function recortar(cache, max) {
  const claves = await cache.keys();
  for (let i = 0; i < claves.length - max; i++) await cache.delete(claves[i]);
}
// La página manda las demos de los ejercicios de tus rutinas: se guardan
// (las que ya estaban se reusan) y se borran las que ya no están en ninguna.
async function precargarDemos(urls) {
  const quiero = new Set((urls || []).map(u => new URL(u, self.location.href).href)
    .filter(u => propio(u) && ES_DEMO.test(new URL(u).pathname)).slice(0, DEMOS_RUTINAS_MAX));
  const cache = await caches.open(DEMOS_RUTINAS);
  for (const k of await cache.keys()) if (!quiero.has(k.url)) await cache.delete(k);
  const vistas = await caches.open(DEMOS);
  for (const url of quiero) {
    if (await cache.match(url)) continue;
    const ya = await vistas.match(url);
    if (ya) { await cache.put(url, ya); continue; }
    try {
      const res = await fetch(url);
      if (res.ok) await cache.put(url, res);
    } catch (err) { return; } // sin conexión: se completa la próxima vez
  }
}

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET" || !propio(req.url)) return; // Firebase (red) pasa directo
  if (req.mode === "navigate") { e.respondWith(pagina(req)); return; }
  if (DATOS_VIVOS.test(new URL(req.url).pathname)) { e.respondWith(redPrimero(req)); return; }
  if (ES_DEMO.test(new URL(req.url).pathname)) { e.respondWith(demo(req)); return; }
  if (ES_VIDEO.test(new URL(req.url).pathname)) { e.respondWith(video(req)); return; }
  if (ES_BIBLIA.test(new URL(req.url).pathname)) { e.respondWith(biblia(req)); return; }
  e.respondWith(desdeCache(req));
});
