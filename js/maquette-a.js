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

// Consommation électrique de toute la France en 2024 (RTE), en TWh.
// Remplie au chargement depuis data/france_rte.csv ; sert à écrire « soit x % de la France ».
let consoFrance = null;
let anneeFrance = null;
const pourcent = twh => `${nombre(100 * twh / consoFrance)} %`;

// si l'utilisateur a demandé « moins d'animations » à son système, on dessine directement
const sansAnimation = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const duree = sansAnimation ? 0 : 900;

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
  d3.csv("data/scenarios.csv", d3.autoType),
  d3.csv("data/regions_rte.csv", d3.autoType),
  d3.csv("data/france_rte.csv", d3.autoType)
]).then(([estimations, passe, futur, regions, france]) => {
  consoFrance = france[0].conso_rte_gwh / 1000;
  anneeFrance = france[0].annee;
  remplirChiffres(estimations, futur);
  remplirPerimetres(estimations);
  dessinerGauche(estimations);
  const majZone = dessinerDroite(estimations, passe, futur, regions);
  creerInteractions(estimations, futur, majZone);
});


// ---------- L'OUVERTURE : les deux chiffres à retenir, calculés depuis les CSV ----------
function remplirChiffres(estimations, futur) {
  const [min24, max24] = d3.extent(estimations, d => d.valeur);
  const en2035 = futur.filter(d => d.annee === 2035);
  const [min35, max35] = d3.extent(en2035, d => d.twh);

  compter("#ecart-2024", max24 / min24);
  compter("#ecart-2035", max35 / min35);
  d3.select("#texte-2024").html(`d'écart entre les sources pour 2024 : de ${nombre(min24)} à ${nombre(max24)} TWh,
    soit <b>${pourcent(min24)} à ${pourcent(max24)}</b> de l'électricité consommée en France`);
  d3.select("#texte-2035").html(`d'écart entre les scénarios pour 2035 : de ${nombre(min35)} à ${nombre(max35)} TWh,
    soit <b>${pourcent(min35)} à ${pourcent(max35)}</b> de la consommation française actuelle`);
}

// le chiffre monte de ×1 jusqu'à sa valeur, comme un compteur
function compter(selecteur, cible) {
  d3.select(selecteur)
    .text(`×${nombre(sansAnimation ? cible : 1)}`)
    .transition().delay(300).duration(sansAnimation ? 0 : 1400).ease(d3.easeCubicOut)
    .textTween(() => t => `×${nombre(1 + (cible - 1) * t)}`);
}

