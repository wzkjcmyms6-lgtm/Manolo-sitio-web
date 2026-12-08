// Pruebas de pantalla del Wrapped de «Tu año» (D-173; docs/RESUMENES.md).
// Un año entero sembrado en todas las áreas (y 2025, para la máquina del
// tiempo) con la fecha fija: 15 de diciembre de 2026 en La Paz.
// 1. El recorrido (menos movimiento, para ir con el teclado): de 25 a 35
//    historias, todas las áreas (Perfumes e Inversiones incluidas), nada se
//    sale a lo ancho, el principio de cada una se ve, botones de 44 px o
//    más; 390 × 844 y 320 × 568; oscuro y claro (contraste).
// 2. Avanza solo: la barra se llena y pasa a la siguiente; Pausa
//    (aria-pressed, «En pausa», la barra quieta), la tecla P, mantener
//    apretado pausa (y al soltar no avanza), deslizar cambia de historia.
// 3. Adivina: la pregunta antes del número y no avanza hasta contestar;
//    «¡Le atinaste!» (con confeti), «Eran…» y «Saltar».
// 4. Las cartas (la foto del teléfono; dar vuelta: la rareza y sus
//    números), los recibos (Finanzas: montos solo en pantalla), tu relación
//    con cada cosa, tu mejor día, tu año como un libro, la máquina del
//    tiempo y tu tipo.
// 5. Compartir: la imagen de una carta y la de un recibo (1080 × 1920, sin
//    montos de dinero).
// 6. Menos movimiento: no avanza solo, sin Pausa y la barra llena.
// 7. Tu año como un libro con la IA (D-174, con un puente de mentira): sin
//    puente no hay botón; al puente solo le llegan cifras (ni títulos ni
//    montos); "Escribiendo…", lo que escribió con lo que costó, el foco en
//    el título, "Ver el de Manolo" y volver; se guarda (al abrir de nuevo no
//    se paga otra vez); compartirlo; si falla, el aviso y queda el de reglas.
// Uso: node scripts/e2e/wrapped.js [carpeta-para-capturas]
const fs = require("fs");
const { chromium, servidor, abrir: abrirBase, ok, terminar, auditarContraste } = require("./comun.js");
const SEM = require("./ejercicio-semilla.js");
const HSEM = require("./habitos-semilla.js");
const LSEM = require("./lectura-semilla.js");

const CAPTURAS = process.argv[2] || null;
if (CAPTURAS) fs.mkdirSync(CAPTURAS, { recursive: true });
const HOY = "2026-12-15";
const FECHA = `${HOY}T10:00:00-04:00`;
const ZONA = "America/La_Paz";
const dias = SEM.addDias;
const DIA = f => Date.parse(`${f}T12:00:00Z`);
const txt = (p, sel) => p.$eval(sel, el => el.innerText.replace(/\s+/g, " ").trim()).catch(() => "");
const diapo = p => p.$eval(".anio-wrapped", el => el.dataset.diapo).catch(() => "");
const dow = f => new Date(`${f}T12:00:00Z`).getUTCDay();
// Todos los días de un rango (incluidos), para armar la semilla.
function cadaDia(desde, hasta, fn) { for (let f = desde; f <= hasta; f = dias(f, 1)) fn(f); }

// Miniaturas de verdad (una prenda o un frasco de su color) hechas en la página.
function dibujo() {
  window.__mini = (hex, frasco) => new Promise(r => {
    const c = document.createElement("canvas"); c.width = 200; c.height = 260;
    const g = c.getContext("2d");
    g.fillStyle = frasco ? "#ffffff" : "#ece6dc"; g.fillRect(0, 0, 200, 260);
    g.fillStyle = hex;
    if (frasco) { g.fillRect(55, 90, 90, 140); g.fillStyle = "#c9a227"; g.fillRect(80, 50, 40, 40); }
    else {
      g.beginPath();
      [[62, 50], [138, 50], [166, 86], [146, 98], [142, 220], [58, 220], [54, 98], [34, 86]].forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
      g.closePath(); g.fill();
    }
    r(c.toDataURL("image/jpeg", 0.8));
  });
}

