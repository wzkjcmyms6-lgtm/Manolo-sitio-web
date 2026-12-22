// Ropa: "¿Qué llevo puesto?", las cuentas (js/ropa-puesto-motor.js, D-180).
const test = require("node:test");
const assert = require("node:assert/strict");
const M = require("../js/ropa-motor.js");
const P = require("../js/ropa-puesto-motor.js");

const p = (id, grupo, tipo, color, extra) => M.normalizar(id, Object.assign({ grupo, tipo, colores: color ? [{ id: color }] : [], fotos: [{ id: `f-${id}`, mini: `data:${id}`, ancho: 9, alto: 9 }] }, extra));
const ROPERO = [p("negra", "arriba", "Polera", "negro"), p("blanca", "arriba", "Polera", "blanco"), p("gris", "arriba", "Polera", "gris"), p("camisa", "arriba", "Camisa", "celeste"),
  p("jean", "abajo", "Jean", "azul-jean"), p("tela", "abajo", "Pantalón de tela", "negro"), p("zap", "zapatos", "Zapatillas", "blanco"), p("cha", "abrigos", "Chamarra", "negro", { estado: "lavar" }),
  p("vieja", "arriba", "Polera", "negro", { estado: "fuera" }), p("sinfoto", "zapatos", "Botas", "cafe", { fotos: [] })];
const deIA = (id, extra) => { const x = ROPERO.find(y => y.id === id); return Object.assign({ id, grupo: x.grupo, tipo: x.tipo, colores: x.colores.map(c => c.id), seguro: "alto", otras: [] }, extra); };

test("láminas: lo parecido junto, numerado; sin las que no tienen foto ni las que ya no tienes", () => {
  const [l, ...mas] = P.laminas(ROPERO);
  assert.equal(mas.length, 0);
  assert.deepEqual(l.ids, ["camisa", "blanca", "gris", "negra", "jean", "tela", "cha", "zap"], "por grupo y tipo; la que está para lavar también (la puedes llevar puesta)");
  assert.deepEqual([l.celda, l.ancho, l.alto], [270, 1080, 540], "pocas: grandes");
  assert.deepEqual(l.celdas[5], { id: "tela", foto: ROPERO[5].fotos[0], n: 6, x: 270, y: 270 });
  assert.deepEqual(P.laminas([]), []);
  const muchas = P.laminas(Array.from({ length: 100 }, (x, i) => p(`p${String(i).padStart(3, "0")}`, "arriba", "Polera", "rojo")));
  assert.deepEqual(muchas.map(x => x.ids.length), [48, 48, 4]);
  assert.ok(muchas.every(x => x.ancho <= 1200 && x.alto <= 1500), "que la IA las vea enteras");
  assert.equal(muchas[2].ancho, 4 * 184, "la última, sin columnas vacías");
  assert.equal(P.laminas(Array.from({ length: 600 }, (x, i) => p(`q${i}`, "arriba", "Polera", "rojo"))).length, P.MAX_LAMINAS);
  const doce = P.laminas(Array.from({ length: 20 }, (x, i) => p(`r${i}`, "arriba", "Polera", "rojo")));
  assert.deepEqual(doce.map(x => x.ids.length), [12, 8]);
});

test("tu ropero para la IA: sin notas ni precios, y sin lo que ya no tienes", () => {
  const x = P.paraIA(ROPERO.concat(p("cara", "arriba", "Camisa", "rojo", { precio: 500, notas: "secreta", marca: "Tal", manga: "larga" })));
  assert.ok(!x.some(y => y.id === "vieja") && x.some(y => y.id === "cha") && x.some(y => y.id === "sinfoto"));
  const c = x.find(y => y.id === "cara");
  assert.deepEqual([c.marca, c.manga, c.colores], ["Tal", "larga", ["rojo"]]);
  assert.ok(!/secreta|500/.test(JSON.stringify(x)));
});

