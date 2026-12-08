// Achicar el código de los paquetes (scripts/achicar.js, D-177): sin
// comentarios ni sangrías, las mismas líneas y nada que cambie lo que hace.
const test = require("node:test");
const assert = require("node:assert/strict");
const { achicarJs, hayQueSeparar } = require("../scripts/achicar.js");

const correr = codigo => new Function(`${codigo}\n;return typeof r === "undefined" ? undefined : r;`)();

test("saca los comentarios y las sangrías; las líneas quedan", () => {
  const src = [
    "// Un comentario arriba",
    "(function () {",
    "  /* otro, de",
    "     varias líneas */",
    "  const a = 1; // al final de la línea",
    "",
    "  return a;",
    "})();",
    ""
  ].join("\n");
  const m = achicarJs(src, "prueba.js");
  assert.equal(m, "\n(function(){\n\n\nconst a=1;\n\nreturn a;\n})();\n");
  assert.equal(m.split("\n").length, src.split("\n").length, "la misma cantidad de líneas");
});

test("no toca textos, plantillas ni expresiones regulares", () => {
  const src = 'var r = ["// no es comentario", `a ${ 1 + 1 } /* tampoco */ b`, /\\/\\/ x/.source, \'/* ni este */\'].join("|");';
  const m = achicarJs(src, "textos.js");
  assert.match(m, /"\/\/ no es comentario"/);
  assert.match(m, /`a \$\{1\+1\} \/\* tampoco \*\/ b`/);
  assert.deepEqual(correr(m), correr(src));
});

test("deja un espacio donde hace falta", () => {
  const casos = [
    "var a = 2, b = 3; var r = a - -b;",
    "var a = 2, b = 3; var r = a + +b;",
    "var a = 2, b = 3; var r = a++ + b;",
    "var a = 5; var r = a-- > 3;",
    "var r = 1 .toFixed(1);",
    "var a = 4; var r = a / /2/.source.length;",
    "var x = 2; var r = typeof x + (x in {2: 1}) + (x instanceof Object);",
    "var año = 2026, ñ = 1; var r = año + ñ;",
    "var r = (function () { return /a/.test('a'); })();"
  ];
  for (const src of casos) assert.deepEqual(correr(achicarJs(src, "espacios.js")), correr(src), src);
  assert.equal(hayQueSeparar("a", "b"), true);
  assert.equal(hayQueSeparar(")", "{"), false);
  assert.equal(hayQueSeparar("<", "!"), true);
});

test("los saltos de línea que importan se quedan (los ; que pone JavaScript)", () => {
  const src = "var f = function () { return\n  42; };\nvar a = 1\nvar b = a\n++a\nvar r = [f(), a, b];";
  const m = achicarJs(src, "saltos.js");
  assert.deepEqual(correr(m), correr(src));
  assert.deepEqual(correr(m), [undefined, 2, 1]);
});

test("si no puede leer el módulo, falla (no publica algo roto)", () => {
  assert.throws(() => achicarJs("var a = ;", "roto.js"));
});
