# Finanzas

Notas de diseño de Finanzas que no están en otro lado. El código vive en
`js/finanzas/` (pantallas en `app.js`; lógica sin pantalla en `datos.js`,
`presupuesto.js`, `tarjetas.js`, `analisis.js`, `diario.js` y `emojis.js`). Los datos, en
`users/{uid}/finanzas`, `ahorros`, `carteras_movimientos` y `meta/…` (ver
`docs/DATABASE.md`).

## Categorías y sus emojis (2026-12-21, D-178)

Pedido del dueño: muchos más emojis al hacer las categorías, para ser más
preciso al categorizar los gastos.

- **Catálogo** (`js/finanzas/emojis.js`, `FinanzasEmojis`): 637 emojis en
  25 temas, cada uno una sola vez, con su nombre y palabras en español
  (también de aquí: salteña, trufi, Mi Teleférico, anticrético, garrafa,
  pasanaku, EPSAS, SEGIP, Uyuni…). Incluye, idénticos, los 199 de antes.
  Solo hasta Emoji 14 (iOS 15.4), para que el iPhone los muestre todos.
- **`buscar(texto)`**: todas las palabras deben calzar; sin tildes ni
  mayúsculas; singular o plural; el comienzo de una palabra; el nombre de
  un tema trae todo el tema; un emoji escrito con el teclado sale tal cual.
- **`sugerir(nombre)`**: para el nombre de una categoría ("Gasolina" → ⛽);
  cuenta cada palabra que calce, sin "de", "la"…; por palabra solo el mejor
  nivel que haya (palabra entera, si no el comienzo, si no adentro) y suma
  si calza con el nombre del emoji.
- **El selector** (`app.js`, funciones `fe…`): vista previa al lado del
  nombre, buscador, "Sugeridos para «…»", pestañas por tema y la grilla. Se
  arma al abrir el formulario y se desarma al cerrarlo. Lo que sabe va en
  el dataset del formulario: `feEmoji` (elegido), `feMano` (lo tocaste tú),
  `feTema` (pestaña), `feIcono` (al editar una con ícono) y `editId`.
  Nombres distintos a los de los botones a propósito: si el formulario
  tuviera `data-fe-grupo`, tocar un emoji contaría como tocar una pestaña.
- **Categoría nueva**: toma el mejor sugerido hasta que elijas uno; sin
  emoji, avisa "Elige un emoji…". "Crear nueva categoría": su primera
  categoría lleva el emoji (sin emoji, el ícono de siempre).
- **Editar** (✏️, `data-cat-editar` / `data-cat-grupo`): nombre y emoji de
  cualquier categoría, de gasto o de ingreso. El id no cambia, así que los
  movimientos y el presupuesto siguen en ella. Si solo cambias el nombre, se
  queda su ícono. No se guarda nada si no cambió nada.
- Pruebas: `tests/finanzas-emojis.test.js` (12) y
  `scripts/e2e/categorias-emojis.js` (67).

## Seguros y mantenimiento de las tarjetas (2026-11-25, D-165)

Reemplaza al pago mínimo (D-121): el dueño paga siempre todo, para no pagar
intereses.

- **Dónde:** Finanzas › Tarjetas de crédito › editar una tarjeta ›
  "Seguros y mantenimiento · cada mes". Una fila por cargo (qué es, cuánto
  por mes y qué día se debita; hasta 6) y en qué categoría se anotan como
  gasto.
- **Lo que pagas antes del día de pago** (`aPagar`):
  - Todo lo que debes + los cargos de este ciclo que todavía no se anotaron.
    El ciclo va del día de pago anterior (sin incluirlo) al próximo.
  - Un saldo a favor se descuenta; sin gastos, igual se pagan los cargos.
  - Si en este ciclo un pago dejó la deuda en cero, la tarjeta está **al
    día**: lo que gastes después va al pago siguiente.
- **Al pagar** (la transferencia a la tarjeta, desde "Pagar todo" o a mano):
  la fila "Sumar seguros y mantenimiento" (prendida) anota cada cargo como
  gasto de la tarjeta (`cargoCiclo`, `cargoId`), un instante antes del pago.
  Apagarla baja el monto sugerido. No se anotan dos veces en un ciclo.
- **En pantalla:**
  - "Para no pagar intereses: Bs X", cuándo vence y de qué sale (lo que
    gastaste + seguros y mantenimiento).
  - Rojo y "Urgente" hoy o mañana; ámbar y "Pronto" a 7 días o menos; con
    ícono y texto.
  - "Pagar todo (Bs X)". Al día: "Este mes ya pagaste todo", en verde.
- **También aparece en:** Movimientos (la fila de cada tarjeta), el Resumen
  ("Atención"), Análisis › "Próximos 30 días" y "Mi día" de Inicio (vence en
  3 días o menos).
