// Pruebas de pantalla de "que Manolo abra más rápido" (D-177), con el año
// entero sembrado de scripts/e2e/wrapped.js:
// - Con la sesión de la última vez, abre directo en Inicio: el login no se ve
//   nunca; mientras se arma, "Manolo" al medio; la app aparece ya armada
//   (sin saltos), con el saludo de la última vez.
// - Sin sesión, el login como siempre; si la marca quedó pero la sesión no,
//   vuelve el login (y se borra la marca); al cerrar sesión, también.
// - Cada sección se dibuja al abrirla (no al abrir la app): Running, su
//   Progreso, Bici, Hábitos, Libros, la Biblia, Medir tiempos y Rangos.
// - El paquete va achicado: sin comentarios y con las mismas líneas.
// Uso: node scripts/e2e/velocidad.js
const fs = require("fs");
const path = require("path");
const { chromium, servidor, abrir, ok, terminar } = require("./comun.js");
const W = require("./wrapped.js");

const RAIZ = path.resolve(__dirname, "../..");
const BASE_O = { zona: "America/La_Paz", fecha: W.FECHA, hash: "#inicio" };
// Corre en la página antes que la app: mira en cada cuadro si se ve el login
// o la app; y cómo está todo justo antes de que Firebase confirme la sesión
// (el primer aviso de DOMContentLoaded, antes que el de js/auth.js).
function vigilar() {
  window.__vio = { login: false, app: false, saludo: null, cuadros: 0, antes: null };
  // Lo que se ve de verdad (con la sesión, #app-content se muestra por CSS
  // aunque tenga hidden; mientras se arma, está invisible).
  const seVe = el => { if (!el) return false; const c = getComputedStyle(el); return c.display !== "none" && c.visibility !== "hidden"; };
  document.addEventListener("DOMContentLoaded", () => {
    const h1 = document.getElementById("saludo-inicio");
    window.__vio.antes = { login: seVe(document.getElementById("login-screen")), app: seVe(document.getElementById("app-content")), saludo: h1 && h1.textContent,
      nombre: getComputedStyle(document.body, "::before").content };
  });
  const mirar = () => {
    const v = window.__vio;
    v.cuadros++;
    const login = document.getElementById("login-screen"), app = document.getElementById("app-content"), h1 = document.getElementById("saludo-inicio");
    if (seVe(login)) v.login = true;
    if (seVe(app)) { v.app = true; if (v.saludo === null && h1) v.saludo = h1.textContent; }
    if (v.cuadros < 400) requestAnimationFrame(mirar);
  };
  requestAnimationFrame(mirar);
}
const leer = (p, k) => p.evaluate(x => localStorage.getItem(x), k);

async function sesion(browser, base, seed) {
  console.log("\nAbrir directo en Inicio");
  // Con la marca de la última vez y la sesión de Firebase: nunca el login.
  let p = await abrir(browser, base, { __SEED__: seed, "manolo.sesion": "1", "manolo.saludo.texto": "Bienvenido, Prueba" }, Object.assign({ init: vigilar }, BASE_O));
  await p.waitForTimeout(1500);
  let v = await p.evaluate(() => window.__vio);
  ok(!v.login && v.app, `con la sesión de la última vez, el login no se ve nunca (${v.cuadros} cuadros mirados)`);
  ok(v.antes && !v.antes.login && !v.antes.app && /Manolo/.test(v.antes.nombre || ""), `mientras se arma: «Manolo» al medio, sin el login (${v.antes && v.antes.nombre})`);
  ok(v.antes && v.antes.saludo === "Bienvenido, Prueba" && await p.evaluate(() => document.documentElement.classList.contains("con-inicio")), `y la app aparece armada, con tu saludo de la última vez («${v.antes && v.antes.saludo}»)`);
  ok(await leer(p, "manolo.sesion") === "1", "la marca sigue (Firebase confirmó la sesión)");
  // Cerrar sesión: se borra la marca y el saludo guardado; vuelve el login.
  await p.click("#menu-toggle");
  await p.waitForTimeout(300);
  await p.click("#logout-btn");
  await p.waitForTimeout(1500);
  ok(await p.isVisible("#login-screen") && !(await leer(p, "manolo.sesion")) && !(await leer(p, "manolo.saludo.texto")), "al cerrar sesión: el login, sin la marca ni el saludo guardado");
  ok(!p.errores.length, `sin errores de página${p.errores.length ? `: ${p.errores[0]}` : ""}`);
  await p.context().close();

  // La marca quedó pero la sesión no (se venció): primero la app, después el login.
  p = await abrir(browser, base, { __SEED__: seed, __SESION__: "", "manolo.sesion": "1" }, Object.assign({ init: vigilar }, BASE_O));
  await p.waitForTimeout(1200);
  ok(await p.isVisible("#login-screen") && !(await p.isVisible("#app-content")) && !(await leer(p, "manolo.sesion")), "si la sesión se venció: el login (y se borra la marca)");
  ok(!(await p.evaluate(() => document.documentElement.classList.contains("con-sesion"))), "y la página ya no se muestra como con sesión");
  await p.context().close();

  // Sin marca (la primera vez): el login como siempre.
  p = await abrir(browser, base, { __SEED__: seed, __SESION__: "" }, Object.assign({ init: vigilar }, BASE_O));
  await p.waitForTimeout(800);
  v = await p.evaluate(() => window.__vio);
  ok(v.login && !v.app && v.antes && v.antes.login && !v.antes.app && await p.isVisible("#login-screen"), "sin la marca (la primera vez): el login, como siempre");
  await p.context().close();
}

