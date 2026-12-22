// Pruebas de pantalla de los nombres de tu ropa (D-181; docs/ROPA.md): "Jean
// Azul Gap" en vez de "Jean azul", con un puente de mentira.
// (1) Los nombres: en las tarjetas, el catálogo, la ficha, el buscador de Ropa
// y el de Manolo; ninguno se repite. (2) Poner las marcas: el renglón del
// ropero, una por una (de un toque, escribiendo, "No tiene marca", "Saltar",
// "La anterior"), lo que queda guardado, desde la ficha y al editar. (3) Con tu
// estilista: el ejemplo con una prenda tuya, y a la IA le llega el nombre de
// cada una (en "¿Qué me pongo?", al conversar y en "¿Qué llevo puesto?" va
// igual). (4) A 320 px, en oscuro y en claro.
// Uso: node scripts/e2e/ropa-nombres.js [carpeta-para-capturas] (PARTE=marcas)
const { chromium, servidor, abrir: abrirBase, ok, captura: capturar, terminar, auditarContraste } = require("./comun.js");

const CAPTURAS = process.argv[2] || null;
const captura = (p, n) => capturar(p, CAPTURAS, n);
const ZONA = "America/La_Paz", FECHA = "2026-12-22T09:00:00-04:00";
const PUENTE = "https://puente.prueba";
const txt = (p, sel) => p.$eval(sel, el => el.innerText.replace(/\s+/g, " ").trim()).catch(() => "");
const todos = (p, sel) => p.$$eval(sel, els => els.map(e => e.innerText.replace(/\s+/g, " ").trim()));
const col = (p, c) => p.evaluate(x => Object.fromEntries(window.__fakeStore.colMap(`users/test/${x}`)), c);
const visible = (p, sel) => p.evaluate(s => { const el = document.querySelector(s); return !!el && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== "hidden"; }, sel);   // de una vez: la pantalla se puede volver a pintar
const toast = p => txt(p, "#ro-toast .undo-toast-msg");
const sinErrores = p => ok(!p.errores.length, `sin errores de página${p.errores.length ? `: ${p.errores[0]}` : ""}`);
const ir = async (p, h) => { await p.evaluate(x => { location.hash = x; }, h); await p.waitForTimeout(350); };
const H = s => `.ro-hoja-marcas ${s}`;

// ---------- Un ropero ----------
const COLOR = { negro: "#151515", blanco: "#f4f4f2", "azul-jean": "#4f6f9a", celeste: "#8fc3ea", rojo: "#c43a31", "verde-oliva": "#6b7134" };
const mini = c => "data:image/svg+xml," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 90 90"><rect width="90" height="90" fill="#fff"/><rect x="25" y="12" width="40" height="66" fill="${COLOR[c]}"/></svg>`);
const prenda = (grupo, tipo, color, k, extra) => Object.assign({ v: 1, grupo, tipo, colores: [{ id: color }], estampado: "liso", tela: "", estilo: ["casual"], clima: ["templado"], formalidad: 2, marca: "", notas: "", estado: "activa", creado: 1000 + k, fotos: [{ id: `f${k}`, mini: mini(color), ancho: 900, alto: 900 }] }, extra);
const ROPERO = {
  j1: prenda("abajo", "Jean", "azul-jean", 1, { marca: "GAP", corte: "recto" }), j2: prenda("abajo", "Jean", "azul-jean", 2, { marca: "gap", corte: "ancho" }), j3: prenda("abajo", "Jean", "azul-jean", 3, { marca: "levis" }),
  j4: prenda("abajo", "Jean", "celeste", 4), j5: prenda("abajo", "Jean", "celeste", 5), pol: prenda("arriba", "Polera con cuello", "blanco", 6, { marca: "h y m" }),
  zap: prenda("zapatos", "Zapatillas", "negro", 7, { marca: "nike" }), cha: prenda("abrigos", "Chamarra", "verde-oliva", 8, { estado: "lavar" }), vieja: prenda("abajo", "Jean", "azul-jean", 9, { marca: "gap", estado: "fuera" })
};