- **Día de corte (D-166, opcional):** el extracto que pagas el día de pago
  cierra el último día de corte antes de ese día. Con corte, pagas lo del
  extracto (lo que debías al corte + seguros − lo pagado después del corte);
  lo que gastes después va al pago siguiente. Si el corte no llegó, cuenta
  hasta hoy. Los seguros se anotan con la fecha del corte.
- **De qué sale (D-166):** al tocar una tarjeta (o su fila en Movimientos),
  una hoja con los gastos, los seguros y el mantenimiento, el saldo de antes
  ("Extracto anterior" con corte), "Ya pagaste" y el total; aparte, lo que va
  al pago siguiente. Es la misma cuenta que el monto de la tarjeta
  (`cuenta`).
- **Lógica:** `js/finanzas/tarjetas.js` (`cargosPendientes`, `cargosDelPago`,
  `gastosDeCargos`, `categoriaCargos`, `corteDe`, `cuenta`, `aPagar`). Pruebas:
  `tests/finanzas-tarjetas.test.js` y `scripts/e2e/tarjetas-cargos.js`.

## La fecha en que se debita cada pago recurrente (2026-12-24, D-186)

- **Seguros y mantenimiento con fecha:** en la tarjeta, "¿Qué día se debita?".
  Desde ese día se anotan solos como gasto de la tarjeta (`auto: true`), una
  vez por pago, con su fecha. Sin fecha, como siempre: al pagar.
  - En meses cortos, el último día. Con día de corte, entra en el extracto que
    cierra ese día o después. Lo que pagas no cambia.
  - Solo desde que le pusiste la fecha (`desde`). El que ya se debitó ese mes
    sigue por pagar; en el detalle de la tarjeta se anota con un toque.
  - Si pagas la tarjeta antes, se anota con el pago y ese día no se repite.
  - Es uno por pago: si cambias la fecha del cobro, el día de pago o el de
    corte, no se repite ni se pierde ninguno.
- **Los demás (Netflix, gimnasio…):** Finanzas › Ajustes › Pagos recurrentes, o
  desde el detalle de la tarjeta ("Agregar otro"). "¿Cuándo se debita?" y
  **"Anotarlo solo"**: prendido en los nuevos con tarjeta (también con
  "Repetir"); apagado, en su fecha aparece en "Pendientes de confirmar". Uno
  por mes (semana o año); al volver de una pausa o cambiar la fecha, cuenta
  desde ese día.
- **Cómo se anota** (`anotarDebitos` en `js/finanzas/app.js`): al abrir Manolo
  (en cualquier sección), al volver a él o al volver internet. Solo con los
  datos del servidor, y antes de escribir le vuelve a preguntar. Id fijo:
  `cargo_{tarjeta}_{cargo}_{fecha}` o `auto_{recurrente}_{fecha}`. No
  repite lo que ya anotaste a mano ni un cobro que está en los dos lados.