// ---------- POURQUOI UN TEL ÉCART : une colonne par source, du plus petit périmètre au plus large ----------
function remplirPerimetres(estimations) {
  const tries = [...estimations].sort((a, b) => a.valeur - b.valeur);
  const plusGrand = d3.max(tries, d => d.max ?? d.valeur);

  const colonnes = d3.select("#perimetres")
    .selectAll("div")
    .data(tries)
    .join("div")
      .attr("class", "perimetre")
      .style("--couleur", d => couleurs[d.source]);

  colonnes.append("div").attr("class", "valeur")
    .html(d => `${nombre(d.valeur)}<small>TWh</small>`);
  colonnes.append("div").attr("class", "qui").text(d => d.source);
  colonnes.append("div").attr("class", "part")
    .text(d => `soit ${pourcent(d.valeur)} de l'électricité française`);
  colonnes.append("p").text(d => d.perimetre);
  colonnes.append("div").attr("class", "jauge")
    .append("span").style("width", d => `${100 * d.valeur / plusGrand}%`);
}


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
    .attr("text-anchor", "end").attr("font-size", 13).attr("fill", "#5a6478")
    .text("TWh / an");

  // une ligne par source : nom, barre de la fourchette, point
  const lignes = svg.append("g")
    .selectAll("g")
    .data(estimations)
    .join("g")
      .attr("class", "ligne-source")
      .attr("data-source", d => d.source)   // sert à retrouver tous les éléments d'une source
      .attr("transform", d => `translate(0,${y(d.source) + y.bandwidth() / 2})`);

  // une zone transparente sur toute la ligne, pour pouvoir cliquer n'importe où
  lignes.append("rect")
    .attr("x", 0).attr("width", largeur)
    .attr("y", -y.step() / 2).attr("height", y.step())
    .attr("fill", "transparent");

  lignes.append("text")
    .attr("class", "nom-source")
    .attr("x", marge.gauche - 14)
    .attr("text-anchor", "end")
    .attr("dy", "0.35em")
    .text(d => d.source);

  // la fourchette n'existe que pour les sources qui en donnent une (min et max remplis)
  lignes.filter(d => d.min !== null)
    .append("line")
      .attr("x1", d => x(d.valeur))
      .attr("x2", d => x(d.valeur))
      .attr("stroke", d => couleurs[d.source])
      .attr("stroke-opacity", 0.4)
      .attr("stroke-width", 6)
      .attr("stroke-linecap", "round")
    // la fourchette s'ouvre une fois le point arrivé
    .transition().delay((d, i) => sansAnimation ? 0 : 600 + i * 120).duration(duree)
      .attr("x1", d => x(d.min))
      .attr("x2", d => x(d.max));

  // chaque point part de 0 et glisse jusqu'à sa valeur, l'un après l'autre
  lignes.append("circle")
    .attr("cx", x(0))
    .attr("r", 9)
    .attr("stroke", "white")
    .attr("stroke-width", 2)
    .attr("fill", d => couleurs[d.source])
    .style("cursor", "pointer")
    .on("mousemove", (evenement, d) => montrerInfobulle(evenement, `
      <strong>${d.source} · 2024</strong><br>
      ${d.min !== null ? `${nombre(d.min)} à ${nombre(d.max)} TWh` : `≈ ${nombre(d.valeur)} TWh`}
      (${pourcent(d.valeur)} de la consommation française)<br>
      <span class="petit">Périmètre : ${d.perimetre}<br>Source : ${d.reference}</span>`))
    .on("mouseleave", cacherInfobulle)
    .transition().delay((d, i) => sansAnimation ? 0 : i * 120).duration(duree).ease(d3.easeCubicOut)
      .attr("cx", d => x(d.valeur));

  // l'accolade rouge : l'écart entre la plus petite et la plus grande estimation
  const plusPetite = estimations[0];
  const plusGrande = estimations.at(-1);
  const facteur = plusGrande.valeur / plusPetite.valeur;
  const yAccolade = hauteur - marge.bas - 14;

  // l'accolade apparaît après les points
  const apparition = svg.append("g")
    .attr("opacity", sansAnimation ? 1 : 0);
  apparition.transition().delay(sansAnimation ? 0 : 1400).duration(500).attr("opacity", 1);

  apparition.append("path")
    .attr("d", `M${x(plusPetite.valeur)},${yAccolade - 8} V${yAccolade} H${x(plusGrande.valeur)} V${yAccolade - 8}`)
    .attr("fill", "none")
    .attr("stroke", "#c0392b")
    .attr("stroke-width", 2);

  apparition.append("text")
    .attr("class", "ecart")
    .attr("x", (x(plusPetite.valeur) + x(plusGrande.valeur)) / 2)
    .attr("y", yAccolade - 14)
    .attr("text-anchor", "middle")
    .text(`facteur ×${nombre(facteur)} entre les sources`);
}


