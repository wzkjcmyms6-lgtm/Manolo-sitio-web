#!/usr/bin/env node
// Genera los videos cortos que guían las rutinas de Movilidad (D-193):
// img/movilidad/{id}.mp4 (en bucle, sin sonido) y {id}.webp (la foto fija que
// se ve mientras carga, con "reducir movimiento" o si el video no abre).
//
// Origen: DVIDS (https://www.dvidshub.net), el archivo público de video del
// Departamento de Guerra de EE. UU. Solo se usan videos marcados PUBLIC DOMAIN
// y SIN la nota "Asset contains copyrighted material". Autores y enlaces:
// js/movilidad-videos.js y img/movilidad/LEEME.txt.
//
// Cada tramo se eligió mirando el original cuadro por cuadro: tiene que verse
// ESE movimiento, de cuerpo entero (o la parte que trabaja) y sin confundir.
// Si no hay uno correcto, mejor ninguno (la rutina muestra el texto).
//
// Uso:
//   node scripts/build-mov-videos.mjs carpeta            genera los que falten
//   node scripts/build-mov-videos.mjs carpeta --forzar   los rehace todos
//   node scripts/build-mov-videos.mjs carpeta --solo gato-vaca,isquiotibiales
//   ... --salida otra/carpeta                             para probar sin tocar la app
// "carpeta" tiene los originales con su número de DVIDS: 753723.mp4, …
// (se bajan de la página de cada video; no van en el repo).
// Al cambiar un video, subir VERSION en js/movilidad-videos.js.
//
// Necesita ffmpeg y ffprobe (libx264 y libwebp).

