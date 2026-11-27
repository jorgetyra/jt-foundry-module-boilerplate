/**
 * Conversión del formato Universal VTT de Dungeondraft (.dd2vtt, también .uvtt) a datos de escena de Foundry.
 *
 * El fichero es JSON:
 *   resolution: { map_origin: {x,y}, map_size: {x,y}, pixels_per_grid }   (unidades: casillas)
 *   line_of_sight / objects_line_of_sight: [[{x,y}, …], …]               polilíneas en casillas
 *   portals: [{ position, bounds: [{x,y},{x,y}], rotation, closed, freestanding }]
 *   lights: [{ position: {x,y}, range, intensity, color: "AARRGGBB", shadows }]
 *   image: PNG o WebP en base64
 */
import { crearMuro, manifest, nuevoId, relleno } from "./lib.mjs";

/**
 * @param {object} uvtt      contenido del .dd2vtt ya parseado
 * @param {number} padding  relleno de la escena (fracción, p. ej. 0.25)
 * @param {number} distancia unidades de distancia por casilla (p. ej. 5 pies)
 */
export function convertirDd2vtt(uvtt, padding, distancia) {
  const res = uvtt.resolution;
  if (!res?.pixels_per_grid || !res.map_size)
    throw new Error("El fichero no tiene «resolution»: ¿es un .dd2vtt?");
  const ppg = res.pixels_per_grid;
  const width = Math.round(res.map_size.x * ppg);
  const height = Math.round(res.map_size.y * ppg);
  const pad = relleno({ grid: { size: ppg }, padding, width, height });
  const origen = res.map_origin ?? { x: 0, y: 0 };
  const px = (p) => [pad.x + (p.x - origen.x) * ppg, pad.y + (p.y - origen.y) * ppg];
  const origenFlag = (doc) => {
    doc.flags[Object.keys(doc.flags)[0]].origen = "dd2vtt";
    return doc;
  };

  const walls = [];
  for (const [lista, tipo] of [
    [uvtt.line_of_sight, "muro"],
    [uvtt.objects_line_of_sight, "muro"],
  ]) {
    for (const linea of lista ?? []) {
      for (let i = 0; i < linea.length - 1; i++) {
        const [x1, y1] = px(linea[i]);
        const [x2, y2] = px(linea[i + 1]);
        if (x1 === x2 && y1 === y2) continue;
        walls.push(origenFlag(crearMuro([x1, y1, x2, y2], tipo)));
      }
    }
  }
  for (const portal of uvtt.portals ?? []) {
    if (portal.bounds?.length !== 2) continue;
    const [x1, y1] = px(portal.bounds[0]);
    const [x2, y2] = px(portal.bounds[1]);
    const puerta = origenFlag(crearMuro([x1, y1, x2, y2], "puerta"));
    if (portal.closed === false) puerta.ds = 1;
    walls.push(puerta);
  }

  const lights = (uvtt.lights ?? []).map((luz) => {
    const [x, y] = px(luz.position);
    const dim = Math.round((luz.range ?? 4) * distancia);
    return {
      _id: nuevoId(),
      x: Math.round(x),
      y: Math.round(y),
      config: {
        dim,
        bright: Math.round(dim / 2),
        color: colorDe(luz.color),
        alpha: Math.min(1, Math.max(0.1, (luz.intensity ?? 1) * 0.5)),
      },
      flags: { [manifest.id]: { origen: "dd2vtt" } },
    };
  });

  return {
    ppg,
    width,
    height,
    walls,
    lights,
    imagen: decodificarImagen(uvtt.image),
  };
}

/** "ffeccd8b" (AARRGGBB) → "#eccd8b". */
function colorDe(argb) {
  const hex = String(argb ?? "").replace(/^#/, "");
  return hex.length === 8 ? `#${hex.slice(2)}` : hex.length === 6 ? `#${hex}` : null;
}

function decodificarImagen(base64) {
  if (!base64) throw new Error("El .dd2vtt no incluye la imagen («image»)");
  const datos = Buffer.from(base64.replace(/^data:[^,]+,/, ""), "base64");
  const ext = datos.toString("ascii", 8, 12) === "WEBP" ? "webp" : "png";
  return { datos, ext };
}
