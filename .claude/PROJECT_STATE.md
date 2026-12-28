# Estado del proyecto

Actualizado: 2026-12-28 (videos que guían en Movilidad, D-193).

- **Videos de Movilidad (2026-12-28)**: cada uno de los 11 movimientos de sus dos
  rutinas tiene un video corto en bucle y sin sonido (`img/movilidad/`, 2,8 MB,
  de DVIDS, dominio público), verificado cuadro por cuadro. Se ve al tocarlo en
  la lista y arriba durante la rutina; en el lado 2 va en espejo; sin internet
  también (caché `manolo-videos`). `js/movilidad-videos.js`,
  `scripts/build-mov-videos.mjs`, `docs/MOVILIDAD.md` (D-193). En "hombros y
  cuello" el cuello va de lado a lado (no se halló uno libre con el círculo
  entero). Falta que el dueño lo pruebe.

- **Movilidad en Entrenamiento (2026-12-27)**: salió de Inicio y vive en Ejercicio
  › Entrenamiento (`#movilidad`, con la barra de Ejercicio), al lado de las
  rutinas y entre ellas. Se empieza desde cualquier pantalla
  (`data-mov-rutina`) y al terminar se sigue ahí: "Calienta antes" y "Hoy toca
  Movilidad" en "¿Qué entreno hoy?", "Ahora estira" en el resumen del entreno y
  en Rutinas listas, y en Running. Un día del plan semanal puede ser Movilidad
  (`plan_semanal.dias = "movilidad"`). Punto verde en la semana y en el
  calendario del año. Siguen siendo sus dos rutinas de 3 minutos y todo su
  historial. `docs/MOVILIDAD.md` (D-192). Falta que el dueño lo pruebe.

- **Fotos de progreso (2026-12-27)**: pestaña nueva **Fotos** en Ejercicio
  (`#ej-fotos`). Se sacan con la cámara de Manolo (la anterior encima,
  temporizador, las 3 seguidas) o se eligen de la galería (cada una con la fecha
  que trae); se comparan con una línea, al lado o una tras otra, con el peso, los
  entrenos y la fuerza entre las dos. En su cuenta (`ej_fotos` y
  `ej_fotos_grandes`, una por documento) y en el teléfono. Solo las ve su
  dueño: ni Feed, ni IA. `js/ej-fotos*.js`, `docs/FOTOS_PROGRESO.md` (D-190).
  Falta que el dueño lo pruebe. Con la quinta pestaña, el vidrio de la barra de
  abajo quedaba corrido (video del dueño): ahora se mide sobre cada pestaña, en
  todas las barras (`sitioVidrio` en `js/modules.js`, D-191).

- **La coma y los Kegel (2026-12-25)**: los pesos se escriben "22,5": el campo de
  números del teléfono se comía la coma (quedaba 225), así que ahora ningún
  campo con decimales es `type="number"` en toda la app (`js/decimal.js`; una
  prueba lo vigila). Los **Kegel** se anotan solo con repeticiones (tipo `reps`,
  por el nombre: `js/ej-sin-peso.js`): sin KG en el entreno ni en la rutina, sin
  "Sube a 2,5 kg", sin volumen ni récords en kg; lo que ya tenía guardado no se
  toca, solo se muestra sin peso. (D-188, D-189). Falta que el dueño lo pruebe.

- **Tarjetas: la fecha y el mínimo (2026-12-24)**: cada seguro y el
  mantenimiento tienen el día en que se debitan y ese día se anotan solos, una
  vez por pago (`anotarDebitos` en `js/finanzas/app.js`; la lógica en
  `js/finanzas/tarjetas.js` y `datos.js`); borrarlo lo salta esa vez. Los de
  "Pagos recurrentes" tienen "Anotarlo solo" (los nuevos con tarjeta, prendido).
  Cada tarjeta muestra los suyos con la próxima fecha y el **mínimo para
  vigentar**: el % que pide su banco de lo que debe + los seguros, o lo que dice
  su extracto; sin el dato no se inventa. `docs/FINANZAS.md` (D-186, D-187).
  Falta que el dueño ponga las fechas y el %.

