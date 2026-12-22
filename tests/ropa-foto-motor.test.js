// Ropa: la foto de tienda y el catálogo, las cuentas (js/ropa-foto-motor.js, D-179).
const test = require("node:test");
const assert = require("node:assert/strict");
const M = require("../js/ropa-motor.js");
const F = require("../js/ropa-foto-motor.js");

// Un recorte de mentira: una prenda (rectángulo) de un color sobre transparente.
function recorte(W, H, caja, color, extra) {
  const d = new Uint8ClampedArray(W * H * 4);
  for (let y = caja.y; y < caja.y + caja.alto; y++) for (let x = caja.x; x < caja.x + caja.ancho; x++) {
    const i = (y * W + x) * 4;
    d[i] = color[0]; d[i + 1] = color[1]; d[i + 2] = color[2]; d[i + 3] = 255;
  }
  if (extra) extra(d, (x, y) => (y * W + x) * 4);
  return d;
}
const NEGRO = [20, 20, 24], BLANCA = [244, 244, 242], AZUL = [30, 45, 90];

test("mirar: la caja de la prenda, cuánto ocupa y su color; una mota suelta no la estira", () => {
  const m = F.mirar(recorte(200, 200, { x: 50, y: 30, ancho: 80, alto: 140 }, AZUL, (d, i) => { d[i(3, 3) + 3] = 255; }), 200, 200);
  assert.deepEqual(m.caja, { x: 50, y: 30, ancho: 80, alto: 140 });
  assert.equal(m.estado, "ok");
  assert.ok(Math.abs(m.ocupa - (80 * 140 + 1) / 40000) < 1e-6);
  assert.ok(m.L > 15 && m.L < 25, `azul oscuro (L ${m.L})`);
  assert.ok(m.croma > 20);
});

test("mirar: avisa si el recorte no sirve (vacío, todo tapado o cortado por los bordes)", () => {
  assert.equal(F.mirar(new Uint8ClampedArray(100 * 100 * 4), 100, 100).estado, "vacia");
  assert.equal(F.mirar(recorte(100, 100, { x: 0, y: 0, ancho: 100, alto: 100 }, NEGRO), 100, 100).estado, "tapada");
  assert.equal(F.mirar(recorte(100, 100, { x: 0, y: 0, ancho: 90, alto: 80 }, NEGRO), 100, 100).estado, "cortada");
  assert.equal(F.mirar(null, 10, 10).estado, "vacia");
  assert.equal(F.mirar(new Uint8ClampedArray(4), 10, 10).estado, "vacia");
});

test("el fondo: blanco; gris claro si la prenda es blanca (en una foto de casa, lo blanco sale más oscuro)", () => {
  const de = (color, modo) => F.fondoDe(F.mirar(recorte(100, 100, { x: 20, y: 20, ancho: 60, alto: 60 }, color), 100, 100), modo);
  assert.equal(de(BLANCA, "tienda"), F.CLARO);
  assert.equal(de(NEGRO, "tienda"), F.BLANCO);
  assert.equal(de(AZUL, "recorte"), F.BLANCO);
  assert.equal(de([172, 172, 178], "recorte"), F.CLARO, "una polera blanca en la sombra");
  assert.equal(de([172, 172, 178], "tienda"), F.BLANCO, "en la foto de tienda, eso es gris de verdad");
  assert.equal(de([240, 220, 130], "tienda"), F.BLANCO, "amarillo claro: tiene color, se nota sobre blanco");
});

test("colocar: centrada en el cuadrado, con el mismo aire y sin deformarla", () => {
  const alta = F.colocar({ x: 0, y: 0, ancho: 100, alto: 200 }, 900);
  assert.equal(Math.round(alta.alto), 756);           // 900 menos 8 % de cada lado
  assert.equal(Math.round(alta.ancho), 378);
  assert.equal(Math.round(alta.x), 261);
  assert.equal(Math.round(alta.y), 72);
  const ancha = F.colocar({ x: 0, y: 0, ancho: 300, alto: 100 }, 900);
  assert.equal(Math.round(ancha.x), 72);
  assert.ok(Math.abs(ancha.ancho / ancha.alto - 3) < 1e-9);
});