// ---------- Un puente de mentira ----------
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "Authorization, Content-Type", "Access-Control-Allow-Methods": "GET, POST, OPTIONS" };
function puenteFalso() {
  const est = { pedidos: [] };
  est.rutas = async ctx => {
    await ctx.route(/open-meteo\.com/, r => r.abort());
    await ctx.route(`${PUENTE}/**`, async route => {
      const q = route.request(), ruta = new URL(q.url()).pathname;
      if (q.method() === "OPTIONS") return route.fulfill({ status: 204, headers: CORS });
      const json = c => route.fulfill({ status: 200, headers: CORS, contentType: "application/json", body: JSON.stringify(c) }), gasto = { mes: "2026-12", usd: 1, tope: 8, veces: 9 };
      if (ruta === "/quien") return json({ permitido: true, uid: "test", lista: true, version: 14, gasto, fotos: null });
      est.pedidos.push({ ruta, cuerpo: q.postDataJSON() });
      const uno = { nombre: "Con tu jean", prendas: ["pol", "j1", "zap"], porque: "El Jean Azul Gap Recto con la polera blanca, limpio.", capas: "" };
      if (ruta === "/outfits") return json({ outfits: [uno], nota: "", gasto });
      if (ruta === "/charla") return json({ respuesta: "Con tu Jean Azul Gap Recto, va así:", outfits: [uno], faltan: [], recordar: [], gasto });
      return json({});
    });
  };
  return est;
}
async function abrir(browser, base, o) {
  const x = o || {};
  const estado = Object.assign({ __SEED__: { "users/test/ropa": x.ropero || ROPERO }, "manolo.ropa.vista": JSON.stringify({ modo: x.modo || "tarjetas" }) }, x.puente ? { "manolo.puente": PUENTE } : {}, x.estado || {});
  const p = await abrirBase(browser, base, estado, { hash: x.hash || "#ropa", zona: ZONA, fecha: FECHA, ancho: x.ancho || 390, esquema: x.esquema, rutas: x.puente ? x.puente.rutas : async ctx => { await ctx.route(/open-meteo\.com/, r => r.abort()); } });
  p.setDefaultTimeout(8000);
  await p.waitForTimeout(200);
  return p;
}

async function nombres(browser, base) {
  console.log("\nLos nombres: qué es, su color y su marca");
  const p = await abrir(browser, base);
  const xs = await todos(p, ".ro-card-t");
  ok(xs.join(" | ") === "Chamarra Verde Oliva | Zapatillas Negras Nike | Polera con Cuello Blanca H&M | Jean Celeste 2 | Jean Celeste | Jean Azul Levi's | Jean Azul Gap Ancho | Jean Azul Gap Recto", `en las tarjetas (${xs.join(" | ")})`);
  ok(new Set(xs).size === xs.length, "ninguno se repite");
  await p.fill("#ro-q", "jean azul gap");
  await p.waitForTimeout(250);
  ok((await todos(p, ".ro-card-t")).join(" | ") === "Jean Azul Gap Ancho | Jean Azul Gap Recto", "buscar «jean azul gap» encuentra los dos");
  await p.fill("#ro-q", "");
  await p.waitForTimeout(250);
  await captura(p, "nombres-tarjetas.png");
  await ir(p, "ropa-prenda/j1");
  ok(await txt(p, "#rop-app h1") === "Jean Azul Gap Recto", "la ficha");
  ok(/Marca Gap/.test(await txt(p, ".ro-datos")), "y la marca, bien escrita (la escribiste «GAP»)");
  ok((await col(p, "ropa")).j1.marca === "GAP", "sin tocar lo que guardaste");
  await ir(p, "ropa-prenda/vieja");
  ok(await txt(p, "#rop-app h1") === "Jean Azul Gap", "la que ya no tienes no le cambia el nombre a las otras");
  // El catálogo: cada una dice su nombre a quien no ve las fotos.
  await ir(p, "ropa");
  await p.click('[data-ro-modo="catalogo"]');
  await p.waitForTimeout(250);
  ok(await p.$eval('a[href="#ropa-prenda/j2"]', a => a.getAttribute("aria-label")) === "Jean Azul Gap Ancho, sin usar", "en el catálogo, para el lector de pantalla");
  // El buscador de Manolo.
  const r = await p.evaluate(() => window.BuscarFuentes.cosas().filter(x => x.grupo === "Ropa").map(x => `${x.titulo} · ${x.sub}`));
  ok(r.includes("Jean Azul Gap Recto · Abajo") && r.includes("Jean Azul Gap · Abajo · Ya no la tienes"), `el buscador de Manolo, igual (${r.slice(0, 3).join(" | ")})`);
  sinErrores(p);
  await p.context().close();
}

