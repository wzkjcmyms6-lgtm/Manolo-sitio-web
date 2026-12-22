// ---------- Ropa: la foto de tienda, las cuentas (sin pantalla, D-179) ----------
// Pedido del dueño (2026-12-21): las fotos de su ropa sin la cama de fondo,
// "todo con un fondo blanco … si la ropa es blanca, un fondo" distinto, y como
// un video que mandó: cada prenda planchada y estirada, como en una tienda.
//
// El puente devuelve la prenda recortada (con transparencia). Aquí se decide,
// punto por punto y sin pantalla:
//   mirar(datos, ancho, alto)   → la caja de la prenda, cuánto ocupa, su color
//                                 medio y si el recorte sirve (o quedó vacío,
//                                 tapado o cortado).
//   fondoDe(m, modo)            → blanco o, si la prenda es blanca o muy
//                                 clara, gris claro (para que se note).
//   colocar(caja, lado)         → dónde va en el cuadrado: centrada y siempre
//                                 con el mismo aire alrededor.
//   limpiarBorde(datos, w, h)   → saca del borde el reflejo de lo que había
//                                 detrás (la colcha roja no deja un hilo rojo).
//   piezas(datos, w, h)         → cuántas prendas grandes hay (el modelo a
//                                 veces dibuja dos pantalones en vez de uno).
//   ajuste(real, tienda, color) → cuánto correr el color de la foto de tienda
//                                 para que sea el de tu prenda, o null.
//   ajustarColor(datos, aj)     → lo corre, solo en la tela (ni letras ni flores).
//   sinTinte(m, color)          → a lo negro, gris o blanco, sacarle el tono del
//                                 foco del cuarto (algo negro sale café).
//   taparEtiqueta(datos, w, h, caja, grupo) → tapa la etiqueta de la marca (la
//                                 de adentro de la cintura o del cuello): lo
//                                 más probable, por ella el filtro la rechaza.
//   recortes(caja)              → la prenda entera y dos partes de cerca: con
//                                 esas el modelo conserva cuello, bolsillos y
//                                 letras.
//   version(fotos, versiones)   → cuál se está viendo: original, recorte o
//                                 tienda.
//   poner(p, nuevas, cual)      → los campos de la prenda con sus fotos nuevas
//                                 (la original siempre queda guardada).
//   porHacer(prendas, modo)     → las que todavía tienen la foto con fondo.
//   enOrden(prendas)            → por color, como en el video (para el catálogo).
//   secciones(prendas)          → por tipo, con cuántas hay: "Poleras · 14".
// Los datos son los de un lienzo (RGBA, 4 números por punto).
// tests/ropa-foto-motor.test.js.
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory(require("./ropa-motor.js"));
  else root.RopaFotoMotor = factory(root.RopaMotor);
})(typeof self !== "undefined" ? self : this, function (M) {
"use strict";

const LADO = 900;            // la foto terminada (cuadrada)
const MARGEN = 0.08;         // el aire alrededor de la prenda
const BLANCO = "#ffffff", CLARO = "#dedad3";
const GRIS_PEDIDO = "#b8b8b8";   // lo claro se le manda al modelo sobre gris, para que vea el borde
const DE_A_DOS = ["zapatos", "accesorios"];   // aquí dos pedazos está bien (el par)
const MODOS = ["original", "recorte", "tienda"];
// Las que puede tener una prenda: esas y la del catálogo de su tienda (D-184).
const VERSIONES = MODOS.concat("catalogo");

const mediana = xs => { if (!xs.length) return 0; const s = Float32Array.from(xs).sort(); return s[s.length >> 1]; };

// ---- Mirar el recorte ----
// ocupa: qué parte de la imagen es prenda; borde: qué parte del marco toca.
function mirar(datos, ancho, alto) {
  const W = ancho | 0, H = alto | 0;
  const nada = { caja: null, ocupa: 0, borde: 0, L: 0, a: 0, b: 0, croma: 0, estado: "vacia" };
  if (!datos || W < 1 || H < 1 || datos.length < W * H * 4) return nada;
  // Cuántos puntos de prenda hay en cada fila y columna (una mota suelta no
  // estira la caja: una fila cuenta desde 2 puntos, o 3 por cada mil de ancho).
  const filas = new Uint32Array(H), cols = new Uint32Array(W);
  let n = 0;
  for (let y = 0, i = 3; y < H; y++) for (let x = 0; x < W; x++, i += 4) if (datos[i] > 127) { filas[y]++; cols[x]++; n++; }
  if (n < W * H * 0.01) return Object.assign(nada, { ocupa: n / (W * H) });
  const minF = Math.max(2, Math.round(W * 0.003)), minC = Math.max(2, Math.round(H * 0.003));
  let y0 = 0, y1 = H - 1, x0 = 0, x1 = W - 1;
  while (y0 < y1 && filas[y0] < minF) y0++;
  while (y1 > y0 && filas[y1] < minF) y1--;
  while (x0 < x1 && cols[x0] < minC) x0++;
  while (x1 > x0 && cols[x1] < minC) x1--;
  // El color medio: el del medio de la lista (una estampa chica no lo mueve).
  const paso = Math.max(1, Math.floor(n / 4000));
  const Ls = [], as = [], bs = [];
  let k = 0;
  for (let i = 0; i < W * H * 4; i += 4) {
    if (datos[i + 3] < 230 || k++ % paso) continue;
    const lab = M.rgbALab(datos[i], datos[i + 1], datos[i + 2]);
    Ls.push(lab[0]); as.push(lab[1]); bs.push(lab[2]);
  }
  const marco = 2 * (W + H);
  const toca = filas[0] + filas[H - 1] + cols[0] + cols[W - 1];
  const ocupa = n / (W * H), borde = toca / marco;
  const estado = ocupa > 0.97 ? "tapada" : borde > 0.3 ? "cortada" : "ok";
  const a = mediana(as), b = mediana(bs);
  return { caja: { x: x0, y: y0, ancho: x1 - x0 + 1, alto: y1 - y0 + 1 }, ocupa, borde, L: mediana(Ls), a, b, croma: Math.hypot(a, b), estado };
}

// ---- Cuántas prendas hay ----
// En una cuadrícula chica (64 × 64), los pedazos separados de al menos un
// quinto de toda la prenda. Los zapatos y los guantes son dos, y está bien.
function piezas(datos, ancho, alto) {
  const N = 64, W = ancho | 0, H = alto | 0;
  if (!datos || W < N || H < N || datos.length < W * H * 4) return 0;
  const m = new Uint8Array(N * N);
  let total = 0;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = (Math.floor((y + 0.5) * H / N) * W + Math.floor((x + 0.5) * W / N)) * 4 + 3;
    if (datos[i] > 127) { m[y * N + x] = 1; total++; }
  }
  let grandes = 0;
  for (let i = 0; i < N * N; i++) {
    if (m[i] !== 1) continue;
    let n = 0;
    const pila = [i];
    m[i] = 2;
    while (pila.length) {
      const j = pila.pop(), x = j % N, y = (j - x) / N;
      n++;
      if (x > 0 && m[j - 1] === 1) { m[j - 1] = 2; pila.push(j - 1); }
      if (x < N - 1 && m[j + 1] === 1) { m[j + 1] = 2; pila.push(j + 1); }
      if (y > 0 && m[j - N] === 1) { m[j - N] = 2; pila.push(j - N); }
      if (y < N - 1 && m[j + N] === 1) { m[j + N] = 2; pila.push(j + N); }
    }
    if (n >= total * 0.2) grandes++;
  }
  return grandes;
}

// ---- El color de verdad ----
// El modelo tiende a "embellecer" el color (un azul marino gastado sale azul
// fuerte). Se corre hacia el de tu foto: casi todo el tono y la mitad de la
// luz (la luz de una foto de casa engaña más). Lo blanco no se toca, y a lo
// negro y lo gris no se le agrega tono: sería el del foco de tu cuarto.
const NEUTROS = ["negro", "gris-oscuro", "gris", "gris-claro", "blanco", "plateado"];
const TONO = 0.85, LUZ = 0.5, MAX_TONO = 26, MAX_LUZ = 12;
const tope = (v, m) => Math.max(-m, Math.min(m, v));
function ajuste(real, tienda, color) {
  if (!real || !tienda || !real.caja || !tienda.caja || color === "blanco") return null;
  const gris = color ? NEUTROS.includes(color) : real.croma < 8;
  if (!color && gris && tienda.L > 84) return null;   // blanca, aunque no se sepa el color
  const da = gris ? 0 : tope((real.a - tienda.a) * TONO, MAX_TONO), db = gris ? 0 : tope((real.b - tienda.b) * TONO, MAX_TONO);
  const dL = tope((real.L - tienda.L) * LUZ, MAX_LUZ);
  return Math.hypot(da, db, dL) < 2.5 ? null : { L: tienda.L, a: tienda.a, b: tienda.b, dL, da, db };
}
// Lab → RGB (0 a 255), la vuelta de M.rgbALab.
const inv = t => (t > 6 / 29 ? t * t * t : 3 * (6 / 29) * (6 / 29) * (t - 4 / 29));
const gama = v => { const x = v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055; return Math.max(0, Math.min(255, Math.round(x * 255))); };
function labARgb(L, a, b) {
  const fy = (L + 16) / 116, X = 0.95047 * inv(fy + a / 500), Y = inv(fy), Z = 1.08883 * inv(fy - b / 200);
  return [gama(3.2404542 * X - 1.5371385 * Y - 0.4985314 * Z), gama(-0.969266 * X + 1.8760108 * Y + 0.041556 * Z), gama(0.0556434 * X - 0.2040259 * Y + 1.0572252 * Z)];
}
// Cada punto se corre según cuánto se parece al color principal: la tela,
// todo; las letras, las flores o los botones de otro color, nada. Los colores
// repetidos se calculan una sola vez (una foto de 900 × 900 tarda un instante).
function ajustarColor(datos, aj) {
  if (!aj) return datos;
  const hechos = new Map();
  for (let i = 0; i < datos.length; i += 4) {
    if (!datos[i + 3]) continue;
    // De a 4 tonos: alcanza y hay muchos menos colores distintos.
    const clave = (datos[i] >> 2) << 12 | (datos[i + 1] >> 2) << 6 | datos[i + 2] >> 2;
    let d = hechos.get(clave);
    if (d === undefined) {
      const lab = M.rgbALab(datos[i], datos[i + 1], datos[i + 2]);
      const lejos = Math.hypot(lab[1] - aj.a, lab[2] - aj.b), w = Math.exp(-(lejos * lejos) / (2 * 15 * 15));
      const c = labARgb(Math.max(0, Math.min(100, lab[0] + aj.dL * w)), lab[1] + aj.da * w, lab[2] + aj.db * w);
      d = [c[0] - datos[i], c[1] - datos[i + 1], c[2] - datos[i + 2]];
      hechos.set(clave, d);
    }
    datos[i] += d[0]; datos[i + 1] += d[1]; datos[i + 2] += d[2];
  }
  return datos;
}

// Lo negro, gris o blanco no tiene tono: el que se ve es de la luz del cuarto.
// En la foto sin fondo se le saca (lo de color no se toca: ahí no se sabe).
function sinTinte(m, color) {
  if (!m || !m.caja || !NEUTROS.includes(color) || m.croma < 2.5 || m.croma > 18) return null;
  return { L: m.L, a: m.a, b: m.b, dL: 0, da: -m.a * TONO, db: -m.b * TONO };
}

// ---- La etiqueta de la marca ----
// El modelo de imágenes rechazó la mitad de los pedidos con prendas de verdad
// (2026-12-22); lo más probable, por la etiqueta. Está arriba al medio, por
// dentro: una franja angosta pegada al borde de la cintura o del cuello. Ahí,
// los trazos finos (las letras y el logo) toman el color de la tela de al
// lado; lo demás de la prenda no cambia. → si tapó algo.
// [desde, hasta (del ancho), cuánto baja desde el borde (del alto)]
const DONDE_ETIQUETA = { abajo: [0.28, 0.72, 0.045], arriba: [0.38, 0.62, 0.1], cuerpo: [0.38, 0.62, 0.08], abrigos: [0.36, 0.64, 0.12] };
function taparEtiqueta(datos, ancho, alto, caja, grupo) {
  const z = DONDE_ETIQUETA[grupo], W = ancho | 0, H = alto | 0;
  if (!z || !caja || !datos || datos.length < W * H * 4) return false;
  const x0 = Math.max(0, Math.round(caja.x + caja.ancho * z[0])), x1 = Math.min(W, Math.round(caja.x + caja.ancho * z[1]));
  // El borde de arriba de la prenda en cada columna (la cintura puede estar torcida).
  const baja = Math.round(caja.alto * z[2]), tope0 = Math.min(H, Math.round(caja.y + caja.alto * 0.25)), borde = [];
  for (let x = x0; x < x1; x++) { let y = Math.max(0, caja.y); while (y < tope0 && datos[(y * W + x) * 4 + 3] <= 200) y++; borde.push(y); }
  const y0 = Math.min(...borde), y1 = Math.min(H, Math.max(...borde.filter(y => y < tope0).concat(y0)) + baja), w = x1 - x0, h = y1 - y0, n = w * h;
  if (w < 12 || h < 8) return false;
  const r = Math.max(2, Math.round(caja.ancho * 0.009)), L = new Float32Array(n), usa = new Uint8Array(n);
  let suma = 0, cuantos = 0;
  for (let k = 0; k < n; k++) {
    const i = ((y0 + ((k / w) | 0)) * W + x0 + k % w) * 4;
    if (datos[i + 3] > 200) { usa[k] = 1; L[k] = 0.299 * datos[i] + 0.587 * datos[i + 1] + 0.114 * datos[i + 2]; suma += L[k]; cuantos++; }
  }
  if (cuantos < n * 0.2) return false;
  for (let k = 0; k < n; k++) if (!usa[k]) L[k] = suma / cuantos;   // afuera de la prenda: ni claro ni oscuro
  // El más oscuro (o el más claro) alrededor, primero a lo ancho y después a lo alto.
  const lado = (f, mejor) => {
    const t = new Float32Array(n), o = new Float32Array(n);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let v = f[y * w + x]; for (let q = Math.max(0, x - r); q <= Math.min(w - 1, x + r); q++) v = mejor(v, f[y * w + q]); t[y * w + x] = v; }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let v = t[y * w + x]; for (let q = Math.max(0, y - r); q <= Math.min(h - 1, y + r); q++) v = mejor(v, t[q * w + x]); o[y * w + x] = v; }
    return o;
  };
  const sinClaros = lado(lado(L, Math.min), Math.max), sinOscuros = lado(lado(L, Math.max), Math.min);
  const fino = new Uint8Array(n);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const k = y * w + x;
    if (!usa[k] || y + y0 > borde[x] + baja || (L[k] - sinClaros[k] < 13 && sinOscuros[k] - L[k] < 13)) continue;
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const yy = y + dy, xx = x + dx; if (yy >= 0 && yy < h && xx >= 0 && xx < w) fino[yy * w + xx] = 1; }
  }
  // Cada punto fino toma el promedio de la tela que tiene más cerca.
  let tapados = 0;
  const nuevos = [];
  for (let k = 0; k < n; k++) {
    if (!fino[k] || !usa[k]) continue;
    const y = (k / w) | 0, x = k % w;
    for (let R = r; R <= r * 5; R += r) {
      let cr = 0, cg = 0, cb = 0, c = 0;
      for (let yy = Math.max(0, y - R); yy <= Math.min(h - 1, y + R); yy += 2) for (let xx = Math.max(0, x - R); xx <= Math.min(w - 1, x + R); xx += 2) {
        const j = yy * w + xx;
        if (fino[j] || !usa[j]) continue;
        const i = ((yy + y0) * W + xx + x0) * 4;
        cr += datos[i]; cg += datos[i + 1]; cb += datos[i + 2]; c++;
      }
      if (c >= 6) { nuevos.push(((y + y0) * W + x + x0) * 4, cr / c, cg / c, cb / c); tapados++; break; }
    }
  }
  for (let q = 0; q < nuevos.length; q += 4) { datos[nuevos[q]] = nuevos[q + 1]; datos[nuevos[q] + 1] = nuevos[q + 2]; datos[nuevos[q] + 2] = nuevos[q + 3]; }
  return tapados > 0;
}

