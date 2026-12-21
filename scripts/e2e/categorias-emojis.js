// Pruebas de pantalla de Finanzas › Ajustes › Categorías: el selector de
// emojis nuevo (D-178): 637 emojis en 25 temas, buscador, sugeridos según el
// nombre y editar nombre o emoji de una categoría que ya existe.
// Uso: node scripts/e2e/categorias-emojis.js [carpeta-para-capturas]
const { chromium, servidor, abrir, ok, captura: capturar, terminar, auditarContraste } = require("./comun.js");

const CAPTURAS = process.argv[2] || null;
const captura = (p, n) => capturar(p, CAPTURAS, n);
const META = "users/test/meta";
const HASH = "#fin-herramientas-categorias";
const texto = (p, sel) => p.$eval(sel, el => el.innerText.replace(/\s+/g, " ").trim()).catch(() => "");
const sinDesborde = p => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
const doc = (p, id) => p.evaluate(([c, i]) => JSON.parse(JSON.stringify(window.__fakeStore.colMap(c).get(i) || null)), [META, id]);
const form = g => `.cat-subcategory-form[data-group-id="${g}"]`;
const dato = (p, g, k) => p.$eval(form(g), (f, key) => f.dataset[key] || "", k);
const botones = (p, sel) => p.$$eval(sel, bs => bs.map(b => b.dataset.emoji));
// Un movimiento de comida y uno de salario: cambiar nombre o emoji no los mueve de categoría.
const SEMILLA = { __SEED__: { "users/test/finanzas": {
  g1: { date: "2026-12-20", type: "gasto", category: "comida", payment: "efectivo", amount: 35, createdAt: 2 },
  i1: { date: "2026-12-01", type: "ingreso", category: "salario", payment: "debito", amount: 5000, createdAt: 1 }
}, [META]: {} } };

