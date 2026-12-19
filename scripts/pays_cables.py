"""Pays reliés par chaque câble sous-marin qui arrive en France.

Entrées : data/atterrissements.csv (la liste des câbles)
          les fiches des câbles de TeleGeography, Submarine Cable Map (lues en ligne)
Sortie  : data/cables_pays.csv, une ligne par câble, avec les pays hors France en français
"""
import csv
import json
import unicodedata
import urllib.request

API = "https://www.submarinecablemap.com/api/v3/cable/"

# nom du câble dans atterrissements.csv -> identifiant de sa fiche chez TeleGeography
IDENTIFIANTS = {
    "Medusa": "medusa-submarine-cable-system",
    "2Africa": "2africa",
    "Blue": "blue",
    "Medloop": "medloop",
    "PEACE Cable": "peace-cable",
    "AAE-1": "asia-africa-europe-1-aae-1",
    "Hawk": "hawk",
    "TE North/TGN-Eurasia/SEACOM/Alexandros/Medex": "te-northtgn-eurasiaseacomalexandrosmedex",
    "IMEWE": "imewe",
    "Atlas Offshore": "atlas-offshore",
    "Med Cable Network": "med-cable-network",
    "SeaMeWe-4": "seamewe-4",
    "SeaMeWe-5": "seamewe-5",
    "SeaMeWe-6": "seamewe-6",
    "Africa-1": "africa-1",
    "EMC West-2": "emc-west-2",
    "India Europe Xpress (IEX)": "india-europe-xpress-iex",
    "Amitie": "amitie",
    "Petal": "petal",
    "Q&E South": "qe-south",
    "Circe South": "circe-south",
    "CrossChannel Fibre": "crosschannel-fibre",
    "INGRID": "ingrid",
    "FLAG Atlantic-1 (FA-1)": "flag-atlantic-1-fa-1",
    "HUGO": "high-capacity-undersea-guernsey-optical-fibre-hugo",
    "Apollo": "apollo",
    "ACE": "africa-coast-to-europe-ace",
    "Dunant": "dunant",
    "SARCO": "sarco",
}

# noms des pays chez TeleGeography -> noms en français
PAYS = {
    "Algeria": "Algérie",
    "Angola": "Angola",
    "Bahrain": "Bahreïn",
    "Bangladesh": "Bangladesh",
    "Benin": "Bénin",
    "Cambodia": "Cambodge",
    "China": "Chine",
    "Comoros": "Comores",
    "Congo, Dem. Rep.": "République démocratique du Congo",
    "Congo, Rep.": "République du Congo",
    "Cyprus": "Chypre",
    "Côte d'Ivoire": "Côte d'Ivoire",
    "Djibouti": "Djibouti",
    "Egypt": "Égypte",
    "Equatorial Guinea": "Guinée équatoriale",
    "Gabon": "Gabon",
    "Gambia": "Gambie",
    "Ghana": "Ghana",
    "Greece": "Grèce",
    "Guernsey": "Guernesey",
    "Guinea": "Guinée",
    "Guinea-Bissau": "Guinée-Bissau",
    "India": "Inde",
    "Indonesia": "Indonésie",
    "Iraq": "Irak",
    "Israel": "Israël",
    "Italy": "Italie",
    "Jersey": "Jersey",
    "Jordan": "Jordanie",
    "Kenya": "Kenya",
    "Kuwait": "Koweït",
    "Lebanon": "Liban",
    "Liberia": "Liberia",
    "Libya": "Libye",
    "Madagascar": "Madagascar",
    "Malaysia": "Malaisie",
    "Maldives": "Maldives",
    "Malta": "Malte",
    "Mauritania": "Mauritanie",
    "Morocco": "Maroc",
    "Mozambique": "Mozambique",
    "Myanmar": "Birmanie",
    "Nigeria": "Nigeria",
    "Oman": "Oman",
    "Pakistan": "Pakistan",
    "Portugal": "Portugal",
    "Qatar": "Qatar",
    "Sao Tome and Principe": "Sao Tomé-et-Principe",
    "Saudi Arabia": "Arabie saoudite",
    "Senegal": "Sénégal",
    "Seychelles": "Seychelles",
    "Sierra Leone": "Sierra Leone",
    "Singapore": "Singapour",
    "Somalia": "Somalie",
    "South Africa": "Afrique du Sud",
    "Spain": "Espagne",
    "Sri Lanka": "Sri Lanka",
    "Sudan": "Soudan",
    "Syria": "Syrie",
    "Tanzania": "Tanzanie",
    "Thailand": "Thaïlande",
    "Tunisia": "Tunisie",
    "Turkey": "Turquie",
    "United Arab Emirates": "Émirats arabes unis",
    "United Kingdom": "Royaume-Uni",
    "United States": "États-Unis",
    "Vietnam": "Vietnam",
    "Yemen": "Yémen",
}


def lire_fiche(identifiant):
    with urllib.request.urlopen(API + identifiant + ".json") as reponse:
        return json.load(reponse)


def sans_accent(mot):
    # pour trier « Égypte » à la lettre E et pas après le Z
    return unicodedata.normalize("NFD", mot).encode("ascii", "ignore").decode()


# tous les câbles cités dans atterrissements.csv, une seule fois chacun
noms = []
with open("data/atterrissements.csv", encoding="utf-8") as f:
    for ligne in csv.DictReader(f):
        for colonne in ("cables_en_service", "cables_annonces"):
            for nom in ligne[colonne].split(";"):
                if nom.strip() and nom.strip() not in noms:
                    noms.append(nom.strip())

lignes = []
for nom in noms:
    fiche = lire_fiche(IDENTIFIANTS[nom])
    pays = {point["country"] for point in fiche["landing_points"]} - {"France"}
    lignes.append([nom, "; ".join(sorted((PAYS[p] for p in pays), key=sans_accent)), API + IDENTIFIANTS[nom] + ".json"])

with open("data/cables_pays.csv", "w", encoding="utf-8", newline="") as f:
    sortie = csv.writer(f, lineterminator="\n")
    sortie.writerow(["cable", "pays", "source"])
    sortie.writerows(lignes)

print(len(lignes), "câbles écrits dans data/cables_pays.csv")
