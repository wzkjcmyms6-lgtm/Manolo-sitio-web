// Un maniquí dibujado para probar las Fotos de progreso (D-190): nunca se usa
// la foto de una persona. maniqui() corre en la página (p.evaluate) y devuelve
// un data URL; semilla() arma los días como los guarda la app.
// o: { pose, cintura (0 = al final, 1 = al comienzo), ancho, alto, dx, dy, zoom, tono, calidad }.
function maniqui(o) {
  const W = o.ancho || 540, H = o.alto || 720, c = document.createElement("canvas"), g = c.getContext("2d");
  const k = o.cintura == null ? 0.5 : o.cintura, tono = o.tono || 0;
  c.width = W; c.height = H;
  const pared = g.createLinearGradient(0, 0, W, H);
  pared.addColorStop(0, `hsl(${200 + tono} 14% 84%)`); pared.addColorStop(1, `hsl(${200 + tono} 12% 70%)`);
  g.fillStyle = pared; g.fillRect(0, 0, W, H);
  g.fillStyle = `hsl(${30 + tono} 22% 58%)`; g.fillRect(0, H * 0.86, W, H * 0.14);
  g.fillStyle = "rgba(255,255,255,.55)"; g.fillRect(W * 0.06, H * 0.1, W * 0.17, H * 0.3);
  g.strokeStyle = "rgba(90,100,110,.35)"; g.lineWidth = 2; g.strokeRect(W * 0.06, H * 0.1, W * 0.17, H * 0.3);
  // El cuerpo se dibuja en 300 × 400 y se lleva al marco.
  const e = Math.min(W / 300, H / 400) * (o.zoom || 1);
  g.translate(W / 2 + (o.dx || 0) * W, H / 2 + (o.dy || 0) * H); g.scale(e, e); g.translate(-150, -200);
  const piel = g.createLinearGradient(80, 0, 220, 0);
  piel.addColorStop(0, "#a98f7c"); piel.addColorStop(0.45, "#e2cbb8"); piel.addColorStop(1, "#a88d79");
  const forma = (puntos, relleno) => { g.beginPath(); puntos.forEach((p, i) => (i ? g.quadraticCurveTo(...p) : g.moveTo(...p))); g.closePath(); g.fillStyle = relleno; g.fill(); };
  const brazo = (x1, y1, x2, y2, x3, y3, gr) => { g.strokeStyle = piel; g.lineCap = "round"; g.lineJoin = "round"; g.lineWidth = gr; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.lineTo(x3, y3); g.stroke(); };
  g.fillStyle = "rgba(0,0,0,.16)"; g.beginPath(); g.ellipse(150, 366, 62, 8, 0, 0, 7); g.fill();
  const lado = o.pose === "lado", hombro = lado ? 24 : 47 + (1 - k) * 5, cin = lado ? 19 + k * 17 : 29 + k * 13;
  if (!lado) { brazo(150 - hombro + 6, 96, 150 - hombro - 13, 146, 150 - hombro - 15, 196, 17 + (1 - k) * 3); brazo(150 + hombro - 6, 96, 150 + hombro + 13, 146, 150 + hombro + 15, 196, 17 + (1 - k) * 3); }
  // Piernas y short
  const pierna = d => { g.strokeStyle = piel; g.lineCap = "round"; g.lineWidth = 27; g.beginPath(); g.moveTo(150 + d * 17, 210); g.lineTo(150 + d * 20, 285); g.stroke(); g.lineWidth = 20; g.beginPath(); g.moveTo(150 + d * 20, 285); g.lineTo(150 + d * 21, 356); g.stroke(); };
  if (lado) pierna(0); else { pierna(-1); pierna(1); }
  // Torso
  if (lado) forma([[136, 86], [122, 120, 134, 165], [131, 195, 134, 214], [150, 220, 170, 214], [174, 195, 150 + cin, 172], [150 + cin + 2, 145, 172, 124], [176, 100, 162, 84], [148, 78, 136, 86]], piel);
  else forma([[150 - hombro, 92], [150 - hombro - 3, 120, 150 - cin - 4, 160], [150 - cin - 2, 190, 150 - 36, 214], [150, 220, 186, 214], [150 + cin + 2, 190, 150 + cin + 4, 160], [150 + hombro + 3, 120, 150 + hombro, 92], [150, 74, 150 - hombro, 92]], piel);
  g.fillStyle = "#30343c"; g.beginPath(); if (lado) g.roundRect(130, 196, 44 + k * 6, 66, 9); else { g.moveTo(112, 196); g.lineTo(188, 196); g.lineTo(194, 262); g.lineTo(155, 262); g.lineTo(150, 232); g.lineTo(145, 262); g.lineTo(106, 262); g.closePath(); } g.fill();
  g.strokeStyle = "rgba(110,84,66,.5)"; g.lineWidth = 1.6; g.beginPath();
  if (o.pose === "espalda") { g.moveTo(150, 96); g.lineTo(150, 188); g.moveTo(124, 118); g.quadraticCurveTo(134, 138, 146, 134); g.moveTo(176, 118); g.quadraticCurveTo(166, 138, 154, 134); }
  else if (!lado) { g.moveTo(116, 122); g.quadraticCurveTo(133, 134, 148, 124); g.moveTo(184, 122); g.quadraticCurveTo(167, 134, 152, 124); g.moveTo(150, 128); g.lineTo(150, 184); if (k < 0.45) for (const y of [146, 160, 174]) { g.moveTo(138, y); g.lineTo(162, y); } }
  g.stroke();
  if (lado) brazo(152, 98, 148, 148, 154, 194, 18);
  // Cuello y cabeza (sin cara)
  g.fillStyle = "#c9b09c"; g.fillRect(141, 62, 18, 24);
  g.fillStyle = piel; g.beginPath(); g.ellipse(150, 46, 19, 24, 0, 0, 7); g.fill();
  g.fillStyle = "#4a3a30"; g.beginPath(); if (o.pose === "espalda") g.ellipse(150, 42, 20, 23, 0, 0, 7); else g.ellipse(lado ? 146 : 150, 34, 20, 15, 0, Math.PI, 0); g.fill();
  return c.toDataURL("image/jpeg", o.calidad || 0.6);
}

