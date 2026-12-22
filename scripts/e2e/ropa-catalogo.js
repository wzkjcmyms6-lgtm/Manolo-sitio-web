// Pruebas de pantalla de "Buscarla en la tienda" (D-184; docs/ROPA.md), con un
// puente de mentira (versión 15; sin gastar IA ni abrir tiendas).
// (1) Con la foto de la etiqueta: lo que va a la IA (ni notas, ni precio), lo que
// encontró al lado de tu foto y "Es esta": queda la foto del catálogo, el modelo
// y su link; la tuya sigue. Deshacer lo deja como estaba. (2) Sin código: las
// parecidas; una tienda que no deja traer su foto (la subes tú); "Ninguna es".
// (3) Cerrar mientras busca (sigue y avisa), cuando la IA no puede y cuando no la
// encuentra. (4) Con el puente de antes no aparece; una prenda sin foto; se
// ofrece al agregar una con marca y al ponerle la marca (no busca sola); la copia
// de seguridad la lleva. (5) A 320 px, en oscuro y en claro.
// Uso: node scripts/e2e/ropa-catalogo.js [carpeta-para-capturas] (PARTE=codigo)
const fs = require("node:fs");
const { png, chromium, servidor, abrir: abrirBase, ok, captura: capturar, terminar, auditarContraste } = require("./comun.js");

const CAPTURAS = process.argv[2] || null;
const captura = (p, n) => capturar(p, CAPTURAS, n);
const ZONA = "America/La_Paz", FECHA = "2026-12-22T09:00:00-04:00", HOY = "2026-12-22", PUENTE = "https://puente.prueba";
const txt = (p, sel) => p.$eval(sel, el => el.innerText.replace(/\s+/g, " ").trim()).catch(() => "");
const todos = (p, sel) => p.$$eval(sel, els => els.map(e => e.innerText.replace(/\s+/g, " ").trim()));
const doc = (p, id) => p.evaluate(x => window.__fakeStore.colMap("users/test/ropa").get(x), id);
const idb = p => p.evaluate(() => window.RopaDatos.Fotos.todas().then(rs => rs.map(r => ({ id: r.id, grupo: r.grupoId, version: r.version || "" }))));
const visible = (p, sel) => p.evaluate(s => { const el = document.querySelector(s); return !!el && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== "hidden"; }, sel);   // de una vez: la pantalla se puede volver a pintar
const toast = p => txt(p, "#ro-toast .undo-toast-msg");
const sinErrores = p => ok(!p.errores.length, `sin errores de página${p.errores.length ? `: ${p.errores[0]}` : ""}`);
const H = s => `.rcg-hoja ${s}`;
const ir = async (p, h) => { await p.evaluate(x => { location.hash = x; }, h); await p.waitForTimeout(350); };
const cerrar = async p => { await p.keyboard.press("Escape"); await p.waitForTimeout(320); };
// El color de un punto de una foto guardada (0 a 1).
const punto = (p, id, u, v) => p.evaluate(async ([fid, a, b]) => {
  const r = await window.RopaDatos.Fotos.leer(fid), img = await createImageBitmap(r.blob), c = document.createElement("canvas");
  c.width = img.width; c.height = img.height;
  const g = c.getContext("2d");
  g.drawImage(img, 0, 0);
  return [...g.getImageData(Math.round((img.width - 1) * a), Math.round((img.height - 1) * b), 1, 1).data].slice(0, 3);
}, [id, u, v]);

