// Pruebas de pantalla de las fotos de la ropa sin fondo y como de tienda, y del
// catálogo (D-179; docs/ROPA.md), con un puente de mentira que devuelve prendas
// recortadas (sin gastar el cupo).
// (1) Una prenda nueva: mientras la revisas se le quita el fondo y se plancha;
// lo que se le manda al puente; elegir cuál queda; el color corregido; lo que
// se guarda. (2) Guardar antes de que termine, cerrar sin guardar y cuando la
// IA no describe. (3) La ficha: cambiar cuál se ve, hacerla de nuevo, que el
// filtro no quiera, borrar con Deshacer. (4) Todas las que ya tenías: avance,
// parar, sin cupo, la que no tiene la foto en este teléfono, revisarlas. (5)
// Ajustes: solo sin fondo, como la saqué. (6) El catálogo: por tipo y color,
// tarjetas (se recuerda), para lavar, sin foto, 320 px y la compu, en oscuro y
// en claro. La etiqueta de la marca, tapada, y las que habían quedado sin
// planchar (D-183). (7) La copia de seguridad lleva las tres fotos. (8) Con el puente
// de antes, todo como antes.
// Uso: node scripts/e2e/ropa-foto.js [carpeta-para-capturas]
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { png, chromium, servidor, abrir: abrirBase, ok, captura: capturar, terminar, auditarContraste } = require("./comun.js");

const CAPTURAS = process.argv[2] || null;
const captura = (p, n) => capturar(p, CAPTURAS, n);
const ZONA = "America/La_Paz", FECHA = "2026-12-22T09:00:00-04:00", HOY = "2026-12-22";
const PUENTE = "https://puente.prueba", COL = "users/test/ropa";
const txt = (p, sel) => p.$eval(sel, el => el.innerText.replace(/\s+/g, " ").trim()).catch(() => "");
const sobra = p => p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
const docs = p => p.evaluate(c => Object.fromEntries(window.__fakeStore.colMap(c)), COL);
const idb = p => p.evaluate(() => window.RopaDatos.Fotos.todas().then(rs => rs.map(r => ({ id: r.id, grupo: r.grupoId, version: r.version || "", ancho: r.ancho }))));
const visible = (p, sel) => p.evaluate(s => { const el = document.querySelector(s); return !!el && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== "hidden"; }, sel);   // de una vez: la pantalla se puede volver a pintar
const toast = p => txt(p, "#ro-toast .undo-toast-msg");
const sinErrores = p => ok(!p.errores.length, `sin errores de página${p.errores.length ? `: ${p.errores[0]}` : ""}`);
const enHoja = s => `.ro-hoja-form ${s}`;
const ir = async (p, h) => { await p.evaluate(x => { location.hash = x; }, h); await p.waitForTimeout(400); };

// ---------- Un puente de mentira ----------
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "Authorization, Content-Type", "Access-Control-Allow-Methods": "GET, POST, OPTIONS", "Access-Control-Expose-Headers": "X-Calidad, X-Quedan" };
const POLERA = { esPrenda: true, varias: false, grupo: "arriba", tipo: "Polera", colores: ["azul-marino"], estampado: "liso", tela: "Algodón", corte: "regular", manga: "corta", estilo: ["casual"], clima: ["templado"], formalidad: 2, marca: "Tal" };
const REAL = [49, 60, 77], FUERTE = [40, 72, 125];   // tu azul marino gastado y el que inventa el modelo
// Una polera recortada (con mangas) de un color; dos: dos pedazos separados.
const forma = (x, y, W) => { const u = x / W, v = y / W; return (u > 0.3 && u < 0.7 && v > 0.15 && v < 0.88) || (u > 0.14 && u < 0.86 && v > 0.15 && v < 0.38); };
const recorte = c => png(240, 240, (x, y) => (forma(x, y, 240) ? [...c, 255] : [200, 30, 40, 0]));
const doble = c => png(240, 240, (x, y) => ((x > 20 && x < 105 && y > 30 && y < 210) || (x > 135 && x < 220 && y > 30 && y < 210) ? [...c, 255] : [0, 0, 0, 0]));
// La misma, con la etiqueta de la marca en el cuello (rayitas claras de 2 puntos); y una negra a la luz de un foco (sale café).
const LETRA = [235, 235, 230], esLetra = (x, y) => x >= 106 && x < 136 && y >= 41 && y < 50 && (x - 106) % 6 < 2;
const etiqueta = c => png(240, 240, (x, y) => (forma(x, y, 240) ? [...(esLetra(x, y) ? LETRA : c), 255] : [200, 30, 40, 0]));
const VACIA = png(120, 120, () => [0, 0, 0, 0]);
const IMG = { real: recorte(REAL), fuerte: recorte(FUERTE), blanca: recorte([246, 246, 244]), dos: doble(FUERTE), vacia: VACIA, etiqueta: etiqueta(REAL), cafe: recorte([44, 36, 28]) };
const ERR = {
  filtro: [422, { error: "filtro", mensaje: "El modelo de imágenes no quiso hacer esta prenda (a veces se confunde con marcas y logos)." }],
  cupo: [429, { error: "cupo", mensaje: "Se acabó el cupo gratis de hoy para las fotos de tienda. Vuelve a las 20:00.", vuelve: "2026-12-23T00:00:00.000Z" }],
  ocupada: [503, { error: "ocupada", mensaje: "El modelo de imágenes está ocupado. Intenta de nuevo en un rato." }]
};
// recortes / tiendas: qué contesta cada vez (en orden; el último se repite).
function puenteFalso(o) {
  const est = Object.assign({ version: 13, fotos: { mejores: 6, rapidas: 83, vuelve: "2026-12-23T00:00:00.000Z" }, prenda: POLERA, demora: 60, demoraTienda: 60, recortes: ["real"], tiendas: ["fuerte"], describe: true, pedidos: [] }, o || {});
  est.de = ruta => est.pedidos.filter(x => x.ruta === ruta);
  const siguiente = lista => (lista.length > 1 ? lista.shift() : lista[0]);
  est.rutas = async ctx => {
    await ctx.route(/open-meteo\.com/, r => r.abort());
    await ctx.route(`${PUENTE}/**`, async route => {
      const q = route.request();
      if (q.method() === "OPTIONS") return route.fulfill({ status: 204, headers: CORS });
      const ruta = new URL(q.url()).pathname, tipo = q.headers()["content-type"] || "", x = { ruta, tipo, auth: q.headers().authorization, bytes: (q.postDataBuffer() || Buffer.alloc(0)).length };
      est.pedidos.push(x);
      const json = (status, c) => route.fulfill({ status, headers: CORS, contentType: "application/json", body: JSON.stringify(c) });
      const imagen = (k, h) => (ERR[k] ? json(...ERR[k]) : route.fulfill({ status: 200, headers: Object.assign({}, CORS, h), contentType: "image/png", body: IMG[k] }));
      if (ruta === "/quien") return json(200, { permitido: true, uid: "test", lista: true, version: est.version, gasto: { mes: "2026-12", usd: 1, tope: 8, veces: 9 }, fotos: est.fotos });
      await new Promise(r => setTimeout(r, ruta === "/tienda" ? est.demoraTienda : est.demora));
      if (ruta === "/describir") return est.describe ? json(200, { prenda: est.prenda }) : json(500, { error: "ia", mensaje: "La IA no pudo describir esta foto." });
      if (ruta === "/recortar") return imagen(siguiente(est.recortes));
      if (ruta === "/tienda") {
        const crudo = q.postDataBuffer().toString("latin1");
        x.fotos = (crudo.match(/name="foto"/g) || []).length;
        x.prenda = JSON.parse(Buffer.from(/name="prenda"\r\n\r\n([\s\S]*?)\r\n--/.exec(crudo)[1], "latin1").toString("utf8"));
        return imagen(siguiente(est.tiendas), { "X-Calidad": x.prenda.calidad, "X-Quedan": JSON.stringify({ mejores: 6, rapidas: 80 }) });
      }
      return json(404, { error: "ruta" });
    });
  };
  return est;
}
async function abrir(browser, base, o) {
  const p = await abrirBase(browser, base, Object.assign({ __SEED__: o.seed || {} }, o.est ? { "manolo.puente": PUENTE } : {}, o.estado || {}),
    Object.assign({ hash: "#ropa", zona: ZONA, fecha: FECHA, ancho: 390 }, o.est ? { rutas: o.est.rutas } : {}, o.op || {}));
  await p.waitForFunction(() => window.RopaDatos && window.RopaDatos.cargada(), null, { timeout: 6000 });
  if (o.est) await p.waitForFunction(() => window.RopaIA.estado(), null, { timeout: 6000 });
  await p.waitForTimeout(250);
  return p;
}
// Fotos de una prenda sobre la cama, hechas en la página.
function elegirFotos(p, n, sel) {
  return p.evaluate(([cuantas, donde]) => new Promise(res => {
    const hacer = () => new Promise(r => {
      const c = document.createElement("canvas"); c.width = 900; c.height = 1200;
      const g = c.getContext("2d");
      g.fillStyle = "#c81e28"; g.fillRect(0, 0, 900, 1200);
      g.fillStyle = "rgb(49, 60, 77)"; g.fillRect(270, 180, 360, 860); g.fillRect(130, 180, 640, 260);
      c.toBlob(b => r(new File([b], "prenda.jpg", { type: "image/jpeg" })), "image/jpeg", 0.9);
    });
    Promise.all(Array.from({ length: cuantas }, hacer)).then(fs2 => {
      const dt = new DataTransfer();
      fs2.forEach(f => dt.items.add(f));
      const inp = document.querySelector(donde);
      inp.files = dt.files;
      inp.dispatchEvent(new Event("change", { bubbles: true }));
      res();
    });
  }), [n, sel || "[data-ro-fotos]"]);
}
async function abrirMas(p) {
  await p.locator("[data-ropa-mas]").locator("visible=true").first().click();
  await p.waitForSelector(".ro-hoja-mas:not([hidden]) [data-ro-fotos]", { state: "attached", timeout: 4000 });
  await p.waitForTimeout(250);
}
const formulario = p => p.waitForSelector(enHoja(".ro-form"), { timeout: 8000 });
const guardarForm = async p => { await p.click(enHoja('button[type="submit"]')); await p.waitForTimeout(500); };
// El color de un punto de la foto guardada (0 a 1, en el teléfono).
const punto = (p, id, u, v) => p.evaluate(async ([fid, a, b]) => {
  const r = await window.RopaDatos.Fotos.leer(fid), img = await createImageBitmap(r.blob), c = document.createElement("canvas");
  c.width = img.width; c.height = img.height;
  const g = c.getContext("2d");
  g.drawImage(img, 0, 0);
  return [...g.getImageData(Math.round(img.width * a), Math.round(img.height * b), 1, 1).data].slice(0, 3);
}, [id, u, v]);
const lejos = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

