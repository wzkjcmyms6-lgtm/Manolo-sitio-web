# Movilidad

Dos rutinas guiadas de estiramiento de 3 minutos (pedido del dueño,
2026-10-30). Desde el 2026-12-27 **vive dentro de Ejercicio › Entrenamiento**
y trabaja junto con tus rutinas (pedido del dueño: "Integra movilidad en la
parte de entrenamiento", D-192). Antes era una tarjeta suelta en Inicio.

## Dónde está

- **Ejercicio › Entrenamiento**: la tarjeta «Movilidad», al lado de la de tus
  rutinas (con tu racha o «✓ Hecha hoy»). Abre `#movilidad`, con la barra de
  Ejercicio y «‹ Entrenamiento» para volver.
- **Entre tus rutinas** (la tarjeta «Entrenamiento», `#gimnasio`): un bloque
  «Movilidad» con las dos, para empezarlas ahí mismo.
- Los enlaces de antes (`#movilidad`) siguen funcionando: Mi día, Tu semana y
  el buscador.

## Junto con tu entrenamiento (D-192)

| Cuándo | Qué hace |
|---|---|
| **Antes de entrenar** | En «¿Qué entreno hoy?», debajo de la rutina: «Calienta antes · Todo el cuerpo · 3 min». Si la hiciste en las últimas 2 horas: «✓ Ya hiciste tu movilidad: a entrenar.» |
| **Al terminar un entreno** | En el resumen (y en «Rutinas listas»): «Ahora estira las piernas» si al menos la mitad de tus series fue de pierna; si no, «Ahora suelta el cuerpo». Si no lo haces, la portada lo ofrece hasta que estires |
| **Un día de descanso** | «Empezar Movilidad», con la que conviene |
| **En tu plan semanal** | Cada día puede ser una rutina, **Movilidad** o descanso. Ese día la tarjeta dice «Hoy, miércoles, toca Movilidad», y Mi día también |
| **En tu semana** | La tira de días de arriba lleva un punto verde los días con Movilidad |
| **En Perfil** | «Tu semana» dice cuántas hiciste (o cuántos días de tu plan), y el calendario del año las muestra en verde: azul con un punto verde si ese día también entrenaste. No suman a los «días entrenados» |
| **En Running** | «Después de correr» y «¿Estiramos?» se abren ahí mismo |

**Cuál conviene** (`MovilidadMotor.sugerir`): antes de entrenar, todo el
cuerpo. Si hoy corriste, saliste en bici o hiciste pierna, o ayer corriste largo
o duro, la de piernas («Después de correr»). Si no, todo el cuerpo. En su
pantalla se dice por qué: «Te conviene: ayer corriste 18 km».

Se abre **donde estés**: cualquier botón con `data-mov-rutina="id"` muestra la
vista previa encima de lo que ves; al terminar (o al salir) sigues ahí. Si hay
un entreno en marcha, no lo toca y la pantalla sigue encendida.

La Movilidad **no suma a la carga de la semana** (3 minutos suaves no cansan) y
no se publica en el Feed.

## Un video corto por movimiento (D-193)

Pedido del dueño (2026-12-28): "Con los movimientos ya existentes busca videos
cortos para que me guíe". Los 11 movimientos de las dos rutinas tienen el suyo:
de 4 a 10 segundos, en bucle y **sin sonido** (no corta la música).

- **En la lista, antes de empezar**: cada movimiento con su foto; al tocarlo se
  abre su video a todo el ancho (uno a la vez).
- **En la rutina**: arriba, siempre en el mismo lugar; ya se ve durante la cuenta
  3-2-1. Al cambiar de lado gira y queda **en espejo**; con Pausar se detiene; al
  pie va la foto del que sigue.
- **Sin internet**: al entrar a Entrenamiento quedan guardados en el teléfono
  (unos 3 MB, una sola vez) y no se borran al actualizar la app.
- **Si no puede andar solo** (el iPhone con poca batería, o con "Reducir
  movimiento"), se ve la foto y un botón «Ver el movimiento».
- **Si no hay video o no llega**, la rutina anda igual, con su texto.

| Movimiento | Archivo | Original (DVIDS) |
|---|---|---|
| Gato-vaca | `gato-vaca` | [753723](https://www.dvidshub.net/video/753723) |
| Postura del niño | `postura-del-nino` | [715542](https://www.dvidshub.net/video/715542) |
| Perro boca abajo pedaleando | `perro-pedaleando` | [154436](https://www.dvidshub.net/video/154436) |
| World's greatest stretch | `zancada-con-giro` | [754741](https://www.dvidshub.net/video/754741) |
| Sentadilla profunda | `sentadilla-profunda` | [699179](https://www.dvidshub.net/video/699179) |
| Círculos de hombros y cuello | `hombros-y-cuello` | [154524](https://www.dvidshub.net/video/154524) |
| Gemelos en la pared | `gemelos-en-la-pared` | [715542](https://www.dvidshub.net/video/715542) |
| Cuádriceps de pie | `cuadriceps-de-pie` | [551863](https://www.dvidshub.net/video/551863) |
| Isquiotibiales | `isquiotibiales` | [154348](https://www.dvidshub.net/video/154348) |
| Flexor de cadera en zancada | `flexor-de-cadera` | [154436](https://www.dvidshub.net/video/154436) |
| Glúteo en figura 4 | `gluteo-en-figura-4` | [715542](https://www.dvidshub.net/video/715542) |

**Origen y derechos**: DVIDS, el archivo público de video de las fuerzas armadas
de EE. UU. Solo se usan los marcados *PUBLIC DOMAIN* y sin la nota "Asset
contains copyrighted material" (por eso no se usaron cuatro muy lindos de
Sasebo: 774070, 774075, 774062 y 768664). Piden aclarar que no implica su
respaldo: se dice al pie de la lista (`MovilidadVideos.CREDITO`) y en
`img/movilidad/LEEME.txt`, con los autores.

**La regla: mejor ninguno que uno equivocado.** Cada tramo se miró cuadro por
cuadro. En "Círculos de hombros y cuello" el video muestra los hombros en
círculo y el cuello de un lado al otro (no se encontró uno libre y nítido con el
círculo entero).

**Cambiar o agregar un video**: bajar el original de su página, agregar el tramo
en `scripts/build-mov-videos.mjs` (de qué segundo a cuál, qué parte del cuadro, a
qué velocidad), correrlo, sumar la fuente en `js/movilidad-videos.js` (y subir su
`VERSION`) y en el `LEEME.txt`, y poner su id en `video` del ejercicio.
`tests/movilidad-videos.test.js` revisa todo eso.

## Rutinas (datos en `js/movilidad-rutinas.js`)

Hay **solo dos rutinas de 3 minutos** (pedido del dueño, D-059):

| Rutina | Duración | Ejercicios |
|---|---|---|
| Todo el cuerpo | 3 min | Gato-vaca, postura del niño, perro boca abajo pedaleando, World's greatest stretch (15 s por lado), sentadilla profunda, círculos de hombros y cuello: 30 s cada uno |
| Después de correr | 3 min | Gemelos en la pared, cuádriceps de pie, isquiotibiales, flexor de cadera en zancada, glúteo en figura 4: 36 s cada uno (18 s por lado) |

"Todo el cuerpo" conserva el id de la antigua "Liberar el cuerpo" (son los
mismos seis ejercicios, ahora de 30 s). Durante "Después de correr" se ve la
nota "Sostén cada estiramiento sin rebotar: hasta sentir tensión, nunca
dolor." Las rutinas anteriores ("Liberar el cuerpo" de 2 min, "Antes de
correr" y la primera "Después de correr" de 5 min, D-057/D-058) ya no
aparecen, pero sus sesiones siguen en el historial con su nombre.

### Cómo editar o agregar una rutina

Solo se toca `js/movilidad-rutinas.js`. Cada rutina:

```js
{ id: "mi-rutina", nombre: "Mi rutina", zona: "cuerpo", cuando: "Para calentar.", partes: [
  { titulo: "Parte 1", nota: "Texto que se ve durante esta parte", ejercicios: [
    { nombre: "Gato-vaca", instruccion: "Arquea y redondea…", segundos: 20, porLado: false, video: "gato-vaca" }
  ] }
] }
```

- `id`: minúsculas, números y guiones; no cambiarlo después (queda en el
  historial).
- `zona`: `"cuerpo"` o `"piernas"`: con eso Entrenamiento sabe cuál ofrecer (la
  primera de esa zona).
- `cuando`: una frase corta, cuándo conviene. Se ve en su tarjeta.
- `porLado: true` avisa "Cambia de lado" a la mitad (usar segundos pares).
- `video` es opcional: el id de su video (`img/movilidad/{id}.mp4`). Sin él, se
  ve como antes: el nombre, la instrucción y el reloj grande.
- `titulo` y `nota` de la parte son opcionales.
- `npm test` revisa que todo esté bien escrito (`MovilidadMotor.problemas`).
- Después de editar: `npm run listo` (D-127).

## Pantallas

- **Principal** (`#movilidad`): racha (días seguidos con al menos una rutina,
  viva hasta ayer), sesiones de esta semana (lunes a domingo) y en total; una
  tarjeta por rutina (nombre, duración, número de ejercicios y cuándo conviene);
  los días de tu plan semanal con Movilidad (tocarla lleva a cambiarlos); últimas
  5 sesiones.
- **Vista previa** (hoja, encima de lo que estés viendo): la lista de ejercicios
  con su foto, sus segundos (y "por lado"), las partes con su nota, y "Empezar".
  Tocar uno abre su video.
- **Modo guiado** (pantalla completa, encima de todo):
  - cuenta 3-2-1 ("Prepárate · Empieza con: …"), sin pausar ni saltar;
  - arriba el video del movimiento; debajo, el círculo con la cuenta regresiva
    al lado del nombre y la instrucción (con el teléfono acostado, el video va a
    la izquierda);
  - avance solo al siguiente; barra de toda la rutina; "Ejercicio N de M";
    "Siguiente: … · 20 s", con su foto;
  - Pausar / Reanudar, Saltar y Salir (pide confirmar; no se guarda; en la compu,
    también con Escape);
  - en los "por lado", "Cambia de lado" durante 3 s a la mitad (sobre el video,
    que gira) y "Lado 1 / Lado 2" bajo el número;
  - vibración corta (`navigator.vibrate`, si existe) al cambiar de
    ejercicio (150 ms) y de lado (100 ms), y al terminar;
  - pantalla encendida con Wake Lock (reusa `Avisos.pedirPantalla()` de
    `js/avisos.js`, que la vuelve a pedir al regresar a la app). Si ya estaba
    pedida por un entreno en marcha, al terminar no la suelta;
  - si sales de la app a mitad de rutina, queda en pausa; atrás del
    navegador (o ir a otra pantalla) la cierra sin guardar.
- **Rutina completada**: festejo con la racha y los ejercicios saltados;
  se guarda la sesión y «Listo» te deja donde estabas.

El tiempo se calcula con marcas de tiempo (inicio, pausas, saltos), no
contando segundos: si el iPhone congela la app, al volver sabe dónde va
(`js/movilidad-motor.js`, mismo enfoque que `js/intervalos-motor.js`).

**iPhone**: Safari no deja vibrar a las páginas web (Apple no lo permite),
así que en el iPhone no vibra; en Android sí. La pantalla encendida
funciona en iOS 16.4 o más nuevo.

## Datos

`users/{uid}/movilidad/{id}`: una sesión por rutina completada (ver
`docs/DATABASE.md`), igual que siempre. Sin internet se guarda en el teléfono
(persistencia de Firestore) y se sube sola al volver la conexión. Las reglas ya
cubren `users/{uid}/**`. No usa `localStorage`.

Un día de Movilidad en el plan: `meta/plan_semanal` › `dias["3"] = "movilidad"`
(en lugar del id de una rutina). Una versión vieja de la app lo ve como
descanso y no lo borra.

## Archivos

| Archivo | Qué hace |
|---|---|
| `js/movilidad-rutinas.js` | Las rutinas (solo datos) |
| `js/movilidad-motor.js` | UMD sin DOM: pasos, cuenta 3-2-1, info en cada instante, pausa, saltar, cambios (para vibrar), sesión, racha, últimas; cuál conviene (`sugerir`), lo de hoy (`deHoy`) y la semana. Pruebas: `tests/movilidad-motor.test.js` |
| `js/movilidad-videos.js` | UMD: qué video tiene cada movimiento, de dónde sale y su crédito; en el navegador, el reproductor (un solo `<video>` que se reusa), la carga en memoria y el pedido al service worker de guardarlos. Pruebas: `tests/movilidad-videos.test.js` |
| `img/movilidad/` | Los videos (`.mp4`) y sus fotos (`.webp`), con su `LEEME.txt`. Los genera `scripts/build-mov-videos.mjs` |
| `js/movilidad.js` | Pantallas y Firestore. `window.Movilidad` para las demás: `filaAntes()`, `filaDespues(entreno)`, `sugerida()`, `estadoHoy()`, `sesiones()`, `semana()`, `despuesDe(ms)` |
| `css/movilidad.css` | Estilos propios (clases `.mov-`) |
| `js/ej-hoy.js`, `js/ej-recuperacion.js` | «¿Qué entreno hoy?» con Movilidad |
| `js/rutinas.js`, `js/rutinas-ui.js` | El día de Movilidad en el plan (`EjRutinas.MOVILIDAD`) |
| `js/ej-entreno-ui.js`, `js/rutinas-listas.js` | Estirar al terminar |
| `js/body-map.js`, `js/ej-anual.js`, `js/ej-graficos.js` | La tira de la semana, el calendario del año y Tu semana |
| `sw.js` | Guarda los videos aparte (`manolo-videos`) y los entrega por partes, como los pide el iPhone |
| `scripts/e2e/movilidad.js` | Prueba de pantalla con reloj falso, en 9 partes (`PARTE=guiada`, `videos`, `respaldo`, `hoy`, `plan`, `terminar`, `perfil`, `running`, `pantallas`). Sin internet: `scripts/e2e/sin-internet.js` |

Al guardar una sesión se avisa con `manolo:fuente` (`{ fuente: "movilidad",
datos }`): lo escuchan Hábitos, Medir tiempos, Tu semana, Mi día y las pantallas
de Entrenamiento.

## Cómo probar en el iPhone

Ver las listas «Videos de Movilidad» y «Movilidad en Entrenamiento» de
`docs/TESTING.md`.