// ---------- La semilla: un año entero ----------
const PRENDAS = [
  ["jean", "abajo", "Jean", "azul-jean", "#4f6f9a", { precio: 300, compra: "2026-02-10", creado: DIA("2026-02-10") }],
  ["pol-n", "arriba", "Polera", "negro", "#151515", { precio: 80 }],
  ["pol-b", "arriba", "Polera", "blanco", "#f4f4f2", {}],
  ["cam-c", "arriba", "Camisa", "celeste", "#8fc3ea", { precio: 250 }],
  ["zap", "zapatos", "Zapatillas", "blanco", "#f4f4f2", { precio: 500, compra: "2026-06-01", creado: DIA("2026-06-01") }],
  ["abr", "abrigos", "Abrigo", "camel", "#c19a6b", { precio: 900 }]
];
function semilla(minis) {
  const seed = SEM.estado(HOY, { semanas: 50 }).__SEED__;
  const h = HSEM.estado(HOY, { dias: 340 }).__SEED__;
  const l = LSEM.estado(HOY, { diasTiempos: 150 }).__SEED__;
  seed["users/test/habitos"] = h["users/test/habitos"];
  seed["users/test/biblia"] = l["users/test/biblia"];
  seed["users/test/libros"] = l["users/test/libros"];
  seed["users/test/libros_frases"] = l["users/test/libros_frases"];
  seed["users/test/tiempos"] = l["users/test/tiempos"];
  // La Biblia: un capítulo del evangelio día por medio (y un salmo de vez en cuando).
  const leidos = {};
  for (let k = 0; k < 330; k += 2) leidos[dias("2026-01-03", k)] = [`John.${(k / 2) % 21 + 1}`].concat(k % 12 ? [] : [`Ps.${(k / 12) % 150 + 1}`]);
  Object.assign(seed["users/test/meta"], h["users/test/meta"], l["users/test/meta"], { biblia_leidos: { dias: leidos } });
  // 2025: corriste menos (para la máquina del tiempo).
  for (let k = 0; k < 36; k++) seed["users/test/running"][`y25_${k}`] = { date: dias("2025-02-02", k * 9), distance: 6 + (k % 3), duration: 42, notes: "" };
  // Finanzas: el sueldo cada mes y los gastos de siempre (2025 y 2026).
  const fin = {};
  let n = 0;
  ["2025", "2026"].forEach(a => {
    for (let m = 1; m <= 12; m++) {
      const mes = `${a}-${String(m).padStart(2, "0")}`;
      if (`${mes}-01` > HOY) break;
      fin[`f${++n}`] = { date: `${mes}-01`, type: "ingreso", category: "sueldo", amount: 7000, note: "" };
      [["comida", 1400 + m * 20], ["transporte", 380], ["vivienda", 1800], ["entretenimiento", 250 + (m % 3) * 90], ["salud", m % 4 ? 0 : 420], ["compras", m % 2 ? 300 : 0], ["suscripciones", 95]]
        .forEach(([cat, monto], k) => { if (monto && `${mes}-${String(3 + k * 3).padStart(2, "0")}` <= HOY) fin[`f${++n}`] = { date: `${mes}-${String(3 + k * 3).padStart(2, "0")}`, type: "gasto", category: cat, amount: monto, note: "" }; });
    }
  });
  // Tarjetas (D-175): la Visa (paga el 15). Gastos con la tarjeta el 5 y el 20
  // de cada mes; el 10 pagas lo del ciclo; en mayo solo una parte (en junio, lo de mayo también).
  for (let m = 1; m <= 11; m++) {
    const mes = `2026-${String(m).padStart(2, "0")}`;
    fin[`tc${m}a`] = { date: `${mes}-05`, type: "gasto", category: "comida", payment: "credito", tarjetaId: "tc_visa", amount: 200, note: "", createdAt: DIA(`${mes}-05`) };
    fin[`tc${m}b`] = { date: `${mes}-20`, type: "gasto", category: "compras", payment: "credito", tarjetaId: "tc_visa", amount: 150, note: "", createdAt: DIA(`${mes}-20`) };
    fin[`tc${m}p`] = { date: `${mes}-10`, type: "transferencia", from: "debito", to: "tarjeta", tarjetaId: "tc_visa", amount: m === 1 ? 200 : m === 5 ? 150 : m === 6 ? 550 : 350, note: "", createdAt: DIA(`${mes}-10`) };
  }
  seed["users/test/finanzas"] = fin;
  seed["users/test/meta"].finanzas_tarjetas = { list: [{ id: "tc_visa", nombre: "Visa", limiteCent: 800000, limite: 8000, diaPago: 15 }] };
  // Bici: dos rodadas por mes de marzo a octubre.
  const bici = {};
  for (let m = 3; m <= 10; m++) [6, 20].forEach((d, k) => { bici[`b${m}_${k}`] = { date: `2026-${String(m).padStart(2, "0")}-${d}`, distance: 28 + m * 2 + k * 6, duration: 90 + m * 4, notes: "" }; });
  seed["users/test/bicicleta"] = bici;
  // Movilidad: los martes de enero a junio.
  const mov = {};
  cadaDia("2026-01-06", "2026-06-30", f => { if (dow(f) === 2) mov[`m${f}`] = { v: 1, rutinaId: "cadera", nombre: "Cadera", fecha: f, completada: 1, duracionSeg: 900, saltados: 0 }; });
  seed["users/test/movilidad"] = mov;
  // Lugares: el café de siempre (7 visitas) y otros nuevos.
  const visitas = fs => Object.fromEntries(fs.map((f, k) => [`v${k}`, { fecha: f, conQuien: "", gastoCent: 4500, nota: "", creado: DIA(f) }]));
  seed["users/test/lugares"] = {
    p1: { v: 1, nombre: "Café del Sol", estado: "visitado", calificacion: 5, volveria: "si", tipo: "cafe", zona: "Sopocachi",
      visitas: visitas(["2026-01-18", "2026-03-07", "2026-05-02", "2026-06-20", "2026-08-15", "2026-10-03", "2026-11-28"]), creado: DIA("2026-01-18"), actualizado: 1 },
    p2: { v: 1, nombre: "Mirador Killi Killi", estado: "visitado", calificacion: 4, volveria: "si", tipo: "paseo", zona: "Villa Pabón", visitas: visitas(["2026-04-12"]), creado: DIA("2026-04-12"), actualizado: 1 },
    p3: { v: 1, nombre: "Pizzería Napoli", estado: "visitado", calificacion: 4, volveria: "si", tipo: "restaurante", zona: "Sopocachi", visitas: visitas(["2026-07-04", "2026-09-19"]), creado: DIA("2026-07-04"), actualizado: 1 }
  };
  // Perfumes: Bleu dos veces por semana todo el año (con su foto), Elixir
  // para las citas y Acqua en el verano (enero y febrero).
  seed["users/test/perfumes"] = {
    bleu: { nombre: "Bleu de Chanel", marca: "Chanel", estado: "tengo", formato: "frasco", concentracion: "edp", familias: ["amaderado", "citrico", "aromatico"],
      notas: { salida: ["Pomelo", "Limón"], corazon: ["Jengibre"], fondo: ["Incienso", "Cedro"] }, ml: 100, nivel: 60, nota: 9, favorito: true,
      fotos: [{ id: "pf-bleu", mini: minis.frasco, ancho: 150, alto: 200 }], creado: DIA("2025-06-01") },
    elixir: { nombre: "Sauvage Elixir", marca: "Dior", estado: "tengo", formato: "decant", concentracion: "elixir", familias: ["especiado", "ambar"],
      notas: { salida: ["Canela"], fondo: ["Ámbar", "Vainilla"] }, ml: 10, nivel: 15, nota: 8, creado: DIA("2026-03-20") },
    acqua: { nombre: "Acqua di Giò Profumo", marca: "Giorgio Armani", estado: "tengo", formato: "frasco", concentracion: "parfum", familias: ["acuatico", "aromatico"],
      notas: { salida: ["Notas marinas", "Bergamota"] }, nota: 7.5, ml: 75, nivel: 90, creado: DIA("2025-11-02") }
  };
  const usos = {};
  let u = 0;
  cadaDia("2026-01-05", dias(HOY, -1), f => {
    if (dow(f) === 1 || dow(f) === 4) usos[`u${++u}`] = { perfumeId: "bleu", fecha: f, ocasion: "trabajo", horas: 8, rociadas: 4, cumplidos: u % 5 ? 0 : 1 };
    else if (dow(f) === 6 && f >= "2026-04-01" && Math.floor(DIA(f) / 604800000) % 2) usos[`u${++u}`] = { perfumeId: "elixir", fecha: f, ocasion: "cita", horas: 9, rociadas: 2, cumplidos: 1 };
    else if (f < "2026-03-01" && dow(f) === 3) usos[`u${++u}`] = { perfumeId: "acqua", fecha: f, ocasion: "diario", horas: 5, rociadas: 3 };
  });
  seed["users/test/perfumes_usos"] = usos;
  // Ropa: el jean casi todo el año (con su foto), poleras y camisa que van rotando.
  const ropa = {};
  PRENDAS.forEach(([id, grupo, tipo, color, , extra], k) => {
    ropa[id] = Object.assign({ v: 1, grupo, tipo, colores: [{ id: color }], estado: "activa", creado: DIA("2026-01-02"), fotos: [{ id: `f-${id}`, mini: minis.ropa[k], ancho: 200, alto: 260 }] }, extra);
  });
  const rusos = {};
  let r = 0;
  cadaDia("2026-01-05", dias(HOY, -1), f => {
    if (dow(f) === 0) return;
    const arriba = ["pol-n", "cam-c", "pol-b"][r++ % 3];
    if (r % 2) rusos[f] = { prendas: ["jean", arriba].concat(f >= "2026-06-01" ? ["zap"] : []).concat(f >= "2026-06-01" && f <= "2026-08-31" ? ["abr"] : []), actualizado: DIA(f) };
  });
  seed["users/test/ropa"] = ropa;
  seed["users/test/ropa_usos"] = rusos;
  // Inversiones: VOO cada mes, QQQ un mes sí y otro no, y los dividendos.
  const inv = {};
  for (let m = 1; m <= 12; m++) {
    const f = `2026-${String(m).padStart(2, "0")}-05`;
    if (f > HOY) break;
    inv[`c${m}`] = { v: 1, tipo: "compra", fecha: f, ticker: "VOO", cantidad: 0.16, precio: 560 + m * 6, comision: 0, broker: "", nota: "", creado: DIA(f) };
    if (m % 2) inv[`q${m}`] = { v: 1, tipo: "compra", fecha: f, ticker: "QQQ", cantidad: 0.1, precio: 450 + m * 5, comision: 0, broker: "", nota: "", creado: DIA(f) };
    if (m % 3 === 0) inv[`d${m}`] = { v: 1, tipo: "dividendo", fecha: `2026-${String(m).padStart(2, "0")}-28`, ticker: "VOO", monto: 1.2 * m / 3, nota: "", creado: DIA(f) };
  }
  seed["users/test/inversiones"] = inv;
  return seed;
}
async function hacerSemilla(browser, base) {
  const p = await abrirBase(browser, base, { __SEED__: {} }, { hash: "#inicio", init: dibujo });
  const minis = await p.evaluate(hs => Promise.all(hs.map(h => window.__mini(h))).then(ropa => window.__mini("#1f3f7a", true).then(frasco => ({ ropa, frasco }))), PRENDAS.map(x => x[4]));
  await p.context().close();
  return semilla(minis);
}

