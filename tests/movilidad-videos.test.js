// Videos de Movilidad (js/movilidad-videos.js, D-193): cada movimiento de las
// rutinas tiene el suyo, los archivos sirven en el iPhone (H.264, sin sonido,
// empiezan a verse antes de terminar de bajar) y el service worker los guarda
// aparte y los entrega por partes.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const V = require("../js/movilidad-videos.js");
const M = require("../js/movilidad-motor.js");
const RUTINAS = require("../js/movilidad-rutinas.js");
const { archivosDeLaApp } = require("../scripts/version-sw.js");

const RAIZ = path.join(__dirname, "..");
const CARPETA = path.join(RAIZ, "img/movilidad");
const IDS = Object.keys(V.FUENTES);
const SW = fs.readFileSync(path.join(RAIZ, "sw.js"), "utf8");

// Las cajas de un MP4: [{ tipo, ini, fin }].
function cajas(b, ini, fin) {
  const out = [];
  for (let p = ini; p + 8 <= fin;) {
    let n = b.readUInt32BE(p), cab = 8;
    if (n === 1) { n = Number(b.readBigUInt64BE(p + 8)); cab = 16; }
    if (n === 0) n = fin - p;
    out.push({ tipo: b.toString("latin1", p + 4, p + 8), ini: p + cab, fin: p + n });
    p += n;
  }
  return out;
}
const dentro = (b, c, ...ruta) => ruta.reduce((x, t) => x && cajas(b, x.ini, x.fin).find(y => y.tipo === t), c);
function leerMp4(id) {
  const b = fs.readFileSync(path.join(CARPETA, `${id}.mp4`)), arriba = cajas(b, 0, b.length);
  const moov = arriba.find(c => c.tipo === "moov"), pistas = cajas(b, moov.ini, moov.fin).filter(c => c.tipo === "trak");
  const mvhd = dentro(b, moov, "mvhd"), tkhd = dentro(b, pistas[0], "tkhd"), hdlr = dentro(b, pistas[0], "mdia", "hdlr");
  const stsd = dentro(b, pistas[0], "mdia", "minf", "stbl", "stsd");
  const avcC = b.indexOf("avcC", stsd.ini, "latin1") + 4;
  return {
    kb: b.length / 1024, orden: arriba.map(c => c.tipo), pistas: pistas.length, tipo: b.toString("latin1", hdlr.ini + 8, hdlr.ini + 12),
    codec: b.toString("latin1", stsd.ini + 12, stsd.ini + 16), perfil: b[avcC + 1], nivel: b[avcC + 3],
    seg: b.readUInt32BE(mvhd.ini + 16) / b.readUInt32BE(mvhd.ini + 12), ancho: b.readUInt32BE(tkhd.fin - 8) / 65536, alto: b.readUInt32BE(tkhd.fin - 4) / 65536
  };
}

test("cada movimiento de las dos rutinas tiene su video, y no se repite ninguno", () => {
  const de = RUTINAS.flatMap(r => M.pasos(r)).map(p => [p.nombre, p.video]);
  assert.deepEqual(de, [
    ["Gato-vaca", "gato-vaca"], ["Postura del niño", "postura-del-nino"], ["Perro boca abajo pedaleando", "perro-pedaleando"],
    ["World's greatest stretch", "zancada-con-giro"], ["Sentadilla profunda", "sentadilla-profunda"], ["Círculos de hombros y cuello", "hombros-y-cuello"],
    ["Gemelos en la pared", "gemelos-en-la-pared"], ["Cuádriceps de pie", "cuadriceps-de-pie"], ["Isquiotibiales", "isquiotibiales"],
    ["Flexor de cadera en zancada", "flexor-de-cadera"], ["Glúteo en figura 4", "gluteo-en-figura-4"]
  ]);
  assert.deepEqual(V.deRutinas(RUTINAS), IDS, "todos los de la carpeta se usan");
  assert.equal(V.deRutinas(RUTINAS[1]).length, 5, "también de una sola");
  assert.deepEqual(V.deRutinas([{ partes: [{ ejercicios: [{ video: "gato-vaca" }, { video: "gato-vaca" }, { video: "no-existe" }, {}] }] }]), ["gato-vaca"], "sin repetir ni inventar");
  assert.deepEqual(V.deRutinas(null), []);
  assert.deepEqual([V.tiene("gato-vaca"), V.tiene("otro"), V.tiene(""), V.tiene(undefined), V.tiene("toString")], [true, false, false, false, false]);
});

