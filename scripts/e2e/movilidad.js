// Pruebas de pantalla de Movilidad, dentro de Ejercicio › Entrenamiento
// (D-192): su pantalla y el modo guiado con reloj falso; los videos que guían
// cada movimiento (D-193; sin internet, en sin-internet.js); "¿Qué entreno
// hoy?" (calentar, estirar, el descanso); un día de Movilidad en el plan
// semanal; al terminar un entreno; Perfil; Running y Mi día; pantallas y contraste.
// Uso: node scripts/e2e/movilidad.js [carpeta-para-capturas] (PARTE=guiada)
// Partes: guiada, videos, respaldo, hoy, plan, terminar, perfil, running, pantallas (sin PARTE, todas).
const fs = require("node:fs");
const path = require("node:path");
const { chromium, servidor, abrir, ok, captura: capturar, terminar, auditarContraste } = require("./comun.js");
const SEM = require("./ejercicio-semilla.js");
const V = require("../../js/movilidad-videos.js");
const RUTINAS = require("../../js/movilidad-rutinas.js");

const CAPTURAS = process.argv[2] || null;
const captura = (p, n) => capturar(p, CAPTURAS, n);
const ZONA = "America/La_Paz";
const U = "users/test/", COL = U + "movilidad";
const NOMBRES = { "liberar-el-cuerpo": "Todo el cuerpo", "despues-de-correr": "Después de correr" };
const ses = (fecha, hh, id, nombre, seg) => ({ v: 1, rutinaId: id || "liberar-el-cuerpo", nombre: nombre || NOMBRES[id || "liberar-el-cuerpo"], fecha, completada: new Date(`${fecha}T${hh}:00-04:00`).getTime(), duracionSeg: seg || 180, saltados: 0 });
let base, browser, srv;

// Vibración y pantalla encendida simuladas: se cuentan los pedidos y los que siguen vivos.
function simular() {
  window.__vib = [];
  Object.defineProperty(navigator, "vibrate", { configurable: true, value: p => { window.__vib.push(p); return true; } });
  window.__wake = { pedidos: 0, soltados: 0, vivos: 0 };
  Object.defineProperty(navigator, "wakeLock", { configurable: true, value: { request: () => {
    window.__wake.pedidos++; window.__wake.vivos++;
    const l = { released: false, addEventListener() {}, release() { if (!l.released) { l.released = true; window.__wake.soltados++; window.__wake.vivos--; } return Promise.resolve(); } };
    return Promise.resolve(l);
  } } });
}
const tx = (p, sel) => p.$eval(sel, el => el.innerText.replace(/\s+/g, " ").trim()).catch(() => "");
const vis = (p, sel) => p.evaluate(s => { const el = document.querySelector(s); return !!el && !!el.getClientRects().length; }, sel);
const docs = p => p.evaluate(c => Array.from(window.__fakeStore.colMap(c).values()), COL);
const meta = (p, id) => p.evaluate(([c, x]) => window.__fakeStore.colMap(c).get(x) || {}, [U + "meta", id]);
const avanzar = async (p, ms) => { await p.clock.fastForward(ms); await p.waitForTimeout(60); };
const g = sel => `.mov-guia ${sel}`;
const hash = p => p.evaluate(() => location.hash);
const abrirCon = (estado, opciones) => abrir(browser, base, estado, Object.assign({ zona: ZONA, ancho: 402, alto: 874, init: simular }, opciones));
// Con la vista previa abierta: Empezar, saltar todo y Listo.
async function hacer(p, n, sinListo) {
  await p.click(".mov-hoja [data-mov-empezar]");
  await avanzar(p, 3100);
  for (let k = 0; k < n; k++) { await p.click(g('[data-mov="saltar"]')); await p.waitForTimeout(30); }
  await avanzar(p, 200);
  if (!sinListo) { await p.click(g('[data-mov="listo"]')); await p.waitForTimeout(250); }
}

// Qué video se ve y cómo: cuál es (por su peso, que es distinto en cada uno),
// si anda, si está en espejo y si se mueve de lugar.
const PESOS = new Map(Object.keys(V.FUENTES).map(id => [fs.statSync(path.join(__dirname, "../../img/movilidad", `${id}.mp4`)).size, id]));
async function video(p, zona) {
  const r = await p.evaluate(async z => {
    const c = document.querySelector(`${z} .mov-vid`), v = c && c.querySelector("video");
    if (!c || !c.getClientRects().length) return null;
    const k = c.getBoundingClientRect(), n = v.getAttribute("src") ? (await (await fetch(v.src)).blob()).size : 0, b = c.querySelector(".mov-vid-ver");
    return { n, viva: getComputedStyle(v).opacity === "1", anda: !v.paused, t: v.currentTime, mudo: v.muted, bucle: v.loop, espejo: new DOMMatrix(getComputedStyle(v).transform).a < 0,
      foto: (c.querySelector("img").getAttribute("src") || "").replace(/^.*\/|\.webp.*$/g, ""), boton: !!b && !!b.getClientRects().length, x: k.left, y: k.top, w: k.width, h: k.height, blob: v.src.startsWith("blob:") };
  }, zona);
  if (r) r.id = PESOS.get(r.n) || "";
  return r;
}
// Espera a que se vea ese video andando (hasta 5 s).
async function anda(p, zona, id) {
  let v = null;
  for (let k = 0; k < 50; k++) { v = await video(p, zona); if (v && v.id === id && v.viva && v.anda && v.t > 0) return v; await p.waitForTimeout(100); }
  return v;
}
const bien = (v, id) => !!v && v.id === id && v.foto === id && v.viva && v.anda && v.mudo && v.bucle;

