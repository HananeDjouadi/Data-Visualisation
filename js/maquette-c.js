// Maquette C : le port de Marseille (tâche T3, idées 7 + 8 + 9 du cadrage)
// Les blocs suivent la maquette du cadrage :
// 1. le plan du port : MRS1 à MRS5, le réseau, les quais et les paquebots
// 2. la jauge : les usages face à la capacité électrique du port, avec un curseur de capacité
// 3. un data center face aux bateaux : barres en MW
// 4. l'eau estimée du data center choisi, en piscines olympiques
// Ajouts après les retours du prof :
// 5. ce que ça empêche : la même puissance en bus électriques
// 6. la pollution des paquebots à quai et les deux points de vue
//
// Données : data/eau_marseille.csv (Data Center Bombs) et data/port_marseille.csv (presse, port, RTM, AtmoSud)

const infobulle = d3.select("#infobulle");
// écrire les nombres à la française : virgule pour les décimales, espace pour les milliers
d3.formatDefaultLocale({ decimal: ",", thousands: " ", grouping: [3], currency: ["", " €"] });
const un = d3.format(".1f");      // 1,4
const entier = d3.format(",.0f"); // 142 370

// si l'utilisateur a demandé « moins d'animations » à son système, on dessine directement
const sansAnimation = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const duree = sansAnimation ? 0 : 700;

// le data center choisi au départ : MRS5, cité dans le cadrage (identifiant uMap)
const SITE_DE_DEPART = "MeheX";
const PISCINE_M3 = 2500; // une piscine olympique : 50 m × 25 m × 2 m

// chaque bloc s'inscrit ici pour être prévenu quand on choisit un autre data center
const abonnes = [];
function choisirSite(id) {
  d3.select("#choix-site").property("value", id);
  abonnes.forEach(f => f(id));
}

function montrerInfobulle(evenement, html) {
  infobulle.attr("hidden", null).html(html)
    .style("left", (evenement.pageX + 14) + "px")
    .style("top", (evenement.pageY + 14) + "px");
}
function cacherInfobulle() {
  infobulle.attr("hidden", true);
}
// la ligne « source » en bas d'une infobulle
function lienSource(ligne) {
  return `<br><span class="petit">Source : ${ligne.source} (${ligne.annee})</span>`;
}
function sourceDCB(site) {
  return `<br><span class="petit">Source : Data Center Bombs, relevé du ${site.date_releve}</span>`;
}

// « MRS1 - Digital Realty » -> « MRS1 », « Segro Logistics » -> « Segro »
function nomCourt(site) {
  const mrs = site.nom_umap.match(/MRS\d/);
  return mrs ? mrs[0] : site.nom_umap.split(" ")[0];
}

Promise.all([
  d3.csv("data/eau_marseille.csv", d3.autoType),
  d3.csv("data/port_marseille.csv", d3.autoType)
]).then(([eau, lignesPort]) => {
  // port_marseille.csv : une ligne par chiffre ; on les range par nom (port.paquebot.valeur…)
  const port = Object.fromEntries(lignesPort.map(d => [d.element, d]));

  eau.forEach(d => {
    d.nom = nomCourt(d);
    // une seule puissance par site : celle de Data Center Bombs, la même source que l'eau
    d.puissance = d.puissance_mw_dcb;
    // d3.autoType lit « 2026-12-18 » comme une date : on la réécrit à la française
    if (d.date_releve instanceof Date) d.date_releve = d3.timeFormat("%d/%m/%Y")(d.date_releve);
  });
  eau.sort((a, b) => d3.ascending(a.nom, b.nom));
  // les data centers du port : MRS1 à MRS5 (MRS6 est à Vitrolles, Segro n'est pas sur le port)
  const auPort = eau.filter(d => /^MRS[1-5]$/.test(d.nom));

  remplirChiffres(eau, port);
  remplirMenu(eau);
  dessinerPlan(auPort, port);
  dessinerJauge(auPort, port);
  dessinerBarresMW(eau, port);
  dessinerEau(eau);
  dessinerEmpeche(eau, port);
  dessinerPollution(port);
  choisirSite(SITE_DE_DEPART);
}).catch(erreur => {
  console.error(erreur);
  d3.select("main").insert("p", ":first-child").attr("class", "note")
    .text("Les données n'ont pas pu être chargées. Ouvrez la page avec un serveur local (voir le README).");
});


