# Pruebas

## Estado actual
- 2026-12-28 (Videos de Movilidad, D-193): `npm test` → **1061**
  (`movilidad-videos` 8, nueva: cada movimiento con el suyo y ninguno de más; los
  archivos por dentro —H.264, una sola pista, 16:10, cortos, livianos, y que se
  puedan ver mientras bajan—; los créditos; que no entren en la descarga de la
  app; y el service worker guardando la lista, dando el pedazo que se le pide,
  sin guardar dos veces lo mismo y con el teléfono lleno).
  E2E `movilidad` **261** (antes 190), en 9 partes. Las nuevas: `videos` (qué
  video se ve en cada movimiento —se reconoce por su archivo—, en espejo en el
  Lado 2, sin moverse de lugar, y que Pausar y cerrar lo detengan) y `respaldo`
  (el iPhone en ahorro de batería, «Reducir movimiento», si no abre desde la
  memoria, sin señal la primera vez, un movimiento sin video). `pantallas` suma
  la rutina con su video a 320, 402 y 1280 px, en claro y en oscuro. `sin-internet`
  **20** (+6): los 22 archivos quedan guardados al entrar a Entrenamiento y la
  rutina se ve en modo avión. Las 70 suites en verde (6.009 comprobaciones).
  Cada video se miró cuadro por cuadro al lado de la instrucción de su
  movimiento. Lo que no se puede probar aquí: el iPhone de verdad en modo de bajo
  consumo y con Spotify sonando (lista "Videos de Movilidad").
- 2026-12-27 (Movilidad dentro de Entrenamiento, D-192): `npm test` → **1053**
  (`movilidad-motor` +2: cuál conviene según lo que hiciste, y lo de hoy —ya
  calentaste, ya estiraste—; `ej-recuperacion` +2: el día de Movilidad en el plan
  y cuánto del entreno fue de pierna; `rutinas` +1, `ej-calendario` +1). E2E
  `movilidad` **190** (antes 55), en 7 partes que corren a la vez:
  `PARTE=guiada`, `hoy`, `plan`, `terminar`, `perfil`, `running`, `pantallas`.
  Prueba que se abra encima de cada pantalla y al terminar se siga ahí, que
  calentar no cuente como estirar, que cambiar otro día del plan no pierda el de
  Movilidad, que un entreno en marcha no se toque, que el pedido de pantalla
  encendida no se acumule, y 320, 402 y 1280 px en claro y en oscuro (textos
  enteros, botones de 44 px, contraste). `run-importar`: «Estirar 3 min» abre la
  rutina sin salir de Running. Las 70 suites en verde (5.932 comprobaciones). En
  esa corrida, una de `ropa-personas` leyó el nombre de la mezcla antes de que se
  dibujara (la máquina estaba ocupada; sola pasa siempre): ahora lo espera. Lo
  que no se puede probar aquí: que la pantalla del iPhone se apague de verdad
  (lista "Movilidad en Entrenamiento").
- 2026-12-27 (la barra de abajo, D-191): E2E `barra` **30** (nueva): mide cada
  pestaña de cada barra a 402, 375 y 320 px (el vidrio centrado en su ícono, el
  nombre completo adentro, los nombres sin tocarse, columnas iguales, nada fuera
  de la barra), tocando varias seguidas, al girar el teléfono y cuando la barra
  se esconde y vuelve. Las 70 suites en verde (5.797 comprobaciones); `npm test`
  → **1047**. Lección: al sumar la quinta pestaña solo se miró que entraran los
  nombres, no dónde caía el vidrio.
- 2026-12-27 (Fotos de progreso, D-190): `npm test` → **1047** (`ej-fotos-motor`
  15: fechas y cuánto pasó, los días y sus poses, el antes y el ahora, tu peso
  más cercano, qué entrenaste y cuánta fuerza ganaste entre dos fotos, el
  encuadre sin dejar huecos, la fecha que trae una JPG —también editada—, dónde
  va cada una al elegir varias, cuándo toca la próxima, y que sus estilos no
  toquen otras secciones; `mi-dia` +1). E2E
  `ej-fotos` **179** (nueva, en 8 partes que corren a la vez: `PARTE=agregar`,
  `borrador`, `ver`, `cambiar`, `comparar`, `camara`, `cuenta`, `pantallas`):
  siempre con un **maniquí dibujado** (`ej-fotos-semilla.js`), con la fecha
  adentro de las JPG como la escriben las cámaras y con dedos de verdad (eventos
  táctiles). Prueba también la cámara (con un video de mentira: que la foto no
  salga en espejo, las 3 seguidas, sin permiso), otra cuenta en el mismo
  teléfono, un teléfono nuevo, que tu cuenta no reciba una foto, borrar en otro
  aparato, que nada salga a otro servicio, y las pantallas de 320 a 1280 px en
  claro y en oscuro. `sin-internet` +1: agregar y ver fotos en modo avión. Las
  69 suites en verde (5.767 comprobaciones). Los bordes del iPhone (isla y barra
  de abajo) se simularon a 402 px: cada pantalla entra sin deslizar. Lo que no se
  puede probar aquí: la cámara y la galería de verdad del iPhone (lista "Fotos de
  progreso").
- 2026-12-25 (Ejercicios: la coma en los pesos, D-188, y los Kegel sin peso,
  D-189): `npm test` → **1031** (`decimal` 9: leer y mostrar con coma, ida y
  vuelta, lo pegado, lo que queda al salir, y que en todo el código **ningún
  campo con decimales sea `type="number"`**; `ej-sin-peso` 7: cómo se reconoce un
  Kegel, que ninguno de los ejercicios de la base se confunda con uno, y que lo
  guardado no cambie; y una por módulo: series, progresión, el porqué, historial,
  motor muscular, sesiones y Feed, rutinas, rutina desde un entreno). E2E
  `coma-kegel` **134** (nueva, en 4 partes que corren a la vez: `PARTE=coma`,
  `campos`, `kegel`, `rutinas`): escribe tecla por tecla con el teléfono en
  es-BO y en en-US, pega "40.5 kg", corrige en el medio, cierra la app a mitad
  del entreno y guarda; los demás campos de la app; el Kegel creado con peso, con
  peso corporal, en segundos y escrito a mano, en el entreno, el historial, la
  ficha, editar, crear, el editor de rutinas, importar, un entreno a medias y el
  Feed, y que Rangos avise de un peso mal anotado. Las 68 suites en verde (5.587
  comprobaciones). Con la máquina ocupada fallaron cinco, ninguna de Ejercicio,
  y solas pasan: el cronómetro de `lectura` ahora admite que pasen unos
  segundos, y `ropa-corte` y `ropa-numeros` vuelven a leer si la pantalla
  todavía no tiene estilos.
- 2026-12-24 (Tarjetas: la fecha de cada pago recurrente, D-186, y el mínimo
  para vigentar, D-187): `npm test` → **1007** (`finanzas-tarjetas` +13: una
  fecha por pago con cualquier día, corte y mes corto —360 combinaciones por 27
  meses—, un año da doce cobros abriendo la app todos los días o recién al año,
  desde que se puso la fecha, borrarlo lo salta, cambiar el día del cobro, de
  pago o de corte no lo repite ni lo pierde, lo anotado a mano tampoco se
  repite, lo que pagas no cambia; el mínimo sin el %, con él, con lo del
  extracto, con corte, pagando por partes y con saldo de antes;
  `finanzas-datos` +1: los recurrentes que se anotan solos). E2E `tarjetas-fechas` **109** (nueva, en 4 partes que corren a
  la vez: `PARTE=fecha`, `solo`, `minimo`, `recurrentes`): ponerles la fecha a
  375 y 320 px, sin internet no anota nada, en su día sí, no se repite al
  volver a abrir, borrar y Deshacer, el mes siguiente, el mínimo en cada
  pantalla y pagando. `tarjetas-cargos` **96**. Las 67
  suites en verde (5.455 comprobaciones). Una de `ejercicio` esperaba poco a que
  se arme la imagen para compartir y fallaba con la máquina ocupada: ahora
  espera más (y se puede correr por partes con `SOLO=entreno`).
- 2026-12-22 (con el código, directo a la tienda, D-185): `npm test` → **993**
  (`puente-logica` 44: los códigos de cada tienda, lo que dice la página de un
  producto con todos sus colores, qué fotos se miran, la misma dos veces). El
  Worker del puente, **29** (con la etiqueta de Gap, con el código de Levi's,
  buscando, y con la foto de la tienda oficial cuando las otras no dejan). E2E
  `ropa-catalogo` **78**, y todas las de Ropa en verde. Unas pruebas miraban la
  pantalla en dos pasos y a veces la agarraban a medio pintar: ahora miran de
  una sola vez (`visible`, en 8 suites). Puente versión 15, **instalado y
  probado de verdad** desde Cloudflare: 6 búsquedas con ropa de ejemplo (US$
  0,46), unas 70 páginas de tiendas y, desde Estados Unidos, la lista y una foto
  de Pinterest.
- 2026-12-22 ("Buscarla en la tienda", D-184): `npm test` → **991**
  (`ropa-catalogo-motor` 7, nuevas: el código sin lo que va delante, lo que va
  al puente —ni notas ni precio—, lo que contesta, cómo se dice, qué se guarda
  con "Es esta" y la foto del catálogo como una versión más; `puente-logica`
  +5: el pedido, el mismo código escrito distinto, solo páginas que salieron en
  la búsqueda, las fotos de la página de un producto y en qué orden se
  ofrecen). El Worker del puente, **26** (+3: con código, sin código con una
  tienda que no deja, y cuando no la encuentra). E2E `ropa-catalogo` **74**
  (nueva): con la foto de la etiqueta, "Es esta" y Deshacer, las parecidas,
  subir la foto a mano, cerrar mientras busca, sin tope, no encontrada, una
  prenda sin foto, cuándo se ofrece, la copia de seguridad, 320 px. Las 64
  suites en verde. La prueba de verdad, arriba (D-185).
- 2026-12-22 (los nombres de las prendas, D-181, "Personas que me inspiran",
  D-182, y las que quedaban sin planchar, D-183): `npm test` → **979**
  (`ropa-motor` +4: las marcas bien escritas, "Jean Azul Gap", ningún nombre
  repetido, las marcas de un toque; `ropa-personas-motor` 6, nuevas: a quién
  parecerse, lo que va al puente —el nombre de un amigo, no—, armar con reglas
  como esa persona, qué tienes y qué te falta; `ropa-foto-motor` +2: tapar la
  etiqueta sin tocar bolsillos ni costuras, lo negro sin el tono del foco;
  `ropa-estilista-motor` +2; `puente-logica` +5). El Worker del puente, **23**
  (+3). E2E `ropa-nombres` **51** (nueva): el ropero con los nombres, ponerles
  la marca una por una, la ficha, y lo que le llega a la IA. E2E
  `ropa-personas` **100** (nueva): un famoso, uno que la IA no conoce, un amigo
  con fotos (su nombre no se manda), corregir (dos veces seguidas también),
  hacerla de nuevo, borrar con Deshacer, "Con el estilo de" con una y con una
  mezcla, sin la IA, con tu estilista, el puente de antes, la copia de
  seguridad, 320 px en oscuro y en claro. `ropa-foto` **112** (+14): la
  etiqueta tapada y las que habían quedado sin planchar. Las 63 suites en
  verde (unas 5.270 comprobaciones). De paso, dos pruebas que con la máquina
  cargada fallaban a veces (`perfumes`, `ropa-conectar`) ya no: medían o
  escribían justo cuando la pantalla se volvía a pintar.
  **Probado de verdad** (con el puente en Cloudflare, unos US$ 0,25): dos
  personas conocidas bien descritas (18 s, US$ 0,056 cada una), un nombre
  inventado ("no la conozco"), una contada con palabras, "Haz outfits con el
  jean azul gap" (los tres con esa prenda) y 8 de 8 fotos planchadas.
- 2026-12-22 (Ropa como una tienda, D-179, y "¿Qué llevo puesto?", D-180):
  `npm test` → **960** (`ropa-foto-motor` 15, nuevas: la caja y el color de
  una prenda, el recorte que no sirve, blanco o gris claro, el borde sin el
  reflejo de la cama, una prenda o dos, el color de verdad solo en la tela,
  las fotos de cerca, cambiar de versión sin perder nunca la del dueño, el
  catálogo por tipo y color; `ropa-puesto-motor` 7, nuevas: las láminas, lo
  que dijo la IA contra lo ya anotado, cambiar, sumar y quitar; `puente-logica`
  +7: el cupo, el pedido al modelo, los errores en palabras simples, qué llevas
  puesto). El Worker del puente, **20** (+4). E2E `ropa-foto` **98** (nueva):
  una prenda nueva de punta a punta (lo que se le manda al puente, el color
  corregido, lo que se guarda), guardar antes de que termine, cerrar sin
  guardar, sin que la IA describa, la ficha, cambiar la foto a la mitad,
  todas las que ya tenías (avance, parar, sin cupo, en la compu), Ajustes, el
  catálogo (320 px, la compu, claro y oscuro), la copia de seguridad en un
  teléfono nuevo y el puente de antes. E2E `ropa-puesto` **74** (nueva): de la
  foto a los números y al calendario, revisar, días ya anotados, Deshacer lo
  deja idéntico, una que no está en el ropero, cuando la IA no puede, 320 px.
  `ropa` y `ropa-final`, `sin-internet`: ajustadas (el ropero abre como
  catálogo). Las 61 suites en verde (unas 5.100 comprobaciones).
  **Probado de verdad** (con el puente en Cloudflare y fotos públicas de ropa,
  sin nada del dueño): 18 de 18 fondos quitados (1 a 4 s); 16 de 18 prendas
  planchadas y fieles (las dos que no, con logo de marca conocida: quedan sin
  fondo); "¿Qué llevo puesto?" con una foto de una persona inventada: 3 de 3,
  6 s, US$ 0,03.
- 2026-12-21 (más emojis para las categorías de Finanzas, D-178):
  `npm test` → **931** (`finanzas-emojis` 12, nuevas: más de 600 en 25
  temas sin repetidos; los 199 de antes, idénticos; cada uno un solo emoji
  con nombre y palabras; sugeridos precisos para nombres comunes, de
  fábrica y de aquí; a medias mientras escribes y sin ruido —"agua" sin el
  aguacate—; un emoji del teclado primero; buscar sin tildes, plurales,
  todas las palabras, el tema entero; el tema de cada uno con o sin
  U+FE0F). E2E `categorias-emojis` **67** (nueva): sin formularios
  abiertos no hay botones de emoji escondidos; el + abre en el tema de la
  sección; "Teleférico" elige 🚡 y lo muestra en la vista previa y en
  "Sugeridos"; pestañas, buscador, sin resultados, "Buscar" del teclado no
  guarda, un emoji del teclado sale; lo que eliges a mano se queda; se
  guarda con su emoji y las demás secciones quedan igual; sin emoji avisa;
  "Cancelar" deja todo a cero; ✏️ en las de fábrica, Ingresos y "Otros"
  (sin borrar): nombre y emoji, solo nombre deja el ícono, los movimientos
  muestran lo nuevo; "Crear nueva categoría" con emoji; 320/390 px, botones
  de 44 px o más, modo claro con contraste de 4,5:1. Las 59 suites en verde
  (4.931 comprobaciones).
- 2026-12-08 (Manolo abre más rápido, D-177): `npm test` → **919**
  (`achicar` 5, nuevas: saca comentarios y sangrías con las mismas líneas;
  no toca textos, plantillas ni expresiones regulares; deja un espacio donde
  hace falta —`a - -b`, `1 .toFixed`, `a / /x/`—; los saltos de línea que
  importan; si no puede leer, falla). E2E `velocidad` **24** (nueva):
  con la sesión de la última vez el login no se ve nunca, mientras se arma
  "Manolo" al medio y la app aparece armada con tu saludo; sesión vencida y
  primera vez: el login; al cerrar sesión se borran la marca y el saludo;
  en Inicio, Running y Hábitos no se dibujan, y al entrar sí: Running,
  Progreso, Bici, Hábitos, Libros, la Biblia, Medir tiempos y Rangos; el
  paquete con las mismas líneas, sin comentarios y más chico. `running`
  entra a Actividades y Progreso para leerlos (antes los leía ocultos).
  Las 58 suites en verde (4.864 comprobaciones). `buscar` 51 (+1: sin el
  versículo de arriba). Lighthouse (rendimiento, teléfono): 43 → 51.
- 2026-12-08 (D-176, corrección): sin conexión, la barra de arriba no
  entraba en el teléfono (el menú ☰ aplastado). E2E `buscar` **50** (+2: sin
  conexión a 320 y 390 px; el ancho se compara con la pantalla, no con
  `innerWidth`, que crece si algo se sale); `sin-internet` 13 de nuevo en
  verde.
- 2026-12-08 (el buscador de Manolo, D-176): `npm test` → **914**
  (`buscar-motor` 4, nuevas: sin tildes, mayúsculas ni signos; todas las
  palabras, el principio de una palabra y, con 3 letras, adentro; las
  palabras chicas no hacen falta; el título primero, lo más nuevo con el
  mismo puntaje; los grupos, 5 y "cuántos más"). E2E `buscar` **48**
  (nueva): la lupa (44 px) y el foco en el campo, encontrar y abrir un
  perfume, un lugar por su zona, un libro sin tildes, un hábito, una carrera
  por su nota, una pantalla, un gasto ("Ver más" y su hoja), un ejercicio y
  la Biblia; volver con lo que buscaste; nada encontrado (y Enter no abre la
  Biblia); Escape y lo último que buscaste; 320/390 px, claro y oscuro, la
  compu (menú y tecla /), el menú ☰ y sin internet. Lighthouse
  (accesibilidad) del buscador: 100 en oscuro y claro (vacío, con
  resultados y sin nada). Las 57 suites en verde (4.837 comprobaciones); `ropa-numeros` estaba
  con las historias de antes del Wrapped (D-173): puesta al día (las nuevas
  historias y "menos movimiento").
- 2026-12-08 (Tarjetas en «Tu año», D-175): `npm test` → **910**
  (`finanzas-tarjetas` +1: los meses que pagaste completas —de enero a
  noviembre, el que vence hoy no; un mes a medias; la racha; lo pagado; los
  seguros nunca anotados no cuentan; con dos tarjetas, el mes completo solo
  si pagaste las dos; un año que terminó, con diciembre; sin nada, null—;
  `resumen-anio` +1: la historia después de Finanzas, solo para ti, sus
  líneas, todos completos con confeti, la imagen sin montos). E2E `wrapped`:
  34 historias con Tarjetas (10 de 11, racha de 6, lo pagado en pantalla) en
  oscuro, claro y 320 px.
- 2026-12-07 (Tu año como un libro con la IA, D-174): `npm test` → **908**
  (`resumen-anio` +1: lo que se le pasa a la IA son solo cifras —lo que el
  puente acepta, sin títulos de libros ni Finanzas—; `puente-logica` +1: la
  entrada —sin montos, comillas ni etiquetas; hasta 4 etapas—, el texto sin
  el nombre de la app, el esquema estricto y la limpieza). El Worker: **16**
  (+1: solo cifras a la IA, esquema y esfuerzo bajo, lo que costó, sin
  capítulos es 502 y el tope no llama a la IA). E2E `wrapped` **80** (+13,
  con un puente de mentira: sin puente no hay botón; "Escribirlo con la IA"
  de 44 px; "Escribiendo…"; el título, los capítulos, el cierre, lo que costó
  y el foco en el título; al puente solo cifras, con tu token y latidos; "Ver
  el de Manolo" y volver; compartirlo; al abrir de nuevo, el de la IA sin otro
  pedido; si falla, el aviso y queda el de Manolo). Lighthouse:
  accesibilidad **100** en el libro con el botón de la IA, escrito por la IA
  y con el error, en oscuro y en claro. Puente versión 12, instalado.
- 2026-12-07 («Tu año» como un Wrapped, D-173): `npm test` → **906**
  (nueva `wrapped-motor` **8**: las adivinanzas —3 enteras, de 15 a 30 %,
  nunca iguales, la verdadera en cualquier lugar, siempre las mismas, sin 0
  con números chicos—, lo de cada día en cada área, lo primero y tu mejor
  día, las 7 etiquetas de "tu relación", las rarezas, tu tipo —con "y 3
  más"—, los recibos y la máquina del tiempo; `resumen-anio` **9** (+2: las
  historias del Wrapped —adivinanzas hasta 4, cartas, recibos, el calendario
  de lo primero y del mejor día, la máquina del tiempo con "a esta altura"—
  y Perfumes, Inversiones y Scalping); `resumen-imagen` **6** (+2: la carta
  con su foto o su ícono, el nombre largo con "…", el recibo de gastos solo
  con %, el de km con "y 3 más", tu relación, el libro con letra de libro,
  la máquina sin filas de dinero, tu mejor día; la imagen del año con tu
  tipo). E2E nueva `wrapped` **67** (un año entero sembrado en todas las
  áreas, con 2025): 33 historias, todas las áreas, de 3 a 4 adivinanzas,
  nada se sale, 44 px, contraste en claro y a 320 px; avanza sola, Pausa
  (la barra quieta y "En pausa"), la tecla P, mantener apretado, deslizar;
  adivinar (acertar con confeti, fallar, "Saltar", no avanza hasta
  contestar); la carta con la foto del teléfono, darla vuelta (la rareza,
  aria-hidden, aria-pressed) y su imagen 1080 × 1920 con el frasco; el
  recibo de gastos con montos en pantalla y la imagen solo con %; "menos
  movimiento" (sin Pausa, la barra llena, no avanza). `resumenes` (ahora con
  "menos movimiento" y "Saltar" en las adivinanzas), bien. Lighthouse:
  accesibilidad **100** en 17 historias (pregunta, acierto, carta de frente
  y de vuelta, recibos, tu relación, el libro, la máquina, tu tipo, el
  cierre), en oscuro y en claro.
