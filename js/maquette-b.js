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

// le contenu de l'infobulle d'un site
function texteSite(s) {
  const p = s.properties;
  return `<strong>${p.nom}</strong><br>
    ${libellesStatut[p.statut] ?? p.statut}<br>
    ${p.entreprise ? "Entreprise : " + p.entreprise + "<br>" : ""}
    ${p.puissance_mw ? "Puissance : " + p.puissance_mw + " MW<br>" : ""}
    <span class="petit">${p.region}</span>`;
}

// NOUVEAU : des noms courts pour les barres
const nomsCourts = {
  "Provence-Alpes-Côte d'Azur": "PACA",
  "Auvergne-Rhône-Alpes": "Auvergne-Rhône-Alpes",
  "Bourgogne-Franche-Comté": "Bourgogne-Fr.-Comté"
};
const nomCourt = r => nomsCourts[r] ?? r;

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
  d3.csv("data/cables_pays.csv")                      // les pays reliés par chaque câble
]).then(([regions, sites, parRegion, atterrissements, cablesPays]) => {

  paysDuCable = new Map(cablesPays.map(c => [c.cable, enListe(c.pays)]));

  const sitesCarte = sites.features.filter(s =>
    s.properties.region !== "Outre-mer" && familleAffichee(s) !== null);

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
      .attr("d", chemin);

  dessinerCables(atterrissements);   // avant les sites, pour rester dessous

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

  const triangle = d3.symbol(d3.symbolTriangle, 60);

  groupeCarte.append("g")
    .selectAll("path")
    .data(sitesCarte.filter(s => familleAffichee(s) === "opposition"))
    .join("path")
      .attr("class", "site")
      .attr("data-famille", "opposition")
      .attr("d", triangle)
      .attr("transform", s => {
        const [x, y] = projection(s.geometry.coordinates);
        return `translate(${x},${y}) rotate(180)`;
      })
      .attr("fill", couleurs.opposition)
      .on("mousemove", (evenement, s) => montrerInfobulle(evenement, texteSite(s)))
      .on("mouseleave", cacherInfobulle);
}


// ---------- LES CÂBLES SOUS-MARINS : un cercle par point d'arrivée sur la côte ----------
function dessinerCables(atterrissements) {
  // la surface du cercle suit le nombre de câbles en service
  const rayon = d3.scaleSqrt().domain([0, 12]).range([0, 20]);
  const principal = d3.greatest(atterrissements, d => d.nb_cables_en_service);   // Marseille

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

  // on écrit seulement le nom du point qui reçoit le plus de câbles
  arrivees.filter(d => d === principal).append("text")
    .attr("y", d => rayon(d.nb_cables_en_service) + 15)
    .attr("text-anchor", "middle")
    .text(d => `${d.lieu} : ${d.nb_cables_en_service} câbles`);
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
    { famille: "opposition", texte: "oppositions et recours" }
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
function dessinerBarres(parRegion) {
  const l = 560, h = 600;
  const marge = { haut: 10, droite: 40, bas: 30, gauche: 170 };

  // de la région qui a le plus de sites à celle qui en a le moins
  parRegion.sort((a, b) => (b.existant + b.total_projets) - (a.existant + a.total_projets));

  const svgB = d3.select("#barres").append("svg")
    .attr("viewBox", [0, 0, l, h]);

  const x = d3.scaleLinear()
    .domain([0, d3.max(parRegion, d => d.existant + d.total_projets)]).nice()
    .range([marge.gauche, l - marge.droite]);

  const y = d3.scaleBand()
    .domain(parRegion.map(d => d.region))
    .range([marge.haut, h - marge.bas])
    .padding(0.25);

  // une ligne par région
  const lignes = svgB.append("g")
    .selectAll("g")
    .data(parRegion)
    .join("g")
      .attr("class", "barre-region")
      .attr("data-region", d => d.region)   // servira au clic de l'étape 4
      .attr("transform", d => `translate(0,${y(d.region)})`);

    lignes
        .on("click", (evenement, d) => {
        // 1er clic : on zoome sur la région ; 2e clic sur la même : retour à la France
        regionChoisie = (regionChoisie === d.region) ? null : d.region;
        lignes.classed("choisie", r => r.region === regionChoisie);
        zoomerSur(regionChoisie); });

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

  // la barre grise : les existants
  lignes.append("rect")
    .attr("x", x(0))
    .attr("width", d => x(d.existant) - x(0))
    .attr("height", y.bandwidth())
    .attr("fill", couleurs.existant);

  // la barre bleue : les projets, posée juste après la grise
  lignes.append("rect")
    .attr("x", d => x(d.existant))
    .attr("width", d => x(d.existant + d.total_projets) - x(d.existant))
    .attr("height", y.bandwidth())
    .attr("fill", couleurs.projet);

  // le total au bout de la barre
  lignes.append("text")
    .attr("x", d => x(d.existant + d.total_projets) + 5)
    .attr("y", y.bandwidth() / 2)
    .attr("dy", "0.35em")
    .attr("class", "total")
    .text(d => d.existant + d.total_projets);

  // l'axe du bas
  svgB.append("g")
    .attr("class", "axe")
    .attr("transform", `translate(0,${h - marge.bas})`)
    .call(d3.axisBottom(x).ticks(5));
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
        d3.selectAll(".site, .cable").classed("masque", function () {
          return !visibles.has(this.dataset.famille);
        });
      });
}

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
    .attr("transform", s => {
      const [x, y] = projection(s.geometry.coordinates);
      return `translate(${x},${y}) rotate(180) scale(${1 / k})`;
    });

  groupeCarte.selectAll(".cable").transition().duration(duree)
    .attr("transform", d => `translate(${projection([d.longitude, d.latitude])}) scale(${1 / k})`);
}