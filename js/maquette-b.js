// Maquette B : où se construisent les data centers ?
// Étape 3 : carte + compteurs + barres par région

const largeur = 600, hauteur = 600;

function familleAffichee(site) {
  const f = site.properties.famille;
  if (f === "recours") return "opposition";
  if (f === "site_propose") return null;
  return f;
}

const couleurs = {
  existant: "#9a9a9a",
  projet: "#2f6fd6",
  opposition: "#c0392b",
  cable: "#c27a10"        // ambre : les câbles sous-marins
};

// pour les grands chiffres, un gris plus foncé, plus lisible (comme sur l'accueil)
const couleursTexte = { ...couleurs, existant: "#6f6f6f" };

// les statuts du fichier, écrits pour l'infobulle
const libellesStatut = {
  existant: "existant",
  annonce: "projet annoncé",
  instruction: "projet en instruction",
  construction: "en construction",
  opposition: "opposition locale",
  recours: "recours en justice"
};

// si l'utilisateur a demandé « moins d'animations » à son système, on dessine directement
const sansAnimation = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// l'infobulle (mêmes fonctions que la maquette A)
const infobulle = d3.select("#infobulle");
function montrerInfobulle(evenement, html) {
  infobulle.attr("hidden", null).html(html)
    .style("left", (evenement.pageX + 14) + "px")
    .style("top", (evenement.pageY + 14) + "px");
}
function cacherInfobulle() {
  infobulle.attr("hidden", true);
}

// les liens entre oppositions et projets (remplis au chargement, voir scripts/oppositions_projets.py)
let projetVise;       // id d'une opposition -> le projet visé (un site de la carte)
let contestations;    // id d'un projet -> la liste des noms des oppositions et recours

function preparerContestations(sitesCarte, liens) {
  const parId = new Map(sitesCarte.map(s => [s.properties.id, s]));
  const relies = liens.filter(l => parId.has(l.id_projet));   // sans les collectifs qui ne visent pas un projet précis
  projetVise = new Map(relies.map(l => [l.id_opposition, parId.get(l.id_projet)]));
  contestations = d3.group(relies, l => l.id_projet);
}

// la place d'une opposition : comme un drapeau juste au-dessus du projet visé, sinon à sa place d'origine
function placerOpposition(s, k) {
  const projet = projetVise.get(s.properties.id);
  const [x, y] = projection((projet ?? s).geometry.coordinates);
  return `translate(${x},${projet ? y - 12 / k : y}) rotate(180) scale(${1 / k})`;
}

// le contenu de l'infobulle d'un site
function texteSite(s) {
  const p = s.properties;
  return `<strong>${p.nom}</strong><br>
    ${libellesStatut[p.statut] ?? p.statut}<br>
    ${p.entreprise ? "Entreprise : " + p.entreprise + "<br>" : ""}
    ${p.puissance_mw ? "Puissance : " + p.puissance_mw + " MW<br>" : ""}
    ${contestations.has(p.id) ? `<strong>Projet contesté</strong> : ${contestations.get(p.id).map(l => l.opposition).join(", ")}<br>` : ""}
    ${projetVise.has(p.id) ? "Projet visé : " + projetVise.get(p.id).properties.nom + "<br>" : ""}
    <span class="petit">${p.region}</span>`;
}

// NOUVEAU : des noms courts pour les barres
const nomsCourts = {
  "Provence-Alpes-Côte d'Azur": "PACA",
  "Auvergne-Rhône-Alpes": "Auvergne-Rhône-Alpes",
  "Bourgogne-Franche-Comté": "Bourgogne-Fr.-Comté"
};
const nomCourt = r => nomsCourts[r] ?? r;

