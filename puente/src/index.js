// ---------- Puente de Manolo (Cloudflare Worker, D-147 / D-148) ----------
// Entre Manolo (sitio estático) y la IA de Claude: guarda la clave de la IA
// (secreto ANTHROPIC_API_KEY en Cloudflare, nunca en la app ni en el repo),
// deja pasar solo al dueño (token de Firebase revisado + USUARIOS), suma el
// gasto del mes en KV (GASTO) y corta al llegar al tope. También lee Pinterest
// por el teléfono (Pinterest no da permiso CORS): tableros públicos, pines y
// sus imágenes; solo lectura. No guarda fotos ni textos.
// Configuración en Cloudflare: secretos ANTHROPIC_API_KEY, MODELO y USUARIOS;
// variables FIREBASE_PROJECT y ORIGENES (wrangler.toml).
// Rutas: GET /quien, GET /gasto, POST /tope; IA: POST /describir,
// /inspiracion, /look, /estilo, /outfits, /charla, /opinar, /opinion y
// /perfume (D-170: busca en internet los datos de un perfume y trae la foto
// del frasco; D-171: solo la de ese perfume, y la IA la mira antes de usarla)
// y /puesto (D-180: con una foto tuya, qué prendas de tu ropero llevas) y
// /persona (D-182: cómo se viste alguien que te inspira, por su nombre, por
// fotos de sus outfits o por lo que cuentas) y /catalogo (D-184: busca una
// prenda tuya en el catálogo de su tienda, por el código de la etiqueta o por
// la foto, y trae sus fotos)
// (con ?latidos=1, la respuesta sale enseguida y late mientras la
// IA piensa: conLatidos); fotos de la ropa (D-179), con los modelos de la
// cuenta de Cloudflare (cupo gratis, sin gastar del tope): POST /recortar (la
// prenda sin fondo) y /tienda (la prenda planchada, como en una tienda);
// Pinterest: POST /pinterest/tablero, /pinterest/pin, /pinterest/imagen.
// Lógica sin red (y sus pruebas): ./logica.js, ./pinterest.js y
// tests/puente-logica.test.js, tests/puente-pinterest.test.js.
import Anthropic from "@anthropic-ai/sdk";
import * as L from "./logica.js";
import * as P from "./pinterest.js";

// Lo que este puente sabe hacer (la app lo mira para mostrar o no lo nuevo).
const VERSION = 15;   // 2: Pinterest e inspiración (D-148); 3: outfits (D-149); 4: el corte y las mangas (D-154); 5: el estilista (D-157); 6: recuerda lo del día (D-159); 7: latidos (D-162); 8: Pinterest con cara de navegador (D-168); 9: los datos de un perfume (D-170); 10: la foto del frasco, solo la de ese perfume y revisada (D-171); 11: los perfumes parecidos, con una frase cada uno (D-172); 12: tu año como un libro (D-174); 13: la ropa sin fondo y como en una tienda (D-179) y qué llevas puesto (D-180); 14: los nombres de tus prendas (D-181) y las personas que te inspiran (D-182); 15: tu prenda en el catálogo de su tienda (D-184)

let jwks = null;   // { llaves, vence }
async function llaves() {
  if (jwks && jwks.vence > Date.now()) return jwks.llaves;
  const r = await fetch(L.GOOGLE_JWKS);
  if (!r.ok) throw new Error(`jwks ${r.status}`);
  const llavesNuevas = await r.json();
  const edad = /max-age=(\d+)/.exec(r.headers.get("cache-control") || "");
  jwks = { llaves: llavesNuevas, vence: Date.now() + (edad ? Number(edad[1]) * 1000 : 3600e3) };
  return llavesNuevas;
}

async function leerGasto(env, mes) { return (await env.GASTO.get(`gasto:${mes}`, "json")) || { usd: 0, n: 0 }; }
async function leerTope(env) { return L.topeValido(await env.GASTO.get("tope")) || L.topeValido(env.TOPE) || L.TOPE_INICIAL; }
async function estadoGasto(env) {
  const mes = L.mesDe(Date.now());
  const [g, tope] = await Promise.all([leerGasto(env, mes), leerTope(env)]);
  return { mes, usd: L.redondo(g.usd), veces: g.n, tope };
}
// El cupo gratis de hoy para las fotos de tienda (D-179; no es plata: neuronas).
const claveCupo = ms => `neuronas:${L.diaUtc(ms)}`;
async function estadoFotos(env) {
  if (!env.AI || !env.IMAGES) return null;
  const ahora = Date.now();
  return Object.assign(L.quedanTienda(await env.GASTO.get(claveCupo(ahora))), { vuelve: L.vuelveCupo(ahora) });
}
async function sumarGasto(env, usd) {
  const mes = L.mesDe(Date.now());
  const g = await leerGasto(env, mes);
  g.usd = L.redondo(g.usd + usd);
  g.n++;
  await env.GASTO.put(`gasto:${mes}`, JSON.stringify(g), { expirationTtl: 400 * 86400 });
  return { mes, usd: g.usd, veces: g.n, tope: await leerTope(env) };
}

// Los errores de la IA, en palabras simples.
function errorIA(e, que) {
  if (e instanceof Anthropic.AuthenticationError || e instanceof Anthropic.PermissionDeniedError) return [503, "clave", "La clave de la IA no sirve: revísala en Cloudflare."];
  if (e instanceof Anthropic.RateLimitError) return [429, "ocupada", "La IA está ocupada. Intenta de nuevo en un rato."];
  if (e instanceof Anthropic.BadRequestError && /credit|balance|billing/i.test(e.message || "")) return [402, "credito", "Se acabó el crédito de la IA: recárgalo en platform.claude.com."];
  if (e instanceof Anthropic.APIConnectionError) return [503, "conexion", "No pude hablar con la IA. Intenta de nuevo."];
  if (e instanceof Anthropic.APIError && e.status >= 500) return [503, "caida", "La IA no está respondiendo. Intenta de nuevo en un rato."];
  return [500, "ia", `La IA no pudo ${que}. Intenta de nuevo.`];
}

