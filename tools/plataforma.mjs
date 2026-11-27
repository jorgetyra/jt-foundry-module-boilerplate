/**
 * Plataforma del módulo: versión de Foundry y sistema de juego que declara module.json frente a lo instalado.
 * Es la comprobación de la regla 0 de CLAUDE.md (antes de cualquier tarea del módulo).
 *
 *   npm run -s plataforma                 compara module.json con lo instalado (sale con 1 si algo no coincide)
 *   npm run -s plataforma -- --instalado  lista la versión de Foundry y los sistemas instalados (para elegir)
 *
 * Rutas configurables con FOUNDRY_DATA y FOUNDRY_APP (las mismas que tools/link.mjs).
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";

const root = path.resolve(import.meta.dirname, "..");
const dataRoot = process.env.FOUNDRY_DATA ?? path.join(os.homedir(), "AppData/Local/FoundryVTT");
const appRoot = process.env.FOUNDRY_APP ?? "C:/Program Files/Foundry Virtual Tabletop/resources/app";

function leerJson(file) {
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch (err) {
    if (err.code === "ENOENT") return null;
    throw new Error(`${file}: ${err.message}`, { cause: err });
  }
}

/** @returns {{generation: number, version: string} | null} */
export function foundryInstalado() {
  const pkg = leerJson(path.join(appRoot, "package.json"));
  if (!pkg) return null;
  const generation = pkg.release?.generation ?? Number(pkg.version.split(".")[0]);
  return { generation, version: `${generation}.${pkg.release?.build ?? pkg.version.split(".")[1]}` };
}

/** @returns {Map<string, {title: string, version: string, compatibility: object}>} */
export function sistemasInstalados() {
  const dir = path.join(dataRoot, "Data/systems");
  const sistemas = new Map();
  if (!fs.existsSync(dir)) return sistemas;
  for (const id of fs.readdirSync(dir)) {
    const s = leerJson(path.join(dir, id, "system.json"));
    if (s)
      sistemas.set(s.id ?? id, { title: s.title, version: s.version, compatibility: s.compatibility ?? {} });
  }
  return sistemas;
}

/** ¿El sistema declara que funciona en esa generación de Foundry? */
function soporta(sistema, generation) {
  const { minimum, maximum } = sistema.compatibility;
  if (minimum && generation < Number(String(minimum).split(".")[0])) return false;
  return !(maximum && generation > Number(String(maximum).split(".")[0]));
}

function listarInstalado(foundry, sistemas) {
  console.log(`Foundry instalado: ${foundry ? foundry.version : `no encontrado en ${appRoot}`}`);
  console.log(`Sistemas instalados (${path.join(dataRoot, "Data/systems")}):`);
  for (const [id, s] of sistemas) {
    const nota =
      foundry && !soporta(s, foundry.generation) ? `  ⚠ no declara soporte para v${foundry.generation}` : "";
    console.log(`  - ${id} ${s.version} · ${s.title}${nota}`);
  }
}

function comprobar(foundry, sistemas) {
  const manifest = leerJson(path.join(root, "module.json"));
  if (!manifest || manifest.id.startsWith("__")) {
    console.log("module.json sin configurar (¿estás en el boilerplate?): solo se lista lo instalado.\n");
    listarInstalado(foundry, sistemas);
    return true;
  }
  const avisos = [];
  const declarada = manifest.compatibility?.verified;
  if (!declarada) avisos.push("module.json no declara compatibility.verified (versión de Foundry)");
  else if (!foundry) avisos.push(`Foundry no encontrado en ${appRoot}`);
  else if (Number(String(declarada).split(".")[0]) !== foundry.generation)
    avisos.push(`el módulo es para Foundry v${declarada} y el instalado es ${foundry.version}`);
  console.log(`Foundry: módulo v${declarada ?? "?"} · instalado ${foundry?.version ?? "?"}`);

  const declarados = manifest.relationships?.systems ?? [];
  if (!declarados.length) console.log("Sistema: ninguno (módulo genérico)");
  for (const { id, compatibility = {} } of declarados) {
    const s = sistemas.get(id);
    console.log(`Sistema: ${id} ${compatibility.verified ?? "?"} · instalado ${s?.version ?? "no"}`);
    if (!s) avisos.push(`el sistema ${id} no está instalado`);
    else if (compatibility.verified && compatibility.verified !== s.version)
      avisos.push(
        `el sistema ${id} instalado es ${s.version} y el módulo se verificó con ${compatibility.verified}`
      );
    else if (foundry && !soporta(s, foundry.generation))
      avisos.push(`el sistema ${id} ${s.version} no declara soporte para Foundry v${foundry.generation}`);
  }
  for (const a of avisos) console.warn(`⚠ ${a}`);
  if (!avisos.length) console.log("✔ Coincide con lo instalado");
  return !avisos.length;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) main();

function main() {
  try {
    const foundry = foundryInstalado();
    const sistemas = sistemasInstalados();
    if (process.argv.includes("--instalado")) listarInstalado(foundry, sistemas);
    else if (!comprobar(foundry, sistemas)) process.exitCode = 1;
  } catch (err) {
    console.error(`✖ ${err.message}`);
    process.exitCode = 1;
  }
}