// ---------- (1) Una prenda nueva ----------
async function nueva(browser, base) {
  console.log("\nUna prenda nueva: sin fondo y como de tienda (390 px)");
  const est = puenteFalso({ demoraTienda: 900 });
  const p = await abrir(browser, base, { est });
  await abrirMas(p);
  await elegirFotos(p, 1);
  await formulario(p);
  ok(/Planchándola|Quitando el fondo/.test(await txt(p, enHoja("[data-ro-foto-estado]"))) && /Puedes guardar ya/.test(await txt(p, enHoja("[data-ro-foto-estado]"))), "mientras revisas los datos, dice cómo va la foto (y que puedes guardar ya)");
  await captura(p, "foto-form-haciendo-390.png");
  await p.waitForSelector(enHoja("[data-rft-queda]"), { timeout: 6000 });
  ok((await p.$$eval(enHoja("[data-rft-queda]"), bs => bs.map(b => `${b.innerText.trim()}${b.getAttribute("aria-checked") === "true" ? "*" : ""}`))).join() === "Planchada*,Sin fondo,La mía", "al terminar: «Planchada» elegida, «Sin fondo» y «La mía»");
  ok(await p.$eval(enHoja(".ro-form-foto"), el => el.classList.contains("is-limpia") && !el.classList.contains("is-clara")), "se ve sobre blanco (azul marino)");
  await captura(p, "foto-form-lista-390.png");
  // Lo que se le mandó al puente.
  const [r] = est.de("/recortar"), [t] = est.de("/tienda");
  ok(r && r.tipo === "image/jpeg" && r.bytes > 3000 && r.auth === "Bearer token-de-prueba-test", "/recortar: tu foto tal cual, con el token de tu sesión");
  ok(t && /^multipart\/form-data/.test(t.tipo) && t.fotos === 3, "/tienda: tres fotos (entera y dos de cerca)");
  ok(t && JSON.stringify(t.prenda) === JSON.stringify({ grupo: "arriba", tipo: "Polera", colores: ["azul-marino"], estampado: "liso", corte: "regular", manga: "corta", clara: false, calidad: "rapida", semilla: 7 }), `y qué prenda es, sin la marca ni nada tuyo (${JSON.stringify(t && t.prenda)})`);
  // Elegir la mía y volver.
  await p.click(enHoja('[data-rft-queda="original"]'));
  await p.waitForTimeout(200);
  ok(await p.$eval(enHoja(".ro-form-foto"), el => !el.classList.contains("is-limpia")) && await p.$eval(enHoja('[data-rft-queda="original"]'), b => b.getAttribute("aria-checked") === "true" && document.activeElement === b), "«La mía»: la foto como la sacaste (y el foco se queda ahí)");
  await p.click(enHoja('[data-rft-queda="tienda"]'));
  await guardarForm(p);
  await p.waitForTimeout(300);
  const [id, d] = Object.entries(await docs(p))[0] || [null, {}];
  const v = d.versiones || {};
  ok(d.fotos && d.fotos.length === 1 && v.tienda && d.fotos[0].id === v.tienda.id && v.recorte && v.original && new Set([v.tienda.id, v.recorte.id, v.original.id]).size === 3, "guardada: se ve la de tienda y quedan las tres");
  ok(/^data:image\/jpeg;base64,/.test(v.original.mini) && /^data:image\/jpeg;base64,/.test(d.fotos[0].mini) && d.fotos[0].mini !== v.original.mini && v.tienda.fecha === HOY && !("mini" in v.tienda), "la miniatura de la tuya queda en la nube (de las otras, solo la que se ve)");
  const enTel = await idb(p);
  ok(enTel.length === 3 && enTel.every(f => f.grupo === id) && enTel.filter(f => f.ancho === 900).length >= 2, `las tres, en el teléfono, con su prenda (${JSON.stringify(enTel.map(f => [f.version, f.ancho]))})`);
  // El color: el que inventó el modelo se corrige con el de tu foto.
  const centro = await punto(p, v.tienda.id, 0.5, 0.6), esquina = await punto(p, v.tienda.id, 0.02, 0.02);
  ok(lejos(centro, REAL) < lejos(FUERTE, REAL) * 0.45, `el azul queda como el de tu prenda (rgb ${centro.join(", ")}; el modelo había puesto ${FUERTE.join(", ")})`);
  ok(esquina.every(c => c >= 252), `el fondo, blanco (${esquina.join(", ")})`);
  // El borde del recorte, sin el rojo de la cama.
  const borde = await punto(p, v.recorte.id, 0.5, 0.09);
  ok(borde[0] - borde[1] < 40, `el borde, sin el reflejo de la cama roja (${borde.join(", ")})`);
  ok(await p.$eval("#ro-lista .ro-cat-p .ro-foto", el => el.classList.contains("is-limpia")), "en el catálogo se ve entera, sobre blanco");
  await p.click("#ro-lista .ro-cat-p");
  await p.waitForTimeout(500);
  ok(/Polera Azul Marino/.test(await txt(p, "#rop-app h1")), "tocarla abre su ficha");
  sinErrores(p);
  await p.context().close();
}