// Una pregunta a la IA con respuesta de esquema fijo: revisa el tope, suma el
// gasto y devuelve { datos, gasto, costo } o { status, cuerpo } si no se pudo.
async function preguntar(env, { system, contenido, esquema, esfuerzo, que }) {
  const g = await estadoGasto(env);
  if (g.usd >= g.tope) return { status: 402, cuerpo: { error: "tope", mensaje: `Llegaste al tope del mes (US$ ${g.tope}). La IA vuelve el mes que viene, o sube el tope en Ajustes de Ropa.`, gasto: g } };
  const ia = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY });
  let r;
  try {
    r = await ia.beta.messages.create({
      model: env.MODELO,
      max_tokens: 16000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      system,
      output_config: { effort: esfuerzo, format: { type: "json_schema", schema: esquema } },
      messages: [{ role: "user", content: contenido }]
    });
  } catch (e) {
    const [status, error, mensaje] = errorIA(e, que);
    console.log("IA:", e && e.status, e && e.message);
    return { status, cuerpo: { error, mensaje } };
  }
  const costo = L.costo(r.usage);
  const gasto = await sumarGasto(env, costo);
  if (r.stop_reason === "refusal") return { status: 422, cuerpo: { error: "rechazo", mensaje: `La IA no quiso ${que}.`, gasto } };
  // El texto con el JSON es el último bloque de texto (si hubo respaldo, el del modelo que terminó).
  const textos = (r.content || []).filter(b => b.type === "text");
  let datos = null;
  try { datos = JSON.parse(textos.length ? textos[textos.length - 1].text : ""); } catch (e) { datos = null; }
  if (!datos || r.stop_reason === "max_tokens") return { status: 502, cuerpo: { error: "respuesta", mensaje: "La IA contestó algo raro. Intenta de nuevo.", gasto } };
  return { datos, gasto, costo: L.redondo(costo) };
}
const imagen = foto => ({ type: "image", source: { type: "base64", media_type: foto.tipo, data: foto.imagen } });

// "Tu año como un libro" (D-174): con las cifras del año (nada más), el
// título, un capítulo por etapa y el cierre.
async function libro(env, cuerpo) {
  const e = L.entradaLibro(cuerpo);
  if (!e) return [400, { error: "datos", mensaje: "Faltan las cifras de tu año." }];
  const r = await preguntar(env, {
    system: L.instruccionesLibro(), esquema: L.ESQUEMA_LIBRO, esfuerzo: "low", que: "escribir tu libro",
    contenido: [{ type: "text", text: L.textoLibro(e) }]
  });
  if (r.cuerpo) return [r.status, r.cuerpo];
  const l = L.limpiarLibro(r.datos, e.etapas.length);
  if (!l.titulo || !l.capitulos.length) return [502, { error: "respuesta", mensaje: "La IA contestó algo raro. Intenta de nuevo.", gasto: r.gasto, costo: r.costo }];
  return [200, { libro: l, gasto: r.gasto, costo: r.costo }];
}

async function describir(env, cuerpo) {
  const foto = L.fotoValida(cuerpo);
  if (!foto) return [400, { error: "foto", mensaje: "Esa foto no se pudo leer." }];
  const r = await preguntar(env, {
    system: L.instruccionesPrenda(), esquema: L.ESQUEMA_PRENDA, esfuerzo: "low", que: "describir esta foto",
    contenido: [imagen(foto), { type: "text", text: "Describe esta prenda para mi ropero." }]
  });
  return r.cuerpo ? [r.status, r.cuerpo] : [200, { prenda: L.limpiarPrenda(r.datos), gasto: r.gasto }];
}
// Lo que se ve en un pin o en una captura (D-148).
async function inspiracion(env, cuerpo) {
  const foto = L.fotoValida(cuerpo);
  if (!foto) return [400, { error: "foto", mensaje: "Esa imagen no se pudo leer." }];
  const r = await preguntar(env, {
    system: L.instruccionesInspiracion(), esquema: L.ESQUEMA_INSPIRACION, esfuerzo: "low", que: "mirar esta imagen",
    contenido: [imagen(foto), { type: "text", text: "¿Qué prendas se ven en esta inspiración?" }]
  });
  return r.cuerpo ? [r.status, r.cuerpo] : [200, { inspiracion: L.limpiarInspiracion(r.datos), gasto: r.gasto }];
}
// "Armar este look con mi ropa": el ropero va primero y queda en caché unos
// minutos (si miras varios pines seguidos, sale más barato).
async function look(env, cuerpo) {
  const e = L.entradaLook(cuerpo);
  if (!e) return [400, { error: "datos", mensaje: "Falta lo que se ve en el pin o tu ropero." }];
  const { texto, refs } = L.textoRopero(e.ropero);
  const r = await preguntar(env, {
    system: L.instruccionesLook(), esquema: L.ESQUEMA_LOOK, esfuerzo: "medium", que: "armar este look",
    contenido: [{ type: "text", text: texto, cache_control: { type: "ephemeral" } }, { type: "text", text: L.textoLook(e.pin) }]
  });
  return r.cuerpo ? [r.status, r.cuerpo] : [200, { look: L.limpiarLook(r.datos, refs, e.pin.prendas.length), gasto: r.gasto }];
}
// "Mi estilo": lo que se repite en tus pines.
async function estilo(env, cuerpo) {
  const e = L.entradaEstilo(cuerpo);
  if (!e) return [400, { error: "datos", mensaje: `Hacen falta al menos ${L.MIN_PINES_ESTILO} pines con ropa.` }];
  const r = await preguntar(env, {
    system: L.instruccionesEstilo(), esquema: L.ESQUEMA_ESTILO, esfuerzo: "low", que: "ver tu estilo",
    contenido: [{ type: "text", text: L.textoEstilo(e.pines) }]
  });
  return r.cuerpo ? [r.status, r.cuerpo] : [200, { estilo: L.limpiarEstilo(r.datos), gasto: r.gasto }];
}

// "¿Qué me pongo hoy?" (D-149): tres outfits solo con tu ropa (el ropero en
// caché, como en el look).
async function outfits(env, cuerpo) {
  const e = L.entradaOutfits(cuerpo);
  if (!e) return [400, { error: "datos", mensaje: "Hace falta tu ropero para armar outfits." }];
  const { texto, refs } = L.textoRopero(e.ropero);
  const r = await preguntar(env, {
    system: L.instruccionesOutfits(e.personas.length > 0), esquema: L.esquemaOutfits(e.personas.length > 0), esfuerzo: "medium", que: "armar tus outfits",
    contenido: [{ type: "text", text: texto, cache_control: { type: "ephemeral" } }, { type: "text", text: L.textoOutfits(e, refs) }]
  });
  return r.cuerpo ? [r.status, r.cuerpo] : [200, Object.assign(L.limpiarOutfits(r.datos, refs, e.personas), { gasto: r.gasto })];
}

