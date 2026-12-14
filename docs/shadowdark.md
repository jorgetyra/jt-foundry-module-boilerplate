# Shadowdark en Foundry (sistema 4.0.6) y conversión a Shadowdark

El código del sistema está enlazado en `.shadowdark-src/` (solo lectura). Ante la duda, consulta los modelos en
`.shadowdark-src/src/models/` y los compendios oficiales en `.shadowdark-src/packs/` (por ejemplo `monsters`).
Para ver cómo representa el sistema un monstruo, extrae una entrada con `fvtt-cli` a una carpeta temporal; no
escribas nunca en `.shadowdark-src`.

## Tipos de documento

- **Actor**: `Player`, `NPC`, `Light`.
- **Item**: `Ancestry`, `Armor`, `Background`, `Basic`, `Boon`, `Class`, `Class Ability`, `Deity`, `Effect`,
  `Gem`, `Language`, `NPC Attack`, `NPC Special Attack`, `NPC Feature`, `Patron`, `Potion`, `Property`,
  `Scroll`, `Spell`, `Talent`, `Wand`, `Weapon`.

## Actor `NPC`: `system`

```yaml
system:
  attributes:
    ac: { value: 12 }            # CA
    hp: { value: 18, max: 18 }   # PG
  alignment: lawful | neutral | chaotic
  level: { value: 4, xp: 0 }     # NV del monstruo
  darkAdapted: false
  move: none | close | near | doubleNear | tripleNear | far | special
  moveNote: ""                   # p. ej. "(trepar)", "(volar)"
  abilities:                      # solo modificadores
    str: { mod: 0 }
    dex: { mod: 0 }
    con: { mod: 0 }
    int: { mod: 0 }
    wis: { mod: 0 }
    cha: { mod: 0 }
  spellcasting: { ability: "", bonus: 0, attacks: 0 }
  notes: "<p>HTML</p>"
```

Ataques y rasgos como **items incrustados** en el NPC:

- `NPC Attack`: `system.attack.num` (número de ataques), `system.bonuses.attackBonus`,
  `system.damage.value` (por ejemplo `"1d8"`), `system.damage.special` (nombres de rasgos separados por comas,
  que el sistema enlaza con los `NPC Feature` del mismo nombre), `system.ranges` (`["close"]`, `["near"]`,
  `["close","near"]`…), `system.bonuses.critical.{successThreshold,failureThreshold,multiplier}`.
- `NPC Special Attack`: `attack.num`, `bonuses.attackBonus`, `ranges` y `description` (HTML).
- `NPC Feature`: solo `description` (HTML). Para rasgos pasivos («Disecado», «No muerto», «Espectral»…).

Hooks del sistema que se pueden escuchar: `SD-NPC-Attack`, `SD-NPC-Spell-Cast`, `SD-Player-Attack`,
`SD-Player-Spell`, `SD-Player-classAbility`, `SD-Roll-Dialog`, `SD-Stat-Check`. Global: `shadowdark` (por
ejemplo `shadowdark.dice`).

## Objetos físicos (`Armor`, `Weapon`, `Potion`, `Wand`, `Scroll`, `Basic`, `Gem`)

Campos comunes: `cost.{gp,sp,cp}`, `quantity`, `slots.{slots_used,per_slot,free_carry}`, `magicItem`,
`identification.{identified,name,description}`, `equipped`, `stashed`, `broken`, `description` (HTML),
`source.title`, `properties` (UUIDs de `Property`).

## Enriquecedores de texto del sistema

- `[[check 12 dex]]`: botón de prueba de característica con CD.
- `[[request 12 dex]]`: el GM pide una prueba a los jugadores.

Útiles en los diarios para convertir los «save» del original.

## Reglas de conversión

Punto de partida: **se respetan las estadísticas originales**, completadas con lo que pide Shadowdark. Ante
dudas, consulta el manual en `referencia/shadowdark/reglas/` (sobre todo `04-monstruos-conversion.md`) o la entrada
equivalente del bestiario.

Estados: ✅ = confirmado **en este proyecto**. 🔁 = criterio que se usó en otro módulo (Willowby Hall); es la
propuesta por defecto, pero **se confirma con __AUTOR__ la primera vez que se aplica** y entonces pasa a ✅ (y
se registra en `docs/decisiones.md`). ❓ = sin criterio todavía: pregunta proponiendo opciones.

