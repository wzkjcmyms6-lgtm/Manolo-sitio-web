// Pruebas de pantalla de "¿Qué llevo puesto?" (D-180; docs/ROPA.md), con un
// puente de mentira que contesta como la IA (sin gastar).
// (1) Del "+": la foto, la espera, lo que se le manda a la IA (tu ropero sin
// notas ni precios, las láminas numeradas), la lista para revisar, anotar, lo
// que queda en tus datos, las veces de cada una y tu foto en el calendario (y
// quitarla). (2) Revisar: es otra, quitar, la dudosa, la que falta. (3) Un día
// que ya tenías anotado, ayer, otro día; Deshacer lo deja como estaba. (4) Una
// sola prenda, sin guardar la foto (se recuerda), una que no está en tu
// ropero (agregarla y volver). (5) Cuando la IA no puede, cuando no ve ropa y
// cerrar a la mitad. (6) A 320 px, en oscuro y en claro.
// Uso: node scripts/e2e/ropa-puesto.js [carpeta-para-capturas]
const { png, chromium, servidor, abrir: abrirBase, ok, captura: capturar, terminar, auditarContraste } = require("./comun.js");

const CAPTURAS = process.argv[2] || null;
const captura = (p, n) => capturar(p, CAPTURAS, n);
const ZONA = "America/La_Paz", FECHA = "2026-12-22T09:00:00-04:00", HOY = "2026-12-22", AYER = "2026-12-21";
const PUENTE = "https://puente.prueba";
const txt = (p, sel) => p.$eval(sel, el => el.innerText.replace(/\s+/g, " ").trim()).catch(() => "");
const col = (p, c) => p.evaluate(x => Object.fromEntries(window.__fakeStore.colMap(`users/test/${x}`)), c);
const idb = p => p.evaluate(() => window.RopaDatos.Fotos.todas().then(rs => rs.map(r => ({ id: r.id, grupo: r.grupoId, clase: r.clase, ancho: r.ancho, alto: r.alto }))));
const visible = (p, sel) => p.evaluate(s => { const el = document.querySelector(s); return !!el && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== "hidden"; }, sel);   // de una vez: la pantalla se puede volver a pintar
const toast = p => txt(p, "#ro-toast .undo-toast-msg");
const sinErrores = p => ok(!p.errores.length, `sin errores de página${p.errores.length ? `: ${p.errores[0]}` : ""}`);
const H = s => `.rpu-hoja ${s}`;
const ir = async (p, h) => { await p.evaluate(x => { location.hash = x; }, h); await p.waitForTimeout(400); };

// ---------- Un ropero ----------
const COLOR = { negro: "#151515", blanco: "#f4f4f2", "azul-jean": "#4f6f9a", celeste: "#8fc3ea", rojo: "#c43a31" };
const mini = c => "data:image/svg+xml," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 90 90"><rect width="90" height="90" fill="#fff"/><rect x="25" y="12" width="40" height="66" fill="${COLOR[c]}"/></svg>`);
const prenda = (grupo, tipo, color, k, extra) => Object.assign({ v: 1, grupo, tipo, colores: [{ id: color }], estampado: "liso", tela: "Algodón", estilo: ["casual"], clima: ["templado"], formalidad: 2, marca: "", notas: "nota secreta", estado: "activa", creado: 1000 + k, fotos: [{ id: `f${k}`, mini: mini(color), ancho: 900, alto: 900 }] }, extra);
const ROPERO = {
  pol: prenda("arriba", "Polera", "negro", 1, { precio: 100 }), polb: prenda("arriba", "Polera", "blanco", 2), cam: prenda("arriba", "Camisa", "celeste", 3), jean: prenda("abajo", "Jean", "azul-jean", 4, { precio: 240 }),
  zap: prenda("zapatos", "Zapatillas", "blanco", 5), cha: prenda("abrigos", "Chamarra", "rojo", 6, { estado: "lavar" }), vieja: prenda("arriba", "Polera", "rojo", 7, { estado: "fuera" })
};
const USOS = { "2026-12-18": { prendas: ["jean"], actualizado: 1 }, "2026-12-20": { prendas: ["jean", "pol"], actualizado: 1 } };

