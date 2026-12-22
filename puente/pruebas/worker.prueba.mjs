// Pruebas del Worker entero (puente/src/index.js, D-147 / D-148), sin red y
// sin gastar: el fetch de afuera es de mentira (Google, Pinterest y la API de
// la IA), así se revisa lo que el puente le pide a cada uno y lo que contesta.
// Necesita las dependencias del puente: cd puente && npm install && npm run prueba
import test from "node:test";
import assert from "node:assert/strict";
import worker from "../src/index.js";
import * as L from "../src/logica.js";

const subtle = globalThis.crypto.subtle;
const b64url = buf => Buffer.from(buf).toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const par = await subtle.generateKey({ name: "RSASSA-PKCS1-v1_5", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" }, true, ["sign", "verify"]);
const pub = await subtle.exportKey("jwk", par.publicKey);
const JWKS = { keys: [{ kid: "k1", alg: "RS256", use: "sig", kty: pub.kty, n: pub.n, e: pub.e }] };
async function token(sub) {
  const ahora = Math.floor(Date.now() / 1000);
  const h = b64url(JSON.stringify({ alg: "RS256", kid: "k1", typ: "JWT" }));
  const p = b64url(JSON.stringify({ aud: "manolo-4c57b", iss: "https://securetoken.google.com/manolo-4c57b", sub, iat: ahora - 60, auth_time: ahora - 600, exp: ahora + 3000 }));
  const firma = await subtle.sign("RSASSA-PKCS1-v1_5", par.privateKey, new TextEncoder().encode(`${h}.${p}`));
  return `${h}.${p}.${b64url(firma)}`;
}

// KV de mentira.
function kv() {
  const m = new Map();
  return { m, get: async (k, tipo) => (m.has(k) ? (tipo === "json" ? JSON.parse(m.get(k)) : m.get(k)) : null), put: async (k, v) => { m.set(k, String(v)); } };
}
const ORIGEN = "https://wzkjcmyms6-lgtm.github.io";
const entorno = extra => Object.assign({ FIREBASE_PROJECT: "manolo-4c57b", ORIGENES: ORIGEN, USUARIOS: "dueno123", ANTHROPIC_API_KEY: "sk-ant-de-prueba", MODELO: "modelo-de-prueba", GASTO: kv() }, extra || {});

// Lo de afuera: Google (llaves), Pinterest e IA.
const RSS = `<?xml version="1.0"?><rss version="2.0"><channel><title>Manolo</title>
<item><title>Abrigo camel</title><link>https://www.pinterest.com/pin/111/</link><description>&lt;img src=&quot;https://i.pinimg.com/236x/aa/bb/cc/abc.jpg&quot;&gt;</description><pubDate>Sun, 22 Nov 2026 18:21:01 GMT</pubDate></item>
<item><title>Jean recto</title><link>https://www.pinterest.com/pin/222/</link><description>&lt;img src=&quot;https://i.pinimg.com/236x/dd/ee/ff/def.jpg&quot;&gt;</description></item>
</channel></rss>`;
let tiendas = null;   // las páginas y fotos de las tiendas (D-184): (dirección) → Response o nada
let pedidos = [], respuestaIA = null, rssFalla = 0, rssModo = "";   // rssModo: "403", "html" o "404" (siempre)
const IMG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4]);
const FRASCO = new Uint8Array(1200).map((x, i) => (i < 4 ? [0xff, 0xd8, 0xff, 0xe0][i] : i % 251));
const FRASCO2 = new Uint8Array(900).map((x, i) => (i < 4 ? [0xff, 0xd8, 0xff, 0xe0][i] : (i * 7) % 253));   // la de Parfumo
globalThis.fetch = async (url, init) => {
  const u = String(url instanceof Request ? url.url : url);
  const opciones = init || {};
  pedidos.push({ url: u, init: opciones });
  const r = (cuerpo, status, headers) => new Response(cuerpo, { status: status || 200, headers: headers || {} });
  if (tiendas) { const t = tiendas(u); if (t) return t; }
  if (u.startsWith("https://www.googleapis.com/")) return r(JSON.stringify(JWKS), 200, { "cache-control": "public, max-age=3600" });
  // Como Pinterest de verdad desde Cloudflare (probado el 2026-11-26): sin
  // User-Agent de navegador, "Forbidden" (403).
  const ua = new Headers(opciones.headers || {}).get("User-Agent") || "";
  if (/^https:\/\/(www\.|api\.)?pinterest\.com\/|^https:\/\/pin\.it\//.test(u) && !/Mozilla\/5\.0/.test(ua)) return r("<!DOCTYPE HTML><title>Pinterest - Forbidden</title>", 403, { "Content-Type": "text/html" });
  if (u === "https://pin.it/2Ab3Cd4Ef") return r(null, 308, { Location: "https://api.pinterest.com/url_shortener/2Ab3Cd4Ef/redirect/" });
  if (u === "https://api.pinterest.com/url_shortener/2Ab3Cd4Ef/redirect/") return r(null, 302, { Location: "https://www.pinterest.com/juanito_99/manolo/?invite_code=z" });
  if (u === "https://pin.it/PinCorto1") return r(null, 308, { Location: "https://www.pinterest.com/pin/333/sent/?x=1" });
  if (u === "https://www.pinterest.com/juanito_99/manolo.rss") {
    if (rssModo === "403") return r("Forbidden", 403);
    if (rssModo === "html") return r("<!doctype html><html><body>¿Eres un robot?</body></html>", 200, { "Content-Type": "text/html" });
    if (rssModo === "404") return r("Board not found", 404);
    if (rssFalla > 0) { rssFalla--; return r("no", 404); }
    return r(RSS, 200, { "Content-Type": "text/xml" });
  }
  if (u === "https://pin.it/Roto1234") return r(null, 404);
  if (u.startsWith("https://www.pinterest.com/oembed.json?url=")) {
    return decodeURIComponent(u.split("url=")[1]) === "https://www.pinterest.com/pin/333/"
      ? r(JSON.stringify({ title: "Look de oficina", thumbnail_url: "https://i.pinimg.com/236x/12/34/56/x.jpg" }), 200, { "Content-Type": "application/json" })
      : r("{}", 404);
  }
  if (u === "https://i.pinimg.com/736x/12/34/56/x.jpg") return r("no", 403);
  if (u === "https://i.pinimg.com/474x/12/34/56/x.jpg") return r(IMG, 200, { "Content-Type": "image/jpeg", "Content-Length": String(IMG.length) });
  if (u.startsWith("https://i.pinimg.com/")) return r("no", 404);
  // La foto del frasco en Fragrantica (D-170): la de "perfume-thumbs" no está; la otra sí.
  if (u === "https://fimgs.net/mdimg/perfume-thumbs/375x500.25967.jpg") return r("no", 404);
  if (u === "https://fimgs.net/mdimg/perfume/375x500.25967.jpg") return r(FRASCO, 200, { "Content-Type": "image/jpeg", "Content-Length": String(FRASCO.length) });
  // Las páginas de un perfume (D-171): Fragrantica no deja (403); Parfumo, sí, con su og:image.
  if (/^https:\/\/www\.fragrantica\.com\//.test(u)) return r("<html>Just a moment...</html>", 403, { "Content-Type": "text/html" });
  if (u === "https://www.parfumo.com/Perfumes/Chanel/bleu-de-chanel-eau-de-parfum") return r('<html><head><meta property="og:title" content="Bleu"><meta content="https://pimages.parfumo.de/720/bleu.jpg" property="og:image"></head></html>', 200, { "Content-Type": "text/html; charset=utf-8" });
  if (u === "https://pimages.parfumo.de/720/bleu.jpg") return r(FRASCO2, 200, { "Content-Type": "image/jpeg" });
  if (/\/v1\/messages$/.test(u)) {
    // Varias respuestas seguidas (una lista): una por pedido (pause_turn).
    const c = (Array.isArray(respuestaIA) ? respuestaIA.shift() : respuestaIA) || {};
    if (c.demora) await new Promise(res => setTimeout(res, c.demora));   // la IA "pensando" (para los latidos)
    // Un error de la API (400: lo que el modelo no acepta, o sin crédito).
    if (c.status) return r(JSON.stringify({ type: "error", error: { type: "invalid_request_error", message: c.mensaje || "no" } }), c.status, { "Content-Type": "application/json", "request-id": "req_e" });
    return r(JSON.stringify({
      id: "msg_1", type: "message", role: "assistant", model: "modelo-de-prueba",
      content: c.content || [{ type: "text", text: JSON.stringify(c.datos || {}) }],
      stop_reason: c.stop_reason || "end_turn", stop_sequence: null,
      usage: c.usage || { input_tokens: 2000, output_tokens: 500, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 }
    }), 200, { "Content-Type": "application/json", "request-id": "req_1" });
  }
  return r("fuera de la prueba: " + u, 599);
};
const deIA = () => pedidos.filter(p => /\/v1\/messages$/.test(p.url));
// Lo que contesta la IA al revisar la foto (D-171): ¿es el frasco?
const FOTO_SI = { datos: { es: true, motivo: "Se lee Bleu de Chanel en el frasco." }, usage: { input_tokens: 600, output_tokens: 30 } };
const FOTO_NO = { datos: { es: false, motivo: "Es otro perfume." }, usage: { input_tokens: 600, output_tokens: 30 } };
const revisiones = () => deIA().map(cuerpoIA).filter(c => c.output_config && c.output_config.format);
const cuerpoIA = p => JSON.parse(p.init.body);
const encabezado = (p, n) => {
  const h = p.init.headers;
  if (!h) return null;
  if (typeof h.get === "function") return h.get(n);
  const k = Object.keys(h).find(x => x.toLowerCase() === n);
  return k ? h[k] : null;
};

async function pedir(env, ruta, cuerpo, sub) {
  const t = await token(sub || "dueno123");
  const req = new Request(`https://manolo-puente.prueba.workers.dev${ruta}`, {
    method: cuerpo === undefined ? "GET" : "POST",
    headers: Object.assign({ Origin: ORIGEN, Authorization: `Bearer ${t}` }, cuerpo === undefined ? {} : { "Content-Type": "application/json" }),
    body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo)
  });
  const res = await worker.fetch(req, env);
  const tipo = res.headers.get("Content-Type") || "";
  return { status: res.status, headers: res.headers, json: tipo.includes("json") ? await res.json() : null, bytes: tipo.startsWith("image/") ? new Uint8Array(await res.arrayBuffer()) : null };
}
const FOTO = { tipo: "image/jpeg", imagen: "A".repeat(4000) };

test("quién soy: el dueño, la versión y el gasto; los demás no pasan", async () => {
  pedidos = [];
  const env = entorno();
  const r = await pedir(env, "/quien");
  assert.equal(r.status, 200);
  assert.equal(r.json.permitido, true);
  assert.equal(r.json.version, 15, "14: los nombres de tus prendas (D-181) y las personas que te inspiran (D-182)");
  assert.equal(r.json.fotos, null, "sin los modelos de imágenes, no hay cupo que contar");
  assert.equal(r.json.lista, true);
  assert.equal(r.json.gasto.usd, 0);
  assert.equal(r.headers.get("Access-Control-Allow-Origin"), ORIGEN);
  const otro = await pedir(env, "/pinterest/pin", { link: "https://www.pinterest.com/pin/333/" }, "intruso");
  assert.equal(otro.status, 403);
  const sinToken = await worker.fetch(new Request("https://x.dev/quien", { headers: { Origin: ORIGEN } }), env);
  assert.equal(sinToken.status, 401);
});

test("Pinterest: el tablero con el link corto del iPhone, reintentando si da 404", async () => {
  pedidos = [];
  rssFalla = 1;
  const env = entorno({ ANTHROPIC_API_KEY: "" });   // Pinterest funciona aunque falte la clave de la IA
  const r = await pedir(env, "/pinterest/tablero", { link: "Mira mi tablero https://pin.it/2Ab3Cd4Ef" });
  assert.equal(r.status, 200);
  assert.deepEqual([r.json.usuario, r.json.tablero, r.json.titulo], ["juanito_99", "manolo", "Manolo"]);
  assert.deepEqual(r.json.pines.map(p => [p.id, p.titulo, p.img]), [["111", "Abrigo camel", "https://i.pinimg.com/736x/aa/bb/cc/abc.jpg"], ["222", "Jean recto", "https://i.pinimg.com/736x/dd/ee/ff/def.jpg"]]);
  const saltos = pedidos.filter(p => /pin\.it|url_shortener/.test(p.url));
  assert.ok(saltos.length === 2 && saltos.every(p => p.init.redirect === "manual"), "el link corto se sigue sin bajar páginas");
  assert.equal(pedidos.filter(p => p.url.endsWith("manolo.rss")).length, 2, "reintentó el 404");
  assert.ok(!pedidos.some(p => /Manolo|dueno123/i.test(JSON.stringify(p.init.headers || {}))), "a Pinterest no le llega ni el nombre de la app ni el usuario");
  // Un pin no es un tablero; un link raro tampoco.
  assert.equal((await pedir(env, "/pinterest/tablero", { link: "https://www.pinterest.com/pin/333/" })).json.error, "es-pin");
  assert.equal((await pedir(env, "/pinterest/tablero", { link: "hola" })).json.error, "link");
});

test("Pinterest: un pin pegado (link corto) y su imagen para el teléfono", async () => {
  pedidos = [];
  const env = entorno();
  const r = await pedir(env, "/pinterest/pin", { link: "https://pin.it/PinCorto1" });
  assert.equal(r.status, 200);
  assert.deepEqual(r.json.pin, { id: "333", url: "https://www.pinterest.com/pin/333/", titulo: "Look de oficina", img: "https://i.pinimg.com/736x/12/34/56/x.jpg" });
  const img = await pedir(env, "/pinterest/imagen", { url: r.json.pin.img });
  assert.equal(img.status, 200);
  assert.equal(img.headers.get("Content-Type"), "image/jpeg");
  assert.equal(img.headers.get("Access-Control-Allow-Origin"), ORIGEN, "el teléfono la puede leer");
  assert.deepEqual([...img.bytes], [...IMG], "si la de 736 no está, trae la de 474");
  const mala = await pedir(env, "/pinterest/imagen", { url: "https://example.com/x.jpg" });
  assert.equal(mala.status, 404);
  assert.ok(!pedidos.some(p => p.url.startsWith("https://example.com")), "no trae nada que no sea de Pinterest");
  assert.equal((await pedir(env, "/pinterest/pin", { link: "https://www.pinterest.com/pin/999/" })).json.error, "pin");
});

test("IA: lo que se ve en una inspiración (pedido con esquema, respaldo y esfuerzo bajo)", async () => {
  pedidos = [];
  const env = entorno();
  respuestaIA = { datos: { esRopa: true, resumen: "Casual de invierno", prendas: [{ grupo: "abrigos", tipo: "Abrigo", colores: ["camel"], estampado: "liso", tela: "Lana", detalle: "largo" }, { grupo: "luna" }], estilo: ["casual"], clima: ["frio"], formalidad: 2, ocasion: "fin de semana" } };
  const r = await pedir(env, "/inspiracion", FOTO);
  assert.equal(r.status, 200);
  assert.equal(r.json.inspiracion.prendas.length, 1, "limpio: sin la prenda rara");
  assert.equal(r.json.gasto.veces, 1);
  assert.equal(r.json.gasto.usd, 0.018, "2000 de entrada a 4 y 500 de salida a 20 por millón");
  const [p] = deIA();
  const c = cuerpoIA(p);
  assert.equal(c.model, "modelo-de-prueba");
  assert.equal(c.fallbacks, "default");
  assert.equal(c.output_config.effort, "low");
  assert.equal(c.output_config.format.type, "json_schema");
  assert.ok(/server-side-fallback-2026-07-01/.test(encabezado(p, "anthropic-beta") || ""), "el respaldo del servidor va pedido");
  const clave = encabezado(p, "x-api-key") || String(encabezado(p, "authorization") || "").replace(/^Bearer /, "");
  assert.equal(clave, "sk-ant-de-prueba", "la clave va al pedido (y solo ahí)");
  assert.equal(c.messages[0].content[0].type, "image");
  assert.ok(!/Manolo|dueno123/.test(JSON.stringify(c)), "a la IA no le llega el nombre de la app ni el usuario");
  // Rechazo y respuesta rara.
  respuestaIA = { stop_reason: "refusal", content: [] };
  assert.equal((await pedir(env, "/inspiracion", FOTO)).status, 422);
  respuestaIA = { content: [{ type: "text", text: "no es json" }] };
  assert.equal((await pedir(env, "/inspiracion", FOTO)).json.error, "respuesta");
  assert.equal((await pedir(env, "/inspiracion", { tipo: "image/jpeg", imagen: "x" })).status, 400);
});

test("IA: armar el look con tu ropa (el ropero en caché, referencias cortas) y mi estilo", async () => {
  pedidos = [];
  const env = entorno();
  respuestaIA = { datos: { prendas: [{ pin: 1, ref: "p2", parecido: "parecida", porque: "Tu abrigo beige." }, { pin: 2, ref: "p7", parecido: "igual", porque: "no existe" }], faltan: [{ pin: 2, grupo: "zapatos", tipo: "Botines", colores: ["cafe"], porque: "No tienes." }], consejo: "Súbele las mangas." } };
  const pin = { resumen: "Casual de invierno", prendas: [{ grupo: "abrigos", tipo: "Abrigo", colores: ["camel"] }, { grupo: "zapatos", tipo: "Botines", colores: ["cafe"] }], estilo: ["casual"], clima: ["frio"], formalidad: 2 };
  const ropero = [{ id: "jean_1", grupo: "abajo", tipo: "Jean", colores: ["azul-jean"] }, { id: "abrigo_9", grupo: "abrigos", tipo: "Abrigo", colores: ["beige"], notas: "secreto" }];
  const r = await pedir(env, "/look", { pin, ropero });
  assert.equal(r.status, 200);
  assert.deepEqual(r.json.look.prendas, [{ pin: 1, id: "abrigo_9", parecido: "parecida", porque: "Tu abrigo beige." }]);
  assert.deepEqual(r.json.look.faltan.map(f => f.tipo), ["Botines"]);
  const c = cuerpoIA(deIA()[0]);
  assert.equal(c.output_config.effort, "medium");
  assert.deepEqual(c.messages[0].content[0].cache_control, { type: "ephemeral" }, "el ropero queda en caché");
  assert.match(c.messages[0].content[0].text, /^La ropa que tengo/);
  assert.ok(!/jean_1|abrigo_9|secreto/.test(JSON.stringify(c)), "la IA no ve tus ids ni tus notas");
  assert.equal((await pedir(env, "/look", { pin, ropero: [] })).status, 400);
  // Mi estilo.
  respuestaIA = { datos: { resumen: "Te gustan los neutros.", claves: ["neutros"], colores: ["camel"], prendas: ["Abrigo largo"] } };
  const e = await pedir(env, "/estilo", { pines: [pin, pin, pin] });
  assert.equal(e.status, 200);
  assert.equal(e.json.estilo.resumen, "Te gustan los neutros.");
  assert.equal((await pedir(env, "/estilo", { pines: [pin] })).status, 400);
});

test("IA: outfits del día (el ropero en caché, referencias cortas, esfuerzo medio)", async () => {
  pedidos = [];
  const env = entorno();
  respuestaIA = { datos: { outfits: [{ nombre: "Capas neutras", prendas: ["p3", "p1", "p2"], porque: "Neutros.", capas: "" }, { nombre: "Con inventada", prendas: ["p1", "p9"], porque: "", capas: "" }], nota: "" } };
  const ropero = [{ id: "pol", grupo: "arriba", tipo: "Polera", colores: ["blanco"] }, { id: "jean", grupo: "abajo", tipo: "Jean", colores: ["azul-jean"] }, { id: "cha", grupo: "abrigos", tipo: "Chamarra", colores: ["verde-oliva"], notas: "secreta" }];
  const r = await pedir(env, "/outfits", { ropero, clima: "En La Paz: 9 a 20 °C.", necesidades: { base: "templado", abrigo: "abrigo", capas: true }, ocasion: "Casual" });
  assert.equal(r.status, 200);
  assert.deepEqual(r.json.outfits.map(o => o.prendas), [["cha", "pol", "jean"]], "con tus ids; la que tenía una inventada, fuera");
  const c = cuerpoIA(deIA()[0]);
  assert.equal(c.output_config.effort, "medium");
  assert.deepEqual(c.messages[0].content[0].cache_control, { type: "ephemeral" });
  assert.match(c.messages[0].content[1].text, /Lo que pide: ropa de templado; abrigo para el frío; capas/);
  assert.ok(!/pol"|jean"|secreta/.test(JSON.stringify(c.messages)), "la IA no ve tus ids ni tus notas");
  assert.equal((await pedir(env, "/outfits", { ropero: [] })).status, 400);
});

test("IA: conversar con el estilista (la ropa y el último mensaje de antes en caché, esfuerzo medio)", async () => {
  pedidos = [];
  const env = entorno();
  respuestaIA = { datos: { respuesta: "Va así:", outfits: [{ nombre: "Capas", prendas: ["p3", "p2", "p1"], porque: "Abriga.", capas: "" }], faltan: [], recordar: ["Es friolento"] } };
  const ropero = [{ id: "pol", grupo: "arriba", tipo: "Polera", colores: ["blanco"] }, { id: "jean", grupo: "abajo", tipo: "Jean", colores: ["azul-jean"] }, { id: "cha", grupo: "abrigos", tipo: "Chamarra", colores: ["verde-oliva"], notas: "secreta" }];
  const historial = [{ de: "yo", texto: "Hola" }, { de: "ia", texto: "¿Qué necesitas?", outfits: [] }];
  const r = await pedir(env, "/charla", { mensaje: "Hace frío", ropero, historial, clima: "9 a 20 °C" });
  assert.equal(r.status, 200);
  assert.deepEqual(r.json.outfits[0].prendas, ["cha", "jean", "pol"], "con tus ids");
  assert.deepEqual(r.json.recordar, ["Es friolento"]);
  assert.equal(typeof r.json.gasto.usd, "number");
  const c = cuerpoIA(deIA()[0]);
  assert.equal(c.output_config.effort, "medium");
  const bloques = c.messages[0].content;
  assert.deepEqual(bloques.map(x => !!x.cache_control), [true, false, false, true, false], "la ropa y el último mensaje de antes, en caché");
  assert.match(bloques[1].text, /^El clima: 9 a 20 °C/);
  assert.deepEqual(bloques.slice(2).map(x => x.text), ["Yo: Hola", "Tú: ¿Qué necesitas?", "Ahora te digo: Hace frío"]);
  assert.match(c.system, /^Eres el estilista personal/);
  assert.ok(!/pol"|jean"|cha"|secreta/.test(JSON.stringify(c.messages)), "la IA no ve tus ids ni tus notas");
  assert.equal((await pedir(env, "/charla", { mensaje: " ", ropero })).status, 400);
});

test("IA: «¿Qué opinas?» (esfuerzo medio) y el repaso del ropero (esfuerzo alto)", async () => {
  pedidos = [];
  const env = entorno();
  const ropero = [{ id: "pol", grupo: "arriba", tipo: "Polera", colores: ["blanco"] }, { id: "jean", grupo: "abajo", tipo: "Jean", colores: ["azul-jean"] },
    { id: "zap", grupo: "zapatos", tipo: "Zapatillas", colores: ["blanco"] }, { id: "zn", grupo: "zapatos", tipo: "Zapatos", colores: ["negro"], formalidad: 4 }];
  respuestaIA = { datos: { veredicto: "bien", funciona: "Bien.", cambios: [{ sale: "p3", entra: "p4", porque: "Más formal." }, { sale: "p1", entra: "p2", porque: "Otra parte." }], consejo: "" } };
  let r = await pedir(env, "/opinar", { outfit: ["pol", "jean", "zap"], ropero, ocasion: "Trabajo" });
  assert.equal(r.status, 200);
  assert.deepEqual(r.json.cambios, [{ sale: "zap", entra: "zn", porque: "Más formal." }], "solo cambios posibles, con tus ids");
  let c = cuerpoIA(deIA()[0]);
  assert.equal(c.output_config.effort, "medium");
  assert.match(c.messages[0].content[1].text, /^Mi outfit: p1, p2, p3\.\nPara: Trabajo\./);
  assert.equal((await pedir(env, "/opinar", { outfit: ["pol"], ropero })).status, 400);
  respuestaIA = { datos: { resumen: "Buenas bases.", comentarios: [{ hecho: "h1", texto: "Suma algo abajo." }], sugerencias: [{ grupo: "abajo", tipo: "Chino", color: "beige", porque: "Aclara.", combina: ["p1"] }],
    noComprar: [], dejar: [], colores: { van: ["negro"], sumar: ["beige"], porque: "" }, consejos: [] } };
  r = await pedir(env, "/opinion", { ropero: ropero.map((p, k) => Object.assign({ veces: k }, p)), hechos: [{ id: "h1", texto: "Tienes 1 de abajo." }], ciudad: "La Paz" });
  assert.equal(r.status, 200);
  assert.deepEqual(r.json.sugerencias[0].combina, ["pol"]);
  c = cuerpoIA(deIA()[1]);
  assert.equal(c.output_config.effort, "high");
  assert.match(c.messages[0].content[0].text, /p1 · arriba · Polera · blanco · sin usar/);
  assert.match(c.messages[0].content[1].text, /^Los datos de mi ropero \(de la app\):\nh1\. Tienes 1 de abajo\./);
  assert.equal((await pedir(env, "/opinion", { ropero: ropero.slice(0, 2) })).status, 400);
});

test("el tope: al llegar, la IA no se llama; Pinterest sigue", async () => {
  pedidos = [];
  const env = entorno();
  const mes = new Date(Date.now() - 4 * 3600e3).toISOString().slice(0, 7);
  await env.GASTO.put(`gasto:${mes}`, JSON.stringify({ usd: 8.01, n: 300 }));
  const r = await pedir(env, "/inspiracion", FOTO);
  assert.equal(r.status, 402);
  assert.equal(r.json.error, "tope");
  assert.equal(deIA().length, 0, "no se gastó nada");
  assert.equal((await pedir(env, "/pinterest/pin", { link: "https://www.pinterest.com/pin/333/" })).status, 200);
});

test("los latidos (D-162): con ?latidos=1 contesta enseguida, late mientras la IA piensa y al final el JSON (también los errores)", async () => {
  pedidos = [];
  const env = entorno({ LATIDO_MS: "5" });   // en Cloudflare, cada 10 segundos
  respuestaIA = { demora: 60, datos: { respuesta: "Va así:", outfits: [{ nombre: "Capas", prendas: ["p2", "p1"], porque: "", capas: "" }], faltan: [], recordar: [] } };
  const ropero = [{ id: "pol", grupo: "arriba", tipo: "Polera", colores: ["blanco"] }, { id: "jean", grupo: "abajo", tipo: "Jean", colores: ["azul-jean"] }, { id: "zap", grupo: "zapatos", tipo: "Zapatillas", colores: ["blanco"] }];
  const crudo = async (ruta, cuerpo) => {
    const t = await token("dueno123");
    const res = await worker.fetch(new Request(`https://manolo-puente.prueba.workers.dev${ruta}`, { method: "POST", headers: { Origin: ORIGEN, Authorization: `Bearer ${t}`, "Content-Type": "application/json" }, body: JSON.stringify(cuerpo) }), env);
    return { status: res.status, headers: res.headers, texto: await res.text() };
  };
  let r = await crudo("/charla?latidos=1", { mensaje: "Hace frío", ropero });
  assert.equal(r.status, 200, "contesta enseguida");
  assert.equal(r.headers.get("Access-Control-Allow-Origin"), ORIGEN, "el teléfono lo puede leer");
  assert.match(r.headers.get("Cache-Control"), /no-transform/, "sin comprimir (si no, los latidos esperan)");
  assert.match(r.texto, /^ +\{/, `latió mientras la IA pensaba («${r.texto.slice(0, 12)}…»)`);
  const j = JSON.parse(r.texto);
  assert.deepEqual(j.outfits[0].prendas, ["jean", "pol"], "y al final, lo de siempre");
  assert.equal(typeof j.gasto.usd, "number");
  // Si no se pudo: el error va adentro (con su status), igual de claro.
  respuestaIA = { datos: {} };
  r = await crudo("/opinion?latidos=1", { ropero: ropero.slice(0, 2) });
  assert.equal(r.status, 200);
  assert.deepEqual([JSON.parse(r.texto).status, JSON.parse(r.texto).error], [400, "datos"]);
  const mes = new Date(Date.now() - 4 * 3600e3).toISOString().slice(0, 7);
  await env.GASTO.put(`gasto:${mes}`, JSON.stringify({ usd: 8.01, n: 300 }));
  const antes = deIA().length;
  r = await crudo("/opinar?latidos=1", { outfit: ["pol", "jean"], ropero });
  const e = JSON.parse(r.texto);
  assert.deepEqual([r.status, e.status, e.error], [200, 402, "tope"], "el tope, adentro");
  assert.equal(typeof e.gasto.usd, "number", "con el gasto");
  assert.equal(deIA().length, antes, "y no se llamó a la IA");
  // Sin ?latidos, como antes (para la app de antes).
  assert.equal((await pedir(env, "/opinar", { outfit: ["pol", "jean"], ropero })).status, 402);
});

test("Pinterest (D-164): si el tablero no se puede leer, dice qué pasó", async () => {
  pedidos = [];
  const env = entorno();
  const leer = async link => (await pedir(env, "/pinterest/tablero", { link })).json;
  try {
    rssModo = "404";
    let j = await leer("https://www.pinterest.com/juanito_99/manolo/");
    assert.equal(j.error, "tablero");
    assert.match(j.mensaje, /no existe o es secreto/);
    assert.deepEqual(j.detalle, { paso: "rss", status: 404 });
    rssModo = "403";
    j = await leer("https://www.pinterest.com/juanito_99/manolo/");
    assert.equal(j.error, "pinterest-bloqueo");
    assert.match(j.mensaje, /no dejó leer tu tablero desde el puente \(respondió 403\)/);
    assert.match(j.mensaje, /pídele ideas a tu estilista/);
    rssModo = "html";
    j = await leer("https://www.pinterest.com/juanito_99/manolo/");
    assert.equal(j.error, "pinterest-raro");
    rssModo = "";
    j = await leer("https://pin.it/Roto1234");
    assert.equal(j.error, "corto");
    assert.match(j.mensaje, /link corto de Pinterest \(respondió 404\)/);
    assert.equal((await leer("https://www.pinterest.com/juanito_99/manolo/")).titulo, "Manolo", "y si se puede, como siempre");
  } finally { rssModo = ""; }
});

// ---- Perfumes (D-170): los datos de un perfume por su nombre ----
const FICHA = {
  encontrado: true, nombre: "Bleu de Chanel", marca: "Chanel", concentracion: "edp", anio: 2014, perfumista: "Jacques Polge", genero: "masculino",
  familias: ["amaderado", "citrico", "inventada"], notas: { salida: ["Pomelo", "Limón"], corazon: ["Jengibre"], fondo: ["Incienso", "Sándalo"] },
  resena: { valor: 4.31, escala: 5, votos: 21000, fuente: "Fragrantica" }, duracion: "larga", estela: "moderada",
  clima: ["templado", "calor"], momento: ["dia"], ocasiones: ["trabajo", "cita"], situacion: "Ideal para la oficina y salidas de día.",
  descripcion: "Fresco, cítrico y amaderado.", similares: [{ nombre: "Sauvage", marca: "Dior", descripcion: "Más especiado y con más ámbar." }], fuente_url: "https://www.fragrantica.com/perfume/Chanel/Bleu-de-Chanel-Eau-de-Parfum-25967.html", imagen_url: ""
};
const BUSQUEDA = [
  { type: "server_tool_use", id: "srvtoolu_1", name: "web_search", input: { query: "Bleu de Chanel fragrantica" } },
  { type: "web_search_tool_result", tool_use_id: "srvtoolu_1", content: [
    { type: "web_search_result", url: "https://www.fragrantica.com/perfume/Chanel/Bleu-de-Chanel-Eau-de-Parfum-25967.html", title: "Bleu de Chanel Eau de Parfum", encrypted_content: "abc", page_age: null }
  ] }
];
test("perfumes: busca en internet y llama a guardar_ficha (estricta); limpia, trae la foto del frasco y suma el gasto", async () => {
  pedidos = [];
  const env = entorno();
  respuestaIA = [{
    content: BUSQUEDA.concat([{ type: "tool_use", id: "toolu_1", name: "guardar_ficha", input: FICHA }]),
    stop_reason: "tool_use",
    usage: { input_tokens: 20000, output_tokens: 1500, cache_read_input_tokens: 0, cache_creation_input_tokens: 0, server_tool_use: { web_search_requests: 2 } }
  }, FOTO_SI];
  const r = await pedir(env, "/perfume", { nombre: "bleu de chanel", marca: "", concentracion: "edp" });
  assert.equal(r.status, 200);
  const p = r.json.perfume;
  assert.equal(p.nombre, "Bleu de Chanel");
  assert.deepEqual(p.familias, ["amaderado", "citrico"], "solo las familias de la app");
  assert.deepEqual(p.resena, { valor: 4.31, escala: 5, votos: 21000, fuente: "Fragrantica" });
  assert.equal(p.situacion, "Ideal para la oficina y salidas de día.");
  assert.deepEqual(p.similares, [{ nombre: "Sauvage", marca: "Dior", descripcion: "Más especiado y con más ámbar." }], "los parecidos, con su frase (D-172)");
  assert.deepEqual(p.parecidos, ["Sauvage de Dior"]);
  assert.deepEqual(r.json.fuentes.map(f => f.url), [FICHA.fuente_url]);
  assert.equal(r.json.foto.tipo, "image/jpeg");
  assert.equal(r.json.foto.url, "https://fimgs.net/mdimg/perfume/375x500.25967.jpg");
  assert.deepEqual(new Uint8Array(Buffer.from(r.json.foto.datos, "base64")), FRASCO, "la foto llega entera");
  // 20.000 × 4 + 1.500 × 20 por millón, más 2 búsquedas de 1 centavo, más revisar la foto (600 × 4 + 30 × 20).
  assert.equal(r.json.costo, 0.133);
  assert.equal(r.json.gasto.usd, 0.133);
  assert.equal(r.json.gasto.veces, 1, "una sola vez en la cuenta del mes");
  // La IA miró la foto antes de usarla: la imagen, el perfume y el esquema.
  const rev = revisiones();
  assert.equal(rev.length, 1);
  assert.equal(rev[0].messages[0].content[0].type, "image");
  assert.equal(rev[0].messages[0].content[0].source.data, Buffer.from(FRASCO).toString("base64"));
  assert.equal(rev[0].messages[0].content[1].text, "Perfume: Bleu de Chanel, de Chanel (Eau de Parfum).\n¿Esta foto es su frasco?");
  assert.deepEqual(rev[0].output_config, { effort: "low", format: { type: "json_schema", schema: L.ESQUEMA_FOTO } });
  assert.ok(!/Manolo|dueno123/.test(JSON.stringify(rev[0].system) + rev[0].messages[0].content[1].text), "tampoco al revisar la foto");
  const c = cuerpoIA(deIA()[0]);
  assert.deepEqual(c.tools.map(t => t.type || t.name), ["web_search_20260209", "web_fetch_20260209", "guardar_ficha"]);
  assert.ok(c.tools.find(t => t.name === "guardar_ficha").input_schema.required.includes("fragrantica_url"));
  const h = c.tools.find(t => t.name === "guardar_ficha");
  assert.equal(h.strict, true);
  assert.deepEqual(h.input_schema.required.length, Object.keys(h.input_schema.properties).length);
  assert.deepEqual(c.tool_choice, { type: "auto" }, "sin forzar la herramienta (los modelos nuevos no lo aceptan)");
  assert.equal(c.output_config.effort, "low");
  assert.equal(c.fallbacks, "default");
  assert.match(c.messages[0].content, /Perfume: bleu de chanel\nConcentración: edp/);
  assert.ok(!/Manolo|dueno123/.test(JSON.stringify(c)), "a la IA no le llega el nombre de la app ni el usuario");
  const fotos = pedidos.filter(x => /fimgs\.net/.test(x.url));
  assert.ok(fotos.every(x => /Mozilla\/5\.0/.test(new Headers(x.init.headers || {}).get("User-Agent") || "")), "la foto se pide como un navegador");
});

test("perfumes: si el servidor pausa la búsqueda, sigue; si no lo encuentra o no arma la ficha, lo dice", async () => {
  pedidos = [];
  const env = entorno();
  respuestaIA = [
    { content: BUSQUEDA, stop_reason: "pause_turn", usage: { input_tokens: 10000, output_tokens: 200, server_tool_use: { web_search_requests: 1 } } },
    { content: [{ type: "tool_use", id: "toolu_2", name: "guardar_ficha", input: FICHA }], stop_reason: "tool_use", usage: { input_tokens: 12000, output_tokens: 800 } },
    FOTO_SI
  ];
  const r = await pedir(env, "/perfume", { nombre: "Bleu de Chanel" });
  assert.equal(r.status, 200);
  assert.equal(deIA().length, 3, "dos pedidos (el pausado y el que sigue) y revisar la foto");
  const segundo = cuerpoIA(deIA()[1]);
  assert.equal(segundo.messages.length, 2);
  assert.equal(segundo.messages[1].role, "assistant");
  assert.deepEqual(segundo.messages[1].content.map(b => b.type), ["server_tool_use", "web_search_tool_result"], "devuelve lo pausado tal cual");
  // La foto sale de la ficha de Fragrantica que apareció en la búsqueda pausada.
  assert.equal(r.json.foto.url, "https://fimgs.net/mdimg/perfume/375x500.25967.jpg");
  assert.equal(r.json.costo, Math.round(((10000 * 4 + 200 * 20 + 12000 * 4 + 800 * 20 + 600 * 4 + 30 * 20) / 1e6 + 0.01) * 10000) / 10000);
  // No lo encontró.
  pedidos = [];
  respuestaIA = { content: [{ type: "tool_use", id: "toolu_3", name: "guardar_ficha", input: Object.assign({}, FICHA, { encontrado: false }) }], stop_reason: "tool_use" };
  const no = await pedir(env, "/perfume", { nombre: "Perfume que no existe" });
  assert.equal(no.status, 404);
  assert.equal(no.json.error, "no-encontrado");
  assert.match(no.json.mensaje, /No encontré «Perfume que no existe»/);
  assert.ok(no.json.gasto, "igual cuenta lo gastado");
  assert.equal(revisiones().length, 0, "sin perfume, no se busca foto");
  // Contestó con texto en vez de la ficha.
  respuestaIA = { content: [{ type: "text", text: "Es un perfume de Chanel." }], stop_reason: "end_turn" };
  const raro = await pedir(env, "/perfume", { nombre: "Bleu de Chanel" });
  assert.equal(raro.status, 502);
  assert.equal(raro.json.error, "respuesta");
  // Sin nombre: ni se llama a la IA.
  pedidos = [];
  const vacio = await pedir(env, "/perfume", { nombre: " " });
  assert.equal(vacio.status, 400);
  assert.equal(deIA().length, 0);
  // Sin foto posible: la ficha igual llega (foto null).
  respuestaIA = { content: [{ type: "tool_use", id: "toolu_4", name: "guardar_ficha", input: Object.assign({}, FICHA, { fuente_url: "https://www.chanel.com/bleu" }) }], stop_reason: "tool_use" };
  const sinFoto = await pedir(env, "/perfume", { nombre: "Bleu de Chanel" });
  assert.equal(sinFoto.status, 200);
  assert.equal(sinFoto.json.foto, null);
  respuestaIA = null;
});

test("perfumes: si el modelo no conoce las búsquedas de ahora, usa las de antes (una vez); sin crédito, lo dice", async () => {
  pedidos = [];
  const env = entorno();
  respuestaIA = [
    { status: 400, mensaje: "tools.0: 'web_search_20260209' is not supported on this model" },
    { content: BUSQUEDA.concat([{ type: "tool_use", id: "toolu_5", name: "guardar_ficha", input: FICHA }]), stop_reason: "tool_use" },
    FOTO_SI
  ];
  const r = await pedir(env, "/perfume", { nombre: "Bleu de Chanel" });
  assert.equal(r.status, 200);
  assert.equal(r.json.perfume.nombre, "Bleu de Chanel");
  assert.deepEqual(deIA().filter(p => cuerpoIA(p).tools).map(p => cuerpoIA(p).tools.map(t => t.type || t.name)),
    [["web_search_20260209", "web_fetch_20260209", "guardar_ficha"], ["web_search_20250305", "web_fetch_20250910", "guardar_ficha"]], "primero las de ahora; después, las de antes");
  // Si también falla, o es otra cosa (sin crédito), no insiste.
  pedidos = [];
  respuestaIA = [{ status: 400, mensaje: "no" }, { status: 400, mensaje: "tampoco" }];
  const dos = await pedir(env, "/perfume", { nombre: "Bleu de Chanel" });
  assert.equal(dos.status, 500);
  assert.equal(deIA().length, 2, "una sola vez más");
  pedidos = [];
  respuestaIA = [{ status: 400, mensaje: "Your credit balance is too low" }];
  const sin = await pedir(env, "/perfume", { nombre: "Bleu de Chanel" });
  assert.equal(sin.status, 402);
  assert.equal(sin.json.error, "credito");
  assert.equal(deIA().length, 1, "sin crédito no reintenta");
  respuestaIA = null;
});

test("la foto (D-171): solo de las páginas de este perfume, y la IA la mira; si no es, prueba otra; si ninguna, sin foto", async () => {
  // En la búsqueda salen otros perfumes y una nota: no sirven para la foto.
  const OTROS = [
    { type: "server_tool_use", id: "srvtoolu_9", name: "web_search", input: { query: "Bleu de Chanel" } },
    { type: "web_search_tool_result", tool_use_id: "srvtoolu_9", content: [
      { type: "web_search_result", url: "https://www.fragrantica.com/notes/Bergamot-75.html", title: "Bergamota", encrypted_content: "a", page_age: null },
      { type: "web_search_result", url: "https://www.fragrantica.com/perfume/Dior/Sauvage-31861.html", title: "Sauvage", encrypted_content: "b", page_age: null },
      { type: "web_search_result", url: "https://www.fragrantica.com/perfume/Chanel/Bleu-de-Chanel-Eau-de-Parfum-25967.html", title: "Bleu de Chanel EDP", encrypted_content: "c", page_age: null },
      { type: "web_search_result", url: "https://www.parfumo.com/Perfumes/Chanel/bleu-de-chanel-eau-de-parfum", title: "Parfumo", encrypted_content: "d", page_age: null }
    ] }
  ];
  const ficha = (extra, id) => ({ content: OTROS.concat([{ type: "tool_use", id, name: "guardar_ficha", input: Object.assign({}, FICHA, { fuente_url: "https://www.fragrantica.com/perfume/Dior/Sauvage-31861.html" }, extra) }]), stop_reason: "tool_use", usage: { input_tokens: 1000, output_tokens: 100 } });
  // La de Fragrantica de este perfume no pasa (la IA dice que es otro): sigue con la de Parfumo.
  pedidos = [];
  const env = entorno();
  respuestaIA = [ficha({}, "toolu_6"), FOTO_NO, FOTO_SI];
  const r = await pedir(env, "/perfume", { nombre: "Bleu de Chanel" });
  assert.equal(r.status, 200);
  assert.equal(r.json.foto.url, "https://pimages.parfumo.de/720/bleu.jpg", "la de Parfumo (su og:image)");
  assert.deepEqual(new Uint8Array(Buffer.from(r.json.foto.datos, "base64")), FRASCO2);
  assert.ok(!pedidos.some(x => /fimgs\.net\/mdimg\/perfume(-thumbs)?\/375x500\.(75|31861)\.jpg/.test(x.url)), "ni la nota ni el Sauvage");
  assert.equal(revisiones().length, 2);
  assert.deepEqual(r.json.fuentes.map(f => f.url), ["https://www.fragrantica.com/perfume/Chanel/Bleu-de-Chanel-Eau-de-Parfum-25967.html", "https://www.parfumo.com/Perfumes/Chanel/bleu-de-chanel-eau-de-parfum"], "la ficha de otro perfume no es fuente");
  assert.equal(r.json.costo, Math.round(((1000 * 4 + 100 * 20 + 2 * (600 * 4 + 30 * 20)) / 1e6) * 10000) / 10000, "también lo de revisar");
  // Ninguna pasa: sin foto (hasta 3 revisiones; la que dio la IA, de otro perfume, tampoco).
  pedidos = [];
  respuestaIA = [ficha({ imagen_url: "https://tienda.ejemplo/otro.jpg" }, "toolu_7"), FOTO_NO, FOTO_NO, FOTO_NO, FOTO_SI];
  const ninguna = await pedir(env, "/perfume", { nombre: "Bleu de Chanel" });
  assert.equal(ninguna.status, 200);
  assert.equal(ninguna.json.foto, null, "mejor sin foto que la de otro perfume");
  assert.equal(revisiones().length, 2, "las que se pudieron bajar (la de la tienda no existe)");
  // Sin ficha de este perfume en la búsqueda: no usa las de otros.
  pedidos = [];
  respuestaIA = [{ content: [OTROS[0], Object.assign({}, OTROS[1], { content: OTROS[1].content.slice(0, 2) }), { type: "tool_use", id: "toolu_8", name: "guardar_ficha", input: Object.assign({}, FICHA, { fuente_url: "" }) }], stop_reason: "tool_use" }];
  const sinFicha = await pedir(env, "/perfume", { nombre: "Bleu de Chanel" });
  assert.equal(sinFicha.json.foto, null);
  assert.ok(!pedidos.some(x => /fimgs\.net/.test(x.url)), "no pide fotos de otros perfumes");
  assert.equal(revisiones().length, 0);
  // Si revisar la foto falla (400), no insiste y queda sin foto.
  pedidos = [];
  respuestaIA = [ficha({}, "toolu_9"), { status: 400, mensaje: "no" }, FOTO_SI];
  const falla = await pedir(env, "/perfume", { nombre: "Bleu de Chanel" });
  assert.equal(falla.status, 200);
  assert.equal(falla.json.foto, null);
  assert.equal(revisiones().length, 1, "una sola vez");
  respuestaIA = null;
});

test("tu año como un libro (D-174): solo cifras a la IA, esquema estricto, esfuerzo bajo; dice cuánto costó y respeta el tope", async () => {
  pedidos = [];
  const env = entorno();
  respuestaIA = { datos: { titulo: "El año de los 996 km", capitulos: [{ titulo: "El arranque", texto: "240 km corriendo y 36 entrenos." }, { titulo: "La bici", texto: "150 km en bici." }], cierre: "Nos vemos en 2027." },
    usage: { input_tokens: 700, output_tokens: 300 } };
  const cuerpo = { anio: 2026, completo: false, tipo: "Todoterreno", cifras: ["996 km corriendo", "Bs 1.200 gastados"],
    etapas: [{ nombre: "Enero a marzo", cifras: ["240 km corriendo", "36 entrenos"] }, { nombre: "Julio a septiembre", cifras: ["150 km en bici"] }] };
  const r = await pedir(env, "/libro", cuerpo);
  assert.equal(r.status, 200);
  assert.deepEqual(r.json.libro, respuestaIA.datos);
  assert.equal(r.json.costo, L.redondo(L.costo({ input_tokens: 700, output_tokens: 300 })), "lo que costó este libro");
  assert.equal(r.json.gasto.veces, 1);
  const c = cuerpoIA(deIA()[0]);
  assert.equal(c.output_config.effort, "low");
  assert.deepEqual(c.output_config.format, { type: "json_schema", schema: L.ESQUEMA_LIBRO });
  const todo = JSON.stringify(c);
  assert.match(todo, /240 km corriendo, 36 entrenos/);
  assert.ok(!/Bs 1\.200|dueno123|Manolo/.test(todo), "a la IA no le llegan montos, tu usuario ni el nombre de la app");
  // Sin etapas con cifras: no se pregunta.
  assert.equal((await pedir(env, "/libro", { anio: 2026, etapas: [{ nombre: "Enero a marzo", cifras: ["Bs 10"] }] })).status, 400);
  // Si la IA no trae capítulos, no es un libro (y dice lo que costó).
  respuestaIA = { datos: { titulo: "Algo", capitulos: [], cierre: "" } };
  const raro = await pedir(env, "/libro", cuerpo);
  assert.equal(raro.status, 502);
  assert.equal(typeof raro.json.costo, "number");
  // El tope: no se llama a la IA.
  const mes = new Date(Date.now() - 4 * 3600e3).toISOString().slice(0, 7);
  await env.GASTO.put(`gasto:${mes}`, JSON.stringify({ usd: 9, n: 30 }));
  pedidos = [];
  const tope = await pedir(env, "/libro", cuerpo);
  assert.deepEqual([tope.status, tope.json.error, deIA().length], [402, "tope", 0]);
});

// ---- Las fotos de la ropa (D-179): los modelos de imágenes de Cloudflare, de mentira ----
// Node 22 todavía no trae Uint8Array.fromBase64; Cloudflare sí (probado en vivo).
if (!Uint8Array.fromBase64) Uint8Array.fromBase64 = b64 => new Uint8Array(Buffer.from(b64, "base64"));
const WEBP = new Uint8Array([0x52, 0x49, 0x46, 0x46, 9, 9, 9, 9]);
const GRANDE = new Uint8Array(3000).map((x, i) => (i < 4 ? [0xff, 0xd8, 0xff, 0xe0][i] : i % 251));
function imagenes(falla) {
  const vistas = [];
  return {
    vistas,
    input(cuerpo) {
      const v = { cuerpo };
      vistas.push(v);
      const x = {
        transform(t) { v.transform = t; return x; },
        async output(o) {
          v.output = o;
          v.bytes = new Uint8Array(await new Response(cuerpo).arrayBuffer());
          if (falla) throw new Error(falla);
          return { response: () => new Response(WEBP, { headers: { "Content-Type": "image/webp" } }) };
        }
      };
      return x;
    }
  };
}
// respuestas: una por intento ("ok" o el mensaje del error).
function modelos(respuestas) {
  const pedidosAI = [];
  return {
    pedidosAI,
    async run(modelo, x) {
      const f = await new Response(x.multipart.body, { headers: { "Content-Type": x.multipart.contentType } }).formData();
      pedidosAI.push({ modelo, campos: [...f.keys()], prompt: f.get("prompt"), seed: f.get("seed"), lado: [f.get("width"), f.get("height")], fotos: [...f.values()].filter(v => typeof v !== "string").map(v => [v.type, v.size]) });
      const q = respuestas.length > 1 ? respuestas.shift() : respuestas[0];
      if (q !== "ok") throw new Error(q);
      return { image: Buffer.from(GRANDE).toString("base64") };
    }
  };
}
async function mandar(env, ruta, cuerpo, tipo) {
  const t = await token("dueno123");
  const res = await worker.fetch(new Request(`https://manolo-puente.prueba.workers.dev${ruta}`, { method: "POST", headers: Object.assign({ Origin: ORIGEN, Authorization: `Bearer ${t}` }, tipo ? { "Content-Type": tipo } : {}), body: cuerpo }), env);
  const ct = res.headers.get("Content-Type") || "";
  return { status: res.status, headers: res.headers, json: ct.includes("json") ? await res.json() : null, bytes: ct.startsWith("image/") ? new Uint8Array(await res.arrayBuffer()) : null };
}
const FILTRO = "3030: Your output has been flagged. Please choose another prompt / input image combination";
const pedidoTienda = (prenda, n) => { const f = new FormData(); f.append("prenda", JSON.stringify(prenda)); for (let i = 0; i < n; i++) f.append("foto", new Blob([GRANDE], { type: "image/jpeg" }), `f${i}.jpg`); return f; };
const POLERA = { grupo: "arriba", tipo: "Polera", colores: ["azul"], manga: "corta" };

test("quitar el fondo (D-179): la foto pasa tal cual y vuelve la prenda con transparencia; no gasta del tope", async () => {
  pedidos = [];
  const IMAGES = imagenes();
  const env = entorno({ IMAGES, AI: modelos(["ok"]), ANTHROPIC_API_KEY: "" });   // anda aunque falte la clave de la IA
  const r = await mandar(env, "/recortar", GRANDE, "image/jpeg");
  assert.equal(r.status, 200);
  assert.equal(r.headers.get("Content-Type"), "image/webp");
  assert.equal(r.headers.get("Access-Control-Allow-Origin"), ORIGEN);
  assert.deepEqual([...r.bytes], [...WEBP]);
  assert.deepEqual(IMAGES.vistas[0].transform, { segment: "foreground" });
  assert.equal(IMAGES.vistas[0].output.format, "image/webp");
  assert.deepEqual([...IMAGES.vistas[0].bytes], [...GRANDE], "sin tocarla");
  assert.equal(env.GASTO.m.size, 0, "no gasta ni guarda nada");
  assert.equal(deIA().length, 0);
  assert.equal((await mandar(env, "/recortar", "hola", "text/plain")).status, 400);
  assert.equal((await mandar(entorno({ IMAGES: imagenes("9422: limit") }), "/recortar", GRANDE, "image/png")).json.error, "cupo-fondo");
  assert.equal((await mandar(entorno(), "/recortar", GRANDE, "image/jpeg")).json.error, "falta-imagenes");
});

test("la foto de tienda (D-179): la prenda entera y de cerca, con el modelo rápido; cuenta el cupo del día", async () => {
  pedidos = [];
  const IMAGES = imagenes(), AI = modelos(["ok"]);
  const env = entorno({ IMAGES, AI });
  let r = await mandar(env, "/tienda", pedidoTienda(Object.assign({ semilla: 5, nombre: "Mi polera", id: "p_1" }, POLERA), 5));
  assert.equal(r.status, 200);
  assert.deepEqual([...r.bytes], [...WEBP], "sin fondo: el fondo lo pone la app");
  assert.equal(r.headers.get("X-Calidad"), "rapida");
  assert.deepEqual(JSON.parse(r.headers.get("X-Quedan")), { mejores: 6, rapidas: 82 });
  assert.match(r.headers.get("Access-Control-Expose-Headers"), /X-Calidad, X-Quedan/, "el teléfono los puede leer");
  const p = AI.pedidosAI[0];
  assert.equal(p.modelo, L.MODELOS_TIENDA.rapida);
  assert.deepEqual(p.campos, ["prompt", "input_image_0", "input_image_1", "input_image_2", "width", "height", "seed"], "hasta 3 fotos");
  assert.deepEqual(p.fotos, [["image/jpeg", 3000], ["image/jpeg", 3000], ["image/jpeg", 3000]]);
  assert.deepEqual([p.seed, ...p.lado], ["5", "1024", "1024"]);
  assert.match(p.prompt, /blue short-sleeve t-shirt/);
  assert.ok(!/Mi polera|p_1|Manolo/.test(p.prompt));
  assert.deepEqual([...IMAGES.vistas[0].bytes], [...GRANDE], "a la que salió se le quita el fondo");
  const clave = [...env.GASTO.m.keys()];
  assert.deepEqual(clave, [`neuronas:${new Date().toISOString().slice(0, 10)}`], "el gasto en dólares no se toca");
  assert.equal(env.GASTO.m.get(clave[0]), String(L.NEURONAS.rapida));
  // La mejor, si se pide; /quien dice lo que queda.
  r = await mandar(env, "/tienda", pedidoTienda(Object.assign({ calidad: "mejor" }, POLERA), 1));
  assert.equal(r.headers.get("X-Calidad"), "mejor");
  assert.equal(AI.pedidosAI[1].modelo, L.MODELOS_TIENDA.mejor);
  const q = await pedir(env, "/quien");
  assert.deepEqual([q.json.fotos.mejores, q.json.fotos.rapidas], [5, 69]);
  assert.match(q.json.fotos.vuelve, /T00:00:00\.000Z$/);
  assert.equal(deIA().length, 0);
});

test("la foto de tienda (D-179, D-183): si el filtro la rechaza, prueba de nuevo; con la etiqueta tapada, al final con el mejor; sin cupo, lo dice y cuándo vuelve", async () => {
  let AI = modelos([FILTRO, "ok"]);
  let env = entorno({ IMAGES: imagenes(), AI });
  let r = await mandar(env, "/tienda", pedidoTienda(POLERA, 3));
  assert.equal(r.status, 200);
  assert.deepEqual(AI.pedidosAI.map(p => p.modelo), [L.MODELOS_TIENDA.rapida, L.MODELOS_TIENDA.rapida], "otra vez con el rápido, con otra semilla");
  assert.notEqual(AI.pedidosAI[0].seed, AI.pedidosAI[1].seed);
  assert.equal(r.headers.get("X-Calidad"), "rapida");
  assert.equal([...env.GASTO.m.values()][0], String(L.NEURONAS.rapida), "lo rechazado no gasta");
  // Dos veces y basta: la app la manda de nuevo con la etiqueta tapada.
  AI = modelos([FILTRO]);
  env = entorno({ IMAGES: imagenes(), AI });
  r = await mandar(env, "/tienda", pedidoTienda(POLERA, 3));
  assert.deepEqual([r.status, r.json.error, AI.pedidosAI.length], [422, "filtro", 2]);
  assert.equal(env.GASTO.m.size, 0);
  // Con la etiqueta tapada: el rápido dos veces y, recién al final, el mejor.
  AI = modelos([FILTRO, FILTRO, "ok"]);
  env = entorno({ IMAGES: imagenes(), AI });
  r = await mandar(env, "/tienda", pedidoTienda(Object.assign({}, POLERA, { sinLetras: true }), 3));
  assert.deepEqual([r.status, r.headers.get("X-Calidad"), AI.pedidosAI.map(p => p.modelo)], [200, "mejor", [L.MODELOS_TIENDA.rapida, L.MODELOS_TIENDA.rapida, L.MODELOS_TIENDA.mejor]]);
  assert.match(AI.pedidosAI[0].prompt, /no label, no tag and no text anywhere/);
  // Se acabó el cupo (lo dice Cloudflare): queda anotado y ya no insiste.
  AI = modelos(["3036: You have used up your daily free allocation of 10,000 neurons."]);
  env = entorno({ IMAGES: imagenes(), AI });
  r = await mandar(env, "/tienda", pedidoTienda(POLERA, 1));
  assert.deepEqual([r.status, r.json.error, AI.pedidosAI.length], [429, "cupo", 1]);
  assert.match(r.json.mensaje, /20:00/);
  assert.ok(Date.parse(r.json.vuelve) > Date.now());
  r = await mandar(env, "/tienda", pedidoTienda(POLERA, 1));
  assert.deepEqual([r.status, AI.pedidosAI.length], [429, 1], "la segunda vez ni pregunta");
  // Ocupado: no insiste. Sin fotos: 400. Sin los modelos: lo dice.
  AI = modelos(["3040: Capacity temporarily exceeded, please try again."]);
  r = await mandar(entorno({ IMAGES: imagenes(), AI }), "/tienda", pedidoTienda(POLERA, 1));
  assert.deepEqual([r.status, r.json.error, AI.pedidosAI.length], [503, "ocupada", 1]);
  assert.equal((await mandar(entorno({ IMAGES: imagenes(), AI }), "/tienda", pedidoTienda(POLERA, 0))).status, 400);
  assert.equal((await mandar(entorno(), "/tienda", pedidoTienda(POLERA, 1))).json.error, "falta-imagenes");
});

test("¿qué llevo puesto? (D-180): tu ropero con sus láminas en caché, tu foto al final, y vuelve con tus ids", async () => {
  pedidos = [];
  const env = entorno();
  const ropero = [{ id: "pol", grupo: "arriba", tipo: "Polera", colores: ["blanco"] }, { id: "jean", grupo: "abajo", tipo: "Jean", colores: ["azul-jean"], notas: "secreta" }, { id: "zap", grupo: "zapatos", tipo: "Zapatillas", colores: ["blanco"] }];
  respuestaIA = { datos: { hayPersona: true, nota: "No se ven los zapatos", prendas: [{ grupo: "arriba", tipo: "Polera", colores: ["blanco"], ref: "p1", seguro: "alto", otras: [] }, { grupo: "abajo", tipo: "Jean", colores: ["azul-jean"], ref: "p2", seguro: "medio", otras: [] }] } };
  const r = await pedir(env, "/puesto", Object.assign({ ropero, laminas: [Object.assign({ ids: ["pol", "jean"] }, FOTO), Object.assign({ ids: ["zap"] }, FOTO)] }, FOTO));
  assert.equal(r.status, 200);
  assert.deepEqual(r.json.prendas.map(p => [p.id, p.seguro]), [["pol", "alto"], ["jean", "medio"]]);
  assert.equal(r.json.nota, "No se ven los zapatos");
  assert.equal(typeof r.json.costo, "number");
  const c = cuerpoIA(deIA()[0]);
  assert.equal(c.output_config.effort, "medium");
  const b = c.messages[0].content;
  assert.deepEqual(b.map(x => x.type), ["text", "text", "image", "text", "image", "text", "image"]);
  assert.deepEqual(b.map(x => !!x.cache_control), [false, false, false, false, true, false, false], "el ropero entero, en caché; tu foto no");
  assert.match(b[1].text, /1 = p1, 2 = p2/);
  assert.match(b[3].text, /Lámina 2.*1 = p3/);
  assert.ok(!/"pol"|"jean"|"zap"|secreta|Manolo|dueno123/.test(JSON.stringify(c)), "sin tus ids, tus notas ni el nombre de la app");
  assert.equal((await pedir(env, "/puesto", FOTO)).status, 400);
  // Sin láminas (todavía sin fotos chicas) también anda.
  pedidos = [];
  assert.equal((await pedir(env, "/puesto", Object.assign({ ropero }, FOTO))).status, 200);
  assert.deepEqual(cuerpoIA(deIA()[0]).messages[0].content.map(x => [x.type, !!x.cache_control]), [["text", true], ["text", false], ["image", false]]);
});

// ---- Personas que me inspiran (D-182) ----
const ESTILO = { conoce: true, quien: "actor", resumen: "Básicos bien cortados.", claves: ["neutros"], colores: ["blanco", "azul-jean"], prendas: [{ grupo: "arriba", tipo: "Polera", colores: ["blanco"], estampado: "liso", tela: "", detalle: "" }], estilo: ["casual"], formalidad: 2, consejos: ["La polera por dentro"] };
test("personas (D-182): por su nombre, busca solo si hace falta y llama a guardar_estilo; suma el gasto", async () => {
  pedidos = [];
  const env = entorno();
  respuestaIA = { content: [{ type: "tool_use", id: "toolu_1", name: "guardar_estilo", input: ESTILO }], stop_reason: "tool_use", usage: { input_tokens: 2000, output_tokens: 700, server_tool_use: { web_search_requests: 1 } } };
  const r = await pedir(env, "/persona", { nombre: "Un Actor" });
  assert.equal(r.status, 200);
  assert.equal(r.json.persona.resumen, "Básicos bien cortados.");
  assert.equal(r.json.costo, 0.032, "2.000 × 4 + 700 × 20 por millón, más una búsqueda");
  assert.equal(r.json.gasto.usd, 0.032);
  const c = cuerpoIA(deIA()[0]);
  assert.deepEqual(c.tools.map(t => t.type || t.name), ["web_search_20260209", "guardar_estilo"]);
  assert.equal(c.tools[0].max_uses, 3);
  assert.equal(c.tools[1].strict, true);
  assert.equal(c.messages[0].content, "¿Cómo se viste Un Actor?");
  assert.equal(c.output_config.effort, "low");
  assert.ok(!/Manolo|dueno123/.test(JSON.stringify(c)));
  // Si no sabe quién es, lo dice (y no inventa).
  respuestaIA = { content: [{ type: "tool_use", id: "t2", name: "guardar_estilo", input: { conoce: false, quien: "", resumen: "", claves: [], colores: [], prendas: [], estilo: [], formalidad: 1, consejos: [] } }], stop_reason: "tool_use" };
  const no = await pedir(env, "/persona", { nombre: "Alguien Que Nadie Conoce" });
  assert.equal(no.status, 200);
  assert.equal(no.json.persona.conoce, false);
  // Si no llama a la herramienta, un error claro.
  respuestaIA = { content: [{ type: "text", text: "Se viste bien." }], stop_reason: "end_turn" };
  const raro = await pedir(env, "/persona", { nombre: "Un Actor" });
  assert.deepEqual([raro.status, raro.json.mensaje], [502, "La IA no pudo decir cómo se viste. Intenta de nuevo."]);
  assert.equal((await pedir(env, "/persona", {})).status, 400);
});

test("personas (D-182): por fotos, solo las fotos (sin el nombre); con lo que cuentas, sin buscar", async () => {
  pedidos = [];
  const env = entorno();
  respuestaIA = { datos: Object.assign({}, ESTILO, { quien: "" }) };
  const r = await pedir(env, "/persona", { nombre: "Mi amigo Carlos", fotos: [FOTO, FOTO] });
  assert.equal(r.status, 200);
  assert.equal(r.json.persona.prendas[0].tipo, "Polera");
  assert.equal(typeof r.json.costo, "number");
  const c = cuerpoIA(deIA()[0]);
  assert.deepEqual(c.messages[0].content.map(x => x.type), ["image", "image", "text"]);
  assert.ok(!/Carlos/.test(JSON.stringify(c)), "el nombre de tu amigo no se manda");
  assert.equal(c.tools, undefined, "sin buscar nada en internet");
  assert.deepEqual(c.output_config.format, { type: "json_schema", schema: L.ESQUEMA_PERSONA });
  const t = await pedir(env, "/persona", { nombre: "Carlos", texto: "Usa todo negro y muy suelto." });
  assert.equal(t.status, 200);
  const d = cuerpoIA(deIA()[1]);
  assert.equal(d.messages[0].content[0].text, "Se viste así: Usa todo negro y muy suelto.");
  assert.ok(!/Carlos/.test(JSON.stringify(d)));
  // Con el tope del mes, no se llama a la IA.
  await env.GASTO.put(`gasto:${L.mesDe(Date.now())}`, JSON.stringify({ usd: 8, n: 9 }));
  const antes = deIA().length;
  assert.equal((await pedir(env, "/persona", { nombre: "Un Actor" })).json.error, "tope");
  assert.equal((await pedir(env, "/persona", { fotos: [FOTO] })).json.error, "tope");
  assert.equal(deIA().length, antes);
});

test("outfits y conversar, como alguien (D-182): de quién sale cada idea, con tus ids", async () => {
  pedidos = [];
  const env = entorno();
  const ropero = [{ id: "pol", nombre: "Polera Blanca Gap", grupo: "arriba", tipo: "Polera", colores: ["blanco"], marca: "Gap" }, { id: "jean", nombre: "Jean Azul Gap", grupo: "abajo", tipo: "Jean", colores: ["azul-jean"], marca: "Gap" }];
  const personas = [Object.assign({ id: "per_1", nombre: "Un Actor" }, ESTILO)];
  const uno = { nombre: "Básico", prendas: ["p1", "p2"], porque: "Neutros.", capas: "", de: ["i1"], idea: "Polera blanca lisa con jean recto" };
  respuestaIA = { datos: { outfits: [uno], nota: "" } };
  const r = await pedir(env, "/outfits", { ropero, personas });
  assert.deepEqual(r.json.outfits, [{ nombre: "Básico", prendas: ["pol", "jean"], porque: "Neutros.", capas: "", personas: ["per_1"], idea: "Polera blanca lisa con jean recto" }]);
  const c = cuerpoIA(deIA()[0]);
  assert.ok(c.output_config.format.schema.properties.outfits.items.required.includes("de"));
  assert.match(c.messages[0].content[0].text, /p2 · «Jean Azul Gap» · abajo/);
  assert.match(c.messages[0].content[1].text, /Hoy quiero vestirme como esta persona que me inspira, con mi ropa:\ni1 · Un Actor: Básicos bien cortados\./);
  assert.ok(!/per_1/.test(JSON.stringify(c)));
  respuestaIA = { datos: { respuesta: "Va:", outfits: [uno], faltan: [], recordar: [] } };
  const h = await pedir(env, "/charla", { mensaje: "Vísteme como el actor", ropero, personas });
  assert.deepEqual([h.json.outfits[0].personas, h.json.outfits[0].idea], [["per_1"], "Polera blanca lisa con jean recto"]);
});

// ---- La prenda en el catálogo de su tienda (D-184) ----
const CHICA = new Uint8Array(700).map((x, i) => i % 13);
// Cloudflare Images de mentira: achica (devuelve siempre CHICA) y anota a qué lado.
const achicadora = () => { const lados = []; return { lados, input: cuerpo => { let t = null; const x = { transform(v) { t = v; return x; }, async output(o) { lados.push([t.width, t.fit, o.format]); await new Response(cuerpo).arrayBuffer(); return { response: () => new Response(CHICA, { headers: { "Content-Type": "image/jpeg" } }) }; } }; return x; } }; };
const fotoTienda = () => new Response(GRANDE, { headers: { "Content-Type": "image/jpeg", "Content-Length": String(GRANDE.length) } });
const paginaTienda = (...fotos) => new Response(`<html><head><title>x</title></head><body><script type="application/ld+json">${JSON.stringify({ "@type": "Product", name: "501", image: fotos })}</script></body></html>`, { headers: { "Content-Type": "text/html; charset=utf-8" } });
const LEVI = "https://www.levi.com/US/en_US/p/005010660";
const busquedaDe = (...us) => [{ type: "server_tool_use", id: "srvtoolu_1", name: "web_search", input: { query: "Levi's 00501-0660" } }, { type: "web_search_tool_result", tool_use_id: "srvtoolu_1", content: us.map((url, i) => ({ type: "web_search_result", url, title: `T${i}`, encrypted_content: "x", page_age: null })) }];
const opcion = o => Object.assign({ nombre: "501 Original", color: "Black", codigo: "00501-0660", tela: "Algodón", url: LEVI, otras: [], imagen_url: "" }, o);
const conFicha = (us, ficha) => ({ content: busquedaDe(...us).concat([{ type: "tool_use", id: "toolu_c", name: "guardar_catalogo", input: Object.assign({ marca: "Levi's", codigo: "", nota: "" }, ficha) }]), stop_reason: "tool_use", usage: { input_tokens: 10000, output_tokens: 500, server_tool_use: { web_search_requests: 1 } } });
const comparado = (...filas) => ({ datos: { opciones: filas.map(f => Object.assign({ es: "misma", foto: "a", sola: true, porque: "Mismo corte." }, f)) }, usage: { input_tokens: 3000, output_tokens: 100 } });
const JEAN_C = { grupo: "abajo", tipo: "Jean", colores: ["negro"], corte: "recto" };

// La página de Gap: los colores y sus fotos van sueltos (la última, la prenda sola).
const gapFotos = (id, ...ns) => ns.map((n, i) => `\\"${id}_${i ? `AV${i}` : "main"}\\":{\\"large\\":\\"/webcontent/00/cn${n}.jpg\\",\\"xlarge\\":\\"/webcontent/00/cn${n}0.jpg\\"}`).join(",");
const gapPagina = () => new Response(`<script type="application/ld+json">${JSON.stringify({ "@type": "Product", name: "Straight Jeans", productID: "709193002", color: "Medium wash", image: ["/webcontent/00/cn1.jpg"] })}</script><div id="709193002" class="pdp-color-picker-x"><input aria-label="color Medium wash"/></div><div id="786895002" class="pdp-color-picker-x"><input aria-label="color Worn dark"/></div><script>self.x="${gapFotos("709193002", 1, 2, 3, 4)},${gapFotos("786895002", 5, 6, 7, 8)}"</script>`, { headers: { "Content-Type": "text/html; charset=utf-8" } });
const leida = d => ({ datos: d, usage: { input_tokens: 1000, output_tokens: 30 } });
const ETIQUETA = { tipo: "image/jpeg", imagen: "B".repeat(3000) };

test("catálogo (D-184): con la foto de la etiqueta de Gap, directo a su página (sin buscar): el modelo y su color", async () => {
  pedidos = [];
  const imgs = achicadora(), env = entorno({ IMAGES: imgs });
  tiendas = u => (/gap\.com\/browse\/product\.do\?pid=786895002$/.test(u) ? gapPagina() : /gap\.com\/webcontent/.test(u) ? fotoTienda() : /gap\.com/.test(u) ? new Response("<title>No Results</title>", { headers: { "Content-Type": "text/html" } }) : null);
  respuestaIA = [leida({ marca: "Gap", codigo: "S/786895-00" }), comparado({ n: 1, foto: "a" })];
  const r = await pedir(env, "/catalogo", { marca: "", codigo: "", foto: FOTO, etiqueta: ETIQUETA, prenda: JEAN_C });
  assert.equal(r.status, 200);
  assert.deepEqual([r.json.marca, r.json.codigo, r.json.opciones.length], ["Gap", "786895-00", 1]);
  const o = r.json.opciones[0];
  assert.deepEqual([o.nombre, o.color, o.codigo, o.tienda, o.url, o.exacta, o.es, o.sola, o.porque], ["Straight Jeans", "Worn dark", "786895-00", "gap.com", "https://www.gap.com/browse/product.do?pid=786895002", true, "misma", true, "Mismo corte."]);
  assert.deepEqual(o.foto, { tipo: "image/jpeg", imagen: Buffer.from(CHICA).toString("base64") });
  // Leer la etiqueta (1.000 × 4 + 30 × 20 por millón) y comparar (3.000 × 4 + 100 × 20): nada de búsquedas.
  assert.equal(r.json.costo, 0.0186);
  assert.deepEqual([r.json.gasto.usd, r.json.gasto.veces], [0.0186, 1], "una sola vez en la cuenta del mes");
  const [c1, c2] = deIA().map(cuerpoIA);
  assert.ok(!c1.tools && !c2.tools, "sin herramientas de búsqueda");
  assert.deepEqual(c1.messages[0].content.map(b => b.type), ["image", "text"], "para leerla, solo la etiqueta");
  assert.equal(c1.messages[0].content[0].source.data, ETIQUETA.imagen);
  assert.deepEqual(c1.output_config, { effort: "low", format: { type: "json_schema", schema: L.ESQUEMA_ETIQUETA } });
  // Al comparar: la tuya primero, y las de ese color, chicas (la de la prenda sola, antes).
  const cont = c2.messages[0].content;
  assert.equal(cont[1].source.data, FOTO.imagen);
  assert.deepEqual(cont.filter(b => b.type === "text").map(b => b.text), ["La prenda de la persona:", "Opción 1: Straight Jeans.", "1a:", "1b:", "1c:", "1d:", "La prenda de la persona es: Jean, negro, corte recto. ¿Cuál es la misma, y qué foto sirve?"]);
  assert.deepEqual(c2.output_config, { effort: "low", format: { type: "json_schema", schema: L.ESQUEMA_COMPARAR } });
  assert.deepEqual(pedidos.filter(x => /webcontent/.test(x.url)).map(x => x.url.replace(/.*cn/, "")).sort(), ["5.jpg", "6.jpg", "7.jpg", "8.jpg", "80.jpg"], "la elegida, además en grande");
  assert.deepEqual(imgs.lados.map(l => l[0]), [512, 512, 512, 512, 1000], "chicas para mirar y una buena");
  assert.ok(!/Manolo|dueno123/.test(JSON.stringify(c1) + JSON.stringify(c2)), "sin el nombre de la app ni el usuario");
  const f = pedidos.find(x => /cn8\.jpg/.test(x.url));
  assert.match(encabezado(f, "user-agent"), /Mozilla/);
  assert.equal(encabezado(f, "referer"), "https://www.gap.com/");
  // Con las 6 cifras (sin el color): se miran todos, cada uno con su nombre.
  pedidos = [];
  tiendas = u => (/pid=786895$/.test(u) ? gapPagina() : /webcontent/.test(u) ? fotoTienda() : null);
  respuestaIA = [comparado({ n: 1, foto: "a" })];
  const solo = await pedir(env, "/catalogo", { marca: "Gap", codigo: "786895", foto: FOTO, prenda: JEAN_C });
  assert.deepEqual([solo.json.opciones[0].color, deIA().length], ["Worn dark", 1], "los de ese modelo");
  // Si ese modelo ya no está entre los colores, pero la tienda abre con el código: todos.
  pedidos = [];
  tiendas = u => (/pid=111111$/.test(u) ? gapPagina() : /webcontent/.test(u) ? fotoTienda() : null);
  respuestaIA = [comparado({ n: 1, foto: "c" })];
  const otros = await pedir(env, "/catalogo", { marca: "Gap", codigo: "111111", foto: FOTO, prenda: JEAN_C });
  assert.deepEqual(cuerpoIA(deIA()[0]).messages[0].content.filter(b => /^1[a-z]/.test(b.text || "")).map(b => b.text), ["1a (Medium wash):", "1b (Medium wash):", "1c (Worn dark):"]);
  assert.deepEqual([otros.json.opciones[0].color, otros.json.opciones[0].url], ["Worn dark", "https://www.gap.com/browse/product.do?pid=786895002"], "el color de la foto que eligió");
  tiendas = null;
});

test("catálogo (D-184): Levi's: sus fotos salen con el código (sin abrir su página); el nombre lo dice la IA", async () => {
  pedidos = [];
  tiendas = u => (/lscoglobal.*MB_00501-0660/.test(u) || /front-pdp/.test(u) ? fotoTienda() : /scene7/.test(u) ? new Response("Unable to find", { status: 403 }) : null);
  respuestaIA = [comparado({ n: 1, foto: "a", modelo: "501 Original" })];
  const r = await pedir(entorno({ IMAGES: achicadora() }), "/catalogo", { marca: "Levi's", codigo: "005010660", foto: FOTO, prenda: JEAN_C });
  tiendas = null;
  const o = r.json.opciones[0];
  assert.deepEqual([o.nombre, o.codigo, o.tienda, o.url, o.exacta, !!o.foto, deIA().length], ["501 Original", "005010660", "levi.com", LEVI, true, true, 1]);
  assert.ok(!pedidos.some(x => /levi\.com/.test(x.url)), "su página no se deja leer: no se intenta");
  assert.ok(cuerpoIA(deIA()[0]).messages[0].content.some(b => b.text === "Opción 1: sin nombre (Levi's 00501-0660)."));
});

test("catálogo (D-184): si no sale directo, la busca con el código; trae sus fotos y la IA las compara con la tuya", async () => {
  pedidos = [];
  const PAG = "https://www.tienda.com/p/jean-5585377.html", env = entorno({ IMAGES: achicadora() });
  tiendas = u => (u === PAG ? paginaTienda("https://img.tienda.com/a.jpg", "https://img.tienda.com/b.jpg", "https://img.tienda.com/no.jpg") : /tienda\.com\/[ab]\.jpg/.test(u) ? fotoTienda() : /no\.jpg/.test(u) ? new Response("no", { status: 403 }) : null);
  respuestaIA = [leida({ marca: "ZARA", codigo: "5585/377/427" }), conFicha([PAG], { marca: "Zara", codigo: "5585/377/427", opciones: [opcion({ nombre: "Jean Recto", url: PAG, codigo: "5585/377" })] }), comparado({ n: 1, foto: "b" })];
  const r = await pedir(env, "/catalogo", { marca: "Zara", codigo: "", foto: FOTO, etiqueta: ETIQUETA, prenda: JEAN_C });
  tiendas = null;
  const o = r.json.opciones[0];
  assert.deepEqual([r.json.marca, r.json.codigo, o.nombre, o.tienda, o.exacta, o.es], ["Zara", "5585/377/427", "Jean Recto", "tienda.com", true, "misma"]);
  // La etiqueta (0,0046), buscar (10.000 × 4 + 500 × 20 y 1 búsqueda) y comparar (0,014).
  assert.deepEqual([r.json.costo, r.json.gasto.usd, r.json.gasto.veces], [0.0786, 0.0786, 1]);
  const c1 = cuerpoIA(deIA()[1]);
  assert.deepEqual(c1.messages[0].content.map(b => b.type), ["image", "text"], "la prenda y los datos (la etiqueta ya se leyó)");
  assert.equal(c1.messages[0].content[0].source.data, FOTO.imagen);
  assert.match(c1.messages[0].content[1].text, /Prenda: Jean, negro, corte recto\.\nMarca: Zara\.\nCódigo de la etiqueta: 5585\/377\/427\./);
  assert.deepEqual(c1.tools.map(t => t.type || t.name), ["web_search_20250305", "guardar_catalogo"], "la búsqueda simple: gasta menos");
  assert.ok(c1.tools[0].blocked_domains.length && c1.output_config.effort === "low" && c1.fallbacks === "default");
  assert.deepEqual(cuerpoIA(deIA()[2]).messages[0].content.filter(b => b.type === "text").map(b => b.text).slice(1, 4), ["Opción 1: Jean Recto, Black.", "1a:", "1b:"], "la que no se pudo traer no se muestra");
});

test("catálogo (D-184): sin código, las parecidas; si una tienda no deja, otra que la venda; sin foto, con su link; otra prenda, no", async () => {
  pedidos = [];
  const env = entorno({ IMAGES: achicadora() });
  const [Z, G, S, X] = ["https://www.zara.com/us/en/jeans-p05585377.html", "https://www.tienda.com/p/786895", "https://www.sinfoto.com/p/1", "https://www.otra.com/p/9"];
  tiendas = u => (u === Z || u === S ? new Response("Access Denied", { status: 403, headers: { "Content-Type": "text/html" } })
    : u === "https://www.revende.com/zara-jeans" ? paginaTienda("https://img.revende.com/z.jpg") : u === G ? paginaTienda("https://www.tienda.com/g.jpg") : u === X ? paginaTienda("https://www.otra.com/x.jpg") : /\.jpg$/.test(u) ? fotoTienda() : null);
  respuestaIA = [conFicha([Z, G, S, X, "https://www.revende.com/zara-jeans"], { opciones: [
    opcion({ nombre: "Sin foto", url: S, codigo: "" }), opcion({ nombre: "Straight", url: Z, otras: ["https://www.revende.com/zara-jeans"], codigo: "" }), opcion({ nombre: "Otra cosa", url: X, codigo: "" }), opcion({ nombre: "Gap Straight", url: G, codigo: "" })
  ] }), comparado({ n: 2, es: "parecida", sola: false, porque: "Un poco más claro." }, { n: 3, es: "otra", foto: "" }, { n: 4, es: "misma" })];
  const r = await pedir(env, "/catalogo", { marca: "", codigo: "", foto: FOTO, prenda: JEAN_C });
  tiendas = null;
  assert.deepEqual(r.json.opciones.map(o => [o.nombre, o.es, !!o.foto, o.sola, o.exacta]), [["Gap Straight", "misma", true, true, false], ["Straight", "parecida", true, false, false], ["Sin foto", "parecida", false, false, false]]);
  assert.equal(r.json.opciones[2].url, S, "la que no dejó traer su foto, con su página");
  const textos = cuerpoIA(deIA()[1]).messages[0].content.filter(b => b.type === "text").map(b => b.text);
  assert.ok(!textos.some(t => /Sin foto/.test(t)) && textos.includes("4a:"), "a la IA solo le llegan las que tienen foto, con su número");
});

test("catálogo (D-185): se ve conocida y no tiene marca: si las tiendas no dejan, la foto sale de la oficial con el código que encontró", async () => {
  pedidos = [];
  const OTRA = "https://www.shopwss.com/products/206991_100", OF = "https://media.crocs.com/images/t_standard/products/206991_100_ALT140/crocs";
  tiendas = u => (u === OTRA ? new Response("Verifying your connection...", { status: 429, headers: { "Content-Type": "text/html" } }) : u === OF ? fotoTienda() : /crocs\.com\/p\/x\/206991/.test(u) ? paginaTienda("https://media.crocs.com/images/t_standard/products/206991_001_ALT140/crocs") : null);
  const deCrocs = o => conFicha([OTRA], { marca: "Crocs", opciones: [opcion(Object.assign({ nombre: "Kids' Classic Clog", color: "White", url: OTRA, codigo: "206991-100" }, o))] });
  respuestaIA = [deCrocs(), comparado({ n: 1, es: "parecida" })];
  const r = await pedir(entorno({ IMAGES: achicadora() }), "/catalogo", { marca: "", codigo: "", foto: FOTO, prenda: { grupo: "zapatos", tipo: "Zuecos", colores: ["blanco"] } });
  const o = r.json.opciones[0];
  assert.deepEqual([r.json.marca, o.nombre, o.color, o.codigo, o.tienda, o.url, o.exacta, !!o.foto], ["Crocs", "Kids' Classic Clog", "White", "206991-100", "crocs.com", "https://www.crocs.com/p/x/206991.html", false, true]);
  assert.ok(!pedidos.some(x => x.url === OTRA), "ya salió de la oficial: la otra ni se abre");
  assert.equal(pedidos.filter(x => x.url === OF).length, 1, "la foto, una sola vez");
  // Un código que la oficial no conoce: no pone otro producto de esa página.
  tiendas = u => (u === OTRA ? new Response("no", { status: 429 }) : /crocs\.com\/p\/x/.test(u) ? paginaTienda("https://media.crocs.com/otra.jpg") : /otra\.jpg/.test(u) ? fotoTienda() : null);
  respuestaIA = [deCrocs({ codigo: "999999" })];
  const no = await pedir(entorno({ IMAGES: achicadora() }), "/catalogo", { foto: FOTO, prenda: { grupo: "zapatos", tipo: "Zuecos", colores: ["blanco"] } });
  assert.deepEqual([no.json.opciones[0].tienda, no.json.opciones[0].foto], ["shopwss.com", null], "sin foto, con el link de la que encontró");
  // Con el código directo, si ninguna foto muestra la prenda, va igual con su link.
  tiendas = u => (/MB_00501-0660/.test(u) ? fotoTienda() : /scene7/.test(u) ? new Response("no", { status: 403 }) : null);
  respuestaIA = [comparado({ n: 1, foto: "", modelo: "501 Original" })];
  const sin = await pedir(entorno({ IMAGES: achicadora() }), "/catalogo", { marca: "Levi's", codigo: "00501-0660", foto: FOTO, prenda: JEAN_C });
  assert.deepEqual([sin.json.opciones[0].url, sin.json.opciones[0].foto], [LEVI, null]);
  tiendas = null;
});

test("catálogo (D-184): si no la encuentra, lo dice; si la IA no puede comparar, igual se ofrecen; y lo que falta", async () => {
  const env = entorno({ IMAGES: achicadora() });
  pedidos = [];
  respuestaIA = [conFicha([LEVI], { opciones: [opcion({ url: "https://inventada.com/x" })], nota: "Es de otra temporada." })];
  const no = await pedir(env, "/catalogo", { codigo: "485310-01", foto: FOTO, prenda: JEAN_C });
  assert.deepEqual([no.status, no.json.opciones.length, no.json.nota, no.json.codigo, deIA().length], [200, 0, "Es de otra temporada.", "485310-01", 1], "una página que no salió en la búsqueda no vale, y no se gasta en comparar");
  tiendas = u => (u === LEVI ? paginaTienda("https://img.tienda.com/a.jpg") : /a\.jpg$/.test(u) ? fotoTienda() : /scene7/.test(u) ? new Response("no", { status: 403 }) : null);
  respuestaIA = [conFicha([LEVI], { opciones: [opcion()] }), { status: 400, mensaje: "no" }];
  const igual = await pedir(env, "/catalogo", { codigo: "00501-0660", foto: FOTO, prenda: JEAN_C });
  assert.deepEqual(igual.json.opciones.map(o => [o.es, o.exacta, !!o.foto]), [["parecida", true, true]]);
  // Sin Cloudflare Images: la foto va tal cual.
  respuestaIA = [conFicha([LEVI], { opciones: [opcion()] }), comparado({ n: 1 })];
  const cruda = await pedir(entorno(), "/catalogo", { codigo: "00501-0660", foto: FOTO, prenda: JEAN_C });
  assert.equal(cruda.json.opciones[0].foto.imagen, Buffer.from(GRANDE).toString("base64"));
  tiendas = null;
  assert.equal((await pedir(env, "/catalogo", { marca: "Gap", prenda: JEAN_C })).status, 400);
  // "Ninguna es": no abre directo otra vez, busca (y le dice a la IA cuáles no son).
  pedidos = [];
  respuestaIA = [conFicha([LEVI, "https://www.gap.com/p/2"], { opciones: [opcion(), opcion({ nombre: "Otro", url: "https://www.gap.com/p/2" })] })];
  const nueva = await pedir(env, "/catalogo", { marca: "Levi's", codigo: "00501-0660", no: [LEVI], foto: FOTO, prenda: JEAN_C });
  assert.deepEqual(nueva.json.opciones.map(o => [o.nombre, !!o.foto]), [["Otro", false]]);
  assert.match(cuerpoIA(deIA()[0]).messages[0].content[1].text, /Ya vio estas páginas y no son: https:\/\/www\.levi\.com/);
  // Si la IA no puede ni leer la etiqueta, se dice.
  respuestaIA = { status: 400, mensaje: "no" };
  assert.equal((await pedir(env, "/catalogo", { etiqueta: ETIQUETA, prenda: JEAN_C })).json.mensaje, "La IA no pudo leer la etiqueta. Intenta de nuevo.");
  respuestaIA = { content: [{ type: "text", text: "Es un jean." }], stop_reason: "end_turn" };
  const raro = await pedir(env, "/catalogo", { foto: FOTO, prenda: JEAN_C });
  assert.deepEqual([raro.status, raro.json.error], [502, "respuesta"]);
  const mes = new Date(Date.now() - 4 * 3600e3).toISOString().slice(0, 7);
  await env.GASTO.put(`gasto:${mes}`, JSON.stringify({ usd: 9, n: 30 }));
  pedidos = [];
  const tope = await pedir(env, "/catalogo", { foto: FOTO, prenda: JEAN_C });
  assert.deepEqual([tope.status, tope.json.error, deIA().length], [402, "tope", 0]);
});

