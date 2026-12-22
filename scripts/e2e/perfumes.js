// Pruebas de pantalla de Perfumes (D-169; docs/PERFUMES.md).
// La tarjeta de Inicio, vacío, la barra propia (Colección · Hoy · + · Quiero ·
// Números), agregar uno que tienes (con foto, notas, familias sugeridas por
// sus notas y calificarlo ahí mismo; ofrecer pasarlo a Finanzas), la ficha
// (tu nota, me lo puse hoy y cómo te fue, calificar con tu propia nota,
// cuánto le queda, favorito, editar quitando una calificación, ya no lo
// tengo y volver a comprarlo, borrar con Deshacer), lo que quieres (va con tu
// gusto, lo compré → Finanzas en Higiene y fragancias) y lo que probaste,
// la colección (formatos, filtros, orden, buscar por nota, favoritos, los
// que probaste y los que ya no tienes), Hoy (el clima de La Paz y de Santa
// Cruz, la ocasión, me lo pongo, el diario: cambiar, borrar con Deshacer y
// anotar otro día), Tus números y la copia de seguridad con la foto; 390 y
// 320 px, la compu, oscuro y claro (contraste) y botones de 44 px.
// Sus datos de internet con la IA (D-170, con un puente de mentira): sin
// puente o con uno viejo no hay botón; con el nombre llena la foto, las
// notas, la reseña de la comunidad y para qué es mejor (solo lo vacío; lo
// tuyo se queda), no lo encontró, sin nombre, sin internet, y la ficha con
// "Lo que dice la comunidad".
// Uso: node scripts/e2e/perfumes.js [carpeta-para-capturas]
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { chromium, servidor, abrir, ok, captura: capturar, terminar, auditarContraste } = require("./comun.js");

const CAPTURAS = process.argv[2] || null;
const captura = (p, n) => capturar(p, CAPTURAS, n);
const ZONA = "America/La_Paz";
const FECHA = "2026-11-23T09:00:00-04:00";   // lunes, 9 de la mañana
const HOY = "2026-11-23", AYER = "2026-11-22";
const COL = "users/test/perfumes", USOS = "users/test/perfumes_usos";
const FIX = path.join(__dirname, "../../tests/fixtures/clima");
const LA_PAZ = fs.readFileSync(path.join(FIX, "la-paz-2026-11-23.json"), "utf8");
const SANTA_CRUZ = fs.readFileSync(path.join(FIX, "santa-cruz-2026-11-23.json"), "utf8");
const txt = (p, sel) => p.$eval(sel, el => el.innerText.replace(/\s+/g, " ").trim()).catch(() => "");
const sobra = p => p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
const docs = (p, c) => p.evaluate(x => Object.fromEntries(window.__fakeStore.colMap(x)), c || COL);
const porNombre = async (p, nombre) => Object.entries(await docs(p)).find(([, d]) => d.nombre === nombre) || [null, null];
const ir = (p, h) => p.evaluate(x => { location.hash = x; }, h);
const toast = p => txt(p, "#pf-toast .undo-toast-msg");
const hoja = n => `.${n}:not([hidden])`;
const enForm = s => `.pf-hoja-form:not([hidden]) ${s}`;
const marcar = (p, nombre, valor) => p.click(enForm(`input[name="${nombre}"][value="${valor}"]`), { force: true });
const fotosIDB = p => p.evaluate(() => window.PerfumesDatos.Fotos.todas().then(rs => rs.map(r => ({ id: r.id, perfumeId: r.perfumeId, tipo: r.blob.type }))));
// El clima de mentira (como Open-Meteo): Santa Cruz al sur de -17, La Paz si no.
async function clima(ctx) {
  await ctx.route(/api\.open-meteo\.com\/v1\/forecast/, r => {
    const lat = Number(new URL(r.request().url()).searchParams.get("latitude"));
    return r.fulfill({ status: 200, contentType: "application/json", headers: { "Access-Control-Allow-Origin": "*" }, body: lat < -17 ? SANTA_CRUZ : LA_PAZ });
  });
}
const abrirP = (browser, base, seed, o) => abrir(browser, base, { __SEED__: seed || {} }, Object.assign({ zona: ZONA, fecha: FECHA, ancho: 390, rutas: clima }, o || {}));
// Botones y links de un panel que miden menos de 44 px de alto.
const chicos = (p, panel) => p.$$eval(`${panel} button:not([hidden]), ${panel} a`, els => els.filter(e => e.offsetParent && !e.closest("[aria-hidden='true']")).map(e => { const r = e.getBoundingClientRect(); return { t: (e.getAttribute("aria-label") || e.textContent).trim().slice(0, 24), h: Math.round(r.height) }; }).filter(x => x.h < 44));
async function contraste(p, ys) {
  let malos = [];
  for (const y of ys || [0]) {
    await p.evaluate(v => window.scrollTo(0, v), y);
    await p.waitForTimeout(120);
    malos = malos.concat(await p.evaluate(auditarContraste));
  }
  await p.evaluate(() => window.scrollTo(0, 0));
  return malos;
}
const mostrarMalos = m => (m.length ? `: ${m.slice(0, 3).map(x => `«${x.texto}» ${x.k} (${x.donde})`).join(" · ")}` : "");
// Una foto de un frasco hecha en la página → al input de la foto del formulario.
function elegirFoto(p) {
  return p.evaluate(() => new Promise(res => {
    const c = document.createElement("canvas"); c.width = 900; c.height = 1200;
    const g = c.getContext("2d");
    g.fillStyle = "#efe9df"; g.fillRect(0, 0, 900, 1200);
    g.fillStyle = "#2b5aa8"; g.fillRect(250, 400, 400, 650);
    g.fillStyle = "#c9a227"; g.fillRect(380, 250, 140, 150);
    c.toBlob(b => {
      const dt = new DataTransfer();
      dt.items.add(new File([b], "frasco.jpg", { type: "image/jpeg" }));
      const inp = document.querySelector(".pf-hoja-form:not([hidden]) [data-pf-foto]");
      inp.files = dt.files;
      inp.dispatchEvent(new Event("change", { bubbles: true }));
      res();
    }, "image/jpeg", 0.9);
  }));
}
async function mas(p, que) {
  await p.locator("[data-perf-mas]").locator("visible=true").first().click();
  await esperarHoja(p, "pf-hoja-mas");
  await p.waitForTimeout(250);
  if (que) {
    await p.click(`${hoja("pf-hoja-mas")} [data-pf-nuevo="${que}"]`);
    await p.waitForSelector(enForm(".pf-form"), { timeout: 4000 });
    await p.waitForTimeout(250);
  }
}
const guardarForm = async p => { await p.click(enForm('button[type="submit"]')); await p.waitForTimeout(700); };
// Una hoja abierta (y quieta: sube con una animación).
const esperarHoja = async (p, n) => { await p.waitForSelector(hoja(n), { timeout: 4000 }); await p.waitForTimeout(350); };

// Lo que ya está guardado (para la colección, Hoy y los números).
const SEED = {
  [COL]: {
    bleu: { nombre: "Bleu de Chanel", marca: "Chanel", estado: "tengo", formato: "frasco", concentracion: "edp", anio: 2014, familias: ["amaderado", "citrico", "aromatico"],
      notas: { salida: ["Pomelo", "Limón", "Menta"], corazon: ["Jengibre", "Jazmín"], fondo: ["Incienso", "Sándalo", "Cedro"] }, ocasiones: ["trabajo", "diario"],
      cal: { olor: 9, duracion: 8, proyeccion: 7, versatilidad: 10, cumplidos: 9 }, ml: 100, nivel: 60, precio: 1150, compra: "2026-03-10", favorito: true, creado: 1 },
    elixir: { nombre: "Sauvage Elixir", marca: "Dior", estado: "tengo", formato: "decant", concentracion: "elixir", familias: ["especiado", "ambar"],
      notas: { salida: ["Canela", "Nuez moscada"], fondo: ["Ámbar", "Vainilla"] }, ocasiones: ["cita", "salir"], cal: { olor: 9, duracion: 10 }, ml: 10, nivel: 15, precio: 180, creado: 2 },
    acqua: { nombre: "Acqua di Giò Profumo", marca: "Giorgio Armani", estado: "tengo", formato: "frasco", concentracion: "parfum", familias: ["acuatico", "aromatico"],
      notas: { salida: ["Notas marinas", "Bergamota"] }, nota: 7.5, ml: 75, nivel: 90, creado: 3 },
    muestra: { nombre: "Terre d'Hermès", marca: "Hermès", estado: "tengo", formato: "muestra", familias: ["amaderado", "citrico"], ml: 2, creado: 4 },
    aventus: { nombre: "Aventus", marca: "Creed", estado: "quiero", prioridad: 3, precioObjetivo: 2800, familias: ["frutal", "amaderado"], notas: { salida: ["Piña", "Bergamota"], fondo: ["Almizcle"] }, creado: 5 },
    baccarat: { nombre: "Baccarat Rouge 540", marca: "Maison Francis Kurkdjian", estado: "quiero", prioridad: 1, precioObjetivo: 3500, familias: ["ambar", "dulce"], creado: 6 },
    ombre: { nombre: "Ombré Leather", marca: "Tom Ford", estado: "probado", probado: "2026-11-20", probadoDonde: "Tienda del mall", familias: ["cuero"], cal: { olor: 6 }, creado: 7 },
    invictus: { nombre: "Invictus", marca: "Paco Rabanne", estado: "fuera", fueraMotivo: "termine", fueraFecha: "2026-10-01", familias: ["acuatico", "dulce"], nota: 4, creado: 8 }
  },
  [USOS]: {
    u1: { perfumeId: "bleu", fecha: "2026-11-21", ocasion: "trabajo", horas: 8, rociadas: 5, cumplidos: 2, comentario: "Me preguntaron cuál era" },
    u2: { perfumeId: "elixir", fecha: "2026-11-15", ocasion: "cita", horas: 10, rociadas: 2, cumplidos: 1 },
    u3: { perfumeId: "bleu", fecha: "2026-11-02", horas: 6 },
    u4: { perfumeId: "acqua", fecha: "2026-08-30", horas: 5 }
  }
};
// Las categorías de Finanzas con "Higiene y fragancias" (la de los perfumes).
const CATEGORIAS = { "users/test/meta": { categorias_gasto: { groups: [
  { id: "comida", nombre: "Comida y bebida", items: [{ id: "comida", label: "Comida", icon: "food" }] },
  { id: "higiene", nombre: "Higiene y fragancias", items: [{ id: "higiene", label: "Higiene y fragancias", icon: "otherCategory" }] },
  { id: "otros", nombre: "Otros", items: [{ id: "otros", label: "Otros", icon: "otherCategory" }] }
] } } };
const SANTA_CRUZ_META = { "users/test/meta": { ropa_ajustes: { ciudad: { nombre: "Santa Cruz de la Sierra", region: "Santa Cruz", pais: "Bolivia", codigoPais: "BO", lat: -17.79, lon: -63.18, zona: "America/La_Paz" } } } };

