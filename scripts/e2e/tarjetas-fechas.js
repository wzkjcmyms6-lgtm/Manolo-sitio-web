// Tarjetas de crédito: la fecha en que se debita cada pago recurrente (D-186:
// ese día se anota solo, una vez, y borrarlo lo salta) y el mínimo para que
// siga vigente (D-187). Datos inventados.
// Uso: node scripts/e2e/tarjetas-fechas.js [carpeta-para-capturas] (PARTE=fecha)
// Partes: fecha, solo, minimo, recurrentes (sin PARTE, todas).
const { chromium, servidor, abrir, ok, captura: capturar, terminar, auditarContraste } = require("./comun.js");

const CAPTURAS = process.argv[2] || null;
const captura = (p, n) => capturar(p, CAPTURAS, n);
const ZONA = "America/La_Paz", META = "users/test/meta", MOVS = "users/test/finanzas";
const HOY = "2026-12-24T10:00:00-04:00";   // la Visa se paga el 29: en 5 días
const VISA = "tc_visa", MASTER = "tc_master";
const texto = (p, sel) => p.$eval(sel, el => el.innerText.replace(/\s+/g, " ").trim()).catch(() => "");
const doc = (p, id) => p.evaluate(([m, x]) => window.__fakeStore.colMap(m).get(x) || null, [META, id]);
const tarjeta = async (p, id) => (await doc(p, "finanzas_tarjetas")).list.find(t => t.id === (id || VISA));
const movs = p => p.evaluate(c => [...window.__fakeStore.colMap(c)].map(([id, d]) => Object.assign({ id }, d)), MOVS);
const solos = async p => (await movs(p)).filter(m => m.auto).map(m => `${m.date} ${m.desc} ${m.amount}`).sort();
const ir = async (p, h) => { await p.evaluate(x => { location.hash = x; }, h); await p.waitForTimeout(450); };
const sel = (id, sub) => `#fin-tarjetas [data-tc="${id}"] ${sub || ""}`;
const sinAviso = p => p.evaluate(() => { const t = document.getElementById("undo-toast"); if (t) t.hidden = true; });
const espera = (p, fn, arg) => p.waitForFunction(fn, arg, { timeout: 6000 }).then(() => true, () => false);
const contraste = async (p, que) => { const m = await p.evaluate(auditarContraste); ok(!m.length, `${que} se lee bien${m.length ? `: ${m.slice(0, 2).map(x => `«${x.texto}» ${x.k}`).join(" · ")}` : ""}`); };
const tocables = async (p, donde, que) => {
  const chicos = await p.$$eval(`${donde} button, ${donde} input, ${donde} select`, els => els.filter(e => e.offsetParent && e.type !== "checkbox").map(e => ({ t: (e.textContent || e.name || "").trim().slice(0, 20), h: Math.round(e.getBoundingClientRect().height) })).filter(x => x.h < 44));
  ok(!chicos.length, `${que}: todo se toca bien (44 px)${chicos.length ? `: ${JSON.stringify(chicos)}` : ""}`);
};
const cabe = async (p, donde, que) => ok(await p.$eval(donde, f => f.scrollWidth <= f.clientWidth + 1), `${que} no se sale a lo ancho`);

const cargos = mas => [Object.assign({ id: "seg", nombre: "Seguro de desgravamen", montoCent: 3450, monto: 34.5 }, (mas || {}).seg), Object.assign({ id: "man", nombre: "Mantenimiento", montoCent: 3000, monto: 30 }, (mas || {}).man)];
const visa = mas => Object.assign({ id: VISA, nombre: "Visa BNB", limiteCent: 500000, limite: 5000, diaPago: 29, color: "#e05656", creado: 1, cargos: cargos(), cargosActualizado: 1 }, mas);
const master = { id: MASTER, nombre: "Master", limiteCent: 200000, limite: 2000, diaPago: 10, color: "#4d9de0", creado: 2, minimoPct: 10 };
const rec = mas => Object.assign({ id: "rec_net", nombre: "Netflix", type: "gasto", category: "suscripciones", payment: "credito", tarjetaId: VISA, montoCent: 4500, amount: 45, frecuencia: "mensual", inicio: "2026-10-27", activo: true, omitidos: [], creado: 1 }, mas);
const GASTOS = {
  sueldo: { date: "2026-12-01", type: "ingreso", category: "salario", payment: "debito", amount: 7000, createdAt: 1 },
  g1: { date: "2026-12-02", type: "gasto", category: "comida", payment: "credito", amount: 1215, tarjetaId: VISA, desc: "Supermercado", createdAt: 2 }
};
const semilla = (tarjetas, recs, mas) => ({ [META]: { finanzas_tarjetas: { list: tarjetas }, finanzas_recurrentes: { list: recs || [] } }, [MOVS]: Object.assign({}, GASTOS, mas) });

