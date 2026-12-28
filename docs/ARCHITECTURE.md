# Arquitectura

## Estado actual (auditoría fase 0, 1 oct 2026)

**Tipo de app:** sitio estático + **PWA** (manifest `display: standalone`,
`sw.js` con caché offline). No es app nativa ni híbrida. En iPhone corre
dentro de WebKit (Safari / pantalla de inicio).

| Capa | Implementación |
|---|---|
| Lenguaje | HTML + CSS + JavaScript puro (ES2018+, sin build, sin TypeScript) |
| Página | **Una sola página** `index.html` (~1.200 líneas); `habitos.html`, `ejercicio.html`, `finanzas.html`, `inversiones.html` solo redirigen a `index.html#…` |
| Navegación | `js/modules.js`: lista `MODULES` + `SUB_PANELS`; cambiar de sección = cambiar el `#hash` y mostrar/ocultar `<section id="panel-…">`. Barra inferior con pestañas propias por módulo (Hábitos, Finanzas, Ejercicio, Inversiones) |
| Estilos | `css/style.css` (general + Ejercicio), `css/habitos.css`, `css/finanzas.css`, `css/fuentes.css` (DM Sans, Fraunces locales). Tema oscuro; móvil ≤768 px |
| Backend | **No hay servidor propio.** Firebase compat 10.7.1 **vendorizado** en `vendor/firebase-10.7.1/` (app, auth, firestore). No se usan Functions, Messaging ni Storage |
| Auth | `js/auth.js`: usuario + contraseña → `usuario@manolo-panel.local` → `signInWithEmailAndPassword`. Persistencia LOCAL. Las cuentas se crean en la consola de Firebase (no hay registro en la app) |
| Datos | Firestore con `enablePersistence` (caché offline y cola de escrituras). Datos privados en `users/{uid}/…`; colección compartida `feed` |
| Autorización | **Solo reglas de Firestore**, publicadas a mano en la consola (texto de referencia en `docs/feed-reglas.md`; no hay `firestore.rules` en el repo) |
| Offline | `sw.js` (precaché con `VERSION`/`HUELLA` generadas por `npm run sw`), `js/offline.js` (aviso de versión nueva, "Sin conexión", almacenamiento persistente) |
| Tests | `npm test` = `node --test` (175 pruebas, módulos UMD sin DOM). Sin pruebas E2E en el repo |
| Despliegue | GitHub Pages desde la rama. Workflow `tipo-cambio.yml` (cron) actualiza el tipo de cambio BCB |
| Patrón de módulos | IIFE por pantalla + módulos de lógica pura **UMD** (navegador y Node) probados con `node --test` |

### Módulos

- **Hábitos** — `habitos.js` (pantallas, Firestore) + `habitos-engine.js`
  (rachas, XP, estados) + `habitos-config.js`. Colección
  `users/{uid}/habitos`, `meta/habitos_juego`, `meta/habitos_dias`.
- **Ejercicio** — Feed (`ej-social.js`, `ej-vistas.js`), Entrenamiento
  (`gimnasio.js`, `entreno-series.js`, `rutinas*.js`, `importar-*.js`,
  `progresion.js`; los Kegel sin peso, `ej-sin-peso.js`, D-189), mapa muscular
  (`muscle-engine.js`, `body-*.js`), Rangos
  (`rangos*.js`), Perfil (`perfil-ejercicio.js`, `ej-vistas.js`). Ver
  `docs/mapa-muscular.md`.
- **Movilidad** (dentro de Entrenamiento, D-192) — `movilidad-rutinas.js`
  (datos), `movilidad-motor.js` (lógica), `movilidad-videos.js` (el video de
  cada movimiento, `img/movilidad/`, D-193) y `movilidad.js` (pantallas y
  `window.Movilidad`, que usan «¿Qué entreno hoy?», el resumen del entreno,
  Rutinas listas, el mapa de la semana, Perfil y Running). Cualquier botón con
  `data-mov-rutina="id"` la abre ahí mismo. Ver `docs/MOVILIDAD.md`.
- **Fotos de progreso** (Ejercicio › Fotos, D-190) — `ej-fotos-motor.js`
  (lógica), `ej-fotos-datos.js` (Firestore + IndexedDB), `ej-fotos.js` (la
  pestaña) y, al abrirla, `ej-fotos-agregar.js` (agregar, cámara, encuadre) y
  `ej-fotos-ver.js` (ver, comparar, evolución, compartir). Ver
  `docs/FOTOS_PROGRESO.md`.
- **Finanzas / Inversiones** — `js/finanzas/*.js` (app.js ~5.250 líneas),
  `inversiones*.js`. Inversiones es un módulo aparte con barra inferior
  propia (`#inversiones`, `#inv-posiciones`, `#inv-movimientos`,
  `#inv-graficos`; Ajustes en `#inv-ajustes`, engranaje de arriba).
- **Running / Bicicleta** — `running.js`, `bicicleta.js`: formulario manual
  (fecha, km, minutos, RPE, notas) y lista. Son sub-paneles de **Inicio**
  (tarjetas en `#inicio`) y hoy muestran el banner de versículo.

### Usuarios, roles, notificaciones, dispositivo

- **Roles:** no existen. Todos los usuarios son iguales; no hay concepto de
  administrador en código ni en reglas.
- **Notificaciones / auditoría de accesos:** no existen (ni push, ni FCM,
  ni registro de logins).
- **APIs del dispositivo en uso:** Web Audio (sonidos de Hábitos),
  `navigator.vibrate` (sin efecto en iPhone). **No** se usa Geolocation,
  Speech Synthesis, Wake Lock ni Notification.

## Carga de la app (D-127, 2026-11)

