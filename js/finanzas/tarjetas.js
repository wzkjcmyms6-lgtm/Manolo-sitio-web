// ---------- Finanzas: tarjetas de crédito (lógica pura, sin pantalla ni Firebase) ----------
// El dueño puede tener varias tarjetas, cada una con su límite (pedido del
// 2026-10-29). Se guardan en meta/finanzas_tarjetas { list: [...] }.
//
// La cartera "tarjeta" de siempre sigue siendo UNA sola (la suma de todas):
// Disponible, colchón, transferencias y filtros no cambian. Aquí solo se
// reparte esa deuda por tarjeta con el campo nuevo "tarjetaId" de cada
// movimiento. Lo viejo (sin tarjetaId, o con una tarjeta que ya no existe)
// cuenta para la primera de la lista, la "principal". Así la suma de las
// deudas por tarjeta es siempre igual a la deuda total.
// Seguros y mantenimiento (D-165, pedido del dueño 2026-11-25): el dueño paga
// siempre todo, para no pagar intereses. Lo que el banco
// cobra cada mes, siempre igual (seguros, mantenimiento), se anota en la
// tarjeta: cargos [{ id, nombre, montoCent }]. Lo que hay que pagar antes del
// día de pago = lo que debes + los cargos de este ciclo que todavía no se
// anotaron. Al pagar, esos cargos se anotan como gastos de la tarjeta
// (cargoCiclo = el día de pago del ciclo, cargoId = cuál): así la deuda y el
// presupuesto quedan bien. Si en este ciclo ya pagaste todo, la tarjeta está
// "al día" y lo que gastes después va al pago siguiente.
// Día de corte y de qué sale lo que pagas (D-166, pedido del dueño
// 2026-11-25): con el día de corte, lo que pagas es lo del extracto (hasta el
// corte) y lo que gastes después va al pago siguiente; cuenta() da el detalle
// (los gastos, los seguros, el saldo de antes y lo ya pagado).
// Avance de efectivo (D-167, pedido del dueño 2026-11-25): sacas plata con la
// tarjeta (por ejemplo, por QR) a Débito o Efectivo; es una transferencia
// desde la tarjeta y el banco cobra un % de comisión (avancePct), que se anota
// como gasto de la tarjeta. En la tarjeta debes lo que sacaste + la comisión.
// La fecha en que se debita (D-186, pedido del dueño 2026-12-24): a cada cargo
// se le puede poner el día del mes (dia). Ese día se anota solo como gasto de la
// tarjeta (auto: true), una sola vez por pago (cargoCiclo), desde que le
// pusiste la fecha (desde). Si borras ese gasto, ese mes se salta (omitidos:
// los días de pago). Sin día, como siempre: se anota al pagar.
// Mínimo para vigentar (D-187, mismo pedido): lo menos que se paga para que la
// tarjeta siga vigente. Es el % que pide el banco de lo que debes (minimoPct;
// 0 = nada) + los seguros y el mantenimiento, o lo que dice el extracto de ese
// pago (minimos: { día de pago: centavos }). Sin el %, no se inventa: se dice
// que falta. El fijo de antes (D-121, pagoMinimoCent) queda guardado, sin uso.
// Pruebas: tests/finanzas-tarjetas.test.js.
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.FinanzasTarjetas = factory();
})(typeof self !== "undefined" ? self : this, function () {
"use strict";

const COLORES = ["#e05656", "#4d9de0", "#9b6bde", "#ffb84d", "#5cc98a", "#ff6b9a"];
const MAX = 10;
const MAX_CARGOS = 6;
const MAX_AVANCE = 50;                // % de comisión del avance de efectivo (más es un error)
const DIAS_CERCA = 15;                // entre un débito y otro hay un mes: a menos de la mitad, es ese mismo
const LIMITE_MAX_CENT = 1000000000;   // Bs 10 millones

const esFecha = f => typeof f === "string" && /^\d{4}-\d{2}-\d{2}$/.test(f);
const masDias = (f, n) => new Date(Date.parse(`${f}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10);
const diasEntre = (a, b) => Math.abs(Math.round((Date.parse(`${a}T00:00:00Z`) - Date.parse(`${b}T00:00:00Z`)) / 86400000));
// El día "dia" de ese mes (0 = enero; vale -1); si el mes es más corto, el último.
const enMes = (anio, mes, dia) => new Date(Date.UTC(anio, mes, Math.min(dia, new Date(Date.UTC(anio, mes + 1, 0)).getUTCDate()))).toISOString().slice(0, 10);
const diaMes = v => { const n = Number(v); return Number.isInteger(n) && n >= 1 && n <= 31 ? n : null; };
const centDe = (n, dec) => (Number.isInteger(n) ? n : (typeof dec === "number" && isFinite(dec) ? Math.round(dec * 100) : null));

// Lo guardado → tarjetas limpias (se ignora lo que no tenga id o nombre).
function normalizar(list) {
  const vistos = new Set();
  return (Array.isArray(list) ? list : []).filter(t => t && typeof t.id === "string" && t.id && typeof t.nombre === "string" && t.nombre.trim() && !vistos.has(t.id) && vistos.add(t.id))
    .map((t, i) => {
      const lim = centDe(t.limiteCent, t.limite);
      const dia = Number(t.diaPago);
      const corte = Number(t.diaCorte);
      const min = centDe(t.pagoMinimoCent, t.pagoMinimo);
      const avance = Number(t.avancePct);
      const mPct = t.minimoPct == null || t.minimoPct === "" ? NaN : Number(t.minimoPct);
      const minimos = {};
      Object.entries(t.minimos && typeof t.minimos === "object" ? t.minimos : {}).forEach(([f, m]) => { if (esFecha(f) && Number.isInteger(m) && m > 0 && m <= LIMITE_MAX_CENT) minimos[f] = m; });
      return {
        id: t.id,
        nombre: t.nombre.trim(),
        limiteCent: lim != null && lim > 0 ? lim : 0,
        diaPago: Number.isInteger(dia) && dia >= 1 && dia <= 31 ? dia : null,
        diaCorte: Number.isInteger(corte) && corte >= 1 && corte <= 31 ? corte : null,
        color: typeof t.color === "string" && /^#[0-9a-f]{6}$/i.test(t.color) ? t.color : COLORES[i % COLORES.length],
        creado: Number(t.creado) || 0,
        pagoMinimoCent: min != null && min > 0 && min <= LIMITE_MAX_CENT ? min : null,   // D-121: ya no se usa (solo para avisar)
        minimoPct: mPct >= 0 && mPct <= 100 ? Math.round(mPct * 100) / 100 : null,
        minimos,
        cargos: normalizarCargos(t.cargos),
        cargosCategoria: typeof t.cargosCategoria === "string" && t.cargosCategoria ? t.cargosCategoria : null,
        avancePct: Number.isFinite(avance) && avance > 0 && avance <= MAX_AVANCE ? Math.round(avance * 100) / 100 : null
      };
    });
}
// Seguros y mantenimiento guardados → limpios: [{ id, nombre, montoCent }] y,
// si tienen fecha (D-186), { dia, desde, omitidos }.
function normalizarCargos(lista) {
  const vistos = new Set();
  return (Array.isArray(lista) ? lista : [])
    .filter(c => c && typeof c.id === "string" && c.id && typeof c.nombre === "string" && c.nombre.trim() && !vistos.has(c.id) && vistos.add(c.id))
    .map(c => Object.assign({ id: c.id, nombre: c.nombre.trim(), montoCent: centDe(c.montoCent, c.monto) },
      diaMes(c.dia) ? { dia: diaMes(c.dia), desde: esFecha(c.desde) ? c.desde : "", omitidos: (Array.isArray(c.omitidos) ? c.omitidos : []).filter(esFecha) } : {}))
    .filter(c => c.montoCent != null && c.montoCent > 0 && c.montoCent <= LIMITE_MAX_CENT)
    .slice(0, MAX_CARGOS);
}

// ¿A qué tarjeta va este movimiento? (null si no hay tarjetas registradas)
function tarjetaDe(m, tarjetas) {
  if (!tarjetas || !tarjetas.length) return null;
  return m && tarjetas.some(t => t.id === m.tarjetaId) ? m.tarjetaId : tarjetas[0].id;
}

// Cuánto cambia la deuda de la tarjeta con este movimiento (centavos; + = debes más).
// Mismas reglas que FinanzasDatos.saldos().
function efectoDeuda(m) {
  if (!m) return 0;
  const c = Number.isInteger(m.montoCent) ? m.montoCent : Math.round((Number(m.amount) || 0) * 100);
  if (m.type === "gasto") return m.payment === "credito" ? c : 0;
  if (m.type === "pago_tarjeta" || m.type === "ajuste_tarjeta") return -c;
  if (m.type === "transferencia" && m.to === "tarjeta") {
    const recibido = Number.isInteger(m.montoDestinoCent) ? m.montoDestinoCent : (m.amountTo != null ? Math.round(Number(m.amountTo) * 100) : c);
    return -recibido;
  }
  if (m.type === "transferencia" && m.from === "tarjeta") return c;   // avance de efectivo (D-167)
  return 0;
}
// ¿Es un avance de efectivo (o su comisión)?
const esAvance = m => !!m && ((m.type === "transferencia" && m.from === "tarjeta") || !!m.comisionAvance);
// El % escrito como en Bolivia: "1", "1,5".
const pctTexto = p => String(Math.round(p * 100) / 100).replace(".", ",");
// La comisión de un avance de efectivo (centavos): el % de la tarjeta.
function comisionAvance(t, montoCent) {
  const pct = t && t.avancePct > 0 ? t.avancePct : 0;
  return Math.round(montoCent * pct / 100);
}
// El gasto que anota la comisión (el id y createdAt los pone quien guarda).
function gastoComision(t, comisionCent, fecha, categoria) {
  return { date: fecha, type: "gasto", category: categoria, payment: "credito", desc: `Comisión del avance (${pctTexto(t.avancePct || 0)} %)`,
    amount: comisionCent / 100, excluded: false, factura: false, tarjetaId: t.id, comisionAvance: true };
}

// Deuda de cada tarjeta: { id: centavos }.
function deudas(movs, tarjetas) {
  const out = {};
  (tarjetas || []).forEach(t => { out[t.id] = 0; });
  if (!tarjetas || !tarjetas.length) return out;
  (movs || []).forEach(m => {
    const d = efectoDeuda(m);
    if (d) out[tarjetaDe(m, tarjetas)] += d;
  });
  return out;
}

// Próximo día de pago (en meses más cortos, el último día). hoy: "AAAA-MM-DD".
function proximoPago(dia, hoy) {
  const [a, m, d] = hoy.split("-").map(Number);
  const enMes = (y, mes) => {
    const ultimo = new Date(Date.UTC(y, mes + 1, 0)).getUTCDate();
    return new Date(Date.UTC(y, mes, Math.min(dia, ultimo)));
  };
  const h = new Date(Date.UTC(a, m - 1, d));
  let f = enMes(a, m - 1);
  if (f < h) f = enMes(a, m);
  return { fecha: f.toISOString().slice(0, 10), dias: Math.round((f - h) / 86400000) };
}

// Día de pago anterior al próximo (el inicio del ciclo de este pago).
function pagoAnterior(dia, hoy) {
  const [a, m] = proximoPago(dia, hoy).fecha.split("-").map(Number);
  const ultimo = new Date(Date.UTC(a, m - 1, 0)).getUTCDate();
  return new Date(Date.UTC(a, m - 2, Math.min(dia, ultimo))).toISOString().slice(0, 10);
}
// Lo que pagaste a una tarjeta entre dos fechas (desde exclusivo, hasta
// inclusivo), en centavos. Solo pagos (no ajustes ni devoluciones).
function pagado(movs, tarjetas, id, desde, hasta) {
  return (movs || []).reduce((s, m) => {
    if (!m || !(m.type === "pago_tarjeta" || (m.type === "transferencia" && m.to === "tarjeta"))) return s;
    if (!(m.date > desde && m.date <= hasta) || tarjetaDe(m, tarjetas) !== id) return s;
    return s - efectoDeuda(m);
  }, 0);
}
// ---- La fecha en que se debita cada cargo (D-186) ----
// A qué pago (ciclo) le toca lo que se debita en esa fecha: con día de corte,
// el del extracto que cierra ese día o después; si no, el próximo día de pago.
function cicloDe(t, fecha, diaGlobal) {
  const dia = t.diaPago || diaGlobal || 29;
  let p = proximoPago(dia, fecha).fecha;
  for (let i = 0; t.diaCorte && i < 3 && corteDe(t.diaCorte, p) < fecha; i++) p = proximoPago(dia, masDias(p, 1)).fecha;
  return p;
}
const cicloSiguiente = (t, ciclo, diaGlobal) => proximoPago(t.diaPago || diaGlobal || 29, masDias(ciclo, 1)).fecha;
// Cuándo se debita un cargo con día en ese ciclo: una fecha por ciclo, siempre
// adentro (con corte, después del corte anterior y hasta el de ese pago; si no,
// después del día de pago anterior y hasta ese día).
function fechaDeCargo(t, c, ciclo, diaGlobal) {
  const dia = t.diaCorte || t.diaPago || diaGlobal || 29;
  const hasta = t.diaCorte ? corteDe(t.diaCorte, ciclo) : ciclo;
  const [a, m] = hasta.split("-").map(Number);
  const desde = enMes(a, m - 2, dia);
  const f = enMes(a, m - (c.dia > dia ? 2 : 1), c.dia);
  return f > desde ? f : masDias(desde, 1);
}
// ¿Lo anotaste a mano? Mismo monto, a 3 días o menos y con alguna palabra del
// nombre ("Netflix"). Con menos que eso no: es peor saltarse un débito que
// anotarlo dos veces (eso se ve y se borra). La cartera la mira quien pregunta.
const COMUNES = /^(pago|pagos|cobro|debito|tarjeta|mensual|mensualidad|cuota|banco|visa|master|mastercard|credito|para|cada)$/;
const palabras = s => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().split(/[^a-z0-9ñ]+/).filter(p => p.length > 3 && !COMUNES.test(p));
function parecido(m, nombre, cent, fecha) {
  if (!m || !esFecha(m.date) || diasEntre(m.date, fecha) > 3 || centDe(m.montoCent, Number(m.amount)) !== cent) return false;
  const n = palabras(nombre);
  return palabras(m.desc).some(p => n.includes(p));
}
// ¿Ese cargo de ese ciclo ya está (anotado, saltado o a mano)? Vale el ciclo con
// el que se anotó (cargoCiclo). Si después cambiaste el día de pago o el de
// corte, a esa fecha hoy le toca otro ciclo: entonces decide la fecha.
function yaEsta(t, c, ciclo, fecha, movs, tarjetas, diaGlobal) {
  if ((c.omitidos || []).includes(ciclo)) return true;
  return (movs || []).some(m => {
    if (!m || m.type !== "gasto" || tarjetaDe(m, tarjetas) !== t.id) return false;
    if (!m.cargoId) return !!fecha && m.payment === "credito" && parecido(m, c.nombre, c.montoCent, fecha);
    if (m.cargoId !== c.id) return false;
    if (!fecha || !esFecha(m.date)) return m.cargoCiclo === ciclo;
    const hoySeria = cicloDe(t, m.date, diaGlobal), cerca = diasEntre(m.date, fecha) < DIAS_CERCA;
    return m.cargoCiclo === ciclo ? hoySeria === ciclo || cerca : hoySeria !== m.cargoCiclo && cerca;
  });
}
// Lo que hay que anotar hoy, solo: los débitos con fecha que ya llegaron (hasta
// hoy) y todavía no están, desde que les pusiste la fecha. Si no abriste la app
// en un tiempo, uno por ciclo (hasta un año atrás). → [{ cargo, ciclo, fecha }].
function cargosPorAnotar(t, movs, tarjetas, hoy, diaGlobal) {
  const out = [], tope = masDias(hoy, -365);
  (t.cargos || []).forEach(c => {
    if (!c.dia || !c.desde || c.desde > hoy) return;
    const inicio = c.desde > tope ? c.desde : tope, ultimo = cicloDe(t, hoy, diaGlobal);
    let ciclo = cicloDe(t, inicio, diaGlobal);
    for (; ciclo <= ultimo; ciclo = cicloSiguiente(t, ciclo, diaGlobal)) {
      const fecha = fechaDeCargo(t, c, ciclo, diaGlobal);
      if (fecha >= inicio && fecha <= hoy && !yaEsta(t, c, ciclo, fecha, movs, tarjetas, diaGlobal)) out.push({ cargo: c, ciclo, fecha });
    }
  });
  return out.sort((x, y) => x.fecha.localeCompare(y.fecha));
}
// El gasto que se anota solo → { id, datos }. El id es siempre el mismo para
// ese cargo y esa fecha: dos teléfonos a la vez no lo anotan dos veces.
function gastoDelDia(t, x, categoria) {
  return { id: `cargo_${t.id}_${x.cargo.id}_${x.fecha}`.replace(/[^\w-]/g, "-"),
    datos: { date: x.fecha, type: "gasto", category: categoria, payment: "credito", desc: x.cargo.nombre, amount: x.cargo.montoCent / 100,
      excluded: false, factura: false, tarjetaId: t.id, cargoCiclo: x.ciclo, cargoId: x.cargo.id, auto: true } };
}
// Los próximos débitos con fecha (desde hoy), el más cercano primero:
// [{ cargo, ciclo, fecha }].
function proximosDebitos(t, movs, tarjetas, hoy, diaGlobal) {
  return (t.cargos || []).filter(c => c.dia).map(c => {
    let ciclo = cicloDe(t, hoy, diaGlobal);
    for (let i = 0; i < 6; i++, ciclo = cicloSiguiente(t, ciclo, diaGlobal)) {
      const fecha = fechaDeCargo(t, c, ciclo, diaGlobal);
      if (fecha >= hoy && !yaEsta(t, c, ciclo, fecha, movs, tarjetas, diaGlobal)) return { cargo: c, ciclo, fecha };
    }
    return null;
  }).filter(Boolean).sort((x, y) => x.fecha.localeCompare(y.fecha));
}
// Los cargos de un ciclo (el que termina el día de pago "hasta") que todavía
// no se anotaron como gastos de la tarjeta (los que tienen día, con su fecha).
function cargosPendientes(t, movs, tarjetas, hasta, diaGlobal) {
  return (t.cargos || []).map(c => (c.dia ? Object.assign({}, c, { fecha: fechaDeCargo(t, c, hasta, diaGlobal) }) : c))
    .filter(c => !yaEsta(t, c, hasta, c.fecha, movs, tarjetas, diaGlobal));
}
// Los cargos que se suman a un pago hecho en esa fecha: { ciclo, lista, cent }.
function cargosDelPago(t, movs, tarjetas, fecha, diaGlobal) {
  const ciclo = proximoPago(t.diaPago || diaGlobal || 29, fecha).fecha;
  const lista = cargosPendientes(t, movs, tarjetas, ciclo, diaGlobal);
  return { ciclo, lista, cent: lista.reduce((s, c) => s + c.montoCent, 0) };
}
// Los gastos que anotan esos cargos (el id y createdAt los pone quien guarda).
// Los que tienen día (D-186), con su fecha; los otros, con día de corte, con la
// del corte (salen en ese extracto). Si pagas antes, con la del pago.
function gastosDeCargos(t, pend, fecha, categoria) {
  const corte = t.diaCorte ? corteDe(t.diaCorte, pend.ciclo) : null;
  const f = corte && corte < fecha ? corte : fecha;
  return pend.lista.map(c => ({ date: c.fecha && c.fecha < fecha ? c.fecha : c.fecha ? fecha : f, type: "gasto", category: categoria, payment: "credito", desc: c.nombre, amount: c.montoCent / 100,
    excluded: false, factura: false, tarjetaId: t.id, cargoCiclo: pend.ciclo, cargoId: c.id }));
}
// La categoría de esos gastos: la elegida; si no, una de banco o seguros; si no, "Otros".
// categorias: [{ id, label }] (las de gasto).
function categoriaCargos(t, categorias) {
  const lista = categorias || [];
  if (t && t.cargosCategoria && lista.some(c => c.id === t.cargosCategoria)) return t.cargosCategoria;
  const parecida = lista.find(c => /seguro|banc|comisi|financ|tarjeta/i.test(c.label || ""));
  if (parecida) return parecida.id;
  if (lista.some(c => c.id === "otros")) return "otros";
  return lista.length ? lista[0].id : "otros";
}
// El corte del extracto que pagas el día "pago": el último día de corte
// antes del día de pago (en meses más cortos, el último día del mes).
function corteDe(diaCorte, pago) {
  const [a, m] = pago.split("-").map(Number);
  const enMes = (y, mes) => {
    const ultimo = new Date(Date.UTC(y, mes + 1, 0)).getUTCDate();
    return new Date(Date.UTC(y, mes, Math.min(diaCorte, ultimo)));
  };
  let f = enMes(a, m - 1);
  if (f.toISOString().slice(0, 10) >= pago) f = enMes(a, m - 2);
  return f.toISOString().slice(0, 10);
}
// Orden en que pasaron: por fecha y, el mismo día, por cuándo se anotó.
const porOrden = (a, b) => String(a.date).localeCompare(String(b.date)) || (Number(a.createdAt) || 0) - (Number(b.createdAt) || 0);
const esPago = m => m.type === "pago_tarjeta" || (m.type === "transferencia" && m.to === "tarjeta");
// De qué sale lo que pagas (D-166). Una ventana de movimientos de la tarjeta:
// - con día de corte: del corte anterior (sin incluirlo) al corte de este
//   pago; lo de después del corte (gastos) va al pago siguiente, y los pagos de
//   después del corte cuentan para este;
// - sin corte: del día de pago anterior (sin incluirlo) a hoy; si un pago te
//   dejó en cero, hasta ese pago (al día) y lo de después va al pago siguiente.
// Lo de antes de la ventana es el saldo de antes (negativo: a favor).
// { pago, desde, corte, abierto (el extracto todavía no cerró), antesCent,
//   gastos, cargos (ya anotados), pendientes (por anotar), pagos, nuevos,
//   sinPendCent, totalCent, alDia }. Los movimientos van en orden.
function cuenta(t, movs, tarjetas, hoy, diaGlobal) {
  const dia = t.diaPago || diaGlobal || 29;
  const pago = proximoPago(dia, hoy);
  const desde = pagoAnterior(dia, hoy);
  const orden = (movs || []).filter(m => m && efectoDeuda(m) && String(m.date) <= hoy && tarjetaDe(m, tarjetas) === t.id).sort(porOrden);
  const d = [];
  orden.reduce((s, m, i) => (d[i] = s + efectoDeuda(m)), 0);
  const ultimo = cond => { for (let i = orden.length - 1; i >= 0; i--) if (cond(orden[i], i)) return i; return -1; };
  let corte = null, inicio, fin, alDia = null;
  if (t.diaCorte) {
    corte = corteDe(t.diaCorte, pago.fecha);
    const anterior = corteDe(t.diaCorte, corte);
    inicio = ultimo(m => m.date <= anterior);
    fin = ultimo(m => m.date <= corte);
  } else {
    inicio = ultimo(m => m.date <= desde);
    fin = orden.length - 1;
    const k = ultimo((m, i) => i > inicio && esPago(m) && d[i] <= 0);
    if (k >= 0) { fin = k; alDia = orden[k].date; }
  }
  const ventana = orden.slice(inicio + 1, fin + 1), despues = orden.slice(fin + 1);
  const suma = l => l.reduce((s, m) => s + efectoDeuda(m), 0);
  const antesCent = inicio < 0 ? 0 : d[inicio];
  const gastos = ventana.filter(m => efectoDeuda(m) > 0 && !m.cargoId);
  const cargos = ventana.filter(m => efectoDeuda(m) > 0 && m.cargoId);
  const pagos = ventana.concat(corte ? despues : []).filter(m => efectoDeuda(m) < 0);
  const nuevos = despues.filter(m => efectoDeuda(m) > 0);
  const sinPendCent = antesCent + suma(gastos) + suma(cargos) + suma(pagos);
  if (corte) {
    const ult = pagos.filter(m => esPago(m) && m.date > desde).pop();
    if (sinPendCent <= 0 && ult) alDia = ult.date;
  }
  const pendientes = alDia ? [] : cargosPendientes(t, movs, tarjetas, pago.fecha, diaGlobal);
  const totalCent = sinPendCent + pendientes.reduce((s, c) => s + c.montoCent, 0);
  return { pago, desde, corte, abierto: !!corte && corte >= hoy, antesCent, gastos, cargos, pendientes, pagos, nuevos, sinPendCent, totalCent, alDia };
}
// ---- "Tu año" (D-175): los meses que pagaste tus tarjetas completas ----
// Cada ciclo que venció ese año (antes de hoy), de cada tarjeta: lo que
// debías (el saldo de antes, lo gastado y los seguros ya anotados) y si al
// día de pago lo habías pagado todo. Los seguros que nunca se anotaron no
// cuentan (antes de D-165 no existían en la app). Un mes cuenta si tenías
// algo que pagar en alguna tarjeta, y está completo si las pagaste todas.
// → { total, completos, racha, pagadoCent, meses: [{ mes, completo }],
//     porTarjeta: [{ id, nombre, total, completos }] } o null (nada que pagar).
function delAnio(movs, tarjetas, anio, hoy, diaGlobal) {
  const ts = tarjetas || [];
  if (!ts.length || !/^\d{4}-\d{2}-\d{2}$/.test(String(hoy || ""))) return null;
  const suma = l => l.reduce((s, m) => s + efectoDeuda(m), 0);
  const porMes = new Map(), porTarjeta = [];
  let pagadoCent = 0;
  const fin = `${anio}-12-31` < hoy ? `${anio}-12-31` : hoy;
  ts.forEach(t => {
    const dia = t.diaPago || diaGlobal || 29;
    let total = 0, completos = 0;
    for (let mes = 1; mes <= 12; mes++) {
      const ultimo = new Date(Date.UTC(anio, mes, 0)).getUTCDate();
      const fecha = `${anio}-${String(mes).padStart(2, "0")}-${String(Math.min(dia, ultimo)).padStart(2, "0")}`;
      if (fecha >= hoy) break;   // el ciclo todavía no venció (o vence hoy)
      const c = cuenta(t, movs, ts, fecha, diaGlobal);
      const debia = c.antesCent + suma(c.gastos) + suma(c.cargos);
      if (debia <= 0) continue;
      const completo = c.sinPendCent <= 0;
      total++;
      if (completo) completos++;
      const k = fecha.slice(0, 7);
      porMes.set(k, (porMes.has(k) ? porMes.get(k) : true) && completo);
    }
    pagadoCent += Math.max(0, pagado(movs, ts, t.id, `${anio - 1}-12-31`, fin));
    if (total) porTarjeta.push({ id: t.id, nombre: t.nombre, total, completos });
  });
  if (!porMes.size) return null;
  const meses = Array.from(porMes.entries()).sort((a, b) => a[0].localeCompare(b[0])).map(([mes, completo]) => ({ mes, completo }));
  let racha = 0, r = 0;
  meses.forEach(m => { r = m.completo ? r + 1 : 0; racha = Math.max(racha, r); });
  return { total: meses.length, completos: meses.filter(m => m.completo).length, racha, pagadoCent, meses, porTarjeta };
}
// Lo que conviene pagar antes del día de pago para no pagar intereses:
// { cent, deudaCent (lo anotado que falta pagar), favorCent, cargosCent y
//   cargos (por anotar), cargosYaCent (los ya anotados, adentro de deudaCent), alDia, pagadoCent (en este ciclo), urgencia, desde,
//   corte, abierto, despuesCent (lo que va al pago siguiente) }.
// Rojo hoy o mañana; ámbar a 7 días o menos. cta: su cuenta(), si ya la tienes.
function aPagar(t, movs, tarjetas, hoy, diaGlobal, cta) {
  const c = cta || cuenta(t, movs, tarjetas, hoy, diaGlobal);
  const cent = Math.max(0, c.totalCent);
  const urgencia = !cent ? "ok" : c.pago.dias <= 1 ? "mal" : c.pago.dias <= 7 ? "aviso" : "normal";
  return { cent, deudaCent: Math.max(0, c.sinPendCent), favorCent: Math.max(0, -c.sinPendCent),
    cargosCent: c.pendientes.reduce((s, x) => s + x.montoCent, 0), cargos: c.pendientes, cargosYaCent: c.cargos.reduce((s, m) => s + efectoDeuda(m), 0),
    alDia: c.alDia, pagadoCent: Math.max(0, pagado(movs, tarjetas, t.id, c.desde, hoy)), urgencia, desde: c.desde,
    corte: c.corte, abierto: c.abierto, despuesCent: c.nuevos.reduce((s, m) => s + efectoDeuda(m), 0) };
}

// ---- Mínimo para vigentar (D-187) ----
// Lo menos que hay que pagar en este ciclo para que la tarjeta siga vigente:
// { cent, faltaCent, pagadoCent, baseCent (lo que debes sin los seguros),
//   cargosCent, pct, como, cubierto, ciclo, arrastre }.
// como: "extracto" (lo escribiste tú), "pct" (el % + los cargos), "cargos" (no
// debes nada más) o "falta" (debes y no se sabe el %: cent son solo los cargos).
// Con corte, la cuenta es la del extracto y vale lo pagado después del corte.
// cubierto: ya pagaste eso (o todo). arrastre: el pago anterior no se completó y
// todavía lo debes (el banco le suma intereses y el mínimo puede ser más).
function minimo(t, movs, tarjetas, hoy, diaGlobal, cta) {
  const c = cta || cuenta(t, movs, tarjetas, hoy, diaGlobal);
  const suma = l => l.reduce((s, m) => s + efectoDeuda(m), 0);
  const vale = m => esPago(m) && (!c.corte || m.date > c.corte);
  const pagadoCent = 0 - suma(c.pagos.filter(vale));
  const cargosCent = suma(c.cargos) + c.pendientes.reduce((s, x) => s + x.montoCent, 0);
  const baseCent = Math.max(0, c.antesCent + suma(c.gastos) + suma(c.pagos.filter(m => !vale(m))));
  const exacto = t.minimos && t.minimos[c.pago.fecha], pct = t.minimoPct == null ? null : t.minimoPct;
  const como = exacto ? "extracto" : pct != null ? "pct" : baseCent > 0 ? "falta" : "cargos";
  const cent = exacto || (pct != null ? Math.min(baseCent, Math.ceil(baseCent * pct / 100)) : 0) + cargosCent;
  const faltaCent = c.alDia ? 0 : Math.min(Math.max(0, c.totalCent), Math.max(0, cent - pagadoCent));
  const arrastre = c.antesCent > 0 && c.antesCent + suma(c.pagos) > 0 && cuenta(t, movs, tarjetas, c.desde, diaGlobal).sinPendCent > 0;
  return { cent, faltaCent, pagadoCent, baseCent, cargosCent, pct, como, cubierto: !!c.alDia || (como !== "falta" && cent > 0 && !faltaCent), ciclo: c.pago.fecha, arrastre };
}
// El % que pide el banco, sacado de un extracto: si lo que dice, sin los
// seguros, es uno de los % que se usan (con Bs 1 de margen, por el redondeo).
// 0: solo los seguros. null: no calza con ninguno (no se inventa).
const PCT_USADOS = [0, 1, 1.5, 2, 2.5, 3, 4, 5, 6, 7, 7.5, 8, 10, 12, 15, 20, 25, 30, 50];
function pctDelMinimo(exactoCent, baseCent, cargosCent) {
  if (!(exactoCent > 0) || !(baseCent >= 10000)) return null;   // con menos de Bs 100, un boliviano ya es 1 %
  const error = p => Math.abs(exactoCent - cargosCent - baseCent * p / 100);
  const p = PCT_USADOS.reduce((a, x) => (error(x) < error(a) ? x : a));
  return error(p) <= 100 ? p : null;
}

function nivel(uso) {
  if (uso > 1) return "pasado";
  if (uso >= 0.8) return "alto";
  if (uso >= 0.5) return "medio";
  return "ok";
}

// Todo lo que muestra la pantalla. diaGlobal: el "Día de pago de la tarjeta"
// de Ajustes, para las tarjetas que no tienen uno propio.
function estado(movs, tarjetas, hoy, diaGlobal) {
  const d = deudas(movs, tarjetas);
  const lista = (tarjetas || []).map(t => {
    const deudaCent = d[t.id] || 0;
    const uso = t.limiteCent > 0 ? Math.max(deudaCent, 0) / t.limiteCent : 0;
    const pago = proximoPago(t.diaPago || diaGlobal || 29, hoy);
    const cta = cuenta(t, movs, tarjetas, hoy, diaGlobal);
    return Object.assign({}, t, {
      deudaCent,
      disponibleCent: t.limiteCent - Math.max(deudaCent, 0),
      uso, nivel: nivel(uso),
      pago,
      pagar: aPagar(t, movs, tarjetas, hoy, diaGlobal, cta),
      minimo: minimo(t, movs, tarjetas, hoy, diaGlobal, cta),
      debitos: proximosDebitos(t, movs, tarjetas, hoy, diaGlobal),
      cargosMesCent: (t.cargos || []).reduce((s, c) => s + c.montoCent, 0)
    });
  });
  const limiteCent = lista.reduce((s, t) => s + t.limiteCent, 0);
  const deudaCent = lista.reduce((s, t) => s + t.deudaCent, 0);
  const usado = lista.reduce((s, t) => s + Math.max(t.deudaCent, 0), 0);
  const uso = limiteCent > 0 ? usado / limiteCent : 0;
  const pagarCent = lista.reduce((s, t) => s + t.pagar.cent, 0);
  return { lista, total: { limiteCent, deudaCent, disponibleCent: limiteCent - usado, uso, nivel: nivel(uso) }, pagarCent };
}

// "5000", "5000,50", "5.000" o "15.000,50" (punto de miles, como en Bolivia) → centavos.
function leerMonto(txt) {
  const s = String(txt == null ? "" : txt).replace(/\s|Bs\.?/gi, "");
  if (!s) return null;
  let n;
  if (/^\d{1,3}(\.\d{3})+(,\d{1,2})?$/.test(s)) n = Number(s.replace(/\./g, "").replace(",", "."));
  else if (/^\d+([.,]\d{1,2})?$/.test(s)) n = Number(s.replace(",", "."));
  else return NaN;
  return Math.round(n * 100);
}

// Formulario → { ok, errores: [{ campo, texto }], datos: { nombre, limiteCent, diaPago, diaCorte, avancePct, cargos, cargosCategoria, minimoPct, minimoCent } }.
// cargos: [{ id?, nombre, monto, dia? }] tal como están en el formulario (filas vacías: se ignoran).
function validar(entrada, tarjetas, editandoId) {
  const e = entrada || {};
  const errores = [];
  const nombre = String(e.nombre || "").trim().replace(/\s+/g, " ");
  if (!nombre) errores.push({ campo: "nombre", texto: "Ponle un nombre (por ejemplo, Visa BNB)." });
  else if (nombre.length > 40) errores.push({ campo: "nombre", texto: "El nombre es muy largo (máximo 40 letras)." });
  else if ((tarjetas || []).some(t => t.id !== editandoId && t.nombre.toLowerCase() === nombre.toLowerCase())) errores.push({ campo: "nombre", texto: "Ya tienes una tarjeta con ese nombre." });
  const lim = leerMonto(e.limite);
  if (lim == null) errores.push({ campo: "limite", texto: "Escribe el límite de la tarjeta." });
  else if (!Number.isFinite(lim)) errores.push({ campo: "limite", texto: "El límite tiene que ser un número (por ejemplo, 5000)." });
  else if (lim <= 0) errores.push({ campo: "limite", texto: "El límite tiene que ser mayor que cero." });
  else if (lim > LIMITE_MAX_CENT) errores.push({ campo: "limite", texto: "Revisa el límite: es demasiado alto." });
  let diaPago = null;
  if (e.diaPago !== "" && e.diaPago != null) {
    const dia = Number(e.diaPago);
    if (Number.isInteger(dia) && dia >= 1 && dia <= 31) diaPago = dia;
    else errores.push({ campo: "diaPago", texto: "El día de pago va del 1 al 31." });
  }
  // Día de corte: opcional (vacío = no lo sabes; se paga todo lo que debes).
  let diaCorte = null;
  if (e.diaCorte !== "" && e.diaCorte != null) {
    const dc = Number(e.diaCorte);
    if (Number.isInteger(dc) && dc >= 1 && dc <= 31) diaCorte = dc;
    else errores.push({ campo: "diaCorte", texto: "El día de corte va del 1 al 31." });
  }
  // Comisión del avance de efectivo: un % opcional ("1", "1,5"; vacío o 0 = sin comisión).
  let avancePct = null;
  const ap = String(e.avancePct == null ? "" : e.avancePct).replace(/\s|%/g, "").replace(",", ".");
  if (ap) {
    const n = /^\d+(\.\d{1,2})?$/.test(ap) ? Number(ap) : NaN;
    if (!Number.isFinite(n)) errores.push({ campo: "avancePct", texto: "La comisión del avance es un porcentaje (por ejemplo, 1 o 1,5)." });
    else if (n > MAX_AVANCE) errores.push({ campo: "avancePct", texto: "Revisa la comisión del avance: es demasiado alta." });
    else if (n > 0) avancePct = n;
  }
  // Seguros y mantenimiento: opcionales, cada uno con qué es y cuánto por mes.
  const cargos = [];
  (Array.isArray(e.cargos) ? e.cargos : []).forEach((c, i) => {
    const n = String((c && c.nombre) || "").trim().replace(/\s+/g, " ");
    const m = leerMonto(c && c.monto);
    if (!n && m == null) return;
    const dia = c.dia == null || c.dia === "" ? null : diaMes(c.dia);
    const cual = n ? `«${n}»` : "ese cargo";
    if (!n) errores.push({ campo: `cargoNombre${i}`, texto: "Escribe qué es cada cargo (por ejemplo, Seguro de desgravamen)." });
    else if (n.length > 40) errores.push({ campo: `cargoNombre${i}`, texto: `El nombre ${cual} es muy largo (máximo 40 letras).` });
    if (m == null) errores.push({ campo: `cargoMonto${i}`, texto: `Escribe cuánto te cobran por ${cual} cada mes.` });
    else if (!Number.isFinite(m)) errores.push({ campo: `cargoMonto${i}`, texto: `El monto de ${cual} tiene que ser un número (por ejemplo, 35).` });
    else if (m <= 0) errores.push({ campo: `cargoMonto${i}`, texto: `El monto de ${cual} tiene que ser mayor que cero.` });
    else if (m > LIMITE_MAX_CENT) errores.push({ campo: `cargoMonto${i}`, texto: `Revisa el monto de ${cual}: es demasiado alto.` });
    else if (n && n.length <= 40) cargos.push(Object.assign({ id: c && typeof c.id === "string" && c.id ? c.id : null, nombre: n, montoCent: m }, dia ? { dia } : {}));
    if (c.dia && !dia) errores.push({ campo: `cargoDia${i}`, texto: `El día en que se debita ${cual} va del 1 al 31.` });
  });
  if (cargos.length > MAX_CARGOS) errores.push({ campo: "cargoNombre0", texto: `Puedes anotar hasta ${MAX_CARGOS} cargos por tarjeta.` });
  // Mínimo para vigentar (D-187), opcional: el % del banco (0 = solo los
  // seguros; vacío = no lo sabes) y lo que dice el extracto de este pago.
  let minimoPct = null, minimoCent = null;
  const mp = String(e.minimoPct == null ? "" : e.minimoPct).replace(/\s|%/g, "").replace(",", ".");
  if (mp) {
    const n = /^\d+(\.\d{1,2})?$/.test(mp) ? Number(mp) : NaN;
    if (!Number.isFinite(n) || n > 100) errores.push({ campo: "minimoPct", texto: "El % del mínimo va de 0 a 100 (por ejemplo, 10)." });
    else minimoPct = n;
  }
  const me = leerMonto(e.minimo);
  if (me != null && !(me > 0 && me <= LIMITE_MAX_CENT)) errores.push({ campo: "minimo", texto: "El mínimo de tu extracto tiene que ser un número mayor que cero (por ejemplo, 164)." });
  else if (me != null) minimoCent = me;
  if (!editandoId && (tarjetas || []).length >= MAX) errores.push({ campo: "nombre", texto: `Puedes registrar hasta ${MAX} tarjetas.` });
  // En qué categoría se anotan como gasto (solo si hay cargos).
  const cargosCategoria = cargos.length && typeof e.cargosCategoria === "string" && e.cargosCategoria ? e.cargosCategoria : null;
  return { ok: !errores.length, errores, datos: { nombre, limiteCent: Number.isFinite(lim) ? lim : null, diaPago, diaCorte, avancePct, cargos, cargosCategoria, minimoPct, minimoCent } };
}
// Cargos para guardar: con id (los nuevos reciben uno que no repite) y el monto
// también en Bs. Con día: se anota solo desde hoy (o desde antes, si ya lo
// tenía). antes: los que estaban guardados (se conserva lo que no se toca).
function cargosParaGuardar(cargos, ahora, antes, hoy) {
  const usados = new Set(cargos.filter(c => c.id).map(c => c.id));
  return cargos.map((c, i) => {
    let id = c.id;
    if (!id) {
      id = `cg_${ahora.toString(36)}_${i}`;
      for (let k = 2; usados.has(id); k++) id = `cg_${ahora.toString(36)}_${i}_${k}`;
      usados.add(id);
    }
    const previo = (Array.isArray(antes) ? antes : []).find(x => x && x.id === id) || {};
    const out = Object.assign({}, previo, { id, nombre: c.nombre, montoCent: c.montoCent, monto: c.montoCent / 100 });
    if (c.dia) Object.assign(out, { dia: c.dia, desde: previo.dia === c.dia && esFecha(previo.desde) ? previo.desde : hoy });
    else { delete out.dia; delete out.desde; }
    return out;
  });
}
const mismosCargos = (a, b) => { const k = l => JSON.stringify((l || []).map(c => [c.id, c.nombre, c.montoCent, c.dia || null])); return k(a) === k(b); };
// El día de ahora (según el teléfono), para los cargos con fecha.
const diaDe = ms => { const d = new Date(ms); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
// Lo del mínimo (D-187) en la tarjeta que se guarda. ciclo: el día de pago de
// lo que dice el extracto (si se borró, vuelve a calcularse).
function ponerMinimo(out, datos, ciclo) {
  if ((datos.minimoPct == null ? null : datos.minimoPct) !== (out.minimoPct == null ? null : out.minimoPct)) out.minimoPct = datos.minimoPct == null ? null : datos.minimoPct;
  const antes = out.minimos && typeof out.minimos === "object" ? out.minimos : {};
  if (!esFecha(ciclo) || (antes[ciclo] || null) === (datos.minimoCent || null)) return out;
  const minimos = Object.assign({}, antes);
  if (datos.minimoCent) minimos[ciclo] = datos.minimoCent; else delete minimos[ciclo];
  out.minimos = minimos;
  return out;
}

// Tarjeta nueva para guardar (con el límite también en Bs, como el resto de Finanzas).
// El id nunca repite uno existente (dos tarjetas creadas en el mismo milisegundo).
function nueva(datos, tarjetas, ahora, ciclo) {
  const t = ahora || Date.now();
  const lista = tarjetas || [];
  const usados = new Set(lista.map(x => x.id));
  let id = `tc_${t.toString(36)}`;
  for (let i = 2; usados.has(id); i++) id = `tc_${t.toString(36)}_${i}`;
  const out = { id, nombre: datos.nombre, limiteCent: datos.limiteCent, limite: datos.limiteCent / 100, diaPago: datos.diaPago, color: COLORES[lista.length % COLORES.length], creado: t };
  if (datos.cargos && datos.cargos.length) Object.assign(out, { cargos: cargosParaGuardar(datos.cargos, t, null, diaDe(t)), cargosActualizado: t });
  if (datos.cargosCategoria) out.cargosCategoria = datos.cargosCategoria;
  if (datos.diaCorte) out.diaCorte = datos.diaCorte;
  if (datos.avancePct) out.avancePct = datos.avancePct;
  return ponerMinimo(out, datos, ciclo);
}
// Misma tarjeta con lo editado (conserva id, color, creado y lo que no se toca).
function editar(tarjeta, datos, ahora, ciclo) {
  const out = Object.assign({}, tarjeta, { nombre: datos.nombre, limiteCent: datos.limiteCent, limite: datos.limiteCent / 100, diaPago: datos.diaPago });
  // Seguros y mantenimiento: la lista nueva (cada uno conserva su id).
  const t = ahora || Date.now();
  const cargos = cargosParaGuardar(datos.cargos || [], t, tarjeta.cargos, diaDe(t));
  if (!mismosCargos(cargos, normalizarCargos(tarjeta.cargos))) Object.assign(out, { cargos, cargosActualizado: t });
  if (datos.cargosCategoria && datos.cargosCategoria !== tarjeta.cargosCategoria) out.cargosCategoria = datos.cargosCategoria;
  if ((datos.diaCorte || null) !== (tarjeta.diaCorte || null)) out.diaCorte = datos.diaCorte || null;
  if ((datos.avancePct || null) !== (tarjeta.avancePct || null)) out.avancePct = datos.avancePct || null;
  return ponerMinimo(out, datos, ciclo);
}
// La lista de tarjetas (tal como está guardada) con un cargo saltado en ese
// ciclo: no se vuelve a anotar solo. quitar: al deshacer.
function saltarCargo(crudas, tarjetaId, cargoId, ciclo, quitar) {
  return (crudas || []).map(t => (t && t.id === tarjetaId && Array.isArray(t.cargos) ? Object.assign({}, t, {
    cargos: t.cargos.map(c => {
      if (!c || c.id !== cargoId) return c;
      const otros = (Array.isArray(c.omitidos) ? c.omitidos : []).filter(f => f !== ciclo);
      return Object.assign({}, c, { omitidos: quitar ? otros : otros.concat([ciclo]) });
    })
  }) : t));
}

return { COLORES, MAX, MAX_CARGOS, normalizar, normalizarCargos, tarjetaDe, efectoDeuda, deudas, proximoPago, pagoAnterior, pagado, cicloDe, fechaDeCargo, parecido, cargosPorAnotar, gastoDelDia, proximosDebitos, cargosPendientes, cargosDelPago, gastosDeCargos, categoriaCargos, corteDe, cuenta, delAnio, aPagar, minimo, pctDelMinimo, esAvance, pctTexto, comisionAvance, gastoComision, nivel, estado, leerMonto, validar, nueva, editar, saltarCargo };
});
