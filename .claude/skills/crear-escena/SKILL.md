---
name: crear-escena
description: Crea o actualiza una escena de Foundry a partir de un mapa (.dd2vtt de Dungeondraft o imagen), con muros, puertas, luces, notas de mapa y tokens, y pide al usuario que confirme cada fase con capturas de revisión (vistas generadas sobre el mapa) antes de seguir. También aplica ajustes pedidos por chat o hechos en Foundry. Úsala para cualquier trabajo con escenas, muros o colocación de tokens.
---

# Crear una escena con revisión por capturas

Herramientas: `npm run -s escena -- …` (`tools/mapas/escena.mjs`, mira su cabecera), `python
tools/mapas/detectar_muros.py` y `npm run -s vista -- …` (`tools/mapas/vista.py`). Requisitos de Python:
`pip install -r tools/requirements.txt`.

**Nunca edites a mano coordenadas de muros, tokens o notas en el YAML**: usa los comandos, que aplican el relleno
de la escena y las casillas. Las casillas se nombran como en las vistas: A1 arriba a la izquierda; para los muros,
`C5` es la esquina superior izquierda de C5.

## Fase 0: datos de la escena

De `docs/progreso.md`, `docs/aventura.md` y la página de Notion del mapa saca: clave (kebab-case), nombre, mapa
de origen (`fuentes/mapas/…`), tamaño de casilla en px y en pies, si es interior u exterior (oscuridad) y qué
salas, PNJ y notas contiene. Si falta algo que no puedas deducir, pregúntalo todo en una tanda.

## Fase 1: mapa y muros

- **.dd2vtt** (preferido: muros, puertas y luces exactos):
  `npm run -s escena -- dd2vtt <clave> fuentes/mapas/….dd2vtt --nombre "…" [--oscuridad 1]`
- **Imagen**: `npm run -s escena -- nueva <clave> --imagen … --rejilla <px> --nombre "…"`, después
  `python tools/mapas/detectar_muros.py <imagen> --rejilla <px>` y
  `npm run -s escena -- muros <clave> build/mapas/<imagen>-muros.json`. Si la detección sale mal (aviso de fondo
  oscuro, muros de más o de menos), ajusta `--umbral`, `--relleno` o `--subdiv`, y vuelve a importar con
  `--reemplazar`. La detección no ve puertas, ventanas ni muros diagonales: márcalos tú mirando el mapa.
- Puertas, secretas, ventanas y bordes según el texto de la aventura (Notion o PDF):
  `npm run -s escena -- muro <clave> añadir D2 D4 --tipo puerta` o `… muro <clave> tipo <ref> --tipo secreta`.

**Revisión de muros (obligatoria)**:
1. `npm run -s vista -- <clave> --capas rejilla,muros --ids`.
2. **Mira tú la imagen primero** (Read del PNG) y corrige lo evidente: huecos en muros continuos, muros sobre
   suelo, puertas que faltan según el texto. Para zonas densas, genera vistas ampliadas con `--zona B2:H9`.
3. Enséñasela al usuario: enlace al PNG (`build/vistas/<clave>.png`, se abre desde VS Code) y un resumen
   (n muros por tipo, dudas concretas con su casilla). Pregunta con la herramienta de preguntas:
   «¿Los muros son correctos?» → *Correctos* / *Hay que cambiar cosas (te las digo)* / *Enséñame una zona
   ampliada* / *Los ajusto yo en Foundry*.
4. Aplica los cambios, regenera la vista y **vuelve a preguntar** hasta que el usuario marque *Correctos*. Anota
   la confirmación en `docs/progreso.md` (fecha y nº de muros).

## Fase 2: notas de mapa, transiciones y luces