// ---------- Un puente de mentira ----------
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "Authorization, Content-Type", "Access-Control-Allow-Methods": "GET, POST, OPTIONS" };
const vista = (id, grupo, tipo, colores, seguro, otras) => ({ grupo, tipo, colores, id, seguro: seguro || "alto", otras: otras || [] });
const TRES = { hayPersona: true, nota: "", prendas: [vista("pol", "arriba", "Polera", ["negro"]), vista("jean", "abajo", "Jean", ["azul-jean"], "medio"), vista("zap", "zapatos", "Zapatillas", ["blanco"])] };
function puenteFalso(o) {
  const est = Object.assign({ respuestas: [TRES], demora: 60, pedidos: [] }, o || {});
  est.rutas = async ctx => {
    await ctx.route(/open-meteo\.com/, r => r.abort());
    await ctx.route(`${PUENTE}/**`, async route => {
      const q = route.request();
      if (q.method() === "OPTIONS") return route.fulfill({ status: 204, headers: CORS });
      const u = new URL(q.url()), json = (status, c) => route.fulfill({ status, headers: CORS, contentType: "application/json", body: JSON.stringify(c) });
      if (u.pathname === "/quien") return json(200, { permitido: true, uid: "test", lista: true, version: 13, gasto: { mes: "2026-12", usd: 1, tope: 8, veces: 9 }, fotos: { mejores: 6, rapidas: 83, vuelve: "2026-12-23T00:00:00.000Z" } });
      if (u.pathname !== "/puesto") return json(404, { error: "ruta" });
      est.pedidos.push({ url: u.search, cuerpo: q.postDataJSON() });
      await new Promise(r => setTimeout(r, est.demora));
      const x = est.respuestas.length > 1 ? est.respuestas.shift() : est.respuestas[0];
      return x.status ? json(200, x) : json(200, Object.assign({ gasto: { mes: "2026-12", usd: 1.03, tope: 8, veces: 10 }, costo: 0.03 }, x));
    });
  };
  return est;
}
async function abrir(browser, base, est, o) {
  const x = o || {};
  const p = await abrirBase(browser, base, Object.assign({ __SEED__: Object.assign({ "users/test/ropa": ROPERO, "users/test/ropa_usos": USOS }, x.seed || {}), "manolo.puente": PUENTE }, x.estado || {}),
    Object.assign({ hash: "#ropa", zona: ZONA, fecha: FECHA, ancho: 390, rutas: est.rutas }, x.op || {}));
  await p.waitForFunction(() => window.RopaDatos && window.RopaDatos.cargada() && window.RopaIA.estado(), null, { timeout: 6000 });
  await p.waitForTimeout(250);
  return p;
}
// Una foto tuya de mentira (una persona hecha de rectángulos).
const YO = png(600, 900, (x, y) => (y > 140 && y < 420 && x > 200 && x < 400 ? [20, 20, 22, 255] : y >= 420 && y < 780 && x > 215 && x < 385 ? [79, 111, 154, 255] : y >= 780 && y < 830 && x > 200 && x < 400 ? [240, 240, 238, 255] : [200, 190, 175, 255]));
const foto = { name: "yo.png", mimeType: "image/png", buffer: YO };
async function abrirPuesto(p) {
  await p.locator("[data-ropa-mas]").locator("visible=true").first().click();
  await p.waitForSelector(".ro-hoja-mas [data-ro-puesto]", { timeout: 4000 });
  await p.waitForTimeout(200);
  await p.click(".ro-hoja-mas [data-ro-puesto]");
  await p.waitForSelector(H("[data-rpu-foto]"), { state: "attached", timeout: 4000 });
  await p.waitForTimeout(250);
}
async function sacarFoto(p) {
  await p.setInputFiles(H("[data-rpu-foto]"), foto);
  await p.waitForSelector(H('[data-rpu="listo"]'), { timeout: 8000 });
  await p.waitForTimeout(250);
}
const filas = p => p.$$eval(H(".rpu-fila"), xs => xs.map(x => x.innerText.replace(/\s+/g, " ").trim()));