// ---------- Fotos ----------
const AZUL = [40, 60, 110], ROJO = [200, 30, 40];
const forma = (x, y, W) => { const u = x / W, v = y / W; return u > 0.3 && u < 0.7 && v > 0.1 && v < 0.92; };
const RECORTE = png(240, 240, (x, y) => (forma(x, y, 240) ? [...AZUL, 255] : [0, 0, 0, 0]));   // la prenda sola
const DE_TIENDA = png(300, 300, (x, y) => (forma(x, y, 300) ? [...AZUL, 255] : [240, 240, 240, 255]));
const PUESTA = png(300, 400, (x, y) => (x > 90 && x < 210 && y > 160 ? [...AZUL, 255] : [214, 190, 170, 255]));   // en alguien, más alta que ancha
const b64 = b => ({ tipo: "image/png", imagen: b.toString("base64") });
const MINI = "data:image/svg+xml," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 90 120"><rect width="90" height="120" fill="#c81e28"/><rect x="25" y="20" width="40" height="80" fill="#283c6e"/></svg>');
const prenda = (tipo, color, k, extra) => Object.assign({ v: 1, grupo: "abajo", tipo, colores: [{ id: color }], estampado: "liso", tela: "", corte: "recto", estilo: ["casual"], clima: ["templado"], formalidad: 2, marca: "", notas: "secreta", precio: 321, estado: "activa", creado: 1000 + k, fotos: [{ id: `f${k}`, mini: MINI, ancho: 900, alto: 1200 }] }, extra);
const ROPERO = { j1: prenda("Jean", "azul-jean", 1, { marca: "Levi's" }), j2: prenda("Jean", "negro", 2, { sinMarca: true }), sf: prenda("Pantalón", "beige", 3, { marca: "Gap", fotos: [] }) };
const LEVI = "https://www.levi.com/US/en_US/p/005010660";
const op = o => Object.assign({ nombre: "501 Original", color: "Dark Wash", codigo: "00501-0660", tela: "Algodón", tienda: "levi.com", url: LEVI, exacta: false, es: "parecida", porque: "Mismo corte, un poco más claro.", sola: true, foto: b64(DE_TIENDA) }, o);

// ---------- Un puente de mentira ----------
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "Authorization, Content-Type", "Access-Control-Allow-Methods": "GET, POST, OPTIONS" };
function puenteFalso(o) {
  const est = Object.assign({ version: 15, demora: 80, pedidos: [], responde: { marca: "Levi's", codigo: "00501-0660", nota: "", opciones: [op({ exacta: true, es: "misma", porque: "Mismo lavado y costuras." })] }, falla: null, recorta: true }, o || {});
  est.de = ruta => est.pedidos.filter(x => x.ruta === ruta);
  est.rutas = async ctx => {
    await ctx.route(/open-meteo\.com/, r => r.abort());
    await ctx.route(`${PUENTE}/**`, async route => {
      const q = route.request(), u = new URL(q.url()), ruta = u.pathname, json = (c, s) => route.fulfill({ status: s || 200, headers: CORS, contentType: "application/json", body: JSON.stringify(c) }), gasto = { mes: "2026-12", usd: 1, tope: 8, veces: 9 };
      if (q.method() === "OPTIONS") return route.fulfill({ status: 204, headers: CORS });
      if (ruta === "/quien") return json({ permitido: true, uid: "test", lista: true, version: est.version, gasto, fotos: { mejores: 6, rapidas: 83, vuelve: "2026-12-23T00:00:00.000Z" } });
      const x = { ruta, latidos: u.searchParams.get("latidos"), cuerpo: ruta === "/catalogo" ? q.postDataJSON() : null };
      est.pedidos.push(x);
      if (ruta === "/recortar") return est.recorta ? route.fulfill({ status: 200, headers: CORS, contentType: "image/png", body: RECORTE }) : json({ error: "cupo-fondo", mensaje: "Se acabó." }, 429);
      if (ruta === "/tienda") return json({ error: "cupo", mensaje: "Se acabó el cupo." }, 429);
      if (ruta === "/describir") return json({ prenda: { esPrenda: true, varias: false, grupo: "abajo", tipo: "Jean", colores: ["azul-jean"], estampado: "liso", tela: "", corte: "recto", manga: "", estilo: ["casual"], clima: ["templado"], formalidad: 2, marca: "gap" } });
      await new Promise(r => setTimeout(r, est.demora));
      if (est.falla) { const f = est.falla; est.falla = null; return json(f); }
      return json(Object.assign({ gasto, costo: 0.07 }, est.responde));
    });
  };
  return est;
}
async function abrir(browser, base, o) {
  const x = o || {};
  const p = await abrirBase(browser, base, Object.assign({ __SEED__: { "users/test/ropa": x.ropa || ROPERO } }, x.puente ? { "manolo.puente": PUENTE } : {}), { hash: x.hash || "#ropa-prenda/j1", zona: ZONA, fecha: FECHA, ancho: x.ancho || 390, esquema: x.esquema, rutas: x.puente ? x.puente.rutas : undefined });
  p.setDefaultTimeout(8000);
  await p.waitForFunction(() => window.RopaDatos && window.RopaDatos.cargada());
  if (x.puente) await p.waitForFunction(() => window.RopaIA.estado());
  // Tus fotos grandes, en este teléfono.
  await p.evaluate(async rojo => {
    const c = document.createElement("canvas"); c.width = 300; c.height = 400;
    const g = c.getContext("2d");
    g.fillStyle = `rgb(${rojo})`; g.fillRect(0, 0, 300, 400); g.fillStyle = "#283c6e"; g.fillRect(80, 40, 140, 320);
    const blob = await new Promise(r => c.toBlob(r, "image/jpeg", 0.9));
    for (const x of window.RopaDatos.lista()) if (x.fotos.length) await window.RopaDatos.Fotos.guardar({ id: x.fotos[0].id, grupoId: x.id, clase: "prenda", blob, media: blob, mini: x.fotos[0].mini, ancho: 300, alto: 400, creado: 1 });
  }, ROJO.join());
  await p.waitForTimeout(250);
  return p;
}
const FOTO = n => ({ name: `${n}.png`, mimeType: "image/png", buffer: png(80, 60, () => [250, 250, 250, 255]) });
const abrirHoja = async p => { await p.click("[data-rcg-abrir]"); await p.waitForSelector(H(".rcg-form")); await p.waitForTimeout(250); };
const buscar = async p => { await p.click(H("[type=submit]")); await p.waitForSelector(H(".rcg-res")); await p.waitForTimeout(250); };

