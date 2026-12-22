// ---------- Ropa: las fotos sin fondo y como en una tienda (D-179) ----------
// Pedido del dueño: ver cada prenda sola, sobre blanco (o gris claro, si es
// blanca), planchada y estirada, como en una tienda. Tu foto va al puente:
//   1. /recortar le quita el fondo (es tu prenda, tal cual).
//   2. /tienda la vuelve a dibujar planchada, mirando la foto entera y dos de
//      cerca; aquí se le corrige el color con el de tu foto. Si el filtro del
//      modelo la rechaza por la etiqueta de la marca, va con la etiqueta
//      tapada (D-183).
// Todo lo demás (limpiar el borde, el color, el cuadrado con su fondo) pasa en
// el teléfono (js/ropa-foto-motor.js). La foto que sacaste queda siempre: se
// vuelve a ella con un toque. Usa el cupo gratis de Cloudflare (no gasta del
// tope de la IA).
// Sirve para las nuevas (js/ropa-form.js: empezar(), formHTML()), para una (la ficha:
// verHTML()) y para todas las que ya tenías (todas(), avisoHTML()).
// window.RopaFoto: disponible(), modo(), empezar(reg, datos), descartar(t),
// alGuardar(t, id), una(id, o), todas(), parar(), tarea(), faltan(),
// delCatalogo(id, blob, sola) (la foto de su tienda, D-184),
// mirarAqui(), al(fn), verHTML(p), avisoHTML(enAjustes), formHTML(t), revisar(desde).
(function () {
"use strict";
const F = window.RopaFotoMotor, M = window.RopaMotor, D = window.RopaDatos, L = window.Lectura;
if (!F || !M || !D || !D.Fotos || !L) return;
const { esc } = L;
const IA = () => window.RopaIA, A = () => window.RopaApp, DI = () => window.RopaInspDatos;
const icono = n => `<span data-icon="${n}" aria-hidden="true"></span>`;
const oyentes = [];
const avisar = () => oyentes.forEach(f => { try { f(); } catch (e) { console.error("Ropa (fotos):", e); } });
const disponible = () => !!(IA() && IA().fotos && IA().fotos());
// Qué hacer con las fotos nuevas: "tienda" (si no elegiste otra), "recorte" o "original".
const modo = () => { const m = ((DI() && DI().ajustes()) || {}).fotosRopa; return F.MODOS.includes(m) ? m : "tienda"; };
const falla = (codigo, mensaje) => Object.assign(new Error(mensaje), { codigo });

// ---------- Lienzos ----------
const LADO_TRABAJO = 1000, LADO_PEDIDO = 504;   // el modelo acepta fotos de menos de 512 px
function lienzo(w, h) {
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h));
  const g = c.getContext("2d", { willReadFrequently: true });
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = "high";
  return { c, g };
}
const soltar = x => { if (x && x.c) { x.c.width = 0; x.c.height = 0; } };   // el iPhone tarda en soltar los lienzos
function abrirImagen(blob) {
  return new Promise((res, rej) => {
    const u = URL.createObjectURL(blob), img = new Image();
    img.onload = () => res({ img, listo: () => URL.revokeObjectURL(u) });
    img.onerror = () => { URL.revokeObjectURL(u); rej(falla("foto", "No pude leer esa imagen.")); };
    img.src = u;
  });
}
const aJpeg = (c, calidad) => new Promise((res, rej) => c.toBlob(b => (b ? res(b) : rej(falla("foto", "No pude guardar la foto."))), "image/jpeg", calidad));
// Una prenda con transparencia (lo que manda el puente) → en un lienzo, con el
// borde limpio y lo que se midió de ella.
async function mirarRecorte(blob) {
  const { img, listo } = await abrirImagen(blob);
  const w = img.naturalWidth, h = img.naturalHeight, k = Math.min(1, LADO_TRABAJO / Math.max(w, h));
  const x = lienzo(w * k, h * k);
  x.g.drawImage(img, 0, 0, x.c.width, x.c.height);
  listo();
  const d = x.g.getImageData(0, 0, x.c.width, x.c.height);
  F.limpiarBorde(d.data, x.c.width, x.c.height, 4);
  return Object.assign(x, { d, m: F.mirar(d.data, x.c.width, x.c.height), piezas: F.piezas(d.data, x.c.width, x.c.height) });
}
// La foto terminada: centrada en un cuadrado con su fondo → el registro del
// teléfono (como los de FotosLocales) y lo que va en la prenda.
async function terminar(x, cual, grupoId) {
  x.g.putImageData(x.d, 0, 0);
  const fondo = F.fondoDe(x.m, cual), t = lienzo(F.LADO, F.LADO), p = F.colocar(x.m.caja, F.LADO), c = x.m.caja;
  t.g.fillStyle = fondo;
  t.g.fillRect(0, 0, F.LADO, F.LADO);
  t.g.drawImage(x.c, c.x, c.y, c.ancho, c.alto, p.x, p.y, p.ancho, p.alto);
  return registrar(t, cual, grupoId, fondo === F.CLARO ? "claro" : "");
}
// Una foto tal cual, entera, en el mismo cuadrado blanco.
async function entera(blob, cual, grupoId) {
  const { img, listo } = await abrirImagen(blob), t = lienzo(F.LADO, F.LADO), k = Math.min(F.LADO / img.naturalWidth, F.LADO / img.naturalHeight), w = img.naturalWidth * k, h = img.naturalHeight * k;
  t.g.fillStyle = F.BLANCO;
  t.g.fillRect(0, 0, F.LADO, F.LADO);
  t.g.drawImage(img, (F.LADO - w) / 2, (F.LADO - h) / 2, w, h);
  listo();
  return registrar(t, cual, grupoId, "");
}
// El cuadrado terminado (en t) → guardado en el teléfono, con sus dos chicas.
async function registrar(t, cual, grupoId, fondo) {
  const chica = lado => { const q = lienzo(lado, lado); q.g.drawImage(t.c, 0, 0, lado, lado); return q; };
  const media = chica(480), mini = chica(200);
  const reg = {
    id: `f${Date.now().toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}`, [D.Fotos.CAMPO]: grupoId || "borrador", clase: "prenda", version: cual,
    blob: await aJpeg(t.c, 0.86), media: await aJpeg(media.c, 0.82), mini: mini.c.toDataURL("image/jpeg", 0.72), ancho: F.LADO, alto: F.LADO, creado: Date.now()
  };
  [t, media, mini].forEach(soltar);
  await D.Fotos.guardar(reg);
  return { id: reg.id, mini: reg.mini, ancho: reg.ancho, alto: reg.alto, fecha: D.hoy(), fondo };
}
// Las tres fotos para el modelo: la prenda entera y dos partes de cerca, cada
// una en un cuadrado con aire.
async function deCerca(x, clara) {
  x.g.putImageData(x.d, 0, 0);
  const fotos = [];
  for (const c of F.recortes(x.m.caja)) {
    const t = lienzo(LADO_PEDIDO, LADO_PEDIDO), p = F.colocar(c, LADO_PEDIDO, 0.04);
    t.g.fillStyle = clara ? F.GRIS_PEDIDO : F.BLANCO;
    t.g.fillRect(0, 0, LADO_PEDIDO, LADO_PEDIDO);
    t.g.drawImage(x.c, c.x, c.y, c.ancho, c.alto, p.x, p.y, p.ancho, p.alto);
    fotos.push(await aJpeg(t.c, 0.92));
    soltar(t);
  }
  return fotos;
}

