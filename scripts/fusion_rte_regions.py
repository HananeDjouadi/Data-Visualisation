"""Fusion des sites uMap (par région) avec la consommation électrique régionale RTE.

Entrées : data/sites.geojson, data/sites_par_region.csv (sortie de nettoyage.py)
          data/brut/rte_consommation_regionale.csv (ODRÉ, « Consommation annuelle
          brute régionale », Licence Ouverte Etalab)
Sortie  : data/regions_rte.csv
Jointure sur le code INSEE de la région.
"""
import json
import pandas as pd

ANNEE = 2024  # statut « Définitif » chez RTE, même année que les estimations de la maquette A

# 1. Consommation RTE de l'année choisie
rte = pd.read_csv("data/brut/rte_consommation_regionale.csv", sep=";")
rte = rte[rte["annee"] == ANNEE][["code_insee_region", "region", "consommation_brute_electricite_rte", "statut_rte"]]
rte = rte.rename(columns={"code_insee_region": "code_region",
                          "region": "region_rte",
                          "consommation_brute_electricite_rte": "conso_rte_gwh"})
assert len(rte) == 13, f"{len(rte)} régions RTE en {ANNEE}, 13 attendues"

# Total France métropolitaine (13 régions, Corse comprise) : sert de référence
# dans la maquette A pour exprimer les TWh en % de la consommation française.
france = pd.DataFrame([{"annee": ANNEE,
                        "conso_rte_gwh": int(rte["conso_rte_gwh"].sum()),
                        "nb_regions": len(rte),
                        "perimetre": "France métropolitaine, 13 régions"}])
france.to_csv("data/france_rte.csv", index=False)
print(f"France {ANNEE} : {france.conso_rte_gwh[0] / 1000:.1f} TWh")

# 2. Code région de chaque nom de région, lu dans sites.geojson
with open("data/sites.geojson", encoding="utf-8") as f:
    props = [ft["properties"] for ft in json.load(f)["features"]]
codes = pd.DataFrame(props)[["region", "code_region"]].dropna().drop_duplicates()
codes["code_region"] = codes["code_region"].astype(int)

# 3. Comptages uMap par région + code
sites = pd.read_csv("data/sites_par_region.csv")
# RTE ne couvre que la métropole : la ligne « Outre-mer » est mise de côté
print("Hors RTE (non fusionné) :", sites.loc[sites["region"] == "Outre-mer", "existant"].sum(), "sites existants en Outre-mer")
sites = sites[sites["region"] != "Outre-mer"].merge(codes, on="region", how="left")
assert sites["code_region"].notna().all(), "région sans code"
sites["code_region"] = sites["code_region"].astype(int)

# 4. Fusion
tab = sites.merge(rte, on="code_region", how="left", validate="one_to_one")
assert tab["conso_rte_gwh"].notna().all(), "région uMap absente des données RTE"
# Corse : présente chez RTE mais sans site uMap, donc absente du tableau

# Ordre de grandeur : énergie si les projets à puissance connue tournaient
# à pleine puissance toute l'année (MW × 8 760 h = MWh ; / 1 000 = GWh).
# C'est un maximum théorique, pas une prévision.
tab["gwh_projets_pleine_puissance"] = (tab["mw_projets_connus"] * 8.76).round(0)
tab["part_conso_region_pct"] = (100 * tab["gwh_projets_pleine_puissance"] / tab["conso_rte_gwh"]).round(1)
tab["annee_rte"] = ANNEE

tab = tab.drop(columns="region_rte").sort_values("conso_rte_gwh", ascending=False)
tab.to_csv("data/regions_rte.csv", index=False)
print(tab[["region", "conso_rte_gwh", "existant", "total_projets",
           "mw_projets_connus", "part_conso_region_pct"]].to_string(index=False))
