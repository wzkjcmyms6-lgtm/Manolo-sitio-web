# Fotos de progreso (Ejercicio › Fotos)

Pedido del dueño (2026-12-27): "En la parte de ejercicio, que haya una parte
donde yo suba fotos para hacer el seguimiento del ejercicio, desarrollado bien".
Decisión D-190.

## Qué hace

- **Pestaña Fotos** en la barra de Ejercicio (`#ej-fotos`).
- **Agregar fotos**, de dos formas:
  - *Sacarlas ahora*: la cámara dentro de Manolo, con **la foto anterior de esa
    pose encima y transparente** (o una silueta, si es la primera), para repetir
    la postura y la distancia; temporizador (ya, 3, 5 o 10 s) con pitidos y voz;
    y **las 3 seguidas** (frente, lado y espalda) sin volver al teléfono.
  - *Elegirlas de la galería*: hasta 30 a la vez. Cada una toma **la fecha que
    trae adentro**; la que no trae queda marcada con un "?" para revisarla. Van
    agrupadas por fecha, con la pose propuesta (frente, lado, espalda, otra).
    Por día entran hasta 24.
  - En cada fecha: **tu peso** (el mismo de Perfil › Pesajes, que usan los
    Rangos) y una nota.
- **Encuadrar**: mover y acercar la foto hasta que calce con la anterior. La
  foto guardada queda entera; solo cambia cómo se ve ("Volver al original").
- **Antes y ahora**: la primera y la última de cada pose con una línea que se
  arrastra, y lo que pasó entre las dos: tiempo, peso, entrenos, km corriendo y
  los 2 ejercicios en que más subió tu fuerza.
- **Comparar** dos fechas a elección, con la línea o al lado (se acercan juntas).
  Si no calzan, "Encuadrar" abre la de ahora con la de antes encima.
- **Ver evolución**: todas las de una pose, una tras otra, con fecha y peso.
- **Ver en grande**: pasar con el dedo a la misma pose en otras fechas, acercar
  con dos dedos, editar (encuadre, pose y fecha), compartir y borrar (con
  Deshacer).
- **Compartir**: una imagen de 1080 × 1350 con el antes y el ahora. Tu peso va
  solo si lo eliges.
- **Recordatorio**: cada 2, 4 o 6 semanas (o nunca); de fábrica, 4. Avisa en la
  pestaña y en "Mi día" (Inicio) cuando ya tocan. Manolo no manda avisos con la
  app cerrada.

## Quién las ve

Solo la persona dueña de la cuenta. Las reglas de Firestore ya aíslan
`users/{uid}/…`. No van al Feed, ni a la IA (el puente nunca las recibe), ni a
Tu semana ni a Tu año. El **ojo** de arriba las tapa en la pantalla (queda así en
ese teléfono). Si en el mismo teléfono entra otra cuenta, no ve ninguna.

## Dónde quedan

| Dónde | Qué |
|---|---|
| `users/{uid}/ej_fotos/{AAAA-MM-DD}` | El día: `{ v:1, nota?, creado, actualizado, fotos: { id: { pose, mini, ancho, alto, ajuste?, creado } } }`. `mini`: data URL de ~340 px (10 a 20 KB). `ajuste { x, y, z }`: el encuadre, en partes del marco de 3:4 |
| `users/{uid}/ej_fotos_grandes/{id}` | La foto completa: `{ v:1, datos (data URL JPEG, ≤ 1440 px y ≤ 700.000 caracteres), ancho, alto, creado }`. Una por documento: se baja solo la que se abre |
| `meta/ajustes_ejercicio.fotos` | `{ cada: 14, 28, 42 o 0, ultima: "AAAA-MM-DD" }` |
| `meta/perfil_ejercicio.pesajes` | El peso de ese día (ya existía) |
| Teléfono: IndexedDB `manolo-progreso-{uid}` | Cada foto sacada o abierta, para verla al instante y sin internet. `sesion: "borrador"` = elegida y sin guardar |
| Teléfono: `localStorage` | `manolo.fotos.tapadas`, `.pose`, `.camara`, `.comparar`; por cuenta: `.borrador.{uid}`, `.borrar.{uid}`, `.subir.{uid}` |

**Por qué en la nube y no solo en el teléfono** (como Ropa y Lugares): una foto
de hace un año no se puede volver a sacar. Si se pierde el teléfono, tienen que
seguir ahí; y así también se ven en la computadora. No hay Storage (es de pago):
van en Firestore, una por documento, para que la lista siga liviana. A unos
400 KB cada una, el plan gratis (1 GB) alcanza para más de 2.000 fotos.

**Que ninguna se pierda**: la foto y su día van en el mismo lote (las dos cosas o
ninguna). Sin internet, Firestore las sube al volver. Si tu cuenta no la recibe,
o quedó a medio subir, vuelve a "sin guardar" con su fecha y su pose. Las
elegidas sin guardar sobreviven a que el iPhone cierre la app. Al borrar, la foto
completa se borra recién cuando vence el "Deshacer" (o la próxima vez que se abre
la pestaña).

## Archivos

| Archivo | Qué |
|---|---|
| `js/ej-fotos-motor.js` | La lógica, sin pantalla (UMD, `tests/ej-fotos-motor.test.js`): fechas, poses, antes y ahora, qué pasó entre dos fotos, el encuadre, la fecha que trae cada foto, el recordatorio |
| `js/ej-fotos-datos.js` | Guardar, bajar, cambiar, borrar (`EjFotosDatos`) |
| `js/ej-fotos.js` | La pestaña y las piezas compartidas (`EjFotos`: hojas, capas, la línea, los gestos) |
| `js/ej-fotos-agregar.js` | Agregar, el encuadre y la cámara. Se carga al abrir la pestaña |
| `js/ej-fotos-ver.js` | Ver en grande, comparar, evolución y compartir. Se carga al abrir la pestaña |
| `css/ej-fotos.css` | Clases `.pfo-`. Lo que va encima de una foto es oscuro también en el modo claro |
| `scripts/e2e/ej-fotos.js`, `ej-fotos-semilla.js` | Pruebas de pantalla (8 partes) con un **maniquí dibujado**: nunca la foto de una persona |

Los dos que se cargan aparte están en `EXTRAS` de `sw.js` y de
`scripts/version-sw.js`, para que funcionen sin internet.

## Detalles que conviene saber

- **La fecha de una foto**: las cámaras escriben `2026:12:27 08:15:00` adentro
  del archivo (EXIF), en JPG y en HEIC. Se busca ese texto y vale la más vieja
  (si se editó, la otra es la de la edición). Si no hay, la del archivo; si es de
  recién, hoy.
- **La cámara de adelante** se ve como un espejo, pero la foto se guarda como te
  ven los demás (igual que la cámara del iPhone), para que calce con las de la
  galería.
- **La fuerza** compara el 1RM estimado de las 6 semanas hasta cada foto, solo en
  ejercicios con peso hechos en los dos momentos.
- **El peso** de una foto es el de ese día o el pesaje más cercano (hasta 7 días).
- La copia de seguridad general las incluye (`docs/RESPALDO.md`).

## Para después (anotado, no hacer)

- Medidas (cintura, brazo, pecho) al lado de las fotos.
- La evolución como video para compartir.