// "¿Qué llevo puesto?" (D-180): el ropero y sus láminas primero (en caché: si
// mandas otra foto enseguida, sale más barato) y al final tu foto.
async function puesto(env, cuerpo) {
  const e = L.entradaPuesto(cuerpo);
  if (!e) return [400, { error: "datos", mensaje: "Falta tu foto o tu ropero." }];
  const { texto, refs } = L.textoRopero(e.ropero);
  const ropero = [{ type: "text", text: texto }];
  e.laminas.forEach((l, i) => ropero.push({ type: "text", text: L.textoLamina(l, i, refs) }, imagen(l)));
  ropero[ropero.length - 1].cache_control = { type: "ephemeral" };
  const r = await preguntar(env, {
    system: L.instruccionesPuesto(), esquema: L.ESQUEMA_PUESTO, esfuerzo: "medium", que: "mirar tu foto",
    contenido: ropero.concat([{ type: "text", text: "Esta es mi foto. ¿Qué prendas de mi ropero llevo puestas?" }, imagen(e.foto)])
  });
  return r.cuerpo ? [r.status, r.cuerpo] : [200, Object.assign(L.limpiarPuesto(r.datos, refs), { gasto: r.gasto, costo: r.costo })];
}

// ---- Las fotos de la ropa (D-179) ----
// Con los modelos de la cuenta de Cloudflare del dueño, en el plan gratis: al
// pasarse del cupo da error, nunca cobra. Las fotos pasan de largo, sin
// guardarse. Lo que sale es la prenda sola, con transparencia (webp): el fondo
// lo pone la app.
const TIPOS_FOTO = ["image/jpeg", "image/png", "image/webp"], MAX_RECORTE = 6e6;
const sinFondo = async (env, bytes) => (await env.IMAGES.input(bytes).transform({ segment: "foreground" }).output({ format: "image/webp", quality: 92 })).response();
const conFoto = (h, r, extra) => new Response(r.body, { status: 200, headers: Object.assign({}, h, { "Content-Type": "image/webp", "Cache-Control": "no-store" }, extra || {}) });
// Quitar el fondo: la foto es el cuerpo del pedido, tal cual.
async function recortar(env, request, h, json) {
  if (!env.IMAGES) return json(503, { error: "falta-imagenes", mensaje: "Falta actualizar el puente para las fotos." });
  const tipo = (request.headers.get("Content-Type") || "").split(";")[0].trim().toLowerCase();
  if (!request.body || !TIPOS_FOTO.includes(tipo) || Number(request.headers.get("Content-Length") || 0) > MAX_RECORTE) return json(400, { error: "foto", mensaje: "Esa foto no se pudo leer." });
  try { return conFoto(h, await sinFondo(env, request.body)); }
  catch (e) {
    console.log("Fondo:", e && e.message);
    const [status, error, mensaje] = L.errorImagen(e);
    return json(status, { error, mensaje });
  }
}
// Una foto de tienda con el modelo que toque → los bytes (jpeg).
async function generar(env, p, fotos, calidad, semilla) {
  const f = new FormData();
  f.append("prompt", L.textoTienda(p, fotos.length));
  fotos.forEach((x, i) => f.append(`input_image_${i}`, x, `foto${i}.jpg`));
  f.append("width", String(L.LADO_TIENDA));
  f.append("height", String(L.LADO_TIENDA));
  f.append("seed", String(semilla));
  const r = new Response(f);
  const x = await env.AI.run(L.MODELOS_TIENDA[calidad], { multipart: { body: r.body, contentType: r.headers.get("content-type") } });
  if (!x || typeof x.image !== "string" || x.image.length < 1000) throw new Error("sin imagen");
  return Uint8Array.fromBase64(x.image);
}
// "Como de tienda": llegan la prenda recortada (entera y, si van, dos de
// cerca: con esas conserva el cuello, los bolsillos y las letras) y sus datos.
// Si el filtro del modelo la rechaza (a veces se confunde, sobre todo con la
// etiqueta de la marca, y eso no gasta), prueba de nuevo con otra semilla o con
// el otro modelo (L.ordenTienda).
async function tienda(env, request, h, json, ctx) {
  if (!env.AI || !env.IMAGES) return json(503, { error: "falta-imagenes", mensaje: "Falta actualizar el puente para las fotos." });
  const f = await request.formData().catch(() => null);
  const fotos = f ? f.getAll("foto").filter(x => x && typeof x !== "string" && TIPOS_FOTO.includes(x.type) && x.size > 500 && x.size <= L.MAX_BYTES_TIENDA).slice(0, L.MAX_FOTOS_TIENDA) : [];
  if (!fotos.length) return json(400, { error: "foto", mensaje: "Esa foto no se pudo leer." });
  let datos = null;
  try { datos = JSON.parse(String(f.get("prenda") || "{}")); } catch (e) { datos = null; }
  const p = L.entradaTienda(datos);
  const ahora = Date.now(), clave = claveCupo(ahora);
  const usadas = Number(await env.GASTO.get(clave)) || 0;
  const anotar = n => { const w = env.GASTO.put(clave, String(n), { expirationTtl: 3 * 86400 }).catch(() => {}); if (ctx && ctx.waitUntil) ctx.waitUntil(w); return w; };
  const sinCupo = () => { const [status, error, mensaje] = L.errorImagen("3036"); return json(status, { error, mensaje, vuelve: L.vuelveCupo(ahora) }); };
  const orden = L.ordenTienda(p, usadas);
  if (!orden.length) return sinCupo();
  let bytes = null, falla = null, calidad = orden[0];
  for (const [i, c] of orden.entries()) {
    calidad = c;
    try { bytes = await generar(env, p, fotos, c, p.semilla + i * 101); }
    catch (e) {
      console.log("Tienda:", c, e && e.message);
      falla = L.errorImagen(e);
    }
    if (bytes || falla[1] !== "filtro") break;
  }
  if (!bytes) {
    if (falla[1] === "cupo") { await anotar(L.CUPO_DIA); return sinCupo(); }
    return json(falla[0], { error: falla[1], mensaje: falla[2] });
  }
  const van = usadas + L.NEURONAS[calidad];
  await anotar(van);
  try { return conFoto(h, await sinFondo(env, new Blob([bytes]).stream()), { "X-Calidad": calidad, "X-Quedan": JSON.stringify(L.quedanTienda(van)) }); }
  catch (e) {
    console.log("Tienda (fondo):", e && e.message);
    const [status, error, mensaje] = L.errorImagen(e);
    return json(status, { error, mensaje });
  }
}

