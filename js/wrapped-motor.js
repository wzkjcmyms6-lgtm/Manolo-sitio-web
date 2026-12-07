// ---------- El Wrapped de Manolo: lo divertido de "Tu año" (D-173) ----------
// Sin pantalla (UMD; pruebas en tests/wrapped-motor.test.js). Con los mismos
// datos de "Tu año" (js/resumen-fuentes.js) arma: las adivinanzas (3
// opciones antes de ver un número), "Tu relación con…" (una etiqueta por área
// según tu constancia), lo primero de tu año, tu mejor día, la rareza de las
// cartas, los recibos (un ranking en forma de ticket), tu tipo del año y tu
// año contado como un libro (título y capítulos, con reglas). Pedido del
// dueño (2026-12-06): el prompt de docs/WRAPPED_PROMPT.md.
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory(require("./resumen-motor.js"));
  else root.WrappedMotor = factory(root.ResumenMotor);
})(typeof self !== "undefined" ? self : this, function (R) {
"use strict";

const num = v => (Number.isFinite(Number(v)) ? Number(v) : 0);
const pad = n => String(n).padStart(2, "0");
const mayus = s => String(s || "").replace(/^./, c => c.toUpperCase());
// Las áreas, con su nombre y el orden en que se cuentan (también para empates).
const AREAS = [
  ["habitos", "Hábitos"], ["gimnasio", "Gimnasio"], ["running", "Running"], ["bici", "Bici"], ["movilidad", "Movilidad"],
  ["libros", "Libros"], ["biblia", "Biblia"], ["perfumes", "Perfumes"], ["ropa", "Ropa"], ["lugares", "Lugares"],
  ["manana", "Mi mañana"], ["finanzas", "Finanzas"], ["inversiones", "Inversiones"]
];
const NOMBRE = Object.fromEntries(AREAS);
const ORDEN = Object.fromEntries(AREAS.map(([id], i) => [id, i]));
const diaSemana = f => new Date(Date.UTC(Number(f.slice(0, 4)), Number(f.slice(5, 7)) - 1, Number(f.slice(8, 10)))).getUTCDay();
const mes = f => Number(String(f).slice(5, 7));
const fechaCorta = f => `${Number(f.slice(8, 10))} de ${R.MESES_LARGOS[mes(f) - 1]}`;

// ---- Azar con semilla (las mismas opciones cada vez que lo abres) ----
function hash(s) {
  let h = 2166136261;
  for (const ch of String(s)) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function azar(semilla) {
  let a = hash(semilla) || 1;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---- Adivina ----
// valor: el número de verdad (redondeado a entero, como las otras opciones:
// así ninguna "se nota"). → { opciones: [n, n, n] (de menor a mayor),
// correcta (su índice) } o null. Las falsas: de 15 a 30 % arriba o abajo
// (con números chicos, 1 a 3 más o menos), nunca iguales entre sí ni a la
// verdadera. A veces la verdadera es la menor, a veces la del medio y a veces
// la mayor.
function adivinanza(valor, clave) {
  const v = Math.round(num(valor));
  if (v < 1) return null;
  const rnd = azar(`${clave || ""}|${v}`);
  const p = 1;
  const red = x => Math.round(x);
  // 0: la verdadera es la menor · 1: la del medio · 2: la mayor (con 1, solo la menor).
  const forma = v === 1 ? 0 : Math.floor(rnd() * 3);
  const usados = new Set([v]);
  // Una falsa cerca de `factor`, corrida de a un paso hasta que no choque con otra.
  const falsa = (factor, dir) => {
    const st = v < 10 ? 1 : p;
    let x = v < 10 ? v + dir * (1 + Math.floor(rnd() * 2)) : red(v * factor);
    for (let k = 0; k < 60; k++) {
      if (dir < 0 && x < 1) return null;
      if (x >= 1 && !usados.has(x) && (dir < 0 ? x < v : x > v)) { usados.add(x); return x; }
      x += dir * st;
    }
    return null;
  };
  // Dos del mismo lado: una más cerca (15 a 22 %) y otra más lejos (23 a 30 %).
  const abajo = lejos => falsa(lejos ? 0.7 + rnd() * 0.07 : 0.78 + rnd() * 0.07, -1);
  const arriba = lejos => falsa(lejos ? 1.23 + rnd() * 0.07 : 1.15 + rnd() * 0.07, 1);
  let xs;
  if (forma === 0) xs = [arriba(false), arriba(true)];
  else if (forma === 1) xs = [abajo(rnd() < 0.5), arriba(rnd() < 0.5)];
  else xs = [abajo(false), abajo(true)];
  // Si abajo no hay lugar (números chicos), la que falta va arriba.
  xs = xs.map(x => (x == null ? arriba(true) : x));
  const opciones = [v].concat(xs).sort((a, b) => a - b);
  return { opciones, correcta: opciones.indexOf(v) };
}

// ---- Lo que pasó cada día, en todas las áreas ----
// d: lo de js/resumen-fuentes.js. → [{ fecha, area, texto }] entre desde y
// hasta, ordenado por fecha (y, el mismo día, por área).
function eventos(d, desde, hasta) {
  const x = d || {};
  const out = [];
  const dentro = f => R.fechaOk(f) && f >= desde && f <= hasta;
  const pon = (fecha, area, texto) => { if (dentro(fecha)) out.push({ fecha, area, texto }); };
  (x.running || []).forEach(e => pon(e.fecha, "running", num(e.km) > 0 ? `Corriste ${R.km(e.km)}` : "Saliste a correr"));
  (x.bici || []).forEach(e => pon(e.fecha, "bici", num(e.km) > 0 ? `Saliste en bici: ${R.km(e.km)}` : "Saliste en bici"));
  (x.gimnasio || []).forEach(e => pon(e.fecha, "gimnasio", `Entrenaste: ${e.nombre || "un entreno"}`));
  (x.movilidad || []).forEach(e => pon(e.fecha, "movilidad", `Hiciste movilidad: ${e.nombre || "una rutina"}`));
  (x.manana || []).forEach(e => pon(e.fecha, "manana", "Mediste tu mañana"));
  if (x.habitos) (x.habitos.lista || []).forEach(h => Object.keys(h.dias || {}).forEach(f => {
    if (h.dias[f] === 1) pon(f, "habitos", `Cumpliste «${h.emoji ? `${h.emoji} ` : ""}${h.nombre}»`);
  }));
  if (x.libros) {
    Object.keys(x.libros.dias || {}).forEach(f => { if (num(x.libros.dias[f]) > 0) pon(f, "libros", `Leíste ${R.plural(num(x.libros.dias[f]), "página", "páginas")}`); });
    (x.libros.terminados || []).forEach(t => pon(t.fecha, "libros", `Terminaste «${t.titulo}»`));
  }
  if (x.biblia) {
    const nombres = x.biblia.nombres || {};
    (x.biblia.caps || []).forEach(c => { const [l, cap] = String(c.clave).split("."); pon(c.fecha, "biblia", `Leíste ${nombres[l] || l}${cap ? ` ${cap}` : ""}`); });
    (x.biblia.vers || []).forEach(v => pon(v.fecha, "biblia", `Guardaste ${v.cita || "un versículo"}`));
  }
  if (x.finanzas) {
    const cats = x.finanzas.cats || {};
    (x.finanzas.movs || []).forEach(m => pon(m.fecha, "finanzas", m.tipo === "ingreso" ? "Anotaste un ingreso" : `Anotaste un gasto${cats[m.cat] ? ` en ${cats[m.cat]}` : ""}`));
  }
  (x.lugares || []).forEach(l => (l.visitas || []).forEach(f => pon(f, "lugares", `Fuiste a ${l.nombre}`)));
  if (x.ropa) {
    const nombres = new Map((x.ropa.prendas || []).map(p => [p.id, p.nombre]));
    (x.ropa.usos || []).forEach(u => {
      const ns = (u.prendas || []).map(id => nombres.get(id)).filter(Boolean);
      pon(u.fecha, "ropa", ns.length ? `Te pusiste ${R.lista(ns.slice(0, 2))}` : "Anotaste lo que te pusiste");
    });
  }
  if (x.perfumes) {
    const nombres = new Map((x.perfumes.perfumes || []).map(p => [p.id, p.nombre]));
    (x.perfumes.usos || []).forEach(u => pon(u.fecha, "perfumes", `Te pusiste ${nombres.get(u.perfumeId) || "un perfume"}`));
  }
  if (x.inversiones) {
    (x.inversiones.movs || []).forEach(m => pon(m.fecha, "inversiones", m.tipo === "compra" && m.ticker ? `Compraste ${m.ticker}`
      : m.tipo === "dividendo" ? `Cobraste dividendos${m.ticker ? ` de ${m.ticker}` : ""}` : m.tipo === "fondeo" ? "Mandaste plata al broker" : "Anotaste algo en Inversiones"));
  }
  return out.sort((a, b) => a.fecha.localeCompare(b.fecha) || ORDEN[a.area] - ORDEN[b.area]);
}

// Lo primero que anotaste en el año → { fecha, area, nombre, texto } o null.
function primero(evs) {
  const e = (evs || [])[0];
  return e ? { fecha: e.fecha, area: e.area, nombre: NOMBRE[e.area] || e.area, texto: e.texto } : null;
}

// Tu mejor día: el de más áreas distintas (si empatan, más cosas; si no, el
// primero). → { fecha, areas, n, cosas: [texto] (una por área, hasta 5) } o null.
function mejorDia(evs) {
  const dias = new Map();
  (evs || []).forEach(e => {
    let d = dias.get(e.fecha);
    if (!d) { d = { fecha: e.fecha, areas: new Map(), n: 0 }; dias.set(e.fecha, d); }
    d.n++;
    if (!d.areas.has(e.area)) d.areas.set(e.area, e.texto);
  });
  let mejor = null;
  dias.forEach(d => { if (!mejor || d.areas.size > mejor.areas.size || (d.areas.size === mejor.areas.size && d.n > mejor.n)) mejor = d; });
  if (!mejor || mejor.areas.size < 2) return null;
  return { fecha: mejor.fecha, areas: mejor.areas.size, n: mejor.n, cosas: Array.from(mejor.areas.values()).slice(0, 5) };
}

// ---- Tu relación con… ----
// fechas: los días con algo en esa área ese año (sin repetir); antes: si ya
// tenía algo de años anteriores; desde/hasta: el año. → { id, etiqueta, porque, meses, total, dias }.
const EMOJI_RELACION = { inseparables: "💞", seria: "💍", recien: "🌱", verano: "☀️", findes: "📅", complicado: "🌀", aveces: "👋" };
const ETIQUETAS = {
  inseparables: "Inseparables", seria: "Relación seria", recien: "Recién se conocen", verano: "Amor de verano",
  findes: "Nos vemos los fines de semana", complicado: "Es complicado", aveces: "Se ven de vez en cuando"
};
function relacion(fechas, o) {
  const op = o || {};
  const fs = Array.from(new Set((fechas || []).filter(R.fechaOk))).sort();
  if (!fs.length) return null;
  const total = Math.max(1, mes(op.hasta || fs[fs.length - 1]) - mes(op.desde || fs[0]) + 1);
  const porMes = new Map();
  fs.forEach(f => porMes.set(mes(f), (porMes.get(mes(f)) || 0) + 1));
  const meses = porMes.size;
  let racha = 0, seguidos = 0, pausas = 0;
  fs.forEach((f, i) => {
    const gap = i ? R.diasEntre(fs[i - 1], f) : 0;
    seguidos = i && gap === 1 ? seguidos + 1 : 1;
    racha = Math.max(racha, seguidos);
    if (gap > 30) pausas++;
  });
  const base = { meses, total, dias: fs.length, racha };
  const r = (id, porque) => Object.assign({ id, etiqueta: ETIQUETAS[id], porque }, base);
  const deMeses = `${meses} de ${total} ${total === 1 ? "mes" : "meses"}`;
  if (racha >= 30) return r("inseparables", `${racha} días seguidos`);
  if (total >= 3 && meses / total >= 11 / 12) return r("inseparables", deMeses);
  if (total >= 3 && meses / total >= 0.75) return r("seria", deMeses);
  if (!op.antes && fs[0] > `${String(op.desde || fs[0]).slice(0, 4)}-01-31`) return r("recien", `empezaste en ${R.MESES_LARGOS[mes(fs[0]) - 1]}`);
  // El 70 % o más en 3 meses seguidos (o menos).
  if (fs.length >= 5 && total >= 4) {
    let mejor = null;
    for (let m = 1; m <= 12; m++) {
      const n = (porMes.get(m) || 0) + (porMes.get(m + 1) || 0) + (porMes.get(m + 2) || 0);
      if (!mejor || n > mejor.n) mejor = { m, n };
    }
    if (mejor.n / fs.length >= 0.7) {
      const usados = [mejor.m, mejor.m + 1, mejor.m + 2].filter(m => porMes.get(m));
      const a = R.MESES_LARGOS[usados[0] - 1], b = R.MESES_LARGOS[usados[usados.length - 1] - 1];
      return r("verano", usados.length > 1 ? `casi todo entre ${a} y ${b}` : `casi todo en ${a}`);
    }
  }
  const findes = fs.filter(f => [0, 6].includes(diaSemana(f))).length;
  if (fs.length >= 5 && findes / fs.length >= 0.6) return r("findes", `el ${Math.round((findes / fs.length) * 100)} % de tus días, sábado o domingo`);
  if (pausas >= 4) return r("complicado", `${pausas} pausas de más de un mes`);
  return r("aveces", deMeses);
}
// Todas las áreas con 3 días o más ese año (las de más días primero).
function relaciones(d, desde, hasta) {
  const evs = eventos(d, desde, hasta);
  const antes = new Set(eventos(d, "0000-01-01", R.sumar(desde, -1)).map(e => e.area));
  const por = {};
  evs.forEach(e => { (por[e.area] = por[e.area] || []).push(e.fecha); });
  return Object.keys(por).map(area => {
    const r = relacion(por[area], { desde, hasta, antes: antes.has(area) });
    return r && r.dias >= 3 ? Object.assign({ area, nombre: NOMBRE[area] || area }, r) : null;
  }).filter(Boolean).sort((a, b) => b.dias - a.dias || ORDEN[a.area] - ORDEN[b.area]);
}

// ---- La rareza de una carta: según cuántas veces (o la calificación) ----
const RAREZAS = { legendaria: "Legendaria", especial: "Especial", comun: "Común" };
const EMOJI_RAREZA = { legendaria: "🌟", especial: "💎", comun: "🔹" };
function rareza(veces, o) {
  const op = o || {};
  const n = num(veces);
  const id = op.estrellas != null ? (op.estrellas >= 5 ? "legendaria" : op.estrellas >= 4 ? "especial" : "comun")
    : n >= (op.legendaria || 30) ? "legendaria" : n >= (op.especial || 10) ? "especial" : "comun";
  return { id, nombre: RAREZAS[id], emoji: EMOJI_RAREZA[id] };
}

// ---- Tu tipo del año ----
// rel: relaciones(). Si sostuviste 5 áreas o más (medio año o más), eres
// "Todoterreno"; si no, el tipo de tu área más constante.
const TIPOS = {
  atleta: { nombre: "Atleta constante", emoji: "💪", areas: ["gimnasio", "running", "bici", "movilidad"] },
  lector: { nombre: "Lector de fondo", emoji: "📚", areas: ["libros", "biblia"] },
  constante: { nombre: "Constante de hierro", emoji: "🔥", areas: ["habitos"] },
  madrugador: { nombre: "Madrugador de hierro", emoji: "🌅", areas: ["manana"] },
  estratega: { nombre: "Estratega del ahorro", emoji: "📈", areas: ["finanzas", "inversiones"] },
  aromas: { nombre: "Coleccionista de aromas", emoji: "✨", areas: ["perfumes"] },
  estilo: { nombre: "Con estilo propio", emoji: "👕", areas: ["ropa"] },
  explorador: { nombre: "Explorador", emoji: "🧭", areas: ["lugares"] },
  todoterreno: { nombre: "Todoterreno", emoji: "⭐", areas: [] }
};
function tipoDelAnio(rel) {
  const xs = (rel || []).slice().sort((a, b) => b.meses / b.total - a.meses / a.total || b.dias - a.dias || ORDEN[a.area] - ORDEN[b.area]);
  if (!xs.length) return null;
  const fuertes = xs.filter(x => x.total >= 3 && x.meses / x.total >= 0.5);
  if (fuertes.length >= 5) {
    const nombres = fuertes.slice(0, 4).map(x => x.nombre).concat(fuertes.length > 5 ? [`${fuertes.length - 4} más`] : fuertes.slice(4).map(x => x.nombre));
    return Object.assign({ id: "todoterreno" }, TIPOS.todoterreno, { porque: `Sostuviste ${fuertes.length} áreas más de medio año: ${R.lista(nombres)}.` });
  }
  const top = xs[0];
  const id = Object.keys(TIPOS).find(k => TIPOS[k].areas.includes(top.area)) || "todoterreno";
  const segundo = xs[1];
  const de = x => `${x.nombre} (${x.meses} de ${x.total} ${x.total === 1 ? "mes" : "meses"})`;
  return Object.assign({ id }, TIPOS[id], { porque: `Lo que más sostuviste: ${de(top)}${segundo ? ` y ${de(segundo)}` : ""}.` });
}

// ---- Tu año como un libro (con reglas) ----
// y: ResumenAnio.anio(); d: los datos; rel: relaciones(). → { titulo, capitulos: [{ titulo, texto }] }
const FRASES = {
  running: s => `los ${R.miles(Math.round(s.km))} km corriendo`,
  bici: s => `los ${R.miles(Math.round(s.km))} km en bici`,
  gimnasio: s => `los ${R.miles(s.n)} entrenos`,
  libros: s => (s.terminados > 1 ? `los ${R.miles(s.terminados)} libros` : s.terminados === 1 ? "un buen libro" : "las páginas"),
  biblia: s => `los ${R.miles(s.capitulos)} capítulos`,
  habitos: s => (s.pct != null && s.pct >= 0.8 ? "los hábitos de hierro" : "los hábitos"),
  perfumes: s => (s.top ? `«${s.top.nombre}»` : "los perfumes"),
  ropa: () => "tu estilo",
  lugares: s => (s.nuevos ? `los ${R.miles(s.nuevos)} lugares nuevos` : "los lugares"),
  manana: () => "las mañanas",
  finanzas: () => "el ahorro",
  inversiones: () => "la inversión constante",
  movilidad: () => "la movilidad"
};
// Lo mínimo del año para que un área cuente en un capítulo.
const MINIMO = { running: 20, bici: 20, gimnasio: 6, biblia: 10, movilidad: 6, habitos: 20, perfumes: 6, lugares: 3 };
const TRIMESTRES = [[1, 3, "Enero a marzo"], [4, 6, "Abril a junio"], [7, 9, "Julio a septiembre"], [10, 12, "Octubre a diciembre"]];
function libroDelAnio(y, d, rel) {
  if (!y || !y.secciones) return null;
  const S = y.secciones;
  const areas = (rel || []).map(r => r.area).filter(a => S[a] && FRASES[a]);
  if (!areas.length) return null;
  const f1 = FRASES[areas[0]](S[areas[0]]), f2 = areas[1] ? FRASES[areas[1]](S[areas[1]]) : "";
  const titulo = `El año de ${f1}${f2 ? ` y ${f2}` : ""}`;
  const a = y.anio, hasta = y.hasta;
  const capitulos = [];
  TRIMESTRES.forEach(([m1, m2, nombre]) => {
    const ini = `${a}-${pad(m1)}-01`;
    if (ini > hasta) return;
    const finT = `${a}-${pad(m2)}-${pad(new Date(Date.UTC(a, m2, 0)).getUTCDate())}`;
    const p = R.periodo(d, ini, finT < hasta ? finT : hasta);
    const lo = [];
    // Lo que más pesó ese trimestre: la parte del año que pasó ahí, por su
    // tamaño (así 2 rutinas sueltas no ganan a 120 km). Un área con muy poco
    // en todo el año no entra.
    const pesar = (area, v, total, texto) => { if (v > 0 && total >= (MINIMO[area] || 1) && texto) lo.push({ area, peso: (v / total) * Math.log(1 + v), texto }); };
    if (p.running && S.running) pesar("running", p.running.km, S.running.km, `${R.km(p.running.km)} corriendo`);
    if (p.bici && S.bici) pesar("bici", p.bici.km, S.bici.km, `${R.km(p.bici.km)} en bici`);
    if (p.gimnasio && S.gimnasio) pesar("gimnasio", p.gimnasio.n, S.gimnasio.n, R.plural(p.gimnasio.n, "entreno", "entrenos"));
    if (p.libros && S.libros) {
      const t = p.libros.terminados;
      const v = t.length + p.libros.paginas / 1000, total = (S.libros.terminados || 0) + (S.libros.paginas || 0) / 1000;
      if (S.libros.terminados || S.libros.paginas >= 300) pesar("libros", v, total,
        t.length === 1 ? `terminaste «${t[0].titulo}»` : t.length > 1 ? `terminaste ${t.length} libros` : `${R.plural(p.libros.paginas, "página", "páginas")} leídas`);
    }
    if (p.biblia && S.biblia) pesar("biblia", p.biblia.caps, S.biblia.capitulos, `${R.plural(p.biblia.caps, "capítulo", "capítulos")} de la Biblia`);
    if (p.movilidad && S.movilidad) pesar("movilidad", p.movilidad.n, S.movilidad.n, R.plural(p.movilidad.n, "rutina de movilidad", "rutinas de movilidad"));
    if (p.habitos && S.habitos && p.habitos.pct != null) pesar("habitos", p.habitos.h, S.habitos.cumplidos, `el ${R.pct(p.habitos.pct)} de tus hábitos`);
    if (d && d.perfumes && S.perfumes) {
      const us = (d.perfumes.usos || []).filter(u => u.fecha >= ini && u.fecha <= finT);
      pesar("perfumes", us.length, S.perfumes.n, R.plural(us.length, "vez con perfume", "veces con perfume"));
    }
    if (p.lugares && S.lugares) pesar("lugares", p.lugares.nuevos.length, S.lugares.nuevos, R.plural(p.lugares.nuevos.length, "lugar nuevo", "lugares nuevos"));
    const top = lo.sort((u, v) => v.peso - u.peso || ORDEN[u.area] - ORDEN[v.area]).slice(0, 2);
    if (!top.length) return;
    capitulos.push({ titulo: `Capítulo ${capitulos.length + 1} · ${nombre}`, texto: `${mayus(R.lista(top.map(t => t.texto)))}.` });
  });
  return { titulo, capitulos };
}

// ---- Tu año como un libro, con la IA (D-174): solo cifras ----
// y: ResumenAnio.anio() (con wrapped.tipo); d: los datos. → { anio, completo,
// cifras: [texto], etapas: [{ nombre, cifras: [texto] }], tipo } o null.
// Nada de nombres, títulos de libros, comentarios ni montos: solo cuánto
// (el puente igual lo revisa antes de mandarlo a la IA).
function cifrasDe(p, d, ini, fin) {
  const c = [];
  if (p.running && p.running.km > 0) c.push(`${R.km(p.running.km)} corriendo`);
  if (p.bici && p.bici.km > 0) c.push(`${R.km(p.bici.km)} en bici`);
  if (p.gimnasio && p.gimnasio.n) c.push(R.plural(p.gimnasio.n, "entreno", "entrenos"));
  if (p.movilidad && p.movilidad.n) c.push(R.plural(p.movilidad.n, "rutina de movilidad", "rutinas de movilidad"));
  if (p.libros && p.libros.terminados.length) c.push(R.plural(p.libros.terminados.length, "libro terminado", "libros terminados"));
  if (p.libros && p.libros.paginas >= 1) c.push(R.plural(Math.round(p.libros.paginas), "página leída", "páginas leídas"));
  if (p.biblia && p.biblia.caps) c.push(R.plural(p.biblia.caps, "capítulo de la Biblia", "capítulos de la Biblia"));
  if (p.habitos && p.habitos.pct != null) c.push(`el ${R.pct(p.habitos.pct)} de tus hábitos cumplidos`);
  const usos = d && d.perfumes ? (d.perfumes.usos || []).filter(u => u.fecha >= ini && u.fecha <= fin).length : 0;
  if (usos) c.push(R.plural(usos, "vez con perfume", "veces con perfume"));
  if (p.lugares && p.lugares.nuevos.length) c.push(R.plural(p.lugares.nuevos.length, "lugar nuevo", "lugares nuevos"));
  return c.slice(0, 10);
}
function paraIA(y, d) {
  if (!y || !y.hayDatos || !y.hasta) return null;
  const a = y.anio, hasta = y.hasta;
  const etapas = [];
  TRIMESTRES.forEach(([m1, m2, nombre]) => {
    const ini = `${a}-${pad(m1)}-01`;
    if (ini > hasta) return;
    const finT = `${a}-${pad(m2)}-${pad(new Date(Date.UTC(a, m2, 0)).getUTCDate())}`, fin = finT < hasta ? finT : hasta;
    const c = cifrasDe(R.periodo(d, ini, fin), d, ini, fin);
    if (c.length) etapas.push({ nombre, cifras: c });
  });
  if (!etapas.length) return null;
  const ini = `${a}-01-01`;
  return { anio: a, completo: !!y.completo, cifras: cifrasDe(R.periodo(d, ini, hasta), d, ini, hasta), etapas, tipo: y.wrapped && y.wrapped.tipo ? y.wrapped.tipo.nombre : "" };
}

// ---- Los recibos (un ranking en forma de ticket) ----
// → { id, titulo, items: [{ nombre, valor }], total: { nombre, valor }, privado? }
function recibo(id, titulo, items, total, extra) {
  return Object.assign({ id, titulo, items: items.slice(0, 8), mas: Math.max(0, items.length - 8), total }, extra || {});
}

// ---- La máquina del tiempo: cómo cambiaste año a año ----
// d: los datos; anios: los años con datos; hasta: el último día que cuenta.
// → { anios: [n] (del más viejo al más nuevo, hasta 4), filas: [{ nombre, valores: [texto] }] } o null.
function maquina(d, anios, hasta) {
  const xs = (anios || []).slice().sort((a, b) => a - b).slice(-4);
  if (xs.length < 2) return null;
  const per = xs.map(a => R.periodo(d, `${a}-01-01`, `${a}-12-31` < hasta ? `${a}-12-31` : hasta));
  const filas = [];
  const fila = (nombre, fn, fmt) => {
    const vs = per.map(fn);
    if (vs.filter(v => v != null && v > 0).length >= 2) filas.push({ nombre, valores: vs.map(v => (v == null ? "—" : fmt(v))) });
  };
  fila("Km corriendo", p => (p.running ? p.running.km : null), v => R.dec1(v));
  fila("Km en bici", p => (p.bici ? p.bici.km : null), v => R.dec1(v));
  fila("Entrenos", p => (p.gimnasio ? p.gimnasio.n : null), v => R.miles(v));
  fila("Libros", p => (p.libros ? p.libros.terminados.length : null), v => R.miles(v));
  fila("Capítulos de la Biblia", p => (p.biblia ? p.biblia.caps : null), v => R.miles(v));
  fila("Hábitos cumplidos", p => (p.habitos && p.habitos.pct != null ? p.habitos.pct : null), v => R.pct(v));
  fila("Ahorro", p => (p.finanzas && p.finanzas.ingreso > 0 ? Math.max(0, (p.finanzas.ingreso - p.finanzas.gasto) / p.finanzas.ingreso) : null), v => R.pct(v));
  return filas.length ? { anios: xs, filas: filas.slice(0, 6) } : null;
}

return { AREAS, NOMBRE, ETIQUETAS, EMOJI_RELACION, TIPOS, RAREZAS, paraIA, hash, azar, adivinanza, eventos, primero, mejorDia, relacion, relaciones, rareza, tipoDelAnio, libroDelAnio, recibo, maquina, fechaCorta };
});