(async () => {
  const srv = await servidor(), base = `http://localhost:${srv.address().port}`, browser = await chromium.launch(), consola = [];
  const abre = async (seed, o) => {
    const op = Object.assign({ hash: "#fin-tarjetas", zona: ZONA, fecha: HOY, ancho: 375, alto: 812 }, o);
    const p = await abrir(browser, base, Object.assign({ __SEED__: seed }, op.estado), op);
    p.on("console", m => { if ((m.type() === "error" || m.type() === "warning") && !/Failed to load resource|net::ERR|Service Worker registration blocked/.test(m.text())) consola.push(`${m.type()}: ${m.text()}`); });
    await p.waitForTimeout(500);
    return p;
  };

  const PARTES = {
    async fecha() {
      console.log("\nPonerle la fecha a los pagos recurrentes de la tarjeta");
      const p = await abre(semilla([visa()]));
      const caja = await texto(p, sel(VISA, ".fin-tc-rec"));
      ok(/^Pagos recurrentes Poner fecha Seguro de desgravamen Bs\s?34,50 Poner fecha Mantenimiento Bs\s?30 Pon la fecha en que se debita: ese día se anota solo, todos los meses\.$/.test(caja), `en la tarjeta, sus pagos recurrentes piden la fecha (${caja.slice(0, 80)}…)`);
      await captura(p, "fechas-poner-375.png");
      await p.click(sel(VISA, '[data-tc-fecha][data-cargo="1"]'));
      await p.waitForTimeout(650);
      const foco = await p.evaluate(() => { const a = document.activeElement, r = a.getBoundingClientRect(); return { n: a.name, seVe: r.top > 90 && r.bottom < innerHeight - 90, marca: a.closest(".fin-tc-cargo").classList.contains("is-aqui") }; });
      ok(foco.n === "cargoDia1" && foco.seVe && foco.marca, "«Poner fecha» abre la tarjeta justo en ese pago, marcado");
      const op = await p.$$eval('#tc-form [name="cargoDia1"] option', o => [o.length, o[0].textContent, o[28].textContent]);
      ok(op[0] === 32 && op[1] === "¿Qué día se debita?" && op[2] === "Se debita el 28", "«¿Qué día se debita?», del 1 al 31");
      ok(/Con la fecha en que se debita, ese día se anota solo, todos los meses\./.test(await texto(p, "#tc-cargos-ayuda")), "explica para qué sirve");
      await p.selectOption('#tc-form [name="cargoDia1"]', "28");
      await p.selectOption('#tc-form [name="cargoDia0"]', "5");
      await contraste(p, "el formulario");
      await tocables(p, "#tc-sheet", "el formulario");
      await cabe(p, "#tc-sheet .budget-sheet-panel", "el formulario");
      await captura(p, "fechas-form-375.png");
      await p.click("#tc-guardar");
      await p.waitForTimeout(600);
      const t = await tarjeta(p);
      ok(JSON.stringify(t.cargos.map(c => [c.id, c.nombre, c.montoCent, c.monto, c.dia, c.desde])) === JSON.stringify([["seg", "Seguro de desgravamen", 3450, 34.5, 5, "2026-12-24"], ["man", "Mantenimiento", 3000, 30, 28, "2026-12-24"]]) && t.creado === 1, "se guarda el día de cada uno (y desde cuándo), sin tocar lo demás");
      ok(/«Visa BNB» guardada · seguros y mantenimiento: Bs\s?64,50 al mes, se anotan solos en su fecha/.test(await texto(p, "#undo-toast")), "el aviso lo dice");
      ok(/^Pagos recurrentes 28 dic Mantenimiento Bs\s?30 5 ene Seguro de desgravamen Bs\s?34,50 Se anotan solos en su fecha\.$/.test(await texto(p, sel(VISA, ".fin-tc-rec"))), "en la tarjeta: 28 dic y 5 ene, el más próximo primero");
      ok(/Para no pagar intereses: Bs\s?1\.279,50/.test(await texto(p, sel(VISA, ".fin-tc-pago"))) && !(await solos(p)).length, "lo que pagas no cambia y todavía no se anotó nada");
      await captura(p, "fechas-tarjeta-375.png");

      console.log("\nEn el detalle: cuándo se debita y agregar otros");
      await sinAviso(p);
      await p.click(sel(VISA, ".fin-tc-pago"));
      await p.waitForTimeout(500);
      const det = await texto(p, "#tcd-cuerpo");
      ok(/Mantenimiento Se debita el 28 dic Bs\s?30/.test(det) && /Seguro de desgravamen Se debitó el 5 dic · toca para anotarlo Bs\s?34,50/.test(det), "el que viene, con su fecha; el que ya pasó antes de ponerla, se puede anotar con un toque");
      ok(/Pagos recurrentes de esta tarjeta Mantenimiento El 28 de cada mes · próximo: 28 dic Bs\s?30 Seguro de desgravamen El 5 de cada mes · próximo: 5 ene/.test(det), "y todos sus pagos recurrentes, con el día y el próximo");
      await contraste(p, "el detalle");
      await tocables(p, "#tcd-sheet", "el detalle");
      await p.click('[data-tcd-anotar="seg"]');
      await p.waitForTimeout(500);
      const s5 = (await movs(p)).find(m => m.cargoId === "seg");
      ok(s5 && s5.date === "2026-12-05" && s5.cargoCiclo === "2026-12-29" && s5.amount === 34.5 && !("auto" in s5), "un toque: queda anotado el 5 dic");
      ok(/«Seguro de desgravamen» anotado el 5 dic/.test(await texto(p, "#undo-toast")) && /Debes Bs\s?1\.249,50/.test(await texto(p, sel(VISA))) && /Para no pagar intereses: Bs\s?1\.279,50 .*Lo que gastaste \(Bs\s?1\.215\) \+ seguros y mantenimiento \(Bs\s?64,50\)/.test(await texto(p, sel(VISA, ".fin-tc-pago"))), "sube lo que debes, pero lo que pagas no cambia");
      await p.click("#undo-toast .undo-toast-btn");
      await p.waitForTimeout(350);
      ok(!(await movs(p)).some(m => m.cargoId), "«Deshacer» lo quita");
      await p.click(sel(VISA, ".fin-tc-pago"));
      await p.waitForTimeout(450);
      await p.click("[data-tcd-rec-nuevo]");
      await p.waitForTimeout(550);
      ok(await p.$eval("#rec-sheet", s => !s.hidden) && (await p.$eval('#rec-form [name="payment"]', s => s.options[s.selectedIndex].text)) === "Visa BNB" && /¿Cuándo se debita\?/.test(await texto(p, "#rec-form")), "«Agregar otro»: pago recurrente ya con la Visa y «¿Cuándo se debita?»");
      ok(await p.$eval('#rec-form [name="auto"]', c => c.checked) && /Anotarlo solo ?Ese día se anota sin preguntarte\./.test(await texto(p, "#rec-form .rec-auto")), "con tarjeta, «Anotarlo solo» viene prendido");
      await p.fill('#rec-form [name="nombre"]', "Netflix");
      await p.fill('#rec-form [name="monto"]', "45");
      await p.selectOption('#rec-form [name="category"]', "suscripciones");
      await p.fill('#rec-form [name="inicio"]', "2027-01-02");
      await p.waitForTimeout(200);
      ok(/Cada mes, el día 2 · próximo: 2 ene\./.test(await texto(p, "#rec-form")) && (await p.$eval('#rec-form [name="nombre"]', i => i.value)) === "Netflix", "dice cada cuándo y el próximo (lo escrito se conserva)");
      await contraste(p, "el pago recurrente");
      await p.click("#rec-guardar");
      await p.waitForTimeout(500);
      const r = (await doc(p, "finanzas_recurrentes")).list[0];
      ok(r.nombre === "Netflix" && r.auto === true && r.autoDesde === "2026-12-24" && r.tarjetaId === VISA && r.inicio === "2027-01-02" && r.montoCent === 4500, "se guarda con su fecha y que se anota solo");
      ok(/«Netflix» guardado: cada mes, el día 2, se anota solo\./.test(await texto(p, "#undo-toast")) && /28 dic Mantenimiento .* 2 ene Netflix Bs\s?45 5 ene Seguro/.test(await texto(p, sel(VISA, ".fin-tc-rec"))), "y aparece en la tarjeta, en orden");
      await sinAviso(p);
      await p.click(sel(VISA, ".fin-tc-pago"));
      await p.waitForTimeout(450);
      await p.click("[data-tcd-cargo-nuevo]");
      await p.waitForTimeout(650);
      ok((await p.$$eval("#tc-form .fin-tc-cargo", f => f.length)) === 3 && await p.evaluate(() => document.activeElement.name === "cargoNombre2"), "«Agregar seguro o mantenimiento»: una fila nueva, con el cursor ahí");
      await p.click("#tc-sheet .budget-sheet-close");
      await p.waitForTimeout(400);

      console.log("\nQuitar la fecha, y todo a 320 px");
      await p.click(sel(VISA, "[data-tc-editar]"));
      await p.waitForTimeout(500);
      ok((await p.$eval('#tc-form [name="cargoDia0"]', s => s.value)) === "5", "al editar, muestra el día guardado");
      await p.selectOption('#tc-form [name="cargoDia0"]', "");
      await p.click("#tc-guardar");
      await p.waitForTimeout(500);
      const c0 = (await tarjeta(p)).cargos[0];
      ok(!("dia" in c0) && !("desde" in c0) && /^Pagos recurrentes Poner fecha Seguro/.test(await texto(p, sel(VISA, ".fin-tc-rec"))), "sin fecha vuelve a anotarse al pagar");
      const chica = await abre(semilla([visa({ minimoPct: 10, cargos: cargos({ seg: { dia: 5, desde: "2026-12-24" } }) }), master], [rec()]), { ancho: 320, alto: 640 });
      ok(await chica.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "a 320 px la pantalla no se mueve de lado");
      await chica.click(sel(VISA, "[data-tc-editar]"));
      await chica.waitForTimeout(500);
      await cabe(chica, "#tc-sheet .budget-sheet-panel", "a 320 px el formulario");
      ok(await chica.$$eval("#tc-form .fin-tc-cargo select", s => s.every(x => x.getBoundingClientRect().width >= 150)), "y la fecha se lee entera");
      await captura(chica, "fechas-form-320.png");
      ok(!p.errores.length && !chica.errores.length, "sin errores");
    },

    async solo() {
      console.log("\nEn su fecha se anota solo, una sola vez");
      const conFecha = visa({ cargos: cargos({ seg: { dia: 5, desde: "2026-12-01" }, man: { dia: 28, desde: "2026-12-01" } }), cargosCategoria: "otros" });
      const seed = semilla([conFecha], [rec({ auto: true, autoDesde: "2026-12-01", inicio: "2026-12-27" }), rec({ id: "rec_alq", nombre: "Alquiler", category: "vivienda", payment: "debito", tarjetaId: undefined, montoCent: 280000, amount: 2800, inicio: "2026-11-20", omitidos: ["2026-11-20"] })]);
      const p = await abre(seed, { fecha: "2026-12-28T09:00:00-04:00", hash: "#fin-movimientos", estado: { __SIN_SERVIDOR__: "1" } });
      await p.waitForTimeout(2300);
      ok(!(await solos(p)).length, "sin internet (solo lo guardado en el teléfono): no anota nada todavía");
      await p.evaluate(() => window.__fakeStore.servidor(true));
      ok(await espera(p, c => [...window.__fakeStore.colMap(c).values()].filter(m => m.auto).length === 3, MOVS), "con los datos del servidor, anota los que ya llegaron");
      ok(JSON.stringify(await solos(p)) === JSON.stringify(["2026-12-05 Seguro de desgravamen 34.5", "2026-12-27 Netflix 45", "2026-12-28 Mantenimiento 30"]), `cada uno con su fecha (${(await solos(p)).join(" · ")})`);
      const m = (await movs(p)).filter(x => x.auto), man = m.find(x => x.desc === "Mantenimiento"), net = m.find(x => x.desc === "Netflix");
      ok(man.id === "cargo_tc_visa_man_2026-12-28" && man.type === "gasto" && man.payment === "credito" && man.tarjetaId === VISA && man.category === "otros" && man.montoCent === 3000 && man.cargoId === "man" && man.cargoCiclo === "2026-12-29" && man.createdAt > 0, "como gasto de la Visa, de este pago, con un id fijo (dos teléfonos no lo repiten)");
      ok(net.id === "auto_rec_net_2026-12-27" && net.recurrenteId === "rec_net" && net.recurrenteFecha === "2026-12-27" && net.category === "suscripciones", "Netflix, confirmado sin preguntar");
      await p.waitForTimeout(300);
      ok(/Se anotaron solos 3 pagos recurrentes · Bs\s?109,50/.test(await texto(p, "#undo-toast")), "avisa: «Se anotaron solos 3 pagos recurrentes · Bs 109,50»");
      ok(/Mantenimiento Se anotó solo · Otros · Visa BNB Bs\s?30/.test(await texto(p, "#finance-list")), "en Movimientos dice «Se anotó solo»");
      await captura(p, "fechas-solo-375.png");
      await ir(p, "#finanzas");
      const pend = await texto(p, "#fin-pendientes");
      ok(/Alquiler/.test(pend) && !/Netflix/.test(pend), "el alquiler (que pregunta) sigue pendiente de confirmar; Netflix no");
      await ir(p, "#fin-tarjetas");
      const pago = await texto(p, sel(VISA, ".fin-tc-pago"));
      ok(/Para no pagar intereses: Bs\s?1\.324,50/.test(pago) && /Lo que gastaste \(Bs\s?1\.260\) \+ seguros y mantenimiento \(Bs\s?64,50\)/.test(pago), "lo que pagas: gastos (con Netflix) + seguros y mantenimiento, sin contarlos dos veces");
      await p.reload();
      await p.waitForTimeout(3200);
      ok((await solos(p)).length === 3, "al volver a abrir Manolo no se repite nada");

      console.log("\nBorrarlo lo salta ese mes; Deshacer lo devuelve");
      await ir(p, "#fin-movimientos");
      const borrar = async () => { await p.click('#finance-list [data-edit-txn="cargo_tc_visa_man_2026-12-28"]'); await p.waitForTimeout(450); await p.click("#txn-sheet-delete"); await p.waitForTimeout(350); };
      await borrar();
      ok(/«Mantenimiento» eliminado: esta vez no se vuelve a anotar/.test(await texto(p, "#undo-toast")), "el aviso dice que esta vez no se vuelve a anotar");
      ok(JSON.stringify((await tarjeta(p)).cargos[1].omitidos) === '["2026-12-29"]' && (await tarjeta(p)).cargos[1].dia === 28, "queda saltado solo en este pago");
      await p.click("#undo-toast .undo-toast-btn");
      await p.waitForTimeout(400);
      ok((await solos(p)).length === 3 && !(await tarjeta(p)).cargos[1].omitidos.length, "«Deshacer» lo devuelve y quita el salto");
      await borrar();
      await p.waitForTimeout(2300);
      ok(!(await solos(p)).some(x => /Mantenimiento/.test(x)), "borrado: no vuelve a aparecer");
      await p.click('#finance-list [data-edit-txn="auto_rec_net_2026-12-27"]');
      await p.waitForTimeout(450);
      await p.click("#txn-sheet-delete");
      await p.waitForTimeout(2300);
      ok(JSON.stringify((await doc(p, "finanzas_recurrentes")).list.map(r => r.omitidos)) === '[["2026-12-27"],["2026-11-20"]]' && (await solos(p)).length === 1, "igual con Netflix: se salta esa fecha y no toca los demás");
      await ir(p, "#fin-tarjetas");
      ok(/28 ene Mantenimiento/.test(await texto(p, sel(VISA, ".fin-tc-rec"))) && /Para no pagar intereses: Bs\s?1\.249,50/.test(await texto(p, sel(VISA, ".fin-tc-pago"))), "el próximo es el 28 ene, y este mes ya no se suma al pago");
      const guardado = await p.evaluate(() => localStorage.getItem("__STORE__"));

      console.log("\nEl mes siguiente, solo lo nuevo; y lo que anotaste a mano no se repite");
      const store = JSON.parse(guardado);
      store[MOVS].aMano = { date: "2027-01-27", type: "gasto", category: "suscripciones", payment: "credito", amount: 45, montoCent: 4500, tarjetaId: VISA, desc: "NETFLIX.COM", createdAt: 9 };
      const p2 = await abre({}, { fecha: "2027-01-28T09:00:00-04:00", hash: "#inicio", estado: { __STORE__: store } });
      ok(await espera(p2, c => [...window.__fakeStore.colMap(c).values()].filter(m => m.auto).length === 3, MOVS), "al abrir Manolo en enero (sin entrar a Finanzas) se anotan los de enero");
      ok(JSON.stringify(await solos(p2)) === JSON.stringify(["2026-12-05 Seguro de desgravamen 34.5", "2027-01-05 Seguro de desgravamen 34.5", "2027-01-28 Mantenimiento 30"]), `Netflix no: ya lo anotaste a mano (${(await solos(p2)).join(" · ")})`);
      ok(!(await p2.$("#undo-toast")) || await p2.$eval("#undo-toast", t => t.hidden), "fuera de Finanzas no aparece ningún aviso");
      // El mismo cobro en la tarjeta y también en Pagos recurrentes.
      const p3 = await abre(semilla([visa({ cargos: cargos({ man: { dia: 28, desde: "2026-12-01" } }) })], [rec({ id: "rec_doble", nombre: "Mantenimiento Visa", category: "otros", montoCent: 3000, amount: 30, inicio: "2026-12-28", auto: true, autoDesde: "2026-12-01" })]), { fecha: "2026-12-28T09:00:00-04:00" });
      await espera(p3, c => [...window.__fakeStore.colMap(c).values()].some(m => m.auto), MOVS);
      await p3.waitForTimeout(1800);
      ok(JSON.stringify(await solos(p3)) === '["2026-12-28 Mantenimiento 30"]', "si un cobro está en la tarjeta y también en Pagos recurrentes, se anota una sola vez");
      ok(!p.errores.length && !p2.errores.length && !p3.errores.length, "sin errores");
    },

    async minimo() {
      console.log("\nEl mínimo para vigentar, directo en la tarjeta");
      const p = await abre(semilla([visa()]));
      ok(/^Mínimo para vigentar Al menos Bs\s?64,50 \(seguros y mantenimiento\)\. Falta el % que pide tu banco: toca para ponerlo\.$/.test(await texto(p, sel(VISA, ".fin-tc-min"))), "sin el % del banco: al menos los seguros, y pide el dato (no lo inventa)");
      await p.click(sel(VISA, "[data-tc-minimo]"));
      await p.waitForTimeout(650);
      ok(await p.evaluate(() => document.activeElement.name === "minimoPct"), "al tocarlo, abre la tarjeta en ese dato");
      const vista = () => texto(p, "#tc-minimo-vista");
      await p.fill('#tc-form [name="minimoPct"]', "10");
      ok(/^Para este pago: Bs\s?186 \(10 % de Bs\s?1\.215 \+ Bs\s?64,50 de seguros y mantenimiento\)\.$/.test(await vista()), `mientras escribes, dice cuánto da (${await vista()})`);
      await p.fill('#tc-form [name="minimoPct"]', "");
      ok((await vista()) === "", "sin datos, no muestra nada");
      ok(/Pago mínimo que dice tu extracto, para el 29 dic \(Bs\)/.test(await texto(p, "#tc-form .fin-tc-minimo")), "o lo que dice tu extracto, para el pago que viene");
      await p.fill('#tc-form [name="minimo"]', "190");
      ok(/^Para este pago: Bs\s?190, lo que dice tu extracto\.$/.test(await vista()) && !(await p.$("[data-tc-usar-pct]")), "si no calza con un %, no propone ninguno");
      await p.fill('#tc-form [name="minimo"]', "186");
      ok(/Es el 10 % de lo que debes \+ tus seguros\./.test(await vista()) && (await texto(p, "[data-tc-usar-pct]")) === "Usar 10 % todos los meses", "si calza, descubre el % de tu banco y ofrece usarlo siempre");
      ok(await p.$eval("#tc-minimo-vista", v => { const r = v.getBoundingClientRect(), a = document.querySelector("#tc-sheet .txn-sheet-actions").getBoundingClientRect(); return r.height > 0 && r.bottom <= a.top + 1; }), "y se ve entero mientras escribes, sin moverte");
      await captura(p, "minimo-form-375.png");
      await contraste(p, "el formulario con el mínimo");
      await p.click("[data-tc-usar-pct]");
      await p.waitForTimeout(150);
      ok((await p.$eval('#tc-form [name="minimoPct"]', i => i.value)) === "10" && !(await p.$("[data-tc-usar-pct]")), "queda puesto");
      await p.fill('#tc-form [name="minimoPct"]', "200");
      await p.click("#tc-guardar");
      await p.waitForTimeout(250);
      ok(/El % del mínimo va de 0 a 100/.test(await texto(p, "#tc-error")) && await p.$eval('#tc-form [name="minimoPct"]', i => i.classList.contains("is-error")), "un % imposible: lo dice y marca el campo");
      await p.fill('#tc-form [name="minimoPct"]', "10");
      await p.click("#tc-guardar");
      await p.waitForTimeout(550);
      const t = await tarjeta(p);
      ok(t.minimoPct === 10 && JSON.stringify(t.minimos) === '{"2026-12-29":18600}' && t.cargos.length === 2, "se guarda el % y lo del extracto de este pago");
      ok(/^Mínimo para vigentar Bs\s?186 Lo que dice tu extracto\.$/.test(await texto(p, sel(VISA, ".fin-tc-min"))), "en la tarjeta: «Mínimo para vigentar Bs 186»");
      ok(/Pagar todo \(Bs\s?1\.279,50\)/.test(await texto(p, sel(VISA, "[data-tc-pagar]"))), "y el botón sigue siendo «Pagar todo»");
      await captura(p, "minimo-tarjeta-375.png");

      console.log("\nTambién en Movimientos, Atención y Mi día");
      const q = await abre(semilla([visa({ minimoPct: 10, cargos: cargos({ seg: { dia: 5, desde: "2026-12-24" }, man: { dia: 28, desde: "2026-12-24" } }) }), master], [], { m1: { date: "2026-12-12", type: "gasto", category: "otros", payment: "credito", amount: 300, tarjetaId: MASTER, desc: "Zapatos", createdAt: 3 } }), { fecha: "2026-12-26T10:00:00-04:00" });
      ok(/^Mínimo para vigentar Bs\s?186 10 % de lo que debes \(Bs\s?121,50\) \+ seguros y mantenimiento \(Bs\s?64,50\)\.$/.test(await texto(q, sel(VISA, ".fin-tc-min"))) && /^Mínimo para vigentar Bs\s?30 10 % de lo que debes \(Bs\s?30\)\.$/.test(await texto(q, sel(MASTER, ".fin-tc-min"))), "con el %, dice de qué sale");
      ok(/Mínimo para vigentar las dos: Bs\s?216/.test(await texto(q, "#fin-tarjetas .fin-tc-total")), "arriba, el de las dos tarjetas");
      await q.click(sel(VISA, ".fin-tc-pago"));
      await q.waitForTimeout(450);
      ok(/Mínimo para vigentar Bs\s?186 .* Lo que no pagues genera intereses\./.test(await texto(q, "#tcd-cuerpo .fin-tc-min")), "en el detalle avisa que el resto genera intereses");
      await contraste(q, "el detalle con el mínimo");
      await q.click("#tcd-sheet .budget-sheet-close");
      await ir(q, "#fin-movimientos");
      ok(/Mínimo: Bs\s?186/.test(await texto(q, `#finance-stats [data-tc-fila="${VISA}"]`)), "en Movimientos, en la fila de la tarjeta");
      await ir(q, "#finanzas");
      const at = await texto(q, "#res-atencion");
      ok(/En 3 días: pago de Visa BNB · Bs\s?1\.279,50 \(con seguros y mantenimiento\) · mínimo para vigentar: Bs\s?186/.test(at) && /En 2 días: se debita Mantenimiento de Visa BNB · Bs\s?30/.test(at), `Atención: el mínimo y lo que se debita pronto (${at.slice(0, 120)}…)`);
      await ir(q, "#inicio");
      await q.waitForTimeout(500);
      ok(/Pago de Visa BNB: Bs\s?1\.279,50 .*Mínimo para vigentar: Bs\s?186\./.test(await texto(q, '#mi-dia [data-md="tarjeta"]')), "y en Mi día");

      console.log("\nCuando vas pagando");
      const pagar = (pg, id, cent, creado) => pg.evaluate(([c, k, a, t]) => { window.__fakeStore.colMap(c).set(k, { date: "2026-12-26", type: "transferencia", from: "debito", to: "tarjeta", amount: a / 100, montoCent: a, tarjetaId: "tc_visa", desc: "Pago", createdAt: t }); window.__fakeStore.notify(); }, [MOVS, id, cent, creado]);
      await ir(q, "#fin-tarjetas");
      await pagar(q, "pa", 10000, 10);
      await q.waitForTimeout(350);
      ok(/^Mínimo para vigentar Bs\s?86 Son Bs\s?186 y ya pagaste Bs\s?100\./.test(await texto(q, sel(VISA, ".fin-tc-min"))), "pagas Bs 100: te faltan Bs 86");
      await pagar(q, "pb", 8600, 11);
      await q.waitForTimeout(350);
      ok(/^✓ Mínimo pagado: sigue vigente Eran Bs\s?186 y pagaste Bs\s?186\.$/.test(await texto(q, sel(VISA, ".fin-tc-min"))), "completas el mínimo: «sigue vigente»");
      await sinAviso(q);
      await q.click(sel(VISA, "[data-tc-pagar]"));
      await q.waitForTimeout(450);
      ok((await texto(q, "#txn-sheet-amount")) === "1.093,50" && await q.$eval("#txn-sheet-cargos", c => c.checked) && /Se anotan como gastos de Visa BNB: Seguro de desgravamen \(5 dic\), Mantenimiento\./.test(await texto(q, "#txn-sheet-cargos-row")), "«Pagar todo»: lo que falta, con los seguros y su fecha");
      await q.click("#txn-sheet-save");
      await q.waitForTimeout(600);
      ok(/Este mes ya pagaste todo/.test(await texto(q, sel(VISA, ".fin-tc-pago"))) && !(await q.$(sel(VISA, ".fin-tc-min"))), "pagas todo: ya no hay mínimo que mostrar");
      const seg = (await movs(q)).filter(m => m.cargoId);
      ok(seg.find(m => m.cargoId === "seg").date === "2026-12-05" && seg.find(m => m.cargoId === "man").date === "2026-12-26", "el seguro queda con su fecha (5 dic); el que todavía no se debita, con la del pago");
      const luego = await abre({}, { fecha: "2026-12-28T10:00:00-04:00", estado: { __STORE__: JSON.parse(await q.evaluate(() => localStorage.getItem("__STORE__"))) } });
      await luego.waitForTimeout(2300);
      ok(!(await solos(luego)).length, "y el 28, cuando el banco lo debita, no se anota otra vez");

      console.log("\nEn claro");
      const c = await abre(semilla([visa({ minimoPct: 10, cargos: cargos({ man: { dia: 28, desde: "2026-12-24" } }) }), Object.assign({}, master, { minimoPct: undefined, cargos: [{ id: "x", nombre: "Seguro", montoCent: 1500, monto: 15 }] })], [rec()], { m1: { date: "2026-12-12", type: "gasto", category: "otros", payment: "credito", amount: 300, tarjetaId: MASTER, desc: "Zapatos", createdAt: 3 } }), { esquema: "light" });
      await contraste(c, "Tarjetas en claro");
      await tocables(c, "#fin-tarjetas", "Tarjetas");
      await captura(c, "minimo-claro-375.png");
      await c.click(sel(VISA, "[data-tc-fecha]"));
      await c.waitForTimeout(600);
      await contraste(c, "el formulario en claro");
      await c.click("#tc-sheet .budget-sheet-close");
      await c.waitForTimeout(400);
      await c.click(sel(VISA, ".fin-tc-pago"));
      await c.waitForTimeout(450);
      await contraste(c, "el detalle en claro");
      ok(!p.errores.length && !q.errores.length && !c.errores.length && !luego.errores.length, "sin errores");
    },

    async recurrentes() {
      console.log("\nPagos recurrentes: los de las tarjetas y «Anotarlo solo»");
      const p = await abre(semilla([visa({ cargos: cargos({ man: { dia: 28, desde: "2026-12-24" } }) })], [rec({ inicio: "2026-11-20" })]), { hash: "#fin-recurrentes" });
      const lista = await texto(p, "#fin-recurrentes-lista");
      ok(/^Netflix Cada mes, el día 20 · Próximo: 20 ene Bs\s?45 De tus tarjetas Seguro de desgravamen Visa BNB · Sin fecha: toca para ponerla Bs\s?34,50 Mantenimiento Visa BNB · El 28 de cada mes · próximo: 28 dic · Se anota solo Bs\s?30$/.test(lista), `están todos juntos (${lista.slice(0, 110)}…)`);
      await contraste(p, "Pagos recurrentes");
      await captura(p, "recurrentes-lista-375.png");
      await p.click('[data-rec-cargo="0"]');
      await p.waitForTimeout(600);
      ok(await p.$eval("#tc-sheet", s => !s.hidden) && await p.evaluate(() => document.activeElement.name === "cargoDia0"), "tocar el de la tarjeta abre su fecha");
      await p.click("#tc-sheet .budget-sheet-close");
      await p.waitForTimeout(400);
      // Uno que ya tenías: sigue preguntando hasta que lo prendas.
      await p.click('[data-rec-editar="rec_net"]');
      await p.waitForTimeout(500);
      ok(!(await p.$eval('#rec-form [name="auto"]', c => c.checked)) && /Ese día te pregunta antes de anotarlo\./.test(await texto(p, "#rec-form .rec-auto")), "los que ya tenías siguen preguntando");
      await p.click("#rec-form .rec-auto");
      await p.waitForTimeout(150);
      ok(await p.$eval('#rec-form [name="auto"]', c => c.checked) && /Ese día se anota sin preguntarte\./.test(await texto(p, "#rec-form .rec-auto")), "se prende con un toque");
      await tocables(p, "#rec-sheet .txn-sheet-actions", "la hoja");
      await p.click("#rec-guardar");
      await p.waitForTimeout(450);
      let r = (await doc(p, "finanzas_recurrentes")).list[0];
      ok(r.auto === true && r.autoDesde === "2026-12-24" && r.creado === 1, "se anota solo desde hoy");
      await p.waitForTimeout(1800);
      ok(!(await solos(p)).length, "los de antes (20 nov y 20 dic) no se anotan de golpe");
      await ir(p, "#finanzas");
      ok(/Netflix Venció hace 34 días/.test(await texto(p, "#fin-pendientes")) && /Netflix Venció hace 4 días/.test(await texto(p, "#fin-pendientes")), "siguen pendientes: los confirmas u omites tú");

      console.log("\nEn uno nuevo, la tarjeta lo prende; en pausa y de vuelta, desde ese día");
      await ir(p, "#fin-recurrentes");
      await p.click("[data-rec-nuevo]");
      await p.waitForTimeout(500);
      const auto = () => p.$eval('#rec-form [name="auto"]', c => c.checked), pago = v => p.selectOption('#rec-form [name="payment"]', v).then(() => p.waitForTimeout(150));
      await pago("efectivo");
      ok(!(await auto()) && /¿Cuándo se paga\?/.test(await texto(p, "#rec-form")), "en efectivo, pregunta antes");
      await pago("credito|tc_visa");
      ok(await auto() && /¿Cuándo se debita\?/.test(await texto(p, "#rec-form")), "con la tarjeta, se anota solo");
      await p.click("#rec-form .rec-auto");
      await p.waitForTimeout(150);
      await pago("debito");
      await pago("credito|tc_visa");
      ok(!(await auto()), "si lo apagas tú, queda apagado");
      await p.click('#rec-form [data-rec-tipo="ingreso"]');
      await p.waitForTimeout(150);
      ok(/¿Cuándo entra\?/.test(await texto(p, "#rec-form")), "un ingreso: «¿Cuándo entra?»");
      await p.click("#rec-sheet .budget-sheet-close");
      await p.waitForTimeout(400);
      const pausar = async () => { await p.click('[data-rec-editar="rec_net"]'); await p.waitForTimeout(450); await p.click('#rec-form .rec-activo:not(.rec-auto)'); await p.click("#rec-guardar"); await p.waitForTimeout(400); };
      await pausar();
      r = (await doc(p, "finanzas_recurrentes")).list[0];
      ok(r.activo === false && r.auto === true && /En pausa/.test(await texto(p, "#fin-recurrentes-lista")) && !/Netflix/.test(await texto(p, "#fin-tarjetas")), "en pausa no se anota ni aparece en la tarjeta");
      await p.clock.setFixedTime(new Date("2027-03-01T10:00:00-04:00"));
      await pausar();
      r = (await doc(p, "finanzas_recurrentes")).list[0];
      ok(r.activo === true && r.autoDesde === "2027-03-01", "al volver en marzo, cuenta desde ese día (no anota enero y febrero)");
      await p.waitForTimeout(1800);
      ok(!(await solos(p)).some(x => /Netflix/.test(x)), "y no aparece nada de la pausa");

      console.log("\n«Repetir» en un gasto con tarjeta");
      const q = await abre(semilla([visa({ cargos: [] })]), { hash: "#fin-movimientos", estado: { "manolo.finanzas.ultimaCartera": { gasto: "credito", tarjeta: VISA } } });
      await q.click("#txn-add");
      await q.waitForTimeout(450);
      await q.click('#txn-sheet [data-txn-key="4"]');
      await q.click('#txn-sheet [data-txn-key="5"]');
      await q.click("#txn-sheet-chips [data-txn-chip]");
      await q.click("#txn-sheet-keypad-done");
      await q.waitForTimeout(300);
      ok(/^Repetir pago recurrente/.test(await texto(q, "#txn-sheet-repetir-row")), "«Repetir», pago recurrente");
      await q.selectOption("#txn-sheet-repetir", "mensual");
      await q.waitForTimeout(150);
      ok(/^Repetir se anota solo/.test(await texto(q, "#txn-sheet-repetir-row")), "con la tarjeta y cada mes: «se anota solo»");
      await q.fill("#txn-sheet-note", "Gimnasio");
      await q.click("#txn-sheet-save");
      await q.waitForTimeout(500);
      const g = (await doc(q, "finanzas_recurrentes")).list[0], hoyG = (await movs(q)).find(m => m.desc === "Gimnasio");
      ok(g.nombre === "Gimnasio" && g.auto === true && g.autoDesde === "2026-12-24" && g.tarjetaId === VISA && hoyG.recurrenteId === g.id && !hoyG.auto, "el de hoy lo anotaste tú; los que siguen se anotan solos");
      await ir(q, "#fin-tarjetas");
      ok(/24 ene Gimnasio Bs\s?45/.test(await texto(q, sel(VISA, ".fin-tc-rec"))), "y sale en la tarjeta: el próximo, 24 ene");
      ok(!p.errores.length && !q.errores.length, "sin errores");
    }
  };

  const una = process.env.PARTE;
  if (una && !PARTES[una]) { console.log(`No hay una parte «${una}»: ${Object.keys(PARTES).join(", ")}`); process.exit(2); }
  for (const k of una ? [una] : Object.keys(PARTES)) await PARTES[k]();
  ok(!consola.length, `consola sin errores ni advertencias${consola.length ? ` (${consola[0]})` : ""}`);
  await terminar(browser, srv);
})().catch(e => { console.error("\n✗ Error:", String(e && e.stack || e).slice(0, 900)); process.exit(1); });
