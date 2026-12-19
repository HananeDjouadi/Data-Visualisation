# L'IA a besoin de courant. Le réseau suit-il ?

Visualisation interactive sur l'essor de l'intelligence artificielle face à la saturation du cloud et à la crise énergétique des data centers, en France.

**Voir le site :** [https://<compte>.github.io/dataviz/](https://hananedjouadi.github.io/Data-Visualisation/) 

Projet du cours de visualisation interactive de données, Master 2, Université Claude Bernard Lyon 1.

## La question

> Comment aider les décideurs et les habitants à comprendre comment la croissance des data centers pèse sur l'électricité et l'eau, de la France jusqu'à un territoire comme Marseille ?

Le site suit cette question en trois temps, du plus large au plus proche :

| Page | Échelle | Ce qu'elle montre |
|---|---|---|
| [Maquette A](maquette-a.html) | La France | Les estimations de consommation des data centers selon les sources (de 2,7 à 12 TWh par an) et les scénarios jusqu'en 2035, avec l'écart entre les sources |
| [Maquette B](maquette-b.html) | Les régions | La carte des data centers existants, des projets et des oppositions locales, avec des filtres, des compteurs, des barres par région et un zoom au clic |
| Maquette C *(en préparation)* | Le port de Marseille | La puissance des data centers face à la capacité électrique du port et aux besoins des paquebots, et leur consommation d'eau estimée |
| [Conclusion](conclusion.html) | Les trois échelles | La réponse à la question du titre, trois questions à poser devant un projet, et les limites de nos données |

## Lancer le site en local

Les pages chargent des fichiers de données : elles ne fonctionnent pas si on les ouvre par un double-clic. Il faut un petit serveur local, au choix :

- dans VS Code, avec l'extension **Live Server** : clic droit sur `index.html`, puis « Open with Live Server » ;
- ou dans un terminal, à la racine du dépôt :

```bash
python -m http.server 8000
```

puis ouvrir http://localhost:8000.

## Organisation du dépôt

```
dataviz/
├── index.html              page d'accueil
├── maquette-a.html         T1 : combien consomment les data centers ?
├── maquette-b.html         T2 : où se construisent-ils ?
├── css/                    un fichier de style par maquette
├── js/                     un fichier D3 par maquette
├── data/
│   ├── brut/               données téléchargées, jamais modifiées
│   └── *.csv, *.geojson    données nettoyées, lues par les pages
├── scripts/                scripts Python qui produisent data/ à partir de data/brut/
└── docs/cadrage/           document de cadrage, esquisses et maquettes
```

## Les données

### Sources

| Source | Utilisée pour |
|---|---|
| Carte du collectif « Le Nuage était sous nos pieds » (uMap, export du 17/12/2026) | Les sites : data centers existants, projets, oppositions (maquette B) |
| RTE / ODRÉ | Consommation électrique par région |
| Arcep, SDES, RTE, ADEME, The Shift Project | Estimations 2024 et scénarios 2030-2035 (maquette A) |
| Data Center Bombs (Data for Good, Hubblo, Investigate Europe) | Consommation d'eau estimée des sites marseillais (maquette C) |
| Port de Marseille, Digital Realty, presse, débat public | Puissances à Marseille (maquette C) |

### Fichiers nettoyés (`data/`)

| Fichier | Contenu |
|---|---|
| `sites.geojson` | Un point par site, avec son statut, sa famille, son entreprise, sa région et sa puissance quand elle est connue |
| `regions.geojson` | Les contours des 13 régions de France métropolitaine |
| `sites_par_region.csv` | Le nombre de sites par région et par statut |
| `regions_rte.csv` | La consommation électrique par région |
| `estimations_2024.csv` | L'estimation 2024 de chaque source, avec sa fourchette et son périmètre |
| `consommation_historique.csv` | La consommation mesurée des années passées |
| `scenarios.csv` | Les scénarios publiés pour 2030 et 2035 |
| `atterrissements.csv` | Les points d'arrivée des câbles sous-marins en France (relevés sur TeleGeography) |
| `cables_pays.csv` | Les pays reliés par chaque câble sous-marin |
| `puissances.csv`, `eau_marseille.csv` | Les données du port de Marseille |

### Reproduire le nettoyage

Les fichiers de `data/` sont produits à partir de `data/brut/` par les scripts Python du dossier `scripts/` (pandas et geopandas) :

```bash
pip install pandas geopandas openpyxl
python scripts/nettoyage.py
python scripts/fusion_rte_regions.py
python scripts/consommation_historique.py
python scripts/fusion_eau_marseille.py
python scripts/pays_cables.py
```

### Choix et limites

- **Les estimations ne sont pas des mesures.** Selon la source, la consommation actuelle des data centers en France varie d'un facteur 4. La maquette A montre cet écart au lieu de choisir un chiffre.
- **Sur la carte, trois familles :** existants, projets, oppositions. Les recours en justice sont comptés avec les oppositions. Les sites « clé en main » proposés par l'État ne sont pas affichés, et 37 d'entre eux sont gardés secrets.
- **Les sites d'Outre-mer** (4 data centers) ne sont pas sur la carte de France métropolitaine.
- **La puissance n'est connue que pour une petite partie des sites :** les points ont donc tous la même taille, et la puissance apparaît dans l'infobulle quand elle existe.
- **La carte du collectif est une source militante,** construite à partir de sources ouvertes. Elle est datée au moment de l'export et forcément incomplète.

## Technologies

- [D3.js v7](https://d3js.org) pour les visualisations, avec la projection `d3.geoConicConformal` pour les cartes ;
- Python (pandas, geopandas) pour le nettoyage et la fusion des données ;
- GitHub Pages pour l'hébergement.

## Équipe

| Membre | Rôle principal |
|---|---|
| Leticia Ghilas | Nettoyage et fusion des données ; maquette A (scénarios) |
| Hanane Djouadi | Maquette B (carte de France) ; mise en ligne sur GitHub Pages |
| Aldjia Yennek | Maquette C (port de Marseille) ; documentation du Wiki |

La documentation complète (document de cadrage, veille, cahier d'avancement) est sur le [Wiki du dépôt](../../wiki).
