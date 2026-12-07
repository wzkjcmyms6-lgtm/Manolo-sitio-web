// ---------- Resúmenes: imágenes para compartir (D-136) ----------
// Una imagen vertical tipo historia (1080 × 1920) de "Tu semana" y de cada
// diapositiva de "Tu año" (más la final, con lo mejor del año). `planSemana()`,
// `planDiapositiva()` y `planAnio()` arman el dibujo sin pantalla
// (tests/resumen-imagen.test.js); `dibujar()` lo pinta en un canvas. Para
// compartir se usa el menú del teléfono (RunCompartir.compartir).
// El Wrapped (D-173) suma las cartas (con la foto), los recibos (letra de
// máquina), tu relación con cada cosa, tu año como un libro, la máquina del
// tiempo, tu mejor día y lo primero del año.
// **Sin montos de dinero**: Finanzas y lo que habla de gastos no entra; en los
// recibos de dinero, solo porcentajes.
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.ResumenImagen = factory();
})(typeof self !== "undefined" ? self : this, function () {
"use strict";

const ANCHO = 1080, ALTO = 1920, MARGEN = 96;
const COLOR = { tinta: "#f5f4f1", suave: "rgba(245,244,241,0.66)", acento1: "#ff7a30", acento2: "#ffb84d", bueno: "#7fe0a6", fondo1: "#1d1611", fondo2: "#0a0a0a" };
const MESES_LARGOS = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
// Lo que no se comparte: dinero.
const ES_DINERO = t => /\bBs\b|gast|ingres|ahorr/i.test(String(t || ""));

// Corta un texto en líneas que entren en `ancho` (medir: texto, tam, peso → px).
// fuente: "mono" (los recibos) o "serif" (tu año como un libro); si no, la de siempre.
function lineas(texto, tam, peso, ancho, medir, fuente) {
  const palabras = String(texto || "").split(/\s+/).filter(Boolean);
  const out = [];
  let linea = "";
  palabras.forEach(p => {
    const prueba = linea ? `${linea} ${p}` : p;
    if (!linea || medir(prueba, tam, peso, fuente) <= ancho) linea = prueba;
    else { out.push(linea); linea = p; }
  });
  if (linea) out.push(linea);
  return out;
}
// Medida aproximada (sin canvas): para las pruebas y como respaldo.
const medirAprox = (t, tam, peso, fuente) => String(t).length * tam * (fuente === "mono" ? 0.62 : 0.52);
// Recorta un texto (con "…") hasta que entre en `ancho`.
function cortar(t, tam, peso, ancho, medir, fuente) {
  let x = String(t || "");
  if (medir(x, tam, peso, fuente) <= ancho) return x;
  while (x.length > 1 && medir(`${x}…`, tam, peso, fuente) > ancho) x = x.slice(0, -1);
  return `${x.trim()}…`;
}

// s: resultado de ResumenMotor.semana(). → { ancho, alto, textos: [{ t, x, y, tam, peso, color, alinear, espaciado }], rayas: [{ x, y, w, h, color }] }
function planSemana(s, medir) {
  const m = medir || medirAprox;
  const textos = [], rayas = [];
  const util = ANCHO - 2 * MARGEN;
  let y = 210;
  const poner = (t, tam, peso, color, extra) => { textos.push(Object.assign({ t, x: MARGEN, y, tam, peso, color }, extra || {})); };
  poner("MI SEMANA", 40, 800, COLOR.acento2, { espaciado: 6 });
  y += 96;
  poner(s.rango, 84, 800, COLOR.tinta);
  y += 40;
  rayas.push({ x: MARGEN, y, w: 160, h: 10, color: COLOR.acento1 });
  y += 100;
  lineas(s.titular, 50, 600, util, m).slice(0, 4).forEach(l => { poner(l, 50, 600, COLOR.tinta); y += 66; });
  // Lo mejor (sin dinero).
  const mejor = (s.mejor || []).filter(x => !ES_DINERO(x.texto)).slice(0, 4);
  if (mejor.length) {
    y += 50;
    poner("LO MEJOR", 34, 800, COLOR.acento2, { espaciado: 4 });
    y += 66;
    mejor.forEach(x => {
      const ls = lineas(`${x.icono} ${x.texto}`, 42, 600, util, m).slice(0, 2);
      ls.forEach(l => { poner(l, 42, 600, COLOR.tinta); y += 56; });
      y += 14;
    });
  }
  // Por área (sin Finanzas).
  const areas = (s.areas || []).filter(a => a.id !== "finanzas" && a.linea && !/^Sin /.test(a.linea)).slice(0, 7);
  if (areas.length && y < ALTO - 360) {
    y += 40;
    poner("POR ÁREA", 34, 800, COLOR.acento2, { espaciado: 4 });
    y += 64;
    for (const a of areas) {
      if (y > ALTO - 240) break;
      poner(a.nombre, 32, 600, COLOR.suave);
      y += 48;
      const l = lineas(a.linea, 40, 700, util, m)[0];
      poner(l, 40, 700, COLOR.tinta);
      // Solo lo que mejoró (es para compartir).
      if (a.cambio && a.cambio.signo > 0 && !ES_DINERO(a.cambio.texto)) {
        const ancho = m(l, 40, 700);
        if (ancho + 40 + m(a.cambio.texto, 30, 700) <= util) textos.push({ t: a.cambio.texto, x: MARGEN + ancho + 28, y, tam: 30, peso: 700, color: a.cambio.signo > 0 ? COLOR.bueno : COLOR.acento2 });
      }
      y += 70;
    }
  }
  textos.push({ t: "Manolo", x: ANCHO / 2, y: ALTO - 110, tam: 36, peso: 800, color: COLOR.suave, alinear: "center", espaciado: 2 });
  return { ancho: ANCHO, alto: ALTO, textos, rayas };
}

// ---- "Tu año" (fase 4, D-140) ----
// Un monto de dinero ("Bs 1.240"): nunca entra en una imagen. Los
// porcentajes de Finanzas sí (es lo único que su diapositiva comparte).
const ES_MONTO = t => /\bBs\b|\$\s?\d/i.test(String(t || ""));
// El tamaño más grande (desde `tam`) con el que el texto entra en `ancho`.
function ajustar(t, tam, peso, ancho, medir, minimo) {
  let x = tam;
  while (x > (minimo || 40) && medir(t, x, peso) > ancho) x -= 4;
  return x;
}

// s: una diapositiva de ResumenAnio.diapositivas(); anio: el año. Se ve
// como la diapositiva (lo que ves es lo que compartes), sin montos.
// extra: { foto } — la foto de la carta (una imagen ya cargada), si hay.
const RAREZA_COLOR = { comun: "#b8b5ad", especial: "#c58cff", legendaria: "#f2c46d" };
const PAPEL = { fondo: "#fffdf8", tinta: "#1c1b18", suave: "#5f5a50", raya: "#b9b2a3" };
function planDiapositiva(s, medir, anio, extra) {
  const m = medir || medirAprox;
  const op = extra || {};
  const textos = [], rayas = [], imagenes = [];
  const util = ANCHO - 2 * MARGEN, tope = ALTO - 230;
  let y = 210;
  const poner = (t, tam, peso, color, mas) => { textos.push(Object.assign({ t, x: MARGEN, y, tam, peso, color }, mas || {})); };
  const centro = (t, tam, peso, color, mas) => { textos.push(Object.assign({ t, x: ANCHO / 2, y, tam, peso, color, alinear: "center" }, mas || {})); };
  // Las líneas comunes (sin montos), de hasta `max` renglones cada una.
  const parrafos = (ls, tam, peso, color, max) => (ls || []).filter(l => !ES_MONTO(l)).forEach(l => {
    if (y > tope) return;
    lineas(l, tam, peso, util, m).slice(0, max || 3).forEach(t => { if (y <= tope) { poner(t, tam, peso, color); y += Math.round(tam * 1.33); } });
    y += 18;
  });
  poner(`MI ${anio || ""} EN MANOLO`.replace("  ", " "), 38, 800, COLOR.acento2, { espaciado: 6 });
  y += 100;
  if (s.eyebrow && String(s.eyebrow) !== String(anio)) { poner(s.eyebrow, 64, 800, COLOR.tinta); y += 40; }
  rayas.push({ x: MARGEN, y, w: 160, h: 10, color: COLOR.acento1 });
  y += 70;

  // ---- La carta: el frente (foto o ícono, el nombre) y debajo, su rareza y sus números ----
  if (s.tipo === "carta" && s.carta) {
    const c = s.carta, rz = RAREZA_COLOR[c.rareza && c.rareza.id] || RAREZA_COLOR.comun;
    const w = 600, h = 840, x = (ANCHO - w) / 2, arte = Math.round(h * 0.76);
    y += 10;
    rayas.push({ x: x - 10, y: y - 10, w: w + 20, h: h + 20, r: 54, color: rz });
    rayas.push({ x, y, w, h, r: 46, color: "#1c1c1c" });
    rayas.push({ x, y, w, h: arte, r: [46, 46, 0, 0], color: "#262624" });
    if (c.foto && op.foto) imagenes.push({ img: op.foto, x, y, w, h: arte, r: [46, 46, 0, 0], ajuste: c.foto.fuente === "perfumes" ? "contener" : "cubrir", fondo: c.foto.fuente === "perfumes" ? "#ffffff" : null });
    else textos.push({ t: c.icono || "✨", x: ANCHO / 2, y: y + arte / 2 + 90, tam: 240, peso: 400, color: COLOR.tinta, alinear: "center" });
    const yNombre = y + arte + 82;
    textos.push({ t: cortar(c.nombre, 54, 800, w - 80, m), x: x + 40, y: yNombre, tam: 54, peso: 800, color: COLOR.tinta });
    if (c.sub) textos.push({ t: cortar(c.sub, 34, 600, w - 80, m), x: x + 40, y: yNombre + 52, tam: 34, peso: 600, color: COLOR.suave });
    y += h + 120;
    if (c.rareza) { centro(`${c.rareza.emoji ? `${c.rareza.emoji} ` : ""}${String(c.rareza.nombre).toUpperCase()}`, 46, 800, rz, { espaciado: 6 }); y += 84; }
    (c.datos || []).filter(([k, v]) => !ES_MONTO(`${k} ${v}`)).slice(0, 3).forEach(([k, v]) => { if (y <= tope) { centro(`${k}: ${v}`, 44, 700, COLOR.tinta); y += 62; } });
    return fin();
  }

  // ---- El recibo: un ticket de papel; si es de dinero, solo porcentajes ----
  if (s.tipo === "recibo" && s.recibo) {
    const r = s.recibo, privado = !!(r.privado || s.privado);
    const valor = it => (privado ? (it.pct || "") : (ES_MONTO(it.valor) ? (it.pct || "") : it.valor));
    const x = 150, w = ANCHO - 300, dentroX = x + 52, dentroW = w - 104;
    const papel = { x, y, w, h: 0, r: 22, color: PAPEL.fondo };
    rayas.push(papel);
    y += 92;
    centro(`MANOLO · ${anio || ""}`.trim(), 34, 800, PAPEL.tinta, { fuente: "mono", espaciado: 4 });
    y += 66;
    lineas(String(r.titulo).toUpperCase(), 44, 800, dentroW, m, "mono").slice(0, 2).forEach(l => { centro(l, 44, 800, PAPEL.tinta, { fuente: "mono" }); y += 58; });
    const punteada = () => { for (let k = 0; k < Math.floor(dentroW / 28); k++) rayas.push({ x: dentroX + k * 28, y, w: 16, h: 4, r: 0, color: PAPEL.raya }); };
    y += 6;
    punteada();
    y += 72;
    r.items.slice(0, 8).forEach((it, k) => {
      const v = valor(it);
      const vw = v ? m(v, 36, 700, "mono") : 0;
      textos.push({ t: String(k + 1).padStart(2, "0"), x: dentroX, y, tam: 36, peso: 400, color: PAPEL.suave, fuente: "mono" });
      textos.push({ t: cortar(it.nombre, 36, 400, dentroW - 90 - vw - 24, m, "mono"), x: dentroX + 76, y, tam: 36, peso: 400, color: PAPEL.tinta, fuente: "mono" });
      if (v) textos.push({ t: v, x: dentroX + dentroW, y, tam: 36, peso: 700, color: PAPEL.tinta, fuente: "mono", alinear: "right" });
      y += 58;
    });
    if (r.mas) { textos.push({ t: `y ${r.mas} más`, x: dentroX, y, tam: 32, peso: 400, color: PAPEL.suave, fuente: "mono" }); y += 54; }
    y -= 18;
    punteada();
    y += 74;
    if (r.total) {
      textos.push({ t: String(r.total.nombre).toUpperCase(), x: dentroX, y, tam: 42, peso: 800, color: PAPEL.tinta, fuente: "mono" });
      const tv = valor(r.total);
      if (tv) textos.push({ t: tv, x: dentroX + dentroW, y, tam: 42, peso: 800, color: PAPEL.tinta, fuente: "mono", alinear: "right" });
      y += 80;
    }
    centro("¡Gracias por tu año!", 30, 400, PAPEL.suave, { fuente: "mono" });
    y += 40;
    // Un código de barras de adorno.
    let bx = dentroX;
    for (let k = 0; bx < dentroX + dentroW - 8; k++) { const bw = [4, 8, 4, 12, 4, 6][k % 6]; rayas.push({ x: bx, y, w: bw, h: 90, r: 0, color: PAPEL.tinta }); bx += bw + [6, 4, 8, 4, 6, 10][k % 6]; }
    y += 140;
    papel.h = y - papel.y;
    y += 60;
    if (privado) { centro("Solo porcentajes: sin montos.", 32, 600, COLOR.suave); y += 50; }
    return fin();
  }

  // Lo primero del año y tu mejor día: una hoja de calendario.
  if (s.fecha) {
    const mes = ["ENE", "FEB", "MAR", "ABR", "MAY", "JUN", "JUL", "AGO", "SEP", "OCT", "NOV", "DIC"][Number(String(s.fecha).slice(5, 7)) - 1] || "";
    rayas.push({ x: MARGEN, y, w: 210, h: 230, r: 40, color: "#ffffff" });
    rayas.push({ x: MARGEN, y, w: 210, h: 70, r: [40, 40, 0, 0], color: "#c2410c" });
    textos.push({ t: mes, x: MARGEN + 105, y: y + 50, tam: 36, peso: 800, color: "#ffffff", alinear: "center", espaciado: 4 });
    textos.push({ t: String(Number(String(s.fecha).slice(8, 10))), x: MARGEN + 105, y: y + 200, tam: 120, peso: 800, color: "#1c1b18", alinear: "center" });
    y += 300;
  }

  // ---- Tu relación con cada cosa ----
  if (s.tipo === "relaciones" && s.relaciones) {
    y += 40;
    lineas(s.titulo, 72, 800, util, m).slice(0, 3).forEach(l => { poner(l, 72, 800, COLOR.tinta); y += 88; });
    y += 30;
    s.relaciones.slice(0, 6).forEach(r => {
      if (y > tope - 120) return;
      poner(String(r.nombre).toUpperCase(), 30, 800, COLOR.suave, { espaciado: 3 });
      y += 60;
      poner(cortar(`${r.emoji ? `${r.emoji} ` : ""}${r.etiqueta}`, 52, 800, util, m), 52, 800, COLOR.acento2);
      y += 52;
      poner(cortar(r.porque, 34, 500, util, m), 34, 500, COLOR.tinta);
      y += 78;
    });
    return fin();
  }

  // ---- Tu año como un libro ----
  if (s.tipo === "libro" && s.libro) {
    y += 70;
    lineas(s.libro.titulo, 76, 700, util, m, "serif").slice(0, 4).forEach(l => { poner(l, 76, 700, COLOR.tinta, { fuente: "serif", italica: true }); y += 92; });
    y += 30;
    s.libro.capitulos.slice(0, 5).forEach(c => {
      if (y > tope - 100) return;
      poner(String(c.titulo).toUpperCase(), 30, 800, COLOR.acento2, { espaciado: 3 });
      y += 60;
      lineas(c.texto, 42, 500, util, m).slice(0, 3).forEach(l => { if (y <= tope) { poner(l, 42, 500, COLOR.tinta); y += 56; } });
      y += 36;
    });
    // El cierre (el de la IA, D-174).
    if (s.libro.cierre && y < tope - 60) {
      y += 10;
      lineas(s.libro.cierre, 40, 500, util, m, "serif").slice(0, 3).forEach(l => { if (y <= tope) { poner(l, 40, 500, COLOR.suave, { fuente: "serif", italica: true }); y += 54; } });
    }
    return fin();
  }

  // ---- La máquina del tiempo: año a año (sin montos) ----
  if (s.tipo === "maquina" && s.maquina) {
    y += 70;
    lineas(s.titulo, 72, 800, util, m).slice(0, 2).forEach(l => { poner(l, 72, 800, COLOR.tinta); y += 88; });
    y += 30;
    const ms = s.maquina, n = ms.anios.length, nombreW = util * 0.42, colW = (util - nombreW) / n;
    const derecha = k => MARGEN + nombreW + colW * (k + 1);
    ms.anios.forEach((a, k) => textos.push({ t: String(a), x: derecha(k), y, tam: 34, peso: 800, color: k === n - 1 ? COLOR.acento2 : COLOR.suave, alinear: "right" }));
    y += 34;
    ms.filas.filter(f => !f.valores.some(ES_MONTO)).forEach(f => {
      if (y > tope - 60) return;
      rayas.push({ x: MARGEN, y, w: util, h: 2, r: 0, color: "rgba(245,244,241,0.16)" });
      y += 72;
      const ls = lineas(f.nombre, 36, 700, nombreW - 20, m).slice(0, 2);
      ls.forEach((l, i) => textos.push({ t: l, x: MARGEN, y: y + i * 44, tam: 36, peso: 700, color: COLOR.tinta }));
      f.valores.forEach((v, k) => textos.push({ t: cortar(v, 44, 800, colW - 12, m), x: derecha(k), y, tam: 44, peso: k === n - 1 ? 800 : 600, color: k === n - 1 ? COLOR.acento1 : COLOR.tinta, alinear: "right" }));
      y += 34 + (ls.length - 1) * 44;
    });
    y += 60;
    parrafos(s.lineas, 36, 500, COLOR.suave, 2);
    if (s.lista && s.lista.length) {
      if (s.listaT) { poner(s.listaT, 34, 700, COLOR.suave); y += 64; }
      s.lista.filter(x => !ES_MONTO(x.texto)).slice(0, 3).forEach(x => { if (y <= tope) { poner(`${x.signo > 0 ? "▲" : "▼"} ${x.texto}`, 46, 700, x.signo > 0 ? COLOR.bueno : COLOR.acento2); y += 70; } });
    }
    return fin();
  }

  if (s.grande && !/\d/.test(String(s.grande))) {
    // Un emoji grande (tu tipo del año) y su nombre, grande también.
    y += 200;
    poner(s.grande, 200, 400, COLOR.tinta);
    y += 160;
    lineas(s.titulo, 80, 800, util, m).slice(0, 2).forEach(l => { poner(l, 80, 800, COLOR.acento1); y += 96; });
    y += 10;
  } else if (s.grande) {
    const tam = ajustar(s.grande, 230, 800, util, m, 96);
    y += Math.round(tam * 0.78);
    poner(s.grande, tam, 800, COLOR.acento1);
    y += 84;
    lineas(s.titulo, 54, 700, util, m).slice(0, 3).forEach(l => { poner(l, 54, 700, COLOR.tinta); y += 68; });
  } else if (s.titulo) {
    y += 70;
    lineas(s.titulo, 76, 800, util, m).slice(0, 4).forEach(l => { poner(l, 76, 800, COLOR.tinta); y += 92; });
  }
  // El año en números: de a dos por fila.
  if (s.numeros && s.numeros.length) {
    y += 40;
    const col = util / 2;
    s.numeros.filter(n => !ES_MONTO(`${n.valor} ${n.etiqueta}`)).slice(0, 8).forEach((n, k) => {
      const x = MARGEN + (k % 2) * col;
      if (k % 2 === 0 && k) y += 210;
      if (y > tope - 60) return;
      const tam = ajustar(n.valor, 104, 800, col - 30, m, 56);
      textos.push({ t: n.valor, x, y: y + 96, tam, peso: 800, color: COLOR.acento1 });
      lineas(n.etiqueta, 34, 600, col - 30, m).slice(0, 2).forEach((l, i) => textos.push({ t: l, x, y: y + 150 + i * 42, tam: 34, peso: 600, color: COLOR.suave }));
    });
    y += 280;
  }
  // Las barras por mes.
  if (s.barras && s.barras.some(b => b.valor > 0) && y < tope - 340) {
    y += 40;
    const alto = 230, n = s.barras.length, paso = util / n, w = Math.min(54, paso - 18);
    s.barras.forEach((b, k) => {
      const x = MARGEN + k * paso + (paso - w) / 2, h = b.valor > 0 ? Math.max(10, Math.round(b.valor * alto)) : 4;
      rayas.push({ x, y: y + alto - h, w, h, color: b.valor > 0 ? COLOR.acento1 : "rgba(245,244,241,0.18)" });
      textos.push({ t: b.etiqueta, x: x + w / 2, y: y + alto + 46, tam: 28, peso: 700, color: COLOR.suave, alinear: "center" });
    });
    y += alto + 110;
  }
  // Las líneas (sin montos).
  parrafos(s.lineas, 42, 500, COLOR.tinta, 3);
  // Tu mejor día: lo que hiciste.
  (s.cosas || []).filter(c => !ES_MONTO(c)).slice(0, 5).forEach(c => {
    if (y > tope) return;
    lineas(`✓ ${c}`, 42, 600, util, m).slice(0, 2).forEach(t => { if (y <= tope) { poner(t, 42, 600, COLOR.tinta); y += 56; } });
    y += 12;
  });
  // La frase del año.
  if (s.frase && s.frase.texto && y < tope - 140) {
    y += 30;
    lineas(`«${s.frase.texto}»`, 46, 600, util, m).slice(0, 5).forEach(t => { if (y <= tope) { poner(t, 46, 600, COLOR.acento2); y += 60; } });
    if (s.frase.de && y <= tope) { y += 6; poner(`— ${s.frase.de}`, 34, 600, COLOR.suave); y += 50; }
  }
  // Contra el año anterior.
  if (s.lista && s.lista.length) {
    y += 20;
    s.lista.filter(x => !ES_MONTO(x.texto)).slice(0, 6).forEach(x => {
      if (y > tope) return;
      poner(`${x.signo > 0 ? "▲" : "▼"} ${x.texto}`, 50, 700, x.signo > 0 ? COLOR.bueno : COLOR.acento2);
      y += 78;
    });
  }
  return fin();

  function fin() {
    textos.push({ t: "Manolo", x: ANCHO / 2, y: ALTO - 110, tam: 36, peso: 800, color: COLOR.suave, alinear: "center", espaciado: 2 });
    return { ancho: ANCHO, alto: ALTO, textos, rayas, imagenes };
  }
}

// y: resultado de ResumenAnio.anio(). La imagen final con lo mejor del año:
// sin Finanzas y sin dinero.
function planAnio(y, medir) {
  const m = medir || medirAprox;
  const textos = [], rayas = [];
  const util = ANCHO - 2 * MARGEN, tope = ALTO - 230;
  let h = 210;
  const poner = (t, tam, peso, color, extra) => { textos.push(Object.assign({ t, x: MARGEN, y: h, tam, peso, color }, extra || {})); };
  poner("MI AÑO EN MANOLO", 40, 800, COLOR.acento2, { espaciado: 6 });
  h += 200;
  poner(String(y.anio), 200, 800, COLOR.acento1);
  h += 76;
  if (!y.completo && y.hasta) {
    poner(`Hasta el ${Number(y.hasta.slice(8, 10))} de ${MESES_LARGOS[Number(y.hasta.slice(5, 7)) - 1]}`, 40, 600, COLOR.suave);
    h += 56;
  }
  rayas.push({ x: MARGEN, y: h, w: 160, h: 10, color: COLOR.acento1 });
  h += 150;
  if (y.diasActivos) {
    poner(String(y.diasActivos).replace(/\B(?=(\d{3})+(?!\d))/g, "."), 150, 800, COLOR.tinta);
    h += 66;
    poner(y.diasActivos === 1 ? "día con algo anotado" : "días con algo anotado", 44, 600, COLOR.suave);
    h += 70;
  }
  const dest = (y.destacados || []).filter(x => !ES_DINERO(x.texto)).slice(0, 6);
  if (dest.length) {
    h += 50;
    poner("LO MÁS DESTACADO", 34, 800, COLOR.acento2, { espaciado: 4 });
    h += 76;
    dest.forEach(x => {
      if (h > tope) return;
      lineas(`${x.icono} ${x.texto}`, 50, 700, util, m).slice(0, 2).forEach(t => { if (h <= tope) { poner(t, 50, 700, COLOR.tinta); h += 66; } });
      h += 16;
    });
  }
  const S = y.secciones || {};
  const extra = [];
  if (S.libros && S.libros.libroDelAnio) extra.push(`📚 Libro del año: «${S.libros.libroDelAnio.titulo}»`);
  if (y.mejorMes) extra.push(`🗓️ Mi mejor mes: ${y.mejorMes.nombre}`);
  if (y.wrapped && y.wrapped.tipo) extra.push(`${y.wrapped.tipo.emoji} Mi tipo de ${y.anio}: ${y.wrapped.tipo.nombre}`);
  extra.filter(t => !ES_DINERO(t)).forEach(t => {
    if (h > tope - 60) return;
    h += 10;
    lineas(t, 40, 600, util, m).slice(0, 2).forEach(l => { if (h <= tope) { poner(l, 40, 600, COLOR.suave); h += 54; } });
  });
  textos.push({ t: "Manolo", x: ANCHO / 2, y: ALTO - 110, tam: 36, peso: 800, color: COLOR.suave, alinear: "center", espaciado: 2 });
  return { ancho: ANCHO, alto: ALTO, textos, rayas };
}

function dibujar(canvas, p) {
  canvas.width = p.ancho;
  canvas.height = p.alto;
  const c = canvas.getContext("2d");
  const g = c.createLinearGradient(0, 0, 0, p.alto);
  g.addColorStop(0, COLOR.fondo1);
  g.addColorStop(1, COLOR.fondo2);
  c.fillStyle = g;
  c.fillRect(0, 0, p.ancho, p.alto);
  // Un brillo naranja arriba, como el resto de la app.
  const r = c.createRadialGradient(p.ancho * 0.85, 0, 0, p.ancho * 0.85, 0, p.ancho * 0.9);
  r.addColorStop(0, "rgba(255,122,48,0.28)");
  r.addColorStop(1, "rgba(255,122,48,0)");
  c.fillStyle = r;
  c.fillRect(0, 0, p.ancho, p.alto);
  const forma = (x, y, w, h, r) => { c.beginPath(); if (c.roundRect) c.roundRect(x, y, w, h, r); else c.rect(x, y, w, h); };
  (p.rayas || []).forEach(x => { c.fillStyle = x.color; forma(x.x, x.y, x.w, x.h, x.r != null ? x.r : x.h / 2); c.fill(); });
  // Las fotos (la de una carta): recortadas a su forma; "contener" o "cubrir".
  (p.imagenes || []).forEach(x => {
    const iw = x.img && (x.img.naturalWidth || x.img.width), ih = x.img && (x.img.naturalHeight || x.img.height);
    if (!iw || !ih) return;
    c.save();
    forma(x.x, x.y, x.w, x.h, x.r || 0);
    c.clip();
    if (x.fondo) { c.fillStyle = x.fondo; c.fillRect(x.x, x.y, x.w, x.h); }
    const k = x.ajuste === "contener" ? Math.min(x.w / iw, x.h / ih) : Math.max(x.w / iw, x.h / ih);
    try { c.drawImage(x.img, x.x + (x.w - iw * k) / 2, x.y + (x.h - ih * k) / 2, iw * k, ih * k); } catch (e) { /* sin la foto */ }
    c.restore();
  });
  p.textos.forEach(x => {
    c.font = fuenteDe(x.peso, x.tam, x.fuente, x.italica);
    c.fillStyle = x.color;
    c.textAlign = x.alinear || "left";
    c.textBaseline = "alphabetic";
    if (x.espaciado && "letterSpacing" in c) c.letterSpacing = `${x.espaciado}px`;
    c.fillText(x.t, x.x, x.y);
    if ("letterSpacing" in c) c.letterSpacing = "0px";
  });
  return canvas;
}
// La medida real de un canvas (para cortar las líneas igual que se dibujan).
function medidor(canvas) {
  const c = canvas.getContext("2d");
  return (t, tam, peso, fuente) => { c.font = fuenteDe(peso || 400, tam, fuente); return c.measureText(t).width; };
}
function fuenteDe(peso, tam, fuente, italica) {
  const familia = fuente === "mono" ? 'ui-monospace, "SF Mono", Menlo, Consolas, monospace' : fuente === "serif" ? '"Fraunces", Georgia, serif' : '"DM Sans", system-ui, sans-serif';
  return `${italica ? "italic " : ""}${peso} ${tam}px ${familia}`;
}

return { ANCHO, ALTO, ES_DINERO, ES_MONTO, lineas, cortar, medirAprox, planSemana, planDiapositiva, planAnio, dibujar, medidor };
});
