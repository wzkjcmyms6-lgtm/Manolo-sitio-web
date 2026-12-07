// ---------- "Tu año en Manolo" (D-140; el Wrapped, D-173) ----------
// Historias a pantalla completa con todo tu año: el contenido lo arma
// js/resumen-anio.js con lo que cada sección ya tiene en memoria (las
// adivinanzas, las cartas, los recibos y lo demás, con js/wrapped-motor.js).
// Se maneja como las historias del teléfono:
// - avanza solo (de 6 a 10 segundos, según cuánto texto tenga) y siempre
//   está a la vista el botón de Pausa; mantener apretado también pausa;
// - tocar a la derecha avanza y a la izquierda vuelve; deslizar también;
// - teclado: flechas, Escape y P (pausa);
// - con "menos movimiento" (prefers-reduced-motion) no avanza solo y no
//   anima nada: todo aparece de una vez.
// Las adivinanzas esperan tu respuesta (o "Saltar"); las cartas se dan
// vuelta al tocarlas. Cada historia tiene "Compartir" (imagen 1080 × 1920,
// sin montos de dinero) y la última, "Compartir tu año" (sin Finanzas).
// Se abre desde el menú ☰ y el pie de Inicio ("Tu año") y, del 1 de
// diciembre al 31 de enero, desde una tarjeta en Inicio ("Ahora no" la
// cierra para ese año).
(function () {
"use strict";
const R = window.ResumenMotor, Y = window.ResumenAnio, F = window.ResumenFuentes, I = window.ResumenImagen;
if (!R || !Y || !F) return;
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const CLAVE = "manolo.anio.visto";   // el año cuya tarjeta cerraste en Inicio
const CLAVE_LIBRO = "manolo.anio.libro";   // tu año como un libro, escrito con la IA (D-174): { año: libro }
const MESES_CORTOS = ["ENE", "FEB", "MAR", "ABR", "MAY", "JUN", "JUL", "AGO", "SEP", "OCT", "NOV", "DIC"];
const CONFETI = ["#ff7a30", "#ffb84d", "#c58cff", "#4cc38a", "#4da3ff", "#ff6b7a", "#ffffff"];
// Un número que se puede animar: 1.234 · 412,6 · 85 % · +12,3 %.
const RE_NUM = /^([+−-]?)(\d{1,3}(?:\.\d{3})+|\d+)(?:,(\d+))?(\s?%)?$/;
let vista = null;   // ver abrir()

const quieto = () => !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
function hoyLocal() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
const fechaCorta = f => `${Number(f.slice(8, 10))} de ${R.MESES_LARGOS[Number(f.slice(5, 7)) - 1]}`;
function leerVisto() { try { return localStorage.getItem(CLAVE) || ""; } catch (e) { return ""; } }
// El libro que escribió la IA para un año (se guarda en el teléfono: no se
// paga dos veces por el mismo).
function leerLibroIA(a) {
  try {
    const l = (JSON.parse(localStorage.getItem(CLAVE_LIBRO) || "{}") || {})[a];
    return l && l.titulo && Array.isArray(l.capitulos) && l.capitulos.length ? l : null;
  } catch (e) { return null; }
}
function guardarLibroIA(a, l) {
  try {
    const todo = JSON.parse(localStorage.getItem(CLAVE_LIBRO) || "{}") || {};
    todo[a] = l;
    localStorage.setItem(CLAVE_LIBRO, JSON.stringify(todo));
  } catch (e) { /* sin almacenamiento: queda mientras está abierto */ }
}
const usd = x => (x < 0.005 ? "menos de un centavo de dólar" : `US$ ${x.toFixed(2).replace(".", ",")}`);
function guardarVisto(a) { try { localStorage.setItem(CLAVE, String(a)); } catch (e) { /* sin almacenamiento */ } }
// La tarjeta de Inicio: en diciembre, este año; en enero, el que terminó.
function anioTarjeta(h) {
  const m = Number(h.slice(5, 7)), a = Number(h.slice(0, 4));
  return m === 12 ? a : m === 1 ? a - 1 : null;
}
// El que abre el menú: el de la tarjeta (si tiene datos); si no, el más nuevo con datos.
function anioPorDefecto(h, anios) {
  const a = anioTarjeta(h) || Number(h.slice(0, 4));
  return anios.includes(a) ? a : (anios[0] || Number(h.slice(0, 4)));
}

// ---- Inicio ----
function renderTarjeta() {
  const el = document.getElementById("anio-inicio");
  if (!el) return;
  const h = hoyLocal(), a = anioTarjeta(h);
  if (!a || leerVisto() === String(a)) { el.hidden = true; el.innerHTML = ""; return; }
  // Solo se calcula con Inicio a la vista (al volver a Inicio se recalcula).
  const ini = document.getElementById("panel-inicio");
  if (ini && ini.hidden) return;
  if (!Y.aniosConDatos(F.datos()).includes(a)) { el.hidden = true; el.innerHTML = ""; return; }
  el.hidden = false;
  el.innerHTML = `<p class="sem-ini-eyebrow"><span class="icon-sm" data-icon="sparkle"></span>Tu año</p>
    <p class="sem-ini-t" id="anio-ini-t">Tu ${a} en Manolo${a === Number(h.slice(0, 4)) ? ", hasta hoy" : ""}</p>
    <p class="anio-ini-sub">Tus entrenos, kilómetros, libros, hábitos, perfumes y más, en historias para ver y compartir.</p>
    <div class="sem-ini-acciones"><button type="button" class="lib-btn lib-btn-chico" data-anio-abrir="${a}">Ver mi año</button>
      <button type="button" class="lib-btn-sec lib-btn-chico" data-anio-listo="${a}">Ahora no</button></div>`;
  if (typeof renderIcons === "function") renderIcons(el);
}

// ---- Las piezas de cada historia ----
// El número grande: lo que se anima va aparte (VoiceOver lee el final).
function cifra(txt) {
  const t = String(txt);
  return RE_NUM.test(t) ? `<span class="anio-cuenta" aria-hidden="true">${esc(t)}</span><span class="visually-hidden">${esc(t)}</span>` : esc(t);
}
function calendario(f) {
  return `<div class="anio-cal" aria-hidden="true"><span>${MESES_CORTOS[Number(f.slice(5, 7)) - 1]}</span><b>${Number(f.slice(8, 10))}</b></div>`;
}
// La carta: al frente la foto (o un ícono) y el nombre; atrás, la rareza y sus números.
function cartaHtml(c, anio, st) {
  const vuelta = !!st.vuelta;
  const src = c.foto ? (st.foto || c.foto.mini || "") : "";
  const arte = src
    ? `<img class="anio-carta-foto" src="${esc(src)}" alt="" data-anio-foto="${esc(c.foto.id)}" data-mini="${esc(c.foto.mini || "")}" data-fuente="${esc(c.foto.fuente || "")}">`
    : `<span class="anio-carta-icono" aria-hidden="true">${esc(c.icono || "✨")}</span>`;
  return `<div class="anio-carta${vuelta ? " is-vuelta" : ""}" data-rareza="${esc(c.rareza.id)}" data-anio-voltear>
      <div class="anio-carta-in">
        <div class="anio-cara is-frente"${vuelta ? ' aria-hidden="true"' : ""}>
          <div class="anio-carta-arte">${arte}</div>
          <div class="anio-carta-pie"><b>${esc(c.nombre)}</b><span>${esc(c.sub)}</span></div>
        </div>
        <div class="anio-cara is-atras"${vuelta ? "" : ' aria-hidden="true"'}>
          <p class="anio-carta-rareza"><span aria-hidden="true">${esc(c.rareza.emoji || "")}</span> ${esc(c.rareza.nombre)}</p>
          <p class="anio-carta-nombre">${esc(c.nombre)}</p>
          <dl class="anio-carta-datos">${(c.datos || []).map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>
          <p class="anio-carta-anio">Tu carta de ${anio}</p>
        </div>
      </div>
    </div>`;
}
function reciboHtml(r, y) {
  const filas = r.items.map((it, k) => `<li><span class="anio-rec-n" aria-hidden="true">${String(k + 1).padStart(2, "0")}</span>
    <span class="anio-rec-nombre">${esc(it.nombre)}</span><span class="anio-rec-v">${esc(it.valor)}${it.pct ? ` <small>${esc(it.pct)}</small>` : ""}</span></li>`).join("");
  const t = r.total;
  return `<div class="anio-recibo-sombra"><div class="anio-recibo">
      <p class="anio-rec-cab">MANOLO · ${y.anio}</p>
      <h2 class="anio-rec-t">${esc(r.titulo)}</h2>
      <p class="anio-rec-fecha">${y.completo ? "Enero a diciembre" : `1 de enero al ${fechaCorta(y.hasta)}`}</p>
      <ol class="anio-rec-items">${filas}</ol>
      ${r.mas ? `<p class="anio-rec-mas">y ${R.miles(r.mas)} más</p>` : ""}
      ${t ? `<p class="anio-rec-total"><span>${esc(String(t.nombre).toUpperCase())}</span><span>${esc(t.valor)}${t.pct ? ` <small>${esc(t.pct)}</small>` : ""}</span></p>` : ""}
      <p class="anio-rec-pie">¡Gracias por tu año!</p>
      <div class="anio-rec-barras" aria-hidden="true"></div>
    </div></div>`;
}
function relacionesHtml(rs) {
  return `<ul class="anio-rel">${rs.map(r => `<li><span class="anio-rel-emoji" aria-hidden="true">${esc(r.emoji || "💬")}</span>
    <span class="anio-rel-area">${esc(r.nombre)}</span><b class="anio-rel-tag">${esc(r.etiqueta)}</b><span class="anio-rel-porque">${esc(r.porque)}</span></li>`).join("")}</ul>`;
}
// l: el de las reglas ({ titulo, capitulos: [{ titulo, texto }] }) o el de
// la IA (los capítulos con su etapa y su nombre, y un cierre).
function libroHtml(l) {
  return `<h2 class="anio-libro-t">${esc(l.titulo)}</h2>
    <ol class="anio-capitulos">${l.capitulos.map(c => `<li><b>${esc(c.titulo)}</b><p>${c.nombre ? `<strong>${esc(c.nombre)}.</strong> ` : ""}${esc(c.texto)}</p></li>`).join("")}</ol>
    ${l.cierre ? `<p class="anio-libro-cierre">${esc(l.cierre)}</p>` : ""}`;
}
// El libro de la IA, como lo muestra libroHtml (y la imagen de compartir).
const libroDeIA = l => ({ titulo: l.titulo, cierre: l.cierre || "",
  capitulos: l.capitulos.map((c, k) => ({ titulo: `Capítulo ${k + 1}${c.etapa ? ` · ${c.etapa}` : ""}`, nombre: c.titulo, texto: c.texto })) });
// Escribirlo con la IA (D-174): el botón, lo que costó y ver uno u otro.
function iaLibroHtml(st, y) {
  const l = st.libro || {}, p = [];
  const viejo = l.guardado && l.guardado.hasta && y.hasta && l.guardado.hasta < y.hasta;
  if (l.escribiendo) p.push(`<button type="button" class="hb-wr-btn is-sec anio-ia-btn" disabled aria-busy="true">Escribiendo…</button>`);
  else {
    if (l.guardado) {
      p.push(`<p class="anio-ia-nota">${l.ver ? `Escrito con la IA${l.guardado.costo != null ? ` · costó ${esc(usd(l.guardado.costo))}` : ""}.` : "Escrito con las reglas de Manolo."}</p>`,
        `<button type="button" class="hb-wr-btn is-sec anio-ia-btn" data-anio-libro-ver>${l.ver ? "Ver el de Manolo" : "Ver el de la IA"}</button>`);
    }
    if (l.puede && (!l.guardado || viejo)) {
      p.push(`<button type="button" class="hb-wr-btn is-sec anio-ia-btn" data-anio-libro-ia><span aria-hidden="true">✨</span> ${l.guardado ? "Escribirlo de nuevo con la IA" : "Escribirlo con la IA"}</button>`);
      if (!l.guardado) p.push(`<p class="anio-ia-nota">A la IA solo le llegan las cifras de tu año (ni montos ni nombres). Cuesta unos centavos de dólar.</p>`);
    } else if (!l.guardado && l.sinInternet) p.push(`<p class="anio-ia-nota">Para escribirlo con la IA hace falta internet.</p>`);
  }
  if (l.error) p.push(`<p class="anio-ia-error">${esc(l.error)}</p>`);
  return p.length ? `<div class="anio-ia">${p.join("")}</div>` : "";
}
function maquinaHtml(m) {
  const ult = m.anios.length - 1;
  const este = k => (k === ult ? ' class="is-este"' : "");
  return `<table class="anio-maquina"><caption class="visually-hidden">Tu año contra los anteriores</caption>
    <thead><tr><th scope="col"><span class="visually-hidden">Qué</span></th>${m.anios.map((a, k) => `<th scope="col"${este(k)}>${a}</th>`).join("")}</tr></thead>
    <tbody>${m.filas.map(f => `<tr><th scope="row">${esc(f.nombre)}</th>${f.valores.map((v, k) => `<td${este(k)}>${esc(v)}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
}

// ---- Una historia ----
// st: { respuesta (la de la adivinanza: undefined sin contestar, -1 saltada),
//       vuelta (la carta), foto (la URL de la foto, si ya cargó), auto }
function slideHtml(s, y, anios, st) {
  st = st || {};
  const p = [];
  if (s.eyebrow) p.push(`<p class="hb-wr-eyebrow">${esc(s.eyebrow)}</p>`);
  // La adivinanza: primero la pregunta; el número, después de contestar.
  if (s.adivina && st.respuesta === undefined) {
    p.push(`<h2 class="hb-wr-t anio-pregunta">${esc(s.adivina.pregunta)}</h2>`,
      `<div class="anio-opciones" role="group" aria-label="Elige una">${s.adivina.opciones.map((o, k) => `<button type="button" class="anio-opcion" data-anio-opcion="${k}">${esc(o)}</button>`).join("")}</div>`,
      `<button type="button" class="anio-saltar" data-anio-opcion="-1">Saltar</button>`);
    return p.join("");
  }
  if (s.adivina && st.respuesta >= 0) {
    const bien = st.respuesta === s.adivina.correcta;
    p.push(`<p class="anio-resultado${bien ? " is-bien" : ""}" tabindex="-1">${bien ? "🎯 ¡Le atinaste!" : `Eran ${esc(s.adivina.opciones[s.adivina.correcta])} (elegiste ${esc(s.adivina.opciones[st.respuesta])})`}</p>`);
  }
  if (s.fecha) p.push(calendario(s.fecha));
  if (s.grande) p.push(`<p class="hb-wr-grande${RE_NUM.test(String(s.grande)) || /\d/.test(String(s.grande)) ? "" : " anio-emoji"}">${cifra(s.grande)}</p>`);
  if (s.titulo) p.push(`<h2 class="hb-wr-t">${esc(s.titulo)}</h2>`);
  if (s.tipo === "carta" && s.carta) p.push(cartaHtml(s.carta, y.anio, st),
    `<button type="button" class="hb-wr-btn is-sec anio-voltear" data-anio-voltear aria-pressed="${st.vuelta ? "true" : "false"}">Dar vuelta la carta</button>`);
  if (s.tipo === "recibo" && s.recibo) p.push(reciboHtml(s.recibo, y));
  if (s.tipo === "relaciones" && s.relaciones) p.push(relacionesHtml(s.relaciones));
  if (s.tipo === "libro" && s.libro) {
    const l = st.libro || {};
    p.push(libroHtml(l.guardado && l.ver ? libroDeIA(l.guardado) : s.libro), iaLibroHtml(st, y));
  }
  if (s.tipo === "maquina" && s.maquina) p.push(maquinaHtml(s.maquina));
  if (s.numeros) p.push(`<div class="anio-numeros">${s.numeros.map(n => `<div><b>${cifra(n.valor)}</b><span>${esc(n.etiqueta)}</span></div>`).join("")}</div>`);
  if (s.barras && s.barras.some(b => b.valor > 0)) {
    p.push(`<ol class="hb-wr-meses" aria-label="Por mes">${s.barras.map(b => `<li aria-label="${esc(b.texto)}">
      <span class="hb-wr-mes-col" aria-hidden="true"><span style="height:${b.valor > 0 ? Math.max(4, Math.round(b.valor * 100)) : 0}%"></span></span>
      <span class="hb-wr-mes-l" aria-hidden="true">${esc(b.etiqueta)}</span></li>`).join("")}</ol>`);
  }
  (s.lineas || []).forEach(l => p.push(`<p class="hb-wr-p">${esc(l)}</p>`));
  if (s.cosas && s.cosas.length) p.push(`<ul class="anio-cosas">${s.cosas.map(c => `<li>${esc(c)}</li>`).join("")}</ul>`);
  if (s.frase) p.push(`<blockquote class="anio-frase"><p>«${esc(s.frase.texto)}»</p>${s.frase.de ? `<cite>${esc(s.frase.de)}</cite>` : ""}</blockquote>`);
  if (s.lista && s.lista.length) {
    if (s.listaT) p.push(`<p class="anio-lista-t">${esc(s.listaT)}</p>`);
    p.push(`<ul class="anio-lista${s.listaT ? " is-chica" : ""}">${s.lista.map(x => `<li class="${x.signo > 0 ? "is-bien" : "is-mal"}"><span aria-hidden="true">${x.signo > 0 ? "▲" : "▼"}</span> ${esc(x.texto)}</li>`).join("")}</ul>`);
  }
  if (s.pista) p.push(`<p class="hb-wr-pista">${st.auto ? "Avanza solo. Toca a la derecha para adelantar, a la izquierda para volver, o mantén apretado para pausar." : "Toca a la derecha para avanzar y a la izquierda para volver."}</p>`);
  if (s.privado) p.push(`<p class="anio-privado">Solo para ti: no entra en «Compartir tu año» y su imagen no lleva montos.</p>`);
  const acc = [];
  // El Wrapped de Hábitos solo si existe para ese año (lo arma js/habitos.js).
  const hab = y.secciones && y.secciones.habitos;
  if (s.habitos && hab && hab.conWrapped && window.HabitosApp && HabitosApp.abrirWrapped) acc.push(`<button type="button" class="hb-wr-btn is-sec" data-anio-hab="${y.anio}">Ver tu año en hábitos</button>`);
  if (s.cierre && y.hayDatos) acc.push(`<button type="button" class="hb-wr-btn" data-anio-compartir-todo>Compartir tu año</button>`, `<button type="button" class="hb-wr-btn is-sec" data-anio-ir="0">Verlo otra vez</button>`);
  else if (s.id !== "portada" && !s.cierre) acc.push(`<button type="button" class="hb-wr-btn is-sec anio-compartir" data-anio-compartir><span class="icon-sm" data-icon="send"></span>Compartir</button>`);
  if (acc.length) p.push(`<div class="hb-wr-acciones">${acc.join("")}</div>`);
  if (s.cierre && anios.length > 1) p.push(`<div class="anio-otros"><span>Otros años</span>${anios.filter(x => x !== y.anio).slice(0, 6).map(x => `<button type="button" class="hb-wr-btn is-sec" data-anio-otro="${x}">${x}</button>`).join("")}</div>`);
  return p.join("");
}

// Cuánto dura cada historia (ms): de 6 a 10 segundos según el texto; las
// cartas, los recibos y las tablas, un poco más. La última no avanza.
function duracion(s, ultima) {
  if (ultima || s.cierre) return 0;
  if (s.tipo === "recibo" || s.tipo === "relaciones" || s.tipo === "libro" || s.tipo === "maquina") return 10000;
  if (s.tipo === "carta") return 9000;
  const txt = [s.eyebrow, s.titulo, s.grande, s.frase && s.frase.texto].concat(s.lineas || [], s.cosas || [],
    (s.lista || []).map(x => x.texto), (s.numeros || []).map(n => `${n.valor} ${n.etiqueta}`)).filter(Boolean).join(" ");
  return Math.max(6000, Math.min(10000, 4000 + txt.length * 30));
}

// ---- El visor ----
function abrir(anioN) {
  if (vista) cerrar(true);
  const h = hoyLocal();
  const anios = Y.aniosConDatos(F.datos());
  const a = Number(anioN) || anioPorDefecto(h, anios);
  const y = Y.anio(F.datos({ anio: a }), a);
  if (!y) return;
  const slides = Y.diapositivas(y);
  const auto = !quieto();
  const el = document.createElement("div");
  el.className = `hb-wrapped anio-wrapped${auto ? " is-auto" : ""}`;
  el.setAttribute("role", "dialog");
  el.setAttribute("aria-modal", "true");
  el.setAttribute("aria-label", `Tu ${a} en Manolo`);
  el.innerHTML = `<div class="hb-wr-progreso" aria-hidden="true">${slides.map(() => "<span><i></i></span>").join("")}</div>
    ${auto ? `<button type="button" class="anio-pausa" data-anio-pausa aria-pressed="false" aria-label="Pausa"><span data-icon="pause"></span></button>` : ""}
    <button type="button" class="hb-wr-cerrar" data-anio-cerrar aria-label="Cerrar el resumen del año"><span data-icon="close"></span></button>
    <button type="button" class="hb-wr-zona is-prev" data-anio-paso="-1" aria-label="Anterior"></button>
    <button type="button" class="hb-wr-zona is-next" data-anio-paso="1" aria-label="Siguiente"></button>
    <div class="hb-wr-slide" aria-live="polite"></div>
    <p class="hb-wr-cuenta" aria-hidden="true"></p>
    <p class="visually-hidden" aria-live="polite" data-anio-aviso></p>`;
  document.body.appendChild(el);
  document.body.classList.add("sheet-open");
  if (typeof renderIcons === "function") renderIcons(el);
  vista = {
    el, slides, i: -1, anterior: document.activeElement, y, anios: anios.includes(a) ? anios : [a].concat(anios),
    auto, dur: 0, pausa: false, retenido: false, oculto: !!document.hidden, esperando: false, enfocado: false,
    respuestas: {}, vueltas: {}, fotos: {}, toque: null, tRetener: 0, sinClic: 0,
    libro: { guardado: leerLibroIA(a), ver: !!leerLibroIA(a), escribiendo: false, error: "" }
  };
  // ¿Se puede escribir tu libro con la IA? (el puente contesta una vez por sesión)
  if (window.RopaIA && RopaIA.puente && RopaIA.puente() && y.wrapped && y.wrapped.ia) RopaIA.quien();
  el.addEventListener("click", clic);
  el.addEventListener("pointerdown", apretar);
  el.addEventListener("pointermove", mover);
  el.addEventListener("pointerup", soltar);
  el.addEventListener("pointercancel", soltar);
  el.addEventListener("animationend", finBarra);
  el.addEventListener("focusin", enfoque);
  el.addEventListener("focusout", enfoque);
  el.addEventListener("error", fotoRota, true);
  document.addEventListener("keydown", tecla);
  document.addEventListener("visibilitychange", visibilidad);
  // Las fotos de las cartas (del teléfono) se cargan antes de llegar a ellas.
  slides.forEach(s => { if (s.carta && s.carta.foto) cargarFoto(s.carta.foto); });
  ir(0);
  el.querySelector(".hb-wr-cerrar").focus();
}
function estadoDe(s) {
  const v = vista;
  const st = { respuesta: v.respuestas[s.id], vuelta: !!v.vueltas[s.id], foto: s.carta && s.carta.foto ? v.fotos[s.carta.foto.id] : null, auto: v.auto };
  if (s.tipo === "libro") {
    const I = window.RopaIA, ia = !!(v.y.wrapped && v.y.wrapped.ia);
    st.libro = Object.assign({}, v.libro, {
      puede: !!(ia && I && I.libroDelAnio && I.libroDelAnio() && navigator.onLine !== false),
      sinInternet: !!(ia && I && I.sinInternet && I.sinInternet())
    });
  }
  return st;
}
function ir(i, otraVez) {
  if (!vista) return;
  const v = vista, { el, slides } = v;
  const j = Math.max(0, Math.min(slides.length - 1, i));
  if (j === v.i && !otraVez) return;
  const nueva = j !== v.i;
  v.i = j;
  const s = slides[j], ultima = j === slides.length - 1;
  el.dataset.tema = s.tema;
  el.dataset.diapo = s.id;
  if (s.tipo) el.dataset.tipo = s.tipo; else delete el.dataset.tipo;
  const slide = el.querySelector(".hb-wr-slide");
  slide.innerHTML = slideHtml(s, v.y, v.anios, estadoDe(s));
  if (nueva) {
    slide.scrollTop = 0;   // cada historia empieza desde arriba
    const c = el.querySelector(".anio-confeti");   // el confeti es de la historia que se fue
    if (c) c.remove();
  }
  Array.from(slide.children).forEach((c, k) => c.style.setProperty("--i", k));
  el.querySelectorAll(".hb-wr-progreso span").forEach((b, k) => {
    b.classList.toggle("is-visto", k < j);
    b.classList.toggle("is-on", k === j);
    b.classList.toggle("is-fin", k === j && ultima);
  });
  el.querySelector(".is-prev").disabled = j === 0;
  el.querySelector(".is-next").disabled = ultima;
  if (typeof renderIcons === "function") renderIcons(slide);
  // El número grande se achica hasta caber en pantallas angostas.
  const g = slide.querySelector(".hb-wr-grande");
  if (g) {
    let fs = parseFloat(getComputedStyle(g).fontSize);
    while (g.scrollWidth > g.clientWidth && fs > 36) { fs -= 4; g.style.fontSize = `${fs}px`; }
  }
  v.esperando = !!(s.adivina && v.respuestas[s.id] === undefined);
  v.dur = duracion(s, ultima);
  reiniciarBarra();
  actualizar();
  if (!v.esperando && !quieto()) {
    slide.querySelectorAll(".anio-cuenta").forEach(contar);
    if (s.fiesta) confeti();
  }
  if (!el.contains(document.activeElement) || document.activeElement.disabled) el.querySelector(".hb-wr-cerrar").focus();
}
// La barra de la historia: una animación de CSS que dura lo que la historia;
// al terminar (animationend) pasa a la siguiente. En pausa, se congela.
function reiniciarBarra() {
  const v = vista;
  if (!v || !v.auto) return;
  v.el.style.setProperty("--dur", `${Math.max(1, v.dur)}ms`);
  const b = v.el.querySelector(".hb-wr-progreso .is-on i");
  if (b) { b.style.animation = "none"; void b.offsetWidth; b.style.animation = ""; }
}
function parada() {
  const v = vista;
  return !v || !v.auto || v.pausa || v.retenido || v.oculto || v.esperando || v.enfocado || v.libro.escribiendo;
}
function actualizar() {
  const v = vista;
  if (!v) return;
  v.el.classList.toggle("is-quieto", parada());
  const b = v.el.querySelector("[data-anio-pausa]");
  if (b && b.getAttribute("aria-pressed") !== String(v.pausa)) {
    b.setAttribute("aria-pressed", String(v.pausa));
    b.innerHTML = `<span data-icon="${v.pausa ? "play" : "pause"}"></span>`;
    if (typeof renderIcons === "function") renderIcons(b);
  }
  v.el.querySelector(".hb-wr-cuenta").textContent = `${v.i + 1} de ${v.slides.length}${v.pausa ? " · En pausa" : ""}`;
}
function finBarra(e) {
  const v = vista;
  if (!v || e.animationName !== "anio-avance" || !e.target.closest(".is-on")) return;
  if (parada() || v.i >= v.slides.length - 1) return;
  ir(v.i + 1);
}
function pausar(si) {
  if (!vista || !vista.auto) return;
  vista.pausa = !!si;
  actualizar();
}
function visibilidad() {
  if (!vista) return;
  vista.oculto = !!document.hidden;
  actualizar();
}
// Con el teclado en un botón de la historia (Compartir, una opción), no
// avanza sola: así no se va mientras eliges.
function enfoque() {
  setTimeout(() => {
    if (!vista) return;
    const a = document.activeElement;
    try { vista.enfocado = !!(a && a.matches && a.matches(".hb-wr-slide button:focus-visible")); } catch (e) { vista.enfocado = false; }
    actualizar();
  }, 0);
}
function cerrar(rapido) {
  if (!vista) return;
  const { el, anterior } = vista;
  clearTimeout(vista.tRetener);
  vista = null;
  document.removeEventListener("keydown", tecla);
  document.removeEventListener("visibilitychange", visibilidad);
  const fin = () => {
    el.remove();
    document.body.classList.toggle("sheet-open", !!document.querySelector(".js-sheet:not([hidden]), .hb-wrapped"));
    if (anterior && anterior.focus && document.contains(anterior)) anterior.focus();
  };
  if (rapido) fin();
  else { el.classList.add("closing"); setTimeout(fin, 200); }
}
function tecla(e) {
  if (!vista) return;
  if (e.key === "Escape") { e.preventDefault(); cerrar(); }
  else if (e.key === "ArrowRight") { e.preventDefault(); ir(vista.i + 1); }
  else if (e.key === "ArrowLeft") { e.preventDefault(); ir(vista.i - 1); }
  else if ((e.key === "p" || e.key === "P") && vista.auto && !e.metaKey && !e.ctrlKey && !e.altKey) { e.preventDefault(); pausar(!vista.pausa); }
  else if (e.key === "Tab") {
    // El foco no sale del resumen mientras está abierto.
    const f = Array.from(vista.el.querySelectorAll("button:not([disabled])"));
    const k = f.indexOf(document.activeElement);
    e.preventDefault();
    f[(k + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
  }
}

// ---- Tocar, mantener y deslizar ----
// Mantener apretado (más de 200 ms) pausa mientras dure; deslizar a la
// izquierda o la derecha cambia de historia. Los botones de la historia
// (opciones, Compartir) funcionan como siempre.
function apretar(e) {
  const v = vista;
  if (!v || (e.pointerType === "mouse" && e.button !== 0)) return;
  if (e.target.closest("button:not(.hb-wr-zona), a")) return;
  clearTimeout(v.tRetener);
  v.toque = { x: e.clientX, y: e.clientY, id: e.pointerId };
  if (v.auto) v.tRetener = setTimeout(() => { if (vista === v && v.toque) { v.retenido = true; actualizar(); } }, 200);
}
function mover(e) {
  const v = vista;
  if (!v || !v.toque || e.pointerId !== v.toque.id) return;
  if (Math.abs(e.clientX - v.toque.x) > 12 || Math.abs(e.clientY - v.toque.y) > 12) clearTimeout(v.tRetener);
}
function soltar(e) {
  const v = vista;
  if (!v || !v.toque || e.pointerId !== v.toque.id) return;
  const t = v.toque;
  v.toque = null;
  clearTimeout(v.tRetener);
  const dx = e.clientX - t.x, dy = e.clientY - t.y;
  const deslizo = e.type === "pointerup" && Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5;
  if (v.retenido) { v.retenido = false; v.sinClic = performance.now() + 450; actualizar(); }
  if (deslizo) { v.sinClic = performance.now() + 450; ir(v.i + (dx < 0 ? 1 : -1)); }
}

function clic(e) {
  const v = vista;
  if (!v) return;
  // Después de mantener apretado o deslizar, el "clic" que sigue no cuenta.
  if (performance.now() < v.sinClic && !e.target.closest("[data-anio-cerrar], [data-anio-pausa]")) { e.preventDefault(); e.stopPropagation(); return; }
  if (e.target.closest("[data-anio-cerrar]")) { cerrar(); return; }
  if (e.target.closest("[data-anio-pausa]")) { pausar(!v.pausa); return; }
  const op = e.target.closest("[data-anio-opcion]");
  if (op) { responder(Number(op.dataset.anioOpcion)); return; }
  if (e.target.closest("[data-anio-voltear]")) { voltear(); return; }
  if (e.target.closest("[data-anio-libro-ia]")) { escribirLibro(); return; }
  if (e.target.closest("[data-anio-libro-ver]")) { v.libro.ver = !v.libro.ver; ir(v.i, true); enfocarLibro(); return; }
  const z = e.target.closest("[data-anio-paso]");
  if (z) { ir(v.i + Number(z.dataset.anioPaso)); return; }
  const irA = e.target.closest("[data-anio-ir]");
  if (irA) { ir(Number(irA.dataset.anioIr)); return; }
  const o = e.target.closest("[data-anio-otro]");
  if (o) { abrir(Number(o.dataset.anioOtro)); return; }
  const hb = e.target.closest("[data-anio-hab]");
  if (hb) {
    // El Wrapped completo de Hábitos (js/habitos.js), con sus diapositivas.
    const a = Number(hb.dataset.anioHab);
    cerrar(true);
    try { HabitosApp.abrirWrapped(a); } catch (err) { console.warn("Tu año:", err); }
    return;
  }
  if (e.target.closest("[data-anio-compartir]")) {
    let s = v.slides[v.i];
    const st = estadoDe(s);
    // El libro que ves: el de la IA o el de las reglas.
    if (s.tipo === "libro" && v.libro.guardado && v.libro.ver) {
      const l = libroDeIA(v.libro.guardado);
      s = Object.assign({}, s, { libro: { titulo: l.titulo, cierre: l.cierre, capitulos: l.capitulos.map(c => ({ titulo: c.titulo, texto: c.nombre ? `${c.nombre}. ${c.texto}` : c.texto })) } });
    }
    compartir(I && I.planDiapositiva ? c => I.planDiapositiva(s, c, v.y.anio, { foto: fotoLista(s), vuelta: st.vuelta }) : null, `mi-${v.y.anio}-${s.id}.png`);
    return;
  }
  if (e.target.closest("[data-anio-compartir-todo]")) { compartir(I && I.planAnio ? c => I.planAnio(v.y, c) : null, `mi-${v.y.anio}-en-manolo.png`); return; }
  // Tocar la historia (fuera de un botón) también avanza o vuelve, como las
  // zonas de los costados: la historia se puede deslizar si no entra.
  if (e.target.closest(".hb-wr-slide") && !e.target.closest("button, a")) ir(v.i + (e.clientX < window.innerWidth * 0.3 ? -1 : 1));
}

// ---- Adivina ----
function responder(k) {
  const v = vista, s = v && v.slides[v.i];
  if (!s || !s.adivina || v.respuestas[s.id] !== undefined) return;
  v.respuestas[s.id] = k;
  ir(v.i, true);
  if (k === s.adivina.correcta) confeti();
  const r = v.el.querySelector(".anio-resultado");
  if (r) r.focus({ preventScroll: true });
}

// ---- Tu año como un libro, con la IA (D-174) ----
// Solo le llegan las cifras del año (y.wrapped.ia: nada de nombres, títulos
// ni montos). Mientras escribe, la historia no avanza; lo que escribió se
// guarda en el teléfono para ese año y se puede volver al de las reglas. Si
// falla, queda el de las reglas (y dice lo que costó, si costó algo).
async function escribirLibro() {
  const v = vista, I = window.RopaIA;
  if (!v || !I || !I.escribirLibro || !v.y.wrapped || !v.y.wrapped.ia || v.libro.escribiendo) return;
  const cifras = v.y.wrapped.ia;
  v.libro.escribiendo = true;
  v.libro.error = "";
  ir(v.i, true);
  try {
    const j = await I.escribirLibro(cifras);
    if (vista !== v) return;
    const l = j && j.libro;
    if (!l || !l.titulo || !Array.isArray(l.capitulos) || !l.capitulos.length) throw new Error("La IA contestó algo raro. Intenta de nuevo.");
    v.libro.guardado = {
      titulo: String(l.titulo), cierre: String(l.cierre || ""), hasta: v.y.hasta, costo: typeof j.costo === "number" ? j.costo : null,
      capitulos: l.capitulos.slice(0, cifras.etapas.length).map((c, k) => ({ etapa: cifras.etapas[k].nombre, titulo: String(c.titulo || ""), texto: String(c.texto || "") }))
    };
    v.libro.ver = true;
    guardarLibroIA(v.y.anio, v.libro.guardado);
  } catch (e) {
    if (vista !== v) return;
    const costo = e && e.datos && typeof e.datos.costo === "number" ? e.datos.costo : null;
    v.libro.error = `${(e && e.message) || "La IA no pudo. Intenta de nuevo."}${costo != null ? ` (Costó ${usd(costo)}.)` : ""} Queda el de Manolo.`;
  }
  v.libro.escribiendo = false;
  if (vista !== v) return;
  if (v.slides[v.i].tipo === "libro") { ir(v.i, true); enfocarLibro(); } else actualizar();
}
// Después de escribirlo o de cambiar de versión, el foco va al título (VoiceOver lo lee).
function enfocarLibro() {
  const t = vista && vista.el.querySelector(".anio-libro-t");
  if (t) { t.setAttribute("tabindex", "-1"); t.focus({ preventScroll: true }); }
}

// ---- Las cartas ----
function voltear() {
  const v = vista, s = v && v.slides[v.i];
  const c = v && v.el.querySelector(".anio-carta");
  if (!s || !c) return;
  const vuelta = !c.classList.contains("is-vuelta");
  v.vueltas[s.id] = vuelta;
  c.classList.toggle("is-vuelta", vuelta);
  const frente = c.querySelector(".is-frente"), atras = c.querySelector(".is-atras");
  if (vuelta) { frente.setAttribute("aria-hidden", "true"); atras.removeAttribute("aria-hidden"); }
  else { atras.setAttribute("aria-hidden", "true"); frente.removeAttribute("aria-hidden"); }
  const b = v.el.querySelector(".anio-voltear");
  if (b) b.setAttribute("aria-pressed", String(vuelta));
  avisar(vuelta ? `${s.carta.rareza.nombre}. ${(s.carta.datos || []).map(([k, x]) => `${k}: ${x}`).join(". ")}.` : s.carta.nombre);
  if (vuelta && s.carta.rareza.id === "legendaria") confeti();
  // Para leer lo de atrás: la historia vuelve a contar desde cero.
  reiniciarBarra();
}
function avisar(t) {
  const a = vista && vista.el.querySelector("[data-anio-aviso]");
  if (a) { a.textContent = ""; setTimeout(() => { a.textContent = t; }, 50); }
}
function fuenteFotos(f) {
  const D = f.fuente === "perfumes" ? window.PerfumesDatos : f.fuente === "ropa" ? window.RopaDatos : null;
  return D && D.Fotos && D.Fotos.url ? D.Fotos : null;
}
function cargarFoto(f) {
  const Fo = fuenteFotos(f), v = vista;
  if (!Fo || !f.id) return;
  Fo.url(f.id, "media").then(u => {
    if (!u || vista !== v) return;
    const img = new Image();
    img.src = u;
    return (img.decode ? img.decode() : Promise.resolve()).then(() => {
      if (vista !== v) return;
      v.fotos[f.id] = u;
      v.el.querySelectorAll("img[data-anio-foto]").forEach(x => { if (x.dataset.anioFoto === f.id) x.src = u; });
    });
  }).catch(() => {});
}
// Si la foto grande ya no está (se liberó), queda la miniatura.
function fotoRota(e) {
  const img = e.target;
  if (!vista || !img || img.tagName !== "IMG" || !img.dataset.anioFoto) return;
  delete vista.fotos[img.dataset.anioFoto];
  if (img.dataset.mini && img.getAttribute("src") !== img.dataset.mini) img.src = img.dataset.mini;
}
// La foto para la imagen de compartir: la que se ve (ya cargada).
function fotoLista(s) {
  const img = vista && s.carta && vista.el.querySelector("img.anio-carta-foto");
  return img && img.complete && img.naturalWidth ? img : null;
}

// ---- Números que suben y confeti ----
function contar(elm) {
  const fin = elm.textContent.trim();
  const m = RE_NUM.exec(fin);
  if (!m) return;
  const dec = m[3] ? m[3].length : 0;
  const valor = Number(m[2].replace(/\./g, "") + (m[3] ? `.${m[3]}` : ""));
  if (!(valor > 0)) return;
  const formato = x => {
    const [e, d] = x.toFixed(dec).split(".");
    return `${m[1]}${e.replace(/\B(?=(\d{3})+(?!\d))/g, ".")}${d ? `,${d}` : ""}${m[4] || ""}`;
  };
  const t0 = performance.now(), T = 900;
  const paso = ahora => {
    if (!elm.isConnected) return;
    const p = Math.min(1, (ahora - t0) / T);
    elm.textContent = p < 1 ? formato(valor * (1 - Math.pow(1 - p, 3))) : fin;
    if (p < 1) requestAnimationFrame(paso);
  };
  elm.textContent = formato(0);
  requestAnimationFrame(paso);
}
function confeti() {
  const v = vista;
  if (!v || quieto() || v.el.querySelector(".anio-confeti")) return;
  const c = document.createElement("div");
  c.className = "anio-confeti";
  c.setAttribute("aria-hidden", "true");
  let semilla = (v.i + 1) * 7919;
  const azar = () => { semilla = (semilla * 16807) % 2147483647; return semilla / 2147483647; };
  c.innerHTML = Array.from({ length: 42 }, (_, k) => `<i style="--x:${Math.round(azar() * 100)}%;--dx:${Math.round(azar() * 120 - 60)}px;--r:${Math.round(azar() * 360)}deg;--t:${(1.8 + azar() * 1.4).toFixed(2)}s;--d:${Math.round(azar() * 500)}ms;--c:${CONFETI[k % CONFETI.length]}"></i>`).join("");
  v.el.appendChild(c);
  setTimeout(() => c.remove(), 3600);
}

async function compartir(armar, nombre) {
  if (!armar || !window.RunCompartir) return;
  const canvas = document.createElement("canvas");
  I.dibujar(canvas, armar(I.medidor(canvas)));
  try { await RunCompartir.compartir(await RunCompartir.aBlob(canvas), nombre); } catch (e) { alert("No se pudo armar la imagen."); }
}

// Desde el menú ☰: se cierra el menú y, al salir, el foco vuelve a su botón.
function cerrarMenu() {
  const sb = document.getElementById("sidebar");
  if (sb && sb.classList.contains("open")) { const ov = document.getElementById("sidebar-overlay"); if (ov) ov.click(); }
}
document.addEventListener("click", e => {
  const ab = e.target.closest("[data-anio-abrir]");
  if (ab) {
    e.preventDefault();
    const delMenu = !!ab.closest("#sidebar");
    if (delMenu) cerrarMenu();
    abrir(Number(ab.dataset.anioAbrir) || null);
    if (delMenu && vista) vista.anterior = document.getElementById("menu-toggle");
    return;
  }
  const l = e.target.closest("[data-anio-listo]");
  if (l) { guardarVisto(l.dataset.anioListo); renderTarjeta(); }
});
// Cuando el puente contesta (¿se puede escribir con la IA?), la historia del libro se actualiza.
if (window.RopaIA && RopaIA.alCambiar) RopaIA.alCambiar(() => { if (vista && vista.slides[vista.i].tipo === "libro" && !vista.libro.escribiendo) ir(vista.i, true); });
window.addEventListener("hashchange", () => setTimeout(renderTarjeta, 0));
F.alCambiar(renderTarjeta);
setTimeout(renderTarjeta, 0);

window.ResumenAnioUI = {
  abrir, cerrar, renderTarjeta, abierto: () => !!vista, diapositiva: () => (vista ? vista.slides[vista.i] : null),
  pausado: () => !!(vista && vista.pausa), avanzaSolo: () => !!(vista && vista.auto)
};
})();
