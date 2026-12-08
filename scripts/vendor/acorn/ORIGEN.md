# acorn (para achicar el código)

- Qué es: el lector de JavaScript **acorn**, versión 8.19.0, tal como viene
  en npm (`dist/acorn.js`), con su licencia (MIT, `LICENSE`).
- Para qué: solo lo usa `scripts/achicar.js` al armar el paquete
  (`npm run listo`, D-177). La app no lo carga.
- Verificado al bajarlo (2026-12-08): el archivo de npm
  `acorn-8.19.0.tgz` coincide con la suma que publica npm
  (sha1 `6b26fd97ce1cc9dc50bdf7ad305e9f1384d4f28a`).
- Para actualizarlo: bajar la versión nueva de npm, revisar su suma,
  reemplazar los dos archivos y correr `npm test` (las pruebas de
  `tests/achicar.test.js` y `tests/paquete.test.js` revisan el resultado).