// ---------- PANNEAU DROITE : le passé mesuré, puis les scénarios jusqu'en 2035 ----------
function dessinerDroite(estimations, passe, futur, regions) {
  const largeur = 560, hauteur = 360;
  const marge = { haut: 24, droite: 110, bas: 40, gauche: 44 };   // à droite : la place des noms

  const svg = d3.select("#panneau-droite").append("svg")
    .attr("viewBox", [0, 0, largeur, hauteur]);

  // 1. Chaque scénario part de l'estimation 2024 de SA source (panneau de gauche).
  //    Le Shift Project ne publie pas d'estimation 2024 : ses scénarios restent des points en 2035.
  const depart = new Map(estimations.map(d => [d.source, d.valeur]));
  const scenarios = Array.from(
    d3.group(futur, d => d.source + " | " + d.scenario),
    ([cle, lignes]) => {
      const source = lignes[0].source;
      const points = depart.has(source)
        ? [{ annee: 2024, twh: depart.get(source) }, ...lignes]
        : lignes;
      return { source, nom: lignes[0].scenario, points };
    });

  const mesure = passe.filter(d => d.source === "SDES");   // la courbe noire : la mesure officielle

  // 2. Les échelles
  const x = d3.scaleLinear()
    .domain([2018, 2035])
    .range([marge.gauche, largeur - marge.droite]);

  const y = d3.scaleLinear()
    .domain([0, d3.max(futur, d => d.twh)]).nice()
    .range([hauteur - marge.bas, marge.haut]);

  // 3. La grille horizontale et les axes
  svg.append("g")
    .attr("class", "grille")
    .attr("transform", `translate(${marge.gauche},0)`)
    .call(d3.axisLeft(y).tickSize(-(largeur - marge.gauche - marge.droite)).tickFormat(""));

  svg.append("g")
    .attr("class", "axe")
    .attr("transform", `translate(0,${hauteur - marge.bas})`)
    .call(d3.axisBottom(x).tickValues([2018, 2020, 2024, 2030, 2035]).tickFormat(d3.format("d")));

  svg.append("g")
    .attr("class", "axe")
    .attr("transform", `translate(${marge.gauche},0)`)
    .call(d3.axisLeft(y).ticks(5));

  svg.append("text")
    .attr("x", marge.gauche).attr("y", marge.haut - 10)
    .attr("font-size", 13).attr("fill", "#5a6478")
    .text("TWh/an");

  // 4. « aujourd'hui » : la ligne verticale en 2024
  svg.append("line")
    .attr("x1", x(2024)).attr("x2", x(2024))
    .attr("y1", marge.haut).attr("y2", hauteur - marge.bas)
    .attr("stroke", "#9aa3b2").attr("stroke-dasharray", "2,3");

  svg.append("text")
    .attr("x", x(2024) + 5).attr("y", marge.haut + 12)
    .attr("font-size", 12).attr("fill", "#5a6478")
    .text("aujourd'hui");

  // Des repères pour comprendre les TWh : la consommation électrique totale d'une région
  // aujourd'hui (RTE, fichier regions_rte.csv). Une ligne grise horizontale par région.
  const REGIONS_REPERES = ["Bretagne", "Île-de-France"];
  const reperes = regions
    .filter(d => REGIONS_REPERES.includes(d.region))
    .map(d => ({ region: d.region, annee: d.annee_rte, twh: d.conso_rte_gwh / 1000 }));

  const groupeReperes = svg.append("g").attr("class", "reperes");
  groupeReperes.selectAll("line")
    .data(reperes)
    .join("line")
      .attr("x1", marge.gauche).attr("x2", x(2035))
      .attr("y1", d => y(d.twh)).attr("y2", d => y(d.twh))
      .attr("stroke", "#9aa3b2")
      .attr("stroke-width", 1.5)
      .attr("stroke-dasharray", "1,4")
      .attr("stroke-linecap", "round");
  groupeReperes.selectAll("text")
    .data(reperes)
    .join("text")
      .attr("x", marge.gauche + 6)
      .attr("y", d => y(d.twh) - 6)
      .attr("font-size", 12)
      .attr("fill", "#5a6478")
      .attr("stroke", "white").attr("stroke-width", 4).attr("paint-order", "stroke")   // un liseré blanc pour rester lisible
      .text(d => `${d.region} en ${d.annee} : ${nombre(d.twh)} TWh`);

  // Tout ce qui suit est dessiné dans un groupe « découpé » : le rectangle de découpe
  // s'élargit de gauche à droite, et les courbes se dessinent comme si le temps avançait.
  const decoupe = svg.append("clipPath").attr("id", "decoupe-droite")
    .append("rect")
      .attr("x", 0).attr("y", 0)
      .attr("width", sansAnimation ? largeur : x(2018))
      .attr("height", hauteur);
  decoupe.transition().delay(300).duration(sansAnimation ? 0 : 1800).ease(d3.easeCubicInOut)
    .attr("width", largeur);
  const dessin = svg.append("g").attr("clip-path", "url(#decoupe-droite)");

  // 5. La zone d'incertitude : entre le scénario le plus bas et le plus haut, année par année.
  //    Elle est recalculée quand on masque une source (fonction majZone, plus bas).
  const cheminZone = dessin.append("path")
    .attr("fill", "#dfe6f5")
    .attr("fill-opacity", 0.7);

  // 6. La consommation mesurée : trait plein noir
  const ligne = d3.line().x(d => x(d.annee)).y(d => y(d.twh));

  dessin.append("path")
    .datum(mesure)
    .attr("data-source", "SDES")
    .attr("fill", "none")
    .attr("stroke", "#14213d")
    .attr("stroke-width", 3)
    .attr("d", ligne);

  // 7. Les scénarios : pointillés, une couleur par source
  dessin.append("g")
    .selectAll("path")
    .data(scenarios.filter(s => s.points.length > 1))
    .join("path")
      .attr("class", "scenario")
      .attr("data-source", s => s.source)
      .attr("fill", "none")
      .attr("stroke", s => couleurs[s.source])
      .attr("stroke-width", 2.5)
      .attr("stroke-dasharray", "6,4")
      .attr("d", s => ligne(s.points));

  // un point par valeur publiée (2030, 2035), avec l'infobulle
  dessin.append("g")
    .selectAll("circle")
    .data(futur)
    .join("circle")
      .attr("data-source", d => d.source)
      .attr("cx", d => x(d.annee))
      .attr("cy", d => y(d.twh))
      .attr("r", 5)
      .attr("fill", "white")
      .attr("stroke", d => couleurs[d.source])
      .attr("stroke-width", 2.5)
      .style("cursor", "pointer")
      .on("mousemove", (evenement, d) => montrerInfobulle(evenement, `
        <strong>${d.source} · ${d.annee}</strong><br>
        Scénario « ${d.scenario} » : ${nombre(d.twh)} TWh<br>
        soit ${pourcent(d.twh)} de la consommation française de ${anneeFrance}<br>
        <span class="petit">Source : ${d.reference}</span>`))
      .on("mouseleave", cacherInfobulle);

  // 8. Le nom de chaque source au bout de son scénario le plus haut en 2035
  const finParSource = d3.rollups(futur.filter(d => d.annee === 2035),
    v => d3.max(v, d => d.twh), d => d.source);

  dessin.append("g")
    .selectAll("text")
    .data(finParSource)
    .join("text")
      .attr("data-source", ([source]) => source)
      .attr("x", x(2035) + 10)
      .attr("y", ([, twh]) => y(twh))
      .attr("dy", "0.35em")
      .attr("font-size", 14)
      .attr("font-weight", 700)
      .attr("fill", ([source]) => couleurs[source])
      .text(([source]) => source);

  // 9. L'écart en 2035 : accolade rouge entre le scénario le plus bas et le plus haut
  const accolade = dessin.append("path")
    .attr("fill", "none").attr("stroke", "#c0392b").attr("stroke-width", 2);
  const texteEcart = dessin.append("text")
    .attr("class", "ecart")
    .attr("text-anchor", "end")
    .attr("dy", "0.35em");

  // 10. Recalculer la zone et l'écart avec les seules sources visibles
  function majZone(visibles) {
    const points = scenarios.filter(s => visibles.has(s.source)).flatMap(s => s.points);
    const zone = d3.rollups(points, v => ({
        bas: d3.min(v, d => d.twh),
        haut: d3.max(v, d => d.twh)
      }), d => d.annee)
      .map(([annee, v]) => ({ annee, ...v }))
      .sort((a, b) => a.annee - b.annee);

    cheminZone.transition().duration(400).attr("d", d3.area()
      .x(d => x(d.annee))
      .y0(d => y(d.bas))
      .y1(d => y(d.haut))(zone));

    const fin = zone.find(d => d.annee === 2035);
    const ecartVisible = fin !== undefined && fin.haut > fin.bas;   // il faut au moins 2 valeurs
    const xAccolade = x(2035) - 16;   // juste à gauche des points de 2035

    accolade.attr("display", ecartVisible ? null : "none");
    texteEcart.attr("display", ecartVisible ? null : "none");
    if (!ecartVisible) return;

    accolade.transition().duration(400)
      .attr("d", `M${xAccolade + 6},${y(fin.haut)} H${xAccolade} V${y(fin.bas)} H${xAccolade + 6}`);
    texteEcart.transition().duration(400)
      .attr("x", xAccolade - 6)
      .attr("y", (y(fin.haut) + y(fin.bas)) / 2)
      .text(`×${nombre(fin.haut / fin.bas)}`);
  }

  majZone(new Set(Object.keys(couleurs)));
  return majZone;
}


