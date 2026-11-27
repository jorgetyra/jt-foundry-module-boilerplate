/**
 * Informe de cobertura de la migración: cruza el inventario de docs/progreso.md con lo que existe en el compendio.
 *
 *   npm run -s cobertura [-- --estricto]      (--estricto: sale con error si falta algo del inventario)
 *
 * Comprueba:
 *  - cada clave del inventario (primera columna de las tablas de «## Inventario») existe como documento de su
 *    carpeta (flags.<módulo>.clave o nombre de fichero); en diarios vale la clave del diario o de una página;
 *  - cada página de localización del inventario tiene su nota de mapa en alguna escena;
 *  - cada escena del inventario tiene muros;
 *  - documentos del compendio que no están en el inventario;
 *  - marcas pendientes [[DUDA?]], [[ENLACE?]], [[CONVERSIÓN?]] en src/ y docs/.
 */
import fs from "node:fs";
import path from "node:path";
import { listarDocumentos, manifest, root } from "./mapas/lib.mjs";

const SECCIONES = {
  "Criaturas y PNJ": "actores",
  Objetos: "objetos",
  Tablas: "tablas",
  "Diarios y localizaciones": "diarios",
  "Ayudas para jugadores": "diarios",
  Escenas: "escenas",
};
const estricto = process.argv.includes("--estricto");
const claveDe = (doc, file) => doc?.flags?.[manifest.id]?.clave ?? path.basename(file, ".yml");

const inventario = leerInventario(path.join(root, "docs/progreso.md"));
const docs = Object.fromEntries([...new Set(Object.values(SECCIONES))].map((c) => [c, listarDocumentos(c)]));

// Índices: claves de documentos y de páginas, y notas de mapa de todas las escenas
const claves = {};
for (const [carpeta, lista] of Object.entries(docs)) {
  claves[carpeta] = new Map(lista.map(({ file, doc }) => [claveDe(doc, file), doc]));
}
const paginas = new Map();
for (const { file, doc } of docs.diarios)
  for (const p of doc.pages ?? []) {
    const c = p.flags?.[manifest.id]?.clave;
    if (c) paginas.set(c, { pagina: p, diario: claveDe(doc, file) });
  }
const notas = new Set();
for (const { doc } of docs.escenas)
  for (const n of doc.notes ?? []) {
    if (n.pageId) notas.add(n.pageId);
    if (n.flags?.[manifest.id]?.clave) notas.add(n.flags[manifest.id].clave);
  }

let faltan = 0;
const enInventario = new Set();
for (const [seccion, filas] of Object.entries(inventario)) {
  const carpeta = SECCIONES[seccion];
  if (!carpeta) continue;
  const ok = [];
  const problemas = [];
  for (const clave of filas) {
    enInventario.add(`${carpeta}:${clave}`);
    const doc = claves[carpeta].get(clave);
    const enDiario = carpeta === "diarios" ? paginas.get(clave) : null;
    const pagina = enDiario?.pagina;
    if (enDiario) enInventario.add(`diarios:${enDiario.diario}`);
    if (!doc && !pagina) {
      problemas.push(`❌ ${clave}: no existe en ${carpeta}/`);
      faltan++;
      continue;
    }
    if (
      pagina &&
      seccion === "Diarios y localizaciones" &&
      docs.escenas.length &&
      !notas.has(pagina._id) &&
      !notas.has(clave)
    )
      problemas.push(`⚠ ${clave}: sin nota de mapa en ninguna escena`);
    if (carpeta === "escenas" && !(doc.walls ?? []).length) problemas.push(`⚠ ${clave}: escena sin muros`);
    ok.push(clave);
  }
  console.log(`\n${seccion}: ${ok.length}/${filas.length}`);
  for (const p of problemas) console.log(`  ${p}`);
}

const fuera = [];
for (const [carpeta, mapa] of Object.entries(claves))
  for (const clave of mapa.keys())
    if (!enInventario.has(`${carpeta}:${clave}`)) fuera.push(`${carpeta}/${clave}`);
if (fuera.length) console.log(`\nFuera del inventario (añádelos a docs/progreso.md): ${fuera.join(", ")}`);

const marcas = contarMarcas([path.join(root, "src"), path.join(root, "docs")]);
console.log(
  `\nMarcas pendientes: ${Object.entries(marcas)
    .map(([m, n]) => `${m} ${n}`)
    .join(" · ")}`
);

if (faltan) console.log(`\n✖ Faltan ${faltan} elemento(s) del inventario.`);
else console.log("\n✔ Todo lo del inventario existe en el compendio.");
if (estricto && faltan) process.exitCode = 1;

/* -------------------------------------------- */

/** { "Criaturas y PNJ": ["clave", …], … } desde las tablas de la sección «## Inventario». */
function leerInventario(file) {
  if (!fs.existsSync(file)) throw new Error("No existe docs/progreso.md");
  const texto = fs.readFileSync(file, "utf8");
  const inicio = texto.indexOf("## Inventario");
  if (inicio < 0) return {};
  const fin = texto.indexOf("\n## ", inicio + 5);
  const resultado = {};
  let seccion = null;
  for (const linea of texto.slice(inicio, fin < 0 ? undefined : fin).split("\n")) {
    const titulo = linea.match(/^###\s+(.+?)\s*$/);
    if (titulo) {
      seccion = titulo[1];
      resultado[seccion] = [];
      continue;
    }
    if (!seccion || !linea.startsWith("|")) continue;
    const celda = linea.split("|")[1].trim().replaceAll("`", "");
    if (!celda || /^-+$/.test(celda) || celda === "Clave") continue;
    resultado[seccion].push(celda);
  }
  return resultado;
}

function contarMarcas(dirs) {
  const cuenta = { "[[DUDA?": 0, "[[ENLACE?": 0, "[[CONVERSIÓN?": 0 };
  const recorrer = (dir) => {
    if (!fs.existsSync(dir)) return;
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) recorrer(p);
      else if (/\.(ya?ml|md|html)$/.test(e.name) && !p.endsWith("progreso.md")) {
        const t = fs.readFileSync(p, "utf8");
        for (const m of Object.keys(cuenta)) cuenta[m] += t.split(m).length - 1;
      }
    }
  };
  dirs.forEach(recorrer);
  return cuenta;
}