// ---------- Hacerlas (de a una: el teléfono y el cupo lo agradecen) ----------
let turno = Promise.resolve();
const enTurno = fn => { const p = turno.then(fn); turno = p.catch(() => {}); return p; };
const borrarFoto = f => { if (f) D.Fotos.borrar(f.id).catch(() => {}); };
// blob: tu foto; o: { datos (los de la prenda, o una promesa), modo, calidad,
// semilla, grupoId (función), paso(texto, foto) } → { recorte, tienda, error }.
async function hacer(blob, o) {
  const paso = o.paso || (() => {}), grupo = o.grupoId || (() => "borrador"), fuera = () => !!(o.fuera && o.fuera());
  paso("Quitando el fondo…");
  const x = await mirarRecorte(await IA().recortar(blob));
  if (x.m.estado === "vacia" || x.m.estado === "tapada") { soltar(x); throw falla("recorte", "No pude separar la prenda del fondo. Prueba con otra foto, sobre algo de otro color."); }
  let recorte = await terminar(x, "recorte", grupo()), tienda = null, error = null;
  if (o.modo !== "recorte") {
    try { ({ tienda, error } = await planchar(x, recorte, o, paso, grupo, fuera)); } catch (e) { error = e; }
  }
  // Si queda sin fondo y es negra, gris o blanca, sin el tono del foco del
  // cuarto (algo negro salía café; D-183).
  if (!tienda && !fuera()) {
    const datos = await Promise.race([Promise.resolve(o.datos), new Promise(r => setTimeout(() => r(null), 50))]).catch(() => null);
    const aj = F.sinTinte(x.m, F.datosPara(datos || {}).colores[0]);
    if (aj) { F.ajustarColor(x.d.data, aj); borrarFoto(recorte); recorte = await terminar(x, "recorte", grupo()); }
  }
  soltar(x);
  if (!tienda && error) { if (["filtro", "dibujo"].includes(error.codigo)) recorte.plancha = F.PLANCHA; else recorte.falta = true; }   // no quiso; o se puede después (el cupo, la conexión)
  return { recorte, tienda, error };
}
// La de tienda. Tal cual y, si el filtro del modelo la rechaza (casi siempre es
// por la etiqueta de la marca, adentro de la cintura o del cuello), una vez más
// con la etiqueta tapada (D-183). A veces dibuja dos prendas, o nada: otra vez,
// con otra semilla.
async function planchar(x, recorte, o, paso, grupo, fuera) {
  const clara = recorte.fondo === "claro";
  let fotos = await deCerca(x, clara), sinLetras = false, error = null;
  paso("Falta saber qué prenda es…", recorte);
  const datos = F.datosPara((await o.datos) || {});
  paso("Planchándola…", recorte);
  if (fuera()) throw falla("fuera", "");
  for (let i = 0; i < 2;) {
    let r;
    try {
      r = await IA().tienda(fotos, Object.assign({}, datos, { clara, calidad: o.calidad || "rapida", semilla: (o.semilla || 7) + i }, sinLetras ? { sinLetras } : {}));
    } catch (e) {
      if (!e || e.codigo !== "filtro" || sinLetras || datos.estampado === "logo") throw e;
      const antes = new Uint8ClampedArray(x.d.data), tapo = F.taparEtiqueta(x.d.data, x.c.width, x.c.height, x.m.caja, datos.grupo);
      if (tapo) fotos = await deCerca(x, clara);
      x.d.data.set(antes);   // tu foto sin fondo sigue con su etiqueta
      if (!tapo) throw e;
      sinLetras = true;
      continue;
    }
    i++;
    const y = await mirarRecorte(r.blob);
    if (["vacia", "tapada"].includes(y.m.estado) || (y.piezas > 1 && !F.DE_A_DOS.includes(datos.grupo))) { soltar(y); error = falla("dibujo", "La de tienda no salió bien: quedó sin fondo."); continue; }
    F.ajustarColor(y.d.data, F.ajuste(x.m, y.m, datos.colores[0]));
    const tienda = await terminar(y, "tienda", grupo());
    soltar(y);
    return { tienda, error: null };
  }
  return { tienda: null, error };
}

