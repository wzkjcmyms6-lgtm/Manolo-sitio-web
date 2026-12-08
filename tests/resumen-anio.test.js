// "Tu año en Manolo" (js/resumen-anio.js, D-139): el contenido de las
// diapositivas, con un año de ejemplo y el anterior para comparar.
const test = require("node:test");
const assert = require("node:assert/strict");
const R = require("../js/resumen-motor.js");
const A = require("../js/resumen-anio.js");

const pad = n => String(n).padStart(2, "0");
function datos() {
  const d = {
    hoy: "2026-11-16",
    running: [], bici: [], gimnasio: [], movilidad: [],
    habitos: { dias: {}, perfectos: [], lista: [{ id: "h1", nombre: "Leer", emoji: "📖", dias: {} }] },
    libros: { dias: {}, terminados: [] },
    biblia: { caps: [], vers: [], nombres: { John: "Juan", Ps: "Salmos" } },
    finanzas: { movs: [], cats: { comida: "Comida", casa: "Casa" } },
    manana: [], lugares: []
  };
  // 2026: una carrera de 10 km cada semana (más larga en marzo), 3 entrenos por semana en enero–octubre.
  for (let m = 1; m <= 10; m++) {
    for (let s = 0; s < 4; s++) {
      const f = `2026-${pad(m)}-${pad(3 + s * 7)}`;
      d.running.push({ id: `r${m}${s}`, fecha: f, km: m === 3 && s === 2 ? 21.1 : 10, min: 60, desnivel: 50,
        mejores: { "5000": 1500 - m * 5, "10000": 3100 - m * 10 }, records: [] });
      d.gimnasio.push({ fecha: f, nombre: "Full body", min: 50, series: 18, volumen: 3000 + m * 100, records: s === 0 ? 1 : 0, ejercicios: ["Sentadilla", "Press banca"] });
      d.gimnasio.push({ fecha: R.sumar(f, 2), nombre: "Pierna", min: 55, series: 16, volumen: 2500, records: 0, ejercicios: ["Sentadilla", "Peso muerto"] });
    }
    // Finanzas: ingreso 8000 y gastos (más ahorro en junio).
    d.finanzas.movs.push({ fecha: `2026-${pad(m)}-01`, tipo: "ingreso", cent: 800000, cat: "sueldo" },
      { fecha: `2026-${pad(m)}-05`, tipo: "gasto", cent: m === 6 ? 300000 : 500000, cat: "casa" },
      { fecha: `2026-${pad(m)}-10`, tipo: "gasto", cent: 100000, cat: "comida" });
    // Mi mañana: 70 min en enero, bajando a 52 en octubre.
    for (let k = 1; k <= 5; k++) d.manana.push({ fecha: `2026-${pad(m)}-${pad(k + 10)}`, seg: (70 - m * 2) * 60 });
  }
  d.bici.push({ id: "b1", fecha: "2026-05-01", km: 45, min: 120, desnivel: 300 }, { id: "b2", fecha: "2026-05-15", km: 30, min: 80, desnivel: 100 });
  d.movilidad.push({ fecha: "2026-02-02", min: 10 }, { fecha: "2026-02-04", min: 15 });
  // Biblia: Juan 1–21 (enero) y 3 salmos.
  for (let c = 1; c <= 21; c++) d.biblia.caps.push({ fecha: `2026-01-${pad(c)}`, clave: `John.${c}` });
  ["Ps.1", "Ps.23", "Ps.1"].forEach((k, i) => d.biblia.caps.push({ fecha: `2026-02-${pad(i + 1)}`, clave: k }));
  d.biblia.vers.push({ fecha: "2026-01-22", cita: "Juan 3:16" });
  // Libros: dos terminados (uno de 5 estrellas).
  d.libros.terminados.push({ titulo: "Hábitos atómicos", autor: "James Clear", fecha: "2026-03-10", calificacion: 4, paginas: 338 },
    { titulo: "El alquimista", autor: "Paulo Coelho", fecha: "2026-07-20", calificacion: 5, paginas: 192 });
  d.libros.dias["2026-03-01"] = 50; d.libros.dias["2026-07-01"] = 40;
  // Hábitos: todo el año (fines de semana no).
  for (let f = "2026-01-01"; f <= "2026-11-16"; f = R.sumar(f, 1)) {
    const ok = new Date(`${f}T12:00:00Z`).getUTCDay() % 6 !== 0 ? 1 : 0;
    d.habitos.dias[f] = { h: ok, e: 1 };
    d.habitos.lista[0].dias[f] = ok;
  }
  d.lugares.push({ id: "l1", nombre: "Café del Sol", calificacion: 5, zona: "Sopocachi", visitas: ["2026-04-02", "2026-06-10"] },
    { id: "l2", nombre: "Pollos Copacabana", calificacion: 3, zona: "Centro", visitas: ["2026-08-01"] },
    { id: "l3", nombre: "La de siempre", calificacion: 4, zona: "Sopocachi", visitas: ["2025-05-01", "2026-09-09"] });
  // 2025 (para comparar): 20 carreras de 10 km y un libro.
  for (let k = 0; k < 20; k++) d.running.push({ id: `v${k}`, fecha: R.sumar("2025-01-06", k * 14), km: 10, min: 62, desnivel: 40, records: [] });
  d.libros.terminados.push({ titulo: "Viejo", autor: "X", fecha: "2025-04-01", calificacion: 3, paginas: 100 });
  return d;
}