test("el borde: sin el reflejo de lo que había detrás (la colcha roja)", () => {
  const W = 40, H = 40;
  const d = recorte(W, H, { x: 10, y: 10, ancho: 20, alto: 20 }, BLANCA, (x, i) => {
    // Un hilo rojo a medias alrededor de la prenda.
    for (let k = 9; k <= 30; k++) [[k, 9], [k, 30], [9, k], [30, k]].forEach(([a, b]) => { const j = i(a, b); x[j] = 200; x[j + 1] = 20; x[j + 2] = 30; x[j + 3] = 120; });
  });
  F.limpiarBorde(d, W, H, 4);
  const j = (15 * W + 9) * 4;
  assert.ok(d[j + 1] > 220 && d[j + 2] > 220, `el borde ya no es rojo (${d[j]}, ${d[j + 1]}, ${d[j + 2]})`);
  assert.equal(d[j + 3], 120, "la transparencia del borde no cambia");
  const adentro = (20 * W + 20) * 4;
  assert.deepEqual([...d.slice(adentro, adentro + 4)], [...BLANCA, 255], "adentro queda igual");
  const afuera = (2 * W + 2) * 4;
  assert.equal(d[afuera + 3], 0);
});

test("las versiones: cuál se ve; las de siempre (sin versiones) son la original", () => {
  const v = { original: { id: "a", mini: "x", ancho: 9, alto: 12 }, tienda: { id: "b", ancho: 900, alto: 900, fecha: "2026-12-22", fondo: "rojo" }, otra: { id: "z" }, recorte: { ancho: 3 } };
  assert.deepEqual(Object.keys(F.versiones(v)), ["original", "tienda"]);
  assert.equal(F.version([{ id: "b" }], v), "tienda");
  assert.equal(F.version([{ id: "a" }], v), "original");
  assert.equal(F.version([{ id: "vieja" }], undefined), "original");
  assert.equal(F.version([], v), "");
  assert.deepEqual(F.versiones(null), {});
  assert.deepEqual(F.versiones(v).tienda, { id: "b", mini: "", ancho: 900, alto: 900, fecha: "2026-12-22", fondo: "" });
  assert.deepEqual(M.normalizar("x", { fotos: [{ id: "vieja", mini: "m", ancho: 3, alto: 4 }] }).fotos, [{ id: "vieja", mini: "m", ancho: 3, alto: 4, cual: "", fondo: "" }]);
});

test("cuáles faltan: con foto, tuyas y todavía con la original", () => {
  const p = (id, extra) => M.normalizar(id, Object.assign({ grupo: "arriba", tipo: "Polera", fotos: [{ id: "f" + id }] }, extra));
  const xs = [p("1"), p("2", { fotos: [] }), p("3", { estado: "fuera" }), p("4", { versiones: { original: { id: "f4" }, tienda: { id: "t4" } } }), p("5", { versiones: { original: { id: "f5" } } }), p("6", { estado: "lavar" })];
  assert.deepEqual(F.porHacer(xs).map(x => x.id), ["1", "5", "6"]);
});

test("el catálogo: por tipo, con su nombre en plural, y por color (claros primero, negro al final)", () => {
  const p = (id, grupo, tipo, color) => M.normalizar(id, { grupo, tipo, colores: color ? [{ id: color }] : [], creado: Number(id) });
  const xs = [p("1", "arriba", "Polera", "negro"), p("2", "arriba", "Polera", "blanco"), p("3", "arriba", "Polera", "azul"), p("4", "abajo", "Jean", "azul-jean"),
    p("5", "arriba", "Camisa", "celeste"), p("6", "arriba", "Poncho", "rojo"), p("7", "arriba", "Polera", null), p("8", "zapatos", "Zapatillas", "blanco")];
  const s = F.secciones(xs);
  assert.deepEqual(s.map(x => x.titulo), ["Poleras", "Camisas", "Ponchos", "Jeans", "Zapatillas"]);
  assert.deepEqual(s[0].prendas.map(x => x.id), ["2", "3", "1", "7"], "sin color, al final");
  assert.equal(M.COLORES.every(c => F.POR_COLOR.includes(c.id)), true, "cada color tiene su lugar");
  assert.equal(new Set(F.POR_COLOR).size, M.COLORES.length);
});

