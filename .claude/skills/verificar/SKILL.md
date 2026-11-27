---
name: verificar
description: Bucle de verificación del módulo de Foundry (lint, formato, JSON/i18n/manifiesto, dependencias, compilación de packs si los hay, revisión del diff) con informe PASA/FALLA y pasos de prueba en Foundry. Úsala al terminar una funcionalidad o un cambio de contenido, antes de un commit, o cuando el usuario pida verificar.
metadata:
  adaptado-de: ECC verification-loop (affaan-m/ECC, MIT)
---

# Verificar

Ejecuta las fases en orden. Si una fase bloqueante falla, para, informa y propón el arreglo (no lo apliques sin
avisar si no es trivial). Aplica la skill `verificar-antes-de-terminar`: cada PASA sale de una salida que has
leído en este turno.

Si `node` no está en el PATH de Bash: `export PATH="/c/Program Files/nodejs:$PATH"`.

## Fase 1: Lint (bloqueante)
```bash
npm run -s lint 2>&1 | sed -n '1,40p'
```

## Fase 2: Formato
```bash
npm run -s format:check 2>&1 | sed -n '1,20p'
```
Si falla, puedes ejecutar `npm run format` (es reversible) y decirlo.

## Fase 3: JSON, i18n y manifiesto (bloqueante)
```bash
npm run -s check:json
```

## Fase 4: Dependencias (solo si cambian `package.json` o `package-lock.json`, o una vez por sesión de trabajo)
```bash
npm audit --omit=optional 2>&1 | tail -n 15
```
Las dependencias son solo de desarrollo (no llegan a Foundry), así que un aviso no bloquea: informa de la
gravedad y de si `npm audit fix` lo resuelve sin cambios de versión mayor. **No ejecutes `npm audit fix --force`
ni añadas dependencias sin preguntar.** Si se ha añadido una dependencia nueva, revisa también que no tenga
scripts de instalación inesperados: `npm query ":attr(scripts, [postinstall])"`.

## Fase 5: Compendios (solo si hay cambios en `src/packs/`)
- Comprueba que cada documento YAML nuevo tiene `_id` (16 caracteres alfanuméricos) y que no se ha cambiado
  ningún `_id` existente (`git diff src/packs | grep '^[-+]_id'`).
- Avisa al usuario de que **cierre el mundo de Foundry** antes de compilar y, con su OK, ejecuta
  `npm run packs:build`.

<!-- capa:aventura -->
## Fase 5b: Cobertura (solo con cambios de contenido)
```bash
npm run -s cobertura
```
Informa de lo que falta del inventario, salas sin nota de mapa, escenas sin muros y marcas pendientes.

<!-- /capa:aventura -->
## Fase 6: Revisión del diff
```bash
git status --short
git diff --stat
```
Para cada fichero cambiado, busca cambios no intencionados, `console.log` de depuración, textos visibles sin
pasar por i18n, términos que no estén en `docs/glosario.md` (si existe) y decisiones que no estén en
`docs/decisiones.md`. Si hay JS no trivial, lanza el agente `revisor-js-foundry`. Si el cambio toca HTML
generado, queries, sockets, permisos o datos de usuario, propón `/revision-seguridad`.

## Fase 7: Prueba en Foundry (manual)
No se puede automatizar. Redacta pasos concretos para el usuario: qué mundo abrir (el de pruebas de
`CLAUDE.md`), qué recargar (F5; para cambios en `module.json`, volver al menú de configuración), qué pulsar y qué
debería verse, incluida la consola (F12) sin errores del módulo.

## Informe

```
VERIFICACIÓN
============
Lint:          PASA/FALLA (n errores, n avisos)
Formato:       PASA/FALLA
JSON/i18n:     PASA/FALLA (incluye enlaces y referencias de los compendios)
Dependencias:  PASA/AVISOS (n)/NO APLICA
Compendios:    PASA/FALLA/NO APLICA
Diff:          n ficheros
Foundry:       PENDIENTE (pasos abajo) / VERIFICADO POR EL USUARIO

Problemas:
1. …
Pasos de prueba en Foundry:
1. …
```
No escribas «verificado» para nada que no hayas ejecutado.