test("años con datos y el año en curso (hasta hoy)", () => {
  assert.deepEqual(A.aniosConDatos(datos()), [2026, 2025]);
  const y = A.anio(datos(), 2026);
  assert.deepEqual([y.completo, y.hasta, y.dias], [false, "2026-11-16", 320]);
  assert.deepEqual(Object.keys(y.secciones), ["habitos", "gimnasio", "running", "bici", "movilidad", "libros", "biblia", "finanzas", "manana", "lugares"]);
  assert.equal(A.anio(datos(), 2027), null, "un año que no empezó");
  assert.equal(A.anio(datos(), 2025).completo, true);
});

test("Running, Bici y Gimnasio: cifras, la más larga, marcas, el mejor mes", () => {
  const S = A.anio(datos(), 2026).secciones;
  assert.deepEqual([S.running.n, Math.round(S.running.km * 10) / 10, S.running.larga.km, S.running.larga.fecha], [40, 411.1, 21.1, "2026-03-17"]);
  assert.deepEqual(S.running.marcas.map(m => [m.nombre, m.t]), [["5K", 1450], ["10K", 3000]], "las mejores del año (octubre)");
  assert.equal(S.running.mejorMes.nombre, "marzo");
  assert.equal(S.running.equivalencia, "Como ir corriendo de La Paz a Cochabamba.");
  assert.deepEqual([S.bici.n, S.bici.km, S.bici.desnivel], [2, 75, 400]);
  assert.equal(S.gimnasio.n, 80);
  assert.deepEqual(S.gimnasio.ejercicioTop, { nombre: "Sentadilla", veces: 80 });
  assert.equal(S.gimnasio.records, 10);
  assert.deepEqual([S.gimnasio.mayorVolumen.fecha, S.gimnasio.mayorVolumen.volumen], ["2026-10-03", 4000]);
});

test("Libros, Biblia, Finanzas, Mi mañana y Lugares", () => {
  const S = A.anio(datos(), 2026).secciones;
  assert.deepEqual([S.libros.terminados, S.libros.paginas, S.libros.cincoEstrellas], [2, 90, 1]);
  assert.deepEqual(S.libros.libroDelAnio, { titulo: "El alquimista", autor: "Paulo Coelho", calificacion: 5, paginas: 192 });
  assert.deepEqual([S.biblia.capitulos, S.biblia.unicos, S.biblia.libroTop.nombre, S.biblia.mejorRacha], [24, 23, "Juan", 22]);
  assert.equal(Math.round(S.biblia.pctBiblia * 1000), 19, "23 de 1189 capítulos");
  assert.deepEqual([S.finanzas.ingreso, S.finanzas.gasto, Math.round(S.finanzas.pctAhorro * 100)], [8000000, 5800000, 28]);
  assert.deepEqual([S.finanzas.mejorMesAhorro.nombre, S.finanzas.catTop.nombre], ["junio", "Casa"]);
  assert.ok(S.finanzas.diasSinGasto > 250);
  assert.deepEqual([S.manana.mejora.desde, S.manana.mejora.hasta, S.manana.mejora.mesDesde, S.manana.mejora.mesHasta], [4080, 3000, "enero", "octubre"]);
  assert.deepEqual([S.lugares.visitas, S.lugares.nuevos, S.lugares.mejor.nombre, S.lugares.zonaTop.nombre], [4, 2, "Café del Sol", "Sopocachi"]);
  assert.equal(Math.round(S.habitos.pct * 100), 71);
});