// ---- El fondo ----
// Blanco, salvo que la prenda sea blanca o casi: ahí gris claro. En una foto
// de casa lo blanco sale más oscuro (sombra) que en la de tienda.
function fondoDe(m, modo) {
  const desde = modo === "recorte" ? 66 : 84;
  return m && m.L > desde && m.croma < 12 ? CLARO : BLANCO;
}

// ---- Dónde va ----
function colocar(caja, lado, margen) {
  const l = lado || LADO, aire = l * (margen == null ? MARGEN : margen), libre = l - aire * 2;
  const k = Math.min(libre / caja.ancho, libre / caja.alto);
  const ancho = caja.ancho * k, alto = caja.alto * k;
  return { x: (l - ancho) / 2, y: (l - alto) / 2, ancho, alto, k };
}

// ---- La prenda entera y de cerca ----
// Con un poquito de aire. Si es más ancha que alta (un par de zapatos, un
// cinturón), las partes van de lado; si no, la de arriba y la de abajo.
function recortes(caja) {
  const { x, y, ancho: w, alto: h } = caja;
  const partes = w > h * 1.25 ? [{ x, y, ancho: w / 2, alto: h }, { x: x + w / 2, y, ancho: w / 2, alto: h }] : [{ x, y, ancho: w, alto: h / 2 }, { x, y: y + h / 2, ancho: w, alto: h / 2 }];
  return [caja].concat(partes);
}
// Los datos de la prenda para el modelo (ni su id, ni tu nombre, ni tus notas).
const datosPara = p => ({ grupo: p.grupo, tipo: p.tipo || "", colores: (p.colores || []).map(c => (typeof c === "string" ? c : c.id)), estampado: p.estampado || "", corte: p.corte || "", manga: p.manga || "" });