// ---- El estilista (D-157) ----
// Conversar: tu ropa (en caché), el contexto del día, cada mensaje de antes (el
// último, en caché: el siguiente mensaje no vuelve a pagar todo) y el nuevo.
async function charla(env, cuerpo) {
  const e = L.entradaCharla(cuerpo);
  if (!e) return [400, { error: "datos", mensaje: "Falta tu mensaje o tu ropero." }];
  const { texto, refs } = L.textoRopero(e.ropero);
  const b = L.bloquesCharla(e, refs);
  const turnos = b.turnos.map((t, i) => Object.assign({ type: "text", text: t }, i === b.turnos.length - 1 ? { cache_control: { type: "ephemeral" } } : {}));
  const r = await preguntar(env, {
    system: L.instruccionesCharla(e.personas.length > 0), esquema: L.esquemaCharla(e.personas.length > 0), esfuerzo: "medium", que: "contestarte",
    contenido: [{ type: "text", text: texto, cache_control: { type: "ephemeral" } }, { type: "text", text: b.contexto }].concat(turnos, [{ type: "text", text: b.mensaje }])
  });
  return r.cuerpo ? [r.status, r.cuerpo] : [200, Object.assign(L.limpiarCharla(r.datos, refs, e), { gasto: r.gasto })];
}
// "¿Qué opinas?" de un outfit que armaste.
async function opinar(env, cuerpo) {
  const e = L.entradaOpinar(cuerpo);
  if (!e) return [400, { error: "datos", mensaje: "Falta el outfit (al menos 2 prendas tuyas)." }];
  const { texto, refs } = L.textoRopero(e.ropero);
  const r = await preguntar(env, {
    system: L.instruccionesOpinar(), esquema: L.ESQUEMA_OPINAR, esfuerzo: "medium", que: "opinar de tu outfit",
    contenido: [{ type: "text", text: texto, cache_control: { type: "ephemeral" } }, { type: "text", text: L.textoOpinar(e, refs) }]
  });
  return r.cuerpo ? [r.status, r.cuerpo] : [200, Object.assign(L.limpiarOpinar(r.datos, refs, e), { gasto: r.gasto })];
}
// El repaso de todo tu ropero: con más esfuerzo (es una vez de tanto en tanto).
async function opinion(env, cuerpo) {
  const e = L.entradaOpinion(cuerpo);
  if (!e) return [400, { error: "datos", mensaje: "Hacen falta al menos 3 prendas en tu ropero." }];
  const { texto, refs } = L.textoRopero(e.ropero);
  const r = await preguntar(env, {
    system: L.instruccionesOpinion(), esquema: L.ESQUEMA_OPINION, esfuerzo: "high", que: "repasar tu ropero",
    contenido: [{ type: "text", text: texto }, { type: "text", text: L.textoOpinion(e) }]
  });
  return r.cuerpo ? [r.status, r.cuerpo] : [200, Object.assign(L.limpiarOpinion(r.datos, refs, e), { gasto: r.gasto })];
}

