"""
Extrae el texto de un PDF a un .txt con marcas de página, para hacer grep y citar páginas:

    python tools/extraer_texto_pdf.py "<pdf>" "<salida.txt>" [--desfase N]

Cada página empieza con una línea `===== PAGE n =====`, donde n es la página del PDF. Si la numeración impresa
del libro no coincide con la del PDF (portada, créditos…), --desfase N escribe además `(impresa: n-N)` para
poder citar la página impresa.

Requiere: pip install -r tools/requirements.txt
El texto se lee en orden de bloques (columnas de arriba abajo y de izquierda a derecha); en maquetaciones a dos
columnas, revisa las frases partidas al citar.
"""
import argparse
import sys
from pathlib import Path

import pymupdf


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("pdf", type=Path)
    parser.add_argument("salida", type=Path)
    parser.add_argument("--desfase", type=int, default=None, help="página del PDF - página impresa")
    args = parser.parse_args()

    if not args.pdf.exists():
        print(f"No encuentro el PDF: {args.pdf}")
        return 1
    doc = pymupdf.open(args.pdf)
    partes = []
    for i, page in enumerate(doc, start=1):
        cabecera = f"===== PAGE {i} ====="
        if args.desfase is not None:
            cabecera += f" (impresa: {i - args.desfase})"
        bloques = page.get_text("blocks", sort=True)
        texto = "\n".join(b[4].strip() for b in bloques if b[6] == 0 and b[4].strip())
        partes.append(f"{cabecera}\n{texto}\n")
    args.salida.parent.mkdir(parents=True, exist_ok=True)
    args.salida.write_text("\n".join(partes), encoding="utf-8")
    print(f"OK {args.salida} ({len(doc)} páginas)")
    return 0


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")  # tildes en la consola de Windows
    sys.exit(main())
