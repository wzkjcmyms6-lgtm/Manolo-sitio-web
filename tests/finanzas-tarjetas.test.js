const test = require("node:test");
const assert = require("node:assert");
const TC = require("../js/finanzas/tarjetas.js");
const FD = require("../js/finanzas/datos.js");

const visa = { id: "tc_visa", nombre: "Visa BNB", limiteCent: 500000, diaPago: 15, color: "#e05656" };
const master = { id: "tc_master", nombre: "Master Ganadero", limiteCent: 200000, diaPago: null, color: "#4d9de0" };
const mov = (id, d) => FD.adaptarMovimiento(id, d);

const MOVS = [
  mov("a", { date: "2026-10-01", type: "gasto", payment: "credito", amount: 300 }),                         // viejo: sin tarjetaId → principal
  mov("b", { date: "2026-10-02", type: "gasto", payment: "credito", amount: 150.5, tarjetaId: "tc_master" }),
  mov("c", { date: "2026-10-03", type: "gasto", payment: "efectivo", amount: 40 }),                         // no es tarjeta
  mov("d", { date: "2026-10-04", type: "transferencia", from: "debito", to: "tarjeta", amount: 100, tarjetaId: "tc_visa" }),
  mov("e", { date: "2026-10-05", type: "pago_tarjeta", payment: "debito", amount: 50 }),                    // pago viejo → principal
  mov("f", { date: "2026-10-06", type: "ajuste_tarjeta", amount: 20, tarjetaId: "tc_master" }),
  mov("g", { date: "2026-10-07", type: "gasto", payment: "credito", amount: 75, tarjetaId: "tc_borrada" }), // tarjeta que ya no existe → principal
  mov("h", { date: "2026-10-08", type: "ingreso", payment: "debito", amount: 1000 })
];

test("normalizar: limpia lo guardado", () => {
  const n = TC.normalizar([
    { id: "x", nombre: "  Visa ", limite: 1500.5, diaPago: "10" },
    { id: "x", nombre: "repetida" },
    { id: "", nombre: "sin id" },
    { id: "y", nombre: "   " },
    { id: "z", nombre: "Master", limiteCent: 200000, diaPago: 40, color: "rojo" }
  ]);
  assert.strictEqual(n.length, 2);
  assert.deepStrictEqual(n[0], { id: "x", nombre: "Visa", limiteCent: 150050, diaPago: 10, diaCorte: null, color: TC.COLORES[0], creado: 0, pagoMinimoCent: null, minimoPct: null, minimos: {}, cargos: [], cargosCategoria: null, avancePct: null });
  assert.strictEqual(n[1].diaPago, null);
  assert.strictEqual(n[1].color, TC.COLORES[1]);
  assert.deepStrictEqual(TC.normalizar(null), []);
});

test("cada movimiento va a su tarjeta; lo viejo, a la principal", () => {
  const t = [visa, master];
  assert.strictEqual(TC.tarjetaDe(MOVS[0], t), "tc_visa");
  assert.strictEqual(TC.tarjetaDe(MOVS[1], t), "tc_master");
  assert.strictEqual(TC.tarjetaDe(MOVS[6], t), "tc_visa");
  assert.strictEqual(TC.tarjetaDe(MOVS[0], []), null);
});

test("deudas: la suma es siempre la deuda total de Finanzas", () => {
  const d = TC.deudas(MOVS, [visa, master]);
  assert.deepStrictEqual(d, { tc_visa: 30000 - 10000 - 5000 + 7500, tc_master: 15050 - 2000 });
  assert.strictEqual(d.tc_visa + d.tc_master, FD.saldos(MOVS).deuda);
  const una = TC.deudas(MOVS, [master]);
  assert.strictEqual(una.tc_master, FD.saldos(MOVS).deuda, "con una sola tarjeta, toda la deuda es suya");
  assert.deepStrictEqual(TC.deudas(MOVS, []), {});
});

test("pago a la tarjeta en otra moneda: cuenta lo que llegó", () => {
  const m = mov("p", { date: "2026-10-09", type: "transferencia", from: "ahorro", to: "tarjeta", amount: 10, amountTo: 69.6, tarjetaId: "tc_master" });
  assert.strictEqual(TC.efectoDeuda(m), -6960);
});

test("próximo pago (último día en meses cortos)", () => {
  assert.deepStrictEqual(TC.proximoPago(15, "2026-10-10"), { fecha: "2026-10-15", dias: 5 });
  assert.deepStrictEqual(TC.proximoPago(15, "2026-10-15"), { fecha: "2026-10-15", dias: 0 });
  assert.deepStrictEqual(TC.proximoPago(15, "2026-10-16"), { fecha: "2026-11-15", dias: 30 });
  assert.deepStrictEqual(TC.proximoPago(31, "2027-02-10"), { fecha: "2027-02-28", dias: 18 });
  assert.deepStrictEqual(TC.proximoPago(30, "2026-12-31"), { fecha: "2027-01-30", dias: 30 });
});

test("estado: disponible, uso y totales", () => {
  const e = TC.estado(MOVS, [visa, master], "2026-10-10", 29);
  const v = e.lista[0], m = e.lista[1];
  assert.strictEqual(v.deudaCent, 22500);
  assert.strictEqual(v.disponibleCent, 477500);
  assert.strictEqual(v.nivel, "ok");
  assert.deepStrictEqual(v.pago, { fecha: "2026-10-15", dias: 5 });
  assert.deepStrictEqual(m.pago, { fecha: "2026-10-29", dias: 19 }, "sin día propio usa el de Ajustes");
  assert.strictEqual(m.disponibleCent, 200000 - 13050);
  assert.deepStrictEqual(e.total, { limiteCent: 700000, deudaCent: 35550, disponibleCent: 700000 - 35550, uso: 35550 / 700000, nivel: "ok" });
});

test("estado: saldo a favor no suma disponible extra; pasarse del límite", () => {
  const t = [{ id: "a", nombre: "A", limiteCent: 10000, diaPago: 1, color: "#e05656" }];
  const aFavor = TC.estado([mov("x", { date: "2026-10-01", type: "transferencia", from: "debito", to: "tarjeta", amount: 30 })], t, "2026-10-10");
  assert.strictEqual(aFavor.lista[0].deudaCent, -3000);
  assert.strictEqual(aFavor.lista[0].disponibleCent, 10000);
  assert.strictEqual(aFavor.lista[0].uso, 0);
  const pasada = TC.estado([mov("y", { date: "2026-10-01", type: "gasto", payment: "credito", amount: 120 })], t, "2026-10-10");
  assert.strictEqual(pasada.lista[0].disponibleCent, -2000);
  assert.strictEqual(pasada.lista[0].nivel, "pasado");
  assert.strictEqual(TC.nivel(0.5), "medio");
  assert.strictEqual(TC.nivel(0.8), "alto");
  assert.strictEqual(TC.nivel(1), "alto");
});

test("leerMonto: coma decimal y punto de miles", () => {
  assert.strictEqual(TC.leerMonto("5000"), 500000);
  assert.strictEqual(TC.leerMonto("5000,50"), 500050);
  assert.strictEqual(TC.leerMonto("5000.5"), 500050);
  assert.strictEqual(TC.leerMonto("15.000"), 1500000);
  assert.strictEqual(TC.leerMonto("1.500.000,25"), 150000025);
  assert.strictEqual(TC.leerMonto("Bs 8.000"), 800000);
  assert.strictEqual(TC.leerMonto(""), null);
  assert.ok(Number.isNaN(TC.leerMonto("cinco mil")));
});

test("validar el formulario", () => {
  let r = TC.validar({ nombre: "  Visa   Oro ", limite: "15.000", diaPago: "20" }, [visa]);
  assert.ok(r.ok);
  assert.deepStrictEqual(r.datos, { nombre: "Visa Oro", limiteCent: 1500000, diaPago: 20, diaCorte: null, avancePct: null, cargos: [], cargosCategoria: null, minimoPct: null, minimoCent: null });
  r = TC.validar({ nombre: "", limite: "", diaPago: "" }, []);
  assert.deepStrictEqual(r.errores.map(e => e.campo), ["nombre", "limite"]);
  r = TC.validar({ nombre: "visa bnb", limite: "0", diaPago: "32" }, [visa]);
  assert.deepStrictEqual(r.errores.map(e => e.campo), ["nombre", "limite", "diaPago"]);
  assert.ok(TC.validar({ nombre: "Visa BNB", limite: "6000" }, [visa], "tc_visa").ok, "al editar, su propio nombre no choca");
  assert.strictEqual(TC.validar({ nombre: "Otra", limite: "100" }, []).datos.diaPago, null);
  const diez = Array.from({ length: 10 }, (_, i) => ({ id: `t${i}`, nombre: `T${i}` }));
  assert.ok(!TC.validar({ nombre: "Once", limite: "100" }, diez).ok);
});