// ---------- (2) Guardar antes, cerrar sin guardar, sin que la IA describa ----------
async function antesDeTiempo(browser, base) {
  console.log("\nGuardar antes de que termine, cerrar sin guardar y cuando la IA no describe");
  const est = puenteFalso({ demoraTienda: 1500 });
  let p = await abrir(browser, base, { est });
  await abrirMas(p);
  await elegirFotos(p, 1);
  await formulario(p);
  await guardarForm(p);
  let d = Object.values(await docs(p))[0];
  ok(d && !d.versiones && d.fotos.length === 1, "guardas antes: queda con tu foto…");
  await p.waitForFunction(c => { const x = [...window.__fakeStore.colMap(c).values()][0]; return x && x.versiones && x.versiones.tienda; }, COL, { timeout: 8000 }).catch(() => {});
  await p.waitForTimeout(200);
  const [id, d2] = Object.entries(await docs(p))[0];
  ok(d2.versiones && d2.fotos[0].id === d2.versiones.tienda.id && d2.versiones.original.id === d.fotos[0].id, "…y cuando termina, se pone sola la de tienda");
  ok((await idb(p)).every(f => f.grupo === id), "con sus fotos en su lugar");
  // Cerrar sin guardar: no queda ninguna foto suelta (ni las que terminan después).
  await abrirMas(p);
  await elegirFotos(p, 1);
  await formulario(p);
  await p.waitForTimeout(300);
  await p.keyboard.press("Escape");
  await p.waitForTimeout(2600);
  ok((await idb(p)).length === 3 && Object.keys(await docs(p)).length === 1, "cerrar sin guardar: sus fotos se borran, también la que terminó después");
  sinErrores(p);
  await p.context().close();
  // La IA no pudo describir: al elegir qué es, sigue.
  const est2 = puenteFalso({ describe: false });
  p = await abrir(browser, base, { est: est2 });
  await abrirMas(p);
  await elegirFotos(p, 1);
  await formulario(p);
  await p.waitForFunction(() => /Falta saber qué prenda es/.test((document.querySelector(".ro-hoja-form [data-ro-foto-estado]") || {}).innerText || ""), null, { timeout: 5000 }).catch(() => {});
  ok(/Falta saber qué prenda es/.test(await txt(p, enHoja("[data-ro-foto-estado]"))) && est2.de("/tienda").length === 0, "si la IA no la describió, espera a que digas qué es");
  await p.click(enHoja('input[name="grupo"][value="abajo"]'), { force: true });
  await p.click(enHoja('input[name="tipo"][value="Jean"]'), { force: true });
  await p.waitForSelector(enHoja("[data-rft-queda]"), { timeout: 6000 });
  ok(est2.de("/tienda").length === 1 && est2.de("/tienda")[0].prenda.tipo === "Jean" && est2.de("/tienda")[0].prenda.grupo === "abajo", "al elegir «Jean», la plancha");
  sinErrores(p);
  await p.context().close();
  // El recorte no sirve (vacío): queda tu foto y lo dice.
  const est3 = puenteFalso({ recortes: ["vacia"] });
  p = await abrir(browser, base, { est: est3 });
  await abrirMas(p);
  await elegirFotos(p, 1);
  await formulario(p);
  await p.waitForFunction(() => /Queda la que sacaste/.test((document.querySelector(".ro-hoja-form [data-ro-foto-estado]") || {}).innerText || ""), null, { timeout: 5000 }).catch(() => {});
  ok(/No pude separar la prenda del fondo.*Queda la que sacaste/.test(await txt(p, enHoja("[data-ro-foto-estado]"))), "si no pudo separar la prenda, lo dice y queda la tuya");
  await guardarForm(p);
  d = Object.values(await docs(p))[0];
  ok(d && !d.versiones && est3.de("/tienda").length === 0, "y se guarda como siempre");
  sinErrores(p);
  await p.context().close();
}

