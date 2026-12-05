// Perfumes (js/perfumes-motor.js, D-169): normalizar y revisar, la nota (la
// tuya o la calculada), cuándo usarlo (dicho o por sus familias), los usos,
// cuánto te queda, buscar, filtrar y ordenar, tu gusto y si lo que quieres
// va con él, "¿Qué me pongo hoy?" y tus números.
const test = require("node:test");
const assert = require("node:assert/strict");
const P = require("../js/perfumes-motor.js");

const HOY = "2026-12-03";
const per = (id, d) => P.normalizar(id, Object.assign({ nombre: id }, d));
const uso = (perfumeId, fecha, extra) => P.normalizarUso(`${perfumeId}-${fecha}`, Object.assign({ perfumeId, fecha }, extra));

test("normalizar: lo que falta queda vacío y lo raro se descarta", () => {
  const p = P.normalizar("a", {
    nombre: "  Bleu   de Chanel ", marca: "Chanel", estado: "raro", formato: "botella", concentracion: "edp", anio: 2010,
    familias: ["amaderado", "citrico", "inventada", "amaderado"],
    notas: { salida: ["pomelo", "Pomelo", "limón", ""], corazon: "jengibre", fondo: ["Incienso", "sándalo"] },
    clima: ["calor", "nieve"], momento: ["noche"], ocasiones: ["cita", "fiesta"],
    cal: { olor: 9, duracion: 11, proyeccion: 7.4, inventado: 5 }, nota: 8.7,
    ml: 100, nivel: 150, precio: 950, compra: "2026-01-05", favorito: "si",
    fotos: [{ id: "f1", mini: "data:image/jpeg;base64,xx", ancho: 10, alto: 20 }, { id: "f2", mini: "javascript:alert(1)" }, { nada: 1 }]
  });
  assert.equal(p.nombre, "Bleu de Chanel");
  assert.equal(p.estado, "tengo");
  assert.equal(p.formato, "frasco");
  assert.deepEqual(p.familias, ["amaderado", "citrico"]);
  assert.deepEqual(p.notas.salida, ["Pomelo", "Limón"]);
  assert.deepEqual(p.notas.corazon, []);
  assert.deepEqual(p.notas.fondo, ["Incienso", "Sándalo"]);
  assert.deepEqual(p.clima, ["calor"]);
  assert.deepEqual(p.ocasiones, ["cita"]);
  assert.deepEqual(p.cal, { olor: 9, proyeccion: 7 });
  assert.equal(p.nota, 8.5);   // de medio en medio
  assert.equal(p.nivel, null);  // más de 100 % no
  assert.equal(p.ml, 100);
  assert.equal(p.favorito, false);
  assert.equal(p.fotos.length, 2);
  assert.equal(p.fotos[1].mini, "");
  assert.equal(P.normalizar("x", {}).nombre, "Sin nombre");
});

test("lo que trajo la IA (D-170): la reseña de la comunidad, cuánto dura, la situación, parecidos y fuentes", () => {
  const p = P.normalizar("a", {
    nombre: "Bleu", comunidad: { valor: 4.317, escala: 5, votos: 21000, fuente: "Fragrantica", url: "https://www.fragrantica.com/x-1.html", fecha: "2026-12-04" },
    duracionComunidad: "larga", estelaComunidad: "enorme", situacion: "  Ideal   para la oficina ", descripcion: "Fresco.",
    parecidos: ["Sauvage de Dior", "", "Dylan Blue", "A", "B", "C"], fuentes: [{ url: "https://www.fragrantica.com/x-1.html", titulo: "" }, { url: "javascript:alert(1)" }],
    ia: { fecha: "2026-12-04" }
  });
  assert.deepEqual(p.comunidad, { valor: 4.32, escala: 5, votos: 21000, fuente: "Fragrantica", url: "https://www.fragrantica.com/x-1.html", fecha: "2026-12-04" });
  assert.equal(P.comunidadTexto(p.comunidad), "4,3 de 5");
  assert.equal(P.votosTexto(p.comunidad), "21.000 votos");
  assert.equal(p.duracionComunidad, "larga");
  assert.equal(p.estelaComunidad, "enorme");
  assert.equal(p.situacion, "Ideal para la oficina");
  assert.deepEqual(p.parecidos, ["Sauvage de Dior", "Dylan Blue", "A", "B"]);
  assert.deepEqual(p.fuentes, [{ url: "https://www.fragrantica.com/x-1.html", titulo: "fragrantica.com" }]);
  assert.deepEqual(p.ia, { fecha: "2026-12-04" });
  assert.equal(P.normalizar("b", { comunidad: { valor: 9, escala: 5 } }).comunidad, null, "más que la escala");
  assert.equal(P.normalizar("b", { comunidad: { valor: 8, escala: 7 } }).comunidad, null, "solo de 5 o de 10");
  assert.equal(P.normalizar("b", {}).comunidad, null);
  assert.equal(P.normalizar("b", { duracionComunidad: "eterna" }).duracionComunidad, "");
  // Buscar también mira lo que trajo la IA.
  assert.equal(P.buscar([p], "oficina").length, 1);
  assert.equal(P.buscar([p], "dylan").length, 1);
});