// ---------- (1) De la foto al calendario ----------
async function completo(browser, base) {
  console.log("\nDe la foto a tus números y tu calendario (390 px)");
  const est = puenteFalso({ demora: 500 });
  const p = await abrir(browser, base, est);
  await p.locator("[data-ropa-mas]").locator("visible=true").first().click();
  await p.waitForSelector(".ro-hoja-mas [data-ro-puesto]", { timeout: 4000 });
  ok(/Lo que llevas hoy ¿Qué llevo puesto\? Sácate una foto y anoto tus prendas/.test(await txt(p, ".ro-hoja-mas")), "el + de Ropa: «¿Qué llevo puesto?»");
  await p.click(".ro-hoja-mas [data-ro-puesto]");
  await p.waitForSelector(H("[data-rpu-foto]"), { state: "attached", timeout: 4000 });
  await p.waitForTimeout(300);
  ok(/unos 4 centavos de dólar/.test(await txt(p, ".rpu-hoja")) && /Si no quieres que salga tu cara, no hace falta/.test(await txt(p, ".rpu-hoja")), "dice cuánto cuesta y que no hace falta que salga tu cara");
  await captura(p, "puesto-foto-390.png");
  await p.setInputFiles(H("[data-rpu-foto]"), foto);
  await p.waitForSelector(H(".rpu-espera img"), { timeout: 4000 });
  ok(/Mirando qué llevas/.test(await txt(p, ".rpu-hoja")) && await visible(p, H(".rpu-espera img")), "mientras la IA mira, tu foto y que tarda unos segundos");
  await p.waitForSelector(H('[data-rpu="listo"]'), { timeout: 8000 });
  await p.waitForTimeout(250);
  // Lo que se le mandó.
  const x = est.pedidos[0], c = x.cuerpo;
  ok(x.url === "?latidos=1" && c.tipo === "image/jpeg" && c.imagen.length > 2000 && Object.keys(c).sort().join() === "imagen,laminas,ropero,tipo", "a la IA: tu foto, tu ropero y las láminas (y con latidos)");
  ok(c.ropero.map(r => r.id).sort().join() === "cam,cha,jean,pol,polb,zap" && !/secreta|100|240/.test(JSON.stringify(c.ropero)), "tu ropero sin notas ni precios, y sin lo que ya no tienes (lo que está para lavar, sí)");
  ok(c.laminas.length === 1 && c.laminas[0].ids.length === 6 && c.laminas[0].tipo === "image/jpeg" && c.laminas[0].imagen.length > 2000, "una lámina con las 6, en orden");
  const lam = await p.evaluate(async b => { const img = await createImageBitmap(await (await fetch(`data:image/jpeg;base64,${b}`)).blob()); const k = document.createElement("canvas"); k.width = img.width; k.height = img.height; const g = k.getContext("2d"); g.drawImage(img, 0, 0); return { w: img.width, h: img.height, esq: [...g.getImageData(3, 3, 1, 1).data].slice(0, 3), num: [...g.getImageData(0, 0, 40, 40).data].filter((v, i) => i % 4 === 0 && v > 200).length }; }, c.laminas[0].imagen);
  ok(lam.w === 1080 && lam.h === 540 && lam.esq.every(v => v < 40) && lam.num > 20, `las fotos chiquitas, con su número (${lam.w} × ${lam.h})`);
  // La lista.
  const fs1 = await filas(p);
  ok(/Reconocí 3 prendas\. Revísalas\./.test(await txt(p, H(".rpu-frase"))) && fs1.length === 3 && /Polera Negra La reconocí Es otra/.test(fs1[0]) && /Jean Azul Creo que es esta/.test(fs1[1]), `la lista para revisar, con qué tan segura está (${fs1.join(" | ")})`);
  ok(await p.$eval(H('[name="rpu-dia"][value="hoy"]'), i => i.checked) && await p.$eval(H('[name="rpu-guardar"]'), i => i.checked) && /Anotar 3 prendas/.test(await txt(p, H('[data-rpu="listo"]'))), "hoy, y guardar la foto en tu calendario");
  await captura(p, "puesto-revisar-390.png");
  await p.click(H('[data-rpu="listo"]'));
  await p.waitForSelector(H('[data-rpu="cerrar"]'), { timeout: 5000 });
  await p.waitForTimeout(400);
  const fin = await filas(p);
  ok(/Anotado\. Hoy te pusiste:/.test(await txt(p, H(".rpu-ok"))) && /Polera Negra Ya van 2 veces · te sale a Bs 50 cada vez/.test(fin[0]) && /Jean Azul Ya van 3 veces · te sale a Bs 80 cada vez/.test(fin[1]) && /Zapatillas Blancas Es la primera vez que la anotas/.test(fin[2]), `anotado, con las veces y lo que te sale cada una (${fin.join(" | ")})`);
  await captura(p, "puesto-listo-390.png");
  const u = (await col(p, "ropa_usos"))[HOY], outs = Object.entries(await col(p, "ropa_outfits"));
  ok(u && u.prendas.join() === "pol,jean,zap" && u.foto && u.foto.id && Object.keys(u.foto).join() === "id" && u.outfitId === outs[0][0], "en tus datos: las tres prendas de hoy y tu foto (solo su nombre: la foto no sale del teléfono)");
  ok(outs.length === 1 && outs[0][1].origen === "foto" && outs[0][1].puesto.join() === HOY && outs[0][1].gusto === "si", "y el outfit, para tu estilista");
  const f = (await idb(p)).filter(r => r.clase === "puesto");
  ok(f.length === 1 && f[0].grupo === HOY && f[0].id === u.foto.id && Math.max(f[0].ancho, f[0].alto) === 800, "la foto, en el teléfono y más liviana (800 px)");
  await p.click(H('[data-rpu="cerrar"]'));
  await p.waitForTimeout(400);
  await ir(p, "ropa-prenda/pol");
  ok(/Te la pusiste 2 veces/.test(await txt(p, ".ro-uso")) && /Te la pusiste hoy/.test(await txt(p, "#rop-app .ro-puse")), "en la ficha: 2 veces, y «Te la pusiste hoy»");
  // El calendario.
  await ir(p, "ropa-outfits");
  await p.$eval(".rof-cal", el => el.scrollIntoView());   // la foto se carga recién cuando se ve
  await p.waitForFunction(() => { const i = document.querySelector(".rof-cal-d.es-hoy img"); return i && /^blob:/.test(i.src); }, null, { timeout: 4000 }).catch(() => {});
  ok(await p.$eval(".rof-cal-d.es-hoy img", i => i.classList.contains("rof-cal-mia") && /^blob:/.test(i.src)).catch(() => false), "en el calendario, tu foto de hoy");
  await p.click(".rof-cal-d.es-hoy");
  await p.waitForSelector(".rof-mifoto img", { timeout: 4000 });
  await p.waitForTimeout(300);
  ok((await p.$$(".rof-hoja-dia .rof-tab")).length === 3, "al tocar el día: tu foto en grande y las tres prendas");
  await captura(p, "puesto-dia-390.png");
  await p.click('[data-rof-d="sin-foto"]');
  await p.waitForTimeout(400);
  ok(!(await col(p, "ropa_usos"))[HOY].foto && /quité tu foto/.test(await toast(p)) && (await idb(p)).some(r => r.clase === "puesto"), "«Quitar mi foto» (lo anotado queda)");
  await p.click("#ro-toast .undo-toast-btn");
  await p.waitForTimeout(400);
  ok((await col(p, "ropa_usos"))[HOY].foto.id === u.foto.id, "Deshacer: vuelve");
  await p.click(".rof-cal-d.es-hoy");
  await p.waitForSelector('[data-rof-d="sin-foto"]', { timeout: 4000 });
  await p.waitForTimeout(300);
  await p.click('[data-rof-d="sin-foto"]');
  await p.waitForTimeout(5600);
  ok(!(await idb(p)).some(r => r.clase === "puesto") && (await col(p, "ropa_usos"))[HOY].prendas.length === 3, "sin deshacer, la foto se borra del teléfono");
  sinErrores(p);
  await p.context().close();
}