- **"Buscarla en la tienda" (2026-12-22)**: en cada prenda, con el código de la
  etiqueta (escrito o con una foto) o solo con la marca, la IA la busca en el
  catálogo de su tienda y muestra lo que encontró al lado de su foto; nada
  cambia hasta "Es esta" (queda la foto del catálogo, el modelo y su link; la
  suya sigue). `js/ropa-catalogo*.js`, puente versión 15 (`/catalogo`),
  `docs/ROPA.md` (D-184, D-185). Instalado y probado con tiendas de verdad: con
  el código, en Gap, Levi's, Nike y otras, sale directo en segundos y por unos
  2 centavos; Zara, H&M, Adidas y otras no dejan traer su foto (va el link). El
  puente corre cerca de Estados Unidos. Falta que el dueño lo pruebe.

- **Tus prendas con su nombre y personas que te inspiran (2026-12-22)**: cada
  prenda se llama por lo que es, su color y su marca ("Jean Azul Gap"), sin
  repetir, y la IA las conoce así ("haz outfits con el Jean Azul Gap"); a las
  que no tienen marca se les pone de un toque (`js/ropa-marcas.js`).
  **"Personas que me inspiran"** (Inspiración): un famoso con su nombre, un
  amigo con fotos de sus outfits (solo la ropa; su nombre no se manda) o
  contándolo; dice cómo se viste y se corrige; "Con el estilo de" en Outfits
  (uno, otro o una mezcla) y con el estilista; qué tienes y qué te falta
  (`ropa_personas`, `js/ropa-personas*.js`, puente versión 14 instalado).
  Las prendas que el modelo de imágenes rechazaba van de nuevo con la etiqueta
  tapada, y las que ya habían quedado sin planchar se rehacen con un botón.
  `docs/ROPA.md` (D-181, D-182, D-183). Falta que el dueño lo pruebe.

- **Ropa como una tienda (2026-12-22)**: el dueño mandó un video de un ropero
  digital. Cada foto queda sin fondo y planchada, sobre blanco (gris claro si
  la prenda es blanca), con el color corregido con el de su foto; la suya
  siempre queda (`versiones`). Se hace con el cupo gratis de su cuenta de
  Cloudflare (puente versión 13: `/recortar`, `/tienda`), sin gastar del tope.
  Las nuevas, solas; las que ya tenía, con un botón en el ropero. El ropero se
  ve como catálogo (o en tarjetas). **"¿Qué llevo puesto?"**: con una foto
  suya, la IA dice qué prendas de su ropero lleva (`/puesto`, unos 4 centavos),
  lo revisa y queda anotado para sus números y su calendario.
  `js/ropa-foto-motor.js`, `js/ropa-foto.js`, `js/ropa-puesto-motor.js`,
  `js/ropa-puesto.js`; `docs/ROPA.md`, `puente/README.md` (D-179, D-180). Falta
  que el dueño lo pruebe en el iPhone (ahí están sus fotos).

- **Más emojis para las categorías de Finanzas (2026-12-21)**: el selector
  pasó de 199 emojis en una lista a 637 en 25 temas, con buscador ("taxi",
  "luz", "iglesia"; cualquier emoji del teclado), sugeridos según el nombre
  que escribes (elige el mejor hasta que toques otro) y pestañas por tema.
  También en "Crear nueva categoría", y ✏️ para cambiar nombre o emoji de
  cualquier categoría (el id no cambia: los gastos siguen en ella).
  `js/finanzas/emojis.js` (`FinanzasEmojis`, 12 pruebas), E2E
  `categorias-emojis` (67), `docs/FINANZAS.md` (D-178). Falta que el dueño
  lo pruebe en el iPhone. (Ese día también: las rutinas no se borran solas;
  el dueño pidió no cambiar nada.)

- **Mejoras del sitio (2026-12-08)**: el dueño pidió el 1 (que abra más
  rápido), el 3 (Tarjetas en el Wrapped) y el 4 (un buscador general). Hecho
  el 3: la historia "Tarjetas" (los meses que las pagaste completas, la
  racha, lo pagado; solo para ti), con `FinanzasTarjetas.delAnio` (D-175).
  Hecho el 4: la lupa de arriba (y "Buscar" en el menú, la tecla / en la
  compu) abre `#buscar`: encuentra en todas las secciones con lo que ya está
  en memoria (sin internet, sin lecturas nuevas), por grupos, y abre la ficha
  u hoja de lo que tocas. `js/buscar-motor.js`, `js/buscar-fuentes.js`,
  `js/buscar-ui.js`, `docs/BUSCAR.md` (D-176; corrección: sin conexión, la
  barra de arriba). Hecho el 1: medido con un perfil del arranque, lo caro
  era el trabajo con los datos al abrir; `PintarAlVer` (cada sección se
  dibuja al abrirla), cuentas guardadas (ejercicios, Hábitos, Finanzas,
  íconos), directo a Inicio con la sesión de la última vez y el paquete
  achicado (`scripts/achicar.js`, acorn en `scripts/vendor/`). Números en
  `docs/PERFORMANCE.md` (D-177). Falta que el dueño lo pruebe en el iPhone.