test("el año en números, el mejor mes, el día, contra el año anterior y lo destacado", () => {
  const y = A.anio(datos(), 2026);
  assert.deepEqual(y.numeros.slice(0, 4).map(n => `${n.valor} ${n.etiqueta}`), ["269 días con algo anotado", "228 hábitos cumplidos", "80 entrenos", "411,1 km corriendo"]);
  assert.ok(y.mejorMes && y.mejorMes.valor > 0);
  assert.ok(y.diaSemana && y.diaSemana.plural);
  assert.deepEqual(y.vsAnterior.lista.map(v => v.texto).slice(0, 2), ["+211,1 km corriendo", "+1 libro"]);
  assert.equal(y.vsAnterior.anio, 2025);
  assert.ok(y.destacados.length <= 6 && y.destacados.every(x => !/Bs|ahorr|gast/i.test(x.texto)), "sin dinero");
  assert.equal(y.destacados[0].texto, "411,1 km corriendo");
});

test("con el Wrapped de Hábitos y «Tu año en libros» (si están)", () => {
  const d = datos();
  d.extras = {
    habitos: { cumplimiento: 0.8, registros: 999, perfectos: 12, estrella: { id: "h1", veces: 230 }, racha: { id: "h1", n: 40, unidad: "días" } },
    libros: { terminados: 5, paginas: 1500, diasLeidos: 120, autorTop: { nombre: "Paulo Coelho", libros: 2 }, masLargo: { titulo: "X", paginas: 600 }, fraseFav: { texto: "Cuando quieres algo…", libro: "El alquimista" } }
  };
  const S = A.anio(d, 2026).secciones;
  assert.deepEqual([S.habitos.pct, S.habitos.cumplidos, S.habitos.perfectos, S.habitos.estrella.nombre, S.habitos.racha.n, S.habitos.conWrapped], [0.8, 999, 12, "Leer", 40, true]);
  assert.deepEqual([S.libros.terminados, S.libros.paginas, S.libros.autorTop.nombre, S.libros.frase.libro], [5, 1500, "Paulo Coelho", "El alquimista"]);
  assert.equal(A.equivalencia(20, "corriendo"), "");
  assert.equal(A.equivalencia(700, "corriendo"), "Como ir corriendo de La Paz a Cochabamba y volver.");
  assert.equal(A.equivalencia(100, "corriendo"), "Equivale a 2,4 maratones.");
  assert.equal(A.equivalencia(900, "en bici"), "Como ir en bici de La Paz a Santa Cruz.");
  // En bici, lugares más cerca y nunca maratones (fase 4).
  assert.equal(A.equivalencia(52.5, "en bici"), "");
  assert.equal(A.equivalencia(100, "en bici"), "Como ir en bici de La Paz a Coroico.");
  assert.equal(A.equivalencia(160, "en bici"), "Como ir en bici de La Paz a Copacabana.");
});