// ---------- (2) Revisar ----------
async function revisar(browser, base) {
  console.log("\nRevisar: es otra, quitar, la dudosa y la que falta");
  const est = puenteFalso({ respuestas: [{ hayPersona: true, nota: "No se ven los zapatos", prendas: [vista("pol", "arriba", "Polera", ["negro"], "alto", ["cam"]), vista("jean", "abajo", "Jean", ["azul-jean"]), vista("zap", "zapatos", "Zapatillas", ["blanco"], "bajo")] }] });
  const p = await abrir(browser, base, est, { op: { hash: "#ropa-outfits" } });
  await p.waitForSelector('[data-rof="puesto"]').catch(() => {});
  ok(await visible(p, '[data-rof="puesto"]'), "en Outfits: «¿Qué llevo puesto? Con una foto»");
  await p.click('[data-rof="puesto"]');
  await p.waitForSelector(H("[data-rpu-foto]"), { state: "attached", timeout: 4000 });
  await sacarFoto(p);
  let xs = await filas(p);
  ok(/Reconocí 2 prendas; de una no estoy seguro\./.test(await txt(p, H(".rpu-cab"))) && /No se ven los zapatos/.test(await txt(p, H(".rpu-cab"))), "dice de cuál no está segura y qué no se ve");
  ok(/Zapatillas Blancas ¿Cuál de estas es\? Elegir cuál es Agregarla/.test(xs[2]) && /Anotar 2 prendas/.test(await txt(p, H('[data-rpu="listo"]'))), "la dudosa no se anota sola: pregunta");
  // Elegir la dudosa: la primera opción es la que dijo la IA.
  await p.click(H('[data-rpu="cambiar"][data-i="2"]'));
  await p.waitForTimeout(250);
  ok((await p.$$eval(H("[data-rpu-p]"), bs => bs.map(b => b.dataset.rpuP))).join() === "zap" && await p.$eval(H('[data-rpu-grupo="zapatos"]'), b => b.getAttribute("aria-pressed") === "true"), "«Elegir cuál es»: las tuyas de ese grupo");
  await p.click(H('[data-rpu-p="zap"]'));
  await p.waitForTimeout(250);
  // Es otra: no era la negra sino la blanca.
  await p.click(H('[data-rpu="cambiar"][data-i="0"]'));
  await p.waitForTimeout(250);
  ok((await p.$$eval(H("[data-rpu-p]"), bs => bs.map(b => b.dataset.rpuP))).join() === "cam,polb", "«Es otra»: primero la que también podía ser, después las parecidas (sin las que ya van)");
  await captura(p, "puesto-elegir-390.png");
  await p.click(H('[data-rpu-p="polb"]'));
  await p.waitForTimeout(250);
  xs = await filas(p);
  ok(/Polera Blanca La elegiste tú/.test(xs[0]) && /Zapatillas Blancas La elegiste tú/.test(xs[2]), "quedan las que elegiste");
  // La que falta (de cualquier grupo) y quitar una.
  await p.click(H('[data-rpu="mas"]'));
  await p.waitForTimeout(250);
  ok((await p.$$eval(H("[data-rpu-p]"), bs => bs.map(b => b.dataset.rpuP).sort())).join() === "cam,cha,pol", "«Falta una prenda»: todas las que no van");
  await p.click(H('[data-rpu-grupo="abrigos"]'));
  await p.waitForTimeout(200);
  await p.click(H('[data-rpu-p="cha"]'));
  await p.waitForTimeout(250);
  await p.click(H('[data-rpu="quitar"][data-i="1"]'));
  await p.waitForTimeout(250);
  ok(/Anotar 3 prendas/.test(await txt(p, H('[data-rpu="listo"]'))) && (await filas(p)).length === 3, "sumaste la chamarra y quitaste el jean");
  // "Falta una" y arrepentirse.
  await p.click(H('[data-rpu="mas"]'));
  await p.waitForTimeout(200);
  await p.click(H('[data-rpu="volver"]'));
  await p.waitForTimeout(200);
  ok((await filas(p)).length === 3 && await p.evaluate(() => document.activeElement && document.activeElement.dataset.rpu === "mas"), "«Volver» no cambia nada (y el foco vuelve)");
  await p.click(H('[data-rpu="listo"]'));
  await p.waitForSelector(H('[data-rpu="cerrar"]'), { timeout: 5000 });
  ok((await col(p, "ropa_usos"))[HOY].prendas.join() === "polb,zap,cha", "se anota lo que revisaste, no lo que dijo la IA");
  await p.click(H('[data-rpu="ir"]'));
  await p.waitForTimeout(500);
  ok(await p.evaluate(() => location.hash) === "#ropa-numeros" && !(await visible(p, H(".rpu-ok"))), "«Tus números» lleva ahí");
  sinErrores(p);
  await p.context().close();
}

