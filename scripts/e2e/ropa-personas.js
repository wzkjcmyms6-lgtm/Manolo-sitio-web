// Pruebas de pantalla de "Personas que me inspiran" (D-182; docs/ROPA.md), con
// un puente de mentira (versión 14).
// (1) Agregar a alguien famoso, con su nombre: lo que va a la IA (solo el
// nombre), cómo se viste, lo que suele llevar (qué tienes y qué te falta), "A
// mi lista". Si no la conoce, lo dice y pide fotos o que cuentes. (2) Un amigo,
// con fotos: su nombre no se manda; las fotos quedan en el teléfono. Cerrar
// mientras piensa: igual queda. (3) Corregir (tu texto queda; las prendas se
// ordenan solas), hacerla de nuevo y borrar con Deshacer. (4) En "¿Qué me
// pongo?": con el estilo de una, una mezcla, y cada opción dice de quién sale;
// al guardar, también. Sin la IA, con reglas. (5) Con tu estilista: "vísteme
// como…". (6) Sin puente nuevo, no aparece; la copia de seguridad la lleva.
// (7) A 320 px, en oscuro y en claro.
// Uso: node scripts/e2e/ropa-personas.js [carpeta-para-capturas] (PARTE=amigo)
const fs = require("node:fs");
const { png, chromium, servidor, abrir: abrirBase, ok, captura: capturar, terminar, auditarContraste } = require("./comun.js");

const CAPTURAS = process.argv[2] || null;
const captura = (p, n) => capturar(p, CAPTURAS, n);
const ZONA = "America/La_Paz", FECHA = "2026-12-22T09:00:00-04:00", HOY = "2026-12-22";
const PUENTE = "https://puente.prueba";
const txt = (p, sel) => p.$eval(sel, el => el.innerText.replace(/\s+/g, " ").trim()).catch(() => "");
const todos = (p, sel) => p.$$eval(sel, els => els.map(e => e.innerText.replace(/\s+/g, " ").trim()));
const col = (p, c) => p.evaluate(x => Object.fromEntries(window.__fakeStore.colMap(`users/test/${x}`)), c);
const idb = p => p.evaluate(() => window.RopaDatos.Fotos.todas().then(rs => rs.filter(r => r.clase === "persona").map(r => ({ id: r.id, grupo: r.grupoId }))));
const visible = (p, sel) => p.evaluate(s => { const el = document.querySelector(s); return !!el && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== "hidden"; }, sel);   // de una vez: la pantalla se puede volver a pintar
const toast = p => txt(p, "#ro-toast .undo-toast-msg");
const sinErrores = p => ok(!p.errores.length, `sin errores de página${p.errores.length ? `: ${p.errores[0]}` : ""}`);
const ir = async (p, h) => { await p.evaluate(x => { location.hash = x; }, h); await p.waitForTimeout(350); };
const H = s => `.rpe-hoja ${s}`;
// Tocar "Con el estilo de" (con un toque de verdad, la página puede estar moviéndose).
const estiloDe = async (p, id) => { await p.$eval(`[name="rof-estilo"][value="${id}"]`, x => x.click()); await p.waitForTimeout(250); };
const cerrar = async p => { await p.keyboard.press("Escape"); await p.waitForTimeout(320); };

// ---------- Un ropero ----------
const COLOR = { negro: "#151515", blanco: "#f4f4f2", "azul-jean": "#4f6f9a", celeste: "#8fc3ea", rojo: "#c43a31", cafe: "#6b4a32", "verde-oliva": "#6b7134" };
const mini = c => "data:image/svg+xml," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 90 90"><rect width="90" height="90" fill="#fff"/><rect x="25" y="12" width="40" height="66" fill="${COLOR[c]}"/></svg>`);
const prenda = (grupo, tipo, color, k, extra) => Object.assign({ v: 1, grupo, tipo, colores: [{ id: color }], estampado: "liso", tela: "", estilo: ["casual"], clima: ["templado"], formalidad: 2, marca: "", sinMarca: true, notas: "", estado: "activa", creado: 1000 + k, fotos: [{ id: `f${k}`, mini: mini(color), ancho: 900, alto: 900 }] }, extra);
const ROPERO = {
  polb: prenda("arriba", "Polera", "blanco", 1, { marca: "Gap", sinMarca: false }), polr: prenda("arriba", "Polera", "rojo", 2), cho: prenda("arriba", "Chompa con capucha", "negro", 3, { estilo: ["urbano"] }),
  jean: prenda("abajo", "Jean", "azul-jean", 4, { marca: "Gap", sinMarca: false }), pan: prenda("abajo", "Pantalón", "negro", 5), zap: prenda("zapatos", "Zapatillas", "negro", 6), bot: prenda("zapatos", "Botines", "cafe", 7)
};
// ---------- Cómo se visten ----------
const v = (grupo, tipo, colores, detalle) => ({ grupo, tipo, colores, estampado: "liso", tela: "", detalle: detalle || "" });
const FAMOSO = { conoce: true, quien: "futbolista inglés", resumen: "Básicos bien cortados en colores neutros: polera blanca, jean recto y botines.", claves: ["Básicos neutros", "Cortes rectos"], colores: ["blanco", "azul-jean", "cafe"],
  prendas: [v("arriba", "Polera", ["blanco"]), v("abajo", "Jean", ["azul-jean"], "recto"), v("zapatos", "Botines", ["cafe"]), v("abrigos", "Chamarra", ["negro"]), v("arriba", "Camisa", ["celeste"])], estilo: ["casual"], formalidad: 2, consejos: ["La polera por dentro del jean"] };
