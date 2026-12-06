"""Gráficos del caso despegar-home-app: el circuito de regreso de la app de Despegar.

Regenerable = auditable. Ningún número está escrito a mano acá:

- g1_circuito: los seis pasos del circuito de regreso (búsqueda sin compra, alerta, permiso,
  aviso, vuelta, compra) y en qué estado los vi en mi prueba
  (`data/despegar-home-app/circuito.csv`, codificación propia de las capturas C1 a C29).
- g2_capturas: cuatro capturas propias, recortadas sin la barra de estado
  (`data/despegar-home-app/campo/`), en el orden en que se corta el circuito.
- g3_aperturas: mi cuenta de aperturas por cada tanda de avisos a 10.000 alertas, con los
  benchmarks de Airship 2025; las constantes y la fórmula se importan de
  `scripts/analysis/despegar-home-app.py`, que es la única copia.

Estilo de la serie: fondo claro, título bold a la izquierda, ejes grises, footer de
atribución abajo a la izquierda (constantes de `scripts/charts/pasajes-chatgpt.py`).
Emite los dos idiomas: `<nombre>.png` es el castellano y `<nombre>.en.png` el inglés. Las capturas
de g2 son de la app en castellano en los dos idiomas; cambian los rótulos, el título y el pie.

Correr desde la raíz del repo:  python3 scripts/charts/despegar-home-app.py
"""

import csv
import importlib.util
import textwrap
from pathlib import Path

import matplotlib.pyplot as plt
from matplotlib.patches import FancyArrowPatch, FancyBboxPatch
from PIL import Image

FG = "#111111"
GRAY = "#8a8a8a"
LIGHT = "#d5d8dc"
BG = "#f8f9fa"
DARK = "#2f74dd"
AMBER = "#c2571a"

plt.rcParams.update({
    "font.family": "DejaVu Sans",
    "text.color": FG,
    "axes.labelcolor": FG,
    "xtick.color": FG,
    "ytick.color": FG,
    "figure.facecolor": BG,
    "axes.facecolor": BG,
    "svg.fonttype": "none",
})

RAIZ = Path(__file__).resolve().parents[2]
CASO = RAIZ / "data" / "despegar-home-app"
OUT = RAIZ / "public" / "projects" / "despegar-home-app"
OUT.mkdir(parents=True, exist_ok=True)

FIGSIZE = (14.95, 8.87)
DPI = 100


def footer(fig, texto: str) -> None:
    fig.text(0.02, 0.025, "\n".join(textwrap.wrap(texto, 150)), fontsize=13, color=GRAY,
             ha="left", va="bottom")


def titulo(fig, texto: str, size: float = 24) -> None:
    fig.text(0.02, 0.965, texto, fontsize=size, fontweight="bold", color=FG, ha="left", va="top")


def miles(n: float) -> str:
    return f"{n:,.0f}".replace(",", ".")


# ---------------------------------------------------------------------------------------------
# g1 · El circuito de regreso, paso por paso
# ---------------------------------------------------------------------------------------------
ESTILO = {  # estado -> (color del borde y de la etiqueta, relleno)
    "hecho": (DARK, "#e6effc"),
    "con fricción": (GRAY, "#eeeff1"),
    "desconectado": (AMBER, "#fbece4"),
    "sin dato": (GRAY, BG),
}
ETIQUETA = {
    "es": {"hecho": "está hecho", "con fricción": "está, con fricción", "desconectado": "no se conecta",
           "sin dato": "sin dato"},
    "en": {"hecho": "built", "con fricción": "with friction", "desconectado": "not connected",
           "sin dato": "no data"},
}
# Traducción de las columnas de texto de circuito.csv, por número de paso. El estado sale del CSV.
PASOS_EN = {
    "1": ("Search without a purchase", "\"Continúa tu búsqueda\" (continue your search) at the top of the home, signed in or not"),
    "2": ("Alert created", "SOFIA asks for a price cap and, after signing in, I had to ask again; the Mi Cuenta form starts empty"),
    "3": ("Visible permission", "Asked with a reason in the welcome screens; not asked when creating the alert, on either path"),
    "4": ("Notification seen", "Quiet permission: Notification Center only; 4 promotions arrived, none from the alert"),
    "5": ("Return with context", "The search card has no price and the alert is not on the home"),
    "6": ("Purchase", "Cannot be seen from outside: it is what the experiment measures"),
}

