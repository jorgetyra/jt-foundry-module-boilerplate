# Registro de decisiones

Formato: fecha · decisión · motivo. Las decisiones pendientes se preguntan a __AUTOR__ antes de implementarlas.

## Tomadas

### Proyecto
- **__FECHA__** · ID `__MODULE_ID__`, título «__MODULE_TITLE__», autor __AUTOR__. Prefijo i18n `__PREFIJO__` y
  clase CSS `.__CSS__`.
- **__FECHA__** · Proyecto creado desde `foundry-module-boilerplate`: Node LTS, junction en `Data/modules`, packs en
  YAML con `@foundryvtt/foundryvtt-cli`, ESLint y Prettier. Git solo local (rama `main`).
<!-- capa:sin-en -->
- **__FECHA__** · **Módulo solo en español**: `module.json` declara `es` y `en` apuntando a `lang/es.json`, porque el
  Foundry de __AUTOR__ está en inglés y así se ven los textos en español.
<!-- /capa:sin-en -->
<!-- capa:en -->
- **__FECHA__** · Interfaz en **español e inglés** (`lang/es.json` y `lang/en.json`, con las mismas claves).
<!-- /capa:en -->
- **__FECHA__** · **Uso privado.** Nada se publica ni se distribuye sin preguntar.
<!-- capa:aventura -->
- **__FECHA__** · El material con copyright (`__MATERIAL__/` e imágenes de `assets/aventura/`) se queda fuera de git
  y de cualquier distribución.
- **__FECHA__** · **Un único compendio** de tipo `Adventure` (`__PACK__`), visible solo para el GM (PLAYER: NONE,
  ASSISTANT: OWNER), con un fichero YAML por documento en `src/packs/__PACK__/<colección>/`.
- **__FECHA__** · Fuentes: Notion con el conector de Claude, copiado a `fuentes/notion/` (versionado); mapas en
  `fuentes/mapas/` (fuera de git), preferentemente .dd2vtt de Dungeondraft; si solo hay imagen, detección de muros
  y corrección. Muros, notas y tokens se confirman con capturas de revisión (`build/vistas/`) y la revisión final,
  en Foundry. Los ajustes vuelven por chat o exportando la escena de Foundry (`escena.mjs sincronizar`).
- **__FECHA__** · Notas de mapa: **solo una por sala** (icono de libro); otros tipos, solo si se aprueban
  (`tools/mapas/config.json`). Transiciones entre escenas con regiones `teleportToken`.
- **__FECHA__** · **Anillo dinámico** de v13 en los actores con retrato propio y sus tokens: **negro, sin fondo**. Como
  el anillo no recorta la imagen, el token es `<retrato>-token.webp` (`tools/mapas/tokens.py`): un cuadrado desde
  arriba del retrato, ajustado por retrato, en un círculo blanco con el borde transparente.
- **__FECHA__** · **Ayudas para jugadores**: solo las que apruebe __AUTOR__; un diario por ayuda en la carpeta
  «Ayudas para jugadores», oculto hasta que el GM lo muestre.
<!-- /capa:aventura -->
<!-- capa:shadowdark -->
- **__FECHA__** · Reglas de Shadowdark de referencia en `../_referencia/shadowdark` (enlace `referencia/shadowdark`, fuera de
  git), compartidas con los demás módulos.
- **__FECHA__** · Criaturas genéricas sin imagen en la aventura: token de la colección de Shadowdark elegido por
  __AUTOR__ (o ninguno), en `assets/tokens/` fuera de git con `ORIGEN.md`, y **sin anillo dinámico** (ya traen marco).
<!-- /capa:shadowdark -->

### Contenido y Foundry
- (ninguna todavía)

## Pendientes (preguntar cuando toquen)

- (ninguna)