async function alAbrir(browser, base, seed) {
  console.log("\nCada sección se dibuja al abrirla");
  const p = await abrir(browser, base, { __SEED__: seed, "manolo.sesion": "1" }, BASE_O);
  await p.waitForTimeout(2500);
  // En Inicio: Running y Hábitos todavía sin dibujar (no se ven).
  const antes = await p.evaluate(() => ({ feed: document.querySelectorAll("#rf-feed .rf-titulo").length, habitos: (document.getElementById("hb-lista") || {}).childElementCount || 0 }));
  ok(antes.feed === 0 && antes.habitos === 0, `en Inicio, Running y Hábitos no se dibujan (tarjetas: ${antes.feed}, hábitos: ${antes.habitos})`);
  const ir = async (hash, espera) => { await p.evaluate(h => { location.hash = h; }, hash); await p.waitForTimeout(espera || 500); };
  await ir("#running");
  ok(await p.$$eval("#rf-feed .rf-titulo", e => e.length) > 3, "Running: al entrar, tus carreras");
  await ir("#run-progreso");
  ok(/km/.test(await p.$eval('[data-dash-metrica="km"] strong', e => e.textContent).catch(() => "")), "su Progreso: el resumen de la semana");
  await ir("#bicicleta");
  ok(/km/.test(await p.$eval("#bf-feed", e => e.innerText).catch(() => "")), "Bici: tus rodadas");
  await ir("#habitos");
  ok(/Tomar agua/.test(await p.$eval("#hb-lista", e => e.innerText).catch(() => "")), "Hábitos: tu lista de hoy");
  await ir("#libros");
  ok(/Cien años de soledad/.test(await p.$eval("#lib-app", e => e.innerText).catch(() => "")), "Libros: tus libros");
  await ir("#biblia");
  const bib = await p.$eval("#bib-resumen", e => e.innerText).catch(() => "");
  ok(bib.length > 10 && !/Cargando/.test(bib), "la Biblia: tu resumen");
  await ir("#tiempos");
  ok((await p.$eval("#tmp-dias", e => e.innerText).catch(() => "")).length > 10, "Medir tiempos: tus días");
  await ir("#ej-rangos", 900);
  ok(await p.$$eval("#panel-ej-rangos .rk-card", e => e.length) > 0, "Rangos: tus rangos (se calculan al entrar)");
  // Volver a Inicio y a Running: sigue todo.
  await ir("#inicio");
  await ir("#running");
  ok(await p.$$eval("#rf-feed .rf-titulo", e => e.length) > 3, "al volver, Running sigue con tus carreras");
  ok(!p.errores.length, `sin errores de página${p.errores.length ? `: ${p.errores[0]}` : ""}`);
  await p.context().close();
}

function paquete() {
  console.log("\nEl paquete, achicado");
  const lista = JSON.parse(fs.readFileSync(path.join(RAIZ, "js/paquete.json"), "utf8")).js;
  const texto = fs.readFileSync(path.join(RAIZ, "js/app.paquete.js"), "utf8");
  // Los módulos van como [nombre, texto]: se leen sin correrlos.
  const modulos = JSON.parse(`[${texto.slice(texto.indexOf("var M = [") + 9, texto.indexOf("\n];\nfor"))}]`);
  ok(modulos.length === lista.length, `${modulos.length} módulos, los de js/paquete.json`);
  const mal = modulos.filter(([rel, js]) => js.split("\n").length !== fs.readFileSync(path.join(RAIZ, rel), "utf8").split("\n").length).map(m => m[0]);
  ok(!mal.length, `cada módulo con las mismas líneas que su archivo (los errores dicen la línea de js/…)${mal.length ? `: ${mal.slice(0, 3).join(", ")}` : ""}`);
  const auth = modulos.find(m => m[0] === "js/auth.js")[1];
  ok(!/Abrir directo en Inicio/.test(auth) && /marcarSesion/.test(auth), "sin comentarios (el código, igual)");
  const antes = lista.reduce((a, rel) => a + fs.statSync(path.join(RAIZ, rel)).size, 0);
  ok(texto.length < antes * 0.85, `más chico: ${Math.round(texto.length / 1024)} KB (los módulos sueltos, ${Math.round(antes / 1024)} KB)`);
}

(async () => {
  const srv = await servidor();
  const base = `http://localhost:${srv.address().port}`;
  const browser = await chromium.launch();
  const seed = await W.hacerSemilla(browser, base);
  await sesion(browser, base, seed);
  await alAbrir(browser, base, seed);
  paquete();
  await terminar(browser, srv);
})();