with (CASO / "circuito.csv").open(encoding="utf-8") as f:
    pasos = list(csv.DictReader(f))
desconocidos = {p["estado"] for p in pasos} - set(ESTILO)
assert not desconocidos, f"estados sin estilo: {desconocidos}"
assert set(PASOS_EN) == {p["paso"] for p in pasos}, "falta traducir un paso de circuito.csv"
cuenta = {e: sum(p["estado"] == e for p in pasos) for e in ESTILO}

G1 = {
    "es": {
        "titulo": f"En mi prueba, el circuito para traer de vuelta a quien buscó tiene sus piezas,\n"
                  f"pero se corta en {cuenta['desconectado']} de sus {len(pasos)} pasos",
        "sub": f"{cuenta['hecho']} paso hecho, {cuenta['con fricción']} con fricción, "
               f"{cuenta['desconectado']} sin conexión con el anterior y {cuenta['sin dato']} que no se ve desde afuera",
        "pie": "Relevamiento propio en un iPhone: app recién reinstalada el 2 de diciembre de 2026 (rechacé las "
               "notificaciones y el inicio de sesión en la bienvenida) y segunda prueba con sesión el 5 y 6 de "
               "diciembre. Una sola cuenta: no describe a todos los usuarios ni a Android. La codificación de cada "
               "paso sale de las capturas.",
    },
    "en": {
        "titulo": f"In my test, the loop that brings back people who searched has its parts,\n"
                  f"but it breaks in {cuenta['desconectado']} of its {len(pasos)} steps",
        "sub": f"{cuenta['hecho']} step built, {cuenta['con fricción']} with friction, "
               f"{cuenta['desconectado']} not connected to the one before, and {cuenta['sin dato']} that cannot be seen from outside",
        "pie": "My own test on an iPhone: app reinstalled on December 2, 2026 (I declined notifications and "
               "sign-in on the welcome screens) and a second test, signed in, on December 5 and 6. One account "
               "only: it does not describe all users or Android. Each step is coded from my screenshots.",
    },
}

for lang, sufijo in (("es", ".png"), ("en", ".en.png")):
    fig = plt.figure(figsize=FIGSIZE, dpi=DPI)
    ax = fig.add_axes([0.02, 0.2, 0.96, 0.6])
    ax.set_xlim(0, len(pasos))
    ax.set_ylim(0, 1)
    ax.axis("off")
    ANCHO = 0.84
    for i, p in enumerate(pasos):
        borde, relleno = ESTILO[p["estado"]]
        etiqueta = ETIQUETA[lang][p["estado"]]
        pieza, que_se_vio = (p["pieza"], p["que_se_vio"]) if lang == "es" else PASOS_EN[p["paso"]]
        x0 = i + (1 - ANCHO) / 2
        ax.add_patch(FancyBboxPatch((x0, 0.02), ANCHO, 0.94, boxstyle="round,pad=0,rounding_size=0.06",
                                    linewidth=2.2, edgecolor=borde, facecolor=relleno,
                                    linestyle="--" if p["estado"] == "sin dato" else "-"))
        ax.text(x0 + 0.06, 0.9, p["paso"], fontsize=15, color=GRAY, fontweight="bold", va="top")
        ax.text(x0 + 0.06, 0.8, "\n".join(textwrap.wrap(pieza, 13)), fontsize=15.5,
                fontweight="bold", va="top", color=FG)
        ax.text(x0 + 0.06, 0.6, etiqueta, fontsize=13, fontweight="bold", va="top", color=borde)
        ax.text(x0 + 0.06, 0.5, "\n".join(textwrap.wrap(que_se_vio, 19)), fontsize=11.5,
                va="top", color=FG, linespacing=1.3)
        if i < len(pasos) - 1:
            siguiente = pasos[i + 1]["estado"]
            roto = siguiente in ("desconectado", "sin dato")
            ax.add_patch(FancyArrowPatch((x0 + ANCHO, 0.5), (i + 1 + (1 - ANCHO) / 2, 0.5),
                                         arrowstyle="-|>", mutation_scale=16, linewidth=2,
                                         color=AMBER if roto else GRAY))

    titulo(fig, G1[lang]["titulo"], size=23)
    fig.text(0.02, 0.855, G1[lang]["sub"], fontsize=15, color=GRAY, ha="left", va="top")
    footer(fig, G1[lang]["pie"])
    fig.savefig(OUT / f"g1_circuito{sufijo}", facecolor=BG)
    plt.close(fig)