- **Tu año como un libro con la IA (2026-12-07)**: en esa historia,
  "Escribirlo con la IA" (puente versión 12, instalado): solo le llegan cifras
  del año y de cada trimestre; escribe título, capítulos y cierre; dice cuánto
  costó, se guarda en el teléfono y "Ver el de Manolo" vuelve al de reglas.
  `docs/RESUMENES.md` (D-174). Falta que el dueño lo pruebe.

- **«Tu año» como un Wrapped (2026-12-07)**: el dueño pidió el Wrapped de
  Spotify en Manolo (prompt en `docs/WRAPPED_PROMPT.md`, "Meteme maestro").
  Historias que avanzan solas con Pausa (mantener apretado, deslizar,
  "menos movimiento"), adivinanzas, cartas que se dan vuelta (perfume y
  prenda con su foto), recibos (gastos con montos solo en pantalla), tu
  relación con cada cosa, lo primero del año, tu mejor día, tu año como un
  libro, la máquina del tiempo y tu tipo del año; Perfumes, Inversiones y
  Scalping entran; compartir cartas y recibos sin montos. Motor nuevo
  `js/wrapped-motor.js`, visor `js/resumen-anio-ui.js`, `docs/RESUMENES.md`
  (D-173). Tarjetas, para después. Falta que el dueño lo pruebe en el
  iPhone.

- **Perfumes: los parecidos (2026-12-05)**: la búsqueda con la IA (puente
  versión 11, instalado) trae de 3 a 5 perfumes parecidos con nombre, marca y
  una frase; en la ficha, "Perfumes parecidos" (con "Lo tienes ›" si está en
  tus listas). `docs/PERFUMES.md` (D-172). Falta que el dueño lo vea.

- **Perfumes: la foto del frasco (2026-12-04)**: el dueño dijo que las fotos
  salían mal. El puente (versión 10, instalado) solo usa páginas de ESE
  perfume (marca y nombre en la dirección) y la IA mira la foto antes de
  usarla; si ninguna es segura, sin foto (y lo dice). Si ya tenía foto, la
  que encontró se ofrece ("Usar esta foto"). Tarjetas con la foto vertical.
  `docs/PERFUMES.md` (D-171). Falta que el dueño lo pruebe.

- **Perfumes: sus datos de internet (2026-12-04)**: con el nombre, "Buscar
  sus datos en internet" (la IA, por el puente de Ropa, versión 9 instalada)
  trae la foto del frasco, las notas, la reseña promedio de la comunidad, el
  clima, el momento, las ocasiones, para qué situación es ideal, cuánto dura,
  la estela, cómo huele y a qué se parece; solo llena lo vacío y se revisa
  antes de guardar. En la ficha, "Lo que dice la comunidad". Unos US$ 0,05 a
  0,20 por búsqueda (el mismo tope de la IA). `docs/PERFUMES.md` (D-170).
  Falta que el dueño haga una búsqueda de verdad en el iPhone.

- **Perfumes (2026-12-03)**: sección nueva en Inicio con barra propia
  (Colección · Hoy · ＋ · Quiero · Números). Los perfumes que tiene (frasco,
  decant o muestra, con foto), los que probó, los que quiere y los que ya no
  tiene; calificar del 1 al 10 en 8 aspectos (o su propia nota), notas y
  familias, cuánto le queda, el diario de cuándo se los pone (cuánto duran,
  cumplidos), "¿Qué me pongo hoy?" con el clima de Ropa, "va con tu gusto" en
  lo que quiere, "Lo compré" (con Finanzas en Higiene y fragancias) y Tus
  números. Entra en la copia de seguridad. `docs/PERFUMES.md` (D-169). Falta
  que el dueño lo pruebe en el iPhone.

- **Finanzas: seguros y mantenimiento de las tarjetas (2026-11-25)**: el
  dueño paga siempre todo, así que ya no hay pago mínimo (D-121 queda
  reemplazada). En cada tarjeta anota sus seguros y el mantenimiento (mismo
  monto cada mes); la tarjeta dice "Para no pagar intereses: Bs X" (lo que
  gastó + esos cargos), "Pagar todo" los anota como gastos de la tarjeta al
  guardar el pago y queda "Este mes ya pagaste todo". También en el Resumen,
  Atención, Análisis y Mi día (D-165). Al tocar una tarjeta, de qué gastos
  sale (gastos, seguros, lo ya pagado); y el día de corte, para que el monto
  sea el del extracto (D-166). Avance de efectivo: el % en cada tarjeta, la
  plata a Débito o Efectivo y en la tarjeta lo sacado + la comisión (D-167).
  Falta que el dueño ponga su corte, sus seguros y su %, y compare con su
  extracto.

