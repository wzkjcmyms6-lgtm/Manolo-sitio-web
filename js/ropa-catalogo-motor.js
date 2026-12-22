// ---------- Ropa: tu prenda en el catálogo de su tienda, la lógica (D-184) ----------
// Pedido del dueño (2026-12-22): que, si la prenda se ve conocida o le puso la
// marca, la IA busque cómo se ve en el catálogo de esa tienda. Con el código de
// la etiqueta de adentro sale la exacta; sin él, las que más se parecen. Aquí:
//   ejemplo(marca)          → cómo se ve un código de esa marca
//   pedido(prenda, datos)   → lo que va al puente (sin tu nombre, notas ni
//                             precio); no: las que ya viste y no eran
//   respuesta(r)            → lo que contestó, limpio
//   titular(res, hayCodigo) → qué se encontró, en palabras, y qué hacer si no
//   dice(opcion)            → qué tan segura es cada una: { texto, tono }
//   cambios(prenda, opcion, datos) → lo que se guarda con "Es esta": el modelo,
//                             su código y su link; la marca y la tela, solo si
//                             faltaban (o si escribiste otra marca)
// Nada cambia hasta que la eliges. Pruebas: tests/ropa-catalogo-motor.test.js.
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory(require("./ropa-motor.js"));
  else root.RopaCatalogoMotor = factory(root.RopaMotor);
})(typeof self !== "undefined" ? self : this, function (M) {
"use strict";

const MAX = 4;
const obj = x => (x && typeof x === "object" && !Array.isArray(x) ? x : {});
const texto = (v, n) => String(v == null ? "" : v).replace(/\s+/g, " ").trim().slice(0, n);
const enlace = u => { try { const x = new URL(String(u || "")); return x.protocol === "https:" && x.href.length <= 500 ? x.href : ""; } catch (e) { return ""; } };
const fotoOk = f => { const x = obj(f); return ["image/jpeg", "image/png", "image/webp"].includes(x.tipo) && typeof x.imagen === "string" && x.imagen.length > 100 ? { tipo: x.tipo, imagen: x.imagen } : null; };
// El código, como en la etiqueta, sin lo que va delante ("STYLE # 485310-01" →
// "485310-01"; el S/ de Gap, "S/283106-01" → "283106-01").
const codigo = v => texto(v, 60).replace(/^\s*(?:style|estilo|ref(?:erencia)?|art(?:[ií]culo)?|modelo?|pc9|c[oó]digo|code|no|n[°º])(?=[\s.:#°º-])[\s.:#°º-]*/i, "").replace(/^#\s*/, "").replace(/^s\s*\/\s*(?=\d)/i, "").toUpperCase().slice(0, 40).trim();

const EJEMPLOS = { "gap": "S/283106-01", "old navy": "S/283106-01", "banana republic": "S/283106-01", "nike": "CW2288-111", "adidas": "IM9678", "zara": "5585/377/427", "h&m": "0685816002", "uniqlo": "422992", "puma": "399781 01", "columbia": "1577671" };
const ejemplo = marca => EJEMPLOS[texto(marca, 40).toLowerCase()] || "00501-0660";
function pedido(prenda, datos) {
  const p = prenda || {}, d = datos || {}, no = (Array.isArray(d.no) ? d.no : []).map(enlace).filter(Boolean).slice(-8);
  return Object.assign(no.length ? { no } : {}, {
    marca: M.marca(texto(d.marca, 40)), codigo: codigo(d.codigo),
    prenda: { grupo: p.grupo, tipo: p.tipo || "", colores: (p.colores || []).map(c => (typeof c === "string" ? c : c.id)), estampado: p.estampado || "", tela: p.tela || "", corte: p.corte || "", manga: p.manga || "" }
  });
}
function respuesta(r) {
  const x = obj(r);
  return {
    marca: M.marca(texto(x.marca, 40)), codigo: texto(x.codigo, 40), nota: M.mayus(texto(x.nota, 200)), costo: typeof x.costo === "number" && x.costo >= 0 ? x.costo : null,
    opciones: (Array.isArray(x.opciones) ? x.opciones : []).map(o => {
      const y = obj(o), url = enlace(y.url), nombre = M.mayus(texto(y.nombre, 80));
      return nombre && url ? {
        nombre, color: M.mayus(texto(y.color, 40)), codigo: texto(y.codigo, 40), tela: M.mayus(texto(y.tela, 40)), tienda: texto(y.tienda, 60) || new URL(url).hostname.replace(/^www\./, ""), url,
        exacta: y.exacta === true, es: ["misma", "parecida", "otra"].includes(y.es) ? y.es : "parecida", porque: M.mayus(texto(y.porque, 160)), sola: y.sola === true, foto: fotoOk(y.foto)
      } : null;
    }).filter(Boolean).slice(0, MAX)
  };
}
// Qué se encontró → { titulo, nota }.
function titular(res, hayCodigo) {
  const xs = res.opciones, n = xs.length;
  if (!n) return { titulo: "No la encontré.", nota: [res.nota, hayCodigo ? "Puede ser de otra temporada: las tiendas sacan de su página lo que ya no venden." : "Con el código de su etiqueta es mucho más fácil: prueba así."].filter(Boolean).join(" ") };
  if (xs[0].exacta && xs[0].es !== "otra") return { titulo: "Salió con el código de tu etiqueta.", nota: n > 1 ? "Por si acaso, mira también las otras." : "" };
  if (xs[0].es === "misma") return { titulo: "Parece que es esta.", nota: n > 1 ? "Si no, mira las otras." : "" };
  return { titulo: n === 1 ? "Encontré una parecida." : `Encontré ${n} parecidas.`, nota: n === 1 ? "¿Es la tuya?" : "¿Es alguna?" };
}
const dice = o => (o.exacta ? (o.es === "otra" ? { texto: "Tiene tu código, pero se ve distinta", tono: "ojo" } : { texto: "Tiene el código de tu etiqueta", tono: "si" })
  : o.es === "misma" ? { texto: "Parece la misma", tono: "si" } : { texto: "Se parece", tono: "" });
// marca: la que escribiste (o la que ya tenía).
function cambios(prenda, opcion, datos) {
  const p = prenda || {}, d = datos || {}, marca = M.marca(texto(d.marca, 40)) || p.marca || M.marca(texto(d.deLaIA, 40)), c = {
    catalogo: { nombre: texto(opcion.nombre, 80), codigo: texto(opcion.codigo || d.codigo, 40), color: texto(opcion.color, 40), tienda: texto(opcion.tienda, 60), url: opcion.url, fecha: d.fecha || "" }
  };
  if (marca && marca !== p.marca) c.marca = marca;
  if (!p.tela && opcion.tela) c.tela = M.mayus(texto(opcion.tela, 40));
  return c;
}
// "Esta búsqueda costó 7 centavos de dólar."
const costo = usd => { if (typeof usd !== "number" || !(usd > 0)) return ""; const c = Math.max(1, Math.round(usd * 100)); return `Esta búsqueda costó ${c === 1 ? "1 centavo" : `${c} centavos`} de dólar.`; };

return { MAX, codigo, ejemplo, pedido, respuesta, titular, dice, cambios, costo };
});
