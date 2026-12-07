"""Gráficos del caso despegar-paquetes: el paquete contra el mismo vuelo y el mismo hotel comprados sueltos.

Regenerable = auditable. Ningún número está escrito a mano acá:

- g1_paquete_vs_partes: por ruta, cuánto más barato (o más caro) salió el paquete que el mismo vuelo más el
  mismo hotel sueltos, antes del descuento por medio de pago (la base comparable). Los montos salen de
  `PAGOS` en `scripts/analysis/despegar-paquetes.py`, que los copia del "Detalle del pago" de cada captura
  y verifica que los renglones sumen el total. A la derecha, el renglón "Ahorro paquete" que mostraba el
  pago del paquete.
- g2_camino_del_vuelo: qué apareció de paquete u hotel en cada paso de la compra del vuelo solo, por ruta.
  Lee la codificación propia `data/despegar-paquetes/camino-vuelo.csv` (de las capturas y del texto de cada
  pantalla del campo del 2026-12-07).

Estilo de la serie: constantes de `scripts/charts/despegar-cross-selling.py` (FG #111111, GRAY #8a8a8a,
BG #f8f9fa, DejaVu Sans, título bold a la izquierda, footer de atribución abajo a la izquierda, 1495 x 887 px).

Correr desde la raíz del repo:  python3 scripts/charts/despegar-paquetes.py
"""

import csv
import importlib.util
import textwrap
from pathlib import Path

import matplotlib.pyplot as plt
from matplotlib.patches import FancyBboxPatch

FG = "#111111"
GRAY = "#8a8a8a"
LIGHT = "#d5d8dc"
BG = "#f8f9fa"
DARK = "#2f74dd"
AMBER = "#c2571a"
CRIT = "#d03b3b"

plt.rcParams.update({
    "font.family": "DejaVu Sans",
    "text.color": FG,
    "figure.facecolor": BG,
    "axes.facecolor": BG,
    "svg.fonttype": "none",
})

RAIZ = Path(__file__).resolve().parents[2]
CASO = RAIZ / "data" / "despegar-paquetes"
OUT = RAIZ / "public" / "projects" / "despegar-paquetes"
OUT.mkdir(parents=True, exist_ok=True)

FIGSIZE = (14.95, 8.87)
DPI = 100

spec = importlib.util.spec_from_file_location("analisis", RAIZ / "scripts" / "analysis" / "despegar-paquetes.py")
analisis = importlib.util.module_from_spec(spec)
spec.loader.exec_module(analisis)
PAGOS = analisis.PAGOS

NOMBRES = {"R1": "Río de Janeiro", "R2": "Florianópolis", "R3": "Punta Cana, todo incluido", "R4": "Bariloche"}


def footer(fig, texto: str) -> None:
    fig.text(0.02, 0.025, "\n".join(textwrap.wrap(texto, 150)), fontsize=13, color=GRAY,
             ha="left", va="bottom")


def titulo(fig, texto: str, size: float = 23) -> None:
    fig.text(0.02, 0.965, texto, fontsize=size, fontweight="bold", color=FG, ha="left", va="top")


def subtitulo(fig, texto: str) -> None:
    fig.text(0.02, 0.895, texto, fontsize=15, color=GRAY, ha="left", va="top")


def miles(n: float) -> str:
    return f"{n:,.0f}".replace(",", ".")


def pct(x: float) -> str:
    return f"{x:.1f}".replace(".", ",") + "%"


def monto(moneda: str, n: float) -> str:
    return ("US$" if moneda == "USD" else "$") + miles(abs(n))


# ---------------------------------------------------------------------------------------------
# g1 · Paquete contra partes, base B (antes del descuento por medio de pago)
# ---------------------------------------------------------------------------------------------
filas = []
for ruta, d in PAGOS.items():
    PB, VB, HB = (d[k]["total"] + analisis.medio(d[k]) for k in "PVH")
    partes = VB + HB
    dif = partes - PB
    filas.append({
        "ruta": ruta, "moneda": d["moneda"], "dif": dif, "pct": 100 * dif / partes,
        "rotulo": -d["P"]["renglones"].get("ahorro_paquete", 0),
    })

mas_baratas = [f for f in filas if f["dif"] > 0]
mas_caras = [f for f in filas if f["dif"] < 0]
lo, hi = min(f["pct"] for f in mas_baratas), max(f["pct"] for f in mas_baratas)

fig = plt.figure(figsize=FIGSIZE, dpi=DPI)
titulo(fig, f"En {len(mas_baratas)} de {len(filas)} rutas el paquete salió más barato, por {pct(lo)} a {pct(hi)}; "
            f"en {NOMBRES[mas_caras[0]['ruta']]}, más caro", size=21)
subtitulo(fig, "Paquete contra el mismo vuelo y el mismo hotel cotizados sueltos en Despegar, el mismo día. "
               "Dos adultos, 3 al 10 de febrero de 2027.")