test("un video mal escrito en una rutina se avisa; sin video no pasa nada", () => {
  const con = video => [{ id: "a", nombre: "A", zona: "cuerpo", cuando: "Hoy.", partes: [{ ejercicios: [{ nombre: "X", instruccion: "Y.", segundos: 30, porLado: false, video }] }] }];
  assert.deepEqual(M.problemas(con(undefined)), []);
  assert.deepEqual(M.problemas(con("gato-vaca")), []);
  assert.ok(M.problemas(con("img/Gato.mp4")).some(x => /el video se escribe con su id/.test(x)));
  assert.equal(M.pasos(con(undefined)[0])[0].video, "");
});

test("los archivos: H.264 sin sonido, 16:10, cortos y livianos, y empiezan a verse enseguida", () => {
  let total = 0;
  IDS.forEach(id => {
    const v = leerMp4(id);
    total += v.kb;
    assert.deepEqual([v.pistas, v.tipo, v.codec, v.perfil], [1, "vide", "avc1", 100], `${id}: una sola pista, de video`);
    assert.ok(v.nivel <= 31, `${id}: nivel ${v.nivel}`);
    assert.ok(v.orden.indexOf("moov") < v.orden.indexOf("mdat"), `${id}: se puede ver mientras baja`);
    assert.ok(v.ancho >= 640 && Math.abs(v.ancho / v.alto - 1.6) < 0.001, `${id}: ${v.ancho}×${v.alto}`);
    assert.ok(v.seg >= 4 && v.seg <= 11, `${id}: ${v.seg} s`);
    assert.ok(v.kb <= 420, `${id}: ${Math.round(v.kb)} KB`);
    const foto = fs.readFileSync(path.join(CARPETA, `${id}.webp`));
    assert.equal(foto.toString("latin1", 0, 4) + foto.toString("latin1", 8, 12), "RIFFWEBP", id);
    assert.ok(foto.length <= 40 * 1024, `${id}: foto de ${Math.round(foto.length / 1024)} KB`);
  });
  assert.ok(total <= 3.5 * 1024, `todos juntos: ${Math.round(total)} KB`);
  assert.deepEqual(fs.readdirSync(CARPETA).sort(), ["LEEME.txt", ...IDS.flatMap(id => [`${id}.mp4`, `${id}.webp`])].sort(), "nada de más en la carpeta");
});

test("créditos: de dónde sale cada uno, y que no implica respaldo", () => {
  const leeme = fs.readFileSync(path.join(CARPETA, "LEEME.txt"), "utf8"), receta = fs.readFileSync(path.join(RAIZ, "scripts/build-mov-videos.mjs"), "utf8");
  IDS.forEach(id => {
    const f = V.FUENTES[id];
    assert.ok(Number.isInteger(f.dvids) && f.titulo && f.autor, id);
    assert.equal(V.enlace(id), `https://www.dvidshub.net/video/${f.dvids}`);
    assert.match(leeme, new RegExp(`${id} +${f.titulo.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\. ${f.autor.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\n +${V.enlace(id).replace(/[.?]/g, "\\$&")}\\n`), id);
    assert.match(receta, new RegExp(`id: "${id}", dvids: ${f.dvids},`), `${id}: el mismo original en el recortador`);
  });
  // Estos llevan una parte "sin licencia para distribuir": no se usan.
  [774070, 774075, 774062, 768664].forEach(n => assert.ok(!IDS.some(id => V.FUENTES[id].dvids === n), String(n)));
  assert.match(V.CREDITO, /dominio público/);
  assert.match(V.CREDITO, /no implica el respaldo/);
  assert.match(leeme, /does not\s+imply or constitute DoW endorsement/);
});

