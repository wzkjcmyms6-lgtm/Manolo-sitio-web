# Tu semana y Tu año en Manolo

Pedido del dueño (2026-11-16): "Haz el 1, 2 y 4, desarróllalos de la manera
más completa posible". Es decir:

1. **"Tu 2026 en Manolo"**: un resumen de tu año con todo junto.
2. **"Tu semana"**: cada lunes, un repaso corto de la semana en todas tus
   áreas.
4. **Bici al nivel de Running** (plan en `docs/CYCLING.md`).

Decisión de diseño: D-136. Estado de las fases en
`.claude/CURRENT_PHASE.md`.

## Auditoría (fase 0)

Lo que ya existe y se aprovecha:

| Sección | Datos (todos se cargan completos al abrir la app) | Lo que ya calcula |
|---|---|---|
| Hábitos | `habitos` (registros por día) | `HabitosEngine.resumenSemana` y `wrapped` (el "Manolo Wrapped" de Hábitos, con sus diapositivas) |
| Gimnasio | `entrenamientos` | `EjSesiones.resumen` / `records`, `EjInteligencia.resumenSemana` / `racha`, `Gimnasio.volumen` |
| Running y Bici | `running`, `bicicleta` (+ `rutas`) | `RunAnalisis` (períodos, marcas, metas, racha), `ActividadAnalisis.porSemana` |
| Movilidad | `movilidad` (una por rutina completada) | racha y "esta semana" |
| Libros | `libros`, `libros_frases` | `LibrosEstadisticas.anio` ("Tu año en libros"), páginas por día |
| Biblia | `biblia` (versículos), `meta/biblia_leidos` (capítulos por día) | `BibliaMotor.racha`, planes |
| Finanzas | `finanzas` (movimientos en centavos) | `FinanzasAnalisis` (gasto e ingreso sin transferencias ni excluidos) |
| Medir tiempos | `tiempos` (segundos por actividad y día) | `TiemposStats` (mi mañana por día, mediana) |
| Lugares | `lugares` (calificación, visitas con fecha) | zonas, ordenar |
| Ropa | `ropa` (nombre, color, fecha de compra), `ropa_usos` (lo que te pusiste cada día) | `RopaNumerosMotor.familiaDe` (la familia de cada color); D-151 |

Todas las secciones escuchan sus datos completos al abrir Manolo y los
comparten con globales (`HabitosApp`, `Gimnasio`, `RunDatos`, `LibrosDatos`,
`TiemposDatos`, `LugaresApp`, `FinanzasResumen`…) o con el evento
`manolo:fuente`. **Los resúmenes no leen nada nuevo de Firestore**: son
instantáneos, no cuestan lecturas y funcionan sin internet.

## Diseño

### Piezas (código)

| Archivo | Qué hace |
|---|---|
| `js/resumen-motor.js` | Sin pantalla (UMD, `node --test`): con los datos ya normalizados de cada sección arma la semana (cifras por área, contra la semana anterior y tu promedio de 4 semanas, lo mejor, lo que se quedó atrás y una sugerencia) y el año (cifras, récords, mejor mes, rachas, comparación con el año anterior) |
| `js/resumen-fuentes.js` | Junta lo que cada sección ya tiene en memoria y lo deja en un formato común (fechas AAAA-MM-DD, km, minutos, centavos) |
| `js/resumen-semana-ui.js` | La tarjeta de Inicio y la pantalla `#semana` |
| `js/resumen-anio-ui.js` | "Tu año" a pantalla completa (historias que avanzan solas, con Pausa; adivinanzas, cartas y recibos: D-173) |
| `js/wrapped-motor.js` | Sin pantalla (UMD, `node --test`, D-173): adivinanzas, lo de cada día, lo primero del año, tu mejor día, tu relación con cada cosa, rarezas, recibos, tu tipo del año, tu año como un libro y la máquina del tiempo |
| `js/resumen-imagen.js` | Imágenes para compartir (1080 × 1920): `plan()` sin pantalla, `dibujar()` en un canvas, como `js/run-compartir.js` |

