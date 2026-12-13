# Document de cadrage — L'essor de l'IA face à la crise énergétique des data centers

**Sujet :** L'essor de l'intelligence artificielle face à la saturation du cloud et à la crise énergétique des data centers
**Groupe :** Leticia Ghilas · Hanane Djouadi · Aldjia Yenek — M2, Visualisation interactive de données, Université Lyon 1

---

## 1. Problème abordé et besoin

Les modèles d'IA demandent de plus en plus de calcul, et ce calcul tourne dans des data centers. En France, le nombre de projets explose : RTE comptait environ 80 projets et 18 GW de raccordement réservés en mai 2026. Pourtant, personne ne sait précisément combien consomment les data centers aujourd'hui : selon la source, les estimations vont de 2,7 à 12 TWh par an. Les scénarios pour 2035 divergent tout autant. Au niveau local, ces projets entrent en concurrence avec d'autres besoins. À Marseille, les data centers du port et l'électrification des quais pour les paquebots se partagent la même capacité électrique, et la consommation d'eau des data centers pose question en période de sécheresse. Les informations existent, mais elles sont dispersées dans des rapports, des cartes associatives et des articles de presse. Notre visualisation rassemble ces données pour montrer **comment la croissance des data centers pèse sur l'électricité et l'eau, de la France jusqu'à un territoire comme Marseille**.

**Question retenue** (issue du vote, fusion des questions 5, 6 et 7) :

> Comment pourrait-on aider les décideurs et les habitants à comprendre comment la croissance des data centers pèse sur l'électricité et l'eau, de la France jusqu'à un territoire comme Marseille ?

---

## 2. Public cible et tâches

**Public principal :** les élus et décideurs locaux, et les habitants concernés par un projet de data center. Ils n'ont pas de formation technique sur l'énergie et doivent pouvoir lire la visualisation sans connaître les TWh ou les MW.

**Les 3 tâches :**

| # | Tâche | Pourquoi elle est pertinente |
|---|---|---|
| T1 | **Comparer** les scénarios de consommation des data centers en France d'ici 2035 et **mesurer l'écart** entre les sources | Un décideur doit savoir que l'avenir est incertain avant de planifier le réseau ; l'écart entre sources est lui-même une information |
| T2 | **Identifier les régions** où se concentrent les data centers existants, les projets et les oppositions locales | Passer des chiffres nationaux aux lieux concrets ; c'est la tâche pour laquelle nous avons le plus de données |
| T3 | À Marseille, **comparer la puissance d'un data center** (MRS5 : 22 MW) **à la capacité électrique du port** et aux besoins des paquebots (16 MW chacun), et **situer sa consommation d'eau estimée** | C'est le cœur du conflit d'usage : le problème n'est pas de produire l'électricité, mais de l'acheminer localement |

Les tâches suivent un entonnoir : **national (T1) → régional (T2) → local (T3)**.

---

## 3. Sources de données

| Source | Contenu | Intérêt | Limites |
|---|---|---|---|
| **Carte uMap du collectif « Le Nuage était sous nos pieds »** (export GeoJSON/CSV) | Data centers existants et en projet, coordonnées, statut, oppositions | Source principale pour T2 | Pas de puissance par site ; 37 sites « clé en main » gardés secrets par l'État ; à dater au moment de l'export |
| **2ᵉ carte uMap des projets** | Catégorie de puissance (< 100 MW, fast-track) | Ajoute un ordre de grandeur de puissance | Catégories, pas de valeurs exactes |
| **RTE / ODRÉ** (data.gouv.fr, CSV) | Consommation électrique annuelle France et par région | Point de comparaison pour T1 et T2 | Ne sépare pas les data centers |
| **Rapports Arcep, SDES, RTE, ADEME, Shift Project** | Estimations 2024 (2,7 à 12 TWh) et scénarios 2030-2035 | Données de T1 | Valeurs à recopier à la main ; périmètres différents selon la source |
| **Data Center Bombs** (Data for Good, Hubblo, Investigate Europe, déc. 2026) | ~3 000 data centers en Europe ; électricité, émissions et **eau estimées** par site | Seule source pour l'eau (T3) | Valeurs estimées à partir de la puissance (WUE par défaut) ; téléchargement et licence à confirmer |
| **Our World in Data (IEA)** + **CSO Irlande** (CSV) | Part des data centers dans l'électricité par pays ; Irlande 2015-2025 | Mise en contexte (France ≈ 2 %, Irlande 23 %) | Peu de pays, données annuelles |
| **Epoch AI** (CSV, CC BY) | Modèles d'IA, date, calcul d'entraînement | Introduction : pourquoi la demande augmente | Ne donne pas la consommation des data centers |
| **Port de Marseille, Digital Realty, presse, débat public** | MRS5 (22 MW), paquebot (16 MW), capacité du port (68 → 108 → 150 MW) | Données de T3 | Peu de valeurs, à sourcer une par une |