// ---------- Las nuevas (el formulario, mientras lo revisas) ----------
// reg: la foto recién sacada; datos: lo que se sabe de la prenda (promesa).
// t: { texto, foto (lo que se puede mostrar ya), listo, resultado, error }.
function empezar(reg, datos) {
  if (!disponible() || modo() === "original" || !reg || !reg.blob) return null;
  const t = { original: reg.id, texto: "Esperando su turno…", foto: null, listo: false, resultado: null, error: null, cual: "", grupo: "borrador", fuera: false, alCambiar: null };
  const cambio = () => { if (t.alCambiar) t.alCambiar(t); };
  const corte = new Promise(res => { t.cortar = res; });   // si se descarta, no espera más los datos
  t.promesa = enTurno(() => (t.fuera ? null : hacer(reg.blob, { datos: Promise.race([datos, corte]), modo: modo(), fuera: () => t.fuera, grupoId: () => t.grupo, paso: (texto, foto) => { t.texto = texto; if (foto) t.foto = foto; cambio(); } })))
    .then(r => { t.resultado = r; t.error = r && r.error; t.foto = r && (r.tienda || r.recorte); }, e => { t.error = e; })
    .then(() => { t.listo = true; t.texto = ""; if (t.fuera) limpiar(t); else cambio(); return t.resultado; });
  return t;
}
function limpiar(t) { if (t.resultado) { borrarFoto(t.resultado.recorte); borrarFoto(t.resultado.tienda); } }
// No se guardó la prenda: sus fotos hechas se borran (ahora o cuando terminen).
function descartar(t) { if (!t || t.fuera) return; t.fuera = true; t.cortar(null); if (t.listo) limpiar(t); }
// La foto de la que salieron sigue siendo la de esa prenda (no la cambiaste
// mientras se hacían, ni borraste la prenda).
const originalDe = p => (p.versiones.original || p.fotos[0] || {}).id;
const sigueSiendo = (id, original) => { const p = D.una(id); return !!p && originalDe(p) === original; };
// Se guardó antes de que terminaran: cuando estén, van a la prenda.
function alGuardar(t, id) {
  if (!t) return;
  t.grupo = id;
  t.alCambiar = null;
  t.promesa.then(async r => {
    if (!r) return;
    for (let i = 0; i < 20 && !sigueSiendo(id, t.original); i++) await new Promise(s => setTimeout(s, 250));
    if (!sigueSiendo(id, t.original)) { limpiar(t); return; }
    await D.Fotos.mover([r.recorte, r.tienda].filter(Boolean).map(f => f.id), id).catch(() => {});
    await D.ponerFotos(id, r, t.cual);
    avisar();
  }).catch(e => console.warn("Ropa (fotos):", e));
}