// les grandes villes, pour se repérer ; dx, dy et ancre placent le nom à côté des points
const villes = [
  { nom: "Paris", lon: 2.352, lat: 48.857, dx: 26, dy: 5, ancre: "start" },
  { nom: "Lille", lon: 3.057, lat: 50.629, dx: 24, dy: -8, ancre: "start" },
  { nom: "Strasbourg", lon: 7.752, lat: 48.573, dx: -10, dy: 18, ancre: "end" },
  { nom: "Rennes", lon: -1.678, lat: 48.117, dx: 0, dy: -10, ancre: "middle" },
  { nom: "Nantes", lon: -1.554, lat: 47.218, dx: 0, dy: -12, ancre: "middle" },
  { nom: "Lyon", lon: 4.836, lat: 45.764, dx: -14, dy: 5, ancre: "end" },
  { nom: "Bordeaux", lon: -0.579, lat: 44.838, dx: 14, dy: 5, ancre: "start" },
  { nom: "Toulouse", lon: 1.444, lat: 43.605, dx: -12, dy: 5, ancre: "end" }
];

const svg = d3.select("#carte").append("svg")
  .attr("viewBox", [0, 0, largeur, hauteur]);

// partagés entre la carte et les barres (remplis dans dessinerCarte)
let projection, chemin, groupeCarte, regionsCarte;
let regionChoisie = null;
let paysDuCable;   // nom du câble -> liste des pays reliés

Promise.all([
  d3.json("data/regions.geojson"),
  d3.json("data/sites.geojson"),
  d3.csv("data/sites_par_region.csv", d3.autoType),
  d3.csv("data/atterrissements.csv", d3.autoType),    // les câbles sous-marins
  d3.csv("data/cables_pays.csv"),                     // les pays reliés par chaque câble
  d3.csv("data/oppositions_projets.csv")              // le projet visé par chaque opposition
]).then(([regions, sites, parRegion, atterrissements, cablesPays, liens]) => {

  paysDuCable = new Map(cablesPays.map(c => [c.cable, enListe(c.pays)]));

  const sitesCarte = sites.features.filter(s =>
    s.properties.region !== "Outre-mer" && familleAffichee(s) !== null);

  preparerContestations(sitesCarte, liens);
  dessinerCarte(regions, sitesCarte, atterrissements);
  ecrireConstatCables(sitesCarte, atterrissements);
  dessinerFiltres();
  dessinerCompteurs(sitesCarte);
  dessinerBarres(parRegion.filter(d => d.region !== "Outre-mer"));
});


// ---------- LA CARTE (étapes 1 et 2, rangées dans une fonction) ----------
function dessinerCarte(regions, sitesCarte, atterrissements) {
  regionsCarte = regions;
  projection = d3.geoConicConformal().fitSize([largeur, hauteur], regions);
  chemin = d3.geoPath(projection);

  // tout ce qui doit zoomer va dans ce groupe
    groupeCarte = svg.append("g");

  groupeCarte.append("g")
    .selectAll("path")
    .data(regions.features)
    .join("path")
      .attr("class", "region")
      .attr("d", chemin)
      .on("click", (evenement, f) => choisirRegion(f.properties.nom));

  // avant les sites, pour rester dessous et ne cacher aucun point
  dessinerCables(atterrissements);
  dessinerVilles(atterrissements);

  const ordre = { existant: 0, projet: 1, opposition: 2 };
  sitesCarte.sort((a, b) => ordre[familleAffichee(a)] - ordre[familleAffichee(b)]);

  groupeCarte.append("g")
    .selectAll("circle")
    .data(sitesCarte.filter(s => familleAffichee(s) !== "opposition"))
    .join("circle")
      .attr("class", "site")
      .attr("data-famille", s => familleAffichee(s))
      .attr("cx", s => projection(s.geometry.coordinates)[0])
      .attr("cy", s => projection(s.geometry.coordinates)[1])
      .attr("r", 4)
      .attr("fill", s => couleurs[familleAffichee(s)])
      .on("mousemove", (evenement, s) => montrerInfobulle(evenement, texteSite(s)))
      .on("mouseleave", cacherInfobulle);

  // un contour rouge autour des projets contestés
  groupeCarte.append("g")
    .selectAll("circle")
    .data(sitesCarte.filter(s => contestations.has(s.properties.id)))
    .join("circle")
      .attr("class", "contour")
      .attr("data-famille", "opposition")   // s'affiche et se masque avec les oppositions
      .attr("cx", s => projection(s.geometry.coordinates)[0])
      .attr("cy", s => projection(s.geometry.coordinates)[1])
      .attr("r", 6);

  const triangle = d3.symbol(d3.symbolTriangle, 60);

  groupeCarte.append("g")
    .selectAll("path")
    .data(sitesCarte.filter(s => familleAffichee(s) === "opposition"))
    .join("path")
      .attr("class", "site")
      .attr("data-famille", "opposition")
      .attr("d", triangle)
      .attr("transform", s => placerOpposition(s, 1))
      .attr("fill", couleurs.opposition)
      .on("mousemove", (evenement, s) => montrerInfobulle(evenement, texteSite(s)))
      .on("mouseleave", cacherInfobulle);
}