// Lo que contesta el puente (/perfume, D-170).
const RESPUESTA = () => ({
  perfume: {
    encontrado: true, nombre: "Bleu de Chanel", marca: "chanel", concentracion: "edp", anio: 2014, perfumista: "Jacques Polge", genero: "masculino",
    familias: ["citrico", "amaderado", "inventada", "citrico"], notas: { salida: ["pomelo", "Limón", "limon", "  Menta  "], corazon: ["Jengibre"], fondo: ["Incienso", "Sándalo"] },
    resena: { valor: 4.31, escala: 5, votos: 21000, fuente: "Fragrantica" }, duracion: "larga", estela: "moderada",
    clima: ["templado", "calor", "lunar"], momento: ["dia"], ocasiones: ["trabajo", "cita", "boda"],
    situacion: "Ideal para la oficina y salir de día.", descripcion: "Cítrico y amaderado, limpio.", parecidos: ["Sauvage", "", "Dylan Blue"],
    similares: [{ nombre: "Sauvage", marca: "Dior", descripcion: "Más especiado." }, { nombre: "Dylan Blue", marca: "Versace", descripcion: "Más dulce." }],
    fuenteUrl: "https://www.parfumo.com/x", imagenUrl: ""
  },
  fuentes: [{ url: "https://www.parfumo.com/x", titulo: "Parfumo" }, { url: "https://www.fragrantica.com/perfume/Chanel/Bleu-de-Chanel-Eau-de-Parfum-25967.html", titulo: "" }, { url: "http://inseguro.com" }],
  foto: null, costo: 0.12
});

test("lo que trae la IA (D-170): la respuesta del puente con las listas de Manolo", () => {
  const ia = P.deInternet(RESPUESTA(), "2026-12-04");
  assert.equal(ia.nombre, "Bleu de Chanel");
  assert.equal(ia.marca, "Chanel");
  assert.equal(ia.concentracion, "edp");
  assert.equal(ia.anio, 2014);
  assert.deepEqual(ia.familias, ["citrico", "amaderado"], "solo las de Manolo, sin repetir");
  assert.deepEqual(ia.notas.salida, ["Pomelo", "Limón", "Menta"], "sin repetir (aunque tenga tilde) y con mayúscula");
  assert.deepEqual(ia.clima, ["templado", "calor"]);
  assert.deepEqual(ia.ocasiones, ["trabajo", "cita"]);
  // La reseña lleva el link de su fuente (Fragrantica), aunque la principal sea otra.
  assert.deepEqual(ia.comunidad, { valor: 4.31, escala: 5, votos: 21000, fuente: "Fragrantica", url: "https://www.fragrantica.com/perfume/Chanel/Bleu-de-Chanel-Eau-de-Parfum-25967.html", fecha: "2026-12-04" });
  assert.equal(ia.duracionComunidad, "larga");
  assert.equal(ia.estelaComunidad, "moderada");
  assert.deepEqual(ia.parecidos, ["Sauvage", "Dylan Blue"]);
  assert.deepEqual(ia.fuentes.map(f => f.titulo), ["Parfumo", "fragrantica.com"], "solo https; sin título, el dominio");
  assert.deepEqual(ia.ia, { fecha: "2026-12-04" });
  // Sin reseña (o con una rara): null. Sin nada: todo vacío.
  const sin = RESPUESTA(); sin.perfume.resena = { valor: 7, escala: 5 };
  assert.equal(P.deInternet(sin, "2026-12-04").comunidad, null);
  const nada = P.deInternet({}, "2026-12-04");
  assert.equal(nada.nombre, "");
  assert.deepEqual(nada.notas, { salida: [], corazon: [], fondo: [] });
  assert.equal(nada.comunidad, null);
});

