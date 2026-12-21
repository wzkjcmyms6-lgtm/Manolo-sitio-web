// Finanzas: emojis para las categorías (js/finanzas/emojis.js, D-178).
const test = require("node:test");
const assert = require("node:assert/strict");
const FE = require("../js/finanzas/emojis.js");

// Los emojis que tenía el selector antes de D-178 (todos deben seguir).
const ANTES = [
  "🍕", "🍔", "🌭", "🍟", "🌮", "🌯", "🥪", "🍗", "🥩", "🍖", "🍝", "🍜", "🍣", "🍱", "🥗", "🥘", "🍲", "🥟", "🍳", "🥞",
  "🥐", "🥖", "🧀", "🍎", "🍌", "🍓", "🥑", "🥦", "🥕", "🛒", "🍰", "🍦", "🍩", "🍪", "🍫", "🍿", "☕", "🧋", "🥤", "🧃",
  "🍵", "🍺", "🍻", "🍷", "🥂", "🍸", "🍹", "🥃", "💧", "🚗", "🚕", "🚙", "🏍️", "🛵", "🚲", "🛴", "🚌", "🚇", "🚆", "✈️",
  "🚢", "⛽", "🅿️", "🔧", "🚦", "🧳", "🏠", "🏡", "🏢", "🛋️", "🛏️", "🚿", "🧹", "🧺", "🧼", "🧻", "🪴", "🔑", "🔨", "💡",
  "🔌", "🔥", "📱", "💻", "📶", "📺", "🖨️", "🏥", "💊", "🩺", "🦷", "👓", "🩹", "💉", "🧘", "💪", "🏋️", "💆", "💇", "💅",
  "💄", "🧴", "🪒", "👕", "👖", "👗", "👔", "🧥", "👟", "👠", "👜", "🎒", "⌚", "💍", "🛍️", "📦", "🎬", "🎮", "🎵", "🎧",
  "🎤", "🎸", "🎹", "📷", "🎨", "🎭", "🎟️", "🎪", "🎳", "🎲", "🧩", "📖", "📚", "📰", "⚽", "🏀", "🏈", "⚾", "🎾", "🏐",
  "🏓", "🥊", "🏊", "🚴", "🏃", "⛳", "🏂", "🎣", "🏖️", "🏔️", "🏕️", "🗺️", "🏨", "🌎", "📸", "👶", "🍼", "🧸", "👨‍👩‍👧", "💑",
  "💐", "🎓", "✏️", "🏫", "🐶", "🐱", "🐾", "🐟", "💳", "💰", "💵", "💸", "🏦", "🪙", "📈", "📉", "🧾", "💼", "🖥️", "📄",
  "🏛️", "🤝", "🐷", "🎁", "🎉", "🎂", "🎄", "💝", "⛪", "🙏", "⭐", "❤️", "✅", "📌", "🔔", "♻️", "🌱", "☀️", "❓"
];

const sinVariante = e => e.replace(/\uFE0F/g, "");
const primero = nombre => FE.sugerir(nombre, 8)[0];

test("muchos más emojis: más de 600 en 25 temas, ninguno repetido", () => {
  assert.ok(FE.TODOS.length >= 600, `hay ${FE.TODOS.length}`);
  assert.ok(FE.TODOS.length >= ANTES.length * 3, "al menos el triple que antes");
  assert.equal(FE.GRUPOS.length, 25);
  const vistos = new Set();
  FE.TODOS.forEach(e => {
    assert.ok(!vistos.has(sinVariante(e)), `${e} está dos veces`);
    vistos.add(sinVariante(e));
  });
  FE.GRUPOS.forEach(g => assert.ok(g.emojis.length >= 8, `${g.nombre} tiene ${g.emojis.length}`));
  const nombres = FE.GRUPOS.map(g => g.nombre);
  ["Comida", "Súper", "Transporte", "Auto", "Casa", "Servicios", "Salud", "Ropa", "Educación", "Dinero", "Fe y ayuda", "Otros"]
    .forEach(n => assert.ok(nombres.includes(n), `falta el tema ${n}`));
});

test("siguen todos los emojis de antes, idénticos (las categorías que ya tienes los encuentran)", () => {
  assert.equal(ANTES.length, 199);
  ANTES.forEach(e => assert.ok(FE.TODOS.includes(e), `falta ${e}`));
});

test("cada emoji es uno solo, con nombre y palabras para buscarlo", () => {
  const seg = new Intl.Segmenter("es", { granularity: "grapheme" });
  FE.TODOS.forEach(e => {
    assert.equal([...seg.segment(e)].length, 1, `${e} no es un solo emoji`);
    assert.equal(FE.emojisEn(e).join(""), e, `${e} no se reconoce como emoji`);
    const nombre = FE.nombreDe(e);
    assert.ok(nombre && nombre !== e && nombre[0] === nombre[0].toUpperCase(), `${e} sin nombre`);
    assert.ok(FE.palabrasDe(e).length >= 1);
  });
  assert.equal(FE.nombreDe("🍕"), "Pizza");
  assert.equal(FE.nombreDe("🚡"), "Teleférico");
});

