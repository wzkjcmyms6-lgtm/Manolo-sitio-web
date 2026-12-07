// Imagen para compartir de "Tu semana" (js/resumen-imagen.js, D-136): sin
// montos de dinero y todo dentro de la imagen.
const test = require("node:test");
const assert = require("node:assert/strict");
const I = require("../js/resumen-imagen.js");

const SEMANA = {
  lunes: "2026-11-09", rango: "9 – 15 nov",
  titular: "Semana de récords: 4 entrenos, 21,3 km corriendo y el 82 % de tus hábitos.",
  mejor: [
    { icono: "🏅", texto: "Nuevo récord en 5K: 24:10" },
    { icono: "💰", texto: "Gastaste 18 % menos que tu promedio" },
    { icono: "📚", texto: "Terminaste «Hábitos atómicos» (★★★★★)" }
  ],
  areas: [
    { id: "habitos", nombre: "Hábitos", linea: "82 % de tus hábitos · 4 días perfectos", cambio: { texto: "▲ 9 pts", signo: 1 } },
    { id: "gimnasio", nombre: "Gimnasio", linea: "4 entrenos · 80 series · 14.000 kg · 1 récord", cambio: { texto: "▼ 1 entreno", signo: -1 } },
    { id: "running", nombre: "Running", linea: "21,3 km · 3 carreras · 1:57 h", cambio: { texto: "▲ 11,3 km", signo: 1 } },
    { id: "finanzas", nombre: "Finanzas", linea: "Bs 650 gastados · Bs 5.000 de ingresos", cambio: { texto: "▲ 63 % vs tu promedio", signo: -1 } },
    { id: "bici", nombre: "Bici", linea: "Sin rodadas", cambio: null }
  ]
};

test("la imagen de la semana: sin dinero y con lo importante", () => {
  const p = I.planSemana(SEMANA);
  const textos = p.textos.map(t => t.t);
  const todo = textos.join(" | ");
  assert.equal([p.ancho, p.alto].join("×"), "1080×1920");
  assert.ok(textos.includes("MI SEMANA") && textos.includes("9 – 15 nov") && textos.includes("Manolo"));
  assert.ok(/Semana de récords/.test(todo) && /🏅 Nuevo récord en 5K: 24:10/.test(todo) && /Hábitos atómicos/.test(todo));
  assert.ok(/21,3 km · 3 carreras/.test(todo) && /▲ 11,3 km/.test(todo));
  assert.ok(!/▼/.test(todo), "solo lo que mejoró");
  assert.ok(!/Bs\b|Gastaste|Finanzas|ingresos/.test(todo), "nada de dinero");
  assert.ok(!/Sin rodadas/.test(todo), "lo que no hiciste no va en la imagen");
  // Todo dentro de la imagen (con la medida aproximada).
  p.textos.forEach(t => {
    const w = I.medirAprox(t.t, t.tam);
    const izq = t.alinear === "center" ? t.x - w / 2 : t.x;
    assert.ok(izq >= 0 && izq + w <= p.ancho + 1 && t.y > 0 && t.y < p.alto, `dentro: ${t.t}`);
  });
});

test("cortar líneas y reconocer el dinero", () => {
  const medir = (t, tam) => t.length * tam * 0.5;
  assert.deepEqual(I.lineas("uno dos tres cuatro", 10, 400, 50, medir), ["uno dos", "tres", "cuatro"]);
  assert.deepEqual(I.lineas("", 10, 400, 50, medir), []);
  assert.ok(I.ES_DINERO("Bs 1.240 gastados") && I.ES_DINERO("Gastaste 18 % menos") && !I.ES_DINERO("21,3 km corriendo"));
  // Un titular larguísimo no pasa de 4 líneas.
  const largo = I.planSemana(Object.assign({}, SEMANA, { titular: "palabra ".repeat(200) }));
  assert.ok(largo.textos.filter(t => /^palabra/.test(t.t)).length <= 4);
});