async function agregar(browser, base) {
  console.log("\nAgregar una subcategoría con el selector nuevo (390 px)");
  const p = await abrir(browser, base, SEMILLA, { hash: HASH, ancho: 390, alto: 844, zona: "America/La_Paz", fecha: "2026-12-21T10:00:00-04:00" });
  await p.waitForTimeout(900);
  ok(await p.isVisible("#panel-fin-herramientas-categorias"), "abre Ajustes › Categorías");
  ok(await p.$$eval("#panel-fin-herramientas-categorias .emoji-choice", bs => bs.length) === 0, "sin formularios abiertos no hay ni un botón de emoji escondido (antes 199 por sección)");

  await p.click('[data-add-sub="transporte"]');
  await p.waitForTimeout(200);
  ok(await p.isVisible(form("transporte")), "el + de Transporte abre su formulario");
  ok(await p.evaluate(() => document.activeElement && document.activeElement.matches('[data-fe-nombre]')), "el cursor queda en el nombre");
  ok(await p.$eval(`${form("transporte")} [data-fe-grupo="transporte"]`, b => b.classList.contains("is-on") && b.getAttribute("aria-selected") === "true"), "abre en el tema Transporte (el que más se parece a la sección)");
  ok(await p.$$eval(`${form("transporte")} [data-fe-grupo]`, bs => bs.length) === 25, "25 temas para elegir");
  const grilla = await botones(p, `${form("transporte")} [data-fe-grilla] .emoji-choice`);
  ok(grilla.length === 28 && grilla.includes("🚡") && grilla.includes("🚐") && grilla.includes("🚕"), `Transporte: 28 emojis con teleférico, trufi y taxi (${grilla.length})`);
  ok(await p.$eval(`${form("transporte")} [data-emoji="🚡"]`, b => b.getAttribute("aria-label") === "Teleférico"), "cada emoji tiene nombre en español para VoiceOver");
  ok(await p.$eval(`${form("transporte")} [data-fe-actual]`, s => s.classList.contains("is-vacio") && s.getAttribute("aria-label") === "Todavía sin emoji"), "todavía sin emoji elegido");

  // Escribir el nombre sugiere y elige el más preciso.
  await p.type(`${form("transporte")} [data-fe-nombre]`, "Teleférico", { delay: 15 });
  await p.waitForTimeout(150);
  ok(await dato(p, "transporte", "feEmoji") === "🚡", "al escribir «Teleférico» elige 🚡 solo");
  ok(await texto(p, `${form("transporte")} [data-fe-actual]`) === "🚡", "la vista previa muestra 🚡");
  ok(/Sugeridos para «Teleférico»/.test(await texto(p, `${form("transporte")} [data-fe-sugeridos]`)), "«Sugeridos para «Teleférico»»");
  const sug = await botones(p, `${form("transporte")} .fe-sug-lista .emoji-choice`);
  ok(sug[0] === "🚡" && await p.$eval(`${form("transporte")} .fe-sug-lista .emoji-choice`, b => b.getAttribute("aria-pressed") === "true"), `el primer sugerido está marcado (${sug.join(" ")})`);
  ok(await p.$eval(`${form("transporte")} [data-fe-grilla] [data-emoji="🚡"]`, b => b.classList.contains("selected")), "también marcado en la grilla");

  // Cambiar de tema.
  await p.click(`${form("transporte")} [data-fe-grupo="auto"]`);
  await p.waitForTimeout(120);
  const auto = await botones(p, `${form("transporte")} [data-fe-grilla] .emoji-choice`);
  ok(auto[0] === "⛽" && auto.includes("🛞") && auto.includes("🅿️"), `tema Auto: gasolina, llantas, parqueo (${auto.length})`);
  ok(await p.$eval(`${form("transporte")} [data-fe-grupo="transporte"]`, b => !b.classList.contains("is-on") && b.getAttribute("aria-selected") === "false"), "la pestaña anterior se apaga");

  // Buscador.
  await p.fill(`${form("transporte")} [data-fe-buscar]`, "llanta");
  await p.waitForTimeout(120);
  ok((await botones(p, `${form("transporte")} [data-fe-grilla] .emoji-choice`))[0] === "🛞", "buscar «llanta» → 🛞");
  ok(await p.$$eval(`${form("transporte")} .fe-grupo.is-on`, bs => bs.length) === 0, "mientras buscas, ningún tema queda marcado");
  await p.fill(`${form("transporte")} [data-fe-buscar]`, "zzz");
  await p.waitForTimeout(120);
  ok(/No encontré emojis para «zzz»/.test(await texto(p, `${form("transporte")} [data-fe-vacio]`)), "sin resultados lo dice");
  await p.press(`${form("transporte")} [data-fe-buscar]`, "Enter");
  await p.waitForTimeout(150);
  const sinGuardar = d => !d || !d.groups.some(g => g.items.some(i => /Teleférico/.test(i.label)));
  ok(await p.isVisible(form("transporte")) && sinGuardar(await doc(p, "categorias_gasto")), "«Buscar» del teclado no guarda la categoría");
  await p.fill(`${form("transporte")} [data-fe-buscar]`, "🦩");
  await p.waitForTimeout(120);
  ok((await botones(p, `${form("transporte")} [data-fe-grilla] .emoji-choice`)).join() === "🦩", "un emoji escrito con el teclado también sale");

  // Elegir a mano: los sugeridos ya no lo cambian.
  await p.click(`${form("transporte")} [data-fe-grupo="transporte"]`);
  await p.waitForTimeout(120);
  ok(await p.$eval(`${form("transporte")} [data-fe-buscar]`, i => i.value === ""), "tocar un tema limpia la búsqueda");
  await p.click(`${form("transporte")} [data-fe-grilla] [data-emoji="🚠"]`);
  await p.fill(`${form("transporte")} [data-fe-nombre]`, "Teleférico rojo");
  await p.waitForTimeout(120);
  ok(await dato(p, "transporte", "feEmoji") === "🚠" && await texto(p, `${form("transporte")} [data-fe-actual]`) === "🚠", "lo que eliges a mano se queda aunque sigas escribiendo");
  await captura(p, "categorias-emojis-agregar-390.png");
  ok(await sinDesborde(p), "no se mueve de lado");
  const medidas = await p.$$eval(`${form("transporte")} [data-fe-grilla] .emoji-choice`, bs => bs.map(b => Math.min(b.getBoundingClientRect().width, b.getBoundingClientRect().height)));
  ok(Math.min(...medidas) >= 44, `cada emoji mide ${Math.round(Math.min(...medidas))} px o más (≥ 44)`);
  ok(await p.$eval(`${form("transporte")} .fe-grupos`, f => f.scrollWidth > f.clientWidth && getComputedStyle(f).overflowX === "auto"), "los temas se deslizan de lado");

  const antes = await doc(p, "categorias_gasto");
  await p.click(`${form("transporte")} button[type=submit]`);
  await p.waitForTimeout(500);
  const gasto = await doc(p, "categorias_gasto");
  const tr = gasto && gasto.groups.find(g => g.id === "transporte");
  const nuevo = tr && tr.items.find(i => i.label === "Teleférico rojo");
  ok(!!nuevo && nuevo.emoji === "🚠" && nuevo.id === "teleferico_rojo" && nuevo.icon === "otherCategory", `se guarda «Teleférico rojo» con 🚠 (${JSON.stringify(nuevo || (tr && tr.items))})`);
  const otras = d => JSON.stringify(d.groups.filter(g => g.id !== "transporte"));
  ok(gasto && antes && gasto.groups.length === antes.groups.length && otras(gasto) === otras(antes), `las demás secciones quedan igual (${gasto && gasto.groups.length} secciones)`);
  ok(await p.isHidden(form("transporte")) && await p.$$eval("#category-groups .emoji-choice", bs => bs.length) === 0, "el formulario se cierra y se desarma");
  ok(/Teleférico rojo/.test(await texto(p, '.cat-group[data-section-id="transporte"]')) && await p.$eval('.cat-group[data-section-id="transporte"] [data-item-id="teleferico_rojo"] .cat-emoji', s => s.textContent === "🚠"), "aparece en la lista con su emoji");

  // Sin emoji no se agrega: lo pide.
  await p.click('[data-add-sub="otros"]');
  await p.waitForTimeout(150);
  await p.type(`${form("otros")} [data-fe-nombre]`, "Xyzw", { delay: 10 });
  await p.waitForTimeout(100);
  ok(await dato(p, "otros", "feEmoji") === "", "un nombre sin sugeridos no elige nada solo");
  await p.click(`${form("otros")} button[type=submit]`);
  await p.waitForTimeout(150);
  ok(await p.isVisible(`${form("otros")} [data-fe-error]`) && /Elige un emoji/.test(await texto(p, `${form("otros")} [data-fe-error]`)), "sin emoji avisa «Elige un emoji…»");
  ok(!(await doc(p, "categorias_gasto")).groups.find(g => g.id === "otros").items.some(i => i.label === "Xyzw"), "y no guarda nada");
  await p.click(`${form("otros")} [data-fe-grilla] .emoji-choice`);
  await p.waitForTimeout(80);
  ok(await p.isHidden(`${form("otros")} [data-fe-error]`), "al elegir uno, el aviso se va");
  // Cancelar deja todo a cero.
  await p.click(`${form("otros")} .cat-sub-cancel`);
  await p.waitForTimeout(100);
  await p.click('[data-add-sub="otros"]');
  await p.waitForTimeout(150);
  ok(await p.$eval(`${form("otros")} [data-fe-nombre]`, i => i.value === "") && await dato(p, "otros", "feEmoji") === "" && await p.$eval(`${form("otros")} [data-fe-actual]`, s => s.classList.contains("is-vacio")), "«Cancelar» deja el formulario a cero");
  await p.click('[data-add-sub="otros"]');
  await p.waitForTimeout(100);
  ok(await p.isHidden(form("otros")), "el + otra vez lo cierra");
  ok(!p.errores.length, "sin errores de página");
  await p.context().close();
}

