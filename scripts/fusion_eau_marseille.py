"""Fusion des sites uMap de Marseille avec l'eau estimée par Data Center Bombs.

Entrées : data/sites.geojson (sortie de nettoyage.py)
          data/brut/datacenterbombs_marseille.csv (relevé à la main sur
          datacenterbombs.org le 18/12/2026, plan de secours du cadrage :
          pas de téléchargement proposé par le site)
Sortie  : data/eau_marseille.csv
Jointure sur l'identifiant uMap (id_umap), rapproché à la main par nom et position.

Data Center Bombs (Data for Good, Hubblo, Investigate Europe) : données CC BY-NC 4.0,
citer la source. L'eau est une ESTIMATION (m³ équivalent par an, scopes 1+2+3),
calculée à partir de la puissance avec un WUE par défaut. Les sites annoncés sont
estimés à leur pleine capacité prévue.
"""
import json
import pandas as pd

PISCINE_OLYMPIQUE_M3 = 2500  # 50 m × 25 m × 2 m

dcb = pd.read_csv("data/brut/datacenterbombs_marseille.csv")

with open("data/sites.geojson", encoding="utf-8") as f:
    feats = json.load(f)["features"]
umap = pd.DataFrame([{**ft["properties"],
                      "lon": ft["geometry"]["coordinates"][0],
                      "lat": ft["geometry"]["coordinates"][1]} for ft in feats])
umap = umap[["id", "nom", "statut", "entreprise", "puissance_mw", "lon", "lat"]].rename(
    columns={"id": "id_umap", "nom": "nom_umap", "statut": "statut_umap", "puissance_mw": "puissance_mw_umap"})

tab = dcb.merge(umap, on="id_umap", how="left", validate="one_to_one")
assert tab["nom_umap"].notna().all(), "id_umap introuvable dans sites.geojson"

tab["piscines_olympiques"] = (tab["eau_m3_an"] / PISCINE_OLYMPIQUE_M3).round(0).astype(int)

cols = ["id_umap", "id_dcb", "nom_umap", "statut_umap", "statut_dcb", "annee_mise_en_service",
        "puissance_mw_umap", "puissance_mw_dcb", "electricite_gwh_an", "eau_m3_an",
        "piscines_olympiques", "lon", "lat", "note", "date_releve", "url"]
tab[cols].to_csv("data/eau_marseille.csv", index=False)
print(tab[["nom_umap", "statut_dcb", "puissance_mw_umap", "puissance_mw_dcb",
           "eau_m3_an", "piscines_olympiques"]].to_string(index=False))