- **Borrarlo** lo salta esa vez (`omitidos`); "Deshacer" lo devuelve.
- **Se ve en:** la tarjeta ("Pagos recurrentes", con la próxima fecha, y "Poner
  fecha" en los que no la tienen), su detalle, la lista de Pagos recurrentes
  ("De tus tarjetas"), "Atención" (los de los próximos 3 días) y Movimientos
  ("Se anotó solo").
- **Lógica:** `js/finanzas/tarjetas.js` (`cicloDe`, `fechaDeCargo`,
  `cargosPorAnotar`, `gastoDelDia`, `proximosDebitos`, `parecido`,
  `saltarCargo`) y `js/finanzas/datos.js` (`recurrentesPorAnotar`, `autoDesde`,
  `siguienteFecha`). Pruebas: `tests/finanzas-tarjetas.test.js`,
  `tests/finanzas-datos.test.js` y `scripts/e2e/tarjetas-fechas.js`.

## Mínimo para vigentar (2026-12-24, D-187)

Lo menos que se paga para que la tarjeta siga vigente. Es para saberlo: lo que
conviene es pagar todo.

- **Los datos** (editar la tarjeta › "Mínimo para vigentar"), uno alcanza:
  - el **% de lo que debes** que pide tu banco (0 = solo los seguros), para
    todos los meses; o
  - lo que dice tu **extracto** para el pago que viene. Si calza con un % de
    los que se usan, ofrece usarlo siempre.
- **La cuenta** (`minimo`): el % de lo que debías (con corte, lo del extracto;
  sin corte, lo gastado en el ciclo + el saldo de antes), para arriba al
  centavo, + los seguros y el mantenimiento de ese pago. Lo del extracto manda.
  Nunca más que todo lo que debes. Lo que pagas baja lo que falta, no el mínimo.
- **Sin el %:** "Al menos Bs X (seguros y mantenimiento)" y pide el dato. No se
  inventa: cada banco usa el suyo.
- **No sabe los intereses:** si quedó saldo del pago anterior, avisa que puede
  ser un poco más.
- **Se ve en:** la tarjeta y su detalle, el total de todas (si se sabe el de
  cada una), Movimientos, "Atención" y "Mi día" (3 días antes o menos).

## Avance de efectivo (2026-11-25, D-167)

- **El %:** en cada tarjeta (Editar › "Avance de efectivo · comisión (%)").
- **Registrarlo:** en un gasto nuevo con una tarjeta, "¿Sacaste plata con la
  tarjeta? Es un avance de efectivo"; en Transferencia, "Desde" una tarjeta;
  o el botón "Avance de efectivo" de la tarjeta. Va a Efectivo o Débito.
- **Cuentas:** es una transferencia desde la tarjeta (`from: "tarjeta"`): la
  cartera sube lo sacado y la tarjeta debe lo mismo; no es ingreso ni gasto.
  La comisión (`round(monto × % / 100)`) es un gasto de la tarjeta, unido al
  avance (se borran juntos). En la tarjeta debes lo sacado + la comisión.
- **Se ve en:** la lista de Movimientos, lo que pagas de la tarjeta y su
  detalle ("Avances de efectivo").
- **Lógica:** `js/finanzas/tarjetas.js` (`comisionAvance`, `gastoComision`,
  `esAvance`, `efectoDeuda`) y `js/finanzas/datos.js` (`saldos`). Pruebas:
  `tests/finanzas-tarjetas.test.js` y `scripts/e2e/tarjetas-avance.js`.

## Disponible por día (2026-11-15, D-116)

Pedido del dueño: "el monto diario sale del presupuesto que escribo, no de lo
que realmente recibí. Si pongo presupuesto 5000 me dice ~170 por día, pero si
solo registré 3000 de ingresos reales debe decir 100 por día."

**Antes**: cada ingreso contaba lo mayor entre lo presupuestado y lo
recibido (el sueldo "contaba" antes de llegar), y además se descontaban por
adelantado los ahorros y gastos fijos presupuestados.

**Ahora** (`js/finanzas/diario.js`, función pura en centavos, con pruebas en
`tests/finanzas-diario.test.js`):

| Dato | Cómo se calcula |
|---|---|
| Ingresos del mes | La suma de los ingresos **registrados** en el mes (todas las categorías) |
| Gastos del mes | La suma de los gastos del mes |
| Días del mes | Los días reales del periodo (28 a 31) |
| Días que faltan | Desde hoy hasta el último día, **contando hoy** (el último día queda 1: nunca se divide entre cero) |
| **Disponible por día** (el número grande) | Ingresos ÷ días del mes |
| Te queda por día desde hoy | (Ingresos − gastos) ÷ días que faltan |
| Recibido vs. presupuestado | Ingresos ÷ lo presupuestado de ingresos (la meta) |

- **Estado** (color + ícono + texto): verde "Vas bien" si te queda por día
  igual o más que el disponible; ámbar "Vas gastando más rápido de lo
  ideal" si te queda menos; rojo "Gastaste más de lo que entró" si lo que
  te queda es negativo; "Mes cerrado" al mirar un mes que ya terminó.
- **Sin ingresos este mes**: mensaje claro y botón "Registrar ingreso" (abre
  la hoja de siempre ya en Ingreso). Nunca un número inventado.
- **ⓘ ¿Cómo se calcula?**: la fórmula con tus números de este mes.
- El "mes" es el **periodo del presupuesto**: empieza el día 1 salvo que lo
  cambies en Herramientas › Periodo del presupuesto (entonces va, por
  ejemplo, del 25 al 24).
- No cuentan las transferencias, los pagos de tarjeta ni lo marcado
  "Excluido del presupuesto". Los montos se redondean hacia abajo al
  centavo (nunca promete más de lo que hay) y se muestran como en el resto
  de la app (`Bs 1.234,5`). La fecha es la del teléfono.
- **Dónde se ve**: Resumen (la tarjeta de arriba), Presupuesto (el anillo
  "Restante para gastar" = ingresos − gastos, y la línea "Disponible … · te
  queda … por día"), Información (Presupuesto diario) y "Mi día" en Inicio
  ("Para gastar hoy" = lo que te queda por día; sin ingresos no aparece).
  Todo se recalcula al instante al agregar, editar o borrar un movimiento.
- **No cambió**: la "Proyección" de Información (un estimado que sí usa lo
  presupuestado) ni nada de cómo se guardan los datos.
- Prueba de pantalla: `scripts/e2e/finanzas-diario.js` (375 y 1280 px).
