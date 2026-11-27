---
name: depuracion-sistematica
description: Úsala ante cualquier fallo, error de consola, aviso de Foundry, compilación de packs que falla o comportamiento inesperado del módulo, ANTES de proponer un arreglo. Obliga a encontrar la causa raíz (reproducir, reunir pruebas, una hipótesis cada vez) en lugar de probar cambios a ciegas.
metadata:
  adaptado-de: "obra/superpowers systematic-debugging, root-cause-tracing y defense-in-depth (commit 22f0b46), © 2025 Jesse Vincent, MIT. Ver LICENCIA-ORIGINAL.txt. Traducida, resumida y adaptada a módulos de Foundry VTT v13."
---

# Depuración sistemática

**Principio:** busca la causa antes de arreglar: un arreglo sobre el síntoma suele esconder el fallo o moverlo
a otro sitio. Si la causa está a la vista en el error (una errata, un nombre mal escrito), léela y arréglala;
el proceso completo es para lo que no se entiende a la primera y, siempre, cuando un arreglo ya ha fallado.

## Fase 1: causa raíz

1. **Lee el error entero**: el mensaje, la traza completa y el fichero y la línea. En Foundry, la consola del
   navegador (F12) y, si falla al arrancar, el registro del servidor. Pide al usuario que copie el texto exacto
   si no lo tienes.
2. **Reprodúcelo**: pasos exactos, en qué mundo y con qué usuario (**GM o jugador**: muchos fallos solo ocurren en
   uno de los dos), con qué escena activa y con qué módulos activos. Si no se reproduce siempre, reúne más
   datos; no adivines.
3. **Mira qué ha cambiado**: `git diff`, `git log -5 --stat`, dependencias, `module.json` (¿se volvió a entrar en
   el mundo tras cambiarlo?), versión de Foundry o del sistema, módulos nuevos activados.
4. **Reúne pruebas en cada frontera** del flujo, antes de tocar nada:
   - **Hooks**: `CONFIG.debug.hooks = true` en la consola muestra cada hook y sus argumentos; comprueba que el
     tuyo se dispara y con qué datos. Recuerda que `Hooks.on` no espera a las promesas.
   - **Documentos y flags**: inspecciona el estado real (`game.actors.getName("…").toObject()`,
     `doc.getFlag(MODULE_ID, …)`, `game.settings.get(MODULE_ID, …)`), no el que supones.
   - **Cliente**: ¿el código se ejecuta en el cliente correcto? (`game.user.isGM`,
     `game.users.activeGM?.isSelf`). Las queries se ejecutan en el GM, no en quien las envía.
   - **Conflictos**: prueba con solo este módulo (y el sistema) activo para descartar interferencias.
   - **Compendios**: si `packs:build` falla, lee el error de validación; si «no se ve» un cambio, comprueba que
     el mundo estaba cerrado al compilar y que se ha vuelto a importar la aventura.
   Instrumenta una vez con `log()` (de `constants.mjs`) en cada frontera, mira **dónde** se rompe y quita los
   registros al terminar.
5. **Rastrea hacia atrás**: si el error salta en lo profundo de la pila, pregunta «¿quién ha llamado a esto con
   este valor?» y sube hasta el origen del dato malo. Si hace falta, registra
   `console.error("DEBUG", { valor, stack: new Error().stack })` justo antes de la operación que falla.
   **Arregla en el origen, no donde se manifiesta.**

## Fase 2: patrones

1. Busca código parecido que **sí** funcione en el proyecto, en el sistema (`.<sistema>-src/`) o en Foundry
   (`.foundry-src/client`).
2. Si sigues un patrón de referencia (`docs/foundry-v13.md`, un módulo que lo hace bien), léelo **entero**.
3. Enumera todas las diferencias entre lo que funciona y lo que no, por pequeñas que sean.
4. Comprueba la API real con grep en `.foundry-src`: firmas de v13, nombres de hooks (`renderChatMessageHTML`,
   no `renderChatMessage`), objetos que antes eran arrays (`getSceneControlButtons`).

## Fase 3: hipótesis y prueba

1. Formula **una** hipótesis por escrito: «creo que X es la causa porque Y».
2. Pruébala con el **cambio mínimo**, una variable cada vez.
3. ¿Se confirma? Pasa a la fase 4. ¿No? Formula una hipótesis nueva; no amontones arreglos.
4. Si no entiendes algo, dilo y pregunta o investiga más. No finjas.

## Fase 4: arreglo

1. Define cómo vas a comprobar el arreglo: los pasos que reproducen el fallo (en Foundry, pasos concretos para
   el usuario) o, si es lógica pura de `tools/`, un script de prueba con Node.
2. **Un solo cambio** que ataque la causa. Nada de «ya que estoy» ni refactors de paso.
3. Verifica con la skill `verificar-antes-de-terminar`: `npm run verify` y, para lo que dependa de Foundry, los
   pasos de reproducción marcados como «pendiente de probar en Foundry».
4. **Defensa en profundidad** cuando la causa fue un dato inválido: valida en la entrada (datos de queries,
   sockets, flags o del usuario), en la lógica y, si procede, con una guarda de entorno (`game.user.isGM`), para
   que el fallo sea imposible y no solo improbable.
5. **Si fallan 3 arreglos seguidos, PARA.** Cada arreglo que destapa otro problema en otro sitio indica un
   problema de diseño. No intentes el cuarto: plantéale al usuario si hay que replantear el enfoque.

## Señales de que te lo estás saltando: vuelve a la fase 1

- «Un arreglo rápido y luego investigo».
- «Pruebo a cambiar X a ver si va».
- «Cambio varias cosas a la vez y pruebo».
- «Seguramente es X, lo arreglo».
- Proponer soluciones sin haber seguido el flujo del dato.
- «Un intento más» cuando ya van dos.
- El usuario pregunta «¿pero eso no está pasando?», «deja de adivinar» o «¿estamos atascados?».

## Si no hay causa raíz

Si la investigación demuestra que es algo del entorno, de temporización o externo (otro módulo, el servidor):
documenta lo que has investigado, maneja el caso (mensaje claro con `ui.notifications`, reintento o
espera) y deja un registro útil para la próxima vez. Pero casi siempre «no hay causa» significa que la
investigación está incompleta.
