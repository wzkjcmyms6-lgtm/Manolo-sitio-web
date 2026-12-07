// El Wrapped de Manolo (js/wrapped-motor.js, D-173): adivinanzas, "Tu
// relación con…", lo primero del año, tu mejor día, rarezas, recibos, tu
// tipo del año, tu año como un libro y la máquina del tiempo.
const test = require("node:test");
const assert = require("node:assert/strict");
const R = require("../js/resumen-motor.js");
const W = require("../js/wrapped-motor.js");

const dias = (desde, n, paso) => Array.from({ length: n }, (_, k) => R.sumar(desde, k * (paso || 1)));

test("adivina: 3 opciones distintas, la verdadera adentro, de 15 a 30 % y la misma cada vez", () => {
  const formas = [0, 0, 0];
  for (let v = 10; v <= 3000; v += 13) {
    const a = W.adivinanza(v, "km");
    const o = a.opciones;
    assert.equal(o.length, 3);
    assert.equal(new Set(o).size, 3, `sin repetir (${v}: ${o})`);
    assert.equal(o[a.correcta], v);
    assert.deepEqual(o, o.slice().sort((x, y) => x - y), "de menor a mayor");
    o.filter(x => x !== v).forEach(x => { const d = Math.abs(x - v) / v; assert.ok(d >= 0.13 && d <= 0.33, `${v}: ${x} (${Math.round(d * 100)} %)`); });
    formas[a.correcta]++;
  }
  assert.ok(formas.every(n => n > 50), `la verdadera a veces es la menor, la del medio o la mayor (${formas})`);
  assert.deepEqual(W.adivinanza(412.6, "km"), W.adivinanza(412.6, "km"), "las mismas opciones cada vez que lo abres");
  assert.equal(W.adivinanza(412.6, "km").opciones[W.adivinanza(412.6, "km").correcta], 413, "redondeada, como las otras");
  // Números chicos: nunca 0 ni repetidos.
  for (let v = 1; v < 10; v++) {
    const a = W.adivinanza(v, "libros");
    assert.ok(a.opciones.every(x => x >= 1) && new Set(a.opciones).size === 3 && a.opciones[a.correcta] === v, `${v}: ${a.opciones}`);
  }
  assert.equal(W.adivinanza(0, "x"), null);
  assert.equal(W.adivinanza(null, "x"), null);
});

// Un año de ejemplo con varias áreas.
function datos() {
  return {
    running: dias("2026-01-05", 40, 7).map(f => ({ fecha: f, km: 8, min: 45 })),
    gimnasio: [{ fecha: "2026-03-10", nombre: "Pierna", ejercicios: [] }, { fecha: "2026-03-12", nombre: "Pecho", ejercicios: [] }],
    habitos: { dias: {}, perfectos: [], lista: [{ id: "h", nombre: "Leer", emoji: "📖", dias: { "2026-01-01": 1, "2026-01-02": 0, "2026-03-10": 1 } }] },
    libros: { dias: { "2026-03-10": 30 }, terminados: [{ titulo: "Dune", fecha: "2026-03-10" }] },
    biblia: { caps: [{ fecha: "2026-02-01", clave: "Ps.23" }], vers: [], nombres: { Ps: "Salmos" } },
    finanzas: { movs: [{ fecha: "2026-03-10", tipo: "gasto", cent: 1000, cat: "comida" }, { fecha: "2026-03-11", tipo: "ingreso", cent: 5000, cat: "" }], cats: { comida: "Comida" } },
    lugares: [{ id: "l", nombre: "Café del Sol", visitas: ["2026-03-10", "2025-05-01"] }],
    ropa: { usos: [{ fecha: "2026-04-01", prendas: ["j"] }], prendas: [{ id: "j", nombre: "Jean azul" }] },
    perfumes: { perfumes: [{ id: "b", nombre: "Bleu" }], usos: [{ fecha: "2026-03-10", perfumeId: "b" }] },
    inversiones: { movs: [{ fecha: "2026-03-10", tipo: "compra", ticker: "VOO", usd: 100 }, { fecha: "2026-04-10", tipo: "dividendo", ticker: "VOO", usd: 2 }] }
  };
}