test("los perfumes parecidos (D-172): nombre, marca y una frase; los de antes, solo el nombre; si están en tus listas", () => {
  const p = P.normalizar("bleu", {
    nombre: "Bleu de Chanel", marca: "Chanel", parecidos: ["Sauvage de Dior"],
    similares: [{ nombre: "  Sauvage   Elixir ", marca: "Dior", descripcion: "Más especiado y dulce." }, { nombre: "sauvage elixir", marca: "DIOR", descripcion: "Repetido." },
      { nombre: "", marca: "Nadie" }, "raro", null, { nombre: "Dylan Blue", marca: "Versace", descripcion: "x".repeat(250) },
      { nombre: "A", marca: "" }, { nombre: "B", marca: "" }, { nombre: "C", marca: "" }, { nombre: "D", marca: "" }]
  });
  assert.deepEqual(p.similares[0], { nombre: "Sauvage Elixir", marca: "Dior", descripcion: "Más especiado y dulce." });
  assert.deepEqual(p.similares.map(x => x.nombre), ["Sauvage Elixir", "Dylan Blue", "A", "B", "C"], "sin repetir ni vacíos; hasta 5");
  assert.equal(p.similares[1].descripcion.length, 200);
  assert.deepEqual(P.normalizar("x", {}).similares, []);
  // Para mostrar: los de ahora; si no hay, los nombres de antes.
  assert.equal(P.similaresDe(p), p.similares);
  assert.deepEqual(P.similaresDe(P.normalizar("y", { parecidos: ["Dylan Blue de Versace"] })), [{ nombre: "Dylan Blue de Versace", marca: "", descripcion: "" }]);
  assert.deepEqual(P.similaresDe(P.normalizar("z", {})), []);
  // ¿Está en tus listas? (la marca puede venir más larga; de antes, con la marca en el nombre; este mismo, no)
  const lista = [P.normalizar("elixir", { nombre: "Sauvage Elixir", marca: "Dior", estado: "tengo" }), p, P.normalizar("sauv", { nombre: "Sauvage", marca: "Dior", estado: "quiero" })];
  assert.equal(P.deTuLista(lista, { nombre: "Sauvage Elixir", marca: "Christian Dior" }, "bleu").id, "elixir");
  assert.equal(P.deTuLista(lista, { nombre: "Sauvage", marca: "Dior" }, "bleu").id, "sauv", "el Sauvage no es el Elixir");
  assert.equal(P.deTuLista(lista, { nombre: "Sauvage Elixir de Dior", marca: "" }, "bleu").id, "elixir");
  assert.equal(P.deTuLista(lista, { nombre: "Bleu de Chanel", marca: "Chanel" }, "bleu"), null, "este mismo no");
  assert.equal(P.deTuLista(lista, { nombre: "Sauvage Elixir", marca: "Versace" }, "bleu"), null, "otra marca");
  assert.equal(P.deTuLista(lista, { nombre: "" }, "bleu"), null);
  // Lo que trae la IA y "rellenar": los parecidos son de la comunidad (siempre lo último).
  const ia = P.deInternet({ perfume: { nombre: "Bleu de Chanel", similares: [{ nombre: "Sauvage Elixir", marca: "Dior", descripcion: "Más especiado." }] } }, "2026-12-05");
  assert.deepEqual(ia.similares, [{ nombre: "Sauvage Elixir", marca: "Dior", descripcion: "Más especiado." }]);
  const r = P.rellenar(p, ia);
  assert.deepEqual(r.cambios.similares, ia.similares);
  assert.notEqual(r.cambios.similares[0], ia.similares[0], "una copia");
  // Buscar también mira los parecidos y su frase.
  assert.equal(P.buscar([p], "elixir").length, 1);
  assert.equal(P.buscar([p], "especiado dulce").length, 1);
});

test("¿es el mismo perfume que escribiste? (una letra mal también)", () => {
  assert.equal(P.mismoNombre("bleu chanel", "Bleu de Chanel", "Chanel"), true);
  assert.equal(P.mismoNombre("Dior Sauvage", "Sauvage", "Dior"), true, "con la marca en el nombre");
  assert.equal(P.mismoNombre("Sauvaje", "Sauvage", "Dior"), true, "una letra mal");
  assert.equal(P.mismoNombre("aventis", "Aventus", "Creed"), true);
  assert.equal(P.mismoNombre("El de papá", "Bleu de Chanel", "Chanel"), false, "un nombre tuyo no se cambia");
  assert.equal(P.mismoNombre("Eros", "Erba Pura", "Xerjoff"), false);
  assert.equal(P.mismoNombre("", "Bleu de Chanel"), false);
});