test("plurales de las prendas", () => {
  const casos = { Polera: "Poleras", "Polera con cuello": "Poleras con cuello", "Pantalón de tela": "Pantalones de tela", Jean: "Jeans", Short: "Shorts", Top: "Tops",
    Leggings: "Leggings", Cinturón: "Cinturones", Reloj: "Relojes", Overol: "Overoles", Lentes: "Lentes", "Chompa con capucha": "Chompas con capucha", Botines: "Botines", Capuz: "Capuces" };
  Object.keys(casos).forEach(t => assert.equal(F.plural(t), casos[t]));
  M.GRUPOS.forEach(g => g.tipos.forEach(t => assert.ok(/s\b/.test(F.plural(t[0]).split(" ")[0] + " "), t[0])));
});

// ---- Lo del modelo de imágenes: cuántas dibujó y el color de verdad ----
test("piezas: una prenda es una (aunque tenga un botón suelto); dos pantalones son dos", () => {
  const una = recorte(256, 256, { x: 60, y: 30, ancho: 130, alto: 190 }, AZUL, (d, i) => { for (let k = 0; k < 6; k++) d[i(10 + k, 10) + 3] = 255; });
  assert.equal(F.piezas(una, 256, 256), 1);
  const dos = recorte(256, 256, { x: 20, y: 30, ancho: 90, alto: 190 }, AZUL, (d, i) => {
    for (let y = 30; y < 220; y++) for (let x = 140; x < 230; x++) { const j = i(x, y); d[j] = 30; d[j + 1] = 45; d[j + 2] = 90; d[j + 3] = 255; }
  });
  assert.equal(F.piezas(dos, 256, 256), 2);
  assert.equal(F.piezas(new Uint8ClampedArray(256 * 256 * 4), 256, 256), 0);
  assert.equal(F.piezas(null, 256, 256), 0);
  assert.equal(F.piezas(una, 20, 20), 0, "muy chica: no se cuenta");
});

const de = color => F.mirar(recorte(100, 100, { x: 20, y: 20, ancho: 60, alto: 60 }, color), 100, 100);
test("el color: el de la foto de tienda se corre al de tu prenda; lo blanco no se toca y a lo gris no se le agrega tono", () => {
  const real = de([49, 60, 77]), tienda = de([44, 74, 120]);   // un azul marino gastado que salió azul fuerte
  const aj = F.ajuste(real, tienda, "azul-marino");
  assert.ok(aj && aj.db > 10, `menos azul (${aj && aj.db})`);
  const antes = [44, 74, 120], d = new Uint8ClampedArray([...antes, 255]);
  F.ajustarColor(d, aj);
  const lejos = c => { const a = M.rgbALab(...c), b = M.rgbALab(49, 60, 77); return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); };
  assert.ok(lejos([d[0], d[1], d[2]]) < lejos(antes) * 0.35, `mucho más cerca del de verdad (${lejos([d[0], d[1], d[2]]).toFixed(1)} contra ${lejos(antes).toFixed(1)})`);
  assert.equal(F.ajuste(de([200, 190, 170]), de([246, 246, 246]), "blanco"), null, "una polera blanca con luz amarilla queda blanca");
  const gris = F.ajuste(de([70, 62, 50]), de([60, 60, 60]), "gris-oscuro");
  assert.ok(!gris || (gris.da === 0 && gris.db === 0), "un jean gris con luz cálida no se pone café");
  assert.equal(F.ajuste(real, real, "azul-marino"), null, "si ya es igual, nada");
  assert.equal(F.ajuste(null, tienda, "azul"), null);
  assert.equal(F.ajuste(de([190, 188, 186]), de([250, 250, 250]), ""), null, "sin saber el color: clara y sin tono, no se toca");
  const mucho = F.ajuste(de([255, 0, 0]), de([0, 0, 255]), "rojo");
  assert.ok(Math.abs(mucho.da) <= 26 && Math.abs(mucho.db) <= 26 && Math.abs(mucho.dL) <= 12, "nunca un salto enorme");
});
test("el color: solo la tela; las letras y las flores de otro color quedan como están, y lo transparente también", () => {
  const aj = F.ajuste(de([49, 60, 77]), de([44, 74, 120]), "azul-marino");
  const d = new Uint8ClampedArray([255, 255, 255, 255, 230, 60, 120, 255, 44, 74, 120, 0]);
  F.ajustarColor(d, aj);
  assert.ok(Math.abs(d[0] - 255) < 12 && Math.abs(d[2] - 255) < 14, `las letras blancas siguen blancas (${d[0]}, ${d[1]}, ${d[2]})`);
  assert.ok(Math.abs(d[4] - 230) < 6 && Math.abs(d[5] - 60) < 6 && Math.abs(d[6] - 120) < 6, "la flor rosada, igual");
  assert.deepEqual([...d.slice(8, 12)], [44, 74, 120, 0]);
  assert.equal(F.ajustarColor(d, null), d, "sin ajuste, nada");
  // Lab ida y vuelta.
  [[0, 0, 0], [255, 255, 255], [44, 74, 120], [230, 60, 120], [12, 200, 90]].forEach(c => {
    const v = F.labARgb(...M.rgbALab(...c));
    assert.ok(v.every((x, k) => Math.abs(x - c[k]) <= 2), `${c} → ${v}`);
  });
});