const AMIGO = { conoce: true, quien: "", resumen: "Todo negro y suelto, con zapatillas.", claves: ["Oversize"], colores: ["negro"], prendas: [v("arriba", "Chompa con capucha", ["negro"], "oversize"), v("abajo", "Pantalón", ["negro"]), v("zapatos", "Zapatillas", ["negro"])], estilo: ["urbano"], formalidad: 1, consejos: [] };
const guardada = (x, nombre, k, extra) => Object.assign({ v: 1, nombre, fuente: "nombre", fotos: [], corregido: false, fecha: HOY, creado: 5000 + k }, x, extra);
const DOS = { fam: guardada(FAMOSO, "David Beckham", 1), ami: guardada(AMIGO, "Carlos", 2, { fuente: "fotos", fotos: [{ id: "fp1", mini: mini("negro"), ancho: 600, alto: 800 }] }) };

// ---------- Un puente de mentira ----------
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "Authorization, Content-Type", "Access-Control-Allow-Methods": "GET, POST, OPTIONS" };
function puenteFalso(o) {
  const est = Object.assign({ version: 14, demora: 80, pedidos: [], falla: null, persona: c => (c.fotos ? AMIGO : c.nombre === "Nadie Conocido" ? { conoce: false } : c.texto ? Object.assign({}, AMIGO, { resumen: "otra cosa", colores: ["negro", "blanco"] }) : FAMOSO) }, o || {});
  est.de = ruta => est.pedidos.filter(x => x.ruta === ruta).map(x => x.cuerpo);
  est.rutas = async ctx => {
    await ctx.route(/open-meteo\.com/, r => r.abort());
    await ctx.route(`${PUENTE}/**`, async route => {
      const q = route.request(), u = new URL(q.url()), ruta = u.pathname;
      if (q.method() === "OPTIONS") return route.fulfill({ status: 204, headers: CORS });
      const json = c => route.fulfill({ status: 200, headers: CORS, contentType: "application/json", body: JSON.stringify(c) }), gasto = { mes: "2026-12", usd: 1, tope: 8, veces: 9 };
      if (ruta === "/quien") return json({ permitido: true, uid: "test", lista: true, version: est.version, gasto, fotos: null });
      const cuerpo = q.postDataJSON();
      est.pedidos.push({ ruta, cuerpo, latidos: u.searchParams.get("latidos") });
      await new Promise(r => setTimeout(r, est.demora));
      if (est.falla) { const f = est.falla; est.falla = null; return json(f); }
      if (ruta === "/persona") return json({ persona: est.persona(cuerpo), gasto, costo: 0.02 });
      const de = (cuerpo.personas || []).map(x => x.id), con = (ids, idea) => (ids.length ? { personas: ids, idea } : {});
      const basico = Object.assign({ nombre: "Básico", prendas: ["polb", "jean", "bot"], porque: "Neutros.", capas: "" }, con(de.slice(0, 1), "Polera blanca lisa con jean recto"));
      const oscuro = Object.assign({ nombre: "Oscuro", prendas: ["cho", "pan", "zap"], porque: "De un color.", capas: "" }, con(de.slice(-1), "Todo negro y suelto"));
      const otro = { nombre: "Con rojo", prendas: ["polr", "jean", "zap"], porque: "Un toque.", capas: "" };
      if (ruta === "/outfits") return json({ outfits: [basico, oscuro, otro], nota: "", gasto });
      if (ruta === "/charla") return json({ respuesta: "Va así:", outfits: [basico], faltan: [], recordar: [], gasto });
      return json({});
    });
  };
  return est;
}
async function abrir(browser, base, o) {
  const x = o || {};
  const estado = Object.assign({ __SEED__: Object.assign({ "users/test/ropa": ROPERO }, x.personas ? { "users/test/ropa_personas": x.personas } : {}) }, x.puente ? { "manolo.puente": PUENTE } : {}, x.estado || {});
  const p = await abrirBase(browser, base, estado, { hash: x.hash || "#ropa-inspiracion", zona: ZONA, fecha: FECHA, ancho: x.ancho || 390, esquema: x.esquema, rutas: x.puente ? x.puente.rutas : async ctx => { await ctx.route(/open-meteo\.com/, r => r.abort()); } });
  p.setDefaultTimeout(8000);
  await p.waitForTimeout(250);
  return p;
}
const FOTO = n => ({ name: `outfit${n}.png`, mimeType: "image/png", buffer: png(60, 80, () => (n % 2 ? [30, 30, 30, 255] : [200, 200, 200, 255])) });