async function editar(browser, base) {
  console.log("\nEditar nombre y emoji de categorías que ya existen");
  const p = await abrir(browser, base, SEMILLA, { hash: HASH, ancho: 390, alto: 844, zona: "America/La_Paz", fecha: "2026-12-21T10:00:00-04:00" });
  await p.waitForTimeout(900);
  ok(await p.$eval('[data-cat-editar="comida"]', b => b.getAttribute("aria-label") === "Editar Comida"), "cada categoría tiene su ✏️ «Editar»");
  ok(await p.$$eval('[data-item-id="otros"] [data-cat-editar]', bs => bs.length) === 1 && await p.$$eval('[data-item-id="otros"] [data-delete-cat]', bs => bs.length) === 0, "«Otros» se puede editar pero no borrar");

  // Comida (con ícono): cambiar nombre y emoji.
  await p.click('[data-cat-editar="comida"]');
  await p.waitForTimeout(200);
  ok(await p.$eval(`${form("comida")} [data-fe-nombre]`, i => i.value === "Comida") && /Guardar/.test(await texto(p, `${form("comida")} button[type=submit]`)), "abre con su nombre y el botón «Guardar»");
  ok(await p.$$eval(`${form("comida")} [data-fe-actual] .fe-actual-icono svg`, s => s.length) === 1, "la vista previa muestra su ícono de siempre");
  ok(await dato(p, "comida", "feEmoji") === "" && await dato(p, "comida", "editId") === "comida", "al editar no elige un emoji solo");
  ok(await p.$eval(`${form("comida")} [data-fe-grupo="comida"]`, b => b.classList.contains("is-on")), "abre en el tema Comida");
  await p.fill(`${form("comida")} [data-fe-nombre]`, "Comida diaria");
  await p.click(`${form("comida")} [data-fe-grilla] [data-emoji="🍲"]`);
  await p.waitForTimeout(80);
  await captura(p, "categorias-emojis-editar-390.png");
  await p.click(`${form("comida")} button[type=submit]`);
  await p.waitForTimeout(500);
  let gasto = await doc(p, "categorias_gasto");
  const comida = gasto && gasto.groups.find(g => g.id === "comida").items.find(i => i.id === "comida");
  ok(!!comida && comida.label === "Comida diaria" && comida.emoji === "🍲" && comida.icon === "food", `«Comida» → «Comida diaria» con 🍲, mismo id (${JSON.stringify(comida)})`);
  ok(/Guardar|Agregar/.test(await texto(p, `${form("comida")} button[type=submit]`)) && await p.isHidden(form("comida")), "se cierra al guardar");

  // Solo el nombre: el ícono se queda.
  await p.click('[data-cat-editar="transporte"]');
  await p.waitForTimeout(150);
  await p.fill(`${form("transporte")} [data-fe-nombre]`, "Transporte público");
  await p.waitForTimeout(80);
  ok(await dato(p, "transporte", "feEmoji") === "", "cambiar el nombre no le pone emoji");
  await p.click(`${form("transporte")} button[type=submit]`);
  await p.waitForTimeout(500);
  gasto = await doc(p, "categorias_gasto");
  const tr = gasto.groups.find(g => g.id === "transporte").items.find(i => i.id === "transporte");
  ok(tr.label === "Transporte público" && !("emoji" in tr) && tr.icon === "transport", "solo nombre: se queda con su ícono");

  // Ingresos: Salario con 💵.
  await p.click('[data-cat-editar="salario"]');
  await p.waitForTimeout(150);
  ok(await p.$eval(`${form("__ingreso")} [data-fe-grupo="dinero"]`, b => b.classList.contains("is-on")), "un ingreso abre en el tema Dinero");
  await p.click(`${form("__ingreso")} [data-fe-grilla] [data-emoji="💵"]`);
  await p.click(`${form("__ingreso")} button[type=submit]`);
  await p.waitForTimeout(500);
  const ing = await doc(p, "categorias_ingreso");
  ok(ing && ing.list.length === 1 && ing.list[0].id === "salario" && ing.list[0].label === "Salario" && ing.list[0].emoji === "💵", `Salario con 💵 (${JSON.stringify(ing && ing.list)})`);

  // Los movimientos siguen en su categoría, con el nombre y emoji nuevos.
  await p.evaluate(() => { location.hash = "#fin-movimientos"; });
  await p.waitForTimeout(600);
  const lista = await texto(p, "#finance-list");
  ok(/Comida diaria/.test(lista) && /🍲/.test(lista), `el gasto de comida ahora dice «Comida diaria» 🍲 (${lista.slice(0, 120)})`);
  ok(/💵/.test(lista), "el ingreso de salario lleva 💵");
  ok(!p.errores.length, "sin errores de página");
  await p.context().close();
}