// o.puente: la dirección de un puente de mentira (si no, sin puente).
async function abrir(browser, base, seed, o) {
  const p = await abrirBase(browser, base, Object.assign({ __SEED__: seed }, o && o.puente ? { "manolo.puente": o.puente } : {}), Object.assign({ hash: "#inicio", zona: ZONA, fecha: FECHA, init: dibujo }, o));
  for (let k = 0; k < 30 && !(await p.$eval("body", b => getComputedStyle(b).display).catch(() => "")); k++) await p.waitForTimeout(100);
  await p.waitForTimeout(2200);
  // La foto grande de Bleu, guardada en el teléfono (IndexedDB), como cuando la sacas.
  await p.evaluate(async () => {
    const c = document.createElement("canvas"); c.width = 480; c.height = 640;
    const g = c.getContext("2d");
    g.fillStyle = "#ffffff"; g.fillRect(0, 0, 480, 640);
    g.fillStyle = "#1f3f7a"; g.fillRect(140, 230, 200, 330);
    g.fillStyle = "#c9a227"; g.fillRect(200, 140, 80, 90);
    const blob = await new Promise(r => c.toBlob(r, "image/jpeg", 0.85));
    await window.PerfumesDatos.Fotos.guardar({ id: "pf-bleu", perfumeId: "bleu", blob, mini: "", ancho: 480, alto: 640, creado: Date.now() });
  });
  return p;
}
async function verAnio(p) {
  await p.click("#anio-inicio [data-anio-abrir]");
  await p.waitForSelector(".anio-wrapped[data-diapo='portada']", { timeout: 5000 });
  await p.waitForTimeout(300);
}