- **Ropa, nivel 2: tu estilista con IA (2026-11-24, en curso)**: hablar con la
  IA como con un estilista (outfits solo con su ropa, a partir de lo que
  escribe o dicta), armar sus outfits él mismo ("Armar el mío", sin IA, con
  avisos que no bloquean y "¿Qué opinas?" con la IA) y que la IA opine de su
  ropero con su propio criterio (los números los cuenta Manolo; sugerencias
  con cuántos outfits nuevos dan, qué no comprar, qué dejar de lado, colores y
  consejos), en Compras. Plan, maquetas y costos (unos US$ 2 más al mes) en
  `docs/ROPA_ESTILISTA.md` (D-155); fases en `.claude/CURRENT_PHASE.md`.
  Fase 1 hecha (D-156): **ver en grande** cada outfit (de la cabeza a los
  pies; opciones, guardados y días) y **Armar el mío** (`#ropa-armar`: las
  partes, los avisos, cambiar una prenda, editar y duplicar), sin IA.
  Fase 2 hecha (D-157): el puente, versión 5 e instalado, sabe **conversar**
  (`/charla`), **"¿Qué opinas?"** (`/opinar`) y **el repaso del ropero**
  (`/opinion`), con caché, esquema fijo y lo que vuelve revisado; la app ya
  los puede llamar (`RopaIA.estilista()`, `charla`, `opinar`, `opinion`), sin
  pantalla todavía (fases 3 y 4).
  Fase 3 hecha (D-158): **hablar con tu estilista** (`#ropa-estilista`, desde
  "Pídelo con tus palabras" en Outfits): outfits solo con su ropa con sus
  botones, lo que le falta ("A mi lista"), lo que recuerda de él (también en
  Ajustes de Ropa) y sus conversaciones guardadas (`ropa_charlas`, en la
  copia de seguridad). D-159: recuerda lo del día (sigue la conversación de
  hoy; los outfits de antes con su nombre y lo que vio hoy; puente versión 6)
  y Outfits guarda las opciones de cada día y ocasión.
  Fase 4 hecha (D-160): **lo que opina tu estilista** de su ropero (en Compras:
  los números de Manolo comentados, lo que sumaría con cuántos outfits nuevos,
  qué no comprar, qué dejar, colores y consejos; `ropa_opiniones`) y **"¿Qué
  opinas?"** de sus outfits (en Armar el mío, guardados y opciones; "Cambiar"
  en un toque).
  Fase 5 hecha (D-161): **conectado** con Outfits (el aviso del día, sin IA:
  lo que le sugirió su estilista y le serviría al clima o a la ocasión, si no
  lo tiene; "Hoy te armó…" con el link a esa conversación), la conversación
  ("Para mañana"), Compras (también lo sugiere, en N de tus pines, te lo
  sugirió) e Inicio (lo que le armó hoy o "¿Qué me pongo hoy?").
  Fase 6 hecha (D-162): la revisión final (todas las pruebas; Lighthouse 100
  en las 26 pantallas nuevas, con 2 detalles de accesibilidad arreglados) y
  los **latidos** (puente versión 7, instalado): Safari del iPhone corta un
  pedido sin respuesta a los 60 segundos y el repaso del ropero puede tardar
  más; ahora el puente contesta enseguida y late cada 10 segundos. Falta solo
  la prueba real corta, que hace el dueño en su iPhone (la guía, en
  `docs/ROPA_ESTILISTA.md`).
  Pedido del dueño (D-163): **tus favoritos** en Outfits (el corazón en cada
  outfit; "Tus favoritos" antes de "Guardados"; le llegan primero a tu
  estilista).
  Pedido del dueño (D-164): **ideas de tu estilista en Inspiración** (las
  prendas que le faltan a su ropero, sin Pinterest, con "Así lo usarías" con
  su ropa). El tablero de Pinterest no se conectaba: Pinterest le contestaba
  403 al puente (sin User-Agent de navegador) y cambió los códigos de los
  pines; arreglado y probado desde Cloudflare (D-168, puente 8). Falta que el
  dueño lo conecte desde su iPhone.