test("se guardan aparte: no van en la descarga de la app", () => {
  const { video, foto } = V.rutas("gato-vaca");
  assert.deepEqual([video, foto], [`img/movilidad/gato-vaca.mp4?v=${V.VERSION}`, `img/movilidad/gato-vaca.webp?v=${V.VERSION}`]);
  assert.ok(!archivosDeLaApp().some(f => /img[\\/]movilidad/.test(f)));
  const es = new RegExp(SW.match(/const ES_VIDEO = \/(.+)\/;/)[1]);
  assert.ok(es.test("/Manolo-sitio-web/img/movilidad/gato-vaca.mp4") && !es.test("/Manolo-sitio-web/img/ejercicios/x/0.webp"));
});

// El service worker, con una red y una caché de mentira.
function conSw(archivos, lleno) {
  const pedidos = [], guardadas = new Map(), oye = {};
  const abrirCache = nombre => {
    if (!guardadas.has(nombre)) guardadas.set(nombre, new Map());
    const m = guardadas.get(nombre), url = r => (typeof r === "string" ? r : r.url);
    return { match: async r => { const c = m.get(url(r)); return c && c.clone(); }, put: async (r, res) => { if (lleno) throw new Error("QuotaExceededError"); m.set(url(r), res); }, delete: async r => m.delete(url(r)), keys: async () => [...m.keys()].map(u => ({ url: u })) };
  };
  const ctx = vm.createContext({
    URL, Response, Set, Map, Promise, console,
    fetch: async r => { const u = typeof r === "string" ? r : r.url; pedidos.push(u); const c = archivos[new URL(u).pathname]; if (!c) throw new Error("sin red"); return new Response(c, { status: 200, headers: { "Content-Type": "video/mp4" } }); },
    caches: { open: async n => abrirCache(n), keys: async () => [...guardadas.keys()], delete: async n => guardadas.delete(n) },
    self: { location: new URL("https://x.test/app/sw.js"), addEventListener: (t, f) => { oye[t] = f; }, skipWaiting() {}, clients: { claim() {} } }
  });
  vm.runInContext(SW, ctx);
  const pedir = (ruta, rango) => new Promise((res, rej) => {
    let toco = false;
    oye.fetch({ request: { url: `https://x.test/app/${ruta}`, method: "GET", mode: "no-cors", headers: new Headers(rango ? { Range: rango } : {}) }, respondWith: p => { toco = true; Promise.resolve(p).then(res, rej); } });
    if (!toco) rej(new Error("el service worker no lo atendió"));
  });
  const mandar = datos => { let p = null; oye.message({ data: datos, waitUntil: x => { p = x; } }); return p; };
  return { pedir, mandar, pedidos, urls: n => [...(guardadas.get(n) || new Map()).keys()] };
}
const BYTES = Uint8Array.from({ length: 1000 }, (_, i) => i % 256);