// ---------- 1. El recorrido ----------
// Con el teclado, de la primera a la última; por cada una: su id, su tipo,
// si algo se sale a lo ancho, si el principio se ve y los botones chicos.
async function recorrer(p, carpeta, sufijo, contraste) {
  const vistas = [];
  for (let k = 0; k < 45; k++) {
    await p.waitForTimeout(150);
    const v = await p.evaluate(() => {
      const el = document.querySelector(".anio-wrapped"), sl = el.querySelector(".hb-wr-slide");
      const r = sl.getBoundingClientRect(), primero = sl.firstElementChild.getBoundingClientRect();
      const ancho = [...sl.querySelectorAll("*")].filter(x => x.getBoundingClientRect().right > innerWidth + 1).map(x => x.className || x.tagName).slice(0, 2);
      const chicos = [...el.querySelectorAll("button")].filter(b => b.offsetParent && !b.disabled && !b.classList.contains("hb-wr-zona"))
        .map(b => ({ t: (b.getAttribute("aria-label") || b.innerText).trim().slice(0, 20), h: Math.round(b.getBoundingClientRect().height), w: Math.round(b.getBoundingClientRect().width) }))
        .filter(b => b.h < 44 || b.w < 44);
      const s = window.ResumenAnioUI.diapositiva();
      return { id: el.dataset.diapo, tipo: el.dataset.tipo || "", tema: el.dataset.tema, cuenta: el.querySelector(".hb-wr-cuenta").textContent, adivina: !!s.adivina, ia: !!sl.querySelector("[data-anio-libro-ia]"),
        texto: sl.innerText.replace(/\s+/g, " ").trim(), ancho, arriba: primero.top >= r.top - 1, chicos, compartir: !!sl.querySelector("[data-anio-compartir]") };
    });
    if (contraste) v.contraste = await p.evaluate(auditarContraste);
    vistas.push(v);
    if (carpeta) await p.screenshot({ path: `${carpeta}/${String(k + 1).padStart(2, "0")}-${v.id}${sufijo}.png` });
    const [a, b] = v.cuenta.split(" de ").map(x => parseInt(x, 10));
    if (a === b) break;
    await p.keyboard.press("ArrowRight");
  }
  return vistas;
}
async function fase1(browser, base, seed, ancho, alto, esquema) {
  console.log(`\nEl Wrapped, el recorrido (${ancho} × ${alto}, ${esquema === "light" ? "claro" : "oscuro"})`);
  const p = await abrir(browser, base, seed, { ancho, alto, menosMovimiento: true, esquema });
  ok(await p.isVisible("#anio-inicio"), "diciembre: la tarjeta «Tu año» en Inicio");
  await verAnio(p);
  const vs = await recorrer(p, CAPTURAS && ancho === 390 ? CAPTURAS : null, esquema === "light" ? "-claro" : "", esquema === "light" || ancho === 320);
  const ids = vs.map(v => v.id);
  ok(vs.length >= 25 && vs.length <= 35, `entre 25 y 35 historias (${vs.length}): ${ids.join(", ")}`);
  ok(["perfumes", "inversiones", "finanzas", "ropa", "lugares", "biblia", "libros", "running", "bici", "gimnasio", "habitos", "movilidad", "manana"].every(x => ids.includes(x)), "todas las áreas, Perfumes e Inversiones incluidas");
  ok(["carta-perfume", "carta-prenda", "recibo-perfumes", "recibo-gastos", "recibo-km", "relaciones", "mejordia", "primero", "libro", "tipo", "contra"].every(x => ids.includes(x)), "cartas, recibos, tu relación, tu mejor día, lo primero, tu libro, tu tipo y la máquina del tiempo");
  const tj = vs.find(v => v.id === "tarjetas");
  ok(tj && ids.indexOf("tarjetas") > ids.indexOf("recibo-gastos") && /tarjetas pagadas completas/.test(tj.texto) && /De 11 meses con algo que pagar\./.test(tj.texto) && /Tu mejor racha: 6 meses seguidos\./.test(tj.texto)
    && /Les pagaste Bs 3\.700 en el año\./.test(tj.texto) && /Solo para ti/.test(tj.texto), `Tarjetas: 10 de 11 meses pagadas completas, con la racha y lo pagado (solo para ti)${tj ? "" : ": no está"}`);
  const adiv = vs.filter(v => v.adivina).length;
  ok(adiv >= 3 && adiv <= 4, `de 3 a 4 adivinanzas (${adiv})`);
  ok(vs.every(v => !v.ancho.length), `nada se sale a lo ancho${vs.filter(v => v.ancho.length).map(v => `: ${v.id} (${v.ancho.join(", ")})`).join("")}`);
  ok(vs.every(v => v.arriba), `el principio de cada una se ve${vs.filter(v => !v.arriba).map(v => `: ${v.id}`).join("")}`);
  const chicos = vs.filter(v => v.chicos.length);
  ok(!chicos.length, `botones de 44 px o más${chicos.map(v => `: ${v.id} ${JSON.stringify(v.chicos)}`).join("")}`);
  if (vs[0].contraste) {
    const malos = vs.filter(v => v.contraste.length);
    ok(!malos.length, `contraste de 4,5:1 o más${malos.slice(0, 4).map(v => `: ${v.id} «${v.contraste[0].texto}» ${v.contraste[0].k}`).join("")}`);
  }
  const gastos = vs.find(v => v.id === "recibo-gastos");
  ok(gastos && /Bs\s?\d/.test(gastos.texto) && /%/.test(gastos.texto) && /Solo para ti/.test(gastos.texto), "el recibo de tus gastos: montos y % en pantalla, «Solo para ti»");
  const inv = vs.find(v => v.id === "inversiones");
  ok(inv && /Solo para ti/.test(inv.texto), "Inversiones: «Solo para ti»");
  ok(vs.find(v => v.id === "libro") && !vs.some(v => v.ia), "sin puente, tu libro sin el botón de la IA");
  ok(!p.errores.length, `sin errores de página${p.errores.length ? `: ${p.errores[0]}` : ""}`);
  await p.context().close();
  return vs;
}

