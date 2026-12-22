// ---------- "¿Qué llevo puesto?": las cuentas (sin pantalla, D-180) ----------
// Pedido del dueño (2026-12-21): sacarse una foto y que la IA identifique qué
// prendas suyas lleva, para las estadísticas. Aquí, sin pantalla:
//   laminas(prendas)          → cómo se arman las hojas con la foto chiquita de
//                               cada prenda, numeradas, para que la IA compare
//                               con los ojos (js/ropa-puesto.js las dibuja).
//   paraIA(prendas)           → tu ropero en datos, como en los outfits.
//   propuesta(r, prendas, ya) → lo que dijo la IA → la lista para revisar, con
//                               lo que ya tenías anotado ese día.
//   parecidas(x, prendas, …)  → para "Cambiar": las que también podrían ser.
//   poner(lista, i, id) · quitar(lista, i) · sumar(lista, id) · ids(lista)
//   cambios(antes, despues)   → qué se anota y qué se saca de ese día.
//   frase(lista)              → "Reconocí 4 prendas."
// tests/ropa-puesto-motor.test.js.
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory(require("./ropa-motor.js"));
  else root.RopaPuestoMotor = factory(root.RopaMotor);
})(typeof self !== "undefined" ? self : this, function (M) {
"use strict";

// ---- Las láminas ----
// Lo parecido junto (por grupo y tipo). Con pocas prendas, más grandes.
const MAX_LAMINAS = 5;
const mia = p => p.estado !== "fuera";
function laminas(prendas) {
  const g = M.GRUPOS.map(x => x.id);
  const con = prendas.filter(p => mia(p) && p.fotos.length && p.fotos[0].mini)
    .sort((a, b) => g.indexOf(a.grupo) - g.indexOf(b.grupo) || (a.tipo < b.tipo ? -1 : a.tipo > b.tipo ? 1 : 0) || (a.id < b.id ? -1 : 1));
  const chicas = con.length > 24;
  const cols = chicas ? 6 : 4, por = chicas ? 48 : 12, celda = chicas ? 184 : 270;
  const out = [];
  for (let i = 0; i < con.length && out.length < MAX_LAMINAS; i += por) {
    const suyas = con.slice(i, i + por), c = Math.min(cols, suyas.length), filas = Math.ceil(suyas.length / c);
    out.push({
      ancho: c * celda, alto: filas * celda, celda, ids: suyas.map(p => p.id),
      celdas: suyas.map((p, k) => ({ id: p.id, foto: p.fotos[0], n: k + 1, x: (k % c) * celda, y: Math.floor(k / c) * celda }))
    });
  }
  return out;
}
// Tu ropero en datos (sin tu nombre, tus notas ni tus precios).
const paraIA = prendas => prendas.filter(mia).map(p => ({
  id: p.id, nombre: M.titulo(p), grupo: p.grupo, tipo: p.tipo, colores: p.colores.map(c => c.id), estampado: p.estampado, tela: p.tela, corte: p.corte, manga: p.manga, marca: p.marca, estilo: [], clima: [], formalidad: null
}));

// ---- Lo que dijo la IA, para revisar ----
// Cada fila: { id (tu prenda) o null (no la encontró), grupo, tipo, colores,
// seguro ("alto", "medio", "bajo" o "" si la pusiste tú), otras, ya (estaba
// anotada ese día) }. Lo que casi no se ve y no está seguro queda sin elegir.
function propuesta(r, prendas, ya) {
  const tuyas = new Map(prendas.filter(mia).map(p => [p.id, p])), vistas = new Set();
  const lista = ((r && r.prendas) || []).map(x => {
    let id = x.id && tuyas.has(x.id) && !vistas.has(x.id) ? x.id : null;
    let otras = (x.otras || []).filter(o => tuyas.has(o));
    if (id && x.seguro === "bajo") { otras = [id].concat(otras.filter(o => o !== id)); id = null; }
    if (id) vistas.add(id);
    return { id, grupo: x.grupo, tipo: x.tipo, colores: x.colores || [], seguro: id ? x.seguro || "medio" : "", otras, ya: false };
  });
  const antes = (ya || []).filter(id => tuyas.has(id));
  lista.forEach(x => { if (x.id && antes.includes(x.id)) x.ya = true; });
  antes.filter(id => !vistas.has(id)).forEach(id => { const p = tuyas.get(id); lista.push({ id, grupo: p.grupo, tipo: p.tipo, colores: p.colores.map(c => c.id), seguro: "", otras: [], ya: true }); });
  return lista;
}
// Para "Cambiar" (o elegir la que falta): las que dijo la IA y las tuyas del
// mismo grupo, las más parecidas en tipo y color primero, sin las que ya van.
function parecidas(x, prendas, usadas) {
  const fuera = new Set(usadas || []), t = M.plano(x.tipo), c0 = x.colores[0] && M.COLOR[x.colores[0]];
  const lab = c0 && c0.hex ? M.rgbALab(...M.hexARgb(c0.hex)) : null;
  const lejos = p => { const c = p.colores[0]; if (!lab || !c || !c.hex) return 60; const l = M.rgbALab(...M.hexARgb(c.hex)); return Math.hypot(l[0] - lab[0], l[1] - lab[1], l[2] - lab[2]); };
  const del = prendas.filter(p => mia(p) && !fuera.has(p.id) && (!x.grupo || p.grupo === x.grupo));
  const otras = (x.otras || []).map(id => del.find(p => p.id === id) || prendas.find(p => p.id === id && mia(p) && !fuera.has(p.id))).filter(Boolean);
  const resto = del.filter(p => !otras.includes(p)).sort((a, b) => (M.plano(b.tipo) === t) - (M.plano(a.tipo) === t) || lejos(a) - lejos(b) || (a.id < b.id ? -1 : 1));
  return otras.concat(resto);
}
const fila = (p, extra) => Object.assign({ id: p.id, grupo: p.grupo, tipo: p.tipo, colores: p.colores.map(c => c.id), seguro: "", otras: [], ya: false }, extra);
// Una prenda va una sola vez: si ya estaba en otra fila, esa se va.
const poner = (lista, i, p) => lista.map((x, k) => (k === i ? Object.assign({}, x, { id: p.id, seguro: "", ya: false }) : x)).filter((x, k) => k === i || x.id !== p.id);
const quitar = (lista, i) => lista.filter((x, k) => k !== i);
const sumar = (lista, p) => (lista.some(x => x.id === p.id) ? lista : lista.concat([fila(p)]));
const ids = lista => [...new Set(lista.map(x => x.id).filter(Boolean))];
// Lo que cambia ese día.
function cambios(antes, despues) {
  const a = antes || [];
  return { poner: despues.filter(id => !a.includes(id)), sacar: a.filter(id => !despues.includes(id)) };
}
const cuantas = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
function frase(lista) {
  const si = lista.filter(x => x.id && x.seguro).length, no = lista.filter(x => !x.id).length;
  if (!si && !no) return "No reconocí ninguna prenda.";
  if (!no) return `Reconocí ${cuantas(si, "prenda", "prendas")}. Revísalas.`;
  if (!si) return `Veo ${cuantas(no, "prenda", "prendas")}, pero no sé cuál de las tuyas ${no === 1 ? "es" : "son"}.`;
  return `Reconocí ${cuantas(si, "prenda", "prendas")}; ${no === 1 ? "de una no estoy seguro" : `de ${no} no estoy seguro`}.`;
}
// Cómo se llama lo que no está en tu ropero: "Chamarra Negra".
const nombreDe = x => M.titulo(M.normalizar("", { grupo: x.grupo, tipo: x.tipo, colores: x.colores.map(id => ({ id })) }));

return { MAX_LAMINAS, laminas, paraIA, propuesta, parecidas, poner, quitar, sumar, ids, cambios, frase, nombreDe };
});