// ---------- Un ropero con fotos en este teléfono ----------
const MINI = "data:image/svg+xml," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 90 120"><rect width="90" height="120" fill="#c81e28"/><rect x="25" y="20" width="40" height="80" fill="#313c4d"/></svg>');
const prenda = (grupo, tipo, color, k, extra) => Object.assign({ v: 1, grupo, tipo, colores: [{ id: color }], estampado: "liso", tela: "", estilo: ["casual"], clima: ["templado"], formalidad: 2, marca: "", notas: "", estado: "activa", creado: 1000 + k, fotos: [{ id: `f${k}`, mini: MINI, ancho: 900, alto: 1200 }] }, extra);
const ROPERO = {
  a: prenda("arriba", "Polera", "negro", 1), b: prenda("arriba", "Polera", "blanco", 2), c: prenda("abajo", "Jean", "azul-jean", 3),
  d: prenda("arriba", "Camisa", "celeste", 4, { estado: "lavar" }), e: prenda("zapatos", "Zapatillas", "rojo", 5), f: prenda("abrigos", "Chamarra", "negro", 6, { fotos: [] }), g: prenda("arriba", "Polera", "azul", 7)
};
// Las fotos grandes de esas prendas, en el teléfono (menos las que diga sin).
const ponerFotos = (p, sin) => p.evaluate(async fuera => {
  const c = document.createElement("canvas"); c.width = 300; c.height = 400;
  const g = c.getContext("2d");
  g.fillStyle = "#c81e28"; g.fillRect(0, 0, 300, 400); g.fillStyle = "#313c4d"; g.fillRect(80, 60, 140, 280);
  const blob = await new Promise(r => c.toBlob(r, "image/jpeg", 0.9));
  for (const x of window.RopaDatos.lista()) if (x.fotos.length && !fuera.includes(x.id)) await window.RopaDatos.Fotos.guardar({ id: x.fotos[0].id, grupoId: x.id, clase: "prenda", blob, media: blob, mini: x.fotos[0].mini, ancho: 300, alto: 400, creado: 1 });
  if (window.RopaFoto) window.RopaFoto.mirarAqui();
  await new Promise(r => setTimeout(r, 150));
}, sin || []);

// ---------- (3) La ficha ----------
async function ficha(browser, base) {
  console.log("\nLa ficha: cambiar la foto que se ve y hacerla de nuevo");
  const est = puenteFalso({ tiendas: ["fuerte", "fuerte", "filtro"] });
  const p = await abrir(browser, base, { est, seed: { [COL]: { a: ROPERO.a } } });
  await ponerFotos(p);
  await ir(p, "ropa-prenda/a");
  ok(/Quitarle el fondo y plancharla/.test(await txt(p, "#rop-fotos")) && !(await p.$("#rop-fotos [data-rft-ver]")), "con tu foto: «Quitarle el fondo y plancharla»");
  await p.click('#rop-fotos [data-rft="una"]');
  await p.waitForSelector("#rop-fotos [data-rft-ver]", { timeout: 6000 });
  let d = (await docs(p)).a;
  ok(d.versiones.tienda && d.fotos[0].id === d.versiones.tienda.id && d.versiones.original.id === "f1" && d.versiones.original.mini === MINI, "queda la de tienda; la tuya, guardada");
  ok(await p.$eval("#rop-app .ro-ficha-foto", el => el.classList.contains("is-limpia")) && /quedó sin fondo|así queda en tu ropero/.test(await toast(p)), "se ve en grande, sobre blanco");
  await captura(p, "foto-ficha-390.png");
  await p.click('#rop-fotos [data-rft-ver="original"]');
  await p.waitForTimeout(400);
  d = (await docs(p)).a;
  ok(d.fotos[0].id === "f1" && d.fotos[0].mini === MINI && d.versiones.tienda && !(await p.$eval("#rop-app .ro-ficha-foto", el => el.classList.contains("is-limpia"))), "«La mía»: vuelve tu foto (la de tienda no se pierde)");
  await p.click('#rop-fotos [data-rft-ver="recorte"]');
  await p.waitForTimeout(400);
  d = (await docs(p)).a;
  ok(d.fotos[0].id === d.versiones.recorte.id && /^data:image\/jpeg/.test(d.fotos[0].mini), "«Sin fondo»: tu prenda tal cual, recortada");
  await p.click('#rop-fotos [data-rft-ver="tienda"]');
  await p.waitForTimeout(400);
  // De nuevo: con el modelo mejor y distinta.
  const antes = (await docs(p)).a.versiones;
  await p.click('#rop-fotos [data-rft="otra"]');
  await p.waitForFunction(id => { const x = window.__fakeStore.colMap("users/test/ropa").get("a"); return x.versiones.tienda.id !== id; }, antes.tienda.id, { timeout: 6000 }).catch(() => {});
  await p.waitForTimeout(500);
  d = (await docs(p)).a;
  const t2 = est.de("/tienda")[1];
  ok(t2 && t2.prenda.calidad === "mejor" && t2.prenda.semilla !== 7, "«Hacerla de nuevo»: con el modelo mejor y otra semilla");
  const enTel = (await idb(p)).map(f => f.id).sort();
  ok(d.versiones.tienda.id !== antes.tienda.id && enTel.join() === [d.versiones.original.id, d.versiones.recorte.id, d.versiones.tienda.id].sort().join(), "la nueva reemplaza a la anterior (que se borra del teléfono)");
  // De nuevo, pero el filtro no quiere: queda la que tenías.
  await p.click('#rop-fotos [data-rft="otra"]');
  await p.waitForTimeout(900);
  const d3 = (await docs(p)).a;
  ok(d3.versiones.tienda.id === d.versiones.tienda.id && /no quiso hacer esta prenda/.test(await toast(p)) && (await idb(p)).length === 3, "si no sale, lo dice y queda la que tenías");
  // Cambiar la foto: las de antes se van y las nuevas salen de la nueva.
  est.tiendas = ["fuerte"];
  await p.click('[data-rop="editar"]');
  await formulario(p);
  await p.waitForTimeout(250);
  await elegirFotos(p, 1, enHoja("[data-ro-cambiar]"));
  await p.waitForSelector(enHoja("[data-rft-queda]"), { timeout: 6000 });
  await guardarForm(p);
  const d4 = (await docs(p)).a, enTel4 = (await idb(p)).map(f => f.id).sort();
  ok(d4.versiones.original.id !== "f1" && d4.fotos[0].id === d4.versiones.tienda.id && enTel4.join() === Object.values(d4.versiones).map(v => v.id).sort().join(), "cambiar la foto: las tres son de la foto nueva y las de antes se borran del teléfono");
  // Cambiarla mientras se hace la de antes: la que llega tarde no se mete.
  est.demoraTienda = 1200;
  await p.click('#rop-fotos [data-rft="otra"]');
  await p.waitForTimeout(300);
  await p.evaluate(() => window.RopaDatos.guardar("a", Object.assign({}, window.RopaDatos.una("a"), { fotos: [{ id: "f9", mini: "data:image/svg+xml,x", ancho: 9, alto: 9 }], versiones: null })));
  await p.waitForTimeout(2200);
  const d5 = (await docs(p)).a;
  ok(d5.fotos[0].id === "f9" && !d5.versiones, "si cambias la foto mientras se hacía la de antes, queda la tuya");
  est.demoraTienda = 60;
  await p.evaluate(() => window.RopaDatos.Fotos.todas().then(rs => Promise.all(rs.map(r => window.RopaDatos.Fotos.borrar(r.id)))));
  await ponerFotos(p);
  await p.click('#rop-fotos [data-rft="una"]');
  await p.waitForSelector("#rop-fotos [data-rft-ver]", { timeout: 6000 });
  await p.waitForTimeout(400);
  // Borrar con Deshacer: vuelve con sus fotos.
  await p.click('[data-rop="borrar"]');
  await p.waitForTimeout(300);
  await p.click("#ro-toast .undo-toast-btn");
  await p.waitForTimeout(400);
  ok((await docs(p)).a && (await idb(p)).length === 3, "borrar y Deshacer: vuelve con sus tres fotos");
  await ir(p, "ropa-prenda/a");
  await p.click('[data-rop="borrar"]');
  await p.waitForTimeout(5600);
  ok(!(await docs(p)).a && (await idb(p)).length === 0, "borrada: las tres se van del teléfono");
  sinErrores(p);
  await p.context().close();
}