test("nueva y editar", () => {
  const n = TC.nueva({ nombre: "Visa", limiteCent: 500000, diaPago: 15 }, [master], 1767225600000);
  assert.deepStrictEqual(n, { id: "tc_" + (1767225600000).toString(36), nombre: "Visa", limiteCent: 500000, limite: 5000, diaPago: 15, color: TC.COLORES[1], creado: 1767225600000 });
  const otra = TC.nueva({ nombre: "Otra", limiteCent: 100, diaPago: null }, [master, n], 1767225600000);
  assert.strictEqual(otra.id, "tc_" + (1767225600000).toString(36) + "_2", "mismo milisegundo: id distinto");
  const e = TC.editar(n, { nombre: "Visa Oro", limiteCent: 800000, diaPago: null });
  assert.strictEqual(e.id, n.id);
  assert.strictEqual(e.color, n.color);
  assert.strictEqual(e.limite, 8000);
  assert.strictEqual(e.diaPago, null);
});

// ---- Seguros y mantenimiento (D-165; reemplaza al pago mínimo de D-121) ----
test("seguros y mantenimiento: se guardan por tarjeta, opcionales", () => {
  let r = TC.validar({ nombre: "Visa", limite: "5000", cargosCategoria: "banco", cargos: [
    { nombre: "  Seguro de   desgravamen ", monto: "12,50" }, { nombre: "", monto: "" }, { id: "cg_viejo", nombre: "Mantenimiento", monto: "30" }] }, []);
  assert.ok(r.ok);
  assert.deepStrictEqual(r.datos.cargos, [{ id: null, nombre: "Seguro de desgravamen", montoCent: 1250 }, { id: "cg_viejo", nombre: "Mantenimiento", montoCent: 3000 }], "las filas vacías no cuentan");
  assert.strictEqual(r.datos.cargosCategoria, "banco");
  assert.strictEqual(TC.validar({ nombre: "Visa", limite: "5000", cargosCategoria: "banco", cargos: [] }, []).datos.cargosCategoria, null, "sin cargos, no guarda categoría");
  // Errores: le falta el nombre, el monto, no es número o es cero.
  r = TC.validar({ nombre: "Visa", limite: "5000", cargos: [{ nombre: "", monto: "30" }, { nombre: "Seguro", monto: "" }, { nombre: "Otro", monto: "treinta" }, { nombre: "Cero", monto: "0" }] }, []);
  assert.deepStrictEqual(r.errores.map(e => e.campo), ["cargoNombre0", "cargoMonto1", "cargoMonto2", "cargoMonto3"]);
  assert.match(r.errores[1].texto, /cuánto te cobran por «Seguro» cada mes/);
  assert.match(r.errores[2].texto, /«Otro» tiene que ser un número/);
  const siete = Array.from({ length: 7 }, (_, i) => ({ nombre: `S${i}`, monto: "1" }));
  assert.ok(!TC.validar({ nombre: "Visa", limite: "5000", cargos: siete }, []).ok, `hasta ${TC.MAX_CARGOS} cargos`);
  // Nueva: cada cargo con su id y el monto también en Bs.
  const n = TC.nueva({ nombre: "Visa", limiteCent: 500000, diaPago: 15, cargos: [{ id: null, nombre: "Seguro", montoCent: 1250 }, { id: null, nombre: "Mantenimiento", montoCent: 3000 }], cargosCategoria: "banco" }, [], 1767225600000);
  const b = (1767225600000).toString(36);
  assert.deepStrictEqual(n.cargos, [{ id: `cg_${b}_0`, nombre: "Seguro", montoCent: 1250, monto: 12.5 }, { id: `cg_${b}_1`, nombre: "Mantenimiento", montoCent: 3000, monto: 30 }]);
  assert.deepStrictEqual([n.cargosCategoria, n.cargosActualizado], ["banco", 1767225600000]);
  assert.ok(!("cargos" in TC.nueva({ nombre: "Sin", limiteCent: 100, diaPago: null, cargos: [] }, [], 1)), "sin cargos: la tarjeta queda como antes");
  // Editar: cada cargo conserva su id; lo demás (y lo desconocido, como el pago mínimo de antes) se conserva.
  const vieja = Object.assign({ extra: "x", pagoMinimoCent: 25000, pagoMinimo: 250 }, n);
  const e = TC.editar(vieja, { nombre: "Visa", limiteCent: 500000, diaPago: 15, cargos: [{ id: `cg_${b}_1`, nombre: "Mantenimiento", montoCent: 3500 }, { id: null, nombre: "Seguro contra fraude", montoCent: 1500 }] }, 1767312000000);
  assert.deepStrictEqual(e.cargos.map(c => [c.id, c.nombre, c.montoCent]), [[`cg_${b}_1`, "Mantenimiento", 3500], [`cg_${(1767312000000).toString(36)}_1`, "Seguro contra fraude", 1500]]);
  assert.deepStrictEqual([e.cargosActualizado, e.cargosCategoria, e.extra, e.pagoMinimoCent, e.id], [1767312000000, "banco", "x", 25000, n.id]);
  const igual = TC.editar(e, { nombre: "Visa Oro", limiteCent: 500000, diaPago: 15, cargos: e.cargos.map(c => ({ id: c.id, nombre: c.nombre, montoCent: c.montoCent })) }, 1767398400000);
  assert.strictEqual(igual.cargosActualizado, 1767312000000, "si no cambian, la fecha queda");
  assert.deepStrictEqual(TC.editar(e, { nombre: "Visa", limiteCent: 500000, diaPago: 15, cargos: [] }, 1767398400000).cargos, [], "quitarlos todos");
  // Lo guardado se lee limpio; el mínimo fijo de antes (D-121) se lee, pero no se usa para calcular.
  const l = TC.normalizar([{ id: "a", nombre: "A", limiteCent: 100, pagoMinimo: 80.5, cargosCategoria: "banco", cargos: [
    { id: "s", nombre: " Seguro ", monto: 12.5 }, { id: "s", nombre: "Repetido", montoCent: 1 }, { id: "m", nombre: "", montoCent: 3000 }, { id: "z", nombre: "Cero", montoCent: 0 }, { nombre: "Sin id", montoCent: 5 }] }])[0];
  assert.deepStrictEqual([l.cargos, l.cargosCategoria, l.pagoMinimoCent], [[{ id: "s", nombre: "Seguro", montoCent: 1250 }], "banco", 8050]);
  assert.deepStrictEqual([TC.estado([], [l], "2026-11-10", 29).lista[0].minimo.cent, l.minimoPct], [1250, null], "el mínimo sale de los seguros, no del fijo de antes");
});

test("ciclo: día de pago anterior", () => {
  assert.strictEqual(TC.pagoAnterior(29, "2026-11-15"), "2026-10-29");
  assert.strictEqual(TC.pagoAnterior(29, "2026-11-29"), "2026-10-29", "el mismo día de pago");
  assert.strictEqual(TC.pagoAnterior(29, "2026-11-30"), "2026-11-29");
  assert.strictEqual(TC.pagoAnterior(31, "2027-03-10"), "2027-02-28", "en febrero, el último día");
  assert.strictEqual(TC.pagoAnterior(15, "2027-01-10"), "2026-12-15", "cruza el año");
});

const conCargos = Object.assign({}, visa, { cargos: [{ id: "seg", nombre: "Seguro de desgravamen", montoCent: 3450 }, { id: "man", nombre: "Mantenimiento", montoCent: 3000 }] });   // paga el 15
const gasto = (id, date, amount, extra) => mov(id, Object.assign({ date, type: "gasto", payment: "credito", amount, tarjetaId: "tc_visa" }, extra));
const pagoA = (id, date, amount, extra) => mov(id, Object.assign({ date, type: "transferencia", from: "debito", to: "tarjeta", amount, tarjetaId: "tc_visa" }, extra));

