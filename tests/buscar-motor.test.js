// El buscador de Manolo (js/buscar-motor.js, D-176): sin tildes ni
// mayúsculas, todas las palabras, el principio de cada palabra, lo del título
// primero y por grupos.
const test = require("node:test");
const assert = require("node:assert/strict");
const B = require("../js/buscar-motor.js");

const COSAS = [
  { grupo: "Perfumes", titulo: "Bleu de Chanel", sub: "Chanel · Lo tienes", extra: ["Pomelo", "Incienso", "Amaderado"] },
  { grupo: "Perfumes", titulo: "Sauvage Elixir", sub: "Dior", extra: ["Canela", "Ámbar"] },
  { grupo: "Lugares", titulo: "Café del Sol", sub: "Café · Sopocachi", extra: ["Sopocachi"] },
  { grupo: "Lugares", titulo: "Pizzería Napoli", sub: "Restaurante · Sopocachi" },
  { grupo: "Lugares", titulo: "Mirador Killi Killi", sub: "Paseo · Villa Pabón" },
  { grupo: "Ropa", titulo: "Jean azul", sub: "Abajo · Levi's", extra: ["Azul"] },
  { grupo: "Libros", titulo: "Cien años de soledad", sub: "Gabriel García Márquez · Terminado" },
  { grupo: "Finanzas", titulo: "Piña y papaya", sub: "Gasto · Comida · Bs 25", extra: ["Mercado Rodríguez"], fecha: "2026-11-02" },
  { grupo: "Finanzas", titulo: "Piña", sub: "Gasto · Comida · Bs 10", fecha: "2026-12-01" },
  { grupo: "Ir a", titulo: "Presupuesto", sub: "Finanzas" }
];
const I = B.indexar(COSAS);
const titulos = q => B.buscar(I, q).map(r => r.cosa.titulo);

test("normalizar: sin tildes, mayúsculas ni signos", () => {
  assert.equal(B.normalizar("  Café del Sol, ¡SOPOCACHI!  "), "cafe del sol sopocachi");
  assert.equal(B.normalizar("Piña"), "pina");
  assert.equal(B.normalizar("Levi's 501"), "levi s 501");
  assert.deepEqual(B.palabras("Ámbar  gris"), ["ambar", "gris"]);
  assert.equal(B.normalizar(null), "");
});

test("buscar: todas las palabras, al principio de una palabra, sin tildes", () => {
  assert.deepEqual(titulos("bleu"), ["Bleu de Chanel"]);
  assert.deepEqual(titulos("BLEU CHANEL"), ["Bleu de Chanel"], "dos palabras, en cualquier orden y mayúsculas");
  assert.deepEqual(titulos("chanel bleu"), ["Bleu de Chanel"]);
  assert.deepEqual(titulos("bleu dior"), [], "todas las palabras tienen que estar");
  assert.deepEqual(titulos("sopo"), ["Café del Sol", "Pizzería Napoli"], "el principio de la zona; con el mismo puntaje, el título más corto");
  assert.deepEqual(titulos("cafe"), ["Café del Sol"], "sin tilde encuentra con tilde");
  assert.deepEqual(titulos("pina"), ["Piña", "Piña y papaya"], "el título igual a lo que escribiste, primero");
  assert.deepEqual(titulos("ambar"), ["Sauvage Elixir"], "también en las notas");
  assert.deepEqual(titulos("garcia"), ["Cien años de soledad"], "y en lo de abajo (el autor)");
  assert.deepEqual(titulos("zul"), ["Jean azul"], "3 letras o más: también adentro de una palabra");
  assert.deepEqual(titulos("zu"), [], "2 letras: solo al principio");
  assert.deepEqual(titulos("cien anos de soledad"), ["Cien años de soledad"]);
  assert.deepEqual(titulos("perfume de chanel"), [], "«perfume» no está en ninguna");
  assert.deepEqual(titulos("killi de"), ["Mirador Killi Killi"], "las palabras chicas no hacen falta");
  assert.deepEqual(titulos("b"), [], "con una letra, nada");
  assert.deepEqual(titulos("  "), []);
  assert.deepEqual(B.buscar(I, "a", {}), []);
});

test("el orden: el título primero; con el mismo puntaje, lo más nuevo", () => {
  const r = B.buscar(B.indexar([
    { grupo: "x", titulo: "Comida en la calle", sub: "" },
    { grupo: "x", titulo: "Almuerzo", sub: "Comida" },
    { grupo: "x", titulo: "Cena", extra: ["comida"] }
  ]), "comida");
  assert.deepEqual(r.map(x => x.cosa.titulo), ["Comida en la calle", "Almuerzo", "Cena"]);
  const mismas = B.buscar(B.indexar([{ grupo: "x", titulo: "Piña", fecha: "2026-01-01" }, { grupo: "x", titulo: "Piña", fecha: "2026-06-01" }]), "piña");
  assert.deepEqual(mismas.map(x => x.cosa.fecha), ["2026-06-01", "2026-01-01"]);
  assert.equal(B.buscar(I, "s", { max: 1 }).length, 0);
  assert.equal(B.buscar(I, "so", { max: 1 }).length, 1, "max");
});

test("agrupar: el grupo con el mejor resultado primero, hasta 5 y cuántos más", () => {
  const muchas = B.indexar(Array.from({ length: 8 }, (_, k) => ({ grupo: "Finanzas", titulo: `Taxi ${k + 1}`, sub: "Transporte" }))
    .concat([{ grupo: "Lugares", titulo: "Parada del taxi" }, { grupo: "Ir a", titulo: "Taxi" }]));
  const g = B.agrupar(B.buscar(muchas, "taxi"), ["Ir a", "Perfumes", "Lugares", "Finanzas"]);
  assert.deepEqual(g.map(x => x.grupo), ["Ir a", "Finanzas", "Lugares"], "«Taxi» igual a lo que escribiste: su grupo primero");
  assert.deepEqual([g[1].cosas.length, g[1].mas, g[1].todas.length], [5, 3, 8]);
  // Con el mismo puntaje, el orden pedido.
  const iguales = B.agrupar([{ cosa: { grupo: "Lugares", titulo: "a" }, puntaje: 2 }, { cosa: { grupo: "Perfumes", titulo: "b" }, puntaje: 2 }], ["Perfumes", "Lugares"]);
  assert.deepEqual(iguales.map(x => x.grupo), ["Perfumes", "Lugares"]);
  assert.deepEqual(B.agrupar([], []), []);
});