- **Ropa con IA e inspiración de Pinterest (2026-11-22; terminado el
  2026-11-23; la IA conectada el 2026-11-24)**: el
  ropero del dueño con fotos; una IA (el mejor modelo de Claude, por un
  puente en Cloudflare con tope de gasto) describe cada prenda, arma con su
  ropa los looks de sus pines de Pinterest, propone qué ponerse cada día y
  qué comprar según lo que se repite en sus pines. Plan, prueba de Pinterest
  (el tablero público se lee por RSS) y diseño en `docs/ROPA.md` (D-145);
  fases en `.claude/CURRENT_PHASE.md`. Fase 1 hecha (D-146): **el ropero**
  (agregar varias fotos con el color sacado de cada foto, grupos, filtros,
  buscar, ordenar, la ficha con "Me la puse hoy", para lavar, ya no la tengo,
  y la copia de seguridad con las fotos de Ropa). Fase 2 lista en el código
  (D-147): el puente (`puente/`, Worker de Cloudflare: token de Firebase,
  solo el dueño, gasto y tope) y la IA que describe al agregar, en la ficha y
  las que ya tenías; Ajustes de Ropa. Fase 3 (D-148): la barra de Ropa
  (Ropero · + · Inspiración) e **Inspiración** (tu tablero de Pinterest por el
  puente, links de pines e imágenes subidas; la IA reconoce las prendas de
  cada una; "Armar este look con mi ropa" sin IA por reglas o con la IA; "Mi
  estilo"). Fase 4 (D-149): **Outfits** ("¿Qué me pongo?" con el clima de
  cualquier ciudad —Open-Meteo, sin tu ubicación—, hoy o mañana, friolento o
  caluroso, tus ocasiones, 3 opciones con reglas o con la IA, a qué
  inspiración se parece, Me lo pongo / Guardar / Otra opción / No me gusta,
  guardados, calendario y "¿Con qué combino esto?"). Fase 5 (D-150):
  **Compras** (qué te falta según tus pines, con sus fotos, cuántos outfits
  nuevos te daría y "Ver opciones en Pinterest"; tu lista de deseos con "Lo
  compré", que la pasa al ropero; qué no comprar; el presupuesto del mes; sin
  IA). Fase 6 (D-151): **Tus números** (lo que más te pones, lo que no te
  pones hace 3 meses o más, tus colores y cuánto te sale cada uso), la
  tarjeta de Inicio con lo que te pusiste hoy o el outfit para hoy, y tu ropa
  en "Tu semana" y "Tu año" (tu prenda del año). Fase 7 (D-152): revisión
  final (todas las pruebas, Lighthouse con Ropa llena y vacía; la IA sin
  internet lo avisa y vuelve sola; la lista para el iPhone y la guía de la
  prueba real de la IA). El puente quedó instalado en el Cloudflare del dueño
  (D-153: US$ 2 a 4 al mes, tope US$ 8). Después (D-154): el corte y las mangas
  de cada prenda (la IA también los llena), cambiar los colores tocándolos y
  lo escrito con mayúscula. Falta del dueño: la prueba real corta de la IA y
  un tablero público en Pinterest.

- **Tu semana, Tu año y Bici al nivel de Running (2026-11-16, terminado)**:
  "Tu semana" (cada lunes en Inicio: cifras de todas tus áreas, lo mejor, lo
  que se quedó atrás y una sugerencia), "Tu año en Manolo" (diapositivas
  con todo tu año, para compartir sin montos de dinero) y Bici con las
  mismas pantallas que Running (tarjetas con mapa, progreso, récords de
  bici, Eddington, tus bicis y mantenimiento). Plan en `docs/RESUMENES.md`
  y `docs/CYCLING.md` (D-136); fases en `.claude/CURRENT_PHASE.md`.
  Fase 1 hecha (D-137): el motor de resúmenes (las 10 secciones, la semana
  contra la anterior y tu promedio, lo mejor, lo que se quedó atrás y una
  sugerencia), sin lecturas nuevas. Fase 2 hecha (D-138): **"Tu semana"**
  (tarjeta en Inicio lunes y martes, pantalla `#semana` con semanas
  anteriores y "Compartir mi semana" sin dinero). Fase 3 hecha (D-139): el
  contenido de "Tu año" (cada sección, récords, mejor mes, contra el año
  anterior). Fase 4 hecha (D-140): **"Tu año en Manolo"** en diapositivas
  (menú ☰, pie de Inicio y tarjeta en diciembre y enero; compartir cada
  una y el año sin dinero). Bici fase 5 hecha (D-141): **Actividades**
  con barra propia, tarjetas con velocidad, mapa y récords de bici, filtros
  y el detalle contra tus rodadas. Fase 6 hecha (D-142): **Progreso** de
  Bici (récords, Eddington, metas, mapa de calor; los récords de las rodadas
  viejas se calculan una vez con su ruta). Fase 7 hecha (D-143): **tus
  bicis** con su **mantenimiento** y **segmentos de bici**. Control final
  (D-144): 759 pruebas, 39 de 40 grupos de pantalla bien (la Biblia, por
  el entorno) y Lighthouse 100 en accesibilidad.

