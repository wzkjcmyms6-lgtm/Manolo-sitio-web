# Puente de Manolo (la IA de Ropa, de Perfumes y de "Tu año")

Un Worker de Cloudflare entre Manolo (sitio estático) y la IA de Claude
(D-147, `docs/ROPA.md`). **No es parte de la app**: la app sigue sin
dependencias; esto se instala aparte, en la cuenta de Cloudflare del dueño.

- Guarda la clave de la IA como secreto de Cloudflare (`ANTHROPIC_API_KEY`):
  nunca va en la app ni en este repo.
- Deja pasar solo al dueño: revisa el token de Firebase de la sesión (firma
  de Google, proyecto, vencimiento) y que el usuario esté en `USUARIOS`.
- Lleva la cuenta del gasto del mes en KV (`GASTO`) y corta al llegar al
  tope (8 USD al empezar; se cambia desde Ajustes de Ropa).
- No guarda fotos ni textos.

Rutas: `GET /quien`, `GET /gasto`, `POST /tope`; la IA: `POST /describir`,
`/inspiracion`, `/look`, `/estilo`, `/outfits` (5 outfits del mejor al menos
bueno, con tu ropa y el clima del día); el estilista (D-157): `/charla`
(conversar: una respuesta corta, 0 a 3 outfits con tu ropa, 0 a 2 prendas que
te faltan y 0 a 2 cosas para recordar de ti), `/opinar` ("¿Qué opinas?" de un
outfit tuyo: veredicto y 0 a 2 cambios por prendas tuyas de la misma parte) y
`/opinion` (el repaso del ropero, con más esfuerzo: comenta los números que
calcula la app —`h1`, `h2`…— sin cambiarlos, sugiere prendas y dice qué no
comprar y qué dejar); Perfumes (D-170): `/perfume` (busca en internet los
datos de un perfume por su nombre y trae la foto del frasco); "Tu año"
(D-174): `/libro` (tu año como un libro, solo con cifras); `/puesto` (D-180:
con una foto tuya, qué prendas de tu ropero llevas); `/persona` (D-182: cómo se
viste alguien que te inspira); `/catalogo` (D-184: una prenda tuya en el
catálogo de su tienda); las fotos de la ropa, con
el cupo gratis de Cloudflare (D-179; no gastan del tope): `POST /recortar` y
`/tienda`; Pinterest (solo lectura, sin la IA):
`POST /pinterest/tablero`, `/pinterest/pin`, `/pinterest/imagen`. `/quien`
dice la versión del puente (3: con outfits; 4: `/describir` también dice el
corte y las mangas de la prenda, D-154; 5: el estilista, D-157; 6: en
`/charla`, los outfits de antes con su nombre y lo que ya viste hoy, `hoy`,
D-159; 7: los latidos, D-162; 8: Pinterest con cara de navegador, D-168; 9:
los datos de un perfume, D-170; 10: la foto del frasco, solo la de ese
perfume y revisada, D-171; 11: los perfumes parecidos con una frase, D-172;
12: tu año como un libro, D-174; 13: las fotos de la ropa, D-179, y qué llevas
puesto, D-180; 14: el nombre de cada prenda, D-181, las personas que te
inspiran, D-182, y la etiqueta tapada, D-183; 15: buscar una prenda en su
tienda, D-184 y D-185); la app usa lo nuevo solo si el puente lo tiene.

**Las fotos de la ropa (versión 13, D-179).** Con dos cosas de la cuenta de
Cloudflare del dueño, en el plan gratis (al pasarse da error: nunca cobra).
`[images]` y `[ai]` en `wrangler.toml`; no hace falta la clave de Claude.
- `POST /recortar`: el cuerpo es la foto tal cual (jpeg, png o webp, hasta 6
  MB) y vuelve la prenda sola, webp con transparencia (`segment:
  "foreground"`). 5.000 por mes gratis; al pasarse, 429 `cupo-fondo`. La foto
  pasa de largo, sin decodificarla (el plan gratis da 10 ms de CPU).
- `POST /tienda`: un formulario (`multipart`) con `prenda` (JSON: grupo, tipo,
  colores, estampado, corte, manga, `clara`, `calidad`, `semilla`, `sinLetras`)
  y de 1 a 3
  `foto` (de menos de 512 px: la prenda recortada, entera y dos de cerca). El
  pedido al modelo va en inglés (`textoTienda`). Modelos: FLUX.2 klein 4B
  (`rapida`) y 9B (`mejor`). Si el filtro la rechaza (3030; no gasta), prueba
  otra vez con otra semilla (`ordenTienda`, D-183): dos con la rápida; con
  `sinLetras` (la app ya tapó la etiqueta de la marca, y se le pide que no la
  dibuje), dos con la rápida y al final con la mejor; si pediste la mejor, esa,
  la rápida y esa. Si ninguna, 422 `filtro`. A lo que sale se le quita el fondo: vuelve webp con
  transparencia, y en `X-Calidad` y `X-Quedan`, con cuál se hizo y cuántas
  quedan.
