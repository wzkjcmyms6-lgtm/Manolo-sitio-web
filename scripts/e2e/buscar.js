// Pruebas de pantalla del buscador de Manolo (D-176, js/buscar-ui.js), con
// el año entero sembrado de scripts/e2e/wrapped.js (todas las secciones).
// - La lupa de arriba (44 px) abre #buscar con el foco en el campo; vacío:
//   la ayuda; lo último que buscaste.
// - Encuentra y abre: un perfume (su ficha), un lugar por su zona (su hoja),
//   un libro, un hábito, una carrera por su nota, una pantalla (Presupuesto),
//   un gasto (su hoja en Movimientos), un ejercicio (su ficha), un libro de
//   la Biblia (el lector) y "Buscar en la Biblia".
// - Sin tildes ni mayúsculas, todas las palabras, "Ver N más", nada
//   encontrado, Escape, la tecla / en la compu, "Buscar" en el menú.
// - Sin internet también; 390 y 320 px, oscuro y claro (contraste), 44 px.
// Uso: node scripts/e2e/buscar.js [carpeta-para-capturas]
const fs = require("fs");
const { chromium, servidor, ok, terminar, auditarContraste } = require("./comun.js");
const W = require("./wrapped.js");

const CAPTURAS = process.argv[2] || null;
if (CAPTURAS) fs.mkdirSync(CAPTURAS, { recursive: true });
// ¿Algo más ancho que la pantalla? (Si algo se sale, el teléfono agranda
// innerWidth junto con la página: se compara con el ancho de la pantalla.)
const entraAncho = p => p.evaluate(w => document.documentElement.scrollWidth <= w && innerWidth <= w, p.viewportSize().width);
const txt = (p, sel) => p.$eval(sel, el => el.innerText.replace(/\s+/g, " ").trim()).catch(() => "");
const hash = p => p.evaluate(() => location.hash);
// Los grupos y sus resultados, como se ven.
const resultados = p => p.$$eval("#bus-resultados .bus-grupo", gs => gs.map(g => ({
  grupo: g.querySelector("h2").childNodes[0].textContent.trim(),
  items: Array.from(g.querySelectorAll(".bus-item")).map(i => ({ t: i.querySelector("b").innerText.trim(), sub: (i.querySelector("small") || {}).innerText || "", tag: i.tagName, href: i.getAttribute("href") }))
})));
async function escribir(p, q) {
  await p.fill("#bus-q", q);
  await p.waitForTimeout(350);
}
// Una hoja o diálogo abierto que dice `texto`.
const hojaCon = (p, texto) => p.evaluate(t => Array.from(document.querySelectorAll(".js-sheet:not([hidden]), [role='dialog']")).some(el => {
  const r = el.getBoundingClientRect();
  return r.width > 0 && r.height > 0 && !el.closest("[hidden]") && el.innerText.includes(t);
}), texto);
async function irABuscar(p) {
  await p.click(".topbar-buscar");
  await p.waitForTimeout(300);
}
// Cierra las hojas abiertas con su ✕ (como uno) y vuelve al buscador.
async function volverABuscar(p) {
  for (let k = 0; k < 4; k++) {
    const x = await p.evaluateHandle(() => Array.from(document.querySelectorAll(".js-sheet:not([hidden]) button[data-cerrar-hoja], .js-sheet:not([hidden]) button[aria-label^='Cerrar'], [role='dialog'] button[aria-label^='Cerrar']"))
      .find(b => { const r = b.getBoundingClientRect(); return r.width > 0 && r.height > 0 && !b.closest("[hidden]"); }) || null);
    const el = x.asElement();
    if (!el) break;
    await el.click().catch(() => {});
    await p.waitForTimeout(350);
  }
  if ((await hash(p)) !== "#buscar") await p.evaluate(() => { location.hash = "#buscar"; });
  await p.waitForTimeout(400);
}
async function elegir(p, grupo, titulo) {
  const k = await p.evaluate(([g, t]) => {
    const sec = Array.from(document.querySelectorAll("#bus-resultados .bus-grupo")).find(s => s.querySelector("h2").childNodes[0].textContent.trim() === g);
    const it = sec && Array.from(sec.querySelectorAll(".bus-item")).find(i => i.querySelector("b").innerText.trim() === t);
    return it ? it.dataset.bus : null;
  }, [grupo, titulo]);
  if (k == null) return false;
  await p.click(`#bus-resultados [data-bus="${k}"]`);
  await p.waitForTimeout(700);
  return true;
}