- **Libros nivel 3 (2026-11-16, terminado)**: que al poner un libro se
  traigan bien el título en español, el autor, el género y las páginas de
  tu edición; ficha del autor, temas, completar la biblioteca y
  recomendaciones. Plan y auditoría con 20 libros reales en
  `docs/LIBROS_NIVEL3.md` (D-128); fases en `.claude/CURRENT_PHASE.md`.
  Fase 1 hecha (D-129): "Buscar el libro" trae el título en español, el
  libro de verdad primero, sin repetidos, el autor bien escrito y busca
  por autor (`js/libros-fuentes.js`). Fase 2 hecha (D-130): **las páginas
  de tu edición** (ediciones en español agrupadas, la recomendada, el ISBN
  exacto) y "¿Para cuándo lo quieres terminar?" con páginas por día.
  Fase 3 hecha (D-131): **ficha del autor** (tocar el autor: quién es en
  español, tus libros de él y sus libros más leídos con "＋ Quiero leer").
  Fase 4 hecha (D-132): **temas en español** (tocar uno filtra la lista) y
  **"De qué trata"** (Wikipedia, Open Library o Google Books, con fuente).
  Fase 5 hecha (D-133): **"Completar mi biblioteca"** (propone lo que les
  falta a tus libros, páginas incluidas, siempre con tu OK). Fase 6 hecha
  (D-134): **"Si te gustó…"** (ideas del mismo autor y de los mismos temas
  que tus libros de 4 y 5 estrellas) y "¿Qué leo después?" con lo que te
  gustó. Fase 7 hecha (D-135): control final (732 pruebas, 38 de pantalla,
  Lighthouse 100 en accesibilidad y en buenas prácticas en las 12 pantallas); lista para el iPhone en `docs/TESTING.md`.

- **Mejoras sin servidor (2026-11-15, terminado)**: fase 1 hecha (D-123):
  **Biblia en audio** en el lector, con las voces del iPhone (sin
  internet): resalta el versículo, velocidad y voz, sigue con el siguiente
  capítulo y lo marca como leído si lo oíste completo. Fase 2 hecha
  (D-124): **rutinas de Running desde la app** ("＋ Nueva", series que se
  repiten, menú ⋯ con Editar, Duplicar, Hacer la siguiente y Eliminar).
  Fase 3 hecha (D-125): al terminar un entreno, **guardar en la rutina** lo
  que cambiaste (eligiendo qué; los pesos no cambian), un entreno libre
  como rutina nueva y el editor pregunta antes de perder cambios. Fase 4
  hecha (D-126): **modo claro** (Inicio o menú ☰ › Apariencia: automático,
  claro u oscuro); `css/tema-claro.css` se genera con `npm run tema` a
  partir de los estilos de siempre (el oscuro no cambia). Fase 5 hecha
  (D-127): **la app abre más rápido**: los módulos van en
  `js/app.paquete.js` y los estilos en `css/app.paquete.css` (14 pedidos
  al abrir en vez de 198); tras cambiar un .js o .css: `npm run listo`.
  Control final hecho: 702 pruebas, las 37 suites y Lighthouse 100 / 100
  en las pantallas nuevas (claro y oscuro). Queda del dueño: las listas del
  iPhone en `docs/TESTING.md`.

- **Ajustes del dueño (2026-11-15)**: pago mínimo por tarjeta con aviso
  (D-121; desde el 2026-11-25, seguros y mantenimiento: D-165); "Leí en mi Biblia" para marcar lo leído en papel con un toque
  (D-122); en el iPhone, lo fijo vuelve a su lugar si la pantalla queda
  corrida y todos los campos con letra de 16 px (D-120).

