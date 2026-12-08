// Achica el código de los paquetes (D-177): saca los comentarios y las
// sangrías de cada módulo, sin cambiar nada de lo que hace.
//
// Cómo: lee cada módulo con acorn (el lector de JavaScript que usan las
// herramientas de Node; está en scripts/vendor/acorn, versión 8.19.0 de npm)
// y vuelve a escribir sus "piezas" (palabras, números, textos, signos) tal
// cual, una detrás de otra:
//   - los comentarios y los espacios entre piezas se van;
//   - cada salto de línea se queda (así los errores siguen diciendo la misma
//     línea que en js/…, y JavaScript pone los ";" que faltan igual que antes);
//   - queda un espacio solo donde hace falta para no pegar dos piezas
//     (`return x`, `a - -b`, `1 .toFixed`).
// Después lo verifica: vuelve a leer lo achicado y tiene que dar exactamente
// las mismas piezas, en el mismo orden y con los mismos saltos de línea; si
// no, falla (y no se publica nada roto).
const acorn = require("./vendor/acorn/acorn.js");

const OPCIONES = { ecmaVersion: "latest", sourceType: "script", allowHashBang: true };
const FINES = "\\n\\r" + String.fromCharCode(0x2028, 0x2029);
const SALTOS = new RegExp("\\r\\n|[" + FINES + "]", "g"); // para contarlos
const HAY_SALTO = new RegExp("[" + FINES + "]");             // para saber si hay uno
const esPalabra = c => /[A-Za-z0-9_$\\]/.test(c) || c.charCodeAt(0) > 127;

function piezas(src) {
  const out = [];
  acorn.parse(src, Object.assign({ onToken: t => { if (t.type !== acorn.tokTypes.eof) out.push(t); } }, OPCIONES));
  return out;
}
// ¿Pegar `izq` (el final de lo que va) con `der` (el comienzo de la pieza
// siguiente) cambiaría las piezas?
function hayQueSeparar(izq, der) {
  if (!izq) return false;
  if (esPalabra(izq) && esPalabra(der)) return true;          // return x, typeof a, 1 in b
  if ((izq === "+" || izq === "-") && izq === der) return true; // a + +b, a - -b
  if (izq === "/" && (der === "/" || der === "*")) return true; // a / /x/ (sería un comentario)
  if (izq === "<" && der === "!") return true;                  // a < !--b (<!-- es un comentario)
  if (izq === "-" && der === ">") return true;                  // a-- > b (--> también)
  if (/[0-9.]/.test(izq) && der === ".") return true;           // 1 .toFixed
  return false;
}

function achicarJs(src, nombre) {
  const ts = piezas(src);
  let out = "", fin = 0;
  for (const t of ts) {
    const hueco = src.slice(fin, t.start);
    const saltos = (hueco.match(SALTOS) || []).length;
    if (saltos) out += "\n".repeat(saltos);
    else if (hueco && hayQueSeparar(out[out.length - 1], src[t.start])) out += " ";
    out += src.slice(t.start, t.end);
    fin = t.end;
  }
  const resto = src.slice(fin);
  out += "\n".repeat((resto.match(SALTOS) || []).length);
  verificar(src, ts, out, nombre);
  return out;
}

// Lo achicado tiene que tener las mismas piezas que el original, con los
// mismos saltos de línea entre ellas.
function verificar(src, ts, out, nombre) {
  let ts2;
  try { ts2 = piezas(out); } catch (e) { throw new Error(`achicar ${nombre}: lo achicado no se puede leer (${e.message})`); }
  const salto = (texto, ps, i) => i > 0 && HAY_SALTO.test(texto.slice(ps[i - 1].end, ps[i].start));
  if (ts2.length !== ts.length) throw new Error(`achicar ${nombre}: ${ts.length} piezas antes y ${ts2.length} después`);
  for (let i = 0; i < ts.length; i++) {
    const a = src.slice(ts[i].start, ts[i].end), b = out.slice(ts2[i].start, ts2[i].end);
    const sa = salto(src, ts, i), sb = salto(out, ts2, i);
    if (a !== b || ts[i].type.label !== ts2[i].type.label || sa !== sb) {
      throw new Error(`achicar ${nombre}: la pieza ${i + 1} cambió («${a}» → «${b}»)`);
    }
  }
}

module.exports = { achicarJs, hayQueSeparar };