- 2026-12-05 (Perfumes: los parecidos, D-172): `npm test` → **894**
  (`perfumes-motor` +1: los parecidos —nombre, marca y frase; sin repetir;
  hasta 5—, los de antes solo con el nombre, si están en tus listas —la
  marca más larga, con la marca en el nombre, este mismo no—, `rellenar` y
  buscar; `puente-logica`: el esquema estricto con `similares` y la
  limpieza —sin el mismo ni repetidos, y los nombres para la app de antes).
  El Worker: **15**. E2E `perfumes`: **187** (+6: "Se parece a: …" en el
  formulario; guarda `similares`; la sección "Perfumes parecidos" con nombre,
  marca y frase; "Lo tienes ›" lleva a su ficha; 44 px; uno buscado antes,
  solo con los nombres; contraste en oscuro y en claro). `tema-claro`, bien.
  Puente versión 11, instalado.
- 2026-12-04 (Perfumes: la foto del frasco, D-171): `npm test` → **893**
  (`puente-logica` +1: una nota o una noticia de Fragrantica no es ficha; la
  ficha de este perfume —marca, cada palabra del nombre, la misma
  concentración gana, otra no—, con "N°5", "Sauvage Elixir" y tildes; las
  fuentes sin fichas de otros perfumes; la imagen principal de una página;
  el esquema de mirar la foto). El Worker: **15** (+1: la de Fragrantica no
  pasa y sigue con la de Parfumo; ninguna pasa → sin foto; sin ficha de este
  perfume no pide fotos de otros; si mirar la foto falla, no insiste; el
  costo suma lo de mirarla). E2E `perfumes`: **181** (+7: ya tenía foto → se
  ofrece y la suya se queda; cancelar borra la ofrecida; "Usar esta foto" la
  pone y al guardar se borra la de antes; sin foto segura lo dice; la foto
  de la tarjeta, vertical 3:4; una PNG transparente queda sobre blanco).
  `lugares`, `ropa`, `respaldo` (las fotos de siempre, sobre oscuro) y
  `tema-claro`, bien. Puente versión 10, instalado.
- 2026-12-04 (Perfumes: sus datos de internet, D-170): `npm test` → **892**
  (`perfumes-motor` **21**, +4: la respuesta del puente con las listas de
  Manolo —familias, notas sin repetir, la reseña con el link de su fuente—,
  "¿es el mismo perfume?" —una letra mal sí, un nombre tuyo no— y
  `rellenar` —solo lo vacío, las notas por piso, lo de la comunidad
  siempre—; `puente-logica` +5: las listas iguales a las de la app, el
  esquema estricto, la entrada, las búsquedas de ahora y las de antes, la
  limpieza, las fuentes y la foto de Fragrantica). El Worker con fetch de
  mentira (`cd puente && npm run prueba`): **14** (+3: todo el camino —costo
  0,13, herramientas, estricta, `tool_choice: auto`, esfuerzo bajo, a la IA
  solo el perfume, la foto con cara de navegador—; la pausa, no encontrado,
  sin ficha, sin nombre y sin foto; si el modelo no conoce las búsquedas de
  ahora, las de antes una sola vez, y sin crédito no reintenta). E2E `perfumes`: **174** (+51, con un
  puente de mentira): sin puente o con el de antes no hay botón; sin nombre
  avisa; "Buscando…"; al puente solo le llega el nombre (con el token y
  latidos); llena nombre, marca, concentración, notas, familias, clima,
  ocasiones y la foto, y lo que marcaste se queda; dice qué llenó y cuánto
  costó; guarda la reseña de la comunidad y lo demás; la foto queda con su
  perfume; la ficha "Lo que dice la comunidad" (links aparte, 44 px); desde
  la ficha de uno tuyo solo llena lo vacío y cancelar no guarda nada (y borra
  la foto); no lo encontró (con lo que costó); sin internet; contraste en
  oscuro y en claro, 320 px. `ropa`, `ropa-conectar`, `respaldo`,
  `sin-internet` y `tema-claro`, bien. Lighthouse: accesibilidad **100** en
  las 5 pantallas de Perfumes con lo de la comunidad. El puente versión 9,
  instalado; la búsqueda de verdad (cuesta unos centavos) la hace el dueño
  desde el iPhone.
- 2026-12-03 (Perfumes, D-169): `npm test` → **883** (nueva
  `perfumes-motor` **17**: normalizar y revisar, la nota —el olor pesa 3—,
  cuándo usarlo por sus familias —lo que más se repite—, las familias por
  las notas, los usos —horas, rociadas, cumplidos—, cuánto queda, buscar sin
  tildes, filtrar —también el clima de sus familias—, ordenar, el resumen, tu
  gusto y "va con tu gusto", ¿qué me pongo hoy? —clima, momento, ocasión,
  rotación y el orden de los porqué— y tus números; `respaldo-motor` +1:
  perfumes, el diario y sus fotos). E2E nueva `perfumes` (**123**): la tarjeta
  de Inicio y la barra; agregar uno que tienes con foto, notas con coma y sin
  repetir, las familias por sus notas, calificar ahí mismo; Finanzas de verdad
  en Higiene y fragancias (y si cierras, nada); la ficha (nota, pirámide,
  cuánto queda, me lo puse hoy, cómo te fue, tu propia nota, nivel, favorito,
  editar quitando una calificación, ya no lo tengo → a lo que quieres y
  Deshacer, borrar y Deshacer con la foto); lo que quieres (va con tu gusto,
  lo compré → Finanzas) y lo que probaste; la colección (formatos, familia,
  clima, favoritos, buscar por nota y en otras listas, olvidados, probados);
  Hoy (La Paz templado, Santa Cruz calor, una cita de noche, me lo pongo, el
  diario: cambiar, borrar y Deshacer, anotar ayer); Tus números; la copia de
  seguridad con la foto (bajar y restaurar en un teléfono nuevo); 44 px,
  contraste en oscuro y en claro, 320 px y la compu. Lighthouse:
  accesibilidad **100** en las 5 pantallas (Colección, ficha, Hoy, Quiero y
  Números). Las demás 59 suites, bien (`mi-dia` y `sin-internet` cuentan 13
  tarjetas en Inicio; `respaldo`, el texto con "perfumes"; `tema-claro` suma
  Perfumes y Hoy).
- 2026-11-26 (Pinterest desde el puente, D-168): la prueba autorizada por el
  dueño, desde Cloudflare: sin `User-Agent` de navegador, 403 en el RSS, el
  perfil y oEmbed; con él, 200; tras el arreglo, 24 pines en cada uno de dos
  tableros públicos, un pin con imagen, una imagen y el link corto, bien.
  Puente: **11** del Worker (su Pinterest de mentira ahora contesta 403 sin
  `User-Agent`: con el código de antes, 4 fallaban) y **24** de su lógica y
  de Pinterest (nueva: el RSS con los códigos de pin de 55 letras). La app no
  cambió.