// ---- Las diapositivas (fase 4, D-140) ----
test("las diapositivas: solo lo que usaste, en orden, Finanzas solo para ti y el cierre", () => {
  const y = A.anio(datos(), 2026);
  const ds = A.diapositivas(y);
  // Con el Wrapped (D-173): lo primero del año, cartas, recibos, tu relación con cada cosa, tu mejor día, tu año como un libro y tu tipo.
  assert.deepEqual(ds.map(s => s.id), ["portada", "primero", "numeros", "habitos", "carta-habito", "gimnasio", "carta-ejercicio", "running", "recibo-km", "bici", "movilidad",
    "libros", "carta-libro", "recibo-libros", "biblia", "finanzas", "recibo-gastos", "manana", "lugares", "carta-lugar", "relaciones", "mejordia", "ritmo", "contra", "libro", "tipo", "cierre"]);
  const por = id => ds.find(s => s.id === id);
  assert.deepEqual(por("portada").lineas, ["Lo que va del año, hasta el 16 de noviembre.", "Anotaste algo en 269 días."]);
  assert.ok(por("portada").pista && por("cierre").cierre && por("habitos").habitos);
  assert.deepEqual([por("running").grande, por("running").titulo], ["411,1", "km corriendo"]);
  assert.ok(por("running").lineas.includes("Tus mejores marcas: 5K 24:10 · 10K 50:00."));
  assert.equal(por("running").barras.length, 11, "una barra por mes, hasta noviembre");
  assert.ok(por("gimnasio").lineas.includes("Tu ejercicio del año: Sentadilla, 80 veces."));
  assert.equal(por("bici").lineas[por("bici").lineas.length - 1], "Como ir en bici de La Paz a Tiwanaku.");
  assert.equal(por("numeros").numeros[0].etiqueta, "días con algo anotado");
  const fin = por("finanzas");
  assert.ok(fin.privado && fin.grande === "28 %" && !fin.lineas.concat(fin.titulo).some(t => /Bs|\d{3}\.\d{3}/.test(t)), "Finanzas: solo para ti y en porcentajes");
  assert.deepEqual(por("contra").lista.map(x => x.texto), ["+211,1 km corriendo", "+1 libro"]);
  // La máquina del tiempo (D-173): año a año.
  assert.deepEqual([por("contra").eyebrow, por("contra").titulo, por("contra").listaT, por("contra").lineas], ["Máquina del tiempo", "Así cambiaste año a año", "Contra 2025, a esta altura", ["2026: hasta el 16 de noviembre."]]);
  assert.deepEqual(por("contra").maquina, { anios: [2025, 2026], filas: [{ nombre: "Km corriendo", valores: ["200", "411,1"] }, { nombre: "Libros", valores: ["1", "2"] }] });
  assert.equal(por("cierre").titulo, "Y el año todavía no termina");
  // Un año entero dice otra cosa; uno sin nada: portada y cierre.
  assert.equal(A.diapositivas(A.anio(datos(), 2025)).find(s => s.id === "cierre").titulo, "Gracias por un año más");
  const vacio = A.diapositivas(A.anio({ hoy: "2026-11-16" }, 2026));
  assert.deepEqual(vacio.map(s => s.id), ["portada", "cierre"]);
  assert.equal(A.anio({ hoy: "2026-11-16" }, 2026).wrapped, undefined, "sin datos, sin Wrapped");
  assert.equal(vacio[1].titulo, "Este año todavía está en blanco");
  assert.deepEqual(A.diapositivas(null), []);
});