// ---------- LES NOMS DES VILLES, dessinés sous les sites ----------
function dessinerVilles(atterrissements) {
  const calque = groupeCarte.append("g");

  calque.selectAll("g")
    .data(villes)
    .join("g")
      .attr("class", "ville")
      .attr("transform", d => `translate(${projection([d.lon, d.lat])})`)
    .append("text")
      .attr("x", d => d.dx).attr("y", d => d.dy)
      .attr("text-anchor", d => d.ancre)
      .text(d => d.nom);

  // Marseille est un lien : c'est l'étape suivante du parcours
  const m = atterrissements.find(d => d.lieu === "Marseille");
  calque.append("g")
    .datum({ lon: m.longitude, lat: m.latitude })
    .attr("class", "ville")
    .attr("transform", d => `translate(${projection([d.lon, d.lat])})`)
    .append("a")
      .attr("href", "maquette-c.html")
    .append("text")
      .attr("y", 36)
      .attr("text-anchor", "middle")
      .text("Marseille : voir le port →");
}


// ---------- LES CÂBLES SOUS-MARINS : un cercle par point d'arrivée sur la côte ----------
function dessinerCables(atterrissements) {
  // la surface du cercle suit le nombre de câbles en service
  const rayon = d3.scaleSqrt().domain([0, 12]).range([0, 20]);

  const arrivees = groupeCarte.append("g")
    .selectAll("g")
    .data(atterrissements)
    .join("g")
      .attr("class", "cable")
      .attr("data-famille", "cable")
      .attr("transform", d => `translate(${projection([d.longitude, d.latitude])})`)
      .on("mousemove", (evenement, d) => montrerInfobulle(evenement, texteCable(d)))
      .on("click", (evenement, d) => ecrireFicheCables(d))
      .on("mouseleave", cacherInfobulle);

  arrivees.append("circle").attr("r", d => rayon(d.nb_cables_en_service));
}

// "A; B; C" -> ["A", "B", "C"] (et une liste vide si la case est vide)
function enListe(texte) {
  return texte ? texte.split(";").map(t => t.trim()) : [];
}

// le contenu de l'infobulle d'un point d'arrivée
function texteCable(d) {
  const n = d.nb_cables_en_service;
  const enService = enListe(d.cables_en_service);
  const annonces = enListe(d.cables_annonces);
  const ligne = nom => `<strong>${nom}</strong> → ${paysDuCable.get(nom).join(", ")}`;

  // avec un ou deux câbles on écrit tous les pays ; sinon (Marseille) seulement leur nombre, le détail est au clic
  const nbPays = new Set(enService.flatMap(nom => paysDuCable.get(nom))).size;
  const detail = n <= 2
    ? ` :<br>${enService.map(ligne).join("<br>")}`
    : `<br>vers ${nbPays} pays`;

  return `<strong>${d.lieu}</strong><br>
    ${n} câble${n > 1 ? "s" : ""} sous-marin${n > 1 ? "s" : ""} en service${detail}<br>
    ${annonces.length ? `+ ${annonces.length} annoncé${annonces.length > 1 ? "s" : ""}<br>` : ""}
    <span class="petit">Cliquez pour voir la liste des pays sous la carte</span>`;
}