async function famoso(browser, base) {
  console.log("\nAlguien famoso: alcanza con el nombre");
  const pu = puenteFalso();
  const p = await abrir(browser, base, { puente: pu });
  ok(/^Personas que me inspiran ¿Te gusta cómo se viste alguien\? Agrégalo/.test(await txt(p, ".rpe")), "en Inspiración, arriba, invita a agregar a alguien");
  await p.click("[data-rpe-mas]");
  await p.waitForSelector(H(".rpe-form"));
  await p.waitForTimeout(200);
  await p.click(H("[type=submit]"));
  ok(/Escribe su nombre\./.test(await txt(p, H("[data-rpe-error]"))), "sin nombre, no pregunta");
  // Uno que la IA no conoce.
  await p.fill(H("[name=nombre]"), "nadie conocido");
  await p.click(H("[type=submit]"));
  await p.waitForSelector(H("[name=texto]"));
  ok(/No sé bien cómo se viste Nadie Conocido\. Sube unas 3 fotos de sus outfits o cuéntame cómo se viste\./.test(await txt(p, H("[data-rpe-error]"))), "si no la conoce, lo dice (y no inventa)");
  ok(!Object.keys(await col(p, "ropa_personas")).length, "y no guarda nada");
  // El famoso.
  await p.fill(H("[name=nombre]"), "david beckham");
  await p.press(H("[name=nombre]"), "Enter");
  await p.waitForTimeout(40);
  ok(/Mirando cómo se viste David Beckham…/.test(await txt(p, H(".rpe-espera"))), "mientras, lo dice");
  await p.waitForSelector(H(".rpe-una"));
  await p.waitForTimeout(250);
  const pide = pu.de("/persona")[1];
  ok(JSON.stringify(pide) === '{"nombre":"David Beckham"}' && pu.pedidos.every(x => x.latidos === "1"), "a la IA le llega solo su nombre (y con latidos: el iPhone no corta)");
  const d = Object.values(await col(p, "ropa_personas"))[0];
  ok(d.nombre === "David Beckham" && d.fuente === "nombre" && d.resumen === FAMOSO.resumen && d.prendas.length === 5 && d.quien === "Futbolista inglés" && d.creado > 0, "queda guardada, con cómo se viste");
  const h = await txt(p, H(".rpe-una"));
  ok(/^Listo\. Así se viste, según la IA: si algo no es así, corrígelo\. DB Futbolista inglés Básicos bien cortados/.test(h) && /La polera por dentro del jean/.test(h), `su hoja: quién es, cómo se viste y sus trucos (${h.slice(0, 120)}…)`);
  const fs = await todos(p, H(".rpe-fila-t"));
  ok(fs.join(" | ") === "Polera Blanca Tienes: Polera Blanca Gap | Jean Azul Recto Tienes: Jean Azul Gap | Botines Cafés Tienes: Botines Cafés | Chamarra Negra Te falta | Camisa Celeste Te falta", `lo que suele llevar, contra tu ropero (${fs.join(" | ")})`);
  ok(/Tienes 3 de 5 prendas de las que suele llevar\./.test(h), "y cuántas tienes");
  await captura(p, "personas-famoso.png");
  // Lo que falta, a tu lista de deseos.
  await p.click(H('[data-rpe="lista"][data-k="3"]'));
  await p.waitForTimeout(350);
  const w = Object.values(await col(p, "ropa_deseos"))[0];
  ok(w && w.tipo === "Chamarra" && w.colores[0] === "negro" && w.nota === "Para vestirme como David Beckham" && w.origen === "persona", "«A mi lista»: con para qué es");
  ok(/En tu lista/.test(await txt(p, H(".rpe-fila:nth-child(4)"))) && (await p.$$(H('[data-rpe="lista"]'))).length === 1, "y lo dice ahí mismo");
  ok((await p.$eval(H(".rpe-fila:nth-child(5) .rin-buscar"), a => a.href)).includes("camisa%20celeste"), "«Ver ideas» busca eso en Pinterest");
  await cerrar(p);
  ok((await todos(p, ".rpe-p")).join(" | ") === "DB David Beckham | Agregar", "queda en Inspiración, con sus iniciales");
  // Repetida, no.
  await p.click("[data-rpe-mas]");
  await p.fill(H("[name=nombre]"), "David  BECKHAM");
  await p.click(H("[type=submit]"));
  await p.waitForTimeout(150);
  ok(/Ya la tienes en tus personas\./.test(await txt(p, H("[data-rpe-error]"))), "la misma dos veces, no");
  sinErrores(p);
  await p.context().close();
}