// ---- El borde ----
// Los puntos a medias (y los del borde) toman el color de la prenda que tienen
// más cerca hacia adentro, así no queda el reflejo del fondo de antes. Cambia
// los datos en su lugar. radio: hasta cuántos puntos hacia adentro busca.
function limpiarBorde(datos, ancho, alto, radio) {
  const W = ancho | 0, H = alto | 0, R = radio || 4;
  const n = W * H;
  // "Firme": prenda segura, a R puntos o más de cualquier transparente.
  let firme = new Uint8Array(n);
  for (let i = 0; i < n; i++) firme[i] = datos[i * 4 + 3] > 247 ? 1 : 0;
  for (let v = 0; v < Math.max(1, R >> 1); v++) {
    const s = new Uint8Array(n);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x;
      s[i] = firme[i] && (x === 0 || firme[i - 1]) && (x === W - 1 || firme[i + 1]) && (y === 0 || firme[i - W]) && (y === H - 1 || firme[i + W]) ? 1 : 0;
    }
    firme = s;
  }
  // De adentro hacia afuera, un paso por vuelta: cada punto que falta toma el
  // promedio de los vecinos que ya tienen color.
  const lleno = firme;
  for (let v = 0; v < R + 4; v++) {
    const nuevos = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x;
      if (lleno[i] || !datos[i * 4 + 3]) continue;
      let r = 0, g = 0, b = 0, c = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const xx = x + dx, yy = y + dy;
        if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue;
        const j = yy * W + xx;
        if (lleno[j]) { r += datos[j * 4]; g += datos[j * 4 + 1]; b += datos[j * 4 + 2]; c++; }
      }
      if (c) nuevos.push(i, r / c, g / c, b / c);
    }
    if (!nuevos.length) break;
    for (let q = 0; q < nuevos.length; q += 4) {
      const i = nuevos[q];
      datos[i * 4] = nuevos[q + 1]; datos[i * 4 + 1] = nuevos[q + 2]; datos[i * 4 + 2] = nuevos[q + 3];
      lleno[i] = 1;
    }
  }
  return datos;
}

