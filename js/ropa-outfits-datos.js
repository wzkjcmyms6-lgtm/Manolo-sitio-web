// ---------- Ropa: tus outfits (D-149) ----------
// Escucha users/{uid}/ropa_outfits: los que te pusiste, los que guardaste (o
// dejaste para mañana) y los que no te gustaron (para que no vuelvan). Un
// outfit es un conjunto de prendas: si armas el mismo otra vez, se usa el
// mismo documento. "Me lo pongo" también anota las prendas en ropa_usos del
// día (con outfitId). Tus favoritos (D-163): favorito: true (con la fecha en
// que lo marcaste); un favorito te gusta ("si") y no hace falta que esté en
// guardados. Solo se suman campos y documentos.
// window.RopaOutfitsDatos: lista(), una(id), crudo(id), cargada(), al(fn),
// deCombo(ids), ponerme(ids, datos, fecha), quitarme(id, ids, fecha, eraNuevo),
// anotarDia(ids, fecha, { foto }), quitarFotoDia(fecha), ponerFotoDia(fecha, id),
// guardar(ids, datos, para), guardarMio(ids, datos, para, extra), noMeGusta(ids,
// datos), quitarGuardado(id), borrar(id), restaurar(id, doc), favoritos(),
// favorito(ids, datos, extra), quitarFavorito(id), alternarFavorito(ids,
// datos), gustan(n).
(function () {
"use strict";
const O = window.RopaOutfitMotor, D = window.RopaDatos;
if (!O || !D) return;
const usuario = () => db.collection("users").doc(currentUser.uid);
const col = () => usuario().collection("ropa_outfits");
const FV = () => firebase.firestore.FieldValue;
const fechaOk = f => typeof f === "string" && /^\d{4}-\d{2}-\d{2}$/.test(f);
const ORIGENES = ["ia", "reglas", "inspiracion", "manual", "foto"];   // foto: "¿Qué llevo puesto?" (D-180)
const txt = (v, n) => String(v == null ? "" : v).replace(/\s+/g, " ").trim().slice(0, n);

// De quién salió la idea (D-182): { personas [ids], idea } (o nada).
const ideaDe = x => { const personas = [...new Set((Array.isArray(x.personas) ? x.personas : []).filter(p => typeof p === "string" && p))].slice(0, 4); return personas.length ? { personas, idea: txt(x.idea, 200) } : {}; };
// Lo guardado → { id, prendas, ocasion, origen, nombre, porque, capas, ciudad,
// clima, inspiracionId, personas, idea, guardado, gusto, puesto [fechas], para, favorito,
// favoritoFecha, creado }.
function normalizar(id, d) {
  const x = d && typeof d === "object" ? d : {};
  return Object.assign({
    id,
    prendas: [...new Set((Array.isArray(x.prendas) ? x.prendas : []).filter(p => typeof p === "string"))],
    ocasion: txt(x.ocasion, 20), origen: ORIGENES.includes(x.origen) ? x.origen : "reglas",
    nombre: txt(x.nombre, 40), porque: txt(x.porque, 200), capas: txt(x.capas, 160), ciudad: txt(x.ciudad, 60), clima: txt(x.clima, 160),
    inspiracionId: typeof x.inspiracionId === "string" ? x.inspiracionId : "",
    guardado: x.guardado === true, gusto: x.gusto === "si" || x.gusto === "no" ? x.gusto : null,
    puesto: (Array.isArray(x.puesto) ? x.puesto : []).filter(fechaOk).sort(), para: fechaOk(x.para) ? x.para : "",
    favorito: x.favorito === true, favoritoFecha: typeof x.favoritoFecha === "number" ? x.favoritoFecha : 0,
    creado: typeof x.creado === "number" ? x.creado : 0
  }, ideaDe(x));
}
let todos = [], cargada = false;
const crudos = new Map();
const oyentes = [];
let quitar = null;
function escuchar() {
  if (quitar) quitar();
  quitar = col().onSnapshot(snap => {
    crudos.clear();
    snap.docs.forEach(d => crudos.set(d.id, d.data()));
    todos = [...crudos.entries()].map(([id, d]) => normalizar(id, d)).sort((a, b) => b.creado - a.creado || (a.id < b.id ? -1 : 1));
    cargada = true;
    oyentes.forEach(f => { try { f(); } catch (e) { console.error("Ropa (outfits):", e); } });
  }, err => console.warn("Ropa (outfits):", err));
}
if (typeof onAuthReady === "function") onAuthReady(escuchar);

const deCombo = ids => { const k = O.clave(ids); return todos.find(o => O.clave(o.prendas) === k) || null; };
// Lo que se guarda de una opción: { ocasion, origen, nombre, porque, capas, ciudad, clima, inspiracionId, personas, idea }.
function datosDe(ids, datos) {
  const d = datos || {};
  return Object.assign({
    v: 1, prendas: [...new Set(ids)], ocasion: txt(d.ocasion, 20), origen: ORIGENES.includes(d.origen) ? d.origen : "reglas",
    nombre: txt(d.nombre, 40), porque: txt(d.porque, 200), capas: txt(d.capas, 160), ciudad: txt(d.ciudad, 60), clima: txt(d.clima, 160),
    inspiracionId: typeof d.inspiracionId === "string" ? d.inspiracionId : ""
  }, ideaDe(d));
}
// El outfit de esas prendas (el que ya existe, o uno nuevo). → { ref, nuevo }
function refDe(ids, datos, extra) {
  const ya = deCombo(ids);
  const ref = ya ? col().doc(ya.id) : col().doc();
  const base = ya ? {} : Object.assign(datosDe(ids, datos), { creado: Date.now() });
  return ref.set(Object.assign(base, extra, { editado: Date.now() }), { merge: true }).then(() => ({ ref, nuevo: !ya }));
}
// "Me lo pongo": el outfit (gusto "si", con la fecha) y las prendas en lo que te pusiste ese día.
function ponerme(ids, datos, fecha) {
  const f = fecha || D.hoy();
  return refDe(ids, datos, { gusto: "si", puesto: FV().arrayUnion(f) }).then(({ ref, nuevo }) =>
    usuario().collection("ropa_usos").doc(f).set({ prendas: FV().arrayUnion(...ids), outfitId: ref.id, actualizado: Date.now() }, { merge: true })
      .then(() => ({ id: ref.id, nuevo })));
}
// Deshacer "Me lo pongo" (solo las prendas que se anotaron recién).
function quitarme(id, ids, fecha, eraNuevo) {
  const f = fecha || D.hoy();
  const usos = usuario().collection("ropa_usos").doc(f);
  const pasos = [ids.length ? usos.set({ prendas: FV().arrayRemove(...ids), outfitId: FV().delete(), actualizado: Date.now() }, { merge: true }) : Promise.resolve()];
  pasos.push(eraNuevo ? col().doc(id).delete() : col().doc(id).set({ puesto: FV().arrayRemove(f), editado: Date.now() }, { merge: true }));
  return Promise.all(pasos);
}
// "¿Qué llevo puesto?" (D-180): ese día queda con estas prendas, ni más ni menos
// (lo que revisaste), como outfit si son dos o más, y con tu foto si la guardas
// (mas.foto: { id }; está solo en el teléfono). Si ese día tenía otro outfit,
// ya no cuenta como puesto. → { promesa, deshacer() }: todo como estaba.
function anotarDia(ids, fecha, mas) {
  const f = fecha || D.hoy(), lista = [...new Set(ids)], m = mas || {}, copia = x => (x ? JSON.parse(JSON.stringify(x)) : null);
  const usos = usuario().collection("ropa_usos").doc(f), antes = copia(D.usosDocs()[f]);
  const ya = lista.length > 1 ? deCombo(lista) : null;
  const ref = lista.length > 1 ? (ya ? col().doc(ya.id) : col().doc()) : null;
  const otro = antes && antes.outfitId && (!ref || antes.outfitId !== ref.id) && crudos.has(antes.outfitId) ? antes.outfitId : null;
  const como = [ref && [ref.id, copia(ya && crudos.get(ya.id))], otro && [otro, copia(crudos.get(otro))]].filter(Boolean);
  const pasos = [];
  if (ref) pasos.push(ref.set(Object.assign(ya ? {} : Object.assign(datosDe(lista, { origen: "foto" }), { creado: Date.now() }), { gusto: "si", puesto: FV().arrayUnion(f), editado: Date.now() }), { merge: true }));
  if (otro) pasos.push(col().doc(otro).set({ puesto: FV().arrayRemove(f), editado: Date.now() }, { merge: true }));
  pasos.push(usos.set(Object.assign({ prendas: lista, outfitId: ref ? ref.id : FV().delete(), actualizado: Date.now() }, m.foto ? { foto: { id: m.foto.id } } : {}), { merge: true }));
  return {
    promesa: Promise.all(pasos),
    deshacer: () => Promise.all([antes ? usos.set(antes) : usos.delete()].concat(como.map(([id, doc]) => (doc ? col().doc(id).set(doc) : col().doc(id).delete()))))
  };
}
// La foto de un día (D-180): sacarla del calendario (lo anotado queda).
const quitarFotoDia = f => usuario().collection("ropa_usos").doc(f).set({ foto: FV().delete(), actualizado: Date.now() }, { merge: true });
const ponerFotoDia = (f, id) => usuario().collection("ropa_usos").doc(f).set({ foto: { id }, actualizado: Date.now() }, { merge: true });
// Guardar (y "para" un día: lo eliges hoy para mañana).
const guardar = (ids, datos, para) => refDe(ids, datos, Object.assign({ guardado: true, gusto: "si" }, para ? { para } : {})).then(r => ({ id: r.ref.id, nuevo: r.nuevo }));
// Lo que armaste tú (D-156): como guardar y, si ese outfit ya existía, con el
// nombre y la ocasión que le pusiste.
// mas: lo que se suma (por ejemplo, que siga siendo tu favorito al editarlo).
function guardarMio(ids, datos, para, mas) {
  const d = datos || {};
  const extra = Object.assign({ guardado: true, gusto: "si" }, para ? { para } : {},
    txt(d.nombre, 40) ? { nombre: txt(d.nombre, 40) } : {}, txt(d.ocasion, 20) ? { ocasion: txt(d.ocasion, 20) } : {}, mas || {});
  return refDe(ids, datos, extra).then(r => ({ id: r.ref.id, nuevo: r.nuevo }));
}
// Lo que no te gusta tampoco queda en tus favoritos.
const noMeGusta = (ids, datos) => refDe(ids, datos, { gusto: "no", guardado: false, favorito: false }).then(r => ({ id: r.ref.id, nuevo: r.nuevo }));
const quitarGuardado = id => col().doc(id).set({ guardado: false, para: FV().delete(), editado: Date.now() }, { merge: true });
const borrar = id => col().doc(id).delete();
const restaurar = (id, doc) => col().doc(id).set(doc);

// ---- Tus favoritos (D-163) ----
// El más nuevo primero (el que marcaste último).
const favoritos = () => todos.filter(o => o.favorito).sort((a, b) => b.favoritoFecha - a.favoritoFecha || b.creado - a.creado);
// ♥ un outfit: te gusta y queda en tus favoritos (mas: { nombre, ocasion,
// guardado… }). → { id, nuevo }
const favorito = (ids, datos, mas) => refDe(ids, datos, Object.assign({ favorito: true, favoritoFecha: Date.now(), gusto: "si" }, mas || {})).then(r => ({ id: r.ref.id, nuevo: r.nuevo }));
const quitarFavorito = id => col().doc(id).set({ favorito: false, editado: Date.now() }, { merge: true });
// El ♥ que se prende y se apaga. → { on (si quedó favorito), id, deshacer() }:
// Deshacer lo deja como estaba (si era nuevo, lo borra).
function alternarFavorito(ids, datos) {
  const ya = deCombo(ids), antes = ya ? crudos.get(ya.id) : null;
  const deshacer = id => () => (antes ? restaurar(id, antes) : borrar(id));
  if (ya && ya.favorito) return quitarFavorito(ya.id).then(() => ({ on: false, id: ya.id, deshacer: deshacer(ya.id) }));
  return favorito(ids, datos).then(r => ({ on: true, id: r.id, deshacer: deshacer(r.id) }));
}
// Lo que te gustó, para tu estilista y para las reglas: tus favoritos primero.
const gustan = n => favoritos().filter(o => o.gusto !== "no").concat(todos.filter(o => o.gusto === "si" && !o.favorito)).slice(0, n || 15);

window.RopaOutfitsDatos = {
  lista: () => todos, una: id => todos.find(o => o.id === id) || null, crudo: id => crudos.get(id) || null,
  cargada: () => cargada, al: fn => { oyentes.push(fn); }, normalizar, deCombo, ponerme, quitarme, anotarDia, quitarFotoDia, ponerFotoDia, guardar, guardarMio, noMeGusta, quitarGuardado, borrar, restaurar,
  favoritos, favorito, quitarFavorito, alternarFavorito, gustan
};
})();