// ---------- Vacío, la barra y el "+" ----------
async function vacio(browser, base) {
  console.log("\nPerfumes: vacío, la barra y el +");
  const p = await abrirP(browser, base, {}, { hash: "#inicio" });
  ok(/Perfumes Tu colección, lo que quieres y qué ponerte hoy\./.test(await txt(p, 'a.card[href="#perfumes"]')), "la tarjeta de Perfumes en Inicio");
  await p.click('a.card[href="#perfumes"]');
  await p.waitForTimeout(400);
  ok(await p.isVisible("#panel-perfumes") && /Todavía no tienes perfumes aquí/.test(await txt(p, "#pf-lista")), "vacío: invita a agregar");
  const barra = await txt(p, "#bottom-nav-links");
  ok(/Colección/.test(barra) && /Hoy/.test(barra) && /Quiero/.test(barra) && /Números/.test(barra) && await p.isVisible("#bottom-nav-links [data-perf-mas]"), `la barra: Colección · Hoy · + · Quiero · Números (${barra})`);
  ok(!(await p.isVisible("#verse-banner")), "sin el versículo arriba");
  const color = await p.$eval('#bottom-nav-links a[data-hash="perfumes"] .icon', a => getComputedStyle(a).color);
  ok(color === "rgb(197, 140, 255)", `la pestaña activa en violeta (${color})`);
  await mas(p);
  const ops = await txt(p, hoja("pf-hoja-mas"));
  ok(/Lo tengo/.test(ops) && /Lo probé/.test(ops) && /Lo quiero/.test(ops) && !/Me puse uno/.test(ops), "el +: lo tengo, lo probé o lo quiero (sin perfumes, no «me puse uno»)");
  await captura(p, "perfumes-mas-390.png");
  await p.keyboard.press("Escape");
  await p.waitForTimeout(300);
  for (const [h, sel, re] of [["perf-hoy", "#pf-hoy", /Agrega los perfumes que tienes/], ["perf-quiero", "#pf-quiero", /Tu lista de deseos está vacía/], ["perf-numeros", "#pf-numeros", /Todavía no hay números/]]) {
    await ir(p, h);
    await p.waitForTimeout(300);
    ok(re.test(await txt(p, sel)), `${h} vacío: dice qué hacer`);
  }
  ok(!p.errores.length, `sin errores de página${p.errores.length ? `: ${p.errores[0]}` : ""}`);
  await p.context().close();
}