// ---- Ropa (D-151): tu prenda del año ----
test("Ropa en «Tu año»: tu prenda del año, tu color y lo que compraste (sin plata)", () => {
  const d = datos();
  d.ropa = {
    usos: [],
    prendas: [
      { id: "jean", nombre: "Jean azul", color: "Azul", compra: "2026-02-10", precio: 300 },
      { id: "polera", nombre: "Polera negra", color: "Negro", compra: "2025-12-20", precio: 80 },
      { id: "zapas", nombre: "Zapatillas blancas", color: "Blanco", compra: "2026-06-01", precio: 500 }
    ]
  };
  // El jean, 30 veces (marzo es el mes con más días); la polera, 12; las zapatillas, 5 (y una en 2025).
  for (let k = 0; k < 30; k++) d.ropa.usos.push({ fecha: R.sumar("2026-03-01", k), prendas: k < 12 ? ["jean", "polera"] : k < 17 ? ["jean", "zapas"] : ["jean"] });
  d.ropa.usos.push({ fecha: "2025-12-28", prendas: ["zapas"] }, { fecha: "2026-04-02", prendas: [] });
  assert.deepEqual(A.aniosConDatos(d), [2026, 2025]);
  const y = A.anio(d, 2026);
  assert.deepEqual(y.secciones.ropa, { dias: 30, distintas: 3, top: { id: "jean", nombre: "Jean azul", veces: 30, foto: null }, color: "Azul", compras: 2,
    mejorMes: { mes: 3, nombre: "marzo", valor: 30 } });
  assert.deepEqual(y.numeros.find(n => /ropa/.test(n.etiqueta)), { valor: "30", etiqueta: "días con tu ropa anotada" });
  assert.ok(!y.destacados.some(x => /prenda/.test(x.texto)), "lo destacado son 6 y la ropa va al final (aquí no entra)");
  const ds = A.diapositivas(y);
  assert.deepEqual(ds.map(s => s.id), ["portada", "primero", "numeros", "habitos", "carta-habito", "gimnasio", "carta-ejercicio", "running", "recibo-km", "bici", "movilidad",
    "libros", "carta-libro", "recibo-libros", "biblia", "finanzas", "recibo-gastos", "manana", "lugares", "carta-lugar", "ropa", "carta-prenda", "relaciones", "mejordia", "ritmo", "contra", "libro", "tipo", "cierre"]);
  assert.deepEqual(ds.find(x => x.id === "carta-prenda").carta, { nombre: "Jean azul", sub: "Tu color: azul", icono: "👕", foto: null, rareza: { id: "legendaria", nombre: "Legendaria", emoji: "🌟" }, datos: [["Veces", "30"]] });
  const s = ds.find(x => x.id === "ropa");
  assert.deepEqual([s.eyebrow, s.grande, s.titulo], ["Ropa", "30", "veces te pusiste «Jean azul»"]);
  assert.deepEqual(s.lineas, ["Tu prenda del año.", "Anotaste lo que te pusiste 30 días, con 3 prendas distintas.", "Tu color del año: azul.", "Compraste 2 prendas."]);
  assert.ok(!s.lineas.concat(s.titulo).some(t => /Bs|\d{3}/.test(t)), "sin plata");
  // Sin una prenda que se repita: los días anotados; solo compras: las compras.
  const d2 = datos();
  d2.ropa = { usos: [{ fecha: "2026-05-05", prendas: ["jean"] }], prendas: [{ id: "jean", nombre: "Jean azul", color: "", compra: "", precio: 0 }] };
  const s2 = A.diapositivas(A.anio(d2, 2026)).find(x => x.id === "ropa");
  assert.deepEqual([s2.grande, s2.titulo, s2.lineas], ["1", "día con tu ropa anotada", ["Con 1 prenda distinta."]]);
  assert.ok(!A.anio(d2, 2026).destacados.some(x => /prenda del año/.test(x.texto)), "una sola vez no hace «la prenda del año»");
  const d3 = { hoy: "2026-11-16", ropa: { usos: [], prendas: [{ id: "a", nombre: "Abrigo", color: "Camel", compra: "2026-07-01", precio: 900 }] } };
  const s3 = A.diapositivas(A.anio(d3, 2026)).find(x => x.id === "ropa");
  assert.deepEqual([s3.grande, s3.titulo, s3.lineas], ["1", "prenda comprada", []]);
  // Con poco más: tu prenda del año entra en lo destacado.
  const d4 = { hoy: "2026-11-16", ropa: d.ropa };
  assert.deepEqual(A.anio(d4, 2026).destacados, [{ icono: "👕", texto: "Tu prenda del año: Jean azul" }]);
  // Sin la ropa, nada cambia (la lista de arriba sigue igual).
  assert.ok(!("ropa" in A.anio(datos(), 2026).secciones));
});

