/**
 * Genera IDs de documento de Foundry (16 caracteres [A-Za-z0-9]).
 *   npm run -s id        -> 1 ID
 *   npm run -s id -- 5   -> 5 IDs
 */
import { randomInt } from "node:crypto";
import { pathToFileURL } from "node:url";

const CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
export const nuevoId = () => Array.from({ length: 16 }, () => CHARS[randomInt(CHARS.length)]).join("");

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const n = Math.max(1, Number(process.argv[2]) || 1);
  for (let i = 0; i < n; i++) console.log(nuevoId());
}