// ---------- Agregar uno que tienes y su ficha ----------
async function agregarYFicha(browser, base) {
  console.log("\nPerfumes: agregar uno que tienes y su ficha");
  const p = await abrirP(browser, base, CATEGORIAS, { hash: "#perfumes" });
  await mas(p, "tengo");
  ok(/Nuevo en tu colección/.test(await txt(p, `${hoja("pf-hoja-form")} h3`)), "el formulario: «Nuevo en tu colección»");
  ok(await p.$eval(enForm('input[name="nivel"][value="100"]'), i => i.checked), "lleno, de entrada");
  await guardarForm(p);
  ok(/Ponle el nombre del perfume/.test(await txt(p, enForm('[data-err="nombre"]'))), "sin nombre: avisa");
  await p.fill(enForm('[name="nombre"]'), "la nuit de l'homme");
  await p.fill(enForm('[name="marca"]'), "Yves Saint Laurent");
  await marcar(p, "concentracion", "edt");
  await p.fill(enForm('[name="ml"]'), "100");
  await p.fill(enForm('[name="precio"]'), "650,50");
  await p.fill(enForm('[name="compra"]'), HOY);
  await elegirFoto(p);
  await p.waitForSelector(enForm(".pf-form-img img"), { timeout: 6000 });
  await p.waitForTimeout(300);   // la hoja, al pintarse, acomoda el cursor: con la máquina cargada se cruzaba con lo que escribe la prueba
  ok(await p.$eval(enForm('[name="nombre"]'), i => i.value) === "La nuit de l'homme", "poner la foto no borra lo escrito (y le pone mayúscula)");
  // Notas: varias de una vez con coma, y con Enter.
  await p.fill(enForm('[data-pf-nota-input="salida"]'), "cardamomo, bergamota");
  await p.click(enForm('[data-pf-nota-mas="salida"]'));
  await p.fill(enForm('[data-pf-nota-input="fondo"]'), "vainilla");
  await p.press(enForm('[data-pf-nota-input="fondo"]'), "Enter");
  await p.fill(enForm('[data-pf-nota-input="fondo"]'), "Vainilla");
  await p.press(enForm('[data-pf-nota-input="fondo"]'), "Enter");
  ok(/Cardamomo/.test(await txt(p, enForm('[data-pf-notas="salida"]'))) && /Bergamota/.test(await txt(p, enForm('[data-pf-notas="salida"]'))) && (await txt(p, enForm('[data-pf-notas="fondo"]'))).match(/Vainilla/g).length === 1,
    "las notas con mayúscula, varias con coma y sin repetir");
  const sug = await txt(p, enForm("[data-pf-sug-fam]"));
  ok(/Por sus notas: Cítrico, Especiado, Dulce/.test(sug), `sugiere las familias por sus notas (${sug})`);
  await p.click(enForm("[data-pf-usar-fam]"));
  await p.waitForTimeout(150);
  const fams = await p.$$eval(enForm('input[name="familias"]:checked'), xs => xs.map(x => x.value));
  ok(fams.join() === "citrico,especiado,dulce" && !(await p.isVisible(enForm("[data-pf-sug-fam]"))), `«Marcarlas» las marca (${fams})`);
  await marcar(p, "ocasiones", "cita");
  await marcar(p, "momento", "noche");
  await captura(p, "perfumes-form-390.png");
  // Calificarlo ahí mismo (el mismo número dos veces lo quita).
  await p.click(enForm(".pf-cal-det summary"));
  await p.click(enForm('[data-aspecto="olor"] [data-pf-n="9"]'));
  await p.click(enForm('[data-aspecto="duracion"] [data-pf-n="8"]'));
  await p.click(enForm('[data-aspecto="estela"] [data-pf-n="3"]'));
  await p.click(enForm('[data-aspecto="estela"] [data-pf-n="3"]'));
  ok(await txt(p, enForm("[data-pf-total]")) === "8,7" && await txt(p, enForm('[data-aspecto="estela"] [data-v]')) === "Sin nota", "la nota se calcula al tocar (y tocar de nuevo la quita)");
  await guardarForm(p);
  const [id, doc] = await porNombre(p, "La nuit de l'homme");
  ok(doc && doc.estado === "tengo" && doc.marca === "Yves Saint Laurent" && doc.concentracion === "edt" && doc.ml === 100 && doc.precio === 650.5 && doc.nivel === 100 && doc.compra === HOY,
    "guarda lo de tu frasco (con mayúscula, ml, precio con coma, lleno y la fecha)");
  ok(doc && doc.cal.olor === 9 && doc.cal.duracion === 8 && !("estela" in doc.cal) && doc.nota === null && doc.notas.fondo.join() === "Vainilla" && doc.momento.join() === "noche" && doc.ocasiones.join() === "cita", "guarda las notas, las calificaciones, el momento y las ocasiones");
  const fotos = await fotosIDB(p);
  ok(doc && doc.fotos.length === 1 && /^data:image\/jpeg/.test(doc.fotos[0].mini) && fotos.length === 1 && fotos[0].perfumeId === id, "la foto grande queda en el teléfono (con su perfume) y la miniatura en la nube");
  // Comprado hoy y con precio: ¿a Finanzas?
  await esperarHoja(p, "pf-hoja-fin").catch(() => {});
  ok(/Pagaste Bs 650,5 por «La nuit de l'homme»/.test(await txt(p, hoja("pf-hoja-fin"))) && /Higiene y fragancias/.test(await txt(p, hoja("pf-hoja-fin"))), "lo compraste hoy: ofrece pasarlo a Finanzas");
  // La hoja de Finanzas de verdad, ya llena en Higiene y fragancias (si cierras, no se anota nada).
  await p.click(`${hoja("pf-hoja-fin")} [data-fin="si"]`);
  await p.waitForTimeout(600);
  const fin = await p.$eval("#txn-sheet", el => (el.hidden ? "" : el.innerText + " " + [...el.querySelectorAll("input,textarea")].map(i => i.value).join(" "))).catch(() => "");
  ok(/650,5/.test(fin) && /Higiene y fragancias/.test(fin) && /Perfume: La nuit de l'homme/.test(fin), "se abre la hoja de Finanzas ya llena: Bs 650,5 en Higiene y fragancias");
  await p.click("#txn-sheet .budget-sheet-close");
  await p.waitForTimeout(400);
  ok(await p.evaluate(() => window.__fakeStore.colMap("users/test/finanzas").size) === 0, "si cierras sin guardar, no se anota nada en Finanzas");
  ok(await p.evaluate(() => location.hash) === `#perf-ficha/${id}`, "al guardar, abre su ficha");

  // La ficha.
  await p.waitForTimeout(300);
  ok(await txt(p, "#pf-ficha .pf-anillo") === "8,7" && /Excelente/.test(await txt(p, "#pf-ficha .pf-puntaje")) && /El promedio de 2 aspectos/.test(await txt(p, "#pf-ficha .pf-puntaje")), "tu nota: 8,7 · Excelente (el promedio)");
  ok(/Yves Saint Laurent · EDT · En tu colección/.test(await txt(p, "#pf-ficha .ro-ficha-sub")), "marca, concentración y lista");
  ok(/Salida Lo primero que hueles Cardamomo · Bergamota/.test(await txt(p, "#pf-ficha .pf-piramide")), "la pirámide de notas");
  ok(/Noche/.test(await txt(p, "#pf-ficha")) && /Cita/.test(await txt(p, "#pf-ficha")), "cuándo usarlo");
  ok(/Unos 100 ml: te alcanza para unas 250 veces más/.test(await txt(p, "#pf-ficha")), "cuánto te queda y para cuántas veces alcanza");
  await captura(p, "perfumes-ficha-390.png");
  // Me lo puse hoy y cómo te fue.
  await p.click('#pf-ficha [data-pff="puse"]');
  await p.waitForTimeout(500);
  let usos = Object.values(await docs(p, USOS));
  ok(usos.length === 1 && usos[0].perfumeId === id && usos[0].fecha === HOY && /Te lo pusiste hoy/.test(await txt(p, '#pf-ficha [data-pff="puse"]')), "«Me lo puse hoy» lo anota");
  await p.click('#pf-ficha [data-pff="contar"]');
  await esperarHoja(p, "pf-hoja-uso");
  await p.click(`${hoja("pf-hoja-uso")} input[name="ocasion"][value="cita"]`, { force: true });
  await p.click(`${hoja("pf-hoja-uso")} input[name="horas"][value="8"]`, { force: true });
  await p.click(`${hoja("pf-hoja-uso")} input[name="horas"][value="10"]`, { force: true });
  await p.click(`${hoja("pf-hoja-uso")} [data-pf-paso="rociadas"] [data-pf-mas]`);
  await p.click(`${hoja("pf-hoja-uso")} [data-pf-paso="cumplidos"] [data-pf-mas]`);
  await p.click(`${hoja("pf-hoja-uso")} [data-pf-paso="cumplidos"] [data-pf-mas]`);
  await p.fill(`${hoja("pf-hoja-uso")} [name="comentario"]`, "me preguntaron cuál era");
  await captura(p, "perfumes-uso-390.png");
  await p.click(`${hoja("pf-hoja-uso")} button[type="submit"]`);
  await p.waitForTimeout(500);
  usos = Object.values(await docs(p, USOS));
  ok(usos[0].ocasion === "cita" && usos[0].horas === 10 && usos[0].rociadas === 4 && usos[0].cumplidos === 2 && usos[0].comentario === "Me preguntaron cuál era", `cómo te fue: cita, 10 h (una sola), 4 rociadas, 2 cumplidos (${JSON.stringify(usos[0])})`);
  ok(/Te dijeron 2 cumplidos/.test(await txt(p, "#pf-ficha")) && /dura 10 h en promedio/.test(await txt(p, "#pf-ficha")) && /Te sale a Bs 650,5 cada vez/.test(await txt(p, "#pf-ficha")), "la ficha: cumplidos, cuánto dura y cuánto te sale cada vez");
  // Calificar con tu propia nota.
  await p.click('#pf-ficha [data-pff="calificar"]');
  await esperarHoja(p, "pf-hoja-cal");
  await p.click(`${hoja("pf-hoja-cal")} [data-aspecto="cumplidos"] [data-pf-n="10"]`);
  await p.click(`${hoja("pf-hoja-cal")} [data-pf-mia]`, { force: true });
  await p.click(`${hoja("pf-hoja-cal")} [data-pf-paso="mia"] [data-pf-mas]`);
  ok(await txt(p, `${hoja("pf-hoja-cal")} [data-pf-total]`) === "9,5" && /la tuya/.test(await txt(p, `${hoja("pf-hoja-cal")} [data-pf-total-de]`)), "tu propia nota (empieza en el promedio, de a medio punto)");
  await captura(p, "perfumes-calificar-390.png");
  await p.click(`${hoja("pf-hoja-cal")} button[type="submit"]`);
  await p.waitForTimeout(500);
  let d = (await docs(p))[id];
  ok(d.nota === 9.5 && d.cal.cumplidos === 10 && await txt(p, "#pf-ficha .pf-anillo") === "9,5" && /Obra maestra/.test(await txt(p, "#pf-ficha .pf-puntaje")) && /Tu nota/.test(await txt(p, "#pf-ficha .pf-puntaje")), "guarda tu nota: 9,5 · Obra maestra");
  // Cuánto le queda.
  await p.click('#pf-ficha [data-pff="nivel"]');
  await esperarHoja(p, "pf-hoja-nivel");
  await p.click(`${hoja("pf-hoja-nivel")} [data-pf-nivel="25"]`);
  await p.click(`${hoja("pf-hoja-nivel")} [data-pf-paso="nivel"] [data-pf-menos]`);
  await p.click(`${hoja("pf-hoja-nivel")} button[type="submit"]`);
  await p.waitForTimeout(500);
  d = (await docs(p))[id];
  ok(d.nivel === 20 && /Se está acabando/.test(await txt(p, "#pf-ficha")) && await p.isVisible('#pf-ficha [data-pff="recomprar"]'), "le queda 20 %: se está acabando (y «Volver a comprarlo»)");
  // Favorito.
  await p.click('#pf-ficha [data-pff="favorito"]');
  await p.waitForTimeout(400);
  ok((await docs(p))[id].favorito === true && /Favorito/.test(await txt(p, '#pf-ficha [data-pff="favorito"]')), "favorito");
  // Editar: quitar una calificación y una nota.
  await p.click('#pf-ficha [data-pff="editar"]');
  await p.waitForSelector(enForm(".pf-form"), { timeout: 4000 });
  ok(/Editar La nuit de l'homme/.test(await txt(p, `${hoja("pf-hoja-form")} h3`)) && await p.$eval(enForm('[name="precio"]'), i => i.value) === "650.5", "editar: viene lleno");
  await p.click(enForm(".pf-cal-det summary"));
  await p.click(enForm('[data-aspecto="duracion"] [data-pf-n="8"]'));
  await p.click(enForm('[data-pf-nota-quitar="salida:0"]'));
  await p.fill(enForm('[name="nombre"]'), "La Nuit de L'Homme");
  await guardarForm(p);
  d = (await docs(p))[id];
  ok(d.nombre === "La Nuit de L'Homme" && !("duracion" in d.cal) && d.cal.olor === 9 && d.notas.salida.join() === "Bergamota" && d.favorito === true && d.nivel === 20, "editar guarda el cambio (sin la calificación quitada) y no toca lo demás");
  // Ya no lo tengo (y volver a comprarlo).
  await p.click('#pf-ficha [data-pff="fuera"]');
  await esperarHoja(p, "pf-hoja-fuera");
  ok(await p.$eval(`${hoja("pf-hoja-fuera")} [name="recomprar"]`, i => i.checked), "con buena nota, propone volver a comprarlo");
  await p.click(`${hoja("pf-hoja-fuera")} button[type="submit"]`);
  await p.waitForTimeout(800);
  const todos = await docs(p);
  d = todos[id];
  const copia = Object.entries(todos).find(([k, x]) => k !== id && x.nombre === "La Nuit de L'Homme");
  ok(d.estado === "fuera" && d.fueraMotivo === "termine" && d.nivel === 0 && d.fueraFecha === HOY, "ya no lo tengo: se me terminó (queda en 0)");
  ok(copia && copia[1].estado === "quiero" && copia[1].prioridad === 3 && copia[1].precioObjetivo === 650.5 && copia[1].nota === 9.5, "y pasa a lo que quieres, con tu nota y lo que pagaste");
  ok(/lo agregué a lo que quieres/.test(await toast(p)), `el aviso lo dice (${await toast(p)})`);
  await p.click("#pf-toast .undo-toast-btn");
  await p.waitForTimeout(600);
  const despues = await docs(p);
  ok(despues[id].estado === "tengo" && despues[id].nivel === 20 && !despues[copia[0]], "Deshacer: vuelve a tu colección y se va de lo que quieres");
  // Borrar con Deshacer.
  await p.click('#pf-ficha [data-pff="borrar"]');
  await p.waitForTimeout(500);
  ok(!(await docs(p))[id] && await p.evaluate(() => location.hash) === "#perfumes", "borrar: se va y vuelves a la colección");
  await p.click("#pf-toast .undo-toast-btn");
  await p.waitForTimeout(500);
  ok((await docs(p))[id] && (await fotosIDB(p)).length === 1, "Deshacer: vuelve (con su foto)");
  await ir(p, `perf-ficha/${id}`);
  await p.waitForTimeout(300);
  const peq = await chicos(p, "#panel-perf-ficha");
  ok(!peq.length, `la ficha: botones de 44 px o más${peq.length ? `: ${JSON.stringify(peq)}` : ""}`);
  ok(!p.errores.length, `sin errores de página${p.errores.length ? `: ${p.errores[0]}` : ""}`);
  await p.context().close();
}

// ---------- Lo que quieres, lo compré y lo que probaste ----------
async function quiero(browser, base) {
  console.log("\nPerfumes: lo que quieres, lo compré y lo que probaste");
  const p = await abrirP(browser, base, SEED, { hash: "#perf-quiero" });
  await p.waitForSelector("#panel-perf-quiero:not([hidden]) .pf-card", { state: "visible", timeout: 8000 }).catch(() => {});
  await p.waitForTimeout(300);
  ok(/2 perfumes que quieres · Bs 6.300 en total/.test(await txt(p, "#pf-quiero .ro-resumen")), "cuántos quieres y cuánto suman");
  const cards = await p.$$eval("#pf-quiero .pf-card .ro-card-t", xs => xs.map(x => x.textContent));
  ok(cards.join() === "Aventus,Baccarat Rouge 540", `por prioridad (${cards})`);
  const gustos = await p.$$eval("#pf-quiero .pf-afin-chip", xs => xs.map(x => x.textContent));
  ok(gustos.length === 2 && gustos.every(g => /^Tu gusto: \d+ %$/.test(g)), `cada uno dice si va con tu gusto (${gustos})`);
  await captura(p, "perfumes-quiero-390.png");
  await p.click('#pf-quiero [data-pfq="orden"]');
  await esperarHoja(p, "pf-hoja-filtro");
  await p.click(`${hoja("pf-hoja-filtro")} [data-pfq-orden="precio"]`);
  await p.waitForTimeout(300);
  ok((await p.$$eval("#pf-quiero .pf-card .ro-card-t", xs => xs.map(x => x.textContent))).join() === "Aventus,Baccarat Rouge 540", "ordenar: más baratos");
  // La ficha de lo que quieres: ¿va con tu gusto? y lo compré.
  await ir(p, "perf-ficha/aventus");
  await p.waitForTimeout(400);
  ok(/¿Va con tu gusto\? 76 %/.test(await txt(p, "#pf-ficha .pf-afin")) && /Tiene Amaderado y Bergamota, que te gustan/.test(await txt(p, "#pf-ficha .pf-afin")), `la ficha: va con tu gusto y por qué (${await txt(p, "#pf-ficha .pf-afin")})`);
  ok(await p.$eval('#pf-ficha [data-pff="calificar"]', b => b.classList.contains("lib-btn-sec")), "en lo que quieres, calificar no es el botón principal");
  await p.evaluate(() => { window.__gasto = null; window.FinanzasNuevo = { gasto: a => { window.__gasto = a; } }; });
  await p.click('#pf-ficha [data-pff="comprar"]');
  await esperarHoja(p, "pf-hoja-compre");
  ok(await p.$eval(`${hoja("pf-hoja-compre")} [name="precio"]`, i => i.value) === "2800", "lo compré: el precio que esperabas, ya puesto");
  await p.fill(`${hoja("pf-hoja-compre")} [name="ml"]`, "100");
  await p.fill(`${hoja("pf-hoja-compre")} [name="precio"]`, "2700");
  await p.click(`${hoja("pf-hoja-compre")} button[type="submit"]`);
  await p.waitForTimeout(700);
  const a = (await docs(p)).aventus;
  ok(a.estado === "tengo" && a.ml === 100 && a.nivel === 100 && a.precio === 2700 && a.compra === HOY && a.comprado === HOY && a.prioridad === 3, "pasa a tu colección, lleno, con lo que pagaste");
  await esperarHoja(p, "pf-hoja-fin").catch(() => {});
  await p.click(`${hoja("pf-hoja-fin")} [data-fin="si"]`);
  await p.waitForTimeout(500);
  const g = await p.evaluate(() => window.__gasto);
  ok(g && g.montoCent === 270000 && g.fecha === HOY && g.nota === "Perfume: Aventus" && g.categoria === "higiene", `a Finanzas: Bs 2.700, hoy, en Higiene y fragancias (${JSON.stringify(g)})`);
  // Lo que probaste: el + abre con calificar a la vista.
  await mas(p, "probado");
  ok(await p.$eval(enForm(".pf-cal-det"), d => d.open) && await p.$eval(enForm('[name="probado"]'), i => i.value) === HOY, "lo probé: con la fecha de hoy y calificar abierto");
  await p.fill(enForm('[name="nombre"]'), "Le Male Elixir");
  await p.click(enForm('[data-aspecto="olor"] [data-pf-n="7"]'));
  await guardarForm(p);
  const [, lm] = await porNombre(p, "Le Male Elixir");
  ok(lm && lm.estado === "probado" && lm.probado === HOY && lm.cal.olor === 7, "guarda lo que probaste con su nota");
  ok(!p.errores.length, `sin errores de página${p.errores.length ? `: ${p.errores[0]}` : ""}`);
  await p.context().close();
}

// ---------- La colección ----------
async function coleccion(browser, base) {
  console.log("\nPerfumes: la colección");
  let p = await abrirP(browser, base, SEED, { hash: "#perfumes" });
  await p.waitForSelector("#panel-perfumes:not([hidden]) .pf-card", { state: "visible", timeout: 8000 }).catch(() => {});
  await p.waitForTimeout(300);
  const titulos = () => p.$$eval("#pf-lista .pf-card .ro-card-t", xs => xs.map(x => x.textContent));
  ok(/4 perfumes en tu colección · 2 que quieres/.test(await txt(p, "#pf-resumen")), "cuántos tienes y quieres");
  ok((await titulos()).join() === "Sauvage Elixir,Bleu de Chanel,Acqua di Giò Profumo,Terre d'Hermès", `por nota, de entrada (${await titulos()})`);
  ok(/Todo 4/.test(await txt(p, "#pf-grupos")) && /Frascos 2/.test(await txt(p, "#pf-grupos")) && /Decants 1/.test(await txt(p, "#pf-grupos")) && /Muestras 1/.test(await txt(p, "#pf-grupos")), "los formatos con cuántos hay");
  ok((await p.$eval('#pf-lista a[href="#perf-ficha/elixir"] .ro-card-m', el => el.textContent)).includes("Decant · Queda 15\u00a0%"), "el decant dice que queda poco (el % no se corta)");
  ok(await p.isVisible('#pf-lista a[href="#perf-ficha/bleu"] .pf-fav-tag') && await txt(p, '#pf-lista a[href="#perf-ficha/bleu"] .pf-nota-tag') === "Nota 8,7", "el favorito y la nota en la tarjeta");
  await captura(p, "perfumes-coleccion-390.png");
  await p.click('#pf-grupos [data-pf-formato="decant"]');
  await p.waitForTimeout(200);
  ok((await titulos()).join() === "Sauvage Elixir", "solo decants");
  await p.click('#pf-grupos [data-pf-formato=""]');
  await p.click('#pf-chips [data-pf-chip="familia"]');
  await esperarHoja(p, "pf-hoja-filtro");
  await p.click(`${hoja("pf-hoja-filtro")} [data-pf-valor="aromatico"]`);
  await p.waitForTimeout(250);
  ok((await titulos()).join() === "Bleu de Chanel,Acqua di Giò Profumo" && /Aromático/.test(await txt(p, '#pf-chips [data-pf-chip="familia"]')), "filtrar por familia");
  await p.click('#pf-chips [data-pf-chip="clima"]');
  await esperarHoja(p, "pf-hoja-filtro");
  await p.click(`${hoja("pf-hoja-filtro")} [data-pf-valor="calor"]`);
  await p.waitForTimeout(250);
  ok((await titulos()).join() === "Acqua di Giò Profumo", "y por clima (el de sus familias: el acuático es para el calor)");
  await p.click('#pf-chips [data-pf="limpiar"]');
  await p.waitForTimeout(200);
  await p.click('#pf-chips [data-pf="favoritos"]');
  await p.waitForTimeout(200);
  ok((await titulos()).join() === "Bleu de Chanel", "solo favoritos");
  await p.click('#pf-chips [data-pf="favoritos"]');
  await p.fill("#pf-q", "vainilla");
  await p.waitForTimeout(300);
  ok((await titulos()).join() === "Sauvage Elixir", "buscar por una nota");
  await p.fill("#pf-q", "creed");
  await p.waitForTimeout(300);
  ok(!(await titulos()).length && /También encontré: Aventus lo quieres/.test(await txt(p, "#pf-lista .pf-otros")), "buscar: lo que está en otra lista (lo que quieres)");
  await p.fill("#pf-q", "");
  await p.waitForTimeout(300);
  await p.click('#pf-chips [data-pf-chip="orden"]');
  await esperarHoja(p, "pf-hoja-filtro");
  await p.click(`${hoja("pf-hoja-filtro")} [data-pf-valor="olvidados"]`);
  await p.waitForTimeout(250);
  ok((await titulos())[0] === "Terre d'Hermès" && (await titulos())[1] === "Acqua di Giò Profumo", "ordenar: los olvidados primero");
  ok(/Los que probaste \(1\)/.test(await txt(p, "#pf-pie")) && /Ya no los tengo \(1\)/.test(await txt(p, "#pf-pie")), "abajo: los que probaste y los que ya no tienes");
  await p.click('#pf-pie [data-pf-lista="probado"]');
  await p.waitForTimeout(250);
  ok((await titulos()).join() === "Ombré Leather" && /Lo probaste hace 3 días/.test(await txt(p, "#pf-lista")), "los que probaste");
  await p.click('#pf-pie [data-pf-lista="tengo"]');
  await p.waitForTimeout(250);
  ok((await titulos()).length === 4, "volver a tu colección");
  const peq = await chicos(p, "#panel-perfumes");
  ok(!peq.length, `la colección: botones de 44 px o más${peq.length ? `: ${JSON.stringify(peq)}` : ""}`);
  ok(await sobra(p) <= 0, "390 px: nada se sale a lo ancho");
  let malos = await contraste(p, [0, 600]);
  ok(!malos.length, `en oscuro, cada texto se lee bien${mostrarMalos(malos)}`);
  ok(!p.errores.length, `sin errores de página${p.errores.length ? `: ${p.errores[0]}` : ""}`);
  await p.context().close();

  // 320 px, claro y la compu.
  p = await abrirP(browser, base, SEED, { hash: "#perfumes", ancho: 320 });
  await p.waitForTimeout(300);
  ok(await sobra(p) <= 0, "320 px: nada se sale a lo ancho");
  for (const h of ["perf-ficha/bleu", "perf-hoy", "perf-quiero", "perf-numeros"]) {
    await ir(p, h);
    await p.waitForTimeout(350);
    ok(await sobra(p) <= 0, `320 px: ${h} entra a lo ancho`);
  }
  await p.context().close();
  p = await abrirP(browser, base, SEED, { hash: "#perfumes", esquema: "light" });
  await p.waitForTimeout(300);
  malos = await contraste(p, [0, 600]);
  for (const h of ["perf-ficha/bleu", "perf-ficha/aventus", "perf-hoy", "perf-quiero", "perf-numeros"]) {
    await ir(p, h);
    await p.waitForTimeout(450);
    malos = malos.concat(await contraste(p, [0, 700, 1400, 2100]));
  }
  ok(!malos.length, `en claro, cada texto se lee bien${mostrarMalos(malos)}`);
  await ir(p, "perfumes");
  await p.waitForTimeout(300);
  await captura(p, "perfumes-coleccion-claro-390.png");
  ok(!p.errores.length, `en claro, sin errores${p.errores.length ? `: ${p.errores[0]}` : ""}`);
  await p.context().close();
  p = await abrirP(browser, base, SEED, { hash: "#perfumes", ancho: 1280, alto: 900 });
  await p.waitForTimeout(400);
  ok(await sobra(p) <= 0 && await p.isVisible("#panel-perfumes .fin-outer-tabs") && /\+ Agregar/.test(await txt(p, "#panel-perfumes .fin-outer-tabs")), "la compu: las pestañas arriba (con + Agregar)");
  await p.click("#panel-perfumes .fin-outer-tabs [data-perf-mas]");
  await p.waitForSelector(hoja("pf-hoja-mas"), { timeout: 4000 }).catch(() => {});
  ok(await p.isVisible(hoja("pf-hoja-mas")), "la compu: «+ Agregar» abre el +");
  await captura(p, "perfumes-1280.png");
  await p.context().close();
}

// ---------- Hoy: qué ponerte y tu diario ----------
async function hoy(browser, base) {
  console.log("\nPerfumes: Hoy");
  let p = await abrirP(browser, base, SEED, { hash: "#perf-hoy" });
  await p.waitForSelector("#pf-hoy .pf-sug", { timeout: 6000 }).catch(() => {});
  await p.waitForTimeout(500);
  ok(/La Paz: 8° a 22° · Llovizna/.test(await txt(p, "#pf-hoy .pf-clima")) && await txt(p, '#pf-hoy [data-pfh-clima].is-activo') === "Templado", `el clima de La Paz: templado (${await txt(p, "#pf-hoy .pf-clima")})`);
  ok(await txt(p, '#pf-hoy [data-pfh-momento].is-activo') === "Día", "a las 9 de la mañana: de día");
  const nombres = () => p.$$eval("#pf-hoy .pf-sug .pf-sug-n", xs => xs.map(x => x.textContent));
  ok((await nombres())[0] === "Bleu de Chanel", `templado y de día: Bleu de Chanel (${await nombres()})`);
  await captura(p, "perfumes-hoy-390.png");
  await p.click('#pf-hoy [data-pfh-ocasion="cita"]');
  await p.click('#pf-hoy [data-pfh-momento="noche"]');
  await p.waitForTimeout(250);
  ok((await nombres())[0] === "Sauvage Elixir" && /Para una cita/.test(await txt(p, "#pf-hoy .pf-sug"))
    && /Te dijeron cumplidos una vez/.test(await txt(p, "#pf-hoy .pf-sug")), `una cita de noche: Sauvage Elixir, por qué (${await nombres()})`);
  // Me lo pongo: se anota con la ocasión y pasa arriba.
  await p.click('#pf-hoy [data-pfh-poner="elixir"]');
  await p.waitForTimeout(600);
  let usos = Object.entries(await docs(p, USOS)).filter(([, u]) => u.fecha === HOY);
  ok(usos.length === 1 && usos[0][1].perfumeId === "elixir" && usos[0][1].ocasion === "cita" && usos[0][1].rociadas === 2, "«Me lo pongo»: anotado con la ocasión y tus rociadas de siempre");
  ok(/Hoy te pusiste Sauvage Elixir/.test(await txt(p, "#pf-hoy .pf-hoy-puesto")) && /¿Y para la noche?/.test(await txt(p, "#pf-hoy-t")), "arriba: lo que te pusiste hoy");
  ok(/Este mes: 4 veces · 2 perfumes distintos/.test(await txt(p, "#pf-hoy .pf-diario")) && /Hoy/.test(await txt(p, "#pf-hoy .pf-dias")), "el diario: este mes y el de hoy");
  ok(/Sáb 21/.test(await txt(p, "#pf-hoy .pf-dias")) && /Agosto/.test(await txt(p, "#pf-hoy .pf-diario")), "el diario por mes (con días cortos)");
  // Cambiar uno del diario y borrarlo con Deshacer.
  await p.click(`#pf-hoy .pf-dia[data-pfh-uso="u1"]`);
  await esperarHoja(p, "pf-hoja-uso");
  ok(await p.$eval(`${hoja("pf-hoja-uso")} input[name="horas"][value="8"]`, i => i.checked) && /Cómo te fue/.test(await txt(p, `${hoja("pf-hoja-uso")} h3`)), "tocar uno del diario: cómo te fue (lleno)");
  const botones = await p.$$eval(`${hoja("pf-hoja-uso")} .ro-form-botones > *`, bs => bs.map(b => Math.round(b.getBoundingClientRect().height)));
  const icono = await p.$eval(`${hoja("pf-hoja-uso")} [data-pf-uso-borrar] svg`, s => Math.round(s.getBoundingClientRect().width));
  ok(botones.every(h => h >= 44 && h <= 60) && icono <= 20, `«Borrar» y «Guardar» del tamaño de siempre, con el ícono chico (${botones}, ${icono} px)`);
  await p.click(`${hoja("pf-hoja-uso")} [data-pf-uso-borrar]`);
  await p.waitForTimeout(500);
  ok(!(await docs(p, USOS)).u1 && /Lo borraste de tu diario/.test(await toast(p)), "borrar del diario");
  await p.click("#pf-toast .undo-toast-btn");
  await p.waitForTimeout(500);
  ok(!!(await docs(p, USOS)).u1, "Deshacer: vuelve");
  // Anotar otro día (ayer).
  await p.click("#pf-hoy [data-pfh-anotar]");
  await esperarHoja(p, "pf-hoja-uso");
  await p.selectOption(`${hoja("pf-hoja-uso")} [name="perfumeId"]`, "acqua");
  await p.fill(`${hoja("pf-hoja-uso")} [name="fecha"]`, AYER);
  await p.click(`${hoja("pf-hoja-uso")} button[type="submit"]`);
  await p.waitForTimeout(500);
  usos = Object.values(await docs(p, USOS)).filter(u => u.fecha === AYER);
  ok(usos.length === 1 && usos[0].perfumeId === "acqua" && /Ayer/.test(await txt(p, "#pf-hoy .pf-dias")), "anotar otro día: ayer");
  const peq = await chicos(p, "#panel-perf-hoy");
  ok(!peq.length, `Hoy: botones de 44 px o más${peq.length ? `: ${JSON.stringify(peq)}` : ""}`);
  const malos = await contraste(p, [0, 700, 1400]);
  ok(!malos.length, `en oscuro, cada texto se lee bien${mostrarMalos(malos)}`);
  // La tarjeta de Inicio dice lo de hoy.
  await ir(p, "inicio");
  await p.waitForTimeout(300);
  ok(/4 perfumes en tu colección · 2 que quieres\. Hoy te pusiste Sauvage Elixir\./.test(await txt(p, 'a.card[href="#perf-hoy"]')), `Inicio: lo que te pusiste hoy (${await txt(p, "#perfumes-inicio")})`);
  ok(!p.errores.length, `sin errores de página${p.errores.length ? `: ${p.errores[0]}` : ""}`);
  await p.context().close();

  // Santa Cruz (la ciudad de Ajustes de Ropa): calor.
  p = await abrirP(browser, base, Object.assign({}, SEED, SANTA_CRUZ_META), { hash: "#inicio" });
  await p.waitForTimeout(400);
  ok(/¿Qué te pones hoy\? Acqua di Giò Profumo\./.test(await txt(p, 'a.card[href="#perf-hoy"]')), `Inicio sin nada puesto: «¿Qué te pones hoy?», el mismo que Hoy con el calor (${await txt(p, "#perfumes-inicio")})`);
  await ir(p, "perf-hoy");
  await p.waitForSelector("#pf-hoy .pf-sug", { timeout: 6000 }).catch(() => {});
  await p.waitForTimeout(500);
  ok(/Santa Cruz de la Sierra: 23° a 30°/.test(await txt(p, "#pf-hoy .pf-clima")) && await txt(p, '#pf-hoy [data-pfh-clima].is-activo') === "Calor", `Santa Cruz: calor (${await txt(p, "#pf-hoy .pf-clima")})`);
  ok((await p.$$eval("#pf-hoy .pf-sug .pf-sug-n", xs => xs.map(x => x.textContent)))[0] === "Acqua di Giò Profumo" && /Va con el calor/.test(await txt(p, "#pf-hoy .pf-sug")), "con calor: el acuático, y lo dice");
  ok(!p.errores.length, `sin errores de página${p.errores.length ? `: ${p.errores[0]}` : ""}`);
  await p.context().close();
}

// ---------- Tus números ----------
async function numeros(browser, base) {
  console.log("\nPerfumes: Tus números");
  const p = await abrirP(browser, base, SEED, { hash: "#perf-numeros" });
  // Que el panel ya se vea (si no, innerText junta las palabras).
  await p.waitForSelector("#panel-perf-numeros:not([hidden]) .pf-tiles", { state: "visible", timeout: 8000 }).catch(() => {});
  await p.waitForTimeout(300);
  const tiles = await txt(p, "#pf-numeros .pf-tiles");
  ok(/4 perfumes en tu colección 2 frascos · 1 decant · 1 muestra/.test(tiles) && /3 veces este mes/.test(tiles) && /Bs 1\.330 lo que pagaste \(de 2\)/.test(tiles) && /187 ml en total/.test(tiles), `las cifras (${tiles})`);
  ok(/1 Sauvage Elixir 9,3 2 Bleu de Chanel 8,7 3 Acqua di Giò Profumo 7,5 4 Ombré Leather 6 5 Invictus 4/.test(await txt(p, "#pf-numeros .pf-ranking")), `tu ranking (${await txt(p, "#pf-numeros .pf-ranking")})`);
  ok(/Bleu de Chanel 2 veces/.test(await txt(p, "#pf-num-mas + .pf-num-barras")), "los que más usas");
  ok(/Terre d'Hermès Nunca te lo pusiste/.test(await txt(p, "#pf-numeros")) && /Acqua di Giò Profumo La última vez: hace 2 meses/.test(await txt(p, "#pf-numeros")), "los olvidados");
  ok(/Sauvage Elixir Queda 15 %/.test(await txt(p, "#pf-numeros")), "lo que se acaba");
  ok(/Tus familias favoritas/.test(await txt(p, "#pf-numeros")), "tu gusto");
  await captura(p, "perfumes-numeros-390.png");
  const peq = await chicos(p, "#panel-perf-numeros");
  ok(!peq.length, `Números: botones y links de 44 px o más${peq.length ? `: ${JSON.stringify(peq)}` : ""}`);
  const malos = await contraste(p, [0, 700, 1400, 2100]);
  ok(!malos.length, `en oscuro, cada texto se lee bien${mostrarMalos(malos)}`);
  ok(!p.errores.length, `sin errores de página${p.errores.length ? `: ${p.errores[0]}` : ""}`);
  await p.context().close();
}

// ---------- Sus datos de internet, con la IA (D-170) ----------
const PUENTE = "https://puente.prueba";
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "Authorization, Content-Type", "Access-Control-Allow-Methods": "GET, POST, OPTIONS" };
const FRASCO = fs.readFileSync(path.join(__dirname, "../../icons/icon-192.png")).toString("base64");
// Lo que contesta /perfume según el nombre que le llega (como el puente: ya limpio).
const FICHAS = {
  "bleu de chanel": {
    perfume: { encontrado: true, nombre: "Bleu de Chanel", marca: "Chanel", concentracion: "edp", anio: 2014, perfumista: "Jacques Polge", genero: "masculino",
      familias: ["citrico", "amaderado"], notas: { salida: ["Pomelo", "Limón", "Menta"], corazon: ["Jengibre", "Jazmín"], fondo: ["Incienso", "Sándalo", "Cedro"] },
      resena: { valor: 4.31, escala: 5, votos: 21000, fuente: "Fragrantica" }, duracion: "larga", estela: "moderada",
      clima: ["templado", "calor"], momento: ["dia"], ocasiones: ["trabajo", "cita"],
      situacion: "La oficina y salir de día; en calor, con pocas rociadas.", descripcion: "Cítrico y amaderado, limpio y elegante.",
      parecidos: ["Sauvage Elixir de Dior", "Dylan Blue de Versace", "Allure Homme Sport de Chanel"],
      similares: [{ nombre: "Sauvage Elixir", marca: "Dior", descripcion: "Más especiado y dulce, con lavanda y ámbar; más intenso." },
        { nombre: "Dylan Blue", marca: "Versace", descripcion: "Más acuático y con más almizcle; un poco más dulce." },
        { nombre: "Allure Homme Sport", marca: "Chanel", descripcion: "Más fresco y cítrico; ideal para el calor." }],
      fuenteUrl: "https://www.fragrantica.com/perfume/Chanel/Bleu-de-Chanel-Eau-de-Parfum-25967.html", imagenUrl: "" },
    fuentes: [{ url: "https://www.fragrantica.com/perfume/Chanel/Bleu-de-Chanel-Eau-de-Parfum-25967.html", titulo: "Bleu de Chanel Eau de Parfum - Fragrantica" }, { url: "https://www.parfumo.com/Perfumes/Chanel/bleu-de-chanel-eau-de-parfum", titulo: "Parfumo" }],
    foto: { tipo: "image/png", datos: FRASCO, url: "https://fimgs.net/mdimg/perfume-thumbs/375x500.25967.jpg" }, costo: 0.12
  },
  aventus: {
    perfume: { encontrado: true, nombre: "Aventus", marca: "Creed", concentracion: "edp", anio: 2010, perfumista: "Olivier Creed", genero: "masculino",
      familias: ["frutal", "chipre"], notas: { salida: ["Piña", "Grosella negra", "Manzana"], corazon: ["Abedul", "Pachulí"], fondo: ["Almizcle", "Musgo de roble"] },
      resena: { valor: 8.4, escala: 10, votos: 9100, fuente: "Parfumo" }, duracion: "muy-larga", estela: "fuerte",
      clima: ["templado"], momento: ["dia", "noche"], ocasiones: ["salir"], situacion: "Salir y ocasiones especiales.", descripcion: "Frutal y ahumado.",
      parecidos: ["Club de Nuit Intense"], fuenteUrl: "https://www.parfumo.com/Perfumes/Creed/Aventus", imagenUrl: "" },
    fuentes: [{ url: "https://www.parfumo.com/Perfumes/Creed/Aventus", titulo: "Aventus - Parfumo" }],
    foto: { tipo: "image/png", datos: FRASCO, url: "https://ejemplo.com/aventus.png" }, costo: 0.09
  },
  // Sin una foto segura (D-171): el puente no manda ninguna.
  "terre d'hermès": {
    perfume: { encontrado: true, nombre: "Terre d'Hermès", marca: "Hermès", concentracion: "edt", anio: 2006, perfumista: "Jean-Claude Ellena", genero: "masculino",
      familias: ["amaderado", "citrico"], notas: { salida: ["Naranja", "Pomelo"], corazon: ["Pimienta"], fondo: ["Vetiver", "Cedro"] },
      resena: null, duracion: "larga", estela: "moderada", clima: ["templado"], momento: ["dia"], ocasiones: ["trabajo"],
      situacion: "", descripcion: "", parecidos: [], fuenteUrl: "", imagenUrl: "" },
    fuentes: [], foto: null, costo: 0.08
  }
};
function puenteFalso(o) {
  const est = Object.assign({ version: 9, gasto: { mes: "2026-11", usd: 0.12, veces: 3, tope: 8 }, demora: 700, pedidos: [] }, o || {});
  est.perfume = () => est.pedidos.filter(x => x.ruta === "/perfume");
  est.rutas = async ctx => {
    await clima(ctx);
    await ctx.route(`${PUENTE}/**`, async route => {
      const req = route.request();
      if (req.method() === "OPTIONS") return route.fulfill({ status: 204, headers: CORS });
      const u = new URL(req.url());
      const cuerpo = req.postData() ? JSON.parse(req.postData()) : null;
      est.pedidos.push({ ruta: u.pathname, latidos: u.searchParams.get("latidos"), auth: req.headers().authorization, cuerpo });
      const json = (status, c) => route.fulfill({ status, headers: CORS, contentType: "application/json", body: JSON.stringify(c) });
      if (u.pathname === "/quien") return json(200, { permitido: true, uid: "test", lista: true, version: est.version, gasto: est.gasto });
      if (u.pathname === "/perfume") {
        await new Promise(r => setTimeout(r, est.demora));
        const f = FICHAS[String(cuerpo.nombre).toLowerCase()];
        // Con latidos, lo que salió mal llega adentro (con 200).
        if (!f) return json(200, { error: "no-encontrado", mensaje: `No encontré «${cuerpo.nombre}» en internet. Revisa cómo se escribe (y la marca) o llénalo a mano.`, gasto: est.gasto, costo: 0.03 });
        est.gasto = Object.assign({}, est.gasto, { usd: Math.round((est.gasto.usd + f.costo) * 100) / 100, veces: est.gasto.veces + 1 });
        return json(200, Object.assign({}, f, { gasto: est.gasto }));
      }
      return json(404, { error: "ruta" });
    });
  };
  return est;
}
// Una foto de frasco de prueba (dibujada en la página, fondo blanco como la de Fragrantica).
// png: sin fondo (transparente), como las de algunas tiendas.
async function frascoDePrueba(browser, vidrio, tapa, png) {
  const pg = await browser.newPage();
  const b64 = await pg.evaluate(([vidrio, tapa, png]) => {
    const c = document.createElement("canvas"); c.width = 375; c.height = 500;
    const g = c.getContext("2d");
    if (!png) { g.fillStyle = "#ffffff"; g.fillRect(0, 0, 375, 500); }
    g.fillStyle = "rgba(0,0,0,0.08)"; g.beginPath(); g.ellipse(187, 455, 112, 14, 0, 0, Math.PI * 2); g.fill();
    const grad = g.createLinearGradient(78, 0, 297, 0);
    grad.addColorStop(0, vidrio[0]); grad.addColorStop(0.45, vidrio[1]); grad.addColorStop(1, vidrio[0]);
    g.fillStyle = grad; g.beginPath(); g.roundRect(78, 178, 219, 272, 18); g.fill();
    g.fillStyle = "rgba(255,255,255,0.18)"; g.beginPath(); g.roundRect(96, 192, 26, 240, 12); g.fill();
    g.fillStyle = "#c8ccd2"; g.fillRect(160, 150, 55, 30);
    g.fillStyle = tapa; g.beginPath(); g.roundRect(126, 70, 123, 84, 10); g.fill();
    g.fillStyle = "rgba(255,255,255,0.88)"; g.font = "600 19px Georgia, serif"; g.textAlign = "center";
    g.fillText("EAU DE PARFUM", 187, 330);
    return png ? c.toDataURL("image/png").split(",")[1] : c.toDataURL("image/jpeg", 0.9).split(",")[1];
  }, [vidrio, tapa, !!png]);
  await pg.close();
  return b64;
}
const abrirIA = (browser, base, seed, est, o) => abrir(browser, base, { __SEED__: seed || {}, "manolo.puente": PUENTE }, Object.assign({ zona: ZONA, fecha: FECHA, ancho: 390, rutas: est.rutas }, o || {}));
const iaCaja = p => txt(p, enForm("[data-pf-ia]"));
const marcado = (p, nombre) => p.$$eval(enForm(`input[name="${nombre}"]:checked`), els => els.map(e => e.value).join(","));
async function conIA(browser, base) {
  console.log("\nPerfumes: sus datos de internet, con la IA (puente de mentira)");
  FICHAS["bleu de chanel"].foto.tipo = "image/jpeg";
  FICHAS["bleu de chanel"].foto.datos = await frascoDePrueba(browser, ["#0b1a33", "#27406b"], "#16181c");
  FICHAS.aventus.foto.tipo = "image/png";   // transparente: tiene que quedar sobre blanco
  FICHAS.aventus.foto.datos = await frascoDePrueba(browser, ["#121212", "#3a3a3a"], "#d6d6d6", true);
  // Sin puente (o con uno de antes): no hay botón.
  let p = await abrirP(browser, base, SEED, { hash: "#perf-ficha/aventus" });
  await p.waitForTimeout(500);
  ok(!(await p.$(".pf-com")), "sin puente: la ficha no ofrece buscar con la IA");
  await mas(p, "quiero");
  ok(!(await p.$(enForm("[data-pf-buscar]"))), "sin puente: el formulario no tiene «Buscar sus datos»");
  await p.context().close();
  const viejo = puenteFalso({ version: 8 });
  p = await abrirIA(browser, base, SEED, viejo, { hash: "#perfumes" });
  await p.waitForTimeout(500);
  await mas(p, "quiero");
  ok(!(await p.$(enForm("[data-pf-buscar]"))), "con el puente de antes (versión 8): tampoco");
  await p.context().close();

  // Con el puente nuevo: escribes el nombre y la IA llena el resto.
  const est = puenteFalso();
  p = await abrirIA(browser, base, SEED, est, { hash: "#perfumes" });
  await p.waitForTimeout(500);
  await mas(p, "quiero");
  ok(/Buscar sus datos en internet/.test(await iaCaja(p)) && /la IA trae la foto, las notas, la reseña promedio/.test(await iaCaja(p)), "el formulario: «Buscar sus datos en internet» y qué trae");
  await p.click(enForm("[data-pf-buscar]"));
  ok(/Escribe el nombre del perfume para buscarlo/.test(await txt(p, enForm('[data-err="nombre"]'))) && est.perfume().length === 0, "sin nombre: avisa y no busca");
  await p.fill(enForm('[name="nombre"]'), "bleu de chanel");
  await marcar(p, "momento", "noche");
  await p.click(enForm("[data-pf-buscar]"));
  await p.waitForTimeout(150);
  ok(/Buscando «Bleu de chanel» en internet… Puede tardar un minuto/.test(await iaCaja(p)) && !(await p.$(enForm("[data-pf-buscar]"))), "mientras busca: «Buscando… puede tardar un minuto» (sin el botón)");
  await p.waitForSelector(enForm(".pf-ia .ro-ia-aviso"), { timeout: 8000 });
  await p.waitForTimeout(300);
  const pedido = est.perfume()[0];
  ok(pedido && JSON.stringify(pedido.cuerpo) === JSON.stringify({ nombre: "Bleu de chanel", marca: "", concentracion: "" }) && pedido.latidos === "1" && pedido.auth === "Bearer token-de-prueba-test",
    "al puente solo le llega el nombre del perfume (con tu token y latidos)");
  ok(await p.$eval(enForm('[name="nombre"]'), i => i.value) === "Bleu de Chanel" && await p.$eval(enForm('[name="marca"]'), i => i.value) === "Chanel", "el nombre como se escribe de verdad y la marca");
  ok(await p.$eval(enForm('input[name="concentracion"][value="edp"]'), i => i.checked), "la concentración");
  ok(/Pomelo/.test(await txt(p, enForm('[data-pf-notas="salida"]'))) && /Jazmín/.test(await txt(p, enForm('[data-pf-notas="corazon"]'))) && /Sándalo/.test(await txt(p, enForm('[data-pf-notas="fondo"]'))), "las notas de salida, corazón y fondo");
  ok((await marcado(p, "familias")) === "citrico,amaderado" && (await marcado(p, "clima")) === "templado,calor" && (await marcado(p, "ocasiones")) === "trabajo,cita", "las familias, el clima y las ocasiones");
  ok((await marcado(p, "momento")) === "noche", "lo que ya marcaste (de noche) se queda");
  ok(await p.$(enForm(".pf-form-img img[data-foto]")) !== null, "la foto del frasco");
  const caja = await iaCaja(p);
  ok(/Lo llenó la IA con lo que encontró en internet: revísalo antes de guardar/.test(caja) && /Puso la foto, la marca, la concentración, las notas, las familias, el clima, las ocasiones, el año, el perfumista, para quién es y la reseña de la comunidad\./.test(caja), `dice qué llenó (${caja.slice(0, 160)}…)`);
  ok(/Esta búsqueda costó US\$ 0,12/.test(caja), "y cuánto costó la búsqueda");
  ok(/Lo que dice la comunidad 4,3 de 5 \(21\.000 votos en Fragrantica\)/i.test(caja) && /Dura: larga \(6 a 12 h\) · Estela: moderada/.test(caja) && /La oficina y salir de día/.test(caja), "lo que dice la comunidad, en corto");
  ok(/Se parece a: Sauvage Elixir, Dylan Blue y Allure Homme Sport\./.test(caja), "y a qué perfumes se parece (D-172)");
  ok(/Buscar de nuevo en internet/.test(caja), "y se puede buscar de nuevo");
  ok(await sobra(p) <= 0, "sin scroll de costado");
  const malosForm = await contraste(p);
  ok(!malosForm.length, `en oscuro, lo que llenó la IA se lee bien${mostrarMalos(malosForm)}`);
  await captura(p, "perfumes-ia-form-390.png");
  await guardarForm(p);
  // (el "Bleu de Chanel" que ya tienes es otro: este es el que quieres)
  const [id, doc] = Object.entries(await docs(p)).find(([k, d]) => d.nombre === "Bleu de Chanel" && k !== "bleu") || [null, null];
  ok(doc && doc.estado === "quiero" && doc.marca === "Chanel" && doc.anio === 2014 && doc.perfumista === "Jacques Polge" && doc.genero === "masculino" && doc.notas.corazon.join() === "Jengibre,Jazmín", "guarda lo que llenó");
  ok(doc && doc.comunidad && doc.comunidad.valor === 4.31 && doc.comunidad.escala === 5 && doc.comunidad.votos === 21000 && doc.comunidad.fuente === "Fragrantica" && /fragrantica\.com/.test(doc.comunidad.url) && doc.comunidad.fecha === HOY,
    "y la reseña de la comunidad (con su fuente y la fecha)");
  ok(doc && doc.duracionComunidad === "larga" && doc.estelaComunidad === "moderada" && /oficina/.test(doc.situacion) && /amaderado/.test(doc.descripcion) && doc.parecidos.join() === "Sauvage Elixir de Dior,Dylan Blue de Versace,Allure Homme Sport de Chanel" && doc.similares.length === 3 && doc.similares[0].nombre === "Sauvage Elixir" && doc.similares[0].marca === "Dior" && /lavanda/.test(doc.similares[0].descripcion) && doc.fuentes.length === 2 && doc.ia.fecha === HOY,
    "cuánto dura, la estela, para qué es mejor, a qué se parece y de dónde lo sacó");
  const fotos = await fotosIDB(p);
  ok(doc && doc.fotos.length === 1 && fotos.some(f => f.perfumeId === id) && !fotos.some(f => f.perfumeId === "borrador"), "la foto queda en el teléfono, con su perfume");
  // La ficha: "Lo que dice la comunidad".
  await p.waitForTimeout(400);
  const com = await txt(p, "#pf-ficha .pf-com");
  ok(/Lo que dice la comunidad 4,3 de 5 21\.000 votos en Fragrantica/.test(com), `la ficha: la reseña promedio, los votos y la fuente (${com.slice(0, 90)}…)`);
  ok(/Dura Larga \(6 a 12 h\)/.test(com) && /Estela Moderada/.test(com) && /Ideal para: La oficina y salir de día/.test(com) && /Cítrico y amaderado/.test(com), "cuánto dura, la estela, para qué es mejor y cómo huele");
  // Los perfumes parecidos (D-172): el nombre, la marca y en qué se parece; el que tienes, con su link.
  const sims = await txt(p, "#pf-ficha .pf-sims");
  ok(/Perfumes parecidos Los que la comunidad dice que se le parecen\./.test(sims) && /Sauvage Elixir Dior Más especiado y dulce, con lavanda y ámbar; más intenso\./.test(sims)
    && /Dylan Blue Versace Más acuático y con más almizcle/.test(sims) && /Allure Homme Sport Chanel Más fresco y cítrico; ideal para el calor\./.test(sims), `la ficha: los parecidos, cada uno con su nombre, la marca y una frase (${sims.slice(0, 80)}…)`);
  ok(await p.$$eval("#pf-ficha .pf-sim-tuyo", as => as.map(a => `${a.textContent.trim()}|${a.getAttribute("href")}|${a.getAttribute("aria-label")}`).join()) === "Lo tienes ›|#perf-ficha/elixir|Lo tienes: Sauvage Elixir. Ver su ficha",
    "el parecido que tienes: «Lo tienes ›» lleva a su ficha");
  const chicosSims = await chicos(p, "#pf-ficha .pf-sims");
  ok(!chicosSims.length, `los parecidos: links de 44 px${chicosSims.length ? `: ${JSON.stringify(chicosSims)}` : ""}`);
  ok(/De: fragrantica\.com parfumo\.com/.test(com) && /Lo trajo la IA de internet el 23 de noviembre: puede equivocarse/.test(com) && /Buscar de nuevo/.test(com), "de dónde lo sacó, cuándo y «Buscar de nuevo»");
  ok(await p.$eval("#pf-ficha .pf-com-de a", a => a.href.includes("fragrantica.com") && a.target === "_blank" && /noopener/.test(a.rel)), "los links abren aparte (y sin pasarle nada a la página)");
  const chicosCom = await chicos(p, "#pf-ficha .pf-com");
  ok(!chicosCom.length, `botones y links de 44 px${chicosCom.length ? `: ${JSON.stringify(chicosCom)}` : ""}`);
  ok(await sobra(p) <= 0, "sin scroll de costado en la ficha");

  // "Buscar de nuevo" en uno que ya tiene foto (D-171): la que encontró se ofrece, no se pone sola.
  const fotoAntes = doc.fotos[0].id;
  await p.click('#pf-ficha [data-pff="buscar"]');
  await p.waitForSelector(enForm(".pf-ia-oferta"), { timeout: 8000 });
  await p.waitForTimeout(250);
  ok(/Encontré esta foto del frasco\. ¿La usas en vez de la que tiene\?/.test(await iaCaja(p)) && await p.$eval(enForm(".pf-form-img img"), i => i.dataset.foto) === fotoAntes,
    "ya tenía foto: la que encontró se ofrece y la suya se queda");
  await p.click(enForm('.ro-form-botones [data-cerrar-hoja]'));
  await p.waitForTimeout(500);
  ok(!(await fotosIDB(p)).some(f => f.perfumeId === "borrador") && (await docs(p))[id].fotos[0].id === fotoAntes, "si cancelas, la ofrecida se borra del teléfono y no cambia nada");
  await p.click('#pf-ficha [data-pff="buscar"]');
  await p.waitForSelector(enForm(".pf-ia-oferta"), { timeout: 8000 });
  await p.waitForTimeout(250);
  await p.evaluate(() => { const panel = document.querySelector(".pf-hoja-form:not([hidden]) .budget-sheet-panel"); const o = panel && panel.querySelector(".pf-ia-oferta"); if (o) panel.scrollTop = o.offsetTop - 260; });
  await p.waitForTimeout(150);
  await captura(p, "perfumes-ia-oferta-390.png");
  await p.click(enForm("[data-pf-usar-foto]"));
  await p.waitForTimeout(400);
  const fotoUsada = await p.$eval(enForm(".pf-form-img img"), i => i.dataset.foto);
  ok(fotoUsada !== fotoAntes && !(await p.$(enForm(".pf-ia-oferta"))) && /Puso la foto/.test(await iaCaja(p)), "«Usar esta foto» la pone en el formulario");
  await guardarForm(p);
  const fotos2 = await fotosIDB(p);
  ok((await docs(p))[id].fotos[0].id === fotoUsada && fotos2.some(f => f.id === fotoUsada && f.perfumeId === id) && !fotos2.some(f => f.id === fotoAntes) && !fotos2.some(f => f.perfumeId === "borrador"),
    "al guardar: la nueva queda con su perfume y la de antes se borra");
  // En lo que quieres, la tarjeta muestra el frasco entero (vertical, 3:4).
  await ir(p, "#perf-quiero");
  await p.waitForTimeout(600);
  const forma = await p.$eval("#pf-quiero .pf-card .ro-foto img", img => { const r = img.parentElement.getBoundingClientRect(); return Math.round((r.width / r.height) * 100) / 100; }).catch(() => 0);
  ok(forma === 0.75, `la foto de la tarjeta, vertical 3:4 (${forma})`);
  await captura(p, "perfumes-ia-quiero-390.png");

  // Desde la ficha de uno que ya tienes: lo tuyo se queda; solo llena lo vacío.
  await ir(p, "#perf-ficha/aventus");
  await p.waitForTimeout(400);
  ok(/Lo que dice la comunidad/.test(await txt(p, "#pf-ficha .pf-com.is-vacio")) && /Buscar sus datos con IA/.test(await txt(p, "#pf-ficha .pf-com")), "sin buscar todavía: «Buscar sus datos con IA» en la ficha");
  await p.click('#pf-ficha [data-pff="buscar"]');
  await p.waitForSelector(enForm(".pf-form"), { timeout: 4000 });
  ok(/Buscando «Aventus»/.test(await iaCaja(p)), "abre el formulario y busca enseguida");
  await p.waitForSelector(enForm(".pf-ia .ro-ia-aviso"), { timeout: 8000 });
  await p.waitForTimeout(300);
  ok((await marcado(p, "familias")) === "frutal,amaderado", "tus familias se quedan");
  ok((await txt(p, enForm('[data-pf-notas="salida"]'))) === "Piña Bergamota", "tus notas de salida se quedan");
  ok(/Abedul/.test(await txt(p, enForm('[data-pf-notas="corazon"]'))) && (await txt(p, enForm('[data-pf-notas="fondo"]'))) === "Almizcle", "llena el corazón (vacío); tu fondo se queda");
  ok(/Puso la foto, la concentración, las notas, el clima, de día o de noche, las ocasiones, el año, el perfumista, para quién es y la reseña de la comunidad\./.test(await iaCaja(p)), "dice qué llenó (sin las familias, que ya tenías)");
  ok(/8,4 de 10 \(9\.100 votos en Parfumo\)/.test(await iaCaja(p)), "la reseña de 10 (Parfumo)");
  const esquina = await p.$eval(enForm(".pf-form-img img"), img => new Promise(res => {
    const i = new Image();
    i.onload = () => { const c = document.createElement("canvas"); c.width = i.naturalWidth; c.height = i.naturalHeight; const g = c.getContext("2d"); g.drawImage(i, 0, 0); res([...g.getImageData(3, 3, 1, 1).data].slice(0, 3)); };
    i.onerror = () => res([]);
    i.src = img.src;
  }));
  ok(esquina.length === 3 && esquina.every(v => v >= 235), `una foto sin fondo (PNG transparente) queda sobre blanco (${esquina})`);
  // Cancelar: no se guarda nada y la foto que trajo se borra del teléfono.
  await p.click(enForm('.ro-form-botones [data-cerrar-hoja]'));
  await p.waitForTimeout(500);
  const av = (await docs(p)).aventus;
  ok(av && !("comunidad" in av) && !("ia" in av) && av.familias.join() === "frutal,amaderado", "si cancelas, no se guarda nada");
  ok(!(await fotosIDB(p)).some(f => f.perfumeId === "borrador"), "y la foto que trajo se borra del teléfono");

  // No lo encontró: lo dice (con lo que costó) y no cambia nada.
  await mas(p, "probado");
  await p.fill(enForm('[name="nombre"]'), "Inventado del todo");
  await p.click(enForm("[data-pf-buscar]"));
  await p.waitForSelector(enForm(".pf-ia .lib-error"), { timeout: 8000 });
  const err = await iaCaja(p);
  ok(/No encontré «Inventado del todo» en internet\. Revisa cómo se escribe \(y la marca\) o llénalo a mano\. \(Esta búsqueda costó US\$ 0,03\.\)/.test(err) && /Buscar sus datos en internet/.test(err), "no lo encontró: lo dice, con lo que costó, y deja buscar de nuevo");
  ok(await p.$eval(enForm('[name="nombre"]'), i => i.value) === "Inventado del todo" && (await marcado(p, "familias")) === "", "y no cambia lo que escribiste");
  // Lo encontró, pero sin una foto segura (D-171): lo dice.
  await p.fill(enForm('[name="nombre"]'), "Terre d'Hermès");
  await p.click(enForm("[data-pf-buscar]"));
  await p.waitForSelector(enForm(".pf-ia .ro-ia-aviso"), { timeout: 8000 });
  await p.waitForTimeout(200);
  ok(/No encontré una foto segura de este perfume: ponle una tú\./.test(await iaCaja(p)) && !(await p.$(enForm(".pf-form-img img"))), "sin una foto segura: lo dice (y no pone ninguna)");
  // Sin internet: lo avisa en vez del botón.
  await p.context().setOffline(true);
  await p.waitForTimeout(300);
  ok(/Sin internet: para buscar sus datos hace falta conexión/.test(await iaCaja(p)) && !(await p.$(enForm("[data-pf-buscar]"))), "sin internet: lo avisa en vez del botón");
  await p.context().setOffline(false);
  await p.context().close();

  // Lo de la comunidad en claro (contraste) y a 320 px.
  const conCom = JSON.parse(JSON.stringify(SEED));
  Object.assign(conCom[COL].bleu, { comunidad: { valor: 4.31, escala: 5, votos: 21000, fuente: "Fragrantica", url: "https://www.fragrantica.com/x-25967.html", fecha: HOY },
    duracionComunidad: "larga", estelaComunidad: "moderada", situacion: "La oficina y salir de día.", descripcion: "Cítrico y amaderado.", parecidos: ["Sauvage Elixir de Dior"],
    similares: [{ nombre: "Sauvage Elixir", marca: "Dior", descripcion: "Más especiado y dulce, con lavanda y ámbar; más intenso." },
        { nombre: "Dylan Blue", marca: "Versace", descripcion: "Más acuático y con más almizcle; un poco más dulce." },
        { nombre: "Allure Homme Sport", marca: "Chanel", descripcion: "Más fresco y cítrico; ideal para el calor." }],
    fuentes: [{ url: "https://www.fragrantica.com/x-25967.html", titulo: "Fragrantica" }], ia: { fecha: HOY } });
  // Uno buscado antes de D-172: solo los nombres de los parecidos.
  Object.assign(conCom[COL].acqua, { parecidos: ["Bleu de Chanel", "Dylan Blue de Versace"], ia: { fecha: HOY } });
  for (const [esquema, ancho] of [["light", 390], ["dark", 390], ["dark", 320]]) {
    p = await abrirP(browser, base, conCom, { hash: "#perf-ficha/bleu", esquema, ancho });
    await p.waitForTimeout(500);
    ok(/4,3 de 5/.test(await txt(p, "#pf-ficha .pf-com")), `${esquema}, ${ancho} px: lo de la comunidad sin puente (ya guardado)`);
    const y = await p.evaluate(() => document.querySelector("#pf-ficha .pf-com").getBoundingClientRect().top + scrollY - 90);
    const ySims = await p.evaluate(() => document.querySelector("#pf-ficha .pf-sims").getBoundingClientRect().top + scrollY - 90);
    const malos = await contraste(p, [y, ySims]);
    ok(!malos.length, `${esquema}: contraste de lo de la comunidad y los parecidos${mostrarMalos(malos)}`);
    ok(await sobra(p) <= 0, `${ancho} px: sin scroll de costado`);
    if (ancho === 390) {
      await p.evaluate(v => window.scrollTo(0, v), y);
      await p.waitForTimeout(200);
      await captura(p, `perfumes-ia-ficha-${esquema === "light" ? "claro" : "oscuro"}-390.png`);
      await p.evaluate(v => window.scrollTo(0, v), ySims);
      await p.waitForTimeout(200);
      await captura(p, `perfumes-parecidos-${esquema === "light" ? "claro" : "oscuro"}-390.png`);
    }
    if (esquema === "light") {
      // El de antes: solo los nombres (el que tienes, con su link).
      await ir(p, "#perf-ficha/acqua");
      await p.waitForTimeout(400);
      const viejo = await txt(p, "#pf-ficha .pf-sims");
      ok(/Perfumes parecidos/.test(viejo) && /Bleu de Chanel/.test(viejo) && /Dylan Blue de Versace/.test(viejo) && !(await p.$("#pf-ficha .pf-sim-d")), "buscado antes: los parecidos, solo con el nombre");
      ok(await p.$eval("#pf-ficha .pf-sim-tuyo", a => a.getAttribute("href")) === "#perf-ficha/bleu", "y el que tienes, con su link");
    }
    await p.context().close();
  }
  // El formulario en claro, recién llenado por la IA.
  const est2 = puenteFalso({ demora: 200 });
  p = await abrirIA(browser, base, SEED, est2, { hash: "#perfumes", esquema: "light" });
  await p.waitForTimeout(500);
  await mas(p, "quiero");
  await p.fill(enForm('[name="nombre"]'), "Bleu de Chanel");
  await p.click(enForm("[data-pf-buscar]"));
  await p.waitForSelector(enForm(".pf-ia .ro-ia-aviso"), { timeout: 8000 });
  await p.waitForTimeout(300);
  const malosClaro = await contraste(p);
  ok(!malosClaro.length, `en claro, lo que llenó la IA se lee bien${mostrarMalos(malosClaro)}`);
  await captura(p, "perfumes-ia-form-claro-390.png");
  await p.context().close();
}

// ---------- La copia de seguridad lleva tus perfumes y sus fotos ----------
async function copia(browser, base) {
  console.log("\nPerfumes en la copia de seguridad");
  let p = await abrirP(browser, base, {}, { hash: "#perfumes" });
  await mas(p, "tengo");
  await p.fill(enForm('[name="nombre"]'), "Tobacco Vanille");
  await elegirFoto(p);
  await p.waitForSelector(enForm(".pf-form-img img"), { timeout: 6000 });
  await guardarForm(p);
  const [id] = await porNombre(p, "Tobacco Vanille");
  await p.click('#pf-ficha [data-pff="puse"]');
  await p.waitForTimeout(400);
  await ir(p, "inicio");
  await p.waitForTimeout(300);
  await p.click("#respaldo-abrir");
  await p.waitForTimeout(450);
  await p.click('[data-rsp="preparar"]');
  await p.waitForSelector('[data-rsp="guardar"]', { timeout: 8000 });
  ok(/y 1 foto/.test(await txt(p, ".rsp-hoja .rsp-ok")), "la copia cuenta la foto del perfume");
  const [dl] = await Promise.all([p.waitForEvent("download"), p.click('[data-rsp="guardar"]')]);
  const archivo = path.join(os.tmpdir(), `perfumes-copia-${process.pid}.json`);
  await dl.saveAs(archivo);
  const c = JSON.parse(fs.readFileSync(archivo, "utf8"));
  ok(c.colecciones.perfumes[id] && Object.keys(c.colecciones.perfumes_usos).length === 1 && c.fotosPerfumes.length === 1 && c.fotosPerfumes[0].perfumeId === id && /^data:image\/jpeg;base64,/.test(c.fotosPerfumes[0].datos), "la copia lleva el perfume, el diario y la foto completa");
  await p.context().close();
  p = await abrirP(browser, base, {}, { hash: "#inicio" });
  await p.waitForTimeout(400);
  await p.click("#respaldo-abrir");
  await p.waitForTimeout(450);
  await p.setInputFiles(".rsp-hoja .rsp-input", archivo);
  await p.waitForTimeout(900);
  const plan = await txt(p, ".rsp-hoja .lib-hoja-cuerpo");
  ok(/Perfumes \+1/.test(plan) && /Veces que te pusiste un perfume \+1/.test(plan) && /Fotos de Perfumes \+1/.test(plan), `el plan: el perfume, el diario y la foto (${plan.slice(0, 200)})`);
  await p.click('[data-rsp="confirmar"]');
  await p.waitForSelector("#rsp-t-listo", { timeout: 10000 }).catch(() => {});
  await p.waitForTimeout(400);
  const fotos = await fotosIDB(p);
  ok((await docs(p))[id] && fotos.length === 1 && fotos[0].perfumeId === id, "restaurar trae el perfume y su foto al teléfono");
  ok(!p.errores.length, `sin errores de página${p.errores.length ? `: ${p.errores[0]}` : ""}`);
  fs.unlinkSync(archivo);
  await p.context().close();
}

(async () => {
  const srv = await servidor();
  const base = `http://localhost:${srv.address().port}`;
  const browser = await chromium.launch();
  await vacio(browser, base);
  await agregarYFicha(browser, base);
  await quiero(browser, base);
  await coleccion(browser, base);
  await hoy(browser, base);
  await numeros(browser, base);
  await conIA(browser, base);
  await copia(browser, base);
  await terminar(browser, srv);
})();
