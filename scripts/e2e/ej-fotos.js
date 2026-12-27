// Ejercicio › Fotos: tu progreso en fotos (D-190). Con un maniquí dibujado:
// nunca la foto de una persona. Pesos, entrenos y fechas inventados.
// Uso: node scripts/e2e/ej-fotos.js [carpeta-para-capturas] (PARTE=agregar)
// Partes: agregar, borrador, ver, cambiar, comparar, camara, cuenta, pantallas
// (sin PARTE, todas).
const fs = require("fs"), os = require("os"), path = require("path");
const { chromium, servidor, abrir, ok, captura: capturar, terminar, auditarContraste } = require("./comun.js");
const SEM = require("./ejercicio-semilla.js");
const { maniqui, semilla, conFecha } = require("./ej-fotos-semilla.js");

const CAPTURAS = process.argv[2] || null;
const captura = (p, n) => capturar(p, CAPTURAS, n);
const HOY = "2026-11-05", U = "users/test/";
const SESIONES = [
  { fecha: "2026-05-08", cintura: 1, nota: "Empiezo hoy.", dx: 0.02 },
  { fecha: "2026-06-06", cintura: 0.85, zoom: 0.96 },
  { fecha: "2026-07-10", cintura: 0.65, tono: 6 },
  { fecha: "2026-08-09", cintura: 0.45, poses: ["frente", "lado"] },
  { fecha: "2026-09-08", cintura: 0.28, tono: -4 },
  { fecha: "2026-10-07", cintura: 0.1, nota: "Durmiendo mejor." }
];
const PESOS = { "2026-05-08": 86.4, "2026-06-06": 84.9, "2026-07-10": 82.6, "2026-08-09": 81, "2026-09-08": 79.8, "2026-10-07": 78.2 };
let base, b, srv, dibujadas, molde;

const espera = (p, ms) => p.waitForTimeout(ms);
const txt = (p, sel) => p.$eval(sel, el => el.innerText.replace(/\s+/g, " ").trim()).catch(() => "");
const txts = (p, sel) => p.$$eval(sel, els => els.map(e => e.innerText.replace(/\s+/g, " ").trim()));
const hay = (p, sel) => p.$eval(sel, el => !!el.getClientRects().length).catch(() => false);
const docs = (p, col) => p.evaluate(c => Object.fromEntries(window.__fakeStore.colMap(c)), U + col);
const meta = (p, id) => p.evaluate(([c, x]) => window.__fakeStore.colMap(c).get(x) || {}, [U + "meta", id]);
const enTelefono = p => p.evaluate(() => EjFotosDatos.Fotos.todas().then(r => r.map(x => ({ id: x.id, sesion: x.sesion, ancho: x.ancho, alto: x.alto, bytes: x.blob.size }))));
const hoja = c => `.${c}:not([hidden]) `;
const contraste = async (p, que) => { const m = await p.evaluate(auditarContraste); ok(!m.length, `${que} se lee bien${m.length ? `: ${m.slice(0, 3).map(x => `«${x.texto}» ${x.k} (${x.donde})`).join(" · ")}` : ""}`); };
const archivo = (nombre, buffer) => ({ name: nombre, mimeType: "image/jpeg", buffer });
const dibujo = (o, fecha, editada) => molde.evaluate(maniqui, o).then(d => (fecha ? conFecha(d, fecha, editada) : Buffer.from(d.split(",")[1], "base64")));

// Con datos (6 sesiones) o vacía.
function estado(o) {
  const est = SEM.estado(HOY), seed = JSON.parse(typeof est.__SEED__ === "string" ? est.__SEED__ : JSON.stringify(est.__SEED__));
  const m = seed[U + "meta"] = seed[U + "meta"] || {};
  m.rangos_snapshot = m.rangos_snapshot || {};
  m.perfil_ejercicio = Object.assign({}, m.perfil_ejercicio, { pesajes: o && o.vacia ? { "2026-09-01": 80 } : PESOS });
  if (!(o && o.vacia)) {
    seed[U + "ej_fotos"] = JSON.parse(JSON.stringify(dibujadas.ej_fotos));
    if (!(o && o.sinGrandes)) seed[U + "ej_fotos_grandes"] = JSON.parse(JSON.stringify(dibujadas.ej_fotos_grandes));
    m.ajustes_ejercicio = Object.assign({}, m.ajustes_ejercicio, { fotos: Object.assign({ ultima: "2026-10-07" }, o && o.fotos) });
  }
  return { __SEED__: seed };
}
const pagina = (o, est) => abrir(b, base, est || estado(o), Object.assign({ hash: "#ej-fotos", ancho: 402, alto: 778, zona: "America/La_Paz", fecha: HOY + "T09:30:00-04:00", esquema: "light" }, o));
const lista = (p, n) => p.waitForFunction(k => document.querySelectorAll("#pfo-app .pfo-dia").length === k, n, { timeout: 6000 }).then(() => true, () => false);
// Lo que se manda con "Compartir" queda en window.__mandado (sin mandar nada).
const conCompartir = () => {
  window.__mandado = [];
  navigator.canShare = d => !!(d && d.files);
  navigator.share = d => { window.__mandado.push(...d.files.map(f => ({ nombre: f.name, tipo: f.type, bytes: f.size }))); return Promise.resolve(); };
};
// Dedos de verdad (eventos táctiles): pasos = [[{x, y}, …], …].
async function dedos(p, pasos) {
  const c = p.__cdp || (p.__cdp = await p.context().newCDPSession(p));
  for (const [i, ps] of pasos.entries()) { await c.send("Input.dispatchTouchEvent", { type: i ? "touchMove" : "touchStart", touchPoints: ps.map((q, id) => ({ x: q.x, y: q.y, id })) }); await espera(p, 16); }
  await c.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await espera(p, 60);
}
async function arrastrar(p, sel, dx, dy) {
  const r = await (await p.$(sel)).boundingBox(), x = r.x + r.width / 2, y = r.y + r.height / 2;
  await dedos(p, [0, 0.2, 0.4, 0.6, 0.8, 1].map(k => [{ x: x + dx * k, y: y + dy * k }]));
}
async function pellizco(p, sel, k) {
  const r = await (await p.$(sel)).boundingBox(), x = r.x + r.width / 2, y = r.y + r.height / 2, d = k > 1 ? 40 : 40 / k;
  await dedos(p, [0, 0.25, 0.5, 0.75, 1].map(t => { const m = d * (1 + (k - 1) * t); return [{ x: x - m, y }, { x: x + m, y }]; }));
}