async function marcas(browser, base) {
  console.log("\nPoner las marcas, una por una");
  const p = await abrir(browser, base);
  const aviso = await txt(p, "#ro-marcas");
  ok(/^A 3 prendas les falta la marca Ponla y se llama, por ejemplo, «Jean Celeste Gap»$/.test(aviso), `el renglón del ropero (${aviso})`);
  await p.click('[data-rma="abrir"]');
  await p.waitForSelector(H(".rma"));
  await p.waitForTimeout(300);
  ok(await txt(p, H("[data-rma-n]")) === "1 de 3" && await txt(p, H("[data-rma-nombre]")) === "Jean Celeste", "la primera, con su foto y su nombre");
  ok(await visible(p, H(".rma-foto img")), "se ve su foto");
  const chips = await todos(p, H("[data-rma-m]"));
  ok(chips[0] === "Gap" && chips[1] === "Levi's" && chips.length === 8, `las marcas que ya usas en ese grupo, primero (${chips.join(", ")})`);
  ok(await p.$eval(H("[data-rma-ok]"), b => b.disabled), "sin marca, no se guarda nada");
  ok(!await visible(p, H('[data-rma-h="ant"]')), "la primera no tiene «La anterior»");
  await captura(p, "nombres-marca.png");
  await p.click(H('[data-rma-m="Gap"]'));
  await p.waitForTimeout(200);
  ok((await col(p, "ropa")).j5.marca === "Gap" && await txt(p, H("[data-rma-n]")) === "2 de 3", "de un toque: guardada y a la siguiente");
  // Escribiendo.
  await p.fill(H("[name=marca]"), "tommy");
  await p.waitForTimeout(150);
  ok((await todos(p, H("[data-rma-m]"))).join() === "Tommy Hilfiger" && await txt(p, H("[data-rma-nombre]")) === "Jean Celeste Tommy", "al escribir, sugiere y muestra cómo se va a llamar");
  await p.fill(H("[name=marca]"), "ZARA");
  await p.press(H("[name=marca]"), "Enter");
  await p.waitForTimeout(200);
  ok((await col(p, "ropa")).j4.marca === "Zara", "con Enter, bien escrita («ZARA» → Zara)");
  ok(await txt(p, H("[data-rma-nombre]")) === "Chamarra Verde Oliva" && await p.evaluate(() => document.activeElement && document.activeElement.name === "marca"), "la siguiente (también la que está para lavar), y el teclado sigue abierto");
  await p.click(H('[data-rma-h="ant"]'));
  await p.waitForTimeout(150);
  ok(await p.inputValue(H("[name=marca]")) === "Zara" && await txt(p, H("[data-rma-n]")) === "2 de 3", "«La anterior»: con lo que le pusiste");
  await p.click(H('[data-rma-h="saltar"]'));
  await p.waitForTimeout(150);
  await p.click(H('[data-rma-h="no"]'));
  await p.waitForTimeout(500);
  const cha = (await col(p, "ropa")).cha;
  ok(cha.sinMarca === true && !cha.marca, "«No tiene marca»: queda dicho, no se vuelve a preguntar");
  ok(await toast(p) === "Listo: 2 marcas puestas." && !await visible(p, H(".rma")), "al terminar, cuántas pusiste");
  ok(!await visible(p, "#ro-marcas .rma-aviso"), "y el renglón ya no aparece");
  const xs = await todos(p, ".ro-card-t");
  ok(xs.includes("Jean Celeste Gap") && xs.includes("Jean Celeste Zara"), `los nombres, al momento (${xs.join(" | ")})`);
  // Desde la ficha: la que dijiste que no tiene, si te acuerdas.
  await ir(p, "ropa-prenda/cha");
  await p.click('[data-rop="marca"]');
  await p.waitForSelector(H(".rma"));
  await p.waitForTimeout(250);
  ok(!await visible(p, H(".rma-avance")) && !await visible(p, H('[data-rma-h="saltar"]')), "desde la ficha: solo esa");
  await p.fill(H("[name=marca]"), "columbia");
  await p.click(H("[data-rma-ok]"));
  await p.waitForTimeout(500);
  const c2 = (await col(p, "ropa")).cha;
  ok(c2.marca === "Columbia" && c2.sinMarca === undefined && await txt(p, "#rop-app h1") === "Chamarra Verde Oliva Columbia", "su nombre cambia ahí mismo");
  ok(await toast(p) === "Listo: ahora se llama Chamarra Verde Oliva Columbia." && !await p.$('[data-rop="marca"]'), "lo dice, y ya no ofrece ponerla");
  sinErrores(p);
  await p.context().close();
  // Ocultar el renglón: no vuelve hasta que haya más sin marca.
  const q = await abrir(browser, base);
  await q.click('[data-rma="ocultar"]');
  await q.waitForTimeout(200);
  ok(!await visible(q, "#ro-marcas .rma-aviso"), "el ✕ lo oculta");
  await q.reload();
  await q.waitForTimeout(700);
  ok(!await visible(q, "#ro-marcas .rma-aviso"), "y sigue oculto al volver");
  await q.evaluate(() => window.RopaDatos.guardar(null, { grupo: "arriba", tipo: "Camisa", colores: [{ id: "blanco" }], fotos: [] }));
  await q.waitForTimeout(400);
  ok(/^A 4 prendas les falta la marca/.test(await txt(q, "#ro-marcas")), "con otra prenda sin marca, se ofrece de nuevo");
  // Al editar: la marca con sugerencias.
  await ir(q, "ropa-prenda/j4");
  await q.click('[data-rop="editar"]');
  await q.waitForSelector('.ro-hoja-form [name="marca"]');
  ok(await q.$eval('.ro-hoja-form [name="marca"]', i => i.list && i.list.options.length > 50 && i.list.options[0].value === "Gap"), "en el formulario, las tuyas primero y las conocidas");
  sinErrores(q);
  await q.context().close();
}