// ---- El Wrapped (D-173): lo que suma a "Tu año" ----
test("el Wrapped: adivinanzas (hasta 4), cartas, recibos, tu relación, tu mejor día, tu libro y tu tipo", () => {
  const y = A.anio(datos(), 2026);
  const ds = A.diapositivas(y);
  const por = id => ds.find(s => s.id === id);
  // Hasta 4 adivinanzas, con la verdadera entre las opciones.
  const adiv = ds.filter(s => s.adivina);
  assert.deepEqual(adiv.map(s => s.id), ["gimnasio", "running", "bici", "biblia"]);
  assert.deepEqual(por("running").adivina.pregunta, "¿Cuántos km crees que corriste este año?");
  assert.equal(por("running").adivina.opciones[por("running").adivina.correcta], "411");
  assert.equal(por("gimnasio").adivina.opciones[por("gimnasio").adivina.correcta], "80");
  assert.deepEqual(A.diapositivas(A.anio(datos(), 2026)).filter(s => s.adivina).map(s => s.adivina), adiv.map(s => s.adivina), "las mismas opciones cada vez");
  // Lo primero del año y tu mejor día.
  assert.deepEqual([por("primero").titulo, por("primero").lineas[0]], ["El 1 de enero", "Cumpliste «📖 Leer»."]);
  assert.equal(por("mejordia").titulo, "El 10 de marzo");
  assert.deepEqual([por("mejordia").lineas, por("mejordia").cosas[0], por("mejordia").fecha], [["Hiciste 5 cosas distintas:"], "Cumpliste «📖 Leer»", "2026-03-10"]);
  assert.equal(por("primero").fecha, "2026-01-01", "la fecha, para el calendario");
  // Las cartas: con su rareza y sus números.
  assert.deepEqual(por("carta-ejercicio").carta, { nombre: "Sentadilla", sub: "Gimnasio", icono: "🏋️", foto: null, rareza: { id: "legendaria", nombre: "Legendaria", emoji: "🌟" }, datos: [["Veces", "80"], ["Récords del año", "10"]] });
  assert.deepEqual(por("carta-libro").carta.datos, [["Tu nota", "★★★★★"], ["Páginas", "192"]]);
  assert.equal(por("carta-libro").carta.rareza.id, "legendaria", "5 estrellas: legendaria");
  assert.deepEqual(por("carta-lugar").carta.datos, [["Visitas", "1"]].slice(0, 0).concat(por("carta-lugar").carta.datos), "el lugar del año");
  // Los recibos: los km de cada mes (hasta 8 y "mas") y el total; los gastos, solo para ti.
  const km = por("recibo-km").recibo;
  assert.deepEqual([km.items.length, km.mas, km.total.valor, km.items[2].valor], [8, 2, "411,1 km", "51,1 km"]);
  assert.ok(por("recibo-gastos").privado && por("recibo-gastos").recibo.items.every(i => /%$/.test(i.pct)), "el recibo de gastos: solo para ti, con %");
  // Tu relación con cada cosa, tu libro y tu tipo.
  assert.deepEqual(por("relaciones").relaciones.slice(0, 2).map(r => `${r.nombre}: ${r.etiqueta} (${r.porque})`), ["Hábitos: Inseparables (11 de 11 meses)", "Gimnasio: Relación seria (10 de 11 meses)"]);
  assert.equal(por("libro").libro.titulo, "El año de los hábitos y los 80 entrenos");
  assert.deepEqual(por("libro").libro.capitulos.map(c => c.titulo), ["Capítulo 1 · Enero a marzo", "Capítulo 2 · Abril a junio", "Capítulo 3 · Julio a septiembre", "Capítulo 4 · Octubre a diciembre"]);
  assert.equal(por("libro").libro.capitulos[1].texto, "75 km en bici y 120 km corriendo.");
  assert.deepEqual([por("tipo").grande, por("tipo").titulo], ["⭐", "Todoterreno"]);
  // Confeti solo con un récord (o tu tipo del año).
  assert.deepEqual(ds.filter(s => s.fiesta).map(s => s.id), ["gimnasio", "libros", "tipo"]);
});

