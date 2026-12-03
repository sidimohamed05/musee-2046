import type { Exhibition } from '../types'
import { NI, room, src, type BeforeAfter } from './helpers'

/**
 * Aile III — Environnement et climat (Biosphère).
 * Question de la salle : comment savons-nous que le climat change, et comment
 * les données, collectées par des satellites, des bouées… ou des surfeurs,
 * peuvent-elles aider à protéger les écosystèmes ?
 * Fiche phare : C-07, Nuit de l'Info 2020 — les surfeurs, sentinelles de la qualité de l'eau.
 */
const r = room('environment')

export const ENVIRONMENT_EXHIBITIONS: Exhibition[] = [
  /* ------------------------- 2006–2016 : les fondations ------------------------- */
  r.h('2006-2016', {
    code: 'C-01',
    id: 'climate-mechanism',
    year: '2013–2014',
    title: 'Le mécanisme du changement climatique',
    certitude: 'fait-verifie',
    format: 'detaillee',
    visual: 'thermometer',
    accroche:
      'L’effet de serre est une physique connue depuis le XIXe siècle ; ce qui est nouveau, c’est la vitesse à laquelle l’humanité le renforce.',
    contexte:
      'Les mesures continues du CO₂ atmosphérique à Mauna Loa (Hawaï) ont commencé en 1958 (« courbe de Keeling »). Le GIEC, créé en 1988, synthétise la recherche mondiale ; son 5e rapport paraît en 2013–2014.',
    probleme: 'Distinguer la part humaine des variations naturelles du climat, puis prévoir l’évolution future pour pouvoir agir.',
    principe:
      'Le Soleil chauffe la surface, qui réémet de l’énergie en infrarouge. Le CO₂, le méthane et le protoxyde d’azote absorbent une partie de cet infrarouge et le renvoient : c’est l’effet de serre. En ajoutant ces gaz, on crée un déséquilibre énergétique : la Terre reçoit plus d’énergie qu’elle n’en perd, et l’océan absorbe l’essentiel de ce surplus.',
    fonctionnement:
      'Les thermomètres, les satellites et les bouées mesurent le réchauffement. Les modèles climatiques, qui résolvent les équations de la physique sur une grille couvrant la planète, ne reproduisent le réchauffement observé que si l’on inclut les émissions humaines.',
    technologies: 'Supercalculateurs, satellites, bouées Argo, carottes de glace pour le climat passé.',
    acteurs: 'GIEC, Organisation météorologique mondiale (OMM), agences spatiales, milliers de laboratoires.',
    applications: 'Fixer les objectifs de l’Accord de Paris (décembre 2015), adapter les villes, l’agriculture et les côtes.',
    impact:
      'Le 6e rapport du GIEC (2021) conclut qu’il est sans équivoque que l’influence humaine a réchauffé l’atmosphère, l’océan et les terres.',
    avantages: 'Anticiper les canicules, les sécheresses et la montée du niveau des mers.',
    limites: 'Incertitudes régionales, rôle complexe des nuages, points de bascule difficiles à dater.',
    risques: 'Les pays et les personnes qui ont le moins émis sont souvent les plus exposés.',
    evolution: 'Les rapports AR4 (2007), AR5 (2013–2014) et AR6 (2021–2023) ont précisé le diagnostic, avec une confiance croissante.',
    perspectives: 'Modèles à très haute résolution et IA météo (C-08, C-12).',
    chiffres: [
      'Température de surface 2011–2020 : environ +1,09 °C par rapport à 1850–1900 (GIEC AR6, groupe I, 2021).',
      'En 2025, la température moyenne mondiale a dépassé d’environ 1,44 °C (± 0,13 °C) la moyenne 1850–1900 ; 2015–2025 sont les onze années les plus chaudes jamais mesurées (OMM, janvier 2026).',
    ],
    lumen: 'Avant de parler de solutions, comprenons le mécanisme. La Terre garde plus d’énergie qu’elle n’en renvoie, et c’est l’océan qui en absorbe la plus grande part. Gardez l’océan en tête : il reviendra plus loin dans cette salle.',
    sources: [
      src('GIEC, AR6 WG1, Résumé à l’intention des décideurs, 2021', 'https://www.ipcc.ch/report/ar6/wg1/'),
      src('OMM, « WMO confirms 2025 was one of warmest years on record », 14 janvier 2026', 'https://wmo.int'),
      src('NOAA, Global Monitoring Laboratory (Mauna Loa)', 'https://gml.noaa.gov'),
      src('CCNUCC, Accord de Paris, 2015', 'https://unfccc.int'),
    ],
  }),
  r.h('2006-2016', {
    code: 'C-02',
    id: 'earth-observation',
    year: '2009 · 2014',
    title: 'Observer la Terre depuis l’espace',
    certitude: 'fait-verifie',
    format: 'detaillee',
    visual: 'satellite',
    accroche: 'Des satellites mesurent depuis l’orbite le CO₂, la glace, les forêts et les océans de toute la planète.',
    contexte:
      'Les stations au sol sont rares dans les océans, les déserts et les régions polaires. Lancements clés : GOSAT (Japon, janvier 2009), Sentinel-1A (Copernicus, avril 2014), OCO-2 (NASA, juillet 2014).',
    probleme: 'Obtenir des mesures globales, régulières et comparables.',
    principe:
      'La spectrométrie : chaque gaz absorbe des longueurs d’onde précises de la lumière solaire réfléchie, et la profondeur de cette absorption révèle sa concentration. Les radars (Sentinel-1) voient à travers les nuages et de nuit.',
    fonctionnement:
      'En orbite basse héliosynchrone, le satellite repasse au-dessus d’un même point à la même heure solaire. Les données sont étalonnées puis comparées aux mesures au sol.',
    technologies: 'Spectromètres, radars à synthèse d’ouverture, altimètres, capteurs optiques multispectraux.',
    acteurs: 'JAXA (GOSAT), NASA (OCO-2), Union européenne et ESA (programme Copernicus).',
    applications: 'Suivi de la déforestation et des glaciers, cartographie des inondations, qualité des eaux côtières (couleur de l’eau), surveillance des marées noires.',
    impact: 'Les données Copernicus sont gratuites et ouvertes, ce qui démocratise l’observation de la Terre.',
    avantages: 'Couverture mondiale, séries longues, indépendance vis-à-vis des déclarations nationales.',
    limites: 'Résolution parfois insuffisante pour un site local (une plage précise, par exemple), nuages pour l’optique, coût des missions.',
    risques: 'Pérennité des financements, données sensibles (souveraineté).',
    evolution: 'Constellations de petits satellites, détection de panaches de méthane.',
    perspectives: 'Fusion des données satellite et des capteurs citoyens au sol ou dans l’eau (C-07, C-14).',
    avantApres: {
      avant: 'Quelques stations côtières et des campagnes en bateau.',
      apres: 'Une image radar de chaque côte européenne en quelques jours.',
    },
    lumen: 'Un satellite voit toute une côte ; il ne voit pas ce que respire un surfeur dans une vague. C’est cette échelle, toute petite et toute humaine, que le défi de 2020 a voulu mesurer.',
    sources: [src('JAXA, mission GOSAT'), src('NASA JPL, mission OCO-2'), src('ESA / Copernicus, Sentinel-1', 'https://www.copernicus.eu')],
  }),
  r.h('2006-2016', {
    code: 'C-03',
    id: 'argo',
    year: 'Novembre 2007',
    title: 'L’océan instrumenté : les flotteurs Argo',
    certitude: 'fait-verifie',
    visual: 'ocean',
    accroche: 'Des milliers de robots dérivent dans l’océan pour prendre sa température.',
    contexte: 'L’océan absorbe l’essentiel de la chaleur excédentaire, mais on le mesurait mal en profondeur.',
    probleme: 'Suivre la température et la salinité de l’océan partout, en profondeur, toute l’année.',
    fonctionnement:
      'Des flotteurs autonomes dérivent, plongent jusqu’à environ 2 000 m, remontent en mesurant la température et la salinité, puis transmettent leurs données par satellite. Le réseau a atteint 3 000 flotteurs en novembre 2007.',
    impact: 'Une vision en trois dimensions du réchauffement océanique.',
    limites: 'Zones peu couvertes (sous la glace, grands fonds), coût de renouvellement.',
    lumen: 'Des milliers de robots dérivent en ce moment dans l’océan pour prendre sa température.',
    sources: [src('Argo Program, « Argo reaches 3000 floats », 2007', 'https://argo.ucsd.edu')],
  }),
  r.h('2006-2016', {
    code: 'C-04',
    id: 'bathing-directive',
    year: '15 février 2006',
    title: 'Une directive européenne pour les eaux de baignade',
    certitude: 'fait-verifie',
    visual: 'water',
    accroche: 'Vingt ans de surveillance ont amélioré les eaux de baignade européennes… surtout l’été.',
    contexte: 'La directive 2006/7/CE remplace une directive de 1976 par des règles fondées sur des indicateurs sanitaires modernes.',
    probleme: 'Protéger la santé des baigneurs contre la contamination fécale des eaux.',
    fonctionnement:
      'Les États membres surveillent les sites de baignade officiellement désignés pendant la saison balnéaire, à partir de deux bactéries indicatrices (Escherichia coli et entérocoques intestinaux). Les eaux sont classées « excellente », « bonne », « suffisante » ou « insuffisante ».',
    impact:
      'En 2025, sur environ 22 000 sites de l’UE, 85 % étaient classés « excellents » et 96 % respectaient au moins les exigences minimales (AEE, rapport publié en juin 2026).',
    limites:
      'La surveillance est saisonnière ; la pollution chimique n’entre pas dans cette évaluation (l’AEE le précise elle-même) ; les pratiquants d’hiver, comme les surfeurs, sont hors du cadre.',
    lecture: 'C’est exactement la lacune visée par Surfrider et par le sujet de la Nuit de l’Info 2020 (C-07).',
    lumen: 'Vingt ans de surveillance ont amélioré les eaux de baignade européennes. Mais cette surveillance s’arrête souvent à la fin de l’été, alors que les surfeurs, eux, continuent.',
    sources: [
      src('Directive 2006/7/CE', 'https://eur-lex.europa.eu/eli/dir/2006/7/oj'),
      src('Agence européenne pour l’environnement, « European bathing water quality in 2025 » (2026)', 'https://www.eea.europa.eu'),
    ],
  }),

  /* ------------------------- 2016–2026 : l'accélération ------------------------- */
  r.h('2016-2026', {
    code: 'C-05',
    id: 'pollution-sensors',
    year: 'Années 2010–2020',
    title: 'Capteurs de pollution et qualité de l’eau',
    certitude: 'technologie-existante',
    visual: 'scan',
    accroche: 'Mesurer une bactérie prend encore une journée ou plus.',
    probleme: 'Suivre la qualité de l’eau plus souvent et en plus d’endroits.',
    fonctionnement:
      'Les analyses bactériologiques se font en laboratoire, avec un résultat en 24 à 48 h. Des sondes mesurent en continu la turbidité, la température, l’oxygène dissous ou la conductivité. Les échantillonneurs passifs accumulent les polluants chimiques pendant une période d’immersion, puis sont analysés en laboratoire.',
    impact: 'Une surveillance plus fine dans le temps et dans l’espace.',
    limites: 'Délai des analyses microbiologiques, dérive des capteurs à bas coût et étalonnage.',
    lumen: 'Mesurer une bactérie prend encore une journée ou plus. Voilà pourquoi la prévention compte autant que la mesure.',
    sources: [src('Directive 2006/7/CE, annexe V (méthodes de référence)'), src('Ifremer, échantillonneurs passifs', 'https://www.ifremer.fr')],
  }),
  r.h('2016-2026', {
    code: 'C-06',
    id: 'citizen-science',
    year: '2020',
    title: 'Science participative : quand les citoyens produisent des données',
    certitude: 'technologie-existante',
    visual: 'globe',
    accroche: 'Une donnée citoyenne bien collectée couvre des lieux et des moments que les réseaux officiels n’atteignent pas.',
    principe: 'Des volontaires collectent des observations selon un protocole commun ; les scientifiques les valident et les agrègent.',
    probleme: 'Les réseaux de mesure officiels ne peuvent pas être partout, tout le temps.',
    contexte:
      'Depuis des décennies, Surfrider Foundation Europe organise les Ocean Initiatives, des collectes de déchets dont les données servent à étudier l’origine des déchets aquatiques ; la 26e édition a eu lieu en 2020.',
    impact: 'Les citoyens deviennent des contributeurs de la connaissance, pas seulement ses destinataires.',
    limites: 'Qualité et homogénéité des données, biais de localisation (on mesure là où vont les volontaires), maintien de la motivation.',
    lumen: 'Une donnée citoyenne bien collectée vaut de l’or : elle couvre des lieux et des moments que les réseaux officiels n’atteignent pas.',
    sources: [src('Surfrider Foundation Europe, communiqué Ocean Initiatives, 7 septembre 2020', 'https://surfrider.eu')],
  }),
  r.h('2016-2026', {
    code: 'C-07',
    id: 'ni2020-surfers',
    year: '3–4 décembre 2020',
    title: 'Nuit de l’Info 2020 — Les surfeurs, sentinelles de la qualité de l’eau',
    certitude: 'fait-verifie',
    format: 'detaillee',
    ni: 2020,
    visual: 'surf-wave',
    accroche: 'Et si chaque session de surf devenait une donnée pour défendre l’océan ?',
    contexte:
      'La 14e Nuit de l’Info s’est tenue en pleine pandémie de Covid-19, du 3 au 4 décembre 2020. Son sujet national, « Suivre l’activité des surfeurs et l’exposition à leur milieu », était porté par la Surfrider Foundation et le bureau de la Nuit de l’Info. Surfrider Foundation Europe a été créée en 1990 à Biarritz par des surfeurs ; elle travaille notamment sur les déchets aquatiques, la qualité de l’eau et la santé des usagers.',
    probleme:
      'Toute l’année, les eaux où l’on surfe subissent des pollutions bactériologiques (eaux usées, par exemple) et chimiques (cosmétiques comme les crèmes solaires, hydrocarbures, peintures, présence de bateaux). Or, au niveau européen, seule une surveillance estivale est imposée. Pour appuyer son plaidoyer, Surfrider avait besoin de données sur la pratique des surfeurs : leur fréquence, leur temps d’exposition et leurs observations du milieu.',
    principe:
      'L’exposition combine une concentration de polluant et une durée de contact. Si l’on sait où, quand et combien de temps une personne était dans l’eau, et qu’on croise ces informations avec la qualité de l’eau mesurée, on peut estimer son exposition. Les pratiquants deviennent alors un réseau de capteurs humains (lecture du musée).',
    fonctionnement:
      'Le sujet demandait de créer en une nuit une application qui accompagne les surfeurs et surfeuses : enregistrer leurs sessions (lieu, durée, fréquence), recueillir leurs observations (déchets, état de l’eau) et rendre ces données utiles au plaidoyer de Surfrider en faveur de la qualité des eaux de baignade.',
    technologies:
      'Applications web et mobiles, géolocalisation, formulaires de signalement, bases de données, visualisation de données. Exemple documenté — SurfClean, réalisé pendant cette édition par l’équipe BigEight : selon son dépôt public, l’application permet de s’inscrire et de se connecter, de consulter des statistiques de qualité de l’eau pour une plage favorite (Saint-Malo uniquement), de parcourir les produits et déchets relevés par d’autres utilisateurs, et propose un mini-jeu inspiré d’Among Us. Le formulaire de déclaration d’activité y est indiqué comme non fonctionnel. Technologies : Node.js, MySQL, architecture contrôleurs / routes / middlewares.',
    acteurs:
      'Surfrider Foundation ; bureau de la Nuit de l’Info 2020 ; 1 308 participants en 226 équipes, issus de 69 écoles. Des étudiantes et étudiants de l’INSAF ont participé à ces défis. Équipe BigEight selon le README de SurfClean : Nathanaël Houn, Cynthia Maillard, François Poguet, Lancelot Vega, Éléa Jacquin, Marie-Almina Gindre, Loïc Grandperrin, Jérémy Thiébaud.',
    applications: 'Carnets de session pour les surfeurs, cartes de signalement de déchets, tableaux de bord pour les associations, données d’appui aux politiques publiques.',
    impact: 'Le défi a montré à des centaines d’étudiants qu’une application peut être un outil de plaidoyer environnemental, et pas seulement un service.',
    avantages: 'Une couverture de toute l’année et de lieux non surveillés, l’implication des usagers, un faible coût.',
    limites:
      'Des données déclaratives parfois imprécises ; une application ne mesure pas elle-même la qualité chimique de l’eau ; la représentativité dépend du nombre d’utilisateurs. Dans SurfClean, une seule plage était couverte et la saisie d’activité n’était pas finalisée, ce qui est normal pour un prototype réalisé en une nuit.',
    risques:
      'Les données de localisation sont personnelles (où et quand une personne surfe) : consentement et anonymisation sont indispensables. Il faut aussi éviter les fausses alertes qui stigmatiseraient une plage.',
    evolution:
      'Un écho réel : la même année, Surfrider a lancé avec l’Ifremer le projet de recherche CURL, qui équipe des surfeurs et nageurs volontaires d’échantillonneurs passifs fixés à leur combinaison pour mesurer les micropolluants chimiques. Premiers tests à l’été 2021, avec l’Ifremer et le laboratoire EPOC (CNRS / Université de Bordeaux). Le musée rapproche les deux initiatives par leur idée commune ; rien n’indique un lien direct entre le défi et CURL.',
    perspectives:
      'Projection : des capteurs miniaturisés intégrés aux combinaisons ou aux planches, des cartes d’exposition en temps quasi réel, une surveillance étendue à toute l’année. Le débat continue : en novembre 2025, la Commission européenne a annoncé ne pas lancer de révision formelle de la directive, ce que Surfrider a regretté.',
    chiffres: [
      '1 308 participants · 226 équipes · 33 hubs · 69 écoles · 30 défis · 26 partenaires (page officielle de l’édition 2020).',
      'Défi de la nuit 2020 (174 équipes) : 1. JAUNE (Besançon) · 2. Upssinet (Toulouse) · 3. Out of time (Cnam en Grand-Est).',
      'SurfClean (BigEight) n’est pas le vainqueur général : l’équipe a été récompensée dans deux défis partenaires (2e d’« EMERGENCY MEETING!! », 3e de « PIMP YOUR APP with Data Viz »).',
    ],
    avantApres: {
      avant: 'Un prélèvement réglementaire par site pendant l’été, analysé en laboratoire.',
      apres: 'Vision du défi : chaque sortie en mer, toute l’année, documentée par celles et ceux qui sont dans l’eau.',
    },
    scene:
      'Une vague holographique ; une planche qui la surfe ; des points de mesure qui s’élèvent vers une carte côtière. Reconstitution conceptuelle inspirée de SurfClean, sans capture originale.',
    lumen: 'En 2020, Surfrider demandait de suivre les sessions des surfeurs et leur exposition aux pollutions, bactériologiques comme chimiques. Le projet SurfClean, réalisé pendant cette édition par l’équipe BigEight, permettait par exemple de consulter la qualité de l’eau d’une plage et les déchets signalés par d’autres surfeurs. Il a été récompensé dans des défis partenaires.',
    lecture:
      'Le « réseau de capteurs humains » et le rapprochement avec CURL sont des lectures du musée. Le mini-jeu « façon Among Us » évoque le défi « EMERGENCY MEETING!! », mais aucune source ne confirme ce lien.',
    sources: [
      NI.sujet2020,
      NI.edition2020,
      NI.sif2021,
      NI.surfclean,
      src('Surfrider Foundation Europe, « CURL : analyser l’exposition des surfeurs à la pollution chimique de l’océan »', 'https://surfrider.eu'),
      src('Communiqué Surfrider / EPOC / Ifremer, 12 juillet 2021'),
      src('Surfrider Foundation Europe, communiqué du 7 novembre 2025 sur la directive eaux de baignade'),
    ],
  }),
  r.h('2016-2026', {
    code: 'C-08',
    id: 'ai-weather',
    year: '2023 · 2025',
    title: 'L’IA au service de la prévision météo et climatique',
    certitude: 'technologie-existante',
    visual: 'globe',
    accroche: 'L’IA ne remplace pas la physique : elle l’accélère.',
    probleme: 'Les prévisions physiques demandent des heures de supercalcul.',
    fonctionnement:
      'Des réseaux de neurones entraînés sur des décennies de « réanalyses » (reconstitutions de l’état passé de l’atmosphère) produisent des prévisions en quelques minutes. En 2023, le modèle GraphCast (Google DeepMind) est publié dans Science. Le 25 février 2025, le Centre européen pour les prévisions météorologiques à moyen terme (CEPMMT) met en service opérationnel son système d’IA AIFS, en complément de son modèle physique.',
    impact: 'Des prévisions plus rapides, plus nombreuses et moins coûteuses en énergie de calcul.',
    limites: 'Ces modèles apprennent du passé et peuvent mal représenter des extrêmes inédits ; ils dépendent toujours des observations et des modèles physiques.',
    lecture: 'L’alerte de coup de chaleur du cockpit de 2018 (salle II) bénéficierait directement de ces progrès.',
    lumen: 'Prévoir la météo en quelques minutes plutôt qu’en quelques heures : l’IA ne remplace pas la physique, elle l’accélère.',
    sources: [
      src('Lam et al., « Learning skillful medium-range global weather forecasting », Science, 2023'),
      src('CEPMMT, mise en service opérationnelle de l’AIFS, 2025', 'https://www.ecmwf.int'),
    ],
  }),
  r.h('2016-2026', {
    code: 'C-09',
    id: 'high-seas',
    year: '2022 · 2023 · 2026',
    title: 'Protéger la biodiversité et la haute mer',
    certitude: 'fait-verifie',
    visual: 'accord',
    accroche: 'Depuis janvier 2026, la haute mer a enfin un cadre juridique de protection.',
    contexte:
      'Décembre 2022 : le Cadre mondial pour la biodiversité de Kunming-Montréal fixe l’objectif de protéger 30 % des terres et des mers d’ici 2030. 19 juin 2023 : adoption de l’Accord sur la biodiversité au-delà des juridictions nationales (BBNJ, « traité sur la haute mer »). Il est entré en vigueur le 17 janvier 2026, après avoir atteint 60 ratifications le 19 septembre 2025.',
    probleme: 'La haute mer, environ les deux tiers de l’océan, échappait à toute protection d’ensemble.',
    fonctionnement: 'Le traité permet de créer des aires marines protégées en haute mer, d’encadrer les ressources génétiques marines et d’exiger des études d’impact.',
    impact: 'Un instrument mondial pour protéger des écosystèmes jusque-là sans statut.',
    limites: 'Sa mise en œuvre, son financement et le contrôle effectif en mer restent à construire.',
    lumen: 'La haute mer couvre environ les deux tiers de l’océan. Depuis janvier 2026, elle a enfin un cadre juridique de protection.',
    sources: [
      src('CDB, Cadre mondial Kunming-Montréal, 2022', 'https://www.cbd.int'),
      src('ONU Info, « UN high seas treaty clears ratification threshold », septembre 2025'),
      src('Commission européenne (DG MARE), 16 janvier 2026'),
    ],
  }),
  r.h('2016-2026', {
    code: 'C-10',
    id: 'circular',
    year: 'Février 2020',
    title: 'Économie circulaire et lutte contre les déchets aquatiques',
    certitude: 'technologie-existante',
    visual: 'circular',
    accroche: 'Le meilleur déchet est celui qu’on ne produit pas.',
    principe: 'Concevoir pour réparer, réutiliser et recycler, afin de réduire les déchets à la source. En France, la loi anti-gaspillage pour une économie circulaire (AGEC) est promulguée en février 2020.',
    probleme: 'Une large part des déchets retrouvés sur les plages vient de la terre.',
    impact: 'Les déchets signalés par les surfeurs (C-07) et collectés lors des Ocean Initiatives renseignent sur leur origine (emballages, filtres de cigarette, pêche…) et orientent les politiques publiques.',
    limites: 'Le recyclage du plastique reste partiel ; les microplastiques sont difficiles à collecter une fois dispersés.',
    lumen: 'Chaque déchet ramassé sur une plage raconte d’où il vient. C’est une donnée, autant qu’un geste.',
    sources: [src('Loi n° 2020-105 du 10 février 2020 (AGEC)', 'https://www.legifrance.gouv.fr'), src('Surfrider Foundation Europe, rapports environnementaux annuels')],
  }),

  /* ------------------ 2026–2036 : les perspectives (projections) ------------------ */
  r.f('2026-2036', {
    code: 'C-11',
    id: 'sensor-networks',
    title: 'Réseaux intelligents de capteurs environnementaux',
    certitude: 'projection',
    visual: 'network',
    accroche: 'Des mesures en continu, partout où l’on se baigne.',
    contexte: 'Base actuelle : capteurs à bas coût, réseaux radio longue portée à faible consommation, IA embarquée (salle II, T-09).',
    probleme: 'Prévenir les usagers rapidement après une dégradation de l’eau, sans attendre une analyse de laboratoire.',
    applications:
      'Bouées et balises côtières qui détectent une dégradation de l’eau après un orage et préviennent en temps réel ; combinaisons de surf équipées de capteurs, dans la lignée de CURL.',
    impact: 'Une surveillance étendue à toute l’année, ce que réclamait Surfrider.',
    limites: 'Obstacles : encrassement biologique des capteurs en mer, étalonnage, énergie (salle VI), difficulté de mesurer les bactéries en temps réel.',
    perspectives: 'Indicateur à surveiller : des méthodes de détection microbiologique rapide validées par les autorités sanitaires.',
    lumen: 'Le rêve des défis de 2020 se rapproche : des mesures en continu, partout où l’on se baigne. Il reste à rendre ces capteurs fiables et sobres.',
  }),
  r.f('2026-2036', {
    code: 'C-12',
    id: 'predictive-models',
    title: 'Modèles prédictifs des événements extrêmes et des pollutions',
    certitude: 'projection',
    visual: 'waves',
    accroche: 'Prévoir la qualité d’une plage comme on prévoit la météo.',
    contexte: 'Base : prévision par IA (C-08) et lien connu entre fortes pluies et dégradations temporaires des eaux côtières.',
    probleme: 'Les pollutions après orage surprennent les baigneurs, faute de prévision.',
    applications: 'Bulletins de qualité de l’eau prévisionnels, alertes aux usagers, aide à la gestion des réseaux d’assainissement.',
    impact: 'Passer de la constatation à l’anticipation.',
    limites: 'Obstacles : données d’entraînement locales suffisantes, responsabilités clairement établies en cas d’erreur.',
    lumen: 'Demain, on consultera peut-être la qualité de l’eau prévue pour samedi, comme on consulte la météo.',
  }),
  r.f('2026-2036', {
    code: 'C-13',
    id: 'edna',
    title: 'Surveillance de la biodiversité par l’ADN environnemental',
    certitude: 'projection',
    visual: 'dna',
    accroche: 'Recenser les poissons d’une rivière à partir d’un verre d’eau.',
    principe:
      'Les organismes laissent des fragments d’ADN dans l’eau. En séquençant un simple prélèvement, on peut inventorier les espèces présentes, ce qui relie cette fiche au séquençage de la salle I.',
    probleme: 'Les inventaires classiques de biodiversité sont longs, coûteux et parfois invasifs.',
    applications: 'Suivi des espèces rares ou invasives, évaluation de la restauration d’un milieu.',
    impact: 'Des inventaires plus rapides et plus fréquents.',
    limites: 'Obstacles : bases de référence génétiques incomplètes, quantification, standardisation.',
    lumen: 'Le séquençage sert aussi à recenser les poissons d’une rivière à partir d’un verre d’eau.',
  }),
  r.f('2026-2036', {
    code: 'C-16',
    id: 'methane-tracking',
    title: 'Repérer les fuites de méthane depuis l’orbite',
    certitude: 'projection',
    visual: 'co2',
    accroche: 'Voir une fuite de gaz depuis l’espace, et la faire réparer.',
    contexte:
      'Base actuelle : plusieurs satellites détectent déjà de grands panaches de méthane ; le PNUE a lancé l’Observatoire international des émissions de méthane (IMEO) en 2021.',
    probleme: 'Le méthane réchauffe fortement à court terme, et beaucoup de fuites industrielles passent inaperçues.',
    applications: 'Alertes envoyées aux opérateurs, vérification des engagements de réduction.',
    impact: 'L’un des leviers les plus rapides pour ralentir le réchauffement à court terme.',
    limites: 'Obstacles : résolution des capteurs, suites données aux alertes, accès aux sites.',
    lumen: 'Détecter une fuite depuis l’orbite ne sert à rien si personne ne la répare. La donnée n’est que le début.',
    sources: [src('PNUE, International Methane Emissions Observatory', 'https://www.unep.org')],
  }),

  /* ------------------ 2036–2046 : les visions (scénarios 2046) ------------------ */
  r.f('2036-2046', {
    code: 'C-14',
    id: 'participatory-planet',
    title: 'Une planète sous surveillance continue et participative',
    certitude: 'scenario-2046',
    visual: 'globe',
    accroche: 'Satellites, bouées et millions de citoyens alimentent un jumeau numérique de la Terre.',
    contexte:
      'Vision : satellites, bouées autonomes, capteurs urbains et citoyens alimentent ensemble un « jumeau numérique » de la Terre, ouvert au public. Les surfeurs, plongeurs et pêcheurs contribuent à la surveillance comme les surfeurs l’imaginaient en 2020.',
    probleme: 'Comprendre et protéger des écosystèmes qui changent vite.',
    impact: 'Une connaissance partagée, utile aux décisions locales comme mondiales.',
    limites: 'Ce qui doit être vrai : données ouvertes et protégées, protocoles reconnus, financement public durable.',
    lumen: 'Le satellite et le surfeur se complètent : l’un voit grand, l’autre voit juste.',
  }),
  r.f('2036-2046', {
    code: 'C-15',
    id: 'restoration',
    title: 'La restauration écologique assistée par la technologie',
    certitude: 'scenario-2046',
    visual: 'forest',
    accroche: 'Aucun capteur ne nettoie l’océan : les données servent à décider, l’action reste humaine.',
    contexte: 'Vision : drones de reboisement, restauration d’herbiers marins et de récifs suivie par capteurs, villes-éponges (salle VI).',
    probleme: 'Réparer des écosystèmes dégradés, et vérifier que la réparation fonctionne.',
    impact: 'Des milieux restaurés et suivis dans la durée.',
    limites: 'La technologie ne remplace pas la réduction des émissions et des pollutions à la source.',
    lumen: 'Aucun capteur ne nettoie l’océan. Les données servent à décider ; l’action reste humaine.',
  }),
  r.f('2036-2046', {
    code: 'C-17',
    id: 'year-round-water',
    title: 'Une qualité de l’eau suivie toute l’année',
    certitude: 'scenario-2046',
    visual: 'surf-wave',
    accroche: 'Le prolongement imaginé du défi de 2020 : plus de « saison » pour la surveillance.',
    contexte:
      'Vision : des réglementations qui couvrent toute l’année et les usages hors saison (surf, nage en eau froide), avec des paramètres chimiques et des déchets en plus des bactéries.',
    probleme: 'Aujourd’hui, la surveillance obligatoire européenne reste centrée sur la saison balnéaire.',
    impact: 'Les surfeurs d’hiver seraient enfin protégés comme les baigneurs d’été.',
    limites: 'Ce qui doit être vrai : méthodes de mesure rapides et validées, volonté politique, financement des contrôles. Rien n’est décidé à ce jour.',
    lumen: 'Ce n’est qu’un scénario : la Commission européenne n’a pas révisé la directive en 2025. Mais c’est exactement ce que les données des surfeurs pourraient aider à obtenir.',
  }),
]

export const ENVIRONMENT_BEFORE_AFTER: BeforeAfter = {
  roomId: 'environment',
  before: { year: '2006', text: 'Quelques stations et campagnes en mer ; une surveillance des baignades limitée à l’été.' },
  after: { year: '2026', text: 'Satellites ouverts, flotteurs Argo, IA météo, science participative et traité sur la haute mer en vigueur.' },
  vision: { year: '2046', text: 'Scénario : un jumeau numérique de la planète, alimenté aussi par celles et ceux qui sont dans l’eau.' },
  source: src('Fiches C-01, C-04 et C-07 de ce musée'),
}