async function fase1(browser, base, seed) {
  console.log("\nEl buscador: encontrar y abrir (390 px, oscuro)");
  const p = await W.abrir(browser, base, seed, { ancho: 390, alto: 844 });
  const lupa = await p.$eval(".topbar-buscar", b => { const r = b.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height), visible: r.width > 0 }; });
  ok(lupa.visible && lupa.w >= 44 && lupa.h >= 44, `la lupa arriba (${lupa.w} × ${lupa.h} px)`);
  await irABuscar(p);
  ok(await hash(p) === "#buscar" && await p.isVisible("#panel-buscar") && await p.evaluate(() => document.activeElement && document.activeElement.id === "bus-q"), "abre #buscar con el foco en el campo");
  ok(await p.evaluate(() => document.getElementById("verse-banner").hidden && document.getElementById("bus-q").getBoundingClientRect().top < 260), "sin el versículo de arriba: el campo queda arriba");
  ok(/Busca en todas tus secciones/.test(await txt(p, "#bus-resultados")) && !(await p.$(".bus-reciente")), "vacío: la ayuda (y todavía nada buscado)");
  if (CAPTURAS) await p.screenshot({ path: `${CAPTURAS}/buscar-vacio.png` });

  // Un perfume: su ficha.
  await escribir(p, "BLEU");
  let r = await resultados(p);
  ok(r[0] && r[0].grupo === "Perfumes" && r[0].items[0].t === "Bleu de Chanel" && /Chanel · Lo tienes/.test(r[0].items[0].sub) && r[0].items[0].tag === "A", `«BLEU»: Perfumes primero, Bleu de Chanel (${JSON.stringify(r[0] && r[0].items[0])})`);
  await p.waitForTimeout(300);
  ok(/^1 resultado\.$/.test(await txt(p, "#bus-estado")), `VoiceOver dice cuántos (${await txt(p, "#bus-estado")})`);
  if (CAPTURAS) await p.screenshot({ path: `${CAPTURAS}/buscar-bleu.png` });
  await elegir(p, "Perfumes", "Bleu de Chanel");
  ok(await hash(p) === "#perf-ficha/bleu" && /Bleu de Chanel/.test(await txt(p, "#panel-perf-ficha")), "tocarlo abre su ficha");
  await p.goBack();
  await p.waitForTimeout(500);
  ok(await hash(p) === "#buscar" && (await p.inputValue("#bus-q")) === "BLEU" && (await resultados(p)).length > 0, "al volver, sigue lo que buscaste");

  // Un lugar por su zona: su hoja.
  await escribir(p, "sopo");
  r = await resultados(p);
  const lug = r.find(g => g.grupo === "Lugares");
  ok(lug && ["Café del Sol", "Pizzería Napoli"].every(t => lug.items.some(i => i.t === t)), `«sopo»: los lugares de Sopocachi (${lug && lug.items.map(i => i.t).join(", ")})`);
  await elegir(p, "Lugares", "Café del Sol");
  ok(await hash(p) === "#lugares" && await hojaCon(p, "Café del Sol"), "abre Lugares con la hoja del Café del Sol");
  await volverABuscar(p);

  // Sin tildes; un libro (su hoja).
  await escribir(p, "cien anos");
  await elegir(p, "Libros", "Cien años de soledad");
  ok(await hash(p) === "#libros" && await hojaCon(p, "Cien años de soledad"), "«cien anos» (sin tilde): el libro, con su hoja");
  await volverABuscar(p);

  // Un hábito: su detalle.
  await escribir(p, "agua");
  r = await resultados(p);
  const hab = r.find(g => g.grupo === "Hábitos");
  ok(hab && hab.items[0].t === "💧 Tomar agua", `«agua»: el hábito (${hab && hab.items[0].t})`);
  await elegir(p, "Hábitos", "💧 Tomar agua");
  ok(await hash(p) === "#habitos" && await hojaCon(p, "Tomar agua"), "abre Hábitos con su detalle");
  await volverABuscar(p);

  // Una carrera por su nota; una pantalla.
  await escribir(p, "fondo largo");
  r = await resultados(p);
  const act = r.find(g => g.grupo === "Actividades");
  ok(act && act.items[0].t === "Fondo largo" && act.items[0].href === "#run-actividad/ayer" && /Running · 18 km/.test(act.items[0].sub), `«fondo largo»: la carrera (${act && act.items[0].sub})`);
  await escribir(p, "presupuesto");
  r = await resultados(p);
  ok(r[0] && r[0].grupo === "Ir a" && r[0].items[0].t === "Presupuesto" && r[0].items[0].href === "#fin-presupuesto", "«presupuesto»: la pantalla, primero");

  // Un gasto: su hoja en Movimientos; "Ver más".
  await escribir(p, "comida");
  r = await resultados(p);
  const fin = r.find(g => g.grupo === "Finanzas");
  ok(fin && fin.items.length === 5 && /^Gasto · Bs \d/.test(fin.items[0].sub) && await p.$('[data-bus-mas="Finanzas"]') !== null, `«comida»: tus gastos, 5 y "Ver más" (${fin && fin.items[0].sub})`);
  await p.click('[data-bus-mas="Finanzas"]');
  await p.waitForTimeout(200);
  ok((await resultados(p)).find(g => g.grupo === "Finanzas").items.length > 5, "«Ver más» los muestra todos");
  await elegir(p, "Finanzas", (await resultados(p)).find(g => g.grupo === "Finanzas").items[0].t);
  ok(await hash(p) === "#fin-movimientos" && await p.isVisible("#txn-sheet:not([hidden]), .txn-sheet:not([hidden])").catch(() => false) || await hojaCon(p, "Comida"), "abre su hoja en Movimientos");
  await volverABuscar(p);

  // Un ejercicio (su ficha) y la Biblia (el lector y buscar en sus versículos).
  await escribir(p, "sentadilla");
  r = await resultados(p);
  const ej = r.find(g => g.grupo === "Ejercicios");
  ok(ej && ej.items.length >= 1 && /Sentadilla/i.test(ej.items[0].t), `«sentadilla»: los ejercicios (${ej && ej.items.slice(0, 2).map(i => i.t).join(", ")})`);
  if (ej) {
    await elegir(p, "Ejercicios", ej.items[0].t);
    ok(await hojaCon(p, ej.items[0].t), "abre la ficha del ejercicio");
    await volverABuscar(p);
  }
  await escribir(p, "salmos");
  r = await resultados(p);
  const bib = r.find(g => g.grupo === "Biblia");
  ok(bib && bib.items.some(i => i.t === "Salmos") && bib.items.some(i => i.t === "Buscar «salmos» en la Biblia"), `«salmos»: el libro de la Biblia y buscar en ella (${bib && bib.items.map(i => i.t).join(", ")})`);

  // Todas las palabras; nada encontrado; Escape.
  await escribir(p, "bleu dior");
  ok(!(await resultados(p)).some(g => g.grupo === "Perfumes"), "«bleu dior»: todas las palabras tienen que estar");
  await escribir(p, "xyzqw");
  ok(/No encontré «xyzqw» en tus cosas/.test(await txt(p, "#bus-resultados")) && (await resultados(p)).some(g => g.grupo === "Biblia"), "nada encontrado: lo dice (y ofrece buscarlo en la Biblia)");
  await p.focus("#bus-q");
  await p.keyboard.press("Enter");
  await p.waitForTimeout(250);
  ok(await p.evaluate(() => location.hash === "#buscar"), "Enter sin nada tuyo: no te lleva a la Biblia");
  await p.focus("#bus-q");
  await p.keyboard.press("Escape");
  await p.waitForTimeout(200);
  ok((await p.inputValue("#bus-q")) === "" && /Lo último que buscaste/i.test(await txt(p, "#bus-resultados")) && /BLEU|sopo/i.test(await txt(p, ".bus-recientes")), "Escape borra; vacío: lo último que buscaste");
  await p.click(".bus-reciente");
  await p.waitForTimeout(300);
  ok((await p.inputValue("#bus-q")).length >= 2 && (await resultados(p)).length > 0, "tocar uno de los últimos lo busca de nuevo");
  // 44 px y sin salirse.
  await escribir(p, "a");
  await escribir(p, "co");
  const chicos = await p.$$eval("#panel-buscar button:not([hidden]), #panel-buscar a", els => els.filter(e => e.offsetParent).map(e => Math.round(e.getBoundingClientRect().height)).filter(h => h < 44));
  ok(!chicos.length, `botones y links de 44 px o más${chicos.length ? `: ${chicos.join(", ")}` : ""}`);
  ok(await entraAncho(p), "nada se sale a lo ancho");
  ok(!(await p.evaluate(auditarContraste)).length, "contraste de 4,5:1 o más");
  ok(!p.errores.length, `sin errores de página${p.errores.length ? `: ${p.errores[0]}` : ""}`);
  await p.context().close();
}