// ---------- INTERACTIONS : boutons afficher / masquer et clic sur une source ----------
function creerInteractions(estimations, futur, majZone) {
  // l'état de la page : les sources affichées, et la source choisie (ou null)
  const sourcesScenarios = [...new Set(futur.map(d => d.source))];   // RTE, ADEME, Shift Project
  const visibles = new Set(sourcesScenarios);
  let choisie = null;

  // 1. Un bouton par source de scénarios
  d3.select("#boutons-sources")
    .selectAll("button")
    .data(sourcesScenarios)
    .join("button")
      .attr("type", "button")
      .attr("aria-pressed", "true")
      .style("--couleur", d => couleurs[d])
      .text(d => d)
      .on("click", function (evenement, source) {
        if (visibles.has(source)) visibles.delete(source); else visibles.add(source);
        d3.select(this).attr("aria-pressed", visibles.has(source));
        mettreAJour();
      });

  // 2. Clic sur une source à gauche : on la met en avant ; un 2e clic annule
  d3.selectAll("#panneau-gauche .ligne-source").on("click", (evenement, d) => {
    choisie = (choisie === d.source) ? null : d.source;
    mettreAJour();
  });

  // 3. Appliquer l'état à tous les éléments qui portent data-source
  function mettreAJour() {
    d3.selectAll("[data-source]").each(function () {
      const source = this.dataset.source;
      const element = d3.select(this);
      const aBouton = sourcesScenarios.includes(source);
      element.classed("masque", aBouton && !visibles.has(source));
      element.classed("efface", choisie !== null && source !== choisie);
    });
    d3.selectAll("#panneau-gauche .ligne-source").classed("choisie", d => d.source === choisie);
    // la zone et l'écart portent sur la source choisie si elle a des scénarios, sinon sur toutes les visibles
    const pourLaZone = sourcesScenarios.includes(choisie) && visibles.has(choisie)
      ? new Set([choisie])
      : visibles;
    majZone(pourLaZone);
    d3.select("#message").text(texteMessage());
  }

  function texteMessage() {
    if (choisie === null) return "Cliquez sur une source à gauche pour la mettre en avant à droite.";
    if (choisie === "SDES") return "SDES : c'est la mesure officielle, la courbe noire. Il ne publie pas de scénario.";
    if (!sourcesScenarios.includes(choisie)) return `${choisie} ne publie pas de scénario pour 2035.`;
    if (!visibles.has(choisie)) return `Les scénarios ${choisie} sont masqués : réaffichez-les avec le bouton.`;
    const n = futur.filter(d => d.source === choisie && d.annee === 2035).length;
    return `${choisie} : ${n} scénario${n > 1 ? "s" : ""} pour 2035. Cliquez à nouveau pour tout réafficher.`;
  }
}