- **El cupo**: 10.000 "neuronas" por día (vuelve a las 00:00 UTC, las 20:00 de
  Bolivia). Medido el 2026-12-22 con tres fotos y salida de 1024 × 1024: 120 la
  rápida, 1.500 la mejor (a 768 px cuesta lo mismo). La cuenta del día va en
  KV (`neuronas:AAAA-MM-DD`, se borra sola); si Cloudflare dice que se acabó
  (3036), 429 `cupo` con `vuelve`. `/quien` y `/gasto` dicen lo que queda
  (`fotos: { mejores, rapidas, vuelve }`).

**¿Qué llevo puesto? (versión 13, D-180).** `POST /puesto` con `{ imagen, tipo,
ropero, laminas: [{ imagen, tipo, ids }] }`: tu foto, tu ropero (como en los
outfits) y hojas con la foto chiquita de cada prenda, numeradas (hasta 8; en
`ids`, qué prenda es cada número). El ropero y las láminas van primero y en
caché; tu foto, al final. Esfuerzo medio. La IA contesta con referencias (p1,
p2…): `{ hayPersona, prendas: [{ grupo, tipo, colores, id, seguro: alto | medio
| bajo, otras: [ids] }], nota, gasto, costo }`, cada prenda una sola vez, hasta
8. Sus instrucciones: mirar solo la ropa y no decir nada de la persona. Unos 3
a 5 centavos.