// ---------- (3) Días ya anotados y Deshacer ----------
async function dias(browser, base) {
  console.log("\nUn día que ya tenías anotado, ayer, otro día y Deshacer");
  const antesHoy = { prendas: ["cam", "jean"], outfitId: "o1", actualizado: 5 }, o1 = { v: 1, prendas: ["cam", "jean"], nombre: "Oficina", ocasion: "trabajo", origen: "reglas", guardado: true, gusto: "si", puesto: ["2026-12-01", HOY], creado: 5 };
  const est = puenteFalso();
  const p = await abrir(browser, base, est, { seed: { "users/test/ropa_usos": Object.assign({}, USOS, { [HOY]: antesHoy, [AYER]: { prendas: ["polb"], actualizado: 5 } }), "users/test/ropa_outfits": { o1 } } });
  await abrirPuesto(p);
  await sacarFoto(p);
  let xs = await filas(p);
  ok(xs.length === 4 && /Jean Azul Ya la tenías anotada/.test(xs[1]) && /Camisa Celeste Ya la tenías anotada/.test(xs[3]), `lo que ya tenías anotado hoy también está (${xs.join(" | ")})`);
  await p.click(H('[data-rpu="quitar"][data-i="3"]'));
  await p.waitForTimeout(200);
  await p.click(H('[data-rpu="listo"]'));
  await p.waitForSelector(H('[data-rpu="deshacer"]'), { timeout: 5000 });
  await p.waitForTimeout(300);
  let u = (await col(p, "ropa_usos"))[HOY], outs = await col(p, "ropa_outfits");
  ok(u.prendas.slice().sort().join() === "jean,pol,zap" && outs.o1.puesto.join() === "2026-12-01" && Object.keys(outs).length === 2, "el día queda con lo que llevas de verdad (la camisa que quitaste ya no, ni ese outfit)");
  ok(/Jean Azul Ya van 3 veces/.test((await filas(p)).join(" | ")), "lo que ya estaba anotado hoy no se cuenta dos veces");
  await p.click(H('[data-rpu="deshacer"]'));
  await p.waitForTimeout(500);
  u = (await col(p, "ropa_usos"))[HOY]; outs = await col(p, "ropa_outfits");
  ok(JSON.stringify(u) === JSON.stringify(antesHoy) && JSON.stringify(outs) === JSON.stringify({ o1 }) && !(await idb(p)).some(r => r.clase === "puesto") && /no quedó anotado/.test(await toast(p)), "Deshacer: todo exactamente como estaba, y sin la foto");
  // Ayer.
  await abrirPuesto(p);
  await sacarFoto(p);
  await p.click(H('[name="rpu-dia"][value="ayer"]'), { force: true });
  await p.waitForTimeout(250);
  xs = await filas(p);
  ok(xs.length === 4 && /Polera Blanca Ya la tenías anotada/.test(xs[3]) && !xs.some(x => /Camisa/.test(x)) && /Jean Azul Creo que es esta/.test(xs[1]), `«Ayer»: con lo que tenías anotado ayer (${xs.join(" | ")})`);
  // Otro día.
  await p.click(H('[name="rpu-dia"][value="otro"]'), { force: true });
  await p.waitForTimeout(150);
  ok(await visible(p, H('[name="rpu-fecha"]')) && await p.$eval(H('[name="rpu-fecha"]'), i => i.max) === HOY, "«Otro día»: eliges la fecha (hasta hoy)");
  await p.$eval(H('[name="rpu-fecha"]'), i => { i.value = "2026-12-20"; i.dispatchEvent(new Event("change", { bubbles: true })); });
  await p.waitForTimeout(300);
  await p.click(H('[data-rpu="listo"]'));
  await p.waitForSelector(H('[data-rpu="cerrar"]'), { timeout: 5000 });
  ok((await col(p, "ropa_usos"))["2026-12-20"].prendas.slice().sort().join() === "jean,pol,zap" && /El domingo 20 de diciembre te pusiste/.test(await txt(p, H(".rpu-ok"))) && JSON.stringify((await col(p, "ropa_usos"))[AYER].prendas) === '["polb"]', "se anota en ese día (ayer y hoy, sin cambios)");
  // Otra foto el mismo día: reemplaza a la anterior.
  await p.click(H('[data-rpu="cerrar"]'));
  await p.waitForTimeout(400);
  await p.evaluate(() => window.RopaPuesto.abrir(null, "2026-12-20"));
  await p.waitForSelector(H("[data-rpu-foto]"), { state: "attached", timeout: 4000 });
  await sacarFoto(p);
  await p.click(H('[data-rpu="listo"]'));
  await p.waitForSelector(H('[data-rpu="cerrar"]'), { timeout: 5000 });
  await p.click(H('[data-rpu="cerrar"]'));
  await p.waitForTimeout(500);
  const fs2 = (await idb(p)).filter(r => r.clase === "puesto");
  ok(fs2.length === 1 && fs2[0].id === (await col(p, "ropa_usos"))["2026-12-20"].foto.id, "otra foto del mismo día reemplaza a la anterior");
  sinErrores(p);
  await p.context().close();
}