// ---------- L'OUVERTURE : les deux chiffres, calculés pour MRS5 ----------
function remplirChiffres(eau, port) {
  const mrs5 = eau.find(d => d.id_umap === SITE_DE_DEPART);
  const paquebots = mrs5.puissance / port.paquebot.valeur;
  const bus = mrs5.puissance / port.bus_recharge.valeur;

  compter("#chiffre-paquebots", paquebots, v => un(v));
  compter("#chiffre-bus", bus, v => entier(v));
  d3.select("#texte-paquebots").text(
    `paquebots à quai (${port.paquebot.valeur} MW chacun) : la même puissance que le data center ${mrs5.nom} (${un(mrs5.puissance)} MW)`);
  d3.select("#texte-bus").text(
    `bus électriques en recharge en même temps (${entier(port.bus_recharge.valeur * 1000)} kW chacun), soit ${un(bus / port.bus_electriques_rtm.valeur)} fois les bus électriques de la RTM début ${port.bus_electriques_rtm.annee}`);
}

// le chiffre monte de 0 jusqu'à sa valeur, comme un compteur (même effet que la maquette A)
function compter(selecteur, cible, format) {
  const element = d3.select(selecteur).text(format(sansAnimation ? cible : 0));
  if (sansAnimation) return;
  element.transition().duration(1400).ease(d3.easeCubicOut)
    .tween("text", () => {
      const i = d3.interpolateNumber(0, cible);
      return t => element.text(format(i(t)));
    });
}


// ---------- LE MENU : un data center à choisir, partagé par toute la page ----------
function remplirMenu(eau) {
  d3.select("#choix-site")
    .selectAll("option")
    .data(eau)
    .join("option")
    .attr("value", d => d.id_umap)
    .text(d => `${d.nom} · ${un(d.puissance)} MW · ${d.statut_dcb.toLowerCase()}`);

  d3.select("#choix-site").on("change", evenement => choisirSite(evenement.target.value));
}


