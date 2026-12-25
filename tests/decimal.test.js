// Campos con decimales: la coma (js/decimal.js, D-188).
const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const D = require("../js/decimal.js");

test("leer: la coma y el punto valen lo mismo", () => {
  assert.strictEqual(D.leer("22,5"), 22.5);
  assert.strictEqual(D.leer("22.5"), 22.5);
  assert.strictEqual(D.leer("22"), 22);
  assert.strictEqual(D.leer("0,75"), 0.75);
  assert.strictEqual(D.leer(" 22,5 kg "), 22.5);
  assert.strictEqual(D.leer(22.5), 22.5);
});

test("leer: a medio escribir también es un número", () => {
  assert.strictEqual(D.leer("22,"), 22);
  assert.strictEqual(D.leer(",5"), 0.5);
  assert.strictEqual(D.leer("0"), 0);
});

test("leer: sin números, NaN (nunca 0 por accidente)", () => {
  ["", ",", ".", "kg", null, undefined].forEach(t => assert.ok(Number.isNaN(D.leer(t)), String(t)));
});

test("texto: siempre con coma, sin ceros ni decimales de sobra", () => {
  assert.strictEqual(D.texto(22.5), "22,5");
  assert.strictEqual(D.texto(20), "20");
  assert.strictEqual(D.texto(0), "0");
  assert.strictEqual(D.texto(0.1 + 0.2), "0,3");
  assert.strictEqual(D.texto(15.525), "15,525");
  assert.strictEqual(D.texto("22.5"), "22,5");
  ["", null, undefined, NaN, Infinity].forEach(v => assert.strictEqual(D.texto(v), "", String(v)));
});

test("texto y leer: ida y vuelta sin perder nada", () => {
  for (let n = 0; n <= 300; n += 0.25) assert.strictEqual(D.leer(D.texto(n)), n);
});

test("al escribir solo entran números y una coma", () => {
  ["", "2", "22", "22,", "22,5", "22.5", ",5"].forEach(t => assert.ok(D.valido(t), t));
  ["22,5,", "22,.", "2a", "-5", "1e3", "22 5"].forEach(t => assert.ok(!D.valido(t), t));
});

test("lo pegado entra limpio, sin una segunda coma", () => {
  assert.strictEqual(D.queEntra("", "22.5 kg", ""), "22,5");
  assert.strictEqual(D.queEntra("22,", "5,0", ""), "50");
  assert.strictEqual(D.queEntra("22,5", ",", ""), "");
  assert.strictEqual(D.queEntra("2", "abc", "2"), "");
});

test("al salir del campo queda prolijo", () => {
  assert.strictEqual(D.alSalir("22,"), "22");
  assert.strictEqual(D.alSalir(",5"), "0,5");
  assert.strictEqual(D.alSalir("22.5"), "22,5");
  assert.strictEqual(D.alSalir(","), "");
  assert.strictEqual(D.alSalir(""), "");
});

// La regla de la app: un campo con decimales nunca es type="number", porque
// ahí la coma se pierde (22,5 → 225).
test("ningún campo con teclado decimal es type=number", () => {
  const raiz = path.join(__dirname, "..");
  const archivos = [];
  (function recorrer(dir) {
    fs.readdirSync(dir, { withFileTypes: true }).forEach(f => {
      const p = path.join(dir, f.name);
      if (f.isDirectory()) recorrer(p);
      else if (f.name.endsWith(".js") && f.name !== "app.paquete.js") archivos.push(p);
    });
  })(path.join(raiz, "js"));
  archivos.push(path.join(raiz, "index.html"));
  const malos = [];
  archivos.forEach(p => fs.readFileSync(p, "utf8").split("\n").forEach((linea, i) => {
    if (/^\s*\/\//.test(linea)) return;
    (linea.match(/<input[^>]*>/g) || []).forEach(campo => {
      const numero = /type="number"/.test(campo);
      if ((numero && /inputmode="decimal"|step="(any|\d*\.\d+)"/.test(campo)) || (/data-decimal/.test(campo) && !/type="text"/.test(campo))) malos.push(`${path.relative(raiz, p)}:${i + 1}`);
    });
  }));
  assert.deepStrictEqual(malos, []);
});
