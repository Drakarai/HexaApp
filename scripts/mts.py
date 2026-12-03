#!/usr/bin/env python3
"""
Las MTs y MOs de cada juego oficial, de la 1ª a la 7ª generación, para la pestaña
MTs de Equipo y PC: src/lib/mts.json.

Sale del CSV de PokéAPI (data/v2/csv/machines.csv): machine_number 1-100 son las
MT y del 101 en adelante las MO (MO01 = 101). Los movimientos van por su slug,
con el número de PokéAPI pasado por la misma tabla que usa la lectura de la
partida (oficial-tablas.json), así que también valen los del mod de USUM.

Uso: python3 scripts/mts.py ruta/a/machines.csv
"""
import csv, json, os, sys

# Grupo de versiones de PokéAPI de cada pareja de juegos de la app (lib/juegos.ts)
GRUPOS = {
    "rojo-azul": 1, "amarillo": 2, "oro-plata": 3, "cristal": 4, "rubi-zafiro": 5,
    "esmeralda": 6, "rojofuego-verdehoja": 7, "diamante-perla": 8, "platino": 9,
    "heartgold-soulsilver": 10, "negro-blanco": 11, "negro2-blanco2": 14, "x-y": 15,
    "rubiomega-zafiroalfa": 16, "sol-luna": 17, "ultrasol-ultraluna": 18,
}

raiz = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
slugs = json.load(open(os.path.join(raiz, "src/lib/partida/oficial-tablas.json")))["movimientos"]
por_grupo = {}
for fila in csv.DictReader(open(sys.argv[1])):
    por_grupo.setdefault(int(fila["version_group_id"]), {})[int(fila["machine_number"])] = int(fila["move_id"])

salida = {}
for juego, grupo in GRUPOS.items():
    maquinas = por_grupo[grupo]
    lista = []
    for numero in sorted(n for n in maquinas if n >= 1):
        etiqueta = f"MT{numero:02d}" if numero <= 100 else f"MO{numero - 100:02d}"
        slug = slugs.get(str(maquinas[numero]))
        if not slug:
            sys.exit(f"{juego}: el movimiento {maquinas[numero]} de la {etiqueta} no está en oficial-tablas.json")
        lista.append([etiqueta, slug])
    salida[juego] = lista
    print(f"{juego}: {sum(1 for e, _ in lista if e.startswith('MT'))} MT, {sum(1 for e, _ in lista if e.startswith('MO'))} MO")

json.dump(salida, open(os.path.join(raiz, "src/lib/mts.json"), "w"), ensure_ascii=False, separators=(",", ":"))