- **Finanzas, Lugares y copia de seguridad (2026-11-15, terminado)**: Tarea
  1 hecha (D-116): el disponible por día sale de los ingresos registrados
  (no del presupuesto, que queda como meta), con estados, ⓘ y estado vacío;
  en Resumen, Presupuesto, Información y "Mi día" (`docs/FINANZAS.md`).
  Tarea 2 hecha (D-117): **Lugares** en Inicio (visitados y quiero ir,
  platos, visitas, fotos en el teléfono con miniatura en la nube, buscar,
  filtros, ¿Dónde como hoy?, estadísticas, gasto a Finanzas si confirmas;
  `docs/LUGARES.md`). Tarea 3 hecha (D-118): **Copia de seguridad de
  todo** (Inicio abajo y menú ☰): un archivo con las 21 colecciones y las
  fotos de Lugares; restaurar revisa el archivo, guarda una copia
  automática y solo agrega lo que falta, con Deshacer (`docs/RESPALDO.md`).
  QA final hecho (D-119): Lighthouse 97–100 / 100, prueba sin internet,
  menú cerrado fuera del foco y zoom libre al escribir.

- **App**: PWA estática + Firebase (Auth + Firestore), una sola página,
  JS puro sin compilar (los módulos se juntan en un paquete con
  `npm run listo`, D-127). Ver `docs/ARCHITECTURE.md`.
- **Se preserva**: Hábitos, Ejercicio, Finanzas, Inversiones, offline.
- **Fase 1**: contraseña numérica, nota de hábitos, accesos + campana admin.
  Pendiente del dueño: `admins/{uid}` + publicar `firestore.rules`.
- **Fases 2–6**: Running (GPS, rutinas CSV con avisos) y Bicicleta (GPS),
  historial con progreso, marcas y gráficos.
- **Fase 7**: mediciones, ahorros de batería, liberar mapas, gráficos con
  escala mínima, ancho máximo en escritorio, revisión de seguridad.
- **Fase 8**: QA final. Regresión en teléfono y computadora con acciones
  de siempre; simulador de Firestore completado; lista de pruebas para el
  iPhone en `docs/TESTING.md`. Sin cambios en la app.
- **Después (pedido del dueño)**: GPS retirado (D-033); resumen semanal
  tipo Strava en Running y Bici (D-035); rutinas CSV de varios días en una
  cola, la completada pasa al final (D-034, D-036); km opcionales (D-037).
  Ver `docs/RUNNING.md`, `docs/CYCLING.md`, `docs/CSV_ROUTINES.md`.
  Deslizar hacia abajo para cerrar todas las hojas (D-038,
  `js/hoja-deslizar.js`).
- **Hábito Scalping** (2026-10-21): plan de 180 días, módulo del dueño
  `js/scalping-habit.js` (no tocar) + pantallas `js/habito-scalping.js`;
  integrado al motor como Medible de 2 sesiones (D-039 a D-041,
  `docs/SCALPING.md`). Desde 2026-10-23 el día avanza solo con días
  completos (`js/scalping-avance.js`, D-042).
- **Falta la prueba real en el iPhone**: pantalla encendida, voz y pitidos
  de las rutinas guiadas, teclado numérico.
- **Tests**: 221/221 (`npm test`); E2E `fase1` (39), `running` (64),
  `hojas` (21), `scalping` (75), `emojis` (10), `regresion` (39) en verde.
- **Después (2026-10-28 a 2026-10-30)**: Inversiones aparte, Libros más
  inteligente, Biblia, Movilidad, Medir tiempos (provisoria), tarjetas de
  crédito (D-052 a D-059).
- **Running al nivel de Strava (2026-11-04, fases 0–8 hechas)**: importar
  GPX/TCX/FIT/ZIP (también el export de Strava), motor de métricas,
  detalle con mapa y gráfico, feed de tarjetas con barra propia, Progreso
  y Ajustes, resumen inteligente y mismo recorrido, segmentos, mapa de
  calor, compartir imagen y exportar todo. Sin GPS en vivo (D-033 sigue).
  D-060 a D-077, diseño en `docs/RUNNING.md`. Falta: validar con el export
  real del dueño y su OK para publicar en el Feed.
- **Hábitos: categorías y siguiente nivel (2026-11-05, fases 0–8 hechas)**:
  categorías completas en `meta/habitos_juego.categorias` (migración en
  lectura), Temporada 2 (subir cuesta más), Hoy filtrado y agrupado,
  página por categoría y Estadísticas por categoría, se marca solo con
  Running, Bici, Movilidad, Libros, Biblia y Finanzas, plantillas, hora y
  aviso de pendientes. D-079 a D-087, todo en `docs/HABITOS.md`. Fe, Lectura,
  Cuidado personal y Hogar vienen de fábrica (D-088); sin recordatorios
  fuera de Manolo por ahora. Falta: la lista del iPhone (`docs/TESTING.md`).
