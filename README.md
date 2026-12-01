# La Patadita de la Suerte — Misión Aguinaldos

Juego web 2D de Tropicana con Jorge Barón: 5 pisos (memoria, atrapar regalos, velitas, laberinto distinto en cada partida y preguntas) y final en la tarima. Sin frameworks ni compilación.

| Archivo | Para qué |
|---|---|
| `index.html` | Juego (Canvas 2D), registro, radio en vivo, resultados y encuesta |
| `engine.js` | Motor determinista compartido con el servidor: genera cada partida desde una semilla y recalcula el puntaje |
| `config.js` | Lo único que cambia por ambiente: API, señal de radio, textos legales, Turnstile |
| `tests/engine.test.cjs` | `node tests/engine.test.cjs` |
| `INTEGRACION.md` | Contrato con PRISA Audience y pendientes antes de datos reales |

## Ejecutar
- **Local:** abrir `index.html` en el navegador (modo práctica).
- **Web:** GitHub Pages (*Settings → Pages → Deploy from a branch*, carpeta `/ (root)`) o el dominio definitivo.

Sin `config.js` completo el juego corre en **modo práctica**: solo alias, no envía datos ni participa por el premio. La cédula y el celular nunca se guardan en el navegador.

Logotipo oficial en `assets/logo-tropicana-amarillo.png`. Música de fondo: señal en vivo de Tropicana (`RADIO_URL`); los efectos se generan con Web Audio.