// sesiones: [{ fecha, cintura, poses: ["frente", …], nota, dx, zoom, tono }] →
// { ej_fotos, ej_fotos_grandes } (documentos por id), con las fotos ya dibujadas.
async function semilla(p, sesiones) {
  const dias = {}, grandes = {};
  for (const s of sesiones) {
    const fotos = {};
    for (const [i, pose] of (s.poses || ["frente", "lado", "espalda"]).entries()) {
      const id = `s${s.fecha.replace(/-/g, "")}${pose}`, base = { pose, cintura: s.cintura, dx: s.dx, dy: s.dy, zoom: s.zoom, tono: s.tono };
      const creado = Date.parse(s.fecha + "T12:00:00Z") + i * 1000;
      fotos[id] = { pose, mini: await p.evaluate(maniqui, Object.assign({ ancho: 180, alto: 240, calidad: 0.5 }, base)), ancho: 540, alto: 720, creado };
      if (s.ajuste) fotos[id].ajuste = s.ajuste;
      if (!s.sinGrande) grandes[id] = { v: 1, datos: await p.evaluate(maniqui, base), ancho: 540, alto: 720, creado };
    }
    dias[s.fecha] = Object.assign({ v: 1, creado: Date.parse(s.fecha + "T12:00:00Z"), actualizado: Date.parse(s.fecha + "T12:00:00Z"), fotos }, s.nota ? { nota: s.nota } : {});
  }
  return { ej_fotos: dias, ej_fotos_grandes: grandes };
}
// Una JPG (data URL) con su fecha adentro, como la escriben las cámaras (EXIF:
// DateTimeOriginal; DateTime si se editó después). → Buffer.
function conFecha(dataUrl, original, editada) {
  const jpg = Buffer.from(dataUrl.split(",")[1], "base64"), t = Buffer.alloc(94);
  const campo = (o, tag, tipo, n, v) => { t.writeUInt16LE(tag, o); t.writeUInt16LE(tipo, o + 2); t.writeUInt32LE(n, o + 4); t.writeUInt32LE(v, o + 8); };
  t.write("II", 0, "latin1"); t.writeUInt16LE(42, 2); t.writeUInt32LE(8, 4);
  t.writeUInt16LE(2, 8); campo(10, 0x0132, 2, 20, 54); campo(22, 0x8769, 4, 1, 36);
  t.writeUInt16LE(1, 36); campo(38, 0x9003, 2, 20, 74);
  t.write((editada || original) + "\0", 54, "latin1"); t.write(original + "\0", 74, "latin1");
  const cuerpo = Buffer.concat([Buffer.from("Exif\0\0", "latin1"), t]), cab = Buffer.alloc(4);
  cab.writeUInt16BE(0xffe1, 0); cab.writeUInt16BE(cuerpo.length + 2, 2);
  return Buffer.concat([jpg.subarray(0, 2), cab, cuerpo, jpg.subarray(2)]);
}

module.exports = { maniqui, semilla, conFecha };