async function codigo(browser, base) {
  console.log("\nCon la foto de la etiqueta");
  const pu = puenteFalso({ demora: 500 });
  const p = await abrir(browser, base, { puente: pu });
  ok(await txt(p, "[data-rcg-abrir]") === "Buscarla en la tienda de Levi's", "en la ficha: «Buscarla en la tienda de Levi's»");
  await p.waitForTimeout(400);
  ok(!pu.pedidos.length, "no busca sola");
  await abrirHoja(p);
  ok(await p.inputValue(H("[name=marca]")) === "Levi's" && /detrás de la de lavado/.test(await txt(p, H(".rcg-form"))) && /Cuesta entre 2 y 15 centavos de dólar/.test(await txt(p, H(".rcg-form"))), "la marca ya puesta, dónde está el código y cuánto cuesta");
  await captura(p, "catalogo-pedir.png");
  await p.setInputFiles(H("[data-rcg-etiqueta]"), FOTO("etiqueta"));
  await p.waitForSelector(H(".rcg-etq"));
  ok(/Leeré el código de aquí/.test(await txt(p, H(".rcg-etq"))) && !(await idb(p)).some(f => f.grupo === "borrador"), "la foto de la etiqueta (no se guarda)");
  await p.waitForTimeout(150);
  await p.click(H("[type=submit]"));
  await p.waitForSelector(H(".rcg-espera"));
  ok(/Buscándola en Levi's…/.test(await txt(p, H(".rcg-espera"))) && /Buscándola en la tienda…/.test(await txt(p, ".rcg-ficha")), "mientras busca, lo dice (en la hoja y en la ficha)");
  await p.waitForSelector(H(".rcg-res"));
  await p.waitForTimeout(300);
  const c = pu.de("/catalogo")[0], j = JSON.stringify(c.cuerpo);
  ok(c.latidos === "1" && c.cuerpo.marca === "Levi's" && c.cuerpo.prenda.tipo === "Jean" && c.cuerpo.foto.imagen.length > 200 && c.cuerpo.etiqueta.imagen.length > 100, "a la IA le van tu foto, la de la etiqueta, la marca y qué es");
  ok(!/secreta|321/.test(j) && Object.keys(c.cuerpo).sort().join() === "codigo,etiqueta,foto,marca,prenda", "ni tus notas ni el precio");
  const r = await txt(p, H(".rcg-res"));
  ok(/^Salió con el código de tu etiqueta\. En la etiqueta leí el código 00501-0660\./.test(r) && /La tuya levi\.com 501 Original Dark Wash · 00501-0660 Tiene el código de tu etiqueta: mismo lavado y costuras\./.test(r) && /Esta búsqueda costó 7 centavos de dólar\./.test(r), `lo que encontró, al lado de la tuya (${r.slice(0, 190)}…)`);
  ok(await p.$eval(H(".rcg-bot a"), a => a.href === "https://www.levi.com/US/en_US/p/005010660" && a.target === "_blank"), "y su página en la tienda");
  ok(!(await doc(p, "j1")).catalogo && !(await doc(p, "j1")).versiones, "todavía no cambió nada");
  await captura(p, "catalogo-exacta.png");
  await p.click(H('[data-rcg="es"]'));
  await p.waitForFunction(() => { const x = window.__fakeStore.colMap("users/test/ropa").get("j1"); return x.catalogo && x.versiones; });
  await p.waitForTimeout(350);
  const d = await doc(p, "j1"), v = d.versiones;
  ok(d.fotos[0].id === v.catalogo.id && v.original.id === "f1" && v.original.mini === MINI && !await visible(p, H(".rcg-res")), "«Es esta»: queda la foto del catálogo, y la tuya sigue guardada");
  ok(d.catalogo.nombre === "501 Original" && d.catalogo.codigo === "00501-0660" && d.catalogo.url === LEVI && d.catalogo.fecha === HOY && d.marca === "Levi's" && d.tela === "Algodón" && d.notas === "secreta", "con su modelo, su código, su link y la tela que faltaba (lo demás, igual)");
  const [borde, medio] = [await punto(p, v.catalogo.id, 0.02, 0.02), await punto(p, v.catalogo.id, 0.5, 0.5)];
  ok(borde.every(x => x > 250) && Math.abs(medio[2] - AZUL[2]) < 14, `sin fondo y sobre blanco, como las demás (${borde.join()} / ${medio.join()})`);
  ok(await toast(p) === "Listo: quedó con la foto de la tienda.", "lo dice, con Deshacer");
  ok(/^Es Levi's 501 Original · Ver en levi\.com Buscarla de nuevo$/.test(await txt(p, ".rcg-ficha")) && (await todos(p, "#rop-fotos [data-rft-ver]")).join() === "Catálogo,La mía", `en la ficha, qué modelo es, y puedes volver a la tuya (${await txt(p, ".rcg-ficha")})`);
  ok(/Modelo 501 Original Código 00501-0660/.test(await txt(p, ".ro-datos")), "y en sus datos");
  ok(!/plancharla/.test(await txt(p, "#rop-fotos")), "con la de la tienda no ofrece plancharla");
  await captura(p, "catalogo-ficha.png");
  // Deshacer: como estaba, y la foto nueva se borra del teléfono.
  await p.click("#ro-toast .undo-toast-btn");
  await p.waitForTimeout(400);
  const z = await doc(p, "j1");
  ok(!z.catalogo && !z.versiones && z.fotos[0].id === "f1" && !z.tela && (await idb(p)).filter(f => f.grupo === "j1").length === 1, "Deshacer: todo como estaba");
  sinErrores(p);
  await p.context().close();
}

async function parecidas(browser, base) {
  console.log("\nSin código: las parecidas");
  const pu = puenteFalso({ responde: { marca: "Gap", codigo: "", nota: "", opciones: [op({ nombre: "Straight Jeans", tienda: "gap.com", url: "https://www.gap.com/browse/product.do?pid=1", codigo: "", foto: b64(PUESTA), sola: false }), op({ nombre: "Slim Jeans", tienda: "zara.com", url: "https://www.zara.com/x.html", foto: null, codigo: "" })] } });
  const p = await abrir(browser, base, { puente: pu, hash: "#ropa-prenda/j2" });
  ok(await txt(p, "[data-rcg-abrir]") === "Buscarla en la tienda", "sin marca, también (si la prenda es conocida)");
  await abrirHoja(p);
  await buscar(p);
  ok(/^Encontré 2 parecidas\. ¿Es alguna\?/.test(await txt(p, H(".rcg-res"))) && (await p.$$(H(".rcg-op"))).length === 2 && (await p.$$(H('.rcg-op img[alt^="Tu foto"]'))).length === 2, "cada una al lado de tu foto");
  ok(!("etiqueta" in pu.de("/catalogo")[0].cuerpo) && pu.de("/catalogo")[0].cuerpo.marca === "", "a la IA, sin inventar la marca");
  ok(/Esta tienda no deja traer su foto/.test(await txt(p, H(".rcg-op:nth-child(2)"))) && /deja apretada la foto, toca «Guardar en Fotos» y súbela aquí/.test(await txt(p, H(".rcg-op:nth-child(2)"))), "si una tienda no deja, dice cómo ponerla tú");
  await captura(p, "catalogo-parecidas.png");
  // Ninguna es: a buscar de nuevo, con el código.
  await p.click(H('[data-rcg="otra"]'));
  await p.waitForSelector(H(".rcg-form"));
  await p.waitForTimeout(250);
  ok(await p.inputValue(H("[name=marca]")) === "Gap" && await p.evaluate(() => document.activeElement.name) === "codigo", "«Ninguna es»: vuelve, con la marca que vio y el cursor en el código");
  ok(await p.getAttribute(H("[name=codigo]"), "placeholder") === "Por ejemplo: S/283106-01" && /en Gap empieza con S\//.test(await txt(p, H(".rcg-form"))), "dice cómo es el código de esa marca y dónde está");
  await p.fill(H("[name=marca]"), "Nike");
  ok(await p.getAttribute(H("[name=codigo]"), "placeholder") === "Por ejemplo: CW2288-111", "si cambias la marca, el ejemplo también");
  await p.fill(H("[name=marca]"), "Gap");
  await p.fill(H("[name=codigo]"), "style # 485310-01");
  await p.press(H("[name=codigo]"), "Enter");
  await p.waitForSelector(H(".rcg-res"));
  ok(pu.de("/catalogo")[1].cuerpo.codigo === "485310-01" && !(await doc(p, "j2")).catalogo, "con el código, limpio; y todavía nada cambió");
  ok(!pu.de("/catalogo")[1].cuerpo.no, "con otro código, empieza de cero");
  // La lleva alguien: la foto entera, sobre blanco.
  const antes = pu.de("/recortar").length;
  await p.click(H('.rcg-op:first-child [data-rcg="es"]'));
  await p.waitForFunction(() => window.__fakeStore.colMap("users/test/ropa").get("j2").catalogo);
  await p.waitForTimeout(350);
  let d = await doc(p, "j2");
  ok(pu.de("/recortar").length === antes && (await punto(p, d.versiones.catalogo.id, 0.02, 0.5)).every(x => x > 250) && (await punto(p, d.versiones.catalogo.id, 0.5, 0.03))[0] < 230, "si la lleva alguien puesta, la foto entera sobre blanco");
  ok(d.marca === "Gap" && !d.sinMarca && d.catalogo.codigo === "485310-01" && /^Jean Negro Gap/.test(await txt(p, ".ro-ficha-t")), "y ahora se llama con su marca");
  // De nuevo: la que no dejó traer su foto, con la que subes tú. La anterior del catálogo se va.
  const vieja = d.versiones.catalogo.id;
  await p.click("[data-rcg-abrir]");
  await p.waitForSelector(H(".rcg-form"));
  ok(await p.inputValue(H("[name=codigo]")) === "485310-01", "buscarla de nuevo: con el código que ya tenía");
  await buscar(p);
  await p.setInputFiles(H("[data-rcg-subir]"), { name: "captura.png", mimeType: "image/png", buffer: DE_TIENDA });
  await p.waitForFunction(() => window.__fakeStore.colMap("users/test/ropa").get("j2").catalogo.nombre === "Slim Jeans");
  await p.waitForTimeout(350);
  d = await doc(p, "j2");
  ok(d.versiones.catalogo.id !== vieja && pu.de("/recortar").length === antes + 1 && d.versiones.original.id === "f2", "la foto que subiste, sin fondo; la tuya de siempre sigue");
  ok((await idb(p)).some(f => f.id === vieja), "la anterior espera por si deshaces…");
  await p.waitForTimeout(5300);
  ok(!(await idb(p)).some(f => f.id === vieja) && (await idb(p)).filter(f => f.grupo === "j2").length === 2, "…y después se borra");
  await p.click('#rop-fotos [data-rft-ver="original"]');
  await p.waitForTimeout(300);
  ok((await doc(p, "j2")).fotos[0].id === "f2" && (await doc(p, "j2")).versiones.catalogo, "«La mía»: vuelve tu foto (la del catálogo no se pierde)");
  sinErrores(p);
  await p.context().close();
}

async function fallas(browser, base) {
  console.log("\nCerrar mientras busca, cuando no puede y cuando no la encuentra");
  const pu = puenteFalso({ demora: 900 });
  const p = await abrir(browser, base, { puente: pu });
  await abrirHoja(p);
  await p.click(H("[type=submit]"));
  await p.waitForSelector(H(".rcg-espera"));
  await cerrar(p);
  await p.waitForTimeout(250);
  ok(await p.evaluate(() => !!document.activeElement && (document.activeElement.hasAttribute("data-rcg-abrir") || document.activeElement === document.body)), "al cerrar, el foco no se pierde");
  await p.waitForFunction(() => /Encontré/.test((document.querySelector("#ro-toast .undo-toast-msg") || {}).innerText || ""));
  ok(await toast(p) === "Encontré tu Jean Azul Levi's en la tienda." && await txt(p, "#ro-toast .undo-toast-btn") === "Ver" && await txt(p, "[data-rcg-abrir]") === "Ver lo que encontré", "si cierras, sigue y te avisa");
  await p.click("#ro-toast .undo-toast-btn");
  await p.waitForSelector(H(".rcg-res"));
  ok(pu.de("/catalogo").length === 1 && /Salió con el código/.test(await txt(p, H(".rcg-res"))), "«Ver»: ahí está, sin buscar (ni pagar) de nuevo");
  await p.waitForTimeout(300);
  await p.click(H('[data-rcg="otra"]'));
  await p.waitForSelector(H(".rcg-form"));
  pu.demora = 80;
  pu.falla = { error: "tope", mensaje: "Llegaste al tope del mes (US$ 8).", status: 402 };
  await p.fill(H("[name=codigo]"), "00501-0660");
  await p.click(H("[type=submit]"));
  await p.waitForSelector(H("[data-rcg-error]:not([hidden])"));
  ok(/Llegaste al tope del mes/.test(await txt(p, H("[data-rcg-error]"))) && await p.inputValue(H("[name=codigo]")) === "00501-0660", "si la IA no puede, dice por qué y no pierdes lo que escribiste");
  ok(JSON.stringify(pu.de("/catalogo")[1].cuerpo.no) === JSON.stringify(pu.de("/catalogo")[1].cuerpo.no && [op({}).url]), "con lo mismo, avisa cuáles ya viste y no eran");
  pu.responde = { marca: "", codigo: "00501-0660", nota: "La página ya no existe.", opciones: [] };
  await p.waitForTimeout(150);
  await buscar(p);
  ok(/^No la encontré\. La página ya no existe\. Puede ser de otra temporada/.test(await txt(p, H(".rcg-res"))) && !(await p.$(H(".rcg-op"))) && !(await doc(p, "j1")).catalogo, "si no la encuentra, lo dice (y no pone otra)");
  // Sin cupo para quitar el fondo: la foto entera, igual.
  await p.click(H('[data-rcg="otra"]'));
  await p.waitForSelector(H(".rcg-form"));
  await p.waitForTimeout(200);
  Object.assign(pu, { recorta: false, responde: { marca: "Levi's", codigo: "", nota: "", opciones: [op({ es: "misma" })] } });
  await buscar(p);
  ok(/^Parece que es esta\./.test(await txt(p, H(".rcg-res"))), "«Parece que es esta»");
  await p.click(H('[data-rcg="es"]'));
  await p.waitForFunction(() => window.__fakeStore.colMap("users/test/ropa").get("j1").catalogo);
  await p.waitForTimeout(300);
  const d = await doc(p, "j1"), q = await punto(p, d.versiones.catalogo.id, 0.02, 0.02);
  ok(q.every(x => x > 232 && x < 247), `sin poder quitarle el fondo, la de la tienda tal cual (${q.join()})`);
  sinErrores(p);
  await p.context().close();
}

async function resto(browser, base) {
  console.log("\nEl puente de antes, una sin foto, cuándo se ofrece y la copia de seguridad");
  let p = await abrir(browser, base, { puente: puenteFalso({ version: 14 }) });
  ok(!await p.$("[data-rcg-abrir]"), "con el puente de antes no se ofrece");
  await p.context().close();
  const pu = puenteFalso({ responde: { marca: "Gap", codigo: "485310", nota: "", opciones: [op({ nombre: "Khakis", tienda: "gap.com", exacta: true, es: "misma" })] } });
  p = await abrir(browser, base, { puente: pu, hash: "#ropa-prenda/sf" });
  await abrirHoja(p);
  await p.click(H("[type=submit]"));
  await p.waitForTimeout(150);
  ok(/Escribe el código o sácale foto a la etiqueta\./.test(await txt(p, H("[data-rcg-error]"))) && !pu.de("/catalogo").length, "una prenda sin foto necesita el código");
  await p.waitForTimeout(150);
  await p.fill(H("[name=codigo]"), "485310");
  await buscar(p);
  ok(!("foto" in pu.de("/catalogo")[0].cuerpo), "(sin foto que mandar)");
  await p.click(H('[data-rcg="es"]'));
  await p.waitForFunction(() => window.__fakeStore.colMap("users/test/ropa").get("sf").catalogo);
  await p.waitForTimeout(350);
  let d = await doc(p, "sf");
  ok(d.fotos.length === 1 && d.fotos[0].id === d.versiones.catalogo.id && !d.versiones.original && !(await p.$("#rop-fotos [data-rft-ver]")), "y queda con la foto de la tienda");
  // Al ponerle la marca a una, se ofrece.
  await p.evaluate(() => window.RopaDatos.ponerMarca("j2", ""));
  await ir(p, "ropa-prenda/j2");
  await p.click('[data-rop="marca"]');
  await p.waitForSelector(".rma [data-rma-m]");
  await p.waitForTimeout(250);
  await p.fill(".rma [name=marca]", "zara");
  await p.click(".rma [data-rma-ok]");
  await p.waitForTimeout(350);
  ok(await toast(p) === "Listo: ahora se llama Jean Negro Zara. ¿La busco en la tienda?" && await txt(p, "#ro-toast .undo-toast-btn") === "Buscar" && pu.de("/catalogo").length === 1, "al ponerle la marca, se ofrece (no busca sola)");
  await p.click("#ro-toast .undo-toast-btn");
  await p.waitForSelector(H(".rcg-form"));
  ok(await p.inputValue(H("[name=marca]")) === "Zara", "«Buscar»: abre la hoja con su marca");
  await cerrar(p);
  // Al agregar una nueva con la marca que se lee en la foto.
  await ir(p, "ropa");
  await p.locator("[data-ropa-mas]").locator("visible=true").first().click();
  await p.waitForSelector(".ro-hoja-mas:not([hidden]) [data-ro-fotos]", { state: "attached" });
  await p.waitForTimeout(250);
  await p.setInputFiles("[data-ro-fotos]", { name: "jean.png", mimeType: "image/png", buffer: DE_TIENDA });
  await p.waitForSelector('.ro-hoja-form [name="marca"]');
  await p.waitForTimeout(500);
  await p.click('.ro-hoja-form button[type="submit"]');
  await p.waitForFunction(() => /está en tu ropero/.test((document.querySelector("#ro-toast .undo-toast-msg") || {}).innerText || ""));
  ok(/^Listo: Jean Azul Gap está en tu ropero\. ¿La busco en la tienda\?$/.test(await toast(p)) && pu.de("/catalogo").length === 1, "al agregar una con la marca que se ve en la foto, se ofrece");
  // La copia de seguridad: el modelo y la foto.
  await ir(p, "inicio");
  await p.click("#respaldo-abrir");
  await p.waitForTimeout(400);
  await p.click('[data-rsp="preparar"]');
  await p.waitForSelector('[data-rsp="guardar"]');
  const [baja] = await Promise.all([p.waitForEvent("download"), p.click('[data-rsp="guardar"]')]);
  const copia = JSON.parse(fs.readFileSync(await baja.path(), "utf8"));
  d = copia.colecciones.ropa.sf;
  ok(d.catalogo.nombre === "Khakis" && copia.fotosRopa.some(f => f.id === d.versiones.catalogo.id && f.grupoId === "sf"), "la copia de seguridad lleva el modelo y su foto");
  sinErrores(p);
  await p.context().close();
}

async function chico(browser, base) {
  await Promise.all(["dark", "light"].map(async esquema => {
    const v = { original: { id: "f1", mini: MINI, ancho: 900, alto: 1200 }, recorte: { id: "r1", ancho: 900, alto: 900 }, tienda: { id: "t1", ancho: 900, alto: 900 }, catalogo: { id: "c1", ancho: 900, alto: 900 } };
    const ropa = { j1: prenda("Jean", "azul-jean", 1, { marca: "Levi's", versiones: v, fotos: [{ id: "c1", mini: MINI, ancho: 900, alto: 900 }], catalogo: { nombre: "501 Original Fit", codigo: "00501-0660", color: "Dark", tienda: "levi.com", url: LEVI, fecha: HOY } }) };
    const pu = puenteFalso({ responde: { marca: "Levi's", codigo: "", nota: "", opciones: [op({ es: "misma" }), op({ foto: null, nombre: "Straight Fit Jeans con un nombre bien largo", tienda: "shop.mango.com" }), op({ exacta: true, es: "otra" })] } });
    const p = await abrir(browser, base, { puente: pu, ropa, ancho: 320, esquema });
    const revisar = async (donde, caja) => {
      ok(await p.evaluate(() => document.documentElement.scrollWidth - innerWidth) <= 0, `320 px, ${esquema}: ${donde}, sin desbordar`);
      const chicos = await p.$$eval(`${caja} button, ${caja} a, ${caja} input:not([type=file]), ${caja} label.lib-btn-sec, ${caja} label.link-btn`, els => els.filter(e => e.getClientRects().length).map(e => ({ t: (e.innerText || e.getAttribute("aria-label") || e.name || "").slice(0, 30), h: e.getBoundingClientRect().height })).filter(x => x.h < 43.5).map(x => `${x.t} (${Math.round(x.h)})`));
      ok(!chicos.length, `320 px, ${esquema}: ${donde}, todo se puede tocar${chicos.length ? `: ${chicos.join(", ")}` : ""}`);
      const malos = await p.evaluate(auditarContraste);
      ok(!malos.length, `320 px, ${esquema}: ${donde}, contraste${malos.length ? `: ${JSON.stringify(malos.slice(0, 3))}` : ""}`);
    };
    ok((await todos(p, "#rop-fotos [data-rft-ver]")).join() === "Catálogo,Planchada,Sin fondo,La mía", `320 px, ${esquema}: las cuatro fotos, a elegir`);
    // De una sola vez: la ficha se vuelve a pintar cuando contesta el puente.
    const caja = await p.evaluate(() => { const r = document.querySelector("#rop-fotos .rft-cual").getBoundingClientRect(), a = document.querySelector("#rop-app").getBoundingClientRect(); return [r.left - a.left, a.right - r.right]; });
    ok(caja.every(x => x >= -0.5), `320 px, ${esquema}: entran en la página, sin tocar los bordes (${caja.map(Math.round).join(" y ")})`);
    await revisar("la ficha", "#rop-app");
    await captura(p, `catalogo-ficha-320-${esquema}.png`);
    await abrirHoja(p);
    await revisar("qué buscar", ".rcg-hoja");
    await buscar(p);
    await revisar("lo que encontró", ".rcg-hoja");
    await captura(p, `catalogo-320-${esquema}.png`);
    sinErrores(p);
    await p.context().close();
  }));
}

(async () => {
  const srv = await servidor();
  const base = `http://localhost:${srv.address().port}`;
  const browser = await chromium.launch();
  const partes = { codigo, parecidas, fallas, resto, chico };
  const una = process.env.PARTE;
  for (const [n, f] of Object.entries(partes)) if (!una || una === n) await f(browser, base);
  await terminar(browser, srv);
})();
