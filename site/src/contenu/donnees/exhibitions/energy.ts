import type { Exhibition } from '../types'
import { NI, room, src, type BeforeAfter } from './helpers'

/**
 * Aile VI — Énergie et vie du futur (Jardin solaire).
 * Question de la salle : comment produire, stocker et partager l'énergie sans
 * dérégler le climat, et comment nos lieux de vie, jusqu'aux littoraux,
 * doivent-ils changer ?
 * Fiche phare : H-07, Nuit de l'Info 2020 — le littoral habité.
 */
const r = room('energy')

export const ENERGY_EXHIBITIONS: Exhibition[] = [
  /* ------------------------- 2006–2016 : les fondations ------------------------- */
  r.h('2006-2016', {
    code: 'H-01',
    id: 'solar-pv',
    year: 'Années 2010',
    title: 'Le solaire photovoltaïque',
    certitude: 'technologie-existante',
    format: 'detaillee',
    visual: 'solar-panel',
    accroche:
      'Convertir directement la lumière en électricité, sans pièce mobile, est devenu l’une des façons les moins chères de produire de l’électricité.',
    contexte:
      'L’effet photovoltaïque est connu depuis 1839 (Edmond Becquerel). Les cellules au silicium ont alimenté les satellites dès les années 1950, mais sont longtemps restées coûteuses.',
    probleme: 'Produire une électricité bas carbone, modulaire, installable partout, du toit d’une maison à la centrale.',
    principe:
      'Dans un semi-conducteur comme le silicium, un photon d’énergie suffisante libère un électron. Une jonction P-N crée un champ électrique interne qui sépare les électrons des « trous » et produit un courant continu.',
    fonctionnement: 'Les cellules sont assemblées en modules. Un onduleur convertit le courant continu en courant alternatif et suit le point de puissance maximale.',
    technologies:
      'Silicium monocristallin, cellules PERC puis TOPCon et hétérojonction ; à l’étude, des tandems pérovskite-silicium qui dépassent 33 % de rendement en laboratoire (tableau des records du NREL).',
    acteurs: 'Laboratoires publics (NREL, INES/CEA en France), industrie, en grande partie asiatique pour la fabrication.',
    applications: 'Centrales au sol, toitures, agrivoltaïsme, sites isolés comme le camp de l’explorateur de 2018, satellites.',
    impact: 'Selon l’IRENA, le coût moyen de l’électricité photovoltaïque des grandes centrales a baissé d’environ 90 % entre 2010 et 2023.',
    avantages: 'Pas d’émissions en fonctionnement, maintenance faible, déploiement rapide.',
    limites: 'Production intermittente (nuit, nuages, saisons), rendement commercial de l’ordre de 20 à 23 %, emprise au sol.',
    risques: 'Conditions de travail et concentration géographique de la chaîne d’approvisionnement, recyclage des modules en fin de vie.',
    evolution: 'Modules bifaciaux, suivi du soleil, tandems.',
    perspectives: 'Surfaces solaires intégrées au bâti (H-12).',
    chiffres: ['Environ −90 % sur le coût actualisé de l’électricité photovoltaïque des grandes centrales entre 2010 et 2023 (IRENA).'],
    lumen: 'Au-dessus de vous, la canopée fonctionne sur le principe découvert par Becquerel en 1839. Ce qui a changé, c’est son prix.',
    sources: [
      src('IRENA, Renewable Power Generation Costs in 2023, 2024', 'https://www.irena.org'),
      src('NREL, « Best Research-Cell Efficiency Chart »', 'https://www.nrel.gov/pv/cell-efficiency.html'),
    ],
  }),
  r.h('2006-2016', {
    code: 'H-02',
    id: 'li-ion',
    year: 'Années 2010 · 2019',
    title: 'La batterie lithium-ion',
    certitude: 'technologie-existante',
    format: 'detaillee',
    visual: 'battery',
    accroche: 'Une invention des années 1970–1980 qui alimente nos téléphones, nos voitures et de plus en plus nos réseaux électriques.',
    contexte: 'Stocker l’électricité de manière légère, dense et rechargeable : les véhicules électriques de série arrivent dans les années 2010.',
    probleme: 'Les batteries au plomb ou au nickel étaient trop lourdes pour l’électronique portable et la mobilité.',
    principe:
      'Pendant la décharge, des ions lithium passent de l’anode (graphite) vers la cathode (oxyde métallique ou phosphate de fer) à travers un électrolyte ; les électrons empruntent le circuit extérieur. La recharge inverse le mouvement.',
    fonctionnement: 'Les cellules sont assemblées en modules, puis en packs pilotés par un système de gestion de batterie (BMS) qui surveille la température et la charge de chaque cellule.',
    technologies: 'Chimies NMC (nickel-manganèse-cobalt) et LFP (lithium-fer-phosphate), moins chère et sans cobalt.',
    acteurs: 'John B. Goodenough, M. Stanley Whittingham et Akira Yoshino, prix Nobel de chimie 2019.',
    applications: 'Électronique, véhicules électriques, stockage stationnaire (H-05), objets connectés et capteurs autonomes (H-07).',
    impact: 'Selon BloombergNEF, le prix moyen d’un pack est passé d’environ 1 474 $/kWh en 2010 (en dollars de 2025) à 108 $/kWh en 2025, soit environ −93 %.',
    avantages: 'Densité d’énergie élevée, bon rendement de charge et de décharge.',
    limites: 'Vieillissement, risque d’emballement thermique, extraction du lithium, du cobalt et du nickel.',
    risques: 'Conditions d’extraction minière, dépendance géopolitique, recyclage.',
    evolution: 'Passage massif au LFP pour le stockage ; recherches sur le sodium-ion et les électrolytes solides.',
    perspectives: 'Batteries de seconde vie, recyclage en boucle fermée.',
    avantApres: { avant: '2010 : environ 1 474 $ par kWh de batterie.', apres: '2025 : 108 $ par kWh (BloombergNEF).' },
    lumen: 'En quinze ans, le prix des batteries a été divisé par plus de dix. C’est l’une des courbes les plus importantes de ce musée.',
    sources: [
      src('Fondation Nobel, prix de chimie 2019', 'https://www.nobelprize.org/prizes/chemistry/2019/summary/'),
      src('BloombergNEF, « Lithium-Ion Battery Pack Prices Fall to $108 per Kilowatt-Hour », 9 décembre 2025'),
    ],
  }),
  r.h('2006-2016', {
    code: 'H-03',
    id: 'wind',
    year: '2006–2016',
    title: 'L’éolien terrestre et en mer',
    certitude: 'technologie-existante',
    visual: 'wind-turbine',
    accroche: 'Doublez la vitesse du vent, et la puissance disponible est multipliée par huit.',
    principe:
      'L’énergie cinétique du vent fait tourner un rotor. La puissance récupérable croît avec le cube de la vitesse du vent, d’où l’intérêt des grandes hauteurs et du large. La limite de Betz fixe à environ 59 % la part maximale théorique de l’énergie du vent qu’une éolienne peut capter.',
    probleme: 'Produire de l’électricité bas carbone là où le vent est abondant.',
    evolution: 'Des rotors toujours plus grands ; développement de l’éolien en mer posé, puis flottant.',
    impact: 'Une part croissante de la production électrique, notamment en Europe.',
    limites: 'Intermittence, acceptabilité locale, impacts sur les oiseaux et les chauves-souris à limiter.',
    lumen: 'Doublez la vitesse du vent, et la puissance disponible est multipliée par huit. C’est pour cela qu’on construit si haut et si loin des côtes.',
    sources: [src('Betz (1920), principe physique'), src('Agence internationale de l’énergie, rapports Renewables', 'https://www.iea.org')],
  }),
  r.h('2006-2016', {
    code: 'H-04',
    id: 'smart-meters',
    year: 'À partir de 2015',
    title: 'Compteurs communicants et premiers réseaux intelligents',
    certitude: 'technologie-existante',
    visual: 'grid',
    accroche: 'Pour intégrer le soleil et le vent, il faut connaître la demande en temps réel.',
    principe: 'Mesurer finement la consommation et la piloter. En France, le compteur communicant Linky est déployé à partir de 2015.',
    probleme: 'Intégrer des productions variables exige de connaître la demande en temps réel.',
    impact: 'Facturation au réel, détection de pannes, premiers pilotages de la consommation.',
    limites: 'Vie privée (les courbes de charge révèlent des habitudes de vie), acceptabilité.',
    lumen: 'Un compteur qui parle au réseau, c’est la première brique d’un réseau intelligent. C’est aussi une donnée intime sur votre vie quotidienne.',
    sources: [src('Commission de régulation de l’énergie (CRE), déploiement des compteurs évolués', 'https://www.cre.fr')],
  }),

  /* ------------------------- 2016–2026 : l'accélération ------------------------- */
  r.h('2016-2026', {
    code: 'H-05',
    id: 'grid-storage',
    year: 'Décembre 2017',
    title: 'Le stockage stationnaire et les réseaux intelligents',
    certitude: 'fait-verifie',
    visual: 'battery',
    accroche: 'Une batterie de réseau réagit plus vite qu’aucune centrale.',
    contexte:
      'Décembre 2017 : mise en service de la Hornsdale Power Reserve en Australie-Méridionale, alors la plus grande batterie lithium-ion du monde, qui a démontré les services rapides de stabilisation du réseau.',
    probleme: 'Équilibrer en permanence production et consommation avec davantage d’énergies variables.',
    fonctionnement: 'Les batteries répondent en quelques millisecondes aux variations de fréquence ; des logiciels arbitrent entre stocker, consommer et injecter.',
    impact: 'En 2025, le prix des packs pour le stockage stationnaire est tombé à 70 $/kWh selon BloombergNEF.',
    limites: 'Stockage de quelques heures, pas de quelques semaines : le défi saisonnier reste entier.',
    lumen: 'Une batterie de réseau réagit plus vite qu’aucune centrale. Mais elle ne remplace pas l’énergie qui manque pendant tout un hiver.',
    sources: [src('Gouvernement d’Australie-Méridionale / AEMO, Hornsdale Power Reserve'), src('BloombergNEF, décembre 2025')],
  }),
  r.h('2016-2026', {
    code: 'H-06',
    id: 'heat-pumps',
    year: '2016–2026',
    title: 'Les pompes à chaleur',
    certitude: 'technologie-existante',
    visual: 'thermometer',
    accroche: 'Une pompe à chaleur ne crée pas la chaleur : elle la déplace.',
    principe:
      'Un fluide frigorigène s’évapore en captant la chaleur de l’air extérieur ou du sol, puis il est comprimé et libère cette chaleur à l’intérieur. Pour 1 kWh d’électricité, elle peut fournir environ 3 kWh de chaleur ou plus (coefficient de performance de 3 à 4 selon les conditions).',
    probleme: 'Le chauffage des bâtiments repose encore largement sur des combustibles fossiles.',
    impact: 'Un chauffage efficace et électrifiable, donc décarbonable.',
    limites: 'Performance plus faible par grand froid, fluides frigorigènes à fort pouvoir de réchauffement s’ils fuient, coût d’installation.',
    lumen: 'Un kilowattheure d’électricité, trois kilowattheures de chaleur : la pompe à chaleur ne fabrique pas d’énergie, elle la déplace habilement.',
    sources: [src('Agence internationale de l’énergie, The Future of Heat Pumps, 2022', 'https://www.iea.org')],
  }),
  r.h('2016-2026', {
    code: 'H-07',
    id: 'ni2020-coast',
    year: '3–4 décembre 2020',
    title: 'Nuit de l’Info 2020 — Le littoral habité : énergie sobre pour surveiller la mer et la ville côtière',
    certitude: 'fait-verifie',
    format: 'detaillee',
    ni: 2020,
    visual: 'coastal-city',
    accroche:
      'Pour surveiller l’océan toute l’année, il faut des capteurs, des données et de l’énergie, et des villes côtières qui cessent de polluer la mer quand il pleut.',
    contexte:
      'Le sujet de la Nuit de l’Info 2020, porté par la Surfrider Foundation, demandait de suivre l’activité des surfeurs et leur exposition à leur milieu, parce que la surveillance réglementaire européenne des eaux de baignade se concentre sur l’été. Le défi est présenté en détail dans la Biosphère (salle III, C-07). Cette fiche en explore une autre facette : l’habitat et l’énergie du littoral.',
    probleme:
      'Deux problèmes se croisent. D’abord, une surveillance continue suppose des capteurs et des applications qui fonctionnent longtemps, souvent loin d’une prise électrique, avec une empreinte raisonnable. Ensuite, la qualité de l’eau d’une plage dépend des aménagements à terre : l’AEE note que les épisodes de fortes pluies peuvent provoquer des déversements d’eaux usées non traitées et dégrader temporairement la qualité des eaux de baignade.',
    principe:
      'Bilan énergétique d’un capteur autonome : l’énergie consommée (mesure, calcul, transmission radio) doit rester inférieure à l’énergie récoltée (petit panneau solaire) plus l’énergie stockée (batterie). La transmission radio est souvent le poste le plus gourmand, d’où l’intérêt de traiter les données sur place (salle II, T-09). Hydrologie urbaine : les surfaces imperméables accélèrent le ruissellement ; quand le débit dépasse la capacité des réseaux unitaires, ceux-ci débordent vers le milieu naturel.',
    fonctionnement:
      'La chaîne imaginée par le musée : surfeurs et capteurs côtiers produisent des données → des applications comme celles du défi les agrègent et les visualisent → les collectivités identifient les épisodes et les zones à risque → elles adaptent l’habitat et les réseaux (bassins d’orage, toitures végétalisées, désimperméabilisation, stations d’épuration modernisées).',
    technologies:
      'Pendant le défi : applications web et mobiles, bases de données. Exemple documenté : SurfClean (équipe BigEight), application Node.js / MySQL qui affichait des statistiques de qualité de l’eau pour une plage (Saint-Malo) et les produits signalés par d’autres utilisateurs. Plus largement : panneaux solaires miniatures, batteries LFP, radios à basse consommation, ouvrages de gestion des eaux pluviales.',
    acteurs:
      'Surfrider Foundation ; bureau de la Nuit de l’Info 2020 ; 1 308 participants, parmi lesquels des étudiantes et étudiants de l’INSAF ; collectivités littorales et gestionnaires de l’assainissement (acteurs généraux, non liés au défi).',
    applications: 'Tableaux de bord de qualité de l’eau pour les communes, information des usagers, planification urbaine côtière.',
    impact: 'Relier l’écran du surfeur aux décisions d’urbanisme, c’est montrer que protéger l’océan commence à terre.',
    avantages: 'Une surveillance qui ne dépend pas d’infrastructures lourdes ; des données utiles au sport, à la santé et à l’aménagement.',
    limites:
      'Une application ne remplace pas une analyse de laboratoire ; dans SurfClean, une seule plage était couverte et la déclaration d’activité restait non fonctionnelle (prototype réalisé en une nuit) ; les capteurs en mer s’encrassent et coûtent cher à entretenir.',
    risques:
      'Sobriété numérique : une application qui collecte tout, tout le temps, consomme de l’énergie et des données personnelles. Équité entre communes riches et pauvres face aux investissements.',
    evolution:
      'En juin 2026, l’AEE indiquait que 85 % des sites de baignade de l’UE étaient « excellents » en 2025. Surfrider continue de réclamer une surveillance toute l’année et l’ajout de paramètres comme les déchets et les efflorescences algales ; en novembre 2025, la Commission a renoncé à réviser formellement la directive.',
    perspectives:
      'Scénario : des quartiers littoraux « éponges » qui absorbent la pluie, des capteurs côtiers alimentés par le soleil et les vagues, et des données ouvertes consultées par les surfeurs comme on consulte la météo.',
    chiffres: [
      'Défi de la nuit 2020 : 1. JAUNE (Besançon), 2. Upssinet (Toulouse), 3. Out of time (Cnam en Grand-Est).',
      'BigEight / SurfClean n’est pas le vainqueur général : l’équipe a été récompensée dans deux défis partenaires (2e d’« EMERGENCY MEETING!! », 3e de « PIMP YOUR APP with Data Viz »).',
      '85 % des sites de baignade de l’UE classés « excellents » en 2025 (AEE, 2026).',
    ],
    avantApres: {
      avant: 'Ville côtière classique : le ruissellement va directement au réseau, qui déborde vers la plage.',
      apres: 'Ville côtière 2046 (scénario) : sols perméables, toits stockants et capteurs qui préviennent avant la baignade.',
    },
    scene:
      'Une maquette de ville côtière sous une pluie holographique, avec des balises solaires sur la plage. Reconstitution conceptuelle inspirée de SurfClean, présentée comme une réinterprétation et non comme une capture.',
    lumen: 'Protéger l’océan commence à terre. Quand une forte pluie tombe sur une ville côtière, les réseaux peuvent déborder vers la plage. Les données imaginées par les surfeurs en 2020 ne servent pas qu’aux surfeurs : elles peuvent guider la ville elle-même.',
    lecture: 'Le rapprochement entre énergie, habitat et défi de 2020 est une interprétation du musée.',
    sources: [
      NI.sujet2020,
      NI.edition2020,
      NI.surfclean,
      src('Agence européenne pour l’environnement, « European bathing water quality in 2025 », 2026', 'https://www.eea.europa.eu'),
      src('Surfrider Foundation Europe, communiqués du 7 novembre 2025 et du 16 juin 2026'),
      src('Directive 2006/7/CE', 'https://eur-lex.europa.eu/eli/dir/2006/7/oj'),
    ],
  }),
  r.h('2016-2026', {
    code: 'H-08',
    id: 'fusion',
    year: '2022 · 2024 · 2025',
    title: 'La fusion nucléaire : avancées réelles et limites',
    certitude: 'recherche-en-cours',
    format: 'detaillee',
    visual: 'fusion',
    accroche: 'Reproduire l’énergie des étoiles est scientifiquement possible ; en faire une centrale électrique ne l’est pas encore.',
    contexte:
      'La fusion promet une énergie sans émission de CO₂ et sans déchets à vie longue comparables à ceux de la fission, à partir de combustibles abondants.',
    probleme:
      'Fusionner des noyaux légers exige plus de 100 millions de degrés et un confinement suffisant pour que l’énergie produite dépasse l’énergie fournie.',
    principe: 'Le deutérium et le tritium, deux isotopes de l’hydrogène, fusionnent en hélium et libèrent un neutron très énergétique. La masse manquante devient énergie (E = mc²).',
    fonctionnement:
      'Deux voies principales. Le confinement magnétique (tokamaks comme JET, WEST, ITER) maintient un plasma dans un champ magnétique en forme d’anneau. Le confinement inertiel (NIF) comprime une microbille de combustible avec 192 lasers.',
    technologies: 'Aimants supraconducteurs, chauffage du plasma, matériaux résistant aux neutrons, production de tritium.',
    acteurs: 'Lawrence Livermore National Laboratory (NIF), EUROfusion et UKAEA (JET), CEA (WEST, à Cadarache), organisation internationale ITER.',
    applications: 'Aucune production d’électricité à ce jour ; recherche fondamentale et préparation des futurs réacteurs.',
    impact:
      'Le 5 décembre 2022, le NIF a produit 3,15 MJ d’énergie de fusion à partir de 2,05 MJ d’énergie laser déposée sur la cible : la première « ignition » scientifique, alors que les lasers eux-mêmes ont consommé bien plus d’électricité. JET a établi en 2023 un record de 69 MJ, annoncé en février 2024. En février 2025, le tokamak WEST du CEA a maintenu un plasma pendant 1 337 secondes, un record de durée pour un tokamak.',
    avantages: 'Combustible abondant, pas de réaction en chaîne incontrôlable, pas de CO₂.',
    limites: 'Gain net à l’échelle d’une centrale jamais démontré ; tenue des matériaux ; disponibilité du tritium ; coûts.',
    risques: 'Investissements considérables, et risque de détourner l’attention de solutions déjà disponibles.',
    evolution:
      'Selon la feuille de route d’ITER (2024), le début des opérations de recherche est prévu en 2034 et les premières expériences deutérium-tritium en 2039. ITER est un réacteur expérimental, pas une centrale électrique.',
    perspectives: 'Projection : des démonstrateurs pourraient tenter de produire de l’électricité. Le musée ne présente pas la fusion commerciale comme acquise en 2046.',
    scene: 'L’Anneau de fusion : un plasma violet confiné dans un tore, avec un compteur « énergie fournie / énergie produite » qui montre l’écart entre gain scientifique et gain d’ingénierie.',
    lumen: 'Attention aux titres trop enthousiastes : en 2022, la fusion a produit plus d’énergie que celle reçue par la cible, mais pas plus que celle consommée par l’installation. La différence est immense.',
    sources: [
      src('Lawrence Livermore National Laboratory, annonce du 13 décembre 2022', 'https://www.llnl.gov'),
      src('EUROfusion / UKAEA, communiqué de février 2024'),
      src('CEA, communiqué WEST, février 2025', 'https://www.cea.fr'),
      src('ITER Organization, « Baseline 2024 », juillet 2024', 'https://www.iter.org'),
    ],
  }),
  r.h('2016-2026', {
    code: 'H-09',
    id: 'hydrogen',
    year: '2016–2026',
    title: 'L’hydrogène bas carbone',
    certitude: 'recherche-en-cours',
    visual: 'hydrogen',
    accroche: 'L’hydrogène est un vecteur d’énergie, pas une source.',
    principe: 'L’électrolyse décompose l’eau en hydrogène et en oxygène grâce à l’électricité ; une pile à combustible fait l’inverse.',
    probleme: 'Décarboner des usages difficiles à électrifier directement.',
    applications: 'Industrie (acier, engrais), transport lourd ; moins pertinent pour le chauffage des logements, à cause des pertes successives de conversion.',
    impact: 'Une piste pour l’industrie lourde, si l’électricité utilisée est elle-même bas carbone.',
    limites: 'Rendement global aller-retour nettement inférieur à celui d’une batterie, coût, stockage et transport d’un gaz très léger.',
    lumen: 'L’hydrogène est un vecteur d’énergie, pas une source. Il faut d’abord produire l’électricité qui le fabrique.',
    sources: [src('Agence internationale de l’énergie, Global Hydrogen Review (édition annuelle)', 'https://www.iea.org')],
  }),

  /* ------------------ 2026–2036 : les perspectives (projections) ------------------ */
  r.f('2026-2036', {
    code: 'H-10',
    id: 'smart-buildings',
    title: 'Bâtiments intelligents et gestion de la demande',
    certitude: 'projection',
    visual: 'building',
    accroche: 'Consommer quand le soleil brille.',
    contexte: 'Base : isolation performante, pompes à chaleur, capteurs, pilotage par IA (salle II).',
    probleme: 'Faire coïncider la consommation avec les heures de production renouvelable.',
    applications:
      'Décaler automatiquement la recharge des voitures ou le chauffage de l’eau vers les heures de production solaire ; véhicules électriques qui restituent de l’énergie au réseau (vehicle-to-grid).',
    impact: 'Moins de pointes de consommation, moins de centrales d’appoint.',
    limites: 'Obstacles : interopérabilité des équipements, cybersécurité, vie privée, coût de rénovation du parc existant.',
    lumen: 'Le bâtiment de demain ne consomme pas seulement moins : il consomme au bon moment.',
  }),
  r.f('2026-2036', {
    code: 'H-11',
    id: 'microgrids',
    title: 'Micro-réseaux autonomes et stockage avancé',
    certitude: 'projection',
    visual: 'grid',
    accroche: 'Le camp de l’explorateur, à l’échelle d’un quartier.',
    contexte: 'Base : solaire, batteries LFP, logiciels de pilotage ; batteries sodium-ion en début d’industrialisation.',
    probleme: 'Alimenter de façon fiable des îles, des sites isolés ou des quartiers résilients.',
    applications: 'Îles, sites isolés, quartiers, bases scientifiques. Le camp solaire et éolien de l’explorateur de 2018 en est une version miniature (salle II).',
    impact: 'Une alimentation plus résiliente face aux pannes du réseau principal.',
    limites: 'Obstacles : stockage de longue durée, coûts, résilience par temps couvert prolongé.',
    lumen: 'Une base lunaire est un micro-réseau extrême, avec une nuit de deux semaines. Un quartier autonome pose les mêmes questions, en plus doux.',
  }),
  r.f('2026-2036', {
    code: 'H-14',
    id: 'sodium-ion',
    title: 'Batteries sodium-ion et stockage de longue durée',
    certitude: 'projection',
    visual: 'battery',
    accroche: 'Stocker l’énergie avec du sel plutôt qu’avec des métaux rares.',
    contexte: 'Base : premières batteries sodium-ion industrialisées en Chine au milieu des années 2020 ; recherches sur le stockage thermique et les batteries à flux.',
    probleme: 'Le lithium, le cobalt et le nickel posent des problèmes de coût, d’approvisionnement et d’extraction.',
    applications: 'Stockage stationnaire, petits véhicules, capteurs autonomes côtiers.',
    impact: 'Un stockage moins dépendant des métaux critiques.',
    limites: 'Obstacles : densité d’énergie plus faible que le lithium-ion, maturité industrielle, stockage saisonnier toujours non résolu.',
    lumen: 'Le sodium est partout, jusque dans l’eau de mer. Une batterie au sodium pour alimenter une balise qui surveille la mer : la boucle est presque bouclée.',
  }),
  r.f('2026-2036', {
    code: 'H-15',
    id: 'renovation',
    title: 'La rénovation thermique à grande échelle',
    certitude: 'projection',
    visual: 'building',
    accroche: 'L’énergie la plus propre est celle qu’on ne consomme pas.',
    contexte: 'Base : la majorité des bâtiments de 2046 existent déjà ; la directive européenne sur la performance énergétique des bâtiments a été révisée en 2024.',
    probleme: 'Les bâtiments mal isolés gaspillent de l’énergie et exposent leurs occupants au froid et aux canicules.',
    applications: 'Isolation par l’extérieur, ventilation performante, protections solaires, pompes à chaleur.',
    impact: 'Moins de consommation, plus de confort d’été et d’hiver.',
    limites: 'Obstacles : coût, main-d’œuvre qualifiée, copropriétés, qualité des travaux.',
    lumen: 'Avant de produire plus, on peut perdre moins. C’est moins spectaculaire qu’un réacteur à fusion, et beaucoup plus sûr.',
    sources: [src('Directive (UE) 2024/1275 sur la performance énergétique des bâtiments', 'https://eur-lex.europa.eu/eli/dir/2024/1275/oj')],
  }),

  /* ------------------ 2036–2046 : les visions (scénarios 2046) ------------------ */
  r.f('2036-2046', {
    code: 'H-12',
    id: 'autonomous-district',
    title: 'Le quartier à forte autonomie énergétique',
    certitude: 'scenario-2046',
    visual: 'city-green',
    accroche: 'Façades productrices, batteries de quartier, chaleur partagée.',
    contexte: 'Vision : façades et toitures productrices, batteries de quartier, chaleur partagée par réseau, bâtiments qui anticipent la météo grâce à un jumeau numérique.',
    probleme: 'Produire et partager l’énergie au plus près des usages.',
    impact: 'Des quartiers plus résilients et une facture plus stable.',
    limites: 'Ce que le musée ne prétend pas : une autonomie totale permanente n’est ni démontrée ni forcément souhaitable ; le réseau reste un filet de sécurité mutualisé.',
    lumen: 'Autonome ne veut pas dire isolé : même en 2046, un quartier gagne à rester relié aux autres.',
  }),
  r.f('2036-2046', {
    code: 'H-13',
    id: 'sponge-city',
    title: 'Habitat adaptatif et villes-éponges',
    certitude: 'scenario-2046',
    visual: 'coastal-city',
    accroche: 'La maison de 2046 est sobre, elle respire, et elle sait ce qu’elle rejette à la mer.',
    contexte:
      'Vision : des bâtiments qui se protègent de la chaleur (protections solaires mobiles, ventilation naturelle), des sols perméables, et des littoraux réaménagés face à la montée des mers. C’est le prolongement de la fiche H-07.',
    probleme: 'Canicules, fortes pluies et montée des eaux menacent les villes, surtout sur les côtes.',
    impact: 'Des villes plus fraîches, moins inondables, et des plages moins polluées après les orages.',
    limites: 'Ce qui doit être vrai : planification sur des décennies, financement, choix difficiles sur certains littoraux.',
    lumen: 'La maison de 2046 n’est pas seulement intelligente : elle est sobre, elle respire, et elle sait ce qu’elle rejette à la mer.',
  }),
  r.f('2036-2046', {
    code: 'H-16',
    id: 'fusion-demo',
    title: 'Les premiers démonstrateurs de fusion',
    certitude: 'scenario-2046',
    visual: 'fusion',
    accroche: 'Un démonstrateur, pas encore une centrale.',
    contexte:
      'Vision : après les expériences deutérium-tritium d’ITER prévues à partir de 2039, des démonstrateurs publics et privés tentent de produire de l’électricité de façon continue.',
    probleme: 'Passer du record scientifique au gain net d’électricité, durablement.',
    impact: 'Si cela fonctionne, une source d’énergie bas carbone supplémentaire pour la seconde moitié du siècle.',
    limites: 'Ce qui doit être vrai : matériaux qui résistent aux neutrons, production de tritium, coûts compétitifs. En 2046, la fusion ne pèse encore presque rien dans le mix électrique.',
    lumen: 'Retenez la différence entre un record scientifique et une centrale électrique. En 2046, la fusion reste une promesse en cours de démonstration.',
  }),
  r.f('2036-2046', {
    code: 'H-17',
    id: 'coastal-sentinels',
    title: 'Des balises côtières sobres, alimentées par le soleil et les vagues',
    certitude: 'scenario-2046',
    visual: 'solar-panel',
    accroche: 'Le prolongement énergétique du défi de 2020.',
    contexte:
      'Vision : des balises qui mesurent l’eau après chaque orage, alimentées par de petits panneaux solaires et des récupérateurs d’énergie des vagues, et qui n’émettent que lorsqu’un seuil est franchi.',
    probleme: 'Surveiller la mer toute l’année sans câbles, sans remplacement fréquent des batteries.',
    impact: 'Une information fiable pour les baigneurs et les surfeurs, à faible coût énergétique.',
    limites: 'Ce qui doit être vrai : capteurs résistants à l’encrassement, mesures rapides validées, entretien assuré par les collectivités.',
    lumen: 'Une balise qui ne parle que lorsqu’elle a quelque chose d’important à dire : c’est la sobriété appliquée à la surveillance de la mer.',
  }),
]

export const ENERGY_BEFORE_AFTER: BeforeAfter = {
  roomId: 'energy',
  before: { year: '2006', text: 'Le solaire et les batteries sont chers ; l’électricité circule dans un seul sens.' },
  after: { year: '2026', text: 'Le solaire est l’une des électricités les moins chères ; les batteries de réseau stabilisent le système.' },
  vision: { year: '2046', text: 'Scénario : des quartiers producteurs et sobres, des littoraux qui absorbent la pluie ; la fusion encore en démonstration.' },
  source: src('Fiches H-01, H-02 et H-08 de ce musée'),
}
