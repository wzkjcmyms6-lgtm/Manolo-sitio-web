// ---------- Fotos de progreso: tus datos (D-190) ----------
// En la nube, dos colecciones tuyas (nadie más las puede leer):
//   users/{uid}/ej_fotos/{AAAA-MM-DD}   → el día: nota y, por foto, su pose, una
//       miniatura, su tamaño y su encuadre. Es liviano y se escucha.
//   users/{uid}/ej_fotos_grandes/{id}   → la foto completa (≤ 1440 px), una por
//       documento: se baja solo la que abres.
// En el teléfono (IndexedDB "manolo-progreso-{uid}", FotosLocales) queda cada
// foto que sacaste o abriste: se ven al instante y sin internet. Así no se
// pierden si cambias de teléfono y también se ven en la computadora. Cada cuenta
// tiene lo suyo: si en el mismo teléfono entra otra, no ve nada de esto (al
// cerrar la sesión, js/auth.js recarga la página).
// Escucha recién al abrir Fotos (Mi día usa meta/ajustes_ejercicio.fotos.ultima).
//
// window.EjFotosDatos: empezar, dias, cargado, error, faltaInternet, subiendo, al, Fotos, url,
// preparar, borrador, anotarBorrador, tirarBorrador, guardar, anotar, cambiar,
// borrar, ajustes, guardarAjustes, pesajes, paraMiDia, hoy.
(function () {
"use strict";
const F = window.EjFotosMotor;
if (!F || !window.FotosLocales || !window.EjercicioDatos) return;
const quien = () => (typeof currentUser !== "undefined" && currentUser ? currentUser.uid : null);
const bases = {};
const Fotos = () => { const u = quien() || "nadie"; return bases[u] || (bases[u] = FotosLocales.crear({ base: `manolo-progreso-${u}`, campo: "sesion", media: 480, max: F.LADO, calidad: 0.85, mini: 340 })); };
const col = n => db.collection("users").doc(currentUser.uid).collection(n);
const DIAS = "ej_fotos", GRANDES = "ej_fotos_grandes";
const FV = () => firebase.firestore.FieldValue;
const SIN_GUARDAR = "borrador";                // el grupo de las elegidas que todavía no guardaste
// En localStorage, por cuenta:
const BORRADOR = "manolo.fotos.borrador";      // su pose, fecha y encuadre
const POR_BORRAR = "manolo.fotos.borrar";      // borradas con "Deshacer" a la vista
const POR_SUBIR = "manolo.fotos.subir";        // guardadas que tu cuenta todavía no confirmó

let docs = {}, lista = [], cargada = false, falla = null, escuchando = false, pendientes = false, ordenada = false, sinRed = false;
let guardando = 0;                 // hay un Guardar en marcha
const borrando = new Set();        // borradas recién, con "Deshacer" a la vista
const oyentes = [];
function avisar() { oyentes.forEach(f => { try { f(); } catch (e) { console.error("Fotos:", e); } }); }
const nota = e => console.warn("Fotos de progreso:", e);
const dos = n => String(n).padStart(2, "0");
const diaDe = ms => { const d = new Date(ms); return Number.isFinite(d.getTime()) ? `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}` : null; };
const hoy = () => diaDe(Date.now());
const mia = k => `${k}.${quien()}`;
const leerLS = (k, otro) => { try { return JSON.parse(localStorage.getItem(mia(k))) || otro; } catch (e) { return otro; } };
const escribirLS = (k, v) => { try { localStorage.setItem(mia(k), JSON.stringify(v)); } catch (e) { /* sin almacenamiento */ } };
const cola = {
  leer: k => leerLS(k, []),
  sumar: (k, ids) => escribirLS(k, [...new Set(cola.leer(k).concat(ids))]),
  quitar: (k, ids) => escribirLS(k, cola.leer(k).filter(x => !ids.includes(x)))
};

function empezar() {
  if (escuchando || !quien()) return;
  escuchando = true;
  col(DIAS).onSnapshot({ includeMetadataChanges: true }, snap => {
    const m = snap.metadata || {}, era = `${pendientes} ${sinRed}`;
    pendientes = !!m.hasPendingWrites;
    sinRed = !!m.fromCache;
    const cambio = !cargada || falla || snap.docChanges().length > 0;
    if (cambio) {
      docs = {};
      snap.docs.forEach(d => { docs[d.id] = d.data(); });
      lista = F.leer(docs);
      cargada = true;
      falla = null;
    }
    // Lo de la cuenta, completo: recién ahí se sabe qué falta y qué sobra.
    if (!m.fromCache) {
      alinearUltima();
      if (!pendientes && !ordenada && !guardando) { ordenada = true; ordenar().catch(nota); }
    }
    if (cambio || era !== `${pendientes} ${sinRed}`) avisar();
  }, err => { nota(err); falla = err; cargada = true; escuchando = false; avisar(); });
}

// Una vez por vez que abres la app, con tu cuenta al día: termina lo que quedó a
// medias. Una foto que guardaste y no llegó a subir vuelve a "sin guardar" (no
// se pierde); la copia de una que borraste en otro aparato se borra también acá.
async function ordenar() {
  const hay = new Set([].concat(...lista.map(d => d.fotos.map(f => f.id))));
  const aBorrar = cola.leer(POR_BORRAR).filter(id => !hay.has(id) && !borrando.has(id)), sinSubir = cola.leer(POR_SUBIR);
  escribirLS(POR_BORRAR, [...borrando]);
  borrarGrandes(aBorrar);
  escribirLS(POR_SUBIR, []);
  let vuelven = 0;
  for (const id of await Fotos().ids()) {
    if (hay.has(id) || aBorrar.includes(id) || borrando.has(id)) continue;
    const r = await Fotos().leer(id);
    if (!r || r.sesion === SIN_GUARDAR) continue;
    if (sinSubir.includes(id)) { await aBorrador(r); vuelven++; }
    else if (r.creado < Date.now() - 7 * 86400000) await Fotos().borrar(id);
  }
  if (vuelven) avisar();
}

// ---------- Ajustes (meta/ajustes_ejercicio.fotos: { cada, ultima }) ----------
const ajustes = () => (EjercicioDatos.estado.ajustes || {}).fotos || {};
function guardarAjustes(cambios) {
  // Al instante en este teléfono; Firestore avisa después.
  const a = EjercicioDatos.estado.ajustes = Object.assign({}, EjercicioDatos.estado.ajustes);
  a.fotos = Object.assign({}, a.fotos);
  const nube = {};
  Object.keys(cambios).forEach(k => {
    if (cambios[k] == null) { delete a.fotos[k]; nube[k] = FV().delete(); } else a.fotos[k] = nube[k] = cambios[k];
  });
  return EjercicioDatos.meta("ajustes_ejercicio").set({ fotos: nube }, { merge: true });
}
// La fecha de la última, por si se borró o se cambió desde otro lado.
function alinearUltima() {
  if (!EjercicioDatos.estado.cargado.ajustes) return;
  const real = lista.length ? lista[0].fecha : null;
  if ((ajustes().ultima || null) !== real) guardarAjustes({ ultima: real }).catch(nota);
}
// Para "Mi día": cuándo fueron las últimas, solo si ya tocan otras.
function paraMiDia() {
  const p = F.proxima(ajustes(), hoy());
  return p.toca ? { hace: F.haceCuanto(ajustes().ultima, hoy()) } : null;
}
// Un teléfono nuevo sin internet: hay fotos en tu cuenta, pero acá todavía no.
const faltaInternet = () => !lista.length && sinRed && !!ajustes().ultima;
const pesajes = () => (EjercicioDatos.estado.perfil || {}).pesajes || {};

// ---------- Ver una foto ----------
// La de este teléfono; si no está, se baja de tu cuenta y queda guardada acá.
const trayendo = new Map(), sueltas = new Map();
function bajar(id) {
  if (!trayendo.has(id)) {
    trayendo.set(id, col(GRANDES).doc(id).get().then(async d => {
      const x = d.exists ? d.data() : null;
      if (!x || typeof x.datos !== "string" || !x.datos.startsWith("data:image/")) return false;
      const blob = await Fotos().deDataUrl(x.datos), f = F.una(lista, id);
      await Fotos().guardar({ id, sesion: (f && f.fecha) || "nube", blob, mini: (f && f.mini) || "", ancho: x.ancho, alto: x.alto, creado: x.creado || Date.now() })
        .catch(() => { sueltas.set(id, URL.createObjectURL(blob)); });   // sin espacio: al menos se ve ahora
      return true;
    }).catch(() => false).finally(() => trayendo.delete(id)));
  }
  return trayendo.get(id);
}
// → una dirección para <img>, o null si no se pudo (queda la miniatura).
// cual "media": la de 480 px para las grillas. soloAqui: sin bajar nada.
async function url(id, cual, soloAqui) {
  const aqui = await Fotos().url(id, cual);
  if (aqui || soloAqui) return aqui;
  if (!(await bajar(id))) return null;
  return (await Fotos().url(id, cual)) || sueltas.get(id) || null;
}

// ---------- Las elegidas, antes de guardar ----------
// Un archivo de la galería (o una foto de la cámara, con su fecha) → guardada en
// el teléfono: { id, mini, ancho, alto, creado, fecha, de (de dónde salió la fecha) }.
async function preparar(archivo, fecha) {
  let exif = null;
  if (!fecha && archivo && archivo.arrayBuffer) exif = await archivo.arrayBuffer().then(F.fechaDeFoto).catch(() => null);
  const r = await Fotos().agregar(archivo, SIN_GUARDAR);
  const c = fecha ? { fecha, de: "mano" } : F.fechaPara(exif, archivo && archivo.lastModified ? diaDe(archivo.lastModified) : null, hoy());
  return { id: r.id, mini: r.mini, ancho: r.ancho, alto: r.alto, creado: r.creado, fecha: c.fecha, de: c.de };
}
// El iPhone puede cerrar la app mientras eliges: así no se pierde nada.
// → { fotos, extras: { fecha: { nota, kg (el texto) } } }
async function borrador() {
  const g = leerLS(BORRADOR, {}), datos = g.fotos || {};
  const regs = await Fotos().deGrupo(SIN_GUARDAR).catch(() => []);
  return {
    fotos: regs.sort((a, b) => a.creado - b.creado || (a.id < b.id ? -1 : 1)).map(r => {
      const x = Object.assign({}, r.suelta, datos[r.id]);
      return { id: r.id, mini: r.mini, ancho: r.ancho, alto: r.alto, creado: r.creado, fecha: F.fechaOk(x.fecha) ? x.fecha : diaDe(r.creado), de: x.de || "hoy", pose: x.pose, ajuste: x.ajuste };
    }), extras: g.extras || {}
  };
}
function anotarBorrador(fotos, extras) {
  escribirLS(BORRADOR, { fotos: Object.fromEntries(fotos.map(f => [f.id, { fecha: f.fecha, de: f.de, pose: f.pose, ajuste: f.ajuste }])), extras: extras || {} });
}
function olvidarBorrador() { try { localStorage.removeItem(mia(BORRADOR)); } catch (e) { /* sin almacenamiento */ } }
async function tirarBorrador(ids) {
  const quedan = ids || (await Fotos().deGrupo(SIN_GUARDAR).catch(() => [])).map(r => r.id);
  await Promise.all(quedan.map(id => Fotos().borrar(id).catch(() => {})));
  if (!ids) olvidarBorrador();
}
// Una que no llegó a tu cuenta: vuelve a "sin guardar", con sus datos.
const aBorrador = r => Fotos().guardar(Object.assign({}, r, { sesion: SIN_GUARDAR, suelta: { fecha: r.sesion, pose: r.pose, ajuste: r.ajuste, de: "foto" } }));

// ---------- Guardar ----------
// La foto como texto, para la nube: la mejor calidad que entre en un documento.
async function paraNube(blob) {
  let datos = await Fotos().aDataUrl(blob);
  for (let lado = F.LADO; datos.length > F.LIMITE && lado > 400; lado = Math.round(lado * 0.8)) {
    for (const q of F.CALIDADES) {
      datos = await Fotos().aDataUrl(await FotosLocales.recomprimir(blob, lado, q));
      if (datos.length <= F.LIMITE) break;
    }
  }
  return datos;
}
const enNube = f => {
  const o = { pose: f.pose, mini: f.mini, ancho: f.ancho, alto: f.alto, creado: f.creado || Date.now() };
  if (!F.esNormal(f.ajuste)) o.ajuste = F.ajusteOk(f.ajuste, f.ancho, f.alto);
  return o;
};
// fotos: las de borrador() con su pose y su fecha; extras: { fecha: { nota, kg (número o null) } }.
// Cada una va en un lote con su día: se guardan las dos cosas o ninguna. Sin
// internet quedan en el teléfono y suben solas. → { nube: promesa }: se cumple
// cuando tu cuenta las tiene; si falla, las que faltaron vuelven a "sin guardar".
function guardar(fotos, extras) {
  guardando++;
  return guardarTodas(fotos, extras).finally(() => { guardando--; });
}
async function guardarTodas(fotos, extras) {
  const hay = new Set(await Fotos().ids());
  if (fotos.some(f => !hay.has(f.id))) throw new Error("Una de las fotos ya no está en el teléfono: quítala y vuelve a elegirla.");
  const promesas = [], ahora = Date.now();
  for (const f of fotos) {
    const reg = await Fotos().leer(f.id), datos = await paraNube(reg.blob);
    const guardada = Object.assign({}, reg, { sesion: f.fecha, pose: f.pose, ajuste: f.ajuste || null });
    delete guardada.suelta;
    await Fotos().guardar(guardada);
    cola.sumar(POR_SUBIR, [f.id]);
    const lote = db.batch();
    lote.set(col(GRANDES).doc(f.id), { v: 1, datos, ancho: f.ancho, alto: f.alto, creado: f.creado || ahora });
    lote.set(col(DIAS).doc(f.fecha), Object.assign({ v: 1, actualizado: ahora, fotos: { [f.id]: enNube(f) } }, docs[f.fecha] ? {} : { creado: ahora }), { merge: true });
    promesas.push(lote.commit().then(() => cola.quitar(POR_SUBIR, [f.id]), async err => {
      cola.quitar(POR_SUBIR, [f.id]);
      await aBorrador(guardada).catch(nota);
      throw err;
    }));
  }
  olvidarBorrador();
  Object.keys(extras || {}).forEach(fecha => promesas.push(...escribirDia(fecha, extras[fecha])));
  const ultima = fotos.reduce((m, f) => (f.fecha > m ? f.fecha : m), ajustes().ultima || "");
  if (ultima && ultima !== ajustes().ultima) promesas.push(guardarAjustes({ ultima }));
  return { nube: Promise.all(promesas) };
}
// La nota de un día y tu peso (el mismo de Perfil › Pesajes, que usan los
// Rangos). Vacío o null: se borra. → promesas
function escribirDia(fecha, x) {
  const out = [];
  if (x.nota !== undefined) {
    const texto = String(x.nota || "").trim().slice(0, 300), antes = (docs[fecha] && docs[fecha].nota) || "";
    if (texto !== antes) out.push(col(DIAS).doc(fecha).set({ nota: texto || FV().delete(), actualizado: Date.now() }, { merge: true }));
  }
  if (x.kg !== undefined && (x.kg || null) !== (pesajes()[fecha] || null)) {
    out.push(EjercicioDatos.meta("perfil_ejercicio").set({ sexo: "hombre", pesajes: { [fecha]: x.kg == null ? FV().delete() : x.kg } }, { merge: true }));
  }
  return out;
}

// ---------- Cambiar la fecha, la pose o el encuadre ----------
function cambiar(id, cambios) {
  const f = F.una(lista, id);
  if (!f) return Promise.reject(new Error("Esa foto ya no está."));
  const nueva = Object.assign({}, f, cambios), lote = db.batch(), ahora = Date.now();
  const destino = col(DIAS).doc(nueva.fecha), queda = enNube(nueva);
  if (!queda.ajuste) queda.ajuste = FV().delete();
  const lleva = { v: 1, actualizado: ahora, fotos: { [id]: queda } };
  if (nueva.fecha === f.fecha) lote.set(destino, lleva, { merge: true });
  else {
    const viejo = docs[f.fecha], sola = Object.keys(viejo.fotos).length === 1;
    if (!docs[nueva.fecha]) lleva.creado = ahora;
    // Si era la única de ese día, su nota va con ella.
    if (sola && viejo.nota && !(docs[nueva.fecha] && docs[nueva.fecha].nota)) lleva.nota = viejo.nota;
    lote.set(destino, lleva, { merge: true });
    if (sola) lote.delete(col(DIAS).doc(f.fecha));
    else lote.set(col(DIAS).doc(f.fecha), { actualizado: ahora, fotos: { [id]: FV().delete() } }, { merge: true });
  }
  return lote.commit();
}

// ---------- Borrar (con "Deshacer") ----------
function borrarGrandes(ids) {
  cola.quitar(POR_BORRAR, ids);
  ids.forEach(id => {
    borrando.delete(id);
    col(GRANDES).doc(id).delete().catch(nota);
    Fotos().borrar(id).catch(nota);
  });
}
// Salen al instante; las fotos completas se borran recién cuando vence el
// "Deshacer" (si se cierra la app antes, la próxima vez que abras Fotos).
// → { listo (promesa), deshacer(), vencer() }
function borrar(ids) {
  const antes = {}, lote = db.batch();
  ids.map(id => F.una(lista, id)).filter(Boolean).forEach(f => { (antes[f.fecha] = antes[f.fecha] || { doc: docs[f.fecha], ids: [] }).ids.push(f.id); });
  Object.keys(antes).forEach(fecha => {
    const x = antes[fecha], ref = col(DIAS).doc(fecha);
    x.entero = Object.keys(x.doc.fotos).length === x.ids.length;
    if (x.entero) lote.delete(ref);
    else lote.set(ref, { actualizado: Date.now(), fotos: Object.fromEntries(x.ids.map(id => [id, FV().delete()])) }, { merge: true });
  });
  cola.sumar(POR_BORRAR, ids);
  ids.forEach(id => borrando.add(id));
  let cerrado = false;
  return {
    listo: lote.commit(),
    deshacer() {
      if (cerrado) return Promise.resolve();
      cerrado = true;
      cola.quitar(POR_BORRAR, ids);
      ids.forEach(id => borrando.delete(id));
      const vuelve = db.batch();
      Object.keys(antes).forEach(fecha => {
        const x = antes[fecha];
        vuelve.set(col(DIAS).doc(fecha), x.entero ? x.doc : { fotos: Object.fromEntries(x.ids.map(id => [id, x.doc.fotos[id]])) }, { merge: true });
      });
      return vuelve.commit();
    },
    vencer() { if (!cerrado) { cerrado = true; borrarGrandes(ids); } }
  };
}

window.EjFotosDatos = {
  empezar, dias: () => lista, cargado: () => cargada, error: () => falla, faltaInternet, subiendo: () => pendientes, al: fn => { oyentes.push(fn); }, get Fotos() { return Fotos(); },
  url, preparar, borrador, anotarBorrador, tirarBorrador, guardar, anotar: (fecha, x) => Promise.all(escribirDia(fecha, x)),
  cambiar, borrar, ajustes, guardarAjustes, pesajes, paraMiDia, hoy
};
})();