test("rellenar: llena solo lo vacío, lo tuyo no se toca, y pone lo de la comunidad", () => {
  const ia = P.deInternet(RESPUESTA(), "2026-12-04");
  // Recién escrito: solo el nombre (en minúsculas).
  const r = P.rellenar({ nombre: "bleu de chanel", marca: "", concentracion: "", anio: "", perfumista: "", genero: "", familias: [], notas: { salida: [], corazon: [], fondo: [] }, clima: [], momento: [], ocasiones: [] }, ia);
  assert.equal(r.cambios.nombre, "Bleu de Chanel", "el nombre, como se escribe de verdad");
  assert.equal(r.cambios.marca, "Chanel");
  assert.equal(r.cambios.anio, 2014);
  assert.deepEqual(r.cambios.notas, ia.notas);
  assert.deepEqual(r.llenos, ["la marca", "la concentración", "las notas", "las familias", "el clima", "de día o de noche", "las ocasiones", "el año", "el perfumista", "para quién es", "la reseña de la comunidad"]);
  assert.deepEqual(r.cambios.comunidad, ia.comunidad);
  assert.notEqual(r.cambios.notas.salida, ia.notas.salida, "una copia");
  // Con lo tuyo: tu concentración, tus familias y tus notas de salida se quedan.
  const tuyo = { nombre: "El de papá", marca: "CHANEL", concentracion: "edt", familias: ["verde"], notas: { salida: ["Naranja"], corazon: [], fondo: [] }, clima: ["frio"], momento: [], ocasiones: [], anio: 2010, perfumista: "", genero: "" };
  const r2 = P.rellenar(tuyo, ia);
  assert.equal("nombre" in r2.cambios, false, "tu nombre no se cambia");
  assert.equal(r2.cambios.marca, "Chanel", "la misma marca, bien escrita");
  assert.equal("concentracion" in r2.cambios, false);
  assert.equal("familias" in r2.cambios, false);
  assert.equal("clima" in r2.cambios, false);
  assert.equal("anio" in r2.cambios, false);
  assert.deepEqual(r2.cambios.notas, { salida: ["Naranja"], corazon: ["Jengibre"], fondo: ["Incienso", "Sándalo"] }, "solo los pisos vacíos");
  assert.deepEqual(r2.cambios.momento, ["dia"]);
  // Desde la ficha, el nombre no se toca.
  assert.equal("nombre" in P.rellenar({ nombre: "bleu de chanel" }, ia, { nombre: false }).cambios, false);
  // Lo de la comunidad se pone siempre (lo último que se buscó), también vacío.
  const sinNada = P.rellenar(tuyo, P.deInternet({ perfume: { nombre: "Bleu de Chanel" } }, "2026-12-05"));
  assert.equal(sinNada.cambios.comunidad, null);
  assert.deepEqual(sinNada.cambios.ia, { fecha: "2026-12-05" });
  assert.deepEqual(P.DE_LA_COMUNIDAD.filter(k => !(k in sinNada.cambios)), []);
  assert.equal(sinNada.llenos.includes("la reseña de la comunidad"), false);
});

test("validar: el nombre, el año, los ml, lo que queda y el precio", () => {
  assert.equal(P.validar({ nombre: "" }), "Ponle el nombre del perfume.");
  assert.equal(P.validar({ nombre: "Aventus", anio: 1200 }), "El año no parece bien.");
  assert.equal(P.validar({ nombre: "Aventus", ml: 0 }), "Los ml van de 1 a 1000.");
  assert.equal(P.validar({ nombre: "Aventus", nivel: 101 }), "Lo que queda va de 0 a 100 %.");
  assert.equal(P.validar({ nombre: "Aventus", precio: -1 }), "El precio no parece bien.");
  assert.equal(P.validar({ nombre: "Aventus", anio: "", ml: "", nivel: "", precio: "" }), "");
  assert.equal(P.validar({ nombre: "Aventus", anio: 2010, ml: 100, nivel: 0, precio: 0 }), "");
});