const PARTES = {
  // ---- Su pantalla y el modo guiado ----
  async guiada() {
    const INICIO = "2026-10-30T07:30:00-04:00";   // viernes 30 de octubre
    const SEED = { [COL]: { s1: ses("2026-10-28", "07:10", null, "Liberar el cuerpo", 120), s2: ses("2026-10-29", "07:20", null, "Liberar el cuerpo", 120) } };
    const p = await abrirCon({ __SEED__: SEED }, { hash: "#ejercicio", relojFalso: INICIO });
    const vib = () => p.evaluate(() => window.__vib.slice());

    console.log("\nEn Entrenamiento, no en Inicio");
    const tarjetas = await p.$$eval("#panel-ejercicio .card-grid > a.card", els => els.map(a => a.getAttribute("href")));
    ok(tarjetas.join(" ") === "#gimnasio #movilidad", `la portada de Entrenamiento tiene las dos tarjetas (${tarjetas.join(" ")})`);
    ok(await p.$eval('#panel-ejercicio a[href="#movilidad"] .icon svg', () => true).catch(() => false), "con su ícono");
    ok((await tx(p, "#mov-hub")) === "🔥 2 días seguidos. Sigue hoy.", `y tu racha (${await tx(p, "#mov-hub")})`);
    ok((await p.$$eval('#panel-inicio a[href="#movilidad"], #bottom-nav-links a[href="#movilidad"], #nav-links a[href="#movilidad"]', els => els.length)) === 0, "ya no está suelta en Inicio (ni en la barra ni en el menú)");
    await p.click('#panel-ejercicio a[href="#movilidad"]');
    await p.waitForTimeout(400);
    ok(await vis(p, "#panel-movilidad") && !(await vis(p, "#panel-ejercicio")), "la tarjeta abre Movilidad");
    ok((await p.$$eval("#bottom-nav-links a.active", els => els.map(e => e.textContent.trim()).join())) === "Entrenamiento" && (await p.$$("#bottom-nav-links a")).length === 5, "con la barra de Ejercicio y «Entrenamiento» marcado");
    ok(await p.$eval("#verse-banner", el => el.hidden) && !(await vis(p, "#body-banner")), "sin versículo ni mapa arriba");
    ok((await tx(p, "#panel-movilidad .back-link")) === "Entrenamiento", "«‹ Entrenamiento» para volver");
    await p.click("#panel-movilidad .back-link");
    await p.waitForTimeout(250);
    ok((await hash(p)) === "#ejercicio" && await vis(p, "#panel-ejercicio"), "y vuelve a la portada");
    await p.evaluate(() => { location.hash = "#movilidad"; });
    await p.waitForTimeout(300);

    console.log("\nPantalla principal: solo dos rutinas de 3 min");
    ok((await p.$$eval("#mov-app .lib-cifras b", els => els.map(e => e.textContent.trim()).join("|"))) === "🔥 2|2|2", "racha de 2 días, 2 esta semana, 2 en total");
    ok(/Haz una rutina hoy para seguir la racha/.test(await tx(p, "#mov-app .bib-hoy")), "invita a seguir la racha");
    const rut = await p.$$eval("#mov-app [data-mov-rutina]", els => els.map(e => e.innerText.replace(/\s+/g, " ").trim()));
    ok(rut.join(" | ") === "Todo el cuerpo 3 min · 6 ejercicios Para calentar o en tu descanso. | Después de correr 3 min · 5 ejercicios Tras correr, la bici o hacer pierna.", `dos tarjetas, cada una con cuándo conviene (${rut.join(" | ")})`);
    ok((await p.$$(".mov-sesion")).length === 2 && /^Liberar el cuerpo jue 29 oct · 7:20 · 2 min$/.test(await tx(p, ".mov-sesion")), "las sesiones de antes siguen en el historial con su nombre");
    ok(!(await p.$("#mov-app .mov-plan")), "sin rutinas del gimnasio no ofrece el plan semanal");
    await captura(p, "movilidad-inicio.png");

    console.log("\nVista previa");
    await p.click('#mov-app [data-mov-rutina="despues-de-correr"]');
    await p.waitForTimeout(350);
    ok((await p.$$(".mov-hoja .mov-lista li")).length === 5 && !(await p.$(".mov-hoja .lib-h")), "Después de correr: 5 estiramientos, en una sola parte");
    ok(/Sostén cada estiramiento sin rebotar/.test(await tx(p, ".mov-hoja .mov-nota")) && /Gemelos en la pared 36 s · 18 s por lado/.test(await tx(p, ".mov-hoja .mov-previa")), "con su nota y 18 s por lado");
    await captura(p, "movilidad-previa.png");
    await p.click(".mov-hoja .budget-sheet-close");
    await p.waitForTimeout(350);
    await p.click('#mov-app [data-mov-rutina="liberar-el-cuerpo"]');
    await p.waitForTimeout(350);
    ok((await p.$$(".mov-hoja .mov-lista li")).length === 6 && !(await p.$(".mov-hoja .mov-nota")), "Todo el cuerpo: 6 ejercicios, sin nota");
    ok(/Gato-vaca 30 s/.test(await tx(p, ".mov-hoja .mov-previa")) && /World's greatest stretch 30 s · 15 s por lado/.test(await tx(p, ".mov-hoja .mov-previa")), "30 s cada uno; World's greatest stretch 15 s por lado");

    console.log("\nModo guiado: cuenta 3-2-1 y avance");
    await p.click("[data-mov-empezar]");
    await p.waitForTimeout(200);
    ok(await vis(p, ".mov-guia") && !(await vis(p, ".mov-hoja")), "se abre a pantalla completa");
    ok(await p.evaluate(() => document.activeElement === document.querySelector(".mov-guia")), "y el foco entra en la rutina");
    ok((await tx(p, g("[data-mov-ej]"))) === "Prepárate" && (await tx(p, g("[data-mov-num]"))) === "3" && /Gato-vaca/.test(await tx(p, g("[data-mov-instr]"))), "cuenta 3-2-1: «Prepárate», empieza con Gato-vaca");
    ok(await p.$eval(g('[data-mov="pausa"]'), b => b.disabled) && await p.$eval(g('[data-mov="saltar"]'), b => b.disabled), "durante la cuenta no se pausa ni se salta");
    ok((await p.evaluate(() => window.__wake.pedidos)) === 1, "pide mantener la pantalla encendida");
    await avanzar(p, 1000);
    ok((await tx(p, g("[data-mov-num]"))) === "2", "… 2 …");
    await avanzar(p, 2000);
    ok((await tx(p, g("[data-mov-ej]"))) === "Gato-vaca" && (await tx(p, g("[data-mov-num]"))) === "30", "Gato-vaca, 30 segundos");
    ok(/Arquea y redondea la espalda/.test(await tx(p, g("[data-mov-instr]"))) && (await tx(p, g("[data-mov-sig]"))) === "Siguiente: Postura del niño · 30 s", "con su instrucción y «Siguiente: Postura del niño»");
    ok((await tx(p, g("[data-mov-paso]"))) === "Ejercicio 1 de 6", "Ejercicio 1 de 6");
    ok(JSON.stringify(await vib()) === "[150]", "vibra al empezar el ejercicio");
    await captura(p, "movilidad-guiado.png");
    await avanzar(p, 5000);
    ok((await tx(p, g("[data-mov-num]"))) === "25", "el círculo cuenta hacia atrás (25)");
    // 5 a 6 s de 30 (el reloj de la prueba sigue andando mientras toma la captura).
    ok(await p.$eval(g("[data-mov-arco]"), c => { const v = parseFloat(c.style.strokeDashoffset); return v >= 16.5 && v <= 20.1; }), "el arco va por la sexta parte");
    ok(await p.$eval(g("[data-mov-barra]"), b => Math.abs(parseFloat(b.style.width) - 2.8) < 0.5), "la barra de toda la rutina avanza (≈ 3 %)");

    console.log("\nPausar, reanudar y saltar");
    await p.click(g('[data-mov="pausa"]'));
    await avanzar(p, 10000);
    ok((await tx(p, g("[data-mov-num]"))) === "25" && (await tx(p, g('[data-mov="pausa"]'))) === "Reanudar" && (await tx(p, g("[data-mov-sub]"))) === "En pausa", "en pausa el tiempo no corre");
    await p.click(g('[data-mov="pausa"]'));
    await avanzar(p, 25000);
    ok((await tx(p, g("[data-mov-ej]"))) === "Postura del niño" && (await tx(p, g("[data-mov-num]"))) === "30", "al terminar pasa solo a Postura del niño");
    ok((await vib()).length === 2, "y vibra");
    await p.click(g('[data-mov="saltar"]'));
    await p.waitForTimeout(80);
    ok((await tx(p, g("[data-mov-ej]"))) === "Perro boca abajo pedaleando", "Saltar lleva al siguiente");
    await p.click(g('[data-mov="saltar"]'));
    await p.waitForTimeout(80);
    ok((await tx(p, g("[data-mov-ej]"))) === "World's greatest stretch" && (await tx(p, g("[data-mov-sub]"))) === "Lado 1", "World's greatest stretch: Lado 1");

    console.log("\nCambio de lado");
    ok(!(await vis(p, g("[data-mov-cambio]"))), "al principio, sin aviso");
    await avanzar(p, 15000);
    ok(await vis(p, g("[data-mov-cambio]")) && /Cambia de lado/.test(await tx(p, g("[data-mov-cambio]"))) && (await tx(p, g("[data-mov-sub]"))) === "Lado 2", "a la mitad (15 s): «Cambia de lado», Lado 2");
    ok((await vib()).includes(100), "vibra al cambiar de lado");
    await captura(p, "movilidad-cambio.png");
    await avanzar(p, 3500);
    ok(!(await vis(p, g("[data-mov-cambio]"))), "el aviso se va a los 3 s");

    console.log("\nRutina completada");
    await avanzar(p, 72000);
    ok(await vis(p, g("[data-mov-fin]")) && /Rutina completada/.test(await tx(p, g("[data-mov-fin]"))), "pantalla «Rutina completada»");
    ok(/Todo el cuerpo · 3 min/.test(await tx(p, g("[data-mov-fin]"))) && /🔥 3 días seguidos · saltaste 2 ejercicios/.test(await tx(p, g("[data-mov-fin]"))), "con la rutina, la racha (3) y los saltados (2)");
    ok(JSON.stringify((await vib()).slice(-1)[0]) === "[150,80,150]", "vibración de fin");
    ok((await p.evaluate(() => window.__wake.soltados)) === 1 && (await p.evaluate(() => window.__wake.vivos)) === 0, "suelta la pantalla encendida");
    const todos = await docs(p);
    const hoy = todos.find(d => d.fecha === "2026-10-30");
    ok(todos.length === 3 && hoy && hoy.rutinaId === "liberar-el-cuerpo" && hoy.nombre === "Todo el cuerpo" && hoy.duracionSeg === 180 && hoy.saltados === 2 && hoy.completada > 0, "se guarda la fecha y la rutina hecha");
    await captura(p, "movilidad-fin.png");
    await p.click(g('[data-mov="listo"]'));
    await p.waitForTimeout(300);
    ok(!(await vis(p, ".mov-guia")), "«Listo» vuelve a Movilidad");
    ok((await p.$$eval("#mov-app .lib-cifras b", els => els.map(e => e.textContent.trim()).join("|"))) === "🔥 3|3|3" && /Hoy ya hiciste tu movilidad/.test(await tx(p, "#mov-app .bib-hoy")), "racha de 3 días y «Hoy ya hiciste tu movilidad»");
    ok(/^Todo el cuerpo vie 30 oct · 7:3\d · 3 min · 2 saltados$/.test(await tx(p, ".mov-sesion")), "la sesión de hoy primero en el historial");

    console.log("\nDespués de correr: nota y salir");
    await p.click('#mov-app [data-mov-rutina="despues-de-correr"]');
    await p.waitForTimeout(300);
    await p.click("[data-mov-empezar]");
    await avanzar(p, 3100);
    ok((await tx(p, g("[data-mov-ej]"))) === "Gemelos en la pared" && (await tx(p, g("[data-mov-sub]"))) === "Lado 1" && (await tx(p, g("[data-mov-paso]"))) === "Ejercicio 1 de 5", "Gemelos en la pared, Lado 1, ejercicio 1 de 5");
    ok(await vis(p, g("[data-mov-nota]")) && /Sostén cada estiramiento sin rebotar/.test(await tx(p, g("[data-mov-nota]"))) && !(await vis(p, g("[data-mov-parte]"))), "se ve la nota (sin título de parte: hay una sola)");
    await avanzar(p, 18000);
    ok((await tx(p, g("[data-mov-sub]"))) === "Lado 2" && await vis(p, g("[data-mov-cambio]")), "a los 18 s cambia de lado");
    await p.click(g('[data-mov="salir"]'));
    await p.waitForTimeout(250);
    ok(!(await vis(p, ".mov-guia")) && (await docs(p)).length === 3, "Salir (con confirmación) no guarda la sesión");
    await p.click('#mov-app [data-mov-rutina="despues-de-correr"]');
    await p.waitForTimeout(300);
    await p.click("[data-mov-empezar]");
    await avanzar(p, 3100);
    await p.keyboard.press("Escape");
    await p.waitForTimeout(200);
    ok(!(await vis(p, ".mov-guia")) && (await docs(p)).length === 3, "en la compu, Escape también sale (pregunta antes)");

    console.log("\nSalir de la app la pausa; atrás del navegador la cierra");
    await p.click('#mov-app [data-mov-rutina="liberar-el-cuerpo"]');
    await p.waitForTimeout(300);
    await p.click("[data-mov-empezar]");
    await avanzar(p, 4000);
    await p.evaluate(() => { Object.defineProperty(document, "visibilityState", { configurable: true, get: () => "hidden" }); document.dispatchEvent(new Event("visibilitychange")); });
    await p.waitForTimeout(80);
    ok((await tx(p, g('[data-mov="pausa"]'))) === "Reanudar", "al salir de la app queda en pausa");
    await p.evaluate(() => { Object.defineProperty(document, "visibilityState", { configurable: true, get: () => "visible" }); });
    await p.evaluate(() => { location.hash = "#inicio"; });
    await p.waitForTimeout(300);
    ok(!(await vis(p, ".mov-guia")) && (await docs(p)).length === 3, "ir a Inicio cierra la rutina sin guardarla");
    ok(!p.errores.length, "sin errores de página");
    await p.context().close();
  },

  // ---- Un video corto por movimiento (D-193) ----
  async videos() {
    const INICIO = "2026-12-28T07:30:00-04:00", GUIA = "[data-mov-escena]";
    const p = await abrirCon({ __SEED__: {} }, { hash: "#movilidad", relojFalso: INICIO });
    await avanzar(p, 500);

    console.log("\nVista previa: la foto de cada movimiento; al tocarlo se ve");
    await p.click('#mov-app [data-mov-rutina="liberar-el-cuerpo"]');
    await p.waitForTimeout(700);
    const fotos = await p.$$eval(".mov-hoja .mov-mov .mov-mini > img", is => is.map(i => `${i.getAttribute("src").replace(/^.*\/|\.webp.*$/g, "")}:${i.complete && i.naturalWidth >= 640}`));
    ok(fotos.join(" ") === V.deRutinas(RUTINAS[0]).map(id => `${id}:true`).join(" "), `cada uno con su foto (${fotos.length})`);
    ok(/Toca uno para ver cómo se hace\./.test(await tx(p, ".mov-hoja .lib-nota")) && !(await p.$(".mov-hoja video")), "«Toca uno para ver cómo se hace», y ninguno anda solo");
    ok((await tx(p, ".mov-hoja .mov-credito")) === V.CREDITO, "al pie, de dónde son los videos y que no implica respaldo");
    await p.click('.mov-hoja .mov-mov:nth-child(4) small');
    let v = await anda(p, ".mov-hoja", "zancada-con-giro");
    ok(bien(v, "zancada-con-giro") && v.w > 330 && Math.abs(v.w / v.h - 1.6) < 0.02, `tocar World's greatest stretch abre su video a todo el ancho, en bucle y sin sonido (${v && Math.round(v.w)} px)`);
    ok(await p.$eval('.mov-hoja [data-mov-video="zancada-con-giro"]', b => b.getAttribute("aria-expanded") === "true" && b.getAttribute("aria-label") === "Ver cómo se hace: World's greatest stretch"), "también para el lector de pantalla");
    await captura(p, "mov-video-previa.png");
    await p.click('.mov-hoja [data-mov-video="gato-vaca"]');
    v = await anda(p, ".mov-hoja", "gato-vaca");
    ok(bien(v, "gato-vaca") && (await p.$$(".mov-hoja .is-abierto")).length === 1 && (await p.$$("video")).length === 1, "tocar otro cierra el anterior (uno a la vez)");
    await p.click('.mov-hoja [data-mov-video="gato-vaca"]');
    await p.waitForTimeout(100);
    ok(!(await p.$(".mov-hoja .is-abierto")) && !(await p.$(".mov-hoja video")), "tocarlo de nuevo lo cierra");
    // El último queda entero a la vista, no debajo de "Empezar".
    await p.click('.mov-hoja [data-mov-video="hombros-y-cuello"]');
    await anda(p, ".mov-hoja", "hombros-y-cuello");
    ok(await p.evaluate(() => { const v = document.querySelector(".mov-hoja .is-abierto small").getBoundingClientRect(), b = document.querySelector(".mov-hoja [data-mov-empezar]").getBoundingClientRect(); return v.bottom <= b.top; }), "el de más abajo se acomoda para verse entero, sin quedar debajo de «Empezar»");
    await p.evaluate(() => { window.__v = document.querySelector(".mov-hoja video"); });
    await p.click(".mov-hoja .budget-sheet-close");
    await avanzar(p, 400);
    ok(await p.evaluate(() => window.__v.paused && !window.__v.getAttribute("src")), "al cerrar la hoja, se detiene");

    for (const [k, r] of RUTINAS.entries()) {
      console.log(`\n${r.nombre}: el video de cada movimiento`);
      const ejercicios = r.partes.flatMap(x => x.ejercicios);
      await p.click(`#mov-app [data-mov-rutina="${r.id}"]`);
      await p.waitForTimeout(200);
      await p.click("[data-mov-empezar]");
      v = await anda(p, GUIA, ejercicios[0].video);
      ok(bien(v, ejercicios[0].video) && (await tx(p, g("[data-mov-ej]"))) === "Prepárate", "en la cuenta 3-2-1 ya se ve el primero");
      const y = v && v.y;
      await avanzar(p, 3100);
      for (const [i, e] of ejercicios.entries()) {
        v = await anda(p, GUIA, e.video);
        const sig = await p.$eval(g("[data-mov-sig-foto]"), im => (im.hidden ? "" : im.getAttribute("src").replace(/^.*\/|\.webp.*$/g, "")));
        ok(bien(v, e.video) && !v.espejo && v.y === y && (await tx(p, g("[data-mov-ej]"))) === e.nombre && sig === (ejercicios[i + 1] ? ejercicios[i + 1].video : ""), `${e.nombre}: el suyo${ejercicios[i + 1] ? ", y al pie la foto del que sigue" : " (el último)"}`);
        if (i === (k ? 0 : 3)) {
          await avanzar(p, e.segundos * 500);
          await p.waitForTimeout(450);
          v = await video(p, GUIA);
          ok(bien(v, e.video) && v.espejo && v.y === y && await vis(p, g("[data-mov-cambio]")), "en el Lado 2, el mismo en espejo; «Cambia de lado» no lo mueve de lugar");
          ok(await p.evaluate(() => { const c = document.querySelector(".mov-guia [data-mov-cambio]").getBoundingClientRect(), m = document.querySelector(".mov-guia .mov-vid").getBoundingClientRect(); return c.top >= m.top && c.bottom < m.top + m.height * 0.4; }), "el aviso va arriba del video: no tapa los pies");
          await captura(p, k ? "mov-video-lado.png" : "mov-video-guia.png");
          await p.click(g('[data-mov="pausa"]'));
          await p.waitForTimeout(150);
          const a = await video(p, GUIA);
          await p.waitForTimeout(400);
          const b = await video(p, GUIA);
          ok(!a.anda && a.t === b.t && b.viva, "Pausar también detiene el video");
          await p.click(g('[data-mov="pausa"]'));
          ok(bien(await anda(p, GUIA, e.video), e.video), "y Reanudar lo sigue");
        }
        await p.click(g('[data-mov="saltar"]'));
        await p.waitForTimeout(60);
      }
      ok(await vis(p, g("[data-mov-fin]")) && await p.$eval(`.mov-guia ${GUIA} video`, x => x.paused && !x.getAttribute("src")), "al terminar, el video se suelta");
      await p.click(g('[data-mov="listo"]'));
      await p.waitForTimeout(200);
    }
    ok(!p.errores.length, `sin errores de página${p.errores.length ? ` (${p.errores[0]})` : ""}`);
    await p.context().close();
  },

  // ---- Cuando el video no puede andar solo, o no hay ----
  async respaldo() {
    const INICIO = "2026-12-28T07:30:00-04:00", GUIA = "[data-mov-escena]";
    const conRutina = async (opciones, antes) => {
      const p = await abrirCon({ __SEED__: {} }, Object.assign({ hash: "#movilidad", relojFalso: INICIO }, opciones));
      await avanzar(p, 500);
      if (antes) await antes(p);
      await p.click('#mov-app [data-mov-rutina="liberar-el-cuerpo"]');
      await p.waitForTimeout(300);
      return p;
    };
    const empezar = async p => { await p.click("[data-mov-empezar]"); await avanzar(p, 3100); };
    const saltar = async p => { await p.click(g('[data-mov="saltar"]')); await p.waitForTimeout(80); };

    console.log("\nEl iPhone en ahorro de batería: solo anda lo que se tocó");
    // Como WebKit: play() se niega si ese <video> nunca anduvo dentro de un toque.
    const soloTocados = p => p.evaluate(() => {
      const real = HTMLMediaElement.prototype.play; let toque = false;
      window.addEventListener("click", () => { toque = true; }, true);
      window.addEventListener("click", () => { toque = false; });
      HTMLMediaElement.prototype.play = function () { if (toque) this.__libre = true; return this.__libre ? real.call(this) : Promise.reject(new DOMException("no", "NotAllowedError")); };
    });
    let p = await conRutina({}, soloTocados);
    await empezar(p);
    ok(bien(await anda(p, GUIA, "gato-vaca"), "gato-vaca"), "«Empezar» habilita el video");
    await saltar(p);
    ok(bien(await anda(p, GUIA, "postura-del-nino"), "postura-del-nino"), "y los que siguen andan solos");
    ok(!p.errores.length, "sin errores de página");
    await p.context().close();

    p = await conRutina({}, x => x.evaluate(() => { window.__real = HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play = () => Promise.reject(new DOMException("no", "NotAllowedError")); }));
    await empezar(p);
    await p.waitForTimeout(500);
    let v = await video(p, GUIA);
    ok(v && v.foto === "gato-vaca" && !v.anda && v.boton && (await tx(p, `${GUIA} .mov-vid-ver`)) === "Ver el movimiento", "si igual se niega, queda la foto y «Ver el movimiento»");
    await captura(p, "mov-video-boton.png");
    await p.evaluate(() => { HTMLMediaElement.prototype.play = window.__real; });
    await p.click(`${GUIA} .mov-vid-ver`);
    v = await anda(p, GUIA, "gato-vaca");
    ok(bien(v, "gato-vaca") && !v.boton, "al tocarlo, anda");
    await p.context().close();

    console.log("\nEl teléfono pide menos movimiento");
    p = await conRutina({ menosMovimiento: true });
    await p.click('.mov-hoja [data-mov-video="gato-vaca"]');
    ok(bien(await anda(p, ".mov-hoja", "gato-vaca"), "gato-vaca"), "en la lista, si tú lo tocas, se ve");
    await empezar(p);
    await p.waitForTimeout(500);
    v = await video(p, GUIA);
    ok(v && v.foto === "gato-vaca" && !v.anda && v.boton, "en la rutina no anda solo: la foto y el botón");
    await p.click(`${GUIA} .mov-vid-ver`);
    ok(bien(await anda(p, GUIA, "gato-vaca"), "gato-vaca"), "al tocarlo, anda");
    await saltar(p);
    ok(bien(await anda(p, GUIA, "postura-del-nino"), "postura-del-nino"), "y ya lo pediste: los que siguen también");
    await p.context().close();

    console.log("\nSi algo falla, la rutina sigue");
    p = await conRutina({}, x => x.evaluate(() => { URL.createObjectURL = () => "blob:nada"; }));
    await empezar(p);
    for (let k = 0; k < 40; k++) { v = await video(p, GUIA).catch(() => null); if (v && v.viva && v.anda) break; await p.waitForTimeout(100); }
    ok(bien(v, "gato-vaca") && !v.blob, "si no abre desde la memoria, lo abre por su dirección");
    await p.context().close();

    p = await conRutina({}, x => x.route("**/img/movilidad/*.mp4*", r => r.abort()));
    await empezar(p);
    await p.waitForTimeout(600);
    v = await p.$eval(`${GUIA} .mov-vid`, c => ({ viva: c.classList.contains("is-viva"), foto: c.querySelector("img").naturalWidth > 0, aviso: !!c.querySelector(".mov-vid-sinred").getClientRects().length }));
    ok(!v.viva && v.foto && !v.aviso && (await tx(p, g("[data-mov-ej]"))) === "Gato-vaca" && Number(await tx(p, g("[data-mov-num]"))) > 25, "si el video no llega, queda su foto y el reloj sigue");
    ok(!p.errores.length, "sin errores de página");
    await p.context().close();

    p = await conRutina({}, x => x.route("**/img/movilidad/*", r => r.abort()));
    await empezar(p);
    await p.waitForTimeout(500);
    ok((await tx(p, `${GUIA} .mov-vid-sinred`)) === "El video se verá cuando haya conexión." && await vis(p, `${GUIA} .mov-vid-sinred`) && (await tx(p, g("[data-mov-ej]"))) === "Gato-vaca", "sin señal la primera vez: lo dice y la rutina anda igual");
    await captura(p, "mov-video-sinred.png");
    ok(!p.errores.length, "sin errores de página");
    await p.context().close();

    // Un movimiento sin video (si algún día se agrega uno): como antes, con el reloj grande.
    p = await conRutina({}, x => x.evaluate(() => { MovilidadRutinas[0].partes[0].ejercicios[1].video = ""; }));
    ok((await p.$$(".mov-hoja .mov-mov")).length === 6 && (await p.$$(".mov-hoja .mov-mini")).length === 5 && !(await p.$(".mov-hoja .mov-mov:nth-child(2) .mov-mini")), "un movimiento sin video va sin foto en la lista");
    await empezar(p);
    await saltar(p);
    await p.waitForTimeout(200);
    const r = await p.evaluate(() => ({ con: document.querySelector(".mov-guia").classList.contains("con-video"), v: !!document.querySelector(".mov-guia .mov-vid").getClientRects().length, reloj: document.querySelector(".mov-reloj").getBoundingClientRect().width }));
    ok(!r.con && !r.v && r.reloj > 220 && (await tx(p, g("[data-mov-ej]"))) === "Postura del niño", `y en la rutina, el reloj grande de siempre (${Math.round(r.reloj)} px)`);
    await saltar(p);
    ok(bien(await anda(p, GUIA, "perro-pedaleando"), "perro-pedaleando"), "el que sigue vuelve con su video");
    ok(!p.errores.length, "sin errores de página");
    await p.context().close();
  },

  // ---- ¿Qué entreno hoy?: calentar, estirar y el descanso ----
  async hoy() {
    console.log("\nHoy hay rutina: calentar antes, sin salir de Entrenamiento");
    const st = SEM.estado("2026-11-05");
    st.__SEED__[COL] = { a: ses("2026-11-02", "07:20"), b: ses("2026-11-04", "20:10", "despues-de-correr") };
    let p = await abrirCon(st, { hash: "#ejercicio", relojFalso: "2026-11-05T18:30:00-04:00" });
    await avanzar(p, 600);
    ok(/^Hoy, jueves, tocaba Pierna Mejor hoy: Empuje/.test(await tx(p, "#ej-hoy")) && (await tx(p, "#ej-hoy .mov-fila")) === "Calienta antes Todo el cuerpo · 3 min", `debajo de la rutina, «Calienta antes» (${await tx(p, "#ej-hoy .mov-fila")})`);
    const dias = await p.$$eval("#body-days .body-day", ds => ds.map(d => `${d.querySelector(".n").textContent}:${d.classList.contains("has-data") ? "E" : ""}${d.classList.contains("has-mov") ? "M" : ""}`).join(" "));
    ok(dias === "2:EM 3:E 4:M 5: 6: 7: 8:", `en la semana, un punto por entreno y otro por Movilidad (${dias})`);
    ok((await p.$$eval("#body-days .body-day", ds => ds.slice(0, 3).map(d => d.getAttribute("aria-label")).join(" | "))) === "Lun 2, con entreno y Movilidad | Mar 3, con entreno | Mié 4, con Movilidad", "también para el lector de pantalla");
    ok((await tx(p, "#body-days-leyenda")) === "Entreno Movilidad" && await vis(p, "#body-days-leyenda"), "con su leyenda");
    await captura(p, "mov-hub.png");
    await p.click("#ej-hoy .mov-fila");
    await p.waitForTimeout(350);
    ok((await hash(p)) === "#ejercicio" && (await tx(p, ".mov-hoja h3")) === "Todo el cuerpo" && await vis(p, ".mov-hoja .mov-lista"), "se abre ahí mismo, con la lista de ejercicios");
    await hacer(p, 6);
    ok((await hash(p)) === "#ejercicio" && await vis(p, "#panel-ejercicio") && !(await vis(p, ".mov-guia")), "al terminar sigues en Entrenamiento");
    ok((await tx(p, "#ej-hoy .mov-fila")) === "✓ Ya hiciste tu movilidad: a entrenar." && await vis(p, '#ej-hoy [data-rut-empezar="empuje"]'), `y la tarjeta lo sabe (${await tx(p, "#ej-hoy .mov-fila")})`);
    ok(await p.$eval('#body-days [data-dia="2026-11-05"]', d => d.classList.contains("has-mov")) && /^✓ Hecha hoy/.test(await tx(p, "#mov-hub")), "con el punto de hoy y «✓ Hecha hoy»");
    ok((await docs(p)).filter(d => d.fecha === "2026-11-05" && d.rutinaId === "liberar-el-cuerpo").length === 1, "queda guardada como siempre");
    // Tres horas después, un entreno nuevo pide calentar otra vez.
    await avanzar(p, 3 * 3600000);
    await p.evaluate(() => EjHoy.render());
    await p.waitForTimeout(150);
    ok(/^Calienta antes/.test(await tx(p, "#ej-hoy .mov-fila")), "a las 3 horas vuelve a ofrecer calentar");
    ok(!p.errores.length, "sin errores de página");
    await p.context().close();

    console.log("\nDía de descanso");
    p = await abrirCon(SEM.estado("2026-11-06", { sinCarreraAyer: true }), { hash: "#ejercicio", relojFalso: "2026-11-06T09:00:00-04:00" });
    await avanzar(p, 600);
    ok(/^Hoy, viernes Día de descanso/.test(await tx(p, "#ej-hoy")) && (await tx(p, "#ej-hoy .rut-hoy-btn")) === "Empezar Movilidad", `descanso: «Empezar Movilidad» (${(await tx(p, "#ej-hoy")).slice(0, 60)}…)`);
    ok((await tx(p, "#mov-hub")) === "Estira 3 min y suelta el cuerpo." && !(await vis(p, "#body-days-leyenda")), "si no usas Movilidad, la semana queda como siempre (sin leyenda)");
    await p.click("#ej-hoy .rut-hoy-btn");
    await p.waitForTimeout(300);
    await hacer(p, 6);
    ok(/Día de descanso ✓ Ya hiciste tu movilidad de hoy\. ¡Bien!$/.test(await tx(p, "#ej-hoy")) && !(await p.$("#ej-hoy button")), `hecha: ${await tx(p, "#ej-hoy")}`);
    // Un día con todo cansado: Movilidad o descanso, o la rutina igual.
    await p.evaluate(() => { const o = EjRecuperacion.recomendar; EjRecuperacion.recomendar = x => Object.assign(o(x), { tipo: "movilidad", titulo: "Movilidad o descanso", movHecha: !!window.__hecha, movPlan: false, plan: x.rutinas[0], razones: ["Pecho y hombros todavía se recuperan del último entreno."] }); EjHoy.render(); });
    await p.waitForTimeout(150);
    ok(/^Hoy, viernes, tocaba Empuje Movilidad o descanso .*Empezar Movilidad Hacer Empuje igual$/.test(await tx(p, "#ej-hoy")), "con los músculos cansados: Movilidad, o hacer la rutina igual");
    await p.evaluate(() => { window.__hecha = true; EjHoy.render(); });
    await p.waitForTimeout(150);
    ok(/✓ Ya hiciste tu movilidad de hoy\. ¡Bien! Hacer Empuje igual$/.test(await tx(p, "#ej-hoy")), "y si ya la hiciste, queda solo la rutina");
    ok(!p.errores.length, "sin errores de página");
    await p.context().close();
  },

  // ---- Un día de Movilidad en el plan semanal ----
  async plan() {
    const FECHA = "2026-11-04T18:30:00-04:00";   // miércoles: en la semilla, descanso
    const p = await abrirCon(SEM.estado("2026-11-04", { sinCarreraAyer: true }), { hash: "#gimnasio", relojFalso: FECHA });
    await avanzar(p, 600);
    console.log("\nMovilidad entre tus rutinas");
    const chicas = await p.$$eval("#mov-gym .mov-chica", els => els.map(e => e.innerText.replace(/\s+/g, " ").trim()));
    ok(chicas.join(" | ") === "3 min Todo el cuerpo Para calentar o en tu descanso. | 3 min Después de correr Tras correr, la bici o hacer pierna.", `en Entrenamiento, las dos rutinas (${chicas.join(" | ")})`);
    ok(await p.evaluate(() => { const y = s => document.querySelector(s).getBoundingClientRect().top; return y("#gym-routines") < y("#mov-gym") && y("#mov-gym") < y("#rut-plan"); }), "debajo de tus rutinas y antes del plan semanal");
    await p.click('#mov-gym [data-mov-rutina="despues-de-correr"]');
    await p.waitForTimeout(300);
    ok((await hash(p)) === "#gimnasio" && (await tx(p, ".mov-hoja h3")) === "Después de correr", "se abren ahí mismo");
    await p.click(".mov-hoja .budget-sheet-close");
    await p.waitForTimeout(300);

    console.log("\nEl plan semanal");
    const ops = await p.$$eval('#rut-plan [data-rut-dia="3"] option', os => os.map(o => o.textContent.trim()));
    ok(ops.slice(0, 3).join("|") === "Descanso|Movilidad · 3 min|Empuje", `cada día puede ser descanso, Movilidad o una rutina (${ops.join(", ")})`);
    ok(/^Hoy, miércoles, no tienes rutina Si quieres entrenar: .* Empezar Movilidad$/.test(await tx(p, "#rut-hoy")), `hoy, sin nada en el plan: entrenar lo que falta o Movilidad (${await tx(p, "#rut-hoy")})`);
    await p.selectOption('#rut-plan [data-rut-dia="3"]', "movilidad");
    await p.waitForTimeout(250);
    ok(JSON.stringify((await meta(p, "plan_semanal")).dias) === JSON.stringify({ 1: "empuje", 2: "tiron", 3: "movilidad", 4: "pierna", 6: "empuje" }), "se guarda en tu plan sin tocar los demás días");
    ok((await p.$eval('#rut-plan [data-rut-dia="3"]', s => s.selectedOptions[0].textContent.trim())) === "Movilidad · 3 min", "y queda elegida");
    ok(/^Hoy, miércoles, toca Movilidad Todo el cuerpo · 3 min .*Empezar$/.test(await tx(p, "#rut-hoy")), `la tarjeta de hoy: ${await tx(p, "#rut-hoy")}`);
    // Cambiar otro día no la pierde.
    await p.selectOption('#rut-plan [data-rut-dia="0"]', "tiron");
    await p.waitForTimeout(200);
    ok((await meta(p, "plan_semanal")).dias["3"] === "movilidad" && (await meta(p, "plan_semanal")).dias["0"] === "tiron", "al cambiar otro día, sigue");
    await p.selectOption('#rut-plan [data-rut-dia="0"]', "");
    await p.waitForTimeout(200);

    // Mi día, en Inicio.
    await p.evaluate(() => { location.hash = "#inicio"; });
    await p.waitForTimeout(400);
    ok(/^Hoy toca Movilidad /.test(await tx(p, '[data-md="entreno"]')) && (await p.$eval('[data-md="entreno"]', a => a.getAttribute("href"))) === "#movilidad", `Mi día lo dice: ${await tx(p, '[data-md="entreno"]')}`);
    await p.click('[data-md="entreno"]');
    await p.waitForTimeout(350);
    ok((await tx(p, "#mov-app .mov-plan b")) === "En tu plan: miércoles", "en Movilidad: «En tu plan: miércoles»");
    await captura(p, "mov-plan.png");
    await p.click("#mov-app .mov-plan");
    await p.waitForTimeout(400);
    const y = await p.$eval("#rut-plan", el => Math.round(el.getBoundingClientRect().top));
    ok((await hash(p)) === "#gimnasio" && y > 60 && y < 320, `tocarla lleva a tu plan semanal (a ${y} px de arriba)`);

    console.log("\nHacer la de hoy");
    await p.evaluate(() => { location.hash = "#ejercicio"; });
    await p.waitForTimeout(300);
    await p.click("#ej-hoy .rut-hoy-btn");
    await p.waitForTimeout(300);
    await hacer(p, 6);
    ok(/^Hoy, miércoles Movilidad ✓ Hecha Ya hiciste lo de hoy\. ¡Bien! Repetir$/.test(await tx(p, "#ej-hoy")), `«✓ Hecha» (${await tx(p, "#ej-hoy")})`);
    await p.evaluate(() => { location.hash = "#inicio"; });
    await p.waitForTimeout(400);
    ok(/^Movilidad hecha Era lo de hoy en tu plan/.test(await tx(p, '[data-md="entreno"]')), "y en Mi día, hecha");
    await p.evaluate(() => { location.hash = "#ej-perfil"; });
    await p.waitForTimeout(700);
    const semana = await p.$$eval("#ejp-semana .ejps-lineas li", ls => ls.map(l => l.textContent));
    ok(semana.includes("2 de 4 entrenos del plan") && semana.includes("Movilidad: 1 de 1 día del plan (3 min)"), `tu semana: los entrenos aparte de la Movilidad (${semana.join(" | ")})`);

    // "Crear para mí" respeta ese día.
    await p.evaluate(() => { location.hash = "#gimnasio"; });
    await p.waitForTimeout(300);
    await p.click("#gym-home [data-generador]");
    await p.waitForTimeout(400);
    ok(await p.$eval('.ejgen-hoja [data-gen-dias="4"]', b => b.classList.contains("is-on")), "«Crear para mí»: propone los 4 días que entrenas (la Movilidad no cuenta)");
    await p.click(".ejgen-hoja [data-gen-ver]");
    await p.waitForSelector(".ejgen-hoja .ejgen-op", { timeout: 6000 }).catch(() => {});
    ok(/Solo en días libres \(tus 4 días con rutina y 1 de Movilidad no cambian\)/.test(await tx(p, ".ejgen-hoja .ejgen-op")), `y no toca ese día (${(await tx(p, ".ejgen-hoja .ejgen-op")).slice(0, 110)})`);
    ok(!p.errores.length, "sin errores de página");
    await p.context().close();
  },

  // ---- Al terminar un entreno ----
  async terminar() {
    const abrirResumen = async (rutina) => {
      const p = await abrirCon(SEM.estado("2026-11-05", { sinCarreraAyer: true }), { hash: "#gimnasio", relojFalso: "2026-11-05T18:30:00-04:00", voz: true });
      await avanzar(p, 600);
      await p.click(`#gym-routines [data-rut-empezar="${rutina}"]`);
      await avanzar(p, 700);
      await p.click('#gym-active-exercises .gx-ej[data-ex-index="0"] .gx-fila[data-set-index="0"] .gx-check');
      await avanzar(p, 200);
      return p;
    };
    const cerrarEntreno = async p => {
      await p.click("#gym-active-finish");
      await avanzar(p, 500);
      if (await vis(p, "#gx-fin")) { await p.click('#gx-fin [data-gx-fin="marcadas"]'); await avanzar(p, 600); }
    };
    console.log("\nDía de pierna: «Ahora estira las piernas»");
    let p = await abrirResumen("pierna");
    await cerrarEntreno(p);
    ok(await vis(p, ".ejr-hoja") && (await tx(p, ".ejr-hoja .mov-fila")) === "Ahora estira las piernas 5 estiramientos · 3 min", `en el resumen: ${await tx(p, ".ejr-hoja .mov-fila")}`);
    await p.click(".ejr-hoja .mov-fila");
    await p.waitForTimeout(350);
    ok(await p.evaluate(() => { const r = document.querySelector(".mov-hoja .lib-btn").getBoundingClientRect(); const e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!(e && e.closest(".mov-hoja")); }), "la vista previa se abre encima del resumen");
    ok((await tx(p, ".mov-hoja h3")) === "Después de correr" && /Tras correr, la bici o hacer pierna/.test(await tx(p, ".mov-hoja .lib-nota")), "es la de piernas, y dice para qué sirve");
    // Cerrar la vista previa: el resumen sigue ahí y la página de atrás, quieta.
    await p.click(".mov-hoja .budget-sheet-close");
    await p.waitForTimeout(350);
    ok(await vis(p, ".ejr-hoja") && await p.evaluate(() => document.body.classList.contains("sheet-open")), "al cerrarla, el resumen sigue abierto (y la página de atrás no se mueve)");
    await p.click(".ejr-hoja .mov-fila");
    await p.waitForTimeout(300);
    await p.keyboard.press("Escape");
    await p.waitForTimeout(300);
    ok(!(await vis(p, ".mov-hoja")) && await vis(p, ".ejr-hoja"), "Escape cierra solo la vista previa");
    await p.click(".ejr-hoja .mov-fila");
    await p.waitForTimeout(300);
    await hacer(p, 5);
    ok(await vis(p, ".ejr-hoja") && (await tx(p, ".ejr-hoja .mov-fila")) === "✓ Ya estiraste. ¡Bien!", `al terminar vuelves al resumen: «${await tx(p, ".ejr-hoja .mov-fila")}»`);
    ok((await docs(p)).length === 1 && (await docs(p))[0].rutinaId === "despues-de-correr", "y queda guardada");
    await captura(p, "mov-resumen.png");
    await p.click(".ejr-hoja .ejr-listo");
    await avanzar(p, 400);
    await p.evaluate(() => { location.hash = "#ejercicio"; });
    await p.waitForTimeout(300);
    ok(/^Hoy, jueves Pierna ✓ Hecho .*Repetir ✓ Ya estiraste\. ¡Bien!$/.test(await tx(p, "#ej-hoy")), `en la portada: ${await tx(p, "#ej-hoy")}`);
    ok(!p.errores.length, "sin errores de página");
    await p.context().close();

    console.log("\nLa rutina en casa («Rutinas listas») también ofrece estirar");
    p = await abrirCon(SEM.estado("2026-11-09", { sinRutinas: true }), { hash: "#rutina-lista/casa-gluteo-full-body", relojFalso: "2026-11-09T07:00:00-04:00" });
    await avanzar(p, 700);
    await p.click("#rl-app [data-rl-serie='0']");
    await avanzar(p, 200);
    ok(!(await p.$("#rl-app .mov-fila")), "mientras entrenas, no aparece");
    await p.click('#rl-app [data-rl="terminar"]');
    await avanzar(p, 400);
    ok(/^✓ Guardado en tu historial/.test(await tx(p, "#rl-app .rl-guardado")) && (await tx(p, "#rl-app .mov-fila")) === "Ahora estira las piernas 5 estiramientos · 3 min", `al terminar el día: ${await tx(p, "#rl-app .mov-fila")}`);
    ok(await p.$eval("#rl-app .mov-fila-ico svg", () => true).catch(() => false), "con sus íconos");
    await p.click("#rl-app .mov-fila");
    await p.waitForTimeout(300);
    await hacer(p, 5);
    ok(/^#rutina-lista/.test(await hash(p)) && (await tx(p, "#rl-app .mov-fila")) === "✓ Ya estiraste. ¡Bien!", "y al hacerlo sigues en la rutina");
    ok(!p.errores.length, "sin errores de página");
    await p.context().close();

    console.log("\nOtro día: «Ahora suelta el cuerpo»; si no estiraste, la portada te lo recuerda");
    p = await abrirResumen("empuje");
    ok((await p.evaluate(() => window.__wake.vivos)) === 1, "con el entreno en marcha, la pantalla queda encendida (un solo pedido)");
    await p.click('#gym-active-exercises .gx-ej[data-ex-index="0"] .gx-fila[data-set-index="1"] .gx-check');
    await avanzar(p, 200);
    ok((await p.evaluate(() => window.__wake.vivos)) === 1, "otra serie no acumula pedidos");
    // Movilidad en medio del entreno: al terminarla la pantalla sigue encendida.
    await p.click("#gym-active-min");
    await p.waitForTimeout(300);
    ok((await hash(p)) === "#ejercicio" && await vis(p, "#panel-ejercicio [data-gym-en-curso]"), "minimizado: el entreno sigue en curso");
    await p.click("#ej-hoy .mov-fila");
    await p.waitForTimeout(300);
    await hacer(p, 6);
    ok((await p.evaluate(() => window.__wake.vivos)) === 1 && await vis(p, "#panel-ejercicio [data-gym-en-curso]"), "hacer Movilidad no apaga la pantalla ni toca el entreno");
    await p.click("#panel-ejercicio [data-gym-en-curso]");
    await p.waitForTimeout(300);
    await avanzar(p, 5 * 60000);
    await cerrarEntreno(p);
    ok((await p.evaluate(() => window.__wake.vivos)) === 0, "al terminar el entreno, la pantalla se puede apagar");
    ok((await tx(p, ".ejr-hoja .mov-fila")) === "Ahora suelta el cuerpo 6 ejercicios · 3 min", `calentar no cuenta como estirar (${await tx(p, ".ejr-hoja .mov-fila")})`);
    ok(/Lo próximo en tu plan|serie/i.test(await tx(p, ".ejr-hoja .ejr-frases")), "el resto del resumen, como siempre");
    await p.click(".ejr-hoja .ejr-listo");
    await avanzar(p, 400);
    await p.evaluate(() => { location.hash = "#ejercicio"; });
    await p.waitForTimeout(300);
    ok((await tx(p, "#ej-hoy .mov-fila")) === "Ahora suelta el cuerpo 6 ejercicios · 3 min", "la portada lo ofrece hasta que estires");
    ok(!p.errores.length, "sin errores de página");
    await p.context().close();
  },

  // ---- Perfil: el calendario del año y tu semana ----
  async perfil() {
    const st = SEM.estado("2026-11-05");
    st.__SEED__[COL] = { a: ses("2026-11-02", "07:20"), b: ses("2026-11-04", "07:10", "despues-de-correr"), c: ses("2026-11-04", "20:10"), d: ses("2026-10-14", "07:00"), e: ses("2025-12-30", "07:00") };
    const p = await abrirCon(st, { hash: "#ej-perfil", fecha: "2026-11-05T18:30:00-04:00" });
    await p.waitForTimeout(700);
    console.log("\nCalendario del año");
    ok((await p.$$eval("#ejc-anual .ejc-resumen span", els => els.map(e => e.textContent).join(" / "))) === "31 días entrenados · 31 sesiones / 3 días de Movilidad", `los días de Movilidad, aparte (${await tx(p, "#ejc-anual .ejc-resumen")})`);
    const celda = f => p.$eval(`#ejc-anual [data-ejc-dia="${f}"]`, el => [el.classList.contains("is-on"), el.classList.contains("con-mov"), el.getAttribute("aria-label")].join("|"));
    ok((await celda("2026-11-02")) === "true|true|lun 2 de noviembre: 1 entrenamiento y Movilidad" && (await celda("2026-11-04")) === "false|true|mié 4 de noviembre: Movilidad" && (await celda("2026-11-03")) === "true|false|mar 3 de noviembre: 1 entrenamiento", "azul, verde o los dos");
    ok((await tx(p, "#ejc-anual .ejc-leyenda")) === "Entrenamiento Movilidad", "con su leyenda");
    await p.click('#ejc-anual [data-ejc-dia="2026-11-02"]');
    ok((await tx(p, "#ejc-anual .ejc-dia")) === "lun 2 de noviembre: Empuje · Movilidad (todo el cuerpo)", `tocar un día: ${await tx(p, "#ejc-anual .ejc-dia")}`);
    await p.click('#ejc-anual [data-ejc-dia="2026-11-04"]');
    ok((await tx(p, "#ejc-anual .ejc-dia")) === "mié 4 de noviembre: Movilidad (después de correr y todo el cuerpo)", `y otro: ${await tx(p, "#ejc-anual .ejc-dia")}`);
    const colores = await p.evaluate(() => {
      const c = EjAnual.dibujarImagen(), d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data;
      let verde = 0, azul = 0;
      for (let i = 0; i < d.length; i += 4) { if (d[i] === 0x6f && d[i + 1] === 0xd0 && d[i + 2] === 0x8c) verde++; else if (d[i] === 0x4d && d[i + 1] === 0xa3 && d[i + 2] === 0xff) azul++; }
      return { verde, azul };
    });
    ok(colores.verde > 1500 && colores.azul > 10000, `la imagen para compartir también (${JSON.stringify(colores)})`);
    await p.click('[data-ejc-anio="-1"]');
    ok(/2025/.test(await tx(p, "#ejc-titulo")) && (await tx(p, "#ejc-anual .ejc-resumen")) === "1 día de Movilidad", "se puede ver el año de tu primera Movilidad");
    const semana = await p.$$eval("#ejp-semana .ejps-lineas li", ls => ls.map(l => l.textContent));
    ok(semana.includes("Movilidad: 3 rutinas (9 min)"), `tu semana: ${semana.join(" | ")}`);
    ok(await p.evaluate(() => { const c = EjCompartir.dibujarSemana(EjInteligencia.resumenSemana({ hoy: "2026-11-05", entrenos: [], movilidad: { n: 1, min: 3, dias: 1, planeados: 0 }, resumenDe: () => ({}) }), null, "2026-11-05"); return c.width > 0; }), "y la imagen de la semana se arma igual");
    ok(!p.errores.length, "sin errores de página");
    await p.context().close();

    console.log("\nSin Movilidad: el calendario de siempre");
    const q = await abrirCon(SEM.estado("2026-11-05"), { hash: "#ej-perfil", fecha: "2026-11-05T18:30:00-04:00" });
    await q.waitForTimeout(600);
    ok((await tx(q, "#ejc-anual .ejc-resumen")) === "31 días entrenados · 31 sesiones" && !(await q.$("#ejc-anual .ejc-leyenda")) && !(await q.$("#ejc-anual .con-mov")), "ni leyenda ni verde");
    ok(!(await q.$$eval("#ejp-semana .ejps-lineas li", ls => ls.map(l => l.textContent))).some(t => /Movilidad/.test(t)), "ni línea en tu semana");
    await q.context().close();
  },

  // ---- Running, enlaces de antes y buscador ----
  async running() {
    const st = SEM.estado("2026-11-05");
    const p = await abrirCon(st, { hash: "#run-rutinas", relojFalso: "2026-11-05T18:30:00-04:00" });
    await avanzar(p, 600);
    console.log("\nDesde Running, sin salir de Running");
    await p.click(".run-movilidad");
    await p.waitForTimeout(350);
    ok((await hash(p)) === "#run-rutinas" && (await tx(p, ".mov-hoja h3")) === "Después de correr", "«Después de correr» se abre ahí mismo");
    await hacer(p, 5);
    ok((await hash(p)) === "#run-rutinas" && await vis(p, "#panel-run-rutinas") && (await docs(p)).length === 1, "al terminar sigues en Running y queda guardada");
    // La sugerencia de estirar tras una carrera se va al estirar.
    await avanzar(p, 60000);
    await p.evaluate(() => {
      EjercicioDatos.coleccion("running").doc("hoy").set({ date: "2026-11-05", distance: 6, duration: 36, rpe: 4, notes: "" });
    });
    await p.waitForTimeout(400);
    await p.evaluate(() => { location.hash = "#running"; });
    await p.waitForTimeout(400);
    const est = await p.$$eval("[data-run-estirar]", els => els.filter(e => e.getClientRects().length).map(e => e.innerText.replace(/\s+/g, " ").trim()));
    ok(est.length === 1 && /¿Estiramos\? Después de correr · 3 min/.test(est[0]), `al anotar una carrera: ${est[0]}`);
    await p.click("[data-run-estirar]:not([hidden]) a");
    await p.waitForTimeout(300);
    await hacer(p, 5);
    ok((await hash(p)) === "#running" && (await p.$$eval("[data-run-estirar]", els => els.every(e => e.hidden))), "se hace ahí mismo y, ya hecha, no insiste");
    // Con una carrera de hoy convendría la de piernas, pero ya está hecha.
    await p.evaluate(() => { location.hash = "#movilidad"; });
    await p.waitForTimeout(300);
    ok((await p.$$("#mov-app .mov-conviene")).length === 0, "si hoy ya la hiciste, no la recomienda de nuevo");

    console.log("\nAtrás del iPhone y enlaces de antes");
    await p.evaluate(() => { location.hash = "#run-rutinas"; });
    await p.waitForTimeout(250);
    await p.click(".run-movilidad");
    await p.waitForTimeout(300);
    await p.click(".mov-hoja [data-mov-empezar]");
    await avanzar(p, 3500);
    const antes = (await docs(p)).length;
    await p.goBack();
    await p.waitForTimeout(300);
    ok(!(await vis(p, ".mov-guia")) && (await docs(p)).length === antes, "volver atrás cierra la rutina sin guardarla");
    await p.evaluate(() => { location.hash = "#run-rutinas"; });
    await p.waitForTimeout(250);
    await p.click(".run-movilidad");
    await p.waitForTimeout(300);
    await p.goBack();
    await p.waitForTimeout(400);
    ok(!(await vis(p, ".mov-hoja")) && !(await p.evaluate(() => document.body.classList.contains("sheet-open"))), "y también cierra la vista previa");
    await p.evaluate(() => { location.hash = "#buscar"; });
    await p.waitForTimeout(400);
    await p.fill("#bus-q", "calentar");
    await avanzar(p, 500);
    ok(await p.$$eval('#panel-buscar a[href="#movilidad"], #panel-buscar [data-bus]', els => els.some(e => /Movilidad/.test(e.textContent))), "en el buscador, «calentar» encuentra Movilidad");
    ok(!p.errores.length, "sin errores de página");
    await p.context().close();

    console.log("\nQué conviene, según lo que hiciste");
    const casos = [
      ["ayer una carrera larga", SEM.estado("2026-11-05"), null, "Te conviene: ayer corriste 18 km", "Después de correr"],
      ["hoy en bici", SEM.estado("2026-11-05", { sinCarreraAyer: true }), { bicicleta: { b1: { date: "2026-11-05", distanciaM: 20500, duration: 60 } } }, "Te conviene: hoy hiciste 20,5 km en bici", "Después de correr"],
      ["nada especial", SEM.estado("2026-11-05", { sinCarreraAyer: true }), null, "", ""]
    ];
    for (const [que, estado, extra, texto, cual] of casos) {
      if (extra) Object.keys(extra).forEach(k => { estado.__SEED__[U + k] = extra[k]; });
      const q = await abrirCon(estado, { hash: "#movilidad", fecha: "2026-11-05T18:30:00-04:00" });
      await q.waitForTimeout(500);
      const t = await tx(q, "#mov-app .mov-conviene");
      const en = await q.$eval("#mov-app .mov-conviene", el => el.closest(".mov-rutina").querySelector("b").textContent).catch(() => "");
      ok(t === texto && en === cual, `${que}: ${t || "sin recomendación"}`);
      await q.context().close();
    }
  },

  // ---- Tamaños de pantalla, botones y contraste (claro y oscuro) ----
  async pantallas() {
    const st = () => { const s = SEM.estado("2026-11-05"); s.__SEED__[COL] = { a: ses("2026-11-02", "07:20"), b: ses("2026-11-04", "07:10", "despues-de-correr") }; return s; };
    await Promise.all([[320, 640, "light"], [402, 874, "light"], [402, 874, "dark"], [1280, 900, "light"]].map(async ([ancho, alto, esquema]) => {
      const donde = `${ancho} px ${esquema === "light" ? "claro" : "oscuro"}`;
      const p = await abrirCon(st(), { hash: "#ejercicio", fecha: "2026-11-05T18:30:00-04:00", ancho, alto, esquema });
      await p.waitForTimeout(500);
      const mirar = async (que, zona, botones) => {
        const fuera = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        const cortados = await p.$$eval(`${zona} b, ${zona} h3, ${zona} small, ${zona} p`, els => els.filter(e => e.getClientRects().length && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== "inline").map(e => e.textContent.trim().slice(0, 30)));
        const chicos = await p.$$eval(botones, els => els.filter(e => e.getClientRects().length && e.getBoundingClientRect().height < 43.5).map(e => `${e.textContent.trim().slice(0, 20)}:${Math.round(e.getBoundingClientRect().height)}`));
        ok(fuera <= 0 && !cortados.length && !chicos.length, `${donde}, ${que}: cabe, sin textos cortados y con botones de 44 px${fuera > 0 ? ` (se sale ${fuera})` : ""}${cortados.length ? ` (cortados: ${cortados.join(", ")})` : ""}${chicos.length ? ` (chicos: ${chicos.join(", ")})` : ""}`);
        // Solo lo de esta pantalla que cambió con D-192.
        const propios = await p.$$eval(`${zona}, #ej-hoy, #rut-hoy, #body-days-leyenda`, els => els.flatMap(e => [e, ...e.querySelectorAll("*")]).map(e => e.textContent.trim().slice(0, 40)).filter(Boolean));
        const malos = (await p.evaluate(auditarContraste)).filter(m => propios.some(t => t.startsWith(String(m.texto).trim().slice(0, 40))));
        ok(!malos.length, `${donde}, ${que}: contraste${malos.length ? ` (${JSON.stringify(malos.slice(0, 3))})` : ""}`);
      };
      await mirar("portada", "#panel-ejercicio .card-grid", "#panel-ejercicio .card-grid a, #ej-hoy button");
      const h3 = await p.$$eval("#panel-ejercicio .card-grid .card", cs => cs.map(c => { const r = c.getBoundingClientRect(), t = document.createRange(); t.selectNodeContents(c.querySelector("h3")); const x = t.getBoundingClientRect(); return x.left >= r.left + 4 && x.right <= r.right - 4; }));
      ok(h3.length === 2 && h3.every(Boolean) && (await p.$$eval("#panel-ejercicio .card-grid .card", cs => Math.abs(cs[0].getBoundingClientRect().top - cs[1].getBoundingClientRect().top) < 1)), `${donde}: las dos tarjetas, una al lado de la otra y con su título entero`);
      await p.evaluate(() => { location.hash = "#gimnasio"; });
      await p.waitForTimeout(350);
      await mirar("rutinas", "#mov-gym", "#mov-gym button, #mov-gym a, #rut-hoy button");
      await p.evaluate(() => { location.hash = "#movilidad"; });
      await p.waitForTimeout(350);
      await mirar("Movilidad", "#mov-app", "#mov-app button, #mov-app a, #panel-movilidad .back-link");
      if (ancho === 1280) ok((await p.$$eval("#nav-links a.active", els => els.map(e => e.textContent.trim()).join())) === "Ejercicio", "en la compu, el menú marca Ejercicio");
      await p.click('#mov-app [data-mov-rutina="despues-de-correr"]');
      await p.waitForTimeout(400);
      ok((await p.$eval(".mov-hoja .budget-sheet-panel", el => el.scrollWidth - el.clientWidth)) <= 0, `${donde}: la vista previa cabe`);
      const malos = (await p.evaluate(auditarContraste)).filter(m => /mov-/.test(JSON.stringify(m)));
      ok(!malos.length, `${donde}: y se lee bien${malos.length ? ` (${JSON.stringify(malos.slice(0, 3))})` : ""}`);
      const minis = await p.$$eval(".mov-hoja .mov-mini", bs => bs.map(b => { const r = b.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; }));
      ok(minis.length === 5 && minis.every(([w, h]) => w >= 100 && h >= 60), `${donde}: las fotos se tocan bien (${minis[0].join("×")})`);
      // El modo guiado, con su video: todo a la vista y sin encimarse.
      await p.click("[data-mov-empezar]");
      await p.context().clock.setFixedTime(new Date("2026-11-05T18:30:05-04:00"));   // pasó la cuenta 3-2-1
      await p.waitForTimeout(500);
      for (const n of [1, 2, 3]) {
        const m = await p.evaluate(() => {
          const c = s => { const e = document.querySelector(`.mov-guia ${s}`), r = e && e.getClientRects().length ? e.getBoundingClientRect() : null; return r && { a: r.top, b: r.bottom, l: r.left, r: r.right }; };
          const vid = c(".mov-vid"), barra = c(".mov-barra"), reloj = c(".mov-reloj"), txt = c(".mov-guia-txt"), nota = c(".mov-nota"), sig = c(".mov-sig-caja"), bot = c(".mov-guia-botones"), cu = document.querySelector(".mov-guia-cuerpo");
          const corta = [...document.querySelectorAll(".mov-guia .mov-ej, .mov-guia .mov-instr, .mov-guia .mov-nota")].filter(e => e.scrollWidth > e.clientWidth + 1).length;
          return { video: vid && vid.b - vid.a > 120, orden: vid.a >= barra.b && Math.min(reloj.a, txt.a) >= vid.b && nota.a >= Math.max(reloj.b, txt.b) - 1 && sig.a >= nota.b - 1, alcanza: cu.scrollHeight - cu.clientHeight, lados: reloj.r <= txt.l || txt.r <= reloj.l, botones: bot.b <= innerHeight, ancho: document.querySelector(".mov-guia").scrollWidth - innerWidth, corta };
        });
        ok(m.video && m.orden && m.lados && m.botones && m.ancho <= 0 && !m.corta && m.alcanza <= 2, `${donde}, movimiento ${n}: el video, los segundos, la instrucción y lo que sigue, todo a la vista${m.alcanza > 2 ? ` (faltan ${m.alcanza} px)` : ""}`);
        await p.click(g('[data-mov="saltar"]'));
        await p.waitForTimeout(120);
      }
      const peor = (await p.evaluate(auditarContraste)).filter(m => /mov-/.test(JSON.stringify(m)));
      ok(!peor.length, `${donde}: la rutina se lee bien${peor.length ? ` (${JSON.stringify(peor.slice(0, 3))})` : ""}`);
      await p.click(g('[data-mov="salir"]'));
      await p.waitForTimeout(150);
      await p.evaluate(() => { location.hash = "#ej-perfil"; });
      await p.waitForTimeout(700);
      await mirar("Perfil", "#ejc-anual", "#ejc-anual .ejc-compartir");
      ok(!p.errores.length, `${donde}: sin errores de página`);
      await p.context().close();
    }));
    // El modo guiado en el teléfono más angosto.
    const q = await abrirCon({ __SEED__: {} }, { hash: "#movilidad", ancho: 320, alto: 640, relojFalso: "2026-10-30T07:30:00-04:00" });
    await q.waitForTimeout(500);
    await q.click('#mov-app [data-mov-rutina="despues-de-correr"]');
    await q.waitForTimeout(300);
    await q.click("[data-mov-empezar]");
    await avanzar(q, 3100);
    for (let k = 0; k < 3; k++) { await q.click(g('[data-mov="saltar"]')); await q.waitForTimeout(40); }
    ok((await q.$eval(".mov-guia", el => el.scrollWidth - el.clientWidth)) <= 0, "el modo guiado (con el nombre más largo y la nota) cabe a lo ancho");
    ok(await q.$eval(g('[data-mov="pausa"]'), b => { const r = b.getBoundingClientRect(); return r.bottom <= innerHeight && r.height >= 44; }), "los botones quedan a la vista y miden al menos 44 px");
    await captura(q, "movilidad-320.png");
    ok(!q.errores.length, "sin errores de página");
    await q.context().close();
  }
};

(async () => {
  srv = await servidor();
  base = `http://localhost:${srv.address().port}`;
  browser = await chromium.launch();
  const cual = process.env.PARTE ? process.env.PARTE.split(",") : Object.keys(PARTES);
  for (const c of cual) {
    console.log(`\n— ${c}`);
    try { await PARTES[c](); } catch (e) { ok(false, `${c}: ${String(e && e.message).split("\n")[0]}`); }
  }
  await terminar(browser, srv);
})();
