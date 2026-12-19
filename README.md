# L'IA a besoin de courant. Le réseau suit-il ?

Visualisation interactive sur l'essor de l'intelligence artificielle face à la saturation du cloud et à la crise énergétique des data centers, en France.

**Voir le site :** https://hananedjouadi.github.io/Data-Visualisation/

Projet du cours de visualisation interactive de données, Master 2, Université Claude Bernard Lyon 1.

## La question

> Comment aider les décideurs et les habitants à comprendre comment la croissance des data centers pèse sur l'électricité et l'eau, de la France jusqu'à un territoire comme Marseille ?

Le site suit cette question en trois temps, du plus large au plus proche, puis y répond dans une conclusion :

| Page | Échelle | Ce qu'elle montre |
|---|---|---|
| [Accueil](index.html) | | La question et une carte animée où les sites apparaissent : en service, en projet, oppositions locales |
| [Maquette A](maquette-a.html) | La France | Les estimations de consommation en 2024 selon les sources (de 2,7 à 9,9 TWh par an, soit 0,6 % à 2,2 % de l'électricité consommée en France), les scénarios jusqu'en 2035 comparés à la consommation de régions entières, et les raisons de l'écart entre les sources |
| [Maquette B](maquette-b.html) | Les régions | La carte des data centers existants, des projets, des oppositions locales et des câbles sous-marins, et le classement des régions |
| [Maquette C](maquette-c.html) | Le port de Marseille | La puissance des data centers face à la capacité électrique du port, aux paquebots et aux bus électriques, et leur consommation d'eau estimée |
| [Conclusion](conclusion.html) | Les trois échelles | La réponse à la question du titre, trois questions à poser devant un projet, et les limites de nos données |

## Retours du groupe 11 (peer review)

Nous avons pris en compte le document de peer review du groupe 11 :

- **Réalisé :** sur la carte de la maquette B, les projets contestés sont maintenant entourés en rouge, et l'infobulle indique les oppositions qui les visent.
- **Réalisé :** dans la maquette A, chaque valeur en TWh est aussi donnée en pourcentage de la consommation électrique de la France en 2024 (442,3 TWh selon RTE, 13 régions, Corse comprise).
- **Étudié, mais pas réalisé faute de données :** une frise des data centers par région, la part de l'IA en 2035, et l'eau et la sécheresse par région. Les raisons sont détaillées dans les [pistes d'amélioration](#pistes-damélioration).

## Ce qu'on peut faire sur chaque page

### Accueil

- **Revoir l'apparition des sites** sur la carte avec le bouton, pendant que les compteurs montent.
- **Choisir une échelle** pour commencer : la France, les régions ou le port de Marseille.

### Maquette A : la France

- **Cliquer sur une source** à gauche pour mettre en avant ses scénarios à droite ; un deuxième clic réaffiche tout.
- **Afficher ou masquer** les scénarios de RTE, de l'ADEME et du Shift Project : l'écart en 2035 est recalculé.
- **Survoler un point** pour voir la valeur, sa part dans la consommation électrique française, le périmètre ou le scénario, et la référence dans le document.
- **Comparer les scénarios 2035 à des régions :** deux lignes de repère donnent la consommation totale de la Bretagne (21,7 TWh) et de l'Île-de-France (64,7 TWh) en 2024.

### Maquette B : les régions

- **Zoomer sur une région** en cliquant sur la carte ou sur une barre, puis revenir à la France.
- **Afficher ou masquer** les sites existants, les projets, les oppositions et les câbles sous-marins.
- **Changer la mesure des barres :** nombre de sites, ou puissance des projets en MW.
- **Survoler un site** pour voir son nom, son statut, son entreprise et sa puissance quand elle est connue.
- **Repérer les projets contestés**, entourés en rouge : l'infobulle donne les oppositions et les recours qui les visent.
- **Cliquer sur une arrivée de câbles** pour voir les pays reliés.

### Maquette C : le port de Marseille

- **Choisir un data center** sur le plan ou dans le menu : la comparaison avec les paquebots, l'eau et les bus se met à jour.
- **Cocher ou décocher un usage** (data centers, croisières, tous les navires en 2029) pour voir si le besoin dépasse la capacité du port.
- **Changer la capacité du port :** 13 MW avant l'électrification des quais (2025), ou 108 MW aujourd'hui (2026).
- **Survoler** un bâtiment, un bateau ou une barre pour voir le détail et la source.

### Conclusion

- **Revenir à chaque maquette** depuis le chiffre qui la résume.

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
├── maquette-c.html         T3 : que se passe-t-il au port de Marseille ?
├── conclusion.html         la réponse, et les limites des données
├── css/                    un fichier de style par page (celui de l'accueil est dans index.html)
├── js/                     un fichier D3 par page (celui de l'accueil est dans index.html)
├── data/
│   ├── brut/               données téléchargées, jamais modifiées
│   └── *.csv, *.geojson    données nettoyées, lues par les pages
├── scripts/                scripts Python qui nettoient et croisent les données
└── docs/cadrage/           document de cadrage, esquisses et maquettes
```

## Les données

### Sources

| Source | Utilisée pour |
|---|---|
| Carte du collectif « Le Nuage était sous nos pieds » (uMap, export du 17/12/2026) | Les sites : data centers existants, projets, oppositions (accueil et maquette B) |
| RTE / ODRÉ | Consommation électrique par région et pour toute la France en 2024 (maquette A et conclusion) |
| Arcep, SDES, RTE, ADEME, The Shift Project | Estimations 2024 et scénarios 2030-2035 (maquette A) |
| Data Center Bombs (Data for Good, Hubblo, Investigate Europe) | Puissance, électricité et eau estimées des sites marseillais (maquette C) ; données CC BY-NC 4.0 |
| TeleGeography, Submarine Cable Map (consultée le 19/12/2026) | Les câbles sous-marins et les pays qu'ils relient (maquette B) |
| Port de Marseille, RTM, AtmoSud, CRE, presse, débat public | Capacité du port, paquebots, bus, pollution et demandes de raccordement (maquette C et conclusion) |

### Fichiers nettoyés (`data/`)

| Fichier | Contenu |
|---|---|
| `sites.geojson` | Un point par site, avec son statut, sa famille, son entreprise, sa région et sa puissance quand elle est connue |
| `regions.geojson` | Les contours des 13 régions de France métropolitaine |
| `sites_par_region.csv` | Le nombre de sites par région et par statut, et la puissance connue des projets |
| `regions_rte.csv` | Le fichier précédent, avec la consommation électrique de chaque région en 2024 |
| `france_rte.csv` | La consommation électrique de la France métropolitaine en 2024 (somme des 13 régions RTE) |
| `estimations_2024.csv` | L'estimation 2024 de chaque source, avec sa fourchette et son périmètre |
| `consommation_historique.csv` | La consommation mesurée des années passées |
| `scenarios.csv` | Les scénarios publiés pour 2030 et 2035 |
| `atterrissements.csv` | Les points d'arrivée des câbles sous-marins en France (relevés sur TeleGeography) |
| `cables_pays.csv` | Les pays reliés par chaque câble sous-marin |
| `puissances.csv` | La puissance des projets, relevée à la main |
| `oppositions_projets.csv` | Le projet visé par chaque opposition ou recours, et la distance entre les deux |
| `eau_marseille.csv` | La puissance, l'électricité et l'eau estimées des sites marseillais |
| `port_marseille.csv` | Les chiffres du port de Marseille, avec la source de chacun |

### Reproduire le nettoyage

Les scripts du dossier `scripts/` produisent une partie des fichiers de `data/`. Il faut les lancer dans cet ordre, depuis la racine du dépôt :

```bash
pip install pandas geopandas openpyxl
python scripts/nettoyage.py
python scripts/oppositions_projets.py
python scripts/fusion_rte_regions.py
python scripts/consommation_historique.py
python scripts/fusion_eau_marseille.py
python scripts/pays_cables.py      # lit les fiches des câbles en ligne : il faut internet
```

Ces fichiers ont été remplis à la main à partir des documents cités : `puissances.csv`, `estimations_2024.csv`, `scenarios.csv`, `port_marseille.csv` et `atterrissements.csv`.

### Choix et limites

- **Les estimations ne sont pas des mesures.** Selon la source, la consommation actuelle des data centers en France varie d'un facteur 3,7. La maquette A montre cet écart au lieu de choisir un chiffre.
- **Sur la carte, trois familles :** existants, projets, oppositions. Les recours en justice sont comptés avec les oppositions. Les sites « clé en main » proposés par l'État ne sont pas affichés, et 37 d'entre eux sont gardés secrets.
- **Le lien entre une opposition et un projet est déduit :** chaque opposition est reliée au projet le plus proche (moins de 1 km), puis vérifiée d'après son nom. Un seul lien est fait à la main : le recours contre Microsoft à Petit-Landau, à 3,3 km du projet. 51 des 53 oppositions et recours ont ainsi un projet, soit 43 projets contestés sur 132. Les deux autres sont des collectifs régionaux, qui ne visent pas un projet précis.
- **Les sites d'Outre-mer** (4 data centers) ne sont pas sur la carte de France métropolitaine.
- **La puissance n'est connue que pour une petite partie des sites :** les points ont donc tous la même taille, et la puissance apparaît dans l'infobulle quand elle existe. Le classement des régions en MW est donc un minimum : il repose sur 63 projets sur 132.
- **La puissance n'est pas la consommation.** Nos conversions en TWh supposent un fonctionnement à plein régime toute l'année : ce sont des maximums.
- **Les câbles sous-marins ne sont qu'une partie des « backbones » d'internet.** Les liaisons terrestres ne sont pas sur la carte.
- **La carte du collectif est une source militante,** construite à partir de sources ouvertes. Elle est datée au moment de l'export et forcément incomplète.

### Pistes d'amélioration

Ces idées n'ont pas été réalisées, faute de données suffisantes :

- **Une frise de l'arrivée des data centers par région.** Aucun des 354 sites existants n'a de date de mise en service dans nos données, et seuls 42 projets sur 132 ont une année prévue.
- **La part de l'IA dans la consommation de 2035.** Nos fichiers ne contiennent qu'un total par scénario. Il faudrait chercher ce détail dans les rapports de RTE, de l'ADEME et du Shift Project.
- **L'eau et la sécheresse par région.** Nous n'avons d'estimation de l'eau que pour les sites de Marseille. Il faudrait l'estimer pour les autres régions et la croiser avec des données sur la sécheresse.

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