test("a pagar: lo que gastaste + seguros y mantenimiento, todo", () => {
  const movs = [gasto("g1", "2026-10-20", 1170)];
  // 10 nov: paga el 15 (en 5 días). Gastó 1.170; seguros y mantenimiento, 64,50.
  let c = TC.estado(movs, [conCargos], "2026-11-10", 29).lista[0];
  assert.deepStrictEqual(c.pagar, { cent: 123450, deudaCent: 117000, favorCent: 0, cargosCent: 6450, cargos: conCargos.cargos, cargosYaCent: 0, alDia: null, pagadoCent: 0, urgencia: "aviso", desde: "2026-10-15",
    corte: null, abierto: false, despuesCent: 0 });
  assert.strictEqual(c.cargosMesCent, 6450);
  // Sin cargos: todo lo que debes. Un día antes, en rojo; con más de 7 días, normal.
  assert.deepStrictEqual([TC.estado(movs, [visa], "2026-11-14", 29).lista[0].pagar.cent, TC.estado(movs, [visa], "2026-11-14", 29).lista[0].pagar.urgencia], [117000, "mal"]);
  assert.strictEqual(TC.estado(movs, [visa], "2026-11-01", 29).lista[0].pagar.urgencia, "normal");
  // Sin gastos: igual te cobran seguros y mantenimiento.
  c = TC.estado([], [conCargos], "2026-11-10", 29).lista[0];
  assert.deepStrictEqual([c.pagar.cent, c.pagar.deudaCent, c.pagar.cargosCent], [6450, 0, 6450]);
  // Un saldo a favor se descuenta.
  c = TC.estado([pagoA("f", "2026-10-01", 20)], [conCargos], "2026-11-10", 29).lista[0];
  assert.deepStrictEqual([c.pagar.cent, c.pagar.favorCent], [4450, 2000]);
  // Total de todas las tarjetas.
  assert.strictEqual(TC.estado(movs.concat([mov("m1", { date: "2026-11-01", type: "gasto", payment: "credito", amount: 100, tarjetaId: "tc_master" })]), [conCargos, master], "2026-11-10", 29).pagarCent, 123450 + 10000);
});

test("a pagar: al pagar se anotan los cargos y la tarjeta queda al día", () => {
  const antes = [gasto("g1", "2026-10-20", 1170, { createdAt: 1 })];
  const t = TC.normalizar([conCargos])[0];
  // El pago del 13 nov: los cargos de este ciclo (el que vence el 15 nov).
  const pend = TC.cargosDelPago(t, antes, [t], "2026-11-13", 29);
  assert.deepStrictEqual([pend.ciclo, pend.cent, pend.lista.map(c => c.id)], ["2026-11-15", 6450, ["seg", "man"]]);
  const gastos = TC.gastosDeCargos(t, pend, "2026-11-13", "banco");
  assert.deepStrictEqual(gastos[0], { date: "2026-11-13", type: "gasto", category: "banco", payment: "credito", desc: "Seguro de desgravamen", amount: 34.5, excluded: false, factura: false, tarjetaId: "tc_visa", cargoCiclo: "2026-11-15", cargoId: "seg" });
  // Se guardan los cargos (un poco antes) y el pago de todo.
  const despues = antes.concat(gastos.map((g, i) => mov(`c${i}`, Object.assign({ createdAt: 9 }, g))), [pagoA("p", "2026-11-13", 1234.5, { createdAt: 10 })]);
  let c = TC.estado(despues, [t], "2026-11-13", 29).lista[0];
  assert.strictEqual(c.deudaCent, 0);
  assert.deepStrictEqual([c.pagar.cent, c.pagar.alDia, c.pagar.cargosCent, c.pagar.pagadoCent, c.pagar.urgencia], [0, "2026-11-13", 0, 123450, "ok"]);
  assert.strictEqual(TC.cargosDelPago(t, despues, [t], "2026-11-14", 29).cent, 0, "ya no faltan en este ciclo");
  // Lo que gastas después del pago va al pago siguiente: sigue al día.
  const luego = despues.concat([gasto("g2", "2026-11-13", 50, { createdAt: 11 }), gasto("g3", "2026-11-14", 20, { createdAt: 12 })]);
  c = TC.estado(luego, [t], "2026-11-14", 29).lista[0];
  assert.deepStrictEqual([c.deudaCent, c.pagar.cent, c.pagar.alDia], [7000, 0, "2026-11-13"]);
  // Nuevo ciclo (vence el 15 dic): lo nuevo + los cargos de diciembre.
  c = TC.estado(luego, [t], "2026-11-16", 29).lista[0];
  assert.deepStrictEqual([c.pagar.cent, c.pagar.alDia, c.pagar.cargosCent], [7000 + 6450, null, 6450]);
  assert.strictEqual(TC.cargosDelPago(t, luego, [t], "2026-11-16", 29).ciclo, "2026-12-15");
  // Un pago que no cubre todo: no está al día y falta lo que queda.
  c = TC.estado(antes.concat([pagoA("p", "2026-11-12", 1000, { createdAt: 5 })]), [t], "2026-11-13", 29).lista[0];
  assert.deepStrictEqual([c.pagar.alDia, c.pagar.cent, c.pagar.pagadoCent], [null, 17000 + 6450, 100000]);
  // Un pago del ciclo anterior no cuenta para este.
  c = TC.estado(antes.concat([pagoA("p", "2026-10-15", 1170, { createdAt: 5 }), gasto("g4", "2026-10-20", 10, { createdAt: 6 })]), [t], "2026-11-10", 29).lista[0];
  assert.deepStrictEqual([c.pagar.alDia, c.pagar.cent], [null, 1000 + 6450]);
  // Un cargo anotado para otra tarjeta u otro ciclo no cuenta.
  const otro = [gasto("x1", "2026-11-01", 34.5, { cargoCiclo: "2026-10-15", cargoId: "seg" }), mov("x2", { date: "2026-11-01", type: "gasto", payment: "credito", amount: 30, tarjetaId: "tc_master", cargoCiclo: "2026-11-15", cargoId: "man" })];
  assert.deepStrictEqual(TC.cargosPendientes(t, otro, [t, master], "2026-11-15").map(x => x.id), ["seg", "man"]);
});

test("a pagar: la categoría de los cargos", () => {
  const cats = [{ id: "comida", label: "Comida" }, { id: "otros", label: "Otros" }];
  assert.strictEqual(TC.categoriaCargos({}, cats), "otros", "sin una de banco: Otros");
  assert.strictEqual(TC.categoriaCargos({}, cats.concat([{ id: "banco_1", label: "Comisiones del banco" }])), "banco_1", "una de banco o seguros");
  assert.strictEqual(TC.categoriaCargos({ cargosCategoria: "comida" }, cats), "comida", "la que elegiste");
  assert.strictEqual(TC.categoriaCargos({ cargosCategoria: "borrada" }, cats), "otros", "si la borraste, la de siempre");
  assert.strictEqual(TC.categoriaCargos({}, [{ id: "a", label: "A" }]), "a");
  assert.strictEqual(TC.categoriaCargos({}, []), "otros");
});

// ---- Día de corte y de qué sale lo que pagas (D-166) ----
test("corte: el último antes del día de pago", () => {
  assert.strictEqual(TC.corteDe(20, "2026-12-05"), "2026-11-20", "corte 20, pago 5: el del mes anterior");
  assert.strictEqual(TC.corteDe(5, "2026-11-25"), "2026-11-05", "corte 5, pago 25: el mismo mes");
  assert.strictEqual(TC.corteDe(31, "2027-03-10"), "2027-02-28", "en febrero, el último día");
  assert.strictEqual(TC.corteDe(25, "2026-11-25"), "2026-10-25", "el mismo día que el pago: el del mes anterior");
  assert.strictEqual(TC.corteDe(20, "2026-11-20"), "2026-10-20", "el corte anterior a un corte");
  assert.strictEqual(TC.corteDe(28, "2027-01-05"), "2026-12-28", "cruza el año");
});

test("corte: se guarda en la tarjeta, opcional", () => {
  assert.strictEqual(TC.validar({ nombre: "Visa", limite: "5000", diaCorte: "20" }, []).datos.diaCorte, 20);
  assert.strictEqual(TC.validar({ nombre: "Visa", limite: "5000", diaCorte: "" }, []).datos.diaCorte, null, "vacío: no lo sabes");
  assert.deepStrictEqual(TC.validar({ nombre: "Visa", limite: "5000", diaCorte: "32" }, []).errores.map(e => e.campo), ["diaCorte"]);
  const n = TC.nueva({ nombre: "Visa", limiteCent: 500000, diaPago: 5, diaCorte: 20, cargos: [] }, [], 1);
  assert.strictEqual(n.diaCorte, 20);
  assert.ok(!("diaCorte" in TC.nueva({ nombre: "Otra", limiteCent: 100, diaPago: 5, diaCorte: null, cargos: [] }, [], 1)), "sin corte: la tarjeta queda como antes");
  assert.strictEqual(TC.editar(n, { nombre: "Visa", limiteCent: 500000, diaPago: 5, diaCorte: 22, cargos: [] }, 2).diaCorte, 22);
  assert.strictEqual(TC.editar(n, { nombre: "Visa", limiteCent: 500000, diaPago: 5, diaCorte: null, cargos: [] }, 2).diaCorte, null, "quitarlo");
  assert.ok(!("diaCorte" in TC.editar({ id: "a", nombre: "A" }, { nombre: "A", limiteCent: 100, diaPago: null, diaCorte: null, cargos: [] }, 2)), "si no cambia, no se toca");
  assert.strictEqual(TC.normalizar([{ id: "a", nombre: "A", limiteCent: 100, diaCorte: 40 }])[0].diaCorte, null);
});