// ---------- (4) Una sola, sin guardar la foto y una que no tienes ----------
async function sueltas(browser, base) {
  console.log("\nUna sola prenda, sin guardar la foto y una que no está en tu ropero");
  const est = puenteFalso({ respuestas: [{ hayPersona: true, nota: "", prendas: [vista("jean", "abajo", "Jean", ["azul-jean"]), vista(null, "accesorios", "Gorra", ["rojo"], "bajo")] }] });
  const p = await abrir(browser, base, est);
  await abrirPuesto(p);
  await sacarFoto(p);
  ok(/Gorra Roja No la encontré en tu ropero Elegir cuál es Agregarla/.test((await filas(p))[1]), "la gorra no está en tu ropero: lo dice");
  await p.click(H('[name="rpu-guardar"]'));
  await p.click(H('[data-rpu="listo"]'));
  await p.waitForSelector(H('[data-rpu="cerrar"]'), { timeout: 5000 });
  await p.waitForTimeout(200);
  const u = (await col(p, "ropa_usos"))[HOY];
  ok(u.prendas.join() === "jean" && !u.foto && !u.outfitId && !Object.keys(await col(p, "ropa_outfits")).length && !(await idb(p)).some(r => r.clase === "puesto"), "una sola: se anota la prenda, sin outfit; y sin la foto, no queda en ningún lado");
  await p.click(H('[data-rpu="cerrar"]'));
  await p.waitForTimeout(400);
  // Agregarla: el formulario con lo que se vio, y vuelve ya elegida.
  await abrirPuesto(p);
  await sacarFoto(p);
  ok(!(await p.$eval(H('[name="rpu-guardar"]'), i => i.checked)), "se acuerda de que no quieres guardar la foto");
  await p.click(H('[data-rpu="nueva"]'));
  await p.waitForSelector(".ro-hoja-mas [data-ro-sinfoto]", { timeout: 4000 });
  await p.waitForTimeout(300);
  ok(/Agregarla a tu ropero/.test(await txt(p, ".ro-hoja-mas h3")), "«Agregarla»: con foto o sin foto");
  await p.keyboard.press("Escape");
  await p.waitForSelector(H(".rpu-lista"), { timeout: 4000 });
  await p.waitForTimeout(500);
  ok(await visible(p, H(".rpu-lista")) && (await filas(p)).length === 2, "si te arrepientes, vuelves a la lista");
  await p.click(H('[data-rpu="nueva"]'));
  await p.waitForSelector(".ro-hoja-mas [data-ro-sinfoto]", { timeout: 4000 });
  await p.waitForTimeout(300);
  await p.click(".ro-hoja-mas [data-ro-sinfoto]");
  await p.waitForSelector(".ro-hoja-form .ro-form", { timeout: 4000 });
  await p.waitForTimeout(250);
  ok(await p.$eval('.ro-hoja-form input[name="tipo"]:checked', i => i.value) === "Gorra" && /Rojo/.test(await txt(p, ".ro-hoja-form [data-ro-colores]")), "el formulario ya viene con lo que se vio (gorra, rojo)");
  await p.click('.ro-hoja-form button[type="submit"]');
  await p.waitForFunction(() => { const x = document.querySelectorAll(".rpu-hoja .rpu-fila"); return x.length === 2 && /La elegiste tú/.test(x[1].innerText); }, null, { timeout: 6000 }).catch(() => {});
  await p.waitForTimeout(300);
  const gorra = Object.entries(await col(p, "ropa")).find(([, d]) => d.tipo === "Gorra");
  ok(gorra && /Gorra Roja La elegiste tú/.test((await filas(p))[1]) && await visible(p, H(".rpu-lista")), "guardada en tu ropero, y de vuelta en la lista ya elegida");
  await p.click(H('[data-rpu="listo"]'));
  await p.waitForSelector(H('[data-rpu="cerrar"]'), { timeout: 5000 });
  ok((await col(p, "ropa_usos"))[HOY].prendas.slice().sort().join() === [gorra[0], "jean"].sort().join(), "y se anota con las demás");
  sinErrores(p);
  await p.context().close();
}