test("la nota: la tuya manda; si no, el promedio con el olor pesando 3", () => {
  assert.equal(P.notaCalculada({}), null);
  assert.equal(P.notaCalculada({ olor: 8 }), 8);
  // (9×3 + 5×1,5 + 6×1) / 5,5 = 40,5 / 5,5 = 7,36…
  assert.equal(P.notaCalculada({ olor: 9, duracion: 5, proyeccion: 6 }), 7.4);
  assert.equal(P.nota(per("a", { cal: { olor: 9, duracion: 5, proyeccion: 6 } })), 7.4);
  assert.equal(P.nota(per("a", { cal: { olor: 9 }, nota: 6 })), 6);
  assert.equal(P.notaTexto(7.36), "7,4");
  assert.equal(P.notaTexto(8), "8");
  assert.equal(P.notaPalabra(9.2), "Obra maestra");
  assert.equal(P.notaPalabra(6), "Bueno");
  assert.equal(P.calificados({ olor: 3, duracion: 4 }), 2);
});

test("detalle: marca, concentración corta y año", () => {
  assert.equal(P.detalle(per("Sauvage", { marca: "Dior", concentracion: "edt", anio: 2015 })), "Dior · EDT · 2015");
  assert.equal(P.detalle(per("Algo", {})), "");
});

test("cuándo usarlo: lo que dijiste o, si no, sus familias", () => {
  const dicho = P.cuando(per("a", { familias: ["ambar"], clima: ["calor"], momento: ["dia"] }));
  assert.deepEqual(dicho.clima, ["calor"]);
  assert.equal(dicho.climaInferido, false);
  // Lo que más se repite en sus familias: cítrico y acuático → calor (los dos), de día.
  const inferido = P.cuando(per("b", { familias: ["citrico", "acuatico"] }));
  assert.deepEqual(inferido.clima, ["calor"]);
  assert.deepEqual(inferido.momento, ["dia"]);
  assert.equal(inferido.climaInferido, true);
  const bleu = P.cuando(per("Bleu", { familias: ["amaderado", "citrico", "aromatico"] }));
  assert.deepEqual([bleu.clima, bleu.momento], [["templado"], ["dia"]]);
  assert.deepEqual(P.cuando(per("f", { familias: ["floral"] })).clima, ["templado", "calor"]);
  assert.deepEqual(P.cuando(per("c", {})).clima, []);
  assert.equal(P.climaDeTemp(5), "frio");
  assert.equal(P.climaDeTemp(18), "templado");
  assert.equal(P.climaDeTemp(28), "calor");
  assert.equal(P.climaDeTemp(null), null);
});

test("familias desde las notas que escribiste", () => {
  assert.deepEqual(P.familiasDeNotas(["Vainilla", "haba tonka", "Canela", "Algo raro"]), ["dulce", "especiado"]);
  assert.equal(P.familiaDeNota("BERGAMOTA"), "citrico");
  assert.equal(P.familiaDeNota("sandalo"), "amaderado");
});

test("usos: veces, la última, promedios de horas y rociadas, cumplidos y ocasiones", () => {
  const m = P.resumenUsos([
    uso("a", "2026-11-01", { horas: 6, rociadas: 4, cumplidos: 2, ocasion: "cita" }),
    uso("a", "2026-11-20", { horas: 9, rociadas: 6, ocasion: "cita" }),
    uso("a", "2026-11-10", {}),
    uso("b", "2026-10-01", { cumplidos: 1 }),
    P.normalizarUso("malo", { perfumeId: "", fecha: "2026-11-01" })
  ]);
  const a = P.usoDe(m, "a");
  assert.equal(a.n, 3);
  assert.equal(a.ultima, "2026-11-20");
  assert.deepEqual(a.fechas, ["2026-11-20", "2026-11-10", "2026-11-01"]);
  assert.equal(a.horas, 7.5);
  assert.equal(a.rociadas, 5);
  assert.equal(a.cumplidos, 2);
  assert.equal(a.conCumplidos, 1);
  assert.deepEqual(a.ocasiones, { cita: 2 });
  assert.equal(P.usoDe(m, "nadie").n, 0);
  assert.equal(P.normalizarUso("u", { perfumeId: "a", fecha: "2026-13-40", horas: 100, ocasion: "x" }).fecha, "");
});

test("cuánto te queda: ml, rociadas y veces (con tus rociadas o 4)", () => {
  assert.deepEqual(P.alcanza(per("a", { ml: 100, nivel: 50 }), null), { ml: 50, rociadas: 500, veces: 125, porVez: 4 });
  assert.deepEqual(P.alcanza(per("a", { ml: 10, nivel: 30 }), { rociadas: 5 }), { ml: 3, rociadas: 30, veces: 6, porVez: 5 });
  assert.equal(P.alcanza(per("a", { ml: 100 }), null), null);
  assert.equal(P.costoPorUso(900, 30), 30);
  assert.equal(P.costoPorUso(900, 0), null);
  assert.equal(P.precioMl(per("a", { precio: 950, ml: 100 })), 9.5);
});