// Corte el 20, pago el 5, seguro de Bs 40. El extracto de octubre (Bs 800) se
// pagó el 5 nov; en noviembre gastó 600 y 400 antes del corte y 80 después.
const conCorte = Object.assign({}, visa, { diaPago: 5, diaCorte: 20, cargos: [{ id: "seg", nombre: "Seguro", montoCent: 4000 }] });
const MESES = [
  gasto("o1", "2026-10-10", 800, { createdAt: 1 }), pagoA("p0", "2026-11-05", 800, { createdAt: 2 }),
  gasto("n1", "2026-11-10", 600, { createdAt: 3, desc: "Super" }), gasto("n2", "2026-11-18", 400, { createdAt: 4, desc: "Ropa" }),
  gasto("n3", "2026-11-25", 80, { createdAt: 5, desc: "Cena" })
];
const ids = l => l.map(m => m.id || m.nombre);

test("corte: pagas lo del extracto; lo de después va al pago siguiente", () => {
  const t = TC.normalizar([conCorte])[0];
  let c = TC.cuenta(t, MESES, [t], "2026-11-28", 29);
  assert.deepStrictEqual([c.pago.fecha, c.corte, c.abierto, c.antesCent], ["2026-12-05", "2026-11-20", false, 80000]);
  assert.deepStrictEqual([ids(c.gastos), ids(c.pagos), ids(c.nuevos), ids(c.pendientes)], [["n1", "n2"], ["p0"], ["n3"], ["seg"]]);
  assert.strictEqual(c.totalCent, 100000 + 4000, "el extracto (Bs 1.000) + el seguro; la cena va al pago siguiente");
  let e = TC.estado(MESES, [t], "2026-11-28", 29).lista[0];
  assert.deepStrictEqual([e.pagar.cent, e.pagar.deudaCent, e.pagar.cargosCent, e.pagar.despuesCent, e.pagar.urgencia, e.pagar.corte], [104000, 100000, 4000, 8000, "aviso", "2026-11-20"]);
  assert.strictEqual(e.deudaCent, 108000, "lo que debes en total sí incluye la cena");
  // Antes del corte, el extracto sigue abierto: cuenta todo hasta hoy.
  c = TC.cuenta(t, MESES.slice(0, 4), [t], "2026-11-18", 29);
  assert.deepStrictEqual([c.abierto, c.totalCent, c.nuevos.length], [true, 104000, 0]);
  // Al pagar el 1 dic, el seguro se anota con la fecha del corte (sale en ese extracto).
  const pend = TC.cargosDelPago(t, MESES, [t], "2026-12-01", 29);
  const g = TC.gastosDeCargos(t, pend, "2026-12-01", "otros");
  assert.deepStrictEqual([g[0].date, g[0].cargoCiclo, g[0].amount], ["2026-11-20", "2026-12-05", 40]);
  assert.strictEqual(TC.gastosDeCargos(t, TC.cargosDelPago(t, [], [t], "2026-11-15", 29), "2026-11-15", "otros")[0].date, "2026-11-15", "si pagas antes del corte, con la fecha del pago");
  const pagados = MESES.concat([mov("s1", Object.assign({ createdAt: 9 }, g[0])), pagoA("p1", "2026-12-01", 1040, { createdAt: 10 })]);
  e = TC.estado(pagados, [t], "2026-12-01", 29).lista[0];
  assert.deepStrictEqual([e.pagar.cent, e.pagar.alDia, e.pagar.despuesCent, e.pagar.cargosCent], [0, "2026-12-01", 8000, 0], "al día; la cena va al próximo");
  // El 6 dic empieza el ciclo siguiente: la cena + el seguro de enero.
  c = TC.cuenta(t, pagados, [t], "2026-12-06", 29);
  assert.deepStrictEqual([c.corte, c.abierto, c.antesCent, ids(c.gastos), ids(c.pagos), c.totalCent], ["2026-12-20", true, 104000, ["n3"], ["p1"], 8000 + 4000]);
});

test("de qué sale, sin corte: lo gastado, los seguros y lo ya pagado", () => {
  const t = TC.normalizar([conCargos])[0];
  const antes = [gasto("g1", "2026-10-20", 1170, { createdAt: 1 }), pagoA("p", "2026-11-12", 100, { createdAt: 2 })];
  let c = TC.cuenta(t, antes, [t], "2026-11-13", 29);
  assert.deepStrictEqual([c.corte, c.antesCent, ids(c.gastos), ids(c.pagos), ids(c.pendientes), c.totalCent, c.alDia], [null, 0, ["g1"], ["p"], ["seg", "man"], 107000 + 6450, null]);
  // Pagó todo el 13: lo cubierto y lo nuevo, separados.
  const pend = TC.cargosDelPago(t, antes, [t], "2026-11-13", 29);
  const todo = antes.concat(TC.gastosDeCargos(t, pend, "2026-11-13", "otros").map((g, i) => mov(`c${i}`, Object.assign({ createdAt: 5 }, g))),
    [pagoA("q", "2026-11-13", 1134.5, { createdAt: 6 }), gasto("g2", "2026-11-14", 50, { createdAt: 7 })]);
  c = TC.cuenta(t, todo, [t], "2026-11-14", 29);
  assert.deepStrictEqual([c.alDia, ids(c.gastos), ids(c.cargos), ids(c.pagos), ids(c.nuevos), c.totalCent, c.pendientes.length], ["2026-11-13", ["g1"], ["c0", "c1"], ["p", "q"], ["g2"], 0, 0]);
  // Un saldo de antes sin pagar (no pagó todo el mes pasado) se suma.
  c = TC.cuenta(t, [gasto("v", "2026-10-01", 500, { createdAt: 1 })], [t], "2026-11-10", 29);
  assert.deepStrictEqual([c.antesCent, c.gastos.length, c.totalCent], [50000, 0, 50000 + 6450]);
});

// ---- Avance de efectivo (D-167) ----
test("avance: el % de comisión se guarda en la tarjeta", () => {
  assert.strictEqual(TC.validar({ nombre: "Visa", limite: "5000", avancePct: "1,5" }, []).datos.avancePct, 1.5);
  assert.strictEqual(TC.validar({ nombre: "Visa", limite: "5000", avancePct: " 2 % " }, []).datos.avancePct, 2);
  assert.strictEqual(TC.validar({ nombre: "Visa", limite: "5000", avancePct: "" }, []).datos.avancePct, null, "vacío: sin comisión");
  assert.strictEqual(TC.validar({ nombre: "Visa", limite: "5000", avancePct: "0" }, []).datos.avancePct, null, "0: sin comisión");
  assert.deepStrictEqual(TC.validar({ nombre: "Visa", limite: "5000", avancePct: "uno" }, []).errores.map(e => e.campo), ["avancePct"]);
  assert.deepStrictEqual(TC.validar({ nombre: "Visa", limite: "5000", avancePct: "60" }, []).errores.map(e => e.campo), ["avancePct"]);
  const n = TC.nueva({ nombre: "Visa", limiteCent: 500000, diaPago: 5, avancePct: 1, cargos: [] }, [], 1);
  assert.strictEqual(n.avancePct, 1);
  assert.ok(!("avancePct" in TC.nueva({ nombre: "Otra", limiteCent: 100, diaPago: 5, avancePct: null, cargos: [] }, [], 1)), "sin comisión: la tarjeta queda como antes");
  assert.strictEqual(TC.editar(n, { nombre: "Visa", limiteCent: 500000, diaPago: 5, avancePct: 2.5, cargos: [] }, 2).avancePct, 2.5);
  assert.strictEqual(TC.editar(n, { nombre: "Visa", limiteCent: 500000, diaPago: 5, avancePct: null, cargos: [] }, 2).avancePct, null);
  assert.deepStrictEqual([TC.normalizar([{ id: "a", nombre: "A", avancePct: "1.257" }])[0].avancePct, TC.normalizar([{ id: "a", nombre: "A", avancePct: 99 }])[0].avancePct], [1.26, null]);
  assert.deepStrictEqual([TC.pctTexto(1), TC.pctTexto(1.5)], ["1", "1,5"]);
});