// ---------- (4) Todas las que ya tenías ----------
async function todas(browser, base) {
  console.log("\nTodas las que ya tenías");
  // En orden: a (bien), b (blanca), c (dos pedazos dos veces: queda sin fondo), d (filtro: sin fondo), e (el recorte sale vacío), g (bien).
  const est = puenteFalso({ recortes: ["real", "blanca", "real", "real", "vacia", "real"], tiendas: ["fuerte", "blanca", "dos", "dos", "filtro", "fuerte"], demora: 120, demoraTienda: 250 });
  const p = await abrir(browser, base, { est, seed: { [COL]: ROPERO } });
  await ponerFotos(p);
  ok(/Tu ropero, como una tienda 6 prendas todavía tienen la foto con el fondo/.test(await txt(p, "#ro-fotos")) && /es gratis/.test(await txt(p, "#ro-fotos")) && /Hacer las 6/.test(await txt(p, "#ro-fotos")), "el ropero avisa: «6 prendas todavía tienen la foto con el fondo»");
  await captura(p, "foto-aviso-390.png");
  await p.click('#ro-fotos [data-rft="todas"]');
  await p.waitForFunction(() => /Haciendo 2 de 6/.test(document.querySelector("#ro-fotos").innerText), null, { timeout: 8000 }).catch(() => {});
  ok(/Haciendo 2 de 6/.test(await txt(p, "#ro-fotos")) && /No cierres Manolo/.test(await txt(p, "#ro-fotos")) && await visible(p, '#ro-fotos [data-rft="parar"]') && await visible(p, "#ro-fotos .rft-ad img"), "va de a una, con el avance, la última (antes y después) y «Parar»");
  await captura(p, "foto-avance-390.png");
  await p.waitForFunction(() => !window.RopaFoto.tarea(), null, { timeout: 20000 });
  await p.waitForTimeout(300);
  const fin = await txt(p, "#ro-fotos");
  ok(/Listo: 3 planchadas y 2 sin fondo\./.test(fin) && /1 no salió: Zapatillas Rojas\. No pude separar la prenda del fondo/.test(fin), `al terminar, cuántas y cuál no salió («${fin.slice(0, 170)}…»)`);
  const d = await docs(p);
  ok(d.a.versiones.tienda && d.g.versiones.tienda && !d.c.versiones.tienda && d.c.versiones.recorte && !d.d.versiones.tienda && d.d.versiones.recorte && !d.e.versiones && !d.f.versiones, "las que el modelo dibujó mal o no quiso quedan sin fondo; la que no se pudo recortar, como estaba");
  ok(d.b.versiones.tienda.fondo === "claro" && await p.$eval('a[href="#ropa-prenda/b"] .ro-foto', el => el.classList.contains("is-clara")), "la polera blanca va sobre gris claro, para que se note");
  const [r2, r5] = [await punto(p, d.b.versiones.tienda.id, 0.02, 0.02), await punto(p, d.b.versiones.tienda.id, 0.5, 0.6)];
  ok(lejos(r2, [222, 218, 211]) < 8 && r5.every(x => x > 236), `(el fondo rgb ${r2.join(", ")}; la polera ${r5.join(", ")})`);
  ok(est.de("/tienda").filter(x => x.prenda.tipo === "Jean").map(x => x.prenda.semilla).join() === "7,8", "la que salió doble, la intentó otra vez con otra semilla");
  // Revisarlas.
  await p.click('#ro-fotos [data-rft="revisar"]');
  await p.waitForSelector(".rft-hoja .rft-lista", { timeout: 4000 });
  await p.waitForTimeout(400);
  ok((await p.$$(".rft-hoja .rft-lista > li")).length === 5 && await visible(p, '.rft-hoja [data-rft-p="a"] [data-rft-ver="original"]'), "«Revisarlas»: antes y después de cada una, con sus opciones");
  await captura(p, "foto-revisar-390.png");
  await p.click('.rft-hoja [data-rft-p="a"] [data-rft-ver="original"]');
  await p.waitForTimeout(500);
  ok((await docs(p)).a.fotos[0].id === "f1" && await p.$eval('.rft-hoja [data-rft-p="a"] [data-rft-ver="original"]', b => b.getAttribute("aria-checked") === "true"), "una no te gusta: vuelves a la tuya ahí mismo");
  await p.keyboard.press("Escape");
  await p.waitForTimeout(500);
  ok(/1 prenda todavía tiene la foto con el fondo/.test(await txt(p, "#ro-fotos")), "al cerrar, el aviso cuenta solo la que falta (la que volviste a la tuya no insiste)");
  await p.click('#ro-fotos [data-rft="ahora-no"]');
  await p.waitForTimeout(300);
  ok(!(await txt(p, "#ro-fotos")) && /está en Ajustes de Ropa/.test(await toast(p)), "«Ahora no»: se va (y dice dónde queda)");
  await ir(p, "ropa-ajustes");
  ok(/Las fotos de tu ropa/.test(await txt(p, ".roa-fotos")) && /hoy quedan unas 80/.test(await txt(p, ".roa-fotos")) && /1 prenda todavía tiene/.test(await txt(p, ".roa-fotos")), "en Ajustes: cuántas quedan gratis hoy y la que falta");
  await captura(p, "foto-ajustes-390.png");
  sinErrores(p);
  await p.context().close();

  // En otro aparato (sin las fotos grandes) no lo ofrece; dice dónde.
  const c = await abrir(browser, base, { est: puenteFalso(), seed: { [COL]: ROPERO } });
  await c.waitForTimeout(400);
  ok(!(await txt(c, "#ro-fotos")), "en la compu (sin las fotos grandes), el ropero no lo ofrece");
  await ir(c, "ropa-ajustes");
  ok(/6 prendas todavía tienen la foto con el fondo: hazlas en el teléfono donde las sacaste/.test(await txt(c, ".roa-fotos")) && !(await c.$('.roa-fotos [data-rft="todas"]')), "y en Ajustes dice en qué teléfono hacerlas");
  await ponerFotos(c, ["a", "b"]);
  await c.waitForTimeout(200);
  ok(/4 prendas todavía tienen/.test(await txt(c, ".roa-fotos")), "si están algunas, cuenta solo esas");
  sinErrores(c);
  await c.context().close();

  // Se acaba el cupo a la mitad: para, lo dice y no deja nada a medias. Y «Parar».
  const est2 = puenteFalso({ tiendas: ["fuerte", "cupo", "fuerte"], demoraTienda: 150 });
  const q = await abrir(browser, base, { est: est2, seed: { [COL]: ROPERO } });
  await ponerFotos(q);
  await q.click('#ro-fotos [data-rft="todas"]');
  await q.waitForFunction(() => /Listo/.test(document.querySelector("#ro-fotos").innerText), null, { timeout: 10000 }).catch(() => {});
  let f = await txt(q, "#ro-fotos"), dq = await docs(q);
  ok(/Listo: 1 planchada\. Se acabó el cupo gratis de hoy.*Vuelve a las 20:00/.test(f), "sin cupo: para y dice cuándo vuelve");
  ok(dq.a.versiones && !dq.b.versiones && (await idb(q)).length === 6 + 2 && est2.de("/recortar").length === 2, "la que quedó a la mitad sigue como estaba, para mañana");
  await q.click('#ro-fotos [data-rft="cerrar-fin"]');
  await q.waitForTimeout(200);
  ok(/5 prendas todavía tienen/.test(await txt(q, "#ro-fotos")) && /Hoy ya no quedan gratis: vuelven a las 20:00\./.test(await txt(q, "#ro-fotos")) && !(await q.$('#ro-fotos [data-rft="todas"]')), "y el aviso cuenta las que faltan, y dice a qué hora vuelven las gratis");
  await q.evaluate(() => window.RopaIA.quien(true));   // volvió el cupo
  await q.waitForSelector('#ro-fotos [data-rft="todas"]', { timeout: 4000 });
  est2.demoraTienda = 700;
  await q.click('#ro-fotos [data-rft="todas"]');
  await q.waitForTimeout(500);
  await q.click('#ro-fotos [data-rft="parar"]');
  await q.waitForTimeout(100);
  ok(/Terminando esta/.test(await txt(q, "#ro-fotos")), "«Parar»: termina la que está haciendo…");
  await q.waitForFunction(() => !window.RopaFoto.tarea(), null, { timeout: 6000 });
  await q.waitForTimeout(200);
  dq = await docs(q);
  ok(dq.b.versiones && !dq.c.versiones && /Quedan 4/.test(await txt(q, "#ro-fotos")), "…y ahí para");
  sinErrores(q);
  await q.context().close();
}

