# El buscador de Manolo

Pedido del dueño (2026-12-08, D-176): "Desarrolla el punto 1, 3 y 4"; el 4,
un buscador general: escribir "Bleu" o "Sopocachi" y encontrarlo en
cualquier sección. Se abre con la **lupa** de arriba (en el teléfono, al lado
del menú ☰), con **"Buscar"** al principio del menú y, en la compu, con la
tecla **/**. Es la pantalla `#buscar`.

Código: `js/buscar-motor.js` (cómo busca y ordena, con pruebas),
`js/buscar-fuentes.js` (qué se puede encontrar en cada sección) y
`js/buscar-ui.js` (la pantalla); estilos en `css/buscar.css`.

## Cómo se usa

1. Toca la lupa: se abre el buscador con el teclado listo (sin el
   versículo de arriba: el campo y los resultados quedan a la vista).
2. Escribe: a medida que escribes aparece lo que encontró, **por grupos**
   (Perfumes, Lugares, Libros, Finanzas…), con lo más parecido primero.
   Cada grupo muestra 5 y "Ver N más".
3. Toca un resultado: te lleva a su ficha o abre su hoja (el perfume, el
   lugar, el libro, el hábito, el gasto, el ejercicio…). Con "Volver"
   regresas al buscador con lo que habías escrito.

- **Sin tildes ni mayúsculas**: "cafe" encuentra "Café", "pina" encuentra
  "Piña".
- **El principio de una palabra** alcanza: "sopo" encuentra "Sopocachi".
  Con 3 letras o más, también adentro de una palabra ("zul" → "azul").
- **Todas las palabras** tienen que estar ("bleu dior" no encuentra "Bleu de
  Chanel"); las chicas ("de", "la", "el"…) no hacen falta.
- **Lo último que buscaste** queda abajo del campo (las últimas 6, solo en
  este teléfono): tócala para buscarla de nuevo.
- Si no encontró nada tuyo, lo dice y ofrece "Buscar «…» en la Biblia".
- En la compu: Enter abre lo primero; Escape borra (y con el campo vacío,
  vuelve).

## Qué encuentra

| Grupo | Qué | Busca en | Al tocarlo |
|---|---|---|---|
| Ir a | Las pantallas de Manolo (Presupuesto, Tarjetas de crédito, Tu año, Copia de seguridad, Apariencia…) | el nombre y otras palabras ("plata", "gastos", "wrapped") | abre la pantalla |
| Perfumes | Tus perfumes (los que tienes, quieres, probaste o ya no tienes) | nombre, marca, notas y familias | su ficha |
| Ropa | Tus prendas | tipo, marca, colores y notas | su ficha |
| Lugares | Tus lugares | nombre, tipo, zona y platos | Lugares con su hoja |
| Libros y Frases | Tus libros y tus frases guardadas | título, autor, género y el texto de la frase | Libros con su hoja |
| Biblia | Sus 66 libros, y "Buscar «…» en la Biblia" | el nombre del libro | el lector, o el buscador de la Biblia con lo que escribiste |
| Hábitos | Tus hábitos (también los archivados) | el nombre | Hábitos con su detalle |
| Ejercicios | Los ejercicios (con sus otros nombres) | el buscador de Ejercicio | su ficha |
| Rutinas | Las rutinas listas de Ejercicio | nombre, objetivo y nivel | la rutina |
| Actividades | Tus carreras y rodadas **con nombre o nota** | el nombre o la nota | su detalle |
| Finanzas | Tus movimientos | descripción, categoría y tipo | Movimientos con su hoja |
| Tarjetas | Tus tarjetas de crédito | el nombre | Tarjetas |
| Inversiones | Tus posiciones (el ticker) | el ticker | Posiciones |

## Cómo ordena

Cada palabra que escribiste suma: igual a una palabra (3), el principio de
una palabra (2), adentro de una palabra (1, con 3 letras o más); vale el
triple en el título, 1,6 veces en lo de abajo (marca, zona, autor…) y una
vez en lo demás (notas, platos, colores). Si el título es justo lo que
escribiste, va primero; si empieza con eso, cerca. Con el mismo puntaje, lo
más nuevo y después el título más corto. Los grupos van según su mejor
resultado.

## Lo que no hace (a propósito)

- **No lee nada nuevo de la nube**: usa lo que cada sección ya tiene en
  memoria (como "Tu semana" y "Tu año"). Por eso anda **sin internet** y es
  instantáneo. Si una sección todavía no cargó, sus cosas aparecen cuando
  carga (el buscador se actualiza solo).
- **No manda nada a ningún lado**: lo que escribes se queda en el teléfono.
  Lo último que buscaste se guarda solo en este teléfono
  (`manolo.buscar.recientes`).
- **No busca adentro de los versículos**: para eso está "Buscar «…» en la
  Biblia", que usa el buscador de la Biblia.
- Las carreras sin nombre ni nota no aparecen (todas se llamarían igual).

## Pruebas

- `tests/buscar-motor.test.js`: sin tildes, todas las palabras, el principio
  de una palabra, el orden y los grupos.
- E2E `scripts/e2e/buscar.js`: la lupa, encontrar y abrir en cada sección,
  volver con lo que buscaste, "Ver más", nada encontrado, lo último que
  buscaste, Escape y Enter, 320/390 px, claro y oscuro, la compu (menú y
  tecla /), el menú ☰ y sin internet.
