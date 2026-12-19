"""Relier chaque opposition ou recours au projet de data center visé.

Entrée : data/sites.geojson (sortie de nettoyage.py)
Sortie : data/oppositions_projets.csv, une ligne par opposition

La carte uMap place l'opposition à côté du projet, sans dire lequel : on prend le projet
le plus proche, à moins de 1 km. Les noms ont été relus un par un le 19/12/2026 ;
les cas particuliers sont traités à la main ci-dessous.
"""
import csv
import json
from math import asin, cos, radians, sin, sqrt

DISTANCE_MAX_KM = 1

# recours de la commune allemande de Bad Bellingen, placé à 3 km du projet de Petit-Landau
LIENS_A_LA_MAIN = {"5LxrA": "vviJV"}
# deux collectifs régionaux, qui ne visent pas un projet précis : r8R05 (Hauts-de-France), zL3ty (Amiens)
SANS_PROJET = {"r8R05", "zL3ty"}


def distance_km(a, b):
    lon1, lat1 = map(radians, a["geometry"]["coordinates"])
    lon2, lat2 = map(radians, b["geometry"]["coordinates"])
    h = sin((lat2 - lat1) / 2) ** 2 + cos(lat1) * cos(lat2) * sin((lon2 - lon1) / 2) ** 2
    return 2 * 6371 * asin(sqrt(h))


with open("data/sites.geojson", encoding="utf-8") as f:
    sites = json.load(f)["features"]

projets = {s["properties"]["id"]: s for s in sites if s["properties"]["famille"] == "projet"}
oppositions = [s for s in sites if s["properties"]["famille"] in ("opposition", "recours")]

lignes = []
for o in oppositions:
    id_opposition = o["properties"]["id"]
    if id_opposition in LIENS_A_LA_MAIN:
        projet, methode = projets[LIENS_A_LA_MAIN[id_opposition]], "à la main"
    else:
        projet, methode = min(projets.values(), key=lambda p: distance_km(o, p)), "distance"
        if id_opposition in SANS_PROJET or distance_km(o, projet) > DISTANCE_MAX_KM:
            projet, methode = None, "aucun projet précis"
    lignes.append([
        id_opposition, o["properties"]["nom"],
        projet["properties"]["id"] if projet else "", projet["properties"]["nom"] if projet else "",
        round(distance_km(o, projet), 2) if projet else "", methode])

with open("data/oppositions_projets.csv", "w", encoding="utf-8", newline="") as f:
    sortie = csv.writer(f, lineterminator="\n")
    sortie.writerow(["id_opposition", "opposition", "id_projet", "projet", "distance_km", "methode"])
    sortie.writerows(lignes)

relies = [l for l in lignes if l[2]]
print(len(relies), "oppositions reliees sur", len(lignes), ";", len({l[2] for l in relies}), "projets contestes")
