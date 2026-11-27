---
name: definir-estilo
description: Entrevista al usuario sobre el aspecto visual del módulo (a partir de capturas, ejemplos y explicaciones), lo fija en docs/estilo.md y lo aplica en styles/modulo.css como variables y clases, con una página de muestra para revisarlo antes de llevarlo a Foundry. Úsala al empezar un módulo, antes de escribir el HTML de los diarios, o cuando el usuario quiera cambiar el estilo.
---

# Definir el estilo del módulo

Resultado: `docs/estilo.md` (las decisiones, legibles), `styles/modulo.css` (variables `--__CSS__-…` y clases
bajo `.__CSS__`) y `build/estilo/muestra.html` (vista previa en el navegador).

## 1. Recoge referencias

Pide al usuario (en una sola tanda) lo que quiera aportar:
- **Capturas** de módulos, aventuras, libros o webs cuyo estilo le guste (que las deje en `fuentes/estilo/` o
  pegue la ruta). Léelas con Read y describe qué ves en cada una: paleta, tipografía, cajas, separadores,
  iconos, densidad.
- **Explicación** del tono: sobrio o recargado, «pergamino antiguo», «terror», «minimalista»…
- Qué piezas lleva el módulo: diarios (descripción de sala, cajas de texto para leer, tesoro, variantes por
  estado, notas del GM), ventanas propias (paneles), mensajes de chat, tablas.

## 2. Preguntas de estilo (en tandas de como máximo 4, con opción recomendada)

Propón opciones concretas basadas en las capturas, no genéricas. Temas:
1. **Paleta**: 2-3 propuestas (fondo, texto, acento, borde, color por estado o variante) con sus hex.
2. **Tipografía**: títulos y cuerpo. Prioriza las fuentes que ya trae Foundry (Signika, Modesto Condensed,
   Amiri, Roboto…); una fuente nueva es una dependencia de recursos: pregúntala aparte y guárdala en
   `assets/fuentes/` con su licencia.
3. **Cajas**: texto para leer en voz alta, tesoro, notas del GM, variantes (borde lateral, fondo, icono…).
4. **Densidad y adornos**: separadores, capitulares, iconos de Font Awesome, tamaño de los encabezados.
5. **Modo oscuro**: los diarios de Foundry v13 pueden verse con tema claro u oscuro. Pregunta si el estilo debe
   funcionar en ambos (recomendado: sí, con variables por tema).

## 3. Escribe

- `docs/estilo.md`: paleta (tabla hex → uso), tipografía, cada componente con su clase y un ejemplo HTML, reglas
  de uso («la caja de tesoro solo para tesoro con valor»), referencias (capturas usadas) y fecha.
- `styles/modulo.css`: variables `--__CSS__-…` en `:root` (y su variante para el tema oscuro de Foundry v13 en
  `.theme-dark`; compruébalo con grep en `.foundry-src/client` o en el CSS de Foundry), y una clase por
  componente (`.__CSS__-leer`, `.__CSS__-tesoro`, `.__CSS__-gm`, `.__CSS__-variante`…). Ninguna regla sin el
  prefijo `.__CSS__`.
- `build/estilo/muestra.html`: página autocontenida que enlaza `../../styles/modulo.css` y muestra cada
  componente con texto de ejemplo, en claro y en oscuro. Abre la ruta para el usuario.

## 4. Revisión

1. Mira tú la muestra (si puedes, haz una captura; si no, revisa el HTML y el CSS) y comprueba el contraste del
   texto (mínimo 4.5:1).
2. Pregunta al usuario: *Me gusta* / *Cambios (te los digo)* / *Otra propuesta*. Repite hasta el OK.
3. **Pendiente de probar en Foundry**: recargar (F5), abrir un diario con los componentes y una ventana del
   módulo, en tema claro y oscuro.
4. Registra la decisión en `docs/decisiones.md`. Si el estilo sirve para más módulos, apúntalo en
   `docs/para-el-boilerplate.md`.

## Al escribir contenido después

Usa solo las clases de `docs/estilo.md`. Si hace falta un componente nuevo, propónlo, añádelo a la guía, al CSS y
a la muestra, y pregunta.
