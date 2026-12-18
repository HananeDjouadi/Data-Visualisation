// Maquette A : combien consomment les data centers ?
// Panneau gauche : les estimations 2024 de chaque source
// Panneau droite : la consommation mesurée puis les scénarios 2035

const couleurs = {
  "SDES": "#1f6fd6",
  "Arcep": "#12a4a4",
  "RTE": "#d6437f",
  "ADEME": "#6a5acd",
  "Shift Project": "#1a9e77"
};

const infobulle = d3.select("#infobulle");
// écrire les nombres à la française : virgule pour les décimales (9.91 -> "9,9")
d3.formatDefaultLocale({ decimal: ",", thousands: " ", grouping: [3], currency: ["", " €"] });
const nombre = d3.format(".1f");

function montrerInfobulle(evenement, html) {
  infobulle.attr("hidden", null).html(html)
    .style("left", (evenement.pageX + 14) + "px")
    .style("top", (evenement.pageY + 14) + "px");
}
function cacherInfobulle() {
  infobulle.attr("hidden", true);
}

Promise.all([
  d3.csv("data/estimations_2024.csv", d3.autoType),
  d3.csv("data/consommation_historique.csv", d3.autoType),
  d3.csv("data/scenarios.csv", d3.autoType)
]).then(([estimations, passe, futur]) => {
  dessinerGauche(estimations);
  dessinerDroite(passe, futur);   // l'ancienne version, refaite à l'étape suivante
});


// ---------- PANNEAU GAUCHE : un point par source, une barre pour la fourchette ----------
function dessinerGauche(estimations) {
  const largeur = 560, hauteur = 360;
  const marge = { haut: 10, droite: 20, bas: 50, gauche: 110 };

  const svg = d3.select("#panneau-gauche").append("svg")
    .attr("viewBox", [0, 0, largeur, hauteur]);

  // de la plus petite estimation à la plus grande
  estimations.sort((a, b) => a.valeur - b.valeur);

  // x : les TWh ; y : une ligne par source (scaleBand découpe la hauteur en bandes égales)
  const x = d3.scaleLinear()
    .domain([0, d3.max(estimations, d => d.max ?? d.valeur) * 1.15]).nice()   // +15 % de marge à droite
    .range([marge.gauche, largeur - marge.droite]);

  const y = d3.scaleBand()
    .domain(estimations.map(d => d.source))
    .range([marge.haut, hauteur - marge.bas])
    .padding(0.5);

  // la grille verticale et l'axe du bas
  svg.append("g")
    .attr("class", "grille")
    .attr("transform", `translate(0,${hauteur - marge.bas})`)
    .call(d3.axisBottom(x).tickSize(-(hauteur - marge.haut - marge.bas)).tickFormat(""));

  svg.append("g")
    .attr("class", "axe")
    .attr("transform", `translate(0,${hauteur - marge.bas})`)
    .call(d3.axisBottom(x));

  svg.append("text")
    .attr("x", largeur - marge.droite).attr("y", hauteur - 6)
    .attr("text-anchor", "end").attr("font-size", 13).attr("fill", "#666")
    .text("TWh / an");

  // une ligne par source : nom, barre de la fourchette, point
  const lignes = svg.append("g")
    .selectAll("g")
    .data(estimations)
    .join("g")
      .attr("transform", d => `translate(0,${y(d.source) + y.bandwidth() / 2})`);

  lignes.append("text")
    .attr("class", "nom-source")
    .attr("x", marge.gauche - 14)
    .attr("text-anchor", "end")
    .attr("dy", "0.35em")
    .text(d => d.source);

  // la fourchette n'existe que pour les sources qui en donnent une (min et max remplis)
  lignes.filter(d => d.min !== null)
    .append("line")
      .attr("x1", d => x(d.min))
      .attr("x2", d => x(d.max))
      .attr("stroke", d => couleurs[d.source])
      .attr("stroke-opacity", 0.4)
      .attr("stroke-width", 6)
      .attr("stroke-linecap", "round");

  lignes.append("circle")
    .attr("cx", d => x(d.valeur))
    .attr("r", 9)
    .attr("fill", d => couleurs[d.source])
    .style("cursor", "pointer")
    .on("mousemove", (evenement, d) => montrerInfobulle(evenement, `
      <strong>${d.source} · 2024</strong><br>
      ${d.min !== null ? `${nombre(d.min)} à ${nombre(d.max)} TWh` : `≈ ${nombre(d.valeur)} TWh`}<br>
      <span class="petit">Périmètre : ${d.perimetre}<br>Source : ${d.reference}</span>`))
    .on("mouseleave", cacherInfobulle);

  // l'accolade rouge : l'écart entre la plus petite et la plus grande estimation
  const plusPetite = estimations[0];
  const plusGrande = estimations.at(-1);
  const facteur = plusGrande.valeur / plusPetite.valeur;
  const yAccolade = hauteur - marge.bas - 14;

  svg.append("path")
    .attr("d", `M${x(plusPetite.valeur)},${yAccolade - 8} V${yAccolade} H${x(plusGrande.valeur)} V${yAccolade - 8}`)
    .attr("fill", "none")
    .attr("stroke", "#c0392b")
    .attr("stroke-width", 2);

  svg.append("text")
    .attr("class", "ecart")
    .attr("x", (x(plusPetite.valeur) + x(plusGrande.valeur)) / 2)
    .attr("y", yAccolade - 14)
    .attr("text-anchor", "middle")
    .text(`facteur ×${nombre(facteur)} entre les sources`);
}


// ---------- PANNEAU DROITE (version provisoire, refaite à l'étape suivante) ----------
function dessinerDroite(passe, futur) {
  const largeur = 560, hauteur = 360;
  const marge = { haut: 20, droite: 30, bas: 40, gauche: 50 };
  const svg = d3.select("#panneau-droite").append("svg").attr("viewBox", [0, 0, largeur, hauteur]);
  const x = d3.scaleLinear().domain([2018, 2035]).range([marge.gauche, largeur - marge.droite]);
  const y = d3.scaleLinear().domain([0, d3.max([...passe, ...futur], d => d.twh)]).nice()
    .range([hauteur - marge.bas, marge.haut]);
  svg.append("g").attr("class", "axe").attr("transform", `translate(0,${hauteur - marge.bas})`)
    .call(d3.axisBottom(x).tickValues([2018, 2024, 2030, 2035]).tickFormat(d3.format("d")));
  svg.append("g").attr("class", "axe").attr("transform", `translate(${marge.gauche},0)`).call(d3.axisLeft(y));
  const ligne = d3.line().x(d => x(d.annee)).y(d => y(d.twh));
  svg.append("g").selectAll("path").data(d3.group(futur, d => d.source + d.scenario)).join("path")
    .attr("fill", "none").attr("stroke", ([, l]) => couleurs[l[0].source]).attr("stroke-width", 2)
    .attr("stroke-dasharray", "6,4").attr("d", ([, l]) => ligne(l));
  svg.append("path").attr("fill", "none").attr("stroke", "#222").attr("stroke-width", 3)
    .attr("d", ligne(passe.filter(d => d.source === "SDES")));
}
