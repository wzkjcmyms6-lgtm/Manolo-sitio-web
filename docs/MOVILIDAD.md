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
    { nombre: "Gato-vaca", instruccion: "Arquea y redondea…", segundos: 20, porLado: false }
  ] }
] }
```

- `id`: minúsculas, números y guiones; no cambiarlo después (queda en el
  historial).
- `zona`: `"cuerpo"` o `"piernas"`: con eso Entrenamiento sabe cuál ofrecer (la
  primera de esa zona).
- `cuando`: una frase corta, cuándo conviene. Se ve en su tarjeta.
- `porLado: true` avisa "Cambia de lado" a la mitad (usar segundos pares).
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
  con sus segundos (y "por lado"), las partes con su nota, y "Empezar".
- **Modo guiado** (pantalla completa, encima de todo):
  - cuenta 3-2-1 ("Prepárate · Empieza con: …"), sin pausar ni saltar;
  - nombre e instrucción en grande; círculo con la cuenta regresiva;
  - avance solo al siguiente; barra de toda la rutina; "Ejercicio N de M";
    "Siguiente: … · 20 s";
  - Pausar / Reanudar, Saltar y Salir (pide confirmar; no se guarda; en la compu,
    también con Escape);
  - en los "por lado", "Cambia de lado" durante 3 s a la mitad y "Lado 1 /
    Lado 2" bajo el número;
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
| `js/movilidad.js` | Pantallas y Firestore. `window.Movilidad` para las demás: `filaAntes()`, `filaDespues(entreno)`, `sugerida()`, `estadoHoy()`, `sesiones()`, `semana()`, `despuesDe(ms)` |
| `css/movilidad.css` | Estilos propios (clases `.mov-`) |
| `js/ej-hoy.js`, `js/ej-recuperacion.js` | «¿Qué entreno hoy?» con Movilidad |
| `js/rutinas.js`, `js/rutinas-ui.js` | El día de Movilidad en el plan (`EjRutinas.MOVILIDAD`) |
| `js/ej-entreno-ui.js`, `js/rutinas-listas.js` | Estirar al terminar |
| `js/body-map.js`, `js/ej-anual.js`, `js/ej-graficos.js` | La tira de la semana, el calendario del año y Tu semana |
| `scripts/e2e/movilidad.js` | Prueba de pantalla con reloj falso, en 7 partes (`PARTE=guiada`, `hoy`, `plan`, `terminar`, `perfil`, `running`, `pantallas`) |

Al guardar una sesión se avisa con `manolo:fuente` (`{ fuente: "movilidad",
datos }`): lo escuchan Hábitos, Medir tiempos, Tu semana, Mi día y las pantallas
de Entrenamiento.

## Cómo probar en el iPhone

Ver la lista «Movilidad en Entrenamiento» de `docs/TESTING.md`.
