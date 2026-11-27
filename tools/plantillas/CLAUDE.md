# __MODULE_TITLE__: guía para Claude

<!-- capa:sistema -->
Módulo de **Foundry VTT v__FOUNDRY__** para el sistema **__SISTEMA__**. Autor: __AUTOR__.
<!-- /capa:sistema -->
<!-- capa:sin-sistema -->
Módulo de **Foundry VTT v__FOUNDRY__**, sin sistema de juego concreto. Autor: __AUTOR__.
<!-- /capa:sin-sistema -->
ID `__MODULE_ID__`, prefijo i18n `__PREFIJO__`, clase CSS `.__CSS__`. Creado desde `foundry-module-boilerplate`.

<!-- capa:aventura -->
Convierte una aventura en un módulo jugable: el texto sale de **Notion** (copia en `fuentes/notion/`) y/o de un
**material original** en `__MATERIAL__/` (__COPYRIGHT__), y los mapas de **Dungeondraft** (.dd2vtt) o de
imágenes (`fuentes/mapas/`). Resumen en `docs/aventura.md`; estado de la migración en `docs/progreso.md`.
<!-- /capa:aventura -->

## Reglas de trabajo (OBLIGATORIAS)

0. **Plataforma antes que nada.** Al empezar a trabajar en el módulo (cada sesión, antes de cualquier tarea),
   ejecuta `npm run -s plataforma`: compara la versión de Foundry y el sistema que declara `module.json` con lo
   instalado. Si falta algo o no coincide, **para y pregunta** qué versión de Foundry y qué sistema usar (lista lo
   instalado con `npm run -s plataforma -- --instalado`) antes de escribir código o contenido:
   - **Versión de Foundry**: la base es v13 (los MDs están escritos para ella). Si se elige otra, adapta en ese
     momento los MDs a esa versión leyendo el código real de `.foundry-src/`: crea `docs/foundry-v<N>.md`
     (verificado contra el código), actualiza las referencias a v13 de este fichero, del agente
     `revisor-js-foundry` y de las skills (`grep -rn "v13" CLAUDE.md docs .claude`), y fija
     `module.json → compatibility`.
<!-- capa:shadowdark -->
   - **Sistema**: si cambia o se actualiza, revisa `docs/shadowdark.md` contra `.shadowdark-src/` y actualiza
     `relationships.systems[].compatibility.verified`.
<!-- /capa:shadowdark -->
<!-- capa:sin-shadowdark -->
   - **Sistema**: si cambia o se actualiza, revisa `docs/sistema.md` (si no hay sistema, créalo con la
     plantilla del boilerplate) contra `.<sistema>-src/` y actualiza `relationships.systems[].compatibility.verified`.
<!-- /capa:sin-shadowdark -->
   Registra la decisión en `docs/decisiones.md`.
1. **Pregunta antes de cualquier decisión comprometida.** Usa la herramienta de preguntas con opciones y una
   recomendación. Son comprometidas, entre otras:
   - estructura de compendios, IDs, nombres de ficheros o claves que luego sean difíciles de cambiar;
<!-- capa:shadowdark -->
   - conversiones de reglas a Shadowdark que no estén ya en `docs/shadowdark.md`;
<!-- /capa:shadowdark -->
   - dependencias nuevas (npm, pip, módulos de Foundry), cambios en `module.json` (relaciones, packs, versión);
   - borrar o sobrescribir datos fuera del proyecto (mundos, `Data/modules`, compendios ya publicados);
   - escribir en Notion, git push, publicación o releases, y cualquier cosa sobre derechos de autor o
     distribución.
   Lo trivial y reversible (nombres de variables, refactor local, formato) no requiere preguntar.
2. **Registra las decisiones** confirmadas en `docs/decisiones.md` (fecha, decisión, motivo).
3. **Documentación viva** (skill `registrar-preferencia`): cada vez que el usuario corrija cómo trabajas, exprese
   una preferencia o confirme un criterio nuevo, **actualiza en ese momento** el fichero de guía donde se va a
   leer (este `CLAUDE.md`, `docs/*.md` o la `SKILL.md` de la tarea) y dilo en una línea. Si sirve para otros
   módulos, apúntalo también en `docs/para-el-boilerplate.md`.
4. Escribe en **español** el código comentado, la documentación, los mensajes de commit y la interfaz. Los
   identificadores del código pueden ir en español o en inglés; mantén el estilo del fichero.
5. **Nada se da por terminado sin pruebas frescas** (skill `verificar-antes-de-terminar`): ejecuta
   `npm run verify` y di el resultado real. Lo que solo se pueda comprobar dentro de Foundry, indícalo como
   «pendiente de probar en Foundry» con los pasos concretos.