// ---- Las versiones de una foto ----
// Guardado en la prenda: fotos[0] (la que se ve, como siempre) y versiones:
// { original: { id, mini, ancho, alto }, recorte: { id, … }, tienda: { id, … } }.
const versiones = v => M.versionesDe(v);
// Cuál se está viendo. Sin versiones (las de siempre), es la original.
function version(fotos, v) {
  const f = (fotos || [])[0];
  if (!f) return "";
  const x = versiones(v);
  return VERSIONES.find(m => x[m] && x[m].id === f.id) || "original";
}
// Los campos de la prenda con sus fotos nuevas. nuevas: { recorte, tienda } con
// { id, mini, ancho, alto, fondo, fecha } (la que falte, queda la que había);
// cual: la que se ve (si no, la de tienda; si no hay, sin fondo). La original
// queda siempre, con su miniatura en la nube; de las otras, la nube solo tiene
// la de la que se ve (están en el teléfono: minis las trae para volver a una).
// La del catálogo (D-184), al llegar, es la que se ve; y sirve también para una
// prenda que no tenía foto.
// → { fotos, versiones }, o null si la prenda no tiene foto (ni llegó una).
function poner(p, nuevas, cual, minis) {
  const f = (p.fotos || [])[0], n = nuevas || {};
  if (!f && !n.catalogo) return null;
  const antes = versiones(p.versiones), seVe = f ? version(p.fotos, antes) : "", o = antes.original || (seVe === "original" ? f : null);
  const m = Object.assign(f ? { [seVe]: f.mini || "" } : {}, minis), v = {};
  if (o) { m.original = o.mini || m.original || ""; v.original = { id: o.id, mini: m.original, ancho: o.ancho || 0, alto: o.alto || 0 }; }
  ["recorte", "tienda", "catalogo"].forEach(k => {
    const x = n[k] || antes[k];
    if (!x) return;
    v[k] = { id: x.id, ancho: x.ancho || 0, alto: x.alto || 0, fecha: x.fecha || "", fondo: x.fondo === "claro" ? "claro" : "" };
    if (n[k]) m[k] = n[k].mini || "";
  });
  if (v.recorte && !v.tienda) ["falta", "plancha"].forEach(k => { const x = (n.recorte || antes.recorte)[k]; if (x) v.recorte[k] = x; });
  const ver = cual && v[cual] ? cual : n.catalogo || seVe === "catalogo" ? "catalogo" : v.tienda ? "tienda" : v.recorte ? "recorte" : v.original ? "original" : "catalogo";
  const nueva = { id: v[ver].id, mini: m[ver] || "", ancho: v[ver].ancho, alto: v[ver].alto };
  return { fotos: [nueva].concat((p.fotos || []).slice(1).map(x => ({ id: x.id, mini: x.mini || "", ancho: x.ancho || 0, alto: x.alto || 0 }))), versiones: v };
}
// La versión del planchado: 2, con la etiqueta de la marca tapada (D-183). Si
// se probó con esta y no salió, no insiste; con una de antes, vale probar otra vez.
const PLANCHA = 2;
// Las que todavía tienen la foto con fondo, o quedaron sin planchar. modo:
// "tienda" (planchadas) o "recorte" (solo sin fondo). Con la foto del catálogo
// de su tienda (D-184), ya está.
const porHacer = (prendas, modo) => prendas.filter(p => p.estado !== "fuera" && p.fotos.length && !p.versiones.tienda && !p.versiones.catalogo
  && (!p.versiones.recorte || (modo !== "recorte" && (p.versiones.recorte.falta || !(p.versiones.recorte.plancha >= PLANCHA)))));

