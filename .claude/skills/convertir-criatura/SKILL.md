---
name: convertir-criatura
description: Convierte un PNJ o monstruo de otro sistema (estadísticas OSR HD/HP/Armor/Morale u otras) en un actor NPC de Shadowdark en YAML para src/packs, con sus ataques, ataques especiales y rasgos como items incrustados. Úsala al crear o revisar fichas de criaturas.
---

# Convertir criatura → actor NPC de Shadowdark

## Pasos
1. Lee la entrada original (en una aventura: `docs/aventura.md` → página → texto original).
2. Lee `docs/shadowdark.md` y `referencia/shadowdark/reglas/04-monstruos-conversion.md`. **Respeta las estadísticas
   originales** y complétalas con lo que pide Shadowdark. Si el monstruo existe en el bestiario
   (`grep -n "^NOMBRE" referencia/shadowdark/texto/manual-es-v4.8.txt`), úsalo como guía para los modificadores y los
   talentos. Aplica sin preguntar solo las reglas ✅; las 🔁 se confirman la primera vez y las ❓ o los casos
   nuevos (agarres, regeneración, ataques especiales raros) se **preguntan antes**, proponiendo la conversión.
3. Para el formato exacto, mira un monstruo parecido de `.shadowdark-src/packs/monsters`. Extráelo a una carpeta
   temporal del scratchpad, nunca dentro del proyecto ni de `.shadowdark-src`:
   ```js
   // node --input-type=module -e
   import { extractPack } from "@foundryvtt/foundryvtt-cli";
   await extractPack(".shadowdark-src/packs/monsters", "<scratchpad>/sd-monsters", { yaml: true });
   ```
   y copia la estructura (incluidos `_stats`, `prototypeToken` e `img`).
   **Imagen**: la de la aventura si la trae; si es una criatura genérica sin imagen, sigue «Imágenes de criaturas
   genéricas» de `docs/shadowdark.md` (hoja de contactos de la colección de tokens, **preguntar antes de añadir**,
   con la opción «Ninguno» para que el usuario la configure a mano).
4. Si hay que traducir, usa la skill `traducir` (glosario y dudas).
5. Escribe el YAML en `src/packs/<pack>/actores/<clave>.yml` (un fichero por actor):
   - `_id` nuevo con `npm run -s id` (nunca a mano). `folder:` = `_id` de `carpetas/raiz-actores.yml` (o de una
     subcarpeta de actores, si existe).
   - Items incrustados (`NPC Attack`, `NPC Special Attack`, `NPC Feature`) con su propio `_id`.
   - `flags.__MODULE_ID__.clave`: un identificador legible y estable (por ejemplo `death-knight`) para
     encontrarlo desde el código.
   - `system.notes`: HTML con personalidad, «Quiere:», tácticas y referencia de página (`p. 13`).
<!-- capa:aventura -->
6. Si el actor tiene retrato propio (`img` en `modules/__MODULE_ID__/…`):
   - `npm run -s tokens -- --solo <retrato>` genera el token circular. **Enseña al usuario
     `build/vistas/tokens.png`** y ajusta el recorte en `tools/mapas/config.json → tokens.recortes` hasta que la cara
     y lo esencial del dibujo queden centrados y dentro del círculo.
   - `npm run -s escena -- anillos` le pone ese token y el anillo dinámico del proyecto.
<!-- /capa:aventura -->
7. Ejecuta la skill `verificar`.

## Plantilla orientativa (confirma los campos contra un monstruo real del sistema)
```yaml
_id: XXXXXXXXXXXXXXXX
name: Caballero de la Muerte
type: NPC
img: icons/svg/skull.svg
system:
  attributes: { ac: { value: 18 }, hp: { value: 35, max: 35 } }
  alignment: chaotic
  level: { value: 7, xp: 0 }
  move: near
  abilities: { str: { mod: 3 }, dex: { mod: 0 }, con: { mod: 2 }, int: { mod: 0 }, wis: { mod: 1 }, cha: { mod: 2 } }
  notes: <p>…</p>
items:
  - _id: YYYYYYYYYYYYYYYY
    name: Tajo
    type: NPC Attack
    system:
      attack: { num: 2 }
      bonuses: { attackBonus: 7, damageBonus: 0 }
      damage: { value: 1d8, special: "" }
      ranges: [close]
flags:
  __MODULE_ID__: { clave: death-knight }
```
