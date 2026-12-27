// Fotos de progreso: la lógica (js/ej-fotos-motor.js, D-190).
const test = require("node:test");
const assert = require("node:assert/strict");
const F = require("../js/ej-fotos-motor.js");

const x = (pose, creado, mas) => Object.assign({ pose, creado, mini: "data:image/jpeg;base64,AA", ancho: 1080, alto: 1440 }, mas);
const DOCS = {
  "2026-07-03": { v: 1, nota: " Punto de partida ", fotos: { a1: x("frente", 1), a2: x("espalda", 2), a3: x("lado", 3) } },
  "2026-08-01": { v: 1, fotos: { b1: x("frente", 4) } },
  "2026-12-27": { v: 1, fotos: { c1: x("frente", 5), c2: x("frente", 6), c3: x("lado", 7) } }
};

test("los días: del más nuevo al más viejo, con sus fotos en el orden de las poses", () => {
  const l = F.leer(DOCS);
  assert.deepEqual(l.map(d => d.fecha), ["2026-12-27", "2026-08-01", "2026-07-03"]);
  assert.deepEqual(l[2].fotos.map(f => f.pose), ["frente", "lado", "espalda"]);
  assert.equal(l[2].nota, "Punto de partida");
  assert.equal(F.cuantas(l), 7);
  assert.equal(F.una(l, "b1").fecha, "2026-08-01");
  assert.equal(F.una(l, "zz"), null);
});

test("lo que venga roto no rompe nada", () => {
  const l = F.leer({ hola: { fotos: { a: x("frente", 1) } }, "2026-02-31": { fotos: { a: x("frente", 1) } }, "2026-01-05": { fotos: { a: null, b: { pose: "frente" }, c: x("rara", 1), d: "x" } }, "2026-01-06": {}, "2026-01-07": null });
  assert.equal(l.length, 1);
  assert.deepEqual(l[0].fotos.map(f => [f.id, f.pose]), [["c", "otra"]]);
  assert.deepEqual(F.leer(null), []);
});

test("antes y ahora: la primera y la última de cada pose, en días distintos", () => {
  const l = F.leer(DOCS);
  const r = F.antesYAhora(l, "frente");
  assert.equal(r.antes.id, "a1");
  assert.equal(r.ahora.id, "c2", "si hay dos el mismo día, la última");
  assert.equal(F.antesYAhora(l, "espalda"), null, "una sola: no hay con qué comparar");
  assert.equal(F.antesYAhora(l, "otra"), null);
  assert.deepEqual(F.comparables(l), ["frente", "lado"]);
  assert.deepEqual(F.dePose(l, "frente").map(f => f.id), ["a1", "b1", "c1", "c2"]);
});

test("la anterior de esa pose, para calcar la postura", () => {
  const l = F.leer(DOCS);
  assert.equal(F.anterior(l, "frente", "2026-12-28").id, "c2");
  assert.equal(F.anterior(l, "frente", "2026-08-01", "b1").id, "a1", "sin contar la misma");
  assert.equal(F.anterior(l, "frente", "2026-01-01").id, "a1", "antes de todas: la primera");
  assert.equal(F.anterior(l, "otra", "2026-12-28"), null);
});

test("cuánto pasó, como se dice", () => {
  const t = [["2026-12-20", "2026-12-27", "7 días"], ["2026-12-26", "2026-12-27", "1 día"], ["2026-12-01", "2026-12-27", "4 semanas"], ["2026-11-01", "2026-12-27", "8 semanas"],
    ["2026-07-03", "2026-12-27", "6 meses"], ["2026-09-27", "2026-12-27", "3 meses"], ["2025-12-27", "2026-12-27", "1 año"], ["2025-10-20", "2026-12-27", "1 año y 2 meses"], ["2024-12-20", "2026-12-27", "2 años"], ["2025-11-20", "2026-12-27", "1 año y 1 mes"]];
  t.forEach(([a, b, r]) => { assert.equal(F.pasaron(a, b), r, `${a} → ${b}`); assert.equal(F.pasaron(b, a), r); });
  assert.equal(F.haceCuanto("2026-12-27", "2026-12-27"), "hoy");
  assert.equal(F.haceCuanto("2026-12-26", "2026-12-27"), "ayer");
  assert.equal(F.haceCuanto("2026-12-01", "2026-12-27"), "hace 4 semanas");
  assert.equal(F.fechaTexto("2026-12-05"), "5 dic 2026");
  // Nunca dice 0 ni retrocede al pasar los días.
  let antes = 0;
  for (let n = 1; n <= 800; n++) {
    const s = F.pasaron("2025-01-31", F.sumar("2025-01-31", n));
    assert.doesNotMatch(s, /\b0\b/, s);
    const v = /(\d+) año/.exec(s), m = /(\d+) mes/.exec(s), w = /(\d+) semana/.exec(s), d = /(\d+) día/.exec(s);
    const dias = (v ? Number(v[1]) * 365 : 0) + (m ? Number(m[1]) * 30.4 : 0) + (w ? Number(w[1]) * 7 : 0) + (d ? Number(d[1]) : 0);
    assert.ok(Math.abs(dias - n) <= 20, `${n} días: ${s}`);
    assert.ok(dias >= antes - 5, `${n}: ${s}`);
    antes = Math.max(antes, dias);
  }
});