test("avance: lo que sacas + la comisión es lo que debes en la tarjeta", () => {
  const t = TC.normalizar([Object.assign({}, visa, { avancePct: 1 })])[0];
  assert.strictEqual(TC.comisionAvance(t, 30000), 300, "1 % de Bs 300 = Bs 3");
  assert.strictEqual(TC.comisionAvance(Object.assign({}, t, { avancePct: 1.5 }), 33333), 500, "se redondea al centavo");
  assert.strictEqual(TC.comisionAvance(TC.normalizar([visa])[0], 30000), 0, "sin % no hay comisión");
  const g = TC.gastoComision(t, 300, "2026-11-28", "otros");
  assert.deepStrictEqual(g, { date: "2026-11-28", type: "gasto", category: "otros", payment: "credito", desc: "Comisión del avance (1 %)", amount: 3, excluded: false, factura: false, tarjetaId: "tc_visa", comisionAvance: true });
  // Por QR: sacas Bs 300 a Débito; la comisión, gasto de la tarjeta.
  const movs = [mov("a", { date: "2026-11-28", type: "transferencia", from: "tarjeta", to: "debito", amount: 300, tarjetaId: "tc_visa", avance: true, createdAt: 1 }), mov("c", Object.assign({ createdAt: 2 }, g))];
  const sal = FD.saldos(movs);
  assert.deepStrictEqual([sal.debito, sal.deuda], [30000, 30300], "Débito +300; la tarjeta debe 303");
  assert.deepStrictEqual(TC.deudas(movs, [t, master]), { tc_visa: 30300, tc_master: 0 });
  assert.strictEqual(TC.efectoDeuda(movs[0]), 30000);
  assert.deepStrictEqual([TC.esAvance(movs[0]), TC.esAvance(movs[1]), TC.esAvance(gasto("x", "2026-11-28", 10))], [true, true, false]);
  // A Efectivo, igual.
  assert.strictEqual(FD.saldos([mov("e", { date: "2026-11-28", type: "transferencia", from: "tarjeta", to: "efectivo", amount: 100, tarjetaId: "tc_visa" })]).efectivo, 10000);
  // Entra en lo que pagas y en el detalle.
  const e = TC.estado(movs, [t], "2026-11-28", 29).lista[0];
  assert.strictEqual(e.pagar.cent, 30300);
  assert.deepStrictEqual(TC.cuenta(t, movs, [t], "2026-11-28", 29).gastos.map(m => m.id), ["a", "c"]);
});


test("tu año (D-175): los meses que pagaste tus tarjetas completas", () => {
  // Cada mes: gastos el 5 (200) y el 20 (150); el 10 pagas lo del ciclo (vence el 15). En mayo, solo 150.
  const movs = [];
  for (let m = 1; m <= 11; m++) {
    const mm = String(m).padStart(2, "0");
    movs.push(gasto(`a${m}`, `2026-${mm}-05`, 200, { createdAt: m * 10 }), gasto(`b${m}`, `2026-${mm}-20`, 150, { createdAt: m * 10 + 2 }));
    movs.push(pagoA(`p${m}`, `2026-${mm}-10`, m === 1 ? 200 : m === 5 ? 150 : m === 6 ? 550 : 350, { createdAt: m * 10 + 1 }));
  }
  const r = TC.delAnio(movs, [visa], 2026, "2026-12-15", 29);
  assert.deepStrictEqual([r.total, r.completos, r.racha], [11, 10, 6], "de enero a noviembre (diciembre vence hoy: no cuenta); mayo no; la mejor racha, de junio a noviembre");
  assert.deepStrictEqual(r.meses.filter(x => !x.completo).map(x => x.mes), ["2026-05"]);
  assert.deepStrictEqual(r.porTarjeta, [{ id: "tc_visa", nombre: "Visa BNB", total: 11, completos: 10 }]);
  assert.strictEqual(r.pagadoCent, (200 + 350 * 8 + 150 + 550) * 100, "lo que les pagaste en el año");
  // Los seguros que nunca se anotaron no cuentan (antes de D-165 no existían).
  assert.deepStrictEqual([TC.delAnio(movs, [conCargos], 2026, "2026-12-15", 29).completos], [10]);
  // Con otra tarjeta (paga el 29): un mes está completo solo si pagaste las dos.
  const dos = movs.concat([mov("m1", { date: "2026-03-01", type: "gasto", payment: "credito", amount: 100, tarjetaId: "tc_master", createdAt: 1 }),
    mov("m2", { date: "2026-04-02", type: "transferencia", from: "debito", to: "tarjeta", amount: 100, tarjetaId: "tc_master", createdAt: 2 })]);
  const r2 = TC.delAnio(dos, [visa, master], 2026, "2026-12-15", 29);
  assert.deepStrictEqual([r2.total, r2.completos, r2.meses.filter(x => !x.completo).map(x => x.mes)], [11, 9, ["2026-03", "2026-05"]], "marzo: la Master se pagó tarde");
  assert.deepStrictEqual(r2.porTarjeta.map(x => [x.nombre, x.total, x.completos]), [["Visa BNB", 11, 10], ["Master Ganadero", 2, 1]]);
  // Un año que terminó: también diciembre.
  assert.strictEqual(TC.delAnio(movs.concat([pagoA("p12", "2026-12-10", 350, { createdAt: 200 })]), [visa], 2026, "2027-01-10", 29).total, 12);
  // Sin nada que pagar, sin tarjetas o sin fecha: null.
  assert.strictEqual(TC.delAnio([], [visa], 2026, "2026-12-15", 29), null);
  assert.strictEqual(TC.delAnio(movs, [], 2026, "2026-12-15", 29), null);
  assert.strictEqual(TC.delAnio(movs, [visa], 2026, "", 29), null);
});

// ---- La fecha en que se debita cada cargo (D-186) ----
const ms = (a, m, d, h) => new Date(a, m - 1, d, h || 10).getTime();
// Paga el 15; el seguro se debita el 5 y el mantenimiento el 28.
const conFecha = Object.assign({}, visa, { cargos: [
  { id: "seg", nombre: "Seguro de desgravamen", montoCent: 3450, dia: 5, desde: "2026-11-01" },
  { id: "man", nombre: "Mantenimiento", montoCent: 3000, dia: 28, desde: "2026-11-01" }] });
const auto = (t, movs, hoy) => TC.cargosPorAnotar(t, movs, [t], hoy, 29);
const anotar = (t, movs, hoy) => movs.concat(auto(t, movs, hoy).map((x, i) => { const g = TC.gastoDelDia(t, x, "otros"); return mov(g.id, Object.assign({ createdAt: 1000 + movs.length + i }, g.datos)); }));

test("fechas: el día se guarda con cada cargo, opcional", () => {
  let r = TC.validar({ nombre: "Visa", limite: "5000", cargos: [{ nombre: "Seguro", monto: "34,50", dia: "5" }, { nombre: "Mantenimiento", monto: "30", dia: "" }] }, []);
  assert.ok(r.ok);
  assert.deepStrictEqual(r.datos.cargos, [{ id: null, nombre: "Seguro", montoCent: 3450, dia: 5 }, { id: null, nombre: "Mantenimiento", montoCent: 3000 }], "sin fecha: como antes");
  for (const dia of ["0", "32", "2,5", "x"]) assert.deepStrictEqual(TC.validar({ nombre: "Visa", limite: "5000", cargos: [{ nombre: "Seguro", monto: "34,50", dia }] }, []).errores.map(e => e.campo), ["cargoDia0"], `día ${dia}`);
  // Nueva: con fecha, se anota solo desde hoy.
  const n = TC.nueva(Object.assign({ limiteCent: 500000 }, r.datos), [], ms(2026, 12, 24));
  assert.deepStrictEqual(n.cargos.map(c => [c.nombre, c.dia, c.desde]), [["Seguro", 5, "2026-12-24"], ["Mantenimiento", undefined, undefined]]);
  // Editar otra cosa no cambia desde cuándo; cambiar el día, sí; quitarlo lo borra. Lo demás del cargo se conserva.
  const con = Object.assign({}, n, { cargos: n.cargos.map(c => Object.assign({}, c, { omitidos: ["2027-01-15"], otro: 1 })) });
  const ed = (cs, dia) => TC.editar(con, Object.assign({}, r.datos, { cargos: con.cargos.map((c, i) => Object.assign({ id: c.id, nombre: c.nombre, montoCent: cs[i] }, i === 0 ? (dia ? { dia } : {}) : {})) }), ms(2027, 2, 3)).cargos[0];
  assert.deepStrictEqual((({ dia, desde, omitidos, otro, montoCent }) => [dia, desde, omitidos, otro, montoCent])(ed([4000, 3000], 5)), [5, "2026-12-24", ["2027-01-15"], 1, 4000], "cambió el monto: sigue igual");
  assert.deepStrictEqual((({ dia, desde }) => [dia, desde])(ed([3450, 3000], 8)), [8, "2027-02-03"], "otro día: cuenta desde hoy");
  assert.deepStrictEqual((c => ["dia" in c, "desde" in c, c.omitidos])(ed([3450, 3000], null)), [false, false, ["2027-01-15"]], "sin fecha");
  // Lo guardado se lee limpio.
  assert.deepStrictEqual(TC.normalizarCargos([{ id: "a", nombre: "A", montoCent: 5, dia: "7", desde: "2026-12-01", omitidos: ["2026-12-15", "mal", null] }, { id: "b", nombre: "B", montoCent: 5, dia: 40, desde: "x" }, { id: "c", nombre: "C", montoCent: 5, dia: 3, desde: 8 }]),
    [{ id: "a", nombre: "A", montoCent: 5, dia: 7, desde: "2026-12-01", omitidos: ["2026-12-15"] }, { id: "b", nombre: "B", montoCent: 5 }, { id: "c", nombre: "C", montoCent: 5, dia: 3, desde: "", omitidos: [] }]);
});

