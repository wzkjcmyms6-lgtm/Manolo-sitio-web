// Los Kegel no llevan peso (js/ej-sin-peso.js, D-189).
const test = require("node:test");
const assert = require("node:assert/strict");
const K = require("../js/ej-sin-peso.js");
const DATA = require("../data/ejercicios.json");

test("reconoce un Kegel como sea que esté escrito", () => {
  ["Kegel", "kegel", "KEGELS", "Kégel", "Kegel rápido", "Ejercicios de Kegel", "Puente con kegel", "Kegel (10 seg)", "Kegel10",
    "Keguel", "Keggel", "Kejel", "Queguel", "Kegle", "Contracción de suelo pélvico", "Piso pélvico"].forEach(n => assert.ok(K.es(n), n));
});

test("ningún ejercicio de la base se confunde con un Kegel", () => {
  assert.deepEqual(DATA.ejercicios.filter(e => [e.nombre].concat(e.alias || []).some(K.es)).map(e => e.nombre), []);
  ["Kettlebell swing", "Remo con barra", "Press de banca", "Elevación pélvica", "", null, undefined].forEach(n => assert.ok(!K.es(n), String(n)));
});

test("el tipo: con peso o peso corporal pasan a solo repeticiones; segundos y minutos quedan", () => {
  assert.equal(K.tipo("Kegel"), "reps");
  assert.equal(K.tipo("Kegel", "carga"), "reps");
  assert.equal(K.tipo("Kegel", "peso_corporal"), "reps");
  assert.equal(K.tipo("Kegel", "isometrico"), "isometrico");
  assert.equal(K.tipo("Kegel", "cardio"), "cardio");
  assert.equal(K.tipo("Kegel", "reps"), "reps");
  assert.equal(K.tipo("Sentadilla", "carga"), "carga");
  assert.equal(K.tipo("Dominadas", "peso_corporal"), "peso_corporal");
  assert.equal(K.tipo("Algo escrito a mano"), "carga");
});

test("la ficha: por su nombre o por el nombre con que se anotó; las demás, el mismo objeto", () => {
  const propia = { id: "propio-kegel", nombre: "Kegel", tipo: "carga", primarios: ["abdominales"] };
  assert.deepEqual(K.ficha(propia), { id: "propio-kegel", nombre: "Kegel", tipo: "reps", primarios: ["abdominales"] });
  assert.equal(propia.tipo, "carga", "no cambia la original");
  // «Kegel» asignado a mano a un ejercicio de la base.
  assert.equal(K.ficha({ id: "x", nombre: "Puente de glúteo", tipo: "peso_corporal" }, "Kegel").tipo, "reps");
  const otra = { id: "y", nombre: "Sentadilla", tipo: "carga" };
  assert.equal(K.ficha(otra, "Sentadilla"), otra);
  assert.equal(K.ficha(null, "Kegel"), null);
});

test("un entreno guardado con kg se muestra sin peso y el original queda igual", () => {
  const w = {
    id: "1", name: "Casa", exercises: [
      { name: "Sentadilla", sets: [{ kg: 60, reps: 8 }] },
      { name: "Kegel", exerciseId: "propio-kegel", rpe: 6, sets: [{ kg: 10, reps: 15 }, { kg: 0, reps: 12 }, { asistencia: 5, reps: 10, calentamiento: true }] }
    ]
  };
  const copia = JSON.stringify(w);
  const v = K.entreno(w);
  assert.deepEqual(v.exercises[1], { name: "Kegel", exerciseId: "propio-kegel", rpe: 6, sets: [{ kg: 0, reps: 15 }, { kg: 0, reps: 12 }, { kg: 0, reps: 10, calentamiento: true }] });
  assert.equal(v.exercises[0], w.exercises[0]);
  assert.equal(JSON.stringify(w), copia);
});

test("sin nada que quitar devuelve el mismo objeto", () => {
  const w = { id: "2", exercises: [{ name: "Kegel", sets: [{ kg: 0, reps: 15 }, { seg: 10 }] }, { name: "Curl", sets: [{ kg: 12.5, reps: 10 }] }] };
  assert.equal(K.entreno(w), w);
  const raro = { id: "3" };
  assert.equal(K.entreno(raro), raro);
  assert.equal(K.entreno(null), null);
});

test("las publicaciones del Feed (nombre en vez de name) también", () => {
  assert.deepEqual(K.ejercicio({ nombre: "Kegel", sets: [{ kg: 10, reps: 15 }] }).sets, [{ kg: 0, reps: 15 }]);
});
