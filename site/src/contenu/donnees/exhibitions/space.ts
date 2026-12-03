import type { Exhibition } from '../types'
import { NI, room, src, type BeforeAfter } from './helpers'

/**
 * Aile IV — Espace et exploration (Hall orbital).
 * Question de la salle : que faut-il pour qu'un être humain survive, travaille
 * et décide loin de toute aide, et comment s'y prépare-t-on sur Terre ?
 * Fiche phare : E-07, Nuit de l'Info 2018 — du désert du Namib à la base lunaire.
 */
const r = room('space')

export const SPACE_EXHIBITIONS: Exhibition[] = [
  /* ------------------------- 2006–2016 : les fondations ------------------------- */
  r.h('2006-2016', {
    code: 'E-01',
    id: 'iss',
    year: '2011 · 2015–2016',
    title: 'La Station spatiale internationale, laboratoire du corps humain',
    certitude: 'fait-verifie',
    format: 'detaillee',
    visual: 'station',
    accroche: 'Depuis l’an 2000, des humains vivent en permanence en orbite ; leur corps est l’une des expériences les plus importantes de la station.',
    contexte:
      'L’ISS est un partenariat entre les agences des États-Unis, de la Russie, de l’Europe, du Japon et du Canada. Elle est occupée en continu depuis novembre 2000 ; l’assemblage du segment américain s’achève en 2011.',
    probleme:
      'Avant d’envoyer des humains vers Mars, il faut comprendre ce que la microgravité, les rayonnements et l’isolement font au corps et à l’esprit sur de longues durées.',
    principe:
      'En orbite, la station est en chute libre permanente autour de la Terre : ses occupants flottent sans que la gravité ait disparu. Le corps s’adapte : les fluides remontent vers la tête, les os et les muscles, moins sollicités, perdent de la masse.',
    fonctionnement:
      'Recyclage d’une grande partie de l’eau (urine et humidité comprises), production d’oxygène par électrolyse, plusieurs heures d’exercice physique par jour, suivi médical permanent par le centre de contrôle.',
    technologies: 'Panneaux solaires, systèmes de support vie, laboratoires (Columbus pour l’Europe), communications par satellites relais.',
    acteurs: 'NASA, Roscosmos, ESA, JAXA, Agence spatiale canadienne.',
    applications: 'Médecine (ostéoporose, vieillissement), science des matériaux, observation de la Terre, préparation des missions lointaines.',
    impact:
      'L’étude des jumeaux de la NASA (Scott Kelly en orbite pendant environ un an, son jumeau Mark au sol) a documenté des changements de l’expression des gènes, de la cognition et du système immunitaire, la plupart revenus à la normale après le retour.',
    avantages: 'Un laboratoire unique, une coopération internationale durable.',
    limites: 'Coût élevé ; orbite basse encore protégée par le champ magnétique terrestre, donc peu représentative d’un voyage vers Mars.',
    risques: 'Consentement et suivi médical à long terme des astronautes.',
    evolution: 'Stations commerciales en projet ; la NASA prévoit la désorbitation contrôlée de l’ISS vers 2030.',
    perspectives: 'Habitats lunaires (E-14) et vaisseaux interplanétaires.',
    chiffres: ['Mission d’environ un an (340 jours) de Scott Kelly à bord de l’ISS en 2015–2016 (NASA).'],
    lumen: 'Ici, le cobaye le plus précieux est l’astronaute lui-même. Chaque jour en orbite nous apprend ce que l’humain devra affronter plus loin.',
    sources: [
      src('Garrett-Bakelman et al., « The NASA Twins Study », Science 364, 2019'),
      src('NASA, ISS Facts and Figures', 'https://www.nasa.gov/international-space-station/'),
      src('NASA, plan de fin de vie de l’ISS (US Deorbit Vehicle, 2024)'),
    ],
  }),
  r.h('2006-2016', {
    code: 'E-02',
    id: 'robot-explorers',
    year: '2009 · 2012 · 2014',
    title: 'Curiosity, Kepler, Rosetta : une décennie de robots explorateurs',
    certitude: 'fait-verifie',
    visual: 'rover',
    accroche: 'Quand un message met plusieurs minutes à arriver, le robot doit savoir se débrouiller.',
    contexte:
      'Mars 2009 : lancement du télescope Kepler, qui a découvert plus de 2 600 exoplanètes confirmées. 6 août 2012 : atterrissage du rover Curiosity dans le cratère Gale. 12 novembre 2014 : l’atterrisseur Philae de la mission européenne Rosetta se pose sur la comète 67P, une première.',
    probleme: 'Explorer des mondes lointains sans pouvoir y envoyer d’humains.',
    fonctionnement:
      'Kepler mesurait la baisse infime de luminosité d’une étoile lorsqu’une planète passe devant elle (méthode des transits). Curiosity analyse roches et atmosphère avec un laboratoire embarqué alimenté par un générateur radio-isotopique.',
    impact: 'On sait désormais que les planètes sont courantes dans la galaxie, et que Mars a abrité de l’eau liquide durable dans le passé.',
    limites: 'Délai de communication Terre-Mars de plusieurs minutes, qui impose une autonomie partielle des robots.',
    lumen: 'Quand un message met plusieurs minutes à arriver, le robot doit savoir se débrouiller. C’est le même problème que celui du robot QrX16 dans le désert.',
    sources: [src('NASA, Kepler Mission (bilan)'), src('NASA JPL, Mars Science Laboratory'), src('ESA, Rosetta', 'https://www.esa.int')],
  }),
  r.h('2006-2016', {
    code: 'E-03',
    id: 'reusable',
    year: '21 décembre 2015',
    title: 'Le lanceur réutilisable',
    certitude: 'fait-verifie',
    format: 'detaillee',
    visual: 'rocket',
    accroche: 'Pendant soixante ans, on jetait une fusée après chaque vol ; on a appris à la faire revenir.',
    contexte: 'Le coût d’accès à l’orbite limitait la science, les satellites et les vols habités.',
    probleme: 'Récupérer l’étage le plus coûteux, avec ses moteurs, sans qu’il soit détruit.',
    principe:
      'Retour propulsif : l’étage se retourne, rallume ses moteurs pour freiner, se guide grâce à des ailerons en grille et se pose sur ses jambes.',
    fonctionnement:
      'Guidage autonome en temps réel par GPS et centrale inertielle, avec des algorithmes d’optimisation de trajectoire qui calculent l’atterrissage pendant la descente.',
    technologies: 'Moteurs rallumables à poussée modulable, matériaux résistants à la chaleur, navigation autonome.',
    acteurs: 'SpaceX (Falcon 9) ; d’autres acteurs développent des lanceurs réutilisables.',
    applications:
      'Déploiement des constellations de satellites (E-08), ravitaillement de l’ISS, vols habités commerciaux (Crew Dragon, premier vol habité le 30 mai 2020).',
    impact: 'Davantage de lancements et un coût par kilogramme en baisse pour certains services.',
    avantages: 'Réutilisation du matériel, cadence de lancement plus élevée.',
    limites: 'Remise en état entre deux vols, charge utile réduite par le carburant de retour.',
    risques: 'Encombrement des orbites, débris spatiaux, pollution lumineuse gênant l’astronomie.',
    perspectives: 'Un accès plus régulier à l’orbite et à la Lune (E-11).',
    lumen: 'Ce premier étage est revenu se poser debout. Ce geste a changé l’économie de l’espace.',
    sources: [src('SpaceX, communiqué ORBCOMM-2, 21 décembre 2015'), src('NASA, Commercial Crew Program, Demo-2 (30 mai 2020)')],
  }),
  r.h('2006-2016', {
    code: 'E-04',
    id: 'analogues',
    year: '2010–2011',
    title: 'Les environnements analogues sur Terre',
    certitude: 'fait-verifie',
    visual: 'lab',
    accroche: 'La Terre a ses propres « planètes » d’entraînement.',
    principe: 'Simuler sur Terre l’isolement, le confinement et l’éloignement d’une mission spatiale, à moindre coût et sans risque orbital.',
    probleme: 'On ne peut pas tester un équipage pour Mars directement sur Mars.',
    contexte:
      'Mars-500 (2010–2011) : 520 jours de confinement simulant un aller-retour vers Mars, à l’Institut des problèmes biomédicaux de Moscou, en partenariat avec l’ESA. La station franco-italienne Concordia en Antarctique, utilisée par l’ESA pour étudier l’hivernage en isolement. Les expéditions en conditions extrêmes de Stéphane Lévin, dont l’I.D.E.E. affiche le lien avec les vols spatiaux de longue durée.',
    impact: 'Des données sur le sommeil, la cohésion et la santé des équipages isolés, avant tout vol lointain.',
    limites: 'Un analogue reproduit certaines contraintes, jamais toutes (ni microgravité ni rayonnement cosmique).',
    lecture: 'C’est le point de départ de la fiche Nuit de l’Info 2018 de cette salle (E-07).',
    lumen: 'Avant de partir pour Mars, des équipages sont restés 520 jours enfermés à Moscou. La Terre a ses propres « planètes » d’entraînement.',
    sources: [src('ESA, Mars500'), src('ESA, Concordia'), NI.sujet2018],
  }),

  /* ------------------------- 2016–2026 : l'accélération ------------------------- */
  r.h('2016-2026', {
    code: 'E-05',
    id: 'jwst',
    year: '25 décembre 2021 · 12 juillet 2022',
    title: 'Le télescope spatial James Webb',
    certitude: 'fait-verifie',
    format: 'detaillee',
    visual: 'jwst',
    accroche: 'Un miroir de 6,5 m replié comme un origami, qui voit l’Univers dans l’infrarouge.',
    contexte: 'Successeur scientifique de Hubble, conçu pour observer les premières galaxies et l’atmosphère des exoplanètes.',
    probleme:
      'La lumière des galaxies les plus lointaines est décalée vers l’infrarouge par l’expansion de l’Univers : pour la capter, il faut un télescope très froid.',
    principe:
      'Observer l’infrarouge avec un miroir segmenté, protégé du Soleil par un pare-soleil à cinq couches, depuis le point de Lagrange L2, à environ 1,5 million de km de la Terre.',
    fonctionnement:
      '18 segments de béryllium dorés, alignés au nanomètre près. Des instruments réalisent imagerie et spectroscopie : ils décomposent la lumière pour identifier des molécules.',
    technologies: 'Déploiement en vol de structures complexes, détecteurs infrarouges, refroidissement cryogénique.',
    acteurs: 'NASA, ESA (lancement par Ariane 5 depuis Kourou, instrument NIRSpec, contribution à MIRI) et Agence spatiale canadienne.',
    applications: 'Galaxies primitives, formation des étoiles, composition des atmosphères d’exoplanètes (CO₂ détecté sur WASP-39 b en 2022).',
    impact: 'Des galaxies très lointaines plus brillantes et plus nombreuses que prévu, qui obligent à revoir les modèles.',
    avantages: 'Une sensibilité infrarouge sans précédent.',
    limites: 'Pas de maintenance possible à cette distance ; le temps d’observation est très disputé.',
    risques: 'Coût et retards du projet, débat sur son nom.',
    evolution: 'Le télescope Nancy Grace Roman (NASA) est en préparation.',
    perspectives: 'Chercher des signes chimiques d’habitabilité.',
    lumen: 'Ce miroir a voyagé plié dans la coiffe d’une fusée Ariane, puis s’est déployé seul dans l’espace. Il regarde une lumière partie il y a plus de 13 milliards d’années.',
    sources: [
      src('NASA, Webb Mission', 'https://science.nasa.gov/mission/webb/'),
      src('ESA, Webb', 'https://www.esa.int'),
      src('JWST Transiting Exoplanet Community ERS Team, Nature 614, 2023 (CO₂ sur WASP-39 b)'),
    ],
  }),
  r.h('2016-2026', {
    code: 'E-06',
    id: 'moon-mars',
    year: '2019–2024',
    title: 'Mars et la Lune : rovers, échantillons et ressources',
    certitude: 'fait-verifie',
    visual: 'mars',
    accroche: 'Fabriquer son oxygène sur place plutôt que l’emporter.',
    contexte:
      '3 janvier 2019 : Chang’e 4 (Chine) se pose sur la face cachée de la Lune. 18 février 2021 : Perseverance atterrit dans le cratère Jezero et collecte des échantillons. 19 avril 2021 : l’hélicoptère Ingenuity réalise le premier vol motorisé contrôlé sur une autre planète. 23 août 2023 : Chandrayaan-3 (Inde) se pose près du pôle sud lunaire. Juin 2024 : Chang’e 6 rapporte les premiers échantillons de la face cachée.',
    probleme: 'Transporter tout ce dont un équipage a besoin depuis la Terre coûte extrêmement cher.',
    fonctionnement:
      'L’expérience MOXIE de Perseverance a produit de l’oxygène à partir du CO₂ de l’atmosphère martienne, environ 122 g au total entre 2021 et 2023 : une démonstration de faisabilité de l’utilisation des ressources locales (ISRU).',
    impact: 'La preuve qu’on peut commencer à « vivre sur place », à l’échelle d’une expérience.',
    limites: 'Quantités minuscules par rapport aux besoins d’un équipage ; le programme de retour des échantillons martiens est incertain.',
    lumen: 'Fabriquer son oxygène sur place plutôt que l’emporter : sur Mars, c’est déjà un peu arrivé, à l’échelle d’une expérience.',
    sources: [src('CNSA (Chang’e 4, Chang’e 6)'), src('NASA JPL (Perseverance, Ingenuity, MOXIE)'), src('ISRO (Chandrayaan-3)')],
  }),
  r.h('2016-2026', {
    code: 'E-07',
    id: 'ni2018-namib-moon',
    year: '6–7 décembre 2018',
    title: 'Nuit de l’Info 2018 — Du désert du Namib à la base lunaire : l’explorateur, laboratoire de l’astronaute',
    certitude: 'fait-verifie',
    format: 'detaillee',
    ni: 2018,
    visual: 'namib-moon',
    accroche: 'Pour préparer la Lune et Mars, on peut commencer par un désert sur Terre.',
    contexte:
      'Le sujet national 2018, « L’assistance numérique d’un explorateur en conditions extrêmes », s’appuie sur la mission « Seul dans le Namib » de l’explorateur scientifique Stéphane Lévin : 121 jours en solitaire et en autonomie totale en Namibie, pendant l’été austral. Le sujet fixe explicitement trois axes : valider l’adaptation et l’autonomie humaines en milieu extrême ; qualifier des technologies connectées et prédictives pour la santé, l’habitat, l’énergie, la sécurité et les télécommunications ; et préfigurer les futurs de l’exploration spatiale, notamment une base lunaire et de nouveaux usages à bord de la Station spatiale internationale.',
    probleme:
      'Un humain isolé doit gérer à la fois sa santé, son énergie, son matériel, sa navigation et ses communications, alors que sa fatigue augmente le risque d’erreur. C’est exactement la situation d’un astronaute en mission lointaine.',
    principe:
      'On appelle ces milieux des environnements analogues (E-04). Le désert reproduit plusieurs contraintes de l’espace : isolement, chaleur extrême, ressources limitées (eau, énergie), dépendance à la technologie, communication différée avec un centre de contrôle (le « Star Command » du sujet, équivalent d’un contrôle de mission).',
    fonctionnement:
      'Correspondances entre le Namib et la Lune (lecture du musée). Suivi automatique de la santé et de la vigilance → surveillance médicale des astronautes. Alerte de coup de chaleur et météo → alertes aux éruptions solaires et aux rayonnements. GPS, itinéraire, retour au camp → navigation sans GPS sur la Lune, retour à l’habitat. Entretien des panneaux solaires et des éoliennes → énergie solaire lunaire et nuits de deux semaines. Check-list du paquetage et charge des batteries → préparation des sorties extravéhiculaires. QrX16, robot suiveur pouvant ramener l’explorateur → rovers d’assistance et d’évacuation. CH2019, robot de surveillance du camp → robots d’inspection de l’habitat. Transmission au QG « Star Command » → liaisons avec le contrôle de mission.',
    technologies:
      'Application web multiplateforme, capteurs portés, GPS, robots autonomes, énergies solaire et éolienne, liaisons satellitaires (le détail des six modules est présenté dans le Hall des Esprits, fiche T-07).',
    acteurs:
      'Stéphane Lévin et l’I.D.E.E. ; le bureau de la Nuit de l’Info 2018 ; des milliers d’étudiants, dont des étudiantes et étudiants de l’INSAF, qui ont participé à ces défis.',
    applications: 'Préparation des équipages, conception d’interfaces sobres pour l’urgence, robotique d’accompagnement.',
    impact:
      'Le défi a demandé à des étudiants en informatique de penser comme des ingénieurs de mission : chaque information affichée doit pouvoir sauver une vie.',
    avantages: 'Les analogues terrestres coûtent peu, permettent de revenir en cas de problème et d’accumuler des données.',
    limites: 'Ni microgravité ni rayonnement cosmique dans le désert : un analogue reproduit certaines contraintes, jamais toutes.',
    risques: 'Sécurité des participants volontaires ; protection de leurs données physiologiques.',
    evolution:
      'Les programmes d’analogues se poursuivent. Artemis II (1er–10 avril 2026) a ramené des humains autour de la Lune pour la première fois depuis 1972 ; son équipage s’était entraîné à la géologie de terrain sur les terrains volcaniques d’Islande.',
    perspectives:
      'Projection : le « cockpit de l’explorateur » devient l’interface des sorties lunaires, avec santé, rayonnements, énergie, position et robots d’assistance sur un même écran.',
    chiffres: [
      'Mission de référence de 121 jours en autonomie.',
      'Défi relevé par 4 023 participants en 554 équipes (page officielle de l’édition 2018).',
    ],
    avantApres: {
      avant: 'Désert du Namib, 2018 (scénario du sujet) : un explorateur, deux robots, un QG lointain.',
      apres: 'Base lunaire, 2046 (scénario du musée) : un équipage, des robots d’assistance, un contrôle de mission à 384 000 km. Même logique, environnement plus hostile.',
    },
    scene:
      'Une alcôve coupée en deux : à gauche, les dunes ocre du Namib et le robot QrX16 ; à droite, le régolithe gris de la Lune et un rover d’assistance. Une même interface flotte au-dessus des deux scènes.',
    lumen: 'Regardez les deux côtés de cette vitrine : un désert sur Terre, une base sur la Lune. Le défi de 2018 et une future mission lunaire partagent presque tout : un humain isolé, des robots, une énergie limitée, un centre de contrôle lointain. Sur Terre, on peut se tromper et recommencer ; c’est pour cela qu’on s’entraîne d’abord ici.',
    lecture: 'Le tableau des correspondances et la projection vers 2046 sont des lectures du musée ; le lien avec l’exploration spatiale, lui, figure dans le sujet officiel.',
    sources: [NI.sujet2018, NI.edition2018, src('ESA, Mars500'), src('NASA, « Artemis II Mission Milestones: An Image and Video Recap », 2026')],
  }),
  r.h('2016-2026', {
    code: 'E-08',
    id: 'constellations',
    year: '2016 · 2019',
    title: 'Constellations de satellites et navigation',
    certitude: 'technologie-existante',
    visual: 'satellite',
    accroche: 'Joindre le QG depuis le désert suppose un ciel rempli de satellites.',
    contexte:
      'Services initiaux du système européen de navigation Galileo depuis décembre 2016 ; premier lot de satellites Starlink en mai 2019 ; essor des CubeSats (nanosatellites standardisés) dans les universités.',
    probleme: 'Connecter et localiser des personnes là où aucun réseau au sol n’existe.',
    fonctionnement:
      'Des milliers de satellites en orbite basse assurent une connexion à faible latence. La navigation par satellite calcule une position à partir du temps de trajet des signaux de plusieurs satellites, dont les horloges atomiques sont synchronisées.',
    impact: 'Connexion des régions isolées, ce que le sujet de 2018 supposait pour joindre le QG ; messageries d’urgence par satellite.',
    limites: 'Débris spatiaux, gêne pour l’astronomie, dépendance stratégique.',
    lumen: 'Pour joindre le QG depuis le désert, il faut des satellites. Il y en a désormais des milliers au-dessus de nos têtes, avec leurs promesses et leurs débris.',
    sources: [src('Agence de l’UE pour le programme spatial (EUSPA), Galileo'), src('SpaceX, lancement Starlink de mai 2019')],
  }),
  r.h('2016-2026', {
    code: 'E-09',
    id: 'artemis-2',
    year: '1er–10 avril 2026',
    title: 'Artemis II : le retour des humains autour de la Lune',
    certitude: 'fait-verifie',
    visual: 'capsule',
    accroche: 'Quatre astronautes plus loin de la Terre qu’aucun humain avant eux.',
    contexte:
      'Premier vol habité du vaisseau Orion. Équipage : Reid Wiseman, Victor Glover, Christina Koch (NASA) et Jeremy Hansen (Agence spatiale canadienne). Survol de la Lune le 6 avril, record de distance pour des humains (environ 406 800 km de la Terre), amerrissage dans le Pacifique le 10 avril.',
    probleme: 'Valider les systèmes de support vie et les opérations d’équipage en espace lointain avant un atterrissage.',
    impact: 'Première étape habitée du retour vers la surface lunaire.',
    limites: 'Un survol n’est pas un atterrissage ; les étapes suivantes dépendent de nouveaux atterrisseurs.',
    lumen: 'En avril 2026, quatre astronautes sont allés plus loin de la Terre qu’aucun humain avant eux. C’était il y a vingt ans, de mon point de vue.',
    sources: [src('NASA, « Artemis II Mission Milestones », 2026', 'https://www.nasa.gov/mission/artemis-ii/')],
  }),
  r.h('2016-2026', {
    code: 'E-10',
    id: 'astronaut-health',
    year: '2016–2026',
    title: 'Santé des astronautes : rayonnements, os, isolement',
    certitude: 'recherche-en-cours',
    visual: 'pulse',
    accroche: 'Le corps humain est le système le plus fragile d’une mission lointaine.',
    probleme:
      'Rayonnements (particules solaires et rayons cosmiques au-delà du champ magnétique terrestre), microgravité (perte osseuse et musculaire, troubles de la vision), isolement (stress, sommeil, cohésion) et communication différée (plus de vingt minutes entre la Terre et Mars selon les positions).',
    fonctionnement: 'Contre-mesures : exercice, nutrition, abris anti-radiations, autonomie médicale assistée par IA.',
    impact: 'Ces recherches conditionnent toute mission habitée de longue durée.',
    limites: 'La protection contre les rayons cosmiques galactiques reste un problème non résolu.',
    lecture: 'Le module « Santé et vigilance » du cockpit de la Nuit de l’Info 2018 répond à ce même besoin.',
    lumen: 'Surveiller la vigilance d’un explorateur ou d’un astronaute : c’est le même défi, avec vingt minutes de délai en plus.',
    sources: [src('NASA Human Research Program'), src('Science 364, 2019 (Twins Study)')],
  }),

  /* ------------------ 2026–2036 : les perspectives (projections) ------------------ */
  r.f('2026-2036', {
    code: 'E-11',
    id: 'lunar-landing',
    title: 'Le retour sur la surface lunaire',
    certitude: 'projection',
    visual: 'moon',
    accroche: 'Les dates annoncées, pas des certitudes.',
    contexte:
      'Plan annoncé (décembre 2026) : en février 2026, la NASA a transformé Artemis III en vol d’essai en orbite terrestre basse, prévu en 2027, pour tester les rendez-vous et amarrages avec les atterrisseurs commerciaux. Le premier atterrissage est désormais visé avec Artemis IV, en 2028.',
    probleme: 'Poser à nouveau des humains sur la Lune, de façon sûre et répétable.',
    impact: 'Un retour durable préparerait des séjours longs et des bases.',
    limites: 'Obstacles : maturité des atterrisseurs, ravitaillement en orbite, combinaisons, budget. Le calendrier reste soumis aux aléas techniques.',
    lumen: 'Les calendriers spatiaux changent souvent. Je vous donne les dates annoncées, pas des certitudes.',
    sources: [src('NASA, annonce du 27 février 2026 relayée par Spaceflight Now'), src('Aerospace America (AIAA), 2026')],
  }),
  r.f('2026-2036', {
    code: 'E-12',
    id: 'isru',
    title: 'Systèmes de survie autonomes et ressources locales',
    certitude: 'projection',
    visual: 'water',
    accroche: 'Boire, respirer et faire le plein avec la glace des cratères lunaires.',
    contexte: 'Base : recyclage de l’eau sur l’ISS, MOXIE, extraction expérimentale de l’oxygène du régolithe.',
    probleme: 'Rendre une base moins dépendante des ravitaillements depuis la Terre.',
    applications: 'Extraire la glace d’eau des cratères polaires lunaires pour boire, respirer et produire du carburant.',
    impact: 'Une logistique allégée, condition d’une présence durable.',
    limites: 'Obstacles : quantité et accessibilité réelles de la glace, poussière abrasive, énergie disponible pendant la nuit lunaire.',
    lumen: 'Produire et stocker l’énergie sur la Lune pose les mêmes questions qu’un quartier autonome sur Terre. Vous le verrez au Jardin solaire.',
  }),
  r.f('2026-2036', {
    code: 'E-13',
    id: 'crew-robots',
    title: 'Robotique d’exploration et assistance aux équipages',
    certitude: 'projection',
    visual: 'robot',
    accroche: 'Les descendants imaginés de QrX16 et de CH2019, sur la Lune.',
    contexte: 'Base : rovers autonomes (Perseverance), robots de laboratoire, robots humanoïdes testés en orbite.',
    probleme: 'Préparer un site, porter du matériel ou secourir un astronaute sans exposer d’autres humains.',
    applications: 'Robots qui préparent un site avant l’arrivée des humains, ramènent un astronaute blessé ou inspectent l’habitat.',
    impact: 'Moins de sorties risquées pour les équipages.',
    limites: 'Obstacles : poussière, froid de la nuit lunaire, autonomie énergétique, fiabilité.',
    lumen: 'Un robot qui ramène l’explorateur au camp : en 2018, c’était QrX16 dans le sable. Demain, ce pourrait être un rover dans le régolithe.',
  }),
  r.f('2026-2036', {
    code: 'E-17',
    id: 'space-debris',
    title: 'Gérer le trafic et les débris en orbite',
    certitude: 'projection',
    visual: 'satellite',
    accroche: 'Plus il y a de satellites, plus il faut une circulation organisée.',
    contexte:
      'Base : l’ESA publie chaque année un rapport sur l’environnement spatial et défend une approche « zéro débris » ; des missions de démonstration de capture de débris sont en préparation.',
    probleme: 'Les collisions en orbite produisent des fragments qui peuvent en provoquer d’autres.',
    applications: 'Désorbitation systématique en fin de vie, manœuvres d’évitement automatisées, missions de nettoyage.',
    impact: 'Préserver l’accès à l’orbite dont dépendent la navigation, la météo et les télécommunications.',
    limites: 'Obstacles : coût, coordination internationale, absence de règles contraignantes communes.',
    lumen: 'L’orbite basse est une ressource partagée. Si on la pollue, on perd la météo, le GPS et les liaisons des explorateurs.',
    sources: [src('ESA, Space Environment Report (édition annuelle)', 'https://www.esa.int')],
  }),

  /* ------------------ 2036–2046 : les visions (scénarios 2046) ------------------ */
  r.f('2036-2046', {
    code: 'E-14',
    id: 'lunar-base',
    title: 'Une base lunaire habitée en permanence',
    certitude: 'scenario-2046',
    visual: 'lunar-base',
    accroche: 'Un habitat semi-enterré, des relèves de plusieurs mois.',
    contexte:
      'Vision : un habitat protégé par le régolithe, alimenté par des champs solaires sur les crêtes polaires et des réserves d’énergie pour la nuit. Les équipages s’y relaient pour des séjours de plusieurs mois.',
    probleme: 'Vivre durablement hors de la Terre.',
    impact: 'Un laboratoire permanent et une étape vers Mars.',
    limites: 'Ce qui doit être vrai : maîtrise de l’ISRU, protection contre les rayonnements, chaîne logistique régulière, coopération internationale.',
    lumen: 'Une base lunaire, c’est le camp de l’explorateur du Namib, dans un désert sans air.',
  }),
  r.f('2036-2046', {
    code: 'E-15',
    id: 'orbital-infra',
    title: 'Infrastructures orbitales et énergie extraterrestre',
    certitude: 'scenario-2046',
    visual: 'station',
    accroche: 'Stations commerciales, dépôts de carburant, centrales lunaires.',
    contexte:
      'Vision : stations commerciales en orbite basse, dépôts de carburant en orbite, petites centrales d’énergie sur la Lune (solaire ; la fission compacte est étudiée par plusieurs agences).',
    probleme: 'Rendre l’activité spatiale moins dépendante de chaque lancement depuis la Terre.',
    impact: 'Une économie spatiale plus autonome.',
    limites: 'Obstacles : coût, sûreté nucléaire, gouvernance des ressources spatiales.',
    lumen: 'Un dépôt de carburant en orbite, c’est une station-service pour l’exploration. Encore faut-il décider à qui appartient l’espace.',
  }),
  r.f('2036-2046', {
    code: 'E-16',
    id: 'mars',
    title: 'Vers Mars',
    certitude: 'scenario-2046',
    visual: 'mars',
    accroche: 'Un horizon, pas une échéance.',
    contexte: 'Vision : premières missions habitées vers Mars envisagées par plusieurs agences pour les décennies 2030–2040.',
    probleme: 'Un voyage de plusieurs mois, sans retour possible rapide, avec des communications différées.',
    impact: 'La première présence humaine sur une autre planète.',
    limites: 'Ce qui doit être vrai : protection contre les rayonnements, autonomie médicale, production locale d’oxygène et de carburant, financement durable.',
    lumen: 'Mars reste l’horizon. Chaque désert, chaque station polaire, chaque nuit de code consacrée à un explorateur isolé rapproche un peu ce rêve.',
  }),
  r.f('2036-2046', {
    code: 'E-18',
    id: 'exoplanet-life',
    title: 'Chercher la vie ailleurs',
    certitude: 'scenario-2046',
    visual: 'telescope',
    accroche: 'Lire dans la lumière d’une planète lointaine la trace possible du vivant.',
    contexte:
      'Vision : des télescopes successeurs de Webb, comme le projet Habitable Worlds Observatory étudié par la NASA, analysent l’atmosphère de planètes semblables à la Terre.',
    probleme: 'Distinguer une signature biologique d’un phénomène purement chimique.',
    impact: 'Une réponse, même partielle, à l’une des plus anciennes questions de l’humanité.',
    limites: 'Ce qui doit être vrai : des instruments capables d’isoler la lumière d’une planète à côté de son étoile ; une grande prudence d’interprétation.',
    lumen: 'Si un jour on détecte une trace de vie ailleurs, souvenez-vous : la prudence comptera plus que l’enthousiasme.',
  }),
]

export const SPACE_BEFORE_AFTER: BeforeAfter = {
  roomId: 'space',
  before: { year: '2006', text: 'Les fusées sont jetées après chaque vol ; l’exploration lointaine est confiée aux robots.' },
  after: { year: '2026', text: 'Lanceurs réutilisables, télescope Webb, et des humains de nouveau autour de la Lune avec Artemis II.' },
  vision: { year: '2046', text: 'Scénario : une base lunaire habitée en relève, et Mars à l’horizon.' },
  source: src('Fiches E-03, E-05 et E-09 de ce musée'),
}