test("fechas: una por cada pago, siempre dentro de su mes", () => {
  const f = (t, dia, ciclo) => TC.fechaDeCargo(t, { dia }, ciclo, 29);
  // Sin corte (paga el 15): del 16 al 15.
  assert.deepStrictEqual([f(visa, 5, "2026-12-15"), f(visa, 28, "2026-12-15"), f(visa, 15, "2026-12-15"), f(visa, 16, "2027-01-15")], ["2026-12-05", "2026-11-28", "2026-12-15", "2026-12-16"]);
  // Con corte el 20 y pago el 5: lo que entra en ese extracto (21 oct a 20 nov).
  const t = Object.assign({}, visa, { diaPago: 5, diaCorte: 20 });
  assert.deepStrictEqual([f(t, 25, "2026-12-05"), f(t, 20, "2026-12-05"), f(t, 3, "2026-12-05"), f(t, 25, "2027-01-05")], ["2026-10-25", "2026-11-20", "2026-11-03", "2026-11-25"]);
  assert.deepStrictEqual([TC.cicloDe(t, "2026-11-20", 29), TC.cicloDe(t, "2026-11-21", 29), TC.cicloDe(t, "2026-12-05", 29), TC.cicloDe(visa, "2026-12-15", 29), TC.cicloDe(visa, "2026-12-16", 29), TC.cicloDe(master, "2026-12-16", 29)],
    ["2026-12-05", "2027-01-05", "2027-01-05", "2026-12-15", "2027-01-15", "2026-12-29"], "a qué pago le toca cada fecha (sin día propio, el de Ajustes)");
  // Cualquier día, corte y pago: una sola fecha por ciclo, en orden, y vuelve a su ciclo.
  for (const diaPago of [1, 5, 15, 28, 29, 30, 31]) for (const diaCorte of [null, 1, 14, 20, 28, 30, 31]) for (const dia of [1, 2, 15, 27, 28, 29, 30, 31]) {
    if (diaCorte >= 28 && diaPago > diaCorte) continue;   // corte y pago pegados a fin de mes: en febrero serían el mismo día (ningún banco)
    const x = Object.assign({}, visa, { diaPago, diaCorte });
    let ciclo = TC.cicloDe(x, "2026-10-10", 29), antes = "";
    for (let i = 0; i < 27; i++) {
      const fecha = f(x, dia, ciclo), donde = `pago ${diaPago}, corte ${diaCorte}, día ${dia}: ${fecha} en ${ciclo}`;
      assert.ok(fecha > antes, `en orden · ${donde}`);
      assert.strictEqual(TC.cicloDe(x, fecha, 29), ciclo, donde);
      const real = Number(fecha.slice(8)), fin = new Date(Date.UTC(+fecha.slice(0, 4), +fecha.slice(5, 7), 0)).getUTCDate();
      assert.ok(real === dia || real === fin || real === 1, `el día que elegiste (o el fin de mes) · ${donde}`);
      antes = fecha;
      ciclo = TC.proximoPago(diaPago, new Date(Date.parse(ciclo) + 86400000).toISOString().slice(0, 10)).fecha;
    }
  }
});

test("fechas: se anota solo ese día, una vez por mes", () => {
  const t = TC.normalizar([conFecha])[0];
  assert.deepStrictEqual(auto(t, [], "2026-11-04"), [], "todavía no llega");
  const x = auto(t, [], "2026-11-05");
  assert.deepStrictEqual(x.map(e => [e.cargo.id, e.ciclo, e.fecha]), [["seg", "2026-11-15", "2026-11-05"]], "el mismo día");
  assert.deepStrictEqual(TC.gastoDelDia(t, x[0], "banco"), { id: "cargo_tc_visa_seg_2026-11-05", datos: { date: "2026-11-05", type: "gasto", category: "banco", payment: "credito", desc: "Seguro de desgravamen", amount: 34.5,
    excluded: false, factura: false, tarjetaId: "tc_visa", cargoCiclo: "2026-11-15", cargoId: "seg", auto: true } });
  let movs = anotar(t, [], "2026-11-05");
  assert.deepStrictEqual([movs.length, auto(t, movs, "2026-11-05").length, auto(t, movs, "2026-11-27").length], [1, 0, 0], "ya está: no se repite");
  // Sin abrir la app hasta enero: los que faltan, cada uno con su fecha.
  assert.deepStrictEqual(auto(t, movs, "2027-01-06").map(e => [e.cargo.id, e.fecha]), [["man", "2026-11-28"], ["seg", "2026-12-05"], ["man", "2026-12-28"], ["seg", "2027-01-05"]]);
  // Desde que le pusiste la fecha: lo de antes no se anota solo (sigue por pagar).
  const tarde = TC.normalizar([Object.assign({}, conFecha, { cargos: conFecha.cargos.map(c => Object.assign({}, c, { desde: "2026-11-10" })) })])[0];
  assert.deepStrictEqual([auto(tarde, [], "2026-11-10"), auto(tarde, [], "2026-12-05").map(e => e.fecha)], [[], ["2026-11-28", "2026-12-05"]]);
  assert.deepStrictEqual(TC.cargosPendientes(tarde, [], [tarde], "2026-11-15", 29).map(c => [c.id, c.fecha]), [["seg", "2026-11-05"], ["man", "2026-10-28"]]);
  // Con años de uso sigue anotando (y nunca más de un año para atrás).
  assert.deepStrictEqual(auto(t, [], "2030-11-06").length, 24);
  assert.deepStrictEqual(auto(t, anotar(t, [], "2030-11-06"), "2030-12-05").map(e => e.fecha), ["2030-11-28", "2030-12-05"]);
  // Sin fecha, nada se anota solo.
  assert.deepStrictEqual(auto(TC.normalizar([conCargos])[0], [], "2030-11-06"), []);
});

test("fechas: borrarlo salta ese mes", () => {
  const crudas = [Object.assign({ extra: 1 }, conFecha), master];
  const saltada = TC.saltarCargo(crudas, "tc_visa", "seg", "2026-11-15");
  assert.deepStrictEqual([saltada[0].cargos[0].omitidos, saltada[0].cargos[1].omitidos, saltada[0].extra, saltada[1]], [["2026-11-15"], undefined, 1, master]);
  const t = TC.normalizar(saltada)[0];
  assert.deepStrictEqual(auto(t, [], "2026-12-05").map(e => [e.cargo.id, e.fecha]), [["man", "2026-11-28"], ["seg", "2026-12-05"]], "noviembre no; diciembre sí");
  assert.deepStrictEqual(TC.cargosPendientes(t, [], [t], "2026-11-15", 29).map(c => c.id), ["man"], "tampoco se suma al pago de ese mes");
  assert.deepStrictEqual(TC.saltarCargo(saltada, "tc_visa", "seg", "2026-11-15", true)[0].cargos[0].omitidos, [], "deshacer");
  assert.deepStrictEqual(TC.saltarCargo(TC.saltarCargo(crudas, "tc_visa", "seg", "2026-11-15"), "tc_visa", "seg", "2026-11-15")[0].cargos[0].omitidos, ["2026-11-15"], "una sola vez");
});

