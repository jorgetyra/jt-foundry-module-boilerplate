"""
Genera una imagen de revisión de una escena: el mapa con la rejilla etiquetada (A1 = casilla superior izquierda),
los muros coloreados por tipo, las puertas, los tokens, las notas y las luces. Sirve para confirmar el trabajo
sin abrir Foundry y para pedir ajustes por casilla («la puerta de C5 es secreta»).

    python tools/mapas/vista.py <clave|escena.yml> [--capas rejilla,muros,regiones,tokens,notas,luces] [--zona B2:H9]
                                [--ids] [--escala 0.5] [--salida build/vistas/<clave>.png]

--ids muestra los 4 primeros caracteres del _id de cada muro (para «borra el muro a1B2»); los tokens, notas y
luces siempre lo muestran. --zona amplía un rectángulo de casillas.

Requiere: pip install -r tools/requirements.txt
"""
import argparse
import json
import re
import sys
from math import ceil
from pathlib import Path

import yaml
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[2]
COLORES = {
    "muro": (230, 40, 40),
    "puerta": (40, 200, 60),
    "secreta": (180, 60, 230),
    "ventana": (40, 190, 235),
    "borde": (255, 150, 0),
    "vacio": (255, 150, 0),
}
BANDA = 34  # margen para las etiquetas de la rejilla
LEYENDA = 54  # franja inferior con la leyenda (hasta dos líneas)


def fuente(tam):
    for nombre in ("segoeui.ttf", "arial.ttf", "DejaVuSans.ttf"):  # con acentos y eñes
        try:
            return ImageFont.truetype(nombre, tam)
        except OSError:
            continue
    try:
        return ImageFont.load_default(size=tam)
    except TypeError:  # Pillow < 10.1
        return ImageFont.load_default()


def letras(n):
    s = ""
    n += 1
    while n:
        n, r = divmod(n - 1, 26)
        s = chr(65 + r) + s
    return s


def parsear_casilla(texto):
    m = re.fullmatch(r"([A-Za-z]+)(\d+)", texto)
    if not m:
        raise ValueError(f"Casilla inválida {texto}")
    col = 0
    for c in m.group(1).upper():
        col = col * 26 + ord(c) - 64
    return col - 1, int(m.group(2)) - 1


def cargar_escena(ref):
    if ref.endswith((".yml", ".yaml")):
        return Path(ref).stem, yaml.safe_load(Path(ref).read_text(encoding="utf-8"))
    manifest = json.loads((ROOT / "module.json").read_text(encoding="utf-8"))
    pack = next(p for p in manifest.get("packs", []) if p["type"] == "Adventure")
    file = ROOT / "src/packs" / pack["name"] / "escenas" / f"{ref}.yml"
    return ref, yaml.safe_load(file.read_text(encoding="utf-8"))


def color_hex(texto, defecto):
    m = re.fullmatch(r"#?([0-9a-fA-F]{6})", str(texto or ""))
    return tuple(int(m.group(1)[i : i + 2], 16) for i in (0, 2, 4)) if m else defecto


def tipo_muro(w):
    for flags in (w.get("flags") or {}).values():
        if isinstance(flags, dict) and flags.get("tipo"):
            return flags["tipo"]
    return {1: "puerta", 2: "secreta"}.get(w.get("door"), "muro" if w.get("sight", 20) else "ventana")