ax = fig.add_axes([0.25, 0.2, 0.47, 0.56])
ys = list(range(len(filas)))[::-1]
for y, f in zip(ys, filas):
    color = DARK if f["dif"] > 0 else CRIT
    ax.barh(y, f["pct"], height=0.55, color=color)
    lado = "más barato" if f["dif"] > 0 else "más caro"
    txt = f"{pct(abs(f['pct']))} {lado}\n{monto(f['moneda'], f['dif'])} para dos"
    if f["dif"] > 0:
        ax.text(f["pct"] + 0.15, y, txt, va="center", ha="left", fontsize=14, color=FG)
    else:
        ax.text(f["pct"] - 0.15, y, txt, va="center", ha="right", fontsize=14, color=CRIT)
    fig.text(0.02, 0.2 + 0.56 * (y + 0.5) / len(filas), NOMBRES[f["ruta"]], fontsize=16, fontweight="bold",
             va="center", ha="left")
    rot = f"US${miles(f['rotulo'])}" if f["rotulo"] else "no aparece"
    fig.text(0.86, 0.2 + 0.56 * (y + 0.5) / len(filas), rot, fontsize=16, va="center", ha="center",
             color=AMBER if f["rotulo"] else GRAY)

ax.axvline(0, color=FG, lw=1.2)
ax.set_xlim(-10.5, 6)
ax.set_ylim(-0.6, len(filas) - 0.4)
ax.set_yticks([])
ax.set_xticks([])
for s in ax.spines.values():
    s.set_visible(False)
ax.text(0.15, len(filas) - 0.45, "paquete más barato →", fontsize=12, color=GRAY, ha="left", va="bottom")
ax.text(-0.15, len(filas) - 0.45, "← paquete más caro", fontsize=12, color=GRAY, ha="right", va="bottom")
fig.text(0.86, 0.775, "El pago del paquete decía\n\"Ahorro paquete\"", fontsize=13, color=GRAY,
         ha="center", va="bottom")

footer(fig, "Campo propio en despegar.com.ar, 7 de diciembre de 2026, sin iniciar sesión, hasta la pantalla de pago. "
            "Diferencia: (vuelo + hotel sueltos) menos paquete, sobre vuelo + hotel, antes del descuento por medio de "
            "pago que el sitio trae marcado. Río, Florianópolis y Punta Cana en dólares (el pago se muestra así); "
            "Bariloche en pesos. Elaboración propia; cuentas en scripts/analysis/despegar-paquetes.py.")
fig.savefig(OUT / "g1_paquete_vs_partes.png", dpi=DPI)
plt.close(fig)

# ---------------------------------------------------------------------------------------------
# g2 · Qué ofrece cada paso de la compra del vuelo solo
# ---------------------------------------------------------------------------------------------
with open(CASO / "camino-vuelo.csv", newline="", encoding="utf-8") as fh:
    cod = list(csv.DictReader(fh))

pasos = ["Resultados", "Tarifa", "Asistencia", "Pago"]
rutas = list(dict.fromkeys(c["ruta"] for c in cod))
celda = {(c["ruta"], c["paso"]): c for c in cod}
con_precio = sum(1 for c in cod if c["codigo"] == "paquete_con_precio")
genericos = sum(1 for c in cod if c["codigo"] == "generico")

fig = plt.figure(figsize=FIGSIZE, dpi=DPI)
titulo(fig, ("Comprando sólo el vuelo, el paquete con su precio no apareció en ningún paso"
             if con_precio == 0 else
             f"Comprando sólo el vuelo, el paquete con su precio apareció en {con_precio} de {len(cod)} pasos"),
       size=21)
subtitulo(fig, f"Recorrí {len(cod)} pasos en cuatro rutas, de los resultados al pago. "
               f"Lo más cercano fueron {genericos} menciones sin precio.")

x0, y0, w, h = 0.25, 0.17, 0.73, 0.64
cw, rh = w / len(pasos), h / len(rutas)
for j, p in enumerate(pasos):
    fig.text(x0 + cw * (j + 0.5), y0 + h + 0.02, p, fontsize=16, fontweight="bold", ha="center", va="bottom")
for i, r in enumerate(rutas):
    yc = y0 + h - rh * (i + 0.5)
    nombre = NOMBRES[r.split()[0]]
    fig.text(0.02, yc, nombre, fontsize=15, fontweight="bold", va="center", ha="left")
    for j, p in enumerate(pasos):
        c = celda[(r, p)]
        gen = c["codigo"] == "generico"
        box = FancyBboxPatch((x0 + cw * j + 0.006, y0 + h - rh * (i + 1) + 0.008), cw - 0.012, rh - 0.016,
                             boxstyle="round,pad=0,rounding_size=0.008", transform=fig.transFigure,
                             facecolor="#fbe9dd" if gen else "#eceef0", edgecolor=AMBER if gen else LIGHT, lw=1.2)
        fig.add_artist(box)
        t = c["texto"] if gen else "sin paquete con precio"
        fig.text(x0 + cw * (j + 0.5), yc, "\n".join(textwrap.wrap(t, 24)), fontsize=12.5,
                 color=AMBER if gen else GRAY, ha="center", va="center")

footer(fig, "Campo propio en despegar.com.ar, 7 de diciembre de 2026, sin iniciar sesión. Codificación propia de las "
            "capturas y del texto de cada pantalla (data/despegar-paquetes/camino-vuelo.csv). En Bariloche, el paso "
            "de tarifa lleva al carrito; en Punta Cana, el aviso lleva el logo de República Dominicana. "
            "El pago de Río, Florianópolis y Punta Cana ofrecía un cupón de hasta 30% en productos seleccionados.")
fig.savefig(OUT / "g2_camino_del_vuelo.png", dpi=DPI)
plt.close(fig)

print("ok:", sorted(p.name for p in OUT.glob("*.png")))