// ---------- Una que ya tenías ----------
const haciendo = new Map();   // id → texto ("Quitando el fondo…")
async function original(p) {
  const id = originalDe(p);
  const r = id ? await D.Fotos.leer(id).catch(() => null) : null;
  if (!r || !r.blob) throw falla("sin-foto", "La foto grande de esta prenda no está en este teléfono.");
  return r.blob;
}
// o: { calidad, otra (hacerla de nuevo, distinta) } → { recorte, tienda, error }
function una(id, o) {
  const p = D.una(id), c = o || {};
  if (!p || !p.fotos.length || haciendo.has(id)) return Promise.resolve(null);
  haciendo.set(id, "Esperando su turno…");
  avisar();
  return enTurno(async () => {
    const blob = await original(p);
    const r = await hacer(blob, {
      datos: p, modo: c.modo || "tienda", calidad: c.calidad, semilla: c.otra ? 10 + Math.floor(Math.random() * 90000) : 7, grupoId: () => id,
      paso: texto => { haciendo.set(id, texto); avisar(); }
    });
    // De nuevo y no salió: queda la que tenías.
    if (c.otra && !r.tienda && p.versiones.tienda) { borrarFoto(r.recorte); throw r.error || falla("imagen", "No salió. Intenta de nuevo."); }
    // El cupo o la conexión, en una lista: queda para después, sin tocar nada.
    if (c.enLista && r.recorte.falta) { borrarFoto(r.recorte); throw r.error; }
    if (!sigueSiendo(id, originalDe(p))) { borrarFoto(r.recorte); borrarFoto(r.tienda); return null; }
    await D.ponerFotos(id, r, r.tienda ? "tienda" : "recorte");
    return r;
  }).finally(() => { haciendo.delete(id); avisar(); });
}

// ---------- La foto del catálogo de su tienda (D-184) ----------
// blob: la foto; sola: si es la prenda sola (sin nadie que la lleve). Sola, se
// le quita el fondo y va en su cuadrado, como las demás; si no se puede, o la
// lleva alguien, entera sobre blanco. Queda como la que se ve; la tuya sigue
// guardada. → { nueva (id), viejas (ids que ya no se usan, para borrar) }
async function delCatalogo(id, blob, sola) {
  return enTurno(async () => {
    let reg = null;
    if (sola !== false && disponible()) {
      try {
        const x = await mirarRecorte(await IA().recortar(blob)), p = D.una(id);
        if (!["vacia", "tapada"].includes(x.m.estado) && (x.piezas <= 1 || F.DE_A_DOS.includes(p && p.grupo))) reg = await terminar(x, "catalogo", id);
        soltar(x);
      } catch (e) { console.warn("Ropa (catálogo):", e); }
    }
    if (!reg) reg = await entera(blob, "catalogo", id);
    const c = await D.ponerFotos(id, { catalogo: reg }, "catalogo", null, true).catch(e => { borrarFoto(reg); throw e; });
    return { nueva: reg.id, viejas: c.viejas };
  });
}