const PARTES = {
  // ---- Elegir de la galería, revisar y guardar ----
  async agregar() {
    const pedidos = [];
    const p = await pagina({ vacia: true, hash: "#ej-feed", rutas: ctx => ctx.on("request", r => pedidos.push(r.url())) });
    const feed = await p.evaluate(() => window.__fakeStore.colMap("feed").size);
    ok((await txts(p, "#bottom-nav-links a")).join(" · ") === "Feed · Entrenamiento · Fotos · Rangos · Perfil", "Ejercicio tiene la pestaña Fotos");
    await p.click("#bottom-nav-links a[data-hash=ej-fotos]");
    await espera(p, 700);
    ok(/Mira cómo vas cambiando/.test(await txt(p, "#pfo-app")) && (await p.$$("#pfo-app .pfo-consejos li")).length === 4, "vacía: explica para qué es y cómo sacarlas");
    ok(/Solo tú las ves/.test(await txt(p, ".pfo-solo")) && !(await hay(p, "[data-pfo-tapar]")), "dice que solo tú las ves");
    await captura(p, "ej-fotos-vacia.png");
    await p.click("[data-pfo-agregar]");
    await p.waitForSelector(hoja("pfo-agregar"));
    ok((await txts(p, hoja("pfo-agregar") + ".run-mas-op b")).join(" · ") === "Sacarlas ahora · Elegirlas de la galería", "se puede sacarlas ahora o elegirlas de la galería");
    // Con la fecha que trae cada una (la de cuando se sacó, no la de cuando se editó).
    await p.setInputFiles(hoja("pfo-agregar") + "[data-pfo-archivos]", [
      archivo("a.jpg", await dibujo({ pose: "frente", cintura: 0.05, ancho: 900, alto: 1200 }, "2026:11:05 08:00:00")), archivo("b.jpg", await dibujo({ pose: "lado", cintura: 0.05 }, "2026:11:05 08:01:00")),
      archivo("c.jpg", await dibujo({ pose: "espalda", cintura: 0.05, ancho: 1200, alto: 900 }, "2026:11:05 08:02:00")), archivo("d.jpg", await dibujo({ pose: "frente", cintura: 0.5 }, "2026:08:09 10:00:00", "2026:10:30 21:00:00")),
      archivo("e.jpg", await dibujo({ pose: "frente", cintura: 1 }))]);
    await p.waitForSelector(hoja("pfo-nuevas") + "[type=submit]", { timeout: 15000 });
    const grupos = () => p.$$eval("[data-pfo-grupo]", gs => gs.map(g => `${g.dataset.pfoGrupo}: ${[...g.querySelectorAll("select")].map(s => s.value).join(", ")}`));
    ok((await grupos()).join(" | ") === "2026-11-05: frente, lado, espalda, otra | 2026-08-09: frente", `van por fecha y cada una con su pose (${(await grupos()).join(" | ")})`);
    ok((await p.$$(".pfo-duda")).length === 1 && /La marcada con \? no trae su fecha/.test(await txt(p, "[data-pfo-grupo='2026-11-05']")), "la que no trae su fecha queda marcada para revisar");
    await contraste(p, "el formulario");
    await captura(p, "ej-fotos-nuevas.png");
    // La marcada es de otro día: se cambia tocándola.
    await p.click("[data-pfo-grupo='2026-11-05'] .pfo-nueva:last-child [data-pfo-encuadrar]");
    await p.waitForSelector(".pfo-enc");
    await p.fill(".pfo-enc [data-fecha]", "2026-06-10");
    await p.click(".pfo-enc [data-pose=frente]");
    await p.click(".pfo-enc [data-listo]");
    await espera(p, 300);
    ok((await grupos()).join(" | ") === "2026-11-05: frente, lado, espalda | 2026-08-09: frente | 2026-06-10: frente" && !(await p.$(".pfo-duda")), "se corrige la fecha y la pose de una sola");
    // El peso, con coma o con punto; un número imposible avisa.
    const g = "[data-pfo-grupo='2026-11-05'] ";
    await p.click(g + "[name=kg]");
    await p.keyboard.type("7");
    await p.click(hoja("pfo-nuevas") + "[type=submit]");
    await espera(p, 200);
    ok(/entre 20 y 300/.test(await txt(p, ".pfo-form .lib-error")) && !Object.keys(await docs(p, "ej_fotos")).length, "un peso imposible avisa y no guarda nada");
    await p.click(g + "[name=kg]");
    await p.keyboard.type("7.6");
    await p.keyboard.press("Tab");
    ok(await p.$eval(g + "[name=kg]", x => x.value) === "77,6", "el peso va con coma aunque escribas punto");
    await p.fill(g + "[name=nota]", "Primera vez que me las saco.");
    ok(await txt(p, ".pfo-form [type=submit]") === "Guardar las 5 fotos", "el botón dice cuántas son");
    await p.click(".pfo-form [type=submit]");
    ok(await lista(p, 3), "al guardar, salen por fecha");
    ok(/5 fotos guardadas/.test(await txt(p, "#pfo-toast")), "avisa que se guardaron");
    const dias = await docs(p, "ej_fotos"), grandes = await docs(p, "ej_fotos_grandes"), hoyD = dias["2026-11-05"], fs5 = Object.entries(hoyD.fotos);
    ok(Object.keys(dias).sort().join() === "2026-06-10,2026-08-09,2026-11-05" && fs5.length === 3 && hoyD.v === 1 && hoyD.nota === "Primera vez que me las saco.", "cada día es un documento, con su nota");
    ok(fs5.every(([, f]) => /^data:image\/jpeg/.test(f.mini) && f.mini.length < 40000 && f.ancho > 0 && f.alto > 0 && f.creado > 0), "con una miniatura liviana de cada foto");
    ok(Object.keys(grandes).length === 5 && fs5.every(([id]) => grandes[id] && /^data:image\/jpeg/.test(grandes[id].datos) && grandes[id].datos.length <= 700000), "la foto completa va aparte, en tu cuenta");
    const tel = await enTelefono(p);
    ok(tel.length === 5 && tel.every(f => f.sesion !== "borrador"), "y queda en el teléfono (se ve sin internet)");
    const perfil = await meta(p, "perfil_ejercicio"), aj = await meta(p, "ajustes_ejercicio");
    ok(perfil.pesajes["2026-11-05"] === 77.6 && perfil.pesajes["2026-09-01"] === 80, "tu peso queda en Pesajes, sin tocar los otros");
    ok(aj.fotos && aj.fotos.ultima === "2026-11-05", "se anota cuándo fueron las últimas");
    ok(await txt(p, ".pfo-ay .pfo-cab strong") === "5 meses" && /31 entrenos|\d+ entrenos/.test(await txt(p, ".pfo-ay .pfo-datos")), `ya hay antes y ahora (${await txt(p, ".pfo-ay .pfo-datos")})`);
    ok(await p.evaluate(() => window.__fakeStore.colMap("feed").size) === feed, "nada va al Feed");
    await captura(p, "ej-fotos-panel.png");
    await p.reload();
    ok(await lista(p, 3), "al volver a abrir siguen ahí");
    await espera(p, 500);
    ok((await p.$$eval(".pfo-ay img", xs => xs.map(x => x.src.slice(0, 5)))).join() === "blob:,blob:", "se ven con la foto del teléfono, sin bajarla");
    // Una acostada también llena el marco.
    ok(await p.$eval(".pfo-dia:first-of-type .pfo-mini:nth-child(3) .pfo-cuadro", c => { const a = c.getBoundingClientRect(), i = c.querySelector("img").getBoundingClientRect(); return i.width > a.width * 1.5 && i.left <= a.left + 1 && i.right >= a.right - 1 && Math.abs(i.height - a.height) < 2; }), "una foto acostada llena el marco sin deformarse");
    // Agregar a un día: la foto va a ese día aunque traiga otra fecha.
    await p.click("[data-pfo-dia='2026-08-09']");
    await p.click(hoja("pfo-dia-op") + "[data-pfo-dia-mas]");
    await p.waitForSelector(hoja("pfo-agregar"));
    ok((await p.$$(hoja("pfo-agregar") + ".run-mas-op")).length === 1 && /9 ago 2026/.test(await txt(p, hoja("pfo-agregar") + "h3")), "a un día que ya pasó solo se agregan de la galería");
    await p.setInputFiles(hoja("pfo-agregar") + "[data-pfo-archivos]", [archivo("f.jpg", await dibujo({ pose: "lado", cintura: 0.5 }, "2026:08:10 07:00:00"))]);
    await p.waitForSelector(".pfo-form [type=submit]", { timeout: 8000 });
    ok((await grupos()).join() === "2026-08-09: lado" && !(await p.$(".pfo-duda")), "va a ese día, con la pose que faltaba");
    await p.click(".pfo-form [type=submit]");
    await p.waitForFunction(c => Object.keys((window.__fakeStore.colMap(c).get("2026-08-09") || {}).fotos || {}).length === 2, U + "ej_fotos", { timeout: 6000 });
    ok(true, "y se suma a las que ya había");
    // Lo que no es una foto, y más de 30 a la vez.
    await p.click("[data-pfo-agregar]");
    const chica = await dibujo({ pose: "frente", ancho: 60, alto: 80 });
    await p.setInputFiles(hoja("pfo-agregar") + "[data-pfo-archivos]", [archivo("rota.jpg", Buffer.from("esto no es una foto"))].concat(Array.from({ length: 31 }, (_, i) => archivo(`m${i}.jpg`, chica))));
    await p.waitForFunction(() => document.querySelector(".pfo-form [type=submit]"), null, { timeout: 20000 });
    const dice = await txt(p, ".pfo-form");
    ok(/No pude abrir 1 archivo/.test(dice) && /Entran hasta 30 a la vez: quedaron 2 afuera/.test(dice), "avisa lo que no pudo abrir y las que no entraron");
    const afuera = pedidos.filter(u => /^https?:/.test(u) && !u.startsWith(base) && !/firebasejs|fonts\.(googleapis|gstatic)/.test(u));
    ok(!afuera.length, `ninguna foto sale a otro servicio${afuera.length ? `: ${afuera[0]}` : ""}`);
    await p.context().close();
  },

  // ---- Lo que elegiste y no guardaste no se pierde ----
  async borrador() {
    const p = await pagina();
    await lista(p, 6);
    ok(/Ya tocan fotos nuevas/.test(await txt(p, "#pfo-app")), "avisa que ya tocan otras (la última fue hace 4 semanas)");
    await p.click("[data-pfo-agregar]");
    await p.setInputFiles(hoja("pfo-agregar") + "[data-pfo-archivos]", [archivo("a.jpg", await dibujo({ pose: "lado", cintura: 0 }, "2026:11:05 08:00:00")), archivo("b.jpg", await dibujo({ pose: "frente", cintura: 0 }, "2026:11:05 08:01:00"))]);
    await p.waitForSelector(".pfo-form [type=submit]", { timeout: 8000 });
    const poses = () => p.$$eval("[data-pfo-pose-de]", s => s.map(x => x.value).sort().join());
    await p.selectOption(".pfo-nueva:nth-child(1) select", "espalda");
    await p.fill("[name=kg]", "77,9");
    await p.click(hoja("pfo-nuevas") + ".budget-sheet-close");
    await espera(p, 400);
    ok(/Tienes 2 fotos sin guardar/.test(await txt(p, ".is-borrador")) && !/Ya tocan/.test(await txt(p, "#pfo-app")), "al cerrar sin guardar quedan esperando");
    ok(!(await docs(p, "ej_fotos"))[HOY], "y todavía no están en tu historial");
    await p.reload();
    await p.waitForSelector("[data-pfo-seguir]", { timeout: 6000 });
    await p.click("[data-pfo-seguir]");
    await p.waitForSelector(".pfo-form [type=submit]", { timeout: 6000 });
    ok(await poses() === "espalda,lado" && await p.$eval("[name=kg]", x => x.value) === "77,9", `aunque se cierre la app, siguen con su pose y tu peso (${await poses()})`);
    await p.click("[data-pfo-quitar]");
    await espera(p, 300);
    ok(await txt(p, ".pfo-form [type=submit]") === "Guardar la foto" && (await enTelefono(p)).filter(f => f.sesion === "borrador").length === 1, "se puede quitar una");
    await p.keyboard.press("Escape");
    await espera(p, 400);
    await p.click("[data-pfo-descartar]");
    await espera(p, 400);
    ok(!(await hay(p, ".is-borrador")) && !(await enTelefono(p)).some(f => f.sesion === "borrador"), "«Descartar» las borra");
    ok(Object.keys(await docs(p, "ej_fotos")).length === 6, "las guardadas no se tocan");
    // Otra cuenta en el mismo teléfono no ve nada de esto.
    await p.click("[data-pfo-agregar]");
    await p.setInputFiles(hoja("pfo-agregar") + "[data-pfo-archivos]", [archivo("c.jpg", await dibujo({ pose: "frente", cintura: 0 }, "2026:11:05 08:02:00"))]);
    await p.waitForSelector(".pfo-form [type=submit]", { timeout: 8000 });
    await p.evaluate(() => localStorage.setItem("__SESION__", "otra"));
    await p.reload();
    await p.waitForSelector(".pfo-vacio", { timeout: 6000 });
    await espera(p, 500);
    ok(!(await hay(p, ".is-borrador")) && !(await p.$(".pfo-dia")) && !(await enTelefono(p)).length, "si entra otra cuenta en el mismo teléfono, no ve ninguna");
    await p.evaluate(() => localStorage.setItem("__SESION__", "test"));
    await p.reload();
    await p.waitForSelector(".is-borrador", { timeout: 6000 });
    ok((await p.$$(".pfo-dia")).length === 6, "y al volver a entrar, las tuyas siguen");
    await p.context().close();
  },

  // ---- El antes y el ahora, taparlas y verlas en grande ----
  async ver() {
    const p = await pagina();
    await lista(p, 6);
    await espera(p, 500);
    ok(await txt(p, ".pfo-ay .pfo-cab strong") === "5 meses" && (await txts(p, ".pfo-ay .pfo-etq")).join(" → ") === "8 may 2026 → 7 oct 2026", "compara la primera con la última");
    ok(/^−8,2 kg \d+ entrenos/.test(await txt(p, ".pfo-ay .pfo-datos")), `con lo que cambió entre las dos (${await txt(p, ".pfo-ay .pfo-datos")})`);
    const corte = () => p.$eval("[data-pfo-cmp]", e => parseFloat(e.style.getPropertyValue("--corte")));
    await p.$eval(".pfo-cmp", e => e.scrollIntoView({ block: "center" }));
    await espera(p, 100);
    const antes = await p.evaluate(() => scrollY);
    await arrastrar(p, ".pfo-cmp", 110, 4);
    ok(await corte() > 75 && await p.evaluate(() => scrollY) === antes, `la línea se arrastra con el dedo (${await corte()} %)`);
    await p.focus(".pfo-cmp-rango");
    await p.keyboard.press("Home");
    ok(await corte() === 0, "y con el teclado");
    await p.click(".pfo-ay [data-pfo-pose=lado]");
    await espera(p, 200);
    await p.reload();
    await lista(p, 6);
    ok(await p.$eval(".pfo-ay .is-sel", e => e.textContent) === "Lado", "recuerda la pose que miras");
    await p.click(".pfo-ay [data-pfo-pose=frente]");
    // El ojo.
    await p.click("[data-pfo-tapar]");
    const borrosa = () => p.$eval(".pfo-mini img", e => /blur/.test(getComputedStyle(e).filter));
    ok(await borrosa() && await p.$eval(".pfo-cmp img", e => /blur/.test(getComputedStyle(e).filter)), "el ojo tapa las fotos en la pantalla");
    await captura(p, "ej-fotos-tapadas.png");
    await p.reload();
    await lista(p, 6);
    ok(await borrosa() && await p.$eval("[data-pfo-tapar]", x => x.getAttribute("aria-label")) === "Mostrar las fotos", "y se quedan tapadas al volver");
    await p.click("[data-pfo-tapar]");
    ok(!(await borrosa()), "otro toque las muestra");
    // En grande.
    const titulo = () => txt(p, ".pfo-ver [data-titulo]");
    await p.click("[data-pfo-ver=s20261007frente]");
    await p.waitForSelector(".pfo-ver");
    await espera(p, 400);
    ok(await titulo() === "7 oct 2026" && await txt(p, ".pfo-ver [data-sub]") === "Frente · hace 4 semanas · 78,2 kg" && await txt(p, ".pfo-ver [data-nota]") === "Durmiendo mejor.", "en grande: fecha, pose, tu peso y la nota");
    ok(await p.$eval(".pfo-ver [data-foto] img", x => x.src.startsWith("blob:")) && (await p.$$(".pfo-tira button")).length === 6, "con la foto completa y esa pose en todas las fechas");
    ok(!(await hay(p, "[data-ir='1']")), "en la última no hay «siguiente»");
    await captura(p, "ej-fotos-ver.png");
    await arrastrar(p, ".pfo-ver [data-marco]", 140, 5);
    await espera(p, 300);
    ok(await titulo() === "8 sep 2026", "se pasa con el dedo");
    await p.click("[data-ir='-1']");
    await espera(p, 300);
    ok(await titulo() === "9 ago 2026" && (await txts(p, ".pfo-ver [data-otra].pfo-chip")).join() === "Frente,Lado", "con la flecha, y las otras fotos de ese día");
    await p.keyboard.press("ArrowRight");
    await espera(p, 300);
    ok(await titulo() === "8 sep 2026", "y con el teclado");
    const zoom = () => p.$eval(".pfo-ver [data-foto] .pfo-cuadro", e => (e.style.transform.match(/scale\(([\d.]+)\)/) || [0, 1])[1] * 1);
    await pellizco(p, ".pfo-ver [data-marco]", 2.2);
    ok(await zoom() > 1.7, `con dos dedos se acerca (${await zoom()})`);
    await arrastrar(p, ".pfo-ver [data-marco]", 120, 0);
    ok(await titulo() === "8 sep 2026", "acercada, el dedo la mueve: no pasa a otra");
    await p.keyboard.press("Escape");
    ok(!(await p.$(".pfo-ver")) && await p.evaluate(() => !document.body.classList.contains("sheet-open")), "Escape la cierra");
    await p.context().close();
  },

  // ---- Encuadrar, cambiar la fecha, borrar con Deshacer, peso y nota ----
  async cambiar() {
    const p = await pagina();
    await lista(p, 6);
    const foto = async (f, id) => ((await docs(p, "ej_fotos"))[f] || { fotos: {} }).fotos[id];
    const grande = (await docs(p, "ej_fotos_grandes")).s20260606frente.datos;
    await p.click("[data-pfo-ver=s20260606frente]");
    await p.waitForSelector(".pfo-ver");
    await p.click("[data-que=editar]");
    await p.waitForSelector(".pfo-enc");
    await espera(p, 400);
    ok(/la del 8 may 2026/.test(await txt(p, "[data-ayuda]")) && await hay(p, ".pfo-guia .pfo-cuadro"), "al encuadrar, la anterior se ve encima");
    const img = () => p.$eval(".pfo-enc [data-marco] > .pfo-cuadro img", e => ({ w: parseFloat(e.style.width), x: parseFloat(e.style.left), y: parseFloat(e.style.top) }));
    const i0 = await img();
    await pellizco(p, ".pfo-enc [data-marco]", 1.5);
    const i1 = await img();
    await arrastrar(p, ".pfo-enc [data-marco]", 30, 40);
    const i2 = await img();
    ok(i0.w === 100 && i1.w > 130 && i2.y > i1.y + 4 && i2.x > i1.x + 4, `se acerca con dos dedos y se mueve con uno (${i1.w} %)`);
    ok(i2.x <= 0 && i2.y <= 0 && i2.x + i2.w >= 100, "sin dejar huecos en el marco");
    await captura(p, "ej-fotos-encuadre.png");
    await p.click(".pfo-enc [data-listo]");
    await espera(p, 300);
    const f1 = await foto("2026-06-06", "s20260606frente");
    ok(f1.ajuste && f1.ajuste.z > 1.3 && f1.ajuste.x > 0 && (await docs(p, "ej_fotos_grandes")).s20260606frente.datos === grande, "se guarda cómo se ve; la foto queda entera");
    ok(await p.$eval(".pfo-ver [data-foto] img", e => parseFloat(e.style.width)) > 130, "y así se ve en todos lados");
    await p.click("[data-que=editar]");
    await p.waitForSelector(".pfo-enc");
    await p.click("[data-normal]");
    await p.click(".pfo-enc [data-listo]");
    await espera(p, 300);
    ok(!(await foto("2026-06-06", "s20260606frente")).ajuste, "«Volver al original» lo deja como estaba");
    // De otro día.
    await p.click("[data-que=editar]");
    await p.waitForSelector(".pfo-enc");
    await p.fill(".pfo-enc [data-fecha]", "2026-06-20");
    await p.click(".pfo-enc [data-listo]");
    await espera(p, 400);
    const d1 = await docs(p, "ej_fotos");
    ok(d1["2026-06-20"] && d1["2026-06-20"].fotos.s20260606frente && !d1["2026-06-06"].fotos.s20260606frente && Object.keys(d1["2026-06-06"].fotos).length === 2, "cambiar la fecha la pasa a ese día y no toca las otras");
    ok(await txt(p, ".pfo-ver [data-titulo]") === "20 jun 2026", "y sigue a la vista");
    // Borrar.
    await p.click("[data-que=borrar]");
    await espera(p, 250);
    ok(!(await docs(p, "ej_fotos"))["2026-06-20"] && await hay(p, "#pfo-toast .undo-toast-btn") && (await docs(p, "ej_fotos_grandes")).s20260606frente, "al borrar se puede deshacer");
    ok(await txt(p, ".pfo-ver [data-titulo]") === "10 jul 2026", "y pasa a la de al lado");
    await p.click("#pfo-toast .undo-toast-btn");
    await espera(p, 300);
    ok(await foto("2026-06-20", "s20260606frente"), "«Deshacer» la devuelve");
    await p.click(".pfo-ver [data-pfo-cerrar]");
    // Un día entero, con su nota.
    await p.click("[data-pfo-dia='2026-10-07']");
    ok(/Borrar las 3 fotos/.test(await txt(p, hoja("pfo-dia-op"))), "cada día tiene sus opciones");
    await p.click(hoja("pfo-dia-op") + "[data-pfo-dia-borrar]");
    await espera(p, 400);
    ok(!(await docs(p, "ej_fotos"))["2026-10-07"] && (await meta(p, "ajustes_ejercicio")).fotos.ultima === "2026-09-08", "se borra el día y la última pasa a ser la anterior");
    await p.click("#pfo-toast .undo-toast-btn");
    await espera(p, 400);
    ok((await docs(p, "ej_fotos"))["2026-10-07"].nota === "Durmiendo mejor." && (await meta(p, "ajustes_ejercicio")).fotos.ultima === "2026-10-07", "«Deshacer» devuelve el día con su nota");
    // Cuando vence el Deshacer se borran las completas (cuenta y teléfono).
    await p.click("[data-pfo-dia='2026-05-08']");
    await p.click(hoja("pfo-dia-op") + "[data-pfo-dia-borrar]");
    await espera(p, 5400);
    const g2 = await docs(p, "ej_fotos_grandes");
    ok(!Object.keys(g2).some(id => id.startsWith("s20260508")) && Object.keys(g2).length === 14 && !(await enTelefono(p)).some(f => f.id.startsWith("s20260508")), "cuando vence, la foto completa se borra de verdad");
    // El peso y la nota de un día.
    await p.click("[data-pfo-dia='2026-10-07']");
    await p.click(hoja("pfo-dia-op") + "[data-pfo-dia-datos]");
    ok(await p.$eval("[data-pfo-datos-form] [name=kg]", x => x.value) === "78,2", "el peso de ese día, con coma");
    await p.fill("[data-pfo-datos-form] [name=kg]", "78,55");
    await p.fill("[data-pfo-datos-form] [name=nota]", "");
    await p.click("[data-pfo-datos-form] [type=submit]");
    await espera(p, 400);
    ok((await meta(p, "perfil_ejercicio")).pesajes["2026-10-07"] === 78.6 && !(await docs(p, "ej_fotos"))["2026-10-07"].nota && /78,6 kg/.test(await txt(p, ".pfo-dia header")), "se cambian el peso y la nota");
    await p.context().close();
  },

  // ---- Comparar, evolución y compartir ----
  async comparar() {
    const p = await pagina({ init: conCompartir });
    await lista(p, 6);
    await p.click("[data-pfo-comparar]");
    await p.waitForSelector(".pfo-cmpv");
    await espera(p, 300);
    const elegidas = () => p.$$eval(".pfo-cmpv select", ss => ss.map(s => s.selectedOptions[0].textContent).join(" → "));
    ok(await elegidas() === "8 may 2026 · 86,4 kg → 7 oct 2026 · 78,2 kg", `abre con la primera y la última (${await elegidas()})`);
    await p.selectOption(".pfo-cmpv [data-cual=a]", "s20260710frente");
    await espera(p, 200);
    ok(await elegidas() === "10 jul 2026 · 82,6 kg → 7 oct 2026 · 78,2 kg" && /^3 meses −4,4 kg/.test(await txt(p, ".pfo-cmpv [data-datos]")), `se elige otra fecha y los datos cambian (${await txt(p, ".pfo-cmpv [data-datos]")})`);
    await p.selectOption(".pfo-cmpv [data-cual=b]", "s20260508frente");
    await espera(p, 200);
    ok(/^8 may 2026.*10 jul 2026/.test(await elegidas()), "si las eliges al revés, se ordenan solas");
    await captura(p, "ej-fotos-comparar.png");
    // ¿No calzan? Se encuadra la de ahora con la de antes encima.
    await p.click(".pfo-cmpv [data-que=encuadrar]");
    await p.waitForSelector(".pfo-enc");
    ok(/la del 8 may 2026/.test(await txt(p, "[data-ayuda]")) && await p.$eval(".pfo-enc [data-fecha]", x => x.value) === "2026-07-10", "si no calzan, se encuadra ahí mismo con la otra de guía");
    await pellizco(p, ".pfo-enc [data-marco]", 1.3);
    await p.click(".pfo-enc [data-listo]");
    await espera(p, 300);
    ok(await p.$eval(".pfo-cmpv .pfo-cuadro.is-ahora img", e => parseFloat(e.style.width)) > 115 && /^8 may 2026.*10 jul 2026/.test(await elegidas()), "y la comparación ya la muestra encuadrada");
    await p.click("[data-modo=lado]");
    await espera(p, 200);
    ok((await p.$$(".pfo-par-foto")).length === 2, "también al lado");
    await pellizco(p, ".pfo-par-foto:first-child", 1.8);
    const t = await p.$$eval(".pfo-par-foto > div", ds => ds.map(d => d.style.transform));
    ok(t[0] === t[1] && /scale\(1\.[5-9]/.test(t[0]), `y se acercan juntas (${t[0]})`);
    await captura(p, "ej-fotos-al-lado.png");
    await p.click(".pfo-cmpv [data-pose=lado]");
    await espera(p, 200);
    ok(/^8 may 2026.*7 oct 2026/.test(await elegidas()), "cambia de pose");
    // La imagen para compartir.
    await p.click(".pfo-cmpv [data-que=compartir]");
    await p.waitForSelector(".pfo-comp-img img", { timeout: 8000 });
    const medida = () => p.$eval(".pfo-comp-img img", i => i.decode().then(() => `${i.naturalWidth}×${i.naturalHeight}`));
    ok(await medida() === "1080×1350" && !(await p.$eval("[data-op=peso]", x => x.checked)), "arma la imagen, sin tu peso si no lo eliges");
    await captura(p, "ej-fotos-compartir.png");
    const src = await p.$eval(".pfo-comp-img img", i => i.src);
    await p.click("[data-op=peso]");
    await p.waitForFunction(s => { const i = document.querySelector(".pfo-comp-img img"); return i && i.src !== s && !document.querySelector("[data-mandar]").disabled; }, src, { timeout: 8000 });
    await p.click("[data-mandar]");
    await espera(p, 200);
    const m = await p.evaluate(() => window.__mandado);
    ok(m.length === 1 && m[0].nombre === "mi-progreso-2026-10-07.jpg" && m[0].tipo === "image/jpeg" && m[0].bytes > 30000, "«Compartir» abre el menú del teléfono con la imagen");
    await p.keyboard.press("Escape");
    await espera(p, 300);
    await p.keyboard.press("Escape");
    await espera(p, 200);
    ok(!(await p.$(".pfo-cmpv")) && !(await hay(p, hoja("pfo-compartir"))), "Escape cierra de a una");
    // Una sola foto.
    await p.click("[data-pfo-ver=s20260908lado]");
    await p.waitForSelector(".pfo-ver");
    await espera(p, 300);
    await p.click("[data-que=compartir]");
    await espera(p, 500);
    ok((await p.evaluate(() => window.__mandado)).slice(-1)[0].nombre === "progreso-2026-09-08-lado.jpg", "una foto sola también se comparte (o se guarda en tu galería)");
    await p.click("[data-que=comparar]");
    await p.waitForSelector(".pfo-cmpv");
    ok(/^8 sep 2026.*7 oct 2026/.test(await elegidas()), "desde una foto, se compara con la última");
    await p.keyboard.press("Escape");
    await p.keyboard.press("Escape");
    // Evolución.
    await p.click("[data-pfo-evolucion]");
    await p.waitForSelector(".pfo-evo");
    await p.waitForFunction(() => /^3 de 6/.test(document.querySelector(".pfo-evo [data-cuenta]").textContent), null, { timeout: 9000 });
    ok(true, "la evolución pasa sola de una a otra");
    await p.click("[data-andar]");
    const en = await txt(p, ".pfo-evo [data-cuenta]");
    await espera(p, 1500);
    ok(await txt(p, ".pfo-evo [data-cuenta]") === en, "se puede pausar");
    await p.$eval(".pfo-evo [data-ir]", r => { r.value = 5; r.dispatchEvent(new Event("input", { bubbles: true })); });
    await espera(p, 700);
    ok(await txt(p, ".pfo-evo [data-fecha]") === "7 oct 2026" && await txt(p, ".pfo-evo [data-dice]") === "5 meses después · 78,2 kg", `y elegir la fecha (${await txt(p, ".pfo-evo [data-dice]")})`);
    await captura(p, "ej-fotos-evolucion.png");
    await p.context().close();
    const q = await pagina({ menosMovimiento: true });
    await lista(q, 6);
    await q.click("[data-pfo-evolucion]");
    await espera(q, 2600);
    ok(await txt(q, ".pfo-evo [data-cuenta]") === "1 de 6", "con «reducir movimiento» no arranca sola");
    await q.context().close();
  },

  // ---- La cámara con guía ----
  async camara() {
    // Lo que "ve" la cámara: rojo a la izquierda, azul a la derecha.
    const video = path.join(os.tmpdir(), `fotos-${process.pid}.mjpeg`);
    const cuadro = await molde.evaluate(() => { const c = document.createElement("canvas"); c.width = 640; c.height = 480; const g = c.getContext("2d"); g.fillStyle = "#e01010"; g.fillRect(0, 0, 320, 480); g.fillStyle = "#1010e0"; g.fillRect(320, 0, 320, 480); return c.toDataURL("image/jpeg", 0.9); });
    const jpg = Buffer.from(cuadro.split(",")[1], "base64");
    fs.writeFileSync(video, Buffer.concat(Array.from({ length: 10 }, () => jpg)));
    const nav = await chromium.launch({ args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream", `--use-file-for-fake-video-capture=${video}`] });
    const antes = b;
    b = nav;
    try {
      const espiar = () => {
        const md = navigator.mediaDevices, g = md.getUserMedia.bind(md);
        window.__pedidos = []; window.__pistas = [];
        md.getUserMedia = c => { window.__pedidos.push(c.video.facingMode.ideal); if (window.__sinPermiso) return Promise.reject(Object.assign(new Error("no"), { name: "NotAllowedError" })); return g(c).then(s => { window.__pistas.push(...s.getTracks()); return s; }); };
        if (!localStorage.getItem("manolo.fotos.camara")) localStorage.setItem("manolo.fotos.camara", JSON.stringify({ espera: 3, seguidas: true }));
      };
      const p = await pagina({ init: espiar, voz: true });
      await lista(p, 6);
      await p.click("[data-pfo-agregar]");
      await p.click("[data-pfo-camara]");
      await p.waitForSelector(".pfo-cam");
      await p.waitForFunction(() => document.querySelector(".pfo-cam video").videoWidth > 0, null, { timeout: 8000 });
      ok((await p.evaluate(() => window.__pedidos)).join() === "user" && await p.$eval(".pfo-cam [data-marco]", m => m.classList.contains("is-espejo")), "abre la de adelante, como un espejo");
      ok(await hay(p, ".pfo-cam [data-guia] .pfo-cuadro") && await txt(p, ".pfo-cam [data-caja-guia] span") === "La del 7 oct", "la última foto de esa pose, encima y transparente");
      await captura(p, "ej-fotos-camara.png");
      await contraste(p, "la cámara");
      await p.click("[data-voltear]");
      await espera(p, 500);
      ok((await p.evaluate(() => window.__pedidos)).join() === "user,environment" && !(await p.$eval(".pfo-cam [data-marco]", m => m.classList.contains("is-espejo"))), "se cambia a la de atrás (sin espejo)");
      await p.click("[data-voltear]");
      await espera(p, 500);
      // Las 3 seguidas.
      await p.click("[data-disparar]");
      await espera(p, 300);
      ok(await txt(p, ".pfo-cam [data-cuenta]") === "3" && await p.$eval("[data-disparar]", x => x.getAttribute("aria-label")) === "Parar", "cuenta atrás; el botón sirve para parar");
      await p.waitForSelector(".pfo-form [type=submit]", { timeout: 25000 });
      const dicho = await p.evaluate(() => window.__dichos);
      ok(dicho.join(" | ") === "De frente, en 3 segundos | Ahora, de lado | Ahora, de espalda | Listo. Ya puedes ver tus fotos.", `saca las 3 y te va diciendo (${dicho.length})`);
      ok((await p.$$eval("[data-pfo-pose-de]", s => s.map(x => x.value))).join() === "frente,lado,espalda" && await txt(p, ".pfo-form [type=submit]") === "Guardar las 3 fotos", "y las muestra para guardar");
      ok(await p.evaluate(() => window.__pistas.every(t => t.readyState === "ended")), "la cámara queda apagada");
      const color = await p.evaluate(async () => { const r = (await EjFotosDatos.Fotos.deGrupo("borrador"))[0], i = await createImageBitmap(r.blob), c = document.createElement("canvas"); c.width = i.width; c.height = i.height; const g = c.getContext("2d"); g.drawImage(i, 0, 0); const px = x => [...g.getImageData(x, i.height / 2, 1, 1).data]; return { izq: px(8), der: px(i.width - 8), ancho: i.width, alto: i.height }; });
      ok(color.izq[0] > 150 && color.izq[2] < 90 && color.der[2] > 150 && color.der[0] < 90, "la foto no sale en espejo");
      ok(Math.abs(color.ancho / color.alto - 0.75) < 0.01, `y es lo que se veía en el marco (${color.ancho} × ${color.alto})`);
      await p.click(".pfo-form [type=submit]");
      ok(await lista(p, 7), "se guardan con la fecha de hoy");
      // Parar la cuenta: no saca nada. De a una.
      await p.click("[data-pfo-agregar]");
      await p.click("[data-pfo-camara]");
      await p.waitForFunction(() => { const v = document.querySelector(".pfo-cam video"); return v && v.videoWidth > 0; }, null, { timeout: 8000 });
      await p.click("[data-disparar]");
      await espera(p, 1300);
      await p.click("[data-disparar]");
      await espera(p, 2600);
      ok(await p.$eval("[data-tomadas]", x => !x.children.length) && await txt(p, ".pfo-cam [data-cuenta]") === "", "si paras la cuenta, no saca ninguna");
      await p.click("[data-espera='0']");
      ok(await p.$eval("[data-seguidas]", x => x.disabled), "sin temporizador no hay «las 3 seguidas»");
      await p.click(".pfo-cam [data-pose=lado]");
      await p.click("[data-disparar]");
      await p.waitForSelector("[data-terminar]:not([hidden])", { timeout: 6000 });
      ok(await txt(p, "[data-terminar]") === "Ver la foto" && await p.$eval(".pfo-cam [data-pose=lado]", x => x.textContent) === "✓ Lado", "de a una: queda marcada y sigue la otra pose");
      await p.click(".pfo-cam [data-pfo-cerrar]");
      await p.waitForSelector(".pfo-form [type=submit]", { timeout: 6000 });
      ok(await txt(p, ".pfo-form [type=submit]") === "Guardar la foto", "al cerrar no se pierde lo que sacaste");
      await p.keyboard.press("Escape");
      await espera(p, 400);
      // Sin permiso: la del teléfono.
      await p.evaluate(() => { window.__sinPermiso = true; });
      await p.click("[data-pfo-descartar]");
      await espera(p, 300);
      await p.click("[data-pfo-agregar]");
      await p.click("[data-pfo-camara]");
      await p.waitForSelector(".pfo-cam-error:not([hidden])");
      ok(/No hay permiso para la cámara/.test(await txt(p, ".pfo-cam-error")) && await p.$eval("[data-disparar]", x => x.disabled), "sin permiso, dice cómo darlo");
      await captura(p, "ej-fotos-sin-permiso.png");
      await p.setInputFiles("[data-propia]", [archivo("x.jpg", await dibujo({ pose: "frente", cintura: 0 }))]);
      await p.waitForSelector("[data-terminar]:not([hidden])", { timeout: 6000 });
      ok(true, "y se puede usar la cámara del teléfono");
      await p.context().close();
    } finally {
      b = antes;
      await nav.close();
      fs.unlinkSync(video);
    }
  },

  // ---- Tu cuenta, otro teléfono, sin internet, avisos y buscador ----
  async cuenta() {
    // Un teléfono nuevo: las chicas al toque; las grandes, solo las que miras.
    const p = await pagina();
    await lista(p, 6);
    await espera(p, 900);
    ok((await enTelefono(p)).map(f => f.id).sort().join() === "s20260508frente,s20261007frente", "en un teléfono nuevo baja solo las 2 que se ven en grande");
    await p.click("[data-pfo-ver=s20260710lado]");
    await espera(p, 600);
    ok((await enTelefono(p)).some(f => f.id === "s20260710lado"), "y guarda la que abres");
    await p.keyboard.press("Escape");
    // Si tu cuenta no la recibe, no se pierde.
    await p.evaluate(() => { const o = db.batch; window.__batch = o; db.batch = () => Object.assign(o(), { commit: () => Promise.reject(Object.assign(new Error("no"), { code: "resource-exhausted" })) }); });
    await p.click("[data-pfo-agregar]");
    await p.setInputFiles(hoja("pfo-agregar") + "[data-pfo-archivos]", [archivo("a.jpg", await dibujo({ pose: "frente", cintura: 0 }, "2026:11:05 08:00:00"))]);
    await p.waitForSelector(".pfo-form [type=submit]", { timeout: 8000 });
    await p.click(".pfo-form [type=submit]");
    await p.waitForSelector(".is-borrador", { timeout: 6000 });
    ok(/No llegaron a tu cuenta/.test(await txt(p, "#pfo-toast")) && /Tienes 1 foto sin guardar/.test(await txt(p, ".is-borrador")), "si tu cuenta no la recibe, vuelve a «sin guardar»");
    await p.evaluate(() => { db.batch = window.__batch; });
    await p.click("[data-pfo-seguir]");
    await p.waitForSelector(".pfo-form [type=submit]");
    ok(await p.$eval("[data-pfo-grupo]", g => g.dataset.pfoGrupo) === HOY && await p.$eval("[data-pfo-pose-de]", s => s.value) === "frente", "con su fecha y su pose");
    await p.click(".pfo-form [type=submit]");
    ok(await lista(p, 7), "y se guarda al volver a intentar");
    // Una foto muy pesada entra igual en tu cuenta (se achica lo justo).
    const ruido = await molde.evaluate(() => {
      const c = document.createElement("canvas"), g = c.getContext("2d");
      c.width = 1500; c.height = 2000;
      const d = g.createImageData(1500, 2000);
      for (let i = 0; i < d.data.length; i++) d.data[i] = i % 4 === 3 ? 255 : Math.random() * 255;
      g.putImageData(d, 0, 0);
      return c.toDataURL("image/jpeg", 0.95);
    });
    const yaEstaban = Object.keys(await docs(p, "ej_fotos_grandes"));
    await p.click("[data-pfo-dia='2026-08-09']");
    await p.click(hoja("pfo-dia-op") + "[data-pfo-dia-mas]");
    await p.waitForSelector(hoja("pfo-agregar"));
    await p.setInputFiles(hoja("pfo-agregar") + "[data-pfo-archivos]", [archivo("pesada.jpg", Buffer.from(ruido.split(",")[1], "base64"))]);
    await p.waitForSelector(".pfo-form [type=submit]", { timeout: 15000 });
    await p.click(".pfo-form [type=submit]");
    await p.waitForFunction(([c, n]) => window.__fakeStore.colMap(c).size === n, [U + "ej_fotos_grandes", yaEstaban.length + 1], { timeout: 25000 });
    const pesada = Object.entries(await docs(p, "ej_fotos_grandes")).find(([id]) => !yaEstaban.includes(id))[1].datos.length;
    ok(pesada > 200000 && pesada <= 700000, `una foto muy pesada entra en tu cuenta (${Math.round(pesada / 1000)} de 700 mil caracteres)`);
    // Una que quedó a medio subir y otra borrada en otro aparato.
    const nueva = Object.keys((await docs(p, "ej_fotos"))[HOY].fotos)[0];
    await p.evaluate(async ([c, id, hoy]) => {
      localStorage.setItem("manolo.fotos.subir.test", JSON.stringify([id]));
      window.__fakeStore.colMap(c).delete(hoy);                 // no llegó
      window.__fakeStore.colMap(c).delete("2026-07-10");        // borrada en la computadora
      window.__fakeStore.notify();
    }, [U + "ej_fotos", nueva, HOY]);
    await espera(p, 300);
    await p.reload();
    await lista(p, 5);
    await p.waitForSelector(".is-borrador", { timeout: 6000 });
    ok(/Tienes 1 foto sin guardar/.test(await txt(p, ".is-borrador")), "una guardada que no llegó a subir vuelve a «sin guardar»");
    ok(!(await enTelefono(p)).some(f => f.id === "s20260710lado"), "la copia de una borrada en otro aparato se borra acá");
    await p.context().close();

    // Sin la grande (sin internet): la chica, y lo dice.
    const q = await pagina({ sinGrandes: true });
    await lista(q, 6);
    await q.click("[data-pfo-ver=s20260908frente]");
    await espera(q, 600);
    ok(await q.$eval(".pfo-ver [data-foto] .pfo-cuadro", e => e.classList.contains("is-chica") && /Sin internet/.test(getComputedStyle(e, "::after").content)), "sin internet se ve la chica y lo dice");
    await q.keyboard.press("Escape");
    // Un teléfono nuevo sin internet: no parece que no tuvieras ninguna.
    await q.evaluate(c => { window.__fakeStore.colMap(c).clear(); window.__fakeStore.servidor(false); }, U + "ej_fotos");
    await q.reload();
    await espera(q, 900);
    ok(/Falta internet/.test(await txt(q, "#pfo-app")) && !(await hay(q, "[data-pfo-agregar]")), "en un teléfono nuevo sin internet, dice que faltan bajar");
    await q.evaluate(([c, d]) => { Object.keys(d).forEach(k => window.__fakeStore.colMap(c).set(k, d[k])); window.__fakeStore.servidor(true); }, [U + "ej_fotos", dibujadas.ej_fotos]);
    ok(await lista(q, 6), "y aparecen cuando vuelve");
    // El recordatorio.
    await q.evaluate(() => { location.hash = "#inicio"; });
    await espera(q, 700);
    ok(/Tocan tus fotos de progreso/.test(await txt(q, "#mi-dia [data-md=fotos]")) && /hace 4 semanas/.test(await txt(q, "#mi-dia [data-md=fotos]")), "Mi día avisa cuando ya tocan");
    await q.click("#mi-dia [data-md=fotos]");
    await espera(q, 500);
    await q.click("[data-pfo-opciones]");
    await q.waitForSelector(hoja("pfo-opciones"));
    ok(await txt(q, hoja("pfo-opciones") + ".is-sel") === "4 semanas" && /Solo tú, entrando con tu cuenta/.test(await txt(q, hoja("pfo-opciones"))), "se elige cada cuánto, y dice quién las ve");
    await captura(q, "ej-fotos-opciones.png");
    await q.click("[data-pfo-cada='42']");
    await q.keyboard.press("Escape");
    await espera(q, 400);
    const aj = await meta(q, "ajustes_ejercicio");
    ok(aj.fotos.cada === 42 && aj.fotos.ultima === "2026-10-07" && !/Ya tocan/.test(await txt(q, "#pfo-app")), "con 6 semanas todavía no tocan");
    await q.evaluate(() => { location.hash = "#inicio"; });
    await espera(q, 600);
    ok(!(await q.$("#mi-dia [data-md=fotos]")), "y Mi día ya no lo dice");
    // El buscador.
    await q.evaluate(() => { location.hash = "#buscar"; });
    await espera(q, 500);
    await q.click("#panel-buscar input");
    await q.keyboard.type("fotos de prog");
    await espera(q, 500);
    ok(/Fotos de progreso/.test(await txt(q, "#panel-buscar")), "el buscador lleva a Fotos de progreso");
    await q.context().close();
  },

  // ---- Que entre bien y se lea en todas las pantallas ----
  async pantallas() {
    const cabe = async (p, que) => {
      const r = await p.evaluate(() => {
        const w = innerWidth, sale = [...document.querySelectorAll("#panel-ej-fotos *, .pfo-capa *, .pfo-hoja:not([hidden]) *")].filter(e => { if (e.closest(".pfo-cuadro, .pfo-tira, .pfo-par-foto, .lug-oculto, svg")) return false; const x = e.getBoundingClientRect(); return x.width && (x.right > w + 1 || x.left < -1); }).map(e => e.className || e.tagName);
        const chicos = [...document.querySelectorAll("#panel-ej-fotos button, .pfo-capa button, .pfo-capa select, .pfo-hoja:not([hidden]) button, .pfo-hoja:not([hidden]) .run-mas-op")].filter(e => { const x = e.getBoundingClientRect(); return x.width && (x.height < 39.5 || x.width < 35.5); }).map(e => `${e.className || e.outerHTML.slice(0, 40)} ${Math.round(e.getBoundingClientRect().width)}×${Math.round(e.getBoundingClientRect().height)}`);
        return { ancho: document.documentElement.scrollWidth <= w, sale: [...new Set(sale)].slice(0, 3), chicos: chicos.slice(0, 3) };
      });
      ok(r.ancho && !r.sale.length && !r.chicos.length, `${que}: entra y se toca bien${r.sale.length ? ` (se sale: ${r.sale.join(", ")})` : ""}${r.chicos.length ? ` (chicos: ${r.chicos.join(", ")})` : ""}`);
    };
    for (const [ancho, alto, esquema] of [[402, 778, "light"], [402, 778, "dark"], [320, 568, "light"], [375, 667, "dark"], [1280, 800, "light"]]) {
      const p = await pagina({ ancho, alto, esquema }), que = `${ancho} px ${esquema === "dark" ? "oscuro" : "claro"}`;
      await lista(p, 6);
      await cabe(p, `${que}, la pestaña`);
      const audita = ancho === 402;
      if (audita) await contraste(p, `${que}, la pestaña`);
      for (const [n, abre, cierra] of [
        ["ver", () => p.click("[data-pfo-ver]"), 1], ["encuadrar", async () => { await p.click("[data-pfo-ver]"); await p.waitForSelector(".pfo-ver"); await espera(p, 250); await p.click("[data-que=editar]"); }, 2],
        ["comparar", () => p.click("[data-pfo-comparar]"), 1], ["al lado", async () => { await p.click("[data-pfo-comparar]"); await p.waitForSelector(".pfo-cmpv"); await p.click("[data-modo=lado]"); }, 1],
        ["evolución", () => p.click("[data-pfo-evolucion]"), 1], ["opciones", () => p.click("[data-pfo-opciones]"), 1], ["un día", () => p.click("[data-pfo-dia]"), 1]]) {
        await abre();
        await espera(p, 450);
        await cabe(p, `${que}, ${n}`);
        if (audita) await contraste(p, `${que}, ${n}`);
        for (let i = 0; i < cierra; i++) { await p.keyboard.press("Escape"); await espera(p, 260); }
      }
      if (ancho === 1280) ok((await txts(p, "#panel-ej-fotos .fin-outer-tabs a")).join(" · ") === "Feed · Entrenamiento · Fotos · Rangos · Perfil", "en la computadora, la pestaña va arriba");
      await p.context().close();
    }
  }
};

(async () => {
  srv = await servidor();
  base = `http://localhost:${srv.address().port}`;
  b = await chromium.launch();
  molde = await (await b.newContext()).newPage();
  const cual = process.env.PARTE ? process.env.PARTE.split(",") : Object.keys(PARTES);
  dibujadas = await semilla(molde, SESIONES);
  for (const c of cual) {
    console.log(`\n— ${c}`);
    try { await PARTES[c](); } catch (e) { ok(false, `${c}: ${String(e && e.message).split("\n")[0]}`); }
  }
  await terminar(b, srv);
})();