# ---------------------------------------------------------------------------------------------
# g2 · Cuatro capturas, en el orden en que se corta el circuito
# ---------------------------------------------------------------------------------------------
AUD = CASO / "campo" / "2026-12-02-ios-auditoria"
K1 = CASO / "campo" / "2026-12-05-ios-k1"
# (archivo, recorte en fracción de alto (desde, hasta), título del panel por idioma). El recorte saca
# la barra de estado y deja la parte de la pantalla que se comenta.
CAPTURAS = [
    (AUD / "02-onboarding-2-pedido-notificaciones.png", (0.11, 0.54),
     {"es": "1 · Bienvenida, 2-dic:\npide los avisos con motivo",
      "en": "1 · Welcome, Dec 2:\nasks for notifications with a reason"}),
    (K1 / "25-alerta-creada-sin-pedir-permiso.webp", (0.07, 0.99),
     {"es": "2 · Alerta creada, 6-dic:\n\"¡Listo!\", sin pedir el permiso",
      "en": "2 · Alert created, Dec 6:\n\"Done!\", no permission asked"}),
    (K1 / "05-ajustes-despegar-solo-centro-de-notificaciones.webp", (0.07, 0.62),
     {"es": "3 · Ajustes de iOS:\nsólo Centro de notificaciones",
      "en": "3 · iOS settings:\nNotification Center only"}),
    (K1 / "06-centro-de-notificaciones-4-avisos-jueves.webp", (0.57, 0.83),
     {"es": "4 · Lo que llegó: 4 avisos\nsin texto visible",
      "en": "4 · What arrived: 4 notifications\nwith no visible text"}),
]
G2 = {
    "es": {
        "titulo": "En mi prueba, la bienvenida prometía avisar si bajaba el precio; la alerta\n"
                  "se creó sin pedir el permiso, y lo que llegó fueron promociones, en silencio",
        "pie": "Capturas propias en un iPhone, recortadas: bienvenida del 2 de diciembre de 2026 y alerta, ajustes y "
               "Centro de notificaciones del 5 y 6 de diciembre. Los cuatro avisos del panel 4 son del 2 y 3 de "
               "diciembre: promociones de destinos, bancos y Black Despegar; ninguno nombra la ruta de la alerta. "
               "Una sola cuenta.",
    },
    "en": {
        "titulo": "In my test, the welcome screen promised a price alert; the alert was created\n"
                  "without asking for permission, and what arrived were promotions, quietly",
        "pie": "My own iPhone screenshots, cropped, app in Spanish: welcome screen on December 2, 2026, and alert, "
               "settings and Notification Center on December 5 and 6. The four notifications in panel 4 are from "
               "December 2 and 3: promotions for destinations, banks and Black Despegar; none names the route of "
               "the alert. One account only.",
    },
}

imagenes = []
for ruta, (y0, y1), _ in CAPTURAS:
    img = Image.open(ruta).convert("RGB")
    w, h = img.size
    imagenes.append(img.crop((0, int(h * y0), w, int(h * y1))))

for lang, sufijo in (("es", ".png"), ("en", ".en.png")):
    fig = plt.figure(figsize=FIGSIZE, dpi=DPI)
    ancho = 0.225
    for i, (img, (_, _, rotulo)) in enumerate(zip(imagenes, CAPTURAS)):
        axi = fig.add_axes([0.02 + i * (ancho + 0.018), 0.2, ancho, 0.57])
        axi.imshow(img)
        axi.set_anchor("N")
        axi.set_xticks([])
        axi.set_yticks([])
        for lado in axi.spines.values():
            lado.set_color(LIGHT)
        fig.text(0.02 + i * (ancho + 0.018), 0.8, rotulo[lang], fontsize=14.5, fontweight="bold",
                 color=AMBER if i else DARK, ha="left", va="bottom")
    titulo(fig, G2[lang]["titulo"], size=23)
    footer(fig, G2[lang]["pie"])
    fig.savefig(OUT / f"g2_capturas{sufijo}", facecolor=BG)
    plt.close(fig)

# ---------------------------------------------------------------------------------------------
# g3 · Aperturas por cada tanda de avisos a 10.000 alertas (mi cuenta, benchmarks de Airship)
# ---------------------------------------------------------------------------------------------
spec = importlib.util.spec_from_file_location("cuentas", RAIZ / "scripts" / "analysis" / "despegar-home-app.py")
cuentas = importlib.util.module_from_spec(spec)
spec.loader.exec_module(cuentas)
ACEP, APER, N = cuentas.ACEPTACION, cuentas.APERTURA, cuentas.ALERTAS