async function nuevaSeccion(browser, base, ancho) {
  console.log(`\n«Crear nueva categoría» con emoji (${ancho} px)`);
  const p = await abrir(browser, base, SEMILLA, { hash: HASH, ancho, alto: 760 });
  await p.waitForTimeout(900);
  await p.click("#new-group-toggle");
  await p.waitForTimeout(150);
  ok(await p.isVisible("#new-group-form [data-fe-grilla]"), "el formulario trae el selector de emojis");
  await p.type("#new-group-name", "Gimnasio", { delay: 15 });
  await p.waitForTimeout(120);
  ok(await p.$eval("#new-group-form", f => f.dataset.feEmoji === "🏋️") && await texto(p, "#new-group-form [data-fe-actual]") === "🏋️", "«Gimnasio» → 🏋️");
  ok(await sinDesborde(p), "no se mueve de lado");
  await captura(p, `categorias-emojis-nueva-${ancho}.png`);
  await p.click('#new-group-form button[type=submit]');
  await p.waitForTimeout(500);
  const gasto = await doc(p, "categorias_gasto");
  const g = gasto && gasto.groups.find(x => x.id === "gimnasio");
  ok(!!g && g.nombre === "Gimnasio" && g.items[0].label === "Gimnasio" && g.items[0].emoji === "🏋️", `sección nueva con su primera categoría 🏋️ (${JSON.stringify(g)})`);
  ok(await p.isHidden("#new-group-form") && await p.isVisible("#new-group-toggle") && await p.$eval("#new-group-form [data-fe-sel]", s => s.innerHTML === ""), "se cierra y se desarma");
  ok(!p.errores.length, "sin errores de página");
  await p.context().close();
}