// la fiche sous la carte : tous les pays, câble par câble
function ecrireFicheCables(d) {
  const enService = enListe(d.cables_en_service);
  const pays = new Set(enService.flatMap(nom => paysDuCable.get(nom)));
  const ligne = (nom, annonce) =>
    `<li><strong>${nom}</strong>${annonce ? " (annoncé)" : ""} → ${paysDuCable.get(nom).join(", ")}</li>`;

  d3.select("#fiche-cables").html(
    `<h3>${d.lieu} : ${enService.length} câble${enService.length > 1 ? "s" : ""} en service vers ${pays.size} pays ou territoire${pays.size > 1 ? "s" : ""}</h3>
     <ul>${enService.map(nom => ligne(nom, false)).join("")}${enListe(d.cables_annonces).map(nom => ligne(nom, true)).join("")}</ul>`);

  d3.selectAll(".cable").classed("choisi", c => c === d);
}

// la phrase sous la carte, calculée à partir des données
function ecrireConstatCables(sitesCarte, atterrissements) {
  const distanceMax = 20;        // en km
  const rayonTerre = 6371;       // en km : d3.geoDistance donne un angle, on le convertit
  const existants = sitesCarte.filter(s => familleAffichee(s) === "existant");
  const estProche = (s, d) =>
    d3.geoDistance(s.geometry.coordinates, [d.longitude, d.latitude]) * rayonTerre < distanceMax;

  const principal = d3.greatest(atterrissements, d => d.nb_cables_en_service);
  const autres = atterrissements.filter(d => d !== principal);
  const presPrincipal = existants.filter(s => estProche(s, principal)).length;
  const presAutres = existants.filter(s => autres.some(d => estProche(s, d))).length;

  // un câble peut arriver à deux endroits : on ne le compte qu'une fois
  const cables = new Set(atterrissements.flatMap(d => enListe(d.cables_en_service)));

  d3.select("#constat-cables").html(
    `<strong>${principal.lieu} reçoit ${principal.nb_cables_en_service} des ${cables.size} câbles sous-marins en service.</strong>
     ${presPrincipal} data centers existants sont à moins de ${distanceMax} km de ce point,
     contre ${presAutres} autour des ${autres.length} autres points d'arrivée réunis.`);
}


// ---------- NOUVEAU : LES COMPTEURS ----------
function dessinerCompteurs(sitesCarte) {
  // compter les sites de chaque famille, à partir des mêmes données que la carte
  const nb = d3.rollup(sitesCarte, v => v.length, s => familleAffichee(s));

  const compteurs = [
    { famille: "existant", texte: "sites existants" },
    { famille: "projet", texte: "projets" },
    { famille: "opposition", texte: `oppositions et recours, contre ${contestations.size} projets` }
  ];

  const un = d3.select("#compteurs").selectAll("div")
    .data(compteurs)
    .join("div")
      .attr("class", "chiffre")
      .style("--couleur", d => couleursTexte[d.famille]);

  // le nombre monte de 0 jusqu'à sa valeur, comme dans la maquette A
  un.append("strong")
    .text(d => sansAnimation ? (nb.get(d.famille) ?? 0) : 0)
    .transition().delay(300).duration(sansAnimation ? 0 : 1400).ease(d3.easeCubicOut)
    .textTween(d => t => Math.round((nb.get(d.famille) ?? 0) * t));

  un.append("span").text(d => d.texte);
}


// ---------- NOUVEAU : LES BARRES PAR RÉGION ----------
const ecrireNombre = n => n.toLocaleString("fr-FR");

// les deux mesures possibles : pour chacune, la longueur des barres et les textes
const mesures = {
  sites: {
    gris: d => d.existant,
    bleu: d => d.total_projets,
    texte: d => d.existant + d.total_projets,
    margeDroite: 40,
    titre: liste => {
      const premiere = d3.greatest(liste, d => d.existant);
      const part = premiere.existant / d3.sum(liste, d => d.existant);
      return `${premiere.region} : ${Math.round(100 * part)} % des sites existants`;
    },
    note: () => ""
  },
  puissance: {
    gris: () => 0,   // la puissance des sites existants n'est pas connue
    bleu: d => d.mw_projets_connus,
    texte: d => d.nb_projets_avec_mw === 0
      ? `inconnue (0 projet sur ${d.total_projets})`
      : `${ecrireNombre(d.mw_projets_connus)} MW (${d.nb_projets_avec_mw} projet${d.nb_projets_avec_mw > 1 ? "s" : ""} sur ${d.total_projets})`,
    margeDroite: 185,
    titre: liste => {
      const premiere = d3.greatest(liste, d => d.mw_projets_connus);
      return `${premiere.region} : ${ecrireNombre(premiere.mw_projets_connus)} MW en projet, au moins`;
    },
    note: liste => `Ces valeurs sont des minimums : la puissance est connue pour ${d3.sum(liste, d => d.nb_projets_avec_mw)} projets sur ${d3.sum(liste, d => d.total_projets)},
      et le classement pourrait changer. Les projets dont on connaît seulement la capacité de raccordement au réseau ne sont pas comptés.`
  }
};