// ---------- 1. LE PLAN DU PORT (idée 7) ----------
// Un schéma, comme dans la maquette : les 5 bâtiments, le réseau électrique, la côte et les paquebots.
function dessinerPlan(sites, port) {
  const largeur = 620, hauteur = 430;
  const svg = d3.select("#plan-port").append("svg")
    .attr("viewBox", [0, 0, largeur, hauteur])
    .attr("role", "img")
    .attr("aria-label", "Schéma du port de Marseille : les data centers MRS1 à MRS5, le réseau électrique et les paquebots à quai");

  // la terre, la côte en dents de scie et la mer
  const cote = [[0, 285], [150, 255], [250, 305], [370, 250], [480, 300], [620, 275]];
  svg.append("rect").attr("class", "terre").attr("width", largeur).attr("height", hauteur);
  svg.append("path").attr("class", "mer")
    .attr("d", d3.line()([...cote, [largeur, hauteur], [0, hauteur]]) + "Z");
  svg.append("path").attr("class", "cote").attr("d", d3.line()(cote));
  svg.append("text").attr("x", largeur - 16).attr("y", hauteur - 16).attr("text-anchor", "end")
    .attr("fill", "#4a78a3").style("font-style", "italic").style("font-size", "14px").text("Mer Méditerranée");

  // le poste électrique au centre, sur la terre
  const poste = { x: largeur / 2, y: 205 };

  // les bâtiments : cinq rectangles alignés
  const larg = 98, haut = 66, ecart = (largeur - 5 * larg) / 6;
  const placer = (d, i) => ({ x: ecart + i * (larg + ecart), y: 80 });
  sites.forEach((d, i) => Object.assign(d, { plan: placer(d, i) }));

  // les câbles en pointillés : bâtiments -> poste -> paquebots
  const paquebots = d3.range(port.paquebots_simultanes.valeur).map(i => ({ i, x: 120 + i * 190, y: 345 }));
  svg.append("g").selectAll("path")
    .data([
      ...sites.map(d => [[d.plan.x + larg / 2, d.plan.y + haut], [poste.x, poste.y - 17]]),
      ...paquebots.map(p => [[poste.x, poste.y + 17], [p.x, p.y - 14]])
    ])
    .join("path").attr("class", "cable").attr("d", d3.line());

  const batiments = svg.append("g").selectAll("g")
    .data(sites)
    .join("g")
    .attr("transform", d => `translate(${d.plan.x}, ${d.plan.y})`);

  batiments.append("text").attr("class", "nom-batiment").attr("x", larg / 2).attr("y", -10).text(d => d.nom);
  batiments.append("rect")
    .attr("class", d => d.statut_dcb === "Opérationnel" ? "batiment" : "batiment construction")
    .attr("width", larg).attr("height", haut)
    .on("mousemove", (e, d) => montrerInfobulle(e,
      `<strong>${d.nom_umap}</strong><br>${un(d.puissance)} MW · ${d.statut_dcb.toLowerCase()}`
      + (d.annee_mise_en_service ? `, mise en service ${d.annee_mise_en_service}` : "")
      + `<br>Eau estimée : ${entier(d.eau_m3_an)} m³ par an`
      + (d.note ? `<br><span class="petit">${d.note}</span>` : "") + sourceDCB(d)))
    .on("mouseleave", cacherInfobulle)
    .on("click", (e, d) => choisirSite(d.id_umap));
  batiments.append("text").attr("class", "valeur")
    .attr("x", larg / 2).attr("y", haut / 2).attr("dy", "0.35em").attr("text-anchor", "middle")
    .style("pointer-events", "none")
    .text(d => `${un(d.puissance)} MW`);

  // le poste électrique (l'éclair)
  svg.append("rect").attr("class", "poste")
    .attr("x", poste.x - 17).attr("y", poste.y - 17).attr("width", 34).attr("height", 34).attr("rx", 5)
    .on("mousemove", e => montrerInfobulle(e,
      `<strong>Réseau électrique local</strong><br>Les data centers et les quais sont alimentés par le même réseau, chacun par son propre poste. `
      + `Le poste des quais (${port.poste_quais.valeur} MW) a été construit pour les paquebots.` + lienSource(port.poste_quais)))
    .on("mouseleave", cacherInfobulle);
  svg.append("text").attr("x", poste.x).attr("y", poste.y).attr("dy", "0.35em").attr("text-anchor", "middle")
    .style("font-size", "18px").style("pointer-events", "none").text("⚡");
  svg.append("text").attr("class", "etiquette").attr("x", poste.x + 26).attr("y", poste.y + 4).text("réseau électrique");
  svg.append("text").attr("class", "etiquette").attr("x", poste.x).attr("y", poste.y + 44)
    .attr("text-anchor", "middle").style("font-weight", 400).text("quais");

  // les paquebots : une coque et une cabine
  const bateaux = svg.append("g").selectAll("g")
    .data(paquebots)
    .join("g")
    .attr("transform", d => `translate(${d.x}, ${d.y})`)
    .on("mousemove", e => montrerInfobulle(e,
      `<strong>Paquebot branché à quai</strong><br>jusqu'à ${port.paquebot.valeur} MW, l'équivalent d'une ville de 13 000 habitants`
      + lienSource(port.paquebot)))
    .on("mouseleave", cacherInfobulle);
  bateaux.append("path").attr("class", "bateau").attr("d", "M-38,0 L38,0 L28,16 L-28,16 Z");
  bateaux.append("rect").attr("class", "bateau").attr("x", -12).attr("y", -14).attr("width", 24).attr("height", 14);
  bateaux.append("text").attr("y", 34).attr("text-anchor", "middle").style("font-size", "13px")
    .text(`paquebot ${port.paquebot.valeur} MW`);

  // le bâtiment choisi est en bleu foncé, comme MRS5 dans la maquette
  abonnes.push(id => {
    batiments.select("rect").classed("choisi", d => d.id_umap === id);
    batiments.select(".valeur").style("fill", d => d.id_umap === id ? "white" : null);
  });
}


