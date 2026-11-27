---
name: sincronizar-i18n
description: Añade o revisa claves de interfaz en lang/*.json, con el prefijo del módulo y la terminología del glosario. Úsala al añadir textos de interfaz (botones, avisos, ajustes, ventanas).
metadata:
  adaptado-de: ECC i18n-sync (affaan-m/ECC, MIT)
---

# Sincronizar i18n

<!-- capa:sin-en -->
Alcance: solo `lang/es.json`. El módulo es **solo en español**: `module.json` declara también el idioma inglés
apuntando a `lang/es.json` (no hay `en.json`).
<!-- /capa:sin-en -->
<!-- capa:en -->
Alcance: `lang/es.json` y `lang/en.json`, que deben tener **las mismas claves** (`check:json` lo comprueba). Cada
clave nueva se añade a los dos a la vez.
<!-- /capa:en -->
El contenido de juego (diarios, fichas) **no** va aquí; va en los compendios.

1. **Lista de trabajo**: `npm run -s check:json` informa de las claves que se usan y no existen.
2. **Contexto**: para cada clave, busca dónde se usa (`grep -rn "__PREFIJO__.X" scripts templates`) y decide su
   tono: botón (infinitivo corto: «Tirar dado»), aviso, título de ventana o ayuda de un ajuste.
3. **Estructura**: claves anidadas en PascalCase bajo `__PREFIJO__` y agrupadas por funcionalidad
   (`__PREFIJO__.Panel.Titulo`, `__PREFIJO__.Ajustes.X.Nombre`/`.Pista`). Respeta los marcadores `{nombre}` de
   `game.i18n.format`.
4. **Terminología**: la de `docs/glosario.md` si existe. Si un término no está o es ❓, pregunta (regla de
   CLAUDE.md).
5. **Edición**: usa Edit sobre los JSON, sin reescribir el fichero entero con comandos de shell, y conserva las
   claves que no tocas.
6. **Validación**: `npm run -s check:json` y `npm run -s format:check`.
7. **Informe**: claves añadidas o cambiadas y decisiones de terminología.