| Original (OSR) | Shadowdark | Estado |
| --- | --- | --- |
| HD *n* | `level.value = n` (NV) | 🔁 |
| HP | HP originales tal cual | 🔁 |
| Armor *n* (ascendente) | `ac.value = n` (CA) | 🔁 |
| Ataque (+X, dañoY) | `NPC Attack` con `attackBonus = X` y `damage.value = Y` | 🔁 |
| Tesoro (gp) | Dividir entre 10 (la economía de Shadowdark es más pobre) | 🔁 |
| «Save» de un PJ | **Prueba de característica** según el efecto: DES para esquivar, CON para veneno o resistencia, FUE para agarres y empujones, SAB para miedo o alma, CAR para voluntad social. Sin CD fija: «prueba de DES (el GM fija la CD según la situación)» | 🔁 |
| Modificadores de característica | Por comparación con criaturas del manual, los Cursed Scrolls o Shadowfinder (mismo nombre o NV y concepto parecidos), citando la fuente. También para calibrar los bonificadores de ataque | 🔁 |
| Ataques por turno sin especificar | Se fija según el concepto de la criatura | ❓ |
| «Save» de un monstruo | Su modificador de característica contra la CD (o la regla del libro: d20 + HD ≥ 16) | ❓ |
| Distancias | ≤5′ = Rango Melee; ≤30′ = Rango Medio; más lejos y a la vista = Rango Lejano | 🔁 |
| Caídas | 1d6 por cada 10′ | ❓ |
| Morale | Regla normal de Shadowdark (prueba de SAB CD 15 con la mitad de los HP o si cae el líder). Apunte en las notas si la original es alta (≥10) o baja (≤5). No muertos: inmunes | 🔁 |
| Movimiento | `near` (Rango Medio) por defecto | ❓ |
| Alineamiento | El del original; para los monstruos, el del bestiario (los no muertos, C) | ❓ |
| Conjuros | Spell del compendio del sistema copiados en la ficha, con nombre y texto del manual ES y «1 vez al día» | 🔁 |
| Varitas | Regla de Shadowdark (sin cargas) | 🔁 |
| Unidades | Pies, como el original | 🔁 |

## Qué trae ya el sistema (módulos de expansión)

Antes de crear contenido de un suplemento (clases, conjuros, monstruos…), mira si el sistema ya lo trae: sus
compendios incluyen contenido de varios libros, marcado en `system.source.title` (`core-rules`, `cursed-scroll-1`…).
Inventario rápido, extrayendo una copia de los packs (con Foundry abierto están bloqueados):

```js
// node --input-type=module -e
import { extractPack } from "@foundryvtt/foundryvtt-cli";
import fs from "node:fs";
for (const p of ["classes", "talents", "spells", "magic-items", "gear", "monsters", "rollable-tables"]) {
  fs.cpSync(`.shadowdark-src/packs/${p}`, `<scratchpad>/src/${p}`, { recursive: true, filter: (f) => !f.endsWith("LOCK") });
  await extractPack(`<scratchpad>/src/${p}`, `<scratchpad>/sd/${p}`, { log: false });
}
// después: agrupa por system.source.title y lista los nombres
```

En un módulo de expansión, anota el resultado en una sección «Qué trae ya el sistema» de este fichero (por libro y
tipo) y consúltala antes de crear un documento: **no dupliques lo que ya trae el sistema**.

## Imágenes de criaturas genéricas (tokens de terceros)

Regla de __AUTOR__ (2026-11-27), para criaturas **sin imagen propia en la aventura** (esqueletos, ratas,
bandidos…). Si la aventura ya trae retrato o ilustración, se usa esa y no se busca nada.

1. Busca candidatos en la colección de tokens de Shadowdark (`C:\Users\tyrae\Desktop\Rol\Shadowdark\tokens`,
   nombres en inglés: `skeleton_*`, `undead_*`, `rat_*`…) y genera una hoja de contactos numerada:
   `python tools/hoja_tokens.py "skeleton_*" "undead_*"` → `build/tokens/…png`.
2. **Antes de añadir nada, enséñale la hoja al usuario** (enlace al PNG) y pregunta con opciones: tu propuesta
   (la que mejor encaje con la descripción de la aventura), una o dos alternativas y **«Ninguno»** (sin imagen:
   la configurará él a mano en Foundry). Si elige «Ninguno», el actor se queda con su icono y se anota en
   `docs/decisiones.md`.
3. Con la elegida: cópiala a `assets/tokens/<clave-del-actor>.png` (**fuera de git**: es material comercial de
   Dead Hawk Publishing, licencia de terceros de Shadowdark) y añade una línea a `assets/tokens/ORIGEN.md`
   (versionado): `<clave> ← tokens/<fichero original>`, para poder restaurarla.
4. Úsala como `img` del actor y `prototypeToken.texture.src` (`modules/<id>/assets/tokens/<clave>.png`).
5. **Sin anillo dinámico**: estos tokens ya traen su marco circular. `escena -- anillos` no los toca.
