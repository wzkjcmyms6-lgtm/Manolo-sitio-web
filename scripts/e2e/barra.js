// La barra de abajo de cada sección (D-191): el vidrio que marca dónde estás va
// centrado en su pestaña y cubre todo el nombre, los nombres no se tocan y nada
// se sale. Mide cada pestaña de cada barra a 402, 375 y 320 px.
// Uso: node scripts/e2e/barra.js [carpeta-para-capturas]
const { chromium, servidor, abrir, ok, captura: capturar, terminar } = require("./comun.js");

const CAPTURAS = process.argv[2] || null;
const SEED = { __SEED__: { "users/test/meta": { rangos_snapshot: {} } } };
const pagina = (b, base, o) => abrir(b, base, SEED, Object.assign({ hash: "#ej-feed", alto: 700, zona: "America/La_Paz", esquema: "light", fecha: "2026-12-27T17:18:00-04:00" }, o));

// Lo que se ve de la pestaña en la que estás: cuánto se corre el vidrio de su
// ícono, cuánto sobra a cada lado del nombre y si algo se sale o se toca.
const medir = p => p.evaluate(() => {
  const caja = e => e.getBoundingClientRect(), nav = document.getElementById("bottom-nav-links"), a = nav.querySelector("a.active");
  const v = caja(nav.querySelector(".tab-glass")), i = caja(a.querySelector(".icon")), t = caja(a.querySelector(".tab-t")), n = caja(nav);
  const nombres = [...nav.querySelectorAll(".tab-t")].map(caja), partes = [...nav.querySelectorAll(":scope > a, :scope > button")].map(e => caja(e).width);
  return {
    nombre: a.textContent.trim(), corrido: Math.abs(v.left + v.width / 2 - i.left - i.width / 2), aire: Math.min(t.left - v.left, v.right - t.right),
    dentro: v.left >= n.left + 1 && v.right <= n.right - 1 && v.top >= n.top && v.bottom <= n.bottom,
    juntos: Math.min(...nombres.slice(1).map((x, k) => x.left - nombres[k].right)), parejas: Math.max(...partes) - Math.min(...partes) < 1,
    bordes: nombres[0].left >= n.left + 2 && nombres[nombres.length - 1].right <= n.right - 2
  };
});

(async () => {
  const srv = await servidor(), base = `http://localhost:${srv.address().port}`, b = await chromium.launch();

  // Cada pestaña de cada barra (sin animación: se mide al toque).
  await Promise.all([402, 375, 320].map(async ancho => {
    const p = await pagina(b, base, { ancho, menosMovimiento: true });
    const barras = await p.evaluate(() => Object.fromEntries(Object.keys(TAB_BARS).map(g => [g, TAB_BARS[g].filter(t => t.hash).map(t => t.hash)])));
    for (const [barra, hashes] of Object.entries(barras)) {
      const malas = [];
      for (const h of hashes) {
        await p.evaluate(x => { location.hash = x; }, h);
        await p.waitForTimeout(90);
        const m = await medir(p), mal = [];
        if (m.corrido > 1) mal.push(`corrido ${m.corrido.toFixed(1)} px`);
        if (m.aire < 0) mal.push(`corta el nombre (${m.aire.toFixed(1)} px)`);
        if (!m.dentro) mal.push("se sale de la barra");
        if (m.juntos < 2) mal.push(`nombres a ${m.juntos.toFixed(1)} px`);
        if (!m.parejas) mal.push("columnas disparejas");
        if (!m.bordes) mal.push("un nombre llega al borde");
        if (mal.length) malas.push(`${m.nombre}: ${mal.join(", ")}`);
      }
      ok(!malas.length, `${ancho} px, ${barra} (${hashes.length} pestañas): el vidrio va justo en cada una${malas.length ? ` — ${malas.join(" · ")}` : ""}`);
    }
    await p.context().close();
  }));

  // Con su animación, como en el teléfono: pasa por todas y se asienta.
  const p = await pagina(b, base, { ancho: 402, alto: 874 });
  for (const h of ["ejercicio", "ej-fotos", "ej-perfil", "ej-feed", "ejercicio"]) {
    await p.click(`#bottom-nav-links a[data-hash="${h}"]`);
    if (h !== "ej-fotos") await p.waitForTimeout(800);   // sin esperar a que termine: también tiene que quedar bien
  }
  let m = await medir(p);
  ok(m.nombre === "Entrenamiento" && m.corrido <= 1 && m.aire >= 5, `al tocar varias seguidas queda en la última, con el nombre completo adentro (${m.aire.toFixed(1)} px a cada lado)`);
  ok(!(await p.$(".tab-glass.lens")), "y deja de verse como lupa al llegar");
  await capturar(p, CAPTURAS, "barra-entrenamiento.png");
  // Girar el teléfono, o la barra que se esconde mientras entrenas y vuelve.
  await p.setViewportSize({ width: 700, height: 402 });
  await p.waitForTimeout(200);
  m = await medir(p);
  ok(m.corrido <= 1 && m.aire >= 5 && m.dentro, "al girar el teléfono se acomoda");
  await p.evaluate(() => { document.body.classList.add("gym-en-entreno"); location.hash = "#ej-rangos"; });
  await p.waitForTimeout(200);
  await p.setViewportSize({ width: 402, height: 874 });
  await p.evaluate(() => document.body.classList.remove("gym-en-entreno"));
  await p.waitForTimeout(250);
  m = await medir(p);
  ok(m.nombre === "Rangos" && m.corrido <= 1 && m.dentro, "y si la barra estaba escondida, al volver está en su lugar");
  await p.evaluate(() => { location.hash = "#inicio"; });
  await p.waitForTimeout(200);
  ok(!(await p.$("#bottom-nav-links .tab-glass")) && (await p.$$("#bottom-nav-links a")).length === 5, "en Inicio, la barra de siempre");
  await p.context().close();

  const pc = await pagina(b, base, { ancho: 1280, alto: 800 });
  await pc.evaluate(() => { location.hash = "#ejercicio"; });
  await pc.waitForTimeout(300);
  ok(!(await pc.isVisible("#bottom-nav-links")) && !pc.errores.length, "en la computadora no hay barra abajo, y sin errores");
  await terminar(b, srv);
})();
