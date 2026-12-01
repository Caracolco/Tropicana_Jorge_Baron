# Integración con PRISA Audience — Misión Aguinaldos

El juego es estático (GitHub Pages o cualquier CDN). Los datos, el ranking y la verificación viven en la API de PRISA Audience (Cloudflare Worker + D1), con la misma arquitectura que Rock Runner.

## Cómo se activa el concurso
Editar solo `config.js`. El registro con cédula aparece únicamente si están **los cuatro**: `API_BASE`, `PRIVACY_URL`, `TERMS_URL` y `POLICY_VERSION`. Si falta alguno, el juego queda en **modo práctica**: pide solo alias, no envía datos y no participa por el premio.

## Antifraude (mismo modelo que Rock Runner)
- `engine.js` es un motor **determinista** compartido. El servidor entrega la semilla; el cliente juega y envía el **registro de acciones**, nunca su puntaje.
- El servidor ejecuta `AguinaldosEngine.score(seed, log)` (sin dependencias, se importa tal cual en el Worker) y guarda **ese** puntaje. Rechaza: clics o pasos a velocidad de bot, saltos de posición imposibles, paredes atravesadas, respuestas en menos de 0,35 s, partidas sin terminar y versiones distintas del motor.
- Además, el servidor debe comprobar que el tiempo real entre `start` y `finish` ≥ `activeMs` del resultado y que cada `runId` se cierre una sola vez.
- Desempate: menor `activeMs`.
- Pruebas: `node tests/engine.test.cjs` (305 partidas simuladas, trampas rechazadas y equilibrio del piso 3).

## Contrato de la API que usa el juego
Todas las rutas con `Origin` permitido, límite por IP y JSON. El token de participante viaja en `Authorization: Bearer` (en memoria, nunca en `localStorage`) o en cookie HttpOnly si juego y API comparten dominio.

| Método | Ruta | Cuerpo → respuesta | Estado en PRISA Audience |
|---|---|---|---|
| POST | `/api/v1/aguinaldos/register` | `{campaignId, alias, cedula, celular, departamento, adultConfirmed, policyVersion, turnstileToken?, consents:{data_processing, contest_terms, commercial_marketing, profiling}}` → `{token, alias}` · `409` alias o cédula en conflicto | **Nuevo**. Cédula como identidad: guardar `HMAC(cedula, ID_PEPPER)` para unicidad y cédula + celular **cifrados** en `pii_contacts` (`PII_KEY`). Volver a entrar exige la misma cédula **y** el mismo celular. Cada consentimiento se registra en `consent_records` (append-only). |
| POST | `/api/v1/runs/start` | `{campaignId}` → `{runId, seed, startedAt, campaignId, token}` | Existe (sin estado, HMAC). Exigir token de participante. |
| POST | `/api/v1/runs/finish` | `{…ticket, alias, engine, log}` → `{verified, score, rank?, best?, leaderboard}` · `422 {reason}` | Existe para Rock Runner: agregar la rama de esta campaña con `AguinaldosEngine.score`. |
| GET | `/api/v1/leaderboard?campaign=` | → top 10 `[{alias, score}]` (mejor partida por cédula) | Existe. |
| POST | `/api/v1/profiling/answers` | `{campaignId, questionId, optionIds \| null}` | Existe. Cargar las 7 preguntas `aguinaldos_*` de `index.html` (`SURVEY`) en el banco, solo con consentimiento `profiling`. |

## Capacidad (300 jugadores simultáneos)
Una partida ≈ 3 peticiones (start, finish y encuesta) + registro. 300 simultáneos durante 3 horas, con partidas de ~3 min ≈ 18.000 partidas ≈ 55.000 peticiones y ≈ 40.000 escrituras en D1: cabe en el plan gratuito de Cloudflare (100.000/día), sin margen para picos mayores. **Hay que confirmarlo con la prueba de carga** (`loadtest/` de PRISA Audience) en staging antes de anunciar.

## Pendiente antes de recibir cédulas reales (bloqueante)
1. Jurídica: política de tratamiento y autorización (Ley 1581 de 2012), **reglamento del concurso** y revisión de si requiere permiso de Coljuegos o trámite ante la SIC. Publicarlos y poner sus URLs en `config.js`.
2. Desplegar la API (cuenta de Cloudflare, `wrangler secret put` de `ID_PEPPER`, `PII_KEY`, `RUN_SECRET`), cerrar los pendientes de `docs/privacy-security.md` de PRISA Audience y desactivar `DEMO_MODE`.
3. Turnstile en el registro, regla de rate limiting en el WAF y lista de alias ofensivos.
4. Confirmar el montaje StreamTheWorld de Tropicana Bogotá (`RADIO_URL`) con la prueba `scripts/radio-probe.mjs` de PRISA Audience.
5. Revisión manual del top 10 antes de entregar el premio. Las respuestas del quiz están en el cliente: para la versión siguiente conviene servirlas desde el servidor una a una.