**Fusion des sources :**
- uMap + RTE régional : on rattache chaque site à sa région à partir de ses coordonnées, puis on joint sur le code région.
- uMap + Data Center Bombs : on rapproche les sites par nom et coordonnées pour ajouter l'eau estimée.
- Les estimations et scénarios des rapports sont regroupés dans un petit CSV fait main (`source, annee, TWh, type`).

**Plan de secours :**
- Si Data Center Bombs n'est pas téléchargeable : on relève à la main les valeurs des sites marseillais sur leur carte, ou on calcule l'eau avec le calculateur DCFootprint de Hubblo à partir de la puissance.
- Si une puissance de site manque : on utilise la catégorie de puissance de la 2ᵉ carte uMap.
- Si l'export uMap pose problème : on garde un export daté dans le dépôt pour ne pas dépendre de la carte en ligne.

---

## 4. Travaux connexes et inspirations

Chaque membre a analysé une visualisation existante (données, encodage, interactions, critique). Les analyses complètes sont sur la page [Veille](Veille).

| Travail | Points forts | Ce qui peut être amélioré | Ce que nous en retenons |
|---|---|---|---|
| **Carte des data centers, des projets et des contestations en France** — collectif « Le Nuage était sous nos pieds » (uMap, déc. 2025, mise à jour nov. 2026) — _2 analyses_ | Rend visible une réalité locale : environ 358 data centers existants, 92 projets annoncés, 26 en instruction, 11 en construction, 39 oppositions. Suit les étapes d'un projet (annoncé → instruction → construction) et les relie aux contestations. Double codage forme + couleur des trois familles de lieux. Méthode expliquée, sources citées, carte participative. Suit le principe de Shneiderman (vue d'ensemble, zoom et filtre, détail au clic) | **Symboles empilés** en Île-de-France et au port de Marseille : impossible de compter ou de cliquer sur le bon. **Même taille pour tous les sites** : la puissance n'est pas encodée. Six à sept couleurs sans ordre logique (rose / orange / rouge proches, difficile pour les daltoniens). Fiches déséquilibrées (contestations détaillées, data centers réduits à une adresse). Source militante. **Ce qui manque ne se voit pas** (37 sites « clé en main » secrets, data centers absents d'OpenStreetMap). Pas d'évolution dans le temps | Maquette B : 3 familles seulement (existant / projet / opposition), **barres par région et compteurs** pour comparer sans compter des points, regroupement des points proches avec un total, fiches à structure identique, et une mention visible de ce qui manque. Taille fixe des points tant que la puissance n'est pas connue |
| **Our World in Data — _Share of total electricity demand used by data centers_** (données IEA / Ember, 2020-2025) | Sources citées et données téléchargeables. Axe du temps horizontal, pourcentage vertical qui part de 0, nom écrit au bout de chaque courbe (pas besoin de légende). Plusieurs vues (courbe, barres, pente, tableau) et une infobulle qui classe toutes les régions pour l'année survolée | **Fausse impression de précision** : une décimale, aucune marge d'erreur, alors que les sources divergent (485 TWh pour l'IEA contre 790 TWh pour l'Energy Institute en 2025). Les années manquantes (2021-2022) sont reliées par une ligne comme si l'évolution était connue. Les moyennes par continent cachent les cas extrêmes (Irlande : 23 % en 2025). Titre et sous-titre se contredisent (demande / production) | Maquette A : **montrer l'écart entre les sources** (fourchettes, zone d'incertitude autour des scénarios), pointillés pour ce qui n'est pas mesuré, nom de la série au bout de la courbe. L'Irlande sert de contexte pour montrer qu'une moyenne cache des concentrations locales |
| **Epoch AI – Data on Notable AI Models** (calcul d'entraînement dans le temps) | Échelle logarithmique claire, données ouvertes et bien documentées, filtres par domaine | Montre le calcul mais pas son coût énergétique ni le lieu où il tourne | Introduction du récit : pourquoi la demande augmente |
| **Data Center Bombs** (Data for Good, Hubblo, Investigate Europe) | Couvre toute l'Europe, ajoute l'eau et les émissions, méthode publiée | Valeurs estimées et non mesurées ; pas de lien avec la capacité du réseau local | Seule source pour l'eau de MRS5 (maquette C), présentée comme une estimation |
| **The Shift Project / IEA – Energy and AI** (rapports, 2025) | Scénarios jusqu'en 2035, analyse des demandes de raccordement, comparaisons entre pays | Rapports longs, graphiques statiques ; échelle mondiale pour l'IEA | Données des scénarios de la maquette A |

---

## 5. Choix techniques

- **Visualisation :** D3.js (v7), comme en TP.
- **Nettoyage des données :** Python (pandas, geopandas) pour fusionner uMap, RTE et Data Center Bombs ; export en CSV / GeoJSON.
- **Cartes :** contours des régions (GeoJSON), projection `d3.geoConicConformal` centrée sur la France.
- **Hébergement :** dépôt GitHub public, site publié avec GitHub Pages.
- **Interactions prévues :** survol (infobulle), filtres par statut, lien carte ↔ barres par région, curseur de capacité du port, zoom France → Marseille.

---

## 6. Organisation du groupe

- **Communication :**
  - groupe WhatsApp pour les échanges rapides et l'organisation ;
  - **issues GitHub** pour suivre les tâches (une issue par visualisation ou par jeu de données, assignée à un membre) et un tableau **GitHub Projects** (À faire / En cours / Terminé) ;
  - le **Wiki** du dépôt pour la documentation (document de cadrage, sources, choix de conception) ;
  - un dossier partagé (Google Drive) pour les esquisses papier et les rapports PDF sources.
- **Sessions de travail hors séances** (jusqu'à la soutenance) :
  - une séance commune par semaine, le **mercredi de 14h à 17h** (BU ou en visio), pour avancer ensemble sur le code et la conception ;
  - un **point de 15 minutes en visio le dimanche soir** pour faire le bilan de la semaine et répartir les issues ;
  - une séance supplémentaire la semaine précédant la soutenance pour l'intégration finale et la répétition de la présentation.
- **Règles de travail :** chacun travaille sur une branche, puis ouvre une *pull request* relue par un autre membre avant la fusion dans `main`.
- **Répartition des rôles** (non exclusive, chacun code et conçoit) :

| Membre | Rôle principal |
|---|---|
| Leticia Ghilas | Nettoyage et fusion des données (uMap, RTE, Data Center Bombs) ; développement D3 de la maquette A (scénarios) |
| Hanane Djouadi | Développement D3 des cartes (maquette B, carte de France) ; gestion du dépôt et de GitHub Pages |
| Aldjia Yenek | Design et développement D3 de la maquette C (port de Marseille) ; documentation du Wiki |

---

## 7. Esquisses initiales

_Cliquer sur une image pour l'agrandir._

### Étape 1 : les 10 questions et le vote

Votes : Q5 = 3, Q6 = 3, Q7 = 2, Q1 = 1. Questions retenues : 5, 6, 7 (fusionnées) et 1 (introduction).

<img src="images/etape1-questions.jpg" alt="Les 10 questions et le vote" width="500">

_La question 10 ne figure pas sur le scan :_

10) Comment pourrait-on aider les développeurs d'IA à choisir, pour une même tâche, le modèle qui consomme le moins d'énergie ?

### Étape 2 : brainstorming (10 idées)

| # | Idée | Tâche |
|---|---|---|
| 1 | Nuage de points en échelle log (calcul des modèles d'IA) | introduction |
| 2 | Scénarios 2020-2035 (RTE, ADEME, Shift) | T1 |
| 3 | « Personne n'est d'accord » : estimations 2,7 à 12 TWh | T1 |
| 4 | Comparaison entre pays (France, États-Unis, Irlande) | contexte |
| 5 | Irlande 2015-2025 : de 5 % à 23 % | contexte |
| 6 | Carte de France des data centers | T2 |
| 7 | Zoom sur le port de Marseille | T3 |
| 8 | Le « tuyau » du poste électrique | T3 |
| 9 | Barres en MW : un data center face aux paquebots | T3 |
| 10 | Double frise : data centers et électrification des quais | T3 |

<img src="images/idee-01-calcul-ia.jpg" alt="Idée 1 – Nuage de points en échelle log" width="240"> <img src="images/idee-02-scenarios.jpg" alt="Idée 2 – Scénarios 2020-2035" width="240"> <img src="images/idee-03-desaccord.jpg" alt="Idée 3 – Personne n'est d'accord" width="240"> <img src="images/idee-04-pays.jpg" alt="Idée 4 – Comparaison entre pays" width="240"> <img src="images/idee-05-irlande.jpg" alt="Idée 5 – Irlande 2015-2025" width="240">

<img src="images/idee-06-carte-france.jpg" alt="Idée 6 – Carte de France des data centers" width="240"> <img src="images/idee-07-port-marseille.jpg" alt="Idée 7 – Zoom sur le port de Marseille" width="240"> <img src="images/idee-08-tuyau.jpg" alt="Idée 8 – Le tuyau du poste électrique" width="240"> <img src="images/idee-09-barres-mw.jpg" alt="Idée 9 – Barres en MW" width="240"> <img src="images/idee-10-double-frise.jpg" alt="Idée 10 – Double frise" width="240">

_Remarque sur l'idée 6 : le croquis indique « taille = MW », mais la taille des points ne représentera pas les MW (donnée non disponible : la carte uMap ne donne pas la puissance par site). La maquette B utilise donc des points de taille fixe._

_Remarque sur l'idée 9 : la valeur « 1 ferry = 2,5 MW » du croquis n'est pas sourcée ; elle a été retirée de la maquette C._

### Étape 3 : Crazy 8s

La carte de France (idée 6) a été déclinée en 3 × 8 variantes : représentations (points par statut, bulles, régions colorées, carte en carrés, hexagones, densité…), étapes des projets, et interactions (zoom France → port, fiche au clic, filtres par statut, récit en étapes).

<img src="images/crazy8-1-cartes.jpg" alt="Crazy 8s – variantes de cartes (1)" width="320"> <img src="images/crazy8-2-cartes.jpg" alt="Crazy 8s – variantes de cartes (2)" width="320"> <img src="images/crazy8-3-interactions.jpg" alt="Crazy 8s – interactions" width="320">

**Ce que nous retenons des Crazy 8s :** des points par statut (gris = existant, bleu = projet, triangle rouge = opposition) plutôt que des aplats, accompagnés de **barres par région** pour comparer (la carte seule ne permet pas de comparer les régions), de **compteurs**, d'une **fiche au clic** et d'un **zoom France → Marseille**.

### Étape 4 : les 3 maquettes retenues

**Piste retenue :** un récit en 3 temps qui suit l'entonnoir des tâches. Les maquettes ci-dessous sont des maquettes numériques ; les valeurs sont illustratives et seront remplacées par les données réelles.

#### Maquette A — Combien consomment les data centers ? (T1, idées 2 + 3)

![Maquette A – Scénarios et désaccord des sources](images/maquette-A-scenarios.svg)

- **À gauche** : l'estimation actuelle de chaque source (point) avec sa fourchette (barre). L'écart ×4 entre Arcep et Shift Project est mis en évidence.
- **À droite** : la consommation passée (trait plein) puis les scénarios 2035 de chaque source (pointillés) ; la zone colorée montre l'incertitude.
- **Interactions** : survol → infobulle (valeur, fourchette, périmètre, source) ; clic sur une source → son scénario est mis en avant ; boutons pour afficher / masquer chaque scénario.

#### Maquette B — Où se construisent les data centers ? (T2, idée 6 + Crazy 8s)

![Maquette B – Carte de France des data centers](images/maquette-B-carte-france.svg)

- **Carte** : un point par site (gris = existant, bleu = projet), un triangle rouge par opposition locale.
- **Panneau de droite** : filtres par statut, compteurs, et barres empilées par région (existants + projets) pour comparer les régions.
- **Interactions** : filtres ; clic sur une barre → la carte zoome sur la région ; clic sur un point → fiche du site ; le site de Marseille ouvre la maquette C.

#### Maquette C — Marseille : data centers et quais se disputent le même réseau (T3, idées 7 + 8 + 9)

![Maquette C – Port de Marseille](images/maquette-C-port-marseille.svg)

- **Plan du port** : les data centers MRS1 à MRS5 et les quais où accostent paquebots et ferries, reliés au même poste électrique.
- **Jauge** (idée 8) : la capacité du port (ligne rouge) remplie par les usages (data centers, croisières, ferries). Quand la barre dépasse la ligne, il n'y a plus de place pour électrifier les quais.
- **Barres en MW** (idée 9) : MRS5 (22 MW) face à un paquebot (16 MW) et à trois paquebots branchés en même temps (3 × 16 = 48 MW).
- **Eau** : consommation d'eau estimée de MRS5 (Data Center Bombs), traduite en piscines olympiques.
- **Valeurs** : MRS5 (22 MW), paquebot (16 MW) et capacité du port (68 → 108 → 150 MW) viennent des sources listées en partie 3. Les valeurs « data centers 45 MW » et « ferries 15 MW » de la jauge sont **inventées pour l'exemple** (marquées d'un astérisque) ; elles seront remplacées par des valeurs sourcées ou retirées.
- **Interactions** : curseur de capacité 68 → 108 → 150 MW ; cocher / décocher un usage ; survol d'un bâtiment ou d'une barre → détails et source.

Les idées 1 (calcul des modèles d'IA) et 5 (Irlande) pourront servir d'introduction au récit ; l'idée 10 (double frise) pourra compléter la maquette C si le temps le permet.
