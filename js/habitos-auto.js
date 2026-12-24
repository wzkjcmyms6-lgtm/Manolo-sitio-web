// ---------- Hábitos: "se marca solo" con los demás módulos (lógica pura) ----------
// Cada módulo avisa con sus datos (Running y Bici con "manolo:actividades";
// Movilidad, Libros, Biblia, Finanzas y Medir tiempos con "manolo:fuente"). Aquí se decide
// qué valor toca cada día a cada hábito vinculado y qué escribir o deshacer.
// Reglas (D-085):
// - Lo automático se guarda con `auto: { f: fuente, v: valor }` en el
//   registro del día. Si el registro no tiene `auto`, es manual y manda.
// - Si la actividad de origen desaparece, el registro automático se borra
//   (solo si no lo editaste a mano: al editarlo se le quita `auto`).
// - Sin datos del servidor (solo caché) no se deshace nada.
// - Rellenar días pasados es opcional y no da XP (marca de hora = ahora,
//   fuera de la ventana de 48 h).
// Tests: tests/habitos-auto.test.js
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.HabitosAuto = factory();
})(typeof self !== "undefined" ? self : this, function () {

const esFecha = s => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s);
const num = v => (Number.isFinite(Number(v)) ? Number(v) : 0);
const r1 = v => Math.round(v * 10) / 10;

// Fuentes y medidas. medidas: qué puede sumar un Medible (o Tiempo).
const FUENTES = [
  { id: "running", nombre: "Running", accion: "Al guardar o importar una carrera", medidas: [["n", "carreras", "Sí/No"], ["km", "km", "Kilómetros"], ["min", "min", "Minutos"]] },
  { id: "bicicleta", nombre: "Bici", accion: "Al guardar o importar una rodada", medidas: [["n", "rodadas", "Sí/No"], ["km", "km", "Kilómetros"], ["min", "min", "Minutos"]] },
  { id: "movilidad", nombre: "Movilidad", accion: "Al completar una rutina", medidas: [["n", "rutinas", "Sí/No"], ["min", "min", "Minutos"]], rutina: true },
  { id: "libros", nombre: "Libros", accion: "Al anotar páginas o una sesión de lectura", medidas: [["n", "días", "Sí/No"], ["paginas", "páginas", "Páginas"], ["min", "min", "Minutos"]] },
  { id: "biblia", nombre: "Biblia", accion: "Al anotar un versículo o marcar un capítulo leído", medidas: [["n", "lecturas", "Sí/No"]] },
  { id: "finanzas", nombre: "Finanzas", accion: "Al anotar un movimiento", medidas: [["n", "movimientos", "Sí/No"]] },
  // Para un hábito Evitar: un gasto en esa categoría es una recaída.
  { id: "gasto", nombre: "Finanzas", accion: "Un gasto en una categoría es una recaída", medidas: [["n", "gastos", "Recaída"]], categoria: true, evitar: true },
  // Medir tiempos (fase 7, D-114): un paso de tu mañana o cualquier
  // actividad (o todo el día); Tiempo suma sus minutos.
  { id: "tiempos", nombre: "Medir tiempos", accion: "Al anotar o medir esa actividad en Medir tiempos", medidas: [["n", "días", "Sí/No"], ["min", "min", "Minutos"]], actividad: true },
  // Gimnasio avisa al guardar un entreno (sin lista de datos: no deshace).
  { id: "gimnasio", nombre: "Gimnasio", accion: "Al guardar un entreno", medidas: [["n", "entrenos", "Sí/No"]], soloEvento: true }
];
const fuente = id => FUENTES.find(f => f.id === id) || null;

// Datos crudos de cada módulo → { fecha: { n, km, min, paginas } } con los
// filtros del vínculo (rutina de Movilidad, categoría de gasto).
function porDia(id, datos, cfg) {
  const c = cfg || {};
  const out = {};
  const sumar = (f, campos) => {
    if (!esFecha(f)) return;
    const d = out[f] || (out[f] = { n: 0, km: 0, min: 0, paginas: 0 });
    Object.keys(campos).forEach(k => { d[k] = r1(d[k] + num(campos[k])); });
  };
  if (id === "running" || id === "bicicleta") {
    (datos || []).forEach(a => sumar(a && a.date, { n: 1, km: a.distance, min: a.duration }));
  } else if (id === "movilidad") {
    (datos || []).forEach(s => { if (!c.rutina || s.rutinaId === c.rutina) sumar(s && s.fecha, { n: 1, min: num(s.duracionSeg) / 60 }); });
  } else if (id === "libros") {
    // Páginas del día, o { paginas, min } desde la fase 4 (sesiones de "Leer ahora", D-107).
    Object.keys(datos || {}).forEach(f => {
      const d = datos[f], o = d && typeof d === "object";
      const p = num(o ? d.paginas : d), m = o ? num(d.min) : 0;
      if (p > 0 || m > 0) sumar(f, { n: 1, paginas: p, min: m });
    });
  } else if (id === "tiempos") {
    // Días de Medir tiempos ([{ fecha, seg: { actividad: segundos } }]): la actividad elegida o todo el día.
    (datos || []).forEach(d => {
      const seg = d && d.seg ? (c.actividad ? num(d.seg[c.actividad]) : Object.keys(d.seg).reduce((s, k) => s + num(d.seg[k]), 0)) : 0;
      if (seg > 0) sumar(d.fecha, { n: 1, min: seg / 60 });
    });
  } else if (id === "biblia") {
    (datos || []).forEach(l => sumar(l && l.fecha, { n: 1 }));
  } else if (id === "finanzas") {
    (datos || []).forEach(m => { if (!(m && m.auto)) sumar(m && m.date, { n: 1 }); });   // lo que se anotó solo (D-186) no lo anotaste tú
  } else if (id === "gasto") {
    (datos || []).forEach(m => { if (m && m.type === "gasto" && (!c.categoria || m.category === c.categoria)) sumar(m.date, { n: 1 }); });
  }
  return out;
}

// La medida que usa un hábito: los Sí/No y Evitar cuentan si hubo algo; un
// Medible o Tiempo suma su medida (Tiempo = minutos).
function medidaDe(h) {
  const c = h.vinculoCfg || {};
  if (h.tipo === "tiempo") return "min";
  if (h.tipo === "medible") return c.medida && c.medida !== "n" ? c.medida : "n";
  return "n";
}
// Lo que vale un día para el hábito (0 = nada).
function valorDia(h, agg) {
  if (!agg) return 0;
  const v = num(agg[medidaDe(h)]);
  return h.tipo === "sino" || h.tipo === "evitar" ? (v > 0 ? 1 : 0) : r1(v);
}
// El registro automático de un día (sin la hora).
function registro(h, v) {
  if (!(v > 0)) return null;
  if (h.tipo === "evitar") return { e: "recaida", auto: { f: h.vinculo, v } };
  if (h.tipo === "medible" || h.tipo === "tiempo") return { v, auto: { f: h.vinculo, v } };
  return { e: "hecho", auto: { f: h.vinculo, v } };
}
const esAuto = r => !!(r && r.auto && typeof r.auto === "object");
const igual = (a, b) => a.e === b.e && num(a.v) === num(b.v) && a.auto.v === b.auto.v && a.auto.f === b.auto.f;

// Qué escribir en un hábito. h: hábito (normalizado o crudo, con vinculo,
// vinculoCfg, tipo, inicio, vinculoDesde); agg: porDia de su fuente;
// crudos: registros tal como están en Firestore; opciones: { hoy, ahora,
// servidor (datos completos: se puede deshacer), desde (para rellenar) }.
// Devuelve { poner: { fecha: registro }, quitar: [fechas] }.
function plan(h, agg, crudos, opciones) {
  const o = Object.assign({ servidor: true }, opciones);
  const regs = crudos || {};
  const desde = o.desde || h.vinculoDesde || h.inicio || o.hoy;
  const hasta = o.hoy;
  const poner = {}, quitar = [];
  if (!h.vinculo || !fuente(h.vinculo) || fuente(h.vinculo).soloEvento || h.archivado) return { poner, quitar };
  const fechas = new Set(Object.keys(agg || {}).filter(f => f >= desde && f <= hasta));
  Object.keys(regs).forEach(f => { if (f >= desde && f <= hasta && esAuto(regs[f])) fechas.add(f); });
  Array.from(fechas).sort().forEach(f => {
    const actual = regs[f];
    if (actual && !esAuto(actual)) return; // lo manual manda
    const nuevo = registro(h, valorDia(h, agg && agg[f]));
    if (!nuevo) { if (actual && o.servidor) quitar.push(f); return; }
    if (actual && igual(actual, nuevo)) return;
    // Conserva la hora del primer marcado (el XP depende de ella).
    poner[f] = Object.assign(nuevo, { t: actual && actual.t ? actual.t : o.ahora });
    if (actual && actual.n) poner[f].n = actual.n;
  });
  return { poner, quitar };
}

// Días del historial que se pueden rellenar al vincular (antes del vínculo,
// sin registro). maxDias: hasta cuántos días atrás.
function rellenables(h, agg, crudos, hoy, maxDias) {
  const regs = crudos || {};
  const limite = (() => { const [y, m, d] = hoy.split("-").map(Number); const x = new Date(y, m - 1, d - (maxDias || 365)); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`; })();
  return Object.keys(agg || {}).filter(f => f >= limite && f < hoy && !regs[f] && valorDia(h, agg[f]) > 0).sort();
}

// Hábitos sin vínculo cuyo nombre dice claramente de qué módulo son
// ("Correr", "Salir a trotar", "Leer 30 páginas", "Leer la Biblia"…): se
// ofrece que se marquen solos con un toque (pedido del dueño, 2026-11-06:
// "¿por qué correr no se marca solo cuando voy a correr?"). El orden
// importa: "Leer la Biblia" es Biblia, no Libros.
const PISTAS = [
  ["biblia", /\b(biblia|versicul\w*|devocional|evangelio|salmos?)\b/],
  ["running", /\b(correr|corro|trotar|trote|running|run|jogging|footing)\b/],
  ["bicicleta", /\b(bici|bicicleta|ciclismo|pedalear|rodar en bici)\b/],
  ["movilidad", /\b(movilidad|estirar|estiramientos?|elongar|elongacion|flexibilidad)\b/],
  ["libros", /\b(leer|lectura|libros?|paginas)\b/],
  ["gimnasio", /\b(gimnasio|gym|pesas|entrenar|entreno|musculacion)\b/]
];
const sinTildes = s => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
// h: hábito normalizado (con name, tipo, unidad, vinculo, archivado).
// → { fuente, cfg: { medida, rutina, categoria } } o null.
function sugerirVinculo(h) {
  if (!h || h.vinculo || h.archivado || h.tipo === "evitar" || h.especial || h.id === "scalping") return null;
  const n = sinTildes(h.name);
  const pista = PISTAS.find(p => p[1].test(n));
  if (!pista) return null;
  const def = fuente(pista[0]);
  const tiene = m => def.medidas.some(x => x[0] === m);
  if (h.tipo === "tiempo" && !def.soloEvento && !tiene("min")) return null;
  let medida = null;
  if (h.tipo === "medible") {
    const u = sinTildes(h.unidad);
    medida = /\bkm|kilometro/.test(u) && tiene("km") ? "km" : /\bmin/.test(u) && tiene("min") ? "min" : /pag/.test(u) && tiene("paginas") ? "paginas" : "n";
  }
  return { fuente: def.id, cfg: { medida, rutina: null, categoria: null } };
}

return { FUENTES, fuente, porDia, medidaDe, valorDia, registro, esAuto, plan, rellenables, sugerirVinculo };
});
