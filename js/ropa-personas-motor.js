// ---------- Ropa: personas que me inspiran, la lógica (sin pantalla, D-182) ----------
// Pedido del dueño (2026-12-22): que la IA de la ropa tenga la influencia de
// las personas que le gusta cómo se visten. Cada una (users/{uid}/ropa_personas)
// tiene su nombre, sus fotos si hizo falta (en el teléfono) y cómo se viste:
// un resumen, sus claves, sus colores y las prendas que suele llevar. Aquí:
//   normalizar(id, d) · estiloDe(x)  → lo guardado y lo que dijo la IA, limpio
//   elegir(ids, personas)            → a quién parecerse hoy: "El mío", una o
//                                      una mezcla (con el tuyo o sin él)
//   paraIA(personas, dicho)          → lo que va al puente
//   puntos(personas, ropero)         → cuánto es "de su estilo" cada prenda
//                                      tuya (para armar sin IA)
//   idea(prendas, personas)          → de quién sale un outfit armado con reglas
//   comparar(persona, ropero)        → lo que suele llevar: qué tienes y qué no
// Siempre con tu ropa. De las fotos, solo la ropa (nunca quién es ni cómo es).
// Pruebas: tests/ropa-personas-motor.test.js.
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory(require("./ropa-motor.js"), require("./ropa-insp-motor.js"));
  else root.RopaPersonasMotor = factory(root.RopaMotor, root.RopaInspMotor);
})(typeof self !== "undefined" ? self : this, function (M, I) {
"use strict";

const MIO = "mio";                 // "El mío": tu estilo de siempre
const MAX_PERSONAS = 12, MAX_FOTOS = 4, MAX_MEZCLA = 4;
const FUENTES = ["nombre", "fotos", "texto"];
const texto = (v, max) => String(v == null ? "" : v).replace(/\s+/g, " ").trim().slice(0, max || 80);
const obj = x => (x && typeof x === "object" && !Array.isArray(x) ? x : {});
const textos = (v, n, max) => (Array.isArray(v) ? v : []).map(t => M.mayus(texto(t, max))).filter((t, i, a) => t && a.findIndex(o => M.plano(o) === M.plano(t)) === i).slice(0, n);
const lista = (v, validos, max) => (Array.isArray(v) ? v : []).filter((x, i, a) => validos.includes(x) && a.indexOf(x) === i).slice(0, max);
const num = v => (typeof v === "number" && isFinite(v) && v > 0 ? v : 0);
const fechaOk = f => typeof f === "string" && /^\d{4}-\d{2}-\d{2}$/.test(f);

// Cómo se viste (lo que dijo la IA, o lo guardado) → limpio.
function estiloDe(x) {
  const o = obj(x), f = Math.round(Number(o.formalidad));
  return {
    conoce: o.conoce !== false, quien: M.mayus(texto(o.quien, 80)), resumen: M.mayus(texto(o.resumen, 600)),
    claves: textos(o.claves, 6, 50), colores: lista(o.colores, M.COLORES.map(c => c.id), 6),
    prendas: I.analisis({ prendas: Array.isArray(o.prendas) ? o.prendas : [] }).prendas,
    estilo: lista(o.estilo, M.ESTILOS.map(e => e[0]), 3), formalidad: f >= 1 && f <= 5 ? f : null, consejos: textos(o.consejos, 3, 140)
  };
}
// Lo guardado → una persona completa (o null si no tiene nombre).
function normalizar(id, d) {
  const x = obj(d), nombre = M.mayusCada(texto(x.nombre, 50));
  if (!nombre) return null;
  return Object.assign({ id, nombre, fuente: FUENTES.includes(x.fuente) ? x.fuente : "nombre" }, estiloDe(x), {
    fotos: (Array.isArray(x.fotos) ? x.fotos : []).filter(f => f && typeof f.id === "string" && f.id).slice(0, MAX_FOTOS).map(f => ({ id: f.id, mini: typeof f.mini === "string" ? f.mini : "", ancho: f.ancho || 0, alto: f.alto || 0 })),
    corregido: x.corregido === true, fecha: fechaOk(x.fecha) ? x.fecha : "", creado: num(x.creado), editado: num(x.editado)
  });
}
// En el orden en que las agregaste.
const ordenar = xs => xs.slice().sort((a, b) => a.creado - b.creado || (a.id < b.id ? -1 : 1));
// ¿Ya se sabe cómo se viste? (si no, no se puede elegir)
const lista_ = p => !!(p && p.resumen);
// "David Beckham" → "DB"; "Zendaya" → "Z" (para el círculo sin foto).
const iniciales = nombre => texto(nombre, 50).split(" ").filter(w => /^\p{Lu}/u.test(w)).slice(0, 2).map(w => w[0]).join("") || texto(nombre, 1).toUpperCase() || "?";
const enLista = xs => (xs.length < 2 ? xs[0] || "" : `${xs.slice(0, -1).join(", ")} ${/^h?i(?!e)/i.test(M.plano(xs[xs.length - 1])) ? "e" : "y"} ${xs[xs.length - 1]}`);

// ---- A quién parecerse ----
// ids: lo elegido (se recuerda en el teléfono); las que ya no están no cuentan.
// → { ids, mio, personas, mezcla, nombre, clave }. Sin nada: "El mío".
function elegir(ids, personas) {
  const tuyas = new Map((personas || []).filter(lista_).map(p => [p.id, p]));
  const van = [...new Set(Array.isArray(ids) ? ids : [])].filter(id => id === MIO || tuyas.has(id)).slice(0, MAX_MEZCLA);
  const gente = van.filter(id => id !== MIO).map(id => tuyas.get(id));
  if (!gente.length) return { ids: [], mio: true, personas: [], mezcla: false, nombre: "El mío", clave: "" };
  const mio = van.includes(MIO), mezcla = van.length > 1;
  return { ids: van, mio, personas: gente, mezcla, nombre: mezcla ? enLista((mio ? ["el mío"] : []).concat(gente.map(p => p.nombre))).replace(/^e/, "E") : gente[0].nombre, clave: van.slice().sort().join("+") };
}

// ---- Lo que va al puente ----
// El nombre, solo si es alguien conocido (lo agregaste por su nombre). El de un
// amigo no se manda; para entenderte ("vísteme como Carlos"), va lo que tú
// mismo escribiste de él. dicho: lo que escribiste en esa conversación.
const palabras = t => M.plano(t).split(/[^\p{L}\p{N}]+/u).filter(Boolean);
function loDicho(nombre, dicho) {
  const ya = new Set(palabras(dicho));
  return nombre.split(" ").filter(w => /^\p{Lu}/u.test(w) && palabras(w).every(x => ya.has(x))).join(" ");
}
const paraIA = (personas, dicho) => (personas || []).filter(lista_).slice(0, MAX_PERSONAS).map(p => ({
  id: p.id, nombre: p.fuente === "nombre" ? p.nombre : loDicho(p.nombre, dicho), resumen: p.resumen, claves: p.claves.slice(), colores: p.colores.slice(),
  prendas: p.prendas.map(v => ({ grupo: v.grupo, tipo: v.tipo, colores: v.colores.slice(), detalle: v.detalle })), formalidad: p.formalidad, consejos: p.consejos.slice()
}));

// ---- Cuánto es de su estilo cada prenda tuya ----
const fam = id => (M.COLOR[id] ? M.COLOR[id].fam : id);
const VALE = { igual: 1.6, parecida: 1.2, reemplazo: 0.3 };
function puntosDe(persona, p) {
  let s = 0;
  persona.prendas.forEach(v => { s = Math.max(s, VALE[I.cuanto(I.parecido(v, p))] || 0); });
  const c = p.colores[0];
  if (c && persona.colores.some(x => fam(x) === fam(c.id))) s += 0.5;
  s += Math.min(2, p.estilo.filter(e => persona.estilo.includes(e)).length) * 0.3;
  if (persona.formalidad && p.formalidad) s -= Math.max(0, Math.abs(persona.formalidad - p.formalidad) - 1) * 0.25;
  return Math.round(s * 100) / 100;
}
// En una mezcla, a cada prenda le vale la persona a la que más se parece.
function puntos(personas, ropero) {
  const m = new Map();
  if (!(personas || []).length) return m;
  (ropero || []).forEach(p => m.set(p.id, Math.max(...personas.map(x => puntosDe(x, p)))));
  return m;
}
// De quién sale un outfit armado con reglas, y por qué: las prendas que son
// de las que suele llevar; si no hay, sus colores. En una mezcla, la persona (o
// las dos) que más puso. → { personas [ids], idea }
function idea(prendas, personas) {
  const gente = (personas || []).filter(lista_), ropa = (prendas || []).filter(p => p.grupo !== "accesorios");
  if (!gente.length || !ropa.length) return { personas: [], idea: "" };
  const de = gente.map(x => {
    const suyas = ropa.filter(p => x.prendas.some(v => ["igual", "parecida"].includes(I.cuanto(I.parecido(v, p)))));
    return { x, suyas, colores: ropa.filter(p => p.colores[0] && x.colores.some(c => fam(c) === fam(p.colores[0].id))).length, s: ropa.reduce((t, p) => t + puntosDe(x, p), 0) };
  }).sort((a, b) => b.suyas.length - a.suyas.length || b.s - a.s);
  const uno = de[0], otro = de.slice(1).find(o => o.suyas.some(p => !uno.suyas.includes(p)));
  const van = otro ? [uno, otro] : [uno];
  const suyas = [...new Set(van.flatMap(o => o.suyas))].slice(0, 3);
  const nombres = M.mayus(enLista(suyas.map(p => M.tuPrenda(p)))), son = suyas.length > 1 || /^Tus /.test(nombres) ? "son" : "es";
  const t = nombres ? `${nombres} ${son} de lo que suele${van.length > 1 ? "n" : ""} llevar.`
    : uno.colores >= 2 ? "Con los colores que suele llevar." : "Lo más cercano a su estilo con tu ropa.";
  return { personas: van.map(o => o.x.id), idea: t };
}

// ---- Lo que suele llevar, contra tu ropero ----
// Cada prenda suya con la tuya que más se parece: "si" (igual o parecida),
// "casi" (algo del mismo papel en otro color) o "no" (te falta).
// → { filas: [{ grupo, tipo, colores, nombre, hay, id }], tienes, total }
function comparar(persona, ropero) {
  const r = I.armarLocal({ prendas: persona.prendas }, ropero);
  const por = new Map(r.prendas.map(x => [x.pin - 1, x]));
  const filas = persona.prendas.map((v, k) => {
    const x = por.get(k);
    return { grupo: v.grupo, tipo: v.tipo, colores: v.colores.slice(), nombre: I.nombreVista(v), hay: !x ? "no" : x.parecido === "reemplazo" ? "casi" : "si", id: x ? x.id : "" };
  });
  return { filas, tienes: filas.filter(f => f.hay === "si").length, total: filas.length };
}
const frase = c => (!c.total ? "" : c.tienes === c.total ? `Tienes ${c.total === 1 ? "lo" : "todo lo"} que suele llevar.` : c.tienes ? `Tienes ${c.tienes} de ${c.total} prendas de las que suele llevar.` : "Todavía no tienes nada de lo que suele llevar.");

return { MIO, MAX_PERSONAS, MAX_FOTOS, MAX_MEZCLA, estiloDe, normalizar, ordenar, lista: lista_, iniciales, enLista, elegir, paraIA, puntosDe, puntos, idea, comparar, frase };
});
