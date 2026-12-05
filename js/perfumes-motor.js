// ---------- Perfumes: la lógica (sin pantalla, D-169) ----------
// Tu colección (frascos, decants y muestras), los que probaste, los que
// quieres y los que ya no tienes. Cada perfume con su ficha (marca,
// concentración, año, perfumista, familias y notas de salida, corazón y
// fondo), tus calificaciones (del 1 al 10 en 8 aspectos), tu nota, cuándo
// usarlo (clima, día o noche, ocasiones) y las veces que te lo pusiste (con
// cuánto duró, las rociadas y los cumplidos). Con eso: "¿Qué me pongo hoy?",
// tu gusto (las familias y notas que más te gustan), si lo que quieres va
// con tu gusto, cuánto te queda en el frasco y tus números.
// Datos en users/{uid}/perfumes y users/{uid}/perfumes_usos (docs/PERFUMES.md).
// Pruebas: tests/perfumes-motor.test.js.
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.PerfumesMotor = factory();
})(typeof self !== "undefined" ? self : this, function () {
"use strict";

// ---- Listas fijas ([id, nombre]) ----
const ESTADOS = [["tengo", "Lo tengo"], ["probado", "Lo probé"], ["quiero", "Lo quiero"], ["fuera", "Ya no lo tengo"]];
const FORMATOS = [["frasco", "Frasco"], ["decant", "Decant"], ["muestra", "Muestra"]];
// [id, nombre, corto]
const CONCENTRACIONES = [
  ["extrait", "Extrait de Parfum", "Extrait"], ["parfum", "Parfum", "Parfum"], ["elixir", "Elixir", "Elixir"],
  ["edp", "Eau de Parfum", "EDP"], ["edt", "Eau de Toilette", "EDT"], ["edc", "Eau de Cologne", "EDC"],
  ["colonia", "Colonia", "Colonia"], ["body", "Body mist", "Body mist"], ["otra", "Otra", "Otra"]
];
const GENEROS = [["masculino", "Masculino"], ["femenino", "Femenino"], ["unisex", "Unisex"]];
const CLIMAS = [["frio", "Frío"], ["templado", "Templado"], ["calor", "Calor"]];
const MOMENTOS = [["dia", "Día"], ["noche", "Noche"]];
const OCASIONES = [["diario", "Diario"], ["trabajo", "Trabajo"], ["cita", "Cita"], ["salir", "Salir"], ["formal", "Formal"], ["casa", "En casa"]];
const MOTIVOS_FUERA = [["termine", "Se me terminó"], ["regale", "Lo regalé"], ["vendi", "Lo vendí"], ["otro", "Otro motivo"]];
const PRIORIDADES = { 3: "Alta", 2: "Media", 1: "Baja" };
// Lo que vota la comunidad (D-170: viene de internet, con la IA).
const DURACIONES = [["muy-debil", "Muy poca (menos de 1 h)"], ["debil", "Poca (1 a 3 h)"], ["moderada", "Moderada (3 a 6 h)"], ["larga", "Larga (6 a 12 h)"], ["muy-larga", "Muy larga (más de 12 h)"]];
const ESTELAS = [["intima", "Íntima (pegada a la piel)"], ["moderada", "Moderada"], ["fuerte", "Fuerte"], ["enorme", "Enorme"]];
const nombreDe = (lista, id) => (lista.find(x => x[0] === id) || [null, ""])[1];
const cortoConc = id => { const c = CONCENTRACIONES.find(x => x[0] === id); return c ? c[2] : ""; };

// ---- Familias olfativas ----
// clima y momento: con qué van bien (para sugerir cuándo usarlo si no lo
// dijiste). hex: el puntito de color de cada familia.
const FAMILIAS = [
  { id: "citrico", nombre: "Cítrico", hex: "#e8b923", clima: ["calor", "templado"], momento: ["dia"] },
  { id: "aromatico", nombre: "Aromático", hex: "#6f9e5c", clima: ["templado", "calor"], momento: ["dia"] },
  { id: "acuatico", nombre: "Acuático", hex: "#3a9fd0", clima: ["calor"], momento: ["dia"] },
  { id: "verde", nombre: "Verde", hex: "#3f9a4a", clima: ["calor", "templado"], momento: ["dia"] },
  { id: "floral", nombre: "Floral", hex: "#de7fae", clima: ["templado", "calor"], momento: ["dia", "noche"] },
  { id: "frutal", nombre: "Frutal", hex: "#ec8445", clima: ["calor", "templado"], momento: ["dia"] },
  { id: "especiado", nombre: "Especiado", hex: "#c4553c", clima: ["frio", "templado"], momento: ["noche"] },
  { id: "amaderado", nombre: "Amaderado", hex: "#8b6a4b", clima: ["frio", "templado"], momento: ["dia", "noche"] },
  { id: "ambar", nombre: "Ámbar", hex: "#cf8433", clima: ["frio"], momento: ["noche"] },
  { id: "dulce", nombre: "Dulce", hex: "#b977ad", clima: ["frio"], momento: ["noche"] },
  { id: "cuero", nombre: "Cuero", hex: "#6a4a3e", clima: ["frio", "templado"], momento: ["noche"] },
  { id: "almizcle", nombre: "Almizcle", hex: "#a39cc0", clima: ["templado"], momento: ["dia", "noche"] },
  { id: "atalcado", nombre: "Atalcado", hex: "#c6b8d2", clima: ["templado"], momento: ["dia"] },
  { id: "chipre", nombre: "Chipre", hex: "#5d7748", clima: ["templado"], momento: ["dia", "noche"] },
  { id: "ahumado", nombre: "Ahumado", hex: "#6a6e77", clima: ["frio"], momento: ["noche"] }
];
const FAMILIA = Object.fromEntries(FAMILIAS.map(f => [f.id, f]));

// ---- Notas conocidas (para sugerir al escribir) → su familia ----
const NOTAS = [
  ["Bergamota", "citrico"], ["Limón", "citrico"], ["Lima", "citrico"], ["Naranja", "citrico"], ["Naranja amarga", "citrico"],
  ["Mandarina", "citrico"], ["Pomelo", "citrico"], ["Yuzu", "citrico"], ["Petitgrain", "citrico"], ["Neroli", "citrico"],
  ["Lavanda", "aromatico"], ["Menta", "aromatico"], ["Romero", "aromatico"], ["Salvia", "aromatico"], ["Albahaca", "aromatico"],
  ["Tomillo", "aromatico"], ["Artemisa", "aromatico"], ["Geranio", "aromatico"], ["Enebro", "aromatico"], ["Hojas de violeta", "verde"],
  ["Notas marinas", "acuatico"], ["Notas acuáticas", "acuatico"], ["Sal marina", "acuatico"], ["Calone", "acuatico"], ["Ozono", "acuatico"],
  ["Pepino", "verde"], ["Té verde", "verde"], ["Gálbano", "verde"], ["Hierba", "verde"], ["Higo", "verde"], ["Bambú", "verde"],
  ["Rosa", "floral"], ["Jazmín", "floral"], ["Iris", "floral"], ["Violeta", "floral"], ["Azahar", "floral"], ["Tuberosa", "floral"],
  ["Ylang-ylang", "floral"], ["Magnolia", "floral"], ["Peonía", "floral"], ["Lirio", "floral"], ["Gardenia", "floral"], ["Orquídea", "floral"],
  ["Manzana", "frutal"], ["Pera", "frutal"], ["Piña", "frutal"], ["Frambuesa", "frutal"], ["Grosella negra", "frutal"], ["Durazno", "frutal"],
  ["Coco", "frutal"], ["Ciruela", "frutal"], ["Frutos rojos", "frutal"], ["Mango", "frutal"], ["Lichi", "frutal"], ["Melón", "frutal"],
  ["Pimienta negra", "especiado"], ["Pimienta rosa", "especiado"], ["Cardamomo", "especiado"], ["Canela", "especiado"], ["Clavo", "especiado"],
  ["Jengibre", "especiado"], ["Nuez moscada", "especiado"], ["Azafrán", "especiado"], ["Comino", "especiado"], ["Anís", "especiado"],
  ["Cedro", "amaderado"], ["Sándalo", "amaderado"], ["Vetiver", "amaderado"], ["Pachulí", "amaderado"], ["Oud", "amaderado"],
  ["Madera de guayaco", "amaderado"], ["Ciprés", "amaderado"], ["Pino", "amaderado"], ["Notas amaderadas", "amaderado"], ["Ambroxan", "amaderado"],
  ["Ámbar", "ambar"], ["Benjuí", "ambar"], ["Labdano", "ambar"], ["Resinas", "ambar"], ["Opopónaco", "ambar"], ["Mirra", "ambar"],
  ["Vainilla", "dulce"], ["Haba tonka", "dulce"], ["Caramelo", "dulce"], ["Cacao", "dulce"], ["Café", "dulce"], ["Miel", "dulce"],
  ["Praliné", "dulce"], ["Almendra", "dulce"], ["Ron", "dulce"], ["Pistacho", "dulce"], ["Azúcar", "dulce"],
  ["Cuero", "cuero"], ["Gamuza", "cuero"], ["Tabaco", "cuero"], ["Abedul", "ahumado"], ["Incienso", "ahumado"], ["Humo", "ahumado"],
  ["Almizcle", "almizcle"], ["Almizcle blanco", "almizcle"], ["Ambreta", "almizcle"], ["Notas limpias", "almizcle"],
  ["Heliotropo", "atalcado"], ["Talco", "atalcado"], ["Polvo de arroz", "atalcado"], ["Musgo de roble", "chipre"], ["Musgo", "chipre"]
];
const plano = s => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
const NOTA_FAM = new Map(NOTAS.map(([n, f]) => [plano(n), f]));
const familiaDeNota = n => NOTA_FAM.get(plano(n)) || "";

// ---- Calificaciones (del 1 al 10) ----
// peso: cuánto cuenta en la nota cuando no pones la tuya (el olor manda).
const ASPECTOS = [
  { id: "olor", nombre: "Olor", pregunta: "¿Qué tanto te gusta cómo huele?", bajo: "No me gusta", alto: "Me encanta", peso: 3 },
  { id: "duracion", nombre: "Duración", pregunta: "¿Cuánto te dura en la piel?", bajo: "Se va en minutos", alto: "Todo el día", peso: 1.5 },
  { id: "proyeccion", nombre: "Proyección", pregunta: "¿Qué tan lejos se siente?", bajo: "Pegado a la piel", alto: "Llena el cuarto", peso: 1 },
  { id: "estela", nombre: "Estela", pregunta: "¿Deja rastro cuando pasas?", bajo: "No deja rastro", alto: "Te sienten al pasar", peso: 0.5 },
  { id: "versatilidad", nombre: "Versatilidad", pregunta: "¿Con cuántas ocasiones va?", bajo: "Para una sola", alto: "Va con todo", peso: 1 },
  { id: "cumplidos", nombre: "Cumplidos", pregunta: "¿Te dicen algo cuando lo usas?", bajo: "Nadie lo nota", alto: "Siempre me dicen algo", peso: 1 },
  { id: "valor", nombre: "Precio y calidad", pregunta: "¿Vale lo que cuesta?", bajo: "Caro para lo que es", alto: "Vale cada boliviano", peso: 1 },
  { id: "originalidad", nombre: "Originalidad", pregunta: "¿Es distinto a los demás?", bajo: "Huele a muchos", alto: "Único", peso: 1 }
];
const ID_ASPECTOS = ASPECTOS.map(a => a.id);
const r1 = v => Math.round(v * 10) / 10;
const notaOk = v => (typeof v === "number" && isFinite(v) && v >= 1 && v <= 10 ? Math.round(v * 2) / 2 : null);
const calOk = v => (typeof v === "number" && isFinite(v) && v >= 1 && v <= 10 ? Math.round(v) : null);
// El promedio de lo que calificaste (el olor pesa 3; la duración, 1,5).
function notaCalculada(cal) {
  let suma = 0, pesos = 0;
  ASPECTOS.forEach(a => {
    const v = cal && calOk(cal[a.id]);
    if (v != null) { suma += v * a.peso; pesos += a.peso; }
  });
  return pesos ? r1(suma / pesos) : null;
}
// Tu nota (la que pusiste) o, si no, la calculada.
const nota = p => (p && p.nota != null ? p.nota : notaCalculada(p && p.cal));
const calificados = cal => ASPECTOS.filter(a => cal && calOk(cal[a.id]) != null).length;
// "9,5", "8", "7,3"
const notaTexto = v => (v == null ? "" : String(r1(v)).replace(".", ","));
// Cómo suena una nota.
function notaPalabra(v) {
  if (v == null) return "";
  if (v >= 9) return "Obra maestra";
  if (v >= 8) return "Excelente";
  if (v >= 7) return "Muy bueno";
  if (v >= 6) return "Bueno";
  if (v >= 5) return "Normal";
  if (v >= 3.5) return "Flojo";
  return "No es para ti";
}

// ---- Limpiar lo que llega ----
const texto = (v, max) => String(v == null ? "" : v).replace(/\s+/g, " ").trim().slice(0, max || 80);
// Lo que escribes, con mayúscula al empezar.
const mayus = s => String(s == null ? "" : s).replace(/^([^\p{L}\p{N}]*)(\p{L})/u, (m, a, b) => a + b.toUpperCase());
const lista = (v, validos) => (Array.isArray(v) ? v : []).filter((x, i, a) => validos.includes(x) && a.indexOf(x) === i);
// Una fecha de verdad (no "2026-13-40").
const fechaOk = f => typeof f === "string" && /^\d{4}-\d{2}-\d{2}$/.test(f) && !isNaN(Date.parse(`${f}T12:00:00Z`)) && new Date(`${f}T12:00:00Z`).toISOString().slice(0, 10) === f;
const numOk = (v, max) => (typeof v === "number" && isFinite(v) && v >= 0 && (max == null || v <= max) ? v : null);
const ID_CLIMAS = CLIMAS.map(c => c[0]), ID_MOMENTOS = MOMENTOS.map(m => m[0]), ID_OCASIONES = OCASIONES.map(o => o[0]);
const ID_FAMILIAS = FAMILIAS.map(f => f.id);
// Una lista de notas: sin repetidas (aunque cambie una tilde), con mayúscula, máximo 15.
function notasLista(v) {
  const vistas = new Set();
  return (Array.isArray(v) ? v : []).map(n => mayus(texto(n, 40))).filter(n => {
    const k = plano(n);
    if (!k || vistas.has(k)) return false;
    vistas.add(k);
    return true;
  }).slice(0, 15);
}
function normalizar(id, d) {
  const o = d && typeof d === "object" ? d : {};
  const estado = ESTADOS.some(e => e[0] === o.estado) ? o.estado : "tengo";
  const n = o.notas && typeof o.notas === "object" ? o.notas : {};
  const cal = {};
  ID_ASPECTOS.forEach(a => { const v = o.cal && calOk(o.cal[a]); if (v != null) cal[a] = v; });
  const anio = typeof o.anio === "number" && o.anio >= 1700 && o.anio <= 2100 ? Math.round(o.anio) : null;
  const prioridad = [1, 2, 3].includes(o.prioridad) ? o.prioridad : null;
  return {
    id, nombre: texto(o.nombre, 80) || "Sin nombre", marca: texto(o.marca, 60), estado,
    formato: FORMATOS.some(f => f[0] === o.formato) ? o.formato : "frasco",
    concentracion: CONCENTRACIONES.some(c => c[0] === o.concentracion) ? o.concentracion : "",
    anio, perfumista: texto(o.perfumista, 80), genero: GENEROS.some(g => g[0] === o.genero) ? o.genero : "",
    familias: lista(o.familias, ID_FAMILIAS).slice(0, 4),
    notas: { salida: notasLista(n.salida), corazon: notasLista(n.corazon), fondo: notasLista(n.fondo) },
    clima: lista(o.clima, ID_CLIMAS), momento: lista(o.momento, ID_MOMENTOS), ocasiones: lista(o.ocasiones, ID_OCASIONES),
    cal, nota: notaOk(o.nota),
    ml: numOk(o.ml, 1000), nivel: numOk(o.nivel, 100), compra: fechaOk(o.compra) ? o.compra : "",
    precio: numOk(o.precio), tienda: texto(o.tienda, 60),
    prioridad, precioObjetivo: numOk(o.precioObjetivo), donde: texto(o.donde, 120),
    probado: fechaOk(o.probado) ? o.probado : "", probadoDonde: texto(o.probadoDonde, 60),
    comentario: texto(o.comentario, 600), favorito: o.favorito === true,
    fotos: (Array.isArray(o.fotos) ? o.fotos : []).filter(f => f && typeof f.id === "string").slice(0, 4)
      .map(f => ({ id: f.id, mini: typeof f.mini === "string" && /^data:image\//.test(f.mini) ? f.mini : "", ancho: Number(f.ancho) || 0, alto: Number(f.alto) || 0 })),
    creado: typeof o.creado === "number" ? o.creado : 0, editado: typeof o.editado === "number" ? o.editado : 0,
    fueraFecha: fechaOk(o.fueraFecha) ? o.fueraFecha : "", fueraMotivo: MOTIVOS_FUERA.some(m => m[0] === o.fueraMotivo) ? o.fueraMotivo : "",
    comprado: fechaOk(o.comprado) ? o.comprado : "",
    // Lo que trajo la IA de internet (D-170).
    comunidad: comunidadOk(o.comunidad),
    duracionComunidad: DURACIONES.some(d => d[0] === o.duracionComunidad) ? o.duracionComunidad : "",
    estelaComunidad: ESTELAS.some(e => e[0] === o.estelaComunidad) ? o.estelaComunidad : "",
    situacion: texto(o.situacion, 220), descripcion: texto(o.descripcion, 400),
    parecidos: (Array.isArray(o.parecidos) ? o.parecidos : []).map(x => texto(x, 80)).filter(Boolean).slice(0, 4),
    similares: similaresOk(o.similares),
    fuentes: (Array.isArray(o.fuentes) ? o.fuentes : []).filter(f => f && /^https:\/\//.test(String(f.url || ""))).slice(0, 3)
      .map(f => ({ url: String(f.url).slice(0, 500), titulo: texto(f.titulo, 80) || dominio(f.url) })),
    ia: o.ia && fechaOk(o.ia.fecha) ? { fecha: o.ia.fecha } : null
  };
}
// La reseña de la comunidad: { valor, escala (5 o 10), votos, fuente, url, fecha } o null.
function comunidadOk(c) {
  if (!c || typeof c !== "object") return null;
  const escala = [5, 10].includes(c.escala) ? c.escala : null;
  if (!escala || typeof c.valor !== "number" || !isFinite(c.valor) || c.valor <= 0 || c.valor > escala) return null;
  return {
    valor: Math.round(c.valor * 100) / 100, escala, votos: Number.isInteger(c.votos) && c.votos >= 0 ? c.votos : null,
    fuente: texto(c.fuente, 40), url: /^https:\/\//.test(String(c.url || "")) ? String(c.url).slice(0, 500) : "", fecha: fechaOk(c.fecha) ? c.fecha : ""
  };
}
const dominio = u => { const m = /^https?:\/\/(?:www\.)?([^/?#]+)/i.exec(String(u || "")); return m ? m[1] : ""; };
// Los perfumes parecidos (D-172): [{ nombre, marca, descripcion }], hasta 5, sin repetir.
function similaresOk(xs) {
  const vistos = new Set(), r = [];
  (Array.isArray(xs) ? xs : []).forEach(x => {
    if (!x || typeof x !== "object") return;
    const v = { nombre: texto(x.nombre, 80), marca: texto(x.marca, 60), descripcion: texto(x.descripcion, 200) };
    const k = plano(`${v.nombre}|${v.marca}`);
    if (!v.nombre || vistos.has(k)) return;
    vistos.add(k);
    r.push(v);
  });
  return r.slice(0, 5);
}
// Los parecidos para mostrar: los de ahora (con su frase) o, de antes de D-172, solo los nombres.
const similaresDe = p => (p.similares && p.similares.length ? p.similares : (p.parecidos || []).map(n => ({ nombre: n, marca: "", descripcion: "" })));
// ¿Ese parecido está en tus listas? → el perfume (no este mismo) o null.
const letras = s => plano(s).replace(/[^a-z0-9]/g, "");
function deTuLista(lista, s, sinId) {
  const n = letras(s && s.nombre), m = letras(s && s.marca);
  if (!n) return null;
  return (lista || []).find(p => {
    if (p.id === sinId) return false;
    const pn = letras(p.nombre), pm = letras(p.marca);
    if (m) return pn === n && (!pm || pm.includes(m) || m.includes(pm));
    // De antes, el nombre venía con la marca ("Sauvage de Dior").
    return pn === n || (pm && (letras(`${p.nombre} de ${p.marca}`) === n || letras(`${p.nombre} ${p.marca}`) === n));
  }) || null;
}
// "4,3 de 5" y "21.000 votos".
const comunidadTexto = c => (c ? `${String(Math.round(c.valor * 10) / 10).replace(".", ",")} de ${c.escala}` : "");
const votosTexto = c => (c && c.votos ? `${c.votos.toLocaleString("es-BO")} ${c.votos === 1 ? "voto" : "votos"}` : "");

// ---- Lo que trae la IA de internet (D-170) ----
// La respuesta del puente ({ perfume, fuentes }) → los datos de un perfume,
// con las listas de Manolo (lo que no es de una lista se descarta).
function deInternet(r, hoy) {
  const p = (r && r.perfume) || {};
  const de = (lista, v) => (lista.some(x => x[0] === v) ? v : "");
  const varios = (lista, xs, max) => (Array.isArray(xs) ? xs : []).filter((x, i, a) => lista.some(y => y[0] === x) && a.indexOf(x) === i).slice(0, max);
  const notas = k => {
    const vistas = new Set();
    return (p.notas && Array.isArray(p.notas[k]) ? p.notas[k] : []).map(n => mayus(texto(n, 40)))
      .filter(n => { const q = plano(n); if (!q || vistas.has(q)) return false; vistas.add(q); return true; }).slice(0, 15);
  };
  const fuentes = (Array.isArray(r && r.fuentes) ? r.fuentes : []).filter(f => f && /^https:\/\//.test(String(f.url || ""))).slice(0, 3)
    .map(f => ({ url: String(f.url).slice(0, 500), titulo: texto(f.titulo, 80) || dominio(f.url) }));
  const res = p.resena && typeof p.resena === "object" ? p.resena : null;
  // El link de la reseña: la fuente que se llama como ella (Fragrantica, Parfumo…) o la principal.
  const deLaResena = res ? fuentes.find(f => plano(res.fuente) && plano(dominio(f.url)).includes(plano(res.fuente).replace(/\s+/g, ""))) || fuentes[0] : null;
  return {
    nombre: mayus(texto(p.nombre, 80)), marca: mayus(texto(p.marca, 60)),
    concentracion: de(CONCENTRACIONES, p.concentracion),
    anio: Number.isInteger(p.anio) && p.anio >= 1700 && p.anio <= 2100 ? p.anio : null,
    perfumista: mayus(texto(p.perfumista, 80)), genero: de(GENEROS, p.genero),
    familias: (Array.isArray(p.familias) ? p.familias : []).filter((f, i, a) => FAMILIA[f] && a.indexOf(f) === i).slice(0, 4),
    notas: { salida: notas("salida"), corazon: notas("corazon"), fondo: notas("fondo") },
    clima: varios(CLIMAS, p.clima, 3), momento: varios(MOMENTOS, p.momento, 2), ocasiones: varios(OCASIONES, p.ocasiones, 6),
    comunidad: comunidadOk(res ? { valor: res.valor, escala: res.escala, votos: res.votos, fuente: res.fuente, url: deLaResena ? deLaResena.url : "", fecha: hoy } : null),
    duracionComunidad: de(DURACIONES, p.duracion), estelaComunidad: de(ESTELAS, p.estela),
    situacion: texto(p.situacion, 220), descripcion: texto(p.descripcion, 400),
    parecidos: (Array.isArray(p.parecidos) ? p.parecidos : []).map(x => texto(x, 80)).filter(Boolean).slice(0, 4),
    similares: similaresOk(p.similares),
    fuentes, ia: fechaOk(hoy) ? { fecha: hoy } : null
  };
}
// ¿Lo que escribiste es este perfume? Cada palabra tuya está en el nombre
// oficial (o en la marca), aunque tenga una letra mal ("Bleu chanel" y
// "Sauvaje" sí; "El de papá", no).
function mismoNombre(escrito, oficial, marca) {
  const suyas = plano(`${oficial || ""} ${marca || ""}`).split(/[^a-z0-9]+/).filter(Boolean);
  const mias = plano(escrito).split(/[^a-z0-9]+/).filter(Boolean);
  if (!mias.length || !suyas.length) return false;
  return mias.every(w => suyas.some(x => x === w || (w.length >= 4 && distancia(w, x) <= (w.length >= 7 ? 2 : 1))));
}
// Cuántas letras hay que cambiar para pasar de una palabra a otra.
function distancia(a, b) {
  if (Math.abs(a.length - b.length) > 2) return 3;
  let antes = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const ahora = [i];
    for (let j = 1; j <= b.length; j++) ahora[j] = Math.min(antes[j] + 1, ahora[j - 1] + 1, antes[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    antes = ahora;
  }
  return antes[b.length];
}
// Lo que se guarda de la comunidad (siempre lo último que se buscó).
const DE_LA_COMUNIDAD = ["comunidad", "duracionComunidad", "estelaComunidad", "situacion", "descripcion", "parecidos", "similares", "fuentes", "ia"];
// Lo que trajo la IA, sobre lo que ya tiene el perfume: llena solo lo que
// está vacío (lo tuyo no se toca) y pone lo de la comunidad. El nombre y la
// marca pasan a como se escriben de verdad si son los mismos que pusiste
// (o.nombre === false: el nombre no se toca). → { cambios, llenos } (llenos:
// lo que llenó, para decírtelo).
function rellenar(actual, ia, o) {
  const a = actual || {}, cambios = {}, llenos = [];
  const vacio = v => v == null || v === "" || (Array.isArray(v) && !v.length);
  const poner = (k, etiqueta) => { if (vacio(a[k]) && !vacio(ia[k])) { cambios[k] = Array.isArray(ia[k]) ? ia[k].slice() : ia[k]; llenos.push(etiqueta); } };
  if (!(o && o.nombre === false) && ia.nombre && ia.nombre !== a.nombre && mismoNombre(a.nombre, ia.nombre, ia.marca)) cambios.nombre = ia.nombre;
  if (ia.marca && a.marca && ia.marca !== a.marca && mismoNombre(a.marca, ia.marca)) cambios.marca = ia.marca;
  poner("marca", "la marca");
  poner("concentracion", "la concentración");
  const n = a.notas || {};
  const pisos = ["salida", "corazon", "fondo"].filter(k => vacio(n[k]) && ia.notas[k].length);
  if (pisos.length) {
    cambios.notas = { salida: (n.salida || []).slice(), corazon: (n.corazon || []).slice(), fondo: (n.fondo || []).slice() };
    pisos.forEach(k => { cambios.notas[k] = ia.notas[k].slice(); });
    llenos.push("las notas");
  }
  poner("familias", "las familias");
  poner("clima", "el clima");
  poner("momento", "de día o de noche");
  poner("ocasiones", "las ocasiones");
  poner("anio", "el año");
  poner("perfumista", "el perfumista");
  poner("genero", "para quién es");
  DE_LA_COMUNIDAD.forEach(k => { cambios[k] = Array.isArray(ia[k]) ? ia[k].map(x => (x && typeof x === "object" ? Object.assign({}, x) : x)) : ia[k] && typeof ia[k] === "object" ? Object.assign({}, ia[k]) : ia[k]; });
  if (ia.comunidad) llenos.push("la reseña de la comunidad");
  return { cambios, llenos };
}
// Lo que se revisa antes de guardar ("" si está bien).
function validar(d) {
  if (!d || !texto(d.nombre)) return "Ponle el nombre del perfume.";
  if (d.anio != null && d.anio !== "" && !(Number(d.anio) >= 1700 && Number(d.anio) <= 2100)) return "El año no parece bien.";
  if (d.ml != null && d.ml !== "" && !(Number(d.ml) > 0 && Number(d.ml) <= 1000)) return "Los ml van de 1 a 1000.";
  if (d.nivel != null && d.nivel !== "" && !(Number(d.nivel) >= 0 && Number(d.nivel) <= 100)) return "Lo que queda va de 0 a 100 %.";
  if (d.precio != null && d.precio !== "" && !(Number(d.precio) >= 0)) return "El precio no parece bien.";
  if (d.precioObjetivo != null && d.precioObjetivo !== "" && !(Number(d.precioObjetivo) >= 0)) return "El precio no parece bien.";
  return "";
}
// "Chanel · EDP · 2010"
function detalle(p) {
  return [p.marca, cortoConc(p.concentracion), p.anio ? String(p.anio) : ""].filter(Boolean).join(" · ");
}
const todasLasNotas = p => [...p.notas.salida, ...p.notas.corazon, ...p.notas.fondo];

// ---- Cuándo usarlo ----
// Lo que dijiste o, si no, lo que más se repite en sus familias (inferido:
// true). Bleu de Chanel (amaderado, cítrico, aromático) → templado y de día.
function cuando(p) {
  const fams = p.familias.map(f => FAMILIA[f]).filter(Boolean);
  const masVeces = (k, ids) => {
    const n = {};
    fams.forEach(f => f[k].forEach(x => { n[x] = (n[x] || 0) + 1; }));
    const tope = Math.max(0, ...Object.values(n));
    return ids.filter(x => tope && n[x] === tope);
  };
  const climaInf = masVeces("clima", ID_CLIMAS), momentoInf = masVeces("momento", ID_MOMENTOS);
  return {
    clima: p.clima.length ? p.clima : climaInf, climaInferido: !p.clima.length && climaInf.length > 0,
    momento: p.momento.length ? p.momento : momentoInf, momentoInferido: !p.momento.length && momentoInf.length > 0
  };
}
// Las familias que salen de las notas que escribiste (las 3 que más se repiten).
function familiasDeNotas(notas) {
  const c = {};
  (notas || []).forEach(n => { const f = familiaDeNota(n); if (f) c[f] = (c[f] || 0) + 1; });
  return Object.keys(c).sort((a, b) => c[b] - c[a] || ID_FAMILIAS.indexOf(a) - ID_FAMILIAS.indexOf(b)).slice(0, 3);
}
// El clima de un día por la temperatura que manda (como en Ropa).
const climaDeTemp = t => (t == null ? null : t < 12 ? "frio" : t < 22 ? "templado" : "calor");

// ---- Las veces que te lo pusiste ----
function normalizarUso(id, d) {
  const o = d && typeof d === "object" ? d : {};
  return {
    id, perfumeId: texto(o.perfumeId, 60), fecha: fechaOk(o.fecha) ? o.fecha : "",
    ocasion: ID_OCASIONES.includes(o.ocasion) ? o.ocasion : "",
    horas: numOk(o.horas, 48), rociadas: numOk(o.rociadas, 30), cumplidos: numOk(o.cumplidos, 99),
    comentario: texto(o.comentario, 300), creado: typeof o.creado === "number" ? o.creado : 0
  };
}
// usos [{ perfumeId, fecha, horas, rociadas, cumplidos, ocasion }] → Map id →
// { n, ultima, fechas (de la más nueva), horas (promedio), nHoras, rociadas
// (promedio), cumplidos (suma), conCumplidos, ocasiones { id: n } }.
function resumenUsos(usos) {
  const m = new Map();
  (usos || []).filter(u => u.perfumeId && u.fecha).forEach(u => {
    if (!m.has(u.perfumeId)) m.set(u.perfumeId, { n: 0, ultima: "", fechas: [], sumaHoras: 0, nHoras: 0, sumaRoc: 0, nRoc: 0, cumplidos: 0, conCumplidos: 0, ocasiones: {} });
    const x = m.get(u.perfumeId);
    x.n++;
    x.fechas.push(u.fecha);
    if (u.fecha > x.ultima) x.ultima = u.fecha;
    if (u.horas != null) { x.sumaHoras += u.horas; x.nHoras++; }
    if (u.rociadas != null && u.rociadas > 0) { x.sumaRoc += u.rociadas; x.nRoc++; }
    if (u.cumplidos) { x.cumplidos += u.cumplidos; x.conCumplidos++; }
    if (u.ocasion) x.ocasiones[u.ocasion] = (x.ocasiones[u.ocasion] || 0) + 1;
  });
  m.forEach(x => {
    x.fechas.sort().reverse();
    x.horas = x.nHoras ? r1(x.sumaHoras / x.nHoras) : null;
    x.rociadas = x.nRoc ? r1(x.sumaRoc / x.nRoc) : null;
    delete x.sumaHoras; delete x.sumaRoc;
  });
  return m;
}
const VACIO = { n: 0, ultima: "", fechas: [], horas: null, nHoras: 0, rociadas: null, nRoc: 0, cumplidos: 0, conCumplidos: 0, ocasiones: {} };
const usoDe = (m, id) => (m && m.get(id)) || VACIO;
const diaMs = f => Date.parse(`${f}T12:00:00Z`);
const diasEntre = (a, b) => (fechaOk(a) && fechaOk(b) ? Math.round((diaMs(b) - diaMs(a)) / 86400000) : null);

// ---- Cuánto te queda ----
// Una rociada son unos 0,1 ml. Con lo que te queda y las rociadas que te
// echas (las tuyas o 4) → { ml, rociadas, veces } o null.
const ML_ROCIADA = 0.1;
function alcanza(p, u) {
  if (!p || p.ml == null || p.nivel == null) return null;
  const ml = r1(p.ml * p.nivel / 100);
  const porVez = (u && u.rociadas) || 4;
  const rociadas = Math.floor(ml / ML_ROCIADA);
  return { ml, rociadas, veces: Math.floor(rociadas / porVez), porVez };
}
const costoPorUso = (precio, n) => (typeof precio === "number" && precio > 0 && n > 0 ? Math.round((precio / n) * 100) / 100 : null);
// Cuánto cuesta cada ml (con precio y ml).
const precioMl = p => (p && p.precio > 0 && p.ml > 0 ? Math.round((p.precio / p.ml) * 100) / 100 : null);

// ---- Buscar, filtrar y ordenar ----
function buscar(xs, q) {
  const t = plano(q);
  if (!t) return xs;
  const partes = t.split(/\s+/);
  return xs.filter(p => {
    const todo = plano([p.nombre, p.marca, p.perfumista, p.comentario, p.tienda, p.donde, cortoConc(p.concentracion), p.situacion, p.descripcion, ...(p.parecidos || []), ...(p.similares || []).flatMap(x => [x.nombre, x.marca, x.descripcion]),
      ...todasLasNotas(p), ...p.familias.map(f => FAMILIA[f] ? FAMILIA[f].nombre : "")].join(" "));
    return partes.every(x => todo.includes(x));
  });
}
// f: { estado, formato, familia, clima, momento, ocasion, favoritos }
function filtrar(xs, f) {
  const o = f || {};
  return xs.filter(p => {
    if (o.estado && p.estado !== o.estado) return false;
    if (o.formato && p.formato !== o.formato) return false;
    if (o.familia && !p.familias.includes(o.familia)) return false;
    if (o.clima || o.momento) {
      const c = cuando(p);
      if (o.clima && !c.clima.includes(o.clima)) return false;
      if (o.momento && !c.momento.includes(o.momento)) return false;
    }
    if (o.ocasion && !p.ocasiones.includes(o.ocasion)) return false;
    if (o.favoritos && !p.favorito) return false;
    return true;
  });
}
const ORDENES = [["nota", "Mejor nota"], ["recientes", "Recientes"], ["mas", "Más usados"], ["olvidados", "Olvidados"], ["nombre", "Por nombre"], ["marca", "Por marca"], ["queda", "Lo que queda"]];
const ORDENES_QUIERO = [["prioridad", "Prioridad"], ["gusto", "Va con tu gusto"], ["precio", "Más baratos"], ["recientes", "Recientes"], ["nombre", "Por nombre"]];
const porNombre = (a, b) => a.nombre.localeCompare(b.nombre, "es", { sensitivity: "base" });
const reciente = p => p.editado || p.creado || 0;
// afinidad: (p) → 0..100 o null (para "Va con tu gusto").
function ordenar(xs, modo, us, afinidad) {
  const u = p => usoDe(us, p.id);
  const ys = xs.slice();
  const nulosAl = (a, b) => (a == null) - (b == null);
  if (modo === "nota") ys.sort((a, b) => nulosAl(nota(a), nota(b)) || (nota(b) || 0) - (nota(a) || 0) || porNombre(a, b));
  else if (modo === "mas") ys.sort((a, b) => u(b).n - u(a).n || porNombre(a, b));
  else if (modo === "olvidados") ys.sort((a, b) => (u(a).ultima || "0").localeCompare(u(b).ultima || "0") || porNombre(a, b));
  else if (modo === "nombre") ys.sort(porNombre);
  else if (modo === "marca") ys.sort((a, b) => (!a.marca) - (!b.marca) || a.marca.localeCompare(b.marca, "es", { sensitivity: "base" }) || porNombre(a, b));
  else if (modo === "queda") ys.sort((a, b) => nulosAl(a.nivel, b.nivel) || (a.nivel || 0) - (b.nivel || 0) || porNombre(a, b));
  else if (modo === "prioridad") ys.sort((a, b) => (b.prioridad || 0) - (a.prioridad || 0) || reciente(b) - reciente(a));
  else if (modo === "gusto") ys.sort((a, b) => nulosAl(afinidad && afinidad(a), afinidad && afinidad(b)) || ((afinidad && afinidad(b)) || 0) - ((afinidad && afinidad(a)) || 0) || porNombre(a, b));
  else if (modo === "precio") ys.sort((a, b) => nulosAl(a.precioObjetivo, b.precioObjetivo) || (a.precioObjetivo || 0) - (b.precioObjetivo || 0) || porNombre(a, b));
  else ys.sort((a, b) => reciente(b) - reciente(a));
  return ys;
}

// ---- Resumen de la lista ----
function resumen(xs) {
  const r = { total: xs.length, tengo: 0, probado: 0, quiero: 0, fuera: 0, frasco: 0, decant: 0, muestra: 0, favoritos: 0 };
  xs.forEach(p => {
    r[p.estado]++;
    if (p.estado === "tengo") r[p.formato]++;
    if (p.favorito) r.favoritos++;
  });
  return r;
}

// ---- Tu gusto ----
// De lo que calificaste (o te pusiste): cada perfume suma a sus familias y
// notas lo que le pusiste menos 5,5 (lo que te gusta suma; lo que no, resta)
// y un poco por cada vez que te lo pusiste. → { familias: [{ id, peso }],
// notas: [{ nombre, peso }], n } de mayor a menor.
function gusto(xs, us) {
  const fam = {}, notas = {}, nombres = {};
  let n = 0;
  xs.filter(p => p.estado !== "quiero").forEach(p => {
    const v = nota(p), veces = usoDe(us, p.id).n;
    if (v == null && !veces) return;
    n++;
    const peso = (v != null ? v - 5.5 : 1) + Math.min(veces, 10) * 0.2;
    p.familias.forEach(f => { fam[f] = (fam[f] || 0) + peso; });
    todasLasNotas(p).forEach(x => { const k = plano(x); notas[k] = (notas[k] || 0) + peso; if (!nombres[k]) nombres[k] = x; });
  });
  const orden = o => Object.keys(o).sort((a, b) => o[b] - o[a]);
  return {
    n,
    familias: orden(fam).map(id => ({ id, peso: r1(fam[id]) })),
    notas: orden(notas).map(k => ({ nombre: nombres[k], peso: r1(notas[k]) }))
  };
}
// ¿Va con tu gusto? (0 a 100, o null si todavía no se sabe) y por qué.
function afinidad(p, g) {
  if (!g || g.n < 2) return null;
  // Lo que te gusta y lo que no, cada uno contra su máximo (como mínimo, lo
  // que suma un perfume con 10 o con 1): un 3 a un acuático pesa aunque
  // tengas muchos dulces con 9.
  const escala = xs => {
    const pos = Math.max(4.5, ...xs.filter(x => x.peso > 0).map(x => x.peso));
    const neg = Math.max(4.5, ...xs.filter(x => x.peso < 0).map(x => -x.peso));
    return x => (x.peso >= 0 ? x.peso / pos : x.peso / neg);
  };
  const ef = escala(g.familias), en = escala(g.notas);
  const pf = new Map(g.familias.map(f => [f.id, ef(f)]));
  const pn = new Map(g.notas.map(x => [plano(x.nombre), en(x)]));
  const fs = p.familias.filter(f => pf.has(f)).map(f => pf.get(f));
  const notas = todasLasNotas(p);
  const ns = notas.filter(x => pn.has(plano(x))).map(x => pn.get(plano(x)));
  if (!fs.length && !ns.length) return null;
  const prom = a => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : 0);
  // Pesa más lo que sabes de él: familias (60 %) y notas (40 %), o lo que haya.
  const wf = fs.length ? (ns.length ? 0.6 : 1) : 0, wn = 1 - wf;
  // Entre 5 y 95: nunca es seguro del todo.
  const v = Math.max(5, Math.min(95, Math.round(50 + 45 * (wf * prom(fs) + wn * prom(ns)))));
  const gustan = [...p.familias.filter(f => (pf.get(f) || 0) >= 0.35).map(f => FAMILIA[f].nombre),
    ...notas.filter(x => (pn.get(plano(x)) || 0) >= 0.35)].slice(0, 3);
  const noGustan = [...p.familias.filter(f => (pf.get(f) || 0) <= -0.35).map(f => FAMILIA[f].nombre),
    ...notas.filter(x => (pn.get(plano(x)) || 0) <= -0.35)].slice(0, 2);
  return { valor: v, gustan, noGustan };
}

// ---- ¿Qué me pongo hoy? ----
// xs: tus perfumes; us: resumenUsos; ctx: { hoy, clima ("frio" | "templado" |
// "calor" | null), momento ("dia" | "noche"), ocasion ("" o una de OCASIONES) }.
// → [{ p, puntos, razones }] de los que tienes, del mejor al peor.
function sugerir(xs, us, ctx) {
  const c = ctx || {};
  return xs.filter(p => p.estado === "tengo" && p.nivel !== 0).map(p => {
    const u = usoDe(us, p.id), cu = cuando(p), v = nota(p);
    // [prioridad, texto]: se muestran las 3 más importantes.
    const rz = [];
    const razones = { push: t => rz.push([PRIORIDAD_RAZON(t), t]), unshift: t => rz.push([-1, t]) };
    let s = v != null ? v : 6;
    if (v != null && v >= 8.5) razones.push("De los que más te gustan");
    if (c.clima && cu.clima.length) {
      if (cu.clima.includes(c.clima)) { s += cu.climaInferido ? 1.5 : 3; razones.push(c.clima === "calor" ? "Va con el calor" : c.clima === "frio" ? "Va con el frío" : "Va con el clima de hoy"); }
      else s -= cu.climaInferido ? 1.5 : 3;
    }
    if (c.momento && cu.momento.length) {
      if (cu.momento.includes(c.momento)) { s += cu.momentoInferido ? 1 : 2; if (cu.momento.length === 1) razones.push(c.momento === "noche" ? "Es para la noche" : "Es para el día"); }
      else s -= cu.momentoInferido ? 1 : 2;
    }
    if (c.ocasion) {
      if (p.ocasiones.includes(c.ocasion)) { s += 3; razones.push(`Para ${OCASION_PARA[c.ocasion]}`); }
      else if (p.ocasiones.length) s -= 1.5;
      const veces = u.ocasiones[c.ocasion] || 0;
      if (veces) s += Math.min(veces, 3) * 0.5;
      if ((c.ocasion === "cita" || c.ocasion === "salir") && u.conCumplidos) { s += 1; razones.push(`Te dijeron cumplidos ${u.conCumplidos === 1 ? "una vez" : `${u.conCumplidos} veces`}`); }
    }
    const dias = u.ultima && c.hoy ? diasEntre(u.ultima, c.hoy) : null;
    if (dias === 0) { s -= 6; razones.unshift("Ya te lo pusiste hoy"); }
    else if (dias === 1) s -= 3;
    else if (dias != null && dias <= 3) s -= 1.5;
    else if (dias != null && dias >= 30) { s += 2; razones.push(dias >= 60 ? `Hace ${Math.floor(dias / 30)} meses que no lo usas` : "Hace un mes que no lo usas"); }
    else if (dias != null && dias >= 14) { s += 1; razones.push(`Hace ${Math.floor(dias / 7)} semanas que no lo usas`); }
    else if (!u.n) { s += 1.5; razones.push("Todavía no lo estrenas"); }
    if (p.favorito) s += 1;
    if (p.nivel != null && p.nivel <= 10) razones.push("Te queda poco");
    return { p, puntos: r1(s), razones: rz.sort((a, b) => a[0] - b[0]).slice(0, 3).map(x => x[1]) };
  }).sort((a, b) => b.puntos - a.puntos || porNombre(a.p, b.p));
}
// Qué razón va primero (menos es antes).
function PRIORIDAD_RAZON(t) {
  if (/^Para /.test(t)) return 1;
  if (/cumplidos/.test(t)) return 2;
  if (/^Va con/.test(t)) return 3;
  if (/^Es para/.test(t)) return 4;
  if (/no lo usas|no lo estrenas/.test(t)) return 5;
  if (/más te gustan/.test(t)) return 6;
  return 7;
}
const OCASION_PARA = { diario: "todos los días", trabajo: "el trabajo", cita: "una cita", salir: "salir", formal: "algo formal", casa: "estar en casa" };

// ---- Tus números ----
// hoy: "AAAA-MM-DD"; usos: la lista de usos (para el mes y el año).
function numeros(xs, usos, hoy) {
  const us = resumenUsos(usos);
  const tengo = xs.filter(p => p.estado === "tengo");
  const suma = (arr, f) => r1(arr.reduce((s, x) => s + (f(x) || 0), 0));
  const mes = (hoy || "").slice(0, 7), anio = (hoy || "").slice(0, 4);
  const validos = (usos || []).filter(u => u.perfumeId && u.fecha);
  const delMes = validos.filter(u => u.fecha.slice(0, 7) === mes);
  const porFam = {};
  tengo.forEach(p => p.familias.forEach(f => { porFam[f] = (porFam[f] || 0) + 1; }));
  const cl = { frio: 0, templado: 0, calor: 0 }, mo = { dia: 0, noche: 0 }, oc = {};
  tengo.forEach(p => {
    const c = cuando(p);
    c.clima.forEach(x => { cl[x]++; });
    c.momento.forEach(x => { mo[x]++; });
    p.ocasiones.forEach(x => { oc[x] = (oc[x] || 0) + 1; });
  });
  // Lo que falta en tu colección (con al menos 3 perfumes para opinar).
  const huecos = [];
  if (tengo.length >= 3) {
    if (!cl.calor) huecos.push({ id: "calor", texto: "No tienes nada para el calor: busca algo cítrico, acuático o verde." });
    if (!cl.frio) huecos.push({ id: "frio", texto: "No tienes nada para el frío: busca algo ámbar, dulce o especiado." });
    if (!mo.noche) huecos.push({ id: "noche", texto: "No tienes nada para la noche." });
    if (!mo.dia) huecos.push({ id: "dia", texto: "No tienes nada para el día." });
    if (tengo.some(p => p.ocasiones.length) && !oc.formal) huecos.push({ id: "formal", texto: "No tienes uno para algo formal." });
  }
  const conNota = xs.filter(p => p.estado !== "quiero" && nota(p) != null).map(p => ({ p, nota: nota(p) }))
    .sort((a, b) => b.nota - a.nota || porNombre(a.p, b.p));
  const olvidados = tengo.map(p => ({ p, dias: usoDe(us, p.id).ultima ? diasEntre(usoDe(us, p.id).ultima, hoy) : null }))
    .filter(x => x.dias == null || x.dias >= 45)
    .sort((a, b) => (b.dias == null) - (a.dias == null) || (b.dias || 0) - (a.dias || 0) || porNombre(a.p, b.p));
  const g = gusto(xs, us);
  const horas = validos.filter(u => u.horas != null);
  return {
    tengo: tengo.length, frascos: tengo.filter(p => p.formato === "frasco").length,
    decants: tengo.filter(p => p.formato === "decant").length, muestras: tengo.filter(p => p.formato === "muestra").length,
    probados: xs.filter(p => p.estado === "probado").length, quiero: xs.filter(p => p.estado === "quiero").length,
    fuera: xs.filter(p => p.estado === "fuera").length,
    ml: suma(tengo, p => p.ml), mlQueda: suma(tengo, p => (p.ml != null && p.nivel != null ? p.ml * p.nivel / 100 : null)),
    valor: suma(tengo, p => p.precio), valorQueda: suma(tengo, p => (p.precio != null && p.nivel != null ? p.precio * p.nivel / 100 : null)),
    conPrecio: tengo.filter(p => p.precio != null).length,
    quieroCosto: suma(xs.filter(p => p.estado === "quiero"), p => p.precioObjetivo),
    usos: validos.length, usosMes: delMes.length, distintosMes: new Set(delMes.map(u => u.perfumeId)).size,
    usosAnio: validos.filter(u => u.fecha.slice(0, 4) === anio).length,
    cumplidos: validos.reduce((s, u) => s + (u.cumplidos || 0), 0),
    horas: horas.length ? r1(horas.reduce((s, u) => s + u.horas, 0) / horas.length) : null,
    masUsados: xs.map(p => ({ p, n: usoDe(us, p.id).n })).filter(x => x.n > 0).sort((a, b) => b.n - a.n || porNombre(a.p, b.p)).slice(0, 5),
    olvidados: olvidados.slice(0, 5),
    porFamilia: Object.keys(porFam).map(id => ({ id, nombre: FAMILIA[id].nombre, hex: FAMILIA[id].hex, n: porFam[id] })).sort((a, b) => b.n - a.n || ID_FAMILIAS.indexOf(a.id) - ID_FAMILIAS.indexOf(b.id)),
    porClima: cl, porMomento: mo,
    ranking: conNota,
    familiasFavoritas: g.familias.filter(f => f.peso > 0).slice(0, 3).map(f => FAMILIA[f.id].nombre),
    notasFavoritas: g.notas.filter(x => x.peso > 0).slice(0, 6).map(x => x.nombre),
    huecos,
    costoPorUso: tengo.map(p => ({ p, cpu: costoPorUso(p.precio, usoDe(us, p.id).n) })).filter(x => x.cpu != null).sort((a, b) => a.cpu - b.cpu).slice(0, 5),
    seAcaban: tengo.filter(p => p.nivel != null && p.nivel <= 20).sort((a, b) => a.nivel - b.nivel || porNombre(a, b))
  };
}

// ---- Fechas ----
const DIAS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
function fechaLarga(f) {
  if (!fechaOk(f)) return "";
  const [a, m, d] = f.split("-").map(Number);
  return `${d} de ${MESES[m - 1]}${a !== new Date().getFullYear() ? ` de ${a}` : ""}`;
}
// "Hoy", "Ayer", "Martes 2", "28 de noviembre"
function fechaCorta(f, hoy) {
  const d = diasEntre(f, hoy);
  if (d === 0) return "Hoy";
  if (d === 1) return "Ayer";
  if (d != null && d > 1 && d < 7) { const x = new Date(diaMs(f)); return `${mayus(DIAS[x.getUTCDay()])} ${x.getUTCDate()}`; }
  return mayus(fechaLarga(f));
}
// "Hace 3 días", "Hace 2 semanas" (de una fecha o de un número de días)
const hace = (f, hoy) => haceDias(diasEntre(f, hoy));
function haceDias(d) {
  if (d == null) return "";
  if (d <= 0) return "Hoy";
  if (d === 1) return "Ayer";
  if (d < 14) return `Hace ${d} días`;
  if (d < 60) return `Hace ${Math.floor(d / 7)} semanas`;
  if (d < 730) return `Hace ${Math.floor(d / 30)} meses`;
  return `Hace ${Math.floor(d / 365)} años`;
}
// Para el diario (debajo de cada mes): "Hoy", "Ayer", "Sáb 28", "Vie 20".
const DIAS_CORTOS = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
function fechaDiario(f, hoy) {
  const d = diasEntre(f, hoy);
  if (d === 0) return "Hoy";
  if (d === 1) return "Ayer";
  if (!fechaOk(f)) return "";
  const x = new Date(diaMs(f));
  return `${DIAS_CORTOS[x.getUTCDay()]} ${x.getUTCDate()}`;
}
const nombreMes = ym => { const [a, m] = String(ym).split("-").map(Number); return m ? `${mayus(MESES[m - 1])}${a !== new Date().getFullYear() ? ` de ${a}` : ""}` : ""; };

return {
  ESTADOS, FORMATOS, CONCENTRACIONES, GENEROS, CLIMAS, MOMENTOS, OCASIONES, MOTIVOS_FUERA, PRIORIDADES, DURACIONES, ESTELAS, FAMILIAS, FAMILIA, NOTAS, ASPECTOS,
  comunidadTexto, votosTexto, dominio, deInternet, mismoNombre, rellenar, DE_LA_COMUNIDAD, similaresDe, deTuLista,
  ORDENES, ORDENES_QUIERO, OCASION_PARA, ML_ROCIADA,
  nombreDe, cortoConc, plano, mayus, familiaDeNota, familiasDeNotas, notaCalculada, nota, calificados, notaTexto, notaPalabra,
  normalizar, validar, detalle, todasLasNotas, cuando, climaDeTemp, normalizarUso, resumenUsos, usoDe, diasEntre, alcanza,
  costoPorUso, precioMl, buscar, filtrar, ordenar, resumen, gusto, afinidad, sugerir, numeros, fechaLarga, fechaCorta, fechaDiario, hace, haceDias, nombreMes
};
});