// ---------- Todas las que ya tenías ----------
let t = null;       // { total, hechas, tienda, recorte, mal: [{ id, motivo }], ids: [], ultima, parar, actual }
let fin = null;     // cómo terminó: { tienda, recorte, mal, ids, aviso }
// Solo se pueden hacer en el teléfono que tiene la foto grande: aqui, las que
// están en este (se mira al entrar a Ropa, no al abrir Manolo).
let aqui = null, mirando = false;
function mirarAqui() {
  if (mirando) return;
  mirando = true;
  D.Fotos.ids().then(xs => new Set(xs), () => new Set()).then(xs => {
    const cambio = !aqui || aqui.size !== xs.size || [...xs].some(x => !aqui.has(x));
    aqui = xs; mirando = false;
    if (cambio) avisar();
  });
}
const pendientes = () => F.porHacer(D.lista(), modo() === "recorte" ? "recorte" : "tienda");
const faltan = () => (aqui ? pendientes().filter(p => aqui.has(originalDe(p))) : []);
D.al(() => { if (aqui) mirarAqui(); });
const CORTAN = ["cupo", "cupo-fondo", "sesion", "permiso", "sin-internet", "red", "falta-imagenes", "sin-puente"];
async function todas() {
  if (t || !disponible()) return;
  const lista = faltan();
  if (!lista.length) return;
  t = { total: lista.length, hechas: 0, tienda: 0, recorte: 0, mal: [], ids: [], ultima: null, parar: false, actual: null };
  fin = null;
  if (window.Avisos) window.Avisos.pedirPantalla();   // que no se apague la pantalla a la mitad
  avisar();
  let aviso = "";
  for (const p of lista) {
    if (t.parar) break;
    if (!D.una(p.id)) { t.hechas++; continue; }
    t.actual = p.id;
    avisar();
    try {
      const r = await una(p.id, { modo: modo() === "recorte" ? "recorte" : "tienda", enLista: true });
      if (r) { t[r.tienda ? "tienda" : "recorte"]++; t.ids.push(p.id); t.ultima = p.id; }
    } catch (e) {
      if (CORTAN.includes(e && e.codigo)) { aviso = e.message; break; }
      t.mal.push({ id: p.id, motivo: (e && e.message) || "No salió." });
    }
    t.hechas++;
    avisar();
  }
  fin = { tienda: t.tienda, recorte: t.recorte, mal: t.mal, ids: t.ids, aviso };
  t = null;
  if (window.Avisos) window.Avisos.soltarPantalla();
  avisar();
}
const parar = () => { if (t) { t.parar = true; avisar(); } };