async function amigo(browser, base) {
  console.log("\nUn amigo: con fotos de sus outfits");
  const pu = puenteFalso();
  const p = await abrir(browser, base, { puente: pu });
  await p.click("[data-rpe-mas]");
  await p.fill(H("[name=nombre]"), "mi amigo carlos");
  await p.setInputFiles(H("[data-rpe-fotos]"), [FOTO(1), FOTO(2), FOTO(3)]);
  await p.waitForFunction(() => document.querySelectorAll(".rpe-fotos img").length === 3);
  ok(await p.inputValue(H("[name=nombre]")) === "mi amigo carlos", "sus fotos, sin perder el nombre que escribiste");
  await p.click(H('[data-rpe-f="quitar"][data-i="2"]'));
  await p.waitForTimeout(200);
  ok((await p.$$(".rpe-fotos img")).length === 2, "se puede quitar una");
  ok(!(await idb(p)).length, "todavía no se guardó ninguna");
  await p.click(H("[type=submit]"));
  await p.waitForSelector(H(".rpe-una"));
  await p.waitForTimeout(250);
  const c = pu.de("/persona")[0];
  ok(Object.keys(c).join() === "fotos" && c.fotos.length === 2 && c.fotos.every(f => f.tipo === "image/jpeg" && f.imagen.length > 100) && !/carlos/i.test(JSON.stringify(c)), "a la IA le llegan solo las fotos: el nombre de tu amigo, no");
  const [id, d] = Object.entries(await col(p, "ropa_personas"))[0];
  const fotos = await idb(p);
  ok(d.nombre === "Mi Amigo Carlos" && d.fuente === "fotos" && d.fotos.length === 2 && fotos.length === 2 && fotos.every(f => f.grupo === id), "las fotos quedan en este teléfono (en la nube, la chiquita)");
  ok((await p.$$(H(".rpe-tira img"))).length === 2 && /según sus fotos/.test(await txt(p, H(".rpe-ok"))), "su hoja, con sus fotos");
  await captura(p, "personas-amigo.png");
  await cerrar(p);
  // Cerrar mientras piensa: igual queda, y avisa.
  pu.demora = 900;
  await p.click("[data-rpe-mas]");
  await p.fill(H("[name=nombre]"), "harvey specter");
  await p.click(H("[type=submit]"));
  await p.waitForTimeout(150);
  await cerrar(p);
  await p.waitForFunction(() => document.querySelectorAll("[data-rpe-ver]").length === 2, null, { timeout: 5000 });
  ok(await toast(p) === "Listo: ya sé cómo se viste Harvey Specter. Está en Inspiración." && !await visible(p, H(".rpe-una")), "si cierras mientras mira, queda igual y te avisa");
  // La IA no puede: lo dice y no se pierde nada.
  pu.demora = 60;
  pu.falla = { error: "tope", mensaje: "Llegaste al tope del mes (US$ 8).", status: 402 };
  await p.click("[data-rpe-mas]");
  await p.fill(H("[name=nombre]"), "zendaya");
  await p.click(H("[type=submit]"));
  await p.waitForSelector(H("[data-rpe-error]:not([hidden])"));
  ok(/Llegaste al tope del mes/.test(await txt(p, H("[data-rpe-error]"))) && await p.inputValue(H("[name=nombre]")) === "Zendaya" && !await visible(p, H("[name=texto]")), "si la IA no puede, dice por qué y sigue lo que escribiste");
  sinErrores(p);
  await p.context().close();
}