// ---------- (5) Cuando no se puede ----------
async function fallas(browser, base) {
  console.log("\nCuando la IA no puede, no ve ropa o cierras a la mitad");
  const est = puenteFalso({ respuestas: [{ status: 402, error: "tope", mensaje: "Llegaste al tope del mes (US$ 8)." }, { hayPersona: false, nota: "", prendas: [] }, TRES], demora: 60 });
  const p = await abrir(browser, base, est);
  await abrirPuesto(p);
  await p.setInputFiles(H("[data-rpu-foto]"), foto);
  await p.waitForSelector(H(".ro-ia-ojo"), { timeout: 6000 });
  ok(/Llegaste al tope del mes/.test(await txt(p, H(".ro-ia-ojo"))) && !!(await p.$(H("[data-rpu-foto]"))), "si no se puede, dice por qué y deja probar de nuevo");
  await p.setInputFiles(H("[data-rpu-foto]"), foto);
  await p.waitForFunction(() => /No veo ropa puesta/.test((document.querySelector(".rpu-hoja .ro-ia-ojo") || {}).innerText || ""), null, { timeout: 6000 }).catch(() => {});
  ok(/No veo ropa puesta en esa foto/.test(await txt(p, H(".ro-ia-ojo"))), "si no hay ropa puesta, lo dice");
  est.demora = 900;
  await p.setInputFiles(H("[data-rpu-foto]"), foto);
  await p.waitForSelector(H(".rpu-espera"), { timeout: 4000 });
  await p.waitForTimeout(300);
  await p.keyboard.press("Escape");
  await p.waitForTimeout(1300);
  ok(!(await visible(p, H(".rpu-lista"))) && !(await col(p, "ropa_usos"))[HOY] && !(await idb(p)).length, "cerrar a la mitad: no se anota nada ni queda la foto, y no vuelve a abrirse sola");
  // Sin prendas en el ropero: no aparece.
  sinErrores(p);
  await p.context().close();
  const q = await abrirBase(browser, base, { __SEED__: {}, "manolo.puente": PUENTE }, { hash: "#ropa", zona: ZONA, fecha: FECHA, ancho: 390, rutas: puenteFalso().rutas });
  await q.waitForFunction(() => window.RopaDatos.cargada() && window.RopaIA.estado(), null, { timeout: 6000 });
  await q.locator("[data-ropa-mas]").locator("visible=true").first().click();
  await q.waitForTimeout(500);
  ok(!(await q.$(".ro-hoja-mas [data-ro-puesto]")) && !!(await q.$(".ro-hoja-mas [data-ro-fotos]")), "con el ropero vacío, el + no lo ofrece");
  sinErrores(q);
  await q.context().close();
}