test("las fotos para el modelo: la prenda entera y dos partes de cerca (de lado, si es más ancha)", () => {
  assert.deepEqual(F.recortes({ x: 10, y: 20, ancho: 100, alto: 200 }), [{ x: 10, y: 20, ancho: 100, alto: 200 }, { x: 10, y: 20, ancho: 100, alto: 100 }, { x: 10, y: 120, ancho: 100, alto: 100 }]);
  assert.deepEqual(F.recortes({ x: 0, y: 0, ancho: 300, alto: 100 }).slice(1), [{ x: 0, y: 0, ancho: 150, alto: 100 }, { x: 150, y: 0, ancho: 150, alto: 100 }], "un par de zapatos, de a uno");
  const p = M.normalizar("p1", { grupo: "abajo", tipo: "Jean", colores: [{ id: "azul-jean" }], corte: "recto", estampado: "liso", marca: "Mía", notas: "secreta", precio: 200 });
  assert.deepEqual(F.datosPara(p), { grupo: "abajo", tipo: "Jean", colores: ["azul-jean"], estampado: "liso", corte: "recto", manga: "" }, "ni el id, ni las notas, ni el precio");
  assert.deepEqual(F.datosPara({ grupo: "arriba", colores: ["rojo"] }).colores, ["rojo"]);
});