// ---------- En pantalla ----------
const n = (x, uno, varios) => `${x.toLocaleString("es-BO")} ${x === 1 ? uno : varios}`;
const miniDe = (f, clase) => `<img class="${clase || ""}" src="${esc((f && f.mini) || "")}" alt="" decoding="async">`;
// El aviso del ropero: cuántas faltan, cómo va o cómo terminó.
const NO = "manolo.ropa.fotos.no";
const calladas = () => { try { return Number(localStorage.getItem(NO)) || 0; } catch (e) { return 0; } };
function callar(cuantas) { try { localStorage.setItem(NO, String(cuantas)); } catch (e) { /* sin lugar */ } }
// "4 prendas todavía tienen la foto con el fondo y 3 quedaron sin planchar".
function cuales(xs) {
  const sin = xs.filter(p => p.versiones.recorte).length, con = xs.length - sin;
  return [con ? `${n(con, "prenda todavía tiene", "prendas todavía tienen")} la foto con el fondo` : "",
    sin ? `${con ? n(sin, "quedó", "quedaron") : n(sin, "prenda quedó", "prendas quedaron")} sin planchar` : ""].filter(Boolean).join(" y ");
}
// Si hoy ya no quedan gratis, a qué hora vuelven ("20:00").
function vuelven() {
  const c = IA().cupoFotos();
  return c && !c.rapidas && c.vuelve ? new Date(c.vuelve).toLocaleTimeString("es-BO", { hour: "2-digit", minute: "2-digit", hour12: false }) : "";
}
const minutos = x => { const m = Math.max(1, Math.round((x * 9) / 60)); return m === 1 ? "1 minuto" : `${m} minutos`; };
function avanceHTML() {
  const p = t.actual && D.una(t.actual), u = t.ultima && D.una(t.ultima);
  return `<div class="rft-aviso is-haciendo" role="status">
    <p class="rft-t"><span class="rsp-rueda" aria-hidden="true"></span><b>${t.parar ? "Terminando esta…" : `Haciendo ${Math.min(t.hechas + 1, t.total)} de ${t.total}`}</b></p>
    <div class="rp-zap-barra" role="img" aria-label="${t.hechas} de ${t.total} listas"><i style="width:${Math.round((t.hechas / t.total) * 100)}%"></i></div>
    <p class="rd-nota">${p ? `${esc(M.titulo(p))}: ${esc((haciendo.get(p.id) || "").toLowerCase())}` : ""} No cierres Manolo.</p>
    ${u ? `<p class="rft-ad" aria-hidden="true">${miniDe(u.versiones.original)}${icono("chevronRight")}${miniDe(u.fotos[0])}</p>` : ""}
    ${t.parar ? "" : `<button type="button" class="lib-btn-sec lib-btn-chico" data-rft="parar">Parar</button>`}</div>`;
}
function finHTML() {
  const hechas = fin.tienda + fin.recorte, quedan = faltan().length;
  const partes = [fin.tienda ? n(fin.tienda, "planchada", "planchadas") : "", fin.recorte ? n(fin.recorte, "sin fondo", "sin fondo") : ""].filter(Boolean).join(" y ");
  return `<div class="rft-aviso" role="status">
    <p class="rft-t">${icono(hechas ? "check" : "alerta")}<b>${hechas ? `Listo: ${partes}.` : "No salió ninguna."}</b></p>
    ${fin.aviso ? `<p>${esc(fin.aviso)}</p>` : ""}
    ${fin.mal.length ? `<p class="rd-nota">${n(fin.mal.length, "no salió", "no salieron")}: ${fin.mal.slice(0, 3).map(x => { const p = D.una(x.id); return p ? esc(M.titulo(p)) : ""; }).filter(Boolean).join(", ")}${fin.mal.length > 3 ? "…" : ""}. ${esc(fin.mal[0].motivo)}</p>` : ""}
    <p class="rd-nota">${hechas ? "Míralas una por una: si alguna no te gusta, la haces de nuevo o vuelves a la original." : ""}${quedan && !fin.aviso ? ` Quedan ${quedan}.` : ""}</p>
    <div class="rft-bot">${hechas ? `<button type="button" class="lib-btn lib-btn-chico" data-rft="revisar" aria-haspopup="dialog">Revisarlas</button>` : ""}
      <button type="button" class="lib-btn-sec lib-btn-chico" data-rft="cerrar-fin">${hechas ? "Están bien" : "Cerrar"}</button></div></div>`;
}
function avisoHTML(enAjustes) {
  if (t) return avanceHTML();
  if (fin) return finHTML();
  if (!disponible() || (modo() === "original" && !enAjustes)) return "";
  if (!aqui) { mirarAqui(); return ""; }
  const xs = faltan(), x = xs.length, otras = pendientes().filter(p => !xs.includes(p)), otro = otras.length;
  if (!x && otro && enAjustes) return `<p class="rd-nota">${cuales(otras)}: ${otro === 1 ? "hazla" : "hazlas"} en el teléfono donde ${otro === 1 ? "la" : "las"} sacaste (ahí ${otro === 1 ? "está la grande" : "están las grandes"}).</p>`;
  if (!x || (!enAjustes && x <= calladas())) return "";
  const solo = modo() === "recorte", sinPlanchar = xs.every(p => p.versiones.recorte), sola = x === 1, hora = solo ? "" : vuelven();
  const que = solo ? "Lo quito" : sinPlanchar ? `${sola ? "La plancho" : "Las plancho"} (si molesta la etiqueta de la marca, la tapo)` : sola ? "La dejo sola, planchada y sobre blanco" : "Las dejo solas, planchadas y sobre blanco";
  return `<div class="rft-aviso">
    <p class="rft-t">${icono("sparkle")}<b>${solo ? "Tus prendas, sin el fondo" : "Tu ropero, como una tienda"}</b></p>
    <p>${cuales(xs)}. ${que}: es gratis y tarda ${minutos(solo ? x / 2 : x)}. Tus fotos quedan guardadas.</p>
    ${hora && !enAjustes ? `<p class="rd-nota">Hoy ya no quedan gratis: vuelven a las ${hora}.</p>` : ""}
    <div class="rft-bot">${hora ? "" : `<button type="button" class="lib-btn lib-btn-chico" data-rft="todas">${sola ? "Hacerla" : `Hacer las ${x}`}</button>`}
      ${enAjustes ? "" : `<button type="button" class="lib-btn-sec lib-btn-chico" data-rft="ahora-no">Ahora no</button>`}</div></div>`;
}
// Debajo de la foto, en la ficha y al revisar: cuál se ve y hacerla de nuevo.
const NOMBRE = { catalogo: "Catálogo", tienda: "Planchada", recorte: "Sin fondo", original: "La mía" };
function verHTML(p, enHoja) {
  if (!p.fotos.length || p.estado === "fuera") return "";
  const v = p.versiones, hay = F.VERSIONES.slice().reverse().filter(k => v[k]), ve = F.version(p.fotos, v), hace = haciendo.get(p.id), mia = !!v.original || ve === "original";
  if (hace) return `<div class="rft-ver" data-rft-p="${esc(p.id)}"><p class="rft-hace" role="status"><span class="rsp-rueda" aria-hidden="true"></span>${esc(hace)}</p></div>`;
  if (hay.length < 2 && !(disponible() && mia)) return "";   // solo la de la tienda (no tenía foto)
  return `<div class="rft-ver" data-rft-p="${esc(p.id)}">
    ${hay.length > 1 ? `<div class="rft-cual${hay.length > 3 ? " son-4" : ""}" role="radiogroup" aria-label="Qué foto se ve">${hay.map(k => `<button type="button" role="radio" aria-checked="${k === ve}" class="${k === ve ? "is-sel" : ""}" data-rft-ver="${k}">${NOMBRE[k]}</button>`).join("")}</div>` : ""}
    ${disponible() && mia && ve !== "catalogo" ? `<button type="button" class="link-btn" data-rft="${v.tienda ? "otra" : "una"}">${icono(v.tienda ? "swap" : "sparkle")}${v.tienda ? "Hacerla de nuevo" : v.recorte ? "Plancharla" : "Quitarle el fondo y plancharla"}</button>` : ""}
    ${enHoja ? "" : `<p class="rd-nota rft-nota" data-rft-nota hidden></p>`}</div>`;
}
// Lo mismo en el formulario (la prenda todavía no se guardó): cómo va y, al
// terminar, cuál queda. t: el de empezar(). → { foto (la que se ve) o null, html }
function formHTML(t) {
  if (!t) return { foto: null, html: "" };
  if (!t.listo) return { foto: t.foto, html: `<p class="rft-hace" role="status"><span class="rsp-rueda" aria-hidden="true"></span>${esc(t.texto)}</p><p class="rd-nota rft-nota">Puedes guardar ya: se termina sola.</p>` };
  const x = t.resultado;
  if (!x) return { foto: null, html: `<p class="rd-nota rft-nota">${esc((t.error && t.error.message) || "No salió la foto sin fondo.")} Queda la que sacaste.</p>` };
  const hay = ["tienda", "recorte"].filter(k => x[k]).concat("original"), cual = hay.includes(t.cual) ? t.cual : hay[0];
  return { foto: x[cual] || null, html: `<div class="rft-cual" role="radiogroup" aria-label="Qué foto queda">${hay.map(k => `<button type="button" role="radio" aria-checked="${k === cual}" class="${k === cual ? "is-sel" : ""}" data-rft-queda="${k}">${NOMBRE[k]}</button>`).join("")}</div>
    ${x.error && !x.tienda ? `<p class="rd-nota rft-nota">${esc(x.error.message)}</p>` : ""}` };
}
// Cambiar cuál se ve: la miniatura sale de la foto guardada en este teléfono.
async function ver(id, cual) {
  const p = D.una(id), f = p && p.versiones[cual];
  if (!f) return;
  const r = await D.Fotos.leer(f.id).catch(() => null);
  if (!r && cual !== "original") throw falla("sin-foto", "Esa foto está en el teléfono donde la hiciste.");
  await D.ponerFotos(id, {}, cual, r ? { [cual]: r.mini || await miniDeFoto(r.blob) } : {});
}
// Las que vienen de una copia de seguridad llegan sin su miniatura.
async function miniDeFoto(blob) {
  const { img, listo } = await abrirImagen(blob), k = 200 / Math.max(img.naturalWidth, img.naturalHeight), q = lienzo(img.naturalWidth * k, img.naturalHeight * k);
  q.g.drawImage(img, 0, 0, q.c.width, q.c.height);
  listo();
  const d = q.c.toDataURL("image/jpeg", 0.72);
  soltar(q);
  return d;
}
// Revisar las que se hicieron: antes y después, una por una.
let revisando = null;
function revisar(desde) {
  const ids = (revisando || (fin && fin.ids) || []).filter(id => D.una(id));
  if (!ids.length || !A()) return;
  const nueva = !revisando;
  revisando = ids;
  const h = A().hoja("rft-hoja");
  const html = `<p class="rd-nota rft-rev-n">A la izquierda, tu foto; a la derecha, la que se ve en tu ropero.</p>
    <ul class="rft-lista">${ids.map(id => { const p = D.una(id), f = p.fotos[0]; return `<li><div class="rft-par">
      <span class="ro-foto">${miniDe(p.versiones.original)}</span>${icono("chevronRight")}<span class="ro-foto is-limpia${f.fondo ? " is-clara" : ""}"><img src="${esc(f.mini)}" data-foto="${esc(f.id)}" alt="${esc(M.titulo(p))}" decoding="async"></span></div>
      <p class="rft-rev-t"><b>${esc(M.titulo(p))}</b></p>${verHTML(p, true)}</li>`; }).join("")}</ul>`;
  if (h.abierta() && !nueva) {
    const c = h.el.querySelector(".rft-lista"), cuerpo = c && c.parentElement;
    if (!cuerpo) return;
    cuerpo.innerHTML = html;
  } else {
    h.mostrar("Revisa tus fotos", html);
    h.alCerrar = () => { revisando = null; fin = null; avisar(); };
    if (desde) h.volver = desde;
  }
  if (typeof renderIcons === "function") renderIcons(h.el);
  h.el.querySelectorAll("img[data-foto]").forEach(img => D.Fotos.url(img.dataset.foto, "media").then(u => { if (u && img.isConnected) img.src = u; }));
}
document.addEventListener("click", e => {
  const b = e.target.closest("[data-rft], [data-rft-ver]");
  if (!b) return;
  const caja = b.closest("[data-rft-p]"), id = caja && caja.dataset.rftP, a = b.dataset.rft;
  const mal = err => { if (A()) A().aviso((err && err.message) || "No salió. Intenta de nuevo."); };
  if (b.dataset.rftVer) { ver(id, b.dataset.rftVer).catch(mal); return; }
  if (a === "todas") todas();
  else if (a === "parar") parar();
  else if (a === "revisar") revisar(b);
  else if (a === "cerrar-fin") { fin = null; avisar(); }
  else if (a === "ahora-no") { callar(faltan().length); avisar(); if (A()) A().aviso("Listo. Cuando quieras, está en Ajustes de Ropa."); }
  else if (a === "una" || a === "otra") {
    una(id, a === "otra" ? { otra: true, calidad: "mejor" } : {}).then(r => {
      if (r && r.error && A()) A().aviso(r.error.message);
      else if (r && A()) A().aviso(r.tienda ? "Listo: así queda en tu ropero." : "Listo: quedó sin fondo.");
    }).catch(mal);
  }
});
oyentes.push(() => { if (revisando) revisar(); });
D.al(() => { if (revisando) revisar(); });

window.RopaFoto = { disponible, modo, empezar, descartar, alGuardar, una, delCatalogo, todas, parar, tarea: () => t, faltan, mirarAqui, al: fn => { oyentes.push(fn); }, verHTML, avisoHTML, formHTML, revisar };
})();
