// ---------- Finanzas: emojis para las categorías (D-178) ----------
// Pedido del dueño (2026-12-21): "muchos más emojis al momento de hacer las
// categorías, para ser mucho más preciso con la categorización de gastos".
//
// Catálogo por temas (Comida, Súper, Transporte, Auto, Casa, Servicios…),
// cada emoji con palabras en español para encontrarlo ("taxi", "salteña",
// "teleférico", "diezmo"…). La primera palabra es su nombre (VoiceOver la lee).
//   buscar(texto)   → emojis que coinciden con lo que escribes (todas las
//                     palabras; acepta el comienzo de una palabra y plurales).
//                     Si escribes un emoji del teclado, también sale.
//   sugerir(nombre) → los mejores emojis para el nombre de una categoría
//                     ("Gasolina" → ⛽, "Uber" → 🚕, "Luz" → 💡).
//   grupoDe(emoji)  → el tema donde está ese emoji.
// Cada emoji aparece una sola vez. Están todos los que ya había antes, así
// las categorías que ya tienes siguen encontrando el suyo.
// Sin DOM ni Firebase: tests/finanzas-emojis.test.js.
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.FinanzasEmojis = factory();
})(typeof self !== "undefined" ? self : this, function () {
"use strict";

// Cada línea: "emoji palabra, otra palabra, …" (la primera es su nombre).
const DATOS = [
  { id: "comida", nombre: "Comida", lista: [
    "🍽️ comida, restaurante, almuerzo, cena, menú, plato, comer afuera, comedor",
    "🍲 sopa, caldo, guiso, comida casera, sopa de maní, chairo, fricasé, olla",
    "🍛 plato de arroz, majadito, curry, arroz con pollo, almuerzo ejecutivo",
    "🍝 pasta, fideos, espagueti, tallarines, comida italiana, lasaña",
    "🍜 ramen, sopa de fideo, comida china, noodles, wantán",
    "🍔 hamburguesa, comida rápida, burger, mcdonalds, burger king, hamburguesería",
    "🍟 papas fritas, salchipapa, comida rápida, papitas",
    "🌭 hot dog, salchicha, choripán, pancho, perro caliente",
    "🍕 pizza, pizzería",
    "🌮 taco, tacos, comida mexicana",
    "🌯 burrito, wrap, shawarma",
    "🫔 humintas, tamal, tamales, humita",
    "🥙 kebab, pan árabe, sándwich árabe, doner",
    "🧆 falafel, croquetas, albóndigas",
    "🥪 sándwich, sándwich de chola, lomito, sánduche, sandwich",
    "🍗 pollo, pollo frito, broaster, pollo a la brasa, alitas, pollería",
    "🍖 carne, costilla, parrillada, asado, churrasquería",
    "🥩 bife, filete, carne de res, pique macho, silpancho, steak, carnicería",
    "🥓 tocino, chicharrón, panceta, bacon",
    "🍳 desayuno, huevo frito, huevos, cocinar, sartén",
    "🥞 panqueques, hotcakes, pancakes, crepes",
    "🧇 waffles, wafles",
    "🥐 croissant, medialuna, cuernito, masitas, panadería",
    "🥖 pan, marraqueta, baguette, pan francés, panadería",
    "🍞 pan de molde, tostadas, pan integral, pan blanco",
    "🥯 cuñapé, rosca, rosquilla, bagel, sonso, pan de queso",
    "🫓 tortilla, arepa, pan plano, pita, tawa tawa",
    "🥟 salteña, empanada, tucumana, pastel, empanadas, ravioles, dumplings",
    "🥨 snack, pretzel, galletas saladas, piqueo",
    "🥗 ensalada, comida saludable, vegetariano, vegano, dieta, nutricionista",
    "🥘 picante, paella, sajta, plato paceño, guiso en olla, fritanga",
    "🫕 fondue, cazuela, cazuela de maní",
    "🥣 api, avena, cereal, bowl, quinua con leche",
    "🍣 sushi, comida japonesa",
    "🍱 vianda, comida para llevar, lonchera, tupper, bento",
    "🍙 onigiri, bola de arroz",
    "🍚 arroz, arroz blanco, arroz chaufa",
    "🍤 camarones, mariscos, langostinos, tempura",
    "🦞 langosta, mariscos, marisquería",
    "🦀 cangrejo, cangrejos",
    "🦐 camarón, gambas",
    "🦑 calamar, rabas",
    "🦪 ostras, ostiones",
    "🐟 pescado, trucha, surubí, pacú, pejerrey, ispi, pescadería, pez",
    "🍢 anticucho, brocheta, pincho, anticuchos",
    "🥠 galleta de la fortuna, chifa",
    "🥡 comida para llevar, chifa, comida china, pedido, delivery de comida",
    "🥢 palillos, comida asiática",
    "🍴 cubiertos, comida, comer",
    "🧑‍🍳 cocinero, chef, catering, cocina, comida casera",
    "😋 antojos, antojitos, comida rica, gustitos"
  ] },
  { id: "dulces", nombre: "Dulces", lista: [
    "🍰 torta, pastel, postre, pastelería, tarta, queque",
    "🧁 cupcake, muffin, queque, magdalena",
    "🥧 pie, tarta de fruta, kuchen, pay",
    "🍮 flan, budín, pudín, postre de leche",
    "🍦 helado, heladería, cono de helado, cremolada",
    "🍧 raspadillo, granizado, hielo raspado, raspado",
    "🍨 copa de helado, sundae, helado de copa",
    "🍩 dona, donas, rosquilla dulce",
    "🍪 galletas, galleta, cookies",
    "🍫 chocolate, chocolates, bombones",
    "🍬 dulces, caramelos, golosinas, confites",
    "🍭 chupete, chupetín, paleta, golosina",
    "🍯 miel, mermelada, dulce de leche, manjar",
    "🍡 dango, brocheta dulce",
    "🥮 bizcocho, pastel de luna"
  ] },
  { id: "bebidas", nombre: "Bebidas", lista: [
    "☕ café, cafetería, cappuccino, espresso, starbucks, cafecito",
    "🫖 té, tetera, infusión, mate de coca, mates",
    "🍵 té verde, infusión, matcha",
    "🧉 mate, yerba mate, tereré",
    "🧋 té con perlas, bubble tea, boba",
    "🥤 gaseosa, refresco, soda, coca cola, licuado, bebida",
    "🧃 jugo, jugo en caja, juguito, néctar",
    "🍺 cerveza, chela, paceña, huari, birra, cervecería",
    "🍻 cervezas, salida, previa, juntada, brindis con amigos",
    "🍷 vino, vinos, bodega, vino tarijeño, vinoteca",
    "🥂 brindis, espumante, champaña, celebración",
    "🍾 champaña, sidra, botella, año nuevo",
    "🍸 cóctel, tragos, bar, martini, chuflay",
    "🍹 trago, cóctel tropical, piña colada, mojito",
    "🥃 whisky, licor, ron, singani, trago fuerte",
    "🍶 chicha, sake, licor",
    "🫗 servir, botella de bebida, bebida para llevar",
    "🧊 hielo, bolsa de hielo, cubos de hielo"
  ] },
  { id: "super", nombre: "Súper", lista: [
    "🛒 supermercado, súper, mercado, compras del mes, despensa, abarrotes, hipermaxi, ketal, fidalga, tía",
    "🍎 fruta, frutas, manzana, frutería",
    "🍏 manzana verde",
    "🍐 pera, peras",
    "🍊 naranja, mandarina, cítricos",
    "🍋 limón, limones",
    "🍌 plátano, banana, guineo",
    "🍉 sandía",
    "🍇 uvas, uva",
    "🍓 frutilla, frutillas, fresas",
    "🫐 arándanos, berries, moras",
    "🍈 melón",
    "🍒 cerezas",
    "🍑 durazno, duraznos",
    "🥭 mango, mangos",
    "🍍 piña, ananá",
    "🥥 coco, agua de coco",
    "🥝 kiwi",
    "🍅 tomate, tomates",
    "🍆 berenjena",
    "🥑 palta, aguacate",
    "🥦 verduras, brócoli, verdulería, hortalizas",
    "🥬 lechuga, acelga, espinaca, verduras de hoja",
    "🥒 pepino",
    "🌶️ ají, locoto, llajua, picante, chile",
    "🫑 pimentón, morrón",
    "🌽 choclo, maíz, mote",
    "🥕 zanahoria, zanahorias",
    "🫒 aceitunas",
    "🧄 ajo",
    "🧅 cebolla",
    "🥔 papa, papas, chuño, tunta",
    "🍠 yuca, camote, walusa",
    "🥜 maní, frutos secos",
    "🌰 castaña, nueces, almendras",
    "🫘 frijoles, porotos, lentejas, garbanzos, habas, legumbres",
    "🍄 hongos, champiñones",
    "🌾 quinua, granos, harina, cereales, trigo",
    "🥚 huevos, maple de huevos, docena de huevos",
    "🥛 leche, lácteos, yogur, pil",
    "🧀 queso, quesillo, lácteos",
    "🧈 mantequilla, margarina",
    "🥫 enlatados, conservas, atún, sardina, latas",
    "🫙 frasco, conservas, envases",
    "🧂 sal, condimentos, especias, aderezos, azúcar, aceite"
  ] },
  { id: "transporte", nombre: "Transporte", lista: [
    "🚌 transporte, micro, bus, colectivo, transporte público, pasaje, pumakatari",
    "🚐 minibús, trufi, combi, van",
    "🚍 flota, bus interdepartamental, terminal de buses, bus de viaje",
    "🚕 taxi, uber, yango, indrive, radio taxi, taxis",
    "🚖 radiotaxi, taxi por app, cabify",
    "🚗 auto, carro, coche, movilidad, vehículo",
    "🚙 camioneta, vagoneta, jeep, suv, 4x4",
    "🛻 camioneta de carga, pickup, flete pequeño",
    "🏍️ moto, motocicleta, mototaxi",
    "🛵 delivery, scooter, motoneta, pedidosya, yaigo",
    "🛺 torito, mototaxi de tres ruedas, tuk tuk",
    "🚲 bicicleta, bici, ciclovía",
    "🛴 monopatín, patineta eléctrica, scooter eléctrico",
    "🚡 teleférico, mi teleférico, cabina",
    "🚠 telesilla, funicular, teleférico turístico",
    "🚇 metro, subte, subterráneo",
    "🚆 tren, ferrocarril",
    "🚈 tren urbano, mi tren",
    "🚊 tranvía",
    "🚏 parada, paradero",
    "🎫 boleto, pasaje, ticket, abono",
    "🚚 flete, mudanza, camión, transporte de carga",
    "⛴️ ferry, tiquina, cruce del lago",
    "🚤 lancha, bote a motor",
    "🛶 canoa, kayak, bote",
    "🚁 helicóptero",
    "🚶 caminar, a pie, caminata",
    "🚦 semáforo, tránsito"
  ] },
  { id: "auto", nombre: "Auto", lista: [
    "⛽ gasolina, combustible, surtidor, diésel, gnv, gas vehicular, nafta",
    "🚘 mi auto, cuota del auto, carro propio, vehículo propio",
    "🛞 llantas, llanta, gomería, neumáticos, ruedas",
    "🔧 taller, mecánico, mantenimiento, reparación, arreglo",
    "🔩 repuestos, autopartes, piezas, tornillos",
    "⚙️ mecánica, engranajes, caja de cambios, repuesto",
    "🛢️ aceite, cambio de aceite, lubricante, filtro",
    "🫧 lavado de auto, autolavado, lavadero, burbujas",
    "🅿️ parqueo, estacionamiento, garaje, parking",
    "🛣️ peaje, carretera, autopista, ruta",
    "🚨 multa, multa de tránsito, emergencia, sirena",
    "🚔 policía, tránsito, inspección vehicular",
    "🧯 extintor, botiquín del auto, equipo de seguridad"
  ] },
  { id: "casa", nombre: "Casa", lista: [
    "🏠 casa, vivienda, alquiler, renta, anticrético, hogar, arriendo",
    "🏡 casa propia, casa con jardín, hipoteca, crédito de vivienda",
    "🏢 departamento, edificio, expensas, condominio, oficina",
    "🏘️ barrio, urbanización, vecinos, junta vecinal",
    "🏚️ refacción, remodelación, casa vieja",
    "🏗️ construcción, obra, ampliación, albañil",
    "🧱 ladrillos, cemento, materiales de construcción, ferretería",
    "🪵 madera, leña, carpintería",
    "🛋️ muebles, sofá, living, mueblería",
    "🪑 silla, sillas, mesa, comedor",
    "🛏️ cama, colchón, dormitorio, sábanas, ropa de cama",
    "🚪 puerta, puertas, cerrajería",
    "🪟 ventana, vidrios, cortinas, vidriería",
    "🪞 espejo, decoración",
    "🖼️ cuadros, decoración, marcos, museo, arte para la casa",
    "🛁 baño, tina, bañera, sanitarios",
    "🚿 ducha, ducha eléctrica, calefón",
    "🚽 inodoro, sanitario, plomería",
    "🪠 plomero, destapar, gasfíter",
    "🧻 papel higiénico, servilletas, papel de cocina",
    "🧽 esponja, lavaplatos, limpieza de cocina",
    "🧹 limpieza, escoba, aseo, trabajadora del hogar, empleada",
    "🧼 jabón, detergente, lavandina, productos de limpieza",
    "🪣 balde, trapeador, limpieza",
    "🧺 lavandería, canasta, ropa sucia, tintorería, canasta familiar",
    "🔑 llaves, cerrajero, copia de llaves",
    "🔒 seguridad, candado, cerradura, alarma",
    "🔨 arreglos, reparaciones, martillo, herramientas",
    "🪛 destornillador, instalación, arreglos",
    "🪚 serrucho, carpintero",
    "🧰 caja de herramientas, herramientas, ferretería",
    "🪜 escalera",
    "🪴 plantas, maceta, vivero",
    "🌱 jardín, jardinería, semillas, huerto",
    "🌳 árbol, poda, jardinero",
    "🪤 fumigación, plagas, trampa, ratones",
    "🪳 cucarachas, insecticida, fumigación",
    "🦟 mosquitos, repelente"
  ] },
  { id: "servicios", nombre: "Servicios", lista: [
    "💡 luz, electricidad, factura de luz, energía, delapaz, cre, elfec, ende",
    "⚡ energía eléctrica, electricidad, voltaje, corriente",
    "🔌 enchufe, cargador, electrodomésticos, cables, instalación eléctrica",
    "💧 agua, factura de agua, epsas, saguapac, semapa, agua embotellada, botellón",
    "🚰 agua potable, grifo, cisterna, tanque de agua",
    "🔥 gas, garrafa, gas domiciliario, ypfb, glp",
    "♨️ agua caliente, termotanque, calefacción, calefón a gas",
    "❄️ aire acondicionado, refrigeración, ventilador, frío",
    "📶 internet, wifi, datos, megas, fibra óptica, tigo, entel, viva, cotel, comteco, cotas",
    "🌐 web, dominio, hosting, página web, internet",
    "📡 antena, tv satelital, señal",
    "📺 cable, televisión, tv, tigo star, streaming, netflix, tele, suscripción de tv",
    "📞 teléfono, línea fija, llamadas, plan de teléfono, recarga",
    "☎️ teléfono fijo, línea de casa",
    "🗑️ basura, aseo urbano, recolección",
    "🔁 suscripciones, suscripción, mensualidad, servicio mensual, renovación, débito automático",
    "🔐 vigilancia, monitoreo, alarma, guardia",
    "🧑‍🔧 técnico, electricista, plomero, instalación, servicio técnico",
    "🛎️ portero, conserje, recepción"
  ] },
  { id: "tecnologia", nombre: "Tecnología", lista: [
    "📱 celular, teléfono, smartphone, iphone, recarga, crédito, saldo, plan, megas, tablet",
    "📲 apps, aplicaciones, compras en apps, pago qr, qr, transferencia qr",
    "💻 computadora, laptop, notebook, computación, mac",
    "🖥️ computadora de escritorio, pc, monitor, pantalla",
    "⌨️ teclado, accesorios de computadora",
    "🖱️ mouse, ratón",
    "🖨️ impresora, impresiones, tinta, tóner",
    "💾 software, programas, licencias, antivirus",
    "💽 disco duro, memoria, usb, pendrive, almacenamiento",
    "☁️ nube, almacenamiento en la nube, google drive, dropbox, google one, respaldo",
    "🤖 inteligencia artificial, ia, chatgpt, asistente, robot",
    "🧑‍💻 programación, freelance, desarrollo, software, cursos online",
    "⌚ reloj, smartwatch, reloj inteligente",
    "📷 cámara, cámara de fotos, fotografía",
    "📹 cámara de seguridad, videocámara, video",
    "🔋 batería, pilas, power bank, batería del auto",
    "🪫 batería baja, cambio de batería",
    "🔊 parlante, equipo de sonido, bocina",
    "📻 radio",
    "🔦 linterna",
    "🛰️ internet satelital, starlink, satélite",
    "🎛️ consola de sonido, accesorios"
  ] },
  { id: "salud", nombre: "Salud", lista: [
    "🏥 salud, hospital, clínica, internación, caja nacional, cns, seguro de salud",
    "💊 farmacia, medicamentos, remedios, pastillas, medicina, vitaminas, suplementos",
    "💉 vacuna, inyección, vacunas, inyectable",
    "🩺 doctor, médico, consulta, chequeo, control médico",
    "🧑‍⚕️ especialista, enfermera, pediatra, ginecólogo, médico de cabecera",
    "🦷 dentista, odontólogo, brackets, ortodoncia, muela",
    "👓 lentes, anteojos, óptica, oculista",
    "👁️ oftalmólogo, ojos, vista, lentes de contacto, examen de vista",
    "👂 otorrino, oídos",
    "🦻 audífono, audífonos para oír, audiólogo",
    "🩹 curitas, primeros auxilios, botiquín, vendas",
    "🩼 muletas, ortopedia, lesión",
    "🦽 silla de ruedas, discapacidad",
    "🩻 radiografía, rayos x, tomografía, ecografía, resonancia, estudios",
    "🧪 laboratorio, análisis, exámenes",
    "🩸 análisis de sangre, sangre, donación de sangre",
    "🦠 virus, infección, covid, enfermedad",
    "🌡️ termómetro, fiebre",
    "🤒 enfermo, enfermedad, resfrío",
    "🤧 gripe, alergia, antigripal",
    "😷 barbijo, mascarilla, tapabocas",
    "🧠 psicólogo, terapia, psiquiatra, salud mental, neurólogo",
    "🫀 cardiólogo, corazón",
    "🫁 pulmones, neumólogo, nebulización",
    "🦴 traumatólogo, huesos, fisioterapia, kinesiología, fracturas",
    "🚑 ambulancia, emergencia, urgencias",
    "⚕️ medicina, seguro médico, salud pública",
    "🌿 medicina natural, naturista, hierbas, medicina tradicional",
    "🧬 genética, estudios especiales"
  ] },
  { id: "cuidado", nombre: "Cuidado personal", lista: [
    "💇 peluquería, corte de pelo, salón de belleza, tinte, peinado",
    "💈 barbería, barbero, corte de barba",
    "✂️ corte, tijeras",
    "💅 uñas, manicure, pedicure, esmalte",
    "💄 maquillaje, cosméticos, labial, belleza",
    "💆 masaje, spa, facial, tratamiento, relajación",
    "🧖 sauna, baño de vapor, baño turco",
    "🧴 cremas, skincare, protector solar, bloqueador, loción, shampoo, desodorante",
    "🪒 afeitar, rasuradora, gillette, depilación",
    "🪥 cepillo de dientes, pasta dental, hilo dental, higiene",
    "🌸 perfume, fragancia, colonia, perfumería",
    "🧔 barba, cuidado de barba",
    "🦶 pedicura, podólogo, pies",
    "🛀 baño relajante, sales de baño"
  ] },
  { id: "ropa", nombre: "Ropa", lista: [
    "👕 ropa, polera, camiseta, remera, polo",
    "👚 blusa, ropa de mujer",
    "👔 camisa, corbata, ropa formal, ropa de trabajo",
    "👖 pantalón, jeans, jean",
    "👗 vestido, vestidos, ropa de fiesta",
    "🥻 pollera, traje típico, vestido largo",
    "👘 bata, kimono, pijama",
    "🧥 chamarra, abrigo, campera, chompa, chaqueta, casaca",
    "🦺 chaleco, chaleco reflectivo, ropa de seguridad",
    "🩳 short, shorts, bermuda",
    "🩱 traje de baño, malla",
    "👙 bikini, ropa de playa",
    "🩲 ropa interior, calzoncillos, bóxer",
    "🧦 medias, calcetines",
    "🧤 guantes",
    "🧣 chalina, bufanda",
    "🧢 gorra, gorro",
    "👒 sombrero",
    "🎩 terno, traje, smoking, sombrero de copa",
    "👟 zapatillas, tenis, calzado deportivo, nike, adidas",
    "👞 zapatos, calzado, zapatería, lustrado",
    "🥾 botas, botines, calzado de trekking",
    "🥿 zapatos planos, chatitas, balerinas",
    "👠 tacos, tacones, zapatos de mujer",
    "👡 sandalias",
    "👢 botas altas, botas de mujer",
    "🩴 chinelas, ojotas, chancletas, abarcas",
    "👜 cartera, bolso, bolsos",
    "👛 billetera, monedero",
    "👝 estuche, neceser, cosmetiquera",
    "🕶️ lentes de sol, gafas de sol",
    "💍 anillo, joyas, joyería, aretes, alianza",
    "💎 joya, diamante, oro, piedras preciosas",
    "🧵 costura, hilo, arreglo de ropa, sastre, modista, costurera",
    "🪡 aguja, bordado, arreglos de ropa",
    "🧶 tejido, lana, tejer, crochet",
    "🧷 alfileres, mercería, imperdibles"
  ] },
  { id: "compras", nombre: "Compras", lista: [
    "🛍️ compras, shopping, tienda, bolsas de compras",
    "🏬 centro comercial, mall, tienda por departamentos",
    "🏪 tienda de barrio, minimarket, almacén, kiosco, tiendita, ventas",
    "🏷️ oferta, descuento, rebajas, liquidación, precio",
    "🔖 cupones, cupón, vales, puntos",
    "📦 paquete, envío, encomienda, amazon, aliexpress, temu, shein, courier, compra online",
    "📮 correo, correos, envío postal",
    "📬 casilla, buzón, encomiendas"
  ] },
  { id: "ocio", nombre: "Ocio", lista: [
    "🎬 cine, películas, entretenimiento, netflix, disney, max, prime video, streaming, cinecenter",
    "🍿 pipocas, palomitas, snacks de cine",
    "🎟️ entradas, tickets, concierto, evento, show, entretenimiento",
    "🎭 teatro, carnaval, comparsa, disfraz, obra",
    "🎪 circo, feria, eventos",
    "🎤 karaoke, cantante, show en vivo",
    "🎧 audífonos, música, spotify, apple music, youtube music, deezer, podcast",
    "🎵 canciones, música, discos",
    "🎶 música en vivo, banda, conciertos",
    "🎸 guitarra, instrumentos musicales",
    "🎹 piano, teclado musical",
    "🥁 batería musical, tambor, percusión",
    "🎷 saxofón",
    "🎺 trompeta, banda de música, morenada",
    "🎻 violín",
    "🪕 charango, banjo",
    "🪗 acordeón",
    "🪘 bombo, tambor andino, wankara",
    "🎙️ podcast, micrófono, grabación, estudio",
    "🎥 youtube, videos, filmación, youtube premium",
    "📸 sesión de fotos, fotógrafo, fotos, revelado",
    "🎮 videojuegos, juegos, playstation, xbox, nintendo, steam, game pass, gaming, entretenimiento",
    "🕹️ consola, arcade, fichas",
    "👾 juegos en línea, gamer, free fire, roblox, fortnite, minecraft",
    "🎲 juegos de mesa, dados, cacho",
    "🧩 rompecabezas, puzzle",
    "♟️ ajedrez",
    "🃏 cartas, naipes, póker",
    "🎯 dardos, tiro al blanco, meta",
    "🎳 boliche, bowling, bolos",
    "🎱 billar, pool",
    "🎰 casino, apuestas, lotería, tragamonedas, loto",
    "🎡 parque de diversiones, juegos mecánicos",
    "🎢 montaña rusa, parque de atracciones",
    "🪩 discoteca, boliche bailable, fiesta, baile",
    "💃 baile, clases de baile, danza, salsa",
    "🕺 bailar, discoteca",
    "🎨 arte, pintura, manualidades, materiales de arte",
    "🖌️ pinceles, pintura artística",
    "📕 libro, novela, lectura, kindle, audiolibro, librería",
    "📰 periódico, diario, revista, noticias",
    "🪁 cometa, barrilete, volantín"
  ] },
  { id: "deporte", nombre: "Deporte", lista: [
    "🏋️ gym, gimnasio, pesas, mensualidad del gym, entrenamiento",
    "💪 fuerza, gym, proteína, creatina, suplementos deportivos",
    "🧘 yoga, pilates, meditación, estiramiento, bienestar",
    "🤸 gimnasia, crossfit, entrenamiento funcional",
    "🏃 correr, running, maratón, carrera, trote",
    "🚴 ciclismo, spinning, bicicleta de ruta",
    "🚵 mountain bike, ciclismo de montaña, downhill",
    "🏊 natación, piscina, nadar, clases de natación",
    "🏄 surf",
    "🧗 escalada, rocódromo, boulder",
    "⛰️ trekking, senderismo, montañismo, andinismo, cerro",
    "⚽ fútbol, fulbito, cancha, partido, wally",
    "🥅 alquiler de cancha, cancha sintética, arco",
    "🏀 básquet, básquetbol, baloncesto",
    "🏐 vóley, vóleibol",
    "🏈 fútbol americano",
    "⚾ béisbol",
    "🥎 softbol",
    "🎾 tenis, raquetbol, frontón, raqueta",
    "🏓 ping pong, tenis de mesa",
    "🏸 bádminton",
    "🏒 hockey",
    "🏑 hockey sobre césped",
    "🥏 frisbee, ultimate",
    "🏉 rugby",
    "⛳ golf, campo de golf",
    "🥊 box, boxeo, guantes de box",
    "🥋 karate, taekwondo, judo, artes marciales, jiu jitsu",
    "🤼 lucha, lucha libre, cholitas luchadoras",
    "🤺 esgrima",
    "🏇 equitación, caballos, hipódromo",
    "⛸️ patinaje sobre hielo",
    "🛼 patines, patinaje",
    "🛹 skate, patineta, skateboard",
    "🎿 esquí",
    "🏂 snowboard",
    "🪂 parapente, paracaidismo",
    "🤿 buceo, snorkel",
    "🎣 pesca, caña de pescar, carnada",
    "🏹 tiro con arco, arquería",
    "🤾 handball, balonmano",
    "🩰 ballet, danza, clases de danza",
    "🎽 ropa deportiva, uniforme deportivo, camiseta del equipo",
    "🥇 torneo, campeonato, inscripción, competencia",
    "🏆 trofeo, premio, copa",
    "🏅 medalla, carrera atlética",
    "🏟️ estadio, partido de fútbol, entradas al estadio, hernando siles"
  ] },
  { id: "viajes", nombre: "Viajes", lista: [
    "✈️ avión, vuelo, pasaje aéreo, viaje, aerolínea, boa, ecojet, amaszonas",
    "🛫 vuelo de ida, despegue, viaje en avión",
    "🧳 maleta, equipaje, valija, mochilero",
    "🏨 hotel, hospedaje, alojamiento, hostal, airbnb, booking",
    "🏝️ isla, caribe, vacaciones en la playa",
    "🏖️ playa, vacaciones, verano",
    "🏔️ nevado, montaña, illimani, huayna potosí, chacaltaya",
    "🏕️ camping, campamento, acampar",
    "⛺ carpa, acampar",
    "🏞️ parque nacional, naturaleza, excursión, madidi, amboró",
    "🏜️ salar, uyuni, salar de uyuni, desierto",
    "🌋 volcán",
    "🗺️ mapa, turismo, tour, agencia de viajes, excursión",
    "🧭 brújula, aventura, guía turístico",
    "🌎 viaje internacional, extranjero, mundo",
    "🌍 europa, áfrica, viaje al exterior",
    "🌏 asia, viaje lejano",
    "🗽 estados unidos, nueva york",
    "🗼 parís, torre",
    "🏰 castillo, disney",
    "🗿 tiwanaku, monolito, ruinas, museo arqueológico",
    "⛵ velero, lago titicaca, copacabana, navegación",
    "🚢 crucero, barco, viaje en barco",
    "🛂 pasaporte, migración, visa",
    "🛃 aduana, impuestos de importación",
    "📍 destino, ubicación, lugar",
    "🪆 souvenirs, recuerdos, artesanías, alasitas, miniaturas",
    "🌴 trópico, vacaciones, palmeras, beni",
    "🌅 descanso, amanecer, escapada"
  ] },
  { id: "familia", nombre: "Familia", lista: [
    "👶 bebé, guagua, wawa, recién nacido, pañales",
    "🍼 mamadera, leche de fórmula, biberón, baby shower",
    "🚼 cosas de bebé, cambiador, coche de bebé",
    "🧑‍🍼 niñera, cuidado de bebé, guardería, nana",
    "🤰 embarazo, prenatal, maternidad",
    "🧸 juguetes, juguetería, peluche, regalo para niños",
    "🛝 parque infantil, juegos para niños, tobogán",
    "🧒 hijos, niño, niños, hijo, hija",
    "👧 hija, niña",
    "👦 hijo, varón",
    "👩 mamá, madre, esposa",
    "👨 papá, padre, esposo",
    "👨‍👩‍👧 familia, gastos familiares, hogar familiar",
    "👨‍👩‍👧‍👦 familia grande, familia con hijos",
    "👵 abuela, abuelos",
    "👴 abuelo, adulto mayor",
    "🧓 padres mayores, jubilación, afp, gestora, renta dignidad, aportes",
    "💑 pareja, novio, novia, citas, aniversario",
    "🧑‍🤝‍🧑 amigos, salidas con amigos, juntadas",
    "🫂 ayuda familiar, apoyo, abrazo"
  ] },
  { id: "mascotas", nombre: "Mascotas", lista: [
    "🐾 veterinario, veterinaria, mascotas, comida para mascotas, croquetas, alimento balanceado",
    "🐶 perro, mascota, cachorro, perros, premios para perro, snacks para mascotas",
    "🐕 paseador de perros, paseo del perro",
    "🦮 correa, collar, perro guía",
    "🐩 peluquería canina, baño de perro, grooming",
    "🐱 gato, gatos, gatito",
    "🐈 arena para gatos, arenero, gato adulto",
    "🐕‍🦺 adiestramiento, entrenador de perros, perro de servicio",
    "🐠 peces, pecera, acuario",
    "🐢 tortuga",
    "🐇 conejo",
    "🐹 hámster, cuy",
    "🦜 loro, perico",
    "🐦 pájaro, aves, alpiste",
    "🦎 lagartija, reptil, iguana",
    "🐴 caballo, establo",
    "🐄 vaca, ganado, ganadería",
    "🐖 chancho, cerdo, granja",
    "🐔 gallina, gallinero, pollitos",
    "🐑 oveja, ovejas",
    "🐐 cabra, chivo",
    "🦙 llama, alpaca",
    "🐝 abejas, apicultura"
  ] },
  { id: "educacion", nombre: "Educación", lista: [
    "🎓 universidad, educación, matrícula, título, graduación, maestría, posgrado, diplomado",
    "🏫 colegio, escuela, pensión escolar, mensualidad del colegio, kínder, educación",
    "🎒 mochila, útiles escolares, lista de útiles",
    "📚 libros, textos escolares, librería, educación",
    "📓 cuaderno, cuadernos, libreta",
    "📝 examen, tarea, apuntes",
    "✏️ lápiz, lápices, útiles, papelería",
    "🖊️ bolígrafo, lapicero, birome",
    "🖍️ crayones, colores, pinturas",
    "📏 regla, material escolar",
    "📐 escuadra, dibujo técnico, geometría",
    "📄 fotocopias, impresiones, hojas, anillado",
    "🔬 laboratorio de ciencias, ciencias, microscopio",
    "🧑‍🏫 clases, profesor, tutor, clases particulares, cursos, docente",
    "🧑‍🎓 estudiante, estudios, beca",
    "🗣️ idiomas, inglés, clases de idiomas, portugués, francés",
    "📜 diploma, certificado, legalización de título",
    "🎼 clases de música, conservatorio, partituras"
  ] },
  { id: "trabajo", nombre: "Trabajo", lista: [
    "💼 trabajo, sueldo, salario, oficina, negocio, maletín, empresa",
    "🧑‍💼 empleados, personal, planilla, sueldos",
    "🏭 fábrica, producción, industria, materia prima",
    "👷 obrero, albañilería, maestro de obra, mano de obra",
    "🧑‍🌾 agricultura, campo, cosecha, chacra",
    "🚜 tractor, maquinaria, agro",
    "⛏️ minería, mina, cooperativa minera",
    "🛠️ herramientas de trabajo, mantenimiento",
    "📋 trámites del trabajo, formularios, revisión técnica, lista",
    "📊 reportes, estadísticas, presentaciones",
    "🗂️ archivos, carpetas, documentos de oficina",
    "📎 material de oficina, clips, útiles de oficina",
    "📣 publicidad, marketing, anuncios, promoción",
    "🪧 letrero, cartel, banner",
    "🥼 uniforme, guardapolvo, mandil, bata de trabajo",
    "🚀 emprendimiento, proyecto, negocio nuevo, startup"
  ] },
  { id: "tramites", nombre: "Trámites", lista: [
    "🏛️ impuestos, sin, gobierno, alcaldía, municipio, derechos reales, ministerio",
    "🪪 carnet, carnet de identidad, ci, segip, documento de identidad, licencia de conducir, brevet",
    "⚖️ abogado, legal, juicio, juzgado, asesoría legal",
    "✍️ notaría, notario, firma, contrato, poder notarial",
    "📑 documentos, papeles, certificados, legalización",
    "📃 certificado de nacimiento, sereci, partida, constancia",
    "🔏 valorados, timbres, sellos, formularios oficiales",
    "👮 antecedentes, rejap, policía, felcc",
    "🗳️ elecciones, votación, multa electoral"
  ] },
  { id: "dinero", nombre: "Dinero", lista: [
    "💰 ahorro, ahorros, dinero, plata, fondo, bolivianos",
    "💵 dólares, efectivo, billetes, usd, divisas, sueldo, salario",
    "💶 euros, euro",
    "💸 gastos, deuda, pago, gasto hormiga, remesa, envío de dinero",
    "🪙 monedas, propina, cripto, bitcoin, usdt, cambio",
    "💳 tarjeta, tarjeta de crédito, tarjeta de débito, visa, mastercard, pago con tarjeta",
    "🏦 banco, comisiones bancarias, préstamo bancario, crédito bancario, bnb, bcp, mercantil, bisa, ganadero, fie, sol",
    "🏧 cajero, cajero automático, retiro",
    "💱 cambio de moneda, casa de cambio, tipo de cambio",
    "💲 cobro, comisión, cargo, precio",
    "💹 bolsa, acciones, rendimiento",
    "📈 inversiones, intereses, ganancia, fondos de inversión, dpf",
    "📉 pérdida, pérdidas, baja",
    "🧾 facturas, recibos, cuentas, boletas, iva, nit, rc-iva",
    "🧮 contador, contabilidad, calculadora, declaraciones",
    "🐷 alcancía, chanchito, ahorrar, ahorro",
    "🛡️ seguro, seguros, soat, seguro de vida, póliza, aseguradora",
    "☂️ fondo de emergencia, imprevistos, emergencias",
    "🤝 préstamo, pasanaku, socio, deuda con amigos, acuerdo, negocio",
    "📆 cuota, cuotas, vencimiento, pago mensual, plazo",
    "🧧 aguinaldo, bono, sobre, regalo en dinero",
    "🔄 reembolso, devolución, cambio, reintegro"
  ] },
  { id: "fiestas", nombre: "Fiestas", lista: [
    "🎁 regalo, regalos, obsequio, presente",
    "🎉 fiesta, celebración, festejo, quinceañero",
    "🎊 prestes, cotillón, fiesta grande",
    "🎈 globos, cumpleaños infantil, decoración de fiesta",
    "🎂 cumpleaños, torta de cumpleaños, cumple",
    "🥳 celebración, cumpleaños, fiesta sorpresa",
    "🎀 envoltura, lazo, moño, papel de regalo",
    "💝 san valentín, día de los enamorados, regalo de amor",
    "💐 flores, ramo, florería, arreglo floral",
    "🌹 rosas, rosa, día de la madre",
    "🌻 girasol, día de la primavera, flores",
    "💒 boda, matrimonio, casamiento",
    "💌 invitaciones, tarjeta, carta",
    "🎄 navidad, árbol de navidad, adornos navideños",
    "🎅 papá noel, regalos de navidad",
    "🎆 fuegos artificiales, año nuevo",
    "🧨 cohetillos, petardos",
    "🎇 bengalas, fuegos de colores",
    "🎃 halloween, disfraces",
    "🪅 piñata, fiesta infantil",
    "💦 carnaval, globos de agua, bombitas, chisguete"
  ] },
  { id: "fe", nombre: "Fe y ayuda", lista: [
    "⛪ iglesia, diezmo, ofrenda, misa, templo, culto",
    "🙏 oración, ofrenda, promesa, gracias, ayuda",
    "✝️ cristiano, diezmo, misiones, cruz",
    "🛐 adoración, culto, templo, iglesia evangélica",
    "📖 biblia, devocional, estudio bíblico, lectura",
    "🕊️ paz, ministerio, espíritu",
    "📿 rosario, devoción",
    "🕯️ velas, todos santos, difuntos, tantawawas",
    "👼 bautizo, primera comunión, ángel",
    "🤲 donación, caridad, limosna, ayuda social",
    "🫶 voluntariado, caridad, amor al prójimo",
    "🎗️ beneficencia, causa, fundación, solidaridad",
    "❤️‍🩹 recuperación, apoyo emocional, sanidad",
    "🪦 funeral, sepelio, cementerio, nicho",
    "⚰️ funeraria, velorio, ataúd"
  ] },
  { id: "otros", nombre: "Otros", lista: [
    "❓ otros, varios, sin categoría, misceláneos",
    "📌 fijo, pendiente, importante, recordatorio",
    "⭐ favorito, especial, destacado, estrella",
    "✨ gustitos, caprichos, extras, especial",
    "✅ pagado, listo, hecho, completado",
    "🔔 aviso, recordatorio, alerta",
    "⏳ a plazos, pendiente, en espera",
    "📅 calendario, fecha, evento, anual",
    "♻️ reciclaje, segunda mano, usado, reciclar",
    "🆕 nuevo, estreno, compra nueva",
    "❗ urgente, importante",
    "⚠️ imprevisto, alerta, cuidado",
    "🆘 emergencia, auxilio, ayuda urgente",
    "🚫 no gastar, prohibido, evitar",
    "⛔ límite, alto",
    "🍀 suerte, trébol",
    "☀️ sol, verano, día",
    "🌙 noche, salida nocturna",
    "☔ paraguas, lluvia, temporada de lluvias",
    "🌈 arcoíris, diversidad",
    "❤️ amor, corazón, corazón rojo",
    "🧡 corazón naranja",
    "💛 corazón amarillo",
    "💚 corazón verde",
    "💙 corazón azul",
    "💜 corazón morado",
    "🤎 corazón café",
    "🖤 corazón negro",
    "🤍 corazón blanco",
    "🔴 rojo, círculo rojo",
    "🟠 naranja, círculo naranja",
    "🟡 amarillo, círculo amarillo",
    "🟢 verde, círculo verde",
    "🔵 azul, círculo azul",
    "🟣 morado, violeta, círculo morado",
    "🟤 café, marrón, círculo café",
    "⚫ negro, círculo negro",
    "⚪ blanco, círculo blanco"
  ] }
];

// Palabras que no ayudan a elegir (en "Pago de la luz" solo cuenta "luz").
// Ojo: "unas" no va, porque sin tilde es "uñas".
const VACIAS = new Set("de del la las el los y e o u en para por al a mi mis tu tus su sus con sin un una lo que".split(" "));

// Sin tildes ni mayúsculas: "Teleférico" → "teleferico", "Uñas" → "unas".
function normalizar(t) {
  return String(t == null ? "" : t).toLowerCase().normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
}
// Formas de una palabra para comparar singular y plural:
// "llantas" → llanta, "panes" → pan, "luces" → luz.
function formas(p) {
  const f = [p];
  if (p.length > 3 && p.endsWith("s")) f.push(p.slice(0, -1));
  if (p.length > 4 && p.endsWith("es")) f.push(p.slice(0, -2));
  if (p.length > 4 && p.endsWith("ces")) f.push(p.slice(0, -3) + "z");
  return f;
}
const sinVariante = e => String(e || "").replace(/\uFE0F/g, "");

// Índice: cada emoji con su nombre, sus frases y sus palabras.
const GRUPOS = [];
const TODOS = [];
const INFO = new Map(); // emoji sin variante → { e, grupo, nombre, frases, palabras }
DATOS.forEach(g => {
  const emojis = [];
  g.lista.forEach(linea => {
    const corte = linea.indexOf(" ");
    const e = linea.slice(0, corte);
    const claves = linea.slice(corte + 1).split(",").map(s => s.trim()).filter(Boolean);
    const frases = claves.map(normalizar);
    const palabras = [];
    frases.forEach(f => f.split(" ").forEach(p => { if (p && !palabras.includes(p)) palabras.push(p); }));
    const info = { e, grupo: g.id, nombre: claves[0], frases, palabras, formas: palabras.map(formas) };
    INFO.set(sinVariante(e), info);
    emojis.push(e);
    TODOS.push(e);
  });
  GRUPOS.push({ id: g.id, nombre: g.nombre, emojis });
});
const GRUPO_PALABRAS = new Map(GRUPOS.map(g => [g.id, normalizar(g.nombre).split(" ")]));

// Emojis escritos con el teclado (uno puede tener varios caracteres).
let RE_EMOJI = null;
try {
  RE_EMOJI = new RegExp("\\p{Regional_Indicator}{2}|[#*0-9]\\uFE0F?\\u20E3|\\p{Extended_Pictographic}(?:\\uFE0F|\\p{Emoji_Modifier})?(?:\\u200D\\p{Extended_Pictographic}(?:\\uFE0F|\\p{Emoji_Modifier})?)*", "gu");
} catch (err) { RE_EMOJI = null; }
function emojisEn(texto) {
  const t = String(texto || "");
  if (RE_EMOJI) return t.match(RE_EMOJI) || [];
  return Array.from(t).filter(c => c.codePointAt(0) >= 0x1F000);
}

// Qué tan bien una palabra buscada calza con un emoji:
// 3 = palabra igual (o su plural), 2 = comienzo de palabra, 1 = está adentro.
function puntajePalabra(q, info, conGrupo) {
  const qf = formas(q);
  let mejor = 0;
  for (let i = 0; i < info.palabras.length && mejor < 3; i++) {
    const p = info.palabras[i];
    if (info.formas[i].some(f => qf.includes(f))) mejor = 3;
    else if (q.length >= 2 && p.startsWith(q)) mejor = Math.max(mejor, 2);
    else if (q.length >= 4 && p.includes(q)) mejor = Math.max(mejor, 1);
  }
  if (!mejor && conGrupo && GRUPO_PALABRAS.get(info.grupo).some(p => formas(p).some(f => qf.includes(f)) || (q.length >= 3 && p.startsWith(q)))) mejor = 1;
  return mejor;
}
// Bonos: el texto completo es una de sus frases (+4) o justo su nombre (+3 más).
function bono(texto, info) {
  const i = info.frases.indexOf(texto);
  if (i < 0) {
    const plural = info.frases.findIndex(f => formas(texto).includes(f) || formas(f).includes(texto));
    if (plural < 0) return 0;
    return plural === 0 ? 7 : 4;
  }
  return i === 0 ? 7 : 4;
}

// Buscador: todas las palabras deben calzar. Lo mejor primero; a igual
// puntaje, en el orden del catálogo.
function buscar(texto, max) {
  const tope = max || 80;
  const escritos = emojisEn(texto);
  const q = normalizar(texto);
  const palabras = q.split(" ").filter(p => p && !VACIAS.has(p));
  const res = [];
  escritos.forEach(e => { if (!res.includes(e)) res.push(e); });
  if (!palabras.length) return res.slice(0, tope);
  const puntos = [];
  TODOS.forEach((e, orden) => {
    const info = INFO.get(sinVariante(e));
    let total = 0;
    for (const p of palabras) {
      const s = puntajePalabra(p, info, true);
      if (!s) return;
      total += s;
    }
    puntos.push({ e, total: total + bono(q, info), orden });
  });
  puntos.sort((a, b) => b.total - a.total || a.orden - b.orden);
  puntos.forEach(x => { if (!res.some(r => sinVariante(r) === sinVariante(x.e))) res.push(x.e); });
  return res.slice(0, tope);
}

// Sugeridos para el nombre de una categoría: cuenta cada palabra que calce
// (no hace falta que calcen todas). Si el nombre trae un emoji, va primero.
function sugerir(nombre, max) {
  const tope = max || 8;
  const escritos = emojisEn(nombre);
  const q = normalizar(nombre);
  const palabras = q.split(" ").filter(p => p && !VACIAS.has(p));
  const res = escritos.slice();
  if (palabras.length) {
    const limpio = palabras.join(" ");
    // Por palabra cuenta solo el mejor nivel que haya en el catálogo: si
    // "agua" calza entera con algo, ya no suma lo que solo empieza así
    // (aguacate); mientras escribes "gasol", sí suma lo que empieza así.
    const niveles = palabras.map(p => {
      let mejor = 0;
      for (let i = 0; i < TODOS.length && mejor < 3; i++) mejor = Math.max(mejor, puntajePalabra(p, INFO.get(sinVariante(TODOS[i])), false));
      return mejor;
    });
    const puntos = [];
    TODOS.forEach((e, orden) => {
      const info = INFO.get(sinVariante(e));
      let total = 0;
      let deNombre = 0;
      palabras.forEach((p, i) => {
        const s = puntajePalabra(p, info, false);
        if (s && s === niveles[i]) {
          total += s;
          // Calza con su nombre ("agu…" → 💧 agua, antes que 🥑 aguacate).
          if (!deNombre && info.frases[0].split(" ").some(w => w.startsWith(p) || formas(w).some(f => formas(p).includes(f)))) deNombre = 1;
        }
      });
      if (total > 0) puntos.push({ e, total: total + deNombre + Math.max(bono(q, info), bono(limpio, info)), orden });
    });
    puntos.sort((a, b) => b.total - a.total || a.orden - b.orden);
    puntos.forEach(x => { if (!res.some(r => sinVariante(r) === sinVariante(x.e))) res.push(x.e); });
  }
  return res.slice(0, tope);
}

function grupoDe(emoji) {
  const info = INFO.get(sinVariante(emoji));
  return info ? info.grupo : null;
}
// Nombre para el lector de pantalla: "Pizza", "Teleférico".
function nombreDe(emoji) {
  const info = INFO.get(sinVariante(emoji));
  if (!info) return String(emoji || "");
  return info.nombre.charAt(0).toUpperCase() + info.nombre.slice(1);
}
function palabrasDe(emoji) {
  const info = INFO.get(sinVariante(emoji));
  return info ? info.frases.slice() : [];
}
// ¿Son el mismo emoji? (con o sin el selector de variante U+FE0F)
function mismo(a, b) {
  return !!a && !!b && sinVariante(a) === sinVariante(b);
}

return { GRUPOS, TODOS, normalizar, buscar, sugerir, grupoDe, nombreDe, palabrasDe, emojisEn, mismo };
});
