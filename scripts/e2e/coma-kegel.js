// Ejercicios: los pesos aceptan la coma (D-188) y los Kegel no llevan peso
// (D-189). Se escribe tecla por tecla, como en el teléfono. Datos inventados.
// Uso: node scripts/e2e/coma-kegel.js [carpeta-para-capturas] (PARTE=coma)
// Partes: coma, campos, kegel, rutinas (sin PARTE, todas).
const { chromium, servidor, abrir, ok, captura: capturar, terminar, auditarContraste } = require("./comun.js");

const CAPTURAS = process.argv[2] || null;
const captura = (p, n) => capturar(p, CAPTURAS, n);
const ZONA = "America/La_Paz", FECHA = "2026-12-25T18:00:00-04:00";
const U = "users/test/";
const texto = (p, sel) => p.$eval(sel, el => el.innerText.replace(/\s+/g, " ").trim()).catch(() => "");
const valor = (p, sel) => p.$eval(sel, el => el.value).catch(() => null);
const docs = (p, col) => p.evaluate(c => [...window.__fakeStore.colMap(c).entries()].map(([id, d]) => Object.assign({ id }, d)), U + col);
const meta = (p, id) => p.evaluate(([c, x]) => window.__fakeStore.colMap(c).get(x) || null, [U + "meta", id]);
const ej = i => `#gym-active-exercises .gx-ej[data-ex-index="${i}"]`;
const kg = (i, s) => `${ej(i)} .gx-fila[data-set-index="${s}"] .set-kg`;
const reps = (i, s) => `${ej(i)} .gx-fila[data-set-index="${s}"] .set-reps`;
const ir = async (p, h, ms) => { await p.evaluate(x => { location.hash = x; }, h); await p.waitForTimeout(ms || 500); };
const columnas = (p, i) => p.$$eval(`${ej(i)} .set-row-header > span`, els => els.map(e => e.textContent.trim()).filter(Boolean).join(" | "));
const marcar = async (p, i, s) => { await p.click(`${ej(i)} .gx-fila[data-set-index="${s}"] .gx-check`); await p.waitForTimeout(150); };
const contraste = async (p, que) => { const m = await p.evaluate(auditarContraste); ok(!m.length, `${que} se lee bien${m.length ? `: ${m.slice(0, 2).map(x => `«${x.texto}» ${x.k}`).join(" · ")}` : ""}`); };
// Escribe como en el teclado del teléfono: una tecla a la vez. Devuelve lo que se fue viendo.
async function teclear(p, sel, t) {
  await p.click(sel);
  await p.$eval(sel, el => el.select());
  const visto = [];
  for (const c of t) { await p.keyboard.type(c); visto.push(await valor(p, sel)); }
  return visto;
}
const salir = p => p.evaluate(() => document.activeElement && document.activeElement.blur());
async function sinRangos(p) {
  for (let i = 0; i < 8; i++) {
    const b = await p.$(".rk-aviso-modal:not(.closing) [data-continuar]");
    if (b && await b.isVisible()) { await b.click(); await p.waitForTimeout(350); return; }
    await p.waitForTimeout(200);
  }
}
async function terminarEntreno(p) {
  await p.click("#gym-active-finish");
  await p.waitForTimeout(400);
  const b = await p.$("#gx-fin:not([hidden]) [data-gx-fin]");
  if (b && await b.isVisible()) { await b.click(); await p.waitForTimeout(400); }
}

const item = (nombre, exerciseId, mas) => Object.assign({ nombre, exerciseId: exerciseId || null, series: 3, repsMin: 10, repsMax: 15, peso: null, descansoSeg: 60, notas: "", incremento: null }, mas);
const rutina = (name, orden, items) => ({ name, orden, v: 2, items, exercises: items.map(x => x.nombre) });
const CURL = ["Curl de bíceps (Mancuerna)", "dumbbell-bicep-curl"], BANCA = ["Press de banca (Barra)", "barbell-bench-press-medium-grip"];

// Una rutina y un entreno de antes, cuando el Kegel se anotaba con 10 kg.
const conKegel = tipo => ({
  [U + "meta"]: { ejercicios_propios: { "propio-kegel": { nombre: "Kegel", alias: [], tipo, equipo: "otro", primarios: ["abdominales"], secundarios: [], factorPesoCorporal: tipo === "peso_corporal" ? 0.6 : 0, creado: 1 } } },
  [U + "rutinas"]: { r1: rutina("Casa", 0, [item("Kegel", "propio-kegel", { peso: 10, incremento: 2.5 }), item(BANCA[0], BANCA[1], { peso: 60 })]) },
  [U + "entrenamientos"]: { a: { date: "2026-12-20", name: "Casa", rutinaId: "r1", durationMin: 30, startedAt: Date.parse("2026-12-20T12:00:00-04:00"), prs: 0, exercises: [
    { name: "Kegel", exerciseId: "propio-kegel", sets: [{ kg: 10, reps: 12 }, { kg: 10, reps: 15 }, { kg: 10, reps: 12 }] },
    { name: BANCA[0], exerciseId: BANCA[1], sets: [{ kg: 60, reps: 10 }, { kg: 60, reps: 10 }, { kg: 60, reps: 10 }] }] } }
});
const SIN_PESO = /\bkg\b|\bpeso\b|lastre|asistencia/i;

