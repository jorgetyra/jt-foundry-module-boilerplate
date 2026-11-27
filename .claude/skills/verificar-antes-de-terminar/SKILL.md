---
name: verificar-antes-de-terminar
description: Úsala siempre que vayas a afirmar que algo está hecho, arreglado, funciona o pasa (antes de un commit, de cerrar una tarea, de pasar a la siguiente o de dar por bueno el informe de un subagente). Exige ejecutar el comando que lo demuestra y leer su salida antes de decirlo. Pruebas antes que afirmaciones.
metadata:
  adaptado-de: "obra/superpowers verification-before-completion (commit 22f0b46), © 2025 Jesse Vincent, MIT. Ver LICENCIA-ORIGINAL.txt. Traducida y adaptada a módulos de Foundry VTT."
---

# Verificar antes de terminar

**Principio:** pruebas antes que afirmaciones, siempre. Saltarse la letra de esta regla es saltarse su espíritu.

## La regla de hierro

```
NINGUNA AFIRMACIÓN DE «HECHO» SIN UNA PRUEBA EJECUTADA EN ESTE MISMO TURNO
```

Si no has ejecutado el comando de verificación en este mensaje, no puedes decir que pasa.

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

## Señales de alarma: PARA

- Usar «debería», «probablemente», «parece que».
- Celebrar antes de verificar («¡Listo!», «¡Perfecto!»).
- Ir a hacer commit sin haber verificado.
- Fiarte del informe de un subagente sin mirar el diff.
- Verificar solo una parte y extrapolar al resto.
- Pensar «solo esta vez».
- **Cualquier frase que dé a entender que algo funciona sin haberlo comprobado.**

## Excusas que no valen

| Excusa | Realidad |
| --- | --- |
| «Ahora debería funcionar» | Ejecuta la verificación |
| «Estoy seguro» | La seguridad no es una prueba |
| «El lint ha pasado» | El lint no prueba que funcione en Foundry |
| «El agente dice que ha ido bien» | Compruébalo tú |
| «Con una comprobación parcial basta» | Lo parcial no demuestra nada |
| «Lo he dicho con otras palabras» | El espíritu manda sobre la letra |

## Cuándo se aplica

Siempre antes de cualquier afirmación de éxito o de que algo está completo, de cualquier expresión de
satisfacción sobre el estado del trabajo, de hacer commit, de pasar a la siguiente tarea y de dar por bueno el
trabajo de un subagente. Para el bucle completo con informe, usa `/verificar`.
