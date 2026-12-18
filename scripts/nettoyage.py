"""Nettoyage de la carte uMap « data centers, projets et contestations » (export du 17/12/2026).

Entrées : data/brut/umap_2026-12-17.umap, data/puissances.csv (relevé à la main),
          data/regions.geojson
Sorties : data/sites.geojson, data/sites_par_region.csv
Lancer depuis la racine du projet : python scripts/nettoyage.py
"""
import json
import re

import geopandas as gpd
import pandas as pd

# 1. Chaque calque de la carte devient un statut (détaillé) et une famille (couleur sur la carte)
CALQUES = {
    "Data centers existant": ("existant", "existant"),
    "Les data centers en construction": ("construction", "projet"),
    "Projet de data center validés": ("instruction", "projet"),
    "Projet de data center annoncé": ("annonce", "projet"),
    'Sites "clef en main"': ("cle_en_main", "site_propose"),
    "Les oppositions aux data centers": ("opposition", "opposition"),
    "Recours juridique": ("recours", "recours"),
}  # le calque « Légende de la carte » est ignoré : ce sont des faux points

A_EXCLURE = {"lM5dR"}  # projet de Bordeaux, marqué « Projet annulé »
NOMS_CORRIGES = {
    "KJXCW": "EDF Creys-Mépieu", "Q5dIg": "Lezennes-Lesquin", "9mCnP": "Google (Dammarie-les-Lys)",
    "u43Hl": "Google (Coupvray)", "dDoNT": "Google (Indre)", "TVKme": "Google (Argenton-sur-Creuse)",
    "frffb": "Data 4 - data center flottant", "7Jll4": "Agglo de Pau", "vrHCS": "Berre-l'Étang",
    "eSqnQ": "Fleury-sur-Orne", "PZej4": "Terrain de La Hague", "T8C7q": "Segro Logistics (Bonneuil)",
    "z3sVD": "Tech Valley (Aix-en-Provence)",
}
ENTREPRISES_CORRIGEES = {
    "STKgM": "Consortium ÆTHER (2CRSi...)", "xIEA6": "Consortium ÆTHER (2CRSi...)",
    "VUxcK": "SoftBank et Sesterce", "RWThU": "Zeus Data center", "frffb": "Data 4",
    "KJXCW": "EDF", "SUbKk": "Eclairion", "9mCnP": "Google", "u43Hl": "Google",
    "SmuZb": None, "7Jll4": "Axione", "SvKVv": "Groupement Oui.do/Things",
    "Wb8Hq": "Segro Logistics (UK)",
}


def trouver_calque(nom):
    for debut, valeurs in CALQUES.items():
        if nom.strip().startswith(debut):
            return valeurs
    return None


def nettoyer_nom(id_, p, statut):
    if id_ in NOMS_CORRIGES:
        return NOMS_CORRIGES[id_]
    nom = p.get("name") or p.get("operator") or ""
    if statut in ("construction", "instruction", "annonce"):
        nom = re.sub(r"^\s*data\s*centers?\s*[.\-–]*\s*-?\s*", "", nom, flags=re.I)
    nom = re.sub(r"\s+", " ", nom).strip(" ,-")
    return nom or "Nom inconnu"


def extraire(motif, texte):
    m = re.search(motif, texte, flags=re.I)
    return m.group(1).strip(" .,") if m else None


# 2. Lecture : une ligne par site
brut = json.load(open("data/brut/umap_2026-12-17.umap", encoding="utf-8"))
lignes = []
for calque in brut["layers"]:
    trouve = trouver_calque(calque["properties"]["name"])
    if trouve is None:
        continue
    statut, famille = trouve
    for f in calque["features"]:
        if f["id"] in A_EXCLURE:
            continue
        p = f["properties"]
        texte = p.get("description") or ""
        lon, lat = f["geometry"]["coordinates"]
        entreprise = extraire(r"Entreprises?\s*:?\s+([^\n]+)", texte)
        if entreprise and re.match(r"non\s+(divul|annonc|communiq)", entreprise, re.I):
            entreprise = None
        lignes.append({
            "id": f["id"],
            "nom": nettoyer_nom(f["id"], p, statut),
            "statut": statut,
            "famille": famille,
            "commune": p.get("city") or p.get("addr:city") or p.get("contact:city"),
            "entreprise": ENTREPRISES_CORRIGEES.get(f["id"], entreprise or p.get("operator")),
            "annee_prevue": extraire(r"\bDat[ea]s?\s*(?::[^\n]*?|)\s*(20\d\d)", texte)
                            if famille == "projet" else None,
            "source": extraire(r"(https?://\S+)", texte),
            "etat_umap": p.get("state"),  # sert seulement à vérifier la région
            "lon": round(lon, 6),
            "lat": round(lat, 6),
        })
