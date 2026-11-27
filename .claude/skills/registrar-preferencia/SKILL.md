---
name: registrar-preferencia
description: Convierte una preferencia, corrección o mejora del usuario en un cambio de los ficheros de guía (CLAUDE.md, docs/*.md, skills) para que se aplique siempre a partir de ahora, y apunta en docs/para-el-boilerplate.md lo que sirva para otros módulos. Úsala sola, sin que te la pidan, cada vez que el usuario corrija cómo trabajas, exprese una preferencia («prefiero…», «no hagas…», «a partir de ahora…»), confirme un criterio nuevo o cuando descubras un error de la documentación.
---

# Registrar una preferencia o mejora

Los ficheros de guía son **documentación viva**: deben reflejar en todo momento cómo quiere trabajar el usuario.
Una corrección que se queda solo en la conversación se pierde en la sesión siguiente.

## 1. Clasifica

| Qué es | Dónde va |
| --- | --- |
| Forma de trabajar, reglas, estilo de código, cuándo preguntar | `CLAUDE.md` (la sección que corresponda) |
| Decisión sobre el contenido o el módulo | `docs/decisiones.md` (fecha · decisión · motivo) |
| Término de traducción | `docs/glosario.md` |
| Conversión de reglas | `docs/shadowdark.md` u otro doc de reglas |
| Aspecto visual | `docs/estilo.md` |
| Cómo hacer una tarea concreta (pasos, comprobaciones) | La `SKILL.md` de esa tarea |
| API o trampa de Foundry descubierta | `docs/foundry-v13.md` |
| Un dato erróneo de una referencia de reglas | El apartado en `../_referencia/<nombre>/reglas/` y su `VERIFICACION.md` (skill `procesar-manual`) |

## 2. Aplica

1. Edita el fichero **en el sitio donde se va a leer** cuando haga falta: dentro de la sección o del paso de la
   skill al que afecta, no en un apéndice. Redáctalo como regla general, con el motivo si no es obvio.
2. Si contradice algo escrito, **sustitúyelo** (no dejes dos versiones). Si contradice una decisión registrada,
   pregunta antes.
3. Si la preferencia es tuya por inferencia y no la ha dicho el usuario, pregúntala antes de escribirla.
4. Dilo en una línea en la respuesta: «Anotado en `CLAUDE.md` → Estilo de código».

## 3. ¿Sirve para otros módulos?

Si la mejora no depende de esta aventura (una regla de trabajo, una trampa de Foundry, una mejora de una
herramienta o skill), añádela a `docs/para-el-boilerplate.md` con fecha, fichero afectado y el cambio propuesto.
Esa lista se revisa con el usuario para subirla a `foundry-module-boilerplate` (no edites el boilerplate desde
aquí sin pedirlo).
