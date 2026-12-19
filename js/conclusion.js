// Conclusion : un chiffre par échelle, calculé depuis les mêmes CSV que les trois maquettes

const nombre = (n, decimales = 0) => n.toLocaleString("fr-FR", { maximumFractionDigits: decimales });

Promise.all([
  d3.csv("data/scenarios.csv", d3.autoType),
  d3.csv("data/regions_rte.csv", d3.autoType),
  d3.csv("data/port_marseille.csv", d3.autoType),
  d3.csv("data/eau_marseille.csv", d3.autoType)
]).then(([scenarios, regions, lignesPort, sitesMarseille]) => {

  // 1. la France : l'écart entre le scénario 2035 le plus bas et le plus haut
  const [bas, haut] = d3.extent(scenarios.filter(d => d.annee === 2035), d => d.twh);
  d3.select("#chiffre-france").text(`×${nombre(haut / bas, 1)}`);
  d3.select("#legende-france").text("entre le scénario le plus bas et le plus haut");
  d3.select("#texte-france").text(
    `Selon les scénarios, les data centers consommeront entre ${nombre(bas, 1)} et ${nombre(haut, 1)} TWh par an en 2035. `
    + `Avec un tel écart, on ne peut pas savoir si le réseau suffira.`);

  // 2. les régions : celle qui a la plus grande puissance en projet, comparée à sa consommation de 2024
  const region = d3.greatest(regions, d => d.mw_projets_connus);
  d3.select("#chiffre-region").text(`${nombre(region.part_conso_region_pct)} %`);
  d3.select("#legende-region").text(`de la consommation de la région en ${region.annee_rte}`);
  d3.select("#texte-region").text(
    `C'est ce que pourraient consommer ${region.nb_projets_avec_mw} projets de data centers, s'ils étaient tous construits et tournaient à fond `
    + `toute l'année : ${nombre(region.gwh_projets_pleine_puissance / 1000)} TWh, contre ${nombre(region.conso_rte_gwh / 1000)} TWh pour toute la région. `
    + `C'est un maximum : la réalité sera sans doute plus basse.`);

  // 3. le port : les demandes de raccordement au nord de Marseille, comparées au data center MRS5
  const demandes = lignesPort.find(d => d.element === "demandes_raccordement_nord");
  const mrs5 = sitesMarseille.find(d => d.nom_umap.includes("MRS5"));
  d3.select("#chiffre-port").text(`${nombre(demandes.valeur)} MW`);
  d3.select("#legende-port").text("demandés au réseau depuis 2022");
  d3.select("#texte-port").text(
    `C'est environ ${nombre(demandes.valeur / mrs5.puissance_mw_dcb)} fois la puissance du data center MRS5, dans une zone où il n'y a plus de place sur le réseau. `
    + `Tout nouveau projet doit attendre, ou passer avant un autre besoin.`);

  // la part des projets dont on connaît la puissance
  d3.select("#projets-connus").text(
    `${d3.sum(regions, d => d.nb_projets_avec_mw)} projets sur ${d3.sum(regions, d => d.total_projets)} en France métropolitaine`);

}).catch(erreur => {
  console.error(erreur);
  d3.select("main").insert("p", ":first-child")
    .text("Les données n'ont pas pu être chargées. Ouvrez la page avec un serveur local (voir le README).");
});
