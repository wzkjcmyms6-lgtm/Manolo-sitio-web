// ---------- Perfumes: Quiero y Tus números (D-169) ----------
// #perf-quiero: tu lista de deseos (prioridad, el precio que esperas, si va
// con tu gusto según cómo calificas los tuyos) e ideas de lo que le falta a
// tu colección. #perf-numeros: cuántos tienes, cuánto pagaste y cuánto te
// queda, cuánto los usas, tu gusto (familias y notas), tu ranking, los que
// más usas y los olvidados, por familia, clima y momento, lo que se acaba y
// lo que te cuesta cada vez.
(function () {
"use strict";
const M = window.PerfumesMotor, D = window.PerfumesDatos, A = () => window.PerfumesApp;
const appQ = document.getElementById("pf-quiero"), appN = document.getElementById("pf-numeros");
if (!M || !D || !appQ || !appN || !window.Lectura) return;
const { esc } = window.Lectura;
const pantalla = () => location.hash.replace(/^#/, "").split("/")[0];

// Tu gusto, siempre al día (es una cuenta chica; la ficha lo pide justo
// cuando cambian tus datos, antes que nadie).
const gusto = () => M.gusto(D.lista(), D.usosMap());

// ---------- Quiero ----------
const VISTA = "manolo.perfumes.quiero";
let orden = (() => { try { return localStorage.getItem(VISTA) || "prioridad"; } catch (e) { return "prioridad"; } })();
if (!M.ORDENES_QUIERO.some(o => o[0] === orden)) orden = "prioridad";
function cardQuiero(p, af) {
  const v = M.nota(p);
  const meta = [p.precioObjetivo != null ? A().plata(p.precioObjetivo) : "", p.prioridad ? `Prioridad ${M.PRIORIDADES[p.prioridad].toLowerCase()}` : ""].filter(Boolean).join(" · ");
  return `<li><a class="ro-card pf-card" href="#perf-ficha/${encodeURIComponent(p.id)}">
    ${A().fotoHTML(p, "ro-foto pf-foto")}
    ${v != null ? `<span class="pf-nota-tag"><span class="visually-hidden">Nota </span>${esc(M.notaTexto(v))}</span>` : ""}
    <span class="ro-card-t">${esc(p.nombre)}</span>
    ${p.marca ? `<span class="pf-card-marca">${esc(p.marca)}</span>` : ""}
    ${meta ? `<span class="ro-card-m">${A().puntos(p)}<span>${esc(meta)}</span></span>` : ""}
    ${af ? `<span class="pf-afin-chip${af.valor >= 70 ? " is-alto" : af.valor < 40 ? " is-bajo" : ""}">Tu gusto: ${af.valor}\u00a0%</span>` : ""}
  </a></li>`;
}
function renderQuiero() {
  if (!D.cargada()) { appQ.innerHTML = D.error() ? `<p class="rd-nota">No pude leer tus perfumes. Revisa tu conexión.</p>` : `<p class="rd-nota">Cargando…</p>`; return; }
  const g = gusto();
  const afin = new Map();
  const af = p => { if (!afin.has(p.id)) afin.set(p.id, M.afinidad(p, g)); return afin.get(p.id); };
  const xs = M.ordenar(D.lista().filter(p => p.estado === "quiero"), orden, D.usosMap(), p => { const a = af(p); return a ? a.valor : null; });
  const total = xs.reduce((s, p) => s + (p.precioObjetivo || 0), 0);
  const n = M.numeros(D.lista(), D.usos(), D.hoy());
  const ideas = n.huecos.length ? `<section class="pf-caja pf-ideas" aria-labelledby="pf-ideas-t"><h2 class="ro-sub" id="pf-ideas-t">Ideas para tu colección</h2>
    <ul class="pf-lista-simple">${n.huecos.map(h => `<li>${esc(h.texto)}</li>`).join("")}</ul></section>` : "";
  if (!xs.length) {
    appQ.innerHTML = `<div class="run-vacio pf-vacio"><span class="icon" data-icon="gift"></span>
      <p><b>Tu lista de deseos está vacía.</b></p>
      <p>Agrega los perfumes que quieres comprar, con el precio que esperas y dónde comprarlos. Si calificas los tuyos, te digo cuáles van con tu gusto.</p>
      <button type="button" class="lib-btn" data-pfq="nuevo">Agregar uno que quiero</button></div>${ideas}`;
    if (typeof renderIcons === "function") renderIcons(appQ);
    return;
  }
  appQ.innerHTML = `<p class="ro-resumen">${A().plural(xs.length, "perfume que quieres", "perfumes que quieres")}${total ? ` · ${esc(A().plata(total))} en total` : ""}</p>
    <div class="lug-chips" role="toolbar" aria-label="Orden"><button type="button" class="lug-chip is-orden" data-pfq="orden" aria-haspopup="dialog">${esc(M.nombreDe(M.ORDENES_QUIERO, orden))}<span class="lug-chip-ic" data-icon="chevronDown" aria-hidden="true"></span></button></div>
    ${g.n < 2 ? `<p class="rd-nota pf-afin-nota">Califica al menos 2 de tus perfumes y te digo cuáles de estos van con tu gusto.</p>` : ""}
    <h2 class="visually-hidden">Lo que quieres</h2>
    <ul class="ro-grilla pf-grilla">${xs.map(p => cardQuiero(p, af(p))).join("")}</ul>
    <button type="button" class="lib-btn-sec lib-btn-ancho pf-quiero-mas" data-pfq="nuevo"><span data-icon="plus" aria-hidden="true"></span>Agregar uno que quiero</button>
    ${ideas}`;
  if (typeof renderIcons === "function") renderIcons(appQ);
  A().fotosGrandes(appQ);
}
appQ.addEventListener("click", e => {
  const b = e.target.closest("[data-pfq]");
  if (!b) return;
  if (b.dataset.pfq === "nuevo") { if (window.PerfumesForm) window.PerfumesForm.nuevo("quiero"); }
  else if (b.dataset.pfq === "orden") {
    const h = A().hoja("pf-hoja-filtro");
    h.mostrar("Ordenar", `<div class="ro-ops" role="radiogroup" aria-label="Ordenar">${M.ORDENES_QUIERO.map(([v, t]) => `<button type="button" class="ro-op${orden === v ? " is-sel" : ""}" role="radio" aria-checked="${orden === v}" data-pfq-orden="${v}"><span>${esc(t)}</span></button>`).join("")}</div>`, ".ro-op.is-sel");
    h.el.onclick = ev => {
      const o = ev.target.closest("[data-pfq-orden]");
      if (!o) return;
      orden = o.dataset.pfqOrden;
      try { localStorage.setItem(VISTA, orden); } catch (er) { /* sin almacenamiento */ }
      h.cerrar();
      renderQuiero();
    };
  }
});

// ---------- Tus números ----------
// Una lista con barras (el nombre y el número siempre escritos).
function barras(items, max, conPunto) {
  const tope = Math.max(1, max);
  return `<ul class="pf-num-barras">${items.map(x => `<li>
    <span class="pf-num-n">${conPunto && x.hex ? `<i class="ro-muestra" style="background:${esc(x.hex)}" aria-hidden="true"></i>` : ""}${x.href ? `<a href="${esc(x.href)}">${esc(x.nombre)}</a>` : esc(x.nombre)}</span>
    <span class="pf-barra" aria-hidden="true"><i style="width:${Math.max(4, Math.round((x.v / tope) * 100))}%"></i></span>
    <b class="pf-num-v">${esc(x.txt != null ? x.txt : String(x.v))}</b></li>`).join("")}</ul>`;
}
const enlace = p => `#perf-ficha/${encodeURIComponent(p.id)}`;
function seccion(id, titulo, cuerpo) {
  return `<section class="pf-caja pf-num-sec" aria-labelledby="pf-num-${id}"><h2 class="ro-sub" id="pf-num-${id}">${titulo}</h2>${cuerpo}</section>`;
}
function renderNumeros() {
  if (!D.cargada()) { appN.innerHTML = D.error() ? `<p class="rd-nota">No pude leer tus perfumes. Revisa tu conexión.</p>` : `<p class="rd-nota">Cargando…</p>`; return; }
  const n = M.numeros(D.lista(), D.usos(), D.hoy());
  const P = A().plural, B = A().plata, N = A().num;
  if (!D.lista().length) {
    appN.innerHTML = `<div class="run-vacio pf-vacio"><span class="icon" data-icon="chart"></span><p><b>Todavía no hay números.</b></p>
      <p>Cuando agregues tus perfumes, los califiques y anotes cuándo te los pones, aquí verás tu ranking, los que más usas, tu gusto y cuánto te queda.</p></div>`;
    if (typeof renderIcons === "function") renderIcons(appN);
    return;
  }
  const formatos = [n.frascos ? P(n.frascos, "frasco", "frascos") : "", n.decants ? P(n.decants, "decant", "decants") : "", n.muestras ? P(n.muestras, "muestra", "muestras") : ""].filter(Boolean).join(" · ");
  const tiles = [
    `<div class="pf-tile"><b>${n.tengo}</b><span>${n.tengo === 1 ? "perfume en tu colección" : "perfumes en tu colección"}</span>${formatos ? `<small>${esc(formatos)}</small>` : ""}</div>`,
    `<div class="pf-tile"><b>${n.usosMes}</b><span>${n.usosMes === 1 ? "vez este mes" : "veces este mes"}</span><small>${esc(P(n.usosAnio, "vez", "veces"))} este año</small></div>`,
    n.valor ? `<div class="pf-tile"><b>${esc(B(n.valor))}</b><span>lo que pagaste${n.conPrecio < n.tengo ? ` (de ${n.conPrecio})` : ""}</span>${n.valorQueda ? `<small>${esc(B(n.valorQueda))} en lo que te queda</small>` : ""}</div>` : "",
    n.ml ? `<div class="pf-tile"><b>${esc(N(n.ml))} ml</b><span>en total</span>${n.mlQueda ? `<small>Te quedan ${esc(N(n.mlQueda))} ml</small>` : ""}</div>` : "",
    n.horas != null ? `<div class="pf-tile"><b>${esc(N(n.horas))} h</b><span>te duran en promedio</span></div>` : "",
    n.cumplidos ? `<div class="pf-tile"><b>${n.cumplidos}</b><span>${n.cumplidos === 1 ? "cumplido" : "cumplidos"}</span></div>` : ""
  ].filter(Boolean).join("");
  const s = [];
  if (n.familiasFavoritas.length || n.notasFavoritas.length) s.push(seccion("gusto", "Tu gusto", `
    ${n.familiasFavoritas.length ? `<p>Tus familias favoritas: <b>${esc(A().lista(n.familiasFavoritas))}</b>.</p>` : ""}
    ${n.notasFavoritas.length ? `<p class="rd-nota">Tus notas favoritas:</p><ul class="ro-infos">${n.notasFavoritas.map(x => `<li class="ro-info">${esc(x)}</li>`).join("")}</ul>` : ""}
    <p class="rd-nota">Sale de tus calificaciones y de lo que más usas.</p>`));
  if (n.ranking.length) s.push(seccion("ranking", "Tu ranking", `<ol class="pf-ranking">${n.ranking.slice(0, 10).map((x, i) => `<li><span class="pf-rank-pos">${i + 1}</span><a href="${enlace(x.p)}">${esc(x.p.nombre)}</a><b>${esc(M.notaTexto(x.nota))}</b></li>`).join("")}</ol>`));
  if (n.masUsados.length) s.push(seccion("mas", "Los que más usas", barras(n.masUsados.map(x => ({ nombre: x.p.nombre, href: enlace(x.p), v: x.n, txt: P(x.n, "vez", "veces") })), n.masUsados[0].n)));
  if (n.olvidados.length) s.push(seccion("olvidados", "Olvidados", `<p class="rd-nota">Hace rato que no te los pones.</p><ul class="pf-lista-simple">${n.olvidados.map(x => `<li><a href="${enlace(x.p)}">${esc(x.p.nombre)}</a><span class="pf-lista-det">${esc(x.dias == null ? "Nunca te lo pusiste" : `La última vez: ${M.haceDias(x.dias).toLowerCase()}`)}</span></li>`).join("")}</ul>`));
  if (n.porFamilia.length) s.push(seccion("familias", "Por familia", barras(n.porFamilia.map(f => ({ nombre: f.nombre, hex: f.hex, v: f.n })), n.porFamilia[0].n, true)));
  if (n.tengo) s.push(seccion("clima", "Para qué clima y momento", barras([
    ...M.CLIMAS.map(([id, t]) => ({ nombre: t, v: n.porClima[id] })), ...M.MOMENTOS.map(([id, t]) => ({ nombre: t, v: n.porMomento[id] }))
  ], n.tengo) + `<p class="rd-nota">Cuántos de tus ${n.tengo} van con cada uno (lo que dijiste o lo de sus familias).</p>`));
  if (n.huecos.length) s.push(seccion("huecos", "Lo que le falta a tu colección", `<ul class="pf-lista-simple">${n.huecos.map(h => `<li>${esc(h.texto)}</li>`).join("")}</ul>`));
  if (n.seAcaban.length) s.push(seccion("acaban", "Se están acabando", `<ul class="pf-lista-simple">${n.seAcaban.map(p => `<li><a href="${enlace(p)}">${esc(p.nombre)}</a><span class="pf-lista-det">Queda ${p.nivel}\u00a0%</span></li>`).join("")}</ul>`));
  if (n.costoPorUso.length) s.push(seccion("cpu", "Lo que te cuesta cada vez", `<p class="rd-nota">Lo que pagaste dividido entre las veces que te lo pusiste.</p>${barras(n.costoPorUso.map(x => ({ nombre: x.p.nombre, href: enlace(x.p), v: x.cpu, txt: B(x.cpu) })), Math.max(...n.costoPorUso.map(x => x.cpu)))}`));
  if (n.quiero) s.push(seccion("quiero", "Lo que quieres", `<p>${esc(P(n.quiero, "perfume", "perfumes"))}${n.quieroCosto ? ` · ${esc(B(n.quieroCosto))} en total` : ""}.</p><a class="link-btn pf-link" href="#perf-quiero">Ver lo que quieres</a>`));
  appN.innerHTML = `<div class="pf-tiles">${tiles}</div>${s.join("")}`;
  if (typeof renderIcons === "function") renderIcons(appN);
}

D.al(() => { if (pantalla() === "perf-quiero") renderQuiero(); else if (pantalla() === "perf-numeros") renderNumeros(); });
window.addEventListener("hashchange", () => { if (pantalla() === "perf-quiero") renderQuiero(); else if (pantalla() === "perf-numeros") renderNumeros(); });
document.addEventListener("DOMContentLoaded", () => { if (pantalla() === "perf-quiero") renderQuiero(); else if (pantalla() === "perf-numeros") renderNumeros(); });
window.PerfumesQuiero = { renderQuiero, renderNumeros, gusto };
})();
