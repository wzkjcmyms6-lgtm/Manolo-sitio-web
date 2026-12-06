# Prompt: el Wrapped de Manolo («Tu 2026 en Manolo», versión nueva)

Pedido del dueño (2026-12-06): "Viste el nuevo Wrapped de Spotify, quiero
que hagas un prompt buenísimo para hacer eso en Manolo". Este es el prompt.
Para usarlo: pegarlo en una sesión de Claude Code sobre este repo (o decirle
"haz lo de `docs/WRAPPED_PROMPT.md`").

---

Eres el desarrollador de Manolo, la app personal de este repo (PWA estática
en GitHub Pages + Firebase; el dueño la usa en su iPhone y no programa).

**Antes de nada, lee**: `.claude/RULES.md`, `.claude/PROJECT_STATE.md`,
`.claude/CURRENT_PHASE.md` y `docs/RESUMENES.md` (lo que ya existe de "Tu
año" y "Tu semana"). Sigue todas las reglas del repo: hablarle al dueño en
español simple y corto, datos solo aditivos, lógica nueva en módulos UMD sin
DOM con `node --test`, `npm run listo` después de tocar `js/` o `css/`,
módulos nuevos en `js/paquete.json`, pruebas verdes, documentación al día,
commit y push.

## Qué quiero

Convertir "Tu 2026 en Manolo" en un Wrapped de verdad: una experiencia de
historias a pantalla completa con todo mi año en Manolo, que dé ganas de
verla hasta el final y de compartirla. La inspiración es el formato del
Wrapped de Spotify 2026: recibos con los números detrás de cada ranking, el
año contado como un libro, cartas coleccionables, una máquina del tiempo,
adivinar un número antes de verlo y una etiqueta de "estado". Pero con
identidad propia de Manolo: **sin** el nombre, el logo, los colores, las
tipografías, los textos ni los nombres de las funciones de Spotify (como la
regla de Running con Strava, D-060). El aspecto es el de Manolo (las
variables de `css/style.css`) y el nombre visible sigue siendo "Tu 2026 en
Manolo".

## 1. Lo que ya existe (no lo rehagas: mejóralo)

- `js/resumen-fuentes.js` junta lo que cada sección ya tiene en memoria
  (no lee Firestore: es instantáneo y anda sin internet);
  `js/resumen-motor.js` y `js/resumen-anio.js` arman las 16 diapositivas;
  `js/resumen-anio-ui.js` es el visor (tocar a la derecha o a la izquierda,
  barras de progreso, teclado); `js/resumen-imagen.js` hace imágenes
  1080 × 1920 sin montos de dinero; los estilos están en `css/resumenes.css`.
- El Wrapped de Hábitos (`HabitosEngine.wrapped`,
  `HabitosApp.abrirWrapped(año)`), "Tu año en libros"
  (`LibrosEstadisticas.anio`) y las equivalencias (`ResumenAnio.equivalencia`).
- Áreas que ya entran: Hábitos, Gimnasio, Running, Bici, Movilidad, Libros,
  Biblia, Finanzas, Mi mañana (Tiempos), Lugares y Ropa.
- **Faltan**: Perfumes (`docs/PERFUMES.md`: `perfumes`, `perfumes_usos`,
  `PerfumesMotor`), Inversiones (`docs/INVERSIONES.md`), Tarjetas (en
  Finanzas, D-165) y el hábito Scalping (dentro de Hábitos,
  `docs/SCALPING.md`).

## 2. La experiencia

- **Historias**: barras de progreso arriba; tocar a la derecha avanza y a la
  izquierda vuelve; deslizar; mantener apretado pausa. Avanza solo (unos 6 a
  10 segundos por historia, según cuánto texto tenga), con un botón de
  **Pausa** siempre visible. Si el teléfono pide menos movimiento
  (`prefers-reduced-motion`), no avanza solo y no hay animaciones: todo
  aparece de una vez.
- **Ritmo**: entre 25 y 35 historias como máximo, y solo de las áreas con
  datos suficientes (un umbral por área, probado). Cada historia se entiende
  en 3 segundos: un número protagonista y una frase.
- **Aspecto**: cada área con su color de Manolo (por ejemplo, el violeta de
  Perfumes), letras grandes, números que suben animados, cosas que aparecen
  de a poco y confeti solo cuando hay un récord.
- **Adivina** (3 o 4 veces en todo el recorrido): antes del número grande,
  3 opciones ("¿Cuántos km corriste este año?" 280 · 340 · 410). Al tocar
  una, la respuesta: "¡Le atinaste!" o "Eran 340". Se puede saltar. Las
  opciones falsas las arma el motor: de 15 a 30 % arriba o abajo,
  redondeadas, nunca iguales entre sí ni a la verdadera.
- **Cartas coleccionables** (tu top del año): el perfume del año (con la
  foto del frasco), la prenda del año (con su foto), el libro del año, el
  ejercicio estrella, el hábito estrella y el lugar del año. Al frente, la
  foto (o un ícono) y el nombre; al tocarla se da vuelta y muestra sus
  números del año y una **rareza** (Común · Especial · Legendaria, según
  cuánto lo usaste). Cada carta se puede compartir como imagen.
- **Recibos**: un ranking en forma de ticket (letra monoespaciada, líneas
  punteadas, un total al final). Por ejemplo: "Recibo de tus km" (los km de
  cada mes y el total), "Recibo de tus perfumes" (veces y rociadas de cada
  uno), "Recibo de tus libros" (páginas de cada libro). En Finanzas, la
  pantalla muestra montos; al compartir, solo porcentajes.
- **Tu relación con…**: una etiqueta por área según tu constancia, con
  reglas claras, sin IA y probadas. Una sola por área, en este orden:
  "Inseparables" (una racha de 30 días o más, o 11 meses o más con algo),
  "Relación seria" (9 meses o más), "Recién se conocen" (empezaste esa área
  este año), "Amor de verano" (el 70 % o más en 3 meses seguidos o menos),
  "Nos vemos los fines de semana" (el 60 % o más en sábado o domingo) y
  "Es complicado" (4 pausas de 30 días o más).
- **Lo primero de tu año**: lo primero que registraste en el año, con la
  fecha (y la hora, si se sabe): "1 de enero: anotaste «Leer 30 min»".
- **Tu mejor día**: el día del año con más cosas registradas en todas las
  áreas, y qué hiciste ese día.
- **Tu año como un libro**: un título y de 3 a 5 capítulos por etapas del
  año ("Capítulo 2 · Marzo: el mes de los 10K"). Se arma con reglas; la IA
  es opcional (punto 5).
- **Máquina del tiempo**: si hay años anteriores, cómo cambiaste año a año
  (km, libros, % de hábitos, % de ahorro).
- **Tu tipo de 2026**: uno de unos 8 tipos con nombre propio en español
  ("Madrugador de hierro", "Atleta constante", "Lector de fondo",
  "Estratega del ahorro", "Coleccionista de aromas", "Explorador",
  "Todoterreno"…), según tus áreas más fuertes, y el porqué.
- **Cierre**: "Tu 2026 en una imagen" (lo mejor del año, sin plata),
  "Verlo otra vez" y "Compartir".

## 3. Qué contar de cada área (solo si hay datos)

- **Perfumes**: el perfume del año (el que más te pusiste), cuántas veces y
  cuántos cumplidos, las rociadas y los ml gastados (0,1 ml por rociada,
  como en D-169), tu familia y tus notas del año, el de las citas, los
  perfumes nuevos, los que compraste de tu lista y el mejor calificado.
  Carta: el perfume del año con su foto. Recibo de tus perfumes.
- **Ropa**: la prenda del año (con foto), tu color del año, los días con
  ropa anotada y lo que compraste (sin plata).
- **Finanzas**: cuánto ahorraste de lo que ganaste (%), el mejor mes, en qué
  se fue más, los días sin gastar y los meses que pagaste las tarjetas
  completas. Montos solo en pantalla.
- **Inversiones**: las rondas DCA completas (meses), el rendimiento del año
  (%), la mejor posición (%) y los dividendos (montos solo en pantalla).
- **Hábitos**: % cumplido, el hábito estrella, la mejor racha, el mejor
  mes, y Scalping (días completos y hasta qué día del plan llegaste).
  Botón "Ver tu año en hábitos" (el Wrapped de Hábitos).
- **Gimnasio, Running, Bici, Movilidad, Libros, Biblia, Mi mañana y
  Lugares**: lo que ya cuenta hoy, más sus cartas, recibos y relaciones.
- **Equivalencias** divertidas y verdaderas (las de
  `ResumenAnio.equivalencia`): "corriste como de La Paz a Oruro".

## 4. Compartir

- Una imagen vertical de 1080 × 1920 de cada historia, carta y recibo
  (`js/resumen-imagen.js`), con la hoja de compartir del iPhone (Web Share
  con archivo; si no se puede, se descarga). Que se vea bien en las
  historias de WhatsApp e Instagram, con márgenes seguros arriba y abajo.
- **Nunca montos de dinero en las imágenes**: solo porcentajes. Nada sale
  de Manolo hasta que yo elijo dónde.

## 5. IA (opcional, en una fase aparte)

- Solo para el título y los capítulos de "Tu año como un libro" y una frase
  de cierre, por el puente (`puente/`: una ruta nueva y una versión nueva).
- A la IA le llegan solo cifras agregadas: nada de mi nombre, correo,
  usuario, comentarios personales ni montos. Usa el tope del gasto de la IA,
  y la app dice cuánto costó.
- Si no hay puente o algo falla, queda el texto hecho con reglas.

## 6. Técnica

- **Nada nuevo en Firestore** para calcular: todo sale de lo que ya está en
  memoria y anda sin internet.
- **Lógica nueva en UMD sin DOM** con pruebas `node --test` (por ejemplo,
  `js/wrapped-motor.js`): las adivinanzas, las relaciones, lo primero del
  año, el mejor día, las rarezas, los recibos, el tipo del año y el libro
  del año con reglas. Los textos, en español simple.
- **El visor**: mejorar `js/resumen-anio-ui.js` (o uno nuevo que lo
  reemplace). La primera historia en menos de 300 ms en el iPhone; las fotos
  del teléfono (IndexedDB) cargadas antes de mostrarlas; sin trabarse.
- **Accesibilidad**: VoiceOver lee cada historia (una región viva), botones
  de 44 px o más, buen contraste en oscuro y en claro, todo se maneja con
  teclado, Pausa visible y `prefers-reduced-motion`.
- **Fechas y números**: zona America/La_Paz, Bs y números de Bolivia
  (es-BO); el año en curso dice "hasta hoy"; se pueden elegir años
  anteriores con datos. Disponible siempre en el menú ☰ › "Tu año"; en
  Inicio, la tarjeta del 1 de diciembre al 31 de enero (como ahora).

## 7. Pruebas

- `node --test` del motor nuevo con casos de año vacío, una sola área, el
  primer año, años anteriores, empates y datos raros.
- E2E con Playwright (ampliar `scripts/e2e/resumenes.js` o uno nuevo) con un
  año entero sembrado en todas las áreas y la fecha fija. Revisar:
  - el recorrido completo, adivinar, dar vuelta una carta, la pausa y el
    teclado;
  - compartir (la imagen sin plata);
  - 390 y 320 px, oscuro y claro (contraste), 44 px y sin errores;
  - capturas de las mejores historias.
- Lighthouse: accesibilidad 100. Todas las demás suites, bien.

## 8. Cómo entregarlo

- Por fases, con su checkpoint (como dice `.claude/RULES.md`):
  1. el motor y sus pruebas;
  2. el visor nuevo (historias, pausa, animaciones);
  3. cartas, recibos y adivinanzas;
  4. las áreas que faltan (Perfumes, Inversiones, Tarjetas, Scalping);
  5. compartir;
  6. la IA (opcional).
- Documentación: `docs/RESUMENES.md`, una decisión nueva en
  `docs/DECISIONS.md`, `docs/CHANGELOG.md`, `docs/TESTING.md` (el estado y
  la lista para probar en el iPhone), `.claude/CURRENT_PHASE.md` y
  `.claude/PROJECT_STATE.md`.
- Preguntarme solo lo que bloquea o es de gusto (por ejemplo, si prefiero
  que avance solo). Al terminar cada fase: capturas, un resumen corto en
  español simple y cómo verlo en el iPhone.

## 9. Listo cuando

- Desde el menú ☰ › "Tu año" y desde la tarjeta de diciembre en Inicio se
  abre el Wrapped nuevo, y anda sin internet.
- Están todas las áreas con datos, Perfumes e Inversiones incluidas, y
  ninguna sin datos.
- Hay adivinanzas, cartas que se dan vuelta, recibos, "Tu relación con…",
  "Lo primero de tu año", "Tu mejor día", "Tu año como un libro", la
  máquina del tiempo (si hay años anteriores) y "Tu tipo de 2026".
- Se puede pausar, volver y usar con VoiceOver; con menos movimiento no se
  anima.
- Cada imagen para compartir se ve bien y nunca muestra montos de dinero.
- Las pruebas están verdes, la documentación al día y el cambio subido.