filas = list(ACEP.items())
cols = list(APER.items())
matriz = [[N * a * o for _, o in cols] for _, a in filas]
vals = [v for fila in matriz for v in fila]
lo, mid, hi = min(vals), matriz[1][1], max(vals)

def pct(x: float, lang: str = "es") -> str:
    texto = f"{x * 100:.1f}"
    return (texto.replace(".", ",") if lang == "es" else texto) + "%"


def num(n: float, lang: str) -> str:
    return miles(n) if lang == "es" else f"{n:,.0f}"


NIVEL_EN = {"bajo": "low", "medio": "middle", "alto": "high", "baja": "low", "media": "middle", "alta": "high"}
G3 = {
    "es": {
        "xlabel": "Apertura de cada aviso (viajes, iOS)",
        "ylabel": "Aceptación del permiso (iOS)",
        "titulo": f"Mi modelo proyecta: si la app pide el permiso al crear la alerta, cada tanda de\n"
                  f"avisos a {miles(N)} alertas traería de {miles(lo)} a {miles(hi)} aperturas, con {miles(mid)} en el centro",
        "pie": "Elaboración propia: alertas × aceptación × apertura. Aceptación: opt-in de push en iOS, todas las "
               "apps, percentiles 10, 50 y 90 (Airship, informe 2025 con datos de 2024). Apertura: avisos de viajes "
               "y transporte en iOS; el 12,2% es rótulo del gráfico de Airship y el 3,7% y el 1,2% son mi lectura "
               "de ese gráfico. Son avisos de todo tipo, no de precio. Falta la conversión a compra: no es pública.",
    },
    "en": {
        "xlabel": "Open rate of each notification (travel, iOS)",
        "ylabel": "Permission opt-in (iOS)",
        "titulo": f"My model projects: if the app asks for permission with the alert, each round of\n"
                  f"notifications to {N:,} alerts would bring {lo:,.0f} to {hi:,.0f} opens ({mid:,.0f} in the middle)",
        "pie": "Author's calculation: alerts × opt-in × open rate. Opt-in: iOS push opt-in, all apps, 10th, 50th "
               "and 90th percentiles (Airship, 2025 report with 2024 data). Open rate: travel and transportation "
               "notifications on iOS; 12.2% is a label on Airship's chart, and 3.7% and 1.2% are my reading of that "
               "chart. These are notifications of every kind, not price alerts. The conversion to a purchase is "
               "missing: it is not public.",
    },
}

for lang, sufijo in (("es", ".png"), ("en", ".en.png")):
    def rotulo(k: str) -> str:
        nivel = k.split(" ")[0]
        return nivel if lang == "es" else NIVEL_EN[nivel]

    fig, ax = plt.subplots(figsize=FIGSIZE, dpi=DPI)
    ax.imshow(matriz, cmap="Oranges", vmin=0, vmax=hi * 1.15, aspect="auto")
    for r, fila in enumerate(matriz):
        for c, v in enumerate(fila):
            ax.text(c, r, num(v, lang), ha="center", va="center", fontsize=26, fontweight="bold",
                    color="white" if v > hi * 0.55 else FG)
    ax.set_xticks(range(len(cols)))
    ax.set_xticklabels([f"{rotulo(k)}\n{pct(v, lang)}" for k, v in cols], fontsize=14)
    ax.set_yticks(range(len(filas)))
    ax.set_yticklabels([f"{rotulo(k)}: {pct(v, lang)}" for k, v in filas], fontsize=14)
    ax.set_xlabel(G3[lang]["xlabel"], fontsize=14, color=GRAY, labelpad=12)
    ax.set_ylabel(G3[lang]["ylabel"], fontsize=14, color=GRAY, labelpad=12)
    ax.xaxis.set_label_position("top")
    ax.xaxis.tick_top()
    ax.tick_params(length=0)
    for lado in ax.spines.values():
        lado.set_visible(False)
    titulo(fig, G3[lang]["titulo"], size=23)
    footer(fig, G3[lang]["pie"])
    fig.subplots_adjust(left=0.2, right=0.95, top=0.72, bottom=0.2)
    fig.savefig(OUT / f"g3_aperturas{sufijo}", facecolor=BG)
    plt.close(fig)

print("ok:", ", ".join(sorted(p.name for p in OUT.glob("*.png"))))