### "Tu semana"

- **Inicio, lunes y martes**: tarjeta "Tu semana · 10–16 nov" con el
  titular y 3 cifras. "Ver" abre la pantalla; "Listo" la oculta hasta el
  lunes siguiente (se recuerda en el teléfono). El resto de la semana no
  aparece sola, pero siempre está en el menú ☰ › "Tu semana" y al pie de
  Inicio.
- **Pantalla `#semana`** (‹ semana › para ir a las anteriores; también
  "Esta semana, hasta hoy"):

```text
← Inicio                  Tu semana
‹  10 – 16 nov  ›
Semana fuerte: 3 entrenos, 21 km corriendo y el 82 % de tus hábitos.
Lo mejor
  🏅 Nuevo récord en 5K: 24:10
  📚 Terminaste «Hábitos atómicos»
  🔥 4 días perfectos de hábitos
Por área                                  vs semana anterior
  Hábitos   82 %            ▲ 9 pts      mejor: Leer 30 min
  Gimnasio  3 de 4 entrenos · 52 series · 8.400 kg · 1 récord
  Running   21,3 km · 3 carreras · 2:05 h        ▲ 4,1 km
  Bici      45 km · 2 rodadas
  Libros    142 páginas · 5 días leyendo · 1 terminado
  Biblia    6 de 7 días · 9 capítulos
  Finanzas  Bs 1.240 gastados  ▼ 12 % vs tu promedio · 2 días sin gastar
  Mi mañana 54 min de promedio (5 días)  ▲ 3 min más rápido
Se quedó atrás
  • «Meditar»: 1 de 7 días
  • Comida: Bs 420, 40 % más que tu promedio
Para esta semana
  Intenta 4 entrenos: la semana pasada hiciste 3 de 4.
[ Compartir mi semana ]
```

- Solo aparecen las áreas que usas (con algo en las últimas 8 semanas).
- Las comparaciones son contra la semana anterior y tu promedio de las 4
  anteriores, para que una semana rara no exagere.
- "Se quedó atrás" (hasta 3) y "Para esta semana" (una sola sugerencia)
  salen de reglas simples, sin IA: la mayor caída contra tu promedio, un
  hábito en riesgo, un plan del gimnasio sin completar, gastar más de lo
  habitual. La sugerencia es concreta y alcanzable.

### "Tu año" ("Tu 2026 en Manolo")

- Historias a pantalla completa (el Wrapped de Manolo, D-173): avanzan
  solas, con **Pausa** siempre a la vista; tocar a la derecha avanza, a la
  izquierda vuelve; deslizar también; mantener apretado pausa; teclado
  (flechas, Escape, P) y lector de pantalla. Con "menos movimiento" no
  avanzan solas ni se animan. Detalle en "El Wrapped (D-173)", más abajo.
- **Cuándo**: siempre disponible (menú ☰ › "Tu año"; si el año no
  terminó dice "hasta hoy"). En Inicio aparece una tarjeta del 1 de
  diciembre al 31 de enero (en enero, la del año que terminó). Años
  anteriores con datos, para elegir.
- **Diapositivas** (solo las de las áreas que usaste ese año):
  1. Portada: "Tu 2026 en Manolo" y cuántos días registraste algo.
  2. El año en números: días activos, entrenos, km, libros, capítulos,
     hábitos cumplidos.
  3. Hábitos: cumplimiento, el mejor mes, el hábito estrella, la mejor
     racha (y "Ver tu año en hábitos", el Wrapped completo de Hábitos).
  4. Gimnasio: entrenos, horas, series, kg movidos, récords del año, el
     ejercicio que más hiciste, tu mejor mes.
  5. Running: km, carreras, horas, desnivel, la más larga, tus mejores
     marcas del año.
  6. Bici: km, rodadas, horas, desnivel, la más larga.
  7. Movilidad: rutinas y minutos.
  8. Libros: terminados, páginas, tu libro del año (5 ★), autor y frase
     del año.
  9. Biblia: capítulos leídos (y % de la Biblia), días con lectura,
     versículos guardados, el libro que más leíste.
  10. Finanzas: cuánto ahorraste de lo que ganaste (%), el mes que más
      ahorraste, en qué se fue más, días sin gastar.
  11. Mi mañana: días medidos, tu promedio y cuánto mejoraste.
  12. Lugares: lugares nuevos, el mejor calificado, tu zona.
  13. Ropa (D-151): tu prenda del año, los días con tu ropa anotada, las
      prendas distintas, tu color del año y lo que compraste (sin plata).
  14. Tu mejor mes (con más actividad en todo) y tu día de la semana.
  15. Contra el año anterior (si hay datos): más km, más libros…
  16. Cierre: "Gracias por un año más", "Compartir tu año" y "Verlo otra
      vez".