function dessinerBarres(parRegion) {
  const l = 560, h = 600;
  const marge = { haut: 10, bas: 30, gauche: 170 };

  const svgB = d3.select("#barres").append("svg")
    .attr("viewBox", [0, 0, l, h]);

  const x = d3.scaleLinear();
  const y = d3.scaleBand()
    .range([marge.haut, h - marge.bas])
    .padding(0.25)
    .domain(parRegion.map(d => d.region));

  // une ligne par région
  const lignes = svgB.append("g")
    .selectAll("g")
    .data(parRegion)
    .join("g")
      .attr("class", "barre-region")
      .attr("data-region", d => d.region)
      .on("click", (evenement, d) => choisirRegion(d.region));

  // un fond sur toute la ligne : il agrandit la zone cliquable et marque la région choisie
  lignes.append("rect")
    .attr("class", "fond")
    .attr("y", -y.step() * y.padding() / 2)
    .attr("width", l)
    .attr("height", y.step());

  // le nom de la région
  lignes.append("text")
    .attr("x", marge.gauche - 8)
    .attr("y", y.bandwidth() / 2)
    .attr("dy", "0.35em")
    .attr("text-anchor", "end")
    .attr("class", "nom-region")
    .text(d => nomCourt(d.region));

  // la barre grise (les existants), la barre bleue (les projets) et le total au bout
  const gris = lignes.append("rect").attr("x", marge.gauche).attr("width", 0)
    .attr("height", y.bandwidth()).attr("fill", couleurs.existant);
  const bleu = lignes.append("rect").attr("x", marge.gauche).attr("width", 0)
    .attr("height", y.bandwidth()).attr("fill", couleurs.projet);
  const total = lignes.append("text").attr("class", "total").attr("x", marge.gauche)
    .attr("y", y.bandwidth() / 2).attr("dy", "0.35em");

  // l'axe du bas
  const axe = svgB.append("g")
    .attr("class", "axe")
    .attr("transform", `translate(0,${h - marge.bas})`);

  // dessine une mesure : on recalcule les échelles, puis les barres glissent à leur nouvelle place
  function montrerMesure(nom, duree) {
    const m = mesures[nom];
    const somme = d => m.gris(d) + m.bleu(d);
    const liste = [...parRegion].sort((a, b) => somme(b) - somme(a));   // de la plus grande à la plus petite

    x.domain([0, d3.max(liste, somme)]).nice().range([marge.gauche, l - m.margeDroite]);
    y.domain(liste.map(d => d.region));

    lignes.transition().duration(duree).attr("transform", d => `translate(0,${y(d.region)})`);
    gris.transition().duration(duree).attr("width", d => x(m.gris(d)) - x(0));
    bleu.transition().duration(duree)
      .attr("x", d => x(m.gris(d)))
      .attr("width", d => x(somme(d)) - x(m.gris(d)));
    total.text(m.texte).transition().duration(duree).attr("x", d => x(somme(d)) + 5);
    axe.transition().duration(duree).call(d3.axisBottom(x).ticks(nom === "sites" ? 5 : 3).tickFormat(ecrireNombre));

    d3.select("#titre-barres").text(m.titre(parRegion));
    d3.select("#note-barres").text(m.note(parRegion)).attr("hidden", nom === "sites" ? true : null);
    d3.select("#legende-existants").attr("hidden", nom === "sites" ? null : true);
    boutons.attr("aria-pressed", function () { return this.dataset.mesure === nom; });
  }

  const boutons = d3.selectAll("#choix-mesure button")
    .on("click", function () { montrerMesure(this.dataset.mesure, sansAnimation ? 0 : 750); });

  montrerMesure("sites", 0);
}