async function cambiar(browser, base) {
  console.log("\nCorregir, hacerla de nuevo y borrar");
  const pu = puenteFalso({ demora: 900 });
  const p = await abrir(browser, base, { puente: pu, personas: DOS });
  await p.click('[data-rpe-ver="fam"]');
  await p.waitForSelector(H(".rpe-una"));
  await p.click(H('[data-rpe="corregir"]'));
  await p.waitForSelector(H("[name=resumen]"));
  ok(await p.inputValue(H("[name=resumen]")) === FAMOSO.resumen, "corregir: con lo que dice ahora");
  await p.fill(H("[name=resumen]"), "Últimamente va todo de negro y muy suelto.");
  await p.fill(H("[name=nombre]"), "beckham");
  await p.click(H("[type=submit]"));
  await p.waitForSelector(H(".rpe-resumen"));
  ok(/Ordenando lo que corregiste…/.test(await txt(p, H(".rpe-una"))) && /Últimamente va todo de negro/.test(await txt(p, H(".rpe-resumen"))), "tu texto queda al momento");
  await p.waitForFunction(() => window.__fakeStore.colMap("users/test/ropa_personas").get("fam").colores.length === 2);
  await p.waitForTimeout(250);
  const d = (await col(p, "ropa_personas")).fam;
  ok(d.nombre === "Beckham" && d.corregido === true && d.resumen === "Últimamente va todo de negro y muy suelto." && d.prendas[0].tipo === "Chompa con capucha" && d.creado === 5001, "y sus prendas y colores se ordenan solos (tu texto, igual)");
  ok(JSON.stringify(pu.de("/persona")[0]) === '{"texto":"Últimamente va todo de negro y muy suelto."}', "a la IA le va solo lo que escribiste");
  ok(/Corregido por ti\./.test(await txt(p, H(".rpe-pie"))) && !/Ordenando/.test(await txt(p, H(".rpe-una"))), "lo dice");
  // De nuevo: otra vez con su nombre.
  await p.click(H('[data-rpe="otra"]'));
  await p.waitForSelector(H(".rpe-form"));
  ok(/^De nuevo: Beckham/.test(await txt(p, H(".budget-sheet-header")) || await txt(p, ".rpe-hoja h3")) || await p.inputValue(H("[name=nombre]")) === "Beckham", "hacerla de nuevo: con su nombre puesto");
  await p.click(H("[type=submit]"));
  await p.waitForFunction(() => window.__fakeStore.colMap("users/test/ropa_personas").get("fam").colores.length === 3);
  ok(Object.keys(await col(p, "ropa_personas")).length === 2 && (await col(p, "ropa_personas")).fam.corregido === false, "es la misma, no una más");
  await p.waitForSelector(H(".rpe-una"));
  await p.waitForTimeout(300);
  // Borrar, con Deshacer.
  await p.click(H('[data-rpe="borrar"]'));
  await p.waitForTimeout(400);
  ok(!(await col(p, "ropa_personas")).fam && await toast(p) === "Borraste a Beckham.", "borrar");
  await p.click("#ro-toast .undo-toast-btn");
  await p.waitForTimeout(350);
  ok((await col(p, "ropa_personas")).fam && (await todos(p, "[data-rpe-ver]")).length === 2, "Deshacer: vuelve");
  // Corregir dos veces seguidas: lo de la primera, que llega tarde, no pisa la segunda.
  const n = pu.de("/persona").length;
  pu.demora = 700;
  pu.persona = c => Object.assign({}, AMIGO, { colores: /rojo/.test(c.texto) ? ["rojo"] : ["celeste"] });
  const corregir = async t => { await p.click(H('[data-rpe="corregir"]')); await p.waitForSelector(H("[name=resumen]")); await p.fill(H("[name=resumen]"), t); await p.click(H("[type=submit]")); await p.waitForSelector(H(".rpe-una")); };
  await p.click('[data-rpe-ver="ami"]');
  await p.waitForSelector(H(".rpe-una"));
  await corregir("Ahora va con algo rojo siempre.");
  await corregir("No: lo suyo es el celeste.");
  await p.waitForTimeout(1300);
  const z = (await col(p, "ropa_personas")).ami;
  ok(pu.de("/persona").length === n + 2 && z.resumen === "No: lo suyo es el celeste." && z.colores.join() === "celeste" && z.fotos.length === 1 && !/Ordenando/.test(await txt(p, H(".rpe-una"))), `corregir dos veces seguidas: queda la última (${z.resumen} ${z.colores.join()})`);
  // Una que contaste con tus palabras: hacerla de nuevo sale de ahí, sin mandar su nombre.
  await p.evaluate(() => window.RopaPersonasDatos.crear({ nombre: "Rosa", fuente: "texto", resumen: "Vestidos largos y sandalias.", colores: ["rojo"], prendas: [] }).then(id => window.RopaPersonas.agregar(null, id)));
  await p.waitForTimeout(300);
  ok(await p.inputValue(H("[name=texto]")) === "Vestidos largos y sandalias.", "hacer de nuevo a una que contaste: con lo que contaste");
  await p.click(H("[type=submit]"));
  await p.waitForSelector(H(".rpe-una"));
  ok(JSON.stringify(pu.de("/persona")[n + 2]) === '{"texto":"Vestidos largos y sandalias."}', "y su nombre no se manda");
  sinErrores(p);
  await p.context().close();
}