import { existsSync, mkdirSync, mkdtempSync, rmSync, statSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { tmpdir } from "node:os";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const FPS = 30;

// Los recortes. Tiempos en segundos y cajas [x, y, ancho, alto] en píxeles del
// original; todas las cajas son 16:10.
//   dvids    número del video original
//   ancho    del resultado (720 si el original es de 1024; 640 si es de 640)
//   caja     qué parte del cuadro se ve
//   tramos   [desde, hasta, velocidad, opciones]; con desde > hasta va al
//            revés (por ejemplo, para ver cómo ENTRA a una postura en vez de
//            salir). Opciones: caja (otro encuadre), sigue [dx, dy] (cuánto se
//            corre la caja por segundo, si la cámara se mueve) y espejo (para
//            que todos los planos muestren el mismo lado)
//   cruce    fundido entre un tramo y el siguiente (0: corte directo); una
//            lista si cambia en cada unión
//   bucle    fundido del final con el principio, para que no salte
//   tapar    [{ de, caja }]: tapa un letrero con el mismo fondo, tomado de
//            otro momento del video (la cámara está fija)
//   suave    cuadros intermedios (para tramos lentos de videos de 15 cuadros)
//   foto     el segundo del resultado que queda como foto fija
const VIDEOS = [
  // De rodillas y manos: redondea, arquea y vuelve a redondear.
  { id: "gato-vaca", dvids: 753723, ancho: 720, caja: [290, 128, 672, 420], tramos: [[15.6, 22.4, 0.85]], bucle: 0.3, foto: 3.9, crf: 27 },
  // De cuatro apoyos lleva la cadera a los talones y estira los brazos.
  { id: "postura-del-nino", dvids: 715542, ancho: 720, caja: [248, 146, 656, 410],
    tapar: [{ de: 55.6, caja: [655, 25, 320, 226] }],
    tramos: [[56.4, 57.9, 0.75], [57.9, 58.75, 0.4], [58.75, 57.95, 0.4], [57.95, 58.75, 0.4]], bucle: 0.5, foto: 3.4 },
  // Perro boca abajo: dobla una rodilla, apoya y dobla la otra.
  { id: "perro-pedaleando", dvids: 154436, ancho: 640, caja: [0, 44, 640, 400], tramos: [[380.2, 383.75, 0.75]], suave: true, bucle: 0.4, foto: 0.5 },
  // Zancada con la mano en el suelo: del codo abajo al brazo al techo.
  { id: "zancada-con-giro", dvids: 754741, ancho: 720, caja: [128, 66, 800, 500], tramos: [[18.9, 25.1, 1]], bucle: 0.3, foto: 2.9 },
  // En cuclillas, talones en el suelo y codos contra las rodillas.
  { id: "sentadilla-profunda", dvids: 699179, ancho: 640, caja: [52, 64, 568, 355], tramos: [[3.25, 7.25, 0.8]], bucle: 0.5, foto: 0.4 },
  // Primero los hombros en círculo; después el cuello, de un lado al otro.
  { id: "hombros-y-cuello", dvids: 154524, ancho: 640, caja: [0, 0, 640, 400],
    tramos: [[189.47, 192.27, 0.6], [218.3, 220.6, 0.9], [223.9, 227.7, 0.9], [228.85, 229.4, 0.9]], suave: true, cruce: 0.35, bucle: 0.35, foto: 1.75 },
  // Un paso atrás, brazos a la pared y se inclina con el talón en el suelo.
  { id: "gemelos-en-la-pared", dvids: 715542, ancho: 720, caja: [96, 24, 864, 540],
    tapar: [{ de: 170.2, caja: [616, 22, 340, 286] }, { de: 169.9, caja: [100, 50, 266, 476] }],
    tramos: [[153.95, 155.5, 0.75], [156.95, 158.8, 0.5], [158.8, 157.0, 0.5]], cruce: [0.25, 0], bucle: 0.5, foto: 4.6 },
  // Toma el empeine, lleva el talón al glúteo, sostiene y baja.
  { id: "cuadriceps-de-pie", dvids: 551863, ancho: 720, caja: [172, 26, 736, 460],
    tramos: [[29.1, 31.15, 0.85], [31.15, 32.25, 0.45], [32.25, 31.2, 0.45], [31.2, 32.25, 0.6], [32.25, 32.95, 0.85]], bucle: 0.4, foto: 3.6 },
  // Talón adelante con la punta arriba y se inclina desde la cadera.
  // (Dos planos de la misma clase: cómo se entra y la postura completa.)
  { id: "isquiotibiales", dvids: 154348, ancho: 640, caja: [43, 111, 544, 340],
    tramos: [[1225.9, 1227.15, 0.7, { caja: [0, 76, 640, 400] }], [1231.47, 1232.85, 0.4, { sigue: [39, -9], espejo: true }], [1232.85, 1231.5, 0.4, { sigue: [39, -9], espejo: true }]],
    suave: true, cruce: [0.35, 0], bucle: 0.4, foto: 3.4 },
  // Rodilla de atrás en el suelo: la cadera avanza, sostiene y vuelve.
  { id: "flexor-de-cadera", dvids: 154436, ancho: 640, caja: [26, 108, 496, 310],
    tramos: [[330.6, 328.3, 0.8], [328.3, 329.7, 0.55], [329.7, 330.6, 0.8]], suave: true, bucle: 0, foto: 4.0 },
  // Acostado, tobillo sobre la rodilla: acerca las piernas al pecho.
  { id: "gluteo-en-figura-4", dvids: 715542, ancho: 720, caja: [230, 148, 672, 420],
    tapar: [{ de: 121.9, caja: [54, 22, 314, 292] }],
    tramos: [[140.9, 143.9, 0.85], [143.9, 145.0, 0.4], [145.0, 144.0, 0.4]], bucle: 0.5, foto: 5.2 }
];

const args = process.argv.slice(2);
const origen = args.find(a => !a.startsWith("--") && a !== valor("--solo") && a !== valor("--salida"));
const forzar = args.includes("--forzar");
const solo = valor("--solo") ? new Set(valor("--solo").split(",")) : null;
const salida = valor("--salida") || join(ROOT, "img/movilidad");
function valor(n) { const i = args.indexOf(n); return i < 0 ? null : args[i + 1]; }
if (!origen || !existsSync(origen)) { console.error("Falta la carpeta con los originales de DVIDS (753723.mp4, …)."); process.exit(1); }

const ff = a => execFileSync("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", ...a]);
const cuadros = f => Number(execFileSync("ffprobe", ["-v", "error", "-select_streams", "v", "-count_packets", "-show_entries", "stream=nb_read_packets", "-of", "csv=p=0", f]).toString().trim());
const sinPerder = ["-c:v", "libx264", "-qp", "0", "-preset", "ultrafast", "-pix_fmt", "yuv444p"];