- **Compartir**: cada diapositiva tiene "Compartir" (imagen vertical
  1080 × 1920) y al final una imagen con lo mejor del año. **Sin montos de
  dinero**: Finanzas se comparte solo en porcentajes y no entra en la
  imagen del año. Nada sale de Manolo hasta que eliges dónde.

### Hecho en la fase 1 (D-137)
`js/resumen-motor.js` y `js/resumen-fuentes.js`; en Finanzas,
`FinanzasResumen.movimientos()` y `categorias()` (solo leen). Pruebas:
`tests/resumen-motor.test.js` y `scripts/e2e/resumenes.js` (los datos de
las 10 secciones llegan al motor en la app).

### Hecho en la fase 2 (D-138)
`js/resumen-semana-ui.js` (tarjeta de Inicio y `#semana`),
`js/resumen-imagen.js` (imagen sin dinero) y `css/resumenes.css`; "Tu
semana" en el menú ☰ y al pie de Inicio.

### Hecho en la fase 3 (D-139)
`js/resumen-anio.js` (el contenido de cada diapositiva, años con datos) y,
en `js/resumen-fuentes.js`, `datos({ anio })` con el Wrapped de Hábitos y
"Tu año en libros"; las carreras traen sus mejores marcas y la Biblia los
nombres de sus libros.

### Hecho en la fase 4 (D-140)
`js/resumen-anio-ui.js` (el visor, la tarjeta de Inicio de diciembre y
enero, "Tu año" en el menú ☰ y al pie de Inicio), las imágenes de cada
diapositiva y la del año en `js/resumen-imagen.js` y, en Hábitos,
`HabitosApp.abrirWrapped(año)` para "Ver tu año en hábitos".

### El Wrapped (D-173)

Pedido del dueño: "Viste el nuevo Wrapped de Spotify… hacer eso en Manolo"
(el prompt: `docs/WRAPPED_PROMPT.md`; "Meteme maestro"). Con identidad de
Manolo: sus colores, sus letras y sus nombres.

- **Historias**: con un año lleno, 33 (entre 25 y 35). Cada una dura de 6 a
  10 segundos según el texto (cartas 9; recibos, tablas y "tu relación" 10;
  la última no avanza). La barra de la que ves es más larga y se llena; en
  pausa se congela. También pausa con la app en segundo plano y con el
  teclado sobre un botón de la historia. Los números grandes suben
  animados; confeti solo con un récord, un acierto, una carta legendaria y
  tu tipo del año.
- **Adivina** (hasta 4 en el recorrido): antes del número, 3 opciones
  (enteras, de 15 a 30 % arriba o abajo, siempre las mismas para ese año).
  No avanza hasta que contestas: "¡Le atinaste!" o "Eran 996 (elegiste
  1.198)"; "Saltar" muestra el número. En: Gimnasio, Running, Bici, Libros,
  Biblia y Perfumes (las 4 primeras que tengan datos suficientes).
- **Cartas** (se dan vuelta al tocarlas o con "Dar vuelta la carta"): tu
  hábito estrella, tu ejercicio estrella, tu libro del año, tu perfume del
  año (con la foto del frasco), tu lugar del año y tu prenda del año (con su
  foto). Atrás: la rareza (Común · Especial · Legendaria, según cuántas
  veces o tus estrellas) y sus números. Las fotos del teléfono se cargan al
  abrir; si no están, la miniatura.