test("fechas: si cambias el día (del cobro, de pago o de corte), sigue siendo uno por pago", () => {
  const con = (mas, dia, desde, movs, hoy) => { const t = TC.normalizar([Object.assign({}, conFecha, { cargos: [Object.assign({}, conFecha.cargos[0], { dia, desde })] }, mas)])[0]; return auto(t, movs, hoy).map(e => `${e.fecha} → ${e.ciclo}`); };
  const ya = anotar(TC.normalizar([Object.assign({}, conFecha, { cargos: [conFecha.cargos[0]] })])[0], [], "2026-11-05");   // el 5, para el pago del 15
  assert.deepStrictEqual(ya.map(m => [m.date, m.cargoCiclo]), [["2026-11-05", "2026-11-15"]]);
  // El día del cobro: dentro del mismo pago no se repite; en el siguiente, sí.
  assert.deepStrictEqual(con({}, 12, "2026-11-08", ya, "2026-12-12"), ["2026-12-12 → 2026-12-15"], "del 5 al 12: ese pago ya lo tiene");
  assert.deepStrictEqual(con({}, 20, "2026-11-08", ya, "2026-12-20"), ["2026-11-20 → 2026-12-15", "2026-12-20 → 2027-01-15"], "del 5 al 20: el del 20 ya es del pago siguiente");
  // El día de pago: a esa fecha le toca otro pago, pero es el mismo cobro.
  assert.deepStrictEqual(con({ diaPago: 3 }, 5, "2026-11-01", ya, "2026-12-05"), ["2026-12-05 → 2027-01-03"]);
  assert.deepStrictEqual(con({ diaPago: 29 }, 5, "2026-11-01", ya, "2026-12-05"), ["2026-12-05 → 2026-12-29"]);
  // El corte (del 20 al 25): el del 22 nov pasa a otro extracto y el de diciembre se anota igual.
  const corte = d => ({ diaPago: 5, diaCorte: d });
  const t20 = TC.normalizar([Object.assign({}, conFecha, corte(20), { cargos: [Object.assign({}, conFecha.cargos[0], { dia: 22 })] })])[0], y22 = anotar(t20, [], "2026-11-22");
  assert.deepStrictEqual(y22.map(m => [m.date, m.cargoCiclo]), [["2026-11-22", "2027-01-05"]]);
  assert.deepStrictEqual(con(corte(25), 22, "2026-11-01", y22, "2026-12-22"), ["2026-12-22 → 2027-01-05"]);
  // Le corriges la fecha a mano y cae en el pago siguiente: cuenta para el suyo.
  const movida = ya.map(m => Object.assign({}, m, { date: "2026-11-16" }));
  assert.deepStrictEqual(con({}, 5, "2026-11-01", movida, "2026-12-05"), ["2026-12-05 → 2026-12-15"]);
  // Anotado al pagar (sin auto) y después cambia el día de pago: tampoco se repite.
  assert.deepStrictEqual(con({ diaPago: 3 }, 5, "2026-11-01", [gasto("c", "2026-11-14", 34.5, { cargoCiclo: "2026-11-15", cargoId: "seg", desc: "Seguro de desgravamen" })], "2026-12-04"), []);
});

test("fechas: con cualquier día, corte y pago, un año da doce cobros", () => {
  for (const diaPago of [1, 15, 29, 31]) for (const diaCorte of [null, 10, 20, 31]) for (const dia of [1, 14, 28, 31]) {
    const t = TC.normalizar([Object.assign({}, visa, { diaPago, diaCorte, cargos: [{ id: "s", nombre: "Seguro", montoCent: 1000, dia, desde: "2026-02-01" }] })])[0];
    let movs = [];
    for (let k = 0, f = Date.UTC(2026, 1, 1); k < 365; k++, f += 86400000) movs = anotar(t, movs, new Date(f).toISOString().slice(0, 10));   // abre la app todos los días
    const donde = `pago ${diaPago}, corte ${diaCorte}, día ${dia}: ${movs.map(m => m.date).join(" ")}`;
    assert.ok(movs.length >= 12 && movs.length <= 13 && new Set(movs.map(m => m.cargoCiclo)).size === movs.length, donde);
    assert.strictEqual(auto(t, [], "2027-01-31").length, movs.length, `lo mismo si la abre recién al año · ${donde}`);
  }
});

test("fechas: si ya lo anotaste a mano, no se repite", () => {
  const t = TC.normalizar([conFecha])[0];
  const mano = (d, amount, desc, extra) => [gasto("m", d, amount, Object.assign({ desc }, extra))];
  assert.deepStrictEqual(auto(t, mano("2026-11-04", 34.5, "seguro visa"), "2026-11-05"), [], "mismo monto, un día antes y «seguro»");
  assert.strictEqual(auto(t, mano("2026-11-04", 34.5, "Almuerzo"), "2026-11-05").length, 1, "otra cosa que costó lo mismo");
  assert.strictEqual(auto(t, mano("2026-11-04", 35, "Seguro"), "2026-11-05").length, 1, "otro monto");
  assert.strictEqual(auto(t, mano("2026-10-30", 34.5, "Seguro"), "2026-11-05").length, 1, "otra fecha");
  assert.strictEqual(auto(t, mano("2026-11-04", 34.5, "Seguro", { payment: "efectivo" }), "2026-11-05").length, 1, "no fue con la tarjeta");
  assert.strictEqual(TC.cargosPorAnotar(t, mano("2026-11-04", 34.5, "Seguro", { tarjetaId: "tc_master" }), [t, master], "2026-11-05", 29).length, 1, "fue con otra tarjeta");
  assert.deepStrictEqual([TC.parecido(mano("2026-11-05", 45, "NETFLIX.COM")[0], "Netflix", 4500, "2026-11-05"), TC.parecido(mano("2026-11-05", 45, "Pago mensual")[0], "Pago mensual Netflix", 4500, "2026-11-05"), TC.parecido(null, "x", 1, "2026-11-05")], [true, false, false], "«pago» o «mensual» no alcanzan");
});

test("fechas: lo que pagas no cambia (anotado solo, por anotar o al pagar)", () => {
  const t = TC.normalizar([conFecha])[0], sin = TC.normalizar([conCargos])[0];
  const movs = [gasto("g1", "2026-10-20", 1170, { createdAt: 1 })];
  const de = (x, l, hoy) => TC.estado(l, [x], hoy, 29).lista[0];
  for (const hoy of ["2026-11-01", "2026-11-05", "2026-11-14"]) assert.strictEqual(de(t, anotar(t, movs, hoy), hoy).pagar.cent, de(sin, movs, hoy).pagar.cent, hoy);
  assert.deepStrictEqual((p => [p.cargosYaCent, p.cargosCent, p.deudaCent])(de(t, anotar(t, movs, "2026-11-05"), "2026-11-05").pagar), [3450, 3000, 120450], "el ya anotado y el que falta, por separado");
  // Paga todo el 3 nov, antes de que se debite: se anota con el pago y el 5 ya no se repite.
  const pend = TC.cargosDelPago(t, movs, [t], "2026-11-03", 29);
  const g = TC.gastosDeCargos(t, pend, "2026-11-03", "banco");
  assert.deepStrictEqual(g.map(x => [x.cargoId, x.date, x.cargoCiclo]), [["seg", "2026-11-03", "2026-11-15"], ["man", "2026-10-28", "2026-11-15"]], "el que ya se debitó, con su fecha");
  const pagado = movs.concat(g.map((x, i) => mov(`c${i}`, Object.assign({ createdAt: 5 }, x))), [pagoA("p", "2026-11-03", pend.cent / 100 + 1170, { createdAt: 6 })]);
  assert.deepStrictEqual([auto(t, pagado, "2026-11-15"), de(t, pagado, "2026-11-05").pagar.alDia], [[], "2026-11-03"]);
  // Los próximos débitos, el más cercano primero.
  assert.deepStrictEqual(TC.proximosDebitos(t, [], [t], "2026-11-05", 29).map(x => [x.cargo.id, x.fecha]), [["seg", "2026-11-05"], ["man", "2026-11-28"]]);
  assert.deepStrictEqual(de(t, anotar(t, [], "2026-11-05"), "2026-11-05").debitos.map(x => [x.cargo.id, x.fecha]), [["man", "2026-11-28"], ["seg", "2026-12-05"]], "el de hoy ya está anotado");
  assert.deepStrictEqual(de(sin, [], "2026-11-05").debitos, []);
});

