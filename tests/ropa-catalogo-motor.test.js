// Tu prenda en el catálogo de su tienda (js/ropa-catalogo-motor.js, D-184): lo
// que va al puente, lo que contesta, cómo se dice y lo que se guarda.
const test = require("node:test");
const assert = require("node:assert/strict");
const M = require("../js/ropa-motor.js");
const F = require("../js/ropa-foto-motor.js");
const C = require("../js/ropa-catalogo-motor.js");

const JEAN = M.normalizar("j1", { grupo: "abajo", tipo: "Jean", colores: [{ id: "negro" }], corte: "recto", estampado: "liso", marca: "levis", notas: "secreta", precio: 300, talla: "32", fotos: [{ id: "f1", mini: "MINI", ancho: 900, alto: 1200 }] });
const FOTO = { tipo: "image/jpeg", imagen: "A".repeat(300) };
const op = x => Object.assign({ nombre: "501 original", color: "black", codigo: "00501-0660", tela: "algodón", tienda: "levi.com", url: "https://www.levi.com/US/en_US/p/005010660", exacta: true, es: "misma", porque: "mismo corte.", sola: true, foto: FOTO }, x);

test("el código, sin lo que va delante", () => {
  [["STYLE # 485310-01", "485310-01"], ["Ref. 5585/377/427", "5585/377/427"], ["pc9 00501-0660", "00501-0660"], [" cw2288-111 ", "CW2288-111"], ["Art: IM9678", "IM9678"], ["# 422992", "422992"], ["", ""], ["Nº 12345", "12345"], ["S/283106-01", "283106-01"], ["s / 283106", "283106"], ["S1234", "S1234"]]
    .forEach(([a, b]) => assert.equal(C.codigo(a), b, a));
  assert.deepEqual(["Gap", "nike", "Otra", ""].map(C.ejemplo), ["S/283106-01", "CW2288-111", "00501-0660", "00501-0660"], "el ejemplo, de esa marca");
});

test("lo que va al puente: qué es y su marca; ni notas, ni precio, ni talla", () => {
  const x = C.pedido(JEAN, { marca: "levis", codigo: "style 00501-0660" });
  assert.deepEqual(x, { marca: "Levi's", codigo: "00501-0660", prenda: { grupo: "abajo", tipo: "Jean", colores: ["negro"], estampado: "liso", tela: "", corte: "recto", manga: "" } });
  assert.ok(!/secreta|300|32|MINI|j1/.test(JSON.stringify(x)));
  assert.deepEqual(C.pedido(JEAN, { no: ["https://www.gap.com/p/1", "http://x.com", null] }).no, ["https://www.gap.com/p/1"], "las que ya vio y no eran");
});

test("lo que contesta, limpio: con nombre y link; hasta 4", () => {
  const r = C.respuesta({ marca: "levis", codigo: "00501-0660", nota: "", costo: 0.07, opciones: [op(), op({ nombre: "" }), op({ url: "http://no.com" }), op({ url: "javascript:alert(1)" }), op({ foto: { tipo: "image/svg+xml", imagen: "x".repeat(300) }, es: "rara", tienda: "" })] });
  assert.deepEqual([r.marca, r.costo, r.opciones.length], ["Levi's", 0.07, 2]);
  assert.deepEqual([r.opciones[0].nombre, r.opciones[0].color, r.opciones[0].tela, r.opciones[0].porque], ["501 original", "Black", "Algodón", "Mismo corte."]);
  assert.deepEqual([r.opciones[1].foto, r.opciones[1].es, r.opciones[1].tienda], [null, "parecida", "levi.com"]);
  assert.deepEqual(C.respuesta(null).opciones, []);
  assert.equal(C.respuesta({ opciones: Array.from({ length: 9 }, () => op()) }).opciones.length, 4);
});

test("cómo se dice lo que se encontró", () => {
  const t = (xs, cod) => C.titular(C.respuesta({ opciones: xs, nota: "" }), cod);
  assert.equal(t([op()], true).titulo, "Salió con el código de tu etiqueta.");
  assert.equal(t([op({ exacta: false })]).titulo, "Parece que es esta.");
  assert.deepEqual(t([op({ exacta: false, es: "parecida" }), op({ exacta: false, es: "parecida" })]), { titulo: "Encontré 2 parecidas.", nota: "¿Es alguna?" });
  assert.equal(t([op({ exacta: false, es: "parecida" })]).titulo, "Encontré una parecida.");
  assert.match(t([], false).nota, /Con el código de su etiqueta es mucho más fácil/);
  assert.match(t([], true).nota, /Puede ser de otra temporada/);
  assert.deepEqual([op(), op({ es: "otra" }), op({ exacta: false }), op({ exacta: false, es: "parecida" })].map(o => C.dice(o).texto), ["Tiene el código de tu etiqueta", "Tiene tu código, pero se ve distinta", "Parece la misma", "Se parece"]);
  assert.deepEqual([C.costo(0.074), C.costo(0.004), C.costo(null)], ["Esta búsqueda costó 7 centavos de dólar.", "Esta búsqueda costó 1 centavo de dólar.", ""]);
});

