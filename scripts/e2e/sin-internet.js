// Sin internet (QA 2026-11, D-119): con el service worker de verdad, la app
// se guarda en el teléfono y, en modo avión, abren Inicio, Finanzas (el
// disponible por día), Lugares, la copia de seguridad y Ropa (tu ropero, Tus
// números y Outfits con tu ropa, sin el clima; D-152) y las Fotos de progreso
// (agregar y verlas; D-190) y los videos de Movilidad (D-193). Los datos de prueba
// los da el Firebase falso, servido en lugar de vendor/firebase (las demás
// pruebas bloquean el service worker y lo inyectan con rutas).
// Uso: node scripts/e2e/sin-internet.js
const fs = require("node:fs");
const path = require("node:path");
const http = require("node:http");
const { chromium, ok, terminar } = require("./comun.js");
const { maniqui, conFecha } = require("./ej-fotos-semilla.js");

const RAIZ = path.join(__dirname, "..", "..");
const FAKE = fs.readFileSync(path.join(__dirname, "fake-firebase.js"), "utf8");
const VERSION = /const VERSION = "([^"]+)"/.exec(fs.readFileSync(path.join(RAIZ, "sw.js"), "utf8"))[1];
const TIPOS = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".webp": "image/webp", ".mp4": "video/mp4" };
const SEED = {
  "users/test/finanzas": {
    i1: { date: "2026-11-01", type: "ingreso", category: "salario", payment: "debito", amount: 3000, montoCent: 300000, createdAt: 1 },
    g1: { date: "2026-11-03", type: "gasto", category: "comida", payment: "debito", amount: 120, montoCent: 12000, createdAt: 2 }
  },
  "users/test/lugares": {
    l1: { v: 1, nombre: "Doña Rosa", estado: "visitado", calificacion: 5, volveria: "si", tipo: "restaurante", platos: {}, visitas: {}, fotos: [], etiquetas: [], creado: 1, actualizado: 1 }
  },
  // Ropa: un ropero chico (con sus miniaturas) y lo que te pusiste.
  "users/test/ropa": Object.fromEntries([["r1", "arriba", "Polera", "blanco", "#f4f4f2"], ["r2", "abajo", "Jean", "azul-jean", "#4f6f9a"], ["r3", "zapatos", "Zapatillas", "blanco", "#f4f4f2"], ["r4", "abrigos", "Chamarra", "verde-oliva", "#6b7134"]]
    .map(([id, grupo, tipo, color, hex], k) => [id, { v: 1, grupo, tipo, colores: [{ id: color }], estampado: "liso", clima: ["frio", "templado"], formalidad: 2, estado: "activa", creado: Date.parse("2026-10-01T12:00:00Z") + k,
      fotos: [{ id: "f-" + id, mini: "data:image/svg+xml," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="#e9e4da"/><path d="M30 20h40l12 16-8 5-2 45H28l-2-45-8-5Z" fill="' + hex + '"/></svg>'), ancho: 900, alto: 1200 }] }])),
  "users/test/ropa_usos": { "2026-11-10": { prendas: ["r1", "r2", "r3"], actualizado: 1 } }
};

function servidor() {
  return new Promise(res => {
    const srv = http.createServer((req, resp) => {
      const ruta = decodeURIComponent(req.url.split("?")[0]);
      if (/firebase-10\.7\.1\/firebase-app-compat\.js$/.test(ruta)) { resp.writeHead(200, { "Content-Type": "text/javascript" }); resp.end(FAKE); return; }
      if (/firebase-10\.7\.1\//.test(ruta)) { resp.writeHead(200, { "Content-Type": "text/javascript" }); resp.end(""); return; }
      const archivo = path.join(RAIZ, ruta === "/" ? "index.html" : ruta);
      if (!archivo.startsWith(RAIZ) || !fs.existsSync(archivo) || fs.statSync(archivo).isDirectory()) { resp.writeHead(404); resp.end(); return; }
      resp.writeHead(200, { "Content-Type": TIPOS[path.extname(archivo)] || "application/octet-stream" });
      fs.createReadStream(archivo).pipe(resp);
    }).listen(0, () => res(srv));
  });
}
const txt = (p, sel) => p.$eval(sel, el => el.innerText.replace(/\s+/g, " ").trim()).catch(() => "");

(async () => {
  const srv = await servidor();
  const base = `http://localhost:${srv.address().port}`;
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ serviceWorkers: "allow", viewport: { width: 375, height: 812 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, timezoneId: "America/La_Paz" });
  await ctx.route(/gstatic|googleapis/, r => r.abort());
  await ctx.addInitScript(seed => {
    if (localStorage.getItem("__INIT__")) return;
    localStorage.setItem("__INIT__", "1");
    localStorage.setItem("__SEED__", JSON.stringify(seed));
    localStorage.setItem("manolo.puente", "ninguno");   // sin el puente de verdad (D-153)
  }, SEED);
  const p = await ctx.newPage();
  const errores = [];
  p.on("pageerror", e => errores.push(e.message));
  await p.goto(`${base}/index.html#inicio`);

  console.log("\nLa app se guarda en el teléfono");
  const activo = await p.evaluate(() => Promise.race([navigator.serviceWorker.ready.then(r => !!r.active), new Promise(res => setTimeout(() => res(false), 20000))]));
  ok(activo, "el service worker queda activo");
  const claves = await p.evaluate(async v => (await (await caches.open(`manolo-app-${v}`)).keys()).map(r => new URL(r.url).pathname), VERSION);
  // D-127: los módulos y estilos van en dos paquetes (con Lugares, la copia
  // de seguridad y el disponible por día adentro).
  const nuevos = ["/js/app.paquete.js", "/css/app.paquete.css", "/js/tema.js", "/css/tema-claro.css", "/js/biblia-buscar-worker.js", "/js/biblia-motor.js", "/js/biblia-texto.js"];
  const faltan = nuevos.filter(f => !claves.some(k => k.endsWith(f)));
  ok(!faltan.length, `guarda la app en sus paquetes, el modo claro y la búsqueda de la Biblia${faltan.length ? ` (faltan ${faltan.join(", ")})` : ""}`);
  const paquete = fs.readFileSync(path.join(RAIZ, "js/app.paquete.js"), "utf8");
  ok(["js/finanzas/diario.js", "js/lugares.js", "js/respaldo.js"].every(f => paquete.includes(`["${f}",`)), "el paquete trae el disponible por día, Lugares y la copia de seguridad");

  // Los videos de Movilidad (D-193): no van con la app; se guardan al entrar a Entrenamiento.
  const videos = () => p.evaluate(async () => (await caches.has("manolo-videos")) ? (await (await caches.open("manolo-videos")).keys()).length : 0);
  ok((await videos()) === 0 && !claves.some(k => k.includes("/img/movilidad/")), "los videos de Movilidad no se bajan con la app");
  await p.reload();
  await p.evaluate(() => { location.hash = "gimnasio"; });
  for (let k = 0; k < 80 && (await videos()) < 22; k++) await p.waitForTimeout(150);
  ok((await videos()) === 22, `al entrar a Entrenamiento quedan guardados los 11, con sus fotos (${await videos()})`);
  await p.evaluate(() => { location.hash = "inicio"; });

  console.log("\nEn modo avión");
  await ctx.setOffline(true);
  await p.reload();
  await p.waitForTimeout(1500);
  ok(await p.isVisible("#panel-inicio") && (await p.$$(".card-grid-home .card")).length === 12, "Inicio abre con sus 12 tarjetas (con Perfumes, D-169; Movilidad está en Entrenamiento, D-192)");
  await p.click('a.card[href="#lugares"]');
  await p.waitForTimeout(700);
  ok(/Doña Rosa/.test(await txt(p, "#lug-lista")), "Lugares abre con tus lugares");
  await p.click('a.card[href="#inicio"], #panel-lugares .back-link');
  await p.waitForTimeout(500);
  await p.click("#respaldo-abrir");
  await p.waitForTimeout(500);
  await p.click('[data-rsp="preparar"]');
  const guardar = await p.waitForSelector('[data-rsp="guardar"]', { timeout: 8000 }).catch(() => null);
  ok(!!guardar, "la copia de seguridad se prepara sin internet");
  await p.click(".rsp-hoja .budget-sheet-close");
  await p.waitForTimeout(400);
  await p.goto(`${base}/index.html#finanzas`).catch(() => {});
  await p.waitForTimeout(1500);
  ok(/por día/i.test(await txt(p, "#panel-finanzas")), "Finanzas muestra el disponible por día");
  // Ropa (D-152): tu ropero funciona igual; Outfits arma con tu ropa sin el clima.
  await p.evaluate(() => { location.hash = "ropa"; });
  await p.waitForTimeout(900);
  ok(/Jeans 1/.test(await txt(p, "#ro-lista")) && (await p.$$("#ro-lista .ro-cat-p")).length === 4 && /4 prendas/.test(await txt(p, "#ro-resumen")), "Ropa abre tu ropero");
  await p.evaluate(() => { location.hash = "ropa-numeros"; });
  await p.waitForTimeout(600);
  ok(/^4 prendas/.test(await txt(p, "#rn-app .rn-cifras")), "y tus números");
  await p.evaluate(() => { location.hash = "ropa-outfits"; });
  await p.waitForTimeout(900);
  ok(/Sin internet: no tengo el clima de hoy\. Igual puedo armar tus outfits\./.test(await txt(p, "#rof-app")), "Outfits: dice que no tiene el clima");
  await p.click('#rof-app [data-rof="armar"]').catch(() => {});
  await p.waitForSelector("#rof-app .rof-op", { timeout: 6000 }).catch(() => {});
  ok((await p.$$("#rof-app .rof-op")).length >= 1, "y arma igual, con tu ropa");
  // Fotos de progreso (D-190): sus dos archivos aparte también están guardados.
  await p.evaluate(() => { location.hash = "ej-fotos"; });
  await p.waitForTimeout(700);
  await p.click("[data-pfo-agregar]");
  await p.waitForSelector(".pfo-agregar:not([hidden]) [data-pfo-archivos]", { state: "attached", timeout: 6000 }).catch(() => {});
  await p.setInputFiles("[data-pfo-archivos]", [{ name: "a.jpg", mimeType: "image/jpeg", buffer: conFecha(await p.evaluate(maniqui, { pose: "frente" }), "2026:11:05 08:00:00") }]);
  await p.waitForSelector(".pfo-form [type=submit]", { timeout: 8000 }).catch(() => {});
  await p.click(".pfo-form [type=submit]").catch(() => {});
  await p.waitForSelector("[data-pfo-ver]", { timeout: 6000 }).catch(() => {});
  await p.click("[data-pfo-ver]").catch(() => {});
  await p.waitForTimeout(600);
  ok(await txt(p, ".pfo-ver [data-titulo]") === "5 nov 2026" && await p.$eval(".pfo-ver [data-foto] img", i => i.src.startsWith("blob:")).catch(() => false), "Fotos de progreso: se agregan y se ven en grande");
  await p.keyboard.press("Escape");
  // Movilidad (D-193): la rutina con sus videos, sin señal.
  await p.evaluate(() => { location.hash = "movilidad"; });
  await p.waitForTimeout(600);
  await p.click('#mov-app [data-mov-rutina="despues-de-correr"]').catch(() => {});
  await p.waitForTimeout(500);
  ok((await p.$$eval(".mov-hoja .mov-mini > img", is => is.filter(i => i.naturalWidth > 0).length)) === 5, "Movilidad: la lista con sus fotos");
  await p.click("[data-mov-empezar]").catch(() => {});
  const anda = await p.waitForFunction(() => { const v = document.querySelector(".mov-guia .is-viva video"); return v && !v.paused && v.currentTime > 0.3 && v.videoWidth === 720; }, null, { timeout: 8000 }).then(() => true).catch(() => false);
  ok(anda, "y el video del primer movimiento anda sin internet");
  // El iPhone pide los videos por partes: el service worker se las da de la copia.
  const parte = await p.evaluate(async () => { const r = await fetch("img/movilidad/gato-vaca.mp4?v=" + MovilidadVideos.VERSION, { headers: { Range: "bytes=4-7" } }); return [r.status, r.headers.get("Content-Range"), await r.text()]; });
  ok(parte[0] === 206 && /^bytes 4-7\/\d{6}$/.test(parte[1]) && parte[2] === "ftyp", `por partes también (${parte.join(" · ")})`);
  const directo = await p.evaluate(() => new Promise(res => { const v = document.createElement("video"); v.muted = true; v.oncanplay = () => res(v.videoWidth); v.onerror = () => res(-1); setTimeout(() => res(0), 6000); v.src = "img/movilidad/gato-vaca.mp4?v=" + MovilidadVideos.VERSION; }));
  ok(directo === 720, "y por su dirección, sin pasar por la memoria");
  p.once("dialog", d => d.accept());
  await p.click('.mov-guia [data-mov="salir"]').catch(() => {});
  await p.waitForTimeout(300);
  // El Worker de la búsqueda de la Biblia carga sus dos archivos sin internet
  // (sin libros pedidos: solo prueba que arranca).
  const bus = await p.evaluate(() => new Promise(res => {
    const w = new Worker("js/biblia-buscar-worker.js");
    const scripts = ["biblia-motor.js", "biblia-texto.js"].map(n => new URL(`js/${n}`, location.href).href);
    w.onmessage = e => { res(e.data); w.terminate(); };
    w.onerror = e => res({ tipo: "error", mensaje: e.message || "no arrancó" });
    w.postMessage({ tipo: "buscar", id: 1, q: "luz", libros: [], max: 5, scripts, urls: {}, cache: "manolo-biblia" });
    setTimeout(() => res({ tipo: "error", mensaje: "sin respuesta" }), 8000);
  }));
  ok(bus.tipo === "resultado", `la búsqueda de la Biblia arranca sin internet${bus.tipo === "resultado" ? "" : ` (${bus.mensaje})`}`);
  ok(!errores.length, `sin errores de página${errores.length ? ` (${errores[0]})` : ""}`);
  await ctx.setOffline(false);
  await terminar(browser, srv);
})();
