"""
Tokens circulares para el anillo dinámico de v13. El anillo NO recorta la imagen del token: el shader pinta el
sujeto encima del anillo, así que un retrato rectangular lo tapa. Por cada actor con retrato propio (`img` en
modules/<id>/…, salvo assets/tokens/ y .svg) genera, junto al retrato, `<retrato>-token.webp`: un cuadrado del
retrato dentro de un círculo blanco con el borde transparente, del tamaño del interior del anillo.

    python tools/mapas/tokens.py [--solo <retrato>] [--vista build/vistas/tokens.png]

Recorte por retrato en tools/mapas/config.json → tokens.recortes: {"<retrato sin extensión>": [cx, y, lado]}, en
fracciones del ANCHO del retrato (la y también): centro horizontal, borde superior y lado del cuadrado. Valores
negativos o mayores que 1 dejan margen blanco. Sin recorte: el cuadrado más grande, centrado y desde arriba.
Ajusta a ojo mirando la vista y vuelve a ejecutar; después, `npm run -s escena -- anillos`.

Requiere: pip install -r tools/requirements.txt
"""
import argparse
import json
import sys
from pathlib import Path

import yaml
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[2]
CONFIG = json.loads((Path(__file__).parent / "config.json").read_text(encoding="utf-8"))["tokens"]
MANIFEST = json.loads((ROOT / "module.json").read_text(encoding="utf-8"))
PREFIJO = f"modules/{MANIFEST['id']}/"


def retratos():
    """Rutas locales de los retratos propios de los actores del compendio Adventure."""
    pack = next((p for p in MANIFEST.get("packs", []) if p.get("type") == "Adventure"), None)
    if not pack:
        sys.exit("module.json no declara ningún compendio de tipo Adventure")
    vistos = set()
    for f in sorted((ROOT / "src/packs" / pack["name"] / "actores").glob("*.yml")):
        img = (yaml.safe_load(f.read_text(encoding="utf-8")) or {}).get("img") or ""
        if not img.startswith(PREFIJO) or img.startswith(f"{PREFIJO}assets/tokens/") or img.endswith(".svg"):
            continue
        ruta = ROOT / img[len(PREFIJO):]
        if ruta in vistos:
            continue
        vistos.add(ruta)
        if not ruta.exists():
            print(f"AVISO: no existe {ruta.relative_to(ROOT)} (actor {f.name})")
            continue
        yield ruta


def recorte(nombre, ancho, alto):
    if nombre in CONFIG["recortes"]:
        return CONFIG["recortes"][nombre]
    lado = min(ancho, alto) / ancho
    return [0.5, 0, lado]


def generar(ruta):
    retrato = Image.open(ruta).convert("RGB")
    w = retrato.width
    cx, y0, lado = recorte(ruta.stem, w, retrato.height)
    x0, y0, lado = round(cx * w - lado * w / 2), round(y0 * w), round(lado * w)
    # pegar el retrato desplazado (no crop, que rellena de negro lo que se sale)
    cuadrado = Image.new("RGB", (lado, lado), "white")
    cuadrado.paste(retrato, (-x0, -y0))
    px = CONFIG["px"]
    dentro = round(px * CONFIG["diametro"])
    cuadrado = cuadrado.resize((dentro, dentro), Image.LANCZOS)
    mascara = Image.new("L", (dentro * 4, dentro * 4), 0)  # 4× para suavizar el borde
    ImageDraw.Draw(mascara).ellipse((0, 0, dentro * 4 - 1, dentro * 4 - 1), fill=255)
    mascara = mascara.resize((dentro, dentro), Image.LANCZOS)
    token = Image.new("RGBA", (px, px), (0, 0, 0, 0))
    margen = (px - dentro) // 2
    token.paste(cuadrado, (margen, margen), mascara)
    destino = ruta.with_name(f"{ruta.stem}-token.webp")
    token.save(destino, quality=90)
    print(f"OK {destino.relative_to(ROOT)}")
    return destino


def vista(tokens, salida):
    """Hoja de revisión con un anillo negro simulado alrededor de cada token."""
    t, cols = 240, 5
    filas = (len(tokens) + cols - 1) // cols
    hoja = Image.new("RGB", (cols * (t + 10) + 10, filas * (t + 30) + 10), "#d9d9d9")
    d = ImageDraw.Draw(hoja)
    for i, ruta in enumerate(tokens):
        x, y = 10 + (i % cols) * (t + 10), 10 + (i // cols) * (t + 30)
        ficha = Image.new("RGBA", (t, t), (0, 0, 0, 0))
        ImageDraw.Draw(ficha).ellipse((0, 0, t - 1, t - 1), fill=(25, 25, 30, 255))
        ficha.alpha_composite(Image.open(ruta).convert("RGBA").resize((t, t), Image.LANCZOS))
        hoja.paste(ficha, (x, y), ficha)
        d.text((x, y + t + 6), ruta.stem.removesuffix("-token"), fill="black")
    salida.parent.mkdir(parents=True, exist_ok=True)
    hoja.save(salida)
    print(f"Vista: {salida.relative_to(ROOT)}")


def main():
    ap = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    ap.add_argument("--solo", help="genera solo este retrato (nombre sin extensión)")
    ap.add_argument("--vista", default="build/vistas/tokens.png", help="hoja de revisión ('' para no generarla)")
    a = ap.parse_args()
    tokens = [generar(r) for r in retratos() if not a.solo or r.stem == a.solo]
    if not tokens:
        print("No hay retratos propios en los actores.")
        return 0
    if a.vista:
        vista(tokens, ROOT / a.vista)
    return 0


if __name__ == "__main__":
    sys.exit(main())