// ---- Cambiar la foto que se ve, sin perder nunca la tuya ----
const PRENDA = extra => M.normalizar("p1", Object.assign({ grupo: "arriba", tipo: "Polera", fotos: [{ id: "mia", mini: "MINI-MIA", ancho: 900, alto: 1200 }] }, extra));
const REC = { id: "rec", mini: "MINI-REC", ancho: 900, alto: 900, fecha: "2026-12-22", fondo: "claro" }, TIE = { id: "tie", mini: "MINI-TIE", ancho: 900, alto: 900, fecha: "2026-12-22", fondo: "" };
test("poner: la de tienda queda a la vista y la que sacaste, guardada con su miniatura", () => {
  const c = F.poner(PRENDA(), { recorte: REC, tienda: TIE });
  assert.deepEqual(c.fotos, [{ id: "tie", mini: "MINI-TIE", ancho: 900, alto: 900 }]);
  assert.deepEqual(c.versiones.original, { id: "mia", mini: "MINI-MIA", ancho: 900, alto: 1200 });
  assert.equal("mini" in c.versiones.tienda, false, "la nube no guarda tres miniaturas");
  assert.equal(c.versiones.recorte.fondo, "claro");
  const p = PRENDA(c);
  assert.deepEqual([p.fotos[0].cual, p.fotos[0].fondo, F.version(p.fotos, p.versiones)], ["tienda", "", "tienda"]);
  assert.deepEqual(M.idsFotos(p).sort(), ["mia", "rec", "tie"]);
  // Volver a la mía, y de ahí a la sin fondo (su miniatura la trae el teléfono).
  const mia = PRENDA(F.poner(p, {}, "original"));
  assert.deepEqual([mia.fotos[0].id, mia.fotos[0].mini, mia.fotos[0].alto, mia.fotos[0].cual], ["mia", "MINI-MIA", 1200, ""]);
  const rec = PRENDA(F.poner(mia, {}, "recorte", { recorte: "MINI-REC" }));
  assert.deepEqual([rec.fotos[0].id, rec.fotos[0].mini, rec.fotos[0].cual, rec.fotos[0].fondo], ["rec", "MINI-REC", "recorte", "claro"]);
  assert.equal(rec.versiones.original.mini, "MINI-MIA", "la mía nunca se pierde");
  // Hacerla de nuevo: reemplaza la de tienda.
  const otra = F.poner(rec, { recorte: Object.assign({}, REC, { id: "rec2" }), tienda: Object.assign({}, TIE, { id: "tie2", mini: "M2" }) });
  assert.deepEqual([otra.fotos[0].id, otra.fotos[0].mini, otra.versiones.recorte.id, otra.versiones.original.id], ["tie2", "M2", "rec2", "mia"]);
});
test("poner: solo sin fondo; pendiente si faltó el cupo; una versión que no existe; sin foto", () => {
  const c = F.poner(PRENDA(), { recorte: Object.assign({ falta: true }, REC), tienda: null });
  assert.equal(c.fotos[0].id, "rec");
  assert.equal(c.versiones.recorte.falta, true);
  const p = PRENDA(c);
  assert.deepEqual(F.porHacer([p], "tienda").map(x => x.id), ["p1"], "queda para hacerla otro día");
  assert.deepEqual(F.porHacer([p], "recorte"), [], "si solo quieres sin fondo, ya está");
  assert.equal(F.poner(p, { tienda: TIE }).versiones.recorte.falta, undefined, "al tener la de tienda, ya no falta");
  assert.equal(F.poner(PRENDA(F.poner(PRENDA(), { recorte: REC, tienda: null })), {}, "tienda").fotos[0].id, "rec", "no hay de tienda: la mejor que haya");
  // La que el filtro no quiso: no insiste sola… si se probó con el planchado de ahora (D-183).
  const no = PRENDA(F.poner(PRENDA(), { recorte: Object.assign({ plancha: F.PLANCHA }, REC), tienda: null }));
  assert.equal(no.versiones.recorte.plancha, F.PLANCHA);
  assert.deepEqual(F.porHacer([no], "tienda"), []);
  assert.equal(PRENDA(F.poner(no, {}, "original")).versiones.recorte.plancha, F.PLANCHA, "y al cambiar cuál se ve, sigue sin insistir");
  const deAntes = PRENDA(F.poner(PRENDA(), { recorte: REC, tienda: null }));
  assert.deepEqual(F.porHacer([deAntes], "tienda").map(x => x.id), ["p1"], "con el de antes, vale probar otra vez");
  assert.deepEqual(F.porHacer([deAntes], "recorte"), []);
  assert.equal(F.poner(no, { tienda: TIE }).versiones.recorte.plancha, undefined);
  assert.equal(F.poner(PRENDA({ fotos: [] }), { tienda: TIE }), null);
  const varias = F.poner(PRENDA({ fotos: [{ id: "mia", mini: "M", ancho: 1, alto: 1 }, { id: "otra", mini: "O", ancho: 2, alto: 3 }] }), { tienda: TIE });
  assert.deepEqual(varias.fotos.map(f => f.id), ["tie", "otra"], "si hubiera más fotos, siguen");
});