test("tu peso: el de ese día o el más cercano, hasta una semana", () => {
  const p = { "2026-07-01": 84.2, "2026-07-05": 84, "2026-12-27": 79.5, "mal": 3, "2026-08-10": 0 };
  assert.deepEqual(F.pesoDe(p, "2026-12-27"), { kg: 79.5, fecha: "2026-12-27", exacto: true });
  assert.deepEqual(F.pesoDe(p, "2026-07-03"), { kg: 84.2, fecha: "2026-07-01", exacto: false }, "empate: el de antes");
  assert.equal(F.pesoDe(p, "2026-08-10"), null);
  assert.equal(F.pesoDe(null, "2026-08-10"), null);
});

test("qué pasó entre dos fotos: tiempo, peso, entrenos, km y fuerza", () => {
  const ficha = { s: { id: "s", nombre: "Sentadilla (Barra)", tipo: "carga" }, k: { id: "k", nombre: "Kegel", tipo: "reps" }, d: { id: "d", nombre: "Curl de bíceps (Mancuerna)", tipo: "carga" } };
  const w = (date, id, kg, reps, mas) => ({ date, exercises: [{ name: id, sets: [Object.assign({ kg, reps }, mas)] }] });
  const o = {
    pesajes: { "2026-07-03": 84.2, "2026-12-26": 79.5 }, fichaDe: ex => ficha[ex.name],
    entrenos: [w("2026-06-20", "s", 80, 5), w("2026-07-10", "s", 82.5, 5), w("2026-07-04", "d", 10, 10), w("2026-10-01", "s", 100, 5), w("2026-12-20", "s", 97.5, 5), w("2026-12-21", "d", 10, 10), w("2026-12-22", "k", 50, 10), w("2026-12-23", "s", 200, 5, { calentamiento: true }), w("2027-01-05", "s", 150, 5)],
    carreras: [{ date: "2026-08-01", distance: 5.2 }, { date: "2026-09-01", distanciaM: 10000, distance: 9 }, { date: "2026-07-03", distance: 50 }, { date: "2027-01-01", distance: 7 }]
  };
  const e = F.entre("2026-07-03", "2026-12-27", o);
  assert.equal(e.tiempo, "6 meses");
  assert.deepEqual(e.peso, { antes: 84.2, ahora: 79.5, dif: -4.7 });
  assert.equal(e.entrenos, 7, "ni los de antes de la primera foto ni los de después de la segunda");
  assert.equal(e.km, 15);
  assert.deepEqual(e.fuerza, [{ nombre: "Sentadilla (Barra)", dif: 17.5 }], "1RM estimado: de 96,3 a 113,8 kg; el curl quedó igual y el Kegel no lleva peso");
  assert.deepEqual(F.datosEntre(e), ["6 meses", "−4,7 kg", "7 entrenos", "15 km corriendo", "Sentadilla +17,5 kg"]);
  assert.deepEqual(F.entre("2026-12-27", "2026-07-03", o), e, "al revés da lo mismo");
  // Sin datos no inventa.
  assert.deepEqual(F.datosEntre(F.entre("2026-12-01", "2026-12-15", {})), ["2 semanas"]);
  assert.equal(F.entre("2026-12-24", "2026-12-27", { pesajes: { "2026-12-25": 80 } }).peso, null, "un solo pesaje cerca de las dos: no hay diferencia");
  assert.deepEqual(F.datosEntre(F.entre("2026-07-03", "2026-12-27", { pesajes: { "2026-07-03": 80, "2026-12-27": 80 } })), ["6 meses", "Mismo peso"]);
});

