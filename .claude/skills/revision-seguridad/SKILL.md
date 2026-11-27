---
name: revision-seguridad
description: Revisión de seguridad de un diff, commit o rama de un módulo de Foundry VTT (XSS al pintar HTML, permisos de jugador frente a GM, queries y sockets sin validar, eval, peticiones externas, regresiones de código de seguridad borrado). Clasifica el riesgo por fichero, usa git blame e historial, mide el radio de impacto y construye escenarios de ataque concretos. Úsala antes de un commit que toque HTML generado, queries, sockets, permisos, macros o datos de usuario, o cuando se pida una revisión de seguridad.
allowed-tools: Read Grep Glob Bash
metadata:
  adaptado-de: "trailofbits/skills differential-review (commit 149d7b2), © Trail of Bits, CC BY-SA 4.0 (https://creativecommons.org/licenses/by-sa/4.0/). Ver LICENCIA-ORIGINAL.txt. Cambios: traducida, resumida y reorientada de contratos inteligentes a módulos de Foundry VTT v13; informe en el chat en lugar de en un fichero. Esta adaptación se distribuye con la misma licencia."
---

# Revisión de seguridad del diff

Revisión de seguridad centrada en los **cambios** (diff, commit o rama). No reescribe código: informa.
Complementa al agente `revisor-js-foundry` (revisión general) y a `/security-review` de Claude Code.

## Principios

1. **Primero el riesgo**: concéntrate en lo que cruza una frontera de confianza (datos de jugadores, queries,
   sockets, HTML, peticiones externas), no en el tamaño del cambio.
2. **Con pruebas**: cada hallazgo lleva fichero:línea, el commit si viene al caso y un escenario de ataque
   concreto. Nada de hallazgos genéricos.
3. **Honesta**: di qué has revisado y qué no, y con qué confianza.

## El modelo de amenaza de Foundry

- **Un jugador conectado puede ejecutar cualquier JavaScript en su navegador** (consola F12, macros). Una
  comprobación hecha en el cliente del jugador (`if (game.user.isGM)`) **no es seguridad**: es comodidad. La
  seguridad real está en los permisos de documentos que aplica el servidor y en **lo que valida el GM** antes de
  actuar por cuenta de otro.
- Todo lo que el GM ejecuta con datos que vienen de un jugador (query, socket, flag, nombre de documento, mensaje
  de chat) es la frontera crítica: el GM tiene permisos totales.
- **XSS en el cliente del GM = el atacante actúa como GM** (puede borrar el mundo, cambiar permisos, leer todo).
- El contenido de compendios propios es de confianza; lo que escriben los jugadores (nombres, biografías, chat,
  notas) no lo es.

## Flujo

### Fase 0: triaje
```bash
git diff <base>..<head> --stat        # o git diff --staged / git diff para cambios sin commit
git log <base>..<head> --oneline
git diff <base>..<head> --name-only
```
Clasifica cada fichero cambiado:

| Riesgo | Disparadores en un módulo de Foundry |
| --- | --- |
| ALTO | Handlers de `CONFIG.queries` o `game.socket.on`; `innerHTML`, `insertAdjacentHTML`, `{{{ }}}` en plantillas o `content` de `ChatMessage`/`DialogV2` con datos variables; `eval`, `new Function`, `Macro#execute` o `executeScript` con datos variables; `fetch`/`XMLHttpRequest`; rutas de ficheros o `FilePicker`; validación o comprobaciones de permiso **eliminadas**; cambios de `ownership` o de `module.json` (`socket`, `packs.ownership`) |
| MEDIO | Lógica que modifica documentos compartidos; ajustes `world`; hooks que se ejecutan en todos los clientes; nuevas API públicas en `game.modules.get(id).api`; enriquecimiento de texto (`enrichHTML`) con contenido de jugadores |
| BAJO | Comentarios, CSS, textos de `lang`, contenido de compendios propio, herramientas de `tools/` que solo corren en local |

Tamaño: los módulos suelen ser pequeños (<20 ficheros de código): lee **todas** las dependencias de los
ficheros de riesgo ALTO.

### Fase 1: análisis del código cambiado
Para cada fichero de riesgo ALTO o MEDIO:
1. Lee las dos versiones (antes y después) y cada región cambiada: ANTES / DESPUÉS / CAMBIO DE COMPORTAMIENTO /
   IMPLICACIÓN DE SEGURIDAD.