test("«Es esta»: el modelo, su código y su link; la marca y la tela, solo si faltaban", () => {
  const c = C.cambios(JEAN, op(), { marca: "Levi's", fecha: "2026-12-22" });
  assert.deepEqual(c, { catalogo: { nombre: "501 original", codigo: "00501-0660", color: "black", tienda: "levi.com", url: op().url, fecha: "2026-12-22" }, tela: "Algodón" });
  const sinMarca = M.normalizar("x", { grupo: "abajo", tipo: "Jean", tela: "Denim" });
  assert.deepEqual(Object.keys(C.cambios(sinMarca, op(), { deLaIA: "levis" })), ["catalogo", "marca"], "la tela que tenías no se cambia");
  assert.equal(C.cambios(sinMarca, op(), { deLaIA: "levis" }).marca, "Levi's");
  assert.equal(C.cambios(JEAN, op({ codigo: "" }), { codigo: "00501-0660" }).catalogo.codigo, "00501-0660", "el que tú diste, si la tienda no lo dice");
});

test("guardado: el modelo distingue a dos que se llaman igual", () => {
  const con = M.normalizar("a", { grupo: "abajo", tipo: "Jean", colores: ["azul-jean"], marca: "Levi's", creado: 1, catalogo: { nombre: "501 Original", codigo: "00501-0660", tienda: "levi.com", url: "https://www.levi.com/x", fecha: "2026-12-22" } });
  const otro = M.normalizar("b", { grupo: "abajo", tipo: "Jean", colores: ["azul-jean"], marca: "Levi's", creado: 2, catalogo: { nombre: "", url: "https://x.com" } });
  assert.equal(otro.catalogo, null, "sin nombre, nada");
  assert.deepEqual(M.nombrar([con, otro]).map(p => p.nombre), ["Jean Azul Levi's 501 Original", "Jean Azul Levi's"]);
  assert.equal(M.normalizar("c", { catalogo: { nombre: "X", url: "http://inseguro.com" } }).catalogo.url, "");
});

test("su foto (D-184): es la que se ve, la tuya queda, y sirve para una sin foto", () => {
  const CAT = { id: "cat", mini: "MINI-CAT", ancho: 900, alto: 900, fecha: "2026-12-22", fondo: "" };
  const p = M.normalizar("j1", Object.assign({ grupo: "abajo", tipo: "Jean" }, F.poner(JEAN, { catalogo: CAT }, "catalogo")));
  assert.deepEqual([p.fotos[0].id, p.fotos[0].cual, p.versiones.original.id, p.versiones.original.mini], ["cat", "catalogo", "f1", "MINI"]);
  assert.equal(F.version(p.fotos, p.versiones), "catalogo");
  assert.deepEqual(F.porHacer([p], "tienda"), [], "ya no hace falta plancharla");
  const mia = M.normalizar("j1", Object.assign({ grupo: "abajo" }, F.poner(p, {}, "original")));
  assert.deepEqual([mia.fotos[0].id, mia.fotos[0].mini, mia.versiones.catalogo.id], ["f1", "MINI", "cat"], "vuelves a la tuya y no se pierde");
  // Una prenda sin foto: la del catálogo es la suya (y no se confunde con «La mía»).
  const sin = F.poner(M.normalizar("s", { grupo: "abajo" }), { catalogo: CAT }, "catalogo");
  assert.deepEqual([sin.fotos.length, sin.fotos[0].id, sin.versiones.original], [1, "cat", undefined]);
  const s2 = M.normalizar("s", Object.assign({ grupo: "abajo" }, sin));
  assert.deepEqual(Object.keys(F.poner(s2, { catalogo: Object.assign({}, CAT, { id: "cat2" }) }).versiones), ["catalogo"]);
  assert.equal(F.poner(M.normalizar("s", { grupo: "abajo" }), { tienda: CAT }), null);
});