async function estilista(browser, base) {
  console.log("\nCon tu estilista: «Haz outfits con el Jean Azul Gap»");
  const pu = puenteFalso();
  const p = await abrir(browser, base, { puente: pu, hash: "#ropa-outfits" });
  await p.waitForSelector("#rof-pide");
  ok(/Por ejemplo: «Haz outfits con el Jean Azul Levi's»\./.test(await txt(p, ".roe-pide-label")), `el ejemplo es con una prenda tuya (${await txt(p, ".roe-pide-label")})`);
  await p.click(".rof-armar");
  await p.waitForSelector(".rof-op");
  const o = pu.pedidos.find(x => x.ruta === "/outfits").cuerpo;
  ok(o.ropero.find(x => x.id === "j1").nombre === "Jean Azul Gap Recto" && o.ropero.find(x => x.id === "pol").nombre === "Polera con Cuello Blanca H&M", "en «¿Qué me pongo?», a la IA le llega el nombre de cada una");
  ok(/Polera con Cuello Blanca H&M · Jean Azul Gap Recto · Zapatillas Negras Nike/.test(await txt(p, ".rof-op")), "y las opciones los muestran");
  await p.fill("#rof-pide", "Haz outfits con el jean azul gap recto");
  await p.press("#rof-pide", "Enter");
  await p.waitForSelector(".roe-m.is-ia .rof-op");
  const c = pu.pedidos.find(x => x.ruta === "/charla").cuerpo;
  ok(c.mensaje === "Haz outfits con el jean azul gap recto" && c.ropero.find(x => x.id === "j1").nombre === "Jean Azul Gap Recto" && c.ropero.find(x => x.id === "cha").lavar === true, "al conversar, también (con lo que está para lavar)");
  ok(!c.ropero.some(x => x.id === "vieja") && !c.personas, "sin la que ya no tienes (y sin personas, porque no agregaste ninguna)");
  await captura(p, "nombres-estilista.png");
  // En una conversación nueva, los ejemplos para tocar.
  await p.click('[data-roe="nueva"]');
  await p.waitForTimeout(250);
  ok((await todos(p, ".roe-ejemplo"))[0] === "Haz outfits con el Jean Azul Levi's", "el primer ejemplo para tocar, con tu prenda");
  sinErrores(p);
  await p.context().close();
}

async function chico(browser, base) {
  await Promise.all(["dark", "light"].map(async esquema => {
    const p = await abrir(browser, base, { ancho: 320, esquema });
    const sobra = async (q, donde) => ok(await q.evaluate(() => document.documentElement.scrollWidth - innerWidth) <= 0, `320 px, ${esquema}: ${donde}, sin desbordar`);
    await sobra(p, "las tarjetas");
    await p.click('[data-rma="abrir"]');
    await p.waitForSelector(H(".rma"));
    await p.waitForTimeout(350);
    await sobra(p, "poner la marca");
    const chicos = await p.$$eval(H("button, input"), els => els.filter(e => e.getClientRects().length).map(e => ({ t: e.innerText || e.name, h: e.getBoundingClientRect().height })).filter(x => x.h < 43.5).map(x => x.t));
    ok(!chicos.length, `320 px, ${esquema}: todo se puede tocar (44 px)${chicos.length ? `: ${chicos.join(", ")}` : ""}`);
    const malos = await p.evaluate(auditarContraste);
    ok(!malos.length, `320 px, ${esquema}: contraste${malos.length ? `: ${JSON.stringify(malos.slice(0, 3))}` : ""}`);
    await captura(p, `nombres-marca-320-${esquema}.png`);
    sinErrores(p);
    await p.context().close();
  }));
}

(async () => {
  const srv = await servidor();
  const base = `http://localhost:${srv.address().port}`;
  const browser = await chromium.launch();
  const partes = { nombres, marcas, estilista, chico };
  const una = process.env.PARTE;
  for (const [n, f] of Object.entries(partes)) if (!una || una === n) await f(browser, base);
  await terminar(browser, srv);
})();