// ---- Buscar en internet (los perfumes, D-170, las personas, D-182, y las prendas, D-184) ----
// La IA busca (web_search, y si hace falta abre la página con web_fetch) y al
// final llama a su herramienta (guardar_ficha, guardar_estilo o
// guardar_catalogo; estricta: siempre con el esquema). Si el servidor pausa la búsqueda (pause_turn), se
// le devuelve tal cual para que siga. → { ficha, contenido, usd, ia } (lo que
// costó, palabras y búsquedas, todavía sin sumar al mes) o { status, cuerpo }.
async function buscar(env, { system, texto, busquedas, herramienta, que, sinFicha }) {
  const g = await estadoGasto(env);
  if (g.usd >= g.tope) return { status: 402, cuerpo: { error: "tope", mensaje: `Llegaste al tope del mes (US$ ${g.tope}). La IA vuelve el mes que viene, o sube el tope en Ajustes de Ropa.`, gasto: g } };
  const ia = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY });
  const messages = [{ role: "user", content: texto }];
  let usd = 0, r = null, ficha = null, contenido = [], basica = false;
  const crear = () => ia.beta.messages.create({
    model: env.MODELO,
    max_tokens: 16000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    system,
    output_config: { effort: "low" },
    tools: busquedas(basica).concat([herramienta]),
    tool_choice: { type: "auto" },
    messages
  });
  for (let vuelta = 0; vuelta < 4 && !ficha; vuelta++) {
    try {
      try { r = await crear(); }
      catch (err) {
        // Un modelo de antes no conoce las búsquedas de ahora (400, no cuesta):
        // una vez más con las de antes. Solo al empezar (no a mitad de una búsqueda).
        if (basica || vuelta > 0 || !(err instanceof Anthropic.BadRequestError) || /credit|balance|billing/i.test(err.message || "")) throw err;
        console.log("IA: búsqueda básica:", err.message);
        basica = true;
        r = await crear();
      }
    } catch (err) {
      const [status, error, mensaje] = errorIA(err, que);
      console.log("IA:", err && err.status, err && err.message);
      const gasto = usd > 0 ? await sumarGasto(env, usd) : undefined;
      return { status, cuerpo: Object.assign({ error, mensaje }, gasto ? { gasto } : {}) };
    }
    usd += L.costo(r.usage);
    contenido = contenido.concat(r.content || []);
    const uso = (r.content || []).find(b => b && b.type === "tool_use" && b.name === herramienta.name);
    if (uso) ficha = uso.input;
    else if (r.stop_reason === "pause_turn") messages.push({ role: "assistant", content: r.content });
    else break;
  }
  if (r && r.stop_reason === "refusal") return { status: 422, cuerpo: { error: "rechazo", mensaje: `La IA no quiso ${que}.`, gasto: await sumarGasto(env, usd) } };
  if (!ficha || typeof ficha !== "object") return { status: 502, cuerpo: { error: "respuesta", mensaje: sinFicha, gasto: await sumarGasto(env, usd) } };
  return { ficha, contenido, usd, ia };
}
// ---- Perfumes (D-170): sus datos por el nombre ----
const buscarPerfume = (env, e) => buscar(env, {
  system: L.instruccionesPerfume(), texto: L.textoPerfume(e), busquedas: L.herramientasBusqueda, herramienta: L.herramientaFicha(), que: "buscar ese perfume", sinFicha: "La IA no pudo armar la ficha. Intenta de nuevo."
});
// ---- Personas que me inspiran (D-182): cómo se viste alguien ----
// Por su nombre (lo que la IA sabe y, si hace falta, lo que encuentra en
// internet), por fotos de sus outfits (solo la ropa) o por lo que cuentas.
async function persona(env, cuerpo) {
  const e = L.entradaPersona(cuerpo);
  if (!e) return [400, { error: "datos", mensaje: "Escribe su nombre o sube fotos de sus outfits." }];
  if (e.modo === "nombre") {
    const r = await buscar(env, {
      system: L.instruccionesPersona("nombre"), texto: L.textoPersona(e), busquedas: L.herramientasPersona, herramienta: L.herramientaEstilo(), que: "decir cómo se viste", sinFicha: "La IA no pudo decir cómo se viste. Intenta de nuevo."
    });
    if (r.cuerpo) return [r.status, r.cuerpo];
    return [200, { persona: L.limpiarPersona(r.ficha), gasto: await sumarGasto(env, r.usd), costo: L.redondo(r.usd) }];
  }
  const r = await preguntar(env, {
    system: L.instruccionesPersona(e.modo), esquema: L.ESQUEMA_PERSONA, esfuerzo: "low", que: "decir cómo se viste",
    contenido: e.fotos.map(imagen).concat([{ type: "text", text: L.textoPersona(e) }])
  });
  return r.cuerpo ? [r.status, r.cuerpo] : [200, { persona: L.limpiarPersona(r.datos), gasto: r.gasto, costo: r.costo }];
}
// Los bytes de una imagen → base64 (de a pedazos: una foto grande no entra de una).
function aBase64(buf) {
  const b = new Uint8Array(buf);
  if (typeof b.toBase64 === "function") return b.toBase64();
  let s = "";
  for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000));
  return btoa(s);
}
// ---- La foto del frasco (D-171): solo la de ESTE perfume, y revisada ----
// Las que se prueban, en orden: la de su ficha de Fragrantica (de este perfume:
// la marca y el nombre en la dirección), la imagen principal (og:image) de
// sus páginas y la que vio la IA. Cada una, antes de usarla, la mira la IA
// ("¿es el frasco de este perfume?", unos 0,3 centavos); hasta 3. Si ninguna
// pasa, sin foto: mejor ninguna que la de otro perfume.
const MAX_FOTO_PERFUME = 3e6;
// ms: hasta cuánto se espera (si no, sin límite); de: la página de donde sale.
async function bajar(url, accept, ms, de) {
  try { return await fetch(url, Object.assign({ headers: Object.assign({ Accept: accept }, NAVEGADOR, de ? { Referer: de } : {}), redirect: "follow" }, ms ? { signal: AbortSignal.timeout(ms) } : {})); } catch (e) { return null; }
}
// Una imagen → { tipo, datos (base64), url } o null (no es jpeg, png ni webp, o es muy chica o muy grande).
async function bajarImagen(url) {
  const r = await bajar(url, "image/jpeg,image/png,image/webp;q=0.9,*/*;q=0.1");
  if (!r || !r.ok) return null;
  const tipo = (r.headers.get("Content-Type") || "").split(";")[0].trim().toLowerCase();
  if (!["image/jpeg", "image/png", "image/webp"].includes(tipo) || Number(r.headers.get("Content-Length") || 0) > MAX_FOTO_PERFUME) return null;
  const buf = await r.arrayBuffer().catch(() => null);
  if (!buf || buf.byteLength < 500 || buf.byteLength > MAX_FOTO_PERFUME) return null;
  return { tipo, datos: aBase64(buf), url };
}
// La imagen principal de una página (og:image), o "".
async function imagenDe(url) {
  const r = await bajar(url, "text/html,application/xhtml+xml;q=0.9,*/*;q=0.5");
  if (!r || !r.ok || !/html/i.test(r.headers.get("Content-Type") || "")) return "";
  const html = await r.text().catch(() => "");
  return L.imagenDePagina(html, url);
}
// ¿Es el frasco de este perfume? → { es, usd, fallo }
async function esElFrasco(env, ia, foto, p) {
  try {
    const r = await ia.beta.messages.create({
      model: env.MODELO,
      max_tokens: 2000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      system: L.instruccionesFoto(),
      output_config: { effort: "low", format: { type: "json_schema", schema: L.ESQUEMA_FOTO } },
      messages: [{ role: "user", content: [{ type: "image", source: { type: "base64", media_type: foto.tipo, data: foto.datos } }, { type: "text", text: L.textoFoto(p) }] }]
    });
    const textos = (r.content || []).filter(b => b.type === "text");
    let d = null;
    try { d = JSON.parse(textos.length ? textos[textos.length - 1].text : ""); } catch (e) { d = null; }
    return { es: !!(d && d.es === true && r.stop_reason !== "refusal"), usd: L.costo(r.usage) };
  } catch (e) {
    console.log("IA (foto):", e && e.status, e && e.message);
    return { es: false, usd: 0, fallo: true };
  }
}
// → { foto ({ tipo, datos, url }) o null, usd (lo que costó revisarlas) }
async function fotoPerfume(env, ia, p, urls) {
  let usd = 0, revisadas = 0, parar = false;
  const vistas = new Set();
  const probar = async url => {
    if (!url || vistas.has(url) || parar || revisadas >= 3) return null;
    vistas.add(url);
    const f = await bajarImagen(url);
    if (!f) return null;
    revisadas++;
    const c = await esElFrasco(env, ia, f, p);
    usd += c.usd;
    if (c.fallo) parar = true;
    return c.es ? f : null;
  };
  for (const u of L.imagenesPerfume(p, urls)) { const f = await probar(u); if (f) return { foto: f, usd }; }
  for (const pag of L.paginasPerfume(p, urls)) {
    if (parar || revisadas >= 3) break;
    const f = await probar(await imagenDe(pag));
    if (f) return { foto: f, usd };
  }
  const f = await probar(p.imagenUrl);
  return { foto: f, usd };
}
async function perfume(env, cuerpo) {
  const e = L.entradaPerfume(cuerpo);
  if (!e) return [400, { error: "datos", mensaje: "Escribe el nombre del perfume." }];
  const r = await buscarPerfume(env, e);
  if (r.cuerpo) return [r.status, r.cuerpo];
  const p = L.limpiarPerfume(r.ficha);
  if (!p.encontrado) return [404, { error: "no-encontrado", mensaje: `No encontré «${e.nombre}» en internet. Revisa cómo se escribe (y la marca) o llénalo a mano.`, gasto: await sumarGasto(env, r.usd), costo: L.redondo(r.usd) }];
  const urls = L.urlsDe(r.contenido);
  // Lo gastado se suma después, junto con lo de revisar la foto.
  const f = await fotoPerfume(env, r.ia, p, urls).catch(() => ({ foto: null, usd: 0 }));
  const usd = r.usd + f.usd;
  return [200, { perfume: p, fuentes: L.fuentesPerfume(p, urls), foto: f.foto, gasto: await sumarGasto(env, usd), costo: L.redondo(usd) }];
}

