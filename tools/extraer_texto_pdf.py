"""
Extrae el texto de un PDF a un .txt con marcas de página, para hacer grep y citar páginas:

    python tools/extraer_texto_pdf.py "<pdf>" "<salida.txt>" [--desfase N] [--ocr] [--modo bloques|texto]

Cada página empieza con una línea `===== PAGE n =====`, donde n es la página del PDF. Si la numeración impresa
del libro no coincide con la del PDF (portada, créditos…), --desfase N escribe además `(impresa: n-N)` para
poder citar la página impresa.

--ocr: para PDF de solo imagen (sin capa de texto). Usa Tesseract (winget install UB-Mannheim.TesseractOCR,
en C:\\Program Files\\Tesseract-OCR) en inglés; la página se renderiza a ~2400 px de ancho y Tesseract lee cada columna entera.
Revisa el OCR al citar: puede confundir números (1/l, 0/O, 5/S) y los dados (d6/dó).

--modo texto: lee con get_text("text") en vez de por bloques ordenados. Si el texto sale con palabras partidas al
final de línea o con las columnas mezcladas, prueba el otro modo y compara una página con el PDF.

Requiere: pip install -r tools/requirements.txt
El texto se lee en orden de bloques (columnas de arriba abajo y de izquierda a derecha); en maquetaciones a dos
columnas, revisa las frases partidas al citar.
"""
import argparse
import subprocess
import sys
from pathlib import Path

import pymupdf

TESSERACT = Path(r"C:\Program Files\Tesseract-OCR\tesseract.exe")
ANCHO_OCR_PX = 2400


def ocr_pagina(page) -> str:
    """Renderiza la página a PNG y la pasa a tesseract.exe (--psm 1: detecta columnas y lee cada una entera)."""
    zoom = ANCHO_OCR_PX / page.rect.width
    pix = page.get_pixmap(matrix=pymupdf.Matrix(zoom, zoom), colorspace=pymupdf.csGRAY)
    res = subprocess.run(
        [str(TESSERACT), "stdin", "stdout", "-l", "eng", "--psm", "1"],
        input=pix.tobytes("png"),
        capture_output=True,
        check=True,
    )
    lineas = res.stdout.decode("utf-8", errors="replace").splitlines()
    return "\n".join(l.rstrip() for l in lineas if l.strip())


def texto_pagina(page, ocr: bool, modo: str = "bloques") -> str:
    """Texto de la página: OCR si se pide; si no, la capa de texto entera («texto») o por bloques ordenados."""
    if ocr:
        return ocr_pagina(page)
    if modo == "texto":
        return "\n".join(l.rstrip() for l in page.get_text("text").splitlines() if l.strip())
    bloques = page.get_text("blocks", sort=True)
    return "\n".join(b[4].strip() for b in bloques if b[6] == 0 and b[4].strip())


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("pdf", type=Path)
    parser.add_argument("salida", type=Path)
    parser.add_argument("--desfase", type=int, default=None, help="página del PDF - página impresa")
    parser.add_argument("--ocr", action="store_true", help="OCR con Tesseract (PDF de solo imagen)")
    parser.add_argument("--modo", choices=["bloques", "texto"], default="bloques",
                        help="bloques (por defecto, ordena columnas) o texto (evita palabras partidas)")
    args = parser.parse_args()

    if not args.pdf.exists():
        print(f"No encuentro el PDF: {args.pdf}")
        return 1
    if args.ocr and not TESSERACT.exists():
        print(f"No encuentro Tesseract en {TESSERACT}. Instálalo: winget install UB-Mannheim.TesseractOCR")
        return 1
    doc = pymupdf.open(args.pdf)
    partes = []
    for i, page in enumerate(doc, start=1):
        cabecera = f"===== PAGE {i} ====="
        if args.desfase is not None:
            cabecera += f" (impresa: {i - args.desfase})"
        partes.append(f"{cabecera}\n{texto_pagina(page, args.ocr, args.modo)}\n")
        if args.ocr:
            print(f"  página {i}/{len(doc)}", flush=True)
    args.salida.parent.mkdir(parents=True, exist_ok=True)
    args.salida.write_text("\n".join(partes), encoding="utf-8")
    print(f"OK {args.salida} ({len(doc)} páginas)")
    return 0

if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")  # tildes en la consola de Windows
    sys.exit(main())