6. **Ante un fallo, primero la causa** (skill `depuracion-sistematica`): nada de arreglos a ciegas.
7. **Reglas de juego**: consulta las referencias (`referencia/<nombre>/reglas/00-indice.md`, skill
   `procesar-manual`) y cita la página. No inventes reglas de memoria.
<!-- capa:aventura -->
8. **Trabajo autónomo** (skill `migrar-aventura`): avanza sin pedir permiso en lo decidido y lo reversible;
   agrupa las dudas en tandas (como máximo 4 preguntas) dejando marcas `[[DUDA?: …]]` mientras sigues con lo
   demás; para siempre en los **puntos de confirmación**: plan, estilo, muros, notas y tokens de cada escena
   (con capturas de revisión, skill `crear-escena`) y revisión final en Foundry. Mantén `docs/progreso.md` al día.
9. **Traducción y nombres**: no inventes términos; consulta `docs/glosario.md`. Si un término no está o está
   marcado `❓`, pregunta proponiendo 2-3 opciones, y al confirmarse añádelo al glosario.
<!-- /capa:aventura -->

## Mapa del proyecto

| Ruta | Qué es |
| --- | --- |
| `module.json` | Manifiesto |
| `scripts/*.mjs` | Código del módulo (ES modules, sin bundler). Entrada: `scripts/main.mjs` |
| `scripts/constants.mjs` | `MODULE_ID`, `I18N`, `t()` para localizar y `log()` |
<!-- capa:sin-en -->
| `lang/es.json` | Textos de la interfaz. **El módulo es solo en español**: `module.json` usa este fichero también para el idioma inglés. No hay `en.json` |
<!-- /capa:sin-en -->
<!-- capa:en -->
| `lang/es.json`, `lang/en.json` | Textos de la interfaz en español e inglés. `check:json` exige que tengan las mismas claves |
<!-- /capa:en -->
| `templates/*.hbs` | Plantillas Handlebars de ApplicationV2 |
| `styles/modulo.css` | Estilos con el prefijo `.__CSS__` (guía en `docs/estilo.md`) |
| `src/packs/<pack>/` | **Fuente** de los compendios en YAML. Compendios `Adventure`: un fichero por documento (`_aventura.yml` y las subcarpetas `carpetas/`, `actores/`, `objetos/`, `diarios/`, `escenas/`, `tablas/`, `macros/`), con `folder:` apuntando a la carpeta raíz de su tipo (`carpetas/raiz-*.yml`) y `flags.__MODULE_ID__.clave` |
| `packs/` | Compendios compilados (LevelDB). Se generan; están en `.gitignore` |
| `assets/` | Imágenes, tokens y audio propios del módulo (`assets/escenas/`: fondos de escena) |
<!-- capa:aventura -->
| `fuentes/notion/` | Copia en Markdown de las páginas de Notion (skill `importar-notion`). Versionada: `git diff` muestra los cambios entre importaciones |
| `fuentes/mapas/` | Mapas originales (.dd2vtt, imágenes) y escenas exportadas de Foundry. **Fuera de git** |
| `assets/aventura/` | Imágenes extraídas del PDF original. **Fuera de git**; se regeneran con `python tools/extraer_recursos.py` |
| `__MATERIAL__/` | Material original con copyright (PDF, texto extraído). **Solo local, no se versiona ni se distribuye** |
| `tools/mapas/` | Escenas: `escena.mjs` (crear, muros, tokens, notas, transiciones, anillos, sincronizar), `detectar_muros.py`, `vista.py` (capturas de revisión), `tokens.py` (tokens circulares para el anillo) y `config.json` (tipos de nota, anillo y recortes de los tokens) |
| `tools/cobertura.mjs` | Informe de lo que falta del inventario de `docs/progreso.md` |
| `build/vistas/` | Capturas de revisión de las escenas (se generan; fuera de git) |
<!-- /capa:aventura -->
| `referencia/<nombre>/` | Enlaces a `../_referencia/<nombre>` (manuales divididos en apartados con páginas; **fuera de git**). Se declaran en `package.json` → `referencias` |
| `tools/` | Scripts: enlaces, compilación de packs, validación, IDs, texto de PDF (`requirements.txt` para Python) |
| `docs/` | Contexto del proyecto (ver abajo) |
| `.foundry-src/` | Enlace al código de Foundry instalado (consulta de la API real; solo lectura) |
<!-- capa:sistema -->
| `.__SISTEMA__-src/` | Enlace al sistema __SISTEMA__ instalado (modelos de datos y CSS; solo lectura) |
<!-- /capa:sistema -->

### Documentación de contexto: léela cuando toque

