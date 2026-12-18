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
  opposition: "#c0392b"
};

// les statuts du fichier, écrits pour l'infobulle
const libellesStatut = {
  existant: "existant",
  annonce: "projet annoncé",
  instruction: "projet en instruction",
  construction: "en construction",
  opposition: "opposition locale",
  recours: "recours en justice"
};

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

Promise.all([
  d3.json("data/regions.geojson"),
  d3.json("data/sites.geojson"),
  d3.csv("data/sites_par_region.csv", d3.autoType)   // NOUVEAU
]).then(([regions, sites, parRegion]) => {

  const sitesCarte = sites.features.filter(s =>
    s.properties.region !== "Outre-mer" && familleAffichee(s) !== null);

  dessinerCarte(regions, sitesCarte);
  dessinerFiltres();
  dessinerCompteurs(sitesCarte);
  dessinerBarres(parRegion.filter(d => d.region !== "Outre-mer"));
});


// ---------- LA CARTE (étapes 1 et 2, rangées dans une fonction) ----------
function dessinerCarte(regions, sitesCarte) {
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


// ---------- NOUVEAU : LES COMPTEURS ----------
function dessinerCompteurs(sitesCarte) {
  // compter les sites de chaque famille, à partir des mêmes données que la carte
  const nb = d3.rollup(sitesCarte, v => v.length, s => familleAffichee(s));

  const compteurs = [
    { famille: "existant", texte: "sites existants" },
    { famille: "projet", texte: "projets" },
    { famille: "opposition", texte: "oppositions et recours" }
  ];

  const bloc = d3.select("#panneau").append("div").attr("class", "compteurs");

  const un = bloc.selectAll("div")
    .data(compteurs)
    .join("div")
      .attr("class", "compteur");

  un.append("div")
    .attr("class", "nombre")
    .style("color", d => couleurs[d.famille])
    .text(d => nb.get(d.famille) ?? 0);

  un.append("div")
    .attr("class", "legende-compteur")
    .text(d => d.texte);
}


// ---------- NOUVEAU : LES BARRES PAR RÉGION ----------
function dessinerBarres(parRegion) {
  const l = 460, h = 380;
  const marge = { haut: 10, droite: 40, bas: 30, gauche: 150 };

  // de la région qui a le plus de sites à celle qui en a le moins
  parRegion.sort((a, b) => (b.existant + b.total_projets) - (a.existant + a.total_projets));

  d3.select("#panneau").append("h3").text("Nombre de sites par région");

  const svgB = d3.select("#panneau").append("svg")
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
        .style("cursor", "pointer")
        .on("click", (evenement, d) => {
        // 1er clic : on zoome sur la région ; 2e clic sur la même : retour à la France
        regionChoisie = (regionChoisie === d.region) ? null : d.region;
        lignes.classed("choisie", r => r.region === regionChoisie);
        zoomerSur(regionChoisie); });

  // le nom de la région
  lignes.append("text")
    .attr("x", marge.gauche - 8)
    .attr("y", y.bandwidth() / 2)
    .attr("dy", "0.35em")
    .attr("text-anchor", "end")
    .attr("font-size", 12)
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
    .attr("font-size", 11)
    .attr("fill", "#666")
    .text(d => d.existant + d.total_projets);

  // l'axe du bas
  svgB.append("g")
    .attr("transform", `translate(0,${h - marge.bas})`)
    .call(d3.axisBottom(x).ticks(5));

  d3.select("#panneau").append("p")
    .attr("class", "petit")
    .html(`<span style="color:${couleurs.existant}">■</span> existants
           <span style="color:${couleurs.projet}">■</span> projets`);
}

function dessinerFiltres() {
  const familles = [
    { famille: "existant", texte: "Existants" },
    { famille: "projet", texte: "Projets" },
    { famille: "opposition", texte: "Oppositions" }
  ];
  const visibles = new Set(familles.map(d => d.famille));   // au départ, tout est affiché

  d3.select("#panneau").append("h3").text("Filtrer par statut");

  d3.select("#panneau").append("div")
    .attr("class", "filtres")
    .selectAll("button")
    .data(familles)
    .join("button")
      .attr("type", "button")
      .attr("aria-pressed", "true")
      .style("--couleur", d => couleurs[d.famille])
      .html(d => `<span class="pastille"></span>${d.texte}`)
      .on("click", function (evenement, d) {
        // afficher ↔ masquer
        if (visibles.has(d.famille)) visibles.delete(d.famille);
        else visibles.add(d.famille);
        d3.select(this).attr("aria-pressed", visibles.has(d.famille));
        // masquer sur la carte tous les points de cette famille
        d3.selectAll(".site").classed("masque", function () {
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

  const duree = 750;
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
}