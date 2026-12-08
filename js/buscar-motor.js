// ---------- El buscador de Manolo: el motor (D-176) ----------
// Sin pantalla (UMD, tests/buscar-motor.test.js). Recibe lo que cada sección
// ya tiene en memoria (js/buscar-fuentes.js) como "cosas" { grupo, titulo,
// sub, extra: [texto], fecha?, ... } y encuentra las que tienen TODAS las
// palabras que escribiste: sin tildes ni mayúsculas ("sopo" encuentra
// "Sopocachi", "pina" encuentra "Piña"), cada palabra al principio de una
// palabra (o adentro, si escribiste 3 letras o más). Primero lo que está en
// el título, después en lo de abajo (la marca, la zona) y después en lo demás
// (las notas, el autor). Las palabras chicas ("de", "la", "y") no hacen falta.
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.BuscarMotor = factory();
})(typeof self !== "undefined" ? self : this, function () {
"use strict";

// Las palabras que no hace falta encontrar (si escribiste otras).
const CHICAS = new Set(["de", "del", "la", "las", "el", "los", "y", "e", "o", "u", "en", "a", "al", "con", "por", "para", "un", "una", "mi", "mis", "tu", "tus"]);
const PESO = { titulo: 3, sub: 1.6, extra: 1 };

// "Café del Sol, ¡Sopocachi!" → "cafe del sol sopocachi"
function normalizar(t) {
  return String(t == null ? "" : t).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase()
    .replace(/[^a-z0-9ñ]+/g, " ").replace(/ñ/g, "n").trim().replace(/\s+/g, " ");
}
const palabras = t => { const n = normalizar(t); return n ? n.split(" ") : []; };

// Lo que se busca de cada cosa, ya preparado (se arma una vez al abrir).
function indexar(cosas) {
  return (cosas || []).filter(c => c && c.titulo).map(c => ({
    cosa: c,
    tituloN: normalizar(c.titulo),
    campos: { titulo: palabras(c.titulo), sub: palabras(c.sub), extra: palabras((c.extra || []).join(" ")) }
  }));
}

// Qué tan bien está una palabra de la consulta en una cosa (0: no está).
function nota(p, campos) {
  let mejor = 0;
  Object.keys(PESO).forEach(k => {
    for (const w of campos[k]) {
      const v = w === p ? 3 : w.startsWith(p) ? 2 : p.length >= 3 && w.includes(p) ? 1 : 0;
      if (v * PESO[k] > mejor) mejor = v * PESO[k];
      if (v === 3) break;
    }
  });
  return mejor;
}

// → [{ cosa, puntaje }] de la mejor a la peor. Con menos de 2 letras, nada.
function buscar(indice, consulta, opciones) {
  const o = opciones || {};
  const q = normalizar(consulta);
  if (q.replace(/ /g, "").length < 2) return [];
  let ps = q.split(" ");
  const grandes = ps.filter(p => !CHICAS.has(p));
  if (grandes.length) ps = grandes;
  const out = [];
  (indice || []).forEach(it => {
    let total = 0;
    for (const p of ps) {
      const n = nota(p, it.campos);
      if (!n) return;
      total += n;
    }
    if (it.tituloN === q) total += 6;
    else if (it.tituloN.startsWith(q)) total += 3;
    out.push({ cosa: it.cosa, puntaje: total });
  });
  out.sort((a, b) => b.puntaje - a.puntaje || String(b.cosa.fecha || "").localeCompare(String(a.cosa.fecha || "")) || String(a.cosa.titulo).length - String(b.cosa.titulo).length);
  return o.max ? out.slice(0, o.max) : out;
}

// Por grupo (Perfumes, Lugares…): primero el grupo con el mejor resultado;
// con el mismo, en el orden de `orden`. Hasta `porGrupo` en cada uno (el
// resto se cuenta en "mas").
// → [{ grupo, cosas: [cosa], mas }]
function agrupar(resultados, orden, porGrupo) {
  const lim = porGrupo || 5, pos = g => { const i = (orden || []).indexOf(g); return i < 0 ? 999 : i; };
  const grupos = new Map();
  (resultados || []).forEach(r => {
    const g = r.cosa.grupo || "Otros";
    if (!grupos.has(g)) grupos.set(g, { grupo: g, mejor: r.puntaje, todas: [] });
    grupos.get(g).todas.push(r.cosa);
  });
  return Array.from(grupos.values()).sort((a, b) => b.mejor - a.mejor || pos(a.grupo) - pos(b.grupo))
    .map(g => ({ grupo: g.grupo, cosas: g.todas.slice(0, lim), mas: Math.max(0, g.todas.length - lim), todas: g.todas }));
}

return { CHICAS, normalizar, palabras, indexar, buscar, agrupar };
});