test("buscar: nombre, marca, notas y familias, sin tildes", () => {
  const xs = [
    per("Bleu de Chanel", { marca: "Chanel", familias: ["amaderado"], notas: { salida: ["Pomelo"] } }),
    per("La Nuit de L'Homme", { marca: "YSL", familias: ["especiado"], notas: { corazon: ["Cardamomo"] } })
  ];
  assert.deepEqual(P.buscar(xs, "chanel").map(p => p.id), ["Bleu de Chanel"]);
  assert.deepEqual(P.buscar(xs, "CARDAMOMO").map(p => p.id), ["La Nuit de L'Homme"]);
  assert.deepEqual(P.buscar(xs, "especiado").map(p => p.id), ["La Nuit de L'Homme"]);
  assert.equal(P.buscar(xs, "  ").length, 2);
  assert.equal(P.buscar(xs, "pomelo ysl").length, 0);
});

test("filtrar por estado, formato, familia, clima (también el de sus familias), ocasión y favoritos", () => {
  const xs = [
    per("a", { estado: "tengo", formato: "decant", familias: ["citrico"], ocasiones: ["trabajo"], favorito: true }),
    per("b", { estado: "tengo", familias: ["ambar"], clima: ["frio"] }),
    per("c", { estado: "quiero", familias: ["citrico"] })
  ];
  assert.deepEqual(P.filtrar(xs, { estado: "tengo" }).map(p => p.id), ["a", "b"]);
  assert.deepEqual(P.filtrar(xs, { formato: "decant" }).map(p => p.id), ["a"]);
  assert.deepEqual(P.filtrar(xs, { familia: "citrico", estado: "tengo" }).map(p => p.id), ["a"]);
  assert.deepEqual(P.filtrar(xs, { clima: "calor" }).map(p => p.id), ["a", "c"]);
  assert.deepEqual(P.filtrar(xs, { clima: "frio" }).map(p => p.id), ["b"]);
  assert.deepEqual(P.filtrar(xs, { ocasion: "trabajo" }).map(p => p.id), ["a"]);
  assert.deepEqual(P.filtrar(xs, { favoritos: true }).map(p => p.id), ["a"]);
});

test("ordenar: nota, más usados, olvidados, nombre, marca, lo que queda, prioridad y precio", () => {
  const xs = [
    per("Bravo", { nota: 7, marca: "Zeta", nivel: 80, prioridad: 1, precioObjetivo: 500, creado: 3 }),
    per("alfa", { nota: 9, marca: "Alfa", nivel: 10, prioridad: 3, precioObjetivo: 900, creado: 1 }),
    per("Charlie", { marca: "", creado: 2 })
  ];
  const us = P.resumenUsos([uso("Bravo", "2026-11-01"), uso("Bravo", "2026-11-02"), uso("alfa", "2026-12-01")]);
  assert.deepEqual(P.ordenar(xs, "nota", us).map(p => p.id), ["alfa", "Bravo", "Charlie"]);
  assert.deepEqual(P.ordenar(xs, "mas", us).map(p => p.id), ["Bravo", "alfa", "Charlie"]);
  assert.deepEqual(P.ordenar(xs, "olvidados", us).map(p => p.id), ["Charlie", "Bravo", "alfa"]);
  assert.deepEqual(P.ordenar(xs, "nombre", us).map(p => p.id), ["alfa", "Bravo", "Charlie"]);
  assert.deepEqual(P.ordenar(xs, "marca", us).map(p => p.id), ["alfa", "Bravo", "Charlie"]);
  assert.deepEqual(P.ordenar(xs, "queda", us).map(p => p.id), ["alfa", "Bravo", "Charlie"]);
  assert.deepEqual(P.ordenar(xs, "prioridad", us).map(p => p.id), ["alfa", "Bravo", "Charlie"]);
  assert.deepEqual(P.ordenar(xs, "precio", us).map(p => p.id), ["Bravo", "alfa", "Charlie"]);
  assert.deepEqual(P.ordenar(xs, "recientes", us).map(p => p.id), ["Bravo", "Charlie", "alfa"]);
  const af = p => ({ Bravo: 40, alfa: 90 })[p.id];
  assert.deepEqual(P.ordenar(xs, "gusto", us, af).map(p => p.id), ["alfa", "Bravo", "Charlie"]);
});