test("el encuadre: llena el marco, no deja huecos y la foto entera cabe", () => {
  // Una vertical más angosta que 3:4 (la cámara del iPhone, 9:16).
  const c = F.colocar(1080, 1920, null);
  assert.ok(Math.abs(c.w - 1) < 1e-9 && c.h > 1.3 && Math.abs(c.y + (c.h - 1) / 2) < 1e-9, "centrada y llena el ancho");
  assert.equal(F.estilo({ ancho: 1080, alto: 1440 }), "left:0%;top:0%;width:100%;height:100%");
  // Correrla de más no deja hueco.
  const a = F.ajusteOk({ x: 5, y: -5, z: 2 }, 1080, 1440);
  assert.deepEqual(a, { x: 0.5, y: -0.5, z: 2 });
  const b = F.colocar(1080, 1440, a);
  assert.ok(b.x <= 1e-6 && b.x + b.w >= 1 - 1e-6 && b.y <= 1e-6 && b.y + b.h >= 1 - 1e-6);
  // La más chica: entera adentro.
  for (const [w, h] of [[1080, 1920], [1920, 1080], [1000, 1000], [1440, 1080], [300, 1200]]) {
    const z = F.zoomMin(w, h), p = F.colocar(w, h, { z: 0.01 });
    assert.ok(z <= 1 + 1e-9 && p.w <= 1 + 1e-3 && p.h <= 1 + 1e-3 && Math.max(p.w, p.h) > 1 - 1e-3, `${w}×${h}`);
    assert.ok(Math.abs((p.w * F.MARCO) / p.h - w / h) < 1e-3, "no se deforma");
  }
  assert.deepEqual(F.ajusteOk({ z: 99 }, 1080, 1440).z, F.Z_MAX);
  assert.deepEqual(F.ajusteOk(undefined, 0, 0), F.NORMAL);
  assert.ok(F.esNormal(null) && F.esNormal({ x: 0, y: 0, z: 1 }) && !F.esNormal({ x: 0.1, y: 0, z: 1 }));
});

test("acercar hacia donde están los dedos: ese punto no se mueve", () => {
  const a = { x: 0.1, y: -0.05, z: 1.5 }, m = { zoom: 1.4, px: 0.2, py: 0.1 };
  const b = F.mover(a, 1080, 1440, m);
  // La parte de la foto bajo el punto (px, py), antes y después.
  const parte = q => [(m.px - q.x) / q.z, (m.py - q.y) / q.z];
  parte(a).forEach((v, i) => assert.ok(Math.abs(v - parte(b)[i]) < 1e-3));
  assert.deepEqual(F.mover({ x: 0, y: 0, z: 2 }, 1080, 1440, { dx: 0.2, dy: 0.1 }), { x: 0.2, y: 0.1, z: 2 });
});

test("la fecha que trae la foto (EXIF), en cualquier formato; la más vieja si hay varias", () => {
  const b = t => Uint8Array.from(Buffer.from(t, "latin1"));
  assert.equal(F.fechaDeFoto(b("\xff\xd8\xff\xe1..Exif\0\0II*\0....2026:12:01 10:00:00\0..2026:07:03 08:15:09\0..")), "2026-07-03");
  assert.equal(F.fechaDeFoto(b("....ftypheic....Exif....2026:07:03 08:15:09....")), "2026-07-03");
  ["", "sin fecha", "2026:13:45 10:00:00....", "0000:00:00 00:00:00....", "2026:07:03 0815", "1970:01:01 00:00:00...."].forEach(t => assert.equal(F.fechaDeFoto(b(t)), null, t));
  assert.equal(F.fechaDeFoto(null), null);
  const h = "2026-12-27";
  assert.deepEqual(F.fechaPara("2026-07-03", "2026-12-27", h), { fecha: "2026-07-03", de: "foto" });
  assert.deepEqual(F.fechaPara(null, "2026-08-01", h), { fecha: "2026-08-01", de: "archivo" });
  assert.deepEqual(F.fechaPara(null, "2026-12-26", h), { fecha: h, de: "hoy" }, "el teléfono pone la de ahora");
  assert.deepEqual(F.fechaPara("2027-05-01", null, h), { fecha: h, de: "hoy" }, "nunca en el futuro");
});