// ---------- 2 a 5. Avanza solo, Pausa, adivinar, las cartas y compartir ----------
// Cuánto de la barra de la historia está lleno (de 0 a 1).
const barra = p => p.$eval(".hb-wr-progreso .is-on", s => s.querySelector("i").getBoundingClientRect().width / s.getBoundingClientRect().width);
async function hasta(p, cond, max) {
  for (let k = 0; k < (max || 40); k++) {
    if (await p.evaluate(cond)) return true;
    await p.keyboard.press("ArrowRight");
    await p.waitForTimeout(90);
  }
  return p.evaluate(cond);
}
// El tamaño de un PNG (su cabecera) y el color de un punto (en la página).
const medidas = f => { const b = fs.readFileSync(f); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };
const colorEn = (p, f, x, y) => p.evaluate(([src, x, y]) => new Promise(res => {
  const img = new Image();
  img.onload = () => { const c = document.createElement("canvas"); c.width = img.width; c.height = img.height; const g = c.getContext("2d"); g.drawImage(img, 0, 0); res(Array.from(g.getImageData(x, y, 1, 1).data)); };
  img.src = src;
}), [`data:image/png;base64,${fs.readFileSync(f).toString("base64")}`, x, y]);
async function fase2(browser, base, seed) {
  console.log("\nEl Wrapped: avanza solo, Pausa, mantener apretado, deslizar, adivinar, las cartas y compartir");
  const p = await abrir(browser, base, seed, { ancho: 390, alto: 844 });
  await verAnio(p);
  const dlg = await p.evaluate(() => { const el = document.querySelector(".anio-wrapped"); return { rol: el.getAttribute("role"), modal: el.getAttribute("aria-modal"), vivo: el.querySelector(".hb-wr-slide").getAttribute("aria-live"), foco: document.activeElement.matches(".hb-wr-cerrar") }; });
  ok(dlg.rol === "dialog" && dlg.modal === "true" && dlg.vivo === "polite" && dlg.foco, "VoiceOver: un diálogo con una región viva y el foco en «Cerrar»");
  ok(await p.isVisible(".anio-pausa") && (await p.getAttribute(".anio-pausa", "aria-pressed")) === "false" && (await p.$(".anio-wrapped.is-auto")) !== null, "Pausa a la vista");
  ok(/Avanza solo/.test(await txt(p, ".hb-wr-slide")), "la portada dice que avanza solo y cómo pausar");
  const w1 = await barra(p);
  await p.waitForTimeout(1200);
  const w2 = await barra(p);
  ok(w2 > w1 + 0.08, `la barra se llena (${Math.round(w1 * 100)} → ${Math.round(w2 * 100)} %)`);
  ok(await p.$eval(".hb-wr-progreso .is-on", s => s.getBoundingClientRect().width > 25), "la barra de la que ves, más larga");
  // Pausa: la barra se queda quieta.
  await p.click(".anio-pausa");
  const w3 = await barra(p);
  await p.waitForTimeout(1000);
  const w4 = await barra(p);
  ok((await p.getAttribute(".anio-pausa", "aria-pressed")) === "true" && /En pausa/.test(await txt(p, ".hb-wr-cuenta")) && Math.abs(w4 - w3) < 0.01, `Pausa: la barra quieta y «En pausa» (${Math.round(w3 * 100)} → ${Math.round(w4 * 100)} %)`);
  if (CAPTURAS) await p.screenshot({ path: `${CAPTURAS}/wr-pausa.png` });
  await p.keyboard.press("p");
  ok((await p.getAttribute(".anio-pausa", "aria-pressed")) === "false" && !/En pausa/.test(await txt(p, ".hb-wr-cuenta")), "la tecla P la saca de la pausa");
  // Avanza sola (la portada dura 6 segundos).
  await p.waitForFunction(() => document.querySelector(".anio-wrapped").dataset.diapo !== "portada", null, { timeout: 12000 }).catch(() => {});
  ok(await diapo(p) === "primero", `sola, pasa a la siguiente (${await diapo(p)})`);
  // Mantener apretado: pausa mientras dure y al soltar no avanza.
  const antes = await diapo(p);
  await p.mouse.move(200, 760);
  await p.mouse.down();
  await p.waitForTimeout(600);
  const apretado = (await p.$(".anio-wrapped.is-quieto")) !== null;
  const wa = await barra(p);
  await p.waitForTimeout(500);
  const wb = await barra(p);
  await p.mouse.up();
  await p.waitForTimeout(300);
  ok(apretado && Math.abs(wb - wa) < 0.01 && await diapo(p) === antes && !(await p.$(".anio-wrapped.is-quieto")), "mantener apretado pausa y al soltar sigue en la misma");
  // Deslizar: a la izquierda avanza, a la derecha vuelve.
  await p.mouse.move(330, 760);
  await p.mouse.down();
  await p.mouse.move(200, 765, { steps: 3 });
  await p.mouse.move(60, 770, { steps: 3 });
  await p.mouse.up();
  await p.waitForTimeout(300);
  const tras = await diapo(p);
  await p.mouse.move(60, 760);
  await p.mouse.down();
  await p.mouse.move(330, 765, { steps: 6 });
  await p.mouse.up();
  await p.waitForTimeout(300);
  ok(tras !== antes && await diapo(p) === antes, `deslizar a la izquierda avanza (${tras}) y a la derecha vuelve`);
  // Los números suben y terminan en el de verdad.
  await p.waitForTimeout(1200);

  // ---- Adivina ----
  const enAdivina = () => !!document.querySelector(".anio-opciones");
  ok(await hasta(p, enAdivina), "llega a una adivinanza");
  const q = await p.evaluate(() => ({ id: document.querySelector(".anio-wrapped").dataset.diapo, n: document.querySelectorAll(".anio-opcion").length, grande: !!document.querySelector(".hb-wr-slide .hb-wr-grande"),
    quieto: document.querySelector(".anio-wrapped").classList.contains("is-quieto"), correcta: window.ResumenAnioUI.diapositiva().adivina.correcta, t: document.querySelector(".anio-pregunta").innerText }));
  const chicas = await p.$$eval(".anio-opcion, .anio-saltar", bs => bs.filter(b => b.getBoundingClientRect().height < 44).length);
  ok(q.n === 3 && !q.grande && q.quieto && !chicas, `${q.id}: «${q.t}», 3 opciones de 44 px o más, sin el número y espera`);
  await p.waitForTimeout(1200);
  if (CAPTURAS) await p.screenshot({ path: `${CAPTURAS}/wr-adivina.png` });
  ok(await diapo(p) === q.id, "no avanza hasta que contestas");
  await p.click(`.anio-opcion[data-anio-opcion="${q.correcta}"]`);
  await p.waitForTimeout(250);
  const r1 = await p.evaluate(() => ({ r: (document.querySelector(".anio-resultado") || {}).innerText || "", grande: !!document.querySelector(".hb-wr-slide .hb-wr-grande"), confeti: !!document.querySelector(".anio-confeti"), quieto: document.querySelector(".anio-wrapped").classList.contains("is-quieto") }));
  ok(/¡Le atinaste!/.test(r1.r) && r1.grande && r1.confeti && !r1.quieto, `acertar: «${r1.r}», el número, confeti y sigue avanzando`);
  if (CAPTURAS) await p.screenshot({ path: `${CAPTURAS}/wr-atinaste.png` });
  await p.keyboard.press("ArrowRight");
  ok(await hasta(p, enAdivina), "la siguiente adivinanza");
  const q2 = await p.evaluate(() => ({ id: document.querySelector(".anio-wrapped").dataset.diapo, correcta: window.ResumenAnioUI.diapositiva().adivina.correcta, ops: Array.from(document.querySelectorAll(".anio-opcion")).map(b => b.innerText) }));
  await p.click(`.anio-opcion[data-anio-opcion="${(q2.correcta + 1) % 3}"]`);
  await p.waitForTimeout(250);
  const r2 = await txt(p, ".anio-resultado");
  ok(r2 === `Eran ${q2.ops[q2.correcta]} (elegiste ${q2.ops[(q2.correcta + 1) % 3]})`, `fallar: «${r2}» (${q2.id})`);
  await p.keyboard.press("ArrowRight");
  ok(await hasta(p, enAdivina), "otra adivinanza");
  await p.click(".anio-saltar");
  await p.waitForTimeout(250);
  ok(!(await p.$(".anio-resultado")) && (await p.$(".hb-wr-slide .hb-wr-grande")) !== null, "«Saltar» muestra el número sin decir nada");

  // Lo que sigue, en pausa (para mirar con calma, como haría uno).
  await p.click(".anio-pausa");
  // ---- La carta del perfume: la foto del teléfono, darla vuelta y compartirla ----
  ok(await hasta(p, () => document.querySelector(".anio-wrapped").dataset.diapo === "carta-perfume"), "la carta de tu perfume del año");
  await p.waitForTimeout(300);
  const src = await p.$eval(".anio-carta-foto", i => i.getAttribute("src")).catch(() => "");
  ok(/^blob:/.test(src), `con la foto grande del teléfono (${src.slice(0, 12)}…)`);
  if (CAPTURAS) await p.screenshot({ path: `${CAPTURAS}/wr-carta-frente.png` });
  await p.click(".anio-voltear");
  await p.waitForTimeout(900);
  const v = await p.evaluate(() => ({ clase: document.querySelector(".anio-carta").classList.contains("is-vuelta"), pressed: document.querySelector(".anio-voltear").getAttribute("aria-pressed"),
    frente: document.querySelector(".anio-cara.is-frente").getAttribute("aria-hidden"), atras: document.querySelector(".anio-cara.is-atras").getAttribute("aria-hidden"), t: document.querySelector(".anio-cara.is-atras").innerText.replace(/\s+/g, " ") }));
  ok(v.clase && v.pressed === "true" && v.frente === "true" && v.atras === null && /Legendaria/i.test(v.t) && /Veces \d+/.test(v.t), `darla vuelta: la rareza y sus números («${v.t}»)`);
  if (CAPTURAS) await p.screenshot({ path: `${CAPTURAS}/wr-carta-atras.png` });
  const [d1] = await Promise.all([p.waitForEvent("download", { timeout: 15000 }).catch(() => null), p.click("[data-anio-compartir]")]);
  const f1 = CAPTURAS ? `${CAPTURAS}/wr-img-carta.png` : `${require("os").tmpdir()}/wr-img-carta.png`;
  if (d1) await d1.saveAs(f1);
  const azul = d1 ? await colorEn(p, f1, 540, 824) : [0, 0, 0];
  ok(d1 && d1.suggestedFilename() === "mi-2026-carta-perfume.png" && medidas(f1).join("×") === "1080×1920" && azul[2] > azul[0] + 40, `la imagen de la carta: 1080 × 1920, con la foto del frasco (${azul.slice(0, 3)})`);
  await p.click(".anio-carta");
  await p.waitForTimeout(800);
  ok(!(await p.$(".anio-carta.is-vuelta")), "tocar la carta la vuelve al frente");

  // ---- El recibo de tus gastos: montos en pantalla; la imagen, sin montos ----
  ok(await hasta(p, () => document.querySelector(".anio-wrapped").dataset.diapo === "recibo-gastos"), "el recibo de tus gastos");
  const enPantalla = await txt(p, ".anio-recibo");
  const plan = await p.evaluate(() => { const c = document.createElement("canvas"); return window.ResumenImagen.planDiapositiva(window.ResumenAnioUI.diapositiva(), window.ResumenImagen.medidor(c), 2026).textos.map(t => t.t); });
  ok(/Bs\s?\d/.test(enPantalla) && !plan.some(t => /\bBs\b|\d{2}\.\d{3}/.test(t)) && plan.some(t => /%/.test(t)), `en pantalla con montos; la imagen solo con % (${plan.filter(t => /%/.test(t)).slice(0, 3).join(" · ")})`);
  const [d2] = await Promise.all([p.waitForEvent("download", { timeout: 15000 }).catch(() => null), p.click("[data-anio-compartir]")]);
  if (d2 && CAPTURAS) await d2.saveAs(`${CAPTURAS}/wr-img-recibo-gastos.png`);
  ok(d2 && d2.suggestedFilename() === "mi-2026-recibo-gastos.png", "«Compartir» el recibo");
  // Las otras imágenes (para mirarlas).
  if (CAPTURAS) {
    for (const id of ["primero", "recibo-km", "recibo-perfumes", "carta-prenda", "relaciones", "mejordia", "contra", "libro", "tipo"]) {
      for (let k = 0; k < 40 && !/^1 de/.test(await txt(p, ".hb-wr-cuenta")); k++) await p.keyboard.press("ArrowLeft");
      for (let k = 0; k < 40 && await diapo(p) !== id; k++) await p.keyboard.press("ArrowRight");
      await p.waitForTimeout(400);
      const [d] = await Promise.all([p.waitForEvent("download", { timeout: 15000 }).catch(() => null), p.click("[data-anio-compartir]")]);
      if (d) await d.saveAs(`${CAPTURAS}/wr-img-${id}.png`);
    }
  }
  await p.keyboard.press("Escape");
  await p.waitForTimeout(400);
  ok(!(await p.$(".anio-wrapped")), "Escape lo cierra");
  ok(!p.errores.length, `sin errores de página${p.errores.length ? `: ${p.errores[0]}` : ""}`);
  await p.context().close();
}

