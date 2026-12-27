// ---------- Fotos de progreso (lógica, sin pantalla) ----------
// Pedido del dueño (2026-12-27): una parte en Ejercicio para subir fotos y
// seguir cómo va cambiando. Aquí: los días con sus fotos por pose, el antes y
// el ahora, cuánto pasó y qué entrenaste entre dos fotos, el encuadre (para que
// calcen al comparar), la fecha que trae cada foto, dónde va cada una al subir
// varias y cuándo toca la próxima. D-190, docs/FOTOS_PROGRESO.md.
// Un día (users/{uid}/ej_fotos/{AAAA-MM-DD}):
//   { v: 1, nota, fotos: { id: { pose, mini, ancho, alto, ajuste, creado } } }
// Pruebas: tests/ej-fotos-motor.test.js.
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory(require("./ej-historial.js"));
  else root.EjFotosMotor = factory(root.EjHistorial);
})(typeof self !== "undefined" ? self : this, function (H) {
"use strict";

// voz: lo que dice la cámara antes de cada una.
const POSES = [
  { id: "frente", nombre: "Frente", voz: "De frente", como: "De frente, brazos sueltos" },
  { id: "lado", nombre: "Lado", voz: "Ahora, de lado", como: "De lado, siempre el mismo" },
  { id: "espalda", nombre: "Espalda", voz: "Ahora, de espalda", como: "De espalda, brazos sueltos" },
  { id: "otra", nombre: "Otra", voz: "Otra pose", como: "La que quieras" }
];
const PRINCIPALES = ["frente", "lado", "espalda"];
const POSE = Object.fromEntries(POSES.map((p, i) => [p.id, Object.assign({ orden: i }, p)]));
const pose = id => (POSE[id] ? id : "otra");

const MARCO = 3 / 4;            // ancho ÷ alto con que se ven todas
const LADO = 1440;              // la foto que se guarda (px del lado mayor)
const LIMITE = 700000;          // caracteres de la foto en la nube (un documento: menos de 1 MB)
const CALIDADES = [0.82, 0.74, 0.66, 0.56];
const CADA = [14, 28, 42];      // cada cuántos días recordar
const CADA_DEFECTO = 28;

// ---- Fechas (AAAA-MM-DD, sin horas) ----
const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
function fechaOk(f) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(f || ""));
  if (!m || Number(m[1]) < 1950) return false;
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  return d.getUTCMonth() === Number(m[2]) - 1 && d.getUTCDate() === Number(m[3]);
}
const ms = f => Date.parse(`${f}T12:00:00Z`);
const dias = (a, b) => Math.round((ms(b) - ms(a)) / 86400000);
function sumar(f, n) { return new Date(ms(f) + n * 86400000).toISOString().slice(0, 10); }
const fechaCorta = f => `${Number(f.slice(8, 10))} ${MESES[Number(f.slice(5, 7)) - 1]}`;
const fechaTexto = f => `${fechaCorta(f)} ${f.slice(0, 4)}`;
const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
// Cuánto pasó entre dos fechas, como se dice: "9 días", "5 semanas", "3 meses",
// "1 año y 2 meses".
function pasaron(a, b) {
  if (b < a) return pasaron(b, a);
  const n = dias(a, b);
  if (n < 14) return plural(n, "día", "días");
  if (n < 60) return plural(Math.round(n / 7), "semana", "semanas");
  let meses = (Number(b.slice(0, 4)) - Number(a.slice(0, 4))) * 12 + Number(b.slice(5, 7)) - Number(a.slice(5, 7));
  const resto = Number(b.slice(8, 10)) - Number(a.slice(8, 10));
  if (resto <= -15) meses--; else if (resto > 15) meses++;
  if (meses < 12) return plural(Math.max(2, meses), "mes", "meses");
  const anios = Math.floor(meses / 12), m = meses % 12;
  return `${plural(anios, "año", "años")}${m ? ` y ${plural(m, "mes", "meses")}` : ""}`;
}
function haceCuanto(f, hoy) {
  const n = dias(f, hoy);
  return n <= 0 ? "hoy" : n === 1 ? "ayer" : `hace ${pasaron(f, hoy)}`;
}

