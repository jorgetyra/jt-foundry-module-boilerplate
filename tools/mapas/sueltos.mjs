/**
 * Extremos de muro sueltos: puntas que no tocan ningún otro muro y por las que se cuela la visión (rendijas). Para
 * cada una propone el conector hasta el punto más cercano de otro muro, como comando `muro añadir` listo para
 * ejecutar, si está a --max casillas o menos; las demás se revisan en la vista (pueden ser muros que acaban en el
 * borde o en mobiliario a propósito).
 */
import { leerEscena, manifest, relleno } from "./lib.mjs";

/** Punto del segmento c = [ax, ay, bx, by] más cercano a (x, y), y su distancia. */
function masCercano(x, y, [ax, ay, bx, by]) {
  const dx = bx - ax;
  const dy = by - ay;
  const largo = dx * dx + dy * dy;
  const t = largo === 0 ? 0 : Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / largo));
  const qx = ax + t * dx;
  const qy = ay + t * dy;
  return { d: Math.hypot(qx - x, qy - y), x: qx, y: qy };
}

/**
 * @param {string} clave   escena
 * @param {object} o
 * @param {number} o.tol   distancia (px del lienzo) a la que un extremo se da por unido a otro muro
 * @param {number} o.max   distancia máxima (casillas) para proponer un conector
 */
export function extremosSueltos(clave, { tol, max }) {
  const e = leerEscena(clave);
  const g = e.grid.size;
  const pad = relleno(e);
  const casilla = (x, y) => `${((x - pad.x) / g).toFixed(3)},${((y - pad.y) / g).toFixed(3)}`;
  const muros = e.walls ?? [];
  let sueltos = 0;
  for (const w of muros) {
    for (const [x, y] of [w.c.slice(0, 2), w.c.slice(2, 4)]) {
      const otros = muros.filter((o) => o !== w).map((o) => masCercano(x, y, o.c));
      const cerca = otros.reduce((a, b) => (b.d < a.d ? b : a), { d: Infinity });
      if (cerca.d <= tol) continue;
      sueltos++;
      const tipo = w.flags?.[manifest.id]?.tipo ?? "muro";
      const aviso = `  ${w._id.slice(0, 4)} (${tipo}) en ${casilla(x, y)}: otro muro a ${(cerca.d / g).toFixed(2)} casillas`;
      if (cerca.d <= max * g)
        console.log(
          `${aviso}\n      npm run -s escena -- muro ${clave} añadir ${casilla(x, y)} ${casilla(cerca.x, cerca.y)}`
        );
      else console.log(`${aviso} (revísalo en la vista)`);
    }
  }
  console.log(sueltos ? `${sueltos} extremos sueltos` : "Ningún extremo suelto");
}