// ---- "Tu año" (fase 4, D-140): cada diapositiva y la imagen final ----
const A = require("../js/resumen-anio.js");
const pad = n => String(n).padStart(2, "0");
function anioEjemplo() {
  const d = {
    hoy: "2026-11-16", running: [], bici: [], gimnasio: [], movilidad: [],
    habitos: { dias: {}, perfectos: [], lista: [] }, libros: { dias: {}, terminados: [] },
    biblia: { caps: [], vers: [], nombres: {} }, finanzas: { movs: [], cats: { casa: "Casa" } }, manana: [], lugares: []
  };
  for (let m = 1; m <= 10; m++) {
    const f = `2026-${pad(m)}-05`;
    d.running.push({ id: `r${m}`, fecha: f, km: 12.5, min: 70, desnivel: 80, mejores: { "5000": 1400 }, records: [] });
    d.gimnasio.push({ fecha: f, nombre: "Pierna", min: 50, series: 20, volumen: 5000, records: 1, ejercicios: ["Sentadilla"] });
    d.finanzas.movs.push({ fecha: f, tipo: "ingreso", cent: 900000, cat: "sueldo" }, { fecha: R2(f), tipo: "gasto", cent: 412345, cat: "casa" });
  }
  d.running.push({ id: "v1", fecha: "2025-03-03", km: 40, min: 220, desnivel: 10, records: [] });
  d.libros.terminados.push({ titulo: "Cien años de soledad", autor: "Gabriel García Márquez", fecha: "2026-06-01", calificacion: 5, paginas: 471 });
  d.extras = { libros: { terminados: 1, paginas: 471, diasLeidos: 30,
    fraseFav: { texto: "La vida no es la que uno vivió, sino la que uno recuerda y cómo la recuerda para contarla.", libro: "Vivir para contarla" } } };
  return A.anio(d, 2026);
}
function R2(f) { return f.slice(0, 8) + "20"; }
function dentro(p) {
  p.textos.forEach(t => {
    const w = I.medirAprox(t.t, t.tam, t.peso, t.fuente);
    const izq = t.alinear === "center" ? t.x - w / 2 : t.alinear === "right" ? t.x - w : t.x;
    assert.ok(izq >= 0 && izq + w <= p.ancho + 1 && t.y > 0 && t.y < p.alto - 60, `dentro: ${t.t}`);
  });
  (p.rayas || []).concat(p.imagenes || []).forEach(r => assert.ok(r.x >= 0 && r.x + r.w <= p.ancho && r.y >= 0 && r.y + r.h <= p.alto, "raya dentro"));
}

test("cada diapositiva del año se comparte como se ve, todo dentro y sin montos", () => {
  const y = anioEjemplo();
  const ds = A.diapositivas(y);
  assert.ok(ds.length >= 8);
  ds.forEach(s => {
    const p = I.planDiapositiva(s, null, 2026);
    dentro(p);
    const todo = p.textos.map(t => t.t).join(" | ");
    assert.ok(todo.startsWith("MI 2026 EN MANOLO") && /Manolo$/.test(todo), s.id);
    assert.ok(!/\bBs\b/.test(todo), `sin montos: ${s.id}`);
  });
  const run = I.planDiapositiva(ds.find(s => s.id === "running"), null, 2026);
  const tRun = run.textos.map(t => t.t);
  assert.ok(tRun.includes("Running") && tRun.includes("125") && tRun.includes("km corriendo"), tRun.join(" | "));
  assert.equal(run.rayas.length, 12, "la raya y una barra por mes hasta noviembre (el año va)");
  assert.ok(run.textos.some(t => /La más larga: 12,5 km/.test(t.t)));
  // Libros: la frase del año entra entera (en varias líneas) con su libro.
  const lib = I.planDiapositiva(ds.find(s => s.id === "libros"), null, 2026).textos.map(t => t.t).join(" ");
  assert.ok(/«La vida no es/.test(lib) && /contarla\.»/.test(lib) && /— Vivir para contarla/.test(lib), lib);
  // Finanzas: solo el porcentaje (es lo que la diapositiva comparte).
  const fin = I.planDiapositiva(ds.find(s => s.id === "finanzas"), null, 2026).textos.map(t => t.t);
  assert.ok(fin.includes("54 %") && !fin.some(t => /\d{3}\.\d{3}|Bs/.test(t)), fin.join(" | "));
  // Contra el año anterior: con su flecha.
  const vs = I.planDiapositiva(ds.find(s => s.id === "contra"), null, 2026).textos.map(t => t.t);
  assert.ok(vs.includes("▲ +85 km corriendo"), vs.join(" | "));
  // El año en números: de a dos, sin salirse.
  const nums = I.planDiapositiva(ds.find(s => s.id === "numeros"), null, 2026);
  assert.ok(nums.textos.some(t => t.t === "días con algo anotado"));
});