test("lo que pasó cada día: textos simples de cada área, en orden", () => {
  const evs = W.eventos(datos(), "2026-01-01", "2026-12-31");
  const de = f => evs.filter(e => e.fecha === f).map(e => e.texto);
  assert.deepEqual(de("2026-01-01"), ["Cumpliste «📖 Leer»"], "lo no cumplido no cuenta");
  assert.deepEqual(de("2026-03-10"), ["Cumpliste «📖 Leer»", "Entrenaste: Pierna", "Leíste 30 páginas", "Terminaste «Dune»", "Te pusiste Bleu", "Fuiste a Café del Sol",
    "Anotaste un gasto en Comida", "Compraste VOO"]);
  assert.deepEqual(de("2026-02-01"), ["Leíste Salmos 23"]);
  assert.deepEqual(de("2026-04-01"), ["Te pusiste Jean azul"]);
  assert.deepEqual(de("2026-04-10"), ["Cobraste dividendos de VOO"]);
  assert.ok(!evs.some(e => e.fecha < "2026-01-01"), "solo ese año");
  assert.deepEqual(W.eventos({}, "2026-01-01", "2026-12-31"), []);
});

test("lo primero de tu año y tu mejor día (el de más cosas distintas)", () => {
  const evs = W.eventos(datos(), "2026-01-01", "2026-12-31");
  assert.deepEqual(W.primero(evs), { fecha: "2026-01-01", area: "habitos", nombre: "Hábitos", texto: "Cumpliste «📖 Leer»" });
  const m = W.mejorDia(evs);
  assert.deepEqual([m.fecha, m.areas, m.n], ["2026-03-10", 7, 8], "7 áreas (Libros, dos veces)");
  assert.equal(m.cosas.length, 5, "hasta 5 cosas");
  assert.equal(W.primero([]), null);
  assert.equal(W.mejorDia([{ fecha: "2026-01-01", area: "running", texto: "x" }]), null, "un día con una sola cosa no es «tu mejor día»");
});

test("tu relación con cada cosa: una etiqueta clara por área", () => {
  const o = { desde: "2026-01-01", hasta: "2026-12-31", antes: true };
  // Una racha de 30 días o más (o 11 de 12 meses): inseparables.
  assert.deepEqual([W.relacion(dias("2026-05-01", 35), o).id, W.relacion(dias("2026-05-01", 35), o).porque], ["inseparables", "35 días seguidos"]);
  assert.equal(W.relacion(dias("2026-01-03", 12, 30), o).id, "inseparables", "todos los meses");
  // 9 meses o más: relación seria.
  assert.deepEqual([W.relacion(dias("2026-01-10", 10, 30), o).id, W.relacion(dias("2026-01-10", 10, 30), o).porque], ["seria", "10 de 12 meses"]);
  // Empezaste este año (sin nada antes y después de enero).
  const r = W.relacion(["2026-09-02", "2026-09-20", "2026-10-15"], Object.assign({}, o, { antes: false }));
  assert.deepEqual([r.id, r.porque], ["recien", "empezaste en septiembre"]);
  // Casi todo en 3 meses seguidos: amor de verano.
  const verano = dias("2026-01-05", 12, 6).concat(["2026-06-01", "2026-09-01"]);
  assert.deepEqual([W.relacion(verano, o).id, W.relacion(verano, o).porque], ["verano", "casi todo entre enero y marzo"]);
  // El 60 % o más en fin de semana.
  const findes = ["2026-01-03", "2026-02-07", "2026-03-14", "2026-05-02", "2026-07-11", "2026-09-05", "2026-11-04", "2026-12-01"];
  assert.deepEqual([W.relacion(findes, o).id, W.relacion(findes, o).porque], ["findes", "el 75 % de tus días, sábado o domingo"]);
  // 4 pausas de más de un mes: es complicado.
  const idas = ["2026-01-05", "2026-01-06", "2026-03-10", "2026-03-11", "2026-05-20", "2026-05-21", "2026-08-01", "2026-08-03", "2026-10-15", "2026-10-16"];
  assert.deepEqual([W.relacion(idas, o).id, W.relacion(idas, o).porque], ["complicado", "4 pausas de más de un mes"]);
  // Lo demás: de vez en cuando.
  assert.equal(W.relacion(["2026-01-05", "2026-04-08", "2026-07-08"], o).id, "aveces");
  assert.equal(W.relacion([], o), null);
  // Todas las áreas con 3 días o más ese año (la del año anterior no es "recién").
  const rel = W.relaciones(datos(), "2026-01-01", "2026-12-31");
  assert.deepEqual(rel.map(x => x.area), ["running"], "solo las de 3 días o más");
  assert.equal(rel[0].etiqueta, "Relación seria");
});