async function outfits(browser, base) {
  console.log("\n«¿Qué me pongo?» con el estilo de…");
  const pu = puenteFalso();
  const p = await abrir(browser, base, { puente: pu, personas: DOS });
  await p.click('[data-rpe-ver="fam"]');
  await p.waitForSelector(H(".rpe-una"));
  await p.click(H('[data-rpe="vestirme"]'));
  await p.waitForSelector(".rof-op", { timeout: 6000 });
  await p.waitForTimeout(300);
  ok(await p.evaluate(() => location.hash) === "#ropa-outfits" && await p.$eval('[name="rof-estilo"][value="fam"]', x => x.checked), "«Vísteme así hoy»: va a Outfits, con su estilo elegido, y arma");
  const c = pu.de("/outfits")[0];
  ok(c.personas.length === 1 && c.personas[0].nombre === "David Beckham" && c.personas[0].resumen === FAMOSO.resumen && c.estilo === "", "a la IA le llega cómo se viste (y no el tuyo)");
  const ops = await todos(p, ".rof-op .rof-idea");
  ok(ops[0] === "DB Idea de David Beckham: polera blanca lisa con jean recto" && ops.length === 3, `cada opción dice de quién sale la idea (${ops.join(" | ")})`);
  await captura(p, "personas-outfits.png");
  // Guardar: también queda de quién salió.
  await p.click('[data-rof-op="guardar"][data-i="0"]');
  await p.waitForTimeout(350);
  const g = Object.values(await col(p, "ropa_outfits"))[0];
  ok(g.personas.join() === "fam" && g.idea === "Polera blanca lisa con jean recto", "al guardar, queda con de quién salió");
  // En grande, y de ahí a la persona.
  await p.click('.rof-op-ver [data-rof-op="ver"][data-i="0"]');
  await p.waitForSelector(".rof-hoja-ver .rof-idea");
  await p.waitForTimeout(250);
  await p.click(".rof-hoja-ver .rof-idea");
  await p.waitForSelector(H(".rpe-una"));
  await p.waitForTimeout(300);
  ok(!await visible(p, ".rof-hoja-ver .rof-ver") && /David Beckham/.test(await txt(p, ".rpe-hoja")), "tocar «Idea de…» abre a esa persona");
  await cerrar(p);
  // El tuyo: con las opciones de siempre, sin personas.
  await estiloDe(p, "");
  ok(!(await p.$$(".rof-op")).length, "al volver al tuyo, no quedan las de esa persona");
  await p.click(".rof-armar");
  await p.waitForSelector(".rof-op");
  ok(!pu.de("/outfits")[1].personas && !(await p.$$(".rof-op .rof-idea")).length, "con el tuyo: como siempre");
  await estiloDe(p, "fam");
  ok((await todos(p, ".rof-op .rof-idea")).length === 3 && pu.de("/outfits").length === 2, "vuelves a esa persona: siguen ahí, sin pedir de nuevo");
  // Una mezcla.
  await p.$eval('[data-rof="mezcla"]', b => b.click());
  await p.waitForSelector(".rof-hoja-mezcla .rof-mezcla");
  await p.waitForTimeout(250);
  await p.click('.rof-hoja-mezcla [value="mio"]');
  await p.click(".rof-hoja-mezcla [type=submit]");
  await p.waitForTimeout(120);
  ok(/Elige al menos dos\./.test(await txt(p, ".rof-hoja-mezcla [data-rof-mz-error]")), "una mezcla es de dos o más");
  await p.click('.rof-hoja-mezcla [value="ami"]');
  await p.click(".rof-hoja-mezcla [type=submit]");
  await p.waitForTimeout(400);
  ok(/^Mezcla: David Beckham y Carlos$/.test(await txt(p, '[data-rof="mezcla"]')) && await p.$eval('[data-rof="mezcla"]', b => b.getAttribute("aria-pressed")) === "true", "la mezcla queda elegida");
  await p.click(".rof-armar");
  await p.waitForSelector(".rof-op");
  await p.waitForTimeout(200);
  const m = pu.de("/outfits")[2].personas;
  ok(m.map(x => x.id).join() === "fam,ami" && m[1].nombre === "", "van las dos; el nombre de tu amigo, no");
  const mz = await todos(p, ".rof-op .rof-idea");
  ok(/Idea de David Beckham/.test(mz[0]) && /Idea de Carlos: todo negro y suelto/.test(mz[1]) && mz.length === 2, `y cada una dice de cuál (${mz.join(" | ")})`);
  // Se recuerda, y si borras a alguien no se rompe nada.
  await p.reload();
  await p.waitForSelector(".rof-op");
  // Las opciones salen del teléfono y los nombres llegan un instante después.
  await p.waitForFunction(() => /^Mezcla: ./.test((document.querySelector('[data-rof="mezcla"]') || {}).textContent || ""), null, { timeout: 4000 }).catch(() => {});
  ok(/^Mezcla: David Beckham y Carlos$/.test(await txt(p, '[data-rof="mezcla"]')) && (await p.$$(".rof-op")).length === 3, "al volver, sigue elegida, con sus opciones");
  await p.evaluate(() => window.RopaPersonasDatos.borrar("ami"));
  await p.waitForTimeout(350);
  ok(await p.$eval('[name="rof-estilo"][value="fam"]', x => x.checked) && !/Carlos/.test(await txt(p, ".rof-app")), "si borras a una, queda la otra");
  sinErrores(p);
  await p.context().close();
}