// ---------- (5) Ajustes ----------
async function ajustes(browser, base) {
  console.log("\nAjustes: cómo quedan las nuevas");
  const est = puenteFalso();
  const p = await abrir(browser, base, { est, op: { hash: "#ropa-ajustes" } });
  await p.waitForSelector('[name="roa-fotos"]', { state: "attached", timeout: 4000 });
  ok(await p.$eval('[name="roa-fotos"][value="tienda"]', i => i.checked), "de entrada, «Como de tienda»");
  await p.click('[name="roa-fotos"][value="recorte"]', { force: true });
  await p.waitForTimeout(400);
  ok(await p.evaluate(() => window.RopaInspDatos.ajustes().fotosRopa) === "recorte", "«Solo sin fondo» queda guardado");
  await ir(p, "ropa");
  await abrirMas(p);
  await elegirFotos(p, 1);
  await formulario(p);
  await p.waitForSelector(enHoja("[data-rft-queda]"), { timeout: 6000 });
  ok((await p.$$eval(enHoja("[data-rft-queda]"), bs => bs.map(b => b.innerText.trim()))).join() === "Sin fondo,La mía" && est.de("/tienda").length === 0, "la nueva queda sin fondo, sin pasar por el modelo");
  await guardarForm(p);
  const d = Object.values(await docs(p))[0];
  ok(d.fotos[0].id === d.versiones.recorte.id && !d.versiones.tienda && !(await txt(p, "#ro-fotos")), "guardada sin fondo; el ropero no insiste");
  await ir(p, "ropa-ajustes");
  await p.click('[name="roa-fotos"][value="original"]', { force: true });
  await p.waitForTimeout(300);
  await ir(p, "ropa");
  const n = est.de("/recortar").length;
  await abrirMas(p);
  await elegirFotos(p, 1);
  await formulario(p);
  await p.waitForTimeout(400);
  ok(est.de("/recortar").length === n && !(await txt(p, enHoja("[data-ro-foto-estado]"))), "«Como la saqué»: la foto no se toca");
  sinErrores(p);
  await p.context().close();
}

