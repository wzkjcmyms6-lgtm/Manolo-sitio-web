// ---------- Puente de Manolo: la lógica sin red (D-147) ----------
// Revisar el token de Firebase (firma RS256 con las llaves públicas de Google
// y sus datos: proyecto, emisor, vencimiento), quién puede usar la IA, CORS,
// el costo de cada respuesta, el mes y el tope de gasto, y lo que se le pide a
// la IA para describir una prenda (instrucciones, esquema fijo y revisar lo
// que contesta). Sin secretos: la clave de la IA y el modelo viven en
// Cloudflare. Pruebas: tests/puente-logica.test.js.

export const GOOGLE_JWKS = "https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com";

// ---- Token de Firebase ----
function deB64url(s) {
  const b = String(s).replace(/-/g, "+").replace(/_/g, "/");
  const bin = atob(b + "===".slice((b.length + 3) % 4));
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
const texto = bytes => new TextDecoder().decode(bytes);
export function partesJwt(token) {
  const p = String(token || "").split(".");
  if (p.length !== 3 || !p[0] || !p[1] || !p[2]) return null;
  try {
    return {
      header: JSON.parse(texto(deB64url(p[0]))),
      payload: JSON.parse(texto(deB64url(p[1]))),
      firmado: new TextEncoder().encode(`${p[0]}.${p[1]}`),
      firma: deB64url(p[2])
    };
  } catch (e) { return null; }
}
// jwks: { keys: [{ kid, kty, n, e, alg }] }; ahora en segundos; subtle: crypto.subtle.
// → { ok: true, uid } o { ok: false, motivo }
export async function verificarToken(token, jwks, proyecto, ahora, subtle) {
  const t = partesJwt(token);
  if (!t) return { ok: false, motivo: "formato" };
  if (t.header.alg !== "RS256") return { ok: false, motivo: "algoritmo" };
  const jwk = ((jwks && jwks.keys) || []).find(k => k.kid === t.header.kid);
  if (!jwk) return { ok: false, motivo: "llave" };
  let bien = false;
  try {
    const llave = await subtle.importKey("jwk", { kty: jwk.kty, n: jwk.n, e: jwk.e, alg: "RS256", ext: true }, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
    bien = await subtle.verify("RSASSA-PKCS1-v1_5", llave, t.firma, t.firmado);
  } catch (e) { bien = false; }
  if (!bien) return { ok: false, motivo: "firma" };
  const p = t.payload;
  if (!proyecto || p.aud !== proyecto || p.iss !== `https://securetoken.google.com/${proyecto}`) return { ok: false, motivo: "proyecto" };
  if (!(typeof p.exp === "number" && p.exp > ahora)) return { ok: false, motivo: "vencido" };
  if (!(typeof p.iat === "number" && p.iat <= ahora + 300)) return { ok: false, motivo: "fecha" };
  if (typeof p.auth_time === "number" && p.auth_time > ahora + 300) return { ok: false, motivo: "fecha" };
  if (typeof p.sub !== "string" || !p.sub || p.sub.length > 128) return { ok: false, motivo: "usuario" };
  return { ok: true, uid: p.sub };
}
// lista: "uid1, uid2" (en Cloudflare, no en el repo).
export const permitido = (uid, lista) => !!uid && String(lista || "").split(",").map(s => s.trim()).filter(Boolean).includes(uid);

// ---- CORS: solo el sitio de Manolo (y la compu del que prueba) ----
export function cors(origen, permitidos) {
  const lista = String(permitidos || "").split(",").map(s => s.trim()).filter(Boolean);
  const ok = lista.includes(origen) || /^http:\/\/localhost(:\d+)?$/.test(origen || "");
  return Object.assign({
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Authorization, Content-Type",
    "Access-Control-Expose-Headers": "X-Calidad, X-Quedan",
    "Access-Control-Max-Age": "86400",
    "Vary": "Origin"
  }, ok ? { "Access-Control-Allow-Origin": origen } : {});
}

// ---- Gasto ----
// precios: { entrada, salida, cacheLeer, cacheEscribir } en USD por millón de tokens.
export const PRECIOS = { entrada: 4, salida: 20, cacheLeer: 0.2, cacheEscribir: 5, busqueda: 0.01 };
export function costo(usage, precios) {
  const u = usage || {}, p = Object.assign({}, PRECIOS, precios || {});
  const n = x => (typeof x === "number" && isFinite(x) && x > 0 ? x : 0);
  const busquedas = n(u.server_tool_use && u.server_tool_use.web_search_requests);
  return (n(u.input_tokens) * p.entrada + n(u.output_tokens) * p.salida + n(u.cache_read_input_tokens) * p.cacheLeer + n(u.cache_creation_input_tokens) * p.cacheEscribir) / 1e6 + busquedas * p.busqueda;
}
// El mes en Bolivia (UTC−4, sin horario de verano): "2026-11".
export const mesDe = ms => new Date(ms - 4 * 3600e3).toISOString().slice(0, 7);
export const TOPE_INICIAL = 8;
export function topeValido(v) {
  const n = Number(v);
  return isFinite(n) && n >= 1 && n <= 100 ? Math.round(n * 100) / 100 : null;
}
export const redondo = usd => Math.round(usd * 10000) / 10000;

// ---- Describir una prenda ----
// Las mismas listas que js/ropa-motor.js (una prueba revisa que sigan iguales).
export const GRUPOS = {
  arriba: ["Polera", "Polera con cuello", "Camisa", "Blusa", "Chompa", "Chompa con capucha", "Top", "Musculosa"],
  abajo: ["Pantalón", "Jean", "Pantalón de tela", "Short", "Falda", "Buzo", "Leggings"],
  cuerpo: ["Vestido", "Enterizo", "Overol"],
  abrigos: ["Chamarra", "Abrigo", "Saco", "Chaleco", "Rompevientos", "Parka"],
  zapatos: ["Zapatillas", "Zapatos", "Botas", "Botines", "Sandalias", "Mocasines"],
  accesorios: ["Cinturón", "Gorra", "Sombrero", "Bufanda", "Guantes", "Reloj", "Lentes", "Corbata", "Mochila", "Cartera"]
};
export const COLORES = ["negro", "gris-oscuro", "gris", "gris-claro", "blanco", "crema", "beige", "camel", "cafe", "cafe-oscuro", "azul-marino", "azul", "azul-jean", "celeste", "turquesa", "verde", "verde-oscuro", "verde-oliva", "amarillo", "mostaza", "naranja", "rojo", "bordo", "rosado", "fucsia", "lila", "morado", "dorado", "plateado"];
export const ESTAMPADOS = ["liso", "rayas", "cuadros", "puntos", "floral", "estampado", "logo"];
export const ESTILOS = ["casual", "formal", "deportivo", "elegante", "urbano", "clasico"];
export const CLIMAS = ["frio", "templado", "calor"];
// El corte y las mangas (D-154): cada grupo tiene sus cortes; zapatos y
// accesorios, ninguno. Las mangas, solo arriba y cuerpo entero.
export const CORTES = ["pegado", "regular", "suelto", "oversize", "pitillo", "recto", "ancho", "acampanado"];
export const CORTES_DE = {
  arriba: ["pegado", "regular", "suelto", "oversize"],
  abajo: ["pitillo", "pegado", "recto", "ancho", "acampanado"],
  cuerpo: ["pegado", "recto", "suelto", "acampanado"],
  abrigos: ["pegado", "regular", "suelto", "oversize"],
  zapatos: [], accesorios: []
};
export const MANGAS = ["sin", "corta", "larga"];
export const CON_MANGA = ["arriba", "cuerpo"];
const corteDe = (grupo, c) => ((CORTES_DE[grupo] || []).includes(c) ? c : "");
const mangaDe = (grupo, m) => (CON_MANGA.includes(grupo) && MANGAS.includes(m) ? m : "");

export const ESQUEMA_PRENDA = {
  type: "object",
  additionalProperties: false,
  required: ["esPrenda", "varias", "grupo", "tipo", "colores", "estampado", "tela", "corte", "manga", "estilo", "clima", "formalidad", "marca"],
  properties: {
    esPrenda: { type: "boolean", description: "true si la foto muestra ropa, calzado o un accesorio" },
    varias: { type: "boolean", description: "true si en la foto hay más de una prenda" },
    grupo: { type: "string", enum: Object.keys(GRUPOS) },
    tipo: { type: "string", description: "Qué prenda es, en español de Bolivia (usa los nombres de la lista si calzan)" },
    colores: { type: "array", items: { type: "string", enum: COLORES }, description: "De 1 a 3, el principal primero" },
    estampado: { type: "string", enum: ESTAMPADOS },
    tela: { type: "string", description: "Tu mejor suposición en una o dos palabras; vacío si no se nota" },
    corte: { type: "string", enum: ["", ...CORTES], description: "Cómo le queda, de los cortes de su grupo; vacío si no se nota, o en calzado y accesorios" },
    manga: { type: "string", enum: ["", ...MANGAS], description: "Solo arriba y cuerpo entero: sin, corta o larga; vacío en los demás o si no se ve" },
    estilo: { type: "array", items: { type: "string", enum: ESTILOS }, description: "De 1 a 3" },
    clima: { type: "array", items: { type: "string", enum: CLIMAS }, description: "Para qué clima sirve (puede ser más de uno)" },
    formalidad: { type: "integer", description: "1 muy informal (buzo) a 5 muy formal (terno)" },
    marca: { type: "string", description: "Solo si se lee en la foto; si no, vacío" }
  }
};
// Sin el nombre de la app ni de la persona: a la IA solo le llega lo necesario.
const QUIEN = "Eres el asistente de ropa de una app personal";
// Cada prenda llega con su nombre, sin repetir (D-181): "Jean Azul Gap".
const POR_SU_NOMBRE = "Cuando menciones una prenda suya en un texto, llámala por su nombre tal cual (por ejemplo, Jean Azul Gap), nunca por la referencia.";
const TIPOS = () => Object.entries(GRUPOS).map(([g, ts]) => `- ${g}: ${ts.join(", ")}`).join("\n");
const CORTES_TEXTO = "Arriba y abrigos: pegado (ceñido al cuerpo), regular (el corte de siempre), suelto (holgado) u oversize (grande a propósito, hombros caídos). Abajo: pitillo (ajustado hasta el tobillo), pegado (ceñido, slim), recto, ancho o acampanado. Cuerpo entero: pegado, recto, suelto o acampanado.";
const FORMALIDAD = "1 muy informal (buzo, ropa de deporte), 2 informal (polera, jean), 3 intermedio (camisa casual, chino), 4 formal (camisa de vestir, saco), 5 muy formal (terno, vestido de gala)";
export function instruccionesPrenda() {
  const tipos = TIPOS();
  return `${QUIEN}. Te muestran la foto de una prenda, un par de zapatos o un accesorio de la ropa de una persona, y la describes para su ropero.

Reglas:
- Describe solo lo que se ve. No inventes la marca: ponla solo si se lee en la foto.
- grupo y tipo: el tipo en español de Bolivia. Si calza, usa uno de estos (por grupo):
${tipos}
  Si no calza ninguno, escribe el nombre común y corto (por ejemplo "Pantalón cargo").
- colores: de 1 a 3, el principal primero (el que más se ve). El fondo no cuenta.
- tela: tu mejor suposición en una o dos palabras (algodón, jean, lana, cuero, poliéster…); vacío si no se nota.
- corte: cómo le queda. ${CORTES_TEXTO} Calzado y accesorios: vacío. Vacío también si no se nota (por ejemplo, una prenda doblada).
- manga: solo arriba y cuerpo entero: sin (sin mangas o tirantes), corta o larga (tres cuartos cuenta como larga). En los demás grupos, vacío.
- estilo: de 1 a 3. clima: frío (abriga), templado o calor; puede ser más de uno.
- formalidad: ${FORMALIDAD}.
- varias: true si en la foto hay más de una prenda (describe la principal). esPrenda: false si la foto no muestra ropa.`;
}
const obj = x => (x && typeof x === "object" && !Array.isArray(x) ? x : {});
const solo = (v, validos, max) => (Array.isArray(v) ? v : []).filter((y, i, a) => validos.includes(y) && a.indexOf(y) === i).slice(0, max);
const corto = (v, max) => String(v == null ? "" : v).replace(/\s+/g, " ").trim().slice(0, max);
const formal = v => { const f = Math.round(Number(v)); return f >= 1 && f <= 5 ? f : null; };
// Lo que contestó la IA → algo seguro para el formulario (listas válidas, sin repetir).
export function limpiarPrenda(x) {
  const o = obj(x);
  const grupo = GRUPOS[o.grupo] ? o.grupo : "arriba";
  return {
    esPrenda: o.esPrenda !== false,
    varias: o.varias === true,
    grupo,
    tipo: corto(o.tipo, 40) || GRUPOS[grupo][0],
    colores: solo(o.colores, COLORES, 3),
    estampado: ESTAMPADOS.includes(o.estampado) ? o.estampado : "liso",
    tela: corto(o.tela, 40),
    corte: corteDe(grupo, o.corte),
    manga: mangaDe(grupo, o.manga),
    estilo: solo(o.estilo, ESTILOS, 3),
    clima: solo(o.clima, CLIMAS, 3),
    formalidad: formal(o.formalidad),
    marca: corto(o.marca, 40)
  };
}
// La foto que manda Manolo: base64 de una JPEG/PNG/WebP de hasta ~3 MB.
export function fotoValida(cuerpo) {
  const c = cuerpo || {};
  const tipo = ["image/jpeg", "image/png", "image/webp"].includes(c.tipo) ? c.tipo : null;
  const ok = tipo && typeof c.imagen === "string" && c.imagen.length > 100 && c.imagen.length <= 4.2e6 && /^[A-Za-z0-9+/]+=*$/.test(c.imagen.slice(-200));
  return ok ? { tipo, imagen: c.imagen } : null;
}

// ---- Inspiración (D-148): lo que se ve en un pin o en una captura ----
const ESQ_VISTA = {
  type: "object",
  additionalProperties: false,
  required: ["grupo", "tipo", "colores", "estampado", "tela", "detalle"],
  properties: {
    grupo: { type: "string", enum: Object.keys(GRUPOS) },
    tipo: { type: "string", description: "Qué prenda es, en español de Bolivia (de la lista si calza)" },
    colores: { type: "array", items: { type: "string", enum: COLORES }, description: "De 1 a 3, el principal primero" },
    estampado: { type: "string", enum: ESTAMPADOS },
    tela: { type: "string", description: "Tu mejor suposición en una o dos palabras; vacío si no se nota" },
    detalle: { type: "string", description: "El corte o detalle que importa, en pocas palabras (largo, oversize, tiro alto); vacío si nada" }
  }
};
export const ESQUEMA_INSPIRACION = {
  type: "object",
  additionalProperties: false,
  required: ["esRopa", "resumen", "prendas", "estilo", "clima", "formalidad", "ocasion"],
  properties: {
    esRopa: { type: "boolean", description: "true si la imagen muestra ropa (un look, un outfit o una prenda)" },
    resumen: { type: "string", description: "Una frase corta: qué look es" },
    prendas: { type: "array", items: ESQ_VISTA, description: "Cada prenda, calzado o accesorio que se ve, de arriba abajo; como máximo 8" },
    estilo: { type: "array", items: { type: "string", enum: ESTILOS }, description: "De 1 a 3" },
    clima: { type: "array", items: { type: "string", enum: CLIMAS }, description: "Para qué clima sirve (puede ser más de uno)" },
    formalidad: { type: "integer", description: "1 muy informal (buzo) a 5 muy formal (terno)" },
    ocasion: { type: "string", description: "Para qué ocasión sirve, en pocas palabras" }
  }
};
export function instruccionesInspiracion() {
  return `${QUIEN}. Te muestran una imagen de inspiración (un pin de Pinterest o una captura): un look, un outfit armado o una prenda. Dices qué prendas se ven, para que la persona arme algo parecido con su propia ropa.

Reglas:
- Describe solo la ropa, el calzado y los accesorios. No describas a la persona (ni su cuerpo ni su cara).
- prendas: cada prenda que se ve, de arriba abajo (al final los zapatos y los accesorios), como máximo 8. Si hay varios looks, describe el principal.
- grupo y tipo: el tipo en español de Bolivia. Si calza, usa uno de estos (por grupo):
${TIPOS()}
  Si no calza ninguno, escribe el nombre común y corto (por ejemplo "Pantalón cargo").
- colores: de 1 a 3 por prenda, el principal primero.
- detalle: lo que hace especial a esa prenda, en pocas palabras (largo, oversize, tiro alto, cuello alto); vacío si nada.
- resumen: una frase corta que diga qué look es (por ejemplo "Casual de invierno: abrigo camel largo con jean recto").
- estilo: de 1 a 3. clima: frío (abriga), templado o calor; puede ser más de uno.
- formalidad: ${FORMALIDAD}.
- ocasion: para qué sirve, en pocas palabras ("oficina", "salida de noche", "fin de semana").
- esRopa: false si la imagen no muestra ropa; entonces prendas va vacío.`;
}
function limpiarVista(p) {
  const o = obj(p);
  if (!GRUPOS[o.grupo]) return null;
  return {
    grupo: o.grupo,
    tipo: corto(o.tipo, 40) || GRUPOS[o.grupo][0],
    colores: solo(o.colores, COLORES, 3),
    estampado: ESTAMPADOS.includes(o.estampado) ? o.estampado : "liso",
    tela: corto(o.tela, 40),
    detalle: corto(o.detalle, 60)
  };
}
// Lo que contestó la IA (o lo que manda Manolo de un pin) → limpio.
export function limpiarInspiracion(x) {
  const o = obj(x);
  const prendas = o.esRopa === false ? [] : (Array.isArray(o.prendas) ? o.prendas : []).map(limpiarVista).filter(Boolean).slice(0, 8);
  return {
    esRopa: o.esRopa !== false,
    resumen: corto(o.resumen, 160),
    prendas,
    estilo: solo(o.estilo, ESTILOS, 3),
    clima: solo(o.clima, CLIMAS, 3),
    formalidad: formal(o.formalidad),
    ocasion: corto(o.ocasion, 60)
  };
}

// ---- "Armar este look con mi ropa" (D-148) ----
// Manolo manda lo que se ve en el pin y su ropero (sin notas, talla ni precio);
// la IA solo ve referencias cortas (p1, p2…) y el puente las vuelve a los ids.
export const PARECIDOS = ["igual", "parecida", "reemplazo"];
export const ESQUEMA_LOOK = {
  type: "object",
  additionalProperties: false,
  required: ["prendas", "faltan", "consejo"],
  properties: {
    prendas: {
      type: "array",
      description: "Por cada prenda del look que se puede cubrir con su ropa, la suya",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["pin", "ref", "parecido", "porque"],
        properties: {
          pin: { type: "integer", description: "El número de la prenda del look (1, 2, 3…)" },
          ref: { type: "string", description: "La referencia de su prenda (p1, p2…), tal cual" },
          parecido: { type: "string", enum: PARECIDOS },
          porque: { type: "string", description: "Una frase corta" }
        }
      }
    },
    faltan: {
      type: "array",
      description: "Las prendas del look que no se pueden cubrir con su ropa",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["pin", "grupo", "tipo", "colores", "porque"],
        properties: {
          pin: { type: "integer", description: "El número de la prenda del look" },
          grupo: { type: "string", enum: Object.keys(GRUPOS) },
          tipo: { type: "string" },
          colores: { type: "array", items: { type: "string", enum: COLORES } },
          porque: { type: "string", description: "Una frase corta" }
        }
      }
    },
    consejo: { type: "string", description: "Una frase para llevar el look con su ropa" }
  }
};
const ID = /^[A-Za-z0-9_-]{1,64}$/;
function entradaPrenda(p) {
  const o = obj(p);
  if (!ID.test(String(o.id || "")) || !GRUPOS[o.grupo]) return null;
  return {
    id: o.id, nombre: corto(o.nombre, 90), grupo: o.grupo, tipo: corto(o.tipo, 40) || GRUPOS[o.grupo][0], colores: solo(o.colores, COLORES, 3),
    estampado: ESTAMPADOS.includes(o.estampado) ? o.estampado : "", tela: corto(o.tela, 40),
    corte: corteDe(o.grupo, o.corte), manga: mangaDe(o.grupo, o.manga), estilo: solo(o.estilo, ESTILOS, 3),
    clima: solo(o.clima, CLIMAS, 3), formalidad: formal(o.formalidad), marca: corto(o.marca, 40), lavar: o.lavar === true,
    // Las veces que te la pusiste (D-157, solo para el repaso del ropero).
    ...(Number.isInteger(o.veces) && o.veces >= 0 ? { veces: Math.min(o.veces, 9999) } : {})
  };
}
// { pin, ropero } que manda Manolo → limpio, o null si no alcanza.
export const MAX_ROPERO = 600;
export function entradaLook(c) {
  const o = obj(c);
  const pin = limpiarInspiracion(o.pin);
  if (!pin.prendas.length) return null;
  const vistos = new Set();
  const ropero = (Array.isArray(o.ropero) ? o.ropero : []).slice(0, MAX_ROPERO).map(entradaPrenda)
    .filter(p => p && !vistos.has(p.id) && vistos.add(p.id));
  return ropero.length ? { pin, ropero } : null;
}
const nombreCol = id => id.replace(/-/g, " ");
const MANGA_TEXTO = { sin: "sin mangas", corta: "manga corta", larga: "manga larga" };
const lineaVista = (p, i) => `${i + 1}. ${[p.grupo, p.tipo, p.colores.map(nombreCol).join(" y "), p.estampado !== "liso" ? p.estampado : "", p.tela, p.detalle].filter(Boolean).join(" · ")}`;
// El ropero en texto, con referencias cortas → { texto, refs: Map(ref → id) }.
// Con su nombre (D-181: «Jean Azul Gap»), que ya dice qué es y su marca.
export function textoRopero(ropero) {
  const refs = new Map();
  const lineas = ropero.map((p, i) => {
    const ref = `p${i + 1}`;
    refs.set(ref, p.id);
    const nombre = plano(p.nombre), falta = t => (nombre && t && nombre.includes(plano(t)) ? "" : t);
    return `${ref} · ${[p.nombre ? `«${p.nombre}»` : "", p.grupo, falta(p.tipo), p.corte ? `corte ${p.corte}` : "", p.manga ? MANGA_TEXTO[p.manga] : "",
      p.colores.map(nombreCol).join(" y "), p.estampado && p.estampado !== "liso" ? p.estampado : "", p.tela,
      p.estilo.join(", "), p.clima.join(", "), p.formalidad ? `formal ${p.formalidad}` : "", falta(p.marca),
      typeof p.veces === "number" ? (p.veces ? `puesta ${p.veces} ${p.veces === 1 ? "vez" : "veces"}` : "sin usar") : "", p.lavar ? "para lavar" : ""].filter(Boolean).join(" · ")}`;
  });
  return { texto: `La ropa que tengo (cada prenda con su referencia):\n${lineas.join("\n")}`, refs };
}
export function textoLook(pin) {
  const datos = [pin.estilo.length ? `Estilo: ${pin.estilo.join(", ")}.` : "", pin.clima.length ? `Clima: ${pin.clima.join(", ")}.` : "",
    pin.formalidad ? `Formalidad: ${pin.formalidad} de 5.` : "", pin.ocasion ? `Ocasión: ${pin.ocasion}.` : ""].filter(Boolean).join(" ");
  return `El look de inspiración${pin.resumen ? `: ${pin.resumen}` : ""}.${datos ? `\n${datos}` : ""}\nSus prendas:\n${pin.prendas.map(lineaVista).join("\n")}\n\nArma este look con mi ropa.`;
}
export function instruccionesLook() {
  return `${QUIEN}. Te paso un look de inspiración (sus prendas numeradas) y la ropa que tiene la persona (cada prenda con su referencia: p1, p2…). Arma el look más parecido usando SOLO su ropa.

Reglas:
- Para cada prenda del look, elige como máximo una prenda suya, por su referencia. Nunca inventes una referencia ni uses la misma prenda dos veces.
- parecido: "igual" si es prácticamente la misma prenda; "parecida" si cumple el mismo papel con otro detalle o tono; "reemplazo" si no tiene algo así y eliges lo que mejor la reemplaza (dilo en porque).
- Si no tiene nada que sirva para esa prenda, ponla en faltan, con el tipo y el color que harían falta.
- Los accesorios del look son opcionales: si no tiene, ponlos en faltan solo si son clave.
- Que todo combine entre sí: colores, formalidad y clima parecidos. Prefiere la ropa limpia: lo marcado "para lavar" solo si no hay otra igual de buena.
- porque: una frase corta en español. consejo: una frase para llevarlo (cómo combinarlo o qué cuidar).
- ${POR_SU_NOMBRE}`;
}
// Lo que contestó la IA → solo prendas que existen, sin repetir.
// refs: Map(ref → id); n: cuántas prendas tiene el look.
export function limpiarLook(x, refs, n) {
  const o = obj(x);
  const usados = new Set(), cubiertas = new Set();
  const enRango = i => i >= 1 && i <= n;
  const prendas = [];
  (Array.isArray(o.prendas) ? o.prendas : []).forEach(p => {
    const q = obj(p);
    const i = Math.round(Number(q.pin));
    const id = refs.get(String(q.ref || "").trim().toLowerCase());
    if (!enRango(i) || !id || usados.has(id) || cubiertas.has(i)) return;
    usados.add(id); cubiertas.add(i);
    prendas.push({ pin: i, id, parecido: PARECIDOS.includes(q.parecido) ? q.parecido : "parecida", porque: corto(q.porque, 140) });
  });
  const faltan = [];
  (Array.isArray(o.faltan) ? o.faltan : []).forEach(f => {
    const q = obj(f);
    const i = Math.round(Number(q.pin));
    if (!enRango(i) || cubiertas.has(i) || !GRUPOS[q.grupo]) return;
    cubiertas.add(i);
    faltan.push({ pin: i, grupo: q.grupo, tipo: corto(q.tipo, 40) || GRUPOS[q.grupo][0], colores: solo(q.colores, COLORES, 3), porque: corto(q.porque, 140) });
  });
  const orden = (a, b) => a.pin - b.pin;
  return { prendas: prendas.sort(orden), faltan: faltan.sort(orden), consejo: corto(o.consejo, 220) };
}