- 2026-11-25 (Tarjetas: avance de efectivo, D-167): `npm test` → **864** (en
  `finanzas-tarjetas`: el % —se valida, se guarda, se redondea—, la comisión,
  el gasto de la comisión, Débito sube y la tarjeta debe lo sacado + la
  comisión, a Efectivo, en lo que pagas y en el detalle). E2E nueva
  `tarjetas-avance` (**34**): desde un gasto con la tarjeta ("Es un avance de
  efectivo"), la comisión al escribir, se guarda unido a su comisión, el
  aviso, Débito y la tarjeta, la lista, abrirlo, borrarlo y Deshacer, lo que
  pagas y el detalle ("Avances de efectivo"), desde la tarjeta y desde
  Transferencia (solo a Efectivo o Débito; sin %, sin comisión), el % en el
  formulario; 375 px en oscuro y en claro. Bien también: `tarjetas-cargos`
  (95), `tarjetas`, `finanzas-diario`, `mi-dia`, `inversiones`, `hojas`,
  `regresion`, `respaldo`, `resumenes`, `sin-internet`, `sw-instala`,
  `tema-claro`, `pantalla`, `fase1`, `emojis`, `scalping` y `lugares`.
- 2026-11-25 (Tarjetas: de qué sale lo que pagas y el día de corte, D-166):
  `npm test` → **862** (en `finanzas-tarjetas`: el corte —el último antes del
  día de pago, meses cortos, cruza el año—, se guarda, lo del extracto y lo de
  después del corte, el seguro con la fecha del corte, al día; de qué sale sin
  corte). E2E `tarjetas-cargos` → **95** (nuevo: tocar el recuadro o la
  tarjeta abre el detalle —gastos, seguros por anotar, ya pagaste, total—,
  tocar un gasto lo abre, la ×; al día con lo de después; desde Movimientos
  con "Ver tus tarjetas"; con corte: el extracto del 20 nov, el extracto
  anterior, la cena después del corte, el formulario —"Día de corte"—, sin y
  con corte, pagar con el seguro en la fecha del corte; en claro). Bien
  también: `tarjetas`, `finanzas-diario`, `mi-dia`, `inversiones`, `hojas`,
  `regresion`, `respaldo`, `resumenes`, `sin-internet`, `sw-instala`,
  `tema-claro`, `pantalla`, `fase1`, `emojis`, `scalping` y `lugares`.
- 2026-11-25 (Finanzas: seguros y mantenimiento de las tarjetas, D-165):
  `npm test` → **858** (en `finanzas-tarjetas`: los cargos se guardan y se
  validan, lo que pagas —lo que debes + seguros y mantenimiento, saldo a
  favor, sin gastos—, al pagar se anotan y la tarjeta queda al día, lo nuevo
  va al pago siguiente, la categoría; en `mi-dia`: el pago completo con
  seguros). E2E nueva `tarjetas-cargos` (**61**, reemplaza a
  `tarjetas-minimo`): "Para no pagar intereses" en cada tarjeta (sin pago
  mínimo), anotar los seguros (errores, agregar y quitar filas, el total, el
  aviso del pago mínimo de antes), "Pagar todo" con la fila "Sumar seguros y
  mantenimiento" (apagarla baja el monto), los gastos que se anotan, "Este mes
  ya pagaste todo", lo nuevo al pago siguiente, Resumen, Atención, Análisis y
  Mi día; 375 px en oscuro y en claro. `tarjetas` (**56**) al día. Bien
  también: `finanzas-diario`, `mi-dia`, `inversiones`, `hojas`, `regresion`,
  `respaldo`, `resumenes`, `sin-internet`, `sw-instala`, `tema-claro`,
  `pantalla`, `fase1`, `emojis`, `scalping` y `lugares`.
- 2026-11-25 (Ropa: ideas de tu estilista en Inspiración, D-164): `npm test`
  → **856** (en `ropa-opinion-motor`: "Así lo usarías"; en `ropa-motor`: el
  color concuerda con lo que escribe la IA). Puente: **11** del Worker (nueva:
  por qué no se lee un tablero —no existe o es secreto, Pinterest no deja (403),
  contestó otra cosa, el link corto no abrió—) y **23** de su lógica y de
  Pinterest; instalado. E2E nueva `ropa-ideas` (**34**): las ideas arriba de
  Inspiración (sin lo que ya tienes, con su porqué, "Así lo usarías" con tu
  ropa y la nueva, outfits nuevos, "A mi lista" con Deshacer, "Ver ideas en
  Pinterest"), "Pedirle ideas nuevas" (mientras mira; lo mismo en Compras), sin
  repaso, sin la IA, el mensaje del tablero; 320 px en oscuro y en claro.
  `ropa-insp`, `ropa-opinion`, `ropa-compras`, `ropa-conectar`, `ropa`,
  `ropa-final` y `tema-claro` bien. Corrida completa: **51 de 53 suites** sin
  fallas (**4.407** comprobaciones). En `lectura-qa`, los dos tiempos de
  siempre con la máquina cargada («Biblia con 1.500 versículos» 3.423 ms;
  una pausa de 562 ms): es la máquina, como en D-163; el límite queda. En
  `ropa-numeros`, «en claro, las barras con su color de claro» leyó vacío
  mientras corrían otras pruebas a la vez; sola, dos veces, todo bien.
- 2026-11-25 (Ropa: tus favoritos, D-163): `npm test` → **854** (en
  `ropa-outfit-motor`: tus favoritos pesan una vez y media). E2E nueva
  `ropa-favoritos` (**56**): "Tus favoritos" (sin ninguno, cómo se suman; antes
  de "Guardados", que ya no los repite); el corazón de cada opción (aviso,
  Deshacer, tocarlo otra vez); en grande (una opción, un guardado, un día), se
  prende ahí mismo; "Quitar de guardados" solo si está guardado; "Me lo pongo
  hoy" desde un favorito; "No me gusta" lo saca; "A favoritos" en Armar el mío
  (con su nombre) y editar un favorito (el nuevo es el favorito; Deshacer); el
  corazón en tu estilista y tus favoritos primero para la IA; 320 px en oscuro
  y en claro (corazones de 44 px, cada botón con su texto adentro).
  `ropa-outfits` (89) bien. Corrida completa: **51 de 52 suites** sin fallas
  (**4.375** comprobaciones); en `lectura-qa`, «Biblia con 1.500 versículos»
  dio 2.156 ms (límite 1,5 s). Sola dio 1.586–3.477 ms y la versión de antes
  de los favoritos, medida lado a lado, 2.437–3.976 ms: es la máquina de hoy,
  no el cambio (como en D-149/D-156); el límite queda como está.
- 2026-11-25 (Ropa, nivel 2, fase 6, D-162: la revisión final de tu
  estilista): `npm test` → **853**; el puente: **10** pruebas del Worker
  (nueva: los latidos —contesta enseguida, late mientras la IA piensa y al
  final el JSON; los errores, adentro; sin `?latidos`, como antes—) y **18** de
  su lógica; instalado (versión 7). E2E: `ropa-estilista` con un puente de
  mentira como el 7 (latidos, errores adentro; **114**), `ropa-outfits` (en
  grande, "Se parece a tu inspiración" lleva al pin; **89**); las demás con
  puentes de mentira como el de antes (la app nueva anda con los dos). Las
  **51 suites** de `scripts/e2e/` sin fallas (**4.320** comprobaciones).
  Lighthouse (`scratchpad/lh/correr11.mjs`, fuera del repo) de las 13
  pantallas nuevas de tu estilista en oscuro y en claro: **100** en
  accesibilidad y en buenas prácticas en las 26 (antes: 98 en una opción en
  grande —un link "#…" que Lighthouse tomaba por un link para saltar— y 99 en
  Armar el mío —las fotos con su nombre al lado—).
- 2026-11-24 (Ropa, nivel 2, fase 5, D-161: tu estilista, conectado con
  Outfits, Compras e Inicio): `npm test` → **853** (el aviso del día: el clima
  y la ocasión, lo que ya tienes, compraste, ya no quieres u ocultaste; lo que
  te armó hoy y en palabras). E2E nueva `ropa-conectar` (**74**, con un
  puente de mentira que solo contesta `/quien`): el aviso de hoy y de mañana,
  la ✕ con Deshacer, "Ya está en tu lista", lo que ya tienes no sale, sin
  aviso combinando una prenda, sale igual sin el puente; "Hoy te armó…" con el
  link a esa conversación; "Para mañana" con Deshacer (nuevo y ya guardado);
  en Compras, "Tu estilista también lo sugiere", "También está en 2 de tus
  pines" y "Te lo sugirió tu estilista"; Inicio (lo que te armó hoy, "¿Qué me
  pongo hoy?", sin internet, a la noche, sin el puente); 320 px en oscuro y
  en claro (las tarjetas de Inicio entran). Las **51 suites** de
  `scripts/e2e/` sin fallas (**4.317** comprobaciones).
- 2026-11-24 (Ropa, nivel 2, fase 4, D-160: lo que opina tu estilista y "¿Qué
  opinas?"): `npm test` → **851** (nuevo `ropa-opinion-motor`: lo que ve
  Manolo con sus números, tu ropa con las veces, tus pines en palabras, cada
  repaso guardado, el veredicto y cambiar una prenda). E2E nueva
  `ropa-opinion` (**56**, con un puente de mentira): pedir la opinión en
  Compras (y un error), lo que va al puente, lo guardado, cada parte del
  repaso, "A mi lista" y Pinterest, lo guardado sin la IA; "¿Qué opinas?" en
  Armar el mío ("Cambiar" con Deshacer, sin pagar dos veces, "Preguntarle otra
  vez") y desde un guardado; sin la IA no aparece; 320 px en oscuro y en claro.
  Las **50 suites** de `scripts/e2e/` sin fallas (**4.243** comprobaciones,
  con D-159).
- 2026-11-24 (D-159: tu estilista recuerda lo del día): `npm test` → **846**
  (en `puente-logica`, los outfits de antes con su número y su nombre y lo que
  viste hoy; en `ropa-estilista-motor`, `delDia`, `deHoy` y lo de antes con
  nombre). `ropa-estilista` → **113** (sigue la conversación de hoy; una de
  otro día, no; en una nueva igual sabe lo de hoy; le llegan las opciones de
  Outfits); `ropa-outfits` → **87** (al volver a hoy o a otra ocasión, siguen
  las opciones). Puente: 18 de la lógica y 9 del Worker (versión 6).
- 2026-11-24 (Ropa, nivel 2, fase 3, D-158: hablar con tu estilista):
  `npm test` → **844 pruebas** (nuevo `ropa-estilista-motor`: el título de
  cada conversación, los mensajes, cuándo está llena y lo que quedó sin
  respuesta, lo que va al puente, tu ropa con lo que está para lavar, el
  presupuesto, lo que recuerda de ti y "hoy", "ayer" o la fecha). E2E nueva
  `ropa-estilista` (**104**, con un puente de mentira): "Pídelo con tus
  palabras" en Outfits; lo que va al puente (tu ropa sin lo que ya no tienes ni
  tus notas, el clima de hoy y de mañana, lo que recuerda de ti, el
  presupuesto, lo hablado antes); los outfits revisados, "A mi lista", "Lo
  recordé" y "Olvidar"; Guardar, No me gusta y Me lo pongo con Deshacer; Ver en
  grande, Cambiar una prenda y Otra opción; un error y "Volver a preguntar";
  los ejemplos, Enter y el borrador; tus conversaciones y lo que recuerda de ti
  (con Deshacer en la misma hoja) y en Ajustes de Ropa; una conversación llena;
  sin internet, quien no es el dueño y sin el puente; 320 px en oscuro y en
  claro (nada se sale, todo se toca con el dedo y se lee bien). Las **49
  suites** de `scripts/e2e/` sin fallas (**4.175** comprobaciones).
- 2026-11-24 (Ropa, nivel 2, fase 2, D-157: el puente aprende a conversar y a
  opinar): `npm test` → **836 pruebas** (5 nuevas en `puente-logica`: los
  esquemas y las instrucciones —sin el nombre de la app ni correos—, las
  veces que te pusiste cada prenda, conversar —los últimos 10 mensajes que
  sirven, un bloque por mensaje, los outfits con tus ids y sin lo que está
  para lavar—, "¿Qué opinas?" —solo cambios posibles, de la misma parte— y el
  repaso —solo los números que mandó la app—). El puente entero (`cd puente
  && npm run prueba`, con fetch de mentira, sin gastar): **9** (2 nuevas:
  `/charla` con la ropa y el último mensaje en caché, esfuerzo medio, sin tus
  ids ni tus notas; `/opinar` y `/opinion` con su esfuerzo y sus 400). Sin
  pantallas nuevas: las suites de Ropa (`ropa`, `ropa-final`, `ropa-armar`,
  `ropa-outfits`, `ropa-compras`, `ropa-insp`, `ropa-numeros`,
  `ropa-corte`), `sin-internet`, `respaldo` y `regresion`, sin fallas.
  Arreglada en `ropa` la medición de la grilla en la compu, que fallaba a
  veces con la máquina ocupada: la lista se volvía a dibujar entre buscarla y
  medirla (`$eval` lo hace en dos pasos); ahora va en un solo `evaluate`. Para
  medir algo que se vuelve a dibujar, buscarlo y medirlo en el mismo paso.
- 2026-11-24 (Ropa, nivel 2, fase 1, D-156: ver en grande y armar el mío):
  `npm test` → **831 pruebas** (nuevo `ropa-armar-motor`). Las **48 suites**
  de `scripts/e2e/` sin fallas (4.071 comprobaciones; en la corrida
  completa, la Biblia de `lectura-qa` dio 1.567 ms con la máquina ocupada y,
  sola, 1.255 ms, bajo el límite de 1,5 s). Nueva `ropa-armar`
  (78: ver en grande una opción —tocando sus fotos o el botón; las de al lado,
  "Otra opción", "Guardar", el foco al cerrar, cada prenda a su ficha—, un
  guardado y lo de hoy; armar el mío —las partes, cambiar o sumar, los avisos
  con el clima del día, para lavar, los filtros, el orden de las capas, la
  barra fija al bajar, el borrador, Guardar, Me lo pongo, Para mañana y Empezar
  de cero, con Deshacer—; cambiar una prenda, editar y duplicar; sin internet;
  320 px en oscuro y en claro con el contraste). `ropa-outfits` lee las
  prendas de cada opción por `data-prenda`.
- 2026-11-24 (Ropa: corte, mangas, colores y mayúsculas, D-154; el puente
  instalado, D-153): `npm test` → **825 pruebas** (el corte, las mangas y las
  mayúsculas en `ropa-motor`; en `puente-logica`, las listas iguales a las de
  la app, el esquema con vacío y la limpieza según el grupo). Las **47
  suites** de `scripts/e2e/` sin fallas (3.993 comprobaciones; en la
  corrida completa, la medición de la Biblia de `lectura-qa` dio 1.686 ms con
  la máquina ocupada, y sola 1.325 ms, bajo el límite de 1,5 s). Nueva
  `ropa-corte` (69: el corte con su nombre según la prenda y el grupo, tocar
  otra vez para quitarlo, cambiar los colores, el principal, sin repetir y el
  foco, las mayúsculas al guardar, la ficha con "Cambiar los colores", buscar,
  la IA con un puente de mentira, una prenda de antes y 320 px en oscuro y en
  claro). El Worker del puente: 7 (versión 4). Ojo: para ver si algo está a la
  vista no basta el atributo `hidden` (un estilo puede ganarle): `ropa-corte`
  mira `getClientRects`.
- 2026-11-23 (Ropa, fase 7, D-152: revisión final): `npm test` → **823
  pruebas**; las **46 suites** de `scripts/e2e/` sin fallas sobre la versión
  final (3.924 comprobaciones). Nueva `ropa-final` (28: la IA sin internet con
  un puente de mentira y las 8 pantallas de Ropa a 320, 390 —oscuro y claro—
  y 1280 px, con el contraste de cada texto); `sin-internet` (13) suma Ropa
  en modo avión. El Worker del puente (`puente/`, `npm run prueba`): 7.
  Lighthouse 100 en 52 pantallas con Ropa llena (`scratchpad/lh/correr9.mjs`) y en
  12 con Ropa vacía (`correr10.mjs`).
- 2026-11-23 (Ropa, fase 6, D-151: Extras): `npm test` → **823 pruebas**
  (nuevo `ropa-numeros-motor`: lo que más te pones, lo que no te pones hace 3
  meses o más —también sin fecha—, tus colores por familia y el que más te
  pones, cuánto te sale cada uso y lo invertido; Ropa en `resumen-motor` —la
  semana; sin ropa no cambia nada— y en `resumen-anio` —tu prenda del año, el
  color, las compras y la diapositiva sin plata—). Suite nueva `ropa-numeros`
  (54 comprobaciones: las cifras, las listas y los colores iguales a las
  reglas, cada prenda a su ficha, cambia solo, la tarjeta de Inicio —hoy, el
  outfit para hoy, nada—, Ropa en "Tu semana" y en "Tu año" con "Compartir",
  sin ropa, sin precios, 320 px, el contraste en oscuro y en claro, la compu)
  y 13 suites cercanas sin fallas (resumenes, ropa, ropa-insp, ropa-outfits,
  ropa-compras, tema-claro, mi-dia, sin-internet, regresion, pantalla,
  respaldo, hojas y sw-instala: 742 comprobaciones). Lighthouse
  (`scratchpad/lh/correr9.mjs`): 100 en accesibilidad y buenas prácticas en
  52 pantallas. `scripts/e2e/comun.js` ahora exporta `auditarContraste`
  (el contraste de `tema-claro.js`, para cualquier suite). Ojo: con el reloj
  fijo, justo al abrir, el primer `$eval` de Playwright a veces lee la página
  sin estilos (vacíos); `ropa-numeros` espera a que los lea.
- 2026-11-23 (Ropa, fase 5, D-150: Compras): `npm test` → **818 pruebas**
  (nuevo `ropa-compras-motor`: qué te falta —cada pin una vez, desde 2, sin
  accesorios ni lo que quitaste, lo que ya tienes no; de otro color sí—,
  cuántos outfits nuevos te daría, "van juntas", qué no comprar, el gasto del
  mes, el presupuesto y la lista de deseos). Suite nueva `ropa-compras` (50
  comprobaciones: qué te falta con sus pines, los outfits nuevos iguales a
  las reglas, "Ver opciones en Pinterest", "A mi lista" con Deshacer, "Ya no
  lo quiero", el presupuesto —"1.000"—, "Lo compré" sin foto y con foto, ya
  no te falta, te pasaste, qué no comprar, desde un pin, sin inspiraciones,
  320 px, claro, la compu y la copia de seguridad) y 11 suites cercanas sin
  fallas (ropa, ropa-insp, ropa-outfits, respaldo, regresion, tema-claro,
  pantalla, sin-internet, mi-dia, hojas y sw-instala: 569 comprobaciones).
  Lighthouse (`scratchpad/lh/correr8.mjs`): 100 en accesibilidad y buenas
  prácticas en 46 pantallas de Ropa.
- 2026-11-23 (Ropa, fase 4, D-149: Outfits): `npm test` → **813
  pruebas** (nuevos `ropa-clima`: el pronóstico real de La Paz y Santa Cruz del
  2026-11-23 —capas y sol; calor, lluvia, viento y tormenta—, frío, nieve,
  friolento y caluroso, el buscador de ciudades y la hora de la ciudad; y
  `ropa-outfit-motor`: 3 opciones distintas con abrigo o liviano según el día,
  sin lo de lavar, el trabajo y la noche, "¿Con qué combino esto?", lo que
  aprende —con tope, por ocasión— y lo que no vuelve, la ropa de verano que no
  sale con frío, el jean a 30 °C, repetir zapatos y abrigo, tus ocasiones, tu
  estilo de Pinterest y revisar lo que contesta la IA; `parecidaA` en
  `ropa-insp-motor`; outfits en `puente-logica`). El Worker entero (7). Suite
  nueva `ropa-outfits` (84 comprobaciones, con Open-Meteo y el puente de
  mentira: La Paz y Santa Cruz, cambiar de ciudad, friolento, hoy y mañana, las
  ocasiones y una tuya, "Otra opción", "No me gusta", "Guardar", "Me lo pongo",
  la inspiración parecida, el calendario, combinar, sin clima, el clima de hace
  un rato, la IA con su reserva y si falla, un puente viejo, 320 px, claro, la
  compu y la copia de seguridad) y 10 suites cercanas sin fallas (ropa,
  ropa-insp, respaldo, regresion, tema-claro, pantalla, sin-internet, mi-dia,
  hojas y sw-instala: 485 comprobaciones). Lighthouse
  (`scratchpad/lh/correr7.mjs`): 100 en accesibilidad y buenas prácticas en 38
  pantallas de Ropa.
- 2026-11-23 (Ropa, fase 3, D-148: Inspiración): `npm test` → **795
  pruebas** (nuevos `puente-pinterest`: links de pin, tablero y `pin.it`, el
  link corto sin salir de Pinterest, el RSS de un tablero —también el real
  bajado el 2026-11-22—, oEmbed y las imágenes que el puente acepta; y
  `ropa-insp-motor`: normalizar, qué tan parecida es una prenda, el look sin
  IA, "Mi estilo" sin IA y lo que se manda a la IA; en `puente-logica`, los
  esquemas, instrucciones y limpieza de inspiración, look y estilo). El
  Worker entero con fetch de mentira: `cd puente && npm install && npm run
  prueba` (6). Suite nueva `ropa-insp` (107 comprobaciones: sin puente,
  con un puente de mentira que contesta como Pinterest y la IA, a 390 y 320
  px, en claro, sin la clave de la IA, la compu y la copia de seguridad) y
  `ropa` (159, con el "+" de la barra); y 12 suites cercanas sin
  fallas (respaldo, regresion, pantalla, tema-claro, sin-internet, lugares,
  hojas, sw-instala, fase1, mi-dia, bici y running: 554 comprobaciones). Lighthouse
  (`scratchpad/lh/correr6.mjs`): 100 en accesibilidad y buenas prácticas en
  24 pantallas de Ropa.
- 2026-11-22 (Ropa, fase 2, D-147: la IA, lista para conectar): `npm test` →
  **778 pruebas** (nuevo `puente-logica`: el token de Firebase firmado con
  una llave hecha en la prueba —el bueno pasa; vencido, de otro proyecto,
  con otra llave, sin firma o con el usuario cambiado, no—, usuarios, CORS,
  costo, mes de Bolivia, tope, esquema e instrucciones, limpiar lo que
  contesta la IA y la foto; y que sus listas sean las de la app). Suite
  `ropa` con la fase 2 (159 comprobaciones en total) con un puente de
  mentira (rutas de Playwright, opción nueva `rutas` de `abrir`): sin puente,
  conectada con gasto y tope, agregar con la IA (esperar, la siguiente ya
  mirada, varias prendas), la IA no puede (tope), "Llenar a mano", "Describir
  con IA" en la ficha, las que cargaste antes (solo lo que falta) y quien no
  es el dueño. Lighthouse (`scratchpad/lh/correr5.mjs`, con un puente de
  mentira en su servidor): 100 en accesibilidad y buenas prácticas en las 12
  pantallas de Ropa.
- 2026-11-22 (Ropa, fase 1, D-146): `npm test` → **771 pruebas**. Nuevo
  `ropa-motor` (el color de una foto sin contar el fondo, el nombre que
  concuerda, normalizar, revisar, usos, costo por uso, buscar, filtrar,
  ordenar) y la copia con las fotos de Ropa en `respaldo-motor`. Nueva suite
  de pantalla `ropa` (126 comprobaciones): Inicio, vacío, dos fotos de
  una vez con su color, errores, sin foto y "Otro", grupos, filtros, buscar,
  ordenar, la ficha (me la puse hoy, para lavar, editar con precio, ya no la
  tengo y volver, borrar con Deshacer), las fotos en el teléfono, la copia y
  restaurarla en un teléfono nuevo; 390 y 320 px y la compu. `lugares`,
  `respaldo` y `regresion` bien. Lighthouse (`scratchpad/lh/correr5.mjs`):
  100 en accesibilidad y buenas prácticas en las 8 pantallas (oscuro y
  claro).
- 2026-11-16 (Tu semana, Tu año y Bici: control final, D-144): `npm test`
  → **759 pruebas**; pruebas de pantalla: 39 de 40 grupos bien
  y 3.437 comprobaciones (solo falla la medida de tiempo de la
  Biblia en `lectura-qa`, 1,7 s contra 1,5 s: el entorno, igual sin estos
  cambios). La suite `bici` suma: la rodada que importes después de
  crear un segmento de bici se suma sola a su tabla (fallaba antes del
  arreglo). Lighthouse (`scratchpad/lh/correr4.mjs`, fuera del repo): 100
  en accesibilidad en las 16 pantallas (8 en oscuro y 8 en claro); buenas
  prácticas 100 salvo "Tu semana" abierta de entrada (96 por los pedidos de
  afuera que este entorno no deja salir). "Tu semana" se arma en ~8 ms y
  "Tu año" en ~25 ms con 3 años de datos.
- 2026-11-16 (Bici, fase 7, D-143): `npm test` → **759 pruebas**.
  En `bici-analisis`: los km de cada bici, la predeterminada, el
  mantenimiento (desde que la agregaste, "Hecho hoy", cada cuánto, el
  service por km o por tiempo) y los avisos. Suite `bici` con la fase 7
  (agregar una bici, ponérsela a las rodadas sin bici, el aviso arriba del
  feed, "Hecho hoy", cada cuánto, otra bici elegida con Editar, anotar a
  mano con la predeterminada, retirar y volver, un segmento de bici creado
  desde una rodada y buscado en las demás, su página con la velocidad, la
  pestaña de Bici y no en la de Running; 390 y 320 px).
- 2026-11-16 (Bici, fase 6, D-142): `npm test` → **757 pruebas**.
  En `bici-analisis`: los récords de una rodada vieja salen de su ruta
  (igual que al importar, ±5 s), cuáles faltan por calcular y la
  evolución. Suite `bici` con la fase 6 (totales con la velocidad, racha,
  metas, diario, récords sueltos, mejores tiempos con top 3 y evolución,
  Eddington, los récords de la rodada vieja se guardan solos, mapa de
  calor, Ajustes de Bici con sus metas y el engranaje; 390 y 320 px).
  Revisión completa: 39 de 40 (solo `lectura-qa` Biblia, el entorno).
- 2026-11-16 (Bici, fase 5, D-141): `npm test` → **755 pruebas**.
  Nuevo `bici-analisis` (velocidad, filtros, récords de bici al importar
  aparte de los de correr, medallas, récords sueltos, Eddington, el resumen
  inteligente, Inicio). Nueva suite de pantalla `bici` (40 suites): el
  feed, filtros, la barra con el "+", anotar a mano, Inicio, el detalle con
  lo de bici y la barra de Bici, Progreso con el resumen semanal, de a 20,
  sin rodadas, 390 y 320 px y la compu. `running` y `regresion` miran la
  pantalla nueva de Bici (el resumen semanal en Progreso; anotar a mano
  desde el "+"); `run-feed` mira solo la hoja del "+" de Running (la de
  Bici usa las mismas clases). Revisión completa: 38 de 40 a la primera
  (`run-feed` por eso; `lectura-qa` Biblia 1,9 s, el entorno).
- 2026-11-16 (Resúmenes, fase 4, D-140): `npm test` → **748
  pruebas**. En `resumen-imagen`: cada diapositiva del año se comparte como
  se ve, todo dentro de la imagen y sin montos; la imagen final con lo
  destacado, sin Finanzas ni dinero. Suite `resumenes` con la fase 4 (la
  tarjeta en diciembre y enero y no en noviembre, todas las diapositivas
  sin salirse a lo ancho y con el principio a la vista, compartir una y el
  año, «Verlo otra vez», tocar para avanzar y volver, el Wrapped de
  Hábitos, «Ahora no», el menú ☰ y el foco, sin datos; 390 × 844 y 320 ×
  568). Revisión completa: 38 de 39; solo `lectura-qa` «Biblia con 1.500
  versículos» (2,4 s en este entorno; ver la fase 3: también la versión
  anterior tarda eso aquí).
- 2026-11-16 (Resúmenes, fase 3, D-139): `npm test` → **745
  pruebas**. Nuevo `resumen-anio` (años con datos, el año en curso hasta
  hoy, cada sección con sus récords y su mejor mes, equivalencias, el año
  en números, contra el año anterior a la misma altura, lo destacado sin
  dinero, con el Wrapped de Hábitos y "Tu año en libros"). Suite
  `resumenes` con la fase 3 (el contenido con los datos de la app).
  Revisión completa: 37 de 39 a la primera. `resumenes` «Compartir mi
  semana» esperaba la imagen 5 s y con la máquina ocupada tardó más (ahora
  hasta 15 s; sola pasa). `lectura-qa` «Biblia con 1.500 versículos»: en
  este entorno hoy da 1,6–2,4 s, igual con la versión anterior medida lado
  a lado (1,8 y 2,4 s contra 1,8 y 1,6 s): es la máquina, no los
  resúmenes ("Tu semana" se arma en ~8 ms y "Tu año" en ~25 ms con 3 años
  de datos).
- 2026-11-16 (Resúmenes, fase 2, D-138): `npm test` → **740
  pruebas**. Nuevo `resumen-imagen` (la imagen de la semana sin dinero, solo
  lo que mejoró, todo dentro). Suite `resumenes` con la fase 2 (la tarjeta
  de Inicio el lunes, la pantalla, ‹ ›, compartir, «Listo», el menú; el
  miércoles sin tarjeta; sin datos; 390 y 320 px). La revisión completa
  encontró dos cosas: en la compu «Tu semana» se colaba en la barra de
  arriba (ya no: va al pie de Inicio) y, los lunes y martes, la tarjeta se
  recalculaba al abrir cualquier sección (ahora solo con Inicio a la
  vista; `lectura-qa` Biblia con 1.500 versículos volvió a 1,3–1,5 s).
  `respaldo` busca su botón por sí mismo (en el menú ☰ hay otros extra).
- 2026-11-16 (Resúmenes, fase 1, D-137): `npm test` → **738 pruebas**.
  Nuevo `resumen-motor` (cifras de cada sección, la semana contra la
  anterior y tu promedio, a mitad de semana, lo mejor, lo que se quedó
  atrás, la sugerencia, hábitos "X veces por semana", formatos). Nueva
  suite de pantalla `resumenes` (los datos de las 10 secciones llegan al
  motor; Finanzas sin transferencias ni excluidos): ahora son 39 suites.
  `run-feed` «se cargan 20 más solas» fallaba a veces: al abrir, la base
  de datos de prueba avisa a todas las pantallas con cada cosa que se
  guarda, la lista de carreras se vuelve a dibujar varias veces y la
  prueba bajaba con el botón «Ver más» ya reemplazado (en la app real no
  pasa: cada colección avisa solo lo suyo). Ahora la prueba reintenta.
- 2026-11-16 (Libros nivel 3, control final, D-135): `npm test` → **732
  pruebas**; las 38 pruebas de pantalla pasan (3161 comprobaciones);
  Lighthouse de las pantallas nuevas de Libros en oscuro y en claro: 100 en accesibilidad y en buenas prácticas en las 12 pantallas
  (`scratchpad/lh/correr3.mjs`, fuera del repo). La medición "Biblia con
  1.500 versículos < 1,5 s" de `lectura-qa` está al borde en este entorno:
  si falla, repetirla sola.
- 2026-11-16 (Libros nivel 3, fase 6, D-134): `npm test` → **732
  pruebas**. Nuevo `libros-recomendar` (de qué libros se parte, los mismos
  temas sin cuentos infantiles ni el mismo autor, uno por autor, títulos en
  inglés no, intercalar sin repetir ni lo que tienes ni lo descartado) y en
  `libros-siguiente` (del mismo autor o temas que uno que te gustó). E2E
  `libros-n3` con la fase 6 (la sección con 2 y "Ver las 12", sus razones,
  sin lo que tienes, "✕", "＋ Quiero leer" abre Agregar libro lleno, al
  volver sin pedir nada; "¿Qué leo después?" con lo que te gustó; 390 y 320
  px). Las pruebas de pantalla ya no salen a internet a buscar libros
  (`scripts/e2e/comun.js`).
- 2026-11-16 (Libros nivel 3, fase 5, D-133): `npm test` → **727
  pruebas**. Nuevo `libros-completar` (qué libros revisar, el título en
  español con el tuyo como original, solo se suma lo que falta, con otro
  autor o un resumen no, las páginas de la edición en español más común y
  nunca la mediana de todos los idiomas). E2E `libros-n3` con la fase 5 (la
  tarjeta con cuántos, revisa de a uno, propuestas, "Usar los 2 seguros",
  lo tuyo no cambia, "Deshacer", "Dejar como está", no encontrado, sin
  internet, lo que dejaste no vuelve; 390 y 320 px).
- 2026-11-16 (Libros nivel 3, fase 4, D-132): `npm test` → **722
  pruebas**. Más en `libros-fuentes` (temas en español, "sport" no es
  "transport", "De qué trata" de Wikipedia sin la serie ni la película,
  Open Library solo en español, Google Books de extra, limpiar el texto).
  E2E `libros-n3` con la fase 4 (temas en la ficha, tocar uno filtra la
  lista, "De qué trata" con fuente y "Ver más", Google Books cuando no hay
  Wikipedia, la segunda vez sin pedir nada, temas al agregar, páginas por
  género; 390 y 320 px).
- 2026-11-16 (Libros nivel 3, fase 3, D-131): `npm test` → **719
  pruebas**. Más en `libros-fuentes` (el autor por su nombre, su ficha, su
  Wikipedia emparejada por Wikidata y sin homónimos, sus libros más leídos
  sin los que ya tienes; respuestas reales). E2E `libros-n3` con la fase 3
  (tocar el autor, quién es, foto y resumen, tus libros de él, sus libros
  más leídos, «＋ Quiero leer», la segunda vez sin pedir nada, sin
  internet; 390 y 320 px).
- 2026-11-16 (Libros nivel 3, fase 2, D-130): `npm test` → **716
  pruebas**. Más en `libros-fuentes` (ediciones reales: páginas,
  editorial, año, tapa; grupos por largo; la recomendada; ISBN exacto; sin
  ediciones en español), `libros-progreso` (páginas por día para una fecha
  y las tres sugerencias) y `libros-motor` (la edición y `metaFin`). E2E
  `libros-n3` con la fase 2 (elegir edición, la portada la sigue, a mano
  mandan las tuyas, guardar y ver en la ficha, ISBN exacto, «Ver más», sin
  internet, «¿Para cuándo lo quieres terminar?», no menos páginas que la
  página en la que vas; 390 y 320 px). `libros-progreso` y `lectura-n2`
  no piden ediciones (las cortan).
- 2026-11-16 (Libros nivel 3, fase 1, D-129): `npm test` → **711
  pruebas**. Nueva: `libros-fuentes` (título en español, el libro de
  verdad primero, resúmenes al final, sin repetidos, autor en nuestro
  alfabeto, buscar por autor, ISBN; con respuestas reales de Open Library
  en `tests/fixtures/libros/`). E2E nueva: `libros-n3` (buscar, elegir y
  guardar con título original y autor, cambiar el autor a mano, por autor,
  autor en otro alfabeto, ISBN; 390, 320 y 1280 px). `libros-progreso`: el
  resultado dice ediciones en vez de páginas.
- 2026-11-16 (control final de las mejoras sin servidor): `npm test` →
  **702 pruebas**; las 37 suites de `scripts/e2e/` en verde con la app
  empaquetada (2.908 comprobaciones, 0 fallas); Lighthouse 100 / 100 en las
  pantallas nuevas, en oscuro y en claro (ver "Resultado del control
  final" abajo).
- 2026-11-16 (la app abre más rápido, D-127): `npm test` → **702
  pruebas**. Nueva: `paquete` (paquetes al día, la lista sin repetidos y
  sin módulos sueltos en index.html, el orden de los estilos, el modo
  claro se sigue generando de cada estilo, Firebase antes, cada módulo
  válido, un error en uno no frena a los demás, el service worker ve los
  datos dentro del paquete). `sin-internet` revisa que se guarden los
  paquetes y que la búsqueda de la Biblia arranque en modo avión (sin el
  arreglo, falla: probado); `sw-instala`, que se guarden los paquetes.
  Regresión con la app empaquetada: las 37 suites en verde. **Después de
  cambiar cualquier .js o .css de la app: `npm run listo`** (paquete +
  tema + sw). Un módulo nuevo se agrega en `js/paquete.json`.
- 2026-11-16 (modo claro, D-126): `npm test` → **694 pruebas**. Nueva:
  `tema-claro` (colores, cómo se aclara cada uso, :where(), leer CSS, que
  `css/tema-claro.css` esté al día y cargue al final). E2E nueva:
  `tema-claro` (elegir la apariencia, que quede guardada, automático sigue
  al teléfono, y contraste de cada texto visible en 19 pantallas y 6 hojas).
  Las E2E corren con el teléfono en oscuro (`comun.js · esquema`).
  **Después de cambiar cualquier CSS: `npm run tema` y después `npm run
  sw`** (si no, falla `tests/tema-claro.test.js`). Regresión: las 37
  suites en verde. De paso, dos pruebas que fallaban a veces (también
  antes) leen de forma más robusta: `run-progreso` (los totales pedazo por
  pedazo: innerText a veces juntaba "Tiempo1 h") y `run-feed` (espera las
  20 carreras siguientes en vez de 600 ms fijos).
- 2026-11-16 (rutinas del gimnasio desde el entreno, D-125): `npm test` →
  **683 pruebas**. Nueva: `rutina-desde-entreno` (cambios de hoy, aplicar
  solo lo elegido, orden, dos veces el mismo ejercicio, cardio e
  isométricos, entreno libre como rutina). E2E nueva: `rutina-entreno`
  (entreno con cambios › elegir › guardar › deshacer, entreno libre ›
  rutina nueva, el editor pregunta antes de perder cambios).
- 2026-11-16 (rutinas de Running desde la app, D-124): `npm test` → **675
  pruebas**. Nueva: `rutina-running-editor` (pasos y series, agrupar lo que
  se repite, duración en min y s, límites con el paso que falla, copias y
  orden de la cola). E2E nueva: `rr-editor` (crear, errores, editar, una
  importada se agrupa, duplicar, hacer la siguiente, eliminar, nombre de un
  plan, la rutina se usa como siempre, 320 px); `running` borra desde el
  menú ⋯.
- 2026-11-16 (Biblia en audio, D-123): `npm test` → **665 pruebas**. Nueva:
  `biblia-audio` (texto para la voz, trozos, "Primera de Corintios",
  velocidades, qué voz usar, cuándo cuenta como escuchado). E2E nueva:
  `biblia-audio` (con una voz falsa: botón y barra, ⏮/⏭, pausa,
  velocidad, voz, seguir con el siguiente, marcar con "Deshacer", desde un
  versículo, salir de la app, errores y vigía, 320 px). Regresión: las 34
  suites en verde. De paso: el aviso del audio se crea al usarlo (antes,
  creado al abrir la app, confundía a la prueba de tarjetas, que lee el
  primer aviso "Deshacer" de la página).
- 2026-11-15 (pago mínimo, Biblia en papel y arreglos del iPhone, D-120 a
  D-122): `npm test` → **655 pruebas**. Nuevas: `viewport-ajuste` (cuánto
  mover lo fijo cuando el iPhone deja la pantalla corrida), `biblia-marcar`
  (qué sigue, lo de hoy, recientes, el plan) y más en `finanzas-tarjetas`
  (pago mínimo: guardar, ciclo, cuánto falta) y `mi-dia` (aviso del
  mínimo). E2E nuevas: `pantalla` (pantalla corrida, campos de 16 px,
  campos de hora, nombres largos), `tarjetas-minimo` y `biblia-marcar`.
- 2026-11-15 (QA final de Finanzas, Lugares y copia de seguridad, D-119):
  `npm test` → **641 pruebas** en verde (las del disponible por día: 11 de
  11; nueva en `lugares-motor`: miniaturas solo de imágenes de verdad). E2E nueva `scripts/e2e/sin-internet.js` (service worker de verdad,
  modo avión) y más en `lugares` (zoom libre, títulos en orden) y
  `respaldo` (guardar la copia no cambia datos, menú cerrado fuera del
  foco); las 30 suites en verde. Lighthouse (Accesibilidad / Buenas
  prácticas, 375 px): Inicio 100/100, hoja de la copia 100/100, Lugares
  lista 100/100, detalle 100/100, nuevo lugar 97/100 (botón fijo
  "Guardar" sobre dos chips; ver D-119), Finanzas 100/100 y "¿Cómo se
  calcula?" 100/100.
- 2026-11-15 (Copia de seguridad de todo, D-118): `npm test` → **640
  pruebas**. Nueva: `respaldo-motor` (armar la copia y las fechas, revisar
  el archivo, lo dañado, copias de una sección y el archivo de Lugares,
  solo agregar lo que falta, ids, ninguna colección afuera). E2E nueva
  `scripts/e2e/respaldo.js` (descargar y abrir el archivo, restaurar sin
  pisar, la foto, la copia automática, Deshacer, sin duplicados, archivos
  que no sirven, sin internet, 375 px, 44 px, menú ☰, compu, menos
  movimiento).
- 2026-11-15 (Lugares, D-117): `npm test` → **632 pruebas**. Nueva:
  `lugares-motor` (registrar, más detalles, montos, platos y visitas,
  documentos viejos, buscar y filtrar, ordenar, "¿Dónde como hoy?",
  estadísticas, montos y fechas). E2E nueva `scripts/e2e/lugares.js` (75
  comprobaciones a 375 px: registro rápido, validación, Finanzas solo si
  confirmas, borrador, fotos en IndexedDB, detalle, platos, visitas,
  Deshacer, Ya fui, buscar y filtros, sugerencia, estadísticas, exportar,
  44 px, menos movimiento).
- 2026-11-15 (Finanzas: disponible diario, D-116): `npm test` → **621
  pruebas**. Nueva: `finanzas-diario` (100 por día con 3000 de 5000, sin
  ingresos, negativo, último día, febrero, otros meses, excluidos, centavos,
  periodo del 25 al 24). E2E nueva `scripts/e2e/finanzas-diario.js`.
- 2026-11-15 (QA final de Libros, Biblia y Medir tiempos, D-115): `npm
  test` → **610 pruebas** (+3: con miles de datos, mismos resultados y
  rápido; el respaldo de Libros con tus ajustes). E2E nueva
  `scripts/e2e/lectura-qa.js` (datos de antes intactos, respaldos,
  rendimiento, 320 px); las 26 suites en verde.
- 2026-11-15 (Medir tiempos fase 7, D-114): `npm test` → **607 pruebas**.
  Nuevas: `tiempos-plan`, `tiempos-stats`; más en `mi-dia` (filas nuevas y
  máximo 5) y `habitos-auto` (fuente Medir tiempos). E2E `SOLO=fase7`.
- 2026-11-15 (Medir tiempos fase 6, D-113): `npm test` → **596 pruebas**.
  Nuevas: `tiempos-actividades`, `tiempos-crono`, `tiempos-auto` y más en
  `tiempos-motor`. E2E `scripts/e2e/tiempos.js` (+ `SOLO=fase6`).
- 2026-11-15 (Libros fase 5e, D-112): `npm test` → **584 pruebas**. Nueva:
  `libros-estadisticas` (calendario, tiempo, velocidad, autores, el año).
  E2E `SOLO=stats`. Con esto, la fase 5 de Libros está completa.
- 2026-11-15 (Libros fase 5d, D-111): `npm test` → **577 pruebas**. Nueva:
  `libros-isbn` (códigos de barras dibujados: borrosos, con ruido, girados,
  de costado; y que no invente). E2E `SOLO=isbn`.
- 2026-11-15 (Libros fase 5c, D-110): `npm test` → **567 pruebas**. Nueva:
  `libros-importar` (CSV, Goodreads, StoryGraph, Kindle, duplicados). E2E
  `SOLO=importar`.
- 2026-11-15 (Libros fase 5b, D-109): `npm test` → **561 pruebas**. Nueva:
  `libros-frases` (repaso, calificar, etiquetas). E2E `SOLO=frases`.
- 2026-11-15 (Libros fase 5a, D-108): `npm test` → **557 pruebas**. Nueva:
  `libros-siguiente` ("¿Qué leo después?"). E2E `SOLO=siguiente`.
- 2026-11-15 (Libros fase 4, D-107): `npm test` → **552 pruebas**.
  Nueva: `libros-sesiones` (cronómetro, cerrar, velocidad, tiempo que
  falta, minutos por día); más casos en `libros-progreso` (audiolibro,
  releer, abandonar), `libros-motor` y `habitos-auto`. E2E
  `scripts/e2e/lectura.js` con `SOLO=sesion` (a 390, 1280 y 320 px).
- 2026-11-14 (Biblia fase 3, D-106): `npm test` → **544 pruebas**.
  Nuevas: `biblia-planes` (calendarios, lectura de hoy, atrasado, ponerse
  al día, mover, Proverbios, progreso) y `biblia-memoria` (cajas, primeras
  letras, ocultar, comparar lo escrito); más casos en `biblia-motor`,
  `mi-dia` y `habitos-auto`. E2E `scripts/e2e/lectura.js` con
  `SOLO=planes` y `SOLO=memoria` (a 390 y 1280 px).
- 2026-11-05 (Ejercicio inteligente, fases 0–8): `npm test` → **480
  pruebas**. Nuevas: `ej-historial`, `ej-equipo`, `ej-entreno`,
  `ej-programa` (progresión v2, estancamiento, descarga, volumen,
  equilibrio, generador), `ej-recuperacion` y `ej-inteligencia`. E2E
  `scripts/e2e/ejercicio.js` (9 semanas de entrenos realistas en
  `ejercicio-semilla.js`, a 390 y 1280 px; por partes con `SOLO=demos`,
  `ficha`, `entreno`, `programa`, `volumen`, `hoy` o `perfil`).
- 2026-11-04 (Running fase 1): `npm test` → **356 pruebas**. Nuevas:
  `run-formatos` (GPX, TCX, FIT armado byte a byte en
  `tests/run-fixtures.js`: big-endian, horas comprimidas, campos de
  desarrollador, pausas, vueltas), `run-zip` (ZIP64, lectura parcial, gzip,
  respaldo sin deflate-raw), `run-csv` (columnas repetidas, fechas UTC,
  inglés/español), `run-metricas` (distancia, tiempo en movimiento, pausas,
  limpieza, desnivel, parciales, GAP, mejores marcas, zonas, carga, ruta
  ≤ 1 MiB) y `run-guardar` (duplicados, fusión, lotes, clima y lugar).
- `npm test` → **209 pruebas, todas pasan** (2026-10-01, sin GPS). Lógica pura
  UMD: hábitos, finanzas, mapa muscular, rangos, rutinas, importador, series,
  sesiones, intervalos, rutinas CSV de varios días y cola, resumen semanal,
  versión del service worker.
- `tests/sw-version.test.js` falla si se cambia un archivo de la app sin
  correr `npm run sw` (protege la caché offline).
- **Pantalla (E2E)** en `scripts/e2e/` (Playwright + Chromium, 390 px):
  - `fase1.js` — login, nota de hábitos, accesos y admin.
  - `running.js` — Running y Bici sin GPS: resumen semanal (semana actual,
    elegir otra, Distancia/Tiempo, sin desnivel), importar un plan de 3 días,
    rutina guiada completa (voz, cambios, fin, resumen, km), la completada
    pasa al final, rutina sin terminar (pausa, recuperar tras recargar, aviso
    en Inicio, guardar sin km, no se mueve), voz apagada, descartar, borrar
    un día o el plan entero sin tocar el historial, borrar una carrera vieja
    con GPS y su recorrido, registro a mano, Bici, computadora.
  - `hojas.js` — deslizar hacia abajo para cerrar (dedo simulado): la hoja
    sigue al dedo, vuelve si se suelta a mitad, se cierra al bajarla o con un
    tirón, de lado no se mueve, con la lista desplazada primero sube la lista;
    en Finanzas, el selector de categorías, Hábitos y Running. Además, que
    las hojas no se salgan de ancho ni reboten (formulario Medible, Ajustes
    de Hábitos, transacción) y que la pantalla no rebote.
  - `habitos.js` — Hábitos a 390 y 1280 px con datos realistas
    (`habitos-semilla.js`), sin errores de página ni de consola: hoja de la
    Temporada 2 (sin celebraciones, logros conservados), detalle que explica
    el techo, Temporada 1 en Logros; gestionar categorías (crear, repetida,
    ordenar, sugerida, eliminar, no archivar con hábitos activos, asignar en
    lote, "+ Nueva" desde el formulario); Hoy filtrado, agrupado, ocultar
    hechos, un toque marca y mantener presionado abre opciones; Estadísticas
    con filtro, "Por categoría" y radar; página de categoría desde
    Estadísticas, Logros y Hoy; se marca solo con Running (rellenar,
    marcar, deshacer, lo manual manda), Movilidad, Libros y Finanzas;
    plantillas, sugerencia de categoría, hora y aviso de pendientes;
    exportar e importar con categorías.
  - `scalping.js` — hábito Scalping con fecha y huso de La Paz fijos
    (además: el plan no avanza sin día completo, reinicio automático una vez
    y botón "Reiniciar desde el día 1"):
    agregarlo, tarjeta y botones rápidos, vista Hoy (aviso, fotos, pasos,
    marcar con minutos, nota), Ajustes, persistencia al recargar, «Cerrar el
    día», Inicio, Progreso, Semana, Guía, la tabla de verificación del dueño
    (días 1, 5, 31, 91, 180 y 181) y las horas del plan (27,5 · 36,7 · 50 ·
    65 h), y el temporizador guiado con reloj falso.
  - `emojis.js` — selector de emojis del formulario: 11 categorías, elegir
    uno de otra categoría sin perder lo escrito, emoji propio del teclado y
    editar un hábito (abre la categoría de su emoji).
  - `run-importar.js` — Running › Importar (390 y 1280 px): ZIP del export
    de Strava (CSV con columnas repetidas, FIT.gz, GPX, foto que no se lee),
    GPX suelto sin deporte, archivo roto, duplicada, fusión con una rutina
    guiada y con una carrera a mano, otros deportes, la que falta en el ZIP,
    guardado (rutas aparte), historial con título y lugar, clima y lugar en
    segundo plano (respuestas simuladas, solo coordenadas redondeadas) y
    volver a importar lo mismo (todo se salta).
  - `run-detalle.js` — detalle de una actividad: abrir desde el historial,
    cifras, logros, mapa Leaflet (teselas simuladas), cursor del perfil que
    mueve un punto en el mapa, parciales, vueltas, zonas, mapa grande,
    editar, exportar GPX (descarga), corregir desnivel (API simulada, lotes
    ≤ 100), intervalos de la rutina sombreados, carrera a mano, sin internet
    (trazo SVG), eliminar con su ruta y 1280 px.
  - `run-feed.js` — Actividades: barra propia con el "+", tarjetas, mes,
    filtros, abrir el detalle, pestañas, anotar a mano desde el "+",
    sugerencia de estirar, importar y rutina guiada desde el "+", tarjeta
    de Inicio, estado vacío, carga de a 20 y pills en la computadora.
  - `run-progreso.js` — Progreso: totales por período contra el anterior,
    resumen semanal, racha, metas, diario (huecos, círculos, meses), mejores
    marcas y evolución, predicciones, forma y fatiga, zapatillas; Ajustes
    (validación, guardar sin pisar zapatillas, agregar, predeterminada,
    retirar) y el selector de zapatillas del detalle; 1280 px.
  - `run-inteligencia.js` — Resumen inteligente (marca, recorrido
    repetido, sin consejos de salud, al menos dos frases) y Mismo
    recorrido (lista, mejor, puesto en otra vuelta, sin ruta no aparece).
  - `run-segmentos.js` — crear un segmento (controles, vista previa en el
    perfil, mínimo 100 m), búsqueda retroactiva, página con tabla y
    medallas, lista, puesto en el detalle, detección al importar, buscar de
    nuevo, renombrar, borrar una carrera quita su tiempo, mapa de calor
    (SVG, filtros, con calles en lienzo) y eliminar el segmento.
  - `run-compartir.js` — imagen 1080 × 1920 (píxeles: fondo oscuro y
    esquina transparente), descarga del PNG sin menú de compartir, carrera
    sin ruta y el menú de compartir simulado con el archivo.
  - `run-qa.js` — QA final: el recorrido completo a 390 y 1280 px
    (importar FIT.gz + GPX desde el "+", tarjeta, detalle con parciales,
    marcas, vueltas y resumen, crear un segmento, ver sin internet, eliminar,
    exportar todo y releer el ZIP) sin errores de página ni de consola, y
    rendimiento con 500 carreras (feed < 1,5 s, Progreso y detalle < 0,2 s).
  - `sw-instala.js` — el service worker de verdad (las demás E2E lo
    bloquean): se instala, guarda la app y Leaflet, y una versión nueva
    muestra "Actualizar" y la activa (D-078).
  - `regresion.js` — las 15 pantallas en teléfono (390 px) y computadora
    (1280 px): se ven, sin errores y sin scroll de lado; acciones de siempre:
    marcar un hábito, anotar un gasto, registrar Running y Bici a mano,
    marcar una serie en Gimnasio; aviso "Sin conexión".
  - Utilidades en `scripts/e2e/comun.js` (reloj y voz simulados). Usan
    `fake-firebase.js`: Firestore y Auth en memoria (con `FieldPath`,
    `increment`, `arrayUnion`/`arrayRemove` y `update(campo, valor, …)` como
    el SDK real), con las reglas de `accesos`/`admins` simuladas. **No
    prueban las reglas reales** (se verifican al publicarlas, `docs/ADMIN.md`).

## Por fase (mínimos)
- **F1**: contraseña (teclado, ocultar/mostrar, válido/ inválido/ vacío),
  nota de hábito (sin nota, con nota, editar, hábitos viejos), evento de
  login (1 por inicio de sesión, sin duplicados, sin datos sensibles),
  bandeja admin (ver, leído, historial), usuario normal sin acceso
  (verificado con las reglas publicadas).
- **F2–F5**: intervalos (cambios, cuenta atrás, fin, recuperación con
  timestamps), CSV (válido, vacío, columnas, duraciones, filas incompletas,
  tamaño, caracteres especiales, días). El motor GPS y sus pruebas se
  retiraron en D-033.
- **Dispositivo real (iPhone)**: pantalla encendida, voz y sonido se validan
  en el teléfono del dueño; nada se da por funcionando sin esa prueba.
- **Regresión** en cada fase: `npm test` + las 58 suites de `scripts/e2e/`
  (ver "Cómo correr todo"; D-115: una prueba que quedó fuera de la lista
  corta se rompió sin que se viera).

## Cómo correr todo
```bash
npm test
export NODE_PATH=/opt/node22/lib/node_modules   # donde está Playwright
for f in fase1 regresion hojas sw-instala emojis scalping inversiones tarjetas movilidad \
  running run-importar run-detalle run-feed run-progreso run-inteligencia run-segmentos \
  run-compartir run-qa habitos mi-dia ej-calendario ejercicio libros-progreso lectura \
  lectura-qa tiempos finanzas-diario lugares respaldo sin-internet pantalla tarjetas-cargos tarjetas-avance \
  biblia-marcar biblia-audio rr-editor rutina-entreno tema-claro libros-n3 bici resumenes \
  ropa ropa-insp ropa-outfits ropa-compras ropa-numeros ropa-final ropa-corte ropa-armar \
  ropa-opinion ropa-estilista ropa-conectar ropa-favoritos ropa-ideas perfumes wrapped buscar velocidad \
  categorias-emojis ropa-foto ropa-puesto ropa-nombres ropa-personas ropa-catalogo \
  tarjetas-fechas coma-kegel ej-fotos barra; do node scripts/e2e/$f.js || break; done
(cd puente && npm install && npm run prueba)   # el Worker del puente de Ropa
```
Cada script termina con "Todo bien" (código 0) o con la cantidad de fallos.

## Resultado del QA final (fase 8, 2026-10-01)
- Unitarias: 225/225. E2E: fase1 39 ✓, fase3 45 ✓, fase4 30 ✓, fase5 24 ✓,
  fase6 15 ✓, regresion 37 ✓ (15 pantallas × 2 tamaños + 7 acciones).
  (fase3–fase6 eran del GPS; se retiraron con él y `running.js` las
  reemplaza.)
- Hallazgo: el Firestore de prueba no entendía `FieldPath` (lo usa Hábitos
  al marcar); era un límite del simulador, no de la app. Corregido en
  `scripts/e2e/fake-firebase.js`.
- Revisión de seguridad de las plantillas nuevas: los textos del usuario
  (nombres de rutina, notas, usuario del aviso) se escapan o van como texto.
- Lo que **no** se puede probar aquí: pantalla encendida, voz y pitidos
  reales, teclado del iPhone, reglas publicadas en Firebase. Va en la lista
  de abajo.

## Resultado del QA final de Ejercicio inteligente (fase 8, 2026-11-05)
- Unitarias: 481/481. E2E, las 24 suites de `scripts/e2e/` (1.578
  comprobaciones, 0 fallas): ejercicio 349, habitos 205, inversiones 137,
  lectura 98, scalping 75, run-importar 70, running 64, tarjetas 56,
  tiempos 56, movilidad 55, libros-progreso 52, run-feed 48, run-qa 46,
  run-detalle 42, fase1 40, regresion 39, run-progreso 36, run-segmentos
  29, hojas 21, ej-calendario 18, run-inteligencia 14, run-compartir 13,
  emojis 10, sw-instala 5.
- Lo que no se puede probar aquí: voz, pitidos y pantalla encendida
  reales, el menú de compartir del iPhone y las demos sin conexión en el
  teléfono. Van en la lista de abajo ("Ejercicio inteligente").

## Resultado del QA final de Libros, Biblia y Medir tiempos (fase 8, 2026-11-15)
- Unitarias: 610/610. E2E, las 26 suites de `scripts/e2e/` (2.498
  comprobaciones, 0 fallas): lectura 681, ejercicio 422, tiempos 223,
  habitos 216, inversiones 137, scalping 75, run-importar 70, running 64,
  tarjetas 56, movilidad 55, libros-progreso 53, run-feed 48, lectura-qa 47,
  run-qa 46, run-detalle 42, fase1 40, regresion 39, mi-dia 38, run-progreso
  36, run-segmentos 29, hojas 21, ej-calendario 18, run-inteligencia 14,
  run-compartir 13, emojis 10, sw-instala 5.
- Nueva `lectura-qa.js` (D-115): con tus datos guardados como antes, usar
  todo lo nuevo no cambia ni pierde nada de antes (documento por
  documento) y los tres «Exportar» llevan todo lo nuevo; con 3 años de
  tiempos, 1.500 versículos, 400 libros y 3.000 frases cada pantalla abre
  en menos de 1,5 s; a 320 px nada se mueve de lado.
- Hallazgos arreglados: estadísticas de Medir tiempos y «Frases de hoy»
  lentas con muchos datos (≈ 160 ms → ≈ 5 ms, mismos resultados); "Tus
  días" pinta los 90 más nuevos ("Ver 90 días más"); «Exportar» de Medir
  tiempos sin el plan ni los experimentos y el de Libros sin tus ajustes.
- `libros-progreso.js` (fuera de la lista corta de cada fase) esperaba el
  aviso general con un ISBN escrito; desde D-111 el aviso es el del ISBN.
  La prueba ahora revisa los dos avisos.
- Lo que no se puede probar aquí: el escáner con la cámara de verdad (que
  enfoque de cerca), «Leer ahora», ⏱ Medir y «Mi mañana» con el iPhone
  bloqueado de verdad y la pantalla encendida, el menú de compartir del
  iPhone y la descarga de la Biblia en el teléfono. Van en la lista de
  abajo.

## Resultado del control final de las mejoras sin servidor (2026-11-16)
- Unitarias: 702/702. E2E: las 37 suites de `scripts/e2e/` en verde sobre
  la versión final, con la app empaquetada (2.908 comprobaciones, 0 fallas).
- Lighthouse (Accesibilidad / Buenas prácticas, 375 px): 100 / 100 en los
  20 pasos, en oscuro y en claro: Inicio, hoja "Apariencia", Biblia y el
  lector con la barra de audio, rutinas de Running y su editor,
  Entrenamiento y el editor de rutinas, Hábitos y Finanzas (cada hoja
  confirmada abierta antes de medir).
- Abrir la app (con la app instalada y la CPU 4 veces más lenta, mediana
  de 7): 198 → 14 archivos; Inicio con contenido 640 → 400 ms (D-127).
- Hallazgos arreglados antes de subir: con la app empaquetada, la búsqueda
  de la Biblia no habría arrancado sin internet (su Worker carga dos
  archivos sueltos que ya no estaban en la lista del service worker; ahora
  se guardan aparte y `sin-internet` lo prueba en modo avión); el modo
  claro generado desde el paquete salía con otros títulos de sección
  (ahora idéntico). Dos pruebas que fallaban a veces, también antes de
  estos cambios, leen de forma más robusta (`run-progreso`, `run-feed`).
- Lo que no se puede probar aquí: las voces de verdad del iPhone y el
  audio con la pantalla bloqueada, el cambio claro/oscuro del iPhone en
  "Automático", la franja de la hora en la app instalada y la velocidad
  real al abrir en el teléfono. Van en la lista de abajo.

## Pruebas en el iPhone (las hace el dueño)
Abrir Manolo **desde el ícono de la pantalla de inicio** (no desde Safari),
con iOS actualizado. Marcar cada punto; si algo falla, anotar qué pasó.

**Antes de empezar (una sola vez)**
- [ ] Publicar las reglas y crear `admins/{tu uid}` (`docs/ADMIN.md`).

**Videos de Movilidad (2026-12-28, D-193)**
- [ ] Ejercicio › Entrenamiento › **Movilidad** › **Después de correr**: ¿cada
  movimiento tiene su foto? Toca una: ¿se abre el video y se entiende cómo se
  hace? Tócala de nuevo y se cierra.
- [ ] Toca **Empezar** con el teléfono apoyado en el suelo: ¿el video anda solo,
  arriba, y alcanzas a ver los segundos?
- [ ] A la mitad de cada uno, cuando dice **Cambia de lado**: ¿el video se da
  vuelta y te muestra el otro lado?
- [ ] Con música puesta (Spotify): ¿sigue sonando mientras haces la rutina?
- [ ] Pon el teléfono en **modo avión** (después de haber entrado una vez a
  Entrenamiento con internet) y abre la rutina: ¿se ven igual?
- [ ] Con el iPhone en **modo de bajo consumo**: ¿los videos andan solos, o te
  sale «Ver el movimiento»? (Cuéntame cuál de las dos.)

**Movilidad en Entrenamiento (2026-12-27, D-192)**
- [ ] Ejercicio › **Entrenamiento**: ¿está la tarjeta **Movilidad** al lado de
  Entrenamiento? Tócala: ¿siguen tu racha y tus sesiones de antes?
- [ ] En la tarjeta de hoy, toca **Calienta antes** › Empezar. Al terminar (o al
  saltar todo) y tocar **Listo**, ¿sigues en Entrenamiento y dice "Ya hiciste tu
  movilidad"?
- [ ] Entrenamiento › más abajo, **Plan semanal**: pon **Movilidad** un día que
  descansas. Ese día, ¿la tarjeta y «Mi día» dicen que hoy toca Movilidad?
- [ ] Termina un entreno: al final del resumen, ¿aparece **Ahora estira las
  piernas** (si hiciste pierna) o **Ahora suelta el cuerpo**? Hazla: al acabar,
  ¿vuelves al resumen?
- [ ] Arriba de Entrenamiento, ¿hay un punto verde los días que la hiciste? En
  Perfil, ¿se ven en verde en el calendario del año?
- [ ] Después de un entreno, deja Manolo abierto sin tocarlo: ¿la pantalla del
  teléfono se apaga como siempre?

**Fotos de progreso (2026-12-27, D-190)**
- [ ] Ejercicio › **Fotos** (abajo, al medio) › **Agregar mis primeras fotos** ›
  **Sacarlas ahora**. La primera vez el iPhone pide permiso para la cámara:
  Permitir. Apoya el teléfono a la altura de la cintura, toca el botón blanco y
  aléjate: ¿cuenta 10 segundos, saca las 3 y te va diciendo "Ahora, de lado"?
  (Con el teléfono en silencio puede que no suene: la cuenta se ve en grande.)
- [ ] ¿Las 3 salen derechas, no en espejo, y con buena calidad? Pon tu peso
  (con coma) y Guardar.
- [ ] **Agregar fotos › Elegirlas de la galería**: elige 2 o 3 viejas a la vez.
  ¿Cada una quedó en **su** fecha? Si alguna sale con un "?", tócala y corrígela.
- [ ] Arrastra la línea de "Antes y ahora". ¿Se mueve bien con el dedo? ¿El peso
  y los entrenos de abajo son correctos?
- [ ] Si no calzan, **Comparar › Encuadrar**: mueve y acerca con los dedos hasta
  que queden iguales.
- [ ] Toca el **ojo** de arriba: ¿se tapan? Cierra y abre Manolo: ¿siguen tapadas?
- [ ] Toca las cinco pestañas de abajo: ¿el círculo queda justo sobre cada una y
  cubre «Entrenamiento» completo? (D-191)
- [ ] En la computadora, Ejercicio › Fotos: ¿están las mismas?

**La coma y los Kegel (2026-12-25, D-188, D-189)**
- [ ] Ejercicio › Entrenamiento, empieza una rutina y toca un KG: escribe 22,5.
  ¿Se ve la coma? Marca ✓: ¿arriba el volumen cuenta bien (22,5 × reps)?
- [ ] En la misma rutina (menú ⋯ › Editar), "Peso (kg)": ¿también deja la coma?
- [ ] Empieza la rutina donde tienes tu Kegel: ¿sale solo la columna REPS, sin
  KG? ¿Y en "Editar" no pide peso?
- [ ] Ejercicio › Perfil, abre un entreno de antes que tenga Kegel: ¿dice solo
  las reps?

**Tarjetas: la fecha y el mínimo (2026-12-24, D-186, D-187)**
- [ ] Finanzas › Tarjetas de crédito: abajo de tu tarjeta, "Pagos recurrentes"
  dice **Poner fecha** en cada seguro. Tócalo, elige qué día se debita y
  Guardar. ¿Queda con su próxima fecha (por ejemplo, "5 ene")?
- [ ] El día que se debita, abre Manolo (cualquier parte). En Movimientos,
  ¿aparece ese seguro con "Se anotó solo", una sola vez?
- [ ] Toca **Mínimo para vigentar** y pon el % que pide tu banco, o lo que dice
  tu extracto. ¿El monto es igual al de tu extracto? Si no, dime los dos
  números.
- [ ] Toca la tarjeta › abajo, "Agregar otro (Netflix, gimnasio…)": pon cuándo
  se debita y guarda con "Anotarlo solo" prendido. Si ya los tenías en Pagos
  recurrentes, ábrelos y préndelo.

**Buscarla en la tienda (2026-12-22, D-184, D-185)**
- [ ] Ropa › una prenda con marca › **Buscarla en la tienda**: toca "O sácale
  foto a la etiqueta" y sácale a la chiquita de adentro, la que va detrás de la
  de lavado (en Gap, el código empieza con S/). **Buscar**: ¿en unos 15
  segundos sale esa prenda, al lado de tu foto? (Con el código de Gap o Levi's
  son unos 2 centavos; al final dice cuánto costó.)
- [ ] **Es esta**: ¿queda la foto de la tienda y "Es Gap …" con su link? Toca
  "La mía": ¿vuelve tu foto? Si te equivocaste, "Deshacer" en el aviso.
- [ ] Otra prenda, sin código, solo con la marca (unos 15 centavos): ¿te
  muestra parecidas? Si ninguna es, no toques nada: tu prenda queda igual.
- [ ] Si una dice "Esta tienda no deja traer su foto": toca "Ver en la tienda",
  deja apretada la foto, "Guardar en Fotos", vuelve y "Subir su foto".

**Tus prendas con su nombre (2026-12-22, D-181)**
- [ ] Ropa: ¿tus prendas se llaman "Jean Azul", "Polera Blanca"…, con
  mayúsculas, y con la marca las que la tienen ("Jean Azul Gap")?
- [ ] Arriba dice a cuántas les falta la marca: tócalo. ¿Salen una por una, con
  su foto? Toca una marca sugerida o escríbela; "No tiene marca" o "Saltar" si
  no va. Al final, ¿el ropero muestra los nombres nuevos?
- [ ] Ropa › Outfits, arriba, en "Tu estilista": escribe "Haz outfits con el
  Jean Azul Gap" (o la que tengas). ¿Todos los outfits llevan esa prenda? (Son
  unos 4 centavos de dólar.)

**Personas que me inspiran (2026-12-22, D-182)**
- [ ] Ropa › Inspiración, arriba: **Agregar a alguien**. Escribe un famoso y
  toca "Ver cómo se viste". ¿En unos 20 segundos dice cómo se viste, y es así?
  (Son unos 5 centavos, una sola vez.)
- [ ] En su hoja: ¿dice qué tienes y qué te falta de lo que suele llevar? Toca
  "Corregir", cambia algo y guarda: ¿queda como lo escribiste?
- [ ] Toca **Vísteme así hoy**: ¿arma outfits con tu ropa y cada uno dice "Idea
  de…"? En "Con el estilo de", prueba "El mío" y "Una mezcla".
- [ ] Agrega a un amigo con unas 3 fotos de sus outfits: ¿describe su ropa (y
  no a él)?
- [ ] A tu estilista: "Vísteme como…" y su nombre.

**Las que quedaron sin planchar (2026-12-22, D-183)**
- [ ] Desde las 20:00 (vuelven las fotos gratis): en el ropero, arriba, ¿dice
  cuántas quedaron sin planchar? Toca **Hacer las…**. ¿Quedan derechas y
  planchadas? ¿Lo negro se ve negro?

**Tu ropero, como una tienda (2026-12-22, D-179)**
En el iPhone donde sacaste las fotos (ahí están las grandes).
- [ ] Inicio › Ropa: ¿se ve como el video, una hoja blanca con tus prendas
  por tipo (Poleras, Jeans…) y por color? Toca **Tarjetas**: ¿vuelve lo de
  antes? Toca **Catálogo**.
- [ ] Arriba dice cuántas prendas tienen la foto con el fondo: toca **Hacer
  las…**. ¿Avanza de a una, con el antes y el después? No cierres Manolo
  mientras tanto. (Hay unas 80 gratis por día; si se acaban, sigue otro día
  desde las 20:00.)
- [ ] Al terminar, **Revisarlas**: ¿cada una es tu prenda, con su color? Si
  una no te gusta, toca "Hacerla de nuevo", "Sin fondo" o "La mía".
- [ ] Una prenda blanca: ¿se nota, sobre gris claro?
- [ ] **+** › Sacar o elegir fotos: con una prenda sobre tu cama, ¿la foto
  queda sin fondo y planchada mientras revisas los datos? Guárdala antes de
  que termine: ¿en unos segundos cambia sola en el ropero?
- [ ] En su ficha, toca "La mía" y después "Planchada": ¿cambia la foto?

**¿Qué llevo puesto? (2026-12-22, D-180)**
- [ ] Ropa › **+** › ¿Qué llevo puesto?: sácate una foto en el espejo (de
  cuerpo entero es mejor). ¿Reconoce tus prendas en unos segundos? (Son unos 4
  centavos de dólar.)
- [ ] Si alguna está mal, toca "Es otra" y elige; si falta una, "Falta una
  prenda". Toca **Anotar**: ¿dice cuántas veces van de cada una?
- [ ] Ropa › Outfits, abajo en el calendario: ¿está tu foto en el día de hoy?
  Tócala: ¿se ve en grande con tus prendas? "Quitar mi foto", ¿la saca?
- [ ] En la ficha de una prenda: ¿subió "Cuánto la usas"?

**Más emojis para las categorías (2026-12-21, D-178)**
- [ ] Finanzas › Ajustes › Categorías: toca el **+** de una sección (por
  ejemplo Transporte): ¿se abre con el tema Transporte marcado y sus
  emojis? Desliza las pestañas de temas de lado: ¿ves Auto, Casa,
  Servicios… hasta Otros?
- [ ] Escribe "Gasolina" (o "Uber", "Salteñas", "Diezmo"): ¿aparece el
  emoji que va al lado del nombre y en "Sugeridos"? Toca otro emoji: ¿se
  queda el que tocaste? Toca **Agregar**: ¿aparece en la lista con ese
  emoji?
- [ ] En "Buscar" escribe "taxi", "luz" o "iglesia": ¿salen esos emojis?
  Toca la tecla "Buscar" del teclado: ¿se cierra el teclado sin agregar
  nada? Escribe un emoji con el teclado de emojis (uno raro, 🦩): ¿sale
  para elegirlo?
- [ ] Toca el **✏️** de una categoría de fábrica (por ejemplo Comida):
  cambia el emoji y el nombre y toca **Guardar**. En Movimientos, ¿tus
  gastos de antes muestran el nombre y el emoji nuevos?
- [ ] "Crear nueva categoría": escribe un nombre (por ejemplo
  "Gimnasio"): ¿elige un emoji solo? Créala: ¿aparece con ese emoji?
- [ ] Al anotar un gasto, ¿ves tus categorías con sus emojis nuevos?

**Manolo abre más rápido (2026-12-08, D-177)**
- [ ] Cierra Manolo del todo (desliza hacia arriba) y ábrelo desde el
  ícono: ¿ves "Manolo" un instante y después Inicio con tu saludo, sin la
  pantalla de ingreso? ¿Se siente más rápido que antes?
- [ ] Entra a Running, Bici, Libros, la Biblia, Medir tiempos, Gimnasio,
  Rangos y Hábitos: ¿cada uno aparece completo al entrar (sin quedarse
  vacío)?
- [ ] Menú ☰ › Cerrar sesión: ¿aparece el ingreso? Entra de nuevo: la
  próxima vez que abras, ¿va directo a Inicio?
- [ ] En modo avión: ¿arriba entran "Sin conexión", la lupa y el menú ☰
  (sin la hora)?

**El buscador (2026-12-08, D-176)**
- [ ] Toca la lupa de arriba (al lado del ☰): ¿se abre el buscador con el
  teclado listo? Escribe el nombre de uno de tus perfumes: ¿aparece con su
  foto? Tócalo: ¿abre su ficha? Toca "Volver": ¿sigue lo que buscaste?
- [ ] Escribe una zona (por ejemplo "sopo"): ¿aparecen tus lugares de ahí?
  Toca uno: ¿abre Lugares con su hoja?
- [ ] Escribe algo que compraste (por ejemplo "taxi" o "comida"): ¿aparecen
  tus gastos? Toca uno: ¿abre su hoja en Movimientos?
- [ ] Prueba un libro, un hábito, un ejercicio ("sentadilla") y una pantalla
  ("presupuesto"): ¿te lleva a cada uno?
- [ ] Escribe algo que no tienes: ¿dice "No encontré…" y ofrece buscarlo en
  la Biblia?
- [ ] Borra con la ✕: ¿aparece "Lo último que buscaste"? Toca una: ¿lo busca
  de nuevo?
- [ ] En modo avión: ¿encuentra igual?
- [ ] Con VoiceOver: ¿lee "Buscar en Manolo" en la lupa y cuántos encontró?

**«Tu año» como un Wrapped (2026-12-07, D-173)**
- [ ] Menú ☰ › "Tu año" (o la tarjeta de diciembre en Inicio): ¿avanza
  solo? Toca el botón de Pausa (arriba, al lado de la ✕): ¿se queda quieta
  la barra y dice "En pausa"? Tócalo de nuevo para seguir.
- [ ] Mantén el dedo apretado en una historia: ¿se pausa y al soltar sigue
  en la misma? Desliza a la izquierda y a la derecha: ¿pasa y vuelve?
- [ ] En una adivinanza ("¿Cuántos km crees que…?"): ¿espera a que elijas?
  Elige una: "¡Le atinaste!" o "Eran…". En otra, toca "Saltar".
- [ ] La carta de tu perfume del año: ¿se ve la foto de tu frasco? Tócala:
  ¿se da vuelta y muestra la rareza y tus números? Toca "Compartir": ¿la
  imagen tiene la carta con la foto?
- [ ] El recibo de tus gastos: ¿están tus montos en la pantalla? Compártelo:
  ¿la imagen tiene solo porcentajes (ningún "Bs")?
- [ ] Mira "Tu relación con…", "Tu mejor día", "Tu año como un libro", la
  "Máquina del tiempo" y "Tu tipo de 2026": ¿tienen sentido con tu año?
- [ ] Ajustes del iPhone › Accesibilidad › Movimiento › Reducir movimiento:
  abre "Tu año": ¿no avanza solo y no hay Pausa? (Después, apágalo.)
- [ ] Con VoiceOver: ¿lee cada historia y los botones (Pausa, las opciones,
  "Dar vuelta la carta")?
- [ ] En modo claro (Ajustes de Manolo › Apariencia › Claro): ¿se lee todo?
- [ ] La historia "Tarjetas" (D-175): ¿cuenta bien los meses que pagaste
  tus tarjetas completas? (Usa tu día de pago y de corte de ahora.)
- [ ] "Tu año como un libro" (D-174): toca "Escribirlo con la IA", espera:
  ¿el título y los capítulos tienen sentido con tu año? ¿Dice cuánto costó?
  Toca "Ver el de Manolo" y vuelve. Cierra y abre de nuevo: ¿sigue el de la
  IA (sin volver a pagar)?

**Perfumes: los parecidos (2026-12-05, D-172)**
- [ ] Abre un perfume y toca "Buscar de nuevo" (o busca uno nuevo). En su
  ficha, "Perfumes parecidos": ¿cada uno tiene su nombre, la marca y una
  frase de en qué se parece? Si alguno lo tienes, toca "Lo tienes ›".

**Perfumes: la foto del frasco (2026-12-04, D-171)**
- [ ] Abre uno de los perfumes que buscaste con la foto equivocada, toca
  "Buscar de nuevo" (en "Lo que dice la comunidad"), espera y toca "Usar esta
  foto" si es la de tu perfume; guarda. ¿Ahora es la correcta?
- [ ] Busca un perfume nuevo: ¿la foto es la de ese perfume? Si no trae
  foto, dice "No encontré una foto segura": ponle una tú.

**Perfumes: sus datos de internet (2026-12-04, D-170)**
- [ ] Perfumes › "+" › "Lo quiero": escribe solo el nombre de un perfume que
  conozcas (por ejemplo "bleu de chanel") y toca "Buscar sus datos en
  internet". Espera (hasta un minuto): ¿trajo la foto del frasco, las notas,
  la reseña promedio, el clima y las ocasiones? Mira cuánto costó.
- [ ] Revisa lo que llenó (cambia lo que no te guste) y toca Guardar. En su
  ficha, "Lo que dice la comunidad": ¿la reseña y los votos se parecen a los
  de Fragrantica? Toca el link para comparar.
- [ ] En un perfume que ya tienes, toca "Buscar sus datos con IA": lo que tú
  pusiste se queda y solo llena lo que faltaba. Cancela y mira que no cambió
  nada.
- [ ] Busca un nombre inventado: dice que no lo encontró (y cuánto costó).
- [ ] Ropa › Ajustes: el gasto del mes suma lo de esas búsquedas.

**Perfumes (2026-12-03, D-169)**
- [ ] Inicio › Perfumes › "+" › "Lo tengo": agrega uno de tus perfumes con
  su foto (el frasco), la marca y las notas que dice la caja (salida,
  corazón y fondo); toca "Marcarlas" para sus familias y guarda.
- [ ] En su ficha, "Calificar": toca un número en cada aspecto que sepas
  (tocarlo de nuevo lo quita). Mira la nota; prueba "Ponerle mi propia nota".
- [ ] "Me lo puse hoy" y, en la noche, "Contar cómo te fue" (cuánto duró,
  rociadas, cumplidos).
- [ ] "Cuánto te queda": elige cómo está el frasco y mira para cuántas veces
  te alcanza.
- [ ] Agrega uno que probaste ("Lo probé") y uno que quieres ("Lo quiero",
  con el precio y dónde comprarlo). En Quiero, mira si va con tu gusto.
- [ ] "Lo compré" en uno que quieres: pasa a tu colección y ofrece anotarlo
  en Finanzas (Higiene y fragancias): elige la cartera y guarda.
- [ ] Hoy: mira el clima de tu ciudad y la sugerencia; elige la ocasión
  (Cita, Trabajo…) y toca "Me lo pongo". Toca un día del diario para
  cambiarlo.
- [ ] Números: tu ranking, los que más usas y lo que le falta a tu
  colección. Inicio: la tarjeta dice lo que te pusiste hoy (o qué ponerte).
- [ ] Copia de seguridad › "Descargar copia de todo": cuenta las fotos de tus
  perfumes. Ajustes › Apariencia › Claro: mira Perfumes en modo claro.

**Tarjetas: seguros y mantenimiento (2026-11-25, D-165; las fechas, arriba)**
- [ ] Finanzas › Tarjetas: en tu tarjeta toca "Agregar seguros y
  mantenimiento" (o el lápiz). Anota cada seguro y el mantenimiento con lo
  que te cobran al mes y guarda: la tarjeta dice "Para no pagar intereses:
  Bs X" (lo que gastaste + seguros y mantenimiento).
- [ ] Compara ese monto con tu extracto. Si gastaste después de la fecha
  de corte, la app también lo suma (pagarlo antes no cobra intereses); si
  aun así no cuadra, dime la diferencia.
- [ ] "Pagar todo": el monto ya trae los seguros y la fila "Sumar seguros y
  mantenimiento" está prendida. Guarda: en Movimientos aparecen los seguros
  como gastos de la tarjeta y la tarjeta dice "Este mes ya pagaste todo".
- [ ] El día antes de pagar: "Mi día" de Inicio y "Atención" en el Resumen
  te recuerdan el pago completo.
- [ ] Edita tu tarjeta y elige su "Día de corte" (está en tu extracto):
  el monto tiene que ser igual al de tu extracto.
- [ ] Toca la tarjeta: mira la lista de gastos, seguros y lo que ya pagaste;
  toca un gasto para abrirlo. En Movimientos, toca la fila de la tarjeta.
- [ ] Pon el % del avance de efectivo en tu tarjeta. Registra un avance (un
  gasto con la tarjeta › "Es un avance de efectivo", o el botón de la
  tarjeta): mira que Débito suba lo sacado y que la tarjeta deba lo sacado +
  la comisión.

**Ropa (2026-11; revisión final D-152)**

*Ya funciona, sin la IA:*
- [ ] Inicio › Ropa › "+" › "Sacar o elegir fotos": elige 3 o 4 fotos a la
  vez. En cada una, mira que el color esté bien y elige qué es; "Guardar y
  seguir" hasta la última.
- [ ] Saca una foto con la cámara desde el "+" (no de la galería).
- [ ] La barra de Ropa: Ropero, Outfits, "+", Inspiración y Compras.
- [ ] El ropero: los grupos, el filtro de color y buscar por la marca.
- [ ] Una prenda: "Me la puse hoy", "Para lavar", "Editar" (ponle el precio)
  y "¿Con qué combino esto?".
- [ ] "+" › "Subir imágenes": 2 o 3 capturas de Pinterest; ábrelas.
- [ ] Outfits: el clima de hoy en La Paz y "¿Qué me pongo?"; prueba "Otra
  opción", "No me gusta" (y Deshacer), "Guardar" y "Me lo pongo"; mira el
  calendario de abajo.
- [ ] "Cambiar ciudad" (por ejemplo, Santa Cruz) y vuelve a La Paz desde "Las
  que usaste"; "Mañana" y "Para mañana" (al otro día, arriba dice "Para hoy
  elegiste").
- [ ] "+ Otra": una ocasión tuya; quítala en Ajustes de Ropa. Marca
  "Friolento" y mira cómo cambian los consejos.
- [ ] Compras: "Ponerme un presupuesto" (por ejemplo, 500); en tu lista, "Lo
  compré" (con foto): llega a tu ropero con la fecha de hoy y el precio.
- [ ] El ropero › "Tus números": lo que más te pones, lo que no te pones hace
  3 meses o más, tus colores y cuánto te sale cada uso. Toca una prenda: abre
  su ficha.
- [ ] Anota lo que te pusiste hoy y mira la tarjeta de Ropa en Inicio; menú ☰
  › "Tu semana" y "Tu año": mira Ropa (tu prenda del año).
- [ ] En modo avión: abre Ropa, "Tus números" y Outfits (arma igual, sin el
  clima).
- [ ] Ajustes › Apariencia › Claro: mira Ropa en modo claro.
- [ ] Una polera: elige el corte ("Pegada", "Suelta"…) y las mangas; tócalo
  otra vez y se quita. Cambia a "Abajo": los cortes de pantalón, sin mangas.
- [ ] Toca un color para cambiarlo; con dos colores, "Que sea el principal".
  En la ficha, "Cambiar los colores".
- [ ] Escribe la tela y la marca en minúscula y la talla "m": al guardar,
  quedan con mayúscula ("M").

- [ ] Outfits: toca las fotos de una opción: la ves en grande; pasa a las otras
  con las flechas. Toca una foto: abre esa prenda.
- [ ] "Armar el mío": elige arriba, abajo y zapatos; mira los avisos (si hace
  frío, te lo dice). Baja a las fotos: las partes quedan arriba. Guárdalo con un
  nombre; "Me lo pongo" otro día.
- [ ] En una opción, "Cambiar una prenda"; en un guardado, "Editar" y
  "Duplicar".

*Con la IA (el puente ya está instalado):*
- [ ] La prueba real corta (`docs/ROPA.md` › "La prueba real de la IA").
- [ ] Agrega 2 o 3 fotos: la IA llena todo, también el corte y las mangas;
  revísalo antes de guardar. En una prenda vieja: "Describir con IA".
- [ ] Ajustes de Ropa: el gasto del mes; cambia el tope.
- [ ] Inspiración › "Conectar tablero": en Pinterest, tu tablero › Compartir ›
  Copiar link, y pégalo; mira que lleguen tus pines. "+" › "Link de
  Pinterest": pega el link de un pin.
- [ ] Un pin: "Lo que se ve", "Armar este look con la IA" y "Me lo pongo hoy";
  "Mi estilo": míralo y corrígelo.
- [ ] Outfits con la IA. Compras: "Qué te falta" y "Ver opciones en
  Pinterest"; "A mi lista" desde un pin.
- [ ] Outfits › "Tu estilista": dicta con el micrófono del teclado "Hace frío,
  quiero una chompa y una chamarra encima". Mira los outfits; "Me lo pongo" o
  "Guardar" uno; "Otra opción". Si te falta algo, "A mi lista".
- [ ] Cuéntale algo de ti ("Soy friolento"): aparece "Lo recordé"; míralo en
  "Lo que recuerda de ti" (también en Ajustes de Ropa).
- [ ] Sal y vuelve: la conversación sigue; en "Conversaciones", empieza una
  nueva y vuelve a la de antes.
- [ ] Compras › "Lo que opina tu estilista" › "Pedir su opinión" (unos 12
  centavos; tarda un poco). Lee lo que ve y lo que sumaría; "A mi lista" en
  una sugerencia.
- [ ] "Armar el mío": arma un outfit y toca "¿Qué opinas?"; si propone un
  cambio, "Cambiar".
- [ ] Con un repaso de tu estilista: en Outfits, mira si sale el aviso corto
  ("Para el frío de hoy, tu estilista te sugirió: …"); toca "Mañana" (si
  llueve, cambia); "Ver en Compras"; la ✕ lo oculta (y "Deshacer").
- [ ] Pídele algo a tu estilista y vuelve a Outfits: "Hoy te armó…" › "Verlos"
  abre esa conversación. En un outfit, "Para mañana": míralo en tus guardados.
- [ ] Compras: "Tu estilista también lo sugiere" (si coincide con tus pines) y
  "Te lo sugirió tu estilista" en tu lista. Inicio: la tarjeta de Ropa dice lo
  que te armó hoy o "¿Qué me pongo hoy?".
- [ ] La prueba real corta de tu estilista (`docs/ROPA_ESTILISTA.md` › "La
  prueba real de tu estilista"; unos 25 centavos). El repaso de tu ropero
  puede tardar más de un minuto: tiene que llegar igual (los latidos, D-162).
- [ ] Tus favoritos: toca el corazón en una opción de Outfits y en un
  guardado; míralos en "Tus favoritos" y ponte uno ("Me lo pongo hoy"). En
  "Armar el mío", "A favoritos".
- [ ] Inspiración › "Ideas de tu estilista": "Pedirle ideas" (unos 12
  centavos); mira "Así lo usarías" y "Ver ideas en Pinterest".
- [ ] Ropa › Ajustes: conecta tu tablero de Pinterest otra vez (arreglado en
  D-168). Tienen que aparecer tus pines en Inspiración; si no, manda el
  mensaje que sale.
- [ ] En modo avión: Ajustes de Ropa dice "Sin internet"; al agregar una foto,
  "Sin internet: la IA no puede mirar la foto". Al volver internet, la IA se
  conecta sola.

**Bici (2026-11)**
- [ ] Bicis: agrega tu bici con los km que ya tiene y pónsela a tus
  rodadas. Mira el mantenimiento; cuando cambies algo, "Hecho hoy".
- [ ] En una rodada con mapa: ⋯ › Crear segmento. Míralo en Segmentos.
  Después importa una rodada que pase por ahí: su tiempo aparece solo.
- [ ] Progreso: tus récords y el número de Eddington; los mejores tiempos
  aparecen también para tus rodadas importadas antes (tarda un poco la
  primera vez).
- [ ] El engranaje de arriba: ponte una meta y mira el anillo en Progreso.
- [ ] Bicicleta: la barra de abajo es Actividades · Progreso · + ·
  Segmentos · Bicis.
- [ ] Actividades: tarjetas con velocidad, mapa y medallas; prueba los
  filtros. Toca una rodada: abajo sigue la barra de Bici.
- [ ] "+" › Anotar a mano: aparece en la lista.

**Tu año en Manolo (2026-11)**
- [ ] Menú ☰ › "Tu año": se abre a pantalla completa. Toca a la derecha
  para avanzar y a la izquierda para volver.
- [ ] Mira que cada diapositiva entre en la pantalla (si no, se desliza).
- [ ] En Hábitos, "Ver tu año en hábitos" abre el Wrapped de Hábitos.
- [ ] "Compartir" en una diapositiva y, al final, "Compartir tu año": las
  imágenes no tienen montos de dinero.
- [ ] En diciembre: la tarjeta "Tu año" en Inicio; "Ahora no" la cierra.

**Tu semana (2026-11)**
- [ ] El lunes, en Inicio: la tarjeta "Tu semana" con la semana pasada.
  Toca "Ver mi semana".
- [ ] Mira cada área (toca una: va a su sección), "Lo mejor", "Se quedó
  atrás" y "Para esta semana". Con ‹ › ve semanas anteriores.
- [ ] "Compartir mi semana": la imagen no tiene montos de dinero.
- [ ] De vuelta en Inicio, "Listo": la tarjeta no vuelve hasta el lunes
  siguiente. "Tu semana" sigue en el menú ☰.

**Libros nivel 3: lista para el iPhone (2026-11-16)**
Un recorrido corto por todo lo nuevo (más detalle en cada lista de abajo):
- [ ] ＋ Agregar libro › Buscar "Hábitos atómicos": sale en español, con
  "Original: Atomic Habits"; elígelo y mira "¿Cuántas páginas tiene tu
  libro?" (la recomendada ya puesta).
- [ ] Abre un libro: toca el autor (su ficha), mira sus temas y "De qué
  trata"; si lo estás leyendo, "¿Para cuándo lo quieres terminar?".
- [ ] Arriba de tu lista: "Completar mi biblioteca" (nada cambia sin tu OK).
- [ ] Debajo de "¿Qué leo después?": "Si te gustó…" (con 4 o 5 estrellas
  en algún libro terminado).
- [ ] Prueba en modo claro y en oscuro (☰ › Apariencia).

**Libros: "Si te gustó…" (2026-11)**
- [ ] Califica con 4 o 5 estrellas un libro que terminaste.
- [ ] En Libros, debajo de "¿Qué leo después?", mira "Si te gustó…": cada
  idea dice por qué. Toca "Ver las…" para verlas todas.
- [ ] Toca "✕" en una que no te interese: desaparece. Toca "＋ Quiero
  leer" en otra: se abre "Agregar libro" lleno; guárdalo.

**Libros: completar tu biblioteca (2026-11)**
- [ ] Arriba de tu lista de libros, toca "Completar mi biblioteca".
- [ ] Mira lo que propone para cada libro. Toca "Usar" en uno y "Dejar como
  está" en otro.
- [ ] Abre el libro que usaste: tiene lo nuevo, y tus páginas, estrellas y
  fechas siguen igual. Si algo no te gustó, vuelve y toca "Deshacer".

**Libros: temas y "De qué trata" (2026-11)**
- [ ] Agrega un libro buscándolo: en su ficha salen sus temas en español.
  Toca uno: la lista muestra tus libros de ese tema.
- [ ] En la ficha, "De qué trata": ¿el resumen es de ese libro? Toca la
  fuente para verla.
- [ ] Estadísticas › "Lo que más lees": cada género dice sus páginas.

**Libros: la ficha del autor (2026-11)**
- [ ] Abre un libro tuyo y toca el nombre del autor: ¿sale su foto, quién
  es y un resumen en español? ¿Es la persona correcta?
- [ ] Abajo, "Sus libros más leídos": toca "＋ Quiero leer" en uno: se
  abre "Agregar libro" con todo lleno. Guárdalo.
- [ ] Vuelve a abrir la ficha del mismo autor con el modo avión: abre
  igual.

**Libros: las páginas de tu edición (2026-11)**
- [ ] "Agregar libro" › busca "habitos atomicos" y toca el primero: debajo
  de "Páginas" pregunta "¿Cuántas páginas tiene tu libro?" con las
  ediciones en español. Toca la que se parece a la tuya (o escribe las
  páginas de tu libro): cambian las páginas.
- [ ] Escanea el código de barras de un libro que tengas: arriba dice "Tu
  edición (por el código de barras)" con sus páginas. ¿Coinciden con la
  última página de tu libro?
- [ ] En un libro que estás leyendo: ábrelo y toca "En 2 semanas": en
  "Sigue leyendo" sale "🎯 Para el …: N páginas por día".

**Libros: buscar un libro (2026-11)**
- [ ] Libros › "Agregar libro" › en "Buscar el libro" escribe "padre rico
  padre pobre": el primero es "Padre rico, padre pobre" de Robert T.
  Kiyosaki y abajo dice "Original: Rich Dad, Poor Dad". Tócalo: se llenan
  el título en español, el autor y el género. Guárdalo y abre su ficha:
  dice el título original.
- [ ] Escribe "paulo coelho": dice "Libros de Paulo Coelho" y salen sus
  libros, El alquimista primero.
- [ ] Busca un libro que tengas en casa: ¿sale primero el de verdad y con
  el título como lo tienes? Si no, mándame una captura.

**La app abre más rápido (2026-11)**
- [ ] Cuando aparezca "Nueva versión disponible", toca "Actualizar".
- [ ] Cierra Manolo del todo (desliza hacia arriba) y ábrelo: Inicio
  aparece más rápido que antes.
- [ ] En modo avión: abre Manolo y entra a Hábitos, Finanzas y la Biblia.
  Si descargaste la Biblia, busca una palabra con la lupa.

**Modo claro (2026-11)**
- [ ] Inicio › abajo "Apariencia" › "Claro": todo se pone claro al
  instante. Recorre Hábitos, Ejercicio, Finanzas y la Biblia: ¿algo no se
  lee o se ve raro? Avísame con una captura.
- [ ] Arriba, la hora y la batería se leen (la franja queda oscura).
- [ ] "Automático": en Ajustes del iPhone › Pantalla y brillo, cambia entre
  Claro y Oscuro y vuelve a Manolo: cambia solo.
- [ ] "Oscuro": la app queda como siempre.

**Rutinas del gimnasio: guardar lo que cambiaste (2026-11)**
- [ ] Empieza una rutina, quita un ejercicio, agrega otro y haz una serie de
  más en alguno. "Terminar": al final del resumen sale "Hoy cambiaste…" con
  la lista. Quita la marca de algo y "Guardar en la rutina"; ábrela en el
  editor: tiene lo marcado y los mismos pesos.
- [ ] Toca "Deshacer": la rutina vuelve a como estaba.
- [ ] Entreno libre (sin rutina) › "Terminar" › "Guardar como rutina":
  aparece en tus rutinas.
- [ ] Editar una rutina, cambiar algo y tocar la ✕: pregunta "¿Salir sin
  guardar?".

**Rutinas de Running desde la app (2026-11)**
- [ ] Running › Rutinas › "＋ Nueva": aparece una rutina de ejemplo (20 min).
  Ponle un nombre, cambia el "4" de la serie y un tiempo, y "Guardar
  rutina": queda al final de la lista.
- [ ] Toca la rutina nueva: muestra sus intervalos; "Iniciar" funciona como
  siempre (pitidos y voz).
- [ ] ⋯ › "Editar": cambia algo y guarda. ⋯ › "Duplicar": aparece la copia
  debajo. ⋯ › "Hacer la siguiente": sube arriba.
- [ ] Escribe 0 min 3 s en un intervalo y guarda: no deja y dice qué paso.

**Biblia en audio (2026-11)**
- [ ] Biblia › abre el lector › toca los **audífonos** arriba: se oye
  "Juan, capítulo 3" (o el que tengas abierto) y luego cada versículo; el
  que suena se ve resaltado.
- [ ] Toca ⏸ y después ▶: sigue desde el mismo versículo. Prueba ⏭ y ⏮.
- [ ] Toca "1×" varias veces: cambia la velocidad.
- [ ] ⚙️ › elige otra voz y toca "Probar la voz".
- [ ] Abre el Salmo 117 (es corto) y escúchalo entero: sigue solo con el
  118 y aparece "quedó como leído hoy" con "Deshacer".
- [ ] Toca un versículo › "Escuchar": lee desde ahí.
- [ ] Mientras suena, sal de la app y vuelve: quedó en pausa y lo dice.
- [ ] Si no se oye nada: sube el volumen, quita el modo silencio y dime.

**Pago mínimo, Biblia en papel y arreglos (2026-11)**
- [ ] ~~Finanzas › Tarjetas: el pago mínimo~~ (ya no existe desde D-165:
  ver "Tarjetas: seguros y mantenimiento").
- [ ] Biblia: en "Leí en mi Biblia" toca "✓ Leí …": queda marcado y ofrece
  el siguiente. Toca "Deshacer" una vez.
- [ ] "Elegir otros capítulos" › un libro › toca 2 o 3 números: quedan en
  verde. Toca uno otra vez: se quita.
- [ ] Biblia › Progreso › un libro: misma hoja para marcar.
- [ ] Escribe algo (por ejemplo una nota de un hábito), cierra el teclado
  y baja hasta el final: la barra de abajo queda abajo (no a media
  pantalla).
- [ ] Medir tiempos › Plan de la mañana: los dos campos de hora caben en
  la tarjeta.

**Copia de seguridad (2026-11)**
- [ ] Inicio › abajo "Copia de seguridad" › "Descargar copia de todo" ›
  "Guardar archivo" › "Guardar en Archivos" (en iCloud Drive).
- [ ] Ábrelo de nuevo: dice cuándo guardaste la última copia.
- [ ] "Elegir archivo de copia" › elige el archivo recién guardado: dice
  "Ya tienes todo" (no agrega nada repetido).
- [ ] Borra un gasto de prueba en Finanzas, restaura la copia: aparece
  "Esto se agregaría: 1"; "Agregar lo que falta" lo trae de vuelta, y lo
  demás queda igual.
- [ ] Abajo aparece "Copias automáticas" con la de antes de restaurar.
- [ ] Menú ☰ › "Copia de seguridad" también la abre.

**Lugares (2026-11)**
- [ ] Inicio › "Lugares" › ＋: escribe un nombre, toca las estrellas y
  "¿Volverías?", y Guardar (menos de 15 segundos).
- [ ] Abre otro ＋, escribe algo y cierra la hoja sin guardar; ábrela de
  nuevo: sigue lo que escribiste.
- [ ] "Más detalles" › "Agregar foto": saca una foto; guarda y abre el
  lugar: se ve la foto.
- [ ] En un lugar: "＋ Plato" (márcalo como favorito) y "＋ Visita" con
  gasto: te pregunta si lo pasas a Finanzas; prueba "Agregar a Finanzas" y
  guarda en la hoja de Finanzas.
- [ ] "Quiero ir" › agrega uno › "Ya fui": califícalo y pasa a Visitados.
- [ ] Busca un plato; prueba los chips de Tipo y Ordenar.
- [ ] "¿Dónde como hoy?" y "Estadísticas".
- [ ] Borra un lugar y toca "Deshacer" (vuelve con todo).
- [ ] Con modo avión: abre Lugares y agrega uno (se sube al volver la
  conexión).

**Finanzas: disponible por día (2026-11)**
- [ ] Finanzas › Resumen: arriba, "Disponible por día" = lo que registraste
  de ingresos este mes ÷ los días del mes (si presupuestaste 5000 y
  recibiste 3000, dice Bs 100).
- [ ] Toca ⓘ: la cuenta con tus números.
- [ ] Anota un gasto: "Te queda por día desde hoy" baja al instante; si
  baja de tu disponible, el aviso pasa a ámbar.
- [ ] Inicio › "Mi día": "Para gastar hoy" dice lo mismo.

**Libros, Biblia y Medir tiempos: lista final (2026-11, unos 30 min)**
Sigue este orden. Abajo están las listas de cada parte, por si quieres
probar más.

*Leo la Biblia dentro de Manolo (también sin internet)*
- [ ] Biblia › «Leer la Biblia»: lee un capítulo, desliza el dedo para
  pasar al siguiente y toca «Marcar como leído».
- [ ] «Aa» › «Descargar la Biblia» (con wifi). Pon modo avión y abre otro
  libro: se lee igual.

*Sigo un plan y memorizo versículos*
- [ ] Biblia › «Planes» › elige uno › «Empezar hoy». Arriba dice la
  lectura de hoy: «Leer» y márcala como leída.
- [ ] En el lector toca un versículo › 🧠 «Memorizar». En Biblia,
  «Repasar» › «¡Lo sabía!».

*Mido mis sesiones de lectura y sé cuándo termino cada libro*
- [ ] Libros › «Sigue leyendo» › «▶ Leer ahora». Bloquea el iPhone 2
  minutos y vuelve: el reloj siguió. «Terminar», pon la página y guarda.
- [ ] Abre ese libro: tu velocidad y cuándo lo terminas.

*Agrego libros escaneando o importando*
- [ ] «Agregar libro» › «📷 Escanear el código de barras» › foto de la
  contratapa, de cerca: aparece tu libro.
- [ ] (Si usas Goodreads o Kindle) Libros › abajo, «Importar».

*Medir tiempos: mi mañana en vivo, se llena sola y me arma el plan*
- [ ] Medir tiempos › «🗓️ Plan de la mañana»: pon a qué hora te levantas y
  a qué hora tienes que estar listo.
- [ ] Una mañana: «▶ Empezar mi mañana» y «Siguiente» en cada paso. Debajo
  del reloj dice si vas adelantado o atrasado; al final, el resumen.
- [ ] Corre o entrena con Manolo: en Medir tiempos, Correr o Ejercicio de
  hoy aparecen solos con «⚡».
- [ ] Inicio › «Mi día»: tu mañana, el libro que lees y el repaso de hoy
  (5 filas como mucho).

*Mis versículos, libros, frases y tiempos de siempre siguen intactos*
- [ ] Biblia: tus versículos de antes, la racha y el calendario.
- [ ] Libros: tus libros y frases de antes, con fechas, estrellas y
  opiniones.
- [ ] Medir tiempos › «Tus días»: tus días de antes con sus tiempos;
  «Línea base» con tus primeros 30.
- [ ] «Exportar» en Biblia, Libros y Medir tiempos: «Guardar en Archivos».

*Nada más de Manolo se rompió*
- [ ] Marca un hábito, anota un gasto y abre una rutina de Gimnasio: todo
  como antes.

**Login**
- [ ] Al tocar la contraseña aparece el teclado de números.
- [ ] "Usar teclado de letras" cambia al teclado normal y vuelve.
- [ ] El ojo muestra y oculta la contraseña.
- [ ] Contraseña equivocada: mensaje de error, no entra.

**Avisos de acceso (admin)**
- [ ] Iniciar sesión con otra cuenta (o en otro equipo) → en tu cuenta la
  campana muestra el número; al abrirla se ve usuario y hora y se marca leído.
- [ ] Con una cuenta que no es admin no aparece la campana.

**Deslizar para cerrar**
- [ ] En Finanzas toca **+**: baja la hoja con el dedo; a mitad de camino y
  soltando vuelve; bajándola más (o con un tirón) se cierra.
- [ ] Lo mismo en el detalle de un hábito y en el selector de categorías.

**Hábitos: categorías y siguiente nivel (2026-11)**
- [ ] Al abrir Hábitos aparece una vez "Temporada 2: ahora subir cuesta
  más" con tu nivel y rangos de antes y de ahora; "Entendido". No aparecen
  celebraciones de golpe.
- [ ] Logros › Logros: tarjeta "Temporada 1" y tus logros de siempre como
  conseguidos. Arriba: "Te faltan N XP para el nivel…".
- [ ] Un hábito › detalle: debajo del rango, tu techo con tu constancia y
  cuántos días faltan para la próxima división.
- [ ] Ajustes › Categorías: crea una (nombre, color, emoji), ordénalas,
  "Asignar categorías" a los que no tienen. Prueba una "Sugerida".
- [ ] Hoy: chips de categoría arriba (con pendientes), "Categoría" para
  agrupar, "Ocultar hechos", colores en cada fila, aviso "Te faltan N de…".
- [ ] Mantén presionado un hábito: parcial, mínima, saltar y nota.
- [ ] Racha que perdona: en el detalle de un hábito, "Racha que perdona"
  con tus perdones; si ayer se te pasó, en Hoy dice "🛡 ayer se salvó tu
  racha" y el número sigue.
- [ ] Toca el nombre de un grupo (agrupado por categoría): su página con
  nivel, semana y mes, mapa de calor, ranking y logros. "Atrás" vuelve.
- [ ] Estadísticas: toca una categoría arriba; "Por categoría" y el radar.
- [ ] Vincula tu hábito de correr con Running (Editar › Más opciones › Se
  marca solo); acepta rellenar; guarda o importa una carrera: se marca.
- [ ] + › Plantillas: busca "agua", elige, cambia la meta y crea.
- [ ] Ponle hora a un hábito: se ordena dentro de su momento.
- [ ] Scalping sigue igual (tarjeta, sesiones, pantalla propia).

**Running al nivel de Strava (2026-11)**
- [ ] Running → **+** → Importar → elige el ZIP de Strava (o un .gpx/.fit
  de Archivos): la vista previa muestra cuántas, cuáles ya estaban y las que
  se unen a una rutina; Guardar.
- [ ] En Actividades cada carrera tiene su tarjeta con el trazo; tócala.
- [ ] En el detalle: mapa con calles (con internet), desliza el dedo sobre
  el gráfico y mira el punto en el mapa; parciales; Resumen inteligente.
- [ ] Compara 1–2 carreras con Strava: distancia (±2 %), tiempo en
  movimiento (±3 %) y desnivel (±15 %).
- [ ] ⋯ → Crear segmento; luego pestaña Segmentos.
- [ ] Compartir → la imagen se abre en el menú de compartir del iPhone.
- [ ] Progreso: totales, diario, mejores marcas, forma y fatiga, mapa de
  calor; ⚙ Ajustes: FC, metas, zapatillas, "Exportar todo".
- [ ] Modo avión: Actividades, un detalle (con el trazo) y Progreso se ven.

**Scalping**
- [ ] En Hábitos toca **Agregar** en la sugerencia de Scalping: aparece la
  tarjeta "Día 1/180…".
- [ ] Toca **Mañana · 5 min**: queda marcado; ciérrala y ábrela: sigue marcado.
- [ ] Abre la tarjeta › **Iniciar guiado**: la pantalla no se apaga, suena un
  pitido en cada paso y al final la sesión queda hecha.
- [ ] Revisa Progreso, Semana, Guía y Ajustes.

**Ejercicio: Rutina en casa (2026-11)**
- [ ] Ejercicio › Entrenamiento: abajo de tus rutinas, "Rutinas listas" ›
  "Rutina en casa — Glúteo & Full Body" (un lunes dice "Hoy: Día A").
- [ ] Ábrela: el día de hoy está destacado; cambia entre A, B y C.
- [ ] Marca algunas series, cierra Manolo y vuelve: siguen marcadas.
- [ ] "Terminar el día y guardar": aparece en Perfil (historial) y el
  mapa muscular pinta glúteos.
- [ ] Con modo avión, la rutina se abre igual.
- [ ] En el teléfono de tu novia, con su cuenta: la ve y la sigue igual.

**Hábitos: "¿Que se marque solo?" (2026-11)**
- [ ] Abre Hábitos › Hoy: si "Correr" no estaba vinculado, arriba dice
  "Correr puede marcarse solo…". Toca "Que se marque solo".
- [ ] Si hoy registraste una carrera, "Correr" queda hecho al instante;
  si te ofrece marcar días anteriores, acepta.
- [ ] Mañana, guarda o importa una carrera en Running y vuelve a Hábitos:
  "Correr" ya está marcado (con ⚡ Running).

**Medir tiempos: promedio por día (2026-11)**
- [ ] Medir tiempos › Promedios › "Por día": siete barras de lunes a
  domingo. Toca "Lu": la tabla dice cuánto tardas en promedio cada lunes.
  Con ‹ › pasas de día.

**Medir tiempos: plan de la mañana, estadísticas y experimentos (2026-11)**
- [ ] Medir tiempos › «🗓️ Plan de la mañana»: pon a qué hora te levantas y
  a qué hora tienes que estar listo. Mira si te sobra tiempo; toca «Sá».
- [ ] «▶ Empezar mi mañana»: debajo del reloj dice si vas adelantado o
  atrasado según tu plan; al final, a qué hora terminaste.
- [ ] «📊 Estadísticas»: toca otra actividad. «🧪 Experimentos › ＋ Nuevo».
- [ ] Inicio › «Mi día»: tu mañana, el libro que lees y el repaso de hoy.
- [ ] Hábitos › editar un hábito › «Se marca solo» › «Medir tiempos» ›
  elige «Rutina de la mañana».

**Medir tiempos: Mi mañana, ⏱ Medir y se llena sola (2026-11)**
- [ ] Inicio › Medir tiempos › «▶ Empezar mi mañana»: haz cada paso y toca
  «Siguiente». Si algo hoy no lo haces, «Saltar». Al final mira el resumen.
- [ ] En una actividad, «⏱ Medir»; bloquea el iPhone un minuto y vuelve: el
  reloj siguió. «Terminar y guardar».
- [ ] «⚙️ Tus actividades»: crea una nueva con emoji y súbela con ↑.
- [ ] Después de correr o entrenar con Manolo, abre Medir tiempos: Correr o
  Ejercicio de hoy aparecen solos con «⚡».

**Libros: estadísticas y «Tu año en libros» (2026-11)**
- [ ] Libros › Estadísticas: mira el calendario del mes; toca un día en
  color y lee qué leíste. Toca ‹ para ver el mes pasado.
- [ ] Más abajo: «Tiempo leyendo» y «Velocidad» (si usaste «Leer ahora»).
- [ ] Toca «🎉 Tu año en libros 2026» › «Compartir como imagen»: elige
  WhatsApp o «Guardar imagen».

**Libros: escanear el código de barras (2026-11)**
- [ ] Libros › «Agregar libro» › «📷 Escanear el código de barras» ›
  «Sacar foto del código»: saca la foto de la contratapa de cerca. En un
  segundo dice «Leí el ISBN…» y aparece tu libro para tocarlo.
- [ ] Prueba «Cámara en vivo»: pon el código dentro del recuadro. Si no lo
  lee en unos segundos, aleja un poco el teléfono (o usa la foto).
- [ ] Guarda el libro y ábrelo: en su ficha aparece «ISBN».

**Libros: importar (2026-11)**
- [ ] Si usas Goodreads: en la web, «Export Library»; guarda el .csv en
  Archivos. En Manolo, Libros › abajo «Importar» › elige el archivo: mira
  la vista previa y toca «Agregar».
- [ ] Con un Kindle: copia «My Clippings.txt» al iPhone y elígelo: llegan
  tus subrayados como frases.

**Libros: frases de hoy, favoritas, etiquetas y compartir (2026-11)**
- [ ] Libros: arriba, "Frases de hoy" › "Repasar". Toca ❤️, 👍 o 👎 en cada
  una; en una, "☆ Favorita" y "Compartir" (se abre el menú del iPhone).
- [ ] Al final, elige cuántas frases por día (1, 2 o 3).
- [ ] "Frases": abre una frase y ponle una etiqueta; filtra por ella y por
  "★ Favoritas".

**Libros: ¿Qué leo después?, sagas y notas (2026-11)**
- [ ] Libros: debajo de "Sigue leyendo", "¿Qué leo después?" con 3 libros y
  su razón. "Ver los…": pon uno en Alta y míralo subir; "Empezar" otro.
- [ ] Edita un libro: saga y número (por ejemplo Harry Potter, 2).
- [ ] En un libro, "＋ Nota" › "Aplicar" › escribe y guarda; tócala para
  editarla.

**Libros: Leer ahora, Abandonado, releer y audiolibros (2026-11)**
- [ ] Libros › "Sigue leyendo" › "▶ Leer ahora": corre el reloj. Bloquea el
  teléfono un par de minutos y vuelve: el tiempo siguió.
- [ ] "Terminar": pon la página a la que llegaste y "Guardar": dice cuántas
  páginas, minutos y páginas por hora. Abre el libro: tu velocidad y
  cuánto tiempo te falta.
- [ ] En un libro: "Dejar de leerlo" (queda en Abandonado) y "Retomar".
- [ ] En uno terminado: "📖 Leer de nuevo"; abajo dice "Lecturas
  anteriores".
- [ ] "Agregar libro" › Audiolibro › duración 10:30; "Anotar avance" con
  horas y minutos.

**Biblia: planes, progreso, memorizar y temas (2026-11)**
- [ ] Biblia › "Planes" › "Evangelios en 30 días" › "Empezar hoy". Arriba
  dice "Hoy: Mateo 1-2". Toca "Leer", lee y toca "Marcar como leído";
  sigue con el próximo. Al terminar, la tarjeta dice ✓.
- [ ] La racha sube aunque no anotes versículo; en "Calendario" el día
  tiene un punto verde; en Inicio, "Mi día" dice "Biblia leída hoy".
- [ ] Biblia › "Progreso": toca Mateo y luego un capítulo: se abre.
- [ ] En el lector toca un versículo › 🧠 Memorizar. En Biblia, "Repasar":
  prueba "Ocultar palabras" y "Escribirlo"; toca "¡Lo sabía!".
- [ ] "Anotar versículo": elige temas (fe, paz) y guarda; en la lista,
  filtra por "paz".
- [ ] ⚙ Ajustes › "Versículo de arriba: también de tus favoritos" (con
  algún ★ favorito): en Inicio, un día sí y otro no sale uno tuyo.

**Biblia: marcar, anotar, buscar y compartir (2026-11)**
- [ ] En el lector, toca dos versículos seguidos: abajo aparece la barra
  con la cita. Toca el amarillo: quedan resaltados.
- [ ] Toca uno y ★: queda con estrella. Toca uno y ✎: escribe una nota y
  guarda; aparece ✎ al final; tócalo para leerla.
- [ ] Toca uno y "Anotar": se abre "Anotar versículo" con todo puesto;
  guarda y míralo en tu lista (dice RV1909).
- [ ] Toca uno y "Compartir": se abre el menú del iPhone con la imagen.
- [ ] 🔍: busca "no temas" y toca un resultado.
- [ ] Biblia › "Marcados": están tus favoritos, notas y resaltados.
- [ ] "Anotar versículo": elige Salmos, 23 y 1: el texto se completa solo.

**Biblia: leer dentro de Manolo (2026-11)**
- [ ] Biblia › "Leer la Biblia": abre Mateo 1. Toca "Mateo 1 ▾", busca
  "juan", elige Juan y el capítulo 3.
- [ ] Desliza el dedo a la izquierda: pasa a Juan 4 (a la derecha vuelve).
- [ ] «Aa»: agranda la letra; apaga "Ortografía actual" y mira "á su
  Hijo"; vuelve a prenderla.
- [ ] Al final del capítulo, "Marcar como leído" → "✓ Leído hoy".
- [ ] Cierra con la ✕ (o el gesto de volver): la tarjeta dice "Seguir
  leyendo · Juan …".
- [ ] «Aa» › "Descargar la Biblia" (con wifi). Pon modo avión y abre otro
  libro: se lee igual.

**Reconocer ejercicios (2026-11)**
- [ ] Ejercicio → si hay "Ejercicios sin reconocer", mira si aparece
  «¿Es …?» con el ejercicio correcto; tócalo y el nombre desaparece de la
  lista (y empieza a pintar el mapa).
- [ ] Al agregar un ejercicio, escribe "press plano manc", "jalon",
  "hip th", "remo maq", "rdl": el que buscas sale primero.
- [ ] Escribe con errores ("sentadiya", "press vanca"): igual lo encuentra.

**Mi día (2026-11)**
- [ ] Abre Manolo: arriba de Inicio está "Mi día" con la fecha y cuántas
  cosas te quedan. Revisa que cada fila diga lo correcto (entreno,
  hábitos, versículo, para gastar hoy, Running) y que al tocarla te lleve
  a su sección.
- [ ] Marca un hábito y vuelve a Inicio: el número cambia.
- [ ] "Ocultar «Mi día»" la quita; ciérrala y ábrela: sigue oculta.
  "Mostrar «Mi día»" (al pie) la trae.

**Ejercicio inteligente (2026-11)**
- [ ] Abre una rutina y toca el nombre de un ejercicio: la ficha muestra la
  demo (2 fotos que se alternan; ⏸ la pausa), "Cómo se hace", "Ver video",
  Historial, Récords y alternativas. Con modo avión, las demos de tus
  rutinas se siguen viendo.
- [ ] Empieza la rutina de hoy: cada ejercicio dice qué peso usar y por qué
  ("Subes: la última vez…"); toca "Calentamiento" y "Discos".
- [ ] Marca una serie: arranca el descanso; con la pantalla encendida
  suenan 3-2-1 y la voz dice "Descanso terminado. Siguiente: …".
- [ ] Anota el RIR en una serie; prueba una superserie (⋯ › Superserie).
- [ ] Termina: el resumen dice "En pocas palabras" (récords, comparación,
  qué queda cansado), elige el esfuerzo y toca "Compartir imagen".
- [ ] Gimnasio › Ajustes del gimnasio: cambia tu barra o tus discos; el
  entreno muestra los discos por lado con tu equipo.
- [ ] Entrenamiento: la tarjeta de arriba dice qué entrenar hoy. El día
  después de una carrera larga debería proponer otra rutina ("Hacer X
  igual" sigue a mano).
- [ ] Baja: "Recuperación" (figura con colores), "Carga de la semana" y
  "Series por músculo" (con lo que te queda del plan).
- [ ] "Crear rutinas para mí": 3 días, 45 min → Ver propuesta; cambia y
  quita un ejercicio; Guardar. Tus rutinas de antes siguen igual y el plan
  solo se llenó en días libres.
- [ ] Perfil: "Tu semana" (Compartir mi semana) y los gráficos Fuerza,
  Volumen, Frecuencia y Peso.
- [ ] Rangos, Feed y el calendario siguen como antes.

**Hábitos, Ejercicio, Finanzas (como antes)**
- [ ] Marcar y desmarcar un hábito; crear uno con nota y ver la nota.
- [ ] Gimnasio: empezar una rutina, marcar series (✓), terminar y ver que
  los botones Finalizar/Descartar no quedan tapados.
- [ ] Ejercicio › Perfil: el gráfico y los períodos se ven bien.
- [ ] Finanzas: anotar un gasto y verlo en Movimientos y en Presupuesto.

**Running: resumen semanal**
- [ ] Arriba se ve la semana actual con Distancia y Tiempo y el gráfico de
  12 semanas; tocar otro punto muestra esa semana.
- [ ] Tocar "Tiempo" cambia el gráfico a horas/minutos.

**Rutinas guiadas (CSV de varios días)**
- [ ] "Descargar plantilla" (plan de 3 días), editarla o usarla tal cual e
  "Importar CSV": la vista previa muestra Día 1, 2 y 3; guardar.
- [ ] La lista muestra Día 1 con "Siguiente". Tocarlo, Iniciar: la pantalla
  **no se apaga** sola (iOS 18.4 o más nuevo).
- [ ] **Con música sonando**: se oyen los pitidos 3-2-1 y la voz en cada
  cambio, y la música sigue.
- [ ] Con el interruptor de silencio activado: anotar si se oyen los
  pitidos/voz (depende de iOS).
- [ ] Apagar "Sonido" y "Voz": ya no suenan; el aviso grande sigue.
- [ ] Al terminar: resumen; anotar km (opcional) y guardar → aparece en
  "Tus carreras" con "Rutina" y el Día 1 pasa al final de la lista.
- [ ] Cerrar Manolo a mitad de una rutina en pausa y volver a abrirlo: la
  recupera.
- [ ] Borrar una rutina: su historial sigue en "Tus carreras".

**Bicicleta**
- [ ] Registrar una rodada a mano: suma en el resumen de la semana.

**Sin conexión**
- [ ] Modo avión: Manolo abre, se puede marcar un hábito y aparece "Sin
  conexión"; al volver internet se sincroniza solo.
- [ ] Hacer una rutina en modo avión: funciona igual y se sube al volver
  internet.