def main() -> int:
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("escena")
    p.add_argument("--capas", default="rejilla,muros,regiones,tokens,notas,luces")
    p.add_argument("--zona", help="rectángulo de casillas, p. ej. B2:H9")
    p.add_argument("--ids", action="store_true", help="etiqueta los muros con su _id corto")
    p.add_argument("--escala", type=float)
    p.add_argument("--salida", type=Path)
    args = p.parse_args()
    capas = set(args.capas.split(","))

    clave, e = cargar_escena(args.escena)
    g = e["grid"]["size"]
    w, h = e["width"], e["height"]
    padding = e.get("padding", 0.25)
    pad_x = ceil(padding * w * (1 / g)) * g
    pad_y = ceil(padding * h * (1 / g)) * g

    # Recorte (en coordenadas del lienzo): la imagen más lo que haya fuera de ella, con una casilla de margen
    x0, y0, x1, y1 = pad_x, pad_y, pad_x + w, pad_y + h
    for t in e.get("tokens") or []:
        x0, y0 = min(x0, t["x"] - g), min(y0, t["y"] - g)
        x1, y1 = max(x1, t["x"] + (t.get("width", 1) + 1) * g), max(y1, t["y"] + (t.get("height", 1) + 1) * g)
    if args.zona:
        a, b = args.zona.upper().split(":")
        (ca, fa), (cb, fb) = parsear_casilla(a), parsear_casilla(b)
        x0, y0 = pad_x + min(ca, cb) * g, pad_y + min(fa, fb) * g
        x1, y1 = pad_x + (max(ca, cb) + 1) * g, pad_y + (max(fa, fb) + 1) * g
    esc = args.escala or min(2.0 if args.zona else 1.0, 2400 / max(x1 - x0, y1 - y0))

    def P(x, y):
        return ((x - x0) * esc + BANDA, (y - y0) * esc + BANDA)

    alto_mapa = int((y1 - y0) * esc) + BANDA
    lienzo = Image.new("RGB", (int((x1 - x0) * esc) + BANDA, alto_mapa + LEYENDA), (40, 40, 40))
    src = str((e.get("background") or {}).get("src") or "")
    fondo = ROOT / re.sub(r"^modules/[^/]+/", "", src) if src else None
    if fondo and fondo.exists():
        img = Image.open(fondo).convert("RGB").resize((max(1, int(w * esc)), max(1, int(h * esc))))
        lienzo.paste(img, tuple(int(v) for v in P(pad_x, pad_y)))
    else:
        print(f"AVISO: no encuentro la imagen de fondo ({src}); se dibuja sin ella.")
    capa = Image.new("RGBA", lienzo.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(capa)
    f_peq, f_med = fuente(max(11, int(13 * min(esc * 1.5, 1.6)))), fuente(16)
    grosor = max(2, int(5 * esc))

    def etiqueta(x, y, texto, color=(255, 255, 255, 230), fondo_=(0, 0, 0, 170), f=None):
        f = f or f_peq
        caja = d.textbbox((x, y), texto, font=f)
        d.rectangle((caja[0] - 2, caja[1] - 1, caja[2] + 2, caja[3] + 1), fill=fondo_)
        d.text((x, y), texto, fill=color, font=f)

    cols, filas = ceil(w / g), ceil(h / g)
    if "rejilla" in capas:
        for c in range(cols + 1):
            X, _ = P(pad_x + c * g, 0)
            d.line((X, BANDA, X, alto_mapa), fill=(255, 255, 255, 60))
        for r in range(filas + 1):
            _, Y = P(0, pad_y + r * g)
            d.line((BANDA, Y, lienzo.width, Y), fill=(255, 255, 255, 60))

    if "luces" in capas:
        for luz in e.get("lights") or []:
            radio = (luz.get("config") or {}).get("dim", 0) / e["grid"].get("distance", 5) * g * esc
            X, Y = P(luz["x"], luz["y"])
            d.ellipse((X - radio, Y - radio, X + radio, Y + radio), fill=(255, 220, 80, 40), outline=(255, 220, 80, 160))
            etiqueta(X + 4, Y + 4, f"luz {luz['_id'][:4]}", color=(255, 230, 120, 255))

    if "muros" in capas:
        for m in e.get("walls") or []:
            tipo = tipo_muro(m)
            color = COLORES.get(tipo, (160, 160, 160)) + (235,)
            a, b = P(m["c"][0], m["c"][1]), P(m["c"][2], m["c"][3])
            d.line((*a, *b), fill=color, width=grosor)
            mx, my = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2
            if tipo in ("puerta", "secreta"):
                r = grosor * 1.6
                d.rectangle((mx - r, my - r, mx + r, my + r), fill=color, outline=(0, 0, 0, 255))
            if args.ids:
                etiqueta(mx + 3, my + 3, m["_id"][:4], color=color)

    if "regiones" in capas:
        for reg in e.get("regions") or []:
            color = color_hex(reg.get("color"), (127, 127, 127)) + (255,)
            for forma in reg.get("shapes") or []:
                if forma.get("type") != "rectangle" or forma.get("hole"):
                    continue
                a = P(forma["x"], forma["y"])
                b = P(forma["x"] + forma["width"], forma["y"] + forma["height"])
                d.rectangle((*a, *b), outline=color, width=max(2, grosor // 2), fill=color[:3] + (50,))
                destino = next(
                    (c["system"].get("destination", "") for c in reg.get("behaviors") or [] if c.get("type") == "teleportToken"),
                    "",
                )
                flecha = f" → {destino.split('.')[-1][:4]}" if destino else ""
                etiqueta(a[0] + 2, b[1] + 2, f"{reg.get('name', '')} [{reg['_id'][:4]}]{flecha}", color=color)

    if "notas" in capas:
        tipos = {}
        cfg = ROOT / "tools/mapas/config.json"
        if cfg.exists():
            tipos = json.loads(cfg.read_text(encoding="utf-8")).get("tiposNota", {})
        for n in e.get("notes") or []:
            X, Y = P(n["x"], n["y"])
            r = max(6, 12 * esc)
            tipo = next((f.get("tipo") for f in (n.get("flags") or {}).values() if isinstance(f, dict)), None)
            color = color_hex((n.get("texture") or {}).get("tint") or tipos.get(tipo, {}).get("color"), (60, 120, 255))
            d.ellipse((X - r, Y - r, X + r, Y + r), fill=color + (230,), outline=(255, 255, 255, 255))
            etiqueta(X + r + 2, Y - r, f"{n.get('text') or ''} [{n['_id'][:4]}]", color=color + (255,))

    if "tokens" in capas:
        for t in e.get("tokens") or []:
            X, Y = P(t["x"], t["y"])
            W, H = t.get("width", 1) * g * esc, t.get("height", 1) * g * esc
            color = (255, 230, 0, 255) if not t.get("hidden") else (150, 150, 150, 255)
            d.rectangle((X, Y, X + W, Y + H), outline=color, width=max(2, grosor // 2))
            etiqueta(X + 2, Y + 2, f"{t.get('name', '?')} [{t['_id'][:4]}]", color=color)

    # Bandas de etiquetas (encima de todo) y leyenda en la franja inferior
    d.rectangle((0, 0, lienzo.width, BANDA), fill=(40, 40, 40, 255))
    d.rectangle((0, 0, BANDA, alto_mapa), fill=(40, 40, 40, 255))
    d.rectangle((0, alto_mapa, lienzo.width, lienzo.height), fill=(25, 25, 25, 255))
    if "rejilla" in capas:
        for c in range(cols):
            X, _ = P(pad_x + (c + 0.5) * g, 0)
            if BANDA <= X <= lienzo.width:
                d.text((X - 6, 8), letras(c), fill=(255, 255, 255, 255), font=f_peq)
        for r in range(filas):
            _, Y = P(0, pad_y + (r + 0.5) * g)
            if BANDA <= Y <= alto_mapa:
                d.text((4, Y - 8), str(r + 1), fill=(255, 255, 255, 255), font=f_peq)
    titulo = f"{e.get('name', clave)} · rejilla {g}px = {e['grid'].get('distance')} {e['grid'].get('units', '')}   "
    xl = 8
    d.text((xl, alto_mapa + 7), titulo, fill=(255, 255, 255, 255), font=f_med)
    xl += d.textlength(titulo, font=f_med)
    leyenda = [(t, COLORES[t]) for t in ("muro", "puerta", "secreta", "ventana", "borde")]
    leyenda += [("token", (255, 230, 0)), ("oculto", (150, 150, 150)), ("nota", (200, 160, 80)), ("región", (127, 127, 127)), ("luz", (255, 220, 80))]
    yl = alto_mapa + 7
    for texto, color in leyenda:
        ancho = 30 + d.textlength(texto, font=f_med)
        if xl + ancho > lienzo.width:
            xl, yl = 8, yl + 22
        d.rectangle((xl, yl + 4, xl + 14, yl + 14), fill=color + (255,))
        d.text((xl + 18, yl), texto, fill=(230, 230, 230, 255), font=f_med)
        xl += ancho

    salida = args.salida or ROOT / "build/vistas" / f"{clave}{'-' + args.zona.replace(':', '-') if args.zona else ''}.png"
    salida.parent.mkdir(parents=True, exist_ok=True)
    Image.alpha_composite(lienzo.convert("RGBA"), capa).convert("RGB").save(salida)
    print(f"OK {salida}")
    return 0


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")  # tildes en la consola de Windows
    sys.exit(main())
