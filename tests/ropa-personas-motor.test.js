// Personas que me inspiran (js/ropa-personas-motor.js, D-182): lo guardado y lo
// que dice la IA, a quién parecerse (una o una mezcla), lo que va al puente,
// cuánto es de su estilo cada prenda, de quién sale un outfit con reglas y qué
// tienes (y qué no) de lo que suele llevar.
const test = require("node:test");
const assert = require("node:assert/strict");
const M = require("../js/ropa-motor.js");
const O = require("../js/ropa-outfit-motor.js");
const P = require("../js/ropa-personas-motor.js");

const v = (grupo, tipo, colores, d) => Object.assign({ grupo, tipo, colores, estampado: "liso", tela: "", detalle: "" }, d);
const CLASICO = P.normalizar("clasico", {
  nombre: "  actor   de prueba ", fuente: "nombre", quien: "actor", resumen: "básicos bien cortados: polera blanca, jean recto y botines.", claves: ["Básicos", "básicos", "Cortes rectos"],
  colores: ["blanco", "azul-jean", "cafe", "inventado"], prendas: [v("arriba", "Polera", ["blanco"]), v("abajo", "Jean", ["azul-jean"], { detalle: "recto" }), v("zapatos", "Botines", ["cafe"]), v("abrigos", "Chamarra", ["negro"], { tela: "Cuero" }), { grupo: "luna" }],
  estilo: ["casual", "clasico", "raro"], formalidad: 2, consejos: ["Polera por dentro del jean"], creado: 2
});
const NEGRO = P.normalizar("negro", { nombre: "Carlos", fuente: "fotos", fotos: [{ id: "f1", mini: "data:x" }, null], resumen: "Todo negro y suelto.", colores: ["negro", "gris-oscuro"], prendas: [v("arriba", "Chompa con capucha", ["negro"]), v("abajo", "Pantalón", ["negro"]), v("zapatos", "Zapatillas", ["negro"])], estilo: ["urbano"], formalidad: 1, creado: 1 });
const pr = (id, grupo, tipo, color, d) => M.normalizar(id, Object.assign({ grupo, tipo, colores: color ? [].concat(color) : [], formalidad: 2, estilo: ["casual"], clima: ["templado"] }, d));
const ROPERO = M.nombrar([
  pr("pol-b", "arriba", "Polera", "blanco", { marca: "Gap" }), pr("pol-r", "arriba", "Polera", "rojo"), pr("chompa-n", "arriba", "Chompa con capucha", "negro", { estilo: ["urbano"] }), pr("camisa", "arriba", "Camisa", "celeste", { formalidad: 4, estilo: ["formal"] }),
  pr("jean", "abajo", "Jean", "azul-jean", { marca: "Gap" }), pr("pant-n", "abajo", "Pantalón", "negro"), pr("short", "abajo", "Short", "verde"),
  pr("botines", "zapatos", "Botines", "cafe"), pr("zapas-n", "zapatos", "Zapatillas", "negro"), pr("zapas-b", "zapatos", "Zapatillas", "blanco")
]);

