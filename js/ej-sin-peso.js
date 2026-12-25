// ---------- Ejercicios sin peso: los Kegel (sin pantalla) ----------
// Un Kegel se anota solo con repeticiones: sin columna de KG, sin peso en las
// rutinas, sin volumen ni récords en kg (D-189). Se reconoce por el nombre,
// dé igual cómo se creó el ejercicio o si se escribió a mano. Si se creó como
// isométrico (segundos) o cardio (minutos), que tampoco llevan peso, queda así.
//
// El tipo que le toca es "reps" (solo repeticiones), que también se puede
// elegir al crear cualquier ejercicio propio («Solo reps»).
//
// Lo ya guardado con kg no se toca en Firestore: entreno() y ficha() devuelven
// una copia sin peso para mostrar y calcular. Pruebas: tests/ej-sin-peso.test.js.
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.EjSinPeso = factory();
})(typeof self !== "undefined" ? self : this, function () {
"use strict";

// "Kegel", "kegels", "Kégel", "Keguel"… y su otro nombre: suelo (o piso) pélvico.
const KEGEL = /\b(?:k|qu)e+(?:gu?|gg|j)(?:el|le)|\b(?:suelo|piso) pelvico/;
const recordados = new Map(); // se pregunta por el mismo nombre muchas veces

function es(nombre) {
  const n = String(nombre == null ? "" : nombre);
  if (!recordados.has(n)) recordados.set(n, KEGEL.test(n.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "")));
  return recordados.get(n);
}

// El tipo con el que se anota un ejercicio, según su nombre y el de su ficha.
function tipo(nombre, deLaFicha) {
  const t = deLaFicha || "carga";
  return es(nombre) && (t === "carga" || t === "peso_corporal") ? "reps" : t;
}
function ficha(f, nombre) {
  if (!f) return f;
  const t = es(f.nombre) ? tipo(f.nombre, f.tipo) : tipo(nombre, f.tipo);
  return t === (f.tipo || "carga") ? f : Object.assign({}, f, { tipo: t });
}

const conPeso = s => !!s && (Number(s.kg) > 0 || Number(s.asistencia) > 0 || Number(s.lastre) > 0);
function serieSinPeso(s) {
  if (!conPeso(s)) return s;
  const out = Object.assign({}, s, { kg: 0 });
  delete out.asistencia;
  delete out.lastre;
  return out;
}
// Un ejercicio de un entreno guardado (name) o de una publicación del Feed
// (nombre). Si no hay nada que quitar, devuelve el mismo objeto.
function ejercicio(ex) {
  if (!ex || !Array.isArray(ex.sets) || !es(ex.name || ex.nombre) || !ex.sets.some(conPeso)) return ex;
  return Object.assign({}, ex, { sets: ex.sets.map(serieSinPeso) });
}
function entreno(w) {
  if (!w || !Array.isArray(w.exercises)) return w;
  const exercises = w.exercises.map(ejercicio);
  return exercises.some((ex, i) => ex !== w.exercises[i]) ? Object.assign({}, w, { exercises }) : w;
}

return { es, tipo, ficha, ejercicio, entreno };
});