async function reglas(browser, base) {
  console.log("\nSin la IA, con reglas");
  const p = await abrir(browser, base, { personas: DOS, hash: "#ropa-outfits", estado: { "manolo.ropa.personas": JSON.stringify(["ami"]) } });
  ok(await p.$eval('[name="rof-estilo"][value="ami"]', x => x.checked) && !await p.$('[data-rof="persona-nueva"]'), "tus personas siguen (para agregar otra hace falta la IA)");
  await p.click(".rof-armar");
  await p.waitForSelector(".rof-op");
  const uno = await txt(p, ".rof-op");
  ok(/Chompa con Capucha Negra · Pantalón Negro · Zapatillas Negras/.test(uno) && /Idea de Carlos: tu Chompa con Capucha Negra, tu Pantalón Negro y tus Zapatillas Negras son de lo que suele llevar\./.test(uno), `arma como él, con tu ropa, y dice por qué (${uno.slice(0, 260)})`);
  await estiloDe(p, "fam");
  await p.click(".rof-armar");
  await p.waitForSelector(".rof-op");
  ok(/Polera Blanca Gap · Jean Azul Gap · Botines Cafés/.test(await txt(p, ".rof-op")) && /Idea de David Beckham/.test(await txt(p, ".rof-op")), "y como el otro, otra cosa");
  await p.click('[data-rof-op="otra"][data-i="0"]');
  await p.waitForTimeout(250);
  ok(/Idea de David Beckham/.test(await txt(p, ".rof-op")), "«Otra opción» sigue con su estilo");
  // En Inspiración se ven y se pueden corregir, sin agregar.
  await ir(p, "ropa-inspiracion");
  ok((await p.$$("[data-rpe-ver]")).length === 2 && !await p.$("[data-rpe-mas]"), "sin la IA, tus personas se ven igual");
  await p.click('[data-rpe-ver="fam"]');
  await p.waitForSelector(H(".rpe-una"));
  ok(!await p.$(H('[data-rpe="otra"]')) && await p.$(H('[data-rpe="corregir"]')), "se pueden corregir a mano");
  sinErrores(p);
  await p.context().close();
}

async function estilista(browser, base) {
  console.log("\nCon tu estilista: «vísteme como…»");
  const pu = puenteFalso();
  const p = await abrir(browser, base, { puente: pu, personas: DOS, hash: "#ropa-estilista" });
  await p.waitForSelector(".roe-ejemplo");
  ok((await todos(p, ".roe-ejemplo"))[1] === "Vísteme como David Beckham" && /cómo se visten las personas que te inspiran/.test(await txt(p, ".roe-hola")), "un ejemplo con una de tus personas");
  const mandar = async (t, n) => { await p.fill("#roe-texto", t); await p.press("#roe-texto", "Enter"); await p.waitForFunction(k => document.querySelectorAll(".roe-m.is-ia .rof-op").length === k, n); await p.waitForTimeout(250); };
  await mandar("¿Qué me pongo hoy?", 1);
  await mandar("Vísteme como carlos", 2);
  await mandar("Ahora con botines", 3);
  const cs = pu.de("/charla").map(c => c.personas.map(x => x.nombre).join());
  ok(cs[0] === "David Beckham," && cs.length === 3, "tu estilista las conoce; el nombre de tu amigo no va…");
  ok(cs[1] === "David Beckham,Carlos" && cs[2] === cs[1], "…hasta que lo escribes tú (y en esa conversación, sigue)");
  ok(/Idea de David Beckham: polera blanca lisa con jean recto/.test(await txt(p, ".roe-op")), "y el outfit dice de quién sale");
  const m = Object.values(await col(p, "ropa_charlas"))[0].mensajes[1];
  ok(m.outfits[0].personas.join() === "fam" && m.outfits[0].idea === "Polera blanca lisa con jean recto", "queda en la conversación");
  await p.click('[data-roe-o="fav"]');
  await p.waitForTimeout(300);
  ok(Object.values(await col(p, "ropa_outfits"))[0].personas.join() === "fam", "y al guardarlo, también");
  await p.click(".roe-op .rof-idea");
  await p.waitForSelector(H(".rpe-una"));
  ok(/David Beckham/.test(await txt(p, ".rpe-hoja")), "al tocarla, abre a esa persona");
  sinErrores(p);
  await p.context().close();
}

