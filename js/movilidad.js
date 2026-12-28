// ---------- Movilidad (dentro de Ejercicio › Entrenamiento, D-192) ----------
// Dos rutinas guiadas de estiramiento: tarjetas → vista previa con los
// ejercicios → modo guiado (cuenta 3-2-1, círculo con los segundos, avance
// solo, "Cambia de lado" a la mitad, pausar / saltar / salir, vibración
// corta y pantalla encendida) → "Rutina completada" y se guarda en el
// historial (racha y últimas sesiones).
// Cada movimiento se ve en un video corto (D-193, js/movilidad-videos.js): en
// la vista previa se abre al tocarlo; en el modo guiado va arriba, en bucle, y
// al cambiar de lado se pone en espejo.
// Trabaja junto con el entrenamiento: cualquier botón con
// data-mov-rutina="id" la abre ahí mismo (en "¿Qué entreno hoy?" para
// calentar, estirar o tu día de descanso; en el resumen al terminar un
// entreno; en Running) y al acabar sigues donde estabas. Lo que usan las
// demás pantallas va en window.Movilidad, al final.
// Las rutinas son datos: js/movilidad-rutinas.js. La lógica:
// js/movilidad-motor.js. Datos en users/{uid}/movilidad. Ver docs/MOVILIDAD.md.
(function () {
// Su ícono (mismo trazo que js/icons.js). Se registra aquí para no tocar el
// archivo compartido; renderIcons() corre después.
if (typeof ICONS === "object") {
  ICONS.movilidad = `<svg viewBox="0 0 24 24" ${ICON_ATTRS}><circle cx="12" cy="4.5" r="1.8"/><path d="M4.5 9.5 12 8l7.5 1.5"/><path d="M12 8v5.5"/><path d="m12 13.5-3.5 6.5"/><path d="m12 13.5 3.5 6.5"/></svg>`;
}

const M = window.MovilidadMotor;
const RUTINAS = window.MovilidadRutinas;
const V = window.MovilidadVideos;
const app = document.getElementById("mov-app");
if (!app || !M || !RUTINAS || !V || !window.Lectura) return;
const { esc, hoyLocal } = window.Lectura;
const hoja = window.Lectura.hoja("mov-hoja");
const $ = id => document.getElementById(id);
const iconos = el => { if (typeof renderIcons === "function") renderIcons(el); };

let sesiones = [];
let cargado = false;
let guia = null;     // rutina en curso: { rt, ps, st, ultima, reloj, terminada, desde (hash), yaEncendida }
let previa = null;   // el video de la vista previa (se crea al abrir el primero)
let escena = null;   // el del modo guiado (uno solo, que se reusa)
let abridor = null;  // el botón que la abrió (el foco vuelve ahí)

const coleccion = () => db.collection("users").doc(currentUser.uid).collection("movilidad");
const rutina = id => RUTINAS.find(r => r.id === id);
const vibrar = patron => { try { if (navigator.vibrate) navigator.vibrate(patron); } catch (e) { /* sin vibración */ } };
// Si ya estaba encendida (un entreno del gimnasio en marcha), sigue así al
// terminar Movilidad.
const pantalla = encendida => {
  if (!window.Avisos) return;
  if (encendida) { guia.yaEncendida = Avisos.pantallaPedida(); Avisos.pedirPantalla(); }
  else if (!guia.yaEncendida) Avisos.soltarPantalla();
};
function hora(ms) {
  const d = new Date(ms);
  return `${d.getHours()}:${String(d.getMinutes()).padStart(2, "0")}`;
}

const durTxt = rt => M.duracionTexto(M.duracion(rt));

// ---------- Junto con tu entrenamiento (D-192) ----------
const registros = () => (window.EjercicioDatos && EjercicioDatos.estado.registros) || {};
const fichaDe = x => EjercicioDatos.resolver(x.name, x.exerciseId);
const kmDe = x => (Number(x.distanciaM) > 0 ? Number(x.distanciaM) / 1000 : Number(x.distance) || 0);
// Tu último entreno de hoy en el gimnasio (o null) y cuándo terminó (ms).
function ultimoEntreno() {
  const hoy = hoyLocal();
  return (registros().gimnasio || []).filter(w => w && w.date === hoy).sort((a, b) => (a.startedAt || 0) - (b.startedAt || 0)).pop() || null;
}
const finDe = w => (w && w.startedAt > 0 ? w.startedAt + (Number(w.durationMin) || 0) * 60000 : 0);
// Qué rutina conviene. momento: "antes", "despues" (de `entreno`) o "ahora".
function sugerida(momento, entreno) {
  const hoy = hoyLocal(), r = registros(), RC = window.EjRecuperacion;
  const w = entreno || ultimoEntreno();
  const suma = xs => (xs || []).filter(x => x && x.date === hoy).reduce((s, x) => s + kmDe(x), 0);
  const larga = RC ? RC.carreraReciente(r.running || [], hoy) : null;
  return M.sugerir(RUTINAS, {
    momento: momento || "ahora", kmHoy: suma(r.running), biciHoy: suma(r.bicicleta),
    entrenoHoy: w ? w.name || "hoy" : "", pierna: w && RC ? RC.parteDePierna(w, fichaDe) : 0,
    ayer: larga && larga.fecha !== hoy ? larga.texto : ""
  });
}
const estadoHoy = entreno => M.deHoy(sesiones, hoyLocal(), Date.now(), finDe(entreno || ultimoEntreno()));

// Fila para ofrecerla dentro de otra tarjeta u hoja.
const filaHTML = (rt, titulo, detalle) => `
  <button type="button" class="mov-fila" data-mov-rutina="${esc(rt.id)}">
    <span class="mov-fila-ico" data-icon="movilidad" aria-hidden="true"></span>
    <span class="mov-fila-txt"><b>${esc(titulo)}</b><small>${esc(detalle)}</small></span>
    <span class="mov-fila-chev" data-icon="chevronRight" aria-hidden="true"></span>
  </button>`;
const filaHecha = texto => `<p class="mov-fila is-hecha"><span aria-hidden="true">✓</span><span>${esc(texto)}</span></p>`;
// Antes de entrenar.
function filaAntes() {
  if (estadoHoy().reciente) return filaHecha("Ya hiciste tu movilidad: a entrenar.");
  const rt = sugerida("antes").rutina;
  return filaHTML(rt, "Calienta antes", `${rt.nombre} · ${durTxt(rt)}`);
}
// Después de entrenar: lo que toca según lo que trabajaste.
function filaDespues(entreno) {
  if (estadoHoy(entreno).trasEntreno) return filaHecha("Ya estiraste. ¡Bien!");
  const rt = sugerida("despues", entreno).rutina, piernas = rt.zona === "piernas";
  return filaHTML(rt, piernas ? "Ahora estira las piernas" : "Ahora suelta el cuerpo", `${M.pasos(rt).length} ${piernas ? "estiramientos" : "ejercicios"} · ${durTxt(rt)}`);
}

// La tarjeta de la portada de Entrenamiento.
function pintarHub() {
  const el = $("mov-hub");
  if (!el || !cargado) return;
  const r = M.racha(sesiones, hoyLocal());
  const dias = `🔥 ${r.dias} ${r.dias === 1 ? "día seguido" : "días seguidos"}`;
  el.textContent = r.hoy ? `✓ Hecha hoy${r.dias > 1 ? ` · ${dias}` : ""}` : r.dias ? `${dias}. Sigue hoy.` : "Estira 3 min y suelta el cuerpo.";
}
// "Movilidad" entre tus rutinas del gimnasio: se empieza desde ahí.
function pintarGym() {
  const el = $("mov-gym");
  if (!el) return;
  const s = sugerida("ahora"), hecha = estadoHoy().hecha;
  el.innerHTML = `
    <div class="gym-section-header"><h2 id="mov-gym-t">Movilidad</h2><a class="link-btn" href="#movilidad">Ver tu racha</a></div>
    <div class="mov-dos">${RUTINAS.map(rt => `
      <button type="button" class="mov-chica" data-mov-rutina="${esc(rt.id)}">
        <span class="mov-chica-cab"><span class="mov-rutina-ico" data-icon="movilidad" aria-hidden="true"></span><span class="mov-chica-min">${durTxt(rt)}</span></span>
        <b>${esc(rt.nombre)}</b>
        <small>${esc(rt.cuando)}</small>
        ${s.motivo && !hecha && s.rutina === rt ? `<em class="mov-conviene">Te conviene hoy</em>` : ""}
      </button>`).join("")}</div>`;
  iconos(el);
  guardarVideos();
}
const pintarGymLuego = window.PintarAlVer ? PintarAlVer("panel-gimnasio", pintarGym) : pintarGym;
// Unos segundos después de entrar, los videos quedan guardados en el teléfono
// (una sola vez): en el gimnasio se ven aunque no haya señal.
let porGuardar = 0;
function guardarVideos() {
  if (!porGuardar) porGuardar = setTimeout(() => V.guardar(V.deRutinas(RUTINAS)), 4000);
}

// ---------- Pantalla principal: racha, rutinas y últimas sesiones ----------
const minuscula = t => t.charAt(0).toLowerCase() + t.slice(1);
// Los días de tu plan semanal con Movilidad (el plan se cambia en Entrenamiento).
function planHTML() {
  if (!window.RutinasUI || !window.EjRutinas || !RutinasUI.rutinas().length) return "";
  const dias = (RutinasUI.plan() || {}).dias || {};
  const con = EjRutinas.DIAS.filter(d => dias[d.k] === EjRutinas.MOVILIDAD).map(d => d.nombre.toLowerCase());
  const lista = con.length < 2 ? con.join("") : `${con.slice(0, -1).join(", ")} y ${con[con.length - 1]}`;
  return `<a class="mov-plan" href="#gimnasio" data-mov-plan>
      <span class="mov-fila-ico" data-icon="calendar" aria-hidden="true"></span>
      <span class="mov-fila-txt"><b>${con.length ? `En tu plan: ${lista}` : "Ponla en tu plan semanal"}</b><small>${con.length ? "Toca para cambiar los días" : "Por ejemplo, entre dos días de fuerza"}</small></span>
      <span class="mov-fila-chev" data-icon="chevronRight" aria-hidden="true"></span></a>`;
}
function render() {
  if (!cargado) { app.innerHTML = `<p class="empty-state">Cargando…</p>`; return; }
  const hoy = hoyLocal();
  const r = M.racha(sesiones, hoy);
  const semana = M.estaSemana(sesiones, hoy);
  const ult = M.ultimas(sesiones, 5);
  const s = sugerida("ahora");
  app.innerHTML = `
    <div class="lib-cifras">
      <div><b>${r.dias > 0 ? "🔥 " : ""}${r.dias}</b><span>${r.dias === 1 ? "día seguido" : "días seguidos"}</span></div>
      <div><b>${semana}</b><span>esta semana</span></div>
      <div><b>${sesiones.length}</b><span>${sesiones.length === 1 ? "sesión" : "sesiones"} en total</span></div>
    </div>
    <p class="bib-hoy${r.hoy ? " is-hecho" : ""}">${r.hoy ? "✓ Hoy ya hiciste tu movilidad." : r.dias ? "Haz una rutina hoy para seguir la racha." : "Elige una rutina para empezar."}</p>
    <div class="mov-rutinas">
      ${RUTINAS.map(rt => `
      <button type="button" class="mov-rutina" data-mov-rutina="${esc(rt.id)}">
        <span class="mov-rutina-ico" data-icon="movilidad"></span>
        <span class="mov-rutina-txt"><b>${esc(rt.nombre)}</b><span>${durTxt(rt)} · ${M.pasos(rt).length} ejercicios</span>
          ${s.motivo && !r.hoy && s.rutina === rt ? `<em class="mov-conviene">Te conviene: ${esc(minuscula(s.motivo).replace(/\.$/, ""))}</em>` : `<small>${esc(rt.cuando)}</small>`}</span>
        <span class="mov-rutina-chev" data-icon="chevronRight"></span>
      </button>`).join("")}
    </div>
    ${planHTML()}
    <h2 class="lib-mes-titulo">Últimas sesiones</h2>
    ${ult.length ? `<ul class="mov-sesiones">${ult.map(s => `
      <li class="mov-sesion"><b>${esc(s.nombre)}</b><small>${esc(M.fechaCorta(s.fecha))}${s.completada ? ` · ${hora(s.completada)}` : ""} · ${M.duracionTexto(s.duracionSeg)}${s.saltados ? ` · ${s.saltados === 1 ? "1 saltado" : `${s.saltados} saltados`}` : ""}</small></li>`).join("")}
    </ul>` : `<p class="empty-state">Todavía no completaste ninguna rutina.</p>`}`;
  iconos(app);
  guardarVideos();
}
const renderLuego = window.PintarAlVer ? PintarAlVer("panel-movilidad", render) : render;
function pintarTodo() {
  pintarHub();
  pintarGymLuego();
  renderLuego();
}

// ---------- Vista previa (hoja) ----------
function vistaPrevia(id) {
  const rt = rutina(id);
  if (!rt) return;
  const ps = M.pasos(rt), videos = V.deRutinas(rt);
  let n = 0;
  soltarPrevia();
  hoja.abrir(rt.nombre, `
      <div class="mov-previa">
        <p class="lib-nota">${durTxt(rt)} · ${ps.length} ejercicios. ${esc(rt.cuando)}${videos.length ? " Toca uno para ver cómo se hace." : ""}</p>
        ${rt.partes.map(p => `
          ${p.titulo && rt.partes.length > 1 ? `<h5 class="lib-h">${esc(p.titulo)}</h5>` : ""}
          ${p.nota ? `<p class="mov-nota">${esc(p.nota)}</p>` : ""}
          <ol class="mov-lista" start="${n + 1}">${p.ejercicios.map(e => { n++; return `
            <li class="mov-mov${V.tiene(e.video) ? " con-video" : ""}">${V.tiene(e.video) ? `
              <button type="button" class="mov-mini" data-mov-video="${esc(e.video)}" aria-expanded="false" aria-label="${esc(`Ver cómo se hace: ${e.nombre}`)}">
                <img src="${esc(V.rutas(e.video).foto)}" alt="" width="720" height="450" decoding="async"><span class="mov-mini-ver" aria-hidden="true"></span></button>` : ""}
              <span class="mov-mov-txt"><span class="mov-lista-cab"><b><span class="mov-mov-n" aria-hidden="true">${n}</span> ${esc(e.nombre)}</b><span class="mov-seg">${e.segundos} s${e.porLado ? ` · ${e.segundos / 2} s por lado` : ""}</span></span>
              <small>${esc(e.instruccion)}</small></span></li>`; }).join("")}
          </ol>`).join("")}
        ${videos.length ? `<p class="mov-credito">${esc(V.CREDITO)}</p>` : ""}
        <div class="mov-empezar"><button type="button" class="lib-btn lib-btn-ancho" data-mov-empezar="${esc(rt.id)}">Empezar</button></div>
      </div>`);
  V.precargar(videos);
}
// Tocar un movimiento abre su video ahí mismo, a todo el ancho (uno a la vez).
function alternarVideo(li) {
  const abierto = li.classList.contains("is-abierto");
  cerrarVideo();
  if (abierto) return;
  const b = li.querySelector("[data-mov-video]");
  previa = previa || V.reproductor({ pedido: true });
  li.classList.add("is-abierto");
  b.setAttribute("aria-expanded", "true");
  b.append(previa.el);
  previa.habilitar();
  previa.poner(b.dataset.movVideo);
  previa.seguir();
  // Que se vea entero, sin quedar debajo de "Empezar".
  requestAnimationFrame(() => li.scrollIntoView({ block: "nearest" }));
}
function cerrarVideo() {
  hoja.el.querySelectorAll(".mov-mov.is-abierto").forEach(li => {
    li.classList.remove("is-abierto");
    li.querySelector("[data-mov-video]").setAttribute("aria-expanded", "false");
  });
  soltarPrevia();
}
function soltarPrevia() {
  if (!previa) return;
  previa.soltar();
  previa.el.remove();
}
// Al cerrar la hoja (la ✕, el fondo o "Empezar") el video se detiene.
const cerrarHoja = hoja.cerrar;
hoja.cerrar = () => { soltarPrevia(); cerrarHoja(); };

// ---------- Modo guiado ----------
const capa = document.createElement("div");
capa.className = "mov-guia";
capa.hidden = true;
capa.setAttribute("role", "dialog");
capa.setAttribute("aria-modal", "true");
capa.tabIndex = -1;
document.body.appendChild(capa);

function empezar(id) {
  const rt = rutina(id);
  if (!rt || guia) return;
  hoja.cerrar();
  const ps = M.pasos(rt);
  guia = { rt, ps, st: M.iniciar(M.crear(rt), Date.now()), ultima: null, reloj: 0, terminada: false, desde: location.hash };
  capa.setAttribute("aria-label", rt.nombre);
  capa.innerHTML = `
    <div class="mov-guia-cab">
      <button type="button" class="mov-guia-salir" data-mov="salir" aria-label="Salir de la rutina"><span data-icon="close"></span></button>
      <div class="mov-guia-t"><b>${esc(rt.nombre)}</b><span data-mov-paso></span></div>
    </div>
    <div class="mov-barra" role="progressbar" aria-label="Avance de la rutina" aria-valuemin="0" aria-valuemax="100" data-mov-barra-aria><i data-mov-barra></i></div>
    <div class="mov-guia-cuerpo">
      <div class="mov-escena" data-mov-escena><p class="mov-cambio" data-mov-cambio role="status" hidden>↔ Cambia de lado</p></div>
      <div class="mov-guia-fila">
        <div class="mov-guia-txt">
          <p class="mov-parte" data-mov-parte hidden></p>
          <h2 class="mov-ej" data-mov-ej aria-live="polite"></h2>
          <p class="mov-instr" data-mov-instr></p>
        </div>
        <div class="mov-reloj">
          <svg viewBox="0 0 120 120" aria-hidden="true">
            <circle class="mov-reloj-fondo" cx="60" cy="60" r="52"/>
            <circle class="mov-reloj-arco" data-mov-arco cx="60" cy="60" r="52" pathLength="100" stroke-dasharray="100" stroke-dashoffset="0" transform="rotate(-90 60 60)"/>
          </svg>
          <span class="mov-reloj-num" data-mov-num role="timer"></span>
          <span class="mov-reloj-sub" data-mov-sub></span>
        </div>
      </div>
      <p class="mov-nota" data-mov-nota hidden></p>
      <div class="mov-sig-caja"><img class="mov-sig-foto" data-mov-sig-foto alt="" width="720" height="450" decoding="async" hidden><p class="mov-sig" data-mov-sig></p></div>
    </div>
    <div class="mov-guia-botones">
      <button type="button" class="lib-btn-sec" data-mov="saltar">Saltar</button>
      <button type="button" class="lib-btn" data-mov="pausa">Pausar</button>
    </div>
    <div class="mov-fin" data-mov-fin hidden></div>`;
  iconos(capa);
  // Dentro del toque en "Empezar": así el iPhone deja andar los videos solos.
  escena = escena || V.reproductor();
  capa.querySelector("[data-mov-escena]").prepend(escena.el);
  escena.habilitar();
  capa.hidden = false;
  capa.scrollTop = 0;
  capa.focus({ preventScroll: true });
  document.body.classList.add("mov-en-guia");
  pantalla(true);
  tic();
  guia.reloj = setInterval(tic, 100);
}

function tic() {
  if (!guia || guia.terminada) return;
  const i = M.info(guia.st, guia.ps, Date.now());
  const cambios = M.cambios(guia.ultima, i);
  if (cambios.includes("paso")) vibrar(150);
  if (cambios.includes("lado")) vibrar(100);
  guia.ultima = i;
  if (i.terminado) { terminar(); return; }
  pintar(i);
}

function pintar(i) {
  const g = guia;
  const $ = sel => capa.querySelector(sel);
  const txt = (sel, t) => { const el = $(sel); if (el.textContent !== t) el.textContent = t; };
  const enPausa = g.st.estado === "pausado";
  txt("[data-mov-paso]", `Ejercicio ${i.indice + 1} de ${g.ps.length}`);
  $("[data-mov-barra]").style.width = `${(i.pct * 100).toFixed(1)}%`;
  $("[data-mov-barra-aria]").setAttribute("aria-valuenow", String(Math.round(i.pct * 100)));
  if (i.cuenta) {
    txt("[data-mov-ej]", "Prepárate");
    txt("[data-mov-instr]", `Empieza con: ${g.ps[0].nombre}`);
    txt("[data-mov-num]", String(i.cuenta));
    txt("[data-mov-sub]", "");
    $("[data-mov-arco]").style.strokeDashoffset = "0";
    txt("[data-mov-sig]", "");
  } else {
    txt("[data-mov-ej]", i.paso.nombre);
    txt("[data-mov-instr]", i.paso.instruccion);
    txt("[data-mov-num]", String(i.restante));
    txt("[data-mov-sub]", enPausa ? "En pausa" : i.lado ? `Lado ${i.lado}` : "segundos");
    $("[data-mov-arco]").style.strokeDashoffset = (i.pctPaso * 100).toFixed(2);
    txt("[data-mov-sig]", i.siguiente ? `Siguiente: ${i.siguiente.nombre} · ${i.siguiente.segundos} s` : "Último ejercicio");
  }
  // El video: el del primero durante la cuenta, y en espejo en el lado 2.
  const mov = i.cuenta ? g.ps[0] : i.paso;
  capa.classList.toggle("con-video", V.tiene(mov.video));
  escena.poner(mov.video);
  escena.espejo(!i.cuenta && i.lado === 2);
  if (enPausa) escena.pausar(); else escena.seguir();
  // La foto del que sigue, para irte acomodando.
  const sig = !i.cuenta && i.siguiente && V.tiene(i.siguiente.video) ? V.rutas(i.siguiente.video).foto : "";
  const sigFoto = $("[data-mov-sig-foto]");
  if (sig && sigFoto.getAttribute("src") !== sig) sigFoto.src = sig;
  sigFoto.hidden = !sig;
  // "Cambia de lado" durante los primeros 3 s de la segunda mitad.
  const enCambio = !i.cuenta && i.lado === 2 && i.transcurrido - i.paso.desde - i.paso.segundos / 2 < 3;
  $("[data-mov-cambio]").hidden = !enCambio;
  const parte = !i.cuenta && i.paso.parte && g.rt.partes.length > 1 ? i.paso.parte : "";
  txt("[data-mov-parte]", parte);
  $("[data-mov-parte]").hidden = !parte;
  const nota = !i.cuenta ? i.paso.nota : "";
  txt("[data-mov-nota]", nota);
  $("[data-mov-nota]").hidden = !nota;
  capa.classList.toggle("is-pausa", enPausa);
  capa.classList.toggle("is-cuenta", !!i.cuenta);
  const pausa = $('[data-mov="pausa"]');
  txt('[data-mov="pausa"]', enPausa ? "Reanudar" : "Pausar");
  pausa.disabled = !!i.cuenta;
  $('[data-mov="saltar"]').disabled = !!i.cuenta;
}

// Al terminar: se guarda en el historial (sin internet también: Firestore
// lo sube al volver la conexión) y se muestra el festejo.
function terminar() {
  const g = guia;
  g.terminada = true;
  clearInterval(g.reloj);
  escena.soltar();
  pantalla(false);
  vibrar([150, 80, 150]);
  const hoy = hoyLocal();
  const doc = M.sesion(g.rt, g.st, hoy, Date.now());
  coleccion().add(doc).catch(err => alert(`No se pudo guardar la sesión: ${err && err.message ? err.message : err}`));
  const r = M.racha(sesiones.concat([doc]), hoy);
  capa.classList.remove("is-pausa", "is-cuenta");
  capa.classList.add("is-fin");
  const fin = capa.querySelector("[data-mov-fin]");
  fin.innerHTML = `
    <p class="lib-festejo-emoji" aria-hidden="true">🎉</p>
    <h2>Rutina completada</h2>
    <p class="mov-fin-nombre">${esc(g.rt.nombre)} · ${durTxt(g.rt)}</p>
    <p class="lib-nota">${r.dias > 1 ? `🔥 ${r.dias} días seguidos` : "Primer día de tu racha"}${doc.saltados ? ` · saltaste ${doc.saltados === 1 ? "1 ejercicio" : `${doc.saltados} ejercicios`}` : ""}</p>
    <button type="button" class="lib-btn lib-btn-ancho" data-mov="listo">Listo</button>`;
  fin.hidden = false;
  capa.querySelector(".mov-barra i").style.width = "100%";
}

function cerrarGuia() {
  if (!guia) return;
  clearInterval(guia.reloj);
  escena.soltar();
  pantalla(false);
  guia = null;
  capa.hidden = true;
  capa.className = "mov-guia";
  capa.innerHTML = "";
  document.body.classList.remove("mov-en-guia");
  pintarTodo();
  if (abridor && abridor.isConnected) abridor.focus({ preventScroll: true });
}
function salir() {
  if (!guia) return;
  if (!guia.terminada && !confirm("¿Salir de la rutina? No se guarda como completada.")) return;
  cerrarGuia();
}

capa.addEventListener("click", e => {
  const b = e.target.closest("[data-mov]");
  if (!b || !guia) return;
  const ahora = Date.now();
  const accion = b.dataset.mov;
  if (accion === "listo") { cerrarGuia(); return; }
  if (accion === "salir") { salir(); return; }
  if (guia.terminada) return;
  if (accion === "pausa") {
    if (guia.st.estado === "activo") M.pausar(guia.st, ahora); else M.reanudar(guia.st, ahora);
  } else if (accion === "saltar") M.saltar(guia.st, guia.ps, ahora);
  tic();
});

// Si sales de la app a mitad de rutina, queda en pausa; al volver, reanudas.
document.addEventListener("visibilitychange", () => {
  if (!guia || guia.terminada) return;
  if (document.visibilityState === "hidden" && guia.st.estado === "activo") { M.pausar(guia.st, Date.now()); tic(); }
});
// Atrás del navegador (o ir a otra pantalla) cierra la rutina sin guardarla.
window.addEventListener("hashchange", () => {
  if (hoja.abierta()) hoja.cerrar();
  if (guia && location.hash !== guia.desde) cerrarGuia();
});
// En la compu, Escape: sale de la rutina o cierra la vista previa (y no la
// hoja que quedó debajo, por ejemplo el resumen del entreno).
document.addEventListener("keydown", e => {
  if (e.key !== "Escape" || (!guia && !hoja.abierta())) return;
  e.stopImmediatePropagation();
  if (guia) salir(); else hoja.cerrar();
}, true);

// ---------- Acciones ----------
// Desde cualquier pantalla: la vista previa se abre ahí mismo.
document.addEventListener("click", e => {
  const r = e.target.closest("[data-mov-rutina]");
  if (r && rutina(r.dataset.movRutina)) { e.preventDefault(); abridor = r; vistaPrevia(r.dataset.movRutina); return; }
  // "En tu plan": va al plan semanal, más abajo en Entrenamiento.
  if (e.target.closest("[data-mov-plan]")) setTimeout(() => { const p = $("rut-plan"); if (p) p.scrollIntoView({ block: "start" }); }, 80);
});
hoja.el.addEventListener("click", e => {
  const b = e.target.closest("[data-mov-empezar]");
  if (b) { empezar(b.dataset.movEmpezar); return; }
  const li = e.target.closest(".mov-mov.con-video");
  if (li) alternarVideo(li);
});

// ---------- Datos ----------
onAuthReady(() => {
  coleccion().onSnapshot(snap => {
    sesiones = snap.docs.map(d => M.normalizarSesion(d.id, d.data()));
    cargado = true;
    // Hábitos: "se marca solo" al completar una rutina (js/habitos-auto.js).
    // También lo escuchan "¿Qué entreno hoy?", el mapa de la semana, tu
    // perfil, Running y Mi día.
    window.dispatchEvent(new CustomEvent("manolo:fuente", { detail: { fuente: "movilidad", datos: sesiones, servidor: !(snap.metadata && snap.metadata.fromCache) } }));
    if (!guia) pintarTodo();
  }, err => console.warn("Movilidad:", err));
});
// Un entreno o una carrera nueva cambian cuál conviene; el plan, los días.
if (window.EjercicioDatos) EjercicioDatos.onCambio(() => { if (!guia) { pintarGymLuego(); renderLuego(); } });
document.addEventListener("rutinas:cambio", () => { if (!guia) renderLuego(); });
document.addEventListener("visibilitychange", () => { if (!document.hidden && !guia) pintarTodo(); });
pintarGymLuego();
render();

// Para las demás pantallas de Entrenamiento (D-192).
window.Movilidad = {
  sesiones: () => sesiones,
  estadoHoy, sugerida, filaAntes, filaDespues,
  duracion: durTxt,
  semana: hoy => M.semana(sesiones, hoy || hoyLocal()),
  // ¿Hiciste una después de ese momento (ms)?
  despuesDe: ms => sesiones.some(s => s.completada >= ms)
};
})();