test("resumen: cuántos en cada lista y formato", () => {
  const r = P.resumen([per("a", { formato: "muestra" }), per("b", {}), per("c", { estado: "quiero", favorito: true }), per("d", { estado: "fuera" })]);
  assert.equal(r.total, 4);
  assert.equal(r.tengo, 2);
  assert.equal(r.muestra, 1);
  assert.equal(r.frasco, 1);
  assert.equal(r.quiero, 1);
  assert.equal(r.fuera, 1);
  assert.equal(r.favoritos, 1);
});

// Le encanta lo dulce y ámbar; lo acuático no.
const coleccion = () => [
  per("Dulce1", { familias: ["dulce", "ambar"], notas: { fondo: ["Vainilla", "Haba tonka"] }, nota: 9.5 }),
  per("Dulce2", { familias: ["dulce"], notas: { fondo: ["Vainilla", "Cacao"] }, nota: 9 }),
  per("Agua", { familias: ["acuatico"], notas: { salida: ["Notas marinas", "Calone"] }, nota: 3 }),
  per("SinNota", { familias: ["verde"] }),
  per("Deseo", { estado: "quiero", familias: ["acuatico"], nota: 10 })
];

test("tu gusto: lo que te gusta suma y lo que no, resta; lo que quieres no cuenta", () => {
  const g = P.gusto(coleccion(), new Map());
  assert.equal(g.n, 3);
  assert.equal(g.familias[0].id, "dulce");
  assert.equal(g.familias[g.familias.length - 1].id, "acuatico");
  assert.ok(g.familias.find(f => f.id === "acuatico").peso < 0);
  assert.equal(g.notas[0].nombre, "Vainilla");
  // Ponértelo también cuenta (aunque no tenga nota).
  const g2 = P.gusto(coleccion(), P.resumenUsos([uso("SinNota", "2026-11-01")]));
  assert.ok(g2.familias.find(f => f.id === "verde").peso > 0);
});

test("afinidad: lo dulce va con tu gusto; lo acuático no; sin datos, no se sabe", () => {
  const g = P.gusto(coleccion(), new Map());
  const si = P.afinidad(per("Nuevo", { familias: ["dulce"], notas: { fondo: ["Vainilla"] } }), g);
  const no = P.afinidad(per("Otro", { familias: ["acuatico"], notas: { salida: ["Calone"] } }), g);
  assert.ok(si.valor >= 85, `dulce: ${si.valor}`);
  assert.ok(no.valor <= 25, `acuático: ${no.valor}`);
  assert.deepEqual(si.gustan, ["Dulce", "Vainilla"]);
  assert.deepEqual(no.noGustan, ["Acuático", "Calone"]);
  assert.equal(P.afinidad(per("Raro", { familias: ["cuero"] }), g), null);
  assert.equal(P.afinidad(per("Nuevo", { familias: ["dulce"] }), P.gusto([], new Map())), null);
});

test("¿qué me pongo hoy?: clima, momento, ocasión y lo que no usas hace rato", () => {
  const xs = [
    per("Fresco", { familias: ["citrico", "acuatico"], nota: 8 }),
    per("Calido", { familias: ["ambar", "dulce"], nota: 8, ocasiones: ["cita"] }),
    per("Formal", { familias: ["amaderado"], nota: 7, clima: ["frio", "templado"], momento: ["noche"], ocasiones: ["formal"] }),
    per("Vacio", { familias: ["citrico"], nota: 9, nivel: 0 }),
    per("Quiero", { estado: "quiero", familias: ["citrico"], nota: 10 })
  ];
  const sinUsos = new Map();
  const calor = P.sugerir(xs, sinUsos, { hoy: HOY, clima: "calor", momento: "dia", ocasion: "" });
  assert.equal(calor[0].p.id, "Fresco");
  assert.ok(calor[0].razones.includes("Va con el calor"));
  assert.ok(!calor.some(x => x.p.id === "Vacio" || x.p.id === "Quiero"));
  const cita = P.sugerir(xs, sinUsos, { hoy: HOY, clima: "frio", momento: "noche", ocasion: "cita" });
  assert.equal(cita[0].p.id, "Calido");
  assert.equal(cita[0].razones[0], "Para una cita", "lo de la ocasión va primero");
  // Ya te lo pusiste hoy: baja y lo dice.
  const hoy = P.sugerir(xs, P.resumenUsos([uso("Fresco", HOY)]), { hoy: HOY, clima: "calor", momento: "dia" });
  const fresco = hoy.find(x => x.p.id === "Fresco");
  assert.equal(fresco.razones[0], "Ya te lo pusiste hoy");
  assert.notEqual(hoy[0].p.id, "Fresco");
  // Hace dos meses que no lo usas: sube.
  const viejo = P.sugerir([per("A", { nota: 7 }), per("B", { nota: 7.5 })], P.resumenUsos([uso("A", "2026-09-20"), uso("B", "2026-12-02")]), { hoy: HOY });
  assert.equal(viejo[0].p.id, "A");
  assert.ok(viejo[0].razones.some(r => /meses que no lo usas/.test(r)));
});