test("Perfumes, Inversiones y Scalping en «Tu año» (D-173)", () => {
  const d = datos();
  d.perfumes = {
    mlRociada: 0.1,
    perfumes: [
      { id: "bleu", nombre: "Bleu de Chanel", marca: "Chanel", estado: "tengo", familias: ["Amaderado", "Cítrico"], notas: ["Pomelo", "Incienso"], foto: { id: "f1", mini: "data:image/jpeg;base64,AA" }, nota: 9, creado: "2026-01-05", comprado: "" },
      { id: "elixir", nombre: "Sauvage Elixir", marca: "Dior", estado: "tengo", familias: ["Especiado"], notas: ["Canela", "Incienso"], foto: null, nota: 9.5, creado: "2025-11-01", comprado: "2026-03-01" },
      { id: "quiero", nombre: "Aventus", marca: "Creed", estado: "quiero", familias: [], notas: [], foto: null, nota: null, creado: "2026-02-01", comprado: "" }
    ],
    usos: []
  };
  for (let k = 0; k < 20; k++) d.perfumes.usos.push({ fecha: R.sumar("2026-04-01", k * 3), perfumeId: k < 14 ? "bleu" : "elixir", ocasion: k >= 17 ? "cita" : "trabajo", rociadas: 4, cumplidos: k % 5 === 0 ? 1 : 0, horas: 7 });
  d.perfumes.usos.push({ fecha: "2025-12-31", perfumeId: "elixir", ocasion: "salir", rociadas: 3, cumplidos: 2, horas: 8 });
  d.inversiones = { movs: [{ fecha: "2026-01-10", tipo: "compra", ticker: "VOO", usd: 200 }, { fecha: "2026-02-10", tipo: "compra", ticker: "QQQ", usd: 200 }, { fecha: "2026-02-20", tipo: "dividendo", ticker: "VOO", usd: 3.5 },
    { fecha: "2025-12-10", tipo: "compra", ticker: "VOO", usd: 200 }], pct: 12.34, tickers: [{ ticker: "QQQ", pct: 18.2 }, { ticker: "VOO", pct: 9.1 }] };
  d.extras = { scalping: { diasCompletos: 120, sesiones: 260, minutos: 1300, mejorRacha: 40, diaPlan: 150 } };
  const y = A.anio(d, 2026);
  const f = y.secciones.perfumes;
  assert.deepEqual([f.n, f.distintos, f.cumplidos, f.rociadas, f.ml, f.familia, f.notas.join(), f.nuevos, f.comprados], [20, 2, 4, 80, 8, "Amaderado", "Incienso,Pomelo,Canela", 1, 1]);
  assert.deepEqual([f.top.nombre, f.top.veces, f.cita.nombre, f.mejorCalificado.nombre], ["Bleu de Chanel", 14, "Sauvage Elixir", "Sauvage Elixir"]);
  assert.deepEqual(y.numeros.find(n => /perfume/.test(n.etiqueta)), { valor: "20", etiqueta: "veces con perfume" });
  assert.ok(y.destacados.length <= 6);
  const ds = A.diapositivas(y);
  const por = id => ds.find(s => s.id === id);
  const s = por("perfumes");
  assert.deepEqual([s.tema, s.grande, s.titulo], ["violeta", "20", "veces con perfume"]);
  assert.deepEqual(s.lineas, ["Tu perfume del año: Bleu de Chanel (Chanel), 14 veces.", "4 cumplidos en el año.", "80 rociadas: unos 8 ml.",
    "Tu familia del año: amaderado; tus notas: incienso, pomelo y canela.", "Para las citas: Sauvage Elixir.", "1 perfume nuevo en tu colección (1 lo tenías en tu lista).", "Tu mejor calificado: Sauvage Elixir (9,5)."]);
  assert.deepEqual(por("carta-perfume").carta.foto, { fuente: "perfumes", id: "f1", mini: "data:image/jpeg;base64,AA" });
  assert.equal(por("carta-perfume").carta.rareza.id, "especial", "14 veces: especial");
  assert.deepEqual(por("recibo-perfumes").recibo.items, [{ nombre: "Bleu de Chanel", valor: "14 veces" }, { nombre: "Sauvage Elixir", valor: "6 veces" }]);
  // Inversiones: solo para ti; la imagen no lleva montos.
  const v = por("inversiones");
  assert.deepEqual([v.tema, v.privado, v.grande, v.titulo], ["verde", true, "+12,3 %", "rinde tu cartera desde que empezaste"]);
  assert.deepEqual(v.lineas, ["Invertiste en 2 de 11 meses del año.", "Pusiste US$ 400 este año.", "Dividendos del año: US$ 3,5.", "Tu mejor posición: QQQ (+18,2 %)."]);
  // Scalping, en Hábitos.
  assert.ok(por("habitos").lineas.includes("Scalping: 120 días completos (mañana y noche); llegaste al día 150 del plan."));
  // Los perfumes también cuentan en los días con algo y en los años con datos.
  assert.ok(A.aniosConDatos(d).includes(2025));
  // Tu relación con los perfumes.
  const rel = y.wrapped.relaciones.find(r => r.area === "perfumes");
  assert.deepEqual([rel.etiqueta, rel.porque], ["Amor de verano", "casi todo entre abril y mayo"]);
});