// ---------- (6) El catálogo ----------
const CATALOGO = {
  n1: prenda("arriba", "Polera", "negro", 1), n2: prenda("arriba", "Polera", "blanco", 2), n3: prenda("arriba", "Polera", "rojo", 3), n4: prenda("arriba", "Polera", "azul", 4),
  c1: prenda("arriba", "Camisa", "celeste", 5, { estado: "lavar" }), c2: prenda("arriba", "Camisa", "blanco", 6), v1: prenda("arriba", "Poncho", "rojo", 7),
  j1: prenda("abajo", "Jean", "azul-jean", 8), t1: prenda("abajo", "Pantalón de tela", "negro", 9), z1: prenda("zapatos", "Zapatillas", "blanco", 10, { fotos: [] }), x1: prenda("abajo", "Short", "beige", 11, { estado: "fuera" })
};
async function catalogo(browser, base) {
  console.log("\nEl catálogo");
  for (const esquema of ["dark", "light"]) {
    const p = await abrir(browser, base, { seed: { [COL]: CATALOGO, "users/test/ropa_usos": { "2026-12-20": { prendas: ["n1"], actualizado: 1 } } }, op: { esquema, ancho: 320, alto: 640 } });
    const secciones = await p.$$eval("#ro-lista .ro-cat-s", ss => ss.map(s => `${s.querySelector(".ro-cat-t").innerText.replace(/\s+/g, " ").trim()}: ${[...s.querySelectorAll("a")].map(a => a.getAttribute("href").split("/")[1]).join(" ")}`));
    if (esquema === "dark") {
      ok(secciones.join(" | ") === "Poleras 4: n2 n3 n4 n1 | Camisas 2: c2 c1 | Ponchos 1: v1 | Jeans 1: j1 | Pantalones de tela 1: t1 | Zapatillas 1: z1", `por tipo (con cuántas hay) y por color, del claro al negro («${secciones.join(" | ")}»)`);
      ok(await p.$eval('a[href="#ropa-prenda/n1"]', a => a.getAttribute("aria-label")) === "Polera Negra, 1 vez" && /para lavar/.test(await p.$eval('a[href="#ropa-prenda/c1"]', a => a.getAttribute("aria-label"))), "cada una dice su nombre, sus veces y si está para lavar (para el lector de pantalla)");
      ok(await visible(p, 'a[href="#ropa-prenda/c1"] .ro-cat-lavar') && /Zapatillas Blancas/.test(await txt(p, 'a[href="#ropa-prenda/z1"]')), "para lavar, con su marca; sin foto, con su nombre");
    }
    const fondo = await p.$eval("#ro-lista .ro-cat", el => getComputedStyle(el).backgroundColor);
    ok(fondo === "rgb(255, 255, 255)" && await sobra(p) <= 0, `una hoja blanca (${esquema === "dark" ? "oscuro" : "claro"}), sin salirse a 320 px`);
    const malos = await p.evaluate(auditarContraste);
    ok(!malos.length, `se lee bien${malos.length ? `: ${JSON.stringify(malos[0])}` : ""}`);
    const chico = await p.$$eval("#ro-lista .ro-cat-p, .ro-modos button", xs => Math.min(...xs.map(x => { const r = x.getBoundingClientRect(); return Math.min(r.width, r.height); })));
    ok(chico >= 43.5, `todo se toca con el dedo (${Math.round(chico)} px)`);
    await captura(p, `catalogo-320-${esquema}.png`);
    sinErrores(p);
    await p.context().close();
  }
  const p = await abrir(browser, base, { seed: { [COL]: CATALOGO } });
  ok(!(await p.$('[data-ro-chip="orden"]')) && await visible(p, '[data-ro-chip="color"]'), "en el catálogo no hay «Ordenar» (va por tipo y color); los filtros, sí");
  await p.click('[data-ro-grupo="abajo"]');
  await p.waitForTimeout(250);
  ok((await p.$$("#ro-lista .ro-cat-s")).length === 2, "los filtros también valen aquí");
  await p.click('[data-ro-grupo=""]');
  await p.click('[data-ro-modo="tarjetas"]');
  await p.waitForTimeout(250);
  ok((await p.$$("#ro-lista .ro-card")).length === 10 && await visible(p, '[data-ro-chip="orden"]') && await p.evaluate(() => document.activeElement && document.activeElement.dataset.roModo === "tarjetas"), "«Tarjetas»: como antes, con sus datos (el foco se queda)");
  await p.reload();
  await p.waitForFunction(() => window.RopaDatos && window.RopaDatos.cargada() && document.querySelector("#ro-lista .ro-card"), null, { timeout: 6000 }).catch(() => {});
  ok((await p.$$("#ro-lista .ro-card")).length === 10, "y se recuerda");
  await p.click('[data-ro-modo="catalogo"]');
  await p.waitForTimeout(250);
  ok((await p.$$("#ro-lista .ro-cat")).length === 1, "de vuelta al catálogo");
  sinErrores(p);
  await p.context().close();
  const c = await abrir(browser, base, { seed: { [COL]: CATALOGO }, op: { ancho: 1280, alto: 900 } });
  const g = await c.evaluate(() => { const el = document.querySelector("#ro-lista .ro-cat"), r = [...document.querySelectorAll("#ro-lista .ro-cat-s")].map(s => Math.round(s.getBoundingClientRect().top)); return { cols: getComputedStyle(el).gridTemplateColumns.split(" ").length, filas: new Set(r).size }; });
  ok(g.cols === 7 && g.filas <= 2 && await sobra(c) <= 0, `en la compu, 7 por fila y los tipos chicos juntos (${g.cols} columnas, ${g.filas} filas)`);
  await captura(c, "catalogo-1280.png");
  sinErrores(c);
  await c.context().close();
}

// ---------- La etiqueta de la marca (D-183) ----------
async function letras(browser, base) {
  console.log("\nSi el filtro la rechaza por la etiqueta de la marca");
  const est = puenteFalso({ recortes: ["etiqueta"], tiendas: ["filtro", "fuerte"] });
  const p = await abrir(browser, base, { est });
  await abrirMas(p);
  await elegirFotos(p, 1);
  await formulario(p);
  await p.waitForSelector(enHoja("[data-rft-queda]"), { timeout: 8000 });
  const ts = est.de("/tienda").map(t => t.prenda.sinLetras);
  ok(ts.length === 2 && ts[0] === undefined && ts[1] === true, `la pide de nuevo, con la etiqueta tapada (${JSON.stringify(ts)})`);
  ok(/Planchada/.test(await txt(p, enHoja('[data-rft-queda][aria-checked="true"]'))), "y queda planchada");
  await guardarForm(p);
  await p.waitForTimeout(300);
  const d = Object.values(await docs(p))[0];
  // La letra está a (107, 45) de 240: en la foto terminada, la prenda va centrada y más grande.
  const claros = await p.evaluate(async id => {
    const r = await window.RopaDatos.Fotos.leer(id), img = await createImageBitmap(r.blob), c = document.createElement("canvas");
    c.width = img.width; c.height = img.height;
    const g = c.getContext("2d");
    g.drawImage(img, 0, 0);
    const x = g.getImageData(Math.round(img.width * 0.4), Math.round(img.height * 0.08), Math.round(img.width * 0.2), Math.round(img.height * 0.1)).data;
    let n = 0;
    for (let i = 0; i < x.length; i += 4) if (x[i] > 150 && x[i] < 250) n++;
    return n;
  }, d.versiones.recorte.id);
  ok(claros > 20, `«Sin fondo» sigue siendo tu prenda, con su etiqueta (${claros} puntos claros)`);
  sinErrores(p);
  await p.context().close();
  // Sin etiqueta que tapar: queda sin fondo; y si es negra, sin el tono del foco.
  const est2 = puenteFalso({ recortes: ["cafe"], tiendas: ["filtro"], prenda: Object.assign({}, POLERA, { colores: ["negro"] }) });
  const q = await abrir(browser, base, { est: est2 });
  await abrirMas(q);
  await elegirFotos(q, 1);
  await formulario(q);
  await q.waitForSelector(enHoja("[data-rft-queda]"), { timeout: 8000 });
  await guardarForm(q);
  await q.waitForTimeout(300);
  const e = Object.values(await docs(q))[0];
  ok(est2.de("/tienda").length === 1 && !e.versiones.tienda && e.fotos[0].id === e.versiones.recorte.id, "si no hay etiqueta que tapar, no insiste: queda sin fondo");
  const c = await punto(q, e.versiones.recorte.id, 0.5, 0.5);
  ok(c[0] - c[2] < 6 && c[0] < 60, `y la negra se ve negra, no café (${c.join(", ")}; en la foto era 44, 36, 28)`);
  ok((await idb(q)).filter(f => f.version === "recorte").length === 1, "sin dejar la otra en el teléfono");
  ok(e.versiones.recorte.plancha === 2 && !(await txt(q, "#ro-fotos")), "y en el ropero no insiste con esa");
  sinErrores(q);
  await q.context().close();
  // Las que quedaron sin planchar antes de este arreglo: se ofrecen juntas.
  const sin = (k, extra) => { const x = prenda("abajo", "Jean", "azul-jean", k, extra); return Object.assign(x, { versiones: { original: { id: `f${k}`, mini: MINI, ancho: 900, alto: 1200 }, recorte: { id: `r${k}`, ancho: 900, alto: 900, fecha: HOY, fondo: "" } }, fotos: [{ id: `r${k}`, mini: MINI, ancho: 900, alto: 900 }] }); };
  const est3 = puenteFalso({ recortes: ["etiqueta"], tiendas: ["filtro", "fuerte", "filtro", "filtro"], prenda: POLERA });
  const r = await abrir(browser, base, { est: est3, seed: { [COL]: { j1: sin(1), j2: sin(2), p3: ROPERO.g } } });
  await ponerFotos(r);
  await r.evaluate(async () => { for (const p of window.RopaDatos.lista()) { const o = p.versiones.original; if (o) { const x = await window.RopaDatos.Fotos.leer(p.fotos[0].id); await window.RopaDatos.Fotos.guardar(Object.assign({}, x, { id: o.id })); } } window.RopaFoto.mirarAqui(); });
  await r.waitForTimeout(300);
  ok(/1 prenda todavía tiene la foto con el fondo y 2 quedaron sin planchar\. Las dejo solas, planchadas y sobre blanco/.test(await txt(r, "#ro-fotos")) && /Hacer las 3/.test(await txt(r, "#ro-fotos")), `las que quedaron sin planchar se ofrecen con las demás («${(await txt(r, "#ro-fotos")).slice(0, 150)}…»)`);
  await captura(r, "foto-sin-planchar-390.png");
  await r.evaluate(() => window.RopaDatos.borrar("p3"));
  await r.waitForTimeout(300);
  ok(/2 prendas quedaron sin planchar\. Las plancho \(si molesta la etiqueta de la marca, la tapo\): es gratis/.test(await txt(r, "#ro-fotos")), "si son solo esas, lo dice");
  await r.click('#ro-fotos [data-rft="todas"]');
  await r.waitForFunction(() => /Listo/.test(document.querySelector("#ro-fotos").innerText), null, { timeout: 15000 }).catch(() => {});
  const f3 = Object.values(await docs(r)), hechas = f3.filter(x => x.versiones.tienda);
  ok(/Listo: 1 planchada y 1 sin fondo\./.test(await txt(r, "#ro-fotos")) && hechas.length === 1 && hechas[0].fotos[0].id === hechas[0].versiones.tienda.id && f3.filter(x => x.versiones.recorte.plancha === 2).length === 1, "una sale planchada; la otra no quiso ni con la etiqueta tapada");
  await r.click('#ro-fotos [data-rft="cerrar-fin"]');
  await r.waitForTimeout(250);
  ok(!(await txt(r, "#ro-fotos")), "y ya no insiste");
  sinErrores(r);
  await r.context().close();
}