(async () => {
  const srv = await servidor(), base = `http://localhost:${srv.address().port}`, browser = await chromium.launch(), consola = [];
  const abre = async (seed, o) => {
    const op = Object.assign({ hash: "#gimnasio", zona: ZONA, fecha: FECHA, idioma: "es-BO", ancho: 375, alto: 812 }, o);
    const p = await abrir(browser, base, Object.assign({ __SEED__: seed }, op.estado), op);
    p.on("console", m => { if ((m.type() === "error" || m.type() === "warning") && !/Failed to load resource|net::ERR|Service Worker registration blocked/.test(m.text())) consola.push(`${m.type()}: ${m.text()}`); });
    await p.waitForTimeout(700);
    return p;
  };

  const PARTES = {
    // ---------- La coma en el gimnasio ----------
    async coma() {
      for (const idioma of ["es-BO", "en-US"]) {
        console.log(`\nLa coma en los pesos del entreno (teléfono en ${idioma})`);
        const p = await abre({
          [U + "rutinas"]: { r1: rutina("Brazos", 0, [item(BANCA[0], BANCA[1], { peso: 42.5 }), item(CURL[0], CURL[1], { peso: 12.5 })]) },
          [U + "entrenamientos"]: { a: { date: "2026-12-20", name: "Otro", durationMin: 30, startedAt: 1, prs: 0, exercises: [{ name: CURL[0], exerciseId: CURL[1], sets: [{ kg: 12.5, reps: 10 }, { kg: 12.5, reps: 10 }] }] } }
        }, { idioma });
        await p.click('#gym-routines [data-rut-empezar="r1"]');
        await p.waitForTimeout(500);
        ok(await valor(p, kg(0, 0)) === "42,5", `el peso de la rutina se ve con coma (${await valor(p, kg(0, 0))})`);
        const visto = await teclear(p, kg(0, 0), "62,5");
        ok(visto.join(" → ") === "6 → 62 → 62, → 62,5", `al escribir «62,5» la coma entra (${visto.join(" → ")})`);
        const campo = await p.$eval(kg(0, 0), el => `${el.type} ${el.inputMode}`);
        ok(campo === "text decimal", `con el teclado de números con coma (${campo})`);
        ok(/Por lado \(62,5 kg\)/.test(await texto(p, `${ej(0)} .gx-discos`)), `los discos ya usan 62,5 (${await texto(p, `${ej(0)} .gx-discos`)})`);
        await teclear(p, reps(0, 0), "8");
        await marcar(p, 0, 0);
        ok(/^500 kg$/.test(await texto(p, "#gym-active-vol")), `el volumen también: 62,5 × 8 = 500 (${await texto(p, "#gym-active-vol")})`);
        // Punto, letras y una segunda coma.
        ok((await teclear(p, kg(0, 1), "57.5")).pop() === "57.5", "el punto también vale");
        await salir(p);
        ok(await valor(p, kg(0, 1)) === "57,5", `y al salir se ve con coma (${await valor(p, kg(0, 1))})`);
        ok((await teclear(p, kg(0, 2), "5a5,,2-5")).pop() === "55,25", `letras, signos y una segunda coma no entran (${await valor(p, kg(0, 2))})`);
        // Pegar un peso con su unidad y corregir en el medio.
        await p.$eval(kg(0, 2), el => el.select());
        await p.keyboard.insertText("40.5 kg");
        ok(await valor(p, kg(0, 2)) === "40,5", `pegar «40.5 kg» deja 40,5 (${await valor(p, kg(0, 2))})`);
        await p.$eval(kg(0, 2), el => el.setSelectionRange(1, 1));
        await p.keyboard.type("7");
        ok(await valor(p, kg(0, 2)) === "470,5" && await p.$eval(kg(0, 2), el => el.selectionStart) === 2, "corregir en el medio no mueve el cursor");
        await teclear(p, kg(0, 2), "55,");
        await salir(p);
        ok(await valor(p, kg(0, 2)) === "55", "«55,» sin nada después queda en 55");
        // Lo anterior y las flechas (computadora).
        ok(/12,5kg × 10/.test(await texto(p, `${ej(1)} .gx-fila[data-set-index="0"] .gx-ant`)), "«Anterior» con coma");
        await teclear(p, kg(1, 0), "9");
        await p.click(`${ej(1)} .gx-fila[data-set-index="0"] .gx-ant`);
        await p.waitForTimeout(150);
        ok(await valor(p, kg(1, 0)) === "12,5", "tocar «Anterior» copia 12,5");
        await p.click(kg(1, 0));
        await p.keyboard.press("ArrowUp");
        ok(await valor(p, kg(1, 0)) === "13", "en la computadora, la flecha ↑ suma 0,5");
        await p.keyboard.press("ArrowDown");
        await salir(p);
        if (idioma === "es-BO") await captura(p, "coma-entreno-375.png");
        // Se cierra la app a mitad del entreno: el borrador lo recuerda.
        await p.waitForTimeout(500);
        await p.reload();
        await p.waitForTimeout(1300);
        ok(await valor(p, kg(0, 0)) === "62,5" && await valor(p, kg(0, 1)) === "57,5" && await valor(p, kg(1, 0)) === "12,5", "al volver a abrir la app sigue con sus comas");
        await marcar(p, 1, 0);
        await terminarEntreno(p);
        const w = (await docs(p, "entrenamientos")).find(x => x.id !== "a");
        ok(w && w.exercises[0].sets[0].kg === 62.5 && w.exercises[1].sets[0].kg === 12.5, `se guarda 62,5 y 12,5 de verdad (${w && w.exercises.map(e => e.sets.map(s => `${s.kg}×${s.reps}`).join(" ")).join(" | ")})`);
        ok(!p.errores.length, "sin errores");
        await p.context().close();
      }
    },

    // ---------- La coma en los demás campos ----------
    async campos() {
      // Un peso que quedó mal por la coma perdida (22,5 → 225): Rangos lo avisa.
      console.log("\nUn peso mal anotado");
      const banca = (dia, ...sets) => ({ date: `2026-12-${dia}`, name: "Pecho", durationMin: 30, startedAt: Number(dia), prs: 0, exercises: [{ name: BANCA[0], exerciseId: BANCA[1], sets: sets.map(k => ({ kg: k, reps: 10 })) }] });
      const r = await abre({ [U + "entrenamientos"]: { a: banca("10", 42.5, 42.5), b: banca("14", 42.5, 42.5), c: banca("18", 42.5, 412.5) } }, { hash: "#ej-rangos" });
      await sinRangos(r);
      await r.evaluate(() => Rangos.abrirEjercicio("press_banca"));
      await r.waitForTimeout(500);
      const aviso = await texto(r, ".rk-aviso");
      ok(/Hay 1 serie que parece un error de registro/.test(aviso) && /412,5 kg × 10/.test(aviso), `Rangos lo marca, con coma (${aviso.slice(0, 150)})`);
      await r.context().close();

      console.log("\nLa coma en rutinas y ajustes del gimnasio");
      let p = await abre({ [U + "rutinas"]: { r1: rutina("Brazos", 0, [item(CURL[0], CURL[1], { peso: 12.5 })]) }, [U + "meta"]: { ajustes_ejercicio: { pesoCorporal: 82.5 } } });
      await p.click('#gym-routines [data-rut-menu="r1"]');
      await p.waitForTimeout(300);
      await p.click('#rut-menu [data-rut-accion="editar"]');
      await p.waitForTimeout(600);
      const peso = '#rut-items [data-rut-item="0"] [data-campo="peso"]';
      ok(await valor(p, peso) === "12,5", "editar una rutina: el peso se ve con coma");
      ok((await teclear(p, peso, "13,75")).join(" ") === "1 13 13, 13,7 13,75", "y se escribe con coma");
      await p.click("#rut-form button[type=submit]");
      await p.waitForTimeout(400);
      ok((await docs(p, "rutinas"))[0].items[0].peso === 13.75 && /13,75 kg/.test(await texto(p, "#gym-routines .rut-card-items")), "se guarda y se ve 13,75 kg");
      await p.click("#gym-home [data-ajustes-gym]");
      await p.waitForTimeout(400);
      await teclear(p, '.ejg-hoja [data-ejg="barra"]', "17,5");
      await teclear(p, '.ejg-hoja [data-ejg="mancuernas.paso"]', "1,25");
      await p.click('.ejg-hoja [data-ejg-disco="1.25"]');
      await p.waitForTimeout(150);
      ok(await valor(p, '.ejg-hoja [data-ejg="barra"]') === "17,5", "Ajustes del gimnasio: al tocar otra cosa, la barra sigue en 17,5");
      await captura(p, "coma-ajustes-gym-375.png");
      await p.click(".ejg-hoja [data-ejg-guardar]");
      await p.waitForTimeout(400);
      const eq = (await meta(p, "ajustes_ejercicio")).equipo.perfiles.gimnasio;
      ok(eq.barra === 17.5 && eq.mancuernas.paso === 1.25, `se guarda la barra de 17,5 y las mancuernas de a 1,25 (${eq.barra} · ${eq.mancuernas.paso})`);
      // Peso corporal: en Ajustes y en el pesaje.
      await ir(p, "#ejercicio");
      const mostrar = async sel => { await p.evaluate(s => { for (let x = document.querySelector(s); x; x = x.parentElement) { if (x.tagName === "DETAILS") x.open = true; if (x.tagName === "SECTION" && /^panel-/.test(x.id) && location.hash !== "#" + x.id.slice(6)) location.hash = "#" + x.id.slice(6); } }, sel); await p.waitForTimeout(500); };
      await mostrar("#aj-peso");
      ok(await valor(p, "#aj-peso") === "82,5", "tu peso corporal se ve 82,5");
      ok((await teclear(p, "#aj-peso", "81,3")).pop() === "81,3", "y se escribe con coma");
      await p.$eval("#ej-ajustes-form", f => f.requestSubmit());
      await p.waitForTimeout(300);
      const aj = await meta(p, "ajustes_ejercicio");
      ok(aj.pesoCorporal === 81.3 && aj.serieSecundaria === 0.5, "se guarda 81,3; lo demás de esa hoja queda igual");
      await mostrar("#pf-kg");
      await teclear(p, "#pf-kg", "80,9");
      await p.$eval("#pf-pesaje-form", f => f.requestSubmit());
      await p.waitForTimeout(300);
      ok(Object.values((await meta(p, "perfil_ejercicio")).pesajes)[0] === 80.9, "un pesaje de 80,9 también");
      // Minutos de cardio.
      await ir(p, "#gimnasio");
      await p.click("#gym-start-empty");
      await p.waitForTimeout(400);
      await p.fill("#gym-active-exercise-name", "Cinta");
      await p.waitForTimeout(250);
      await p.click(".ex-sugerencias:not([hidden]) .ex-sug");
      await p.waitForTimeout(350);
      if (await p.$(`${ej(0)} .ex-min`)) {
        await teclear(p, `${ej(0)} .ex-min`, "22,5");
        await p.click("#gym-active-finish");
        await p.waitForTimeout(500);
        ok((await docs(p, "entrenamientos"))[0].exercises[0].minutos === 22.5, "22,5 minutos de cardio se guardan bien");
      } else ok(false, `esperaba un cardio y salió ${await texto(p, ej(0))}`);
      ok(!p.errores.length, "sin errores");
      await p.context().close();

      console.log("\nLa coma en Running, Bicicleta, Hábitos y Finanzas");
      p = await abre({ [U + "running"]: {}, [U + "bicicleta"]: {}, [U + "habitos"]: { h1: { v: 2, name: "Tomar agua", emoji: "💧", tipo: "medible", meta: 2.5, unidad: "litros", freqType: "diario", days: [true, true, true, true, true, true, true], timeOfDay: "manana", dificultad: "facil", done: [], registros: {}, createdAt: 1, inicio: "2026-12-01", orden: 1 } } }, { hash: "#running" });
      const manual = async (hash, pre, hoja, abrirHoja) => {
        await ir(p, hash);
        await p.evaluate(s => { const b = document.querySelector(s); if (b) b.click(); }, abrirHoja);
        await p.waitForTimeout(500);
        await teclear(p, `#${pre}-duration`, "30");
        await teclear(p, `#${pre}-distance`, "0,0");
        await p.click(`#${pre}-form button[type=submit]`);
        await p.waitForTimeout(350);
        const col = pre === "running" ? "running" : "bicicleta";
        ok(!(await docs(p, col)).length && await p.isVisible(`#${hoja}`), `${col}: 0,0 km no se guarda y la hoja sigue abierta`);
        ok((await teclear(p, `#${pre}-distance`, "6,25")).pop() === "6,25", `${col}: la distancia se escribe con coma`);
        await p.click(`#${pre}-form button[type=submit]`);
        await p.waitForTimeout(600);
        const d = (await docs(p, col))[0];
        ok(d && d.distance === 6.25 && d.duration === 30 && !(await p.isVisible(`#${hoja}`)), `${col}: se guardan 6,25 km y se cierra la hoja`);
      };
      await manual("#running", "running", "run-manual-hoja", '[data-run-op="manual"]');
      await manual("#bicicleta", "cycling", "bici-manual-hoja", '[data-bici-op="manual"]');
      await ir(p, "#habitos", 900);
      await p.click('[data-abrir="h1"], [data-detalle="h1"], [data-hab="h1"]').catch(() => {});
      await p.waitForTimeout(500);
      const v = await p.$('[data-valor="h1"]');
      ok(!!v, "abre el día del hábito");
      if (v) {
        ok((await teclear(p, '[data-valor="h1"]', "1,5")).pop() === "1,5", "Hábitos: el valor del día con coma");
        await salir(p);
        await p.waitForTimeout(400);
        ok((await docs(p, "habitos"))[0].registros["2026-12-25"].v === 1.5, "se guarda 1,5 litros");
      }
      await ir(p, "#fin-ajustes", 900);
      ok((await teclear(p, "#fin-aj-reiva", "12,5")).pop() === "12,5", "Finanzas: el porcentaje de RE-IVA con coma");
      await salir(p);
      await teclear(p, "#fin-aj-hormiga", "25,5");
      await salir(p);
      await p.waitForTimeout(400);
      const fin = await p.evaluate(m => [...window.__fakeStore.colMap(m).values()].reduce((o, d) => Object.assign(o, "reivaPct" in d ? { iva: d.reivaPct } : {}, "umbralHormiga" in d ? { hor: d.umbralHormiga } : {}), {}), U + "meta");
      ok(fin.iva === 12.5 && fin.hor === 25.5, `se guardan 12,5 % y Bs 25,50 (${JSON.stringify(fin)})`);
      ok(!p.errores.length, "sin errores");
      await p.context().close();
    },

    // ---------- Kegel: el entreno, el historial y la ficha ----------
    async kegel() {
      for (const tipo of ["carga", "peso_corporal"]) {
        console.log(`\nUn Kegel que se había creado como «${tipo === "carga" ? "Con peso" : "Peso corporal"}»`);
        const p = await abre(conKegel(tipo));
        const tarjeta = await texto(p, "#gym-routines .rut-card-items li:first-child");
        ok(tarjeta === "Kegel 3 × 10-15 · descanso 1:00 min", `en la rutina, sin los 10 kg que tenía (${tarjeta})`);
        await p.click('#gym-routines [data-rut-empezar="r1"]');
        await p.waitForTimeout(500);
        ok(await columnas(p, 0) === "Serie | Anterior | REPS" && !(await p.$(`${ej(0)} .set-kg`)), `en el entreno solo hay repeticiones (${await columnas(p, 0)})`);
        ok(/KG/.test(await columnas(p, 1)) && await valor(p, kg(1, 0)) === "60", `el press sigue con su peso (${await columnas(p, 1)})`);
        const todo = await texto(p, ej(0));
        ok(!SIN_PESO.test(todo) && !(await p.$(`${ej(0)} .ex-modo, ${ej(0)} .gx-cal, ${ej(0)} .gx-discos`)), `ninguna palabra de peso en su tarjeta (${todo.slice(0, 110)}…)`);
        ok(await texto(p, `${ej(0)} .gx-porque`) === "Hoy 13 · 15 · 13 reps · la última vez 12 · 15 · 12 → +1 rep", `la sugerencia es de reps (${await texto(p, `${ej(0)} .gx-porque`)})`);
        ok(await texto(p, `${ej(0)} .gx-fila[data-set-index="0"] .gx-ant`) === "12 reps", "«Anterior» dice 12 reps, sin los 10 kg de la vez pasada");
        await marcar(p, 0, 0);
        ok(await valor(p, reps(0, 0)) === "13" && !(await p.$(`${ej(0)} .gx-rir`)) && await p.isVisible("#gx-barra"), "✓ pone las 13 reps y empieza el descanso");
        ok(await texto(p, "#gym-active-vol") === "0 kg" && await texto(p, "#gym-active-series") === "1", "cuenta la serie, sin sumar kg");
        await teclear(p, reps(0, 1), "20");
        await marcar(p, 0, 1);
        await p.click(`${ej(0)} .gx-agregar-serie`);
        await p.waitForTimeout(200);
        ok((await p.$$(`${ej(0)} .gx-fila`)).length === 4 && !(await p.$(`${ej(0)} .set-kg`)), "«Agregar serie» tampoco trae peso");
        if (tipo === "carga") { await p.$eval(ej(0), el => el.scrollIntoView()); await p.evaluate(() => scrollBy(0, -90)); await captura(p, "kegel-entreno-375.png"); }
        await marcar(p, 1, 0);
        ok(await texto(p, "#gym-active-vol") === "660 kg", `el volumen es solo el del press: 60 × 11 (${await texto(p, "#gym-active-vol")})`);
        await terminarEntreno(p);
        await p.waitForTimeout(400);
        const w = (await docs(p, "entrenamientos")).find(x => x.id !== "a");
        ok(w && JSON.stringify(w.exercises[0].sets) === JSON.stringify([{ kg: 0, reps: 13 }, { kg: 0, reps: 20 }]) && w.exercises[1].sets[0].kg === 60, `se guarda sin peso (${w && JSON.stringify(w.exercises[0].sets)})`);
        const resumen = await texto(p, ".ejr-hoja .muscle-sheet-panel");
        ok(!/Kegel[^.]*\bkg\b/.test(resumen), "el resumen no habla de kg del Kegel");
        await p.click(".ejr-hoja .ejr-listo");
        await sinRangos(p);

        // Lo anterior, que se guardó con 10 kg.
        await ir(p, "#ej-perfil", 900);
        const vieja = await p.$$eval("#ejp-historial .ejf-card", els => els.map(e => e.innerText.replace(/\s+/g, " ")).find(t => /20 dic|Hace 5 días/i.test(t)) || "");
        ok(/3 series · Kegel Mejor: 15 reps/.test(vieja) && /Volumen 1\.800 kg/.test(vieja), `tu historial de antes también sin peso, y el volumen es solo el del press (${vieja.slice(0, 150)})`);
        await p.evaluate(() => { const c = [...document.querySelectorAll("#ejp-historial .ejf-card")].find(e => /Hace 5 días|20 dic/i.test(e.innerText)); c.querySelector("[data-ej-abrir]").click(); });
        await p.waitForTimeout(400);
        const det = await texto(p, "#ejs-cuerpo .ejs-ej:first-of-type");
        ok(/^Kegel 1 12 reps 2 15 reps 3 12 reps$/.test(det), `el detalle: solo reps (${det})`);
        await captura(p, `kegel-detalle-${tipo}-375.png`);
        ok((await docs(p, "entrenamientos")).find(x => x.id === "a").exercises[0].sets[0].kg === 10, "lo guardado no se tocó: solo se deja de mostrar");
        const resp = await meta(p, "respaldo_entrenamientos_2026-12-25");
        ok(resp && resp.entrenamientos.find(x => x.id === "a").exercises[0].sets[0].kg === 10, "y el respaldo guarda todo tal como estaba");
        // La ficha del ejercicio.
        await p.click('#ejs-cuerpo [data-ficha="propio-kegel"]');
        await p.waitForTimeout(500);
        ok(/Solo reps/.test(await texto(p, ".ejf-hoja .muscle-sheet-period")), `su ficha dice «Solo reps» (${await texto(p, ".ejf-hoja .muscle-sheet-period")})`);
        await p.click('.ejf-hoja [data-ejf-tab="historial"]');
        await p.waitForTimeout(250);
        const hist = await texto(p, ".ejf-hoja .ejf-panel");
        ok(/Más reps 20/.test(hist) && /Reps por sesión/.test(hist) && /2 series: 13 · 20 reps/.test(hist) && !SIN_PESO.test(hist) && !/1RM/.test(hist), `historial en reps, sin kg ni 1RM (${hist.slice(0, 160)}…)`);
        if (tipo === "carga") await captura(p, "kegel-ficha-375.png");
        await p.click('.ejf-hoja [data-ejf-tab="records"]');
        await p.waitForTimeout(250);
        ok(/^Más reps seguidas 20$/.test(await texto(p, ".ejf-hoja .ejf-panel")), "récord: más reps seguidas");
        await p.click(".ejf-hoja .muscle-sheet-close");
        await p.waitForTimeout(350);
        // Editar el de antes.
        await p.click("#ejs-editar");
        await p.waitForTimeout(600);
        ok(await columnas(p, 0) === "Serie | Anterior | REPS" && await valor(p, reps(0, 1)) === "15", "editar un entreno viejo: solo reps");
        await teclear(p, reps(0, 1), "16");
        await p.click("#gym-active-finish");
        await p.waitForTimeout(500);
        const a = (await docs(p, "entrenamientos")).find(x => x.id === "a");
        ok(a.exercises[0].sets[1].reps === 16 && a.exercises[1].sets[0].kg === 60 && !(a.prs > 0), "se guarda el cambio, el press queda igual y no inventa un récord");
        ok(!p.errores.length, "sin errores");
        await p.context().close();
      }

      console.log("\nKegel escrito a mano, en segundos y a medio entrenar");
      const libre = conKegel("isometrico");
      libre[U + "rutinas"].r1.items[1] = item("Kegel lento", null, { peso: 8 });
      const p = await abre(libre);
      await p.click('#gym-routines [data-rut-empezar="r1"]');
      await p.waitForTimeout(500);
      ok(await columnas(p, 0) === "Serie | Anterior | SEG", `el que se creó en segundos sigue en segundos (${await columnas(p, 0)})`);
      ok(await columnas(p, 1) === "Serie | Anterior | REPS" && !SIN_PESO.test(await texto(p, ej(1))), `uno escrito a mano, sin ficha: solo reps (${await columnas(p, 1)})`);
      ok(!p.errores.length, "sin errores");
      await p.context().close();
      // Un entreno empezado antes de este cambio, con el Kegel en kg.
      const viejo = { guardado: Date.parse(FECHA) - 60000, entreno: { name: "Casa", startedAt: Date.parse(FECHA) - 600000, date: "2026-12-25", editingId: null, exercises: [
        { name: "Kegel", exerciseId: "propio-kegel", tipo: "carga", descansoSeg: 60, rpe: "", notas: "", minutos: "", porque: "Hoy 3 × 10 con 12,5 kg", sugerencia: { tipo: "subir", kg: 12.5, reps: [10], texto: "Sube a 12,5 kg", motivo: "" },
          objetivo: { series: 3, repsMin: 10, repsMax: 15, peso: 10, descansoSeg: 60, notas: "", incremento: 2.5 }, sets: [{ kg: 12.5, reps: 11, hecha: true }, { kg: 12.5, reps: "", meta: 10, pre: true }] }] } };
      const q = await abre(conKegel("carga"), { estado: { "manolo.entreno.borrador.test": viejo } });
      ok(await q.isVisible("#gym-active") && await columnas(q, 0) === "Serie | Anterior | REPS" && await valor(q, reps(0, 0)) === "11" && !SIN_PESO.test(await texto(q, ej(0))), `sigue donde estaba, ya sin kg (${(await texto(q, ej(0))).slice(0, 90)}…)`);
      ok(!q.errores.length, "sin errores");
      await q.context().close();
    },

    // ---------- Kegel: crear, rutinas, importar y Feed ----------
    async rutinas() {
      console.log("\nCrear un Kegel desde el entreno");
      let p = await abre({ [U + "rutinas"]: { r1: rutina("Brazos", 0, [item(CURL[0], CURL[1], { peso: 12.5 })]) } });
      await p.click("#gym-start-empty");
      await p.waitForTimeout(400);
      await p.fill("#gym-active-exercise-name", "Kegel");
      await p.press("#gym-active-exercise-name", "Enter");
      await p.waitForTimeout(500);
      const T = "#ex-creator-tipo";
      const estado = () => p.$eval(T, s => ({ v: s.value, t: s.selectedOptions[0].textContent, no: [...s.options].filter(o => o.disabled).map(o => o.textContent).join(", ") }));
      let e = await estado();
      ok(e.v === "reps" && e.t === "Solo reps" && e.no === "Con peso, Peso corporal", `el tipo ya viene en «${e.t}» y no deja elegir los que llevan peso (${e.no})`);
      await captura(p, "kegel-crear-375.png");
      await p.selectOption(T, "isometrico");
      await p.fill("#ex-creator-nombre", "Curl raro");
      e = await estado();
      ok(e.v === "isometrico" && !e.no, "con otro nombre se puede elegir cualquiera");
      await p.selectOption(T, "peso_corporal");
      ok((await teclear(p, "#ex-creator-factor", "0,65")).pop() === "0,65", "la parte de tu peso, con coma");
      await p.fill("#ex-creator-nombre", "Kegel");
      e = await estado();
      ok(e.v === "reps" && !(await p.isVisible("#ex-creator-factor-wrap")), "al volver a llamarse Kegel, otra vez solo reps");
      await p.fill("#ex-creator-nombre", "Curl raro");
      ok((await estado()).v === "peso_corporal" && await p.isVisible("#ex-creator-factor-wrap"), "y con otro nombre vuelve lo que habías elegido");
      await p.fill("#ex-creator-nombre", "Kegel");
      await p.evaluate(() => document.querySelector('.ex-creator .mz[data-muscle="abdominales"]').dispatchEvent(new MouseEvent("click", { bubbles: true })));
      await p.click(".ex-creator button[type=submit]");
      await p.waitForTimeout(600);
      const propios = Object.values(await meta(p, "ejercicios_propios"));
      ok(propios.length === 1 && propios[0].tipo === "reps" && propios[0].nombre === "Kegel", `se guarda como solo reps (${propios[0] && propios[0].tipo})`);
      ok(await columnas(p, 0) === "Serie | Anterior | REPS", "y entra al entreno solo con repeticiones");
      await p.click("#gym-active-discard");
      await p.waitForTimeout(400);

      console.log("\nKegel en el editor de rutinas");
      await p.click('#gym-routines [data-rut-menu="r1"]');
      await p.waitForTimeout(300);
      await p.click('#rut-menu [data-rut-accion="editar"]');
      await p.waitForTimeout(600);
      const fila = i => `#rut-items [data-rut-item="${i}"]`;
      const ve = async (i, c) => p.isVisible(`${fila(i)} [data-campo="${c}"]`);
      ok(await ve(0, "peso") && await ve(0, "incremento"), "el curl tiene «Peso (kg)» y «Subida de peso»");
      await p.click("#rut-agregar");
      await p.waitForTimeout(300);
      await p.click(`${fila(1)} .rut-in-nombre`);
      await p.keyboard.type("Kege");
      ok(await ve(1, "peso"), "mientras no dice Kegel, el peso está");
      await p.keyboard.type("l");
      ok(!(await ve(1, "peso")) && !(await ve(1, "incremento")) && await ve(1, "repsMax") && await ve(1, "descansoSeg"), "apenas dice «Kegel» se van «Peso» y «Subida de peso»");
      const fil = await p.$$eval(`${fila(1)} .rut-item-nums label, ${fila(1)} .rut-item-sel label`, els => els.filter(x => x.offsetParent).map(x => { const r = x.getBoundingClientRect(); return [Math.round(r.top), Math.round(r.width)]; }));
      ok(fil.length === 5 && new Set(fil.slice(0, 3).map(x => x[0])).size === 1 && new Set(fil.slice(3).map(x => x[0])).size === 1, "lo demás ocupa el lugar, en dos filas parejas");
      await p.$eval(fila(1), el => el.scrollIntoView({ block: "center" }));
      await salir(p);
      await p.waitForTimeout(250);
      await captura(p, "kegel-rutina-375.png");
      await contraste(p, "el editor");
      // Poner peso y después decir que es un Kegel: no se guarda.
      await p.click("#rut-agregar");
      await p.waitForTimeout(300);
      await p.fill(`${fila(2)} .rut-in-nombre`, "Algo mío");
      await salir(p);          // se cierra la lista de sugerencias
      await p.waitForTimeout(250);
      await teclear(p, `${fila(2)} [data-campo="peso"]`, "7,5");
      await p.selectOption(`${fila(2)} [data-campo="incremento"]`, "2.5");
      await p.fill(`${fila(2)} .rut-in-nombre`, "Kegel rápido");
      ok(!(await ve(2, "peso")), "también si ya le habías puesto un peso");
      await p.fill(`${fila(2)} .rut-in-nombre`, "Algo mío");
      ok(await ve(2, "peso") && await valor(p, `${fila(2)} [data-campo="peso"]`) === "7,5", "si no era un Kegel, el peso vuelve");
      await p.fill(`${fila(2)} .rut-in-nombre`, "Kegel rápido");
      await p.click("#rut-form button[type=submit]");
      await p.waitForTimeout(500);
      const r = (await docs(p, "rutinas")).find(x => x.id === "r1").items;
      ok(r.length === 3 && r[0].peso === 12.5 && r[1].peso === null && r[2].nombre === "Kegel rápido" && r[2].peso === null && r[2].incremento === null, `se guardan sin peso y el curl con el suyo (${r.map(x => `${x.nombre}: ${x.peso}`).join(" · ")})`);

      console.log("\nImportar una rutina con un Kegel");
      await p.click("#rut-importar");
      await p.waitForTimeout(700);
      await p.setInputFiles("#imp-archivo", { name: "casa.csv", mimeType: "text/csv", buffer: Buffer.from("Rutina;Ejercicio;Series;Reps;Peso;Descanso\nCasa;Kegel;3;15;5;60\nCasa;Curl de bíceps (Mancuerna);3;10;12,5;90\n") });
      await p.waitForTimeout(700);
      const imp = i => `#imp-hoja [data-imp-i="${i}"] [data-imp-campo="peso"]`;
      ok(!(await p.isVisible(imp(0))) && await p.isVisible(imp(1)) && await valor(p, imp(1)) === "12,5", "en la vista previa el Kegel no tiene peso y el curl sí (12,5)");
      ok((await teclear(p, imp(1), "13,5")).pop() === "13,5", "y ahí también se escribe con coma");
      await p.click("#imp-guardar");
      await p.waitForTimeout(500);
      const casa = (await docs(p, "rutinas")).find(x => x.name === "Casa");
      ok(casa && casa.items[0].peso === null && casa.items[1].peso === 13.5, "se guarda así");
      ok(!p.errores.length, "sin errores");
      await p.context().close();

      console.log("\nKegel en el Feed y en el mapa de músculos");
      const post = { uid: "otro", nombre: "Alguien", entrenoId: "z", fecha: "2026-12-24", creado: 1, rutina: "Casa", duracionMin: 20, volumen: 0, series: 2, reps: 27, likes: [], nComentarios: 0, ejercicios: [{ nombre: "Kegel", sets: [{ kg: 10, reps: 12 }, { kg: 5, reps: 15 }] }] };
      p = await abre(Object.assign(conKegel("carga"), { feed: { otro_z: post } }), { hash: "#ej-feed" });
      await p.waitForTimeout(600);
      const card = await texto(p, "#ejf-lista .ejf-card");
      ok(/2 series · Kegel Mejor: 15 reps/.test(card), `una publicación con kg se ve en reps (${card.slice(0, 120)})`);
      await p.click("#ejf-lista [data-ej-usuario]");
      await p.waitForTimeout(500);
      ok(/Kegel 1 vez · Ayer 15 reps/.test(await texto(p, "#eju-cuerpo")), "y en sus récords también");
      const m = await p.evaluate(() => { const d = MuscleEngine.calcularMusculos(EjercicioDatos.estado.datos.entradas, EjercicioDatos.config()); return { s: d.abdominales.series, v: d.abdominales.volumen }; });
      ok(m.s === 3 && m.v === 0, `el mapa cuenta sus 3 series, sin kg (${JSON.stringify(m)})`);
      ok(!p.errores.length, "sin errores");
      await p.context().close();
    }
  };

  const cuales = process.env.PARTE ? process.env.PARTE.split(",") : Object.keys(PARTES);
  for (const n of cuales) {
    if (!PARTES[n]) { ok(false, `no existe la parte ${n}`); continue; }
    try { await PARTES[n](); } catch (e) { ok(false, `${n}: ${e.message.split("\n").slice(0, 3).join(" ")}`); }
  }
  ok(!consola.length, `consola sin avisos${consola.length ? `: ${consola.slice(0, 3).join(" | ")}` : ""}`);
  await terminar(browser, srv);
})();