`index.html` carga Firebase (`vendor/`), `css/fuentes.css`,
**`css/app.paquete.css`** (los 16 estilos, en orden), el modo claro
(`css/tema-claro.css` y `js/tema.js`, D-126) y **`js/app.paquete.js`**
(los 170 módulos; cada uno corre como su propio `<script>`). Los dos
paquetes se generan con `npm run listo` a partir de `js/paquete.json`: se
edita siempre el archivo de cada módulo. Lo que se usa poco (importar
rutinas, ISBN, la búsqueda de la Biblia, Leaflet) se carga al usarlo.

Desde D-177: cada módulo va **achicado** en el paquete (`scripts/achicar.js`:
sin comentarios ni sangrías, con las mismas líneas). Con la sesión de la
última vez, un script chico en `<head>` evita el login: "Manolo" al medio
hasta que la app se arma (`html.con-inicio`, `js/auth.js`), sin esperar a
que Firebase confirme la sesión. Y las pantallas se **dibujan al abrirlas**:
con datos nuevos, una pantalla oculta queda pendiente
(`PintarAlVer(panel, fn)`, `js/pintar-al-ver.js`) y se dibuja justo antes de
mostrarse. Al agregar una pantalla que se redibuja con cada aviso de
Firestore, usar `PintarAlVer` (si no, se dibuja escondida al abrir la app).

**Campos con decimales** (D-188): nunca `type="number"` (en el iPhone se come la
coma: 22,5 queda 225). Van así: `<input type="text" inputmode="decimal"
autocomplete="off" data-decimal>`; `js/decimal.js` cuida lo que se escribe, y se
leen con `Decimal.leer()` y se muestran con `Decimal.texto()`. Una prueba
(`tests/decimal.test.js`) falla si aparece uno de números.

## Riesgos y deuda técnica relevante

1. **Reglas fuera del repo**: la seguridad real vive en la consola; riesgo
   de desincronización. Propuesta: versionar `firestore.rules` como
   referencia y pedir al dueño que publique cada cambio.
2. **Sin servidor**: todo evento "de servidor" (login, notificación) debe
   apoyarse en reglas de Firestore o en Cloud Functions (plan Blaze, costo).
3. **Página única grande**: todo el JS se carga al abrir (defer).
4. **Listeners de colecciones completas** (`onSnapshot` sin límite): bien
   con pocos datos (las rutas GPS viejas viven aparte y no se escuchan).
5. **README desactualizado** (menciona archivos que ya no existen).
6. **Varias sesiones/bots escriben en la misma rama** → siempre
   `git pull --rebase` antes de subir.
7. **PWA en iOS**: sin temporizadores ni sonido en segundo plano (ver
   `docs/GPS.md`).

## Seguridad y privacidad (revisión fase 7)

- Autorización: todo en reglas (`firestore.rules`); datos privados aislados
  por usuario (`users/{uid}/**`); accesos y admins protegidos (ver
  `docs/ADMIN.md`).
- Textos del usuario (notas, nombres de rutinas, descripciones de hábitos,
  nombres en accesos) se escapan antes de mostrarse; se revisaron todas las
  plantillas nuevas.
- CSV/Excel: límites de tamaño y filas; un archivo con errores no se guarda.
  Riesgo menor conocido: un .xlsx de 1 MB muy comprimido podría ocupar mucha
  memoria al abrirse (lector compartido con el importador del gimnasio).
- Ubicación: desde D-033 Manolo no pide ni usa la ubicación. Los
  recorridos GPS viejos siguen solo en tu carpeta y se borran con su
  actividad. Ya no se cargan mapas (OpenStreetMap) ni Leaflet.
- Sin secretos en el código ni en los logs (la configuración de Firebase no
  es secreta).

## Oportunidades de reutilización

| Necesidad nueva | Se reutiliza |
|---|---|
| Recuperar actividad tras cierre | patrón *borrador* de `gimnasio.js` (localStorage + reanudar) |
| Cuenta regresiva / barra flotante | barra de descanso de `gimnasio.js` |
| CSV de rutinas | `EjImportar.leerCsv` (y `leerXlsx`) de `js/importar-rutinas.js`, hoja de vista previa de `importar-ui.js` |
| Sonidos | tonos Web Audio de `habitos.js` |
| Gráficos semanales | `EjSesiones.porSemana` / `escalaY` y el gráfico de Perfil |
| Hojas, pestañas, tarjetas | `budget-sheet`, `fin-tabs`, `stat-box`, tarjetas de sesión |
| Ocultar el versículo | `showPanel()` en `modules.js` |

## Arquitectura deportiva (✅ = hecho)

```text
js/intervalos-motor.js  ✅ (UMD, sin DOM)  rutina por intervalos basada en timestamps (con su reloj)
js/rutina-running.js    ✅ (UMD, sin DOM)  lectura y validación de rutinas CSV/Excel (uno o varios días), cola
js/actividad-analisis.js ✅ (UMD, sin DOM)  resumen semanal: semanas, textos, escala, gráfico SVG
js/avisos.js            ✅ (DOM)           pitidos (Web Audio) + voz (speechSynthesis) + pantalla encendida
js/rutinas-running-ui.js ✅ (DOM)          importar, vista previa, guardar, listar y borrar rutinas
js/rutina-guiada.js     ✅ (DOM)           lista de rutinas, pantalla de la rutina, resumen, guardado, recuperación
js/actividad-registro.js ✅ (DOM)          resumen semanal, historial por meses y registro a mano (común)
js/running.js ✅ · js/bicicleta.js ✅     solo configuración de cada deporte
js/accesos.js           ✅ (DOM)           evento de login y bandeja del administrador
```

El GPS (motor, pantalla en vivo, mapas con Leaflet) se retiró en D-033
(2026-10-01); está en git hasta el commit `a66de91`.