// ---------- 2. LA JAUGE (idée 8) ----------
// Les usages cochés sont empilés de bas en haut ; la ligne rouge est la capacité du port.
function dessinerJauge(sites, port) {
  const largeur = 330, hauteur = 400;
  const marge = { haut: 34, bas: 10 };
  const barX = 70, barL = 100;

  const usages = [
    { cle: "datacenter", nom: "Data centers", detail: `MRS1 à MRS5`,
      mw: d3.sum(sites, d => d.puissance), source: { source: "Data Center Bombs", annee: 2026 }, coche: true },
    { cle: "paquebot", nom: `Croisières (${port.paquebots_simultanes.valeur} × ${port.paquebot.valeur})`, detail: "paquebots branchés en même temps",
      mw: port.paquebots_simultanes.valeur * port.paquebot.valeur, source: port.paquebot, coche: true },
    { cle: "quais2029", nom: `Tous les navires (${port.besoin_supplementaire_quais_2029.annee})`, detail: "besoin en plus pour brancher tous les navires",
      mw: port.besoin_supplementaire_quais_2029.valeur, source: port.besoin_supplementaire_quais_2029, coche: false }
  ];
  const capacites = [
    { ...port.capacite_port_avant_cenaq, quand: `avant (${port.capacite_port_avant_cenaq.annee})` },
    { ...port.capacite_port_actuelle, quand: `aujourd'hui (${port.capacite_port_actuelle.annee})` }
  ];
  let capacite = capacites[capacites.length - 1];

  // les cases à cocher (au-dessus de la jauge)
  const cases = d3.select("#cases-usages").selectAll("label").data(usages).join("label");
  cases.append("input").attr("type", "checkbox")
    .property("checked", d => d.coche)
    .on("change", (evenement, d) => { d.coche = evenement.target.checked; maj(); });
  cases.append("span").text(d => d.nom);

  // le curseur de capacité : un point par capacité sourcée
  const boutons = d3.select("#curseur-capacite").selectAll("button")
    .data(capacites)
    .join("button")
    .attr("type", "button")
    .on("click", (e, d) => { capacite = d; maj(); });
  boutons.append("span").attr("class", "point");
  boutons.append("span").attr("class", "mw").text(d => `${d.valeur} MW`);
  boutons.append("span").attr("class", "quand").text(d => d.quand);

  const y = d3.scaleLinear()
    .domain([0, Math.max(d3.sum(usages, d => d.mw), ...capacites.map(c => c.valeur)) * 1.15])
    .range([hauteur - marge.bas, marge.haut]);

  const svg = d3.select("#jauge").append("svg")
    .attr("viewBox", [0, 0, largeur, hauteur])
    .attr("role", "img")
    .attr("aria-label", "Jauge verticale : les usages du réseau empilés face à la capacité électrique du port");

  // les graduations à gauche du cadre
  svg.append("g").attr("class", "axe")
    .attr("transform", `translate(${barX}, 0)`)
    .call(d3.axisLeft(y).ticks(5).tickSize(4))
    .call(g => g.select(".domain").remove());

  svg.append("rect").attr("class", "cadre-jauge")
    .attr("x", barX).attr("y", marge.haut).attr("width", barL).attr("height", y(0) - marge.haut);

  const segments = svg.append("g");
  const besoin = svg.append("text").attr("class", "texte-besoin").attr("x", barX + barL / 2).attr("text-anchor", "middle");
  const ligne = svg.append("line").attr("class", "ligne-capacite").attr("x1", 6).attr("x2", barX + barL + 14);
  const texteLigne = svg.append("text").attr("class", "texte-capacite").attr("x", 4)
    .style("paint-order", "stroke").style("stroke", "white").style("stroke-width", 4);
  const message = d3.select("#jauge-message").append("p").attr("class", "aide").style("margin", "12px 0 0");

  function maj() {
    boutons.attr("aria-pressed", d => d.element === capacite.element);

    // on empile les usages cochés de bas en haut
    let cumul = 0;
    const empile = usages.filter(d => d.coche).map(d => ({ ...d, debut: (cumul += d.mw) - d.mw }));
    const total = cumul;

    const g = segments.selectAll("g.segment")
      .data(empile, d => d.cle)
      .join(entree => {
        const s = entree.append("g").attr("class", "segment");
        s.append("rect").attr("x", barX).attr("width", barL).attr("y", y(0)).attr("height", 0)
          .attr("stroke", "white").attr("stroke-width", 1.5);
        s.append("text").attr("class", "texte-segment").attr("x", barX + barL / 2);
        s.append("text").attr("class", "nom-segment").attr("x", barX + barL + 12).style("font-size", "13px");
        return s;
      });

    g.select("rect")
      .attr("class", d => `usage-${d.cle}`)
      .on("mousemove", (e, d) => montrerInfobulle(e, `<strong>${d.nom}</strong><br>${d.detail} : ${un(d.mw)} MW` + lienSource(d.source)))
      .on("mouseleave", cacherInfobulle)
      .transition().duration(duree)
      .attr("y", d => y(d.debut + d.mw)).attr("height", d => y(d.debut) - y(d.debut + d.mw));
    g.select(".texte-segment").transition().duration(duree)
      .attr("y", d => y(d.debut + d.mw / 2)).attr("dy", "0.35em").text(d => `${entier(d.mw)} MW`);
    g.select(".nom-segment").transition().duration(duree)
      .attr("y", d => y(d.debut + d.mw / 2)).attr("dy", "0.35em").text(d => d.nom.split(" (")[0]);

    besoin.transition().duration(duree).attr("y", y(total) - 8).text(total ? `besoin : ${entier(total)} MW` : "");

    ligne.transition().duration(duree).attr("y1", y(capacite.valeur)).attr("y2", y(capacite.valeur));
    texteLigne.transition().duration(duree).attr("y", y(capacite.valeur) - 7).text(`${capacite.valeur} MW`);

    message.html(total === 0
      ? "Cochez au moins un usage."
      : total > capacite.valeur
        ? `<span class="depasse">Le besoin (${entier(total)} MW) dépasse la capacité du port de ${entier(total - capacite.valeur)} MW.</span>`
        : `Le besoin (${entier(total)} MW) tient dans la capacité du port : il reste ${entier(capacite.valeur - total)} MW.`);
  }
  maj();

  d3.select("#jauge-message").append("p").attr("class", "note")
    .text("Les data centers ont leur propre raccordement : la jauge compare des ordres de grandeur, elle ne dit pas qu'ils passent par la même ligne que les quais.");
}