// Un tramo: tapa los letreros, recorta, agranda o achica, y cambia la velocidad.
function tramo(v, [de, a, vel, o = {}], destino) {
  const archivo = join(origen, `${v.dvids}.mp4`);
  const alto = Math.round(v.ancho * 10 / 16);
  const reves = de > a, ini = Math.min(de, a), dur = Math.abs(a - de);
  const entradas = ["-ss", String(ini), "-t", String(dur), "-i", archivo];
  const pasos = [];
  let actual = "[0:v]";
  (v.tapar || []).forEach((t, i) => {
    entradas.push("-ss", String(t.de), "-t", "0.02", "-i", archivo);
    const [x, y, w, h] = t.caja;
    // El borde se difumina 8 px para que no se note la unión.
    pasos.push(`[${i + 1}:v]trim=end_frame=1,crop=${w}:${h}:${x}:${y},format=rgba,geq=r='r(X,Y)':g='g(X,Y)':b='b(X,Y)':a='255*min(1,min(min(X,W-1-X),min(Y,H-1-Y))/8)'[p${i}]`);
    pasos.push(`${actual}[p${i}]overlay=${x}:${y}:format=auto[v${i}]`);
    actual = `[v${i}]`;
  });
  const [x, y, w, h] = o.caja || v.caja;
  const [dx, dy] = o.sigue || [0, 0];
  const cadena = ["setpts=PTS-STARTPTS", `crop=${w}:${h}:'${x}+${dx}*t':'${y}+${dy}*t'`, `scale=${v.ancho}:${alto}:flags=lanczos`];
  if (o.espejo) cadena.push("hflip");
  if (reves) cadena.push("reverse");
  cadena.push(`setpts=(PTS-STARTPTS)/${vel}`);
  cadena.push(v.suave ? `minterpolate=fps=${FPS}:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1` : `fps=${FPS}`);
  cadena.push("setsar=1", "format=yuv444p");
  pasos.push(`${actual}${cadena.join(",")}[s]`);
  ff([...entradas, "-filter_complex", pasos.join(";"), "-map", "[s]", "-an", ...sinPerder, destino]);
}

function uno(v) {
  const mp4 = join(salida, `${v.id}.mp4`), webp = join(salida, `${v.id}.webp`);
  if (!forzar && existsSync(mp4) && existsSync(webp)) return null;
  const tmp = mkdtempSync(join(tmpdir(), "mov-"));
  try {
    const partes = v.tramos.map((t, i) => { const f = join(tmp, `${i}.mkv`); tramo(v, t, f); return { f, n: cuadros(f) }; });
    // Unirlos (con fundido si hay "cruce") y cerrar el bucle.
    const pasos = [];
    let etq = "[0:v]", n = partes[0].n;
    partes.slice(1).forEach((p, i) => {
      const c = Math.round((Array.isArray(v.cruce) ? v.cruce[i] : v.cruce || 0) * FPS);
      if (c) { pasos.push(`${etq}[${i + 1}:v]xfade=transition=fade:duration=${c / FPS}:offset=${(n - c) / FPS}[u${i}]`); n += p.n - c; }
      else { pasos.push(`${etq}[${i + 1}:v]concat=n=2:v=1:a=0[u${i}]`); n += p.n; }
      etq = `[u${i}]`;
    });
    const b = Math.round((v.bucle || 0) * FPS);
    if (b) {
      pasos.push(`${etq}split[c1][c2]`);
      pasos.push(`[c1]trim=start_frame=${b},setpts=PTS-STARTPTS[cuerpo]`, `[c2]trim=end_frame=${b},setpts=PTS-STARTPTS[inicio]`);
      pasos.push(`[cuerpo][inicio]xfade=transition=fade:duration=${b / FPS}:offset=${(n - 2 * b) / FPS}[z]`);
    } else pasos.push(`${etq}null[z]`);
    pasos.push("[z]scale=in_color_matrix=auto:out_color_matrix=bt709:out_range=tv,format=yuv420p[fin]");
    ff([...partes.flatMap(p => ["-i", p.f]), "-filter_complex", pasos.join(";"), "-map", "[fin]", "-an",
      "-c:v", "libx264", "-preset", "veryslow", "-crf", String(v.crf || 25), "-profile:v", "high", "-level", "3.1", "-g", String(FPS * 2), "-r", String(FPS),
      "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-color_range", "tv",
      "-map_metadata", "-1", "-fflags", "+bitexact", "-flags:v", "+bitexact", "-movflags", "+faststart", mp4]);
    ff(["-ss", String(v.foto), "-i", mp4, "-frames:v", "1", "-c:v", "libwebp", "-quality", "78", "-compression_level", "6", "-preset", "photo", "-map_metadata", "-1", webp]);
    const kb = f => Math.round(statSync(f).size / 1024);
    return `${v.id}: ${(cuadros(mp4) / FPS).toFixed(1)} s · ${kb(mp4)} KB + foto ${kb(webp)} KB`;
  } finally { rmSync(tmp, { recursive: true, force: true }); }
}

mkdirSync(salida, { recursive: true });
for (const v of VIDEOS) {
  if (solo && !solo.has(v.id)) continue;
  console.log(uno(v) || `${v.id}: ya estaba`);
}