// ---------- 6. Menos movimiento ----------
async function fase3(browser, base, seed) {
  console.log("\nEl Wrapped con «menos movimiento»");
  const p = await abrir(browser, base, seed, { ancho: 390, alto: 844, menosMovimiento: true });
  await verAnio(p);
  const r = await p.evaluate(() => {
    const el = document.querySelector(".anio-wrapped"), on = el.querySelector(".hb-wr-progreso .is-on");
    return { pausa: !!el.querySelector(".anio-pausa"), auto: el.classList.contains("is-auto"), llena: Math.abs(on.querySelector("i").getBoundingClientRect().width - on.getBoundingClientRect().width) < 1 };
  });
  ok(!r.pausa && !r.auto && r.llena, "no avanza solo: sin Pausa y la barra llena");
  ok(/Toca a la derecha para avanzar/.test(await txt(p, ".hb-wr-slide")) && !/Avanza solo/.test(await txt(p, ".hb-wr-slide")), "la portada dice cómo avanzar");
  await p.waitForTimeout(7000);
  ok(await diapo(p) === "portada", "7 segundos después sigue en la portada");
  ok(!p.errores.length, `sin errores de página${p.errores.length ? `: ${p.errores[0]}` : ""}`);
  await p.context().close();
}

// ---------- 7. Tu año como un libro con la IA (D-174) ----------
const PUENTE = "https://puente.prueba";
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "Authorization, Content-Type", "Access-Control-Allow-Methods": "GET, POST, OPTIONS" };
// Un puente de mentira: contesta /quien (versión 12) y /libro con `respuesta(cuerpo)`.
function puenteFalso(respuesta) {
  const est = { pedidos: [] };
  est.libros = () => est.pedidos.filter(x => x.ruta === "/libro");
  est.rutas = async ctx => {
    await ctx.route(`${PUENTE}/**`, async route => {
      const req = route.request();
      if (req.method() === "OPTIONS") return route.fulfill({ status: 204, headers: CORS });
      const u = new URL(req.url());
      const cuerpo = req.postData() ? JSON.parse(req.postData()) : null;
      est.pedidos.push({ ruta: u.pathname, latidos: u.searchParams.get("latidos"), auth: req.headers().authorization, cuerpo });
      const json = (status, c) => route.fulfill({ status, headers: CORS, contentType: "application/json", body: JSON.stringify(c) });
      if (u.pathname === "/quien") return json(200, { permitido: true, uid: "test", lista: true, version: 12, gasto: { mes: "2026-12", usd: 0.4, veces: 5, tope: 8 } });
      if (u.pathname === "/libro") { await new Promise(r => setTimeout(r, 700)); return json(200, respuesta(cuerpo)); }
      return json(404, { error: "ruta" });
    });
  };
  return est;
}
const LIBRO_IA = c => ({
  libro: { titulo: "El año en que no paraste", capitulos: c.etapas.map((e, k) => ({ titulo: `Capítulo de prueba ${k + 1}`, texto: `${e.cifras[0]}, y lo demás.` })), cierre: "Lo que repites te arma." },
  costo: 0.0123, gasto: { mes: "2026-12", usd: 0.41, veces: 6, tope: 8 }
});
async function alLibro(p) {
  for (let k = 0; k < 40 && await diapo(p) !== "libro"; k++) await p.keyboard.press("ArrowRight");
  await p.waitForTimeout(200);
}
async function fase4(browser, base, seed) {
  console.log("\nEl Wrapped: tu año como un libro con la IA (puente de mentira)");
  const est = puenteFalso(LIBRO_IA);
  let p = await abrir(browser, base, seed, { ancho: 390, alto: 844, menosMovimiento: true, puente: PUENTE, rutas: est.rutas });
  await verAnio(p);
  await alLibro(p);
  const reglas = await txt(p, ".anio-libro-t");
  await p.waitForSelector("[data-anio-libro-ia]", { timeout: 6000 }).catch(() => {});
  const b = await p.$eval("[data-anio-libro-ia]", x => ({ t: x.innerText.trim(), h: x.getBoundingClientRect().height })).catch(() => null);
  ok(b && /Escribirlo con la IA/.test(b.t) && b.h >= 44 && /solo le llegan las cifras/.test(await txt(p, ".anio-ia")), `con el puente: «Escribirlo con la IA» (${b && Math.round(b.h)} px) y que solo van cifras`);
  if (CAPTURAS) await p.screenshot({ path: `${CAPTURAS}/wr-libro-boton.png` });
  await p.click("[data-anio-libro-ia]");
  await p.waitForTimeout(150);
  ok(/Escribiendo/.test(await txt(p, ".anio-ia")) && await p.$eval(".anio-ia-btn", x => x.disabled), "«Escribiendo…» mientras la IA piensa");
  await p.waitForFunction(() => /Escrito con la IA/.test((document.querySelector(".anio-ia") || {}).innerText || ""), null, { timeout: 8000 }).catch(() => {});
  const r = await p.evaluate(() => ({ t: document.querySelector(".anio-libro-t").innerText, caps: Array.from(document.querySelectorAll(".anio-capitulos li")).map(li => li.innerText.replace(/\s+/g, " ")),
    cierre: (document.querySelector(".anio-libro-cierre") || {}).innerText || "", nota: document.querySelector(".anio-ia").innerText.replace(/\s+/g, " "), foco: document.activeElement && document.activeElement.classList.contains("anio-libro-t") }));
  ok(r.t === "El año en que no paraste" && /^CAPÍTULO 1 · ENERO A MARZO Capítulo de prueba 1\. /i.test(r.caps[0]) && r.cierre === "Lo que repites te arma." && /costó US\$ 0,01/.test(r.nota) && r.foco,
    `lo que escribió la IA, lo que costó y el foco en el título («${r.t}» · ${r.caps[0]} · ${r.nota})`);
  if (CAPTURAS) await p.screenshot({ path: `${CAPTURAS}/wr-libro-ia.png` });
  // Lo que le llegó al puente: solo cifras.
  const pedido = est.libros()[0];
  const titulos = await p.evaluate(() => (window.LibrosDatos && window.LibrosDatos.lista ? window.LibrosDatos.lista().map(l => l.titulo) : []));
  const todo = JSON.stringify(pedido && pedido.cuerpo);
  ok(pedido && pedido.latidos === "1" && /^Bearer /.test(pedido.auth || "") && pedido.cuerpo.anio === 2026 && pedido.cuerpo.etapas.length >= 3 && /km corriendo/.test(todo)
    && !/Bs|\$|«|»|Bleu|Jean|Café del Sol/.test(todo) && titulos.length && titulos.every(t => !todo.includes(t)),
    `al puente solo le llegan cifras (${pedido && pedido.cuerpo.etapas[0].cifras.slice(0, 3).join(" · ")})`);
  // Ver el de Manolo y volver.
  await p.click("[data-anio-libro-ver]");
  await p.waitForTimeout(200);
  const deManolo = await txt(p, ".anio-libro-t");
  await p.click("[data-anio-libro-ver]");
  await p.waitForTimeout(200);
  ok(deManolo === reglas && /^El año de/.test(deManolo) && (await txt(p, ".anio-libro-t")) === "El año en que no paraste", `«Ver el de Manolo» (${deManolo}) y «Ver el de la IA»`);
  // Compartirlo.
  const [d] = await Promise.all([p.waitForEvent("download", { timeout: 15000 }).catch(() => null), p.click("[data-anio-compartir]")]);
  if (d && CAPTURAS) await d.saveAs(`${CAPTURAS}/wr-img-libro-ia.png`);
  ok(d && d.suggestedFilename() === "mi-2026-libro.png", "compartir tu libro (el de la IA)");
  // Al abrir de nuevo: el de la IA, sin pagar otra vez.
  await p.keyboard.press("Escape");
  await p.waitForTimeout(400);
  await p.evaluate(() => window.ResumenAnioUI.abrir(2026));
  await p.waitForTimeout(400);
  await alLibro(p);
  ok((await txt(p, ".anio-libro-t")) === "El año en que no paraste" && est.libros().length === 1, "al abrirlo de nuevo, el de la IA (sin otro pedido)");
  ok(!p.errores.length, `sin errores de página${p.errores.length ? `: ${p.errores[0]}` : ""}`);
  await p.context().close();

  // Si la IA no puede (el tope del mes): lo dice y queda el de Manolo.
  const mal = puenteFalso(() => ({ error: "tope", mensaje: "Llegaste al tope del mes (US$ 8). La IA vuelve el mes que viene, o sube el tope en Ajustes de Ropa." }));
  p = await abrir(browser, base, seed, { ancho: 390, alto: 844, menosMovimiento: true, puente: PUENTE, rutas: mal.rutas });
  await verAnio(p);
  await alLibro(p);
  await p.waitForSelector("[data-anio-libro-ia]", { timeout: 6000 }).catch(() => {});
  await p.click("[data-anio-libro-ia]");
  await p.waitForSelector(".anio-ia-error", { timeout: 8000 }).catch(() => {});
  const e = await txt(p, ".anio-ia-error");
  ok(/Llegaste al tope del mes/.test(e) && /Queda el de Manolo\./.test(e) && /^El año de/.test(await txt(p, ".anio-libro-t")) && await p.$("[data-anio-libro-ia]") !== null, `si falla, el aviso y queda el de Manolo («${e.slice(0, 40)}…»)`);
  ok(!p.errores.length, `sin errores de página${p.errores.length ? `: ${p.errores[0]}` : ""}`);
  await p.context().close();
}

// Para otras herramientas (Lighthouse): la semilla, abrir y ver el año.
module.exports = { hacerSemilla, abrir, verAnio, HOY, FECHA, PUENTE, puenteFalso, LIBRO_IA };
if (require.main === module) (async () => {
  const srv = await servidor();
  const base = `http://localhost:${srv.address().port}`;
  const browser = await chromium.launch();
  const seed = await hacerSemilla(browser, base);
  // SOLO=4 node scripts/e2e/wrapped.js → solo esa parte (para ir más rápido).
  const solo = process.env.SOLO ? process.env.SOLO.split(",") : null;
  const toca = n => !solo || solo.includes(String(n));
  if (toca(1)) {
    await fase1(browser, base, seed, 390, 844, "dark");
    await fase1(browser, base, seed, 390, 844, "light");
    await fase1(browser, base, seed, 320, 568, "dark");
  }
  if (toca(2)) await fase2(browser, base, seed);
  if (toca(3)) await fase3(browser, base, seed);
  if (toca(4)) await fase4(browser, base, seed);
  await terminar(browser, srv);
})();