2. **Código borrado**: ¿por qué existía?
   ```bash
   git log -S "<código borrado>" --oneline
   git blame <base> -- <fichero> | grep "<patrón>"
   ```
   Si se añadió en un commit de «arreglo», «seguridad» o «validación» → CRÍTICO hasta que se demuestre lo
   contrario. Si se añadió hace poco y ya se quita → ALTO.
3. **Regresiones**: ¿se vuelve a meter algo que se quitó por seguridad? (`git log -S "<código añadido>" -p`).
4. Micro-análisis adversario: ¿qué ataque impedía lo borrado? ¿Qué superficie nueva abre lo añadido? ¿Se puede
   saltar la lógica modificada? ¿Las comprobaciones son más débiles? ¿Faltan casos límite (null, tipos
   inesperados, arrays enormes, IDs de otro mundo)?

### Fase 2: cobertura de pruebas
Los módulos no suelen tener tests automáticos. Para cada cambio de riesgo ALTO, comprueba si hay **pasos de
prueba en Foundry** que lo cubran (en la entrega o en `/verificar`). Lógica nueva de riesgo MEDIO sin forma de
probarla → sube a ALTO.

### Fase 3: radio de impacto
```bash
grep -rn "nombreFuncion(" scripts | wc -l
```
1-5 llamadas: BAJO · 6-20: MEDIO · más: ALTO. Un hook o una query afectan a **todos los clientes**: trátalos
como radio ALTO.

### Fase 4: contexto profundo (solo riesgo ALTO)
Traza el flujo completo de cada función de riesgo ALTO: quién la llama, qué datos entran (¿de qué cliente?),
qué lee y qué escribe, qué invariantes deben cumplirse siempre (por ejemplo, «solo el GM cambia este ajuste»,
«el valor está entre 0 y N») y si el cambio los mantiene. Usa `.foundry-src/client` para confirmar qué
comprueba el servidor y qué no.

### Fase 5: escenario de ataque (riesgo ALTO)
Para cada sospecha, escribe el escenario completo o descártala:
```
ESCENARIO: objetivo del atacante
ATACANTE: jugador conectado / contenido importado / módulo de terceros
PRECONDICIONES: estado necesario
PASOS: 1. acción concreta (p. ej. renombra su actor a <img src=x onerror=…>)  2. …  3. …
POR QUÉ FUNCIONA: fichero:línea del cambio
IMPACTO: qué consigue (actuar como GM, borrar documentos, bloquear el mundo…) y gravedad
EXPLOTABILIDAD: trivial / requiere condiciones / teórica
```
Consulta `patrones-foundry.md` para los patrones típicos.

### Fase 6: informe (en el chat)
```
REVISIÓN DE SEGURIDAD
Alcance: <base>..<head> · n ficheros (n ALTO, n MEDIO, n BAJO)
Veredicto: SIN HALLAZGOS | CON AVISOS | BLOQUEANTE
Confianza: alta/media/baja (y qué no se ha revisado)

[CRÍTICO|ALTO|MEDIO|BAJO] fichero:línea: título
  Escenario: …
  Arreglo: … (concreto: escapeHTML, validar tipo y rango, comprobar data.userId contra el propietario…)

Código de seguridad borrado: … (o «ninguno»)
Radio de impacto: …
Pruebas en Foundry recomendadas: …
```
BLOQUEANTE = algún CRÍTICO o ALTO explotable. Si el usuario quiere guardar el informe, propón
`docs/revisiones/AAAA-MM-DD-<tema>.md`.

## Excusas que no valen

| Excusa | Realidad | Acción |
| --- | --- | --- |
| «Es un cambio pequeño» | Una línea de `innerHTML` basta | Clasifica por riesgo, no por tamaño |
| «Solo lo usa el GM» | Los jugadores pueden llamar a cualquier query o API pública | Comprueba qué valida el receptor |
| «Ya compruebo `isGM` en el cliente» | El jugador controla su cliente | La comprobación debe estar en quien ejecuta |
| «Es solo un refactor» | Los refactors rompen invariantes | Analízalo como ALTO hasta demostrar lo contrario |
| «El historial lleva mucho tiempo» | El historial revela regresiones | No te saltes la fase 1 |

## Cuándo NO usarla

Cambios solo de documentación, formato, CSS o textos de `lang`, o contenido nuevo de compendios sin código: usa
`/verificar`.
