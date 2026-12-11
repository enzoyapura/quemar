# generar.py  →  python generar.py
# Genera combinaciones.json con las 60.000 combinaciones base (Quini 5: 1 por decena)
import json
from itertools import product

DECADAS = [
    range(0, 10),    # D0: 00-09
    range(10, 20),   # D1: 10-19
    range(20, 30),   # D2: 20-29
    range(30, 40),   # D3: 30-39
    range(40, 46),   # D4: 40-45
]

combos = [list(c) for c in product(*DECADAS)]

with open("combinaciones.json", "w") as f:
    json.dump(combos, f, separators=(",", ":"))

print(f"Generadas {len(combos):,} combinaciones")