- `docs/foundry-v13.md`: API de v13, patrones y errores típicos. **Léela antes de escribir código de Foundry.**
<!-- capa:sistema -->
<!-- capa:sin-shadowdark -->
- `docs/sistema.md`: modelo de datos del sistema __SISTEMA__ (tipos de actor y objeto, campos, tiradas), sacado de
  `.__SISTEMA__-src/`. **Léelo antes de crear fichas o compendios.**
<!-- /capa:sin-shadowdark -->
<!-- /capa:sistema -->
- `docs/decisiones.md`: decisiones tomadas y pendientes.
- `docs/estilo.md`: paleta, tipografía y clases de los componentes. **Léela antes de escribir HTML o CSS.**
- `docs/futuras-integraciones.md`: ideas aplazadas. Pregunta antes de empezar cualquiera.
- `docs/para-el-boilerplate.md`: mejoras de este proyecto que pueden subir al boilerplate.
<!-- capa:aventura -->
- `docs/progreso.md`: estado de la migración. **Léelo al empezar cada sesión.**
- `docs/aventura.md`: resumen de la aventura. **Léela antes de crear contenido.** El texto fuente está en
  `fuentes/notion/` y/o `__MATERIAL__/`.
- `docs/glosario.md`: términos fijados y dudas abiertas. **Léelo siempre antes de traducir o nombrar.**
<!-- /capa:aventura -->
<!-- capa:shadowdark -->
- `docs/shadowdark.md`: modelo de datos de Shadowdark en Foundry, reglas de conversión a Shadowdark e imágenes
  de criaturas genéricas (tokens de terceros: **pregunta antes de añadir**, con opción «Ninguno»).