// ---- Los días, del más nuevo al más viejo ----
const num = v => (Number.isFinite(Number(v)) ? Number(v) : 0);
function foto(id, x, fecha) {
  if (!x || typeof x !== "object") return null;
  const f = { id, fecha, pose: pose(x.pose), mini: typeof x.mini === "string" ? x.mini : "", ancho: num(x.ancho), alto: num(x.alto), creado: num(x.creado) };
  if (!(f.ancho > 0) || !(f.alto > 0)) return null;
  f.ajuste = ajusteOk(x.ajuste, f.ancho, f.alto);
  return f;
}
const ordenarFotos = (a, b) => POSE[a.pose].orden - POSE[b.pose].orden || a.creado - b.creado || (a.id < b.id ? -1 : 1);
// docs: { "AAAA-MM-DD": documento }.
function leer(docs) {
  return Object.keys(docs || {}).filter(fechaOk).sort().reverse().map(fecha => {
    const d = docs[fecha] || {};
    const fotos = Object.keys(d.fotos || {}).map(id => foto(id, d.fotos[id], fecha)).filter(Boolean).sort(ordenarFotos);
    return { fecha, nota: String(d.nota || "").trim(), fotos };
  }).filter(d => d.fotos.length);
}
// Todas las de una pose, de la más vieja a la más nueva.
function dePose(lista, id) {
  return [].concat(...(lista || []).slice().reverse().map(d => d.fotos.filter(f => f.pose === id)));
}
const una = (lista, id) => { for (const d of lista || []) { const f = d.fotos.find(x => x.id === id); if (f) return f; } return null; };
// Los días y, además, las que todavía no guardaste (para buscar la anterior).
function juntar(lista, nuevas) {
  const docs = {}, poner = f => { (docs[f.fecha] = docs[f.fecha] || { fotos: {} }).fotos[f.id] = f; };
  (lista || []).forEach(d => d.fotos.forEach(poner));
  (nuevas || []).forEach(poner);
  return leer(docs);
}
// Cuál de varias iguales es: "" si es la única de esa pose ese día; si no, " 2".
function numero(lista, f) {
  const d = (lista || []).find(x => x.fecha === f.fecha), iguales = d ? d.fotos.filter(x => x.pose === f.pose) : [];
  return iguales.length > 1 ? ` ${iguales.findIndex(x => x.id === f.id) + 1}` : "";
}
const cuantas = lista => (lista || []).reduce((n, d) => n + d.fotos.length, 0);

// ---- Antes y ahora ----
// La primera y la última de esa pose, en días distintos (si un día hay varias,
// la última que se sacó); null si no hay con qué comparar.
function antesYAhora(lista, id) {
  const fs = dePose(lista, id);
  if (!fs.length) return null;
  const ahora = fs[fs.length - 1];
  const antes = fs.filter(f => f.fecha === fs[0].fecha).pop();
  return antes.fecha === ahora.fecha ? null : { antes, ahora };
}
// Poses que se pueden comparar, en su orden.
const comparables = lista => POSES.map(p => p.id).filter(id => antesYAhora(lista, id));
// La anterior de esa pose (para calcar la postura en la cámara y encuadrar).
function anterior(lista, id, fecha, sinId) {
  const fs = dePose(lista, id).filter(f => f.id !== sinId && (!fecha || f.fecha <= fecha));
  return fs[fs.length - 1] || dePose(lista, id).filter(f => f.id !== sinId)[0] || null;
}

// Tu peso ese día o el pesaje más cercano (hasta `margen` días antes o después).
function pesoDe(pesajes, fecha, margen) {
  const m = margen == null ? 7 : margen;
  let mejor = null;
  Object.keys(pesajes || {}).forEach(f => {
    const kg = Number(pesajes[f]);
    if (!fechaOk(f) || !(kg > 0)) return;
    const d = Math.abs(dias(f, fecha));
    if (d <= m && (!mejor || d < mejor.d || (d === mejor.d && f < mejor.fecha))) mejor = { kg, fecha: f, d };
  });
  return mejor ? { kg: mejor.kg, fecha: mejor.fecha, exacto: mejor.d === 0 } : null;
}
const kgTxt = n => `${String(Math.round(n * 10) / 10).replace(".", ",")} kg`;
const conSigno = n => `${n > 0 ? "+" : n < 0 ? "−" : ""}${kgTxt(Math.abs(n))}`;

// Lo que mejoró tu fuerza: el 1RM estimado en las 6 semanas hasta cada foto.
// Solo ejercicios con peso que hiciste en los dos momentos; los 2 que más subieron.
const VENTANA = 42;
function fuerza(entrenos, a, b, fichaDe) {
  if (!H || !fichaDe || dias(a, b) < 14) return [];
  const mejor = {};
  (entrenos || []).forEach(w => {
    if (!w || !fechaOk(w.date)) return;
    // Al empezar puede no haber entrenos antes de la primera foto: valen también
    // los de las 2 semanas siguientes.
    const cual = w.date > sumar(b, -VENTANA) && w.date <= b && w.date > sumar(a, 14) ? "despues" : w.date > sumar(a, -VENTANA) && w.date <= sumar(a, 14) ? "antes" : null;
    if (!cual) return;
    (w.exercises || []).forEach(ex => {
      const f = fichaDe(ex);
      if (!f || f.tipo !== "carga") return;
      const rm = Math.max(0, ...(ex.sets || []).filter(s => !s.calentamiento).map(s => H.e1rm(s.kg, s.reps, s.rir)));
      if (!(rm > 0)) return;
      const x = mejor[f.id] || (mejor[f.id] = { nombre: f.nombre, antes: 0, despues: 0 });
      x[cual] = Math.max(x[cual], rm);
    });
  });
  return Object.values(mejor).filter(x => x.antes > 0 && x.despues - x.antes >= 1)
    .map(x => ({ nombre: x.nombre, dif: Math.round((x.despues - x.antes) * 2) / 2 }))
    .sort((p, q) => q.dif - p.dif || p.nombre.localeCompare(q.nombre)).slice(0, 2);
}
// Qué pasó entre dos fotos. o: { pesajes, entrenos, carreras (con date y
// distance o distanciaM), fichaDe }.
function entre(a, b, o) {
  const x = o || {};
  const [ini, fin] = a <= b ? [a, b] : [b, a];
  const dentro = f => fechaOk(f) && f > ini && f <= fin;
  const pa = pesoDe(x.pesajes, ini), pb = pesoDe(x.pesajes, fin);
  const ws = (x.entrenos || []).filter(w => w && dentro(w.date));
  const km = (x.carreras || []).filter(r => r && dentro(r.date)).reduce((s, r) => s + (num(r.distanciaM) > 0 ? num(r.distanciaM) / 1000 : num(r.distance)), 0);
  return {
    dias: dias(ini, fin), tiempo: pasaron(ini, fin),
    // Con un solo pesaje cerca de las dos no hay diferencia que contar.
    peso: pa && pb && pa.fecha !== pb.fecha ? { antes: pa.kg, ahora: pb.kg, dif: Math.round((pb.kg - pa.kg) * 10) / 10 } : null,
    entrenos: ws.length, km: Math.round(km), fuerza: fuerza(x.entrenos, ini, fin, x.fichaDe)
  };
}
// En palabras, para mostrar en una línea: ["5 semanas", "−2,3 kg", "18 entrenos"…].
function datosEntre(e) {
  const out = [e.tiempo];
  if (e.peso) out.push(e.peso.dif ? conSigno(e.peso.dif) : "Mismo peso");
  if (e.entrenos) out.push(plural(e.entrenos, "entreno", "entrenos"));
  if (e.km >= 1) out.push(`${e.km} km corriendo`);
  e.fuerza.forEach(f => out.push(`${f.nombre.replace(/\s*\([^)]*\)\s*$/, "")} ${conSigno(f.dif)}`));
  return out;
}

// ---- El encuadre ----
// Todas se ven en un marco de 3:4. ajuste = { x, y, z }: cuánto se corre el
// centro (en partes del marco) y el zoom (1 = llena el marco). La foto guardada
// queda entera: solo cambia cómo se ve.
const NORMAL = { x: 0, y: 0, z: 1 };
const Z_MAX = 4;
function escala(ancho, alto) {   // tamaño con zoom 1, en partes del marco
  const r = ancho / alto;
  return r > MARCO ? { w: r / MARCO, h: 1 } : { w: 1, h: MARCO / r };
}
// El zoom más chico: la foto entera adentro del marco.
const zoomMin = (ancho, alto) => { const e = escala(ancho, alto); return 1 / Math.max(e.w, e.h); };
const redondo = n => Math.round(n * 10000) / 10000 || 0;
function ajusteOk(a, ancho, alto) {
  if (!(ancho > 0) || !(alto > 0)) return Object.assign({}, NORMAL);
  const o = a || {}, e = escala(ancho, alto);
  const z = Math.min(Z_MAX, Math.max(zoomMin(ancho, alto), num(o.z) || 1));
  // Si cubre el marco, no deja huecos; si no, no se sale.
  const tope = lado => Math.abs(lado * z - 1) / 2;
  const dentro = (v, t) => Math.min(t, Math.max(-t, num(v)));
  return { x: redondo(dentro(o.x, tope(e.w))), y: redondo(dentro(o.y, tope(e.h))), z: redondo(z) };
}
const esNormal = a => !a || (Math.abs(num(a.x)) < 0.002 && Math.abs(num(a.y)) < 0.002 && Math.abs(num(a.z) - 1) < 0.002);
// Dónde va la foto en el marco (en partes del marco): para el CSS y el lienzo.
function colocar(ancho, alto, ajuste) {
  const a = ajusteOk(ajuste, ancho, alto), e = escala(ancho, alto);
  const w = e.w * a.z, h = e.h * a.z;
  return { x: 0.5 + a.x - w / 2, y: 0.5 + a.y - h / 2, w, h };
}
const pct = n => `${Math.round(n * 100000) / 1000}%`;
function estilo(f) {
  const c = colocar(f.ancho, f.alto, f.ajuste);
  return `left:${pct(c.x)};top:${pct(c.y)};width:${pct(c.w)};height:${pct(c.h)}`;
}
// Mover (dx, dy en partes del marco) y acercar hacia un punto (px, py desde el
// centro del marco): lo que está bajo los dedos se queda ahí.
function mover(ajuste, ancho, alto, m) {
  const a = ajusteOk(ajuste, ancho, alto), k = num(m.zoom) || 1;
  const z = Math.min(Z_MAX, Math.max(zoomMin(ancho, alto), a.z * k)), r = z / a.z;
  const px = num(m.px), py = num(m.py);
  return ajusteOk({ x: px - (px - a.x) * r + num(m.dx), y: py - (py - a.y) * r + num(m.dy), z }, ancho, alto);
}