test("lo guardado y lo que dice la IA queda limpio", () => {
  assert.equal(CLASICO.nombre, "Actor de Prueba", "con mayúsculas");
  assert.equal(CLASICO.resumen, "Básicos bien cortados: polera blanca, jean recto y botines.");
  assert.deepEqual(CLASICO.claves, ["Básicos", "Cortes rectos"], "sin repetir");
  assert.deepEqual(CLASICO.colores, ["blanco", "azul-jean", "cafe"]);
  assert.equal(CLASICO.prendas.length, 4);
  assert.deepEqual(CLASICO.estilo, ["casual", "clasico"]);
  assert.equal(CLASICO.quien, "Actor");
  assert.equal(CLASICO.corregido, false);
  assert.deepEqual(NEGRO.fotos.map(f => f.id), ["f1"]);
  assert.equal(P.normalizar("x", { resumen: "algo" }), null, "sin nombre, nada");
  assert.equal(P.normalizar("x", { nombre: "Ana", fuente: "rara" }).fuente, "nombre");
  assert.equal(P.lista(P.normalizar("x", { nombre: "Ana" })), false, "todavía no se sabe cómo se viste");
  assert.equal(P.estiloDe({ conoce: false }).conoce, false);
  assert.deepEqual(P.estiloDe(null).prendas, []);
  assert.deepEqual(P.ordenar([CLASICO, NEGRO]).map(p => p.id), ["negro", "clasico"]);
  assert.equal(P.iniciales("David Beckham"), "DB");
  assert.equal(P.iniciales("Thomas Shelby de Peaky Blinders"), "TS");
  assert.equal(P.iniciales("Zendaya"), "Z");
  assert.equal(P.enLista(["Ana", "Idris"]), "Ana e Idris");
  assert.equal(P.enLista(["Ana", "Beto", "Carla"]), "Ana, Beto y Carla");
});

test("a quién parecerse: el tuyo, una persona o una mezcla", () => {
  const gente = [NEGRO, CLASICO];
  assert.deepEqual(P.elegir([], gente), { ids: [], mio: true, personas: [], mezcla: false, nombre: "El mío", clave: "" });
  assert.equal(P.elegir(null, gente).nombre, "El mío");
  assert.equal(P.elegir(["mio"], gente).clave, "", "solo el tuyo es como siempre");
  assert.equal(P.elegir(["ya-no-esta"], gente).mio, true, "una que borraste no cuenta");
  const una = P.elegir(["clasico"], gente);
  assert.deepEqual([una.nombre, una.mio, una.mezcla, una.personas.length, una.clave], ["Actor de Prueba", false, false, 1, "clasico"]);
  const dos = P.elegir(["clasico", "negro"], gente);
  assert.deepEqual([dos.nombre, dos.mezcla, dos.clave], ["Actor de Prueba y Carlos", true, "clasico+negro"]);
  assert.equal(P.elegir(["negro", "clasico"], gente).clave, dos.clave, "el orden no cambia nada");
  const conElMio = P.elegir(["clasico", "mio"], gente);
  assert.deepEqual([conElMio.nombre, conElMio.mio, conElMio.mezcla], ["El mío y Actor de Prueba", true, true]);
  assert.equal(P.elegir(["sin"], [P.normalizar("sin", { nombre: "Ana" })]).mio, true, "si no se sabe cómo se viste, no");
});

test("lo que va al puente: el nombre, solo si hace falta; las fotos, nunca", () => {
  const x = P.paraIA([CLASICO, NEGRO, P.normalizar("sin", { nombre: "Ana" })]);
  assert.deepEqual(x.map(p => [p.id, p.nombre]), [["clasico", "Actor de Prueba"], ["negro", ""]], "el de un amigo (con fotos) no va");
  // En la conversación, lo que tú escribiste de él: para entender «como Carlos».
  const carlos = P.normalizar("c", { nombre: "carlos méndez de la o", fuente: "texto", resumen: "Todo negro." });
  const nombre = dicho => P.paraIA([carlos], dicho)[0].nombre;
  assert.equal(nombre("Vísteme como CARLOS, para hoy"), "Carlos", "solo lo que escribiste");
  assert.equal(nombre("¿y como Carlos Mendez?"), "Carlos Méndez");
  assert.equal(nombre("Haz outfits de la que me gusta"), "", "las palabras sueltas no cuentan");
  assert.equal(nombre("carlosmendez"), "");
  assert.equal(P.paraIA([CLASICO], "hola")[0].nombre, "Actor de Prueba", "alguien conocido, siempre");
  assert.deepEqual(Object.keys(x[0]).sort(), ["claves", "colores", "consejos", "formalidad", "id", "nombre", "prendas", "resumen"]);
  assert.ok(!JSON.stringify(x).includes("data:x"));
});