test("sugeridos para el nombre de la categoría: el más preciso primero", () => {
  const casos = {
    Gasolina: "⛽", Taxi: "🚕", Uber: "🚕", Luz: "💡", Agua: "💧", "Teleférico": "🚡", "Salteñas": "🥟",
    Diezmo: "⛪", Veterinario: "🐾", "Peluquería": "💇", "Uñas": "💅", Supermercado: "🛒", Internet: "📶",
    Celular: "📱", Farmacia: "💊", Dentista: "🦷", Llantas: "🛞", Parqueo: "🅿️", Peaje: "🛣️", Trufi: "🚐",
    Garrafa: "🔥", Expensas: "🏢", Netflix: "📺", Spotify: "🎧", "Café": "☕", Cerveza: "🍺", Gym: "🏋️",
    "Pensión del colegio": "🏫", "Útiles escolares": "🎒", Pasanaku: "🤝", Aguinaldo: "🧧", Funeral: "🪦",
    Biblia: "📖", Perfumes: "🌸", Uyuni: "🏜️", "Comida rápida": "🍔", "Pago de la luz": "💡", Sueldo: "💼"
  };
  Object.keys(casos).forEach(n => assert.equal(primero(n), casos[n], `${n} → ${FE.sugerir(n, 5).join(" ")}`));
});

test("las categorías que vienen de fábrica tienen un buen sugerido", () => {
  const casos = { Comida: "🍽️", "Comida y bebida": "🍽️", Transporte: "🚌", Vivienda: "🏠", Salud: "🏥",
    Entretenimiento: "🎬", Compras: "🛍️", Suscripciones: "🔁", Otros: "❓", "Educación": "🎓", Mascotas: "🐾" };
  Object.keys(casos).forEach(n => assert.equal(primero(n), casos[n], `${n} → ${FE.sugerir(n, 5).join(" ")}`));
});

test("sugeridos mientras escribes y sin ruido cuando la palabra ya está completa", () => {
  assert.equal(primero("Gasol"), "⛽", "con el nombre a medias");
  assert.equal(primero("Telef"), "🚡");
  assert.ok(!FE.sugerir("Agua", 8).includes("🥑"), "«agua» no trae el aguacate");
  assert.ok(!FE.sugerir("Gas", 8).includes("🥤"), "«gas» no trae la gaseosa");
  assert.ok(!FE.sugerir("Micro", 8).includes("🔬"), "«micro» no trae el microscopio");
  assert.deepEqual(FE.sugerir("Taxi", 8), ["🚕", "🚖"]);
  assert.deepEqual(FE.sugerir("", 8), []);
  assert.deepEqual(FE.sugerir("de la", 8), [], "solo palabras vacías: nada");
  assert.equal(FE.sugerir("Comida", 3).length, 3, "respeta el máximo");
});

test("si escribes un emoji del teclado, ese va primero", () => {
  assert.equal(primero("🦩 Flamencos"), "🦩");
  assert.deepEqual(FE.buscar("🦩"), ["🦩"]);
  assert.deepEqual(FE.buscar("🇧🇴"), ["🇧🇴"], "banderas");
  assert.deepEqual(FE.buscar("👨‍👩‍👧"), ["👨‍👩‍👧"], "familias (varios caracteres)");
  assert.deepEqual(FE.emojisEn("Pago 💡 y 🚕"), ["💡", "🚕"]);
  assert.deepEqual(FE.emojisEn("sin emojis 123"), []);
});

test("buscador: palabras en español, sin importar tildes, mayúsculas ni plurales", () => {
  assert.ok(FE.buscar("taxi").includes("🚕"));
  assert.deepEqual(FE.buscar("TELEFÉRICO"), FE.buscar("teleferico"));
  assert.equal(FE.buscar("teleferico")[0], "🚡");
  assert.ok(FE.buscar("llantas").includes("🛞"), "plural");
  assert.deepEqual(FE.buscar("comida rap"), ["🍔", "🍟"], "todas las palabras deben calzar");
  assert.equal(FE.buscar("pan")[0], "🥖", "lo exacto primero");
  assert.ok(FE.buscar("pant").includes("👖"), "comienzo de palabra mientras escribes");
  assert.deepEqual(FE.buscar("zzz"), []);
  assert.deepEqual(FE.buscar("a"), [], "una sola letra suelta no busca");
  assert.equal(FE.buscar("comida", 5).length, 5, "respeta el máximo");
});

test("buscador: el nombre del tema trae todo el tema", () => {
  const dep = FE.GRUPOS.find(g => g.id === "deporte");
  const res = FE.buscar("deporte", 200);
  dep.emojis.forEach(e => assert.ok(res.includes(e), `${e} de Deporte`));
});

test("palabras de Bolivia", () => {
  const casos = { trufi: "🚐", minibus: "🚐", anticretico: "🏠", pasanaku: "🤝", garrafa: "🔥", salteña: "🥟",
    marraqueta: "🥖", api: "🥣", anticucho: "🍢", "pique macho": "🥩", chuño: "🥔", "mi teleférico": "🚡",
    epsas: "💧", tigo: "📶", segip: "🪪", tiwanaku: "🗿", titicaca: "⛵", "cholitas luchadoras": "🤼", charango: "🪕",
    alasitas: "🪆", "todos santos": "🕯️", guagua: "👶", chamarra: "🧥", pollera: "🥻" };
  Object.keys(casos).forEach(q => assert.ok(FE.buscar(q).includes(casos[q]), `${q} → ${FE.buscar(q, 5).join(" ")}`));
});

test("tema de cada emoji, con o sin el selector de variante", () => {
  assert.equal(FE.grupoDe("⛽"), "auto");
  assert.equal(FE.grupoDe("✈️"), "viajes");
  assert.equal(FE.grupoDe("\u2708"), "viajes", "✈ sin U+FE0F");
  assert.equal(FE.grupoDe("🦩"), null);
  assert.ok(FE.mismo("✈️", "\u2708"));
  assert.ok(!FE.mismo("🚕", "🚖"));
  assert.ok(!FE.mismo("", ""));
});

test("normalizar", () => {
  assert.equal(FE.normalizar("Uñas"), "unas");
  assert.equal(FE.normalizar("  Pago   de LUZ!! "), "pago de luz");
  assert.equal(FE.normalizar(null), "");
});
