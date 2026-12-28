# Rendimiento y batería

## Mediciones (fase 7, 1 oct 2026)

| Qué | Tamaño | Comprimido (gzip) |
|---|---|---|
| Todo lo que carga `index.html` | 1.713 KB | 494 KB |
| · Firebase (firestore + auth) | 465 KB | 136 KB |
| · Finanzas (`js/finanzas/app.js`) | 266 KB | 71 KB |
| · Deporte (Running, Bici, rutinas, análisis) | 119 KB → **68 KB** sin GPS (D-033) | 44 KB → **22 KB** |
| `data/ejercicios.json` (tras iniciar sesión) | 156 KB | — |

El service worker guarda todo en el teléfono: desde la segunda apertura la
app carga sin red.

## Demos de los ejercicios (2026-11-05, D-091)

1114 imágenes WebP (15,4 MB en el repo, ~14 KB cada una) que **no** entran
en el precache: el teléfono baja solo las que ves (máx. 240 guardadas,
~3,4 MB) y las de tus rutinas (~30 KB por ejercicio). La base de
ejercicios pasa de 156 KB a 180 KB por los campos nuevos (`mec`, `fz`,
`niv`, `demo`).

## Videos de Movilidad (2026-12-28, D-193)

11 videos cortos (2,8 MB en total, entre 160 y 380 KB cada uno) y sus fotos
(0,16 MB). **No** entran en el precache: el service worker los guarda en
`manolo-videos` unos segundos después de entrar a Entrenamiento, una sola vez, y
no se vuelven a bajar al actualizar la app. Al abrir una rutina se cargan en
memoria uno tras otro (1,3 a 1,5 MB) para que el cambio de ejercicio sea
inmediato. Con ahorro de datos no se bajan solos. El arranque suma solo su
código (~6 KB).

## Biblia (2026-11-06, D-102)

El texto de la Reina-Valera 1909 son 66 archivos JSON (3,8 MB; 1,26 MB
comprimido) que **no** entran en el precache: cada libro se baja al
abrirlo (Salmos, el más grande, ~250 KB) y queda en la caché
`manolo-biblia`; "Descargar la Biblia" guarda los 66. El arranque suma
solo el código y los estilos del lector (~36 KB sin comprimir). En memoria quedan los 8
últimos libros abiertos.

## Búsqueda en la Biblia (2026-11-14, D-105)

Corre en un Worker: la pantalla no se traba. La primera búsqueda lee los
66 libros (de la caché o de internet: ~1,3 MB comprimidos) y guarda en la
memoria del Worker los textos y su versión sin tildes (unos 20 MB en
total); después cada búsqueda recorre los 31.102 versículos en memoria
(medido en la compu: entre 6 y 17 ms). El Worker se crea solo al buscar.

## Abrir más rápido (2026-12-08, D-177)

Pedido del dueño: "que Manolo abra más rápido". Se midió antes de tocar
nada, en un teléfono simulado (Chromium con la CPU 4 veces más lenta) con
un año entero de datos (la semilla de `scripts/e2e/wrapped.js`):

- **Lo que más tardaba no era cargar el código** sino lo que la app hacía
  con tus datos apenas abría: dibujar pantallas que no estabas viendo
  (Running, Bici, Medir tiempos, Libros, la Biblia, Gimnasio, Hábitos…),
  calcular tus rangos, Finanzas buscando sus paneles en toda la página con
  cada aviso, la "llave" de los nombres de tus ejercicios miles de veces,
  el índice de ejercicios armado dos veces, los íconos leídos una y otra vez
  y Hábitos recalculando dos veces seguidas.
- **Y que al abrir se veía el login** hasta que Firebase confirmaba la
  sesión.

Qué se hizo:

1. **Cada pantalla se dibuja al abrirla** (`js/pintar-al-ver.js`,
   `PintarAlVer`): con datos nuevos, una pantalla oculta queda pendiente y
   se dibuja justo antes de mostrarse. En Running, Bici, Progreso, Medir
   tiempos, Libros, la Biblia, Gimnasio, Entrenamiento (Coach, "Hoy", el
   radar), el perfil de Ejercicio, Inversiones y Hábitos.
   Rangos se calcula solo al entrar (o para avisarte de un rango nuevo).
2. **Cuentas que se repetían, guardadas**: la llave y la forma común de cada
   nombre de ejercicio, las fechas del motor de Hábitos, los paneles de
   Finanzas (y su observador mira solo esos paneles); los íconos se leen una
   vez y se copian. Hábitos: un solo recálculo por cuadro.
3. **Directo a Inicio**: si la última vez había sesión, no se ve el login:
   "Manolo" al medio mientras se arma y la app aparece ya armada (sin
   saltos), con tu saludo, sin esperar a Firebase; sin sesión, el login.
4. **El código, achicado** (`scripts/achicar.js`): sin comentarios ni
   sangrías, con las mismas líneas (los errores dicen la línea de `js/…`) y
   verificado pieza por pieza contra el original. El paquete pasa de
   3.675 KB a 2.878 KB (por la red, de 1.041 KB a ~800 KB comprimido).

Resultado (CPU 4×, Firebase de prueba, un año de datos; antes y después
medidos uno detrás del otro, dos veces, mediana de 5 cada vez):

| | Antes | Después |
|---|---|---|
| Trabajo que traba la pantalla al abrir (TBT, primeros 12 s) | 13,0 s | 3,6 s |
| "Mi día" en pantalla | 3,0 s | 2,4 s |
| "Tu semana" en pantalla | 11,2 s | 4,1 s |
| Lighthouse (teléfono, primera visita, comprimido; mediana de 3) | 43 | 51 |
| · TBT de Lighthouse | 5,2 s | 1,2 s |
| · Listo para usar (TTI) | 13,6 s | 8,2 s |
| · Bytes de la primera visita | 1.333 KiB | 1.111 KiB |
| · Saltos de la pantalla (CLS), con la sesión guardada | — | 0 |

Con la sesión guardada, en el primer segundo antes se veía el login; ahora,
"Manolo" al medio y después Inicio ya armado ("Mi día" aparece ~1,5 s antes
en esa simulación).

**Lo que no se hizo:** cargar el código de cada sección recién al abrirla.
Medido: los módulos que Inicio no necesita cuestan ~0,19 s (CPU 4×) al
abrir; separarlos obligaba a revisar cómo se avisan 80 módulos entre sí,
con riesgo de romper algo. No compensa (como D-030). En su lugar, cada
sección se *dibuja* al abrirla (lo que sí costaba).

## Decisiones

- **No se carga el deporte "por partes"** (D-030): ahorraría ~44 KB
  comprimidos con riesgo de romper el orden de carga; no compensa.
- **Durante una rutina guiada**: la pantalla se actualiza 4 veces por
  segundo (para que la cuenta 3-2-1 caiga a tiempo; solo cambia texto); el
  borrador local se guarda cada 10 s; la pantalla encendida se suelta al
  pausar. Sin GPS no hay consumo de ubicación (D-033).
- **Resumen semanal**: un SVG chico dibujado al ancho real de su caja (se
  redibuja solo si cambia el ancho o la semana elegida).
- **Escritorio**: la rutina y su resumen tienen un ancho máximo (560 px); el
  resumen semanal, 720 px.