// ---------- (6) 320 px, en oscuro y en claro ----------
async function chico(browser, base) {
  console.log("\nA 320 px, en oscuro y en claro");
  await Promise.all(["dark", "light"].map(async esquema => {
    const est = puenteFalso({ respuestas: [{ hayPersona: true, nota: "No se ven los zapatos", prendas: [vista("pol", "arriba", "Polera", ["negro"]), vista("jean", "abajo", "Jean", ["azul-jean"], "medio"), vista(null, "accesorios", "Gorra", ["rojo"], "bajo")] }] });
    const p = await abrir(browser, base, est, { op: { ancho: 320, alto: 640, esquema } });
    const n = esquema === "dark" ? "oscuro" : "claro";
    const revisarPaso = async paso => {
      const s = await p.evaluate(() => { const h = document.querySelector(".rpu-hoja .budget-sheet-panel"); return { sobra: document.documentElement.scrollWidth - innerWidth, hoja: h.scrollWidth - h.clientWidth, chico: Math.min(...[...h.querySelectorAll("button, a, .ro-op-chip, .rpu-guardar")].filter(b => b.getClientRects().length).map(b => b.getBoundingClientRect().height)) }; });
      ok(s.sobra <= 0 && s.hoja <= 0 && s.chico >= 43.5, `${paso} (${n}): nada se sale y todo se toca con el dedo (${Math.round(s.chico)} px)`);
      const malos = (await p.evaluate(auditarContraste)).filter(m => !/ro-cat/.test(JSON.stringify(m)));
      ok(!malos.length, `${paso} (${n}): se lee bien${malos.length ? `: ${JSON.stringify(malos[0])}` : ""}`);
    };
    await abrirPuesto(p);
    await revisarPaso("la foto");
    await sacarFoto(p);
    await revisarPaso("revisar");
    await captura(p, `puesto-revisar-320-${esquema}.png`);
    await p.click(H('[data-rpu="mas"]'));
    await p.waitForTimeout(250);
    await revisarPaso("elegir");
    await p.click(H('[data-rpu="volver"]'));
    await p.waitForTimeout(200);
    await p.click(H('[data-rpu="listo"]'));
    await p.waitForSelector(H('[data-rpu="cerrar"]'), { timeout: 5000 });
    await p.waitForTimeout(250);
    await revisarPaso("anotado");
    sinErrores(p);
    await p.context().close();
  }));
}

(async () => {
  const srv = await servidor();
  const base = `http://localhost:${srv.address().port}`;
  const browser = await chromium.launch();
  const partes = { completo, revisar, dias, sueltas, fallas, chico };
  const una = process.env.PARTE;
  for (const [n, f] of Object.entries(partes)) if (!una || una === n) await f(browser, base);
  await terminar(browser, srv);
})();