// ---------- 3. UN DATA CENTER FACE AUX BATEAUX (idée 9) ----------
function dessinerBarresMW(eau, port) {
  const largeur = 340, ligneH = 40;
  const marge = { gauche: 84, droite: 62 };
  const svg = d3.select("#barres-mw").append("svg")
    .attr("viewBox", [0, 0, largeur, ligneH * 3 + 6])
    .attr("role", "img")
    .attr("aria-label", "Barres : puissance du data center choisi comparée à un et trois paquebots");
  const x = d3.scaleLinear().range([marge.gauche, largeur - marge.droite]);

  abonnes.push(id => {
    const site = eau.find(d => d.id_umap === id);
    const lignes = [
      { cle: "site", nom: site.nom, mw: site.puissance, classe: "barre-datacenter",
        info: `<strong>${site.nom_umap}</strong><br>${un(site.puissance)} MW` + sourceDCB(site) },
      { cle: "un", nom: "1 paquebot", mw: port.paquebot.valeur, classe: "barre-paquebot",
        info: `<strong>1 paquebot à quai</strong><br>jusqu'à ${port.paquebot.valeur} MW` + lienSource(port.paquebot) },
      { cle: "trois", nom: `${port.paquebots_simultanes.valeur} paquebots`, mw: port.paquebots_simultanes.valeur * port.paquebot.valeur, classe: "barre-paquebot",
        info: `<strong>${port.paquebots_simultanes.valeur} paquebots branchés en même temps</strong><br>${port.paquebots_simultanes.valeur} × ${port.paquebot.valeur} MW` + lienSource(port.paquebots_simultanes) }
    ];
    x.domain([0, d3.max(lignes, d => d.mw)]);

    const g = svg.selectAll("g").data(lignes, d => d.cle)
      .join(entree => {
        const l = entree.append("g").attr("transform", (d, i) => `translate(0, ${i * ligneH + 6})`);
        l.append("text").attr("class", "etiquette nom").attr("x", marge.gauche - 10).attr("y", 13).attr("dy", "0.35em").attr("text-anchor", "end");
        l.append("rect").attr("x", x(0)).attr("height", 26).attr("width", 0);
        l.append("text").attr("class", "valeur").attr("y", 13).attr("dy", "0.35em");
        return l;
      })
      .on("mousemove", (e, d) => montrerInfobulle(e, d.info))
      .on("mouseleave", cacherInfobulle);

    g.select(".nom").text(d => d.nom);
    g.select("rect").attr("class", d => d.classe)
      .transition().duration(duree).attr("width", d => x(d.mw) - x(0));
    g.select(".valeur").transition().duration(duree)
      .attr("x", d => x(d.mw) + 6).text(d => `${un(d.mw).replace(",0", "")} MW`);

    d3.select("#phrase-paquebots").html(
      `<strong>${site.nom} ≈ ${un(site.puissance / port.paquebot.valeur)} paquebot${site.puissance / port.paquebot.valeur >= 2 ? "s" : ""}</strong> branché${site.puissance / port.paquebot.valeur >= 2 ? "s" : ""} à quai`);
  });
}


