// ---------- Ropa: personas que me inspiran, los datos (D-182) ----------
// Escucha users/{uid}/ropa_personas: cada persona que te gusta cómo se viste,
// con su nombre, de dónde se supo (fuente: "nombre", "fotos" o "texto") y cómo
// se viste (resumen, claves, colores, prendas, estilo, formalidad, consejos).
// Sus fotos viven en este teléfono (IndexedDB "manolo-ropa", con clase
// "persona"); en la nube queda la miniatura. Solo se suman documentos y campos.
// window.RopaPersonasDatos: lista(), una(id), crudo(id), cargada(), al(fn),
// preparar(archivos), crear(datos), cambiar(id, datos), borrar(id),
// restaurar(id, doc), soltar(regs), Fotos.
(function () {
"use strict";
const P = window.RopaPersonasMotor, D = window.RopaDatos;
if (!P || !D) return;
const Fotos = D.Fotos;
const col = () => db.collection("users").doc(currentUser.uid).collection("ropa_personas");

let todas = [], cargada = false;
const crudos = new Map();
const oyentes = [];
let quitar = null;
const avisar = () => oyentes.slice().forEach(f => { try { f(); } catch (e) { console.error("Ropa (personas):", e); } });
function escuchar() {
  if (quitar) quitar();
  quitar = col().onSnapshot(snap => {
    crudos.clear();
    snap.docs.forEach(d => crudos.set(d.id, d.data()));
    todas = P.ordenar([...crudos.entries()].map(([id, d]) => P.normalizar(id, d)).filter(Boolean));
    cargada = true;
    avisar();
  }, err => console.warn("Ropa (personas):", err));
}
if (typeof onAuthReady === "function") onAuthReady(escuchar);

// Las fotos que eliges quedan listas (achicadas) pero sin guardar hasta que
// se sabe cómo se viste. → [registros]
const preparar = archivos => (Fotos ? Promise.all(archivos.map(a => Fotos.preparar(a, "borrador", { clase: "persona" }))) : Promise.reject(new Error("Este teléfono no puede guardar fotos.")));
const fotoDe = r => ({ id: r.id, mini: r.mini, ancho: r.ancho, alto: r.alto });
// Lo que se guarda. fotos: registros nuevos (con blob) o fotos que ya tenía.
function limpio(datos) {
  const e = P.estiloDe(datos);
  return {
    v: 1, nombre: String(datos.nombre || "").replace(/\s+/g, " ").trim().slice(0, 50), fuente: datos.fuente || "nombre", quien: e.quien, resumen: e.resumen, claves: e.claves, colores: e.colores,
    prendas: e.prendas, estilo: e.estilo, formalidad: e.formalidad, consejos: e.consejos, fotos: (datos.fotos || []).slice(0, P.MAX_FOTOS).map(fotoDe), corregido: datos.corregido === true, fecha: D.hoy()
  };
}
// Lista cuando este teléfono ya la tiene (la nube puede tardar en contestar).
// → Promise<id>; si no se pudo guardar, el error.
function yaEsta(promesa, id, desde) {
  return new Promise((res, rej) => {
    const esta = () => { const p = todas.find(x => x.id === id); return !!p && (p.editado || p.creado) >= desde; };
    let fin = false;
    const cerrar = f => { if (fin) return; fin = true; const i = oyentes.indexOf(mirar); if (i >= 0) oyentes.splice(i, 1); f(); };
    const mirar = () => { if (esta()) cerrar(() => res(id)); };
    oyentes.push(mirar);
    promesa.then(mirar, e => cerrar(() => rej(e)));
    setTimeout(() => cerrar(() => res(id)), 3000);
    mirar();
  });
}
const guardarFotos = (fotos, id) => Promise.all((fotos || []).filter(f => f.blob).map(f => Fotos.guardar(Object.assign({}, f, { [Fotos.CAMPO]: id })).catch(() => {})));
function crear(datos) {
  const ref = col().doc(), ahora = Date.now();
  return guardarFotos(datos.fotos, ref.id).then(() => yaEsta(ref.set(Object.assign(limpio(datos), { creado: ahora })), ref.id, ahora));
}
// Hacerla de nuevo o corregirla: las fotos que ya no van se borran del teléfono.
function cambiar(id, datos) {
  const antes = todas.find(p => p.id === id), ahora = Date.now(), o = limpio(datos), quedan = new Set(o.fotos.map(f => f.id));
  return guardarFotos(datos.fotos, id).then(() => yaEsta(col().doc(id).update(Object.assign(o, { editado: ahora })), id, ahora)).then(() => {
    if (antes) soltar(antes.fotos.filter(f => !quedan.has(f.id)));
    return id;
  });
}
const borrar = id => col().doc(id).delete();
const restaurar = (id, doc) => col().doc(id).set(doc);
const soltar = fotos => { if (Fotos) (fotos || []).forEach(f => Fotos.borrar(f.id).catch(() => {})); };

window.RopaPersonasDatos = {
  lista: () => todas, una: id => todas.find(p => p.id === id) || null, crudo: id => crudos.get(id) || null, cargada: () => cargada,
  al: fn => { oyentes.push(fn); }, preparar, crear, cambiar, borrar, restaurar, soltar, Fotos
};
})();
