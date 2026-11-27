/**
 * Utilidades compartidas de las herramientas de mapas: localizar el compendio y las escenas, leer y escribir
 * YAML, tamaño de imágenes, relleno (padding) de la escena y conversión de casillas a píxeles del lienzo.
 *
 * Coordenadas:
 *  - «imagen»: píxeles de la imagen de fondo (0,0 = esquina superior izquierda del mapa).
 *  - «lienzo»: las que guarda Foundry (muros, tokens, notas, luces). Incluyen el relleno:
 *    lienzo = imagen + (padX, padY), con pad = ceil(padding · lado / rejilla) · rejilla (SquareGrid v13).
 *  - «casilla»: A1 es la casilla superior izquierda de la imagen. Columnas A…Z, AA…; filas 1, 2, 3…
 */
import fs from "node:fs";
import path from "node:path";
import * as YAML from "js-yaml";
import { nuevoId } from "../nuevo-id.mjs";

export const root = path.resolve(import.meta.dirname, "../..");
export const manifest = JSON.parse(fs.readFileSync(path.join(root, "module.json"), "utf8"));
/** Configuración del proyecto: tipos de nota de mapa y anillo dinámico de los tokens (tools/mapas/config.json). */
export const config = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, "config.json"), "utf8"));
export { nuevoId };

const YAML_OPTS = { lineWidth: -1, noRefs: true, sortKeys: false };

/** Tipos de muro del proyecto (valores de CONST.WALL_SENSE_TYPES: 0 nada, 10 limitado, 20 normal). */
export const TIPOS_MURO = {
  muro: { door: 0, move: 20, sight: 20, light: 20, sound: 20 },
  puerta: { door: 1, move: 20, sight: 20, light: 20, sound: 20 },
  secreta: { door: 2, move: 20, sight: 20, light: 20, sound: 20 },
  ventana: { door: 0, move: 20, sight: 0, light: 0, sound: 10 },
  borde: { door: 0, move: 20, sight: 0, light: 0, sound: 0 },
  vacio: { door: 0, move: 20, sight: 0, light: 0, sound: 0 },
};

/** Compendio Adventure del módulo (el primero de module.json). */
export function packAventura() {
  const pack = (manifest.packs ?? []).find((p) => p.type === "Adventure");
  if (!pack) throw new Error("module.json no declara ningún compendio de tipo Adventure");
  return path.join(root, "src/packs", pack.name);
}

export function rutaEscena(clave) {
  return path.join(packAventura(), "escenas", `${clave}.yml`);
}

export function leerYaml(file) {
  return YAML.load(fs.readFileSync(file, "utf8"));
}

export function escribirYaml(file, doc) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, YAML.dump(doc, YAML_OPTS));
}

export function leerEscena(clave) {
  const file = rutaEscena(clave);
  if (!fs.existsSync(file)) throw new Error(`No existe la escena ${path.relative(root, file)}`);
  return leerYaml(file);
}

export function guardarEscena(clave, escena) {
  escribirYaml(rutaEscena(clave), escena);
  console.log(`✔ ${path.relative(root, rutaEscena(clave))}`);
}

/** _id de la carpeta raíz de un tipo (carpetas/raiz-<carpeta>.yml), o null. */
export function carpetaRaiz(carpeta) {
  const file = path.join(packAventura(), "carpetas", `raiz-${carpeta}.yml`);
  return fs.existsSync(file) ? leerYaml(file)._id : null;
}

/** Ficheros YAML de una subcarpeta del compendio (actores, escenas…), con su documento. */
export function listarDocumentos(carpeta) {
  const dir = path.join(packAventura(), carpeta);
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((n) => n.endsWith(".yml"))
    .map((n) => ({ file: path.join(dir, n), doc: leerYaml(path.join(dir, n)) }));
}

/**
 * ¿La imagen es un retrato propio del módulo, apto para el anillo dinámico? No lo son los iconos genéricos de
 * Foundry o del sistema ni los tokens de terceros de assets/tokens/, que ya traen su propio marco.
 */
export function esRetrato(src) {
  return (
    typeof src === "string" &&
    src.startsWith(`modules/${manifest.id}/`) &&
    !src.startsWith(`modules/${manifest.id}/assets/tokens/`)
  );
}

