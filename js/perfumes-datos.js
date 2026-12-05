// ---------- Perfumes: tus datos (D-169) ----------
// Escucha users/{uid}/perfumes (tus perfumes: los que tienes, probaste,
// quieres y ya no tienes) y users/{uid}/perfumes_usos (cada vez que te
// pusiste uno) y guarda los cambios. Las fotos grandes viven en este
// teléfono (IndexedDB "manolo-perfumes", con FotosLocales de
// js/lugares-fotos.js); en la nube queda la miniatura de cada una.
// Solo se suman campos y documentos: nada de lo tuyo se reescribe.
// window.PerfumesDatos: lista(), una(id), crudo(id), cargada(), error(),
// usos() (lista), usosMap(), usosDe(id), usoHoy(id), al(fn), guardar(id,
// datos), cambiar(id, cambios), borrar(id), restaurar(id, doc), anotar(uso),
// editarUso(id, cambios), borrarUso(id), restaurarUso(id, doc), hoy(), Fotos.
(function () {
"use strict";
const M = window.PerfumesMotor;
if (!M) return;
// Fondo blanco detrás de una PNG transparente: como las fotos de frascos de las tiendas (D-171).
const Fotos = window.FotosLocales ? window.FotosLocales.crear({ base: "manolo-perfumes", campo: "perfumeId", media: 480, fondo: "#ffffff" }) : null;
const usuario = () => db.collection("users").doc(currentUser.uid);
const col = n => usuario().collection(n);
const FV = () => firebase.firestore.FieldValue;

let perfumes = [], cargada = false, error = null, usos = [], usosMap = new Map();
const crudos = new Map(), usosCrudos = new Map();
const oyentes = [];
function avisar() {
  oyentes.forEach(f => { try { f(); } catch (e) { console.error("Perfumes:", e); } });
  window.dispatchEvent(new CustomEvent("perfumes:datos"));
}
let quitar = [];
function escuchar() {
  quitar.forEach(f => f());
  quitar = [
    col("perfumes").onSnapshot(snap => {
      crudos.clear();
      snap.docs.forEach(d => crudos.set(d.id, d.data()));
      perfumes = [...crudos.entries()].map(([id, d]) => M.normalizar(id, d));
      recientes.forEach(id => { if (crudos.has(id)) recientes.delete(id); });
      cargada = true;
      error = null;
      avisar();
    }, err => { console.warn("Perfumes:", err); error = err; avisar(); }),
    col("perfumes_usos").onSnapshot(snap => {
      usosCrudos.clear();
      snap.docs.forEach(d => usosCrudos.set(d.id, d.data()));
      usos = [...usosCrudos.entries()].map(([id, d]) => M.normalizarUso(id, d)).filter(u => u.perfumeId && u.fecha)
        .sort((a, b) => b.fecha.localeCompare(a.fecha) || b.creado - a.creado);
      usosMap = M.resumenUsos(usos);
      avisar();
    }, err => console.warn("Perfumes (usos):", err))
  ];
}
if (typeof onAuthReady === "function") onAuthReady(() => { escuchar(); limpiarBorradores(); });
// Fotos que quedaron a medio agregar (se cerró la app en el medio): se borran
// del teléfono después de una hora.
function limpiarBorradores() {
  if (!Fotos) return;
  Fotos.deGrupo("borrador").then(rs => rs.filter(r => r && r.creado < Date.now() - 3600000).forEach(r => Fotos.borrar(r.id).catch(() => {}))).catch(() => {});
}

// Hoy en este teléfono (AAAA-MM-DD).
function hoy() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
const num = (v, dec) => (v === "" || v == null || !isFinite(Number(v)) ? null : Math.round(Number(v) * 10 ** (dec || 0)) / 10 ** (dec || 0));
const txt = (v, max) => M.mayus(String(v || "").replace(/\s+/g, " ").trim().slice(0, max));
// Lo que se guarda de un perfume (lo que viene del formulario, ya revisado).
function limpio(d) {
  const notas = k => (d.notas && Array.isArray(d.notas[k]) ? d.notas[k] : []).map(n => txt(n, 40)).filter(Boolean).slice(0, 15);
  const o = {
    v: 1, nombre: txt(d.nombre, 80), marca: txt(d.marca, 60),
    estado: M.ESTADOS.some(e => e[0] === d.estado) ? d.estado : "tengo",
    formato: M.FORMATOS.some(f => f[0] === d.formato) ? d.formato : "frasco",
    concentracion: d.concentracion || "", anio: num(d.anio), perfumista: txt(d.perfumista, 80), genero: d.genero || "",
    familias: (d.familias || []).slice(0, 4),
    notas: { salida: notas("salida"), corazon: notas("corazon"), fondo: notas("fondo") },
    clima: d.clima || [], momento: d.momento || [], ocasiones: d.ocasiones || [],
    ml: num(d.ml, 1), nivel: num(d.nivel), compra: d.compra || "", precio: num(d.precio, 2), tienda: txt(d.tienda, 60),
    prioridad: [1, 2, 3].includes(Number(d.prioridad)) ? Number(d.prioridad) : null, precioObjetivo: num(d.precioObjetivo, 2), donde: String(d.donde || "").trim().slice(0, 120),
    probado: d.probado || "", probadoDonde: txt(d.probadoDonde, 60), comentario: txt(d.comentario, 600)
  };
  if (Array.isArray(d.fotos)) o.fotos = d.fotos.map(f => ({ id: f.id, mini: f.mini || "", ancho: f.ancho || 0, alto: f.alto || 0 }));
  // Tus calificaciones y tu nota, si vienen (al agregarlo o editarlo).
  if (d.cal && typeof d.cal === "object") o.cal = calLimpia(d.cal);
  if ("nota" in d) o.nota = notaLimpia(d.nota);
  if (d.favorito === true) o.favorito = true;
  // Lo que trajo la IA de internet (D-170), si se buscó.
  if ("comunidad" in d) o.comunidad = d.comunidad || null;
  ["duracionComunidad", "estelaComunidad", "situacion", "descripcion"].forEach(k => { if (k in d) o[k] = String(d[k] || "").slice(0, 400); });
  if (Array.isArray(d.parecidos)) o.parecidos = d.parecidos.slice(0, 4);
  if (Array.isArray(d.similares)) o.similares = d.similares.slice(0, 5).map(x => ({ nombre: String(x.nombre || "").slice(0, 80), marca: String(x.marca || "").slice(0, 60), descripcion: String(x.descripcion || "").slice(0, 200) }));
  if (Array.isArray(d.fuentes)) o.fuentes = d.fuentes.slice(0, 3);
  if (d.ia) o.ia = d.ia;
  return o;
}
function calLimpia(cal) {
  const c = {};
  M.ASPECTOS.forEach(a => { const v = Number(cal[a.id]); if (cal[a.id] != null && v >= 1 && v <= 10) c[a.id] = Math.round(v); });
  return c;
}
const notaLimpia = v => (v == null || v === "" || !(Number(v) >= 1 && Number(v) <= 10) ? null : Math.round(Number(v) * 2) / 2);
// El id de uno nuevo, antes de guardarlo (así su ficha se abre al toque,
// también sin internet).
const nuevoId = () => col("perfumes").doc().id;
// Recién guardados que la nube todavía no devolvió (la ficha dice "Cargando…").
const recientes = new Set();
// Nuevo (id null; idNuevo, el de nuevoId()) o editado. → Promise<id>
// Al editar, update(): cada campo queda como lo dejaste (si quitaste una
// calificación, se va; con set y merge se quedaría la de antes). La foto pasa
// a su perfume enseguida (no espera a la nube: sin internet, no queda como
// borrador).
function guardar(id, datos, idNuevo) {
  const ref = id ? col("perfumes").doc(id) : idNuevo ? col("perfumes").doc(idNuevo) : col("perfumes").doc();
  const o = limpio(datos);
  if (id) o.editado = Date.now(); else { o.creado = Date.now(); recientes.add(ref.id); }
  const fotos = (datos.fotos || []).map(f => f.id);
  if (Fotos && fotos.length) Fotos.mover(fotos, ref.id).catch(() => {});
  return (id ? ref.update(o) : ref.set(o)).then(() => ref.id);
}
// Un cambio chico: estado, calificaciones, tu nota, favorito, lo que queda…
// Un campo en null se borra del documento.
function cambiar(id, cambios) {
  const c = Object.assign({}, cambios, { editado: Date.now() });
  if (c.cal) c.cal = calLimpia(c.cal);
  if ("nota" in c && c.nota !== null) c.nota = notaLimpia(c.nota);
  Object.keys(c).forEach(k => { if (c[k] === null) c[k] = FV().delete(); });
  return col("perfumes").doc(id).update(c);
}
function borrar(id) { return col("perfumes").doc(id).delete(); }
function restaurar(id, doc) { return col("perfumes").doc(id).set(doc); }

// ---- Las veces que te lo pusiste ----
// uso: { perfumeId, fecha, ocasion, horas, rociadas, cumplidos, comentario } → Promise<id>
function limpioUso(u) {
  return {
    perfumeId: String(u.perfumeId || ""), fecha: u.fecha || hoy(), ocasion: u.ocasion || "",
    horas: num(u.horas, 1), rociadas: num(u.rociadas), cumplidos: num(u.cumplidos), comentario: txt(u.comentario, 300)
  };
}
function anotar(u) {
  const ref = col("perfumes_usos").doc();
  return ref.set(Object.assign(limpioUso(u), { creado: Date.now() })).then(() => ref.id);
}
function editarUso(id, u) { return col("perfumes_usos").doc(id).set(Object.assign(limpioUso(u), { editado: Date.now() }), { merge: true }); }
function borrarUso(id) { return col("perfumes_usos").doc(id).delete(); }
function restaurarUso(id, doc) { return col("perfumes_usos").doc(id).set(doc); }
const usoHoy = id => usos.find(u => u.perfumeId === id && u.fecha === hoy()) || null;

window.PerfumesDatos = {
  lista: () => perfumes, una: id => perfumes.find(p => p.id === id) || null, crudo: id => crudos.get(id) || null,
  cargada: () => cargada, error: () => error, usos: () => usos, usosMap: () => usosMap,
  usosDe: id => M.usoDe(usosMap, id), uso: id => usos.find(u => u.id === id) || null, usoCrudo: id => usosCrudos.get(id) || null, usoHoy,
  al: fn => { oyentes.push(fn); }, nuevoId, recien: id => recientes.has(id), guardar, cambiar, borrar, restaurar, anotar, editarUso, borrarUso, restaurarUso, hoy, Fotos
};
})();
