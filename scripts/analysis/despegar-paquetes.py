"""despegar-paquetes: paquete contra vuelo + hotel sueltos, campo web del 2026-12-07.

Cada número sale del "Detalle del pago" del formulario de pago de despegar.com.ar (sin sesión, sin pagar),
tal como figura en las capturas de data/despegar-paquetes/campo/2026-12-07-web/R1..R4. El script:
  1. verifica que los renglones de cada pago sumen el TOTAL que muestra la pantalla;
  2. compara paquete (P) contra vuelo (V) + hotel (H) en dos bases:
     A) el TOTAL tal como lo muestra la pantalla (con el descuento por medio de pago que el sitio trae marcado);
     B) antes del descuento por medio de pago (TOTAL + ese descuento), porque el sitio no marca el mismo
        medio en todos los pagos y eso no es parte del paquete;
  3. compara el renglón "Ahorro paquete" que muestra el pago del paquete contra el ahorro medido en la base B;
  4. escribe data/despegar-paquetes/paquete-vs-partes.csv.
Moneda: R1 a R3 en dólares (el pago del paquete y del vuelo internacional sólo se muestra en US$), R4 en pesos.
Sin conversión entre monedas.
"""
import csv
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "data" / "despegar-paquetes" / "paquete-vs-partes.csv"

# Renglones del "Detalle del pago". Positivos suman, negativos restan. "medio" = descuento por medio de pago.
PAGOS = {
    "R1": {
        "moneda": "USD",
        "P": {"renglones": {"paquete": 1297, "impuestos": 363, "ahorro_paquete": -85, "medio": -63}, "total": 1512, "hora": "14:50"},
        "V": {"renglones": {"vuelos": 638, "impuestos": 246, "medio": -35}, "total": 849, "hora": "14:53"},
        "H": {"renglones": {"alojamiento": 750, "cargos": 38, "descuento": -71, "medio": -35}, "total": 682, "hora": "14:56"},
    },
    "R2": {
        "moneda": "USD",
        "P": {"renglones": {"paquete": 888, "impuestos": 343, "ahorro_paquete": -19, "medio": -49}, "total": 1163, "hora": "14:58"},
        "V": {"renglones": {"vuelos": 504, "impuestos": 294, "medio": -31}, "total": 767, "hora": "15:00"},
        # Los renglones del hotel suman 420 y la pantalla dice 419: redondeo de pantalla, se usa el TOTAL mostrado.
        "H": {"renglones": {"alojamiento": 523, "cargos_afiliado": 23, "impuestos": 13, "descuento": -117, "medio": -22}, "total": 419, "hora": "15:02"},
    },
    "R3": {
        "moneda": "USD",
        "P": {"renglones": {"paquete": 3043, "impuestos": 1495, "ahorro_paquete": -182, "medio": -175}, "total": 4181, "hora": "15:04"},
        "V": {"renglones": {"vuelos": 1718, "impuestos": 844, "medio": -102}, "total": 2460, "hora": "15:06"},
        "H": {"renglones": {"alojamiento": 2894, "impuestos": 482, "descuento": -1519}, "total": 1857, "hora": "15:08"},
    },
    "R4": {
        "moneda": "ARS",
        "P": {"renglones": {"paquete": 1132400, "impuestos": 463180, "medio": -79779}, "total": 1515801, "hora": "15:09"},
        "V": {"renglones": {"vuelos": 565400, "impuestos": 253794}, "total": 819194, "hora": "15:12"},
        "H": {"renglones": {"alojamiento": 643230, "impuestos": 119070, "descuento": -76230, "medio": -70000}, "total": 616070, "hora": "15:13"},
    },
}