/** Busca un documento por flags.<módulo>.clave en una subcarpeta del compendio (actores, diarios…). */
export function buscarPorClave(carpeta, clave) {
  const dir = path.join(packAventura(), carpeta);
  if (!fs.existsSync(dir)) return null;
  for (const f of fs.readdirSync(dir).filter((n) => n.endsWith(".yml"))) {
    const doc = leerYaml(path.join(dir, f));
    if (doc?.flags?.[manifest.id]?.clave === clave || path.basename(f, ".yml") === clave) return doc;
  }
  return null;
}

/** Relleno en píxeles del lienzo (igual que SquareGrid#calculateDimensions de v13). */
export function relleno(escena) {
  const g = escena.grid.size;
  const p = escena.padding ?? 0.25;
  return {
    x: Math.ceil(p * escena.width * (1 / g)) * g,
    y: Math.ceil(p * escena.height * (1 / g)) * g,
  };
}

/** «C5» → índices (col 2, fila 4); «2.5,4» → unidades de casilla tal cual. */
export function parsearCasilla(texto) {
  const num = String(texto).match(/^(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)$/);
  if (num) return { col: Number(num[1]), fila: Number(num[2]) };
  const m = String(texto)
    .toUpperCase()
    .match(/^([A-Z]+)(\d+)$/);
  if (!m) throw new Error(`Casilla inválida «${texto}» (usa C5 o col,fila como 2.5,4)`);
  const col = [...m[1]].reduce((n, c) => n * 26 + (c.charCodeAt(0) - 64), 0) - 1;
  return { col, fila: Number(m[2]) - 1 };
}

/** Esquina superior izquierda de una casilla (o punto en unidades de casilla) en coordenadas del lienzo. */
export function casillaALienzo(escena, texto) {
  const { col, fila } = parsearCasilla(texto);
  const pad = relleno(escena);
  const g = escena.grid.size;
  return { x: Math.round(pad.x + col * g), y: Math.round(pad.y + fila * g) };
}

/** Busca un documento incrustado por prefijo de _id o por flags.<módulo>.clave. */
export function buscarIncrustado(escena, coleccion, ref) {
  const lista = escena[coleccion] ?? [];
  const porClave = lista.filter((d) => d.flags?.[manifest.id]?.clave === ref);
  const encontrados = porClave.length ? porClave : lista.filter((d) => d._id.startsWith(ref));
  if (encontrados.length !== 1)
    throw new Error(`«${ref}» coincide con ${encontrados.length} elementos de ${coleccion}`);
  return encontrados[0];
}

/** Ancho y alto de una imagen PNG, JPEG o WebP leyendo su cabecera. */
export function tamanoImagen(file) {
  const b = fs.readFileSync(file);
  if (b.readUInt32BE(0) === 0x89504e47) return { width: b.readUInt32BE(16), height: b.readUInt32BE(20) };
  if (b.toString("ascii", 0, 4) === "RIFF" && b.toString("ascii", 8, 12) === "WEBP") {
    const tipo = b.toString("ascii", 12, 16);
    if (tipo === "VP8X") return { width: 1 + b.readUIntLE(24, 3), height: 1 + b.readUIntLE(27, 3) };
    if (tipo === "VP8L") {
      const bits = b.readUInt32LE(21);
      return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 };
    }
    if (tipo === "VP8 ") return { width: b.readUInt16LE(26) & 0x3fff, height: b.readUInt16LE(28) & 0x3fff };
  }
  if (b[0] === 0xff && b[1] === 0xd8) {
    let i = 2;
    while (i < b.length) {
      const marca = b[i + 1];
      const largo = b.readUInt16BE(i + 2);
      if (marca >= 0xc0 && marca <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marca))
        return { width: b.readUInt16BE(i + 7), height: b.readUInt16BE(i + 5) };
      i += 2 + largo;
    }
  }
  throw new Error(`No sé leer el tamaño de ${file} (usa PNG, JPEG o WebP)`);
}

/** Ruta de Foundry (modules/<id>/…) de un fichero del proyecto. */
export function rutaFoundry(file) {
  return `modules/${manifest.id}/${path.relative(root, file).replaceAll("\\", "/")}`;
}

/** Muro nuevo en coordenadas del lienzo. */
export function crearMuro(c, tipo = "muro") {
  const base = TIPOS_MURO[tipo];
  if (!base) throw new Error(`Tipo de muro desconocido «${tipo}» (${Object.keys(TIPOS_MURO).join(", ")})`);
  return {
    _id: nuevoId(),
    c: c.map((n) => Math.round(n)),
    dir: 0,
    ds: 0,
    ...base,
    flags: { [manifest.id]: { tipo } },
  };
}