test("cuánto es de su estilo cada prenda tuya", () => {
  const de = id => P.puntosDe(CLASICO, ROPERO.find(p => p.id === id));
  assert.ok(de("pol-b") > de("pol-r"), "la polera blanca, más que la roja");
  assert.ok(de("jean") > de("short"));
  assert.ok(de("botines") > de("zapas-n"));
  const mezcla = P.puntos([CLASICO, NEGRO], ROPERO);
  assert.equal(mezcla.size, ROPERO.length);
  assert.ok(mezcla.get("chompa-n") > P.puntosDe(CLASICO, ROPERO.find(p => p.id === "chompa-n")), "en la mezcla vale lo de quien más se parece");
  assert.equal(P.puntos([], ROPERO).size, 0);
});

test("armar con reglas, como esa persona (y dice de quién sale)", () => {
  const nec = { base: "templado", abrigo: "", capas: false, lluvia: "" };
  const arma = gente => O.armar(ROPERO, { nec, ocasion: "casual", hoy: "2026-12-22", n: 3, personas: P.puntos(gente, ROPERO) }).opciones[0].prendas;
  assert.deepEqual(arma([CLASICO]).sort(), ["botines", "jean", "pol-b"].sort());
  assert.deepEqual(arma([NEGRO]).sort(), ["chompa-n", "pant-n", "zapas-n"].sort());
  const items = ids => ids.map(id => ROPERO.find(p => p.id === id));
  assert.deepEqual(P.idea(items(["pol-b", "jean", "botines"]), [CLASICO]), { personas: ["clasico"], idea: "Tu Polera Blanca Gap, tu Jean Azul Gap y tus Botines Cafés son de lo que suele llevar." });
  assert.equal(P.idea(items(["pol-r", "jean", "zapas-b"]), [CLASICO]).idea, "Tu Jean Azul Gap es de lo que suele llevar.");
  assert.equal(P.idea(items(["pol-r", "short", "botines"]), [CLASICO]).idea, "Tus Botines Cafés son de lo que suele llevar.");
  assert.equal(P.idea(items(["pol-r", "short", "zapas-n"]), [CLASICO]).idea, "Lo más cercano a su estilo con tu ropa.");
  const mezcla = P.idea(items(["pol-b", "pant-n", "botines"]), [NEGRO, CLASICO]);
  assert.deepEqual(mezcla.personas, ["clasico", "negro"], "la que más puso, primero");
  assert.match(mezcla.idea, /son de lo que suelen llevar\.$/);
  assert.deepEqual(P.idea([], [CLASICO]), { personas: [], idea: "" });
  assert.deepEqual(P.idea(items(["pol-b"]), []), { personas: [], idea: "" });
});

test("lo que suele llevar: qué tienes y qué te falta", () => {
  const c = P.comparar(CLASICO, ROPERO);
  assert.deepEqual(c.filas.map(f => [f.nombre, f.hay, f.id]), [["Polera Blanca", "si", "pol-b"], ["Jean Azul Recto", "si", "jean"], ["Botines Cafés", "si", "botines"], ["Chamarra Negra", "no", ""]]);
  assert.equal(P.frase(c), "Tienes 3 de 4 prendas de las que suele llevar.");
  const n = P.comparar(NEGRO, ROPERO.filter(p => p.id !== "pant-n"));
  assert.equal(n.filas.find(f => f.tipo === "Pantalón").hay, "casi", "un pantalón de otro color: lo más cercano");
  assert.equal(P.frase(P.comparar(CLASICO, [])), "Todavía no tienes nada de lo que suele llevar.");
  assert.equal(P.frase(P.comparar(NEGRO, ROPERO)), "Tienes todo lo que suele llevar.");
  assert.equal(P.frase({ filas: [], tienes: 0, total: 0 }), "");
});