test("la etiqueta de la marca (D-183): se tapan las letras de la cintura, y lo demás no cambia", () => {
  // Un pantalón de 300 × 500 con: letras claras y finas arriba al medio (la
  // etiqueta), un cierre fino más abajo y una costura al costado.
  const W = 400, H = 600, caja = { x: 50, y: 50, ancho: 300, alto: 500 };
  const pinta = (d, i, x0, y0, w, h, c) => { for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) { d[i(x, y)] = c; d[i(x, y) + 1] = c; d[i(x, y) + 2] = c; } };
  const d = recorte(W, H, caja, [30, 30, 32], (e, i) => {
    for (let k = 0; k < 6; k++) pinta(e, i, 180 + k * 7, 58, 2, 8, 230);   // "GEORGE"
    pinta(e, i, 199, 120, 2, 60, 200);                                    // el cierre
    pinta(e, i, 60, 56, 2, 60, 200);                                      // una costura al costado
  });
  const antes = new Uint8ClampedArray(d), en = (x, y) => (y * W + x) * 4;
  assert.equal(F.taparEtiqueta(d, W, H, caja, "abajo"), true);
  for (let k = 0; k < 6; k++) assert.ok(d[en(180 + k * 7, 61)] < 45, "las letras toman el color de la tela");
  assert.equal(d[en(199, 150)], 200, "el cierre, igual");
  assert.equal(d[en(60, 60)], 200, "la costura del costado, igual");
  let cambios = 0;
  for (let i = 0; i < d.length; i++) if (d[i] !== antes[i]) cambios++;
  assert.ok(cambios > 0 && cambios < 3000, `cambia muy poco (${cambios} de ${d.length})`);
  for (let i = 3; i < d.length; i += 4) assert.equal(d[i], antes[i], "la transparencia no se toca");
  // Sin etiqueta, o en zapatos y accesorios, nada que tapar.
  assert.equal(F.taparEtiqueta(recorte(W, H, caja, [30, 30, 32]), W, H, caja, "abajo"), false);
  assert.equal(F.taparEtiqueta(new Uint8ClampedArray(antes), W, H, caja, "zapatos"), false);
  assert.equal(F.taparEtiqueta(null, W, H, caja, "abajo"), false);
  assert.equal(F.taparEtiqueta(new Uint8ClampedArray(antes), W, H, { x: 50, y: 50, ancho: 10, alto: 10 }, "abajo"), false);
  // En una polera, la del cuello.
  const p = recorte(W, H, caja, [240, 240, 238], (e, i) => { for (let k = 0; k < 4; k++) pinta(e, i, 188 + k * 7, 66, 2, 9, 30); });
  assert.equal(F.taparEtiqueta(p, W, H, caja, "arriba"), true);
  assert.ok(p[en(188, 70)] > 220);
});

test("lo negro, gris o blanco, sin el tono del foco del cuarto (D-183)", () => {
  const m = (L, a, b) => ({ caja: { x: 0, y: 0, ancho: 1, alto: 1 }, L, a, b, croma: Math.hypot(a, b) });
  const aj = F.sinTinte(m(14, 1.6, 6), "negro");
  assert.ok(aj && aj.db < -4 && aj.dL === 0, "un negro que salió café");
  assert.equal(F.sinTinte(m(14, 0.5, 1), "negro"), null, "si ya es negro, nada");
  assert.equal(F.sinTinte(m(50, 1, 8), "azul-jean"), null, "lo de color no se toca");
  assert.equal(F.sinTinte(m(50, 1, 8), ""), null);
  assert.equal(F.sinTinte(m(30, 10, 24), "negro"), null, "si es muy café, no es el foco");
  // Aplicado: el café oscuro queda negro.
  const lab = F.mirar(recorte(100, 100, { x: 10, y: 10, ancho: 80, alto: 80 }, [44, 36, 28]), 100, 100);
  const d = recorte(100, 100, { x: 10, y: 10, ancho: 80, alto: 80 }, [44, 36, 28]);
  F.ajustarColor(d, F.sinTinte(lab, "negro"));
  const y = F.mirar(d, 100, 100);
  assert.ok(lab.croma > 6 && y.croma < 2 && Math.abs(y.L - lab.L) < 1.5, `de croma ${lab.croma.toFixed(1)} a ${y.croma.toFixed(1)}, con la misma luz`);
});