// ---------- (7) La copia de seguridad ----------
async function copia(browser, base) {
  console.log("\nLa copia de seguridad lleva las tres fotos");
  const est = puenteFalso();
  let p = await abrir(browser, base, { est, seed: { [COL]: { a: ROPERO.a } } });
  await ponerFotos(p);
  await p.click('#ro-fotos [data-rft="todas"]');
  await p.waitForFunction(() => window.RopaFoto && !window.RopaFoto.tarea() && window.RopaDatos.una("a").versiones.tienda, null, { timeout: 8000 });
  const antes = (await docs(p)).a;
  const abrirCopia = async q => { await ir(q, "inicio"); await q.click("#respaldo-abrir"); await q.waitForTimeout(450); };
  await abrirCopia(p);
  await p.click('[data-rsp="preparar"]');
  await p.waitForSelector('[data-rsp="guardar"]', { timeout: 8000 });
  ok(/y 3 fotos/.test(await txt(p, ".rsp-hoja .rsp-ok")), "la copia cuenta las tres");
  const [baja] = await Promise.all([p.waitForEvent("download"), p.click('[data-rsp="guardar"]')]);
  const archivo = path.join(os.tmpdir(), `ropa-foto-copia-${process.pid}.json`);
  await baja.saveAs(archivo);
  const c = JSON.parse(fs.readFileSync(archivo, "utf8"));
  ok(c.fotosRopa.length === 3 && c.fotosRopa.every(f => f.grupoId === "a") && c.colecciones.ropa.a && c.colecciones.ropa.a.versiones.tienda.id === antes.versiones.tienda.id, "van las tres fotos y cuál es cuál");
  await p.context().close();
  // En un teléfono nuevo: vuelven, y se puede cambiar de una a otra.
  p = await abrir(browser, base, { est: puenteFalso() });
  await abrirCopia(p);
  await p.setInputFiles(".rsp-hoja .rsp-input", archivo);
  await p.waitForSelector('[data-rsp="confirmar"]', { timeout: 8000 });
  await p.click('[data-rsp="confirmar"]');
  await p.waitForSelector("#rsp-t-listo", { timeout: 10000 }).catch(() => {});
  fs.unlinkSync(archivo);
  await p.click('[data-rsp="cerrar"]');
  await p.waitForTimeout(400);
  await ir(p, "ropa-prenda/a");
  ok((await idb(p)).length === 3 && (await p.$$("#rop-fotos [data-rft-ver]")).length === 3, "en un teléfono nuevo: las tres están");
  await p.click('#rop-fotos [data-rft-ver="recorte"]').catch(() => {});
  await p.waitForTimeout(500);
  const d = (await docs(p)).a;
  ok(d && d.fotos[0].id === d.versiones.recorte.id && /^data:image\/jpeg/.test(d.fotos[0].mini), "y se cambia de una a otra (la miniatura se hace sola)");
  sinErrores(p);
  await p.context().close();
}

// ---------- (8) Con el puente de antes ----------
async function deAntes(browser, base) {
  console.log("\nCon el puente de antes (o sin él), como antes");
  const est = puenteFalso({ version: 12, fotos: undefined });
  const p = await abrir(browser, base, { est, seed: { [COL]: { a: ROPERO.a } } });
  await ponerFotos(p);
  ok(!(await txt(p, "#ro-fotos")) && (await p.$$("#ro-lista .ro-cat-p.es-foto")).length === 1, "sin avisos de fotos; el catálogo, con tus fotos como son");
  await ir(p, "ropa-prenda/a");
  ok(!(await txt(p, "#rop-fotos")), "la ficha, sin opciones de foto");
  await ir(p, "ropa");
  await abrirMas(p);
  ok(!(await p.$("[data-ro-puesto]")), "el +, sin «¿Qué llevo puesto?»");
  await elegirFotos(p, 1);
  await formulario(p);
  await p.waitForTimeout(300);
  ok(!(await txt(p, enHoja("[data-ro-foto-estado]"))) && !est.de("/recortar").length, "y agregar, igual que siempre");
  sinErrores(p);
  await p.context().close();
}

(async () => {
  const srv = await servidor();
  const base = `http://localhost:${srv.address().port}`;
  const browser = await chromium.launch();
  const partes = { nueva, antesDeTiempo, ficha, todas, ajustes, catalogo, letras, copia, deAntes };
  const una = process.env.PARTE;
  for (const [n, f] of Object.entries(partes)) if (!una || una === n) await f(browser, base);
  await terminar(browser, srv);
})();
