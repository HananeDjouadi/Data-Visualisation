"""Maquette A, partie gauche : consommation réelle des data centers en France.

Entrées (téléchargées le 18/12/2026) :
  data/brut/sdes_data_centers_2024.xlsx  -> onglet « Figure 1 », en GWh, 2018-2024
  data/brut/arcep_enquete_2024.xlsx      -> onglet « Opérateurs centres de données », en TWh, 2021-2024
Sortie :
  data/consommation_historique.csv  (source, annee, twh, perimetre)
Lancer depuis la racine du projet : python3 scripts/consommation_historique.py
"""
import pandas as pd


def lire_ligne(fichier, onglet, debut_ligne_annees, debut_ligne_valeurs):
    """Renvoie {année: valeur} en cherchant les lignes par leur texte, pas par leur numéro
    (si le fichier change un peu, le script marche toujours)."""
    tableau = pd.read_excel(fichier, sheet_name=onglet, header=None)
    etiquettes = tableau[0].astype(str)

    # la ligne des valeurs : la première dont le texte commence par debut_ligne_valeurs
    i_valeurs = tableau.index[etiquettes.str.startswith(debut_ligne_valeurs)][0]
    # la ligne des années : la dernière, au-dessus des valeurs, qui commence par debut_ligne_annees
    i_annees = [i for i in tableau.index[etiquettes.str.startswith(debut_ligne_annees)] if i < i_valeurs][-1]

    annees = tableau.loc[i_annees, 1:]
    valeurs = tableau.loc[i_valeurs, 1:]
    garder = annees.notna() & valeurs.notna()
    return dict(zip(annees[garder].astype(int), valeurs[garder].astype(float)))


# 1. SDES : centres de plus de 1 GWh/an, en GWh -> on divise par 1000 pour avoir des TWh
sdes = lire_ligne("data/brut/sdes_data_centers_2024.xlsx", "Figure 1",
                  "Consommation d", "Ensemble des centres")
# 2. Arcep : déjà en TWh
arcep = lire_ligne("data/brut/arcep_enquete_2024.xlsx", "Opérateurs centres de données",
                   "En TWh", "Consommation électrique totale")

lignes = []
for annee, gwh in sdes.items():
    lignes.append({"source": "SDES", "annee": annee, "twh": round(gwh / 1000, 2),
                   "perimetre": "centres de plus de 1 GWh par an, France métropolitaine"})
for annee, twh in arcep.items():
    lignes.append({"source": "Arcep", "annee": annee, "twh": twh,
                   "perimetre": "opérateurs de colocation interrogés par l'Arcep"})

resultat = pd.DataFrame(lignes)

# 3. Contrôles : des chiffres plausibles, et SDES 2024 = 4,3 TWh comme dans la publication
assert resultat["twh"].between(0.5, 20).all(), "valeur bizarre"
assert abs(sdes[2024] / 1000 - 4.3) < 0.1, "SDES 2024 devrait faire environ 4,3 TWh"

resultat.to_csv("data/consommation_historique.csv", index=False)
print(resultat.to_string(index=False))