// ---------- 4. L'EAU ----------
// La carte de la maquette : le volume, le nombre de piscines et des petits rectangles (1 = 5 piscines).
function dessinerEau(eau) {
  const PISCINES_PAR_ICONE = 5;
  const carte = d3.select("#eau");
  const titre = carte.append("p").attr("class", "titre-eau");
  const sousTitre = carte.append("p").attr("class", "sous-titre-eau");
  const svg = carte.append("svg").attr("role", "img").attr("aria-label", "Piscines olympiques");
  const source = carte.append("p").attr("class", "source-eau");

  abonnes.push(id => {
    const site = eau.find(d => d.id_umap === id);
    const piscines = site.eau_m3_an / PISCINE_M3;
    titre.text(`${site.nom} : ≈ ${entier(site.eau_m3_an)} m³ / an`);
    sousTitre.text(`soit ≈ ${entier(piscines)} piscines olympiques`);

    const nombre = piscines / PISCINES_PAR_ICONE;
    const icones = d3.range(Math.ceil(nombre)).map(i => ({ i, part: Math.min(1, nombre - i) }));
    const parLigne = 10, l = 24, h = 12, pas = 4;
    svg.attr("viewBox", [0, 0, parLigne * (l + pas), Math.ceil(icones.length / parLigne) * (h + pas)]);
    svg.selectAll("rect").data(icones, d => d.i)
      .join(entree => entree.append("rect").attr("width", 0))
      .attr("class", d => d.part < 1 ? "piscine-partielle" : "piscine")
      .attr("x", d => (d.i % parLigne) * (l + pas)).attr("y", d => Math.floor(d.i / parLigne) * (h + pas))
      .attr("height", h).attr("rx", 2)
      .transition().duration(duree).delay(d => sansAnimation ? 0 : d.i * 5)
      .attr("width", d => l * d.part);

    source.html(`1 rectangle = ${PISCINES_PAR_ICONE} piscines olympiques (${entier(PISCINE_M3)} m³ chacune).<br>`
      + `Estimation Data Center Bombs (WUE par défaut), relevé du ${site.date_releve}`
      + (site.statut_dcb === "Opérationnel" ? "." : ", à pleine capacité prévue."));
  });
}