test("las cartas: su rareza según cuántas veces (o las estrellas)", () => {
  assert.deepEqual(W.rareza(3), { id: "comun", nombre: "Común", emoji: "🔹" });
  assert.deepEqual(W.rareza(10), { id: "especial", nombre: "Especial", emoji: "💎" });
  assert.deepEqual(W.rareza(30), { id: "legendaria", nombre: "Legendaria", emoji: "🌟" });
  assert.equal(W.rareza(6, { especial: 5, legendaria: 12 }).id, "especial");
  assert.equal(W.rareza(0, { estrellas: 5 }).id, "legendaria");
  assert.equal(W.rareza(0, { estrellas: 4 }).id, "especial");
  assert.equal(W.rareza(0, { estrellas: 2 }).id, "comun");
});

test("tu tipo del año: el de tu área más constante, o Todoterreno", () => {
  const de = (area, meses, total, dias) => ({ area, nombre: W.NOMBRE[area], meses, total: total || 12, dias: dias || meses * 4 });
  assert.equal(W.tipoDelAnio([de("libros", 11), de("running", 6)]).nombre, "Lector de fondo");
  assert.match(W.tipoDelAnio([de("libros", 11), de("running", 6)]).porque, /^Lo que más sostuviste: Libros \(11 de 12 meses\) y Running \(6 de 12 meses\)\.$/);
  assert.equal(W.tipoDelAnio([de("perfumes", 5)]).nombre, "Coleccionista de aromas");
  assert.equal(W.tipoDelAnio([de("gimnasio", 9), de("habitos", 8)]).nombre, "Atleta constante");
  const cinco = ["habitos", "running", "libros", "finanzas", "perfumes"].map(a => de(a, 8));
  const t = W.tipoDelAnio(cinco);
  assert.deepEqual([t.id, t.nombre, t.emoji], ["todoterreno", "Todoterreno", "⭐"]);
  assert.equal(t.porque, "Sostuviste 5 áreas más de medio año: Hábitos, Running, Libros, Perfumes y Finanzas.");
  const siete = cinco.concat(["gimnasio", "biblia"].map(a => de(a, 9)));
  assert.equal(W.tipoDelAnio(siete).porque, "Sostuviste 7 áreas más de medio año: Gimnasio, Biblia, Hábitos, Running y 3 más.", "las más constantes primero; el resto, cuántas");
  assert.equal(W.tipoDelAnio([]), null);
});

test("los recibos: hasta 8 renglones, cuántos más y el total", () => {
  const items = Array.from({ length: 11 }, (_, k) => ({ nombre: `M${k}`, valor: `${k} km` }));
  const r = W.recibo("km", "Tus km", items, { nombre: "Total", valor: "55 km" });
  assert.deepEqual([r.id, r.titulo, r.items.length, r.mas, r.total.valor], ["km", "Tus km", 8, 3, "55 km"]);
  assert.equal(W.recibo("g", "Gastos", items.slice(0, 2), null, { privado: true }).privado, true);
});

test("la máquina del tiempo: dos años o más, solo lo que tiene datos", () => {
  const d = { running: [{ fecha: "2024-05-01", km: 50 }, { fecha: "2025-05-01", km: 100 }, { fecha: "2026-05-01", km: 150 }],
    libros: { dias: {}, terminados: [{ titulo: "A", fecha: "2026-01-01" }] } };
  const m = W.maquina(d, [2026, 2025, 2024], "2026-12-06");
  assert.deepEqual(m, { anios: [2024, 2025, 2026], filas: [{ nombre: "Km corriendo", valores: ["50", "100", "150"] }] }, "los libros, solo en un año: no entran");
  assert.equal(W.maquina(d, [2026], "2026-12-06"), null);
});