DESCRIPCION = {
    "R1": dict(destino="Rio de Janeiro", hotel="B&B Hotels Rio de Janeiro Norte", habitacion="STANDARD", regimen="solo hospedaje",
               vuelo_ida="JetSMART EZE 12:57-GIG 15:55 directo", vuelo_vuelta="GOL GIG 06:00-AEP 09:20 directo",
               tarifa_equipaje="ida Basic (mochila); vuelta Light (mochila + mano); sin valija; tickets separados", identico="si",
               nota="7 noches; hotel no reembolsable"),
    "R2": dict(destino="Florianopolis", hotel="Firenze Business Hotel - Grande Florianopolis", habitacion="Habitacion doble Deluxe, 1 doble",
               regimen="desayuno", vuelo_ida="JetSMART EZE 12:20-FLN 14:20 directo", vuelo_vuelta="LATAM FLN 11:40-EZE 13:55 directo",
               tarifa_equipaje="Basic/Basic (mochila); sin valija; tickets separados", identico="si",
               nota="7 noches; cancelacion gratis hasta 24/01/2027 en P y en H; renglones de H suman 420, pantalla 419"),
    "R3": dict(destino="Punta Cana", hotel="Bahia Principe Explore Punta Cana", habitacion="Suite Junior, 1 doble extra grande + sofa cama",
               regimen="todo incluido", vuelo_ida="LATAM EZE 20:05-PUJ 14:15+1, 1 escala", vuelo_vuelta="Sky PUJ 18:05-AEP 07:30+1, 1 escala",
               tarifa_equipaje="ida Light (mochila + mano); vuelta Basic (mochila); sin valija; tickets separados", identico="si",
               nota="6 noches (4 al 10 feb): el vuelo llega el 4; H buscado con las mismas noches; hotel no reembolsable"),
    "R4": dict(destino="Bariloche", hotel="Moving Hostel Travel Bar", habitacion="Habitacion Doble Estandar, 2 individuales, bano compartido",
               regimen="desayuno", vuelo_ida="JetSMART EZE 06:00-BRC 08:21 directo", vuelo_vuelta="JetSMART BRC 20:52-EZE 23:00 directo",
               tarifa_equipaje="mochila sola en ambos tramos; sin valija", identico="si",
               nota="7 noches; el pago del paquete no muestra renglon 'Ahorro paquete'; V sin descuento por medio de pago marcado"),
}


def medio(item):
    return -item["renglones"].get("medio", 0)


def main():
    filas = []
    print(f"{'ruta':4} {'mon':3} | {'P':>9} {'V+H':>9} {'dif':>8} {'%':>6} | {'P_B':>9} {'V+H_B':>9} {'dif_B':>8} {'%_B':>6} | rotulo")
    for ruta, d in PAGOS.items():
        for k in "PVH":
            s = sum(d[k]["renglones"].values())
            if s != d[k]["total"]:
                print(f"  aviso {ruta} {k}: renglones suman {s}, pantalla {d[k]['total']} (dif {s - d[k]['total']})")
        P, V, H = (d[k]["total"] for k in "PVH")
        partes = V + H
        dif = partes - P  # positivo = el paquete sale más barato
        pct = 100 * dif / partes
        PB, VB, HB = (d[k]["total"] + medio(d[k]) for k in "PVH")
        partesB = VB + HB
        difB = partesB - PB
        pctB = 100 * difB / partesB
        rotulo = -d["P"]["renglones"].get("ahorro_paquete", 0)
        razon = (rotulo / difB) if (rotulo and difB > 0) else None
        print(f"{ruta:4} {d['moneda']:3} | {P:>9,} {partes:>9,} {dif:>8,} {pct:>6.1f} | {PB:>9,} {partesB:>9,} {difB:>8,} {pctB:>6.1f} | "
              f"{rotulo if rotulo else 'sin renglon'}" + (f" (x{razon:.2f} del medido B)" if razon else ""))
        desc = DESCRIPCION[ruta]
        filas.append({
            "ruta": f"{ruta} {desc['destino']}",
            "fecha_hora": f"2026-12-07 {d['P']['hora']} (P) / {d['V']['hora']} (V) / {d['H']['hora']} (H)",
            "moneda": d["moneda"],
            "hotel": desc["hotel"], "habitacion": desc["habitacion"], "regimen": desc["regimen"],
            "vuelo_ida": desc["vuelo_ida"], "vuelo_vuelta": desc["vuelo_vuelta"], "tarifa_equipaje": desc["tarifa_equipaje"],
            "precio_paquete": P, "precio_vuelo": V, "precio_hotel": H, "suma_partes": partes,
            "diferencia": dif, "diferencia_pct": f"{pct:.1f}",
            "identico": desc["identico"],
            "nota": (f"TOTAL tal como lo muestra el pago, con el descuento por medio de pago que el sitio trae marcado. "
                     f"Antes de ese descuento: P {PB}, V {VB}, H {HB}, V+H {partesB}, diferencia {difB} ({pctB:.1f}%). "
                     f"Renglon 'Ahorro paquete' en el pago de P: {rotulo if rotulo else 'no aparece'}. Diferencia positiva = paquete mas barato. "
                     + desc["nota"]),
        })
    with OUT.open("w", newline="") as f:
        w = csv.DictWriter(f, fieldnames=list(filas[0].keys()))
        w.writeheader()
        w.writerows(filas)
    print(f"\nescrito {OUT.relative_to(ROOT)}")

    # Pesos de los descuentos por medio de pago sobre el TOTAL antes del descuento (para la codificación).
    print("\nDescuento por medio de pago sobre el total antes del descuento:")
    for ruta, d in PAGOS.items():
        for k in "PVH":
            m = medio(d[k])
            base = d[k]["total"] + m
            print(f"  {ruta} {k}: {m:,} / {base:,} = {100 * m / base:.1f}%" if m else f"  {ruta} {k}: sin descuento marcado")


if __name__ == "__main__":
    main()