// ---- "Mi estilo" (D-148): lo que se repite en tus pines ----
export const ESQUEMA_ESTILO = {
  type: "object",
  additionalProperties: false,
  required: ["resumen", "claves", "colores", "prendas"],
  properties: {
    resumen: { type: "string", description: "2 o 3 frases, hablándole de tú, sobre el estilo que se repite en sus pines" },
    claves: { type: "array", items: { type: "string" }, description: "De 3 a 6 rasgos de su estilo, cortos" },
    colores: { type: "array", items: { type: "string", enum: COLORES }, description: "Los colores que más se repiten, como máximo 5" },
    prendas: { type: "array", items: { type: "string" }, description: "Las prendas clave que se repiten, como máximo 6, cortas" }
  }
};
export const MIN_PINES_ESTILO = 3, MAX_PINES_ESTILO = 80;
export function entradaEstilo(c) {
  const pines = (Array.isArray(obj(c).pines) ? obj(c).pines : []).slice(0, MAX_PINES_ESTILO).map(limpiarInspiracion).filter(p => p.esRopa && p.prendas.length);
  return pines.length >= MIN_PINES_ESTILO ? { pines } : null;
}
export function textoEstilo(pines) {
  return `Mis pines de inspiración (lo que se ve en cada uno):\n${pines.map((p, i) => `${i + 1}. ${p.resumen || "Un look"}${p.estilo.length ? ` (${p.estilo.join(", ")})` : ""}: ${p.prendas.map(x => [x.tipo, x.colores.map(nombreCol).join(" y "), x.detalle].filter(Boolean).join(" ")).join("; ")}.`).join("\n")}\n\n¿Cuál es mi estilo?`;
}
export function instruccionesEstilo() {
  return `${QUIEN}. Te paso lo que se ve en los pines de inspiración que guardó una persona. Dile cuál es su estilo: lo que se repite.

Reglas:
- resumen: 2 o 3 frases, hablándole de tú, en español simple y cálido. Concreto: colores, cortes y prendas que se repiten. Sin exagerar ni adular.
- claves: de 3 a 6 rasgos cortos (por ejemplo "colores neutros", "capas", "cortes rectos").
- colores: los que más se repiten, como máximo 5. prendas: las prendas clave que se repiten, como máximo 6, en pocas palabras.
- Habla solo de la ropa, nunca de la persona.`;
}
export function limpiarEstilo(x) {
  const o = obj(x);
  const textos = (v, n, max) => (Array.isArray(v) ? v : []).map(t => corto(t, max)).filter((t, i, a) => t && a.indexOf(t) === i).slice(0, n);
  return { resumen: corto(o.resumen, 600), claves: textos(o.claves, 6, 50), colores: solo(o.colores, COLORES, 5), prendas: textos(o.prendas, 6, 50) };
}

// ---- Outfits del día (D-149) ----
export const ESQUEMA_OUTFITS = {
  type: "object",
  additionalProperties: false,
  required: ["outfits", "nota"],
  properties: {
    outfits: {
      type: "array",
      description: "Cinco outfits distintos, del mejor al menos bueno, solo con su ropa",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["nombre", "prendas", "porque", "capas"],
        properties: {
          nombre: { type: "string", description: "2 a 4 palabras" },
          prendas: { type: "array", items: { type: "string" }, description: "Las referencias de sus prendas (p1, p2…), tal cual" },
          porque: { type: "string", description: "Una frase corta" },
          capas: { type: "string", description: "Cómo llevar las capas ese día, si hace falta; vacío si no" }
        }
      }
    },
    nota: { type: "string", description: "Si le falta algo para este día u ocasión, una frase; vacío si no" }
  }
};
// Con personas que inspiran (D-182): cada outfit dice de quién sale la idea.
const conIdea = item => Object.assign({}, item, {
  required: item.required.concat(["de", "idea"]),
  properties: Object.assign({}, item.properties, {
    de: { type: "array", items: { type: "string" }, description: "De quién sale la idea: su referencia (i1, i2…), tal cual; vacío si de nadie" },
    idea: { type: "string", description: "Qué toma de esa persona, en una frase corta; vacío si de nadie" }
  })
});
export const esquemaOutfits = conPersonas => (!conPersonas ? ESQUEMA_OUTFITS : Object.assign({}, ESQUEMA_OUTFITS, {
  properties: Object.assign({}, ESQUEMA_OUTFITS.properties, { outfits: Object.assign({}, ESQUEMA_OUTFITS.properties.outfits, { items: conIdea(ESQUEMA_OUTFITS.properties.outfits.items) }) })
}));
const NECESIDADES = { base: ["frio", "templado", "calor"], abrigo: ["abrigo", "liviano", ""], lluvia: ["si", "quizas", ""] };
// { ropero, clima (texto), necesidades, ocasion, estilo, recientes, gustan,
// noGustan, evitar, base, personas (D-182: a quién parecerse hoy) } que manda
// Manolo → limpio, o null.
export function entradaOutfits(c) {
  const o = obj(c);
  const vistos = new Set();
  const ropero = (Array.isArray(o.ropero) ? o.ropero : []).slice(0, MAX_ROPERO).map(entradaPrenda)
    .filter(p => p && !p.lavar && !vistos.has(p.id) && vistos.add(p.id));
  if (ropero.length < 2) return null;
  const ids = new Set(ropero.map(p => p.id));
  const lista = (v, max) => [...new Set((Array.isArray(v) ? v : []).filter(id => typeof id === "string" && ids.has(id)))].slice(0, max);
  const combos = (v, max) => (Array.isArray(v) ? v : []).slice(0, max).map(x => lista(x, 8)).filter(x => x.length >= 2);
  const n = obj(o.necesidades);
  const de = (k, v) => (NECESIDADES[k].includes(v) ? v : NECESIDADES[k][NECESIDADES[k].length - 1]);
  return {
    ropero,
    clima: corto(o.clima, 400),
    necesidades: { base: NECESIDADES.base.includes(n.base) ? n.base : "templado", abrigo: de("abrigo", n.abrigo), capas: n.capas === true, lluvia: de("lluvia", n.lluvia), tormenta: n.tormenta === true, nieve: n.nieve === true, viento: n.viento === true, sol: n.sol === true },
    ocasion: corto(o.ocasion, 60) || "Casual",
    estilo: corto(o.estilo, 600),
    recientes: lista(o.recientes, 60),
    gustan: combos(o.gustan, 15),
    noGustan: combos(o.noGustan, 15),
    evitar: combos(o.evitar, 12),
    base: typeof o.base === "string" && ids.has(o.base) ? o.base : null,
    personas: personasDe(o.personas, 4)
  };
}
// El pedido (después del ropero, que va en caché): el día, la ocasión, tu
// estilo y lo que aprendió de ti, todo con las referencias cortas.
export function textoOutfits(e, refs) {
  const refDe = new Map([...refs].map(([r, id]) => [id, r]));
  const rs = ids => ids.map(id => refDe.get(id)).filter(Boolean).join(", ");
  const n = e.necesidades;
  const pide = [`ropa de ${n.base === "frio" ? "frío" : n.base}`,
    n.abrigo === "abrigo" ? "abrigo para el frío" : n.abrigo === "liviano" ? "algo liviano encima" : "sin abrigo",
    n.capas ? "capas (mañana fresca, mediodía más cálido: lo de abajo para el mediodía y el abrigo para la mañana)" : "",
    n.tormenta ? "tormenta" : n.lluvia === "si" ? "lluvia" : n.lluvia === "quizas" ? "quizás llueva" : "",
    n.nieve ? "nieve" : "", n.viento ? "viento fuerte" : "", n.sol ? "sol muy fuerte" : ""].filter(Boolean).join("; ");
  return [
    e.clima ? `El día: ${e.clima}` : "",
    `Lo que pide: ${pide}.`,
    `Ocasión: ${e.ocasion}.`,
    e.estilo ? `Mi estilo: ${e.estilo}` : "",
    e.personas.length ? `${e.personas.length > 1 || e.estilo ? `Hoy quiero una mezcla de cómo se visten estas personas que me inspiran${e.estilo ? " y de mi estilo" : ""}` : "Hoy quiero vestirme como esta persona que me inspira"}, con mi ropa:\n${textoPersonas(e.personas)}` : "",
    e.recientes.length ? `Me puse hace poco (mejor no repetir): ${rs(e.recientes)}.` : "",
    e.gustan.length ? `Combinaciones que me gustaron: ${e.gustan.map(x => `(${rs(x)})`).join("; ")}.` : "",
    e.noGustan.length ? `No me gustaron (no las repitas): ${e.noGustan.map(x => `(${rs(x)})`).join("; ")}.` : "",
    e.evitar.length ? `Ya vi estas (dame otras): ${e.evitar.map(x => `(${rs(x)})`).join("; ")}.` : "",
    e.base ? `Tiene que ir sí o sí: ${refDe.get(e.base)}.` : "",
    "Arma 5 outfits, del mejor al menos bueno."
  ].filter(Boolean).join("\n");
}
export function instruccionesOutfits(conPersonas) {
  return `${QUIEN}. Armas outfits para el día con la ropa que tiene la persona (cada prenda con su referencia: p1, p2…, y su nombre). Usa SOLO su ropa.

Reglas:
- Cada outfit: algo de arriba y algo de abajo (o algo de cuerpo entero), zapatos si tiene, y un abrigo si el día lo pide. Accesorios solo si suman (con sol fuerte, gorra o lentes; no de noche).
- Cinco outfits distintos entre sí (que cambien al menos dos prendas), del mejor al menos bueno: los tres primeros son los que va a ver; los otros, por si pide otra opción. Nunca inventes una referencia ni repitas una prenda.
- El clima manda: con calor, ropa liviana; con frío, abrigo; con capas, lo de abajo para el mediodía y el abrigo para la mañana; con lluvia, zapatos cerrados y, si tiene, algo que no se moje.
- La ocasión manda en qué tan formal. Respeta su estilo.
- Colores que combinen: neutros con uno o dos colores fuertes como mucho; un solo estampado.
- Evita lo que se puso hace poco si hay otra opción igual de buena. No repitas lo que no le gustó ni lo que ya vio.
- Si hay una prenda que tiene que ir, va en todos.
- nombre: 2 a 4 palabras. porque: una frase corta. capas: cómo llevarlas, si hace falta (si no, vacío). nota: si le falta algo para este día (por ejemplo, algo para la lluvia), una frase; si no, vacío.
- ${POR_SU_NOMBRE}${conPersonas ? `
- Quiere vestirse como quien le inspira (i1, i2…): sigue de verdad cómo se viste esa persona (sus prendas, colores, cortes y trucos), siempre con la ropa que tiene. El clima y la ocasión mandan igual. Si es una mezcla, que haya outfits de cada una y alguno que las combine.
- de: de quién sale la idea de ese outfit (i1, i2…). idea: qué toma de esa persona, en una frase corta y concreta ("polera blanca lisa con jean recto y botines, lo que más repite"); sin su nombre. Nunca escribas i1, i2… en un texto. Si con su ropa no alcanza para parecerse, haz lo más cercano y di en nota qué prenda le ayudaría más.` : ""}`;
}
// Lo que contestó la IA → con tus ids (lo completo lo revisa la app).
// personas: las que mandó Manolo (D-182), para decir de quién sale cada uno.
export function limpiarOutfits(x, refs, personas) {
  const o = obj(x);
  const outfits = (Array.isArray(o.outfits) ? o.outfits : []).slice(0, 6).map(f => {
    const q = obj(f);
    const ids = [...new Set((Array.isArray(q.prendas) ? q.prendas : []).map(r => refs.get(String(r || "").trim().toLowerCase())).filter(Boolean))].slice(0, 8);
    return ids.length >= 2 ? Object.assign({ nombre: corto(q.nombre, 40), prendas: ids, porque: corto(q.porque, 200), capas: corto(q.capas, 160) }, ideaDe(q, personas)) : null;
  }).filter(Boolean);
  return { outfits, nota: corto(o.nota, 200) };
}