// ---- Una prenda en el catálogo de su tienda (D-184) ----
// La IA busca qué producto es (por el código de la etiqueta o por lo que se
// ve); el puente trae las fotos de su página; y la IA las compara con la de la
// prenda y dice cuál sirve para el ropero. Solo se ofrece lo que salió en la
// búsqueda y ella miró. Si una tienda no deja leer su página, esa opción va sin
// foto, con su link. Nada se guarda aquí.
const MAX_PAGINA = 1.5e6, MAX_FOTO_TIENDA = 5e6, LADO_MIRAR = 512, LADO_CATALOGO = 1000;
// Lo que no se va a leer se suelta (cada respuesta abierta ocupa una conexión).
const soltar = r => { if (r && r.body) r.body.cancel().catch(() => {}); return null; };
// El comienzo de una página (alcanza: los datos del producto van arriba).
async function leerHasta(r, max) {
  if (!r.body) return "";
  const lector = r.body.getReader(), d = new TextDecoder();
  let t = "", n = 0;
  try {
    while (n < max) {
      const { done, value } = await lector.read();
      if (done) break;
      n += value.byteLength;
      t += d.decode(value, { stream: true });
    }
  } catch (e) { /* se cortó: con lo que llegó */ }
  lector.cancel().catch(() => {});
  return t;
}
// Más chica y sobre blanco (con Cloudflare Images); si no se puede, tal cual.
async function achicar(env, f, lado) {
  if (env.IMAGES) {
    try {
      const r = (await env.IMAGES.input(new Blob([f.bytes]).stream()).transform({ width: lado, height: lado, fit: "scale-down", background: "#ffffff" }).output({ format: "image/jpeg", quality: 84 })).response();
      const b = await r.arrayBuffer();
      if (b.byteLength > 500) return { tipo: "image/jpeg", imagen: aBase64(b) };
    } catch (e) { console.log("Catálogo (foto):", e && e.message); }
  }
  return f.bytes.byteLength <= 1.2e6 ? { tipo: f.tipo, imagen: aBase64(f.bytes) } : null;
}
async function fotoDeTienda(url, de) {
  const r = await bajar(url, "image/jpeg,image/png,image/webp;q=0.9,*/*;q=0.1", 8000, de);
  if (!r || !r.ok) return soltar(r);
  const tipo = (r.headers.get("Content-Type") || "").split(";")[0].trim().toLowerCase();
  if (!TIPOS_FOTO.includes(tipo) || Number(r.headers.get("Content-Length") || 0) > MAX_FOTO_TIENDA) return soltar(r);
  const bytes = await r.arrayBuffer().catch(() => null);
  return bytes && bytes.byteLength > 1500 && bytes.byteLength <= MAX_FOTO_TIENDA ? { tipo, bytes } : null;
}
// Las fotos de una opción: de su página (o de otra tienda que la vende) y, si
// no hay, la que vio la IA. Hasta max.
async function fotosDeOpcion(o, max) {
  const traer = async (urls, de) => (await Promise.all(urls.slice(0, max).map(u => fotoDeTienda(u, de)))).filter(Boolean);
  for (const pag of o.paginas) {
    const r = await bajar(pag, "text/html,application/xhtml+xml;q=0.9,*/*;q=0.5", 9000);
    if (!r || !r.ok || !/html/i.test(r.headers.get("Content-Type") || "")) { soltar(r); continue; }
    const fotos = await traer(L.fotosDePagina(await leerHasta(r, MAX_PAGINA), pag), `${new URL(pag).origin}/`);
    if (fotos.length) return fotos;
  }
  return o.imagenUrl ? traer([o.imagenUrl], `${new URL(o.url).origin}/`) : [];
}
// ¿Cuál es la misma, y qué foto sirve? → { datos (o null), usd }
async function comparar(env, ia, e, opciones, chicas) {
  const contenido = e.foto ? [{ type: "text", text: "La prenda de la persona:" }, imagen(e.foto)] : [];
  opciones.forEach((o, i) => {
    if (!chicas[i].length) return;
    contenido.push({ type: "text", text: L.textoOpcion(o, i) });
    chicas[i].forEach((f, k) => contenido.push({ type: "text", text: `${L.nombreFotoOpcion(i, k)}:` }, imagen(f)));
  });
  contenido.push({ type: "text", text: L.textoComparar(e) });
  try {
    const r = await ia.beta.messages.create({
      model: env.MODELO,
      max_tokens: 4000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      system: L.instruccionesComparar(),
      output_config: { effort: "low", format: { type: "json_schema", schema: L.ESQUEMA_COMPARAR } },
      messages: [{ role: "user", content: contenido }]
    });
    const textos = (r.content || []).filter(b => b.type === "text");
    let datos = null;
    try { datos = r.stop_reason === "refusal" ? null : JSON.parse(textos.length ? textos[textos.length - 1].text : ""); } catch (x) { datos = null; }
    return { datos, usd: L.costo(r.usage) };
  } catch (x) {
    console.log("IA (catálogo):", x && x.status, x && x.message);
    return { datos: null, usd: 0 };
  }
}
async function catalogo(env, cuerpo) {
  const e = L.entradaCatalogo(cuerpo);
  if (!e) return [400, { error: "datos", mensaje: "Hace falta la foto de la prenda o el código de su etiqueta." }];
  const r = await buscar(env, {
    system: L.instruccionesCatalogo(), texto: [e.foto, e.etiqueta].filter(Boolean).map(imagen).concat([{ type: "text", text: L.textoCatalogo(e) }]),
    busquedas: L.herramientasCatalogo, herramienta: L.herramientaCatalogo(), que: "buscar esa prenda", sinFicha: "La IA no pudo terminar la búsqueda. Intenta de nuevo."
  });
  if (r.cuerpo) return [r.status, r.cuerpo];
  const c = L.limpiarCatalogo(r.ficha, L.urlsDe(r.contenido), e), n = c.opciones.length;
  // Con pocas opciones, más fotos de cada una (así aparece la de la prenda sola).
  const fotos = await Promise.all(c.opciones.map(o => fotosDeOpcion(o, n === 1 ? 6 : n === 2 ? 4 : 3).catch(() => [])));
  const chicas = await Promise.all(fotos.map(fs => Promise.all(fs.map(f => achicar(env, f, LADO_MIRAR)))));
  // Una que no se pudo achicar no se le muestra a la IA (ni se ofrece).
  chicas.forEach((cs, i) => { fotos[i] = fotos[i].filter((f, k) => cs[k]); chicas[i] = cs.filter(Boolean); });
  const cuantas = chicas.map(cs => cs.length);
  let usd = r.usd, ve = null;
  if (cuantas.some(Boolean)) {
    const x = await comparar(env, r.ia, e, c.opciones, chicas);
    usd += x.usd;
    ve = x.datos;
  }
  ve = L.limpiarComparar(ve, cuantas);
  const opciones = await Promise.all(c.opciones.map(async (o, i) => {
    const f = ve[i].es !== "otra" || o.exacta ? fotos[i][ve[i].foto] : null;
    return { nombre: o.nombre, color: o.color, codigo: o.codigo, tela: o.tela, tienda: o.tienda, url: o.url, exacta: o.exacta, es: ve[i].es, porque: ve[i].porque, sola: ve[i].sola, foto: f ? await achicar(env, f, LADO_CATALOGO) : null };
  }));
  return [200, { marca: c.marca, codigo: c.codigo, opciones: L.ordenarCatalogo(opciones), nota: c.nota, gasto: await sumarGasto(env, usd), costo: L.redondo(usd) }];
}