// ---------- 5. CE QUE ÇA EMPÊCHE : LES BUS (retours du prof) ----------
// Même unité que le reste (MW) : la puissance du data center, divisée par la recharge d'un bus.
function dessinerEmpeche(eau, port) {
  const largeur = 1000;
  const MW_BUS = port.bus_recharge.valeur;
  const BUS_PAR_CARRE = 10; // un carré = 10 bus, sinon il y en aurait des centaines
  const taille = 16, pas = 4, parLigne = Math.floor(largeur / (taille + pas));

  const zone = d3.select("#empeche");
  const phrase = zone.append("p").attr("class", "phrase");
  const svg = zone.append("svg").attr("role", "img").attr("aria-label", "Bus électriques équivalents");
  const legende = zone.append("p").attr("class", "aide").style("margin-top", "8px");

  abonnes.push(id => {
    const site = eau.find(d => d.id_umap === id);
    const nbBus = site.puissance / MW_BUS;
    phrase.html(`Avec ses <strong>${un(site.puissance)} MW</strong>, ${site.nom} demande autant de puissance que
      <strong>${entier(nbBus)} bus électriques</strong> en recharge en même temps, soit
      <strong>${un(nbBus / port.bus_electriques_rtm.valeur)} fois</strong> les ${port.bus_electriques_rtm.valeur} bus électriques de la RTM début ${port.bus_electriques_rtm.annee}.`);

    const nombre = nbBus / BUS_PAR_CARRE;
    const icones = d3.range(Math.ceil(nombre)).map(i => ({ i, part: Math.min(1, nombre - i) }));
    svg.attr("viewBox", [0, 0, largeur, Math.ceil(icones.length / parLigne) * (taille + pas)]);
    svg.selectAll("rect").data(icones, d => d.i)
      .join(
        entree => entree.append("rect").attr("width", 0),
        maj => maj,
        sortie => sortie.transition().duration(duree / 2).attr("width", 0).remove()
      )
      .attr("class", d => "icone-bus" + (d.part < 1 ? " icone-partielle" : ""))
      .attr("x", d => (d.i % parLigne) * (taille + pas)).attr("y", d => Math.floor(d.i / parLigne) * (taille + pas))
      .attr("height", taille).attr("rx", 2)
      .on("mousemove", e => montrerInfobulle(e,
        `<strong>${BUS_PAR_CARRE} bus électriques</strong><br>${entier(MW_BUS * 1000)} kW chacun en recharge de nuit` + lienSource(port.bus_recharge)))
      .on("mouseleave", cacherInfobulle)
      .transition().duration(duree).delay(d => sansAnimation ? 0 : d.i * 6)
      .attr("width", d => taille * d.part);

    // l'énergie, à part : on ne mélange pas les MW (puissance) et les MWh (énergie)
    legende.html(`1 carré = ${BUS_PAR_CARRE} bus (${entier(MW_BUS * 1000)} kW chacun, valeur théorique de la RTM). `
      + `En énergie, Data Center Bombs estime la consommation de ${site.nom} à <strong>${entier(site.electricite_gwh_an)} GWh par an</strong>, `
      + `soit environ <strong>${entier(site.electricite_gwh_an * 1000 / 365)} MWh par jour</strong>.`);
  });
}


// ---------- 6. LA POLLUTION DES PAQUEBOTS (retours du prof) ----------
function dessinerPollution(port) {
  const chiffres = [
    { valeur: `${String(port.reduction_nox_maritime.valeur).replace("-", "−")} %`, ligne: port.reduction_nox_maritime,
      texte: "d'oxydes d'azote dus au transport maritime à Marseille, grâce au branchement des paquebots à quai" },
    { valeur: `×${port.carnival_sox_vs_voitures.valeur}`, ligne: port.carnival_sox_vs_voitures,
      texte: "en 2017, le groupe de croisière Carnival a émis 10 fois plus d'oxyde de soufre près des côtes européennes que toutes les voitures d'Europe" }
  ];

  d3.select("#pollution")
    .attr("class", "chiffres")
    .selectAll("div")
    .data(chiffres)
    .join("div")
    .attr("class", "chiffre")
    .html(d => `<strong class="chiffre-cle">${d.valeur}</strong><span>${d.texte}.</span>
      <span style="display:block;font-size:12px;margin-top:6px">
        Source : <a href="${d.ligne.url}" target="_blank" rel="noopener">${d.ligne.source}</a></span>`);

  d3.select("#demandes-nord").text(port.demandes_raccordement_nord.valeur);
}