test("service worker: guarda el video entero y le da al iPhone el pedazo que pide", async () => {
  const sw = conSw({ "/app/img/movilidad/gato-vaca.mp4": BYTES });
  const ruta = "img/movilidad/gato-vaca.mp4?v=1", leer = async r => Array.from(new Uint8Array(await r.arrayBuffer()));
  let r = await sw.pedir(ruta, "bytes=0-1");
  assert.deepEqual([r.status, r.headers.get("Content-Range"), r.headers.get("Content-Length"), r.headers.get("Content-Type")], [206, "bytes 0-1/1000", "2", "video/mp4"]);
  assert.deepEqual(await leer(r), [0, 1]);
  assert.deepEqual(sw.urls("manolo-videos"), [`https://x.test/app/${ruta}`], "queda guardado entero");
  r = await sw.pedir(ruta, "bytes=990-");
  assert.deepEqual([r.status, r.headers.get("Content-Range"), (await leer(r)).length], [206, "bytes 990-999/1000", 10]);
  r = await sw.pedir(ruta, "bytes=-5");
  assert.deepEqual([r.headers.get("Content-Range"), await leer(r)], ["bytes 995-999/1000", [227, 228, 229, 230, 231]]);
  r = await sw.pedir(ruta, "bytes=0-5000");
  assert.deepEqual([r.headers.get("Content-Range"), (await leer(r)).length], ["bytes 0-999/1000", 1000]);
  r = await sw.pedir(ruta, "bytes=1000-");
  assert.deepEqual([r.status, r.headers.get("Content-Range")], [416, "bytes */1000"]);
  r = await sw.pedir(ruta);
  assert.deepEqual([r.status, (await leer(r)).length], [200, 1000], "sin pedazo, entero");
  assert.equal(sw.pedidos.length, 1, "a la red fue una sola vez");
  const lleno = await conSw({ "/app/img/movilidad/gato-vaca.mp4": BYTES }, true).pedir(ruta, "bytes=0-1");
  assert.deepEqual([lleno.status, await leer(lleno)], [206, [0, 1]], "con el teléfono lleno no se guarda, pero se ve");
});

test("service worker: la lista completa se baja una vez y borra las versiones viejas", async () => {
  const archivos = Object.fromEntries(["a.mp4", "a.webp", "b.mp4"].map(f => [`/app/img/movilidad/${f}`, BYTES]));
  const sw = conSw(archivos), u = f => `https://x.test/app/img/movilidad/${f}`;
  await sw.mandar({ tipo: "videos", urls: [u("a.mp4?v=1"), u("a.webp?v=1"), "https://otro.test/img/movilidad/x.mp4", u("../../index.html")] });
  assert.deepEqual(sw.urls("manolo-videos"), [u("a.mp4?v=1"), u("a.webp?v=1")], "solo los de Movilidad y de esta página");
  await sw.mandar({ tipo: "videos", urls: [u("a.mp4?v=1"), u("a.webp?v=1")] });
  assert.equal(sw.pedidos.length, 2, "lo que ya tiene no lo vuelve a bajar");
  await sw.mandar({ tipo: "videos", urls: [u("a.mp4?v=2"), u("a.webp?v=2")] });
  assert.deepEqual(sw.urls("manolo-videos"), [u("a.mp4?v=2"), u("a.webp?v=2")], "la versión nueva reemplaza a la vieja");
  await sw.mandar({ tipo: "videos", urls: [u("a.mp4?v=2"), u("a.webp?v=2"), u("no-hay.mp4?v=2")] });
  assert.equal(sw.urls("manolo-videos").length, 2, "si se corta, sigue la próxima vez");
  await sw.mandar({ tipo: "videos", urls: [] });
  assert.equal(sw.urls("manolo-videos").length, 2, "una lista vacía no borra nada");
});

test("service worker: lo que tiene su copia aparte no se guarda además con la app", async () => {
  const rutas = ["js/x.js", "img/movilidad/gato-vaca.mp4", "img/ejercicios/a/0.webp", "data/biblia/genesis.json"];
  const sw = conSw(Object.fromEntries(rutas.map(f => [`/app/${f}`, BYTES])));
  await sw.mandar({ tipo: "guardar", urls: rutas.map(f => `https://x.test/app/${f}`) });
  assert.deepEqual(sw.urls(`manolo-app-${SW.match(/const VERSION = "(.+)";/)[1]}`), ["https://x.test/app/js/x.js"]);
});