// ---- Latidos (D-162) ----
// El iPhone (Safari) corta un pedido si no le llega nada en 60 segundos, y la
// IA puede tardar más (el repaso del ropero, con esfuerzo alto). Con
// ?latidos=1, el puente contesta enseguida (200) y, mientras la IA piensa,
// manda un espacio cada 10 segundos (al JSON no le molesta); al final, el
// JSON: lo de siempre o, si no se pudo, { error, mensaje, status } (la app lo
// entiende igual). Sin ?latidos, como antes (la app de antes sigue andando).
const LATIDO_MS = 10000;
function conLatidos(trabajo, h, ctx, cada) {
  const { readable, writable } = new TransformStream();
  const w = writable.getWriter();
  const enc = new TextEncoder();
  const escribir = t => w.write(enc.encode(t)).catch(() => {});   // si te fuiste, no pasa nada
  const latido = setInterval(() => { escribir(" "); }, cada || LATIDO_MS);
  const fin = Promise.resolve(trabajo)
    .then(([status, cuerpo]) => (status >= 400 ? Object.assign({ status }, cuerpo) : cuerpo))
    .catch(e => { console.log("Puente:", e && e.message); return { status: 500, error: "puente", mensaje: "El puente tuvo un problema. Intenta de nuevo." }; })
    .then(async c => {
      clearInterval(latido);
      await escribir(JSON.stringify(c));
      await w.close().catch(() => {});
    });
  if (ctx && typeof ctx.waitUntil === "function") ctx.waitUntil(fin);
  return new Response(readable, { status: 200, headers: Object.assign({}, h, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store, no-transform" }) });
}

// ---- Pinterest (solo lectura) ----
// Pide algo a Pinterest; si falla (a veces da 404 un rato), reintenta.
// Pinterest le contesta "Forbidden" (403) al puente si no se presenta como un
// navegador: probado desde Cloudflare el 2026-11-26 (D-168), sin User-Agent dio
// 403 en el RSS del tablero, en el del perfil y en el oEmbed de un pin; con el
// de Safari del iPhone, el RSS dio 200. Por eso todo lo de Pinterest va así.
const NAVEGADOR = {
  "User-Agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1",
  "Accept-Language": "es-ES,es;q=0.9,en;q=0.8"
};
async function traer(url, intentos) {
  let r = null;
  for (let i = 0; i < (intentos || 3); i++) {
    try { r = await fetch(url, { headers: Object.assign({ Accept: "application/rss+xml, application/xml;q=0.9, application/json;q=0.9, image/*;q=0.8, */*;q=0.7" }, NAVEGADOR) }); } catch (e) { r = null; }
    if (r && r.ok) return r;
    if (r && r.status !== 404 && r.status !== 429 && r.status < 500) return r;
    await new Promise(res => setTimeout(res, 500 * (i + 1)));
  }
  return r;
}
// Un link (o lo que pegó el iPhone) → { tipo, … }, siguiendo el link corto.
// Si el link corto no lleva a Pinterest: { tipo: "corto-fallo", status } (lo
// último que contestó, para decir qué pasó).
async function entender(texto) {
  const l = P.leerLink(texto);
  if (!l || l.tipo !== "corto") return l;
  let status = 0;
  const fin = await P.resolverCorto(l.url, async u => {
    const r = await fetch(u, { redirect: "manual", headers: NAVEGADOR });
    status = r.status;
    return { status: r.status, location: r.headers.get("Location") };
  }).catch(() => null);
  return fin || { tipo: "corto-fallo", status };
}
// Lo que pasó con el tablero, en palabras (D-164: antes todo decía "revisa que
// sea público", aunque fuera otra cosa). detalle: { paso, status }.
const SUBE = "Mientras, sube capturas de tus pines con el + o pídele ideas a tu estilista.";
async function tablero(cuerpo) {
  const c = cuerpo || {};
  const l = c.link ? await entender(c.link) : P.leerLink(`${c.usuario || ""}/${c.tablero || ""}`);
  if (l && l.tipo === "pin") return [400, { error: "es-pin", mensaje: "Ese link es de un pin, no de un tablero: abre el tablero y copia su link." }];
  if (l && l.tipo === "perfil") return [400, { error: "perfil", mensaje: "Ese link es de tu perfil: abre el tablero y copia su link." }];
  if (l && l.tipo === "corto-fallo") return [400, { error: "corto", mensaje: `No pude abrir ese link corto de Pinterest${l.status ? ` (respondió ${l.status})` : ""}. Prueba con el link largo: abre el tablero en Pinterest desde el navegador y copia la dirección (pinterest.com/tu-usuario/tu-tablero).`, detalle: { paso: "corto", status: l.status } }];
  if (!l || l.tipo !== "tablero") return [400, { error: "link", mensaje: "No entendí ese link. En Pinterest, abre el tablero › Compartir › Copiar link, y pégalo aquí." }];
  const r = await traer(P.urlRss(l.usuario, l.tablero));
  const xml = r && r.ok ? await r.text() : "";
  if (!/<rss[\s>]/i.test(xml)) {
    const status = r ? r.status : 0;
    const detalle = { paso: "rss", status };
    if (!r) return [502, { error: "pinterest-red", mensaje: `No pude llegar a Pinterest. Intenta de nuevo en un rato. ${SUBE}`, detalle }];
    if (status === 404) return [404, { error: "tablero", mensaje: `Pinterest dice que el tablero «${l.tablero}» de ${l.usuario} no existe o es secreto. Revisa que sea público (en Pinterest: el tablero › Editar › que no sea secreto) y que el link sea del tablero.`, detalle }];
    if (!r.ok) return [502, { error: "pinterest-bloqueo", mensaje: `Pinterest no dejó leer tu tablero desde el puente (respondió ${status}). ${SUBE}`, detalle }];
    return [502, { error: "pinterest-raro", mensaje: `Pinterest contestó algo que no es tu tablero (puede que esté pidiendo comprobar que no es un robot). ${SUBE}`, detalle }];
  }
  return [200, { usuario: l.usuario, tablero: l.tablero, titulo: P.tituloRss(xml), pines: P.leerRss(xml, 50) }];
}
async function pin(cuerpo) {
  const l = await entender((cuerpo || {}).link);
  if (l && l.tipo === "tablero") return [400, { error: "es-tablero", mensaje: "Ese link es de un tablero: conéctalo en Ajustes de Ropa." }];
  if (!l || l.tipo !== "pin") return [400, { error: "link", mensaje: "No entendí ese link. En Pinterest, abre el pin › Compartir › Copiar link, y pégalo aquí." }];
  const r = await traer(P.urlOembed(l.id));
  const datos = r && r.ok ? P.pinDeOembed(l.id, await r.json().catch(() => null)) : null;
  if (!datos) return [404, { error: "pin", mensaje: "No pude leer ese pin. Si es de un tablero secreto, guarda una captura y súbela." }];
  return [200, { pin: datos }];
}
// La imagen de un pin para el teléfono (que no la puede leer directo): la de
// 736 px o, si no está, una más chica. Pasa tal cual, sin guardarse.
async function imagenPin(cuerpo, h) {
  const url = String((cuerpo || {}).url || "");
  if (!P.imagenValida(url)) return null;
  for (const u of [url].concat(P.imagenesPosibles(url).filter(x => x !== url))) {
    const r = await traer(u, 2);
    if (!r || !r.ok) continue;
    const tipo = (r.headers.get("Content-Type") || "").split(";")[0].trim().toLowerCase();
    if (!P.TIPOS_IMAGEN.includes(tipo) || Number(r.headers.get("Content-Length") || 0) > P.MAX_IMAGEN) return null;
    return new Response(r.body, { status: 200, headers: Object.assign({}, h, { "Content-Type": tipo, "Cache-Control": "private, max-age=86400" }) });
  }
  return null;
}

export default {
  async fetch(request, env, ctx) {
    const h = L.cors(request.headers.get("Origin") || "", env.ORIGENES);
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: h });
    const json = (status, cuerpo) => new Response(JSON.stringify(cuerpo), { status, headers: Object.assign({}, h, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }) });
    const url = new URL(request.url);
    const ruta = url.pathname.replace(/\/+$/, "") || "/";
    const post = request.method === "POST";
    const leer = () => request.json().catch(() => ({}));
    try {
      const token = (request.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
      const v = await L.verificarToken(token, await llaves(), env.FIREBASE_PROJECT, Math.floor(Date.now() / 1000), crypto.subtle);
      if (!v.ok) return json(401, { error: "sesion", mensaje: "Vuelve a iniciar sesión en Manolo." });
      const dueno = L.permitido(v.uid, env.USUARIOS);
      if (ruta === "/quien") return json(200, Object.assign({ permitido: dueno, uid: v.uid, lista: !!(env.ANTHROPIC_API_KEY && env.MODELO), version: VERSION }, dueno && env.GASTO ? { gasto: await estadoGasto(env), fotos: await estadoFotos(env) } : {}));
      if (!dueno) return json(403, { error: "permiso", mensaje: "La IA de Manolo es solo para el dueño." });
      // Pinterest no usa la IA ni gasta: funciona aunque falte la clave.
      if (post && ruta === "/pinterest/tablero") return json(...(await tablero(await leer())));
      if (post && ruta === "/pinterest/pin") return json(...(await pin(await leer())));
      if (post && ruta === "/pinterest/imagen") return (await imagenPin(await leer(), h)) || json(404, { error: "imagen", mensaje: "No pude traer esa imagen de Pinterest." });
      if (!env.GASTO) return json(503, { error: "kv", mensaje: "Falta preparar el puente (la cuenta del gasto)." });
      if (ruta === "/gasto" && request.method === "GET") return json(200, { gasto: await estadoGasto(env), fotos: await estadoFotos(env) });
      if (ruta === "/tope" && post) {
        const t = L.topeValido((await leer()).tope);
        if (t == null) return json(400, { error: "tope", mensaje: "El tope va de 1 a 100 dólares." });
        await env.GASTO.put("tope", String(t));
        return json(200, { gasto: await estadoGasto(env) });
      }
      // Las fotos de la ropa (D-179): no gastan del tope ni necesitan la clave.
      if (post && ruta === "/recortar") return await recortar(env, request, h, json);
      if (post && ruta === "/tienda") return await tienda(env, request, h, json, ctx);
      if (!env.ANTHROPIC_API_KEY || !env.MODELO) return json(503, { error: "falta-clave", mensaje: "Falta conectar la IA: la clave va en Cloudflare." });
      const ia = { "/describir": describir, "/inspiracion": inspiracion, "/look": look, "/estilo": estilo, "/outfits": outfits, "/charla": charla, "/opinar": opinar, "/opinion": opinion, "/perfume": perfume, "/libro": libro, "/puesto": puesto, "/persona": persona, "/catalogo": catalogo }[ruta];
      if (post && ia) {
        const cuerpo = await leer();
        if (url.searchParams.get("latidos") === "1") return conLatidos(ia(env, cuerpo), h, ctx, Number(env.LATIDO_MS) || 0);
        return json(...(await ia(env, cuerpo)));
      }
      return json(404, { error: "ruta", mensaje: "No existe." });
    } catch (e) {
      console.log("Puente:", e && e.message);
      return json(500, { error: "puente", mensaje: "El puente tuvo un problema. Intenta de nuevo." });
    }
  }
};
