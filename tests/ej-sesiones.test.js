const test = require("node:test");
const assert = require("node:assert/strict");
const S = require("../js/ej-sesiones.js");

const w = {
  id: "a", date: "2026-09-30", name: "Push", durationMin: 29.4,
  exercises: [
    { name: "Press de banca", sets: [{ kg: 20, reps: 12, calentamiento: true }, { kg: 60, reps: 10 }, { kg: 62.5, reps: 6 }, { kg: 62.5, reps: 8 }] },
    { name: "Plancha", sets: [{ seg: 60 }] },
    { name: "Bici", minutos: 15, sets: [] }
  ]
};

test("resumen: sin calentamiento, mejor serie por peso y luego reps", () => {
  const r = S.resumen(w, 1234.5);
  assert.equal(r.duracionMin, 29);
  assert.equal(r.volumen, 1234.5);
  assert.equal(r.series, 4); // 3 de banca + 1 de plancha
  assert.equal(r.reps, 24);
  assert.deepEqual(r.ejercicios[0].mejor, { kg: 62.5, reps: 8, seg: 0 });
  assert.equal(r.ejercicios[2].minutos, 15);
});

test("fecha relativa", () => {
  assert.equal(S.fechaRelativa("2026-10-01", "2026-10-01"), "Hoy");
  assert.equal(S.fechaRelativa("2026-09-30", "2026-10-01"), "Ayer");
  assert.equal(S.fechaRelativa("2026-09-27", "2026-10-01"), "Hace 4 días");
  assert.equal(S.fechaRelativa("2026-09-12", "2026-10-01"), "12 sept");
  assert.equal(S.fechaRelativa("2025-12-31", "2026-10-01"), "31 dic 2025");
});

test("por semana: de lunes a domingo, semanas vacías incluidas", () => {
  const ses = [
    { id: "1", date: "2026-09-28", durationMin: 30, exercises: [{ name: "x", sets: [{ kg: 10, reps: 10 }] }] }, // lunes
    { id: "2", date: "2026-10-04", durationMin: 20, exercises: [] },                                         // domingo misma semana
    { id: "3", date: "2026-09-14", durationMin: 40, exercises: [] },
    { id: "4", date: "2026-10-05", durationMin: 99, exercises: [] }                                          // futuro: no cuenta
  ];
  const sem = S.porSemana(ses, "2026-10-04", 4, x => S.resumen(x, 100));
  assert.deepEqual(sem.map(s => s.desde), ["2026-09-07", "2026-09-14", "2026-09-21", "2026-09-28"]);
  assert.deepEqual(sem.map(s => s.duracion), [0, 40, 0, 50]);
  assert.equal(sem[3].sesiones, 2);
  assert.equal(sem[3].reps, 10);
  assert.equal(sem[3].volumen, 200);
  const todo = S.porSemana(ses, "2026-10-04", null, x => S.resumen(x, 0));
  assert.equal(todo[0].desde, "2026-09-14");
  assert.equal(S.porMes(todo).length, 1); // cada semana cuenta en el mes de su lunes
});

test("récords: mejor peso por ejercicio, mayor volumen, más reps y sesión más larga", () => {
  const posts = [
    { fecha: "2026-09-29", rutina: "Pierna", duracionMin: 70, volumen: 9000, ejercicios: [{ nombre: "Hip thrust", sets: [{ kg: 100, reps: 6 }, { kg: 120, reps: 3, calentamiento: true }] }] },
    { fecha: "2026-10-02", rutina: "Glúteos", duracionMin: 55, volumen: 6400, ejercicios: [
      { nombre: "Hip thrust", sets: [{ kg: 100, reps: 8 }, { kg: 90, reps: 10 }] },
      { nombre: "Dominadas", sets: [{ reps: 12 }] }
    ] }
  ];
  const r = S.records(posts);
  assert.equal(r.sesiones, 2);
  assert.equal(r.volumenTotal, 15400);
  assert.deepEqual(r.mayorVolumen, { valor: 9000, fecha: "2026-09-29", rutina: "Pierna" });
  assert.equal(r.masReps.valor, 30);
  assert.equal(r.masLarga.valor, 70);
  const ht = r.ejercicios.find(x => x.nombre === "Hip thrust");
  assert.deepEqual([ht.kg, ht.reps, ht.fecha, ht.veces], [100, 8, "2026-10-02", 2]); // el calentamiento no cuenta
  assert.equal(r.ejercicios[r.ejercicios.length - 1].nombre, "Dominadas");
});

test("escala del gráfico: tope redondo con 3 o 4 líneas", () => {
  assert.deepEqual(S.escalaY(34000, "volumen"), { paso: 10000, tope: 40000 });
  assert.deepEqual(S.escalaY(2625, "volumen"), { paso: 1000, tope: 3000 });
  assert.deepEqual(S.escalaY(606, "reps"), { paso: 200, tope: 800 });
  assert.deepEqual(S.escalaY(29, "duracion"), { paso: 10, tope: 30 });
  assert.deepEqual(S.escalaY(150, "duracion"), { paso: 60, tope: 180 });
  assert.deepEqual(S.escalaY(3, "reps"), { paso: 1, tope: 3 });
  // Sin datos: igual hay líneas para que el gráfico no quede vacío.
  assert.deepEqual(S.escalaY(0, "volumen"), { paso: 250, tope: 1000 });
  assert.deepEqual(S.escalaY(0, "duracion"), { paso: 15, tope: 60 });
});

test("los Kegel salen sin peso: en tu historial, en el Feed y en los récords (D-189)", () => {
  const w = { date: "2026-12-20", name: "Casa", durationMin: 20, exercises: [{ name: "Kegel", sets: [{ kg: 10, reps: 12 }, { kg: 5, reps: 20 }] }, { name: "Curl", sets: [{ kg: 12.5, reps: 10 }] }] };
  const r = S.resumen(w, 125);
  assert.deepEqual(r.ejercicios[0].mejor, { kg: 0, reps: 20, seg: 0 });
  assert.deepEqual(r.ejercicios[1].mejor, { kg: 12.5, reps: 10, seg: 0 });
  assert.equal(r.series, 3);
  // Una publicación vieja que se guardó con kg.
  const post = { fecha: "2026-12-20", rutina: "Casa", duracionMin: 20, volumen: 0, ejercicios: [{ nombre: "Kegel", sets: [{ kg: 10, reps: 12 }] }] };
  assert.deepEqual(S.comoEntreno(post).exercises[0].sets, [{ kg: 0, reps: 12 }]);
  assert.equal(S.records([post]).ejercicios[0].kg, 0);
  assert.equal(post.ejercicios[0].sets[0].kg, 10, "la publicación no cambia");
});