df = pd.DataFrame(lignes)
assert df["id"].is_unique

# 3. Puissance relevée à la main dans les descriptions
puissances = pd.read_csv("data/puissances.csv").rename(columns={"note": "note_puissance"})
assert set(puissances["id"]) <= set(df["id"]), "identifiant inconnu dans puissances.csv"
df = df.merge(puissances, on="id", how="left")
# sites « clé en main » : phrase toujours identique, donc extraite automatiquement
cle = {f["id"]: extraire(r"(\d+)\s*MW disponibles à terme", f["properties"].get("description") or "")
       for c in brut["layers"] for f in c["features"]}
m = df["statut"].eq("cle_en_main")
df.loc[m, "puissance_mw"] = df.loc[m, "id"].map(cle).astype(float)
df.loc[m & df["puissance_mw"].notna(), "type_puissance"] = "raccordement"

# 4. Région : on cherche dans quel polygone tombe chaque point
gdf = gpd.GeoDataFrame(df, geometry=gpd.points_from_xy(df.lon, df.lat), crs=4326).to_crs(2154)
regions = gpd.read_file("data/regions.geojson").to_crs(2154)
regions = regions.rename(columns={"nom": "region", "code": "code_region"})
# « nearest » et non « within » : un point dans le port peut tomber juste hors du contour simplifié
gdf = gdf.sjoin_nearest(regions, how="left", max_distance=5000).drop(columns="index_right")
gdf = gdf.drop_duplicates("id")
gdf["region"] = gdf["region"].fillna("Outre-mer")
# Bessé-sur-Braye (Sarthe) est sur la limite : le contour simplifié le place à tort en Centre-Val de Loire
besse = gdf["id"].isin(["JuoMH", "MFHQs", "IH1nT"])
gdf.loc[besse, ["code_region", "region"]] = ["52", "Pays de la Loire"]

# 5. Contrôles
diff = gdf[gdf["etat_umap"].notna() & (gdf["etat_umap"] != gdf["region"])]
print("Régions différentes de celles d'uMap :", len(diff), "sur", gdf["etat_umap"].notna().sum(), "vérifiables")
print(diff[["nom", "etat_umap", "region"]].to_string() if len(diff) else "")
print(gdf["statut"].value_counts().to_string())
print("Outre-mer :", gdf.loc[gdf.region == "Outre-mer", "nom"].tolist())

# 6. Export
gdf = gdf.to_crs(4326).drop(columns=["etat_umap", "lon", "lat"])
features = []
for r in gdf.to_dict("records"):
    g = r.pop("geometry")
    r["annee_prevue"] = int(r["annee_prevue"]) if pd.notna(r["annee_prevue"]) else None
    r = {k: (None if pd.isna(v) else v) for k, v in r.items()}
    features.append({"type": "Feature",
                     "geometry": {"type": "Point", "coordinates": [round(g.x, 6), round(g.y, 6)]},
                     "properties": r})
with open("data/sites.geojson", "w", encoding="utf-8") as s:
    json.dump({"type": "FeatureCollection", "date_export": "2026-12-17", "features": features},
              s, ensure_ascii=False, indent=1)

tab = gdf.pivot_table(index="region", columns="statut", values="id", aggfunc="count", fill_value=0)
tab = tab[["existant", "construction", "instruction", "annonce", "cle_en_main", "opposition", "recours"]]
tab.insert(4, "total_projets", tab[["construction", "instruction", "annonce"]].sum(axis=1))
mw = gdf[(gdf.famille == "projet") & (gdf.type_puissance == "projet")].groupby("region")["puissance_mw"].agg(["sum", "count"])
tab["mw_projets_connus"] = mw["sum"]
tab["nb_projets_avec_mw"] = mw["count"]
tab = tab.fillna(0).sort_values(["existant"], ascending=False)
tab.to_csv("data/sites_par_region.csv")
print(tab.to_string()); print(tab.sum().to_string())