**Una prenda en el catálogo de su tienda (versión 15, D-184).** `POST
/catalogo` con `{ marca, codigo, prenda: { grupo, tipo, colores, estampado,
tela, corte, manga }, foto, etiqueta, no }` (las fotos, `{ imagen, tipo }`; hace
falta la foto, el código o la etiqueta; `no`: las páginas que ya vio y no eran).
(1) Si va la etiqueta, la IA lee su marca y su código (`ESQUEMA_ETIQUETA`). (2)
**Directo** (D-185): con la marca y el código, `tiendaDirecta` arma la página
(Gap, Gap Factory, Old Navy, Banana Republic, Nike, Puma, Columbia, Uniqlo,
Crocs) o las fotos (Levi's), sin buscar. (3) Si no salió, la IA la busca con
`web_search` (hasta 3; sin código, solo en la tienda oficial si es de esas; si
no, sin tiendas de imitaciones) y llama a `guardar_catalogo` con hasta 4
productos: solo quedan las páginas que salieron en la búsqueda
(`limpiarCatalogo`); `exacta` si el código es el de la etiqueta (`mismoCodigo`).
(4) El puente lee la página (9 s como mucho; los primeros 2,6 MB) y saca sus
colores con sus fotos (`leerProducto`: JSON-LD, lo propio de Gap y de Uniqlo, u
og:image); si una tienda no deja, prueba en la oficial con el código que
encontró la búsqueda y, si no, otra página del mismo producto. (5) La
IA las compara, chicas (hasta 16), con la foto de la prenda
(`ESQUEMA_COMPARAR`): misma, parecida u otra, en qué color y cuál foto sirve
para el ropero. Contesta `{ marca, codigo,
opciones: [{ nombre, color, codigo, tela, tienda, url, exacta, es, porque, sola,
foto }], nota, gasto, costo }`: la del código primero, "otra" no va, y `foto`
(1000 px) es null si ninguna tienda dejó. Nada se guarda aquí.
**Medido** (2026-12-22, con ropa de ejemplo): la etiqueta de un jean Gap → su
modelo y su lavado, con la foto del jean solo: 11 s y US$ 0,024; la de un
Levi's: 5 s y US$ 0,019; solo "Gap" y la foto: 26 s y US$ 0,137 (parecidas);
sin marca, unos zuecos que se ven como los de Crocs: 6 s y US$ 0,108.
El puente corre cerca de Estados Unidos (`[placement]` en `wrangler.toml`): Gap
manda a otra página a quien entra desde otros países. Comprobado así, los
latidos (D-162) llegan de a poco, igual que antes.

**Personas que me inspiran (versión 14, D-182).** `POST /persona` con una de
tres cosas: `{ nombre }` (alguien conocido o un personaje: la IA usa lo que sabe
y, si no está segura, busca con `web_search`, hasta 3 veces; termina llamando a
`guardar_estilo`), `{ fotos: [{ imagen, tipo }] }` (hasta 4: solo la ropa, nunca
quién es ni cómo es) o `{ texto }` (lo que contaste, ordenado). Contesta `{
persona: { conoce, quien, resumen, claves, colores, prendas, estilo,
formalidad, consejos }, gasto, costo }`; si no la conoce, `conoce: false` y lo
demás vacío. Unos 2 a 6 centavos, una vez por persona. En `/outfits` y
`/charla`, `personas: [{ id, nombre, resumen, claves, colores, prendas,
formalidad, consejos }]` (hasta 4 y 8): van con una referencia (i1, i2…) y cada
outfit vuelve con `personas` (tus ids) e `idea`.

**Los nombres (versión 14, D-181).** Cada prenda del ropero puede traer
`nombre` («Jean Azul Gap», sin repetir): la IA lo ve junto a su referencia, lo
entiende a medias y lo usa en sus textos.

**Tu año como un libro (versión 12, D-174).** `POST /libro` con `{ anio,
completo, cifras, etapas: [{ nombre, cifras }], tipo }`: solo cifras ("996 km
corriendo", "el 79 % de tus hábitos cumplidos"). El puente las revisa
(`entradaLibro`): cada cifra con letras, números, espacios, puntos, comas y %
(nada de comillas ni etiquetas), con un número y sin montos (Bs, $, dólares);
hasta 10 por etapa y 4 etapas ("Enero a marzo"…); el tipo, solo uno de los de
Manolo. Sin etapas con cifras, 400. La IA (esquema `ESQUEMA_LIBRO`, esfuerzo
bajo, sin el nombre de la app) escribe el título, un capítulo por etapa (su
nombre y una o dos frases con esas cifras) y una frase de cierre; se limpia
con `limpiarLibro` (cortos, no más capítulos que etapas). Responde `{ libro,
gasto, costo }` (unos US$ 0,01); sin título o sin capítulos, 502 (con lo que
costó). Respeta el tope del mes como todo lo demás.

**Los datos de un perfume (versión 9, D-170).** `POST /perfume` con
`{ nombre, marca, concentracion }` (a la IA no le llega nada más; sin nombre,
400). La IA busca con `web_search` (`web_search_20260209`, hasta 4) y, si
hace falta, abre una página con `web_fetch` (`web_fetch_20260209`, hasta 2,
8000 tokens cada una; si el modelo no las conoce —400, que no cuesta—, una
vez más con las versiones de antes, `web_search_20250305` y
`web_fetch_20250910`) y
al final llama a `guardar_ficha`, una herramienta estricta (`strict: true`,
con el esquema `ESQUEMA_PERFUME` de `src/logica.js`; `tool_choice: auto`,
porque los modelos nuevos no aceptan forzarla) con lo que vio: lo que no
encontró va vacío o `null` (la reseña promedio, solo si la vio, con su escala,
votos y fuente). Esfuerzo bajo. Si el servidor pausa la búsqueda
(`pause_turn`), se le devuelve su respuesta tal cual para que siga (hasta 4
vueltas). Se limpia con las listas de la app (`limpiarPerfume`) y las fuentes
salen de lo que buscó, abrió y citó (`urlsDe`, `fuentesPerfume`: la principal
y las fichas de Fragrantica o Parfumo de ESTE perfume, hasta 3). **La foto
(versión 10, D-171)**: solo de páginas de ESTE perfume. Una ficha de
Fragrantica es `/perfume/{Marca}/{Nombre}-{número}.html` (las notas y las
noticias también terminan en un número, pero de otra cosa) y vale si la marca
y cada palabra del nombre están en la dirección (`fragranticaDe`: si dice otra
concentración, no; la de la misma concentración gana; la que dijo la IA en
`fragrantica_url` va primero). En orden: la de `fimgs.net` de esa ficha (375 ×
500, fondo blanco), la imagen principal (`og:image`) de sus páginas
(Fragrantica, Parfumo o la principal; `paginasPerfume`, `imagenDePagina`) y la
que dio la IA (`imagen_url`: solo una que vio escrita en una página que abrió).
Cada una, antes de usarla, la mira la IA con `ESQUEMA_FOTO` ("¿es el frasco de
este perfume?", esfuerzo bajo, unos 0,3 centavos; hasta 3; si falla, no
insiste). Si ninguna pasa, `foto: null` (mejor sin foto que la de otro
perfume). El puente la trae (con cara de navegador; jpeg, png o webp, de 500
bytes a 3 MB) y va en base64. Responde `{ perfume, fuentes,
foto (o null), gasto, costo }`; en `perfume`, `similares` (D-172: de 3 a 5
`{ nombre, marca, descripcion }`, sin repetir ni el mismo) y `parecidos` (los
nombres solos, "Sauvage de Dior", para la app de antes); no lo encontró: 404 `no-encontrado` (con lo
que costó); la IA no quiso: 422; no armó la ficha: 502. El costo suma las
palabras (de todas las vueltas), US$ 0,01 por búsqueda y lo de mirar la foto;
va al gasto del mes una sola vez (unos US$ 0,05 a 0,20 por perfume). Lo de la red de fimgs.net y
Fragrantica no se pudo probar desde estas sesiones (no llegan): en las
pruebas, una foto de mentira.

**Pinterest desde Cloudflare (versión 8, D-168).** Probado desde el puente el
2026-11-26: si el pedido no trae el `User-Agent` de un navegador, Pinterest
contesta "Forbidden" (403) en el RSS de los tableros, en el del perfil y en
oEmbed; con el de Safari del iPhone (`NAVEGADOR` en `src/index.js`), 200. Los
links cortos (`pin.it`) y las imágenes (`i.pinimg.com`) andan igual. Además,
en el RSS de los tableros cada pin viene ahora con un código de 55 letras
(`/pin/e1_AfqPS…/`, antes un número): el puente acepta códigos de hasta 100.
oEmbed no reconoce esos códigos nuevos (no hace falta: el RSS trae el título y
la imagen). En las pruebas, el Pinterest de mentira también contesta 403 sin
`User-Agent`.

**Latidos (versión 7, D-162).** El iPhone (Safari) corta un pedido si no le
llega nada en 60 segundos, y la IA puede tardar más (el repaso del ropero, con
esfuerzo alto). Las rutas de la IA con `?latidos=1` contestan enseguida
(`200`, `Cache-Control: no-store, no-transform` para que Cloudflare no la
comprima ni la retenga) y, mientras la IA piensa, mandan un espacio cada 10
segundos (al JSON no le molesta); al final va el JSON de siempre o, si no se
pudo, `{ error, mensaje, status }` adentro (la app lo entiende igual). Sin
`?latidos`, todo como antes (la app vieja sigue andando). En las pruebas,
`LATIDO_MS` lo acorta.

Para que cueste poco, la ropa va primero y en caché (en `/charla` y
`/opinar`); en `/charla`, además, cada mensaje de antes va en su propio
bloque y el último queda en caché: el mensaje siguiente lee de la caché todo
lo anterior. A la IA le van los últimos 10 mensajes que sirven (pasados 10, lo
más viejo sale y esa parte se escribe de nuevo en la caché; la ropa no). Con tu ropa
solo van referencias (p1, p2…): ni tus ids, ni notas, talla o precio; la app
recibe de vuelta tus ids, sin lo que está para lavar.

**Pinterest, si no se puede leer un tablero (D-164)**: el error dice qué pasó
(`detalle: { paso, status }`): `corto` (el link pin.it no llevó a Pinterest),
`tablero` (404: no existe o es secreto), `pinterest-bloqueo` (Pinterest
contestó otro error, con su código), `pinterest-raro` (contestó algo que no es
el RSS) o `pinterest-red` (no se pudo llegar). La lectura desde Cloudflare
nunca se pudo probar desde estas sesiones (su red no llega al Worker).

**Instalado** (D-153, 2026-11-24): `https://manolo-puente.manolo-ropa-482.workers.dev`,
en la cuenta de Cloudflare del dueño. Para subir un cambio: `npm run prueba`
y, desde aquí, `npx wrangler deploy` (los secretos quedan).
Lógica sin red en `src/logica.js` y `src/pinterest.js` (pruebas:
`tests/puente-logica.test.js` y `tests/puente-pinterest.test.js`, en el
`npm test` de la app). El Worker entero, con fetch de mentira:
`npm run prueba` (aquí, después de `npm install`).

## Instalar (lo hace el agente, con el token de Cloudflare del dueño)

1. `npm install` (aquí, en `puente/`).
2. `npx wrangler kv namespace create GASTO` y poner su id en `wrangler.toml`.
3. Secretos (no van al repo): `npx wrangler secret put MODELO` (el modelo de
   Claude) y `npx wrangler secret put USUARIOS` (el código de usuario del
   dueño, que Manolo muestra en Ajustes de Ropa).
4. `npx wrangler deploy` → la dirección `https://manolo-puente.….workers.dev`.
5. El dueño pega la clave de la IA en Cloudflare: Workers › manolo-puente ›
   Settings › Variables and Secrets › Add › Secret `ANTHROPIC_API_KEY`.
6. En la app, la dirección va en `PUENTE` (`js/ropa-ia.js`) y `npm run listo`.