function dessinerFiltres() {
  const familles = [
    { famille: "existant", texte: "Existants" },
    { famille: "projet", texte: "Projets" },
    { famille: "opposition", texte: "Oppositions" },
    { famille: "cable", texte: "Câbles sous-marins" }
  ];
  const visibles = new Set(familles.map(d => d.famille));   // au départ, tout est affiché

  d3.select("#filtres")
    .selectAll("button")
    .data(familles)
    .join("button")
      .attr("type", "button")
      .attr("aria-pressed", "true")
      .style("--couleur", d => couleurs[d.famille])
      .text(d => d.texte)
      .on("click", function (evenement, d) {
        // afficher ↔ masquer
        if (visibles.has(d.famille)) visibles.delete(d.famille);
        else visibles.add(d.famille);
        d3.select(this).attr("aria-pressed", visibles.has(d.famille));
        // masquer sur la carte tous les points de cette famille
        d3.selectAll(".site, .contour, .cable").classed("masque", function () {
          return !visibles.has(this.dataset.famille);
        });
      });
}

// ---------- LE CHOIX D'UNE RÉGION : le même pour un clic sur la carte ou sur une barre ----------
function choisirRegion(nom) {
  // 1er clic : on zoome sur la région ; 2e clic sur la même : retour à la France
  regionChoisie = (regionChoisie === nom) ? null : nom;
  const horsRegion = r => regionChoisie !== null && r !== regionChoisie;

  d3.selectAll(".barre-region").classed("choisie", d => d.region === regionChoisie);
  // les autres régions et leurs sites pâlissent
  d3.selectAll(".region").classed("hors-region", f => horsRegion(f.properties.nom));
  d3.selectAll(".site, .contour").classed("hors-region", s => horsRegion(s.properties.region));

  d3.select("#retour-france").attr("hidden", regionChoisie === null ? true : null);
  zoomerSur(regionChoisie);
}

// le bouton « Revenir à la France », visible seulement quand on est zoomé
d3.select("#retour-france").on("click", () => choisirRegion(null));

// ---------- LE ZOOM SUR UNE RÉGION ----------
function zoomerSur(nomRegion) {
  let k = 1, tx = 0, ty = 0;   // sans région : pas de zoom

  if (nomRegion !== null) {
    const region = regionsCarte.features.find(f => f.properties.nom === nomRegion);
    const [[x0, y0], [x1, y1]] = chemin.bounds(region);   // le rectangle qui entoure la région
    k = 0.9 / Math.max((x1 - x0) / largeur, (y1 - y0) / hauteur);   // le zoom pour qu'elle remplisse 90 % du cadre
    tx = largeur / 2 - k * (x0 + x1) / 2;   // puis on la centre
    ty = hauteur / 2 - k * (y0 + y1) / 2;
  }

  const duree = sansAnimation ? 0 : 750;
  groupeCarte.transition().duration(duree)
    .attr("transform", `translate(${tx},${ty}) scale(${k})`);

  // les points gardent la même taille à l'écran : on les rétrécit d'autant qu'on zoome
  groupeCarte.selectAll("circle.site").transition().duration(duree)
    .attr("r", 4 / k)
    .attr("stroke-width", 0.8 / k);

  groupeCarte.selectAll("path.site").transition().duration(duree)
    .attr("transform", s => placerOpposition(s, k));

  groupeCarte.selectAll(".contour").transition().duration(duree).attr("r", 6 / k);

  groupeCarte.selectAll(".cable").transition().duration(duree)
    .attr("transform", d => `translate(${projection([d.longitude, d.latitude])}) scale(${1 / k})`);

  groupeCarte.selectAll(".ville").transition().duration(duree)
    .attr("transform", d => `translate(${projection([d.lon, d.lat])}) scale(${1 / k})`);
}