// ---- El catálogo ----
// El orden por color del video: los claros, los cálidos, los fríos, los cafés
// y, al final, los grises y el negro.
const POR_COLOR = ["blanco", "crema", "beige", "amarillo", "mostaza", "dorado", "naranja", "camel", "rojo", "bordo", "rosado", "fucsia", "lila", "morado",
  "celeste", "azul", "azul-jean", "azul-marino", "turquesa", "verde", "verde-oliva", "verde-oscuro", "cafe", "cafe-oscuro", "plateado", "gris-claro", "gris", "gris-oscuro", "negro"];
const puesto = p => { const i = p.colores[0] ? POR_COLOR.indexOf(p.colores[0].id) : -1; return i < 0 ? POR_COLOR.length : i; };
const enOrden = prendas => prendas.slice().sort((a, b) => puesto(a) - puesto(b) || b.creado - a.creado || (a.id < b.id ? -1 : 1));

// "Polera" → "Poleras", "Pantalón de tela" → "Pantalones de tela", "Jean" → "Jeans".
const SOLO_S = ["jean", "short", "top", "legging", "blazer", "body"];
function plural(tipo) {
  const [w, ...resto] = String(tipo || "").trim().split(" ");
  if (!w) return "";
  let p = w;
  if (/s$/i.test(w)) p = w;
  else if (SOLO_S.includes(w.toLowerCase()) || /[aeiouáéó]$/i.test(w)) p = `${w}s`;
  else if (/ón$/i.test(w)) p = `${w.slice(0, -2)}ones`;
  else if (/z$/i.test(w)) p = `${w.slice(0, -1)}ces`;
  else p = `${w}es`;
  return [p, ...resto].join(" ");
}
// → [{ grupo, tipo, titulo, prendas }], en el orden de los grupos y sus tipos;
// los tipos que escribiste tú van al final de su grupo.
function secciones(prendas) {
  const out = [];
  M.GRUPOS.forEach(g => {
    const suyas = prendas.filter(p => p.grupo === g.id);
    const lista = g.tipos.map(t => t[0]);
    const tipos = [...new Set(suyas.map(p => p.tipo))].sort((a, b) => {
      const i = lista.indexOf(a), j = lista.indexOf(b);
      return (i < 0 ? 99 : i) - (j < 0 ? 99 : j) || (a < b ? -1 : 1);
    });
    tipos.forEach(t => out.push({ grupo: g.id, tipo: t, titulo: plural(t), prendas: enOrden(suyas.filter(p => p.tipo === t)) }));
  });
  return out;
}

return { LADO, MARGEN, BLANCO, CLARO, GRIS_PEDIDO, DE_A_DOS, MODOS, VERSIONES, PLANCHA, recortes, datosPara, poner, mirar, piezas, ajuste, ajustarColor, sinTinte, taparEtiqueta, labARgb, fondoDe, colocar, limpiarBorde, versiones, version, porHacer, POR_COLOR, enOrden, plural, secciones };
});