test("la imagen final del año: lo destacado, sin Finanzas ni dinero", () => {
  const y = anioEjemplo();
  const p = I.planAnio(y);
  dentro(p);
  const todo = p.textos.map(t => t.t).join(" | ");
  assert.ok(/^MI AÑO EN MANOLO \| 2026 \| Hasta el 16 de noviembre/.test(todo), todo);
  assert.ok(/🏃 125 km corriendo/.test(todo) && /🏋️ 10 entrenos/.test(todo) && /📚 1 libro/.test(todo), todo);
  assert.ok(/Libro del año: «Cien años de soledad»/.test(todo), todo);
  assert.ok(!/Bs|ahorr|gast|ingres|Finanzas/i.test(todo), "sin dinero");
  // Un año que terminó no dice "hasta".
  const viejo = I.planAnio(Object.assign({}, y, { completo: true }));
  assert.ok(!viejo.textos.some(t => /^Hasta el/.test(t.t)));
  assert.ok(I.ES_MONTO("Bs 1.240") && !I.ES_MONTO("54 % de lo que ganaste"));
});

// ---- El Wrapped (D-173): cartas, recibos, tu relación, tu libro, la máquina del tiempo ----
test("las imágenes del Wrapped: la carta con su foto, los recibos sin montos y lo demás, todo dentro", () => {
  const foto = { naturalWidth: 480, naturalHeight: 640 };
  const rz = { id: "legendaria", nombre: "Legendaria", emoji: "🌟" };
  const carta = { id: "carta-perfume", tipo: "carta", eyebrow: "Tu perfume del año",
    carta: { nombre: "Bleu de Chanel", sub: "Chanel", icono: "✨", foto: { fuente: "perfumes", id: "f1", mini: "" }, rareza: rz, datos: [["Veces", "99"], ["Cumplidos", "19"]] } };
  const conFoto = I.planDiapositiva(carta, null, 2026, { foto });
  dentro(conFoto);
  assert.equal(conFoto.imagenes.length, 1);
  assert.deepEqual([conFoto.imagenes[0].img, conFoto.imagenes[0].ajuste, conFoto.imagenes[0].fondo], [foto, "contener", "#ffffff"], "el frasco entero, sobre blanco");
  const tc = conFoto.textos.map(t => t.t);
  assert.ok(tc.includes("Bleu de Chanel") && tc.includes("Chanel") && tc.includes("🌟 LEGENDARIA") && tc.includes("Veces: 99") && tc.includes("Cumplidos: 19"), tc.join(" | "));
  // Sin foto (o sin cargar): el ícono.
  const sinFoto = I.planDiapositiva(carta, null, 2026);
  assert.equal(sinFoto.imagenes.length, 0);
  assert.ok(sinFoto.textos.some(t => t.t === "✨" && t.tam >= 200));
  // Un nombre larguísimo se corta con "…" (no se sale de la carta).
  const largo = I.planDiapositiva(Object.assign({}, carta, { carta: Object.assign({}, carta.carta, { nombre: "Un nombre de perfume larguísimo que no entra" }) }), null, 2026);
  assert.ok(largo.textos.some(t => /…$/.test(t.t)));
  dentro(largo);

  // El recibo de tus gastos: solo porcentajes, nunca montos.
  const gastos = { id: "recibo-gastos", tipo: "recibo", privado: true, eyebrow: "Recibo",
    recibo: { id: "gastos", titulo: "Tus gastos", privado: true, items: [{ nombre: "Vivienda", valor: "Bs 21.600", pct: "41 %" }, { nombre: "Comida", valor: "Bs 18.360", pct: "35 %" }],
      mas: 0, total: { nombre: "Total", valor: "Bs 52.705", pct: "100 %" } } };
  const rg = I.planDiapositiva(gastos, null, 2026);
  dentro(rg);
  const tg = rg.textos.map(t => t.t).join(" | ");
  assert.ok(!/Bs|\d{2}\.\d{3}/.test(tg), tg);
  assert.ok(/41 %/.test(tg) && /35 %/.test(tg) && /TOTAL \| 100 %/.test(tg) && /TUS GASTOS/.test(tg) && /Solo porcentajes/.test(tg), tg);
  assert.ok(rg.textos.filter(t => t.fuente === "mono").length >= 8, "letra de máquina");
  // El de tus km: con sus valores, cuántos más y el total.
  const km = { id: "recibo-km", tipo: "recibo", eyebrow: "Recibo",
    recibo: { id: "km", titulo: "Tus km corriendo", items: Array.from({ length: 8 }, (_, k) => ({ nombre: `Mes ${k + 1}`, valor: `${60 + k} km` })), mas: 3, total: { nombre: "Total", valor: "996 km" } } };
  const rk = I.planDiapositiva(km, null, 2026);
  dentro(rk);
  const tk = rk.textos.map(t => t.t);
  assert.ok(tk.includes("60 km") && tk.includes("y 3 más") && tk.includes("996 km") && tk.includes("¡Gracias por tu año!"), tk.join(" | "));
  assert.ok(rk.rayas[1].color === "#fffdf8" && rk.rayas[1].h > 900, "el papel, del alto del ticket");

  // Tu relación con cada cosa, tu libro y la máquina del tiempo.
  const rel = I.planDiapositiva({ id: "relaciones", tipo: "relaciones", eyebrow: "Tu relación con…", titulo: "Así te llevaste con cada cosa",
    relaciones: [{ nombre: "Running", etiqueta: "Relación seria", porque: "10 de 12 meses", emoji: "💍" }, { nombre: "Perfumes", etiqueta: "Amor de verano", porque: "casi todo entre enero y marzo", emoji: "☀️" }] }, null, 2026);
  dentro(rel);
  const tr = rel.textos.map(t => t.t);
  assert.ok(tr.includes("RUNNING") && tr.includes("💍 Relación seria") && tr.includes("casi todo entre enero y marzo"), tr.join(" | "));
  const lib = I.planDiapositiva({ id: "libro", tipo: "libro", eyebrow: "Tu año como un libro",
    libro: { titulo: "El año de los 996 km corriendo y los 5 libros", capitulos: [{ titulo: "Capítulo 1 · Enero a marzo", texto: "240 km corriendo y el 75 % de tus hábitos." }] } }, null, 2026);
  dentro(lib);
  assert.ok(lib.textos.some(t => t.fuente === "serif" && t.italica) && lib.textos.some(t => t.t === "CAPÍTULO 1 · ENERO A MARZO"));
  const maq = I.planDiapositiva({ id: "contra", tipo: "maquina", eyebrow: "Máquina del tiempo", titulo: "Así cambiaste año a año",
    maquina: { anios: [2024, 2025, 2026], filas: [{ nombre: "Km corriendo", valores: ["50", "252", "996"] }, { nombre: "Ahorro", valores: ["—", "37 %", "40 %"] }, { nombre: "Gastos", valores: ["Bs 1", "Bs 2", "Bs 3"] }] },
    lineas: ["2026: hasta el 15 de diciembre."], lista: [{ texto: "+744 km corriendo", signo: 1 }], listaT: "Contra 2025, a esta altura" }, null, 2026);
  dentro(maq);
  const tm = maq.textos.map(t => t.t);
  assert.ok(["2024", "2025", "2026", "Km corriendo", "996", "37 %", "▲ +744 km corriendo", "Contra 2025, a esta altura"].every(x => tm.includes(x)), tm.join(" | "));
  assert.ok(!tm.some(t => /Bs/.test(t)), "una fila con montos no entra");

  // Tu mejor día: la hoja de calendario y lo que hiciste.
  const dia = I.planDiapositiva({ id: "mejordia", eyebrow: "Tu mejor día", titulo: "El 14 de diciembre", fecha: "2026-12-14",
    lineas: ["Hiciste 8 cosas distintas:"], cosas: ["Corriste 18 km", "Anotaste un gasto en Comida"] }, null, 2026);
  dentro(dia);
  const td = dia.textos.map(t => t.t);
  assert.ok(td.includes("DIC") && td.includes("14") && td.includes("✓ Corriste 18 km"), td.join(" | "));
});

test("la imagen final del año dice tu tipo", () => {
  const y = Object.assign(anioEjemplo(), { wrapped: { tipo: { nombre: "Todoterreno", emoji: "⭐" } } });
  assert.ok(I.planAnio(y).textos.some(t => t.t === "⭐ Mi tipo de 2026: Todoterreno"));
});