test("lo que dijo la IA: elegidas las seguras; las dudosas, para que digas tú; más lo que ya tenías anotado ese día", () => {
  const r = { prendas: [deIA("negra", { otras: ["gris"] }), deIA("jean", { seguro: "medio" }), deIA("zap", { seguro: "bajo", otras: ["jean"] }), { id: null, grupo: "accesorios", tipo: "Gorra", colores: ["rojo"], seguro: "bajo", otras: [] }, deIA("negra")] };
  const l = P.propuesta(r, ROPERO, ["jean", "camisa", "no-existe", "vieja"]);
  assert.deepEqual(l.map(x => x.id), ["negra", "jean", null, null, null, "camisa"]);
  assert.deepEqual(l.map(x => x.seguro), ["alto", "medio", "", "", "", ""]);
  assert.deepEqual(l[2].otras, ["zap", "jean"], "la dudosa va primera entre las opciones");
  assert.deepEqual(l.map(x => x.ya), [false, true, false, false, false, true]);
  assert.deepEqual(P.ids(l), ["negra", "jean", "camisa"]);
  assert.equal(P.frase(l), "Reconocí 2 prendas; de 3 no estoy seguro.");
  assert.deepEqual(P.propuesta({ prendas: [Object.assign(deIA("negra"), { id: "vieja" })] }, ROPERO, [])[0].id, null, "una que ya no tienes no se anota");
  assert.deepEqual(P.propuesta(null, ROPERO, null), []);
});

test("cómo lo dice", () => {
  const l = (...xs) => xs.map(x => (x ? { id: x, seguro: "alto" } : { id: null, seguro: "" }));
  assert.equal(P.frase(l("a")), "Reconocí 1 prenda. Revísalas.");
  assert.equal(P.frase(l("a", null)), "Reconocí 1 prenda; de una no estoy seguro.");
  assert.equal(P.frase(l(null)), "Veo 1 prenda, pero no sé cuál de las tuyas es.");
  assert.equal(P.frase(l(null, null)), "Veo 2 prendas, pero no sé cuál de las tuyas son.");
  assert.equal(P.frase([]), "No reconocí ninguna prenda.");
  assert.equal(P.nombreDe({ grupo: "abrigos", tipo: "Chamarra", colores: ["negro"] }), "Chamarra negra");
});

test("cambiar: primero las que dijo la IA, después las del mismo grupo más parecidas en tipo y color", () => {
  const x = { id: null, grupo: "arriba", tipo: "Polera", colores: ["gris-oscuro"], otras: ["camisa"] };
  assert.deepEqual(P.parecidas(x, ROPERO, []).map(y => y.id), ["camisa", "negra", "gris", "blanca"], "sin la que ya no tienes ni las de otro grupo");
  assert.deepEqual(P.parecidas(x, ROPERO, ["negra", "camisa"]).map(y => y.id), ["gris", "blanca"], "sin las que ya van");
  assert.equal(P.parecidas({ grupo: "", tipo: "", colores: [], otras: [] }, ROPERO, []).length, 9, "sin grupo, todas las tuyas");
});

test("poner, quitar y sumar: cada prenda una sola vez", () => {
  let l = P.propuesta({ prendas: [deIA("negra"), deIA("jean"), { id: null, grupo: "zapatos", tipo: "Zapatillas", colores: ["blanco"], seguro: "", otras: [] }] }, ROPERO, []);
  l = P.poner(l, 2, ROPERO[6]);
  assert.deepEqual(P.ids(l), ["negra", "jean", "zap"]);
  l = P.poner(l, 0, ROPERO[4]);
  assert.deepEqual(P.ids(l), ["jean", "zap"], "si ya estaba en otra fila, esa se va");
  assert.equal(P.sumar(l, ROPERO[4]), l, "sumar una que ya está no la repite");
  l = P.sumar(l, ROPERO[1]);
  assert.deepEqual(P.ids(l), ["jean", "zap", "blanca"]);
  assert.deepEqual(P.ids(P.quitar(l, 1)), ["jean", "blanca"]);
});

test("lo que cambia ese día: lo que se anota y lo que se saca", () => {
  assert.deepEqual(P.cambios(["a", "b"], ["b", "c"]), { poner: ["c"], sacar: ["a"] });
  assert.deepEqual(P.cambios(null, ["c"]), { poner: ["c"], sacar: [] });
});