async function resto(browser, base) {
  console.log("\nCon el puente de antes, y la copia de seguridad");
  const p = await abrir(browser, base, { puente: puenteFalso({ version: 13 }) });
  ok(!await p.$(".rpe"), "con el puente de antes no se ofrece");
  await ir(p, "ropa-outfits");
  ok(!/Con el estilo de/.test(await txt(p, ".rof-app")), "ni en Outfits");
  sinErrores(p);
  await p.context().close();
  // La copia de seguridad: las personas y sus fotos de este teléfono.
  const q = await abrir(browser, base, { personas: DOS, hash: "#inicio" });
  await q.evaluate(d => fetch(d).then(r => r.blob()).then(blob => window.RopaDatos.Fotos.guardar({ id: "fp1", grupoId: "ami", clase: "persona", blob, mini: d, ancho: 60, alto: 80, creado: 1 })), `data:image/png;base64,${png(60, 80, () => [20, 20, 20, 255]).toString("base64")}`);
  await q.click("#respaldo-abrir");
  await q.waitForTimeout(400);
  await q.click('[data-rsp="preparar"]');
  await q.waitForSelector('[data-rsp="guardar"]');
  const [baja] = await Promise.all([q.waitForEvent("download"), q.click('[data-rsp="guardar"]')]);
  const copia = JSON.parse(fs.readFileSync(await baja.path(), "utf8"));
  ok(Object.keys(copia.colecciones.ropa_personas).sort().join() === "ami,fam" && copia.colecciones.ropa_personas.fam.resumen === FAMOSO.resumen, "la copia de seguridad lleva a tus personas");
  ok(JSON.stringify(copia).includes('"clase":"persona"'), "y sus fotos");
  sinErrores(q);
  await q.context().close();
}

async function chico(browser, base) {
  await Promise.all(["dark", "light"].map(async esquema => {
    const pu = puenteFalso();
    const p = await abrir(browser, base, { puente: pu, personas: DOS, ancho: 320, esquema });
    const revisar = async (donde, caja) => {
      ok(await p.evaluate(() => document.documentElement.scrollWidth - innerWidth) <= 0, `320 px, ${esquema}: ${donde}, sin desbordar`);
      const chicos = await p.$$eval(`${caja} button, ${caja} a, ${caja} input:not([type=file]):not([type=radio]):not([type=checkbox]), ${caja} label`, els => els.filter(e => e.getClientRects().length && !e.closest(".rin-resto")).map(e => ({ t: (e.innerText || e.getAttribute("aria-label") || e.name || "").slice(0, 30), h: e.getBoundingClientRect().height })).filter(x => x.h < 43.5).map(x => `${x.t} (${Math.round(x.h)})`));
      ok(!chicos.length, `320 px, ${esquema}: ${donde}, todo se puede tocar${chicos.length ? `: ${chicos.join(", ")}` : ""}`);
      const malos = await p.evaluate(auditarContraste);
      ok(!malos.length, `320 px, ${esquema}: ${donde}, contraste${malos.length ? `: ${JSON.stringify(malos.slice(0, 3))}` : ""}`);
    };
    await revisar("Inspiración", ".rpe");
    await p.click('[data-rpe-ver="fam"]');
    await p.waitForSelector(H(".rpe-una"));
    await p.waitForTimeout(350);
    await revisar("una persona", ".rpe-hoja");
    await captura(p, `personas-320-${esquema}.png`);
    await cerrar(p);
    await p.click("[data-rpe-mas]");
    await p.waitForTimeout(350);
    await revisar("agregar", ".rpe-hoja");
    await cerrar(p);
    await ir(p, "ropa-outfits");
    await estiloDe(p, "ami");
    await p.click(".rof-armar");
    await p.waitForSelector(".rof-op");
    await p.waitForTimeout(400);
    await revisar("Outfits", ".rof-ops");
    sinErrores(p);
    await p.context().close();
  }));
}

(async () => {
  const srv = await servidor();
  const base = `http://localhost:${srv.address().port}`;
  const browser = await chromium.launch();
  const partes = { famoso, amigo, cambiar, outfits, reglas, estilista, resto, chico };
  const una = process.env.PARTE;
  for (const [n, f] of Object.entries(partes)) if (!una || una === n) await f(browser, base);
  await terminar(browser, srv);
})();