async function fase2(browser, base, seed, ancho, esquema) {
  console.log(`\nEl buscador: ${ancho} px, ${esquema === "light" ? "claro" : "oscuro"}${ancho > 768 ? ", la compu" : ""}`);
  const p = await W.abrir(browser, base, seed, { ancho, alto: ancho > 768 ? 900 : 640, esquema });
  if (ancho > 768) {
    // La compu: "Buscar" en el menú de la izquierda y la tecla /.
    ok(await p.isVisible("#nav-links .nav-buscar"), "«Buscar» en el menú de la izquierda");
    await p.keyboard.press("/");
    await p.waitForTimeout(400);
    ok(await hash(p) === "#buscar" && await p.evaluate(() => document.activeElement && document.activeElement.id === "bus-q"), "la tecla / abre el buscador con el foco en el campo");
  } else {
    await irABuscar(p);
    ok(await hash(p) === "#buscar", "la lupa abre el buscador");
  }
  await escribir(p, "sopocachi");
  if (CAPTURAS) await p.screenshot({ path: `${CAPTURAS}/buscar-sopocachi-${ancho}${esquema === "light" ? "-claro" : ""}.png` });
  ok((await resultados(p)).some(g => g.grupo === "Lugares"), "encuentra los lugares");
  ok(await entraAncho(p), "nada se sale a lo ancho");
  const malos = await p.evaluate(auditarContraste);
  ok(!malos.length, `contraste de 4,5:1 o más${malos.length ? `: «${malos[0].texto}» ${malos[0].k}` : ""}`);
  if (ancho <= 768) {
    // El menú ☰ también tiene "Buscar".
    await p.goto(`${base}/index.html#inicio`);
    await p.waitForTimeout(1200);
    // Sin conexión, la etiqueta ocupa el lugar de la hora: la lupa y el menú
    // siguen enteros y nada se sale (D-177).
    await p.evaluate(() => { document.querySelector("[data-net-status]").hidden = false; });
    await p.waitForTimeout(150);
    const barra = await p.evaluate(() => { const m = document.getElementById("menu-toggle").getBoundingClientRect(), l = document.querySelector(".topbar-buscar").getBoundingClientRect(); return { m: Math.round(m.width), l: Math.round(l.width), fin: Math.round(m.right) }; });
    ok(await entraAncho(p) && barra.m >= 34 && barra.l === 44 && barra.fin <= ancho, `sin conexión, la barra de arriba entra entera (menú ${barra.m} px, lupa ${barra.l} px)`);
    await p.evaluate(() => { document.querySelector("[data-net-status]").hidden = true; });
    await p.click("#menu-toggle");
    await p.waitForTimeout(350);
    await p.click("#nav-links .nav-buscar");
    await p.waitForTimeout(400);
    ok(await hash(p) === "#buscar", "menú ☰ › «Buscar»");
  }
  ok(!p.errores.length, `sin errores de página${p.errores.length ? `: ${p.errores[0]}` : ""}`);
  await p.context().close();
}

async function fase3(browser, base, seed) {
  console.log("\nEl buscador sin internet");
  const p = await W.abrir(browser, base, seed, { ancho: 390, alto: 844 });
  await p.context().setOffline(true);
  await irABuscar(p);
  await escribir(p, "elixir");
  const r = await resultados(p);
  ok(r[0] && r[0].items[0].t === "Sauvage Elixir", "sin internet encuentra igual (con lo que Manolo ya tiene)");
  await p.context().setOffline(false);
  await p.context().close();
}

if (require.main === module) (async () => {
  const srv = await servidor();
  const base = `http://localhost:${srv.address().port}`;
  const browser = await chromium.launch();
  const seed = await W.hacerSemilla(browser, base);
  await fase1(browser, base, seed);
  await fase2(browser, base, seed, 320, "dark");
  await fase2(browser, base, seed, 390, "light");
  await fase2(browser, base, seed, 1280, "dark");
  await fase3(browser, base, seed);
  await terminar(browser, srv);
})();