async function claro(browser, base) {
  console.log("\nModo claro: se lee bien");
  const p = await abrir(browser, base, SEMILLA, { hash: HASH, ancho: 390, alto: 844, esquema: "light" });
  await p.waitForTimeout(900);
  await p.click('[data-add-sub="comida"]');
  await p.waitForTimeout(150);
  await p.type(`${form("comida")} [data-fe-nombre]`, "Salteñas", { delay: 10 });
  await p.evaluate(sel => { document.activeElement.blur(); const f = document.querySelector(sel); scrollTo(0, f.getBoundingClientRect().top + scrollY - 80); }, form("comida"));
  await p.waitForTimeout(200);
  ok(await dato(p, "comida", "feEmoji") === "🥟", "«Salteñas» → 🥟");
  // Los emojis son dibujos de colores: el contraste se mide en los textos.
  const malos = (await p.evaluate(auditarContraste)).filter(m => !/\p{Extended_Pictographic}/u.test(m.texto));
  ok(!malos.length, `contraste de 4,5:1 o más (${JSON.stringify(malos.slice(0, 3))})`);
  await captura(p, "categorias-emojis-claro-390.png");
  ok(!p.errores.length, "sin errores de página");
  await p.context().close();
}

(async () => {
  const srv = await servidor();
  const base = `http://localhost:${srv.address().port}`;
  const browser = await chromium.launch();
  try {
    await agregar(browser, base);
    await editar(browser, base);
    await nuevaSeccion(browser, base, 320);
    await nuevaSeccion(browser, base, 390);
    await claro(browser, base);
  } catch (err) {
    ok(false, "la prueba se cortó: " + err.message);
  }
  await terminar(browser, srv);
})();
