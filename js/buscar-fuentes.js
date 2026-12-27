// ---------- El buscador de Manolo: qué se puede encontrar (D-176) ----------
// Junta lo que cada sección ya tiene en memoria (como js/resumen-fuentes.js:
// no lee nada nuevo de Firestore, anda sin internet) y lo deja como "cosas"
// para js/buscar-motor.js: { grupo, titulo, sub, extra: [texto], fecha?,
// icono (de js/icons.js) o emoji, foto? (la miniatura), ir: { hash, abrir? } }.
// Al elegir una: se va a `hash` y, si hay, `abrir()` abre su ficha u hoja.
// Las pantallas de Manolo (Presupuesto, Tu año…) van en "Ir a".
// Si una sección falla, las demás siguen (probar).
(function () {
"use strict";

// El orden de los grupos cuando empatan (js/buscar-motor.js › agrupar).
const ORDEN = ["Ir a", "Perfumes", "Ropa", "Lugares", "Libros", "Frases", "Biblia", "Hábitos", "Ejercicios", "Rutinas", "Actividades", "Finanzas", "Tarjetas", "Inversiones"];
const probar = (fn, nombre) => { try { return fn() || []; } catch (e) { console.warn(`Buscar (${nombre}):`, e); return []; } };
const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
const fechaCorta = f => (/^\d{4}-\d{2}-\d{2}$/.test(f || "") ? `${Number(f.slice(8, 10))} ${MESES[Number(f.slice(5, 7)) - 1]} ${f.slice(0, 4)}` : "");
const miles = n => String(Math.round(Math.abs(n))).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
const bs = cent => `Bs ${miles(cent / 100)}${cent % 100 ? `,${String(Math.abs(cent) % 100).padStart(2, "0")}` : ""}`;
// Ir a una pantalla y, cuando ya se ve, abrir algo en ella.
const irY = (hash, abrir) => ({ hash, abrir });

// ---- Las pantallas de Manolo ----
// [título, hash o acción, ícono, otras palabras]
const PANTALLAS = [
  ["Inicio", "#inicio", "home"], ["Hábitos", "#habitos", "habits"], ["Estadísticas de hábitos", "#hab-stats", "chart"], ["Logros de hábitos", "#hab-logros", "trophy"],
  ["Ejercicio", "#ejercicio", "exercise", ["entrenar"]], ["Gimnasio", "#gimnasio", "exercise", ["entreno", "rutinas", "pesas"]], ["Rangos", "#ej-rangos", "trophy"], ["Tu perfil de ejercicio", "#ej-perfil", "user", ["peso", "altura"]], ["Fotos de progreso", "#ej-fotos", "camera", ["antes y despues", "cuerpo", "cambio"]],
  ["Running", "#running", "running", ["correr", "carreras"]], ["Progreso de running", "#run-progreso", "chart"], ["Segmentos", "#run-segmentos", "segmento"], ["Rutinas de running", "#run-rutinas", "timer", ["intervalos"]],
  ["Bici", "#bicicleta", "cycling", ["bicicleta", "rodadas"]], ["Libros", "#libros", "education", ["leer", "lectura"]], ["Biblia", "#biblia", "education", ["leer", "versiculos"]],
  ["Planes de lectura de la Biblia", "#biblia-planes", "calendar"], ["Progreso en la Biblia", "#biblia-progreso", "chart"], ["Memorizar versículos", "#biblia-memorizar", "star"],
  ["Movilidad", "#movilidad", "movilidad", ["estirar", "estiramientos", "calentar", "calentamiento", "flexibilidad"]], ["Medir tiempos (Mi mañana)", "#tiempos", "timer", ["cronometro", "manana"]],
  ["Lugares", "#lugares", "food", ["restaurantes", "cafes", "comer"]], ["Ropa", "#ropa", "shopping", ["ropero", "prendas"]], ["Outfits", "#ropa-outfits", "shopping", ["que me pongo"]],
  ["Inspiración (Pinterest)", "#ropa-inspiracion", "camera", ["pines"]], ["Compras de ropa", "#ropa-compras", "shopping"], ["Tus números de ropa", "#ropa-numeros", "chart"], ["Tu estilista", "#ropa-estilista", "comment", ["ia"]],
  ["Perfumes", "#perfumes", "sparkle", ["colonias", "fragancias"]], ["¿Qué perfume me pongo hoy?", "#perf-hoy", "sparkle"], ["Perfumes que quiero", "#perf-quiero", "heart"], ["Números de perfumes", "#perf-numeros", "chart"],
  ["Tu semana", "#semana", "calendar", ["resumen"]], ["Tu año (Wrapped)", () => window.ResumenAnioUI && ResumenAnioUI.abrir(), "sparkle", ["resumen", "wrapped", "anio"]],
  ["Finanzas", "#finanzas", "finance", ["plata", "dinero"]], ["Presupuesto", "#fin-presupuesto", "finBudget", ["gastos"]], ["Movimientos", "#fin-movimientos", "finList", ["gastos", "ingresos"]],
  ["Análisis de gastos", "#fin-analisis", "chart"], ["Tarjetas de crédito", "#fin-tarjetas", "finance", ["credito", "pagar"]], ["Ajustes de Finanzas", "#fin-ajustes", "gear"], ["Gastos recurrentes", "#fin-recurrentes", "calendar", ["suscripciones"]],
  ["Inversiones", "#inversiones", "investing", ["acciones", "etf"]], ["Posiciones", "#inv-posiciones", "wallet"], ["Movimientos de inversiones", "#inv-movimientos", "finList"], ["Gráficos de inversiones", "#inv-graficos", "chart"],
  ["Copia de seguridad", () => window.RespaldoApp && RespaldoApp.abrir(), "download", ["respaldo", "exportar"]],
  ["Apariencia (claro u oscuro)", () => { const b = document.querySelector("[data-tema-abrir]"); if (b) b.click(); }, "eye", ["modo", "tema", "oscuro", "claro"]]
];
function pantallas() {
  return PANTALLAS.map(([titulo, a, icono, extra]) => ({ grupo: "Ir a", titulo, sub: "Pantalla de Manolo", extra: extra || [], icono,
    ir: typeof a === "function" ? { abrir: a } : { hash: a } }));
}

// ---- Perfumes (D-169) ----
const ESTADO_PERFUME = { tengo: "Lo tienes", quiero: "Lo quieres", probado: "Lo probaste", fuera: "Ya no lo tienes" };
function perfumes() {
  const D = window.PerfumesDatos, M = window.PerfumesMotor;
  if (!D || !D.cargada || !D.cargada()) return [];
  return D.lista().map(p => {
    const f = (p.fotos || [])[0];
    const familias = (p.familias || []).map(id => (M && M.FAMILIA && M.FAMILIA[id] ? M.FAMILIA[id].nombre : "")).filter(Boolean);
    return { grupo: "Perfumes", titulo: p.nombre, sub: [p.marca, ESTADO_PERFUME[p.estado]].filter(Boolean).join(" · "),
      extra: (M && M.todasLasNotas ? M.todasLasNotas(p) : []).concat(familias), icono: "sparkle", foto: f && f.mini ? f.mini : "", ir: { hash: `#perf-ficha/${p.id}` } };
  });
}

// ---- Ropa (D-146) ----
function ropa() {
  const D = window.RopaDatos, M = window.RopaMotor;
  if (!D || !M || !D.cargada || !D.cargada()) return [];
  return D.lista().map(p => {
    const f = (p.fotos || [])[0];
    const colores = (p.colores || []).map(c => c.nombre).filter(Boolean);
    return { grupo: "Ropa", titulo: M.titulo(p), sub: [M.GRUPO && M.GRUPO[p.grupo] ? M.GRUPO[p.grupo].nombre : "", p.estado === "fuera" ? "Ya no la tienes" : ""].filter(Boolean).join(" · "),
      extra: [p.tipo, p.marca, p.notas].concat(colores).filter(Boolean), icono: "shopping", foto: f && f.mini ? f.mini : "", ir: { hash: `#ropa-prenda/${p.id}` } };
  });
}

// ---- Lugares (D-110) ----
function lugares() {
  const A = window.LugaresApp, M = window.LugaresMotor;
  if (!A || !A.listo || !A.listo()) return [];
  return A.lista().map(l => {
    const tipo = M && M.TIPO && M.TIPO[l.tipo] ? M.TIPO[l.tipo].nombre : "";
    return { grupo: "Lugares", titulo: l.nombre, sub: [tipo, l.zona, l.estado === "quiero" ? "Quieres ir" : ""].filter(Boolean).join(" · "),
      extra: [l.zona, tipo].concat((l.platos || []).map(x => x.nombre)).filter(Boolean), icono: "food",
      ir: irY("#lugares", () => window.LugaresHojas && LugaresHojas.detalle(l.id)) };
  });
}

// ---- Libros y sus frases (D-131) ----
function libros() {
  const D = window.LibrosDatos, M = window.LibrosMotor;
  if (!D || !D.listo || !D.listo()) return [];
  const lista = D.lista();
  const out = lista.map(l => ({ grupo: "Libros", titulo: l.titulo, sub: [l.autor, M && M.ESTADO && M.ESTADO[l.estado] ? M.ESTADO[l.estado].nombre : ""].filter(Boolean).join(" · "),
    extra: [l.autor, l.genero].filter(Boolean), icono: "education", ir: irY("#libros", () => D.ver(l.id)) }));
  const titulo = id => { const l = lista.find(x => x.id === id); return l ? l.titulo : ""; };
  (D.frases() || []).forEach(f => {
    if (!f || !f.texto) return;
    const t = String(f.texto);
    out.push({ grupo: "Frases", titulo: `«${t.length > 90 ? `${t.slice(0, 88).trim()}…` : t}»`, sub: titulo(f.libroId) || "Una frase", extra: [t], icono: "comment",
      ir: irY("#libros", () => (f.libroId ? D.ver(f.libroId) : null)) });
  });
  return out;
}

// ---- La Biblia: sus libros (el texto se busca en su propio buscador) ----
function biblia() {
  const B = window.BibliaMotor, L = window.BibliaLector;
  if (!B || !B.LIBROS || !L) return [];
  return B.LIBROS.map(l => ({ grupo: "Biblia", titulo: l.nombre, sub: `Biblia · ${l.testamento === "AT" ? "Antiguo" : "Nuevo"} Testamento · ${l.capitulos} capítulos`,
    extra: [], icono: "education", ir: irY("#biblia", () => L.abrir(l.id)) }));
}

// ---- Hábitos ----
function habitos() {
  const A = window.HabitosApp;
  const st = A && A.estado ? A.estado() : null;
  if (!st || !st.normal) return [];
  return Object.keys(st.normal).filter(id => st.normal[id] && st.normal[id].name).map(id => {
    const h = st.normal[id];
    return { grupo: "Hábitos", titulo: `${h.emoji ? `${h.emoji} ` : ""}${h.name}`, sub: h.archivado ? "Hábito archivado" : "Hábito", extra: [h.name], icono: "habits",
      ir: irY("#habitos", () => A.abrirDetalle && A.abrirDetalle(id)) };
  });
}

// ---- Rutinas listas de Ejercicio (los ejercicios se buscan aparte: ejercicios(q)) ----
function rutinas() {
  const E = window.EjercicioDatos;
  const lista = E && E.estado && Array.isArray(E.estado.rutinasListas) ? E.estado.rutinasListas : [];
  return lista.filter(r => r && r.id && r.nombre).map(r => ({ grupo: "Rutinas", titulo: r.nombre, sub: "Rutina lista", extra: [r.objetivo, r.nivel].filter(x => typeof x === "string"), icono: "exercise",
    ir: { hash: `#rutina-lista/${r.id}` } }));
}

// ---- Running y Bici: las que tienen nombre o nota ----
function actividades() {
  const D = window.RunDatos;
  if (!D) return [];
  const out = [];
  [["running", "Running", "running"], ["bicicleta", "Bici", "cycling"]].forEach(([col, nombre, icono]) => {
    (D.lista(col) || []).forEach(a => {
      const t = String(a.titulo || a.nombre || a.notes || "").trim();
      if (!a || !a.id || !t) return;
      const km = Number(a.distance) > 0 ? `${String(Math.round(Number(a.distance) * 10) / 10).replace(".", ",")} km` : "";
      out.push({ grupo: "Actividades", titulo: t.length > 70 ? `${t.slice(0, 68).trim()}…` : t, sub: [nombre, km, fechaCorta(a.date)].filter(Boolean).join(" · "),
        extra: [nombre, fechaCorta(a.date)], fecha: a.date || "", icono, ir: { hash: `#run-actividad/${a.id}` } });
    });
  });
  return out;
}

// ---- Finanzas: los movimientos y las tarjetas ----
const TIPO_MOV = { gasto: "Gasto", ingreso: "Ingreso", transferencia: "Transferencia", pago_tarjeta: "Pago de tarjeta", ajuste_tarjeta: "Ajuste de tarjeta" };
function finanzas() {
  const F = window.FinanzasResumen;
  const d = F && F.buscables ? F.buscables() : null;
  if (!d) return [];
  const out = d.movs.map(m => ({
    grupo: "Finanzas", titulo: m.desc || m.cat || TIPO_MOV[m.tipo] || "Movimiento", sub: [TIPO_MOV[m.tipo] || "Movimiento", m.desc && m.cat ? m.cat : "", m.cent ? bs(m.cent) : "", fechaCorta(m.fecha)].filter(Boolean).join(" · "),
    extra: [m.cat, TIPO_MOV[m.tipo]].filter(Boolean), fecha: m.fecha, icono: "finList", ir: irY("#fin-movimientos", () => F.abrirMovimiento(m.id))
  }));
  (d.tarjetas || []).forEach(t => out.push({ grupo: "Tarjetas", titulo: t.nombre, sub: "Tarjeta de crédito", extra: ["tarjeta", "credito"], icono: "finance", ir: { hash: "#fin-tarjetas" } }));
  return out;
}

// ---- Inversiones: tus posiciones ----
function inversiones() {
  const I = window.InversionesResumen;
  const d = I && I.listo && I.listo() ? I.datos() : null;
  if (!d || !d.movs) return [];
  const tickers = Array.from(new Set(d.movs.map(m => m.ticker).filter(Boolean)));
  return tickers.map(t => ({ grupo: "Inversiones", titulo: t, sub: "Tu posición", extra: ["inversion", "accion", "etf"], icono: "investing", ir: { hash: "#inv-posiciones" } }));
}

// Todo junto (lo que no depende de lo que escribiste).
function cosas() {
  return [].concat(probar(pantallas, "pantallas"), probar(perfumes, "perfumes"), probar(ropa, "ropa"), probar(lugares, "lugares"), probar(libros, "libros"),
    probar(biblia, "biblia"), probar(habitos, "hábitos"), probar(rutinas, "rutinas"), probar(actividades, "actividades"), probar(finanzas, "finanzas"), probar(inversiones, "inversiones"));
}

// Lo que depende de lo que escribiste: los ejercicios (su propio buscador,
// con sus nombres y alias) y "Buscar en la Biblia".
function segun(q) {
  const out = [];
  const E = window.EjercicioDatos, Fi = window.EjFicha;
  if (E && E.buscar && Fi) {
    probar(() => E.buscar(q, 6), "ejercicios").forEach(r => {
      const e = r && r.ejercicio;
      if (e && e.id && e.nombre) out.push({ grupo: "Ejercicios", titulo: e.nombre, sub: "Ejercicio", extra: [], icono: "exercise", puntaje: 2 + (r.puntaje || 0), ir: irY("#gimnasio", () => Fi.abrir(e.id, e.nombre)) });
    });
  }
  const BB = window.BibliaBuscar;
  if (BB && String(q || "").trim().length >= 3) {
    out.push({ grupo: "Biblia", titulo: `Buscar «${String(q).trim()}» en la Biblia`, sub: "En todos los versículos", extra: [], icono: "search", puntaje: 0.5, accion: true,
      ir: irY("#biblia", () => { BB.buscar(String(q).trim()); BB.abrir(); }) });
  }
  return out;
}

// Cuando cambian los datos de una sección, el índice se vuelve a armar.
const oyentes = [];
const avisar = () => oyentes.forEach(f => { try { f(); } catch (e) { console.error(e); } });
["manolo:fuente", "manolo:actividades", "libros:datos"].forEach(ev => window.addEventListener(ev, avisar));
if (window.RopaDatos && RopaDatos.al) RopaDatos.al(avisar);
if (window.PerfumesDatos && PerfumesDatos.al) PerfumesDatos.al(avisar);

window.BuscarFuentes = { ORDEN, cosas, segun, alCambiar: fn => { oyentes.push(fn); } };
})();
