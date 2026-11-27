# Patrones de vulnerabilidad en módulos de Foundry VTT

Adaptado del catálogo de patrones de trailofbits/skills differential-review (CC BY-SA 4.0), reescrito para
Foundry VTT v13. Cada patrón: qué buscar, por qué es peligroso y cómo se arregla.

## 1. XSS al pintar HTML

**Buscar**: `innerHTML`, `outerHTML`, `insertAdjacentHTML`, `{{{ … }}}` en `.hbs`, `content:` de
`ChatMessage.create` o de `DialogV2` construidos con plantillas literales que incluyen nombres de documentos,
flags, ajustes, texto del chat o datos de queries.

**Por qué**: un jugador puede llamar a su actor `<img src=x onerror="…">`. Si el GM pinta ese nombre sin
escapar, el código se ejecuta **con los permisos del GM**.

**Arreglo**: `foundry.utils.escapeHTML(texto)` para texto plano; `{{ }}` (no `{{{ }}}`) en Handlebars;
`TextEditor.implementation.enrichHTML` solo para contenido que sí debe ser HTML enriquecido (y sabiendo que lo
escribe alguien de confianza); `textContent` en lugar de `innerHTML` al crear nodos.

## 2. Query o socket que confía en el emisor

**Buscar**: `CONFIG.queries[…] = async (data) => …` y `game.socket.on("module.<id>", …)` que modifican
documentos, ajustes o tiran dados con `data` sin validar.

**Por qué**: cualquier cliente puede enviar cualquier `data`. La query **no recibe quién la envía**: si se fía de
`data.userId`, un jugador puede hacerse pasar por otro.

**Arreglo**: valida tipo, rango y existencia de todo (`Number.isInteger(n) && n >= 0 && n <= MAX`,
`game.actors.get(id)`); limita la acción a lo mínimo; si importa quién lo pide, comprueba que el documento
afectado pertenece a ese usuario (`actor.testUserPermission(user, "OWNER")`) y no aceptes nunca un «hazlo como
GM» genérico.

## 3. Comprobación de permisos solo en el cliente

**Buscar**: `if (!game.user.isGM) return;` como única protección antes de pedir al GM una acción privilegiada, o
API públicas (`game.modules.get(id).api.x`) que hacen cosas de GM.

**Por qué**: el jugador controla su cliente y puede llamar directamente a la query o a la API.

**Arreglo**: la comprobación va en quien ejecuta (el GM, al recibir la query). En el cliente del jugador la
comprobación solo sirve para la interfaz.

## 4. Ejecución de código dinámico

**Buscar**: `eval`, `new Function`, `setTimeout("…")`, `Macro.create({ command: … })` o `executeScript` con
texto que no es constante, `import()` de rutas variables.

**Por qué**: si el texto viene de un flag, un ajuste o un mensaje, quien lo escribe ejecuta código en el cliente
de quien lo lee.

**Arreglo**: tablas de acciones con nombre (`ACCIONES[nombre]?.()`), nunca código como dato.

## 5. Lógica que se ejecuta en todos los clientes

**Buscar**: hooks (`updateActor`, `createChatMessage`, `updateWorldTime`…) que modifican documentos sin
`if (!game.users.activeGM?.isSelf) return;`.

**Por qué**: con N clientes conectados la acción ocurre N veces (duplicados, carreras, bucles de actualización)
o falla por permisos en los jugadores.

**Arreglo**: que solo actúe el GM activo; en los demás, solo efectos visuales locales.

## 6. Bucles de actualización y denegación de servicio

**Buscar**: un hook `updateX` que vuelve a hacer `update` del mismo documento; bucles sobre colecciones que
llaman a `update` uno a uno; datos de queries que controlan el tamaño de un bucle.

**Por qué**: un jugador (o un error) puede bloquear el mundo para todos.

**Arreglo**: guarda de reentrada (comprueba si el valor ya es el deseado), actualizaciones en lote
(`updateEmbeddedDocuments`, `Document.updateDocuments`) y límites a lo que llega por query.

## 7. Peticiones externas y privacidad

**Buscar**: `fetch`, `XMLHttpRequest`, `<img src="https://…">` o `<script>` de dominios externos.

**Por qué**: filtran la IP de los jugadores y datos del mundo a terceros, y meten contenido que el módulo no
controla.

**Arreglo**: recursos locales dentro de `modules/<id>/`; si hace falta una petición externa, se pregunta antes
(regla de CLAUDE.md) y se documenta.

## 8. Rutas y ficheros

**Buscar**: rutas construidas con datos variables (`modules/${id}/${nombre}`), `FilePicker.upload`, rutas con
barra inicial.

**Por qué**: con `..` se puede apuntar fuera de la carpeta del módulo; las subidas escriben en el servidor.

**Arreglo**: lista cerrada de nombres o validación con una expresión regular estricta (`/^[a-z0-9-]+$/`).

## 9. Regresiones de seguridad

**Buscar**: líneas borradas que escapaban, validaban o comprobaban permisos.
```bash
git diff <base>..<head> | grep -E '^-.*(escapeHTML|isGM|activeGM|testUserPermission|Number\.isInteger|throw)'
git log -S "escapeHTML" --oneline
```
**Por qué**: quitar una validación que se puso para arreglar un fallo lo reabre.

## 10. Errores tragados

**Buscar**: `catch {}` vacío o `catch (e) { return; }` alrededor de validaciones o permisos.

**Por qué**: un fallo de validación silenciado se convierte en «seguir como si nada».

**Arreglo**: `console.error` con el detalle, `ui.notifications.error` con un mensaje claro y no continuar.

## Comandos rápidos

```bash
grep -rnE "innerHTML|insertAdjacentHTML|outerHTML" scripts
grep -rn "{{{" templates
grep -rnE "eval\(|new Function|executeScript" scripts
grep -rnE "CONFIG\.queries|game\.socket" scripts
grep -rnE "fetch\(|XMLHttpRequest|https?://" scripts templates
grep -rnE "catch \{\s*\}|catch \([^)]*\) \{\s*\}" scripts
```