test("al subir varias: cada día, Frente, Lado y Espalda; después, Otra", () => {
  const r = F.repartir([{ id: 1, fecha: "2026-07-03" }, { id: 2, fecha: "2026-07-03" }, { id: 3, fecha: "2026-08-01" }, { id: 4, fecha: "2026-07-03" }, { id: 5, fecha: "2026-07-03" }], { "2026-08-01": ["frente"] });
  assert.deepEqual(r.map(n => n.pose), ["frente", "lado", "lado", "espalda", "otra"]);
  assert.deepEqual(F.repartir([{ id: 1, fecha: "2026-07-03", pose: "espalda" }, { id: 2, fecha: "2026-07-03" }], {}).map(n => n.pose), ["espalda", "frente"], "las que ya tienen pose se respetan");
  assert.deepEqual(F.ocupadas(F.leer(DOCS))["2026-08-01"], ["frente"]);
  assert.equal(F.siguiente([]), "frente");
  assert.equal(F.siguiente(["frente", "espalda"]), "lado");
  assert.equal(F.siguiente(["frente", "espalda", "lado"]), null);
});

test("cuándo toca la próxima", () => {
  const h = "2026-12-27";
  assert.deepEqual(F.proxima({ ultima: "2026-11-29" }, h), { cada: 28, dias: 28, toca: true, faltan: 0, fecha: "2026-12-27" });
  assert.deepEqual(F.proxima({ ultima: "2026-12-20", cada: 14 }, h), { cada: 14, dias: 7, toca: false, faltan: 7, fecha: "2027-01-03" });
  assert.equal(F.proxima({ ultima: "2026-01-01", cada: 0 }, h).toca, false, "sin recordar");
  assert.equal(F.proxima({}, h).toca, false, "sin fotos no molesta");
  assert.equal(F.proxima({ ultima: "2026-12-20", cada: 5 }, h).cada, 28);
});

test("la anterior también puede ser una que todavía no guardaste", () => {
  const lista = F.leer({ "2026-09-01": { fotos: { a: { pose: "frente", ancho: 3, alto: 4, creado: 1 } } } });
  const junta = F.juntar(lista, [{ id: "b", fecha: "2026-10-01", pose: "frente", ancho: 3, alto: 4, creado: 2 }, { id: "c", fecha: "2026-09-01", pose: "lado", ancho: 3, alto: 4, creado: 3 }]);
  assert.deepEqual(junta.map(d => `${d.fecha}: ${d.fotos.map(f => f.id).join()}`), ["2026-10-01: b", "2026-09-01: a,c"]);
  assert.equal(F.anterior(junta, "frente", "2026-11-01", "x").id, "b");
  assert.equal(lista.length, 1, "la lista de antes no cambia");
});

test("si un día hay dos de la misma pose, se numeran", () => {
  const lista = F.leer(DOCS);
  assert.equal(F.numero(lista, F.una(lista, "c1")), " 1");
  assert.equal(F.numero(lista, F.una(lista, "c2")), " 2");
  assert.equal(F.numero(lista, F.una(lista, "c3")), "", "la única de lado, sin número");
});

test("los estilos de las fotos no tocan otras secciones", () => {
  const css = require("node:fs").readFileSync(require("node:path").join(__dirname, "../css/ej-fotos.css"), "utf8")
    .replace(/\/\*[\s\S]*?\*\//g, "").replace(/@keyframes[^{]*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, "");
  const reglas = [].concat(...[...css.matchAll(/([^{}]+)\{/g)].map(m => m[1].split(/,(?![^(]*\))/))).map(r => r.trim()).filter(r => r && r[0] !== "@");
  assert.ok(reglas.length > 100);
  assert.deepEqual(reglas.filter(r => !/^\.pfo[-.\s]/.test(r)), [], "cada regla empieza con una clase .pfo- (una suelta como .is-chica cambiaría las demos o Tu año)");
});
