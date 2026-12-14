# foundry-module-boilerplate

Plantilla común de los módulos de **Foundry VTT v13** de Jorge Villalonga. Todos los proyectos comparten la misma
estructura, herramientas, configuración de Claude Code (skills, agentes, permisos) y documentación, para no
repetir la configuración en cada uno. Incluye un **migrador de aventuras**: texto en Notion (o PDF) y mapas de
Dungeondraft → módulo de Foundry con escenas, diarios, criaturas, objetos y tablas.

> Uso privado. No se publica.

## Índice

1. [Requisitos](#requisitos)
2. [Crear un proyecto](#crear-un-proyecto)
3. [Capas](#capas)
4. [Qué trae cada proyecto](#qué-trae-cada-proyecto)
5. [Flujos de trabajo](#flujos-de-trabajo)
6. [Skills y agentes](#skills-y-agentes)
7. [Herramientas](#herramientas)
8. [Documentación viva](#documentación-viva)
9. [Cómo está hecho el boilerplate](#cómo-está-hecho-el-boilerplate)
10. [Mantenimiento](#mantenimiento)
11. [Skills de terceros y licencias](#skills-de-terceros-y-licencias)
12. [Problemas frecuentes](#problemas-frecuentes)
13. [Decisiones](#decisiones)

## Requisitos

| Qué | Para qué |
| --- | --- |
| Node.js LTS (`C:\Program Files\nodejs`) | Herramientas, lint, compilación de compendios |
| Python 3 + `pip install -r tools/requirements.txt` | Texto e imágenes de PDF, detección de muros, capturas de revisión |
| Foundry VTT (base: v13; datos en `%LOCALAPPDATA%\FoundryVTT`) | Probar el módulo (enlazado con junction). Otra versión: se adaptan los MDs al crear el proyecto |
| Claude Code con el conector de **Notion** | Leer la aventura escrita en Notion |
| Dungeondraft (opcional) | Exportar mapas en formato Universal VTT (`.dd2vtt`) |
| `ModulosCustom/_referencia/` | Manuales de reglas divididos en apartados (fuera de git, compartidos) |

## Crear un proyecto

### Guía paso a paso (recomendada, con Claude)

1. **Prepara el material.** Ten a mano lo que vaya a usar el módulo:
   - el texto, en Notion o en PDF;
   - los mapas, como `.dd2vtt` de Dungeondraft o como imágenes;
   - el manual de reglas, si el sistema aún no está en `ModulosCustom/_referencia/`.
2. **Abre Claude Code en la carpeta del boilerplate** y, la primera vez, ejecuta `npm install`.
3. **Escribe `/nuevo-proyecto`.** Claude sigue este orden:
   1. **Plataforma, lo primero.** Lista lo instalado (`npm run -s plataforma -- --instalado`) y te pregunta la
      versión de Foundry y el sistema.
      - La base es **v13**. Con otra versión se adaptan los MDs en ese momento, y lo explica la skill
        («Otra versión de Foundry»).
      - Elegir `shadowdark` activa su capa.
   2. **Datos del módulo**: carpeta de destino, ID y título, capa `aventura`, idiomas y mundo de pruebas.
      - Con la capa `aventura` pregunta también la carpeta del material original, el compendio y los derechos.
      - Te enseña el prefijo i18n y la clase CSS calculados, por si quieres cambiarlos.
   3. **Crea el proyecto con `init`** (no toca el boilerplate).
   4. **Con tu OK**, ejecuta `npm install`, `npm run link`, `npm run -s plataforma` y `npm run verify`.
   5. **Si el sistema no es Shadowdark**, rellena `docs/sistema.md` con el modelo de datos sacado de
      `.<sistema>-src/` y te ofrece procesar el manual con `/procesar-manual`.
   6. No hace el primer commit sin preguntarte.
4. **Abre la carpeta nueva en VS Code** y empieza una sesión de Claude Code allí.
   - Cada sesión empieza comprobando la plataforma (regla 0 de su `CLAUDE.md`).
   - Si algo no coincide con lo instalado, te pregunta antes de seguir.
5. **Primeros pasos en el proyecto**:
   - `/definir-estilo` para el aspecto del módulo.
   - Con la capa aventura, `/migrar-aventura`, que dirige el resto: importa Notion, prepara el plan, crea las
     escenas con revisión por capturas, los diarios, las criaturas y las ayudas.
   - Copia el material original a la carpeta indicada.

### A mano, sin Claude

Desde la carpeta del boilerplate:

```bash
npm install                            # una vez, en el boilerplate
npm run -s plataforma -- --instalado   # versión de Foundry y sistemas instalados
npm run init -- "../La Cripta"         # pregunta lo que falte
```

Sin preguntas (es lo que usa Claude):

```bash
npm run init -- "../La Cripta" --id jt-la-cripta --titulo "JT - La Cripta" --foundry 13   --capas shadowdark,aventura --idiomas es --mundo shadodark-test --material "Material original"   --pack la-cripta --copyright "© 2024 …"
```

| Opción | Valor por defecto | Notas |
| --- | --- | --- |
| `--id` | (obligatorio) | minúsculas, números y guiones (`jt-…`) |
| `--titulo` | (obligatorio) | «JT - …» |
| `--descripcion` | el título | |
| `--autor` | Jorge Villalonga | |
| `--prefijo` | iniciales del ID (`jt-la-cripta-roja` → `JTCR`) | prefijo de las claves i18n |
| `--css` | el prefijo en minúsculas | clase CSS raíz |
| `--capas` | ninguna | `shadowdark`, `aventura` (separadas por comas) |
| `--foundry` | 13 | versión (generación) de Foundry; los MDs están escritos para v13 y con otra hay que adaptarlos |
| `--sistema` | ninguno | ID del sistema; `shadowdark` lo fija solo. Lo instalado: `npm run -s plataforma -- --instalado` |
| `--idiomas` | `es` | `es` o `es,en` |
| `--mundo` | (sin definir) | mundo de pruebas de Foundry |
| `--material`, `--pack`, `--copyright` | | solo con la capa aventura |

`init` copia los ficheros del boilerplate a la carpeta nueva (que no debe existir o estar vacía), aplica las
capas, sustituye los marcadores, pasa Prettier, crea el esqueleto del compendio y hace `git init`. **El
boilerplate no se modifica.** Después:

```bash
cd "../La Cripta"
npm install
pip install -r tools/requirements.txt   # si no lo tienes ya
npm run link        # junction en Data/modules, .foundry-src, .<sistema>-src y referencia/<nombre>
npm run -s plataforma   # module.json frente a lo instalado: debe decir «Coincide con lo instalado»
npm run verify
git add -A && git commit -m "Estructura inicial desde foundry-module-boilerplate"
```

## Capas

| Capa | Qué añade |
| --- | --- |
| **núcleo** (siempre) | Herramientas, ESLint, Prettier, VS Code, `CLAUDE.md`, docs de Foundry, decisiones, estilo, integraciones y mejoras para el boilerplate; skills de verificación, depuración, seguridad, i18n, preferencias, manuales y estilo; agente revisor |
| **sistema** (`--sistema <id>`) | Relación con el sistema en `module.json` (con la versión instalada en `compatibility.verified`), aviso si el mundo usa otro sistema, enlace `.<id>-src` y, si no es Shadowdark, `docs/sistema.md` (modelo de datos que Claude saca de `.<id>-src`) |
| **shadowdark** | Implica el sistema `shadowdark`. `docs/shadowdark.md` (modelo de datos y conversión), skill `convertir-criatura`, global `shadowdark` en ESLint, términos de reglas en el glosario, la referencia `shadowdark` en `package.json` y `tools/hoja_tokens.py` (tokens de terceros para criaturas genéricas, en `assets/tokens/` fuera de git) |
| **aventura** | El migrador: `docs/aventura.md`, `docs/glosario.md`, `docs/progreso.md`, skills `migrar-aventura`, `importar-notion`, `crear-escena`, `crear-sala` y `traducir`, `tools/mapas/`, `tools/extraer_recursos.py`, compendio `Adventure` con sus carpetas raíz, `fuentes/` y carpeta del material original fuera de git |
| **en** (`--idiomas es,en`) | `lang/en.json` además de `lang/es.json` (por defecto, solo español: `es.json` sirve también para «en») |

## Qué trae cada proyecto

```
CLAUDE.md                 guía para Claude (reglas, mapa, comandos); se mantiene viva
README.md                 presentación del módulo
module.json, package.json
scripts/                  constants.mjs (MODULE_ID, t(), log()) y main.mjs (init/ready)
styles/modulo.css         variables y componentes con el prefijo .<css>
lang/es.json              textos de la interfaz
src/packs/<pack>/         fuente YAML de los compendios (un fichero por documento)
assets/                   imágenes propias (assets/escenas/: fondos de escena)
docs/                     foundry-v13, decisiones, estilo, futuras-integraciones, para-el-boilerplate
                          (+ aventura, glosario, progreso, shadowdark o sistema según las capas)
fuentes/notion/           copia de Notion (capa aventura; versionada)
fuentes/mapas/            .dd2vtt, imágenes, escenas exportadas (fuera de git)
tools/                    link, plataforma, packs, check-json, check-babele, nuevo-id, extraer_texto_pdf.py, requirements.txt
tools/mapas/              escena.mjs, dd2vtt.mjs, lib.mjs, detectar_muros.py, vista.py (capa aventura)
.claude/                  settings.json (permisos), skills/, agents/
referencia/<nombre>/      enlaces a ../_referencia/<nombre> (fuera de git)
```

## Flujos de trabajo

### Migrar una aventura de Notion a módulo

1. Crea el proyecto con las capas `aventura` (y `shadowdark` si toca).
2. En Claude Code, en el proyecto: **«migra la aventura»** (skill `migrar-aventura`) y pásale la URL de la
   página raíz de Notion.
3. Claude importa Notion a `fuentes/notion/`, rellena `docs/aventura.md`, hace el inventario en
   `docs/progreso.md` y te enseña el plan. **Confirmas.**
4. Si no hay guía de estilo, te entrevista (`definir-estilo`). **Confirmas** con la página de muestra.
5. Trabaja solo: criaturas, objetos, tablas, diarios. Las dudas te llegan en tandas de hasta 4 preguntas.
   Te propone las **ayudas para jugadores** y crea solo las que apruebes.
6. Escenas, una a una (`crear-escena`), con tres **confirmaciones por capturas**: muros, notas y tokens.
7. Compilación (cierras el mundo) y **revisión final en Foundry**. Los ajustes, por chat o exportando la escena.
8. Para seguir otro día: **«sigue con la migración»**. Si cambias Notion: **«he actualizado Notion»**.

### Mapas y escenas

- **Con Dungeondraft**: *File → Export → Universal VTT* (`.dd2vtt`), déjalo en `fuentes/mapas/` (o adjúntalo en
  la página de Notion del mapa). Los muros, puertas y luces son exactos.
- **Solo imagen**: se detectan los muros oscuros alineados con la rejilla y se corrigen en la revisión.
- **Revisión por capturas**: `build/vistas/<escena>.png` con la rejilla etiquetada (A1 arriba a la izquierda),
  muros por colores (rojo muro, verde puerta, morado secreta, azul ventana, naranja borde), tokens, notas y luces.
  Pide cambios por casilla: «la puerta de F4 es secreta», «el orco a E5», «quita el muro a1B2».
- **Ajustes en Foundry**: ajusta la escena en el mundo, *Export Data* a `fuentes/mapas/` y pide «sincroniza la
  escena X con este fichero».
- **Notas**: solo una por sala (icono de libro). Otros tipos se preguntan antes y se añaden a
  `tools/mapas/config.json`. Las notas de diarios del GM son invisibles para los jugadores.
- **Transiciones**: escaleras y portales entre escenas o dentro de una, con regiones `teleportToken` por parejas.
- **Anillo dinámico** (v13): los actores con retrato propio y sus tokens llevan el anillo de
  `tools/mapas/config.json` (negro, sin fondo). El anillo no recorta la imagen, así que `npm run -s tokens` genera
  junto a cada retrato un `<retrato>-token.webp` circular (recorte por retrato en `config.json → tokens.recortes`,
  revisión en `build/vistas/tokens.png`) y `escena -- anillos` lo asigna al token.

### Manuales de referencia

«Procesa este manual: C:\…\manual.pdf» (skill `procesar-manual`): extrae el texto con páginas a
`../_referencia/<nombre>/texto/`, propone los apartados, los escribe citando páginas y **verifica cada dato**
contra el texto (`VERIFICACION.md`). Claude consulta después el apartado corto en lugar del manual entero. Se
enlaza en cada proyecto con `"referencias": ["<nombre>"]` en `package.json` y `npm run link`.

### Estilo del módulo

«Define el estilo» (skill `definir-estilo`): le pasas capturas (en `fuentes/estilo/`) y explicaciones; propone
paletas, tipografía y cajas; escribe `docs/estilo.md`, `styles/modulo.css` y una muestra en
`build/estilo/muestra.html`.

## Skills y agentes

| Skill | Capa | Qué hace |
| --- | --- | --- |
| `verificar` | núcleo | Lint, formato, JSON/i18n, `npm audit`, compendios, diff, pasos en Foundry; informe PASA/FALLA |
| `verificar-antes-de-terminar` | núcleo | «Pruebas antes que afirmaciones»: nada se da por hecho sin ejecutarlo |
| `depuracion-sistematica` | núcleo | Causa raíz antes de arreglar, con técnicas para Foundry (hooks, clientes, compendios) |
| `revision-seguridad` | núcleo | Revisión de seguridad del diff: XSS, queries y sockets, permisos, eval, regresiones |
| `registrar-preferencia` | núcleo | Pasa tus preferencias y correcciones a los ficheros de guía |
| `procesar-manual` | núcleo | Manual PDF → apartados verificados en `_referencia` |
| `definir-estilo` | núcleo | Entrevista de estilo → guía, CSS y muestra |
| `sincronizar-i18n` | núcleo | Claves de `lang/*.json` |
| `migrar-aventura` | aventura | Orquesta la migración completa, retomable, con puntos de confirmación |
| `importar-notion` | aventura | Notion → `fuentes/notion/` con detección de cambios y descarga de mapas |
| `crear-escena` | aventura | Escena desde `.dd2vtt` o imagen, con revisión por capturas y sincronización con Foundry |
| `crear-sala` | aventura | Diario de una localización, con enlaces y pruebas |
| `crear-ayuda` | aventura | Propone ayudas para jugadores y crea solo las aprobadas (diarios ocultos) |
| `traducir` | aventura | Traducción con glosario y dudas en tandas |
| `convertir-criatura` | shadowdark | Estadísticas de otro sistema → actor NPC de Shadowdark |
| `nuevo-proyecto` | solo boilerplate | Crea un proyecto preguntando los datos |

Agente `revisor-js-foundry`: revisión de JS (async, errores, XSS, permisos, API v13, i18n). Además, de Claude Code:
`/code-review`, `/security-review` y `/simplify`.

## Herramientas

| Comando | Qué hace |
| --- | --- |
| `npm run verify` | `lint` + `format:check` + `check:json` + `check:babele` |
| `npm run check:babele` | Traducciones de Babele en `lang/babele/<idioma>/`: una entrada por documento de `src/packs` (clave `_id`), sin claves sobrantes y con los mismos `@UUID` y `[[…]]` que el original. Guía en `docs/babele.md` |
| `npm run check:json` | JSON válido, idiomas (y mismas claves en es/en), claves i18n usadas, rutas del manifiesto y **todas las referencias**: `@UUID` de `lang` y de los compendios, destinos de teletransporte, `documentUuid` de tablas y `entryId`/`pageId`/`actorId` de notas y tokens |
| `npm run packs:build` / `packs:extract` | YAML ↔ LevelDB (los Adventure se ensamblan desde un fichero por documento y se validan los `_id`) |
| `npm run -s plataforma [-- --instalado]` | Foundry y sistema de `module.json` frente a lo instalado (regla 0) |
| `npm run -s id -- 5` | IDs nuevos de Foundry |
| `npm run link` / `unlink` | Junctions de desarrollo y referencias |
| `python tools/extraer_texto_pdf.py <pdf> <txt> [--ocr] [--modo texto]` | Texto de un PDF con `===== PAGE n =====`; `--ocr` para PDF de solo imagen (Tesseract), `--modo texto` si salen palabras partidas o columnas mezcladas |
| `python tools/extraer_recursos.py` | Imágenes de un PDF a `assets/aventura/` (aventura) |
| `npm run -s escena -- …` | `info`, `nueva`, `dd2vtt`, `muros`, `muro añadir/tipo/borrar`, `token`, `nota [--tipo]`, `transicion`, `anillos`, `mover`, `borrar`, `sincronizar` (aventura) |
| `npm run -s cobertura [-- --estricto]` | Inventario de `docs/progreso.md` frente al compendio: lo que falta, salas sin nota, escenas sin muros, marcas pendientes (aventura) |
| `python tools/mapas/detectar_muros.py` | Muros desde una imagen (aventura) |
| `python tools/hoja_tokens.py "skeleton_*"` | Hoja de contactos de tokens candidatos para criaturas genéricas (shadowdark) |
| `npm run -s vista -- <clave>` | Captura de revisión (`--zona B2:H9`, `--ids`, `--capas`) (aventura) |
| `npm run -s tokens [-- --solo <retrato>]` | Tokens circulares para el anillo desde los retratos de los actores, con hoja de revisión `build/vistas/tokens.png` (aventura) |

## Documentación viva

Los ficheros de guía (`CLAUDE.md`, `docs/*.md`, las `SKILL.md`) **se actualizan mientras se trabaja**: cada
preferencia, corrección o criterio nuevo que des queda escrito en el sitio donde Claude lo leerá la próxima vez
(regla 3 de `CLAUDE.md` y skill `registrar-preferencia`). Lo que sirva para otros módulos se apunta en
`docs/para-el-boilerplate.md` del proyecto, y de ahí se sube aquí (ver [Mantenimiento](#mantenimiento)).

## Cómo está hecho el boilerplate

- **Plantillas de raíz**: `README.md` y `CLAUDE.md` de la raíz describen el boilerplate; los de los proyectos
  están en `tools/plantillas/` e `init` los pone en su sitio.
- **Marcadores**: `__MODULE_ID__`, `__MODULE_TITLE__`, `__DESCRIPCION__`, `__AUTOR__`, `__PREFIJO__`, `__CSS__`,
  `__SISTEMA__`, `__MUNDO_PRUEBAS__`, `__MATERIAL__`, `__PACK__`, `__COPYRIGHT__` y `__FECHA__`. Son JSON, JS y
  CSS válidos, así que el boilerplate pasa `npm run verify` tal cual. `init` avisa si queda alguno.
- **Bloques de capa**: una línea que contiene `capa:` seguido del nombre abre un bloque y otra con `/capa:` y el
  nombre lo cierra, en cualquier sintaxis de comentario (`//`, `#`, `<!-- -->`). Se conserva si la capa está
  activa; los bloques `sin-<capa>` se conservan si no lo está. Las líneas de los marcadores se borran. Usa líneas
  completas: no partas frases entre bloques.
- **Ficheros de capa**: `FICHEROS_DE_CAPA` en `tools/init.mjs`. Si añades un fichero que solo tiene sentido con
  una capa, añádelo allí.
- **JSON**: `module.json`, `package.json`, `lang/*.json` y `.claude/settings.json` se ajustan desde código.

## Mantenimiento

- Lo reutilizable que se aprenda en un proyecto se sube aquí: revisa su `docs/para-el-boilerplate.md`, aplica
  los cambios aprobados y márcalos ✅ allí.
- Los proyectos ya creados **no se actualizan solos**: si un cambio del boilerplate interesa a un proyecto
  existente, se aplica a mano (o pide a Claude que compare los ficheros).
- Antes de dar por buena una modificación: `npm run verify` aquí y prueba `init` con varias combinaciones de
  capas en una carpeta temporal, con `npm run verify` dentro de cada resultado (ver `CLAUDE.md`).

## Skills de terceros y licencias

| Skill | Origen | Licencia |
| --- | --- | --- |
| `verificar-antes-de-terminar` | obra/superpowers `verification-before-completion` (commit 22f0b46) | MIT, © 2025 Jesse Vincent |
| `depuracion-sistematica` | obra/superpowers `systematic-debugging` (commit 22f0b46) | MIT, © 2025 Jesse Vincent |
| `revision-seguridad` | trailofbits/skills `differential-review` (commit 149d7b2) | CC BY-SA 4.0, © Trail of Bits; la adaptación conserva la licencia |
| `verificar`, `sincronizar-i18n`, `revisor-js-foundry` | Ideas de affaan-m/ECC | MIT |

Cada una lleva el origen en su `metadata` y la licencia original en `LICENCIA-ORIGINAL.txt`. Se revisaron
antes de incluirlas (solo instrucciones, sin scripts). Se descartó `supply-chain-risk-auditor` (Trail of Bits):
unas 5.600 líneas de Python que necesitan `uv`; en su lugar, `/verificar` ejecuta `npm audit`.

## Problemas frecuentes

| Síntoma | Causa y solución |
| --- | --- |
| `packs:build` falla con «bloqueado» | Foundry tiene el compendio abierto: sal del mundo y repite |
| npm avisa de `install-scripts` de `classic-level` | npm bloquea sus scripts de instalación; usa los binarios precompilados y funciona igual |
| Los cambios de `module.json` no se ven | Vuelve al menú de configuración y entra de nuevo en el mundo |
| `npm run link` dice que algo ya existe | No lo toca: borra o mueve el enlace antiguo a mano si procede |
| La vista sale sin mapa | La imagen de fondo no está en el proyecto (p. ej. `assets/aventura/` sin extraer) |
| La detección de muros marca medio mapa | Fondo oscuro: baja `--umbral`, o mejor, exporta el `.dd2vtt` |
| Muros desplazados en Foundry | Se editaron coordenadas a mano sin el relleno: usa siempre `escena.mjs` |

## Decisiones

- **2026-11-26** · Repositorio `ModulosCustom/foundry-module-boilerplate`, git solo local (rama `main`).
- **2026-12-05** · Publicado en GitHub como `jorgetyra/jt-foundry-module-boilerplate` (público; solo el propietario
  escribe y acepta PR). Commits con el email noreply de GitHub. Las skills adaptadas se publican con su
  `LICENCIA-ORIGINAL.txt` (MIT y CC BY-SA lo exigen); el material comercial sigue fuera de git.
- **2026-12-05** · `main` protegida en GitHub, también para el propietario: todo cambio entra por PR (sin
  aprobaciones obligatorias, para poder fusionar los propios), historial lineal, conversaciones resueltas, sin
  force push ni borrado. Para trabajar: rama → `git push -u origin <rama>` → `gh pr create` → fusionar en GitHub.
- **2026-11-26** · Núcleo genérico de Foundry v13 más capas opcionales (`shadowdark`, `aventura`, `en`).
- **2026-11-26** · `npm run init` copia a una carpeta nueva en lugar de modificar el boilerplate.
- **2026-11-26** · Skills de terceros copiadas, revisadas y adaptadas (no se instalan con `npx skills`).
- **2026-11-26** · Idioma: `init` pregunta; por defecto, solo español con `es.json` también para «en».
- **2026-11-26** · Código de partida mínimo: `constants.mjs` y `main.mjs`; los patrones están en `docs/foundry-v13.md`.
- **2026-11-27** · README y CLAUDE.md de la raíz describen el boilerplate; las plantillas de proyecto, en
  `tools/plantillas/`.
- **2026-11-27** · Documentación viva: regla en `CLAUDE.md`, skill `registrar-preferencia` y
  `docs/para-el-boilerplate.md`.
- **2026-11-27** · Referencias de manuales generalizadas: `../_referencia/<nombre>/{texto,reglas}`, declaradas en
  `package.json → referencias` y enlazadas como `referencia/<nombre>`; skill `procesar-manual` con verificación de
  cada dato.
- **2026-11-27** · Notion con el conector de Claude (solo lectura), copia versionada en `fuentes/notion/`.
- **2026-11-27** · Mapas: `.dd2vtt` de Dungeondraft (exacto) o imagen con detección de muros (Pillow + NumPy);
  revisión con capturas generadas (`vista.py`) y final en Foundry; ajustes por chat o exportando la escena de
  Foundry (`escena.mjs sincronizar`).
- **2026-11-27** · Trabajo autónomo con `migrar-aventura` y `docs/progreso.md`; dudas en tandas y puntos de
  confirmación fijos.
- **2026-11-27** · `check:json` valida todas las referencias de los compendios; `cobertura` cruza el inventario con
  el compendio.
- **2026-11-27** · Notas de mapa: solo «sala» por defecto, otros tipos con aprobación (`tools/mapas/config.json`).
  Transiciones con regiones `teleportToken`. Anillo dinámico negro sin fondo en actores con retrato.
- **2026-11-27** · Ayudas para jugadores: se proponen y solo se crean las aprobadas; un diario oculto por ayuda.
- **2026-11-27** · Plataforma primero: `nuevo-proyecto` pregunta antes que nada la versión de Foundry y el sistema
  (ofreciendo lo instalado) y cada proyecto lo comprueba al empezar (regla 0, `npm run -s plataforma`). Base v13: con
  otra versión se adaptan los MDs en ese momento. Sistemas sin doc propio: `docs/sistema.md` desde `.<id>-src`.
- **2026-11-27** · Criaturas genéricas sin imagen (shadowdark): token de la colección de Shadowdark, siempre
  preguntando antes (con opción «Ninguno»); en `assets/tokens/` fuera de git, sin anillo dinámico.
- **2026-11-27** · El anillo dinámico no recorta la imagen: `tools/mapas/tokens.py` genera `<retrato>-token.webp`
  circular (recorte por retrato en `config.json`, revisión con capturas) y `escena -- anillos` solo pone anillo a
  los actores que lo tienen.
- **2026-12-09** · `CLAUDE.md` sin lista de skills ni comandos estándar (`lint`, `format`, `npm audit`): Claude ya
  ve las skills y lee `package.json`; así se ahorra contexto en cada sesión.
- **2026-11-27** · Auditoría de instrucciones: las skills adaptadas de superpowers (`verificar-antes-de-terminar`,
  `depuracion-sistematica`) mantienen sus reglas en tono normal, con el motivo, sin mayúsculas ni listas de
  excusas; la anidación máxima del código es de 3 niveles también en el revisor.
