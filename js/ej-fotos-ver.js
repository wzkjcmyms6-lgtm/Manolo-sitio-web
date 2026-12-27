// ---------- Fotos de progreso: ver en grande, comparar, evolución y compartir (D-190) ----------
// Se carga al abrir Ejercicio › Fotos (js/ej-fotos.js).
// - Ver en grande: la misma pose en todas las fechas (se pasa con el dedo), con
//   dos dedos o dos toques se acerca. Comparar, editar, compartir y borrar.
// - Comparar: dos fechas a elección, con la línea o al lado (se acercan juntas).
// - Evolución: todas las de una pose, una tras otra, con su fecha y tu peso.
// - Compartir: una imagen de 1080 × 1350 con el antes y el ahora. Se arma en el
//   teléfono y sale solo si la mandas; tu peso va solo si lo eliges.
(function () {
"use strict";
const F = window.EjFotosMotor, D = window.EjFotosDatos, U = window.EjFotos;
if (!F || !D || !U || window.EjFotosVer) return;
const { esc } = window.Lectura, { ic } = U;
const nombre = id => F.POSE[id].nombre;
const cabecera = (titulo, derecha) => `<header class="pfo-capa-cab"><button type="button" class="pfo-redondo" data-pfo-cerrar aria-label="Cerrar">${ic("close")}</button>${titulo}${derecha || "<span></span>"}</header>`;
const pesoTxt = fecha => { const p = F.pesoDe(D.pesajes(), fecha); return p ? F.kgTxt(p.kg) : ""; };
const quieto = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const chipsPose = (poses, sel) => (poses.length < 2 ? "" : poses.map(p => `<button type="button" class="pfo-chip${p === sel ? " is-sel" : ""}" data-pose="${p}" aria-pressed="${p === sel}">${nombre(p)}</button>`).join(""));
// Pantallas abiertas que se vuelven a dibujar si cambia una foto (no cuando solo
// terminó de subir: la línea o lo que acercaste no se mueve).
const vivas = new Set();
let vistas = D.dias();
D.al(() => { if (D.dias() !== vistas) { vistas = D.dias(); vivas.forEach(f => f()); } });
// Baja y muestra la grande; mientras, la chica con "Bajando…".
function grande(caja) {
  const img = caja.querySelector("img[data-pfo-foto]");
  const espera = setTimeout(() => caja.classList.add("is-bajando"), 250);
  return U.subir(img).then(ok => { clearTimeout(espera); caja.classList.remove("is-bajando"); caja.classList.toggle("is-chica", !ok); return ok; });
}
// Acercar con dos dedos, la rueda o dos toques. donde: lo que se agranda.
function acercable(marco, donde, alPasar) {
  let z = { x: 0, y: 0, z: 1 }, toque = 0;
  const poner = () => donde().forEach(el => { el.style.transform = z.z === 1 ? "" : `translate(${z.x * 100}%, ${z.y * 100}%) scale(${z.z})`; });
  const api = { normal() { z = { x: 0, y: 0, z: 1 }; poner(); } };
  U.gestos(marco, (m, g) => {
    // Con un dedo y sin acercar, el gesto es para pasar de foto.
    if (z.z === 1 && m.zoom === 1) { if (alPasar && g && g.dedos === 1) marco.style.setProperty("--corrida", `${g.dx}px`); return; }
    marco.style.setProperty("--corrida", "0px");
    z = F.mover(z, 3, 4, m);
    poner();
  }, g => {
    marco.style.setProperty("--corrida", "0px");
    if (g.cortado || g.dedos > 1) return;
    if (Math.hypot(g.dx, g.dy) < 8) {
      const ahora = performance.now();
      if (ahora - toque < 320) { z = z.z > 1 ? { x: 0, y: 0, z: 1 } : F.mover(z, 3, 4, { zoom: 2.4, px: g.px, py: g.py }); poner(); toque = 0; } else toque = ahora;
    } else if (alPasar && z.z === 1 && Math.abs(g.dx) > Math.abs(g.dy) && (Math.abs(g.dx) > 60 || (Math.abs(g.dx) > 25 && g.ms < 250))) alPasar(g.dx < 0 ? 1 : -1);
  });
  return api;
}

// ---------- Compartir archivos ----------
async function mandar(archivo) {
  if (navigator.share && navigator.canShare && navigator.canShare({ files: [archivo] })) {
    try { await navigator.share({ files: [archivo] }); return; } catch (e) {
      if (e && e.name === "AbortError") return;
      // El iPhone solo abre el menú justo después de un toque (si hubo que bajarla, ya pasó).
      if (e && e.name === "NotAllowedError") { U.aviso("Ya está lista: toca «Compartir» otra vez."); return; }
    }
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(archivo);
  a.download = archivo.name;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
}
async function mandarUna(f) {
  await D.url(f.id, "");   // la baja si falta
  const r = await D.Fotos.leer(f.id);
  if (!r || !r.blob) { U.aviso("Esa foto todavía no está en este teléfono. Prueba con internet."); return; }
  mandar(new File([r.blob], F.nombreArchivo(f), { type: "image/jpeg" }));
}

// ---------- Ver en grande ----------
function abrir(id) {
  let f = F.una(D.dias(), id);
  if (!f) return;
  let serie = [], lupa = null;
  const accion = (que, icono, t) => `<button type="button" data-que="${que}">${ic(icono)}<span>${t}</span></button>`;
  const c = U.capa("pfo-ver", "Ver la foto", `${cabecera(`<div class="pfo-ver-t" aria-live="polite"><h2 data-titulo></h2><p data-sub></p></div>`)}
    <div class="pfo-marco" data-marco><div class="pfo-ver-foto" data-foto></div>
      <button type="button" class="pfo-lado is-ant" data-ir="-1" aria-label="La anterior">${ic("chevronLeft")}</button><button type="button" class="pfo-lado is-sig" data-ir="1" aria-label="La siguiente">${ic("chevronRight")}</button></div>
    <div class="pfo-capa-pie">
      <p class="pfo-nota" data-nota></p>
      <div class="pfo-chips" role="group" aria-label="Pose de ese día" data-poses></div>
      <div class="pfo-tira" data-tira></div>
      <nav class="pfo-acciones" aria-label="Qué hacer con la foto">${accion("comparar", "compararFotos", "Comparar")}${accion("editar", "encuadre", "Editar")}${accion("compartir", "compartirFoto", "Compartir")}${accion("borrar", "trash", "Borrar")}</nav>
    </div>`, () => vivas.delete(refrescar));
  const $ = s => c.el.querySelector(s), marco = $("[data-marco]");
  function pintar(lado) {
    const dia = D.dias().find(d => d.fecha === f.fecha), i = serie.findIndex(x => x.id === f.id), peso = F.pesoDe(D.pesajes(), f.fecha, 0);
    $("[data-titulo]").textContent = F.fechaTexto(f.fecha);
    $("[data-sub]").textContent = [nombre(f.pose), F.haceCuanto(f.fecha, D.hoy()), peso ? F.kgTxt(peso.kg) : ""].filter(Boolean).join(" · ");
    const foto = $("[data-foto]");
    foto.innerHTML = U.cuadro(f, "");
    foto.className = `pfo-ver-foto${lado ? (lado > 0 ? " de-derecha" : " de-izquierda") : ""}`;
    lupa.normal();
    grande(foto.firstElementChild);
    // Si alguna de la serie tiene nota, su lugar queda guardado: al pasar, la foto no salta.
    $("[data-nota]").textContent = dia ? dia.nota : "";
    $("[data-nota]").hidden = !D.dias().some(d => d.nota && serie.some(x => x.fecha === d.fecha));
    // Las otras fotos de ese día.
    const otras = dia ? dia.fotos : [];
    $("[data-poses]").innerHTML = otras.length < 2 ? "" : otras.map(o => `<button type="button" class="pfo-chip${o.id === f.id ? " is-sel" : ""}" data-otra="${esc(o.id)}" aria-pressed="${o.id === f.id}">${nombre(o.pose)}${F.numero(D.dias(), o)}</button>`).join("");
    $("[data-poses]").hidden = otras.length < 2;
    // Esa pose en las demás fechas.
    $("[data-tira]").hidden = serie.length < 2;
    $("[data-tira]").innerHTML = serie.length < 2 ? "" : serie.map(o => `<button type="button" data-otra="${esc(o.id)}"${o.id === f.id ? ` class="is-sel" aria-current="true"` : ""} aria-label="${esc(F.fechaTexto(o.fecha))}">${U.cuadro(o, "media")}<span>${esc(F.fechaCorta(o.fecha))}</span></button>`).join("");
    U.fotos($("[data-tira]"));
    const aqui = $("[data-tira] .is-sel");
    if (aqui) { const t = $("[data-tira]"); t.scrollLeft = aqui.offsetLeft - (t.clientWidth - aqui.offsetWidth) / 2; }
    $("[data-ir='-1']").disabled = i <= 0;
    $("[data-ir='1']").disabled = i < 0 || i >= serie.length - 1;
    $("[data-que=comparar]").disabled = new Set(serie.map(o => o.fecha)).size < 2;
  }
  function a(nueva, lado) { f = nueva; serie = F.dePose(D.dias(), f.pose); pintar(lado); }
  function ir(d) { const i = serie.findIndex(x => x.id === f.id); if (serie[i + d]) a(serie[i + d], d); }
  function refrescar() {
    const ahora = F.una(D.dias(), f.id);
    if (ahora) { a(ahora); return; }
    // Se borró: la de al lado, o se cierra.
    const i = serie.findIndex(x => x.id === f.id), quedan = F.dePose(D.dias(), f.pose);
    if (quedan.length) a(quedan[Math.max(0, Math.min(i, quedan.length - 1))]); else c.cerrar();
  }
  lupa = acercable(marco, () => [$("[data-foto]").firstElementChild].filter(Boolean), ir);
  c.el.addEventListener("click", e => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.ir) ir(Number(b.dataset.ir));
    else if (b.dataset.otra) { const o = F.una(D.dias(), b.dataset.otra); if (o) a(o); }
    else if (b.dataset.que === "comparar") {
      const ultima = serie[serie.length - 1], otra = ultima.fecha === f.fecha ? serie[0] : ultima;
      comparar(f.pose, f.id, otra.id);
    } else if (b.dataset.que === "editar") U.usar(U.agregar, A => A.editar(f.id));
    else if (b.dataset.que === "compartir") mandarUna(f).catch(U.fallo);
    else if (b.dataset.que === "borrar") U.borrar([f.id]);
  });
  c.el.addEventListener("keydown", e => { if (e.key === "ArrowLeft") ir(-1); else if (e.key === "ArrowRight") ir(1); });
  a(f);
  vivas.add(refrescar);
}

// ---------- Comparar dos fechas ----------
const MODO = "manolo.fotos.comparar";
let modo = "deslizar";
try { if (localStorage.getItem(MODO) === "lado") modo = "lado"; } catch (e) { /* sin almacenamiento */ }
function comparar(pose, idA, idB) {
  let serie, a, b;
  const poner = (p, x, y) => {
    pose = p;
    serie = F.dePose(D.dias(), p);
    a = serie.find(f => f.id === x) || (F.antesYAhora(D.dias(), p) || {}).antes || serie[0];
    b = serie.find(f => f.id === y) || serie[serie.length - 1];
    if (a && b && (a.fecha > b.fecha || (a.fecha === b.fecha && a.creado > b.creado))) [a, b] = [b, a];
  };
  // Si algo cambió (por ejemplo, el encuadre), se vuelve a dibujar.
  const refrescar = () => { poner(pose, a.id, b.id); if (serie.length < 2) c.cerrar(); else pintar(); };
  poner(pose, idA, idB);
  if (serie.length < 2) { U.aviso("Falta otra foto de esa pose para comparar."); return; }
  // La fecha de cada una, abajo: al tocarla se elige otra.
  const fecha = (cual, sel, resto) => `<label class="pfo-etq is-elegir is-${cual === "a" ? "antes" : "ahora"}"><select data-cual="${cual}" aria-label="${cual === "a" ? "Antes" : "Ahora"}: elegir la fecha">${serie.map(f => `<option value="${esc(f.id)}"${f.id === sel.id ? " selected" : ""}${f.id === resto.id ? " disabled" : ""}>${esc([F.fechaTexto(f.fecha) + F.numero(D.dias(), f).replace(/ (\d+)/, " ($1)"), pesoTxt(f.fecha)].filter(Boolean).join(" · "))}</option>`).join("")}</select>${ic("chevronDown")}</label>`;
  const c = U.capa("pfo-cmpv", "Comparar", `${cabecera("<h2>Comparar</h2>", `<button type="button" class="pfo-redondo" data-que="compartir" aria-label="Compartir">${ic("compartirFoto")}</button>`)}
    <div class="pfo-cmp-zona" data-zona></div>
    <div class="pfo-capa-pie">
      <div class="lug-seg pfo-seg" role="group" aria-label="Cómo verlas"><button type="button" class="lug-seg-op" data-modo="deslizar">Con la línea</button><button type="button" class="lug-seg-op" data-modo="lado">Al lado</button>
        <button type="button" class="lug-seg-op pfo-seg-accion" data-que="encuadrar">${ic("encuadre")}Encuadrar</button></div>
      <div class="pfo-chips" role="group" aria-label="Pose" data-poses></div>
      <p class="pfo-datos" data-datos></p>
    </div>`, () => vivas.delete(refrescar));
  const $ = s => c.el.querySelector(s), zona = $("[data-zona]");
  function pintar() {
    c.el.querySelectorAll("[data-modo]").forEach(x => { const si = x.dataset.modo === modo; x.classList.toggle("is-sel", si); x.setAttribute("aria-pressed", si); });
    $("[data-poses]").innerHTML = chipsPose(F.comparables(D.dias()), pose);
    $("[data-datos]").innerHTML = U.linea(F.datosEntre(U.datosEntre(a.fecha, b.fecha)));
    const uno = (f, cual, otra) => `<div class="pfo-par-foto"><div>${U.cuadro(f, "")}</div>${fecha(cual, f, otra)}</div>`;
    zona.innerHTML = modo === "lado" ? `<div class="pfo-par">${uno(a, "a", b)}${uno(b, "b", a)}</div>` : `<div class="pfo-marco">${U.comparador(a, b, "", 50, " ")}</div>${fecha("a", a, b)}${fecha("b", b, a)}`;
    zona.querySelectorAll(".pfo-cuadro").forEach(grande);
    U.iconos(zona);
    if (modo === "lado") juntas(zona.querySelectorAll(".pfo-par-foto"));
  }
  // Al lado: marcos angostos (1:2) para que el cuerpo se vea grande; las dos se
  // mueven y se acercan a la vez. La foto (3:4) mide 1,5 marcos de ancho: 9 × 8.
  function juntas(marcos) {
    let z = { x: 0, y: 0, z: 1 }, toque = 0;
    const dar = () => marcos.forEach(m => { m.firstElementChild.style.transform = `translate(${(z.x * 100) / 1.5}%, ${z.y * 100}%) scale(${z.z})`; });
    marcos.forEach(m => U.gestos(m, g => { z = F.mover(z, 9, 8, g); dar(); }, g => {
      if (g.cortado || g.dedos > 1 || Math.hypot(g.dx, g.dy) > 8) return;
      const ahora = performance.now();
      if (ahora - toque < 320) { z = z.z > 1 ? { x: 0, y: 0, z: 1 } : F.mover(z, 9, 8, { zoom: 2.2, px: g.px, py: g.py }); dar(); toque = 0; } else toque = ahora;
    }));
  }
  c.el.addEventListener("change", e => {
    const cual = e.target.dataset && e.target.dataset.cual;
    if (!cual) return;
    poner(pose, cual === "a" ? e.target.value : a.id, cual === "b" ? e.target.value : b.id);
    pintar();
  });
  c.el.addEventListener("click", e => {
    const x = e.target.closest("button");
    if (!x) return;
    if (x.dataset.modo) { modo = x.dataset.modo; try { localStorage.setItem(MODO, modo); } catch (err) { /* sin almacenamiento */ } pintar(); }
    else if (x.dataset.pose) { poner(x.dataset.pose); pintar(); }
    else if (x.dataset.que === "compartir") compartir(pose, a.id, b.id);
    // La de ahora, con la de antes encima, para que calcen.
    else if (x.dataset.que === "encuadrar") U.usar(U.agregar, A => A.editar(b.id, a));
  });
  pintar();
  vivas.add(refrescar);
}

// ---------- Evolución: una tras otra ----------
function evolucion(pose) {
  let serie = [], i = -1, andando = false, reloj = null, turno = 0, cerrada = false;
  const poses = F.POSES.map(p => p.id).filter(p => F.dePose(D.dias(), p).length > 1);
  const c = U.capa("pfo-evo", "Evolución", `${cabecera("<h2>Evolución</h2>")}
    <div class="pfo-marco" data-marco><div class="pfo-evo-foto" data-capa></div><div class="pfo-evo-foto" data-capa></div>
      <p class="pfo-evo-t" aria-live="off"><b data-fecha></b><span data-dice></span></p></div>
    <div class="pfo-capa-pie">
      <div class="pfo-evo-fila"><button type="button" class="pfo-disparo is-chico" data-andar></button><input type="range" min="0" step="1" data-ir aria-label="Ir a una fecha"><span data-cuenta></span></div>
      <div class="pfo-chips" role="group" aria-label="Pose" data-poses></div>
      <p class="pfo-datos" data-datos></p>
    </div>`, () => { cerrada = true; clearTimeout(reloj); });
  const $ = s => c.el.querySelector(s), capas = [...c.el.querySelectorAll("[data-capa]")];
  let arriba = 0;
  async function mostrar(n) {
    const mio = ++turno, f = serie[n], caja = capas[1 - arriba];
    i = n;
    caja.innerHTML = U.cuadro(f, "");
    const img = caja.querySelector("img");
    // Se espera la grande un ratito; si no llega, va la chica.
    await Promise.race([U.subir(img), new Promise(ok => setTimeout(ok, 2500))]);
    if (img.decode) await img.decode().catch(() => {});
    if (mio !== turno || cerrada) return false;
    capas[arriba].classList.remove("is-on");
    caja.classList.add("is-on");
    arriba = 1 - arriba;
    $("[data-fecha]").textContent = F.fechaTexto(f.fecha);
    const peso = pesoTxt(f.fecha);
    $("[data-dice]").textContent = [n ? `${F.pasaron(serie[0].fecha, f.fecha)} después` : "El comienzo", peso].filter(Boolean).join(" · ");
    $("[data-ir]").value = n;
    $("[data-ir]").setAttribute("aria-valuetext", F.fechaTexto(f.fecha));
    $("[data-cuenta]").textContent = `${n + 1} de ${serie.length}`;
    return true;
  }
  function boton() { const b = $("[data-andar]"); b.innerHTML = ic(andando ? "pausar" : "reproducir"); b.setAttribute("aria-label", andando ? "Pausar" : "Reproducir"); U.iconos(b); }
  function parar() { andando = false; clearTimeout(reloj); boton(); }
  async function seguir() {
    if (!andando || cerrada) return;
    const n = i >= serie.length - 1 ? 0 : i + 1;
    if (!(await mostrar(n)) || !andando) return;
    reloj = setTimeout(seguir, n === serie.length - 1 ? 2600 : 1150);   // en la última, un poco más
  }
  function andar() { andando = true; boton(); clearTimeout(reloj); reloj = setTimeout(seguir, 500); }
  function elegir(p) {
    pose = p;
    serie = F.dePose(D.dias(), p);
    parar();
    const r = $("[data-ir]");
    r.max = serie.length - 1;
    $("[data-poses]").innerHTML = chipsPose(poses, p);
    $("[data-datos]").innerHTML = U.linea(F.datosEntre(U.datosEntre(serie[0].fecha, serie[serie.length - 1].fecha)));
    mostrar(0).then(ok => { if (ok && !quieto()) andar(); });
  }
  $("[data-ir]").addEventListener("input", e => { parar(); mostrar(Number(e.target.value)); });
  c.el.addEventListener("click", e => {
    const b = e.target.closest("button");
    if (!b) return;
    if ("andar" in b.dataset) { if (andando) parar(); else andar(); }
    else if (b.dataset.pose) elegir(b.dataset.pose);
  });
  elegir(poses.includes(pose) ? pose : poses[0]);
}

// ---------- Compartir el antes y el ahora ----------
const W = 1080, H = 1350, M = 64, SANS = '"DM Sans", system-ui, sans-serif', SERIF = '"Fraunces", "DM Sans", serif';
const abrirImg = src => new Promise((ok, mal) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => mal(new Error("imagen")); i.src = src; });
async function dibujar(a, b, o) {
  const [ia, ib] = await Promise.all([a, b].map(async f => abrirImg((await D.url(f.id, "")) || f.mini)));
  if (document.fonts && document.fonts.ready) await document.fonts.ready;
  const c = document.createElement("canvas"), g = c.getContext("2d"), e = U.datosEntre(a.fecha, b.fecha);
  c.width = W;
  c.height = H;
  g.fillStyle = "#0a0a0a";
  g.fillRect(0, 0, W, H);
  const brillo = g.createRadialGradient(W * 0.85, 0, 40, W * 0.85, 0, 900);
  brillo.addColorStop(0, "rgba(255, 122, 48, 0.35)");
  brillo.addColorStop(1, "rgba(255, 122, 48, 0)");
  g.fillStyle = brillo;
  g.fillRect(0, 0, W, H);
  g.fillStyle = "#ffb84d";
  g.font = `700 30px ${SANS}`;
  g.fillText("MI PROGRESO", M, 112);
  g.fillStyle = "#f5f4f1";
  g.font = `600 92px ${SERIF}`;
  g.fillText(F.pasaron(a.fecha, b.fecha), M, 212);
  // Lo que cambió, abajo: sin lo del peso si no lo elegiste.
  const hechos = F.datosEntre(Object.assign({}, e, { peso: o.peso ? e.peso : null, entrenos: o.entreno ? e.entrenos : 0, km: o.entreno ? e.km : 0, fuerza: o.entreno ? e.fuerza : [] })).slice(1);
  // En filas de pastillas; las fotos, tan altas como deje lo demás.
  g.font = `500 34px ${SANS}`;
  const filas = [[]];
  let usado = 0;
  hechos.forEach(t => {
    const ancho = g.measureText(t).width + 52;
    if (usado && usado + ancho > W - 2 * M) { filas.push([]); usado = 0; }
    filas[filas.length - 1].push([t, ancho]);
    usado += ancho + 14;
  });
  const w = (W - 2 * M - 24) / 2, y = 262, h = Math.min(w * 2, H - 110 - (hechos.length ? filas.length * 76 + 18 : 0) - 112 - y);
  // El marco de 3:4, centrado y tan alto como la foto: de los lados se corta un poco.
  const mw = h * F.MARCO;
  [[a, ia, M], [b, ib, M + w + 24]].forEach(([f, img, x], i) => {
    const p = F.colocar(f.ancho, f.alto, f.ajuste), mx = x + (w - mw) / 2;
    g.save();
    g.beginPath();
    if (g.roundRect) g.roundRect(x, y, w, h, 28); else g.rect(x, y, w, h);
    g.clip();
    g.fillStyle = "#161616";
    g.fillRect(x, y, w, h);
    g.drawImage(img, mx + p.x * mw, y + p.y * h, p.w * mw, p.h * h);
    g.restore();
    g.fillStyle = "#9a978f";
    g.font = `600 28px ${SANS}`;
    g.fillText(i ? "AHORA" : "ANTES", x + 4, y + h + 52);
    g.fillStyle = "#f5f4f1";
    g.font = `600 36px ${SANS}`;
    const kg = o.peso && e.peso ? ` · ${F.kgTxt(i ? e.peso.ahora : e.peso.antes)}` : "";
    g.fillText(F.fechaTexto(f.fecha) + kg, x + 4, y + h + 98);
  });
  g.font = `500 34px ${SANS}`;
  filas.forEach((fila, n) => {
    let x = M;
    const base = y + h + 172 + n * 76;
    fila.forEach(([t, ancho]) => {
      g.fillStyle = "rgba(255, 184, 77, 0.14)";
      g.beginPath();
      if (g.roundRect) g.roundRect(x, base - 42, ancho, 62, 31); else g.rect(x, base - 42, ancho, 62);
      g.fill();
      g.fillStyle = "#ffd9a1";
      g.fillText(t, x + 26, base);
      x += ancho + 14;
    });
  });
  g.fillStyle = "#8a867d";
  g.font = `500 28px ${SANS}`;
  g.fillText("Hecho con Manolo", M, H - 56);
  const blob = await new Promise((ok, mal) => c.toBlob(z => (z ? ok(z) : mal(new Error("imagen"))), "image/jpeg", 0.93));
  c.width = c.height = 0;
  return new File([blob], `mi-progreso-${b.fecha}.jpg`, { type: "image/jpeg" });
}
function compartir(pose, idA, idB) {
  const par = F.antesYAhora(D.dias(), pose), a = (idA && F.una(D.dias(), idA)) || (par && par.antes), b = (idB && F.una(D.dias(), idB)) || (par && par.ahora);
  if (!a || !b) return;
  const h = U.hoja("pfo-compartir"), o = { peso: false, entreno: true }, hayPeso = !!U.datosEntre(a.fecha, b.fecha).peso;
  let archivo = null, url = "", turno = 0;
  h.mostrar("Compartir tu progreso", `<div class="pfo-comp">
      <div class="pfo-comp-img" data-previa><span class="lug-cargando-barra"></span></div>
      <div class="pfo-comp-op">${hayPeso ? `<label class="pfo-check"><input type="checkbox" data-op="peso">Con mi peso</label>` : ""}<label class="pfo-check"><input type="checkbox" data-op="entreno" checked>Con lo que entrené</label></div>
      <button type="button" class="lib-btn lib-btn-ancho" data-mandar disabled>${ic("compartirFoto")}Compartir la imagen</button>
      <p class="pfo-suave">Sale de Manolo solo si tú la mandas. También puedes guardarla en tus fotos.</p></div>`);
  const $ = s => h.el.querySelector(s);
  const hacer = async () => {
    const mio = ++turno;
    $("[data-mandar]").disabled = true;
    try {
      const x = await dibujar(a, b, o);
      if (mio !== turno || !$("[data-previa]")) return;
      archivo = x;
      if (url) URL.revokeObjectURL(url);
      url = URL.createObjectURL(x);
      $("[data-previa]").innerHTML = `<img src="${url}" alt="La imagen: tu antes y tu ahora, ${esc(F.pasaron(a.fecha, b.fecha))}">`;
      $("[data-mandar]").disabled = false;
    } catch (err) { console.warn("Fotos de progreso:", err); if (mio === turno && $("[data-previa]")) $("[data-previa]").innerHTML = `<p class="pfo-suave">No se pudo armar la imagen. Revisa tu conexión y vuelve a intentar.</p>`; }
  };
  const cuerpo = $(".pfo-comp");
  cuerpo.addEventListener("change", e => { if (e.target.dataset.op) { o[e.target.dataset.op] = e.target.checked; hacer(); } });
  cuerpo.addEventListener("click", e => { if (e.target.closest("[data-mandar]") && archivo) mandar(archivo); });
  h.alCerrar = () => { turno++; if (url) setTimeout(() => URL.revokeObjectURL(url), 1000); };
  hacer();
}

window.EjFotosVer = { abrir, comparar, evolucion, compartir };
})();