// ======== La prenda en el catálogo de su tienda (D-184, versión 15) ========
// El dueño quiere que, si la prenda es conocida o le puso la marca, la IA
// busque cómo se ve en el catálogo de esa tienda. Con el código de la etiqueta
// de adentro sale la exacta (en varias tiendas, sin buscar: tiendaDirecta); sin
// él, las que más se parecen, y elige él. Como con los perfumes (D-171): solo
// páginas que salieron en la búsqueda, y la IA mira cada foto, contra la de la
// prenda, antes de ofrecerla.
export const MAX_CATALOGO = 4, HERRAMIENTA_CATALOGO = "guardar_catalogo";
export const ESQUEMA_CATALOGO = {
  type: "object",
  additionalProperties: false,
  required: ["marca", "codigo", "opciones", "nota"],
  properties: {
    marca: { type: "string", description: "La marca, bien escrita: la que te dieron o la del logo; vacío si no se sabe" },
    codigo: { type: "string", description: "El código de estilo, como te lo dieron; vacío si no hay" },
    opciones: {
      type: "array",
      description: "Hasta 4 productos distintos, el más parecido primero; vacío si no encontraste ninguno",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["nombre", "color", "codigo", "tela", "url", "otras", "imagen_url"],
        properties: {
          nombre: { type: "string", description: "El nombre del modelo, corto y sin la marca (\"501 Original\")" },
          color: { type: "string", description: "El color, como lo llama la tienda; vacío si no lo viste" },
          codigo: { type: "string", description: "Su código en la tienda, tal cual; vacío si no lo viste" },
          tela: { type: "string", description: "De qué es, en español y corto (\"Algodón\"); vacío si no lo viste" },
          url: { type: "string", description: "La página de ESE producto, tal cual salió en la búsqueda" },
          otras: { type: "array", items: { type: "string" }, description: "Otras páginas del mismo producto y color que salieron en la búsqueda (otra tienda o país), hasta 2" },
          imagen_url: { type: "string", description: "Solo la dirección (https) de su foto que viste escrita en una página; si no, vacío" }
        }
      }
    },
    nota: { type: "string", description: "Si no la encontraste, por qué, en una frase corta; vacío si no" }
  }
};
// El código, sin el "S/" que Gap le pone delante ("S/283106-01").
const codigoDe = v => corto(v, 60).replace(/[^\p{L}\d ./_#-]/gu, "").trim().replace(/^s\s*\/\s*(?=\d)/i, "").slice(0, 40);
// { marca, codigo, etiqueta (foto), foto (la prenda), prenda, no } → limpio, o
// null (hace falta la foto, el código o la etiqueta). no: las páginas que ya
// vio y no eran.
export function entradaCatalogo(c) {
  const o = obj(c), p = obj(o.prenda), grupo = GRUPOS[p.grupo] ? p.grupo : "arriba";
  const foto = fotoValida(o.foto), etiqueta = fotoValida(o.etiqueta), codigo = codigoDe(o.codigo);
  if (!foto && !etiqueta && !codigo) return null;
  return {
    marca: corto(o.marca, 40), codigo, foto, etiqueta, no: (Array.isArray(o.no) ? o.no : []).slice(0, 8).map(httpsOk).filter(Boolean),
    prenda: { grupo, tipo: corto(p.tipo, 40), colores: solo(p.colores, COLORES, 3), estampado: ESTAMPADOS.includes(p.estampado) ? p.estampado : "", tela: corto(p.tela, 40), corte: corteDe(grupo, p.corte), manga: mangaDe(grupo, p.manga) }
  };
}
const prendaEnTexto = p => [p.tipo || GRUPOS[p.grupo][0], p.colores.map(nombreCol).join(" y "), p.corte ? `corte ${p.corte}` : "", p.manga ? MANGA_TEXTO[p.manga] : "", p.estampado && p.estampado !== "liso" ? p.estampado : "", p.tela].filter(Boolean).join(", ");

// ---- La etiqueta de adentro: su marca y su código (medio centavo) ----
export const ESQUEMA_ETIQUETA = {
  type: "object",
  additionalProperties: false,
  required: ["marca", "codigo"],
  properties: {
    marca: { type: "string", description: "La marca que se lee, bien escrita; vacío si no se lee" },
    codigo: { type: "string", description: "El código de estilo, tal cual está escrito (con sus guiones y barras); vacío si no se lee" }
  }
};
export const instruccionesEtiqueta = () => `${QUIEN}. Te muestro la foto de la etiqueta de adentro de una prenda y dices su marca y su código de estilo.
- El código suele decir STYLE, STYLE #, S/, REF, ART, MODEL o PC9: Levi's 00501-0660, Gap y Old Navy S/283106-01, Nike CW2288-111, Zara 5585/377/427, Adidas IM9678; en otras, un número de 6 o 7 cifras.
- No sirven: los que empiezan con RN, CA o WPL (son del fabricante), la talla, los porcentajes de la tela, la fecha ni el número del control de calidad.
- Cópialo tal cual, cifra por cifra. Lo que no se lee con claridad, vacío: no adivines.`;
export const limpiarEtiqueta = x => ({ marca: corto(obj(x).marca, 40), codigo: codigoDe(obj(x).codigo) });

// ---- La búsqueda en internet ----
export function textoCatalogo(e) {
  return [`Prenda: ${prendaEnTexto(e.prenda)}.`, e.marca ? `Marca: ${e.marca}.` : "", e.codigo ? `Código de la etiqueta: ${e.codigo}.` : "",
    e.no.length ? `Ya vio estas páginas y no son: ${e.no.join(" ")}` : ""].filter(Boolean).join("\n") + `\n\nBúscala en el catálogo de su marca y llama a ${HERRAMIENTA_CATALOGO}.`;
}
export function instruccionesCatalogo() {
  return `${QUIEN}. La persona ya tiene una prenda, y tú buscas cuál es en el catálogo de su marca, para ponerle su nombre y su foto de la tienda. Te dan la foto de la prenda y, a veces, la marca y el código de su etiqueta.

Cómo trabajar:
- Con código: busca la marca con el código. Si sale la página de ese producto, esa es: una sola opción (y otra solo si no estás seguro).
- Sin código, o si con el código no sale: busca por la marca, qué es, el color y lo que se ve en la foto (corte, lavado, bolsillos, costuras, logo, dibujo). Elige hasta ${MAX_CATALOGO} productos distintos, los que más se parecen de verdad a la foto.
- Si no te dieron la marca: vale la que se lee en la foto, o la del modelo muy conocido al que se parece (unos zuecos como los de Crocs, unas zapatillas de lona como las Converse, un jean con el bolsillo de Levi's). Búscalo y ofrécelo: la persona dirá si es la suya. Si es una prenda cualquiera, sin nada que la distinga, no adivines: opciones vacías y dilo en nota.
- Prefiere la página del producto en la tienda oficial; si ya no está, una tienda conocida que lo venda. Nada de imitaciones, ni páginas de una categoría o de resultados: la de UN producto.
- Estas no dejan leer su foto: ${SIN_FOTO.join(", ")}. Si es de una de ellas, pon igual su página en url y, en otras, la de otra tienda que venda ese mismo producto y color, si salió.
- El mismo modelo en otro color no es otra opción: pon solo el del color más parecido.
- Pocas búsquedas: 1 suele alcanzar.
- No inventes nada: las direcciones, tal cual salieron en la búsqueda; lo que no viste, vacío.
- Al final llama a la herramienta ${HERRAMIENTA_CATALOGO} UNA vez con todo. No escribas nada más.`;
}
// Solo buscar (las páginas las abre el puente). Sin código y con una marca cuya
// tienda deja traer sus fotos, solo en ella; si no, en todo internet, sin
// imitaciones.
export const herramientasCatalogo = (basica, e) => herramientasBusqueda(basica).filter(h => h.name === "web_search").map(h => {
  const suya = e && !e.codigo ? OFICIAL[plano(e.marca).trim()] : null;
  return Object.assign({}, h, { max_uses: 3 }, suya ? { allowed_domains: suya } : { blocked_domains: ["pinterest.com", "aliexpress.com", "dhgate.com", "alibaba.com", "temu.com"] });
});
export const herramientaCatalogo = () => ({
  name: HERRAMIENTA_CATALOGO,
  description: "Guarda qué producto de la tienda es (o a cuáles se parece). Llámala una sola vez, al final.",
  strict: true,
  input_schema: ESQUEMA_CATALOGO
});
// Dos códigos son el mismo aunque cambien las barras, los guiones, el cero de
// adelante o que a uno le falte el color ("5585/377" y "05585377").
const claveCodigo = t => plano(t).replace(/[^a-z0-9]/g, "").replace(/^0+/, "");
export function mismoCodigo(a, b) {
  const x = claveCodigo(a), y = claveCodigo(b), [chico, grande] = x.length <= y.length ? [x, y] : [y, x];
  return chico.length >= 5 && /\d/.test(chico) && grande.includes(chico);
}
// Una página, sin lo que cambia de un link a otro (www, la barra final y los
// seguimientos), para saber si salió en la búsqueda.
const DE_MAS = /^(utm_|srsltid|gclid|fbclid|gqt|gbraid|wbraid|cm_|ref$)/i;
function clavePagina(u) {
  try {
    const x = new URL(u), q = [...x.searchParams].filter(([k]) => !DE_MAS.test(k)).map(([k, v]) => `${k}=${v}`).sort().join("&");
    return `${x.hostname.replace(/^www\./, "")}${x.pathname.replace(/\/+$/, "")}${q ? `?${q}` : ""}`.toLowerCase();
  } catch (e) { return ""; }
}
// Lo que llamó la IA con guardar_catalogo → solo páginas que salieron en la
// búsqueda (urls: urlsDe), sin repetir ni las que ya vio. exacta: el código es
// el de la etiqueta.
export function limpiarCatalogo(x, urls, e) {
  const o = obj(x), vistas = new Map(urls.map(u => [clavePagina(u.url), u.url])), codigo = codigoDe(e.codigo || o.codigo), ya = new Set(), no = new Set(e.no.map(clavePagina));
  const vista = u => { const k = clavePagina(httpsOk(u)); return k && !no.has(k) ? vistas.get(k) || "" : ""; };
  const opciones = (Array.isArray(o.opciones) ? o.opciones : []).map(y => {
    const q = obj(y), paginas = [...new Set([q.url].concat(Array.isArray(q.otras) ? q.otras : []).map(vista).filter(Boolean))].slice(0, 3);
    if (!paginas.length || !corto(q.nombre, 80) || ya.has(paginas[0])) return null;
    ya.add(paginas[0]);
    const suyo = codigoDe(q.codigo);
    return {
      nombre: corto(q.nombre, 80), color: corto(q.color, 40), codigo: suyo, tela: corto(q.tela, 40), url: paginas[0], tienda: dominio(paginas[0]), paginas, imagenUrl: httpsOk(q.imagen_url),
      exacta: !!codigo && (mismoCodigo(codigo, suyo) || (claveCodigo(codigo).length >= 6 && mismoCodigo(codigo, paginas[0].replace(/^https:\/\/[^/]+/, ""))))
    };
  }).filter(Boolean).slice(0, MAX_CATALOGO);
  return { marca: corto(o.marca, 40) || e.marca, codigo, opciones, nota: corto(o.nota, 200) };
}

// ---- Directo con el código, sin buscar ----
// Probado desde el puente el 2026-12-22. Estas tiendas ponen el código en la
// dirección y dejan leer su página (o su foto): con la marca y el código de la
// etiqueta sale el producto sin pagar la búsqueda (13 de los 15 centavos). Las
// de SIN_FOTO no dejan (se respeta): de ellas va el link.
const SIN_FOTO = ["zara.com", "hm.com", "adidas.com", "levi.com", "tommy.com", "ralphlauren.com", "lacoste.com", "underarmour.com", "ae.com", "converse.com", "mango.com", "pullandbear.com", "bershka.com", "massimodutti.com", "stradivarius.com", "macys.com", "kohls.com", "walmart.com", "ebay.com", "stockx.com", "goat.com"];
const GAP = { "gap": ["www.gap.com", "www.gapfactory.com"], "gap factory": ["www.gapfactory.com", "www.gap.com"], "old navy": ["oldnavy.gap.com"], "banana republic": ["bananarepublic.gap.com"], "athleta": ["athleta.gap.com"] };
const OFICIAL = Object.assign({ nike: ["nike.com"], jordan: ["nike.com"], puma: ["puma.com"], columbia: ["columbia.com"], uniqlo: ["uniqlo.com"], crocs: ["crocs.com"] }, GAP);
// Levi's no deja leer su página, pero sus fotos salen con el código: la prenda
// sola (de hombre o mujer, de abajo o de arriba) y puesta.
const LEVIS = (a, b, grupo) => (grupo === "abajo" ? ["MB", "WB"] : grupo === "arriba" || grupo === "abrigos" ? ["MT", "WT"] : ["MB", "WB", "MT", "WT"]).map(k => `https://lscoglobal.scene7.com/is/image/lscoglobal/${k}_${a}-${b}_GLO_CL_FV?fmt=jpeg&wid=1000&hei=1000`).concat(`https://lsco.scene7.com/is/image/lsco/${a}${b}-front-pdp?fmt=jpeg&wid=1000`);
// → { codigo (como lo escribe la tienda), url (para abrirla), paginas (para
// leer), fotos (las que salen solo con el código) } o null.
export function tiendaDirecta(marca, codigo, grupo) {
  const m = plano(marca).replace(/[’']/g, "").trim(), c = codigoDe(codigo).toUpperCase(), n = c.replace(/[^A-Z0-9]/g, "");
  const t = (cod, paginas, fotos) => ({ codigo: cod, url: paginas[0], paginas, fotos: fotos || [] });
  let x = null;
  // El de Gap son 6 cifras y el color; en su página va además un 2 (en la de
  // Gap Factory, un 1). Si ese color ya no está, solo con las 6: el modelo.
  if (GAP[m] && (x = n.match(/^(\d{6})(\d{2})?\d?$/))) return t(x[1] + (x[2] || ""), GAP[m].flatMap(h => (x[2] ? [`${x[1]}${x[2]}${h.includes("factory") ? 1 : 2}`] : []).concat(x[1]).map(p => `https://${h}/browse/product.do?pid=${p}`)));
  if ((/^(nike|jordan)/.test(m) && (x = n.match(/^([A-Z]{2}\d{4}|\d{6})(\d{3})$/))) || (!m && (x = c.match(/^([A-Z]{2}\d{4})-(\d{3})$/)))) return t(`${x[1]}-${x[2]}`, [`https://www.nike.com/t/x/${x[1]}-${x[2]}`]);
  if ((/^levi/.test(m) && (x = n.match(/^(\d{5})(\d{4})$/))) || (!m && (x = c.match(/^(\d{5})-(\d{4})$/)))) return Object.assign(t(`${x[1]}-${x[2]}`, [], LEVIS(x[1], x[2], grupo)), { url: `https://www.levi.com/US/en_US/p/${x[1]}${x[2]}` });
  if (/^puma/.test(m) && (x = n.match(/^(\d{6})(\d{2})?$/))) return t(x[1] + (x[2] ? `-${x[2]}` : ""), [`https://us.puma.com/us/en/pd/x/${x[1]}${x[2] ? `?swatch=${x[2]}` : ""}`]);
  if (/^columbia/.test(m) && (x = n.match(/^(\d{7})(\d{3})?$/))) return t(x[1] + (x[2] ? `-${x[2]}` : ""), [`https://www.columbia.com/p/x-${x[1]}.html${x[2] ? `?color=${x[2]}` : ""}`]);
  if (/^uniqlo/.test(m) && (x = n.match(/^(\d{6})(\d{2})?$/))) return t(x[1] + (x[2] ? `-${x[2]}` : ""), [`https://www.uniqlo.com/us/en/products/E${x[1]}-000/00`]);
  if (/^crocs/.test(m) && (x = n.match(/^(\d{5,6})([0-9A-Z]{3})?$/))) return t(x[1] + (x[2] ? `-${x[2]}` : ""), [`https://www.crocs.com/p/x/${x[1]}.html`], x[2] ? [`https://media.crocs.com/images/t_standard/products/${x[1]}_${x[2]}_ALT140/crocs`] : []);
  return null;
}

// ---- Lo que dice la página de un producto: sus colores, con sus fotos ----
const urlFoto = (u, base) => { try { const x = new URL(String(u).replace(/&amp;/g, "&").trim(), base); if (x.protocol === "http:") x.protocol = "https:"; return x.protocol === "https:" && x.href.length <= 900 ? x.href : ""; } catch (e) { return ""; } };
const fotosDe = (v, base) => [...new Set([].concat(v || []).map(i => (typeof i === "string" ? i : obj(i).url || obj(i).contentUrl || "")).map(i => (typeof i === "string" && i ? urlFoto(i, base) : "")).filter(Boolean))];
const parametro = (u, base, nombres) => { try { const q = new URL(u, base).searchParams; return nombres.map(n => q.get(n)).find(Boolean) || ""; } catch (e) { return ""; } };
const ENTIDAD = { amp: "&", quot: "\"", apos: "'", lt: "<", gt: ">", nbsp: " ", reg: "", trade: "" };
const sinEntidades = t => corto(String(t || "").replace(/&#(x?)([0-9a-f]+);/gi, (_, h, n) => String.fromCodePoint(parseInt(n, h ? 16 : 10) || 32)).replace(/&([a-z]+);/gi, (e, n) => (n.toLowerCase() in ENTIDAD ? ENTIDAD[n.toLowerCase()] : e)).replace(/[®™]/g, ""), 120);
// Sus datos para buscadores (JSON-LD): los Product y ProductGroup.
function productosDe(t) {
  const out = [];
  const ver = v => {
    if (Array.isArray(v)) { v.forEach(ver); return; }
    const n = obj(v);
    if (/^Product(Group)?$/.test([].concat(n["@type"] || "")[0])) out.push(n);
    else ["@graph", "mainEntity"].forEach(k => { if (n[k]) ver(n[k]); });
  };
  for (let i = 0, k = 0; k < 12; k++) {
    const a = t.indexOf("application/ld+json", i);
    if (a < 0) break;
    const d = t.indexOf(">", a), f = d < 0 ? -1 : t.indexOf("</script", d);
    if (f < 0) break;
    if (/^\s*[[{]/.test(t.slice(d + 1, d + 40))) { try { ver(JSON.parse(t.slice(d + 1, f).trim())); } catch (e) { /* uno roto: sigue */ } }
    i = t.charCodeAt(a - 1) === 92 ? a + 19 : f;   // una mención dentro de otro texto
  }
  return out;
}
// Las tiendas de Gap: todos los colores del modelo están en la página, cada uno
// con sus fotos. La última es la de la prenda sola.
function coloresGap(t, base) {
  const desde = t.search(/\\"\d{9}_main\\":\{/), out = [];
  if (desde < 0) return out;
  const nombres = new Map([...t.slice(0, desde).matchAll(/<div id="(\d{9})" class="pdp-color-picker[\s\S]{0,700}?aria-label="color ([^"]{1,60})"/g)].map(m => [m[1], sinEntidades(m[2]).replace(/,\s*(?:out of|low) stock$/i, "")])), fotos = new Map();
  for (const m of t.slice(desde).matchAll(/\\"(\d{9})_(?:main|AV\d{1,2})\\":\{([^}]{1,900})\}/g)) {
    const de = k => (m[2].match(new RegExp(`\\\\"${k}\\\\":\\\\"([^"\\\\]+)`)) || [])[1], ver = urlFoto(de("large") || "", base), grande = urlFoto(de("xlarge") || "", base);
    if (ver) fotos.set(m[1], (fotos.get(m[1]) || []).concat({ url: grande || ver, ver }));
  }
  fotos.forEach((fs, id) => { if (nombres.has(id)) out.push({ color: nombres.get(id), codigo: id, url: `${new URL(base).origin}/browse/product.do?pid=${id}`, fotos: fs.length > 3 ? [fs[fs.length - 1]].concat(fs.slice(0, -1)) : fs }); });
  return out;
}
// Uniqlo: una foto por color, con el número del color en la dirección.
function coloresUniqlo(t, base) {
  const id = (base.match(/\/products\/E?(\d{6})/i) || [])[1], out = new Map();
  if (!id) return [];
  const nombres = new Map([...t.matchAll(/"displayCode":"(\d\d)","name":"([^"]{1,30})"/g)].map(m => [m[1], m[2]]));
  for (const m of t.matchAll(new RegExp(`https://image\\.uniqlo\\.com/[\\w/-]+/item/[a-z]*goods_(\\d\\d)_${id}\\w*\\.jpg`, "g"))) if (!out.has(m[1])) out.set(m[1], { color: nombres.get(m[1]) || "", codigo: `${id}-${m[1]}`, url: base, fotos: [{ url: m[0], ver: m[0] }] });
  return [...out.values()];
}
// → { nombre, colores: [{ color, codigo, url, fotos: [{ url, ver }] }] }, el de
// esa página primero. ver: la misma foto, más chica, si hay.
export function leerProducto(html, base) {
  const t = String(html || ""), datos = productosDe(t), por = new Map(), de = f => ({ url: f, ver: f });
  const poner = (color, codigo, url, fotos) => {
    const k = plano(color) || codigo || "uno", ya = por.get(k);
    if (!fotos.length) return;
    if (!ya) { por.set(k, { color, codigo, url, fotos }); return; }
    if (codigo.length > ya.codigo.length && mismoCodigo(codigo, ya.codigo)) { ya.codigo = codigo; ya.url = url; }
    fotos.forEach(f => { if (!ya.fotos.some(y => y.url === f.url)) ya.fotos.push(f); });
  };
  // El de la página; después, los otros colores.
  datos.filter(n => n.image && !n.hasVariant).forEach(n => poner(sinEntidades(n.color), corto([n.productID, n.mpn, n.model, n.sku].find(x => typeof x === "string" && /\d/.test(x)), 40), base, fotosDe(n.image, base).map(de)));
  datos.forEach(n => [].concat(n.hasVariant || []).slice(0, 400).forEach(v => {
    const w = obj(v), u = w.url || obj([].concat(w.offers || [])[0]).url || "", estilo = corto(w.mpn || n.productGroupID || w.sku, 40), c = parametro(u, base, ["swatch", "color", "colorCode"]);
    poner(sinEntidades(w.color), /^[0-9a-z]{2,4}$/i.test(c) && !estilo.endsWith(c) ? `${estilo}-${c}` : estilo, urlFoto(u, base) || base, fotosDe(w.image, base).map(de));
  }));
  let colores = [...por.values()];
  const h = dominio(base), propios = /(^|\.)gap(factory)?\.com$/.test(h) ? coloresGap(t, base) : /(^|\.)uniqlo\.com$/.test(h) ? coloresUniqlo(t, base) : [];
  if (propios.length) { const p = colores[0]; colores = propios.sort((a, b) => (b.codigo === (p && p.codigo) ? 1 : 0) - (a.codigo === (p && p.codigo) ? 1 : 0)); }
  const og = colores.length ? "" : imagenDePagina(t.slice(0, 450000), base);
  if (og) colores = [{ color: "", codigo: "", url: base, fotos: [de(og)] }];
  // La de la dirección (…/CW2288-111, …-1577671.html?color=102), primero.
  let donde = "";
  try { const x = new URL(base); donde = claveCodigo(x.pathname.replace(/\.html?$/, "") + [...x.searchParams.values()].join("")); } catch (e) { /* sin dirección */ }
  const suya = c => (claveCodigo(c.codigo).length >= 5 && donde.includes(claveCodigo(c.codigo)) ? 1 : 0);
  return { nombre: sinEntidades((datos.find(n => n.name) || {}).name || (t.slice(0, 450000).match(/<title[^>]*>([^<]{2,200})/i) || [])[1]), colores: colores.sort((a, b) => suya(b) - suya(a)) };
}
// Los colores que son los del código (todos si el código no dice el color); si
// ninguno, la página no es de ese producto.
export const delCodigo = (colores, codigo) => { const k = claveCodigo(codigo); return colores.filter(c => { const s = claveCodigo(c.codigo); return s.length >= 5 && (s.startsWith(k) || k.startsWith(s)); }); };
// Dos opciones que son el mismo modelo en otro color: queda una, con ese color
// también entre los primeros.
export function juntarRepetidas(ops) {
  const out = [];
  ops.forEach(o => {
    const k = o.colores.length ? o.colores[0].codigo : "", ya = k ? out.find(x => x.colores.some(c => c.codigo === k)) : null;
    if (!ya) { out.push(o); return; }
    const i = ya.colores.findIndex(c => c.codigo === k);
    if (i > 1) ya.colores.splice(1, 0, ya.colores.splice(i, 1)[0]);
  });
  return out;
}
// El nombre como para el ropero: sin la marca ni lo que la tienda le agrega
// ("Nike Air Force 1 '07 Men's Shoes" → "Air Force 1 '07").
export function nombreModelo(nombre, marca) {
  let t = corto(nombre, 120).split(/\s+[|–—]\s+/)[0];
  if (marca && plano(t).startsWith(`${plano(marca)} `)) t = t.slice(marca.length + 1);
  const corta = t.replace(/^(?:(?:men|women|kid|boy|girl|toddler|unisex|baby)(?:['’]?s)?\s+)+/i, "").replace(/\s+(?:for\s+)?(?:big\s+kids?|little\s+kids?|kids?|men|women|boys?|girls?|unisex)['’]?s?['’]?(?:\s+(?:shoes?|sneakers?|clogs?|sandals?))?$/i, "").trim();
  return corto(corta.length >= 3 ? corta : t, 80);
}
// Los colores de tu ropa, como los suele escribir una tienda (en inglés).
const EN_INGLES = {
  negro: /black|onyx/, "gris-oscuro": /charcoal|gr[ae]y/, gris: /gr[ae]y|heather/, "gris-claro": /gr[ae]y|silver/, blanco: /white/, crema: /cream|ivory|off.?white|natural/, beige: /beige|khaki|tan\b|sand|stone/, camel: /camel|tan\b|khaki/,
  cafe: /brown|mocha|chocolate/, "cafe-oscuro": /brown|espresso|chocolate/, "azul-marino": /navy|midnight/, azul: /blue|navy/, "azul-jean": /blue|wash|indigo|rinse|denim|tint|worn/, celeste: /blue|sky/, turquesa: /turquoise|teal|aqua/, verde: /green/, "verde-oscuro": /green|forest|pine/, "verde-oliva": /olive|army|green/,
  amarillo: /yellow/, mostaza: /mustard|gold|yellow/, naranja: /orange/, rojo: /\bred\b/, bordo: /burgundy|wine|maroon|\bred\b/, rosado: /pink|rose/, fucsia: /fuchsia|magenta|pink/, lila: /lilac|lavender|purple/, morado: /purple|plum/, dorado: /gold/, plateado: /silver/
};
// Qué fotos se miran de una opción (hasta max): de un solo color, varias; de
// varios, la mejor de cada uno (del primero, dos), y si no entran todos, antes
// el que dijo la IA y los que pueden ser los de la prenda.
// → [{ url, ver, c (su color) }]
export function repartirFotos(colores, max, color, prenda) {
  const k = plano(color), suyos = (prenda ? prenda.colores.slice(0, 1) : []).map(c => EN_INGLES[c]).filter(Boolean);
  const v = c => { const n = plano(c.color); return k && n === k ? 0 : suyos.some(re => re.test(n)) ? 1 : n ? 2 : 3; };
  const xs = colores.map((c, i) => [colores.length > max || k ? v(c) : 0, i, c]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(x => x[2]);
  if (xs.length === 1) return xs[0].fotos.slice(0, max).map(f => Object.assign({}, f, { c: xs[0] }));
  return xs.flatMap((c, i) => c.fotos.slice(0, i || max < 3 ? 1 : 2).map(f => Object.assign({}, f, { c }))).slice(0, max);
}

// ---- La IA mira las fotos (contra la de la prenda) antes de ofrecerlas ----
const LETRA = "abcdefghijklmn";
export const MAX_FOTOS_CATALOGO = LETRA.length;
export const ESQUEMA_COMPARAR = {
  type: "object",
  additionalProperties: false,
  required: ["opciones"],
  properties: {
    opciones: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["n", "es", "foto", "sola", "modelo", "porque"],
        properties: {
          n: { type: "integer", description: "El número de la opción" },
          es: { type: "string", enum: ["misma", "parecida", "otra"] },
          foto: { type: "string", enum: ["", ...LETRA], description: "La letra de la foto que mejor sirve para un ropero; vacío si ninguna muestra la prenda" },
          sola: { type: "boolean", description: "true si en esa foto está la prenda sola: sin persona ni maniquí" },
          modelo: { type: "string", description: "Solo si la opción dice \"sin nombre\": el nombre del modelo, corto y sin la marca, si lo sabes por su código (\"501 Original\"); si no lo sabes, qué es (\"Jean recto\"). Si ya tiene nombre, vacío" },
          porque: { type: "string", description: "En qué se parece o en qué cambia, en una frase corta" }
        }
      }
    }
  }
};
export const instruccionesComparar = () => `${QUIEN}. La persona busca una prenda suya en el catálogo de una tienda. Te muestro la foto de su prenda y las fotos de cada opción que se encontró (1a, 1b… son de la opción 1; si la opción viene en varios colores, al lado dice cuál es cada uno). Dices si es la misma y qué foto sirve para su ropero.

Reglas:
- Si hay varios colores, elige primero el que más se parece al de la persona, y compara con ese.
- Compara qué es, el color y el lavado, el corte, los bolsillos, las costuras, los botones, el logo y el dibujo. La foto de la persona puede estar arrugada, torcida o con luz amarilla: eso no cuenta como diferencia.
- es: "misma" solo si todo lo que se ve calza; "parecida" si es del mismo tipo y color pero algo cambia o no se puede saber; "otra" si es otra prenda, otro color u otro corte. Si dudas, "parecida".
- foto: de ese color, la que muestre la prenda sola, entera y de frente; si no hay, la que mejor la muestre aunque alguien la lleve puesta. Nunca una de un detalle, de la espalda o de otra prenda.
- porque: una frase corta en español simple de Bolivia, sobre la ropa ("Mismo corte y costuras, un poco más oscuro"). No digas nada de las personas de las fotos, ni las letras.
- Una fila por opción.`;
export const textoOpcion = (o, i) => `Opción ${i + 1}: ${o.nombre ? [o.nombre, o.color].filter(Boolean).join(", ") : `sin nombre (${[o.marca, o.codigo].filter(Boolean).join(" ")})`}.`;
export const nombreFotoOpcion = (i, k, color) => `${i + 1}${LETRA[k]}${color ? ` (${color})` : ""}`;
export const textoComparar = e => (e.foto ? `La prenda de la persona es: ${prendaEnTexto(e.prenda)}. ¿Cuál es la misma, y qué foto sirve?` : `No hay foto de la persona; su prenda es: ${prendaEnTexto(e.prenda)}. Pon es = "parecida" (u "otra" si no puede ser) y di qué foto sirve.`);
// → por opción: { es, foto (índice o -1), sola, modelo, porque }. cuantas: cuántas
// fotos tenía cada una. Lo que no dijo: parecida, con su primera foto.
export function limpiarComparar(x, cuantas) {
  const filas = Array.isArray(obj(x).opciones) ? obj(x).opciones.map(obj) : [];
  return cuantas.map((n, i) => {
    const f = filas.find(y => Number(y.n) === i + 1);
    if (!f) return { es: "parecida", foto: n ? 0 : -1, sola: false, modelo: "", porque: "" };
    const k = f.foto ? LETRA.indexOf(f.foto) : -1;
    return { es: ["misma", "parecida", "otra"].includes(f.es) ? f.es : "parecida", foto: k >= 0 && k < n ? k : -1, sola: f.sola === true, modelo: corto(f.modelo, 80), porque: corto(f.porque, 160) };
  });
}
// En qué orden se ofrecen: la del código, la misma, las parecidas; las que
// quedaron sin foto, al final. "otra" no se ofrece (salvo la del código: puede
// ser la luz; se dice que se ve distinta), ni dos veces la misma página.
export function ordenarCatalogo(opciones) {
  const v = o => (o.exacta && o.es !== "otra" ? 0 : o.exacta ? 1 : o.es === "misma" ? 2 : 3) + (o.foto ? 0 : 4);
  return opciones.filter(o => o.exacta || o.es !== "otra").map((o, i) => [v(o), i, o]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(x => x[2]).filter((o, i, a) => !o.url || a.findIndex(y => y.url === o.url) === i);
}

// ======== Personas que inspiran (D-182, versión 14) ========
// Cómo se viste alguien que le gusta: por su nombre (si es conocido; si hace
// falta, busca en internet), por fotos de sus outfits (solo la ropa: nunca
// quién es ni cómo es) o por lo que cuenta con sus palabras (o corrige).
export const MAX_FOTOS_PERSONA = 4, MAX_PERSONAS = 8, HERRAMIENTA_ESTILO = "guardar_estilo";
export const ESQUEMA_PERSONA = {
  type: "object",
  additionalProperties: false,
  required: ["conoce", "quien", "resumen", "claves", "colores", "prendas", "estilo", "formalidad", "consejos"],
  properties: {
    conoce: { type: "boolean", description: "true si sabes de verdad cómo se viste; false si no (y lo demás vacío)" },
    quien: { type: "string", description: "Solo si te dieron un nombre: a qué se dedica, en pocas palabras (\"futbolista inglés\"); si no, vacío" },
    resumen: { type: "string", description: "2 o 3 frases: cómo se viste, concreto; sin su nombre" },
    claves: { type: "array", items: { type: "string" }, description: "De 3 a 6 rasgos de su forma de vestir, cortos" },
    colores: { type: "array", items: { type: "string", enum: COLORES }, description: "Los colores que más usa, como máximo 5" },
    prendas: { type: "array", items: ESQ_VISTA, description: "De 5 a 8 prendas que suele llevar, las más repetidas primero" },
    estilo: { type: "array", items: { type: "string", enum: ESTILOS }, description: "De 1 a 3" },
    formalidad: { type: "integer", description: "1 muy informal (buzo) a 5 muy formal (terno)" },
    consejos: { type: "array", items: { type: "string" }, description: "2 o 3 trucos cortos para vestirse así con ropa que uno ya tiene" }
  }
};
// { nombre } · { fotos: [{ imagen, tipo }] } · { texto } → limpio, o null. Con
// fotos o con texto, el nombre no hace falta (y no se usa).
export function entradaPersona(c) {
  const o = obj(c);
  const fotos = (Array.isArray(o.fotos) ? o.fotos : []).slice(0, MAX_FOTOS_PERSONA).map(fotoValida).filter(Boolean);
  const texto = corto(o.texto, 600), nombre = corto(o.nombre, 80);
  if (fotos.length) return { modo: "fotos", fotos, texto: "", nombre: "" };
  if (texto.length >= 10) return { modo: "texto", fotos: [], texto, nombre: "" };
  return nombre.length >= 2 ? { modo: "nombre", fotos: [], texto: "", nombre } : null;
}
export function instruccionesPersona(modo) {
  const como = {
    nombre: `Te dan el nombre de alguien conocido (artista, deportista, influencer) o de un personaje de una película o serie, a veces con una época. Di cómo se viste en su día a día y en sus apariciones, según lo que sabes. Si no estás seguro de quién es o de cómo se viste, búscalo con web_search (pocas búsquedas: su nombre y "outfits" o "style"); si lo conoces bien, no busques.
- Si no es alguien conocido, o no encuentras cómo se viste, conoce = false y lo demás vacío: no inventes.
- quien: a qué se dedica, en pocas palabras ("futbolista inglés", "personaje de una serie"), para que la persona sepa que hablas de quien ella dice.
- Al final llama a la herramienta ${HERRAMIENTA_ESTILO} UNA vez con todo. No escribas nada más.`,
    fotos: `Te muestran fotos de sus outfits. Describe solo la ropa que se ve: no digas ni adivines quién es. Si en una foto hay varias personas, mira a la que está al centro o más cerca.
- conoce = false solo si en las fotos no se ve ropa. quien: vacío.`,
    texto: `Te cuentan, con sus palabras, cómo se viste. Respeta lo que dice: ordénalo en las listas, sin cambiarle el sentido ni agregar algo que lo contradiga.
- resumen: lo mismo que te contaron, apenas ordenado. conoce = true. quien: vacío.`
  }[modo] || "";
  return `${QUIEN}. A una persona le gusta cómo se viste alguien, y quiere vestirse parecido con la ropa que ya tiene. Tú dices cómo se viste, para armarle outfits así.

Reglas:
- ${como}
- Habla solo de la ropa, el calzado, los accesorios y cómo los combina. Nunca describas a esa persona (ni su cara, ni su cuerpo, ni su edad, ni su vida).
- resumen: 2 o 3 frases en español simple de Bolivia, concretas (prendas, colores, cortes y cómo los combina). Sin adular y sin su nombre.
- claves: de 3 a 6 rasgos cortos ("básicos neutros", "cortes rectos", "una prenda que llama la atención").
- colores: los que más usa, como máximo 5.
- prendas: de 5 a 8 que suele llevar, las más repetidas primero: de arriba, de abajo, zapatos y abrigo (y un accesorio si es muy suyo). Cada una con el color que más usa. El tipo, en español de Bolivia; si calza, uno de estos (por grupo):
${TIPOS()}
  Si no calza ninguno, el nombre común y corto. detalle: el corte o lo que la hace suya, en pocas palabras (oversize, recto, tiro alto); vacío si nada.
- estilo: de 1 a 3. formalidad: ${FORMALIDAD}.
- consejos: 2 o 3 trucos cortos para vestirse así con ropa que uno ya tiene ("la polera por dentro del pantalón", "un solo color de pies a cabeza").`;
}
export const textoPersona = e => (e.modo === "nombre" ? `¿Cómo se viste ${e.nombre}?` : e.modo === "texto" ? `Se viste así: ${e.texto}` : "¿Cómo se viste esta persona? Solo la ropa.");
export const herramientaEstilo = () => ({
  name: HERRAMIENTA_ESTILO,
  description: "Guarda cómo se viste esa persona. Llámala una sola vez, al final.",
  strict: true,
  input_schema: ESQUEMA_PERSONA
});
// Para una persona alcanza con buscar (sin abrir páginas).
export const herramientasPersona = basica => herramientasBusqueda(basica).filter(h => h.name === "web_search").map(h => Object.assign({}, h, { max_uses: 3 }));
const frases = (v, n, max) => (Array.isArray(v) ? v : []).map(t => corto(t, max)).filter((t, i, a) => t && a.indexOf(t) === i).slice(0, n);
export function limpiarPersona(x) {
  const o = obj(x), resumen = corto(o.resumen, 600);
  if (o.conoce === false || !resumen) return { conoce: false, quien: "", resumen: "", claves: [], colores: [], prendas: [], estilo: [], formalidad: null, consejos: [] };
  return {
    conoce: true, quien: corto(o.quien, 80), resumen, claves: frases(o.claves, 6, 50), colores: solo(o.colores, COLORES, 5),
    prendas: (Array.isArray(o.prendas) ? o.prendas : []).map(limpiarVista).filter(Boolean).slice(0, 8),
    estilo: solo(o.estilo, ESTILOS, 3), formalidad: formal(o.formalidad), consejos: frases(o.consejos, 3, 140)
  };
}
// Las que manda Manolo para armar outfits: con su referencia (i1, i2…).
function personasDe(v, max) {
  const vistos = new Set();
  return (Array.isArray(v) ? v : []).map(x => {
    const o = obj(x), p = limpiarPersona(o);
    return ID.test(String(o.id || "")) && p.conoce && !vistos.has(o.id) && vistos.add(o.id) ? Object.assign(p, { id: o.id, nombre: corto(o.nombre, 50) }) : null;
  }).filter(Boolean).slice(0, max).map((p, i) => Object.assign(p, { ref: `i${i + 1}` }));
}
const punto = t => (/[.!?…]$/.test(t) ? t : `${t}.`);
export const textoPersonas = personas => personas.map(p => [`${p.ref}${p.nombre ? ` · ${p.nombre}` : ""}: ${punto(p.resumen)}`,
  p.claves.length ? `Claves: ${p.claves.join(", ")}.` : "", p.colores.length ? `Colores: ${p.colores.map(nombreCol).join(", ")}.` : "",
  p.prendas.length ? `Suele llevar: ${p.prendas.map(x => [x.tipo.toLowerCase(), x.colores.map(nombreCol).join(" y "), x.detalle].filter(Boolean).join(" ")).join("; ")}.` : "",
  p.consejos.length ? `Trucos: ${p.consejos.join("; ")}.` : ""].filter(Boolean).join(" ")).join("\n");
// De quién sale un outfit → { personas [ids], idea } (sin personas, nada).
function ideaDe(q, personas) {
  if (!personas || !personas.length) return {};
  const ids = [...new Set((Array.isArray(q.de) ? q.de : []).map(r => String(r || "").trim().toLowerCase()).map(r => (personas.find(p => p.ref === r) || {}).id).filter(Boolean))].slice(0, 4);
  return ids.length ? { personas: ids, idea: corto(q.idea, 200) } : {};
}

// ======== El estilista (D-157, versión 5): conversar, "¿Qué opinas?" y el repaso del ropero ========
// Sin el nombre de nadie: "una app personal".
const ESTILISTA = "Eres el estilista personal de quien usa una app personal de ropa";
const deRefs = (v, refs, max) => [...new Set((Array.isArray(v) ? v : []).map(r => refs.get(String(r || "").trim().toLowerCase())).filter(Boolean))].slice(0, max);
// La ropa que manda Manolo (sin repetir), y las listas de ids que tienen que ser suyas.
function roperoDe(o) {
  const vistos = new Set();
  return (Array.isArray(o.ropero) ? o.ropero : []).slice(0, MAX_ROPERO).map(entradaPrenda).filter(p => p && !vistos.has(p.id) && vistos.add(p.id));
}
function listasDe(ropero) {
  const ids = new Set(ropero.map(p => p.id));
  const lista = (v, max) => [...new Set((Array.isArray(v) ? v : []).filter(id => typeof id === "string" && ids.has(id)))].slice(0, max);
  const combos = (v, max) => (Array.isArray(v) ? v : []).slice(0, max).map(x => lista(x, 8)).filter(x => x.length >= 2);
  return { lista, combos };
}
const memoriaDe = v => (Array.isArray(v) ? v : []).map(t => corto(t, 120)).filter(Boolean).slice(0, 30);
const refsDe = refs => { const refDe = new Map([...refs].map(([r, id]) => [id, r])); return ids => ids.map(id => refDe.get(id)).filter(Boolean).join(", "); };
const loQueSabes = m => (m.length ? `Lo que ya sabes de mí:\n${m.map(t => `- ${t}`).join("\n")}` : "");

// ---- Conversar (/charla) ----
const ESQ_OUTFIT = {
  type: "object",
  additionalProperties: false,
  required: ["nombre", "prendas", "porque", "capas"],
  properties: {
    nombre: { type: "string", description: "2 a 4 palabras" },
    prendas: { type: "array", items: { type: "string" }, description: "Las referencias de sus prendas (p1, p2…), tal cual" },
    porque: { type: "string", description: "Una frase corta" },
    capas: { type: "string", description: "Cómo llevar las capas ese día, si hace falta; vacío si no" }
  }
};
const ESQ_FALTA = {
  type: "object",
  additionalProperties: false,
  required: ["grupo", "tipo", "color", "porque"],
  properties: {
    grupo: { type: "string", enum: Object.keys(GRUPOS) },
    tipo: { type: "string", description: "Qué prenda, corta (por ejemplo \"Botines\")" },
    color: { type: "string", enum: ["", ...COLORES] },
    porque: { type: "string", description: "Una frase" }
  }
};
export const ESQUEMA_CHARLA = {
  type: "object",
  additionalProperties: false,
  required: ["respuesta", "outfits", "faltan", "recordar"],
  properties: {
    respuesta: { type: "string", description: "Lo que le contestas: de 1 a 4 frases, en español simple" },
    outfits: { type: "array", items: ESQ_OUTFIT, description: "De 0 a 3 outfits solo con su ropa, del mejor al menos bueno; vacío si no pidió outfits" },
    faltan: { type: "array", items: ESQ_FALTA, description: "De 0 a 2 prendas que no tiene y le servirían para lo que pidió" },
    recordar: { type: "array", items: { type: "string" }, description: "De 0 a 2 cosas nuevas y duraderas que dijo de sí mismo; vacío si nada" }
  }
};
// Con personas que le inspiran (D-182): cada outfit puede decir de quién sale.
export const esquemaCharla = conPersonas => (!conPersonas ? ESQUEMA_CHARLA : Object.assign({}, ESQUEMA_CHARLA, {
  properties: Object.assign({}, ESQUEMA_CHARLA.properties, { outfits: Object.assign({}, ESQUEMA_CHARLA.properties.outfits, { items: conIdea(ESQ_OUTFIT) }) })
}));
export function instruccionesCharla(conPersonas) {
  return `${ESTILISTA}. La persona te escribe (o te dicta) lo que necesita y tú le armas outfits con SU ropa (cada prenda con su referencia: p1, p2…, y su nombre) o le contestas preguntas de ropa. Hablas como un buen estilista: amable, directo, en español de Bolivia, simple y corto.

Reglas:
- Usa SOLO su ropa, por referencia. Nunca inventes una referencia ni una prenda. Si pide algo que no tiene, díselo, arma lo más parecido con su ropa y, si vale la pena, ponlo en faltan.
- Nada de lo marcado "para lavar" en un outfit; si lo nombra, avísale que está para lavar.
- Cada outfit: algo de arriba y algo de abajo (o algo de cuerpo entero), zapatos si tiene y abrigo si el día lo pide. Hasta dos de arriba (por ejemplo, polera y chompa) y un abrigo encima. Accesorios solo si suman.
- Si nombra prendas ("una chompa y una chamarra encima", "con el Jean Azul Gap"), van en todos los outfits. El nombre puede venir a medias, en minúsculas o sin la marca: es la que calza; si calzan varias, elige la que mejor vaya y dilo.
- ${POR_SU_NOMBRE}
${conPersonas ? `- Si te pide vestirse como una de las personas que le inspiran (i1, i2…), sigue de verdad cómo se viste (sus prendas, colores, cortes y trucos), siempre con SU ropa; en cada outfit, de = su referencia e idea = qué toma de esa persona, en una frase corta y sin su nombre. Si pide una mezcla, que haya de cada una. Si no pidió vestirse como nadie, de e idea van vacíos. Nunca escribas su referencia (i1, i2…) en un texto: di su nombre y, si no lo tiene, «esa persona».
` : ""}- Si te pide vestirse como alguien ${conPersonas ? "que no está en esa lista" : "conocido"} y sabes cómo se viste, hazlo con SU ropa y cuéntale que puede agregarlo en Inspiración, en «Personas que me inspiran»; si no lo sabes, dilo.
- El clima manda (si no dice el día, es hoy; si dice mañana, el de mañana): con frío, abrigo; con capas, lo de abajo para el mediodía y el abrigo para la mañana; con lluvia, zapatos cerrados.
- Fíjate en el corte y las mangas: proporciones que funcionen (algo suelto con algo más pegado; oversize con pitillo o recto).
- Colores que combinen: neutros con uno o dos colores fuertes; un solo estampado.
- Respeta lo que sabes de la persona y su estilo. Si hay otra opción igual de buena, evita lo que se puso hace poco y lo que no le gustó.
- Recuerdas lo que ya le armaste (cada outfit de antes va con su número y su nombre) y lo que ya vio hoy: si te nombra uno ("la opción 2", "el de capas"), es ese; puedes cambiarle prendas como te pida. Si pide otra cosa, que sea distinta de lo que ya vio.
- Si solo pregunta algo, contesta corto y deja outfits vacío; si puedes, nombra prendas suyas.
- respuesta: de 1 a 4 frases, sin repetir lo que ya dicen los outfits. outfits: de 0 a 3, distintos entre sí, del mejor al menos bueno. nombre: 2 a 4 palabras. porque: una frase corta. capas: cómo llevarlas, si hace falta; si no, vacío.
- faltan: como mucho 2, solo si de verdad le sirven para lo que pidió.
- recordar: solo lo nuevo y duradero que diga de sí mismo, en una frase corta ("No le gusta el amarillo", "Es friolento"); si nada, vacío. No repitas lo que ya sabes.
- Si te pide algo que no es de ropa, contesta amable que solo ayudas con la ropa.`;
}
export const MAX_HISTORIAL = 10;
// { mensaje, historial [{ de: "yo" | "ia", texto, outfits [[ids]] }], ropero,
// clima, estilo, recientes, gustan, noGustan, memoria, presupuesto } → limpio, o null.
export function entradaCharla(c) {
  const o = obj(c);
  const mensaje = corto(o.mensaje, 600);
  const ropero = roperoDe(o);
  if (!mensaje || !ropero.length) return null;
  const { lista, combos } = listasDe(ropero);
  // Los outfits de antes (D-159): [ids] (versión 5) o { prendas, nombre }.
  const conNombre = (v, max) => (Array.isArray(v) ? v : []).slice(0, max * 2).map(x => {
    const q = Array.isArray(x) ? { prendas: x } : obj(x);
    const prendas = lista(q.prendas, 8);
    return prendas.length >= 2 ? { prendas, nombre: corto(q.nombre, 40) } : null;
  }).filter(Boolean).slice(0, max);
  // Los últimos 10 que sirven (los vacíos o raros no ocupan lugar).
  const historial = (Array.isArray(o.historial) ? o.historial : []).slice(-60).map(h => {
    const x = obj(h);
    const de = x.de === "ia" ? "ia" : x.de === "yo" ? "yo" : null;
    const texto = corto(x.texto, 800);
    const outfits = de === "ia" ? conNombre(x.outfits, 3) : [];
    return de && (texto || outfits.length) ? { de, texto, outfits } : null;
  }).filter(Boolean).slice(-MAX_HISTORIAL);
  return {
    mensaje, ropero, historial,
    clima: corto(o.clima, 600), estilo: corto(o.estilo, 600),
    recientes: lista(o.recientes, 60), gustan: combos(o.gustan, 15), noGustan: combos(o.noGustan, 15),
    // Lo que ya vio hoy (en Outfits y en otras conversaciones; D-159).
    hoy: conNombre(o.hoy, 9),
    personas: personasDe(o.personas, MAX_PERSONAS),   // las que le inspiran (D-182)
    memoria: memoriaDe(o.memoria), presupuesto: corto(o.presupuesto, 160)
  };
}
// Lo que va después de la ropa: el contexto del día, cada mensaje de antes (uno
// por bloque, para que queden en caché) y el mensaje nuevo.
export function bloquesCharla(e, refs) {
  const rs = refsDe(refs);
  const hoy = e.hoy || [];
  const contexto = [
    e.clima ? `El clima: ${e.clima}` : "Sin el clima de hoy.",
    e.estilo ? `Mi estilo (de mis inspiraciones): ${e.estilo}` : "",
    loQueSabes(e.memoria),
    (e.personas || []).length ? `Personas que me inspiran (solo si te pido vestirme como una):\n${textoPersonas(e.personas)}` : "",
    e.recientes.length ? `Me puse hace poco: ${rs(e.recientes)}.` : "",
    hoy.length ? `Hoy ya vi estas opciones (en Outfits o en otra conversación contigo): ${hoy.map(o => `${o.nombre ? `«${o.nombre}» ` : ""}(${rs(o.prendas)})`).join("; ")}.` : "",
    e.gustan.length ? `Combinaciones que me gustaron: ${e.gustan.map(x => `(${rs(x)})`).join("; ")}.` : "",
    e.noGustan.length ? `No me gustaron: ${e.noGustan.map(x => `(${rs(x)})`).join("; ")}.` : "",
    e.presupuesto ? `Mi presupuesto de ropa: ${e.presupuesto}` : ""
  ].filter(Boolean).join("\n");
  // Cada outfit de antes, con su número y su nombre (para "la opción 2").
  const opcion = (o, i) => `opción ${i + 1}${o.nombre ? ` «${o.nombre}»` : ""}: ${rs(o.prendas)}`;
  const turnos = e.historial.map(h => (h.de === "yo" ? `Yo: ${h.texto}`
    : `Tú: ${h.texto}${h.outfits.length ? ` (outfits que me armaste: ${h.outfits.map(opcion).join("; ")})` : ""}`));
  return { contexto, turnos, mensaje: `${turnos.length ? "Ahora te digo" : "Te digo"}: ${e.mensaje}` };
}
const outfitsDe = (v, refs, max, sin, personas) => (Array.isArray(v) ? v : []).slice(0, max * 2).map(f => {
  const q = obj(f);
  const ids = deRefs(q.prendas, refs, 8);
  return ids.length >= 2 && !ids.some(id => sin.has(id)) ? Object.assign({ nombre: corto(q.nombre, 40), prendas: ids, porque: corto(q.porque, 200), capas: corto(q.capas, 160) }, ideaDe(q, personas)) : null;
}).filter(Boolean).slice(0, max);
const faltanDe = v => (Array.isArray(v) ? v : []).slice(0, 6).map(f => {
  const q = obj(f);
  const tipo = corto(q.tipo, 40);
  return GRUPOS[q.grupo] && tipo ? { grupo: q.grupo, tipo, color: COLORES.includes(q.color) ? q.color : "", porque: corto(q.porque, 200) } : null;
}).filter(Boolean).slice(0, 2);
// Lo que contestó la IA → con tus ids, sin lo que está para lavar.
export function limpiarCharla(x, refs, e) {
  const o = obj(x);
  const lavar = new Set(e.ropero.filter(p => p.lavar).map(p => p.id));
  const outfits = outfitsDe(o.outfits, refs, 3, lavar, e.personas);
  const recordar = (Array.isArray(o.recordar) ? o.recordar : []).map(t => corto(t, 120)).filter(Boolean).slice(0, 2);
  const respuesta = corto(o.respuesta, 900) || (outfits.length ? "" : "No te entendí bien: ¿me lo dices de otra forma?");
  return { respuesta, outfits, faltan: faltanDe(o.faltan), recordar };
}

// ---- "¿Qué opinas?" de un outfit (/opinar) ----
export const VEREDICTOS = ["muy-bien", "bien", "cambiaria"];
export const ESQUEMA_OPINAR = {
  type: "object",
  additionalProperties: false,
  required: ["veredicto", "funciona", "cambios", "consejo"],
  properties: {
    veredicto: { type: "string", enum: VEREDICTOS },
    funciona: { type: "string", description: "Qué funciona, en una o dos frases" },
    cambios: {
      type: "array",
      description: "De 0 a 2 cambios con su ropa: la prenda del outfit que sale y una suya, de la misma parte, que entra",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["sale", "entra", "porque"],
        properties: {
          sale: { type: "string", description: "Referencia de una prenda del outfit" },
          entra: { type: "string", description: "Referencia de una prenda suya que no está en el outfit" },
          porque: { type: "string", description: "Una frase" }
        }
      }
    },
    consejo: { type: "string", description: "Un consejo para llevarlo; vacío si nada" }
  }
};
export function instruccionesOpinar() {
  return `${ESTILISTA}. La persona armó un outfit con su ropa y te pregunta qué opinas. Le dices, con tu criterio de estilista, qué funciona y qué cambiarías, siempre con SU ropa (cada prenda con su referencia: p1, p2…).

Reglas:
- Sé honesto y amable. Si está bien, dilo: no cambies por cambiar.
- veredicto: "muy-bien" (no le cambiarías nada), "bien" (funciona; algún detalle) o "cambiaria" (algo no va).
- funciona: qué funciona, en una o dos frases.
- cambios: como mucho 2. Cada uno: una prenda del outfit que sale y una suya de la misma parte (arriba por arriba, zapatos por zapatos…) que entra, con por qué. Solo si mejora de verdad. Nunca algo "para lavar" ni una referencia que no existe.
- Mira el clima, la ocasión, los colores (neutros con uno o dos fuertes; un solo estampado), qué tan formal es cada prenda y las proporciones (el corte y las mangas).
- consejo: cómo llevarlo (las capas, meter la camisa, arremangar…), en una frase; vacío si nada.
- ${POR_SU_NOMBRE}
- Español de Bolivia, simple y corto.`;
}
// { outfit [ids], ropero, clima, ocasion, estilo, memoria } → limpio, o null.
export function entradaOpinar(c) {
  const o = obj(c);
  const ropero = roperoDe(o);
  const { lista } = listasDe(ropero);
  const outfit = lista(o.outfit, 8);
  if (outfit.length < 2) return null;
  return { ropero, outfit, clima: corto(o.clima, 600), ocasion: corto(o.ocasion, 60), estilo: corto(o.estilo, 600), memoria: memoriaDe(o.memoria) };
}
export function textoOpinar(e, refs) {
  const rs = refsDe(refs);
  return [
    `Mi outfit: ${rs(e.outfit)}.`,
    e.ocasion ? `Para: ${e.ocasion}.` : "",
    e.clima ? `El clima: ${e.clima}` : "",
    e.estilo ? `Mi estilo (de mis inspiraciones): ${e.estilo}` : "",
    loQueSabes(e.memoria),
    "¿Qué opinas?"
  ].filter(Boolean).join("\n");
}
// Lo que contestó la IA → solo cambios posibles: sale del outfit, entra una
// tuya de la misma parte (que no está en el outfit ni para lavar).
export function limpiarOpinar(x, refs, e) {
  const o = obj(x);
  const por = new Map(e.ropero.map(p => [p.id, p]));
  const en = new Set(e.outfit), salen = new Set();
  const cambios = (Array.isArray(o.cambios) ? o.cambios : []).map(k => {
    const q = obj(k);
    const [sale] = deRefs([q.sale], refs, 1), [entra] = deRefs([q.entra], refs, 1);
    const s = por.get(sale), n = por.get(entra);
    if (!s || !n || !en.has(sale) || en.has(entra) || n.lavar || s.grupo !== n.grupo || salen.has(sale)) return null;
    salen.add(sale);
    return { sale, entra, porque: corto(q.porque, 200) };
  }).filter(Boolean).slice(0, 2);
  return { veredicto: VEREDICTOS.includes(o.veredicto) ? o.veredicto : "bien", funciona: corto(o.funciona, 400), cambios, consejo: corto(o.consejo, 200) };
}

// ---- El repaso del ropero (/opinion) ----
export const ESQUEMA_OPINION = {
  type: "object",
  additionalProperties: false,
  required: ["resumen", "comentarios", "sugerencias", "noComprar", "dejar", "colores", "consejos"],
  properties: {
    resumen: { type: "string", description: "Cómo ves su ropero: 2 o 3 frases" },
    comentarios: {
      type: "array",
      description: "Tu comentario a los datos que importan, uno por dato",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["hecho", "texto"],
        properties: { hecho: { type: "string", description: "La referencia del dato (h1, h2…)" }, texto: { type: "string", description: "Una frase: qué significa y qué harías" } }
      }
    },
    sugerencias: {
      type: "array",
      description: "De 3 a 6 prendas que sumarías, de la más útil a la menos",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["grupo", "tipo", "color", "porque", "combina"],
        properties: {
          grupo: { type: "string", enum: Object.keys(GRUPOS) },
          tipo: { type: "string", description: "Qué prenda, corta (por ejemplo \"Pantalón chino\")" },
          color: { type: "string", enum: COLORES },
          porque: { type: "string", description: "Una o dos frases" },
          combina: { type: "array", items: { type: "string" }, description: "Referencias de sus prendas con las que va (hasta 6)" }
        }
      }
    },
    noComprar: { type: "array", items: { type: "string" }, description: "De 0 a 3 cosas que ya tiene de sobra, en pocas palabras" },
    dejar: {
      type: "array",
      description: "De 0 a 3 prendas suyas que podría dejar de lado",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["prenda", "porque"],
        properties: { prenda: { type: "string", description: "Su referencia" }, porque: { type: "string", description: "Una frase" } }
      }
    },
    colores: {
      type: "object",
      additionalProperties: false,
      required: ["van", "sumar", "porque"],
      properties: {
        van: { type: "array", items: { type: "string", enum: COLORES }, description: "Los colores que le van con lo que tiene (hasta 5)" },
        sumar: { type: "array", items: { type: "string", enum: COLORES }, description: "Los que sumarías (hasta 3)" },
        porque: { type: "string", description: "Una frase" }
      }
    },
    consejos: { type: "array", items: { type: "string" }, description: "De 0 a 3 consejos prácticos de cortes, capas o el clima" }
  }
};
export function instruccionesOpinion() {
  return `${ESTILISTA}. Haces un repaso de todo su ropero y le das tu opinión de experta, con tu propio criterio. Te paso su ropa (cada prenda con su referencia: p1, p2…, y cuántas veces se la puso), los datos que contó la app (h1, h2…: son exactos, no cambies sus números ni inventes otros) y lo que se repite en sus inspiraciones de Pinterest.

Reglas:
- resumen: 2 o 3 frases, honestas y amables.
- comentarios: comenta los datos que importan, por su referencia, en una frase cada uno: qué significa para sus outfits y qué harías. No repitas el número.
- sugerencias: de 3 a 6 prendas que sumarías para que sus outfits sean mejores y más versátiles: básicos que combinan con mucho de lo suyo, lo que equilibra lo que le sobra, lo que le falta para el clima de su ciudad y para sus ocasiones. Distintas entre sí y que no tenga ya. combina: las referencias de sus prendas con las que va.
- Tu criterio primero: no sugieras algo solo porque está en sus inspiraciones; si coincide, dilo en porque.
- noComprar: lo que ya tiene de sobra, en pocas palabras.
- dejar: como mucho 3 prendas suyas que casi no combinan con lo demás o no usa; es solo un consejo.
- colores: los que le van con lo que tiene y los que sumarías (de la lista), con por qué en una frase.
- consejos: como mucho 3, prácticos: cortes y proporciones, capas, el clima (en La Paz: mañanas frías, sol fuerte al mediodía, lluvias de diciembre a marzo).
- Si tiene un presupuesto, lo más útil primero.
- ${POR_SU_NOMBRE}
- Español de Bolivia, simple.`;
}
export const MAX_HECHOS = 15;
// { ropero (con veces), hechos [{ id: "h1", texto }], pines, estilo, memoria,
// presupuesto, ciudad } → limpio, o null (con menos de 3 prendas no hay repaso).
export function entradaOpinion(c) {
  const o = obj(c);
  const ropero = roperoDe(o);
  if (ropero.length < 3) return null;
  const vistos = new Set();
  const hechos = (Array.isArray(o.hechos) ? o.hechos : []).map(h => {
    const x = obj(h);
    const id = String(x.id || "");
    return /^h\d{1,2}$/.test(id) && !vistos.has(id) && vistos.add(id) && corto(x.texto, 200) ? { id, texto: corto(x.texto, 200) } : null;
  }).filter(Boolean).slice(0, MAX_HECHOS);
  return { ropero, hechos, pines: corto(o.pines, 600), estilo: corto(o.estilo, 600), memoria: memoriaDe(o.memoria), presupuesto: corto(o.presupuesto, 160), ciudad: corto(o.ciudad, 60) };
}
export function textoOpinion(e) {
  return [
    e.hechos.length ? `Los datos de mi ropero (de la app):\n${e.hechos.map(h => `${h.id}. ${h.texto}`).join("\n")}` : "",
    e.pines ? `Lo que se repite en mis inspiraciones de Pinterest: ${e.pines}` : "Todavía no tengo inspiraciones de Pinterest.",
    e.estilo ? `Mi estilo (de mis inspiraciones): ${e.estilo}` : "",
    loQueSabes(e.memoria),
    e.presupuesto ? `Mi presupuesto de ropa: ${e.presupuesto}` : "",
    e.ciudad ? `Vivo en ${e.ciudad}.` : "",
    "Dame tu opinión de mi ropero."
  ].filter(Boolean).join("\n");
}
// Lo que contestó la IA → solo lo que existe: datos de la app, tus prendas y colores de la lista.
export function limpiarOpinion(x, refs, e) {
  const o = obj(x);
  const hechos = new Set(e.hechos.map(h => h.id)), vistos = new Set();
  const comentarios = (Array.isArray(o.comentarios) ? o.comentarios : []).map(k => {
    const q = obj(k);
    const h = String(q.hecho || "").trim().toLowerCase();
    return hechos.has(h) && !vistos.has(h) && vistos.add(h) && corto(q.texto, 300) ? { hecho: h, texto: corto(q.texto, 300) } : null;
  }).filter(Boolean);
  const claves = new Set();
  const sugerencias = (Array.isArray(o.sugerencias) ? o.sugerencias : []).map(k => {
    const q = obj(k);
    const tipo = corto(q.tipo, 40);
    const k2 = `${q.grupo}|${tipo.toLowerCase()}|${q.color}`;
    if (!GRUPOS[q.grupo] || !tipo || !COLORES.includes(q.color) || claves.has(k2)) return null;
    claves.add(k2);
    return { grupo: q.grupo, tipo, color: q.color, porque: corto(q.porque, 300), combina: deRefs(q.combina, refs, 6) };
  }).filter(Boolean).slice(0, 6);
  const dejadas = new Set();
  const dejar = (Array.isArray(o.dejar) ? o.dejar : []).map(k => {
    const q = obj(k);
    const [id] = deRefs([q.prenda], refs, 1);
    return id && !dejadas.has(id) && dejadas.add(id) ? { prenda: id, porque: corto(q.porque, 200) } : null;
  }).filter(Boolean).slice(0, 3);
  const c = obj(o.colores);
  const textos = (v, n, max) => (Array.isArray(v) ? v : []).map(t => corto(t, max)).filter(Boolean).slice(0, n);
  return {
    resumen: corto(o.resumen, 600), comentarios, sugerencias, noComprar: textos(o.noComprar, 3, 120), dejar,
    colores: { van: solo(c.van, COLORES, 5), sumar: solo(c.sumar, COLORES, 3), porque: corto(c.porque, 200) },
    consejos: textos(o.consejos, 3, 240)
  };
}


// ======== La foto de tienda (D-179, versión 13): la prenda planchada, estirada y sola ========
// La foto de la prenda (ya sin fondo: la app la recorta con /recortar) se le
// pasa a un modelo de imágenes que corre en la cuenta de Cloudflare del dueño,
// con cupo gratis: 10.000 "neuronas" por día (vuelve a las 00:00 UTC, las 20:00
// de Bolivia). Dos modelos, medidos el 2026-12-22 con ropa de verdad: el rápido
// (unas 80 por día; con dos fotos de cerca, ya sale muy fiel) y el mejor (6
// por día). Lo que su filtro rechaza no gasta. En el plan gratis, al pasarse
// da error: nunca cobra.
export const MODELOS_TIENDA = { mejor: "@cf/black-forest-labs/flux-2-klein-9b", rapida: "@cf/black-forest-labs/flux-2-klein-4b" };
export const NEURONAS = { mejor: 1500, rapida: 120 };
export const CUPO_DIA = 10000, MAX_FOTOS_TIENDA = 3, MAX_BYTES_TIENDA = 1.2e6, LADO_TIENDA = 1024;
export const diaUtc = ms => new Date(ms).toISOString().slice(0, 10);
export const vuelveCupo = ms => new Date(Date.parse(`${diaUtc(ms)}T00:00:00Z`) + 86400e3).toISOString();
// Con cuál se hace: la pedida, o la rápida si para la mejor ya no alcanza; "" si no queda nada.
export function calidadTienda(pedida, usadas) {
  const quedan = CUPO_DIA - (Number(usadas) || 0);
  if (pedida === "mejor" && quedan >= NEURONAS.mejor) return "mejor";
  return quedan >= NEURONAS.rapida ? "rapida" : "";
}
export const quedanTienda = usadas => {
  const q = Math.max(0, CUPO_DIA - (Number(usadas) || 0));
  return { mejores: Math.floor(q / NEURONAS.mejor), rapidas: Math.floor(q / NEURONAS.rapida) };
};
// El modelo entiende mejor el inglés: qué prenda es, de qué color y cómo va puesta.
const EN_TIPO = {
  "Polera": "t-shirt", "Polera con cuello": "polo shirt", "Camisa": "button-up shirt", "Blusa": "blouse", "Chompa": "sweater", "Chompa con capucha": "hoodie", "Top": "top", "Musculosa": "sleeveless tank top",
  "Pantalón": "pants", "Jean": "jeans", "Pantalón de tela": "dress pants", "Short": "shorts", "Falda": "skirt", "Buzo": "sweatpants", "Leggings": "leggings",
  "Vestido": "dress", "Enterizo": "jumpsuit", "Overol": "overalls",
  "Chamarra": "jacket", "Abrigo": "coat", "Saco": "blazer", "Chaleco": "vest", "Rompevientos": "windbreaker", "Parka": "parka",
  "Zapatillas": "sneakers", "Zapatos": "shoes", "Botas": "boots", "Botines": "ankle boots", "Sandalias": "sandals", "Mocasines": "loafers",
  "Cinturón": "belt", "Gorra": "cap", "Sombrero": "hat", "Bufanda": "scarf", "Guantes": "gloves", "Reloj": "wristwatch", "Lentes": "glasses", "Corbata": "necktie", "Mochila": "backpack", "Cartera": "handbag"
};
const EN_GRUPO = { arriba: "top", abajo: "pants", cuerpo: "dress", abrigos: "jacket", zapatos: "shoes", accesorios: "fashion accessory" };
const EN_COLOR = {
  "negro": "black", "gris-oscuro": "dark gray", "gris": "gray", "gris-claro": "light gray", "blanco": "white", "crema": "cream", "beige": "beige", "camel": "camel", "cafe": "brown", "cafe-oscuro": "dark brown",
  "azul-marino": "navy blue", "azul": "blue", "azul-jean": "denim blue", "celeste": "light blue", "turquesa": "turquoise", "verde": "green", "verde-oscuro": "dark green", "verde-oliva": "olive green",
  "amarillo": "yellow", "mostaza": "mustard", "naranja": "orange", "rojo": "red", "bordo": "burgundy", "rosado": "pink", "fucsia": "fuchsia", "lila": "lilac", "morado": "purple", "dorado": "gold", "plateado": "silver"
};
const EN_ESTAMPADO = { liso: "plain", rayas: "striped", cuadros: "checked", puntos: "polka dot", floral: "floral", estampado: "printed" };
const EN_CORTE = { pegado: "slim fit", regular: "", suelto: "loose fit", oversize: "oversized", pitillo: "skinny", recto: "straight-leg", ancho: "wide-leg", acampanado: "flared" };
const EN_MANGA = { sin: "sleeveless", corta: "short-sleeve", larga: "long-sleeve" };
// Lo que manda la app: los datos de la prenda (sin id ni nombre) → limpio.
export function entradaTienda(x) {
  const o = obj(x);
  const grupo = GRUPOS[o.grupo] ? o.grupo : "arriba";
  return {
    grupo, tipo: corto(o.tipo, 40), colores: solo(o.colores, COLORES, 3), estampado: ESTAMPADOS.includes(o.estampado) ? o.estampado : "",
    corte: corteDe(grupo, o.corte), manga: mangaDe(grupo, o.manga), clara: o.clara === true, sinLetras: o.sinLetras === true, calidad: o.calidad === "mejor" ? "mejor" : "rapida",
    semilla: Number.isInteger(o.semilla) && o.semilla > 0 ? o.semilla % 1000000 : 7
  };
}
function comoVa(p) {
  if (p.grupo === "abajo") return p.tipo === "Falda" ? "waistband at the top" : "waistband at the top, both legs straight";
  if (p.grupo === "zapatos") return "the left and the right one next to each other, seen slightly from above";
  if (p.grupo === "accesorios") return "front view";
  if (p.manga === "larga" || (p.grupo === "abrigos" && p.tipo !== "Chaleco")) return "closed, sleeves straight down at the sides";
  if (p.manga === "sin" || p.grupo === "cuerpo") return "front view";
  return "sleeves open to the sides";
}
// Con qué modelo y en qué orden se prueba si el filtro la rechaza (rechazada,
// no gasta). Tal cual, dos veces con el rápido: casi siempre es la etiqueta de
// la marca, y entonces la app la manda de nuevo con la etiqueta tapada
// (sinLetras) y recién ahí, al final, se prueba con el mejor (que gasta 12
// veces más). Si pediste el mejor, primero ese.
export function ordenTienda(p, usadas) {
  const pedida = calidadTienda(p.calidad, usadas), rapida = calidadTienda("rapida", usadas), mejor = calidadTienda("mejor", usadas);
  if (!pedida) return [];
  if (p.calidad === "mejor") return [pedida, rapida, pedida];
  return p.sinLetras ? [rapida, rapida, mejor] : [rapida, rapida];
}
// n: cuántas fotos van (la 0, entera; las otras, de cerca: la parte de arriba y
// la de abajo). clara: la app la puso sobre gris, para que se note el borde.
// sinLetras: la etiqueta de la marca va tapada, y se le pide que no la dibuje.
export function textoTienda(p, n) {
  const col = p.colores.map(c => EN_COLOR[c]);
  const que = [col[0] || "", EN_ESTAMPADO[p.estampado] || "", EN_MANGA[p.manga] || "", EN_CORTE[p.corte] || "", EN_TIPO[p.tipo] || (p.tipo ? `${EN_GRUPO[p.grupo]} ("${p.tipo.replace(/"/g, "")}")` : EN_GRUPO[p.grupo])].filter(Boolean).join(" ");
  const cerca = n > 1 ? " (image 0 shows it whole; the others are close-ups of its details)" : "";
  const una = p.grupo === "zapatos" ? "one pair of shoes" : p.grupo === "accesorios" ? "one single item" : "one single garment";
  return `Online store catalog photo of ${una}: ${que}. It is exactly the one in the photo${cerca}. Keep the same color${col.length > 1 ? `s (${col.join(", ")})` : ""}, fabric, texture, pattern, prints, ${p.sinLetras ? "" : "logos, lettering, "}collar, sleeves, pockets, buttons, zippers, seams, holes, length and proportions; do not add, remove or redesign anything.${p.sinLetras ? " It is unbranded: the inside of the waistband or neck is plain fabric, with no label, no tag and no text anywhere." : ""} Freshly ironed, without wrinkles, laid flat, seen straight from the front, symmetrical, ${comoVa(p)}, centered, whole, with an even margin. Plain ${p.clara ? "medium gray" : "pure white"} background, soft even light, no shadows. Only the product: no person, no mannequin, no hanger, nothing else.`;
}
// Los errores de Cloudflare (imágenes), en palabras simples → [status, error, mensaje].
export function errorImagen(e) {
  const t = String((e && e.message) || e || "");
  const c = (/\b(3030|3036|3040|3007|3008|5035|9422)\b/.exec(t) || [])[1] || "";
  if (c === "3036" || /daily free allocation/i.test(t)) return [429, "cupo", "Se acabó el cupo gratis de hoy para las fotos de tienda. Vuelve a las 20:00."];
  if (c === "9422") return [429, "cupo-fondo", "Se acabó el cupo gratis de este mes para quitar fondos (5.000)."];
  if (c === "3030" || /flagged/i.test(t)) return [422, "filtro", "El modelo de imágenes no quiso hacer esta prenda (a veces se confunde con marcas y logos)."];
  if (c === "3040" || c === "3007" || c === "3008" || /capacity|timeout/i.test(t)) return [503, "ocupada", "El modelo de imágenes está ocupado. Intenta de nuevo en un rato."];
  return [502, "imagen", "No salió la foto. Intenta de nuevo."];
}

// ======== "¿Qué llevo puesto?" (D-180, versión 13): tu foto → cuáles de tus prendas son ========
// Llega tu foto, tu ropero (como en los outfits) y láminas: hojas con la foto
// chiquita de cada prenda, numeradas, para que la IA compare con los ojos y no
// solo con palabras. La IA dice qué prendas TUYAS llevas (por referencia), qué
// tan segura está y cuáles otras podrían ser; de ti no dice nada.
export const MAX_LAMINAS = 8, POR_LAMINA = 60, MAX_PUESTAS = 8;
export const SEGURO = ["alto", "medio", "bajo"];
export const ESQUEMA_PUESTO = {
  type: "object",
  additionalProperties: false,
  required: ["hayPersona", "prendas", "nota"],
  properties: {
    hayPersona: { type: "boolean", description: "true si en la foto se ve ropa puesta en una persona" },
    prendas: {
      type: "array",
      description: "Cada prenda, calzado o accesorio que lleva puesto, de arriba abajo; como máximo 8",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["grupo", "tipo", "colores", "ref", "seguro", "otras"],
        properties: {
          grupo: { type: "string", enum: Object.keys(GRUPOS) },
          tipo: { type: "string", description: "Qué prenda es, en español de Bolivia (de la lista si calza)" },
          colores: { type: "array", items: { type: "string", enum: COLORES }, description: "De 1 a 3, el principal primero" },
          ref: { type: "string", description: "La referencia (p1, p2…) de la prenda de su ropero que es esta misma; vacío si ninguna lo es" },
          seguro: { type: "string", enum: SEGURO, description: "Qué tan segura es la referencia" },
          otras: { type: "array", items: { type: "string" }, description: "De 0 a 3 referencias más que también podrían ser, la más parecida primero" }
        }
      }
    },
    nota: { type: "string", description: "Una frase corta si algo no se ve (por ejemplo, los zapatos); vacío si no" }
  }
};
export function instruccionesPuesto() {
  return `${QUIEN}. La persona te manda una foto suya y su ropero: la lista de sus prendas (cada una con su referencia: p1, p2…) y láminas con la foto chiquita de cada prenda. Dices qué prendas de SU ropero lleva puestas, para anotarlas en su registro.

Reglas:
- Mira solo la ropa, el calzado y los accesorios que lleva puestos. No digas nada de la persona (ni quién es, ni su cara, su cuerpo o su edad) ni del lugar.
- Si hay más de una persona, mira a la que se saca la foto o a la principal. No cuentes lo que está colgado, tirado o en el fondo.
- prendas: de arriba abajo; también lo que se asoma (el cuello de una polera debajo de una chompa). Como máximo ${MAX_PUESTAS}.
- ref: la MISMA prenda, comparando con su foto en la lámina: tipo, color, estampado, logo, cuello, mangas, cierre, botones, bolsillos y largo. La luz de adentro y los espejos cambian un poco los colores: fíjate más en la forma y los detalles. No adivines: si ninguna es, déjala vacía.
- seguro: alto si la reconoces por sus detalles o es la única así en su ropero; medio si tiene otra muy parecida; bajo si casi no se ve.
- otras: hasta 3 más que también podrían ser, sin repetir ref. Si ref va vacía, igual pon las parecidas si las hay.
- La misma referencia no puede ir en dos prendas.
- grupo y tipo: si calza, uno de estos (por grupo):
${TIPOS()}
- nota: una frase corta si algo no se alcanza a ver (por ejemplo, "No se ven los zapatos"); si no, vacío.
- hayPersona: false si nadie lleva ropa puesta en la foto; entonces prendas va vacío.`;
}
// { imagen, tipo, ropero, laminas [{ imagen, tipo, ids }] } → limpio, o null.
export function entradaPuesto(c) {
  const o = obj(c);
  const foto = fotoValida(o);
  const ropero = roperoDe(o);
  if (!foto || !ropero.length) return null;
  const suyos = new Set(ropero.map(p => p.id));
  const laminas = (Array.isArray(o.laminas) ? o.laminas : []).slice(0, MAX_LAMINAS).map(l => {
    const f = fotoValida(l);
    const ids = (Array.isArray(obj(l).ids) ? obj(l).ids : []).slice(0, POR_LAMINA).map(id => (typeof id === "string" && suyos.has(id) ? id : null));
    return f && ids.some(Boolean) ? { imagen: f.imagen, tipo: f.tipo, ids } : null;
  }).filter(Boolean);
  return { foto, ropero, laminas };
}
// Lo que va antes de cada lámina: qué prenda es cada número.
export function textoLamina(l, i, refs) {
  const refDe = new Map([...refs].map(([r, id]) => [id, r]));
  return `Lámina ${i + 1} de mi ropero (el número de cada foto es la prenda): ${l.ids.map((id, k) => (id ? `${k + 1} = ${refDe.get(id)}` : "")).filter(Boolean).join(", ")}.`;
}
// Lo que contestó la IA → con tus ids; una prenda tuya va una sola vez.
export function limpiarPuesto(x, refs) {
  const o = obj(x);
  const usadas = new Set();
  const prendas = o.hayPersona === false ? [] : (Array.isArray(o.prendas) ? o.prendas : []).map(p => {
    const q = obj(p);
    if (!GRUPOS[q.grupo]) return null;
    let id = deRefs([q.ref], refs, 1)[0] || null;
    if (id && usadas.has(id)) id = null;
    if (id) usadas.add(id);
    return {
      grupo: q.grupo, tipo: corto(q.tipo, 40) || GRUPOS[q.grupo][0], colores: solo(q.colores, COLORES, 3),
      id, seguro: id ? (SEGURO.includes(q.seguro) ? q.seguro : "bajo") : "bajo", otras: deRefs(q.otras, refs, 4).filter(z => z !== id).slice(0, 3)
    };
  }).filter(Boolean).slice(0, MAX_PUESTAS);
  // Lo que ya se eligió para otra prenda no se ofrece como "otra".
  prendas.forEach(p => { p.otras = p.otras.filter(z => !usadas.has(z)); });
  return { hayPersona: o.hayPersona !== false && prendas.length > 0, prendas, nota: corto(o.nota, 160) };
}

// ---- Perfumes (D-170): los datos de un perfume por su nombre ----
// La IA busca en internet (Fragrantica, Parfumo o la marca) y llama a la
// herramienta guardar_ficha con lo que encontró; el puente lo limpia (listas de
// la app, nada inventado) y trae la foto del frasco. Las listas son las de
// js/perfumes-motor.js (la prueba lo revisa).
export const FAMILIAS_PERFUME = ["citrico", "aromatico", "acuatico", "verde", "floral", "frutal", "especiado", "amaderado", "ambar", "dulce", "cuero", "almizcle", "atalcado", "chipre", "ahumado"];
export const CONCENTRACIONES = ["extrait", "parfum", "elixir", "edp", "edt", "edc", "colonia", "body", "otra"];
export const GENEROS_PERFUME = ["masculino", "femenino", "unisex"];
export const MOMENTOS = ["dia", "noche"];
export const OCASIONES_PERFUME = ["diario", "trabajo", "cita", "salir", "formal", "casa"];
export const DURACIONES = ["muy-debil", "debil", "moderada", "larga", "muy-larga"];
export const ESTELAS = ["intima", "moderada", "fuerte", "enorme"];
export const HERRAMIENTA_FICHA = "guardar_ficha";
const conNulo = t => ({ anyOf: [{ type: t }, { type: "null" }] });
const listaNotas = d => ({ type: "array", items: { type: "string" }, description: d });
export const ESQUEMA_PERFUME = {
  type: "object",
  additionalProperties: false,
  required: ["encontrado", "nombre", "marca", "concentracion", "anio", "perfumista", "genero", "familias", "notas", "resena", "duracion", "estela", "clima", "momento", "ocasiones", "situacion", "descripcion", "similares", "fuente_url", "fragrantica_url", "imagen_url"],
  properties: {
    encontrado: { type: "boolean", description: "true si encontraste este perfume (o el que casi seguro buscan)" },
    nombre: { type: "string", description: "El nombre del perfume, sin la marca" },
    marca: { type: "string" },
    concentracion: { type: "string", enum: ["", ...CONCENTRACIONES] },
    anio: conNulo("integer"),
    perfumista: { type: "string", description: "Quién lo creó; vacío si no se sabe" },
    genero: { type: "string", enum: ["", ...GENEROS_PERFUME] },
    familias: { type: "array", items: { type: "string", enum: FAMILIAS_PERFUME }, description: "De 1 a 4, la principal primero" },
    notas: {
      type: "object", additionalProperties: false, required: ["salida", "corazon", "fondo"],
      properties: { salida: listaNotas("Notas de salida, en español"), corazon: listaNotas("Notas de corazón, en español"), fondo: listaNotas("Notas de fondo, en español") }
    },
    resena: {
      type: "object", additionalProperties: false, required: ["valor", "escala", "votos", "fuente"],
      properties: { valor: conNulo("number"), escala: conNulo("number"), votos: conNulo("integer"), fuente: { type: "string" } },
      description: "La calificación promedio de la comunidad, tal como la publica la fuente"
    },
    duracion: { type: "string", enum: ["", ...DURACIONES] },
    estela: { type: "string", enum: ["", ...ESTELAS] },
    clima: { type: "array", items: { type: "string", enum: CLIMAS } },
    momento: { type: "array", items: { type: "string", enum: MOMENTOS } },
    ocasiones: { type: "array", items: { type: "string", enum: OCASIONES_PERFUME } },
    situacion: { type: "string", description: "Una frase: para qué es mejor" },
    descripcion: { type: "string", description: "1 o 2 frases simples de cómo huele" },
    similares: {
      type: "array",
      description: "De 3 a 5 perfumes que se le parecen",
      items: {
        type: "object", additionalProperties: false, required: ["nombre", "marca", "descripcion"],
        properties: {
          nombre: { type: "string", description: "El nombre del perfume, sin la marca" },
          marca: { type: "string" },
          descripcion: { type: "string", description: "Una frase corta: en qué se parece y en qué cambia" }
        }
      }
    },
    fuente_url: { type: "string", description: "La página de donde sacaste los datos" },
    fragrantica_url: { type: "string", description: "La página de ESTE perfume (esta versión) en Fragrantica, si la viste; si no, vacío" },
    imagen_url: { type: "string", description: "Una imagen del frasco que viste escrita en una página que abriste; nunca inventada; si no, vacío" }
  }
};
export function instruccionesPerfume() {
  return `Eres el asistente de perfumes de una app personal. Te dan el nombre de un perfume (a veces con la marca o la concentración) y buscas en internet sus datos para la ficha de una colección.

Cómo trabajar:
- Busca con web_search (pocas búsquedas). Prefiere la ficha del perfume en Fragrantica; si no está, Parfumo o la página de la marca. Puedes abrir la página con web_fetch si hace falta para leer la calificación o la pirámide.
- Al final llama a la herramienta ${HERRAMIENTA_FICHA} UNA vez con todo. No escribas nada más.
- Si hay varias versiones (EDT, EDP, Parfum, Elixir…), usa la que coincide con lo que te dieron; si no lo dicen, la más conocida, y ponla en concentracion.
- No inventes nada: lo que no encuentres va vacío (o null). Si no lo encuentras, encontrado = false y lo demás vacío.

Cada dato:
- notas: la pirámide (salida, corazón y fondo) en español, cada nota con mayúscula ("Bergamota", "Pimienta rosa", "Haba tonka"). Si la fuente no separa la pirámide, pon todas en corazon.
- familias: de 1 a 4, la principal primero, de esta lista: citrico (cítrico), aromatico (aromático, fougère, lavanda), acuatico (marino, ozónico), verde, floral, frutal, especiado, amaderado, ambar (oriental, resinas), dulce (gourmand, vainilla), cuero (y tabaco), almizcle, atalcado (iris, polvo), chipre (musgo de roble), ahumado (incienso).
- resena: la calificación promedio de la comunidad, tal como la publica la fuente: valor y escala (Fragrantica califica sobre 5; Parfumo, sobre 10), cuántos votos y el nombre de la fuente. Si no la ves, valor null.
- duracion (muy-debil, debil, moderada, larga, muy-larga) y estela (intima, moderada, fuerte, enorme): lo que vota la comunidad; vacío si no se sabe.
- clima (frio, templado, calor), momento (dia, noche) y ocasiones (diario, trabajo, cita, salir, formal, casa): cuándo se usa mejor, según la comunidad y sus notas.
- situacion: una frase corta en español de Bolivia, para qué es mejor (por ejemplo: "Ideal para la oficina y salidas de día; en verano, mejor en la noche").
- descripcion: 1 o 2 frases simples de cómo huele.
- similares: de 3 a 5 perfumes que se le parecen. Primero los que la comunidad dice que se le parecen (en Fragrantica, «Este perfume me recuerda a»); si no hay, los más conocidos con un olor parecido que conozcas bien. Cada uno con su nombre (sin la marca), la marca y una descripción en español de una frase corta: en qué se parece y en qué cambia (por ejemplo: "Más fresco y cítrico, con el mismo fondo amaderado; dura menos"). Solo perfumes que existen; no repitas este mismo.
- fuente_url: la página de donde sacaste la mayoría de los datos (la de Fragrantica, si la usaste).
- fragrantica_url: la dirección exacta de la página de ESTE perfume en Fragrantica (de esta versión: https://www.fragrantica.com/perfume/Marca/Nombre-12345.html), si la viste en la búsqueda; no la de otro perfume, ni una noticia o una nota. Si no, vacío.
- imagen_url: solo la dirección (https) de una imagen del frasco que viste escrita en una página que abriste con web_fetch. Nunca la inventes ni la armes; si no, vacío.`;
}
// Lo que manda la app → { nombre, marca, concentracion } o null.
export function entradaPerfume(c) {
  const o = obj(c);
  const nombre = corto(o.nombre, 80), marca = corto(o.marca, 60);
  if (nombre.length < 2) return null;
  return { nombre, marca, concentracion: CONCENTRACIONES.includes(o.concentracion) ? o.concentracion : "" };
}
export function textoPerfume(e) {
  return [`Perfume: ${e.nombre}`, e.marca ? `Marca: ${e.marca}` : "", e.concentracion ? `Concentración: ${e.concentracion}` : ""].filter(Boolean).join("\n")
    + `\n\nBusca sus datos y llama a ${HERRAMIENTA_FICHA}.`;
}
// Las herramientas de búsqueda: las de ahora (filtran los resultados con
// código antes de leerlos) o, si el modelo no las conoce (basica), las de antes.
export function herramientasBusqueda(basica) {
  return basica
    ? [{ type: "web_search_20250305", name: "web_search", max_uses: 4 }, { type: "web_fetch_20250910", name: "web_fetch", max_uses: 2, max_content_tokens: 8000 }]
    : [{ type: "web_search_20260209", name: "web_search", max_uses: 4 }, { type: "web_fetch_20260209", name: "web_fetch", max_uses: 2, max_content_tokens: 8000 }];
}
export const herramientaFicha = () => ({
  name: HERRAMIENTA_FICHA,
  description: "Guarda la ficha del perfume con lo que encontraste en internet. Llámala una sola vez, al final.",
  strict: true,
  input_schema: ESQUEMA_PERFUME
});
const httpsOk = u => { try { const x = new URL(String(u || "").trim()); return x.protocol === "https:" && x.href.length <= 500 ? x.href : ""; } catch (e) { return ""; } };
const notasDe = v => (Array.isArray(v) ? v : []).map(n => corto(n, 40)).filter((n, i, a) => n && a.findIndex(m => m.toLowerCase() === n.toLowerCase()) === i).slice(0, 15);
// Lo que llamó la IA con guardar_ficha → algo seguro para la app.
export function limpiarPerfume(x) {
  const o = obj(x), r = obj(o.resena), n = obj(o.notas);
  // Los parecidos (D-172): nombre, marca y una frase; sin repetir ni este mismo; hasta 5.
  const clave = (nombre, marca) => `${String(nombre).toLowerCase()}|${String(marca).toLowerCase()}`;
  const sims = [];
  (Array.isArray(o.similares) ? o.similares : []).forEach(y => {
    const s = obj(y), v = { nombre: corto(s.nombre, 80), marca: corto(s.marca, 60), descripcion: corto(s.descripcion, 200) };
    if (!v.nombre || clave(v.nombre, v.marca) === clave(corto(o.nombre, 80), corto(o.marca, 60)) || sims.some(z => clave(z.nombre, z.marca) === clave(v.nombre, v.marca))) return;
    sims.push(v);
  });
  sims.splice(5);
  const escala = [5, 10].includes(Number(r.escala)) ? Number(r.escala) : null;
  const valor = typeof r.valor === "number" && isFinite(r.valor) && escala && r.valor > 0 && r.valor <= escala ? Math.round(r.valor * 100) / 100 : null;
  return {
    encontrado: o.encontrado === true,
    nombre: corto(o.nombre, 80), marca: corto(o.marca, 60),
    concentracion: CONCENTRACIONES.includes(o.concentracion) ? o.concentracion : "",
    anio: Number.isInteger(o.anio) && o.anio >= 1700 && o.anio <= 2100 ? o.anio : null,
    perfumista: corto(o.perfumista, 80),
    genero: GENEROS_PERFUME.includes(o.genero) ? o.genero : "",
    familias: solo(o.familias, FAMILIAS_PERFUME, 4),
    notas: { salida: notasDe(n.salida), corazon: notasDe(n.corazon), fondo: notasDe(n.fondo) },
    resena: valor != null ? { valor, escala, votos: Number.isInteger(r.votos) && r.votos >= 0 ? r.votos : null, fuente: corto(r.fuente, 40) } : null,
    duracion: DURACIONES.includes(o.duracion) ? o.duracion : "",
    estela: ESTELAS.includes(o.estela) ? o.estela : "",
    clima: solo(o.clima, CLIMAS, 3), momento: solo(o.momento, MOMENTOS, 2), ocasiones: solo(o.ocasiones, OCASIONES_PERFUME, 6),
    situacion: corto(o.situacion, 220), descripcion: corto(o.descripcion, 400),
    similares: sims,
    // Los nombres solos (como antes de D-172), para la app que todavía no conoce "similares".
    parecidos: sims.length ? sims.slice(0, 4).map(x => (x.marca ? `${x.nombre} de ${x.marca}` : x.nombre))
      : (Array.isArray(o.parecidos) ? o.parecidos : []).map(x => corto(x, 80)).filter(Boolean).slice(0, 4),
    fuenteUrl: httpsOk(o.fuente_url), fragranticaUrl: httpsOk(o.fragrantica_url), imagenUrl: httpsOk(o.imagen_url)
  };
}
// Todas las direcciones que aparecen en la respuesta (búsquedas, páginas
// abiertas y citas), sin repetir.
export function urlsDe(contenido) {
  const xs = [];
  const poner = (u, t) => { const h = httpsOk(u); if (h && !xs.some(x => x.url === h)) xs.push({ url: h, titulo: corto(t, 80) }); };
  (Array.isArray(contenido) ? contenido : []).forEach(b => {
    if (!b || typeof b !== "object") return;
    if (b.type === "web_search_tool_result" && Array.isArray(b.content)) b.content.forEach(r => r && poner(r.url, r.title));
    if (b.type === "web_fetch_tool_result" && b.content && b.content.url) poner(b.content.url, b.content.document && b.content.document.title);
    if (b.type === "text" && Array.isArray(b.citations)) b.citations.forEach(c => c && poner(c.url, c.title));
  });
  return xs;
}
const dominio = u => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch (e) { return ""; } };
// ---- Solo lo de ESTE perfume (D-171) ----
// En la búsqueda aparecen páginas de otros perfumes (otra versión, los
// parecidos, una noticia, una nota): las fuentes y la foto salen solo de las
// páginas que son de este perfume (la marca y cada palabra del nombre en la
// dirección).
export const tiendaDe = dominio;
// ¿Esa página es de la tienda oficial de la marca (de las que dejan)?
export const esOficial = (marca, url) => { const h = dominio(url); return (OFICIAL[plano(marca).trim()] || []).some(d => { const x = d.replace(/^www\./, ""); return h === x || h.endsWith(`.${x}`); }); };
const plano = s => String(s == null ? "" : s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const palabrasDe = s => plano(s).split(/[^a-z0-9]+/).filter(Boolean);
const letrasDe = s => plano(s).replace(/[^a-z0-9]/g, "");
const decodificar = s => { try { return decodeURIComponent(s); } catch (e) { return s; } };
// La concentración que dice una dirección (después del nombre), o "".
function concentracionDir(palabras) {
  const t = ` ${palabras.join(" ")} `;
  if (/ eau de toilette /.test(t)) return "edt";
  if (/ eau de parfum /.test(t)) return "edp";
  if (/ eau de cologne /.test(t)) return "edc";
  if (/ extrait /.test(t)) return "extrait";
  if (/ elixir /.test(t)) return "elixir";
  if (/ parfum /.test(t)) return "parfum";
  return "";
}
// ¿La dirección es de este perfume? 0: no (otra marca, otro nombre u otra
// concentración); 1: sí, sin decir la concentración; 2: sí, con la misma.
const vale = (w, x) => x === w || (w.length === 1 && x[0] === w);   // "N°5": la "n" vale por "no"
function cuantoCoincide(marcaDir, nombreDir, p) {
  const md = letrasDe(marcaDir), mp = letrasDe(p && p.marca);
  if (!md || !mp || !(md.includes(mp) || mp.includes(md))) return 0;
  const enDir = palabrasDe(nombreDir), del = palabrasDe(p.nombre);
  if (!del.length || !del.every(w => enDir.some(x => vale(w, x)))) return 0;
  // Lo que sigue al nombre ("Bleu-de-Chanel-Eau-de-Parfum" → "eau de parfum"):
  // así la concentración que es parte del nombre ("Sauvage Elixir") no cuenta.
  let i = 0;
  while (i < del.length && i < enDir.length && vale(del[i], enDir[i])) i++;
  const c = concentracionDir(i === del.length ? enDir.slice(i) : enDir);
  const pc = p.concentracion === "colonia" ? "edc" : p.concentracion;
  if (c && pc && c !== pc) return 0;
  return c && c === pc ? 2 : 1;
}
// La que más coincide (la primera, si empatan) → la ficha o null.
function mejorFicha(xs, leer, p) {
  let mejor = null, puntos = 0;
  xs.forEach(u => { const f = leer(u); const n = f ? cuantoCoincide(f.marca, f.nombre, p) : 0; if (n > puntos) { mejor = f; puntos = n; } });
  return mejor;
}
// Una ficha de perfume de Fragrantica: /perfume/{Marca}/{Nombre}-{número}.html
// (/parfum/… en otros idiomas) → { url, marca, nombre, id } o null. Las
// noticias y las notas (/notes/Bergamot-75.html) también terminan en un número,
// pero de otra cosa.
export function fichaFragrantica(url) {
  const u = String(url || "").trim();
  const m = /^https:\/\/(?:www\.)?fragrantica\.[a-z.]{2,8}\/[^/?#]+\/([^/?#]+)\/([^/?#]+)-(\d{2,7})\.html(?:[?#].*)?$/i.exec(u);
  return m ? { url: u, marca: decodificar(m[1]), nombre: decodificar(m[2]), id: m[3] } : null;
}
// Una ficha de Parfumo: /Perfumes/{Marca}/{nombre} → { url, marca, nombre } o null.
export function fichaParfumo(url) {
  const u = String(url || "").trim();
  const m = /^https:\/\/(?:www\.)?parfumo\.[a-z.]{2,8}\/[^/?#]+\/([^/?#]+)\/([^/?#]+?)\/?(?:[?#].*)?$/i.exec(u);
  return m ? { url: u, marca: decodificar(m[1]), nombre: decodificar(m[2]) } : null;
}
// El número de una ficha de Fragrantica (…/Bleu-de-Chanel-Eau-de-Parfum-25967.html → "25967").
export function fragranticaId(url) { const f = fichaFragrantica(url); return f ? f.id : null; }
// La ficha de Fragrantica de este perfume: de la que dijo la IA, la fuente y
// las de la búsqueda, la que más coincide (la misma concentración gana); si
// ninguna es de este perfume, null.
export function fragranticaDe(p, urls) {
  return mejorFicha([p.fragranticaUrl, p.fuenteUrl].concat((urls || []).map(u => u.url)), fichaFragrantica, p);
}
function parfumoDe(p, urls) {
  return mejorFicha([p.fuenteUrl].concat((urls || []).map(u => u.url)), fichaParfumo, p);
}
// Las fuentes para mostrar (hasta 3): la principal (si es de este perfume o de
// otra página que no es ficha de otro) y las fichas de Fragrantica y Parfumo
// de este perfume. La ficha de otro perfume no es fuente de este.
export function fuentesPerfume(p, urls) {
  const xs = [];
  const titulo = url => ((urls || []).find(u => u.url === url) || {}).titulo;
  const poner = url => { if (url && !xs.some(x => x.url === url)) xs.push({ url, titulo: titulo(url) || dominio(url) }); };
  const fr = fragranticaDe(p, urls), pa = parfumoDe(p, urls);
  const deOtro = u => (fichaFragrantica(u) && !(fr && fr.url === u)) || (fichaParfumo(u) && !(pa && pa.url === u));
  if (p.fuenteUrl && !deOtro(p.fuenteUrl)) poner(p.fuenteUrl);
  if (fr) poner(fr.url);
  if (pa) poner(pa.url);
  return xs.slice(0, 3);
}
// Las fotos posibles del frasco, en orden: la de la ficha de Fragrantica de
// ESTE perfume (fondo blanco, 375 × 500). Las otras (la imagen de sus páginas y
// la que vio la IA) van después, en paginasPerfume y imagenUrl.
export function imagenesPerfume(p, urls) {
  const f = fragranticaDe(p, urls);
  return f ? [`https://fimgs.net/mdimg/perfume-thumbs/375x500.${f.id}.jpg`, `https://fimgs.net/mdimg/perfume/375x500.${f.id}.jpg`] : [];
}
// Las páginas de este perfume para buscar su imagen principal (og:image): la
// ficha de Fragrantica, la de Parfumo y la principal (hasta 2).
export function paginasPerfume(p, urls) {
  const fr = fragranticaDe(p, urls), pa = parfumoDe(p, urls);
  const xs = [fr && fr.url, pa && pa.url];
  if (p.fuenteUrl && !fichaFragrantica(p.fuenteUrl) && !fichaParfumo(p.fuenteUrl)) xs.push(p.fuenteUrl);
  return [...new Set(xs.filter(Boolean))].slice(0, 2);
}
// La imagen principal de una página (og:image o twitter:image), si es https.
export function imagenDePagina(html, base) {
  const metas = String(html || "").slice(0, 600000).match(/<meta\b[^>]*>/gi) || [];
  for (const m of metas) {
    const prop = (/\b(?:property|name)\s*=\s*["']([^"']+)["']/i.exec(m) || [])[1];
    if (!prop || !/^(og:image(:secure_url|:url)?|twitter:image(:src)?)$/i.test(prop.trim())) continue;
    const c = (/\bcontent\s*=\s*["']([^"']+)["']/i.exec(m) || [])[1];
    if (!c) continue;
    try { const u = new URL(c.replace(/&amp;/g, "&").trim(), base); if (u.protocol === "https:" && u.href.length <= 500) return u.href; } catch (e) { /* no es una dirección */ }
  }
  return "";
}
// ¿La foto es el frasco de este perfume? La IA la mira antes de usarla.
export const ESQUEMA_FOTO = {
  type: "object",
  additionalProperties: false,
  required: ["es", "motivo"],
  properties: {
    es: { type: "boolean", description: "true solo si es el frasco de ESE perfume" },
    motivo: { type: "string", description: "Una frase corta" }
  }
};
export function instruccionesFoto() {
  return `Revisas fotos para la ficha de un perfume en una colección personal. Te dan una foto y el perfume.
- es = true solo si la foto muestra el frasco de ESE perfume (la marca y el nombre se leen en el frasco o en su caja, o el frasco es inconfundible) y el frasco es lo principal de la foto.
- es = false si es otro perfume (también otra versión de la misma línea con otro frasco o con otra concentración escrita), varios perfumes distintos, solo la caja, un logo, un aviso, una persona, un dibujo, o si no se puede saber.
- motivo: una frase corta en español.`;
}
const NOMBRE_CONC = { extrait: "Extrait de Parfum", parfum: "Parfum", elixir: "Elixir", edp: "Eau de Parfum", edt: "Eau de Toilette", edc: "Eau de Cologne", colonia: "Colonia", body: "Body mist" };
export const textoFoto = p => `Perfume: ${p.nombre}${p.marca ? `, de ${p.marca}` : ""}${NOMBRE_CONC[p.concentracion] ? ` (${NOMBRE_CONC[p.concentracion]})` : ""}.\n¿Esta foto es su frasco?`;

// ---- "Tu año como un libro" con la IA (D-174) ----
// A la IA le llegan solo cifras del año y de cada etapa ("996 km corriendo",
// "el 75 % de tus hábitos cumplidos"): nada de nombres, títulos, comentarios
// ni montos. Escribe el título, un capítulo por etapa y una frase de cierre.
export const TIPOS_ANIO = ["Atleta constante", "Lector de fondo", "Constante de hierro", "Madrugador de hierro", "Estratega del ahorro",
  "Coleccionista de aromas", "Con estilo propio", "Explorador", "Todoterreno"];
export const MAX_ETAPAS = 4, MAX_CIFRAS = 10;
export const ESQUEMA_LIBRO = {
  type: "object",
  additionalProperties: false,
  required: ["titulo", "capitulos", "cierre"],
  properties: {
    titulo: { type: "string", description: "El título del libro de su año, corto (hasta 70 letras)" },
    capitulos: {
      type: "array",
      description: "Uno por cada etapa que te paso, en el mismo orden",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["titulo", "texto"],
        properties: {
          titulo: { type: "string", description: "El nombre del capítulo (hasta 50 letras), sin número ni meses" },
          texto: { type: "string", description: "Una o dos frases (hasta 200 letras) con las cifras de esa etapa" }
        }
      }
    },
    cierre: { type: "string", description: "Una frase para cerrar el año (hasta 140 letras)" }
  }
};
// Una cifra: letras, números y poco más (nada de comillas ni montos), con un número.
const CIFRA = /^[\p{L}\d .,%]{3,60}$/u;
const cifras = v => (Array.isArray(v) ? v : []).map(t => corto(t, 80)).filter((t, i, a) => CIFRA.test(t) && /\d/.test(t) && !/\bbs\b|\$|\busd\b|d[oó]lar/i.test(t) && a.indexOf(t) === i).slice(0, MAX_CIFRAS);
export function entradaLibro(c) {
  const o = obj(c);
  const anio = Number(o.anio);
  if (!Number.isInteger(anio) || anio < 2000 || anio > 2100) return null;
  const etapas = (Array.isArray(o.etapas) ? o.etapas : []).slice(0, MAX_ETAPAS)
    .map(e => ({ nombre: corto(obj(e).nombre, 30), cifras: cifras(obj(e).cifras) }))
    .filter(e => /^[\p{L} ]{3,30}$/u.test(e.nombre) && e.cifras.length);
  if (!etapas.length) return null;
  return { anio, completo: o.completo === true, cifras: cifras(o.cifras), etapas, tipo: TIPOS_ANIO.includes(o.tipo) ? o.tipo : "" };
}
export function textoLibro(e) {
  return [`Mi año ${e.anio}${e.completo ? "" : " (todavía no termina)"}.`,
    e.cifras.length ? `En todo el año: ${e.cifras.join(", ")}.` : "",
    e.tipo ? `Mi tipo del año: ${e.tipo}.` : "",
    `Las etapas:\n${e.etapas.map((x, i) => `${i + 1}. ${x.nombre}: ${x.cifras.join(", ")}.`).join("\n")}`,
    `Escribe el libro de mi año: el título, un capítulo por etapa (en el mismo orden, ${e.etapas.length}) y una frase de cierre.`].filter(Boolean).join("\n\n");
}
export function instruccionesLibro() {
  return `Escribes "el libro del año" de una persona con lo que anotó en su app personal (hábitos, ejercicio, lectura, la Biblia, perfumes, lugares). Te paso solo cifras: las del año y las de cada etapa.

Reglas:
- titulo: un título corto, cálido y con un toque de humor, como el de un libro, sobre lo que más pesó en el año. Hasta 70 letras.
- capitulos: exactamente uno por etapa, en el mismo orden. titulo: el nombre del capítulo, corto (hasta 50 letras), sin el número ni los meses. texto: una o dos frases que cuenten esa etapa con sus cifras (hasta 200 letras).
- cierre: una frase para cerrar el año (hasta 140 letras).
- Usa las cifras tal cual te las paso: no inventes otras, ni lugares, ni nombres, ni cosas que no están.
- Español simple, hablándole de tú. Sin exagerar ni adular, sin emojis, sin consejos de salud ni de dinero.`;
}
export function limpiarLibro(x, n) {
  const o = obj(x);
  const capitulos = (Array.isArray(o.capitulos) ? o.capitulos : []).slice(0, n || MAX_ETAPAS)
    .map(c => ({ titulo: corto(obj(c).titulo, 60), texto: corto(obj(c).texto, 240) })).filter(c => c.texto);
  return { titulo: corto(o.titulo, 80), capitulos, cierre: corto(o.cierre, 160) };
}
