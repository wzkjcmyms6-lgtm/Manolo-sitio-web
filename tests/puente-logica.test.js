// Puente de Manolo (puente/src/logica.js, D-147): el token de Firebase (firma
// y datos), quién puede usar la IA, CORS, el costo y el tope, y lo que se le
// pide y se acepta de la IA al describir una prenda (con las mismas listas que
// js/ropa-motor.js).
const test = require("node:test");
const assert = require("node:assert/strict");
const R = require("../js/ropa-motor.js");

const cargar = () => import("../puente/src/logica.js");
const b64url = buf => Buffer.from(buf).toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const subtle = globalThis.crypto.subtle;

// Un par de llaves como las de Google y un token firmado con la privada.
async function llaves() {
  const par = await subtle.generateKey({ name: "RSASSA-PKCS1-v1_5", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" }, true, ["sign", "verify"]);
  const pub = await subtle.exportKey("jwk", par.publicKey);
  return { privada: par.privateKey, jwks: { keys: [Object.assign({ kid: "k1", alg: "RS256", use: "sig" }, { kty: pub.kty, n: pub.n, e: pub.e })] } };
}
async function token(privada, payload, header) {
  const h = b64url(JSON.stringify(Object.assign({ alg: "RS256", kid: "k1", typ: "JWT" }, header || {})));
  const p = b64url(JSON.stringify(payload));
  const firma = await subtle.sign("RSASSA-PKCS1-v1_5", privada, new TextEncoder().encode(`${h}.${p}`));
  return `${h}.${p}.${b64url(firma)}`;
}
const AHORA = 1795000000;
const bueno = (extra) => Object.assign({ aud: "manolo-4c57b", iss: "https://securetoken.google.com/manolo-4c57b", sub: "dueno123", iat: AHORA - 60, auth_time: AHORA - 3600, exp: AHORA + 3000 }, extra || {});

test("token de Firebase: el bueno pasa, los demás no", async () => {
  const L = await cargar();
  const { privada, jwks } = await llaves();
  const ok = await L.verificarToken(await token(privada, bueno()), jwks, "manolo-4c57b", AHORA, subtle);
  assert.deepEqual(ok, { ok: true, uid: "dueno123" });
  const motivo = async (t, proyecto) => (await L.verificarToken(t, jwks, proyecto || "manolo-4c57b", AHORA, subtle)).motivo;
  assert.equal(await motivo(await token(privada, bueno({ exp: AHORA - 1 }))), "vencido");
  assert.equal(await motivo(await token(privada, bueno({ aud: "otro-proyecto", iss: "https://securetoken.google.com/otro-proyecto" }))), "proyecto");
  assert.equal(await motivo(await token(privada, bueno()), "otro"), "proyecto");
  assert.equal(await motivo(await token(privada, bueno({ iat: AHORA + 3600 }))), "fecha");
  assert.equal(await motivo(await token(privada, bueno({ sub: "" }))), "usuario");
  assert.equal(await motivo(await token(privada, bueno(), { kid: "otra" })), "llave");
  assert.equal(await motivo(await token(privada, bueno(), { alg: "none" })), "algoritmo");
  assert.equal(await motivo("no.es.token"), "formato");
  assert.equal(await motivo(""), "formato");
  // Firmado por otra llave (alguien que no es Google).
  const otra = await llaves();
  assert.equal(await motivo(await token(otra.privada, bueno())), "firma");
  // Cambiar el usuario sin volver a firmar.
  const t = (await token(privada, bueno())).split(".");
  t[1] = b64url(JSON.stringify(bueno({ sub: "intruso" })));
  assert.equal(await motivo(t.join(".")), "firma");
});

test("solo los usuarios de la lista usan la IA; CORS solo para Manolo", async () => {
  const L = await cargar();
  assert.equal(L.permitido("dueno123", "dueno123"), true);
  assert.equal(L.permitido("dueno123", " otro , dueno123 "), true);
  assert.equal(L.permitido("otro", "dueno123"), false);
  assert.equal(L.permitido("", ""), false);
  assert.equal(L.permitido("x", undefined), false);
  const h = L.cors("https://wzkjcmyms6-lgtm.github.io", "https://wzkjcmyms6-lgtm.github.io");
  assert.equal(h["Access-Control-Allow-Origin"], "https://wzkjcmyms6-lgtm.github.io");
  assert.equal(L.cors("https://malo.example", "https://wzkjcmyms6-lgtm.github.io")["Access-Control-Allow-Origin"], undefined);
  assert.equal(L.cors("http://localhost:8080", "")["Access-Control-Allow-Origin"], "http://localhost:8080");
  assert.match(h["Access-Control-Allow-Headers"], /Authorization/);
});

test("el costo de cada respuesta, el mes en Bolivia y el tope", async () => {
  const L = await cargar();
  // 2.600 de entrada y 700 de salida: 2600 × 4 + 700 × 20 = 24.400 por millón.
  assert.equal(L.redondo(L.costo({ input_tokens: 2600, output_tokens: 700 })), 0.0244);
  assert.equal(L.redondo(L.costo({ input_tokens: 1000, cache_read_input_tokens: 10000, output_tokens: 0 })), 0.006);
  assert.equal(L.redondo(L.costo({ input_tokens: 0, output_tokens: 0, server_tool_use: { web_search_requests: 3 } })), 0.03);
  assert.equal(L.costo(null), 0);
  assert.equal(L.costo({ input_tokens: -5, output_tokens: "x" }), 0);
  assert.equal(L.mesDe(Date.UTC(2026, 11, 1, 2)), "2026-11", "a las 22:00 del 30 de noviembre en La Paz todavía es noviembre");
  assert.equal(L.mesDe(Date.UTC(2026, 11, 1, 5)), "2026-12");
  assert.equal(L.topeValido("8"), 8);
  assert.equal(L.topeValido(12.345), 12.35);
  assert.equal(L.topeValido(0), null);
  assert.equal(L.topeValido(500), null);
  assert.equal(L.topeValido("nada"), null);
});

test("las listas del puente son las mismas que las de la app", async () => {
  const L = await cargar();
  assert.deepEqual(Object.keys(L.GRUPOS), R.GRUPOS.map(g => g.id));
  R.GRUPOS.forEach(g => assert.deepEqual(L.GRUPOS[g.id], g.tipos.map(t => t[0]), g.id));
  assert.deepEqual(L.COLORES, R.COLORES.map(c => c.id));
  assert.deepEqual(L.ESTAMPADOS, R.ESTAMPADOS.map(e => e[0]));
  assert.deepEqual(L.ESTILOS, R.ESTILOS.map(e => e[0]));
  assert.deepEqual(L.CLIMAS, R.CLIMAS.map(c => c[0]));
  assert.deepEqual(L.CORTES, R.CORTES.map(c => c[0]));
  assert.deepEqual(L.CORTES_DE, R.CORTES_DE);
  assert.deepEqual(L.MANGAS, R.MANGAS.map(m => m[0]));
  assert.deepEqual(L.CON_MANGA, R.CON_MANGA);
});

test("el esquema y las instrucciones para describir una prenda", async () => {
  const L = await cargar();
  const s = L.ESQUEMA_PRENDA;
  assert.equal(s.additionalProperties, false);
  assert.deepEqual([...s.required].sort(), Object.keys(s.properties).sort(), "todo es obligatorio (salidas con esquema)");
  const sinLimites = JSON.stringify(s);
  assert.ok(!/minimum|maximum|minItems|maxItems|minLength|maxLength/.test(sinLimites), "sin límites que el esquema no acepta");
  const i = L.instruccionesPrenda();
  assert.match(i, /Chompa con capucha/);
  assert.match(i, /No inventes la marca/);
  // El corte y las mangas (D-154): con vacío para "no se nota" o "no va".
  assert.deepEqual(s.properties.corte.enum, ["", ...L.CORTES]);
  assert.deepEqual(s.properties.manga.enum, ["", "sin", "corta", "larga"]);
  assert.match(i, /pitillo \(ajustado hasta el tobillo\)/);
  assert.match(i, /manga: solo arriba y cuerpo entero/);
});

test("lo que contesta la IA se limpia antes de llegar al formulario", async () => {
  const L = await cargar();
  const p = L.limpiarPrenda({ esPrenda: true, varias: false, grupo: "abajo", tipo: "  Jean  ", colores: ["azul-jean", "azul-jean", "violeta", "blanco", "negro", "rojo"], estampado: "lunares", tela: "Jean", estilo: ["casual", "nada"], clima: ["frio", "templado"], formalidad: 2.4, marca: "Levi's" });
  assert.deepEqual(p, { esPrenda: true, varias: false, grupo: "abajo", tipo: "Jean", colores: ["azul-jean", "blanco", "negro"], estampado: "liso", tela: "Jean", corte: "", manga: "", estilo: ["casual"], clima: ["frio", "templado"], formalidad: 2, marca: "Levi's" });
  // El corte y las mangas, solo si van con el grupo (D-154).
  const recto = L.limpiarPrenda({ grupo: "abajo", tipo: "Jean", corte: "recto", manga: "larga" });
  assert.equal(recto.corte, "recto");
  assert.equal(recto.manga, "", "un jean no tiene mangas");
  const polera = L.limpiarPrenda({ grupo: "arriba", tipo: "Polera", corte: "pitillo", manga: "corta" });
  assert.equal(polera.corte, "", "una polera no es pitillo");
  assert.equal(polera.manga, "corta");
  assert.equal(L.limpiarPrenda({ grupo: "zapatos", tipo: "Botas", corte: "pegado", manga: "sin" }).corte, "", "zapatos sin corte");
  assert.equal(R.nombreCorte(R.normalizar("y", L.limpiarPrenda({ grupo: "arriba", tipo: "Polera", corte: "pegado" })).corte, "Polera"), "Pegada");
  const raro = L.limpiarPrenda({ grupo: "luna", formalidad: 9, varias: "si", esPrenda: false });
  assert.equal(raro.grupo, "arriba");
  assert.equal(raro.tipo, "Polera");
  assert.equal(raro.formalidad, null);
  assert.equal(raro.varias, false);
  assert.equal(raro.esPrenda, false);
  assert.deepEqual(L.limpiarPrenda(null).colores, []);
  // Y la app lo entiende tal cual.
  const n = R.normalizar("x", p);
  assert.equal(R.titulo(n), "Jean Azul Levi's");
});

test("la foto que manda Manolo", async () => {
  const L = await cargar();
  const img = "A".repeat(5000);
  assert.deepEqual(L.fotoValida({ tipo: "image/jpeg", imagen: img }), { tipo: "image/jpeg", imagen: img });
  assert.equal(L.fotoValida({ tipo: "image/gif", imagen: img }), null);
  assert.equal(L.fotoValida({ tipo: "image/jpeg", imagen: "corta" }), null);
  assert.equal(L.fotoValida({ tipo: "image/jpeg", imagen: "A".repeat(4.3e6) }), null);
  assert.equal(L.fotoValida({ tipo: "image/jpeg", imagen: img + "<script>" }), null);
  assert.equal(L.fotoValida(null), null);
});

// Cada objeto del esquema: additionalProperties false y todo obligatorio; sin límites.
function revisarEsquema(s, donde) {
  if (s.type === "object") {
    assert.equal(s.additionalProperties, false, `${donde}: additionalProperties`);
    assert.deepEqual([...s.required].sort(), Object.keys(s.properties).sort(), `${donde}: todo obligatorio`);
    Object.entries(s.properties).forEach(([k, v]) => revisarEsquema(v, `${donde}.${k}`));
  }
  if (s.type === "array") revisarEsquema(s.items, `${donde}[]`);
  assert.ok(!/minimum|maximum|minItems|maxItems|minLength|maxLength|multipleOf/.test(JSON.stringify(s)), `${donde}: sin límites`);
}

test("inspiración (D-148): esquemas e instrucciones, sin el nombre de la app", async () => {
  const L = await cargar();
  revisarEsquema(L.ESQUEMA_INSPIRACION, "inspiracion");
  revisarEsquema(L.ESQUEMA_LOOK, "look");
  revisarEsquema(L.ESQUEMA_ESTILO, "estilo");
  assert.deepEqual(L.ESQUEMA_INSPIRACION.properties.prendas.items.properties.colores.items.enum, R.COLORES.map(c => c.id));
  const todas = [L.instruccionesPrenda(), L.instruccionesInspiracion(), L.instruccionesLook(), L.instruccionesEstilo()];
  todas.forEach(t => assert.ok(!/Manolo/.test(t), "las instrucciones no dicen el nombre de la app"));
  assert.match(L.instruccionesInspiracion(), /No describas a la persona/);
  assert.match(L.instruccionesInspiracion(), /Chompa con capucha/);
  assert.match(L.instruccionesLook(), /SOLO su ropa/);
  assert.match(L.instruccionesLook(), /Nunca inventes una referencia/);
  assert.match(L.instruccionesEstilo(), /nunca de la persona/);
});

const PIN = {
  esRopa: true, resumen: "Casual de invierno: abrigo camel largo con jean recto", estilo: ["casual", "clasico"], clima: ["frio"], formalidad: 2, ocasion: "fin de semana",
  prendas: [
    { grupo: "abrigos", tipo: "Abrigo", colores: ["camel"], estampado: "liso", tela: "Lana", detalle: "largo" },
    { grupo: "arriba", tipo: "Chompa", colores: ["crema"], estampado: "liso", tela: "Punto", detalle: "cuello alto" },
    { grupo: "abajo", tipo: "Jean", colores: ["azul-jean"], estampado: "liso", tela: "Jean", detalle: "recto" },
    { grupo: "zapatos", tipo: "Botines", colores: ["cafe"], estampado: "liso", tela: "Cuero", detalle: "" }
  ]
};

test("lo que la IA vio en un pin se limpia", async () => {
  const L = await cargar();
  const x = L.limpiarInspiracion(Object.assign({}, PIN, {
    prendas: PIN.prendas.concat([{ grupo: "luna", tipo: "X" }, { grupo: "accesorios", tipo: "", colores: ["violeta", "negro"], estampado: "raro", tela: 5, detalle: "  muy   largo  " }]),
    estilo: ["casual", "casual", "hippie"], formalidad: 7, ocasion: "x".repeat(200)
  }));
  assert.equal(x.prendas.length, 5, "sin la de un grupo que no existe");
  assert.deepEqual(x.prendas[4], { grupo: "accesorios", tipo: "Cinturón", colores: ["negro"], estampado: "liso", tela: "5", detalle: "muy largo" });
  assert.deepEqual(x.estilo, ["casual"]);
  assert.equal(x.formalidad, null);
  assert.equal(x.ocasion.length, 60);
  const muchas = L.limpiarInspiracion({ prendas: Array.from({ length: 12 }, () => PIN.prendas[0]) });
  assert.equal(muchas.prendas.length, 8);
  assert.deepEqual(L.limpiarInspiracion({ esRopa: false, prendas: PIN.prendas }).prendas, [], "sin ropa: sin prendas");
  assert.equal(L.limpiarInspiracion(null).esRopa, true);
});

test("armar el look: el ropero va con referencias cortas y vuelve con tus ids", async () => {
  const L = await cargar();
  const ropero = [
    { id: "abc123", grupo: "abrigos", tipo: "Abrigo", colores: ["beige"], estampado: "liso", tela: "Lana", estilo: ["clasico"], clima: ["frio"], formalidad: 3, marca: "Zara", notas: "regalo de mi mamá", precio: 500, talla: "M" },
    { id: "jean_1", grupo: "abajo", tipo: "Jean", colores: ["azul-jean"], estampado: "liso", tela: "Jean", estilo: ["casual"], clima: ["frio", "templado"], formalidad: 2, lavar: true },
    { id: "jean_1", grupo: "abajo", tipo: "Repetido" },
    { id: "mal id!", grupo: "abajo", tipo: "Jean" },
    { id: "zz", grupo: "luna", tipo: "Jean" },
    { id: "polera-9", grupo: "arriba", tipo: "Polera", colores: ["blanco"] }
  ];
  const e = L.entradaLook({ pin: PIN, ropero });
  assert.deepEqual(e.ropero.map(p => p.id), ["abc123", "jean_1", "polera-9"], "solo ids válidos, sin repetir");
  assert.ok(!("notas" in e.ropero[0]) && !("precio" in e.ropero[0]) && !("talla" in e.ropero[0]), "sin notas, precio ni talla");
  assert.equal(L.entradaLook({ pin: { prendas: [] }, ropero }), null, "sin prendas en el pin, nada");
  assert.equal(L.entradaLook({ pin: PIN, ropero: [] }), null, "sin ropero, nada");
  const { texto, refs } = L.textoRopero(e.ropero);
  assert.equal(texto.split("\n")[1], "p1 · abrigos · Abrigo · beige · Lana · clasico · frio · formal 3 · Zara");
  assert.equal(texto.split("\n")[2], "p2 · abajo · Jean · azul jean · Jean · casual · frio, templado · formal 2 · para lavar");
  // Con el corte y las mangas (D-154); lo que no va con el grupo no llega.
  const conCorte = L.entradaLook({ pin: PIN, ropero: [
    { id: "pol", grupo: "arriba", tipo: "Polera", colores: ["negro"], corte: "pegado", manga: "corta" },
    { id: "jn", grupo: "abajo", tipo: "Jean", colores: ["azul-jean"], corte: "oversize", manga: "larga" }
  ] });
  const lineas = L.textoRopero(conCorte.ropero).texto.split("\n");
  assert.equal(lineas[1], "p1 · arriba · Polera · corte pegado · manga corta · negro");
  assert.equal(lineas[2], "p2 · abajo · Jean · azul jean", "oversize no es un corte de pantalón y un jean no tiene mangas");
  assert.ok(!/abc123|jean_1|polera-9|regalo/.test(texto), "la IA no ve tus ids ni tus notas");
  assert.deepEqual([...refs.entries()], [["p1", "abc123"], ["p2", "jean_1"], ["p3", "polera-9"]]);
  const t = L.textoLook(e.pin);
  assert.match(t, /^El look de inspiración: Casual de invierno/);
  assert.match(t, /1\. abrigos · Abrigo · camel · Lana · largo/);
  assert.match(t, /4\. zapatos · Botines · cafe · Cuero/);
  // Lo que contesta la IA.
  const look = L.limpiarLook({
    prendas: [
      { pin: 1, ref: "p1", parecido: "parecida", porque: "Mismo largo, en beige." },
      { pin: 3, ref: "P2", parecido: "igual", porque: "Tu jean." },
      { pin: 2, ref: "p9", parecido: "igual", porque: "no existe" },
      { pin: 3, ref: "p3", parecido: "igual", porque: "esa ya está" },
      { pin: 2, ref: "p1", parecido: "igual", porque: "repetida" },
      { pin: 9, ref: "p3", parecido: "igual", porque: "fuera de rango" }
    ],
    faltan: [{ pin: 4, grupo: "zapatos", tipo: "Botines", colores: ["cafe"], porque: "No tienes botines." }, { pin: 1, grupo: "abrigos", tipo: "Abrigo", colores: [], porque: "ya cubierta" }, { pin: 2, grupo: "luna", tipo: "x", colores: [], porque: "" }],
    consejo: "Dobla el jean una vez."
  }, refs, 4);
  assert.deepEqual(look.prendas, [
    { pin: 1, id: "abc123", parecido: "parecida", porque: "Mismo largo, en beige." },
    { pin: 3, id: "jean_1", parecido: "igual", porque: "Tu jean." }
  ]);
  assert.deepEqual(look.faltan, [{ pin: 4, grupo: "zapatos", tipo: "Botines", colores: ["cafe"], porque: "No tienes botines." }]);
  assert.equal(look.consejo, "Dobla el jean una vez.");
  assert.deepEqual(L.limpiarLook(null, refs, 4), { prendas: [], faltan: [], consejo: "" });
});

test("mi estilo: desde 3 pines, y lo que contesta la IA se limpia", async () => {
  const L = await cargar();
  assert.equal(L.entradaEstilo({ pines: [PIN, PIN] }), null);
  assert.equal(L.entradaEstilo({ pines: [PIN, PIN, { esRopa: false }] }), null, "los que no tienen ropa no cuentan");
  const e = L.entradaEstilo({ pines: [PIN, PIN, PIN] });
  assert.equal(e.pines.length, 3);
  const t = L.textoEstilo(e.pines);
  assert.match(t, /^Mis pines de inspiración/);
  assert.match(t, /1\. Casual de invierno: abrigo camel largo con jean recto \(casual, clasico\): Abrigo camel largo; Chompa crema cuello alto; Jean azul jean recto; Botines cafe\./);
  const s = L.limpiarEstilo({ resumen: " Te gusta lo   neutro. ", claves: ["neutros", "neutros", "", "capas", "a", "b", "c", "d", "e"], colores: ["camel", "nada", "negro"], prendas: ["Abrigo largo"] });
  assert.deepEqual(s, { resumen: "Te gusta lo neutro.", claves: ["neutros", "capas", "a", "b", "c", "d"], colores: ["camel", "negro"], prendas: ["Abrigo largo"] });
});

test("outfits (D-149): esquema, lo que llega, el pedido y lo que contesta la IA", async () => {
  const L = await cargar();
  revisarEsquema(L.ESQUEMA_OUTFITS, "outfits");
  assert.ok(!/Manolo/.test(L.instruccionesOutfits()));
  assert.match(L.instruccionesOutfits(), /Usa SOLO su ropa/);
  const ropero = [
    { id: "idPol1", grupo: "arriba", tipo: "Polera", colores: ["blanco"], clima: ["templado"], notas: "secreta" },
    { id: "idJean2", grupo: "abajo", tipo: "Jean", colores: ["azul-jean"] },
    { id: "idZap3", grupo: "zapatos", tipo: "Zapatillas", colores: ["blanco"] },
    { id: "idCha4", grupo: "abrigos", tipo: "Chamarra", colores: ["verde-oliva"], clima: ["frio"] },
    { id: "idSucia5", grupo: "arriba", tipo: "Camisa", colores: ["celeste"], lavar: true },
    { id: "mal id", grupo: "arriba", tipo: "X" }
  ];
  const e = L.entradaOutfits({
    ropero, clima: "En La Paz (Bolivia): sensación de 9 a 20 °C.", necesidades: { base: "templado", abrigo: "abrigo", capas: true, lluvia: "nada", sol: true },
    ocasion: "Trabajo", estilo: "Neutros y cortes rectos.", recientes: ["idJean2", "otro"], gustan: [["idPol1", "idJean2"], ["solo"]], noGustan: [["idPol1", "idJean2", "idZap3"]], evitar: [["idCha4", "idPol1", "idJean2", "idZap3"]], base: "idCha4"
  });
  assert.deepEqual(e.ropero.map(p => p.id), ["idPol1", "idJean2", "idZap3", "idCha4"], "sin lo que está para lavar ni ids raros");
  assert.deepEqual(e.necesidades, { base: "templado", abrigo: "abrigo", capas: true, lluvia: "", tormenta: false, nieve: false, viento: false, sol: true });
  assert.deepEqual(e.recientes, ["idJean2"]);
  assert.deepEqual(e.gustan, [["idPol1", "idJean2"]]);
  assert.equal(e.base, "idCha4");
  assert.equal(L.entradaOutfits({ ropero: ropero.slice(0, 1) }), null, "con una prenda no se arma nada");
  const { texto, refs } = L.textoRopero(e.ropero);
  const t = L.textoOutfits(e, refs);
  assert.match(t, /^El día: En La Paz \(Bolivia\)/);
  assert.match(t, /Lo que pide: ropa de templado; abrigo para el frío; capas \(mañana fresca/);
  assert.match(t, /Ocasión: Trabajo\./);
  assert.match(t, /Me puse hace poco \(mejor no repetir\): p2\./);
  assert.match(t, /Combinaciones que me gustaron: \(p1, p2\)\./);
  assert.match(t, /No me gustaron \(no las repitas\): \(p1, p2, p3\)\./);
  assert.match(t, /Ya vi estas \(dame otras\): \(p4, p1, p2, p3\)\./);
  assert.match(t, /Tiene que ir sí o sí: p4\./);
  assert.match(t, /Arma 5 outfits, del mejor al menos bueno\.$/, "3 para ver y 2 por si pide otra opción");
  assert.match(L.instruccionesOutfits(), /los tres primeros son los que va a ver/);
  assert.ok(!/idPol1|idJean2|idZap3|idCha4|secreta/.test(texto + t), "la IA no ve tus ids ni tus notas");
  const r = L.limpiarOutfits({ outfits: [
    { nombre: "Capas neutras", prendas: ["p4", "P1", "p2", "p3", "p1"], porque: "Neutros.", capas: "Chamarra a la mañana." },
    { nombre: "Inventado", prendas: ["p9", "p1"], porque: "", capas: "" },
    { nombre: "Otro", prendas: ["p1", "p2"], porque: "x".repeat(300), capas: "" }
  ], nota: "Te falta algo para la lluvia." }, refs);
  assert.deepEqual(r.outfits[0], { nombre: "Capas neutras", prendas: ["idCha4", "idPol1", "idJean2", "idZap3"], porque: "Neutros.", capas: "Chamarra a la mañana." });
  assert.equal(r.outfits.length, 2, "la que tenía una prenda inventada queda con una sola: se va");
  assert.equal(r.outfits[1].porque.length, 200);
  assert.equal(r.nota, "Te falta algo para la lluvia.");
  assert.deepEqual(L.limpiarOutfits(null, refs), { outfits: [], nota: "" });
  const muchos = L.limpiarOutfits({ outfits: Array.from({ length: 9 }, () => ({ nombre: "x", prendas: ["p1", "p2"], porque: "", capas: "" })), nota: "" }, refs);
  assert.equal(muchos.outfits.length, 6, "hasta 6 (la app muestra 3 y guarda el resto)");
});

// ======== El estilista (D-157, versión 5) ========
const ROPERO_E = [
  { id: "idPol1", grupo: "arriba", tipo: "Polera", colores: ["blanco"], corte: "pegado", manga: "corta", notas: "secreta", veces: 12 },
  { id: "idCho2", grupo: "arriba", tipo: "Chompa", colores: ["bordo"], clima: ["frio"], veces: 0 },
  { id: "idJean3", grupo: "abajo", tipo: "Jean", colores: ["azul-jean"], corte: "recto", veces: 30 },
  { id: "idTela4", grupo: "abajo", tipo: "Pantalón de tela", colores: ["negro"], formalidad: 4, lavar: true },
  { id: "idCha5", grupo: "abrigos", tipo: "Chamarra", colores: ["verde-oliva"], clima: ["frio"] },
  { id: "idZap6", grupo: "zapatos", tipo: "Zapatillas", colores: ["blanco"] },
  { id: "idZn7", grupo: "zapatos", tipo: "Zapatos", colores: ["negro"], formalidad: 4 }
];

test("el estilista: los esquemas (todo obligatorio, sin límites) y las instrucciones sin el nombre de nadie", async () => {
  const L = await cargar();
  [["charla", L.ESQUEMA_CHARLA], ["opinar", L.ESQUEMA_OPINAR], ["opinion", L.ESQUEMA_OPINION]].forEach(([n, s]) => revisarEsquema(s, n));
  assert.deepEqual(L.ESQUEMA_CHARLA.properties.faltan.items.properties.color.enum, ["", ...L.COLORES]);
  assert.deepEqual(L.ESQUEMA_OPINAR.properties.veredicto.enum, ["muy-bien", "bien", "cambiaria"]);
  const todas = [L.instruccionesCharla(), L.instruccionesOpinar(), L.instruccionesOpinion()];
  todas.forEach(t => {
    assert.match(t, /^Eres el estilista personal de quien usa una app personal de ropa\./);
    assert.ok(!/Manolo|@/.test(t), "ni el nombre de la app ni un correo");
  });
  assert.match(L.instruccionesCharla(), /Usa SOLO su ropa, por referencia/);
  assert.match(L.instruccionesCharla(), /para lavar/);
  assert.match(L.instruccionesOpinar(), /no cambies por cambiar/);
  assert.match(L.instruccionesOpinion(), /no cambies sus números ni inventes otros/);
});

test("el estilista: las veces que te la pusiste, solo si vienen (el repaso); lo demás no cambia", async () => {
  const L = await cargar();
  const e = L.entradaOpinion({ ropero: ROPERO_E });
  const { texto } = L.textoRopero(e.ropero);
  assert.equal(texto.split("\n")[1], "p1 · arriba · Polera · corte pegado · manga corta · blanco · puesta 12 veces");
  assert.equal(texto.split("\n")[2], "p2 · arriba · Chompa · bordo · frio · sin usar");
  assert.equal(texto.split("\n")[4], "p4 · abajo · Pantalón de tela · negro · formal 4 · para lavar");
  const sin = L.textoRopero([{ id: "a", grupo: "arriba", tipo: "Polera", colores: ["blanco"], estampado: "", tela: "", corte: "", manga: "", estilo: [], clima: [], formalidad: null, marca: "", lavar: false }]);
  assert.equal(sin.texto.split("\n")[1], "p1 · arriba · Polera · blanco", "sin las veces, como antes");
});

test("conversar: lo que llega, los bloques (cada mensaje por separado) y lo que contesta la IA", async () => {
  const L = await cargar();
  assert.equal(L.entradaCharla({ mensaje: "  ", ropero: ROPERO_E }), null, "sin mensaje, nada");
  assert.equal(L.entradaCharla({ mensaje: "Hola", ropero: [] }), null, "sin ropero, nada");
  const historial = Array.from({ length: 14 }, (_, k) => (k % 2 ? { de: "ia", texto: `Respuesta ${k}`, outfits: [["idPol1", "idJean3", "idZap6"], ["idPol1", "otraCosa"]] } : { de: "yo", texto: `Mensaje ${k}` }));
  historial.push({ de: "raro", texto: "x" }, { de: "ia", texto: "", outfits: [] });
  const e = L.entradaCharla({
    mensaje: "Está haciendo   bastante frío, quiero una chompa y una chamarra encima", ropero: ROPERO_E, historial,
    clima: "Hoy en La Paz: de 9 a 20 °C de sensación; mañana, lluvia.", estilo: "Casual, colores sobrios.", recientes: ["idJean3", "noEsMia"],
    gustan: [["idPol1", "idJean3"]], noGustan: [["idCho2", "idTela4"]], memoria: ["Es friolento", "", "No le gusta el amarillo"], presupuesto: "Te quedan Bs 300 este mes."
  });
  assert.equal(e.mensaje, "Está haciendo bastante frío, quiero una chompa y una chamarra encima");
  assert.equal(e.historial.length, 10, "los últimos 10 que sirven (los vacíos o raros no ocupan lugar)");
  assert.deepEqual(e.historial[0], { de: "yo", texto: "Mensaje 4", outfits: [] });
  assert.deepEqual(e.historial[1], { de: "ia", texto: "Respuesta 5", outfits: [{ prendas: ["idPol1", "idJean3", "idZap6"], nombre: "" }] }, "solo los outfits con tus prendas");
  assert.deepEqual(e.memoria, ["Es friolento", "No le gusta el amarillo"]);
  assert.deepEqual(e.recientes, ["idJean3"]);
  const { texto, refs } = L.textoRopero(e.ropero);
  const b = L.bloquesCharla(e, refs);
  assert.match(b.contexto, /^El clima: Hoy en La Paz/);
  assert.match(b.contexto, /Lo que ya sabes de mí:\n- Es friolento\n- No le gusta el amarillo/);
  assert.match(b.contexto, /Me puse hace poco: p3\./);
  assert.match(b.contexto, /No me gustaron: \(p2, p4\)\./);
  assert.match(b.contexto, /Mi presupuesto de ropa: Te quedan Bs 300 este mes\./);
  assert.equal(b.turnos.length, 10);
  assert.equal(b.turnos[0], "Yo: Mensaje 4");
  assert.equal(b.turnos[1], "Tú: Respuesta 5 (outfits que me armaste: opción 1: p1, p3, p6)");
  assert.equal(b.mensaje, "Ahora te digo: Está haciendo bastante frío, quiero una chompa y una chamarra encima");
  assert.equal(L.bloquesCharla(L.entradaCharla({ mensaje: "Hola", ropero: ROPERO_E }), refs).mensaje, "Te digo: Hola");
  assert.ok(!/idPol1|idJean3|secreta/.test(texto + JSON.stringify(b)), "la IA no ve tus ids ni tus notas");
  // Lo que contesta la IA.
  const r = L.limpiarCharla({
    respuesta: "Con 9° a la mañana, va así:",
    outfits: [
      { nombre: "Bordó y oliva", prendas: ["p5", "P2", "p1", "p3", "p6"], porque: "Abriga.", capas: "La chamarra a la mañana." },
      { nombre: "Con lo de lavar", prendas: ["p2", "p4", "p7"], porque: "", capas: "" },
      { nombre: "Inventado", prendas: ["p9", "p1"], porque: "", capas: "" },
      { nombre: "Otro", prendas: ["p1", "p3"], porque: "", capas: "" },
      { nombre: "De más", prendas: ["p2", "p3"], porque: "", capas: "" }
    ],
    faltan: [{ grupo: "zapatos", tipo: "Botines", color: "cafe", porque: "Para la lluvia." }, { grupo: "luna", tipo: "x", color: "", porque: "" }, { grupo: "abajo", tipo: "Chino", color: "violeta", porque: "" }],
    recordar: ["Es friolento", "", "Usa talla M", "Otra"]
  }, refs, e);
  assert.deepEqual(r.outfits.map(o => o.prendas), [["idCha5", "idCho2", "idPol1", "idJean3", "idZap6"], ["idPol1", "idJean3"], ["idCho2", "idJean3"]], "solo con tu ropa: sin lo que está para lavar ni inventadas; hasta 3");
  assert.deepEqual(r.faltan, [{ grupo: "zapatos", tipo: "Botines", color: "cafe", porque: "Para la lluvia." }, { grupo: "abajo", tipo: "Chino", color: "", porque: "" }]);
  assert.deepEqual(r.recordar, ["Es friolento", "Usa talla M"]);
  assert.equal(r.respuesta, "Con 9° a la mañana, va así:");
  assert.deepEqual(L.limpiarCharla(null, refs, e), { respuesta: "No te entendí bien: ¿me lo dices de otra forma?", outfits: [], faltan: [], recordar: [] });
});

test("«¿Qué opinas?»: lo que llega, el pedido y solo los cambios posibles", async () => {
  const L = await cargar();
  assert.equal(L.entradaOpinar({ outfit: ["idPol1"], ropero: ROPERO_E }), null, "con una prenda no hay outfit");
  const e = L.entradaOpinar({ outfit: ["idPol1", "idJean3", "idZap6", "noEsMia"], ropero: ROPERO_E, clima: "9 a 20 °C", ocasion: "Trabajo", memoria: ["Es friolento"] });
  assert.deepEqual(e.outfit, ["idPol1", "idJean3", "idZap6"]);
  const { refs } = L.textoRopero(e.ropero);
  const t = L.textoOpinar(e, refs);
  assert.match(t, /^Mi outfit: p1, p3, p6\.\nPara: Trabajo\.\nEl clima: 9 a 20 °C\nLo que ya sabes de mí:\n- Es friolento\n¿Qué opinas\?$/);
  const r = L.limpiarOpinar({
    veredicto: "cambiaria", funciona: "La polera blanca con el jean, bien.",
    cambios: [
      { sale: "p6", entra: "p7", porque: "Más formal para el trabajo." },
      { sale: "p3", entra: "p4", porque: "Está para lavar." },
      { sale: "p1", entra: "p5", porque: "Otra parte." },
      { sale: "p6", entra: "p6", porque: "La misma." },
      { sale: "p2", entra: "p1", porque: "No está en el outfit." }
    ],
    consejo: "Mete la polera."
  }, refs, e);
  assert.deepEqual(r.cambios, [{ sale: "idZap6", entra: "idZn7", porque: "Más formal para el trabajo." }], "sale del outfit; entra una tuya de la misma parte, que no está para lavar");
  assert.equal(r.veredicto, "cambiaria");
  assert.equal(L.limpiarOpinar({ veredicto: "genial" }, refs, e).veredicto, "bien", "un veredicto raro queda en «bien»");
});

test("el repaso del ropero: lo que llega, el pedido y solo lo que existe", async () => {
  const L = await cargar();
  assert.equal(L.entradaOpinion({ ropero: ROPERO_E.slice(0, 2) }), null, "con menos de 3 prendas no hay repaso");
  const hechos = [{ id: "h1", texto: "Tienes 2 de arriba y 2 de abajo." }, { id: "h2", texto: "Todos tus zapatos son blancos o negros." }, { id: "h1", texto: "repetido" }, { id: "x9", texto: "raro" }, { id: "h3", texto: "" }];
  const e = L.entradaOpinion({ ropero: ROPERO_E, hechos, pines: "Abrigo camel (6 pines), Botines cafés (2)", estilo: "Casual sobrio", memoria: ["Es friolento"], presupuesto: "Bs 800 al mes", ciudad: "La Paz" });
  assert.deepEqual(e.hechos.map(h => h.id), ["h1", "h2"]);
  const t = L.textoOpinion(e);
  assert.match(t, /^Los datos de mi ropero \(de la app\):\nh1\. Tienes 2 de arriba y 2 de abajo\.\nh2\. Todos tus zapatos/);
  assert.match(t, /Lo que se repite en mis inspiraciones de Pinterest: Abrigo camel \(6 pines\)/);
  assert.match(t, /Vivo en La Paz\.\nDame tu opinión de mi ropero\.$/);
  assert.match(L.textoOpinion(L.entradaOpinion({ ropero: ROPERO_E })), /Todavía no tengo inspiraciones de Pinterest\./);
  const { refs } = L.textoRopero(e.ropero);
  const r = L.limpiarOpinion({
    resumen: "Tienes buenas bases.",
    comentarios: [{ hecho: "h1", texto: "Con un pantalón más, más combinaciones." }, { hecho: "h7", texto: "Inventado" }, { hecho: "H2", texto: "Suma un color." }, { hecho: "h1", texto: "De nuevo" }],
    sugerencias: [
      { grupo: "abajo", tipo: "Pantalón chino", color: "beige", porque: "Aclara.", combina: ["p1", "p2", "p99"] },
      { grupo: "zapatos", tipo: "Botines", color: "cafe", porque: "Para la lluvia.", combina: ["p3"] },
      { grupo: "abajo", tipo: "pantalón chino", color: "beige", porque: "Repetida.", combina: [] },
      { grupo: "luna", tipo: "Algo", color: "beige", porque: "", combina: [] },
      { grupo: "arriba", tipo: "Camisa", color: "violeta", porque: "", combina: [] }
    ],
    noComprar: ["Poleras blancas", "", "Jeans", "Más", "De más"],
    dejar: [{ prenda: "p2", porque: "No te la pones." }, { prenda: "p99", porque: "No existe." }, { prenda: "p2", porque: "Repetida." }],
    colores: { van: ["negro", "blanco", "violeta", "negro"], sumar: ["camel", "beige"], porque: "Neutros cálidos." },
    consejos: ["Capas: polera, chompa y chamarra.", ""]
  }, refs, e);
  assert.deepEqual(r.comentarios.map(c => c.hecho), ["h1", "h2"], "solo los datos de la app, una vez cada uno");
  assert.deepEqual(r.sugerencias.map(s => `${s.tipo}:${s.combina.join("+")}`), ["Pantalón chino:idPol1+idCho2", "Botines:idJean3"], "con tus prendas; sin repetidas ni colores raros");
  assert.deepEqual(r.noComprar, ["Poleras blancas", "Jeans", "Más"]);
  assert.deepEqual(r.dejar, [{ prenda: "idCho2", porque: "No te la pones." }]);
  assert.deepEqual(r.colores, { van: ["negro", "blanco"], sumar: ["camel", "beige"], porque: "Neutros cálidos." });
  assert.deepEqual(r.consejos, ["Capas: polera, chompa y chamarra."]);
  assert.deepEqual(L.limpiarOpinion(null, refs, e).sugerencias, []);
});

test("conversar (D-159): recuerda los outfits de antes por su número y su nombre, y lo que ya viste hoy", async () => {
  const L = await cargar();
  const historial = [
    { de: "yo", texto: "¿Qué me pongo hoy?" },
    { de: "ia", texto: "Te armé dos:", outfits: [{ prendas: ["idCha5", "idCho2", "idPol1", "idJean3", "idZap6"], nombre: "Capas abrigadas" }, { prendas: ["idPol1", "idJean3", "idZap6"], nombre: "" }, { prendas: ["idPol1", "noEsMia"], nombre: "Mala" }] }
  ];
  const hoy = [{ prendas: ["idPol1", "idTela4", "idZn7"], nombre: "Oficina" }, ["idCho2", "idJean3", "idZap6"], { prendas: ["idPol1"], nombre: "Sola" }, "raro"];
  const e = L.entradaCharla({ mensaje: "La opción 1 pero con zapatos negros", ropero: ROPERO_E, historial, hoy });
  assert.deepEqual(e.historial[1].outfits.map(o => o.nombre), ["Capas abrigadas", ""], "con su nombre; los que no son tuyos no van");
  assert.deepEqual(e.hoy, [{ prendas: ["idPol1", "idTela4", "idZn7"], nombre: "Oficina" }, { prendas: ["idCho2", "idJean3", "idZap6"], nombre: "" }], "lo que ya viste hoy (también como lista de ids)");
  const { refs } = L.textoRopero(e.ropero);
  const b = L.bloquesCharla(e, refs);
  assert.equal(b.turnos[1], "Tú: Te armé dos: (outfits que me armaste: opción 1 «Capas abrigadas»: p5, p2, p1, p3, p6; opción 2: p1, p3, p6)");
  assert.match(b.contexto, /\nHoy ya vi estas opciones \(en Outfits o en otra conversación contigo\): «Oficina» \(p1, p4, p7\); \(p2, p3, p6\)\./);
  assert.ok(!/Hoy ya vi/.test(L.bloquesCharla(L.entradaCharla({ mensaje: "Hola", ropero: ROPERO_E }), refs).contexto), "sin nada de hoy, no se dice");
  assert.match(L.instruccionesCharla(), /si te nombra uno \("la opción 2", "el de capas"\), es ese/);
  assert.equal(L.entradaCharla({ mensaje: "x", ropero: ROPERO_E, hoy: Array.from({ length: 20 }, () => ["idPol1", "idJean3"]) }).hoy.length, 9, "hasta 9");
});

// ---- Perfumes (D-170): los datos de un perfume por su nombre ----
const PM = require("../js/perfumes-motor.js");
test("perfumes: las listas del puente son las de la app", async () => {
  const L = await cargar();
  assert.deepEqual(L.FAMILIAS_PERFUME, PM.FAMILIAS.map(f => f.id));
  assert.deepEqual(L.CONCENTRACIONES, PM.CONCENTRACIONES.map(c => c[0]));
  assert.deepEqual(L.GENEROS_PERFUME, PM.GENEROS.map(g => g[0]));
  assert.deepEqual(L.CLIMAS, PM.CLIMAS.map(c => c[0]));
  assert.deepEqual(L.MOMENTOS, PM.MOMENTOS.map(m => m[0]));
  assert.deepEqual(L.OCASIONES_PERFUME, PM.OCASIONES.map(o => o[0]));
  assert.deepEqual(L.DURACIONES, PM.DURACIONES.map(d => d[0]));
  assert.deepEqual(L.ESTELAS, PM.ESTELAS.map(e => e[0]));
});

test("perfumes: el esquema es estricto (cada objeto, todo requerido) y la herramienta también", async () => {
  const L = await cargar();
  const revisar = (s, donde) => {
    if (s.type === "object") {
      assert.equal(s.additionalProperties, false, donde);
      assert.deepEqual([...s.required].sort(), Object.keys(s.properties).sort(), donde);
      Object.entries(s.properties).forEach(([k, v]) => revisar(v, `${donde}.${k}`));
    }
    if (s.type === "array") revisar(s.items, `${donde}[]`);
  };
  revisar(L.ESQUEMA_PERFUME, "perfume");
  const h = L.herramientaFicha();
  assert.equal(h.name, "guardar_ficha");
  assert.equal(h.strict, true);
  assert.equal(h.input_schema, L.ESQUEMA_PERFUME);
  assert.match(L.instruccionesPerfume(), /guardar_ficha/);
  assert.match(L.instruccionesPerfume(), /No inventes/);
  assert.match(L.instruccionesPerfume(), /fragrantica_url: la dirección exacta de la página de ESTE perfume/);
  assert.match(L.instruccionesPerfume(), /similares: de 3 a 5 perfumes que se le parecen/);
  assert.deepEqual(L.ESQUEMA_PERFUME.properties.similares.items.required, ["nombre", "marca", "descripcion"]);
  assert.match(L.instruccionesPerfume(), /imagen_url: solo la dirección \(https\) de una imagen del frasco que viste escrita/);
  assert.ok(!/Manolo/.test(L.instruccionesPerfume()), "a la IA no le llega el nombre de la app");
  // Revisar la foto (D-171): también estricto.
  revisar(L.ESQUEMA_FOTO, "foto");
  assert.match(L.instruccionesFoto(), /es = true solo si la foto muestra el frasco de ESE perfume/);
  assert.ok(!/Manolo/.test(L.instruccionesFoto()));
  assert.equal(L.textoFoto({ nombre: "Bleu de Chanel", marca: "Chanel", concentracion: "edp" }), "Perfume: Bleu de Chanel, de Chanel (Eau de Parfum).\n¿Esta foto es su frasco?");
  assert.equal(L.textoFoto({ nombre: "Aventus", marca: "", concentracion: "" }), "Perfume: Aventus.\n¿Esta foto es su frasco?");
});

test("perfumes: lo que llega, el pedido y la búsqueda según el modelo", async () => {
  const L = await cargar();
  assert.equal(L.entradaPerfume({ nombre: " a " }), null);
  assert.deepEqual(L.entradaPerfume({ nombre: "  Bleu   de Chanel ", marca: "Chanel", concentracion: "edp" }), { nombre: "Bleu de Chanel", marca: "Chanel", concentracion: "edp" });
  assert.equal(L.entradaPerfume({ nombre: "Sauvage", concentracion: "raro" }).concentracion, "");
  assert.match(L.textoPerfume({ nombre: "Sauvage", marca: "Dior", concentracion: "" }), /^Perfume: Sauvage\nMarca: Dior\n\nBusca sus datos/);
  assert.deepEqual(L.herramientasBusqueda(false).map(t => t.type), ["web_search_20260209", "web_fetch_20260209"], "las de ahora");
  assert.deepEqual(L.herramientasBusqueda(true).map(t => t.type), ["web_search_20250305", "web_fetch_20250910"], "las de antes");
  assert.deepEqual(L.herramientasBusqueda(false).map(t => t.name), ["web_search", "web_fetch"]);
  assert.ok([false, true].every(b => L.herramientasBusqueda(b).every(t => t.max_uses >= 1 && t.max_uses <= 4)), "pocas búsquedas");
});

test("perfumes: lo que contesta la IA, limpio (listas, sin repetir, reseña válida, solo https)", async () => {
  const L = await cargar();
  const p = L.limpiarPerfume({
    encontrado: true, nombre: "  Bleu de Chanel ", marca: "Chanel", concentracion: "edp", anio: 2014, perfumista: "Jacques Polge", genero: "masculino",
    familias: ["amaderado", "citrico", "inventada", "amaderado", "aromatico", "ambar", "dulce"],
    notas: { salida: ["Pomelo", "pomelo", "Limón", ""], corazon: ["Jengibre"], fondo: ["Incienso"] },
    resena: { valor: 4.317, escala: 5, votos: 21000, fuente: "Fragrantica" },
    duracion: "larga", estela: "moderada", clima: ["templado", "nieve"], momento: ["dia"], ocasiones: ["trabajo", "fiesta"],
    situacion: "Ideal para la oficina.", descripcion: "Fresco y amaderado.",
    similares: [{ nombre: " Sauvage ", marca: "Dior", descripcion: "Más especiado y con más ámbar." }, { nombre: "Bleu de Chanel", marca: "Chanel", descripcion: "Este mismo." },
      { nombre: "sauvage", marca: "dior", descripcion: "Repetido." }, { nombre: "", marca: "Nadie", descripcion: "Sin nombre." }, { nombre: "Dylan Blue", marca: "Versace", descripcion: "x".repeat(300) },
      { nombre: "Allure Homme Sport", marca: "Chanel", descripcion: "Más fresco." }, { nombre: "L'Homme", marca: "Prada", descripcion: "Más atalcado." }, { nombre: "Y", marca: "Yves Saint Laurent", descripcion: "Más dulce." }, { nombre: "Uno de más", marca: "X", descripcion: "Sobra." }],
    fuente_url: "https://www.fragrantica.com/perfume/Chanel/Bleu-de-Chanel-Eau-de-Parfum-25967.html", imagen_url: "http://inseguro.com/a.jpg",
    fragrantica_url: " https://www.fragrantica.com/perfume/Chanel/Bleu-de-Chanel-Eau-de-Parfum-25967.html "
  });
  assert.equal(p.nombre, "Bleu de Chanel");
  assert.deepEqual(p.familias, ["amaderado", "citrico", "aromatico", "ambar"]);
  assert.deepEqual(p.notas.salida, ["Pomelo", "Limón"]);
  assert.deepEqual(p.resena, { valor: 4.32, escala: 5, votos: 21000, fuente: "Fragrantica" });
  assert.deepEqual(p.clima, ["templado"]);
  assert.deepEqual(p.ocasiones, ["trabajo"]);
  // Los parecidos (D-172): nombre, marca y una frase; sin este mismo ni repetidos; hasta 5.
  assert.deepEqual(p.similares.map(x => `${x.nombre} · ${x.marca}`), ["Sauvage · Dior", "Dylan Blue · Versace", "Allure Homme Sport · Chanel", "L'Homme · Prada", "Y · Yves Saint Laurent"]);
  assert.equal(p.similares[0].descripcion, "Más especiado y con más ámbar.");
  assert.equal(p.similares[1].descripcion.length, 200);
  assert.deepEqual(p.parecidos, ["Sauvage de Dior", "Dylan Blue de Versace", "Allure Homme Sport de Chanel", "L'Homme de Prada"], "los nombres solos, para la app de antes");
  assert.deepEqual(L.limpiarPerfume({ parecidos: ["Sauvage de Dior", "", "Dylan Blue"] }).parecidos, ["Sauvage de Dior", "Dylan Blue"], "sin similares, los nombres de antes");
  assert.deepEqual(L.limpiarPerfume({}).similares, []);
  assert.equal(p.imagenUrl, "", "solo https");
  assert.equal(p.fragranticaUrl, "https://www.fragrantica.com/perfume/Chanel/Bleu-de-Chanel-Eau-de-Parfum-25967.html");
  assert.equal(L.limpiarPerfume({ resena: { valor: 6, escala: 5 } }).resena, null, "más que la escala: no vale");
  assert.equal(L.limpiarPerfume({ resena: { valor: 4, escala: 7 } }).resena, null, "solo de 5 o de 10");
  assert.equal(L.limpiarPerfume({ resena: { valor: null, escala: 5 } }).resena, null);
  assert.equal(L.limpiarPerfume({ encontrado: "si" }).encontrado, false);
  assert.equal(L.limpiarPerfume({ anio: 2014.5 }).anio, null);
});

test("perfumes: las páginas que usó, la ficha de Fragrantica y la foto del frasco", async () => {
  const L = await cargar();
  const contenido = [
    { type: "server_tool_use", id: "s1", name: "web_search", input: { query: "bleu de chanel" } },
    { type: "web_search_tool_result", tool_use_id: "s1", content: [
      { type: "web_search_result", url: "https://www.fragrantica.es/perfume/Chanel/Bleu-de-Chanel-Eau-de-Parfum-25967.html", title: "Bleu de Chanel EDP" },
      { type: "web_search_result", url: "https://www.chanel.com/bleu", title: "Chanel" },
      { type: "web_search_result", url: "http://inseguro.com", title: "x" }
    ] },
    { type: "web_search_tool_result", tool_use_id: "s2", content: { type: "web_search_tool_result_error", error_code: "max_uses_exceeded" } },
    { type: "web_fetch_tool_result", tool_use_id: "s3", content: { type: "web_fetch_result", url: "https://www.parfumo.com/Perfumes/Chanel/bleu-de-chanel-eau-de-parfum", document: { title: "Parfumo" } } },
    { type: "text", text: "Listo", citations: [{ type: "web_search_result_location", url: "https://www.chanel.com/bleu", title: "Chanel" }] }
  ];
  const urls = L.urlsDe(contenido);
  assert.deepEqual(urls.map(u => u.url), ["https://www.fragrantica.es/perfume/Chanel/Bleu-de-Chanel-Eau-de-Parfum-25967.html", "https://www.chanel.com/bleu", "https://www.parfumo.com/Perfumes/Chanel/bleu-de-chanel-eau-de-parfum"]);
  assert.equal(L.fragranticaId("https://www.fragrantica.com/perfume/Chanel/Bleu-de-Chanel-Eau-de-Parfum-25967.html"), "25967");
  assert.equal(L.fragranticaId("https://www.fragrantica.fr/parfum/Dior/Sauvage-31861.html?x=1"), "31861");
  assert.equal(L.fragranticaId("https://www.fragrantica.com/designers/Chanel.html"), null);
  assert.equal(L.fragranticaId("https://fragrantica.com.evil.net/perfume/a-123.html"), null);
  // Una nota o una noticia también terminan en un número, pero no es de un perfume (D-171).
  assert.equal(L.fragranticaId("https://www.fragrantica.com/notes/Bergamot-75.html"), null);
  assert.equal(L.fragranticaId("https://www.fragrantica.com/news/Chanel-Bleu-de-Chanel-Les-Exclusifs-21345.html"), null);
  assert.deepEqual(L.fichaFragrantica("https://www.fragrantica.com/perfume/Christian-Dior/Sauvage-Elixir-68415.html"),
    { url: "https://www.fragrantica.com/perfume/Christian-Dior/Sauvage-Elixir-68415.html", marca: "Christian-Dior", nombre: "Sauvage-Elixir", id: "68415" });
  // Solo con una ficha de este perfume hay fuente y foto de Fragrantica.
  const p = { nombre: "Bleu de Chanel", marca: "Chanel", concentracion: "edp", fuenteUrl: "https://www.chanel.com/bleu", fragranticaUrl: "", imagenUrl: "https://www.chanel.com/frasco.jpg" };
  assert.deepEqual(L.imagenesPerfume(p, urls), ["https://fimgs.net/mdimg/perfume-thumbs/375x500.25967.jpg", "https://fimgs.net/mdimg/perfume/375x500.25967.jpg"]);
  assert.deepEqual(L.imagenesPerfume({ nombre: "Bleu de Chanel", marca: "Chanel", fuenteUrl: "", imagenUrl: "" }, []), []);
  const f = L.fuentesPerfume(p, urls);
  assert.deepEqual(f.map(x => x.url), ["https://www.chanel.com/bleu", "https://www.fragrantica.es/perfume/Chanel/Bleu-de-Chanel-Eau-de-Parfum-25967.html", "https://www.parfumo.com/Perfumes/Chanel/bleu-de-chanel-eau-de-parfum"]);
  assert.equal(f[0].titulo, "Chanel");
  assert.deepEqual(L.paginasPerfume(p, urls), ["https://www.fragrantica.es/perfume/Chanel/Bleu-de-Chanel-Eau-de-Parfum-25967.html", "https://www.parfumo.com/Perfumes/Chanel/bleu-de-chanel-eau-de-parfum"]);
});

test("perfumes: la foto y las fuentes son solo de ESTE perfume (no de otro que apareció en la búsqueda) (D-171)", async () => {
  const L = await cargar();
  const de = xs => xs.map(url => ({ url, titulo: "" }));
  const busqueda = de([
    "https://www.fragrantica.com/notes/Bergamot-75.html",
    "https://www.fragrantica.com/perfume/Dior/Sauvage-31861.html",
    "https://www.fragrantica.com/perfume/Chanel/Bleu-de-Chanel-9099.html",
    "https://www.fragrantica.com/perfume/Chanel/Bleu-de-Chanel-Parfum-42512.html",
    "https://www.fragrantica.com/perfume/Chanel/Bleu-de-Chanel-Eau-de-Parfum-25967.html",
    "https://www.parfumo.com/Perfumes/Dior/sauvage-eau-de-toilette",
    "https://www.parfumo.com/Perfumes/Chanel/bleu-de-chanel-eau-de-parfum"
  ]);
  const bleu = c => ({ nombre: "Bleu de Chanel", marca: "Chanel", concentracion: c, fuenteUrl: "", fragranticaUrl: "" });
  assert.equal(L.fragranticaDe(bleu("edp"), busqueda).id, "25967", "la de su concentración, aunque otra salga antes");
  assert.equal(L.fragranticaDe(bleu("parfum"), busqueda).id, "42512");
  assert.equal(L.fragranticaDe(bleu(""), busqueda).id, "9099", "sin concentración: la primera de este perfume");
  assert.equal(L.fragranticaDe(bleu("edt"), busqueda).id, "9099", "la de Eau de Parfum no es la de Eau de Toilette");
  assert.equal(L.fragranticaDe({ nombre: "Bleu de Chanel", marca: "Dior", concentracion: "edp" }, busqueda), null, "otra marca");
  assert.equal(L.fragranticaDe({ nombre: "Aventus", marca: "Creed", concentracion: "" }, busqueda), null, "ninguna es de este perfume");
  assert.deepEqual(L.imagenesPerfume({ nombre: "Aventus", marca: "Creed", concentracion: "" }, busqueda), [], "sin su ficha, no hay foto de Fragrantica");
  // La que dijo la IA va primero (si es de este perfume y no hay una que coincida más).
  assert.equal(L.fragranticaDe(Object.assign(bleu(""), { fragranticaUrl: "https://www.fragrantica.com/perfume/Chanel/Bleu-de-Chanel-Eau-de-Parfum-25967.html" }), busqueda).id, "25967");
  assert.equal(L.fragranticaDe(Object.assign(bleu("edp"), { fragranticaUrl: "https://www.fragrantica.com/perfume/Dior/Sauvage-31861.html" }), busqueda).id, "25967", "la de otro perfume no, aunque la diga la IA");
  // Nombres con la marca adelante, con "N°", con la concentración en el nombre o con tildes.
  assert.equal(L.fragranticaDe({ nombre: "N°5", marca: "Chanel", concentracion: "edp" }, de(["https://www.fragrantica.com/perfume/Chanel/Chanel-No-5-Eau-de-Parfum-40069.html"])).id, "40069");
  assert.equal(L.fragranticaDe({ nombre: "Sauvage Elixir", marca: "Dior", concentracion: "elixir" }, de(["https://www.fragrantica.com/perfume/Christian-Dior/Sauvage-Elixir-68415.html"])).id, "68415");
  assert.equal(L.fragranticaDe({ nombre: "Sauvage", marca: "Dior", concentracion: "edt" }, de(["https://www.fragrantica.com/perfume/Christian-Dior/Sauvage-Elixir-68415.html"])), null, "el Elixir no es el Sauvage de siempre");
  assert.equal(L.fragranticaDe({ nombre: "Acqua di Giò Profumo", marca: "Giorgio Armani", concentracion: "parfum" }, de(["https://www.fragrantica.com/perfume/Giorgio-Armani/Acqua-di-Gio-Profumo-29727.html"])).id, "29727");
  // Las fuentes: la ficha de otro perfume no es fuente de este; la de este, sí.
  const fuentes = L.fuentesPerfume(Object.assign(bleu("edp"), { fuenteUrl: "https://www.fragrantica.com/perfume/Dior/Sauvage-31861.html" }), busqueda);
  assert.deepEqual(fuentes.map(x => x.url), ["https://www.fragrantica.com/perfume/Chanel/Bleu-de-Chanel-Eau-de-Parfum-25967.html", "https://www.parfumo.com/Perfumes/Chanel/bleu-de-chanel-eau-de-parfum"]);
  assert.deepEqual(L.paginasPerfume(Object.assign(bleu("edp"), { fuenteUrl: "https://www.chanel.com/es/bleu" }), de([])), ["https://www.chanel.com/es/bleu"]);
  // La imagen principal de una página.
  assert.equal(L.imagenDePagina('<head><meta content="https://pimages.parfumo.de/720/1_bleu.jpg" property="og:image"></head>', "https://www.parfumo.com/x"), "https://pimages.parfumo.de/720/1_bleu.jpg", "en cualquier orden");
  assert.equal(L.imagenDePagina("<meta name='twitter:image' content='/img/bleu.webp?a=1&amp;b=2'>", "https://www.chanel.com/es/bleu"), "https://www.chanel.com/img/bleu.webp?a=1&b=2", "relativa, con &amp;");
  assert.equal(L.imagenDePagina('<meta property="og:image" content="http://inseguro.com/a.jpg">', "https://x.com"), "", "solo https");
  assert.equal(L.imagenDePagina('<meta property="og:title" content="Bleu">', "https://x.com"), "");
  assert.equal(L.imagenDePagina("", "https://x.com"), "");
});

// ---- "Tu año como un libro" con la IA (D-174) ----
test("tu año como un libro: solo cifras (sin montos, títulos ni nombres), el esquema estricto y la limpieza", async () => {
  const L = await cargar();
  revisarEsquema(L.ESQUEMA_LIBRO, "libro");
  const e = L.entradaLibro({
    anio: 2026, completo: false, tipo: "Todoterreno",
    cifras: ["996 km corriendo", "el 79 % de tus hábitos cumplidos", "Bs 1.200 gastados", "US$ 50 invertidos", "«Dune»", "sin número", "996 km corriendo"],
    etapas: [{ nombre: "Enero a marzo", cifras: ["240 km corriendo", "36 entrenos", "<b>9</b> libros"] }, { nombre: "Abril<b>", cifras: ["1 km"] },
      { nombre: "Abril a junio", cifras: [] }, { nombre: "Julio a septiembre", cifras: ["150 km en bici"] }, { nombre: "Octubre a diciembre", cifras: ["3 lugares nuevos"] }, { nombre: "Otra", cifras: ["5 km"] }]
  });
  assert.deepEqual(e, { anio: 2026, completo: false, tipo: "Todoterreno", cifras: ["996 km corriendo", "el 79 % de tus hábitos cumplidos"],
    etapas: [{ nombre: "Enero a marzo", cifras: ["240 km corriendo", "36 entrenos"] }, { nombre: "Julio a septiembre", cifras: ["150 km en bici"] }] },
    "sin montos, sin comillas ni etiquetas, sin repetir; hasta 4 etapas y solo las que tienen cifras");
  assert.equal(L.entradaLibro({ anio: 2026, etapas: [] }), null, "sin etapas no hay libro");
  assert.equal(L.entradaLibro({ anio: "x", etapas: [{ nombre: "Enero a marzo", cifras: ["1 km"] }] }), null);
  assert.equal(L.entradaLibro({ anio: 2026, tipo: "Hacker", etapas: [{ nombre: "Enero a marzo", cifras: ["1 km"] }] }).tipo, "", "solo los tipos de Manolo");
  const t = L.textoLibro(e);
  assert.match(t, /^Mi año 2026 \(todavía no termina\)\.\n\nEn todo el año: 996 km corriendo, el 79 % de tus hábitos cumplidos\.\n\nMi tipo del año: Todoterreno\./);
  assert.match(t, /1\. Enero a marzo: 240 km corriendo, 36 entrenos\.\n2\. Julio a septiembre: 150 km en bici\./);
  assert.match(t, /un capítulo por etapa \(en el mismo orden, 2\)/);
  assert.ok(!/Manolo|Bs|\$/.test(t + L.instruccionesLibro()), "ni el nombre de la app ni montos");
  assert.match(L.instruccionesLibro(), /no inventes otras/);
  // La limpieza: hasta las etapas que se pidieron, cortos y sin vacíos.
  const l = L.limpiarLibro({ titulo: "  El año de los   996 km  ", capitulos: [{ titulo: "Arranque", texto: "240 km y 36 entrenos." }, { titulo: "Vacío", texto: " " }, { titulo: "x", texto: "y".repeat(400) }], cierre: "Nos vemos en 2027.", extra: 1 }, 3);
  assert.deepEqual([l.titulo, l.capitulos.length, l.capitulos[0], l.capitulos[1].texto.length, l.cierre], ["El año de los 996 km", 2, { titulo: "Arranque", texto: "240 km y 36 entrenos." }, 240, "Nos vemos en 2027."]);
  assert.equal(L.limpiarLibro({ capitulos: [{ texto: "a" }, { texto: "b" }] }, 1).capitulos.length, 1, "no más capítulos que etapas");
});

// ---- La foto de tienda (D-179) ----
test("foto de tienda: el cupo gratis de cada día (la mejor, la rápida o nada) y cuándo vuelve", async () => {
  const L = await cargar();
  assert.equal(L.calidadTienda("mejor", 0), "mejor");
  assert.equal(L.calidadTienda("mejor", L.CUPO_DIA - L.NEURONAS.mejor), "mejor", "justo alcanza");
  assert.equal(L.calidadTienda("mejor", L.CUPO_DIA - L.NEURONAS.mejor + 1), "rapida", "si no alcanza para la mejor, la rápida");
  assert.equal(L.calidadTienda("rapida", 0), "rapida");
  assert.equal(L.calidadTienda("rapida", L.CUPO_DIA), "", "sin cupo, nada");
  assert.equal(L.calidadTienda("mejor", null), "mejor", "sin cuenta todavía");
  assert.deepEqual(L.quedanTienda(0), { mejores: 6, rapidas: 83 });
  assert.deepEqual(L.quedanTienda(99999), { mejores: 0, rapidas: 0 });
  const ms = Date.parse("2026-12-22T03:30:00Z");   // las 23:30 del 21 en Bolivia
  assert.equal(L.diaUtc(ms), "2026-12-22");
  assert.equal(L.vuelveCupo(ms), "2026-12-23T00:00:00.000Z", "las 20:00 de Bolivia");
  assert.equal(L.vuelveCupo(Date.parse("2026-12-31T23:59:59Z")), "2027-01-01T00:00:00.000Z");
});

test("foto de tienda: lo que llega se limpia y el pedido dice qué prenda es, sin inventarle nada", async () => {
  const L = await cargar();
  const p = L.entradaTienda({ grupo: "arriba", tipo: "Polera", colores: ["blanco", "verde", "neón"], estampado: "logo", manga: "corta", corte: "regular", clara: true, sinLetras: false, calidad: "mejor", semilla: 12, nombre: "Mi polera", id: "p_1", notas: "secreta" });
  assert.deepEqual(p, { grupo: "arriba", tipo: "Polera", colores: ["blanco", "verde"], estampado: "logo", corte: "regular", manga: "corta", clara: true, sinLetras: false, calidad: "mejor", semilla: 12 });
  const t = L.textoTienda(p, 3);
  assert.match(t, /^Online store catalog photo of one single garment: white short-sleeve t-shirt\./);
  assert.match(t, /image 0 shows it whole; the others are close-ups/);
  assert.match(t, /same colors \(white, green\).*do not add, remove or redesign anything/);
  assert.match(t, /medium gray background/, "lo claro va sobre gris, para que se note el borde");
  assert.match(t, /no person, no mannequin/);
  assert.ok(!/Mi polera|secreta|p_1/.test(t), "ni el nombre ni las notas");
  const jean = L.textoTienda(L.entradaTienda({ grupo: "abajo", tipo: "Jean", colores: ["gris-oscuro"], corte: "pitillo", manga: "corta" }), 1);
  assert.match(jean, /dark gray skinny jeans\. It is exactly the one in the photo\. Keep the same color, fabric/);
  assert.match(jean, /waistband at the top, both legs straight.*pure white background/);
  assert.match(L.textoTienda(L.entradaTienda({ grupo: "zapatos", tipo: "Zapatillas", colores: ["blanco"] }), 3), /one pair of shoes: white sneakers/);
  assert.match(L.textoTienda(L.entradaTienda({ grupo: "abrigos", tipo: "Chamarra", colores: ["negro"] }), 3), /sleeves straight down/);
  assert.match(L.textoTienda(L.entradaTienda({ grupo: "abajo", tipo: 'Pantalón "cargo"', colores: [] }), 3), /garment: pants \("Pantalón cargo"\)/, "un tipo tuyo va como lo escribiste");
  // Lo raro o vacío no rompe nada.
  assert.deepEqual(L.entradaTienda(null), { grupo: "arriba", tipo: "", colores: [], estampado: "", corte: "", manga: "", clara: false, sinLetras: false, calidad: "rapida", semilla: 7 });
  assert.match(L.textoTienda(L.entradaTienda("x"), 1), /garment: top\./);
});

test("foto de tienda: cada tipo y cada color de la app tiene su palabra en inglés", async () => {
  const L = await cargar();
  Object.entries(L.GRUPOS).forEach(([grupo, tipos]) => tipos.forEach(tipo => {
    const t = L.textoTienda(L.entradaTienda({ grupo, tipo, colores: ["negro"] }), 1);
    assert.ok(!t.includes(tipo) || tipo === "Leggings" || tipo === "Top" || tipo === "Parka", `${tipo}: ${t.slice(0, 90)}`);
    assert.ok(!/undefined/.test(t), tipo);
  }));
  L.COLORES.forEach(c => assert.ok(!/undefined/.test(L.textoTienda(L.entradaTienda({ grupo: "arriba", tipo: "Polera", colores: [c, "negro"] }), 1)), c));
  L.CORTES.forEach(corte => ["arriba", "abajo", "cuerpo"].forEach(grupo => assert.ok(!/undefined/.test(L.textoTienda(L.entradaTienda({ grupo, tipo: "", colores: ["negro"], corte }), 1)))));
});

test("fotos: los errores de Cloudflare, en palabras simples", async () => {
  const L = await cargar();
  const de = m => L.errorImagen(new Error(m)).slice(0, 2);
  assert.deepEqual(de("3036: You have used up your daily free allocation of 10,000 neurons."), [429, "cupo"]);
  assert.deepEqual(de("3030: Your output has been flagged. Please choose another prompt / input image combination"), [422, "filtro"]);
  assert.deepEqual(de("3040: Capacity temporarily exceeded, please try again."), [503, "ocupada"]);
  assert.deepEqual(de("IMAGES_TRANSFORM_ERROR 9422: ..."), [429, "cupo-fondo"]);
  assert.deepEqual(de("otra cosa"), [502, "imagen"]);
  assert.deepEqual(L.errorImagen(null).slice(0, 2), [502, "imagen"]);
});

// ---- "¿Qué llevo puesto?" (D-180) ----
const ROPERO_P = [{ id: "pol", grupo: "arriba", tipo: "Polera", colores: ["blanco"] }, { id: "jean", grupo: "abajo", tipo: "Jean", colores: ["azul-jean"] }, { id: "zap", grupo: "zapatos", tipo: "Zapatillas", colores: ["blanco"], notas: "secreta" }];
const FOTO_P = { tipo: "image/jpeg", imagen: "A".repeat(4000) };
test("¿qué llevo puesto?: el esquema (todo obligatorio) y las instrucciones: de la persona, nada", async () => {
  const L = await cargar();
  const revisar = e => {
    if (e.type === "object") { assert.equal(e.additionalProperties, false); assert.deepEqual([...e.required].sort(), Object.keys(e.properties).sort()); Object.values(e.properties).forEach(revisar); }
    if (e.type === "array") revisar(e.items);
    ["minItems", "maxItems", "maxLength", "minimum", "maximum"].forEach(k => assert.ok(!(k in e), k));
  };
  revisar(L.ESQUEMA_PUESTO);
  const t = L.instruccionesPuesto();
  assert.match(t, /No digas nada de la persona \(ni quién es, ni su cara, su cuerpo o su edad\)/);
  assert.match(t, /No adivines: si ninguna es, déjala vacía/);
  assert.ok(!/Manolo/.test(t));
});

test("¿qué llevo puesto?: lo que llega (tu foto, tu ropero y las láminas) y lo que va escrito en cada lámina", async () => {
  const L = await cargar();
  const e = L.entradaPuesto(Object.assign({ ropero: ROPERO_P, laminas: [Object.assign({ ids: ["pol", "no-existe", "jean"] }, FOTO_P), { ids: ["zap"], tipo: "image/gif", imagen: "x" }, Object.assign({ ids: ["otro"] }, FOTO_P)] }, FOTO_P));
  assert.deepEqual(e.ropero.map(p => p.id), ["pol", "jean", "zap"]);
  assert.equal(e.laminas.length, 1, "sin foto o sin prendas tuyas, fuera");
  assert.deepEqual(e.laminas[0].ids, ["pol", null, "jean"], "cada número sigue en su lugar");
  const { texto, refs } = L.textoRopero(e.ropero);
  assert.ok(!/secreta|pol\b|jean·/.test(texto.replace(/azul jean/g, "")), "sin ids ni notas");
  assert.equal(L.textoLamina(e.laminas[0], 0, refs), "Lámina 1 de mi ropero (el número de cada foto es la prenda): 1 = p1, 3 = p2.");
  assert.equal(L.entradaPuesto(Object.assign({ ropero: [] }, FOTO_P)), null, "sin ropero, no");
  assert.equal(L.entradaPuesto({ ropero: ROPERO_P }), null, "sin foto, no");
  assert.equal(L.entradaPuesto(null), null);
  const muchas = L.entradaPuesto(Object.assign({ ropero: ROPERO_P, laminas: Array.from({ length: 20 }, () => Object.assign({ ids: ["pol"] }, FOTO_P)) }, FOTO_P));
  assert.equal(muchas.laminas.length, L.MAX_LAMINAS);
});

test("¿qué llevo puesto?: lo que contesta la IA, con tus ids y sin repetir", async () => {
  const L = await cargar();
  const { refs } = L.textoRopero(L.entradaPuesto(Object.assign({ ropero: ROPERO_P }, FOTO_P)).ropero);
  const r = L.limpiarPuesto({ hayPersona: true, nota: "  No se ven\nlos zapatos ", prendas: [
    { grupo: "arriba", tipo: "Polera", colores: ["blanco", "nada"], ref: "p1", seguro: "alto", otras: ["p1", "p3", "p2"] },
    { grupo: "abajo", tipo: "Jean", colores: ["azul-jean"], ref: "P2", seguro: "raro", otras: ["p9"] },
    { grupo: "abrigos", tipo: "Chamarra", colores: ["negro"], ref: "", seguro: "alto", otras: ["p3"] },
    { grupo: "arriba", tipo: "Polera", colores: [], ref: "p1", seguro: "alto", otras: [] },
    { grupo: "luna", tipo: "x" }] }, refs);
  assert.equal(r.hayPersona, true);
  assert.equal(r.nota, "No se ven los zapatos");
  assert.deepEqual(r.prendas.map(p => p.id), ["pol", "jean", null, null], "la misma prenda va una sola vez");
  assert.deepEqual(r.prendas.map(p => p.seguro), ["alto", "bajo", "bajo", "bajo"], "sin prenda tuya, no hay seguridad");
  assert.deepEqual(r.prendas[0].otras, ["zap"], "sin ella misma ni la que ya va en otra");
  assert.deepEqual(r.prendas[0].colores, ["blanco"]);
  assert.deepEqual(r.prendas[2].otras, ["zap"]);
  assert.equal(L.limpiarPuesto({ hayPersona: false, prendas: [{ grupo: "arriba", ref: "p1" }] }, refs).prendas.length, 0);
  assert.deepEqual(L.limpiarPuesto(null, refs), { hayPersona: false, prendas: [], nota: "" });
  assert.equal(L.limpiarPuesto({ hayPersona: true, prendas: Array.from({ length: 20 }, () => ({ grupo: "accesorios", tipo: "Reloj" })) }, refs).prendas.length, L.MAX_PUESTAS);
});

// ======== Los nombres de tus prendas (D-181) y las personas que te inspiran (D-182), versión 14 ========
const GAP = { id: "idGap1", nombre: "Jean Azul Gap", grupo: "abajo", tipo: "Jean", colores: ["azul-jean"], corte: "recto", marca: "Gap" };
const GENTE = [
  { id: "per_a", nombre: "Actor de Prueba", resumen: "Básicos bien cortados", claves: ["neutros", "cortes rectos"], colores: ["blanco", "azul-jean", "violeta"], prendas: [{ grupo: "arriba", tipo: "Polera", colores: ["blanco"], detalle: "lisa" }, { grupo: "luna" }], consejos: ["la polera por dentro"] },
  { id: "per_b", nombre: "", resumen: "Todo negro y suelto.", claves: [], colores: ["negro"], prendas: [], consejos: [] },
  { id: "mal id", resumen: "x" }, { id: "per_c", resumen: "" }, { id: "per_a", resumen: "repetida" }
];

test("los nombres (D-181): la IA ve «Jean Azul Gap», y no se repite lo que ya dice", async () => {
  const L = await cargar();
  const e = L.entradaOutfits({ ropero: [GAP, ...ROPERO_E.slice(0, 2)] });
  assert.equal(e.ropero[0].nombre, "Jean Azul Gap");
  const { texto } = L.textoRopero(e.ropero);
  assert.match(texto, /^p1 · «Jean Azul Gap» · abajo · corte recto · azul jean$/m, "el tipo y la marca ya están en el nombre");
  assert.match(texto, /^p2 · arriba · Polera · corte pegado/m, "la app de antes no manda el nombre: como siempre");
  const raro = L.textoRopero([L.entradaOutfits({ ropero: [Object.assign({}, GAP, { nombre: "Mi favorito", marca: "Gap" }), ...ROPERO_E.slice(0, 2)] }).ropero[0]]).texto;
  assert.match(raro, /«Mi favorito» · abajo · Jean · corte recto · azul jean · Gap/);
  assert.equal(L.entradaOutfits({ ropero: [Object.assign({}, GAP, { nombre: "x".repeat(200) }), ...ROPERO_E.slice(0, 2)] }).ropero[0].nombre.length, 90);
  [L.instruccionesOutfits(), L.instruccionesCharla(), L.instruccionesOpinar(), L.instruccionesOpinion(), L.instruccionesLook()].forEach(i => assert.match(i, /llámala por su nombre tal cual \(por ejemplo, Jean Azul Gap\), nunca por la referencia/));
  assert.match(L.instruccionesCharla(), /con el Jean Azul Gap"\), van en todos los outfits/);
});

test("personas que inspiran (D-182): los tres modos, el esquema y las instrucciones (solo la ropa)", async () => {
  const L = await cargar();
  revisarEsquema(L.ESQUEMA_PERSONA, "persona");
  const h = L.herramientaEstilo();
  assert.deepEqual([h.name, h.strict, h.input_schema === L.ESQUEMA_PERSONA], ["guardar_estilo", true, true]);
  assert.deepEqual(L.herramientasPersona(false), [{ type: "web_search_20260209", name: "web_search", max_uses: 3 }], "solo buscar, hasta 3 veces");
  assert.equal(L.herramientasPersona(true)[0].type, "web_search_20250305");
  const foto = { tipo: "image/jpeg", imagen: "A".repeat(4000) };
  assert.deepEqual(L.entradaPersona({ nombre: "  Harvey   Specter " }), { modo: "nombre", fotos: [], texto: "", nombre: "Harvey Specter" });
  const fotos = L.entradaPersona({ nombre: "Mi amigo Carlos", fotos: [foto, foto, { imagen: "corta" }, foto, foto, foto] });
  assert.deepEqual([fotos.modo, fotos.fotos.length, fotos.nombre], ["fotos", 3, ""], "con fotos, el nombre no se usa (de las 4 primeras, las que sirven)");
  assert.deepEqual(L.entradaPersona({ nombre: "Ana", texto: "Usa todo negro, muy suelto." }), { modo: "texto", fotos: [], texto: "Usa todo negro, muy suelto.", nombre: "" });
  assert.equal(L.entradaPersona({ nombre: "A" }), null);
  assert.equal(L.entradaPersona(null), null);
  ["nombre", "fotos", "texto"].forEach(m => {
    const i = L.instruccionesPersona(m);
    assert.match(i, /Nunca describas a esa persona \(ni su cara, ni su cuerpo, ni su edad, ni su vida\)/);
    assert.ok(!/Manolo/.test(i));
    assert.ok(i.includes("Jean"), "con los tipos de la app");
  });
  assert.match(L.instruccionesPersona("nombre"), /conoce = false y lo demás vacío: no inventes[\s\S]*guardar_estilo UNA vez/);
  assert.match(L.instruccionesPersona("fotos"), /no digas ni adivines quién es/);
  assert.ok(!/web_search|guardar_estilo/.test(L.instruccionesPersona("fotos") + L.instruccionesPersona("texto")), "con fotos o con texto no se busca nada");
  assert.equal(L.textoPersona({ modo: "nombre", nombre: "Harvey Specter" }), "¿Cómo se viste Harvey Specter?");
  assert.equal(L.textoPersona({ modo: "fotos", nombre: "" }), "¿Cómo se viste esta persona? Solo la ropa.");
  // Lo que contesta, limpio.
  const p = L.limpiarPersona({ conoce: true, quien: "actor", resumen: " Básicos  bien cortados. ", claves: ["neutros", "neutros", ""], colores: ["blanco", "violeta"], prendas: GENTE[0].prendas, estilo: ["casual", "raro"], formalidad: 2, consejos: ["a", "b", "c", "d"] });
  assert.deepEqual([p.conoce, p.resumen, p.claves, p.colores, p.prendas.length, p.estilo, p.formalidad, p.consejos], [true, "Básicos bien cortados.", ["neutros"], ["blanco"], 1, ["casual"], 2, ["a", "b", "c"]]);
  assert.equal(L.limpiarPersona({ conoce: true, resumen: "" }).conoce, false, "sin resumen, no se sabe");
  assert.deepEqual(L.limpiarPersona({ conoce: false, resumen: "Inventado", prendas: GENTE[0].prendas }).prendas, [], "si no la conoce, no queda nada inventado");
  assert.equal(L.limpiarPersona(null).conoce, false);
});

test("outfits como alguien (D-182): el pedido, el esquema y de quién sale cada idea", async () => {
  const L = await cargar();
  const ropero = [GAP, ...ROPERO_E.slice(0, 2)];
  const e = L.entradaOutfits({ ropero, personas: GENTE });
  assert.deepEqual(e.personas.map(p => [p.ref, p.id, p.nombre]), [["i1", "per_a", "Actor de Prueba"], ["i2", "per_b", ""]], "sin las raras, vacías o repetidas");
  const { refs } = L.textoRopero(e.ropero);
  const t = L.textoOutfits(e, refs);
  assert.match(t, /Hoy quiero una mezcla de cómo se visten estas personas que me inspiran, con mi ropa:\ni1 · Actor de Prueba: Básicos bien cortados\. Claves: neutros, cortes rectos\. Colores: blanco, azul jean\. Suele llevar: polera blanco lisa\. Trucos: la polera por dentro\.\ni2: Todo negro y suelto\. Colores: negro\./);
  assert.ok(!/per_a|per_b/.test(t), "la IA no ve los ids");
  assert.match(L.textoOutfits(L.entradaOutfits({ ropero, personas: GENTE.slice(0, 1) }), refs), /Hoy quiero vestirme como esta persona que me inspira, con mi ropa:\ni1/);
  assert.match(L.textoOutfits(L.entradaOutfits({ ropero, personas: GENTE.slice(0, 1), estilo: "Sobrio." }), refs), /Mi estilo: Sobrio\.\nHoy quiero una mezcla de cómo se visten estas personas que me inspiran y de mi estilo/);
  // Sin personas, todo como siempre.
  const sin = L.entradaOutfits({ ropero });
  assert.deepEqual(sin.personas, []);
  assert.ok(!/inspira/.test(L.textoOutfits(sin, refs)));
  assert.equal(L.esquemaOutfits(false), L.ESQUEMA_OUTFITS);
  assert.match(L.instruccionesOutfits(true), /Nunca escribas i1, i2… en un texto\./);
  assert.match(L.instruccionesCharla(true), /di su nombre y, si no lo tiene, «esa persona»/);
  assert.ok(!/i1, i2/.test(L.instruccionesOutfits(false)));
  // Con personas, cada outfit dice de quién sale.
  const esq = L.esquemaOutfits(true);
  revisarEsquema(esq, "outfits con personas");
  assert.ok(esq.properties.outfits.items.required.includes("de") && esq.properties.outfits.items.required.includes("idea"));
  assert.ok(!L.ESQUEMA_OUTFITS.properties.outfits.items.required.includes("de"), "el de siempre no cambia");
  assert.match(L.instruccionesOutfits(true), /sigue de verdad cómo se viste esa persona/);
  const o = (de, idea) => ({ nombre: "Uno", prendas: ["p1", "p2"], porque: "", capas: "", de, idea });
  const r = L.limpiarOutfits({ outfits: [o(["i1"], "Polera blanca con jean recto"), o(["I2", "i1", "i9"], "Una mezcla"), o([], "nada"), o("i1", "mal")], nota: "" }, refs, e.personas).outfits;
  assert.deepEqual(r.map(x => [x.personas, x.idea]), [[["per_a"], "Polera blanca con jean recto"], [["per_b", "per_a"], "Una mezcla"], [undefined, undefined], [undefined, undefined]]);
  assert.deepEqual(Object.keys(L.limpiarOutfits({ outfits: [o(["i1"], "x")], nota: "" }, refs).outfits[0]), ["nombre", "prendas", "porque", "capas"], "sin personas, sin idea");
});

test("conversar (D-182): «vísteme como…», con las personas que te inspiran", async () => {
  const L = await cargar();
  const e = L.entradaCharla({ mensaje: "Vísteme como el actor, con el jean azul gap", ropero: [GAP, ...ROPERO_E], personas: GENTE });
  const { texto, refs } = L.textoRopero(e.ropero);
  const b = L.bloquesCharla(e, refs);
  assert.match(b.contexto, /Personas que me inspiran \(solo si te pido vestirme como una\):\ni1 · Actor de Prueba: Básicos/);
  assert.match(texto, /p1 · «Jean Azul Gap»/);
  assert.match(L.instruccionesCharla(true), /de = su referencia e idea = qué toma de esa persona/);
  assert.match(L.instruccionesCharla(false), /vestirse como alguien conocido y sabes cómo se viste/, "aunque no la tenga agregada");
  assert.ok(!/i1, i2/.test(L.instruccionesCharla(false)));
  revisarEsquema(L.esquemaCharla(true), "charla con personas");
  assert.equal(L.esquemaCharla(false), L.ESQUEMA_CHARLA);
  const r = L.limpiarCharla({ respuesta: "Va:", outfits: [{ nombre: "Uno", prendas: ["p1", "p2"], porque: "", capas: "", de: ["i1"], idea: "Lo básico" }, { nombre: "Dos", prendas: ["p1", "p3"], porque: "", capas: "", de: [], idea: "" }], faltan: [], recordar: [] }, refs, e);
  assert.deepEqual(r.outfits.map(o => [o.personas, o.idea]), [[["per_a"], "Lo básico"], [undefined, undefined]]);
  const sin = L.entradaCharla({ mensaje: "Hola", ropero: ROPERO_E });
  assert.deepEqual(sin.personas, []);
  assert.ok(!/Personas que me inspiran/.test(L.bloquesCharla(sin, L.textoRopero(sin.ropero).refs).contexto));
});

test("foto de tienda (D-183): con la etiqueta tapada, y en qué orden se prueba si el filtro la rechaza", async () => {
  const L = await cargar();
  const p = L.entradaTienda({ grupo: "abajo", tipo: "Jean", colores: ["negro"], sinLetras: true });
  const con = L.textoTienda(Object.assign({}, p, { sinLetras: false }), 3), sin = L.textoTienda(p, 3);
  assert.match(con, /pattern, prints, logos, lettering, collar/);
  assert.ok(!/unbranded/.test(con));
  assert.match(sin, /pattern, prints, collar/);
  assert.match(sin, /It is unbranded: the inside of the waistband or neck is plain fabric, with no label, no tag and no text anywhere\./);
  // Lo rechazado no gasta: primero el rápido, y el mejor (12 veces más caro) recién al final.
  assert.deepEqual(L.ordenTienda({ calidad: "rapida" }, 0), ["rapida", "rapida"]);
  assert.deepEqual(L.ordenTienda({ calidad: "rapida", sinLetras: true }, 0), ["rapida", "rapida", "mejor"]);
  assert.deepEqual(L.ordenTienda({ calidad: "rapida", sinLetras: true }, 9000), ["rapida", "rapida", "rapida"], "si para el mejor no alcanza, otra vez el rápido");
  assert.deepEqual(L.ordenTienda({ calidad: "mejor" }, 0), ["mejor", "rapida", "mejor"]);
  assert.deepEqual(L.ordenTienda({ calidad: "rapida" }, 9950), [], "sin cupo, nada");
});

// ---- La prenda en el catálogo de su tienda (D-184) ----
const FOTO_C = { tipo: "image/jpeg", imagen: "A".repeat(400) };
test("catálogo (D-184): lo que entra, el pedido, las herramientas y las instrucciones", async () => {
  const L = await cargar();
  const e = L.entradaCatalogo({ marca: " Levi's ", codigo: "  00501-0660<b> ", foto: FOTO_C, etiqueta: FOTO_C, nombre: "Juanito", notas: "secreta", prenda: { grupo: "abajo", tipo: "Jean", colores: ["negro", "raro"], corte: "recto", manga: "corta", estampado: "liso", tela: "Denim", precio: 300 } });
  assert.deepEqual([e.marca, e.codigo, e.foto.tipo, e.etiqueta.tipo], ["Levi's", "00501-0660b", "image/jpeg", "image/jpeg"], "solo letras, números y separadores");
  assert.deepEqual(e.prenda, { grupo: "abajo", tipo: "Jean", colores: ["negro"], estampado: "liso", tela: "Denim", corte: "recto", manga: "" });
  assert.equal(L.textoCatalogo(e), "Prenda: Jean, negro, corte recto, Denim.\nMarca: Levi's.\nCódigo de la etiqueta: 00501-0660b.\n\nBúscala en el catálogo de su marca y llama a guardar_catalogo.");
  assert.equal(L.entradaCatalogo({ codigo: "S/283106-01", prenda: {} }).codigo, "283106-01", "el S/ de Gap no es del código");
  const no = L.entradaCatalogo({ codigo: "1", no: ["https://www.gap.com/p/1", "http://mala.com", "x"], prenda: {} });
  assert.deepEqual(no.no, ["https://www.gap.com/p/1"]);
  assert.match(L.textoCatalogo(no), /\nYa vio estas páginas y no son: https:\/\/www\.gap\.com\/p\/1\n/);
  assert.ok(!/Juanito|secreta|300/.test(L.textoCatalogo(e)));
  assert.equal(L.entradaCatalogo({ marca: "Gap", prenda: { grupo: "abajo" } }), null, "sin foto, ni código, ni etiqueta: no se busca");
  assert.ok(L.entradaCatalogo({ codigo: "485310", prenda: {} }), "con el código alcanza");
  const solo = L.textoCatalogo(L.entradaCatalogo({ foto: FOTO_C, prenda: { grupo: "zapatos", tipo: "Zapatillas", colores: ["blanco"] } }));
  assert.equal(solo, "Prenda: Zapatillas, blanco.\n\nBúscala en el catálogo de su marca y llama a guardar_catalogo.");
  const hs = L.herramientasCatalogo(true, { marca: "Zara", codigo: "" });
  assert.deepEqual([hs.length, hs[0].type, hs[0].max_uses], [1, "web_search_20250305", 3], "solo buscar: las páginas las abre el puente");
  assert.ok(hs[0].blocked_domains.includes("aliexpress.com") && !hs[0].allowed_domains, "sin imitaciones");
  const deGap = L.herramientasCatalogo(true, { marca: "GAP", codigo: "" })[0];
  assert.deepEqual([deGap.allowed_domains, deGap.blocked_domains], [["www.gap.com", "www.gapfactory.com"], undefined], "sin código, en la tienda oficial, si deja traer sus fotos (las dos listas a la vez no se pueden)");
  assert.ok(!L.herramientasCatalogo(true, { marca: "Gap", codigo: "1" })[0].allowed_domains, "con el código que no salió directo, en todo internet");
  assert.equal(L.herramientasCatalogo(false)[0].type, "web_search_20260209");
  const h = L.herramientaCatalogo();
  assert.deepEqual([h.name, h.strict], ["guardar_catalogo", true]);
  const item = h.input_schema.properties.opciones.items;
  assert.deepEqual(item.required.slice().sort(), Object.keys(item.properties).sort(), "estricto: todo es obligatorio");
  const i = L.instruccionesCatalogo();
  assert.match(i, /Estas no dejan leer su foto: zara\.com, hm\.com, adidas\.com/);
  assert.match(L.instruccionesEtiqueta(), /RN, CA o WPL \(son del fabricante\)/);
  assert.match(L.instruccionesEtiqueta(), /Lo que no se lee con claridad, vacío: no adivines/);
  assert.deepEqual(L.limpiarEtiqueta({ marca: " Gap ", codigo: "S/ 709193-00" }), { marca: "Gap", codigo: "709193-00" });
  assert.deepEqual(L.limpiarEtiqueta(null), { marca: "", codigo: "" });
  assert.deepEqual(L.ESQUEMA_COMPARAR.properties.opciones.items.required.slice().sort(), Object.keys(L.ESQUEMA_COMPARAR.properties.opciones.items.properties).sort());
  assert.match(i, /No inventes nada: las direcciones, tal cual salieron en la búsqueda/);
  assert.match(i, /Si no te dieron la marca: vale la que se lee en la foto, o la del modelo muy conocido al que se parece/);
  assert.match(i, /Si es una prenda cualquiera, sin nada que la distinga, no adivines/);
  assert.ok(!/Manolo/.test(i + L.instruccionesComparar()));
  assert.match(L.instruccionesComparar(), /No digas nada de las personas de las fotos/);
});

test("catálogo (D-184): el mismo código, aunque cambien las barras, el cero o el color", async () => {
  const L = await cargar();
  [["00501-0660", "005010660"], ["5585/377/427", "05585377"], ["CW2288-111", "cw2288 111"], ["485310", "485310-01"], ["422992", "E422992-000"]].forEach(([a, b]) => assert.ok(L.mismoCodigo(a, b) && L.mismoCodigo(b, a), `${a} = ${b}`));
  [["5585/377/427", "5585/377/400"], ["501", "00501-0660"], ["", "005010660"], ["RELAXED", "RELAXED"]].forEach(([a, b]) => assert.ok(!L.mismoCodigo(a, b), `${a} ≠ ${b}`));
});

test("catálogo (D-184): solo páginas que salieron en la búsqueda; la del código, marcada", async () => {
  const L = await cargar();
  const urls = [{ url: "https://www.levi.com/US/en_US/p/005010660?srsltid=abc" }, { url: "https://www.langstons.com/levis-501-black.html" }, { url: "https://www.gap.com/browse/product.do?pid=786895" }, { url: "https://www.gap.com/browse/product.do?pid=819571" }];
  const op = o => Object.assign({ nombre: "501 Original", color: "Black", codigo: "", tela: "Algodón", url: "", otras: [], imagen_url: "" }, o);
  const e = { marca: "Levi's", codigo: "00501-0660", no: [] };
  const c = L.limpiarCatalogo({ marca: "", codigo: "otro", nota: "", opciones: [
    op({ url: "https://levi.com/US/en_US/p/005010660/", otras: ["https://www.langstons.com/levis-501-black.html", "https://inventada.com/x"] }),
    op({ nombre: "505 Regular", url: "https://www.levi.com/US/en_US/p/005050260" }),
    op({ nombre: "Otra vez", url: "https://www.levi.com/US/en_US/p/005010660" }),
    op({ nombre: "", url: "https://www.gap.com/browse/product.do?pid=786895" }),
    op({ nombre: "Straight Jeans", url: "https://www.gap.com/browse/product.do?pid=819571", imagen_url: "http://no-es-segura.com/x.jpg" })
  ] }, urls, e);
  assert.deepEqual([c.marca, c.codigo], ["Levi's", "00501-0660"], "vale el código que diste");
  assert.deepEqual(c.opciones.map(o => [o.nombre, o.tienda, o.exacta]), [["501 Original", "levi.com", true], ["Straight Jeans", "gap.com", false]], "ni inventadas, ni repetidas, ni sin nombre");
  assert.deepEqual(c.opciones[0].paginas, ["https://www.levi.com/US/en_US/p/005010660?srsltid=abc", "https://www.langstons.com/levis-501-black.html"], "la dirección, como salió en la búsqueda");
  assert.equal(c.opciones[1].imagenUrl, "");
  // El código que leyó de la etiqueta también sirve; sin código, ninguna es exacta.
  assert.equal(L.limpiarCatalogo({ codigo: "00501-0660", opciones: [op({ url: urls[0].url })] }, urls, { marca: "", codigo: "", no: [] }).opciones[0].exacta, true);
  assert.equal(L.limpiarCatalogo({ codigo: "", opciones: [op({ url: urls[0].url, codigo: "00501-0660" })] }, urls, { marca: "", codigo: "", no: [] }).opciones[0].exacta, false);
  assert.deepEqual(L.limpiarCatalogo({ codigo: "", opciones: [op({ url: urls[0].url }), op({ url: urls[1].url })] }, urls, { marca: "", codigo: "", no: ["https://levi.com/US/en_US/p/005010660"] }).opciones.map(o => o.tienda), ["langstons.com"], "la que ya vio y no era, no vuelve");
  assert.deepEqual(L.limpiarCatalogo(null, urls, e).opciones, []);
});

test("catálogo (D-184): con la marca y el código, varias tiendas se abren directo, sin buscar", async () => {
  const L = await cargar();
  const d = (m, c) => { const x = L.tiendaDirecta(m, c); return x && [x.codigo, x.paginas[0] || x.fotos[0]]; };
  // Gap: 6 cifras y el color; en la página, un 2 al final (Gap Factory, un 1).
  assert.deepEqual(L.tiendaDirecta("Gap", "S/283106-01").paginas, ["https://www.gap.com/browse/product.do?pid=283106012", "https://www.gap.com/browse/product.do?pid=283106", "https://www.gapfactory.com/browse/product.do?pid=283106011", "https://www.gapfactory.com/browse/product.do?pid=283106"]);
  assert.deepEqual(d("GAP", "283106"), ["283106", "https://www.gap.com/browse/product.do?pid=283106"]);
  assert.deepEqual(d("Old Navy", "742837-11-2"), ["74283711", "https://oldnavy.gap.com/browse/product.do?pid=742837112"]);
  assert.deepEqual(d("Nike", "cw2288 111"), ["CW2288-111", "https://www.nike.com/t/x/CW2288-111"]);
  assert.deepEqual(d("", "CW2288-111"), ["CW2288-111", "https://www.nike.com/t/x/CW2288-111"], "sin marca, solo si el código no se confunde con otro");
  assert.deepEqual(d("Puma", "399781 03"), ["399781-03", "https://us.puma.com/us/en/pd/x/399781?swatch=03"]);
  assert.deepEqual(d("Columbia", "1577671"), ["1577671", "https://www.columbia.com/p/x-1577671.html"]);
  assert.deepEqual(d("Uniqlo", "422992"), ["422992", "https://www.uniqlo.com/us/en/products/E422992-000/00"]);
  // Levi's: sus fotos salen con el código, y el link es para abrirla.
  const l = L.tiendaDirecta("Levi’s", "00501-0193");
  assert.deepEqual([l.codigo, l.url, l.paginas.length, l.fotos.length], ["00501-0193", "https://www.levi.com/US/en_US/p/005010193", 0, 5]);
  assert.match(l.fotos[0], /MB_00501-0193_GLO_CL_FV/);
  assert.deepEqual(L.tiendaDirecta("Levi's", "00501-0193", "abajo").fotos.map(u => (u.match(/(MB|WB|MT|WT|pdp)/) || [])[0]), ["MB", "WB", "pdp"], "un pantalón: solo las de abajo");
  assert.match(L.tiendaDirecta("Crocs", "10001-100").fotos[0], /10001_100_/);
  assert.deepEqual([["Gap", "https://www.gap.com/x"], ["Gap", "https://oldnavy.gap.com/x"], ["Crocs", "https://crocs.com/p"], ["Nike", "https://nonike.com/p"], ["", "https://www.gap.com/x"]].map(([m, u]) => L.esOficial(m, u)), [true, true, true, false, false]);
  [["Zara", "5585/377/427"], ["Adidas", "IM9678"], ["", "283106"], ["Gap", "54023"], ["Gap", ""], ["Shein", "CW2288-111"]].forEach(([m, c]) => assert.equal(L.tiendaDirecta(m, c), null, `${m} ${c}`));
});

test("catálogo (D-184): lo que dice la página de un producto: sus colores, con sus fotos", async () => {
  const L = await cargar();
  const ld = x => `<script type="application/ld+json">${JSON.stringify(x)}</script>`, fotos = c => c.fotos.map(f => f.url);
  const og = '<meta property="og:image" content="https://img.tienda.com/og.jpg?a=1&amp;b=2">', base = "https://www.tienda.com/p/0685816002.html";
  // Un solo producto.
  const uno = L.leerProducto(`<head>${og}</head>${ld({ "@type": "Product", name: "Remera &amp; más", color: "Black", mpn: "0685816002", image: ["//img.tienda.com/1.jpg", { url: "http://img.tienda.com/2.jpg" }, "//img.tienda.com/1.jpg"] })}`, base);
  assert.deepEqual([uno.nombre, uno.colores.length, uno.colores[0].color, uno.colores[0].codigo, uno.colores[0].url], ["Remera & más", 1, "Black", "0685816002", base]);
  assert.deepEqual(fotos(uno.colores[0]), ["https://img.tienda.com/1.jpg", "https://img.tienda.com/2.jpg"]);
  assert.deepEqual(L.leerProducto(`${og}<title>Polera | Tienda</title>`, base), { nombre: "Polera | Tienda", colores: [{ color: "", codigo: "", url: base, fotos: [{ url: "https://img.tienda.com/og.jpg?a=1&b=2", ver: "https://img.tienda.com/og.jpg?a=1&b=2" }] }] }, "sin datos del producto, la foto principal");
  // Con variantes: una fila por color (no por talla), la de esa página primero.
  const v = (color, cod, foto, url) => ({ "@type": "Product", color, mpn: cod, image: foto, offers: { url } });
  const grupo = L.leerProducto('<script type="application/ld+json">{roto</script>' + ld({ "@graph": [{ "@type": "BreadcrumbList" }, { "@type": "ProductGroup", name: "Zapa", productGroupID: "399781", hasVariant: [v("Blanco", undefined, "https://i.com/b.jpg", "https://www.tienda.com/x/399781?swatch=39"), v("Negro", undefined, "https://i.com/n.jpg", "/x/399781?swatch=03"), v("Negro", undefined, "https://i.com/n.jpg", "/x/399781?swatch=03&size=8")] }] }), "https://www.tienda.com/x/399781?swatch=03");
  assert.deepEqual(grupo.colores.map(c => [c.color, c.codigo, c.fotos.length]), [["Negro", "399781-03", 1], ["Blanco", "399781-39", 1]]);
  assert.deepEqual(L.delCodigo(grupo.colores, "399781-39").map(c => c.color), ["Blanco"]);
  assert.equal(L.delCodigo(grupo.colores, "399781").length, 2, "sin el color, todos");
  assert.deepEqual(L.delCodigo(grupo.colores, "111111-39"), [], "la página de otro producto");
  // Gap: los colores y las fotos van sueltos en la página; la última es la de la prenda sola.
  const f = (id, k, n) => `\\"${id}_${k}\\":{\\"large\\":\\"/webcontent/00/cn${n}.jpg\\",\\"small\\":\\"/webcontent/00/cn9.jpg\\",\\"xlarge\\":\\"/webcontent/00/cn${n}0.jpg\\"}`;
  const color = (id, n) => `<div id="${id}" class="pdp-color-picker-swatch-container"><input aria-label="color ${n}"/></div>`;
  const gap = L.leerProducto(ld({ "@type": "Product", name: "Straight Jeans", productID: "709193002", color: "Medium wash", image: "/webcontent/00/cn1.jpg" }) + color("709193002", "Medium wash") + color("786895002", "Worn dark, Out of Stock") + [f("786895002", "main", 11), f("786895002", "AV1", 12), f("786895002", "AV2", 13), f("786895002", "AV6", 14), f("709193002", "main", 1), f("598134002", "main", 5)].join(","), "https://www.gap.com/browse/product.do?pid=709193");
  assert.deepEqual(gap.colores.map(c => [c.color, c.codigo, c.url]), [["Medium wash", "709193002", "https://www.gap.com/browse/product.do?pid=709193002"], ["Worn dark", "786895002", "https://www.gap.com/browse/product.do?pid=786895002"]], "ni los de otro modelo que recomienda");
  assert.deepEqual(gap.colores[1].fotos[0], { url: "https://www.gap.com/webcontent/00/cn140.jpg", ver: "https://www.gap.com/webcontent/00/cn14.jpg" });
  assert.deepEqual(L.delCodigo(gap.colores, "78689500").map(c => c.color), ["Worn dark"]);
  const uq = L.leerProducto('<title>Tee</title>"displayCode":"09","name":"BLACK" https://image.uniqlo.com/UQ/ST3/us/imagesgoods/422992/item/usgoods_09_422992_3x4.jpg https://image.uniqlo.com/UQ/ST3/us/imagesgoods/111111/item/usgoods_01_111111_3x4.jpg', "https://www.uniqlo.com/us/en/products/E422992-000/00");
  assert.deepEqual(uq.colores.map(c => [c.color, c.codigo]), [["BLACK", "422992-09"]]);
  assert.deepEqual(L.leerProducto("", base), { nombre: "", colores: [] });
});

test("catálogo (D-184): el nombre para el ropero, y qué fotos se miran", async () => {
  const L = await cargar();
  [["Nike Air Force 1 '07 Men's Shoes", "Nike", "Air Force 1 '07"], ["Regular Jeans For Men", "Old Navy", "Regular Jeans"], ["Suede Classic Men's Sneakers", "Puma", "Suede Classic"], ["Unisex Crew Neck T-Shirt | UNIQLO US", "Uniqlo", "Crew Neck T-Shirt"], ["Men's Shoes", "Nike", "Shoes"], ["Straight Jeans", "", "Straight Jeans"]].forEach(([n, m, x]) => assert.equal(L.nombreModelo(n, m), x));
  const col = (color, n) => ({ color, codigo: color, url: "https://t.com", fotos: Array.from({ length: n }, (x, i) => ({ url: `${color}${i}`, ver: `${color}${i}` })) });
  const van = (cs, max, c, p) => L.repartirFotos(cs, max, c, p).map(f => f.url);
  assert.deepEqual(van([col("Rinse", 6)], 4, ""), ["Rinse0", "Rinse1", "Rinse2", "Rinse3"], "un color: varias");
  assert.deepEqual(van([col("Rinse", 6), col("Brown", 6)], 12, ""), ["Rinse0", "Rinse1", "Brown0"], "varios: la mejor de cada uno, y del primero dos");
  assert.deepEqual(van([col("Rinse", 6), col("Brown", 6), col("Black", 1)], 2, "Black"), ["Black0", "Rinse0"], "el que dijo la IA, primero");
  // El mismo modelo dos veces (otro color): una sola opción, con los dos colores adelante.
  const m = (n, ...cs) => ({ nombre: n, colores: cs.map(x => col(x, 1)) }), junta = L.juntarRepetidas([m("A", "Rinse", "Brown", "Black"), m("A otra vez", "Black", "Rinse"), m("B", "Khaki"), { nombre: "sin página", colores: [] }]);
  assert.deepEqual(junta.map(o => [o.nombre, o.colores.map(x => x.color).join()]), [["A", "Rinse,Black,Brown"], ["B", "Khaki"], ["sin página", ""]]);
  assert.deepEqual(van([col("Brown", 1), col("", 1), col("PUMA Black", 1)], 2, "", { colores: ["negro"] }), ["PUMA Black0", "Brown0"], "si no entran todos, los que pueden ser");
});

test("catálogo (D-184): lo que vio la IA en las fotos, y en qué orden se ofrecen", async () => {
  const L = await cargar();
  const ve = L.limpiarComparar({ opciones: [{ n: 2, es: "misma", foto: "b", sola: true, porque: "Igual." }, { n: 1, es: "otra", foto: "", sola: false, porque: "Es azul." }, { n: 9, es: "misma", foto: "a", sola: true, porque: "" }] }, [3, 2, 1, 0]);
  assert.deepEqual(ve.map(v => [v.es, v.foto, v.sola, v.modelo]), [["otra", -1, false, ""], ["misma", 1, true, ""], ["parecida", 0, false, ""], ["parecida", -1, false, ""]]);
  assert.equal(L.limpiarComparar({ opciones: [{ n: 1, es: "misma", foto: "a", modelo: " 501 Original " }] }, [2])[0].modelo, "501 Original");
  assert.equal(L.textoOpcion({ nombre: "", marca: "Levi's", codigo: "00501-0193" }, 0), "Opción 1: sin nombre (Levi's 00501-0193).");
  assert.equal(L.limpiarComparar({ opciones: [{ n: 1, es: "misma", foto: "f" }] }, [2])[0].foto, -1, "una letra que no existe");
  const o = (id, x) => Object.assign({ id, exacta: false, es: "parecida", foto: {} }, x);
  const orden = L.ordenarCatalogo([o("parecida"), o("otra", { es: "otra" }), o("sinfoto", { foto: null }), o("misma", { es: "misma" }), o("codigo", { exacta: true, es: "misma" }), o("codigo-otra", { exacta: true, es: "otra" })]);
  assert.deepEqual(orden.map(x => x.id), ["codigo", "codigo-otra", "misma", "parecida", "sinfoto"], "la del código primero; otra, no se ofrece; sin foto, al final");
  assert.deepEqual(L.ordenarCatalogo([o("a", { url: "https://t.com/1" }), o("b", { url: "https://t.com/1", es: "misma" }), o("c", { url: "https://t.com/2" })]).map(x => x.id), ["b", "c"], "dos veces la misma página, una");
  assert.deepEqual([L.nombreFotoOpcion(1, 2), L.nombreFotoOpcion(0, 11, "Rinse")], ["2c", "1l (Rinse)"]);
  assert.match(L.textoComparar({ foto: null, prenda: { grupo: "abajo", tipo: "Jean", colores: [] } }), /No hay foto de la persona/);
});