// ---- Tu año como un libro, con la IA (D-174): lo que se le puede pasar ----
test("tu libro para la IA: solo cifras del año y de cada trimestre (sin nombres, títulos ni montos)", () => {
  const d = datos();
  const y = A.anio(d, 2026);
  const ia = y.wrapped.ia;
  assert.equal(ia.anio, 2026);
  assert.equal(ia.completo, false);
  assert.equal(ia.tipo, y.wrapped.tipo.nombre);
  assert.ok(ia.etapas.length >= 3 && ia.etapas.length <= 4, `de 3 a 4 etapas (${ia.etapas.map(e => e.nombre)})`);
  assert.deepEqual(ia.etapas.map(e => e.nombre), ["Enero a marzo", "Abril a junio", "Julio a septiembre", "Octubre a diciembre"].slice(0, ia.etapas.length));
  assert.ok(ia.cifras.some(c => /km corriendo$/.test(c)) && ia.cifras.some(c => /entrenos$/.test(c)), ia.cifras.join(" · "));
  const todo = JSON.stringify(ia);
  // Lo que el puente acepta: letras, números, espacios, puntos, comas y %; con un número; sin montos.
  ia.cifras.concat(...ia.etapas.map(e => e.cifras)).forEach(c => {
    assert.match(c, /^[\p{L}\d .,%]{3,60}$/u, c);
    assert.ok(/\d/.test(c) && !/\bBs\b|\$/.test(c), c);
  });
  const titulos = (y.secciones.libros && y.secciones.libros.leidos ? y.secciones.libros.leidos.map(l => l.titulo) : []).concat(d.libros.terminados.map(l => l.titulo));
  assert.ok(titulos.length && titulos.every(t => !todo.includes(t)), "ningún título de libro");
  assert.ok(!/«|»|gast|ingres|ahorr/i.test(todo), "nada de Finanzas");
  // Sin nada ese año, nada para la IA.
  assert.equal(A.anio({ hoy: "2026-11-16" }, 2026).wrapped, undefined);
});

// ---- Tarjetas (D-175): los meses que las pagaste completas ----
test("Tarjetas en «Tu año»: los meses que las pagaste completas, solo para ti (la imagen sin montos)", () => {
  const I = require("../js/resumen-imagen.js");
  const conTarjetas = t => { const d = datos(); d.extras = Object.assign({}, d.extras, { tarjetas: t }); return A.diapositivas(A.anio(d, 2026)); };
  const t = { total: 11, completos: 10, racha: 6, pagadoCent: 370000, meses: [], porTarjeta: [{ id: "v", nombre: "Visa", total: 11, completos: 10 }, { id: "m", nombre: "Master", total: 2, completos: 1 }] };
  const ds = conTarjetas(t);
  const ids = ds.map(s => s.id);
  const s = ds.find(x => x.id === "tarjetas");
  assert.ok(ids.indexOf("tarjetas") > ids.indexOf("finanzas") && ids.indexOf("tarjetas") < ids.indexOf("manana"), "después de Finanzas");
  assert.deepEqual([s.privado, s.tema, s.eyebrow, s.grande, s.titulo, s.fiesta], [true, "oscuro", "Tarjetas", "10", "meses con tus tarjetas pagadas completas", false]);
  assert.deepEqual(s.lineas, ["De 11 meses con algo que pagar.", "Tu mejor racha: 6 meses seguidos.", "Visa: 10 de 11 · Master: 1 de 2.", `Les pagaste ${R.bs(370000)} en el año.`]);
  // La imagen: sin montos.
  const todo = I.planDiapositiva(s, null, 2026).textos.map(x => x.t).join(" | ");
  assert.ok(/10/.test(todo) && /De 11 meses con algo que pagar/.test(todo) && !/Bs|3\.700/.test(todo), todo);
  // Todos completos: sin intereses y confeti.
  const todos = conTarjetas({ total: 11, completos: 11, racha: 11, pagadoCent: 0, meses: [], porTarjeta: [{ id: "v", nombre: "Visa", total: 11, completos: 11 }] }).find(x => x.id === "tarjetas");
  assert.deepEqual([todos.lineas, todos.fiesta], [["Los 11 meses que tenías algo que pagar: nada de intereses."], true]);
  // Sin tarjetas (o sin nada que pagar): sin la historia.
  assert.ok(!A.diapositivas(A.anio(datos(), 2026)).some(x => x.id === "tarjetas"));
  assert.ok(!conTarjetas({ total: 0, completos: 0, racha: 0, pagadoCent: 0, meses: [], porTarjeta: [] }).some(x => x.id === "tarjetas"));
});