test("tus números: colección, ml, plata, usos, familias, ranking, huecos y lo que se acaba", () => {
  const xs = [
    per("A", { familias: ["citrico"], ml: 100, nivel: 50, precio: 1000, nota: 9 }),
    per("B", { familias: ["citrico", "verde"], formato: "decant", ml: 10, nivel: 15, precio: 100, cal: { olor: 6 } }),
    per("C", { familias: ["acuatico"], formato: "muestra", ml: 2 }),
    per("D", { estado: "quiero", precioObjetivo: 700 }),
    per("E", { estado: "probado", nota: 9.5 }),
    per("F", { estado: "fuera" })
  ];
  const usos = [uso("A", "2026-12-01", { cumplidos: 2, horas: 8 }), uso("A", "2026-11-28", { horas: 6 }), uso("B", "2026-12-02"), uso("A", "2025-12-30")];
  const n = P.numeros(xs, usos, HOY);
  assert.equal(n.tengo, 3);
  assert.equal(n.frascos, 1);
  assert.equal(n.decants, 1);
  assert.equal(n.muestras, 1);
  assert.equal(n.ml, 112);
  assert.equal(n.mlQueda, 51.5);
  assert.equal(n.valor, 1100);
  assert.equal(n.valorQueda, 515);
  assert.equal(n.quiero, 1);
  assert.equal(n.quieroCosto, 700);
  assert.equal(n.usos, 4);
  assert.equal(n.usosMes, 2);
  assert.equal(n.distintosMes, 2);
  assert.equal(n.usosAnio, 3);
  assert.equal(n.cumplidos, 2);
  assert.equal(n.horas, 7);
  assert.equal(n.masUsados[0].p.id, "A");
  assert.equal(n.masUsados[0].n, 3);
  assert.deepEqual(n.porFamilia.map(f => [f.id, f.n]), [["citrico", 2], ["acuatico", 1], ["verde", 1]]);
  assert.deepEqual(n.ranking.map(x => x.p.id), ["E", "A", "B"]);
  assert.deepEqual(n.olvidados.map(x => x.p.id), ["C"]);
  assert.deepEqual(n.seAcaban.map(p => p.id), ["B"]);
  assert.ok(n.huecos.some(h => h.id === "frio"));
  assert.ok(n.huecos.some(h => h.id === "noche"));
  assert.ok(!n.huecos.some(h => h.id === "calor"));
  assert.equal(n.costoPorUso[0].p.id, "B");
});

test("fechas: corta, larga y hace cuánto", () => {
  assert.equal(P.fechaCorta(HOY, HOY), "Hoy");
  assert.equal(P.fechaCorta("2026-12-02", HOY), "Ayer");
  assert.equal(P.fechaCorta("2026-11-30", HOY), "Lunes 30");
  assert.equal(P.hace("2026-11-19", HOY), "Hace 2 semanas");
  assert.equal(P.hace("2026-12-01", HOY), "Hace 2 días");
  assert.equal(P.hace("2026-06-01", HOY), "Hace 6 meses");
  assert.equal(P.diasEntre("2026-11-30", HOY), 3);
  assert.equal(P.haceDias(90), "Hace 3 meses");
  assert.equal(P.haceDias(null), "");
  assert.equal(P.fechaDiario(HOY, HOY), "Hoy");
  assert.equal(P.fechaDiario("2026-11-28", HOY), "Sáb 28");
  assert.equal(P.fechaDiario("2026-11-20", HOY), "Vie 20");
  assert.match(P.nombreMes("2026-11"), /^Noviembre/);
});