// ---- Mínimo para vigentar (D-187) ----
test("mínimo: se guarda el % del banco y lo que dice el extracto", () => {
  const v = o => TC.validar(Object.assign({ nombre: "Visa", limite: "5000" }, o), []);
  assert.deepStrictEqual([v({}), v({ minimoPct: "10" }), v({ minimoPct: " 7,5 % " }), v({ minimoPct: "0" })].map(r => r.datos.minimoPct), [null, 10, 7.5, 0], "0 vale: solo los seguros");
  assert.deepStrictEqual([v({ minimoPct: "101" }), v({ minimoPct: "diez" }), v({ minimoPct: "-1" }), v({ minimo: "0" }), v({ minimo: "x" })].map(r => r.errores.map(e => e.campo).join()), ["minimoPct", "minimoPct", "minimoPct", "minimo", "minimo"]);
  assert.strictEqual(v({ minimo: "1.164,50" }).datos.minimoCent, 116450);
  // Nueva y editar: lo del extracto, con su día de pago; lo de otros pagos queda.
  const d = { nombre: "Visa", limiteCent: 500000, diaPago: 15, cargos: [], minimoPct: 10, minimoCent: 16400 };
  const n = TC.nueva(d, [], 1, "2026-12-15");
  assert.deepStrictEqual([n.minimoPct, n.minimos], [10, { "2026-12-15": 16400 }]);
  const sin = TC.nueva({ nombre: "Otra", limiteCent: 100, diaPago: 5, cargos: [], minimoPct: null, minimoCent: null }, [], 1, "2026-12-05");
  assert.ok(!("minimoPct" in sin) && !("minimos" in sin), "sin nada: la tarjeta queda como antes");
  const e = TC.editar(n, Object.assign({}, d, { minimoPct: 0, minimoCent: 20000 }), 2, "2027-01-15");
  assert.deepStrictEqual([e.minimoPct, e.minimos, n.minimos], [0, { "2026-12-15": 16400, "2027-01-15": 20000 }, { "2026-12-15": 16400 }]);
  assert.deepStrictEqual([TC.editar(e, Object.assign({}, d, { minimoPct: null, minimoCent: null }), 3, "2027-01-15")].map(x => [x.minimoPct, x.minimos])[0], [null, { "2026-12-15": 16400 }], "borrarlo");
  assert.deepStrictEqual(TC.normalizar([{ id: "a", nombre: "A", minimoPct: "10.126", minimos: { "2026-12-15": 100, mal: 5, "2027-01-15": -2, "2027-02-15": 1.5 } }]).map(t => [t.minimoPct, t.minimos])[0], [10.13, { "2026-12-15": 100 }]);
  assert.deepStrictEqual([-1, 101, "x", "", null, 0].map(minimoPct => TC.normalizar([{ id: "a", nombre: "A", minimoPct }])[0].minimoPct), [null, null, null, null, null, 0]);
});

test("mínimo: el % de lo que debes + seguros y mantenimiento", () => {
  const movs = [gasto("g1", "2026-10-20", 1170, { createdAt: 1 })];
  const min = (mas, l, hoy) => TC.estado(l || movs, TC.normalizar([Object.assign({}, conCargos, mas)]), hoy || "2026-11-10", 29).lista[0].minimo;
  // Sin el %, no se inventa: se dice que falta (al menos, los seguros).
  assert.deepStrictEqual(min(), { cent: 6450, faltaCent: 6450, pagadoCent: 0, baseCent: 117000, cargosCent: 6450, pct: null, como: "falta", cubierto: false, ciclo: "2026-11-15", arrastre: false });
  // 10 % de 1.170 + 64,50.
  let m = min({ minimoPct: 10 });
  assert.deepStrictEqual([m.cent, m.faltaCent, m.como, m.pct], [11700 + 6450, 11700 + 6450, "pct", 10]);
  assert.strictEqual(min({ minimoPct: 0 }).cent, 6450, "0 %: solo los seguros");
  assert.strictEqual(min({ minimoPct: 10 }, [gasto("g", "2026-10-20", 100.01)]).cent, 1001 + 6450, "se redondea para arriba: nunca de menos");
  // Lo del extracto de este pago manda (y solo en ese pago).
  m = min({ minimoPct: 10, minimos: { "2026-11-15": 20000 } });
  assert.deepStrictEqual([m.cent, m.como], [20000, "extracto"]);
  assert.strictEqual(min({ minimoPct: 10, minimos: { "2026-10-15": 20000 } }).como, "pct");
  assert.strictEqual(min({ minimos: { "2026-11-15": 999999 } }).faltaCent, 123450, "nunca más que todo lo que debes");
  // Si no debes nada más, son solo los seguros (sin saber el %).
  assert.deepStrictEqual([min({}, []).cent, min({}, []).como, min({ cargos: [] }, []).cent], [6450, "cargos", 0]);
  // Pagas una parte: el mínimo no baja, baja lo que te falta; y al cubrirlo, está vigente.
  const parte = movs.concat([pagoA("p", "2026-11-09", 100, { createdAt: 5 })]);
  m = min({ minimoPct: 10 }, parte);
  assert.deepStrictEqual([m.cent, m.pagadoCent, m.faltaCent, m.cubierto], [18150, 10000, 8150, false]);
  m = min({ minimoPct: 10 }, movs.concat([pagoA("p", "2026-11-09", 181.5, { createdAt: 5 })]));
  assert.deepStrictEqual([m.faltaCent, m.cubierto], [0, true]);
  // Pagaste todo: cubierto, aunque no sepamos el %.
  const t = TC.normalizar([conCargos])[0], g = TC.gastosDeCargos(t, TC.cargosDelPago(t, movs, [t], "2026-11-09", 29), "2026-11-09", "otros");
  const todo = movs.concat(g.map((x, i) => mov(`c${i}`, Object.assign({ createdAt: 4 }, x))), [pagoA("p", "2026-11-09", 1234.5, { createdAt: 5 })]);
  assert.deepStrictEqual([min({}, todo).cubierto, min({}, todo).faltaCent, min({ minimoPct: 10 }, todo).cent], [true, 0, 18150]);
  // Anotado solo (con fecha) o por anotar: el mínimo es el mismo.
  const f = TC.normalizar([Object.assign({}, conFecha, { minimoPct: 10 })])[0];
  assert.strictEqual(TC.estado(anotar(f, movs, "2026-11-10"), [f], "2026-11-10", 29).lista[0].minimo.cent, 18150);
});

test("mínimo: con corte, el del extracto", () => {
  const t = TC.normalizar([Object.assign({}, conCorte, { minimoPct: 10 })])[0];
  const min = (l, hoy) => TC.estado(l, [t], hoy, 29).lista[0].minimo;
  // Extracto de Bs 1.000 (el de octubre ya se pagó) + seguro de 40; la cena no cuenta.
  assert.deepStrictEqual((m => [m.cent, m.baseCent, m.faltaCent, m.arrastre, m.ciclo])(min(MESES, "2026-11-28")), [10000 + 4000, 100000, 14000, false, "2026-12-05"]);
  // Paga 140 el 1 dic: vigente. Lo pagado antes del corte bajó el extracto, no el mínimo.
  assert.strictEqual(min(MESES.concat([pagoA("p1", "2026-12-01", 140, { createdAt: 9 })]), "2026-12-01").cubierto, true);
  const antes = min(MESES.concat([pagoA("p1", "2026-11-19", 500, { createdAt: 4.5 })]), "2026-11-28");
  assert.deepStrictEqual([antes.baseCent, antes.cent, antes.faltaCent], [50000, 5000 + 4000, 9000]);
});

test("mínimo: avisa si quedó saldo del pago anterior (el banco suma intereses)", () => {
  const de = (t, l, hoy) => TC.estado(l, TC.normalizar([t]), hoy, 29).lista[0].minimo.arrastre;
  // Sin corte (paga el 15): pagó solo una parte en noviembre.
  const nov = [gasto("a", "2026-11-01", 500, { createdAt: 1 }), pagoA("p", "2026-11-14", 100, { createdAt: 2 })];
  assert.strictEqual(de(visa, nov, "2026-11-20"), true);
  assert.strictEqual(de(visa, nov.concat([pagoA("q", "2026-11-22", 400, { createdAt: 3 })]), "2026-11-23"), false, "ya lo pagó");
  // Pagó todo y después gastó, antes del día de pago: eso no es saldo de antes.
  const todo = [gasto("a", "2026-11-01", 500, { createdAt: 1 }), pagoA("p", "2026-11-13", 500, { createdAt: 2 }), gasto("b", "2026-11-14", 50, { createdAt: 3 })];
  assert.strictEqual(de(visa, todo, "2026-11-20"), false);
  // Con corte.
  assert.strictEqual(de(conCorte, MESES, "2026-11-28"), false);
  assert.strictEqual(de(conCorte, MESES.filter(m => m.id !== "p0"), "2026-11-28"), true);
});

test("mínimo: el % sale de lo que dice tu extracto", () => {
  assert.strictEqual(TC.pctDelMinimo(18150, 117000, 6450), 10, "181,50 − 64,50 = 10 % de 1.170");
  assert.strictEqual(TC.pctDelMinimo(6450, 117000, 6450), 0, "solo los seguros");
  assert.strictEqual(TC.pctDelMinimo(15225, 117000, 6450), 7.5);
  assert.strictEqual(TC.pctDelMinimo(18200, 117000, 6450), 10, "el banco redondea a bolivianos");
  assert.strictEqual(TC.pctDelMinimo(18900, 117000, 6450), null, "a Bs 7,50 del 10 %: no se inventa");
  assert.strictEqual(TC.pctDelMinimo(16395, 117000, 6450), null, "8,5 %: ningún banco lo usa; mejor nada");
  assert.deepStrictEqual([TC.pctDelMinimo(5000, 117000, 6450), TC.pctDelMinimo(100000, 117000, 0), TC.pctDelMinimo(400, 4000, 0), TC.pctDelMinimo(null, 117000, 0)], [null, null, null, null]);
});