- **Recibos** (un ticket con letra de máquina, hasta 8 renglones y el
  total): tus km de cada mes, tus libros (páginas), tus perfumes (veces) y
  tus gastos por categoría (montos y % en pantalla; "Solo para ti").
- **Tu relación con…** (una etiqueta por área, con reglas, en este orden):
  💞 Inseparables (una racha de 30 días o 11 de 12 meses), 💍 Relación seria
  (9 meses o más), 🌱 Recién se conocen (empezaste este año), ☀️ Amor de
  verano (el 70 % en 3 meses seguidos), 📅 Nos vemos los fines de semana (el
  60 % en sábado o domingo), 🌀 Es complicado (4 pausas de más de un mes) y
  👋 Se ven de vez en cuando.
- **Lo primero de tu año** y **tu mejor día** (el de más cosas distintas),
  con una hoja de calendario.
- **Máquina del tiempo** (con 2 años o más): km, entrenos, libros,
  capítulos, % de hábitos y % de ahorro, año a año, y lo que más cambió
  contra el año pasado.
- **Tu año como un libro**: un título ("El año de los 996 km corriendo y
  los 5 libros") y un capítulo por trimestre con lo que más pesó ahí. Con
  reglas; y, si quieres, **"Escribirlo con la IA"** (D-174, puente versión
  12): a la IA solo le llegan cifras del año y de cada trimestre
  (`WrappedMotor.paraIA`: nada de nombres, títulos ni montos) y escribe el
  título, los capítulos y una frase de cierre. Dice cuánto costó (unos US$
  0,01), se guarda en el teléfono para ese año ("manolo.anio.libro") y "Ver el
  de Manolo" vuelve al de las reglas. Si falla, queda el de las reglas.
- **Tu tipo del año**: Todoterreno (5 áreas o más, medio año o más) o el de
  tu área más constante (Atleta constante, Lector de fondo, Constante de
  hierro, Madrugador de hierro, Estratega del ahorro, Coleccionista de
  aromas, Con estilo propio, Explorador), y el porqué.
- **Áreas nuevas**: Perfumes (tu perfume del año, cumplidos, rociadas y ml,
  tu familia y tus notas, el de las citas, los nuevos, los que compraste de
  tu lista y el mejor calificado), Inversiones (meses invirtiendo, lo que
  pusiste, dividendos, el rendimiento de tu cartera y tu mejor posición;
  "Solo para ti") y Scalping (días completos y hasta qué día del plan
  llegaste, en la de Hábitos). **Tarjetas** (los meses que pagaste las
  tarjetas completas) queda para después: el pago de la tarjeta es una
  transferencia y Finanzas no las cuenta en sus resúmenes.
- **Colores**: cada área con el suyo (fuego, oro, violeta de Perfumes, verde
  de Inversiones, cielo de "tu relación", papel de los recibos y el libro),
  con contraste de 4,5:1 o más en todo el degradado, igual en oscuro y en
  claro.
- **Compartir** (1080 × 1920, sin montos nunca): cada historia, la carta
  (con su foto y atrás su rareza y sus números), el recibo (los de dinero,
  solo con %), tu relación, tu libro, la máquina del tiempo, tu mejor día y
  lo primero. La imagen final ("Compartir tu año") suma tu tipo del año.

### Ropa (D-151)
"Tu semana" suma el área Ropa (los días que anotaste lo que te pusiste, lo
que más te pusiste y lo que compraste) y "Tu año", su diapositiva (tu prenda
del año). Los días con ropa anotada cuentan como días con algo.

### Datos

Ningún campo nuevo en Firestore para los resúmenes (tampoco con el Wrapped:
las respuestas a las adivinanzas y las cartas que diste vuelta duran lo que
está abierto). En el teléfono: "manolo.semana.vista" (la semana que ya viste
en Inicio), "manolo.anio.visto" (la tarjeta del año que cerraste) y
"manolo.anio.libro" (tu año como un libro escrito con la IA, por año).