- `referencia/shadowdark/reglas/00-indice.md`: **reglas de Shadowdark** por apartados, con páginas; textos
  íntegros en `referencia/shadowdark/texto/`. Los PDF originales están en `C:\Users\tyrae\Desktop\Rol\Shadowdark\`.
<!-- /capa:shadowdark -->

## Comandos

```bash
npm run -s plataforma   # Foundry y sistema de module.json frente a lo instalado (regla 0; -- --instalado lista)
npm run verify          # lint + prettier --check + validación de JSON/i18n/manifiesto (siempre antes de terminar)
npm run lint[:fix]      # ESLint (flat config, globales de Foundry)
npm run format          # Prettier
npm run check:json      # JSON válido, idiomas, claves i18n usadas que existen, @UUID de lang válidos, rutas del manifiesto
npm run packs:build     # compila src/packs/** en packs/ (CIERRA el mundo de Foundry antes: LevelDB queda bloqueado)
npm run packs:extract   # packs/ -> src/packs/** (tras editar contenido dentro de Foundry)
npm run -s id -- 5      # genera 5 _id nuevos de Foundry (16 caracteres); nunca los inventes a mano
npm run link | unlink   # enlaces de desarrollo (módulo en Data/modules, .foundry-src, referencias)
npm audit               # avisos de seguridad de las dependencias de desarrollo
python tools/extraer_texto_pdf.py <pdf> <txt>   # texto de un PDF con marcas de página
<!-- capa:aventura -->
npm run -s escena -- <comando> …                # escenas (mira la cabecera de tools/mapas/escena.mjs)
npm run -s vista -- <clave> [--zona B2:H9] [--ids]   # captura de revisión en build/vistas/
npm run -s cobertura [-- --estricto]            # inventario de docs/progreso.md frente al compendio
npm run -s tokens [-- --solo <retrato>]         # tokens circulares para el anillo (revisión en build/vistas/tokens.png)
<!-- /capa:aventura -->
<!-- capa:shadowdark -->
python tools/hoja_tokens.py "skeleton_*"        # hoja de contactos de tokens para criaturas genéricas
<!-- /capa:shadowdark -->
```

Node está en `C:\Program Files\nodejs`. Si `node` no aparece en el PATH de Bash, usa
`export PATH="/c/Program Files/nodejs:$PATH"`. Python: `pip install -r tools/requirements.txt`.

## Entorno de Foundry

- Datos de usuario: `C:\Users\tyrae\AppData\Local\FoundryVTT` (`Data/modules`, `Data/systems`, `Data/worlds`).
  `C:\Users\tyrae\AppData\Roaming\Foundry Virtual Tabletop` es solo la caché de Electron.
- Aplicación: `C:\Program Files\Foundry Virtual Tabletop` (puerto 30000).
- El módulo está enlazado (junction) en `Data/modules/__MODULE_ID__`, así que los cambios en `scripts/`, `lang/`,
  `styles/` y `templates/` se ven al recargar el navegador (F5). Para los cambios en `module.json` hay que
  volver al menú de configuración y entrar de nuevo en el mundo.
- Mundo de pruebas: `__MUNDO_PRUEBAS__`. **No crees ni modifiques mundos sin preguntar.**

## Estilo de código

- ES modules `.mjs`, sin bundler ni TypeScript. JSDoc para las funciones públicas.
- **API de v13 con espacio de nombres** (`foundry.applications.api.ApplicationV2`, `DialogV2`,
  `foundry.applications.handlebars.renderTemplate`, `foundry.applications.ux.TextEditor.implementation`…). Nada
  de ApplicationV1, `Dialog`, `FormApplication` ni jQuery. Detalles en `docs/foundry-v13.md`.
- Todo texto visible pasa por `lang/*.json` mediante `t()`/`game.i18n`. El contenido de juego (diarios, fichas,
  tablas) va en los compendios, no en `lang`.
- Identificadores con espacio de nombres: ajustes `game.settings.register(MODULE_ID, …)`, flags
  `doc.setFlag(MODULE_ID, …)`, consultas `"__MODULE_ID__.nombre"`, CSS `.__CSS__`.
- KISS/YAGNI: lo más simple que funcione. No crees abstracciones sin un segundo uso real. Early returns y menos
  de 4 niveles de anidación. Ficheros pequeños y por funcionalidad (el umbral orientativo son 400 líneas).
- Errores: nunca un `catch {}` vacío. Muestra al usuario `ui.notifications` con un mensaje claro y registra el
  detalle con `console.error`. Valida los datos que lleguen de flags, sockets o del usuario.
- Async: nada de `forEach(async …)`; usa `for…of` o `Promise.all`. Con `await` o `.catch()` en los hooks. Ten
  en cuenta que `Hooks.on` no espera a las promesas.
- HTML: no metas en `innerHTML` texto de usuarios sin escapar (`foundry.utils.escapeHTML`); el contenido
  enriquecido pasa por `TextEditor.implementation.enrichHTML`.
- Solo el GM modifica documentos compartidos. Si un jugador debe provocar un cambio, se hace con
  `User#query` hacia el GM activo (ver `docs/foundry-v13.md`).
- Integraciones con otros módulos sin API pública: todo acceso a sus datos internos va aislado en
  `scripts/integraciones/<modulo>.mjs`.

## Skills y agentes del proyecto

- `/verificar`: bucle de verificación completo con informe (lint, formato, JSON, i18n, dependencias, diff y pasos
  en Foundry).
- `/verificar-antes-de-terminar`: pruebas antes que afirmaciones (se aplica sola).
- `/depuracion-sistematica`: causa raíz antes de arreglar (fallos, errores de consola, comportamientos raros).
- `/revision-seguridad`: revisión de seguridad del diff (XSS, permisos, queries y sockets) con informe.
- `/registrar-preferencia`: pasa preferencias y correcciones a los ficheros de guía (se aplica sola).
- `/procesar-manual`: convierte un manual en apartados consultables y verificados en `../_referencia/`.
- `/definir-estilo`: entrevista de estilo a partir de capturas y explicaciones → `docs/estilo.md` y CSS.
- `/sincronizar-i18n`: añade o revisa claves de `lang/*.json`.
<!-- capa:aventura -->
- `/migrar-aventura`: dirige la migración completa de forma autónoma y retomable.
- `/importar-notion`: copia las páginas de Notion a `fuentes/notion/` y detecta cambios.
- `/crear-escena`: escenas desde .dd2vtt o imagen, con revisión por capturas de muros, notas y tokens.
- `/crear-sala`: crea el diario de una sala o localización a partir del texto fuente.
- `/crear-ayuda`: propone ayudas para jugadores y crea solo las que apruebes (diarios ocultos).
- `/traducir`: traduce un bloque aplicando el glosario y preguntando las dudas.
<!-- /capa:aventura -->
<!-- capa:shadowdark -->
- `/convertir-criatura`: pasa un bloque de estadísticas de otro sistema a un actor NPC de Shadowdark en YAML.
<!-- /capa:shadowdark -->
- Agente `revisor-js-foundry`: revisa los cambios de JS (async, errores, XSS, API v13). Úsalo tras los cambios
  de código no triviales.
- De Claude Code: `/code-review`, `/security-review` y `/simplify`.

## Resumen de las decisiones clave (detalle en `docs/decisiones.md`)

- (se irán añadiendo)

## Derechos de autor

El módulo es de **uso privado**: no publiques el repositorio ni generes manifiestos de descarga pública sin
preguntar.
<!-- capa:aventura -->
- Material original: __COPYRIGHT__. No versiones ni subas `__MATERIAL__/` ni `assets/aventura/`.
<!-- /capa:aventura -->
- Las referencias de `referencia/` son manuales con copyright: están fuera de git (enlaces a `../_referencia`).
  No copies su contenido dentro del proyecto.
<!-- capa:shadowdark -->
- Los manuales de Shadowdark son © The Arcane Library.
<!-- /capa:shadowdark -->