- **Ejercicio inteligente (2026-11-05, terminado, fases 0–8)**: ficha con demo,
  entreno que dice qué peso usar y por qué, progresión v2, estancamiento y
  descarga, volumen y equilibrio, generador, recuperación y "¿Qué entreno
  hoy?" con Running. Plan y auditoría en `docs/EJERCICIO_INTELIGENTE.md`,
  D-090 en adelante.
- **Rutinas listas (2026-11-08)**: "Rutina en casa — Glúteo & Full Body"
  en Entrenamiento (días A/B/C, series para marcar, guardar en el
  historial con sus músculos, progresión y consejos). D-104,
  `docs/RUTINAS_LISTAS.md`.
- **Libros, Biblia y Medir tiempos: siguiente nivel (2026-11-06 a 2026-11-15, terminado, fases 0–8)**:
  plan y auditoría en `docs/LECTURA_NIVEL2.md`, D-102 en adelante. Fase 1
  hecha: la Biblia RV1909 se lee dentro de Manolo (lector, ortografía
  actual, leído, descarga sin internet). Fase 2 hecha (D-105): resaltar,
  favoritos, notas, anotar con texto automático, buscar (Worker),
  compartir imagen y pestaña "Marcados". Fase 3 hecha (D-106): planes de
  lectura (ponerse al día, mover), progreso de los 66 libros, memorizar
  (cajas, 3 formas de practicar), temas con filtro, racha con capítulos
  leídos ("Mi día" y Hábitos) y favoritos en el versículo de arriba.
  Fase 4 hecha (D-107): "Leer ahora" (cronómetro, sesiones, velocidad y
  tiempo que falta), Abandonado y Retomar, "Leer de nuevo" (lecturas
  anteriores) y audiolibros (por tiempo o %). Fase 5 hecha:
  "¿Qué leo después?", sagas, prioridad y notas (D-108); repaso de frases,
  favoritas, etiquetas y compartir (D-109); importar de Goodreads,
  StoryGraph y Kindle (D-110); escanear el código de barras con lector
  propio (D-111); calendario de días leídos, tiempo, velocidad y su
  tendencia, autores y "Tu año en libros" (D-112). Fase 6 hecha (D-113):
  Medir tiempos definitiva, tus actividades, ⏱ Medir, "Mi mañana" guiada y
  se llena sola con Running, Ejercicio y Libros. Fase 7 hecha (D-114): plan
  de la mañana, estadísticas, línea base y experimentos; "Mi día" (tu
  mañana, el libro que lees, el repaso; máximo 5 filas) y Hábitos (fuente
  "Medir tiempos"). Fase 8 hecha (D-115): QA final (regresión de todo
  Manolo, prueba de datos intactos, rendimiento con muchos datos, 320 px;
  más rápido con miles de frases y años de tiempos; los respaldos llevan
  todo lo nuevo) y lista final para el iPhone. Falta: que el dueño haga
  esa lista (`docs/TESTING.md`) y su OK para el pitido o la voz en «Mi
  mañana».
- **Reconocer ejercicios (2026-11-06)**: motor nuevo de búsqueda y
  reconocimiento (331/331 nombres reales, antes 79 %), alias extra y
  «¿Es …?» en no reconocidos (D-101, `js/exercise-search.js`,
  `js/ejercicios-alias.js`).
- **Mi día (2026-11-05)**: tarjeta arriba de Inicio con entrenar, hábitos,
  Biblia, para gastar hoy y Running; se oculta y se vuelve a mostrar
  (D-100, `js/mi-dia.js`, `js/mi-dia-motor.js`).
- **Tests (2026-11-05)**: 480 unitarias; E2E de Ejercicio: `ejercicio`
  (ficha, demos, entreno en vivo, progresión, descarga, volumen,
  generador, "¿Qué entreno hoy?", Perfil y compartir, a 390 y 1280 px); E2E de Running: `run-importar`,
  `run-detalle`, `run-feed`, `run-progreso`, `run-inteligencia`,
  `run-segmentos`, `run-compartir`, `run-qa`; de Hábitos: `habitos` (205,
  a 390 y 1280 px); además de las de siempre (todas en verde el 2026-11-05).