// ---- La fecha que trae una foto ----
// Las cámaras escriben "2026:12:27 08:15:00" adentro del archivo (EXIF), en JPG
// y en HEIC. Se busca ese texto y vale la más vieja: si se editó, la otra es la
// de la edición. → "AAAA-MM-DD" o null.
function fechaDeFoto(bytes) {
  const b = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes || 0);
  const D = i => b[i] >= 48 && b[i] <= 57;
  let mejor = null;
  for (let i = 4; i < b.length - 14; i++) {
    if (b[i] !== 58 || b[i + 3] !== 58 || b[i + 6] !== 32 || b[i + 9] !== 58 || b[i + 12] !== 58) continue;
    if (![i - 4, i - 3, i - 2, i - 1, i + 1, i + 2, i + 4, i + 5, i + 7, i + 8].every(D)) continue;
    const t = (a, n) => String.fromCharCode(...b.subarray(a, a + n));
    const f = `${t(i - 4, 4)}-${t(i + 1, 2)}-${t(i + 4, 2)}`;
    if (fechaOk(f) && f >= "1995" && (!mejor || f < mejor)) mejor = f;
  }
  return mejor;
}
// La fecha de un archivo: la de la foto; si no trae, la del archivo (si no es
// de recién: el teléfono pone la de ahora); si no, hoy. de: de dónde salió.
function fechaPara(exif, modificada, hoy) {
  if (exif && exif <= hoy) return { fecha: exif, de: "foto" };
  if (modificada && fechaOk(modificada) && modificada < sumar(hoy, -1)) return { fecha: modificada, de: "archivo" };
  return { fecha: hoy, de: "hoy" };
}

// ---- Dónde va cada una al subir varias ----
// nuevas: [{ id, fecha, pose? }] en el orden en que las elegiste; en un mismo
// día van Frente, Lado, Espalda (las que falten) y después Otra. ocupadas: { fecha: [poses] }.
function repartir(nuevas, ocupadas) {
  const usadas = {};
  Object.keys(ocupadas || {}).forEach(f => { usadas[f] = new Set(ocupadas[f]); });
  (nuevas || []).forEach(n => { if (n.pose) (usadas[n.fecha] = usadas[n.fecha] || new Set()).add(n.pose); });
  return (nuevas || []).map(n => {
    if (n.pose) return n;
    const u = usadas[n.fecha] = usadas[n.fecha] || new Set();
    const p = PRINCIPALES.find(x => !u.has(x)) || "otra";
    u.add(p);
    return Object.assign({}, n, { pose: p });
  });
}
const ocupadas = lista => Object.fromEntries((lista || []).map(d => [d.fecha, d.fotos.map(f => f.pose)]));
// La pose que sigue en la cámara (null si ya están las tres).
const siguiente = hechas => PRINCIPALES.find(p => !(hechas || []).includes(p)) || null;

// ---- Cuándo toca la próxima ----
// ajustes: { cada (días; 0 = no recordar), ultima }.
function proxima(ajustes, hoy) {
  const a = ajustes || {}, cada = a.cada === 0 ? 0 : CADA.includes(a.cada) ? a.cada : CADA_DEFECTO;
  if (!fechaOk(a.ultima)) return { cada, toca: false, dias: null, faltan: null, fecha: null };
  const n = dias(a.ultima, hoy);
  return { cada, dias: n, toca: cada > 0 && n >= cada, faltan: cada ? Math.max(0, cada - n) : null, fecha: cada ? sumar(a.ultima, cada) : null };
}

const nombreArchivo = f => `progreso-${f.fecha}-${f.pose}.jpg`;

return {
  POSES, POSE, PRINCIPALES, MARCO, LADO, LIMITE, CALIDADES, CADA, CADA_DEFECTO, NORMAL, Z_MAX,
  fechaOk, dias, sumar, fechaCorta, fechaTexto, pasaron, haceCuanto, plural, kgTxt, conSigno,
  leer, dePose, una, juntar, numero, cuantas, antesYAhora, comparables, anterior, pesoDe, fuerza, entre, datosEntre,
  escala, zoomMin, ajusteOk, esNormal, colocar, estilo, mover, fechaDeFoto, fechaPara, repartir, ocupadas, siguiente, proxima, nombreArchivo
};
});
