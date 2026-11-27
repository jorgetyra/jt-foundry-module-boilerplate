---
name: verificar-antes-de-terminar
description: Úsala siempre que vayas a afirmar que algo está hecho, arreglado, funciona o pasa (antes de un commit, de cerrar una tarea, de pasar a la siguiente o de dar por bueno el informe de un subagente). Exige ejecutar el comando que lo demuestra y leer su salida antes de decirlo. Pruebas antes que afirmaciones.
metadata:
  adaptado-de: "obra/superpowers verification-before-completion (commit 22f0b46), © 2025 Jesse Vincent, MIT. Ver LICENCIA-ORIGINAL.txt. Traducida y adaptada a módulos de Foundry VTT."
---

# Verificar antes de terminar

Di que algo está hecho, arreglado o que pasa solo si en este turno has ejecutado el comando que lo demuestra y
has leído su salida: el usuario actúa sobre lo que afirmas, y una afirmación sin prueba le hace confiar en algo
que puede estar roto.

## Antes de afirmar nada

1. **Identifica** qué comando demuestra la afirmación.
2. **Ejecútalo** entero y de nuevo (no vale una ejecución anterior).
3. **Lee** la salida completa: código de salida, número de errores y de avisos.
4. **Comprueba** si la salida confirma lo que vas a decir.
   - Si no: di el estado real con la prueba.
   - Si sí: dilo citando la prueba.
5. Solo entonces, afírmalo.

## Qué demuestra cada afirmación en este proyecto

| Afirmación | Requiere | No basta con |
| --- | --- | --- |
| «El código está bien» | `npm run verify` con salida 0 y sin errores | Que el lint pasara antes de tu último cambio |
| «Las claves i18n están bien» | `npm run -s check:json` | Haberlas añadido a mano |
| «El compendio compila» | `npm run packs:build` sin errores (con el mundo cerrado) | Que el YAML «parezca» correcto |
| «Funciona en Foundry» | Que **el usuario** lo haya probado y lo confirme | Lint, check:json o tu lectura del código. Escribe «pendiente de probar en Foundry» con los pasos |
| «Bug arreglado» | Reproducir el síntoma original y ver que ya no ocurre | Haber cambiado el código |
| «El subagente lo ha hecho» | `git diff` / `git status` con los cambios esperados, y verificarlos | Su informe de éxito |
| «Cumple lo pedido» | Releer la petición, hacer la lista punto por punto y comprobar cada uno | Que pase `verify` |

Si solo has comprobado una parte, di cuál y qué queda. Lo que dependa de Foundry se entrega como «pendiente de
probar en Foundry» con los pasos, no como hecho. El informe de un subagente se comprueba en el diff.

## Cuándo se aplica

Siempre antes de cualquier afirmación de éxito o de que algo está completo, de cualquier expresión de
satisfacción sobre el estado del trabajo, de hacer commit, de pasar a la siguiente tarea y de dar por bueno el
trabajo de un subagente. Para el bucle completo con informe, usa `/verificar`.