- **Notas**: una por sala, enlazada a su página de diario, en el centro de la sala:
  `npm run -s escena -- nota <clave> <clave-diario> <clave-página> <casilla>` (tipo `sala`, icono de libro). **No
  llenes el mapa de iconos**: solo salas. Si crees que otro tipo de nota aportaría (tesoro, trampa…), pregúntalo
  antes; si se aprueba, añádelo a `tools/mapas/config.json → tiposNota` (icono de `icons/svg/` y color) y usa
  `--tipo`. Las notas que enlazan diarios del GM ya son invisibles para los jugadores (Foundry solo las muestra
  si pueden ver el diario). Si los diarios aún no existen, deja la fase pendiente en `docs/progreso.md`.
- **Transiciones** (escaleras, trampillas, portales entre escenas o dentro de una):
  `npm run -s escena -- transicion <escena> <casilla> <escena-destino> <casilla> --nombre "Escalera al sótano"
  [--ancho 2] [--solo-ida]`. Crea una región en cada extremo con el comportamiento nativo `teleportToken`.
- Luces que pida el texto (antorchas, chimeneas) si no vinieron del .dd2vtt.
- Revisión: `npm run -s vista -- <clave> --capas rejilla,muros,regiones,notas,luces` (las regiones muestran
  `→ <id>` del destino) y la misma pregunta de confirmación.

## Fase 3: tokens

- `npm run -s escena -- token <clave> <clave-actor> <casilla> [--oculto]` según el texto (dónde está cada PNJ o
  monstruo, ocultos si no se ven al entrar). Los actores deben existir (`/convertir-criatura`).
- **Anillo dinámico** (v13): los actores con retrato propio llevan el anillo de `tools/mapas/config.json →
  anillo` (por defecto negro, sin fondo) en su token prototipo, y el token lo hereda al colocarlo. El anillo no
  recorta la imagen: antes, `npm run -s tokens` genera los tokens circulares (enseña `build/vistas/tokens.png` y
  ajusta `tokens.recortes`). Tras crear o cambiar actores, `npm run -s escena -- anillos` pone token y anillo en las
  fichas y en los tokens ya colocados.
- Revisión: `npm run -s vista -- <clave> --capas rejilla,muros,tokens` (y `--zona` si hay grupos). Pregunta
  igual; los ajustes por chat se aplican con `mover`, `borrar` o un `token` nuevo, y se vuelve a enseñar.

## Fase 4: resultado final en Foundry

1. Vista completa: `npm run -s vista -- <clave>`. Confirmación final por chat.
2. Pide al usuario que **cierre el mundo** y, con su OK, `npm run packs:build`.
3. Pasos para el usuario: entrar en el mundo de pruebas, importar la aventura (o volver a importarla), abrir la
   escena y revisar: muros y puertas (herramienta de muros), visión de un token, luces, notas que abren su
   página, transiciones (mover un token a la región lo lleva al otro extremo) y tokens con su ficha y su
   anillo. Si quiere ajustar algo allí, que lo haga en la escena del mundo y la exporte
   (clic derecho en la escena → *Export Data*) a `fuentes/mapas/`.
4. **Ajustes hechos en Foundry**: `npm run -s escena -- sincronizar <clave> <exportado.json>` trae muros, tokens,
   notas, luces, regiones, tiles y dibujos conservando los `_id`. Enseña el resumen (+añadidos −borrados
   ~cambiados) y una vista nueva para confirmar.
5. Marca la escena como terminada en `docs/progreso.md`.

## Convenciones

- Tipos de muro (flag `tipo`): muro, puerta, secreta, ventana (bloquea el paso, no la vista ni la luz), borde y
  vacio (bloquean solo el paso). Si el proyecto necesita otro, pregúntalo y añádelo a `TIPOS_MURO` en
  `tools/mapas/lib.mjs`.
- Imágenes de escena en `assets/escenas/` (versionadas si son tuyas). Las de material con copyright, en
  `assets/aventura/` (fuera de git), con `--destino assets/aventura/escenas`.
- Escena por defecto: relleno 25 %, fondo negro, visión de tokens y niebla de exploración. Los cambios de estos
  valores son decisiones del proyecto: regístralas en `docs/decisiones.md`.
