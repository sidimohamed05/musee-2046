import type { Exhibition } from '../types'
import { NI, room, src, type BeforeAfter } from './helpers'

/**
 * Aile II — Technologie et intelligence artificielle (Hall des Esprits).
 * Question de la salle : comment des machines qui ne « comprennent » rien au
 * sens humain ont-elles appris à voir, à parler et à assister les humains, et
 * où doit s'arrêter leur autonomie ?
 * Fiche phare : T-07, Nuit de l'Info 2018 — le cockpit numérique de l'explorateur.
 */
const r = room('technology')

export const TECHNOLOGY_EXHIBITIONS: Exhibition[] = [
  /* ------------------------- 2006–2016 : les fondations ------------------------- */
  r.h('2006-2016', {
    code: 'T-01',
    id: 'cloud',
    year: '2006',
    title: 'L’informatique en nuage (cloud computing)',
    certitude: 'fait-verifie',
    visual: 'datacenter',
    accroche: 'Louer de la puissance de calcul comme on consomme de l’électricité.',
    contexte:
      'Au début des années 2000, chaque entreprise achetait et entretenait ses propres serveurs, souvent sous-utilisés. En 2006, Amazon lance S3 (stockage, mars) puis EC2 (calcul, août).',
    probleme: 'Déployer un service à grande échelle exigeait d’acheter, d’installer et d’entretenir un parc de machines.',
    fonctionnement:
      'De grands centres de données mutualisent des milliers de machines. Grâce à la virtualisation, un même serveur physique héberge plusieurs « machines virtuelles » isolées, louées à la minute et accessibles par Internet.',
    impact:
      'Une start-up peut déployer un service mondial sans posséder de matériel. Le cloud est l’infrastructure qui a rendu possibles le big data, puis l’entraînement des grands modèles d’IA.',
    limites: 'Dépendance à quelques fournisseurs, souveraineté des données, consommation d’électricité et d’eau des centres de données.',
    perspectives: 'Répartition des calculs entre le cloud et la « périphérie », au plus près des capteurs (voir T-09).',
    lumen: 'Tout ce que vous verrez dans cette salle repose sur une idée simple de 2006 : ne plus posséder ses ordinateurs, mais les louer à distance.',
    sources: [src('AWS, annonces de lancement de S3 (mars 2006) et d’EC2 (août 2006)')],
  }),
  r.h('2006-2016', {
    code: 'T-02',
    id: 'smartphone',
    year: '2007–2008',
    title: 'Le smartphone, un ordinateur de poche bardé de capteurs',
    certitude: 'fait-verifie',
    visual: 'phone',
    accroche: 'L’ordinateur personnel a quitté le bureau pour la poche.',
    contexte:
      'Les téléphones « intelligents » existaient déjà, mais l’écran tactile capacitif, l’Internet mobile et les boutiques d’applications ont changé l’échelle : présentation de l’iPhone en janvier 2007, premier téléphone Android en 2008.',
    probleme: 'Accéder à l’information, se repérer ou mesurer son environnement demandait plusieurs appareils distincts.',
    fonctionnement:
      'Un système sur puce réunit le processeur, la puce graphique et le modem. Autour, des capteurs : GPS, accéléromètre, gyroscope, magnétomètre, caméras, micros. Ces capteurs font du téléphone un instrument de mesure.',
    impact:
      'C’est la base matérielle de la géolocalisation grand public, de la santé connectée et de la science participative. Le cockpit de l’explorateur de 2018 (T-07) et l’application des surfeurs de 2020 (salle III) sont pensés pour ce format.',
    limites: 'Fracture numérique, dépendance, extraction des métaux, durée de vie courte des appareils.',
    lumen: 'Ce petit objet contient un GPS, une boussole, des accéléromètres… C’est un laboratoire de poche que deux défis de la Nuit de l’Info ont mis au service de l’humain.',
    sources: [src('Apple, communiqué du 9 janvier 2007'), src('Open Handset Alliance / Google, 2008')],
  }),
  r.h('2006-2016', {
    code: 'T-03',
    id: 'deep-learning',
    year: '2012',
    title: 'L’apprentissage profond (deep learning)',
    certitude: 'fait-verifie',
    format: 'detaillee',
    visual: 'neural',
    accroche:
      'Les machines ont appris à reconnaître des images en s’entraînant sur des millions d’exemples, plutôt qu’en suivant des règles écrites à la main.',
    contexte:
      'Les réseaux de neurones artificiels existent depuis les années 1950 (perceptron) et 1980 (rétropropagation du gradient). Ils restaient limités par le manque de données et de puissance de calcul.',
    probleme:
      'Décrire « à la main » ce qu’est un chat ou une tumeur sur une image est presque impossible : les règles explicites échouent face à la variété du monde réel.',
    principe:
      'Un réseau de neurones est une fonction mathématique composée de couches. Chaque « neurone » calcule une somme pondérée de ses entrées puis applique une non-linéarité. L’apprentissage ajuste des millions de poids pour réduire l’erreur entre la prédiction et la bonne réponse : c’est la descente de gradient, guidée par la rétropropagation.',
    fonctionnement:
      'Dans un réseau convolutif (CNN), les premières couches détectent des bords, les suivantes des textures, puis des formes et enfin des objets. Le réseau construit lui-même ses représentations.',
    technologies:
      'Cartes graphiques (GPU) détournées pour le calcul parallèle ; grands jeux de données annotés (ImageNet, lancé en 2009 par l’équipe de Fei-Fei Li) ; bibliothèques logicielles libres.',
    acteurs:
      'Alex Krizhevsky, Ilya Sutskever et Geoffrey Hinton (Université de Toronto) pour AlexNet en 2012. Yoshua Bengio, Geoffrey Hinton et Yann LeCun ont reçu le prix Turing 2018. En 2024, le prix Nobel de physique a été attribué à John Hopfield et Geoffrey Hinton pour leurs travaux fondateurs sur les réseaux de neurones artificiels.',
    applications:
      'Reconnaissance d’images et de la parole, traduction, imagerie médicale (salle I), assistance à la conduite, détection de fraude.',
    impact:
      'Un basculement de paradigme : on ne programme plus seulement des instructions, on entraîne des modèles sur des données.',
    avantages: 'Performances inédites sur les tâches perceptives ; une même méthode s’adapte à de nombreux domaines.',
    limites:
      'Il faut énormément de données et d’énergie. Les modèles sont des « boîtes noires » difficiles à expliquer, fragiles face aux cas inhabituels, et peuvent être trompés par des « exemples adverses ».',
    risques:
      'Reproduction des biais présents dans les données (des systèmes de reconnaissance faciale moins fiables selon le genre ou la couleur de peau ont été documentés), surveillance de masse, consentement à l’usage des données.',
    evolution:
      'Les CNN (2012) ont été suivis de l’apprentissage par renforcement profond (AlphaGo bat Lee Sedol 4 à 1 en mars 2016), puis des Transformers (2017, T-05).',
    perspectives: 'Des modèles plus sobres, plus explicables et embarqués dans les objets (T-13).',
    avantApres: {
      avant: '2006 : un ingénieur écrit des règles (« si contour circulaire et couleur orange… »).',
      apres: '2016 : un réseau apprend seul à partir d’un million d’images étiquetées.',
    },
    scene: 'Le Réseau de neurones central s’illumine couche par couche ; une image traverse le réseau et ses caractéristiques apparaissent en motifs lumineux.',
    lumen: 'En 2012, un réseau de neurones a soudain divisé les erreurs de ses concurrents. Approchez-vous : chaque couche que vous voyez apprend à reconnaître un niveau de détail différent.',
    sources: [
      src('Krizhevsky, Sutskever, Hinton, « ImageNet Classification with Deep Convolutional Neural Networks », NeurIPS 2012'),
      src('Deng et al., « ImageNet », CVPR 2009'),
      src('ACM, prix Turing 2018', 'https://amturing.acm.org'),
      src('Fondation Nobel, prix de physique 2024', 'https://www.nobelprize.org/prizes/physics/2024/summary/'),
      src('Silver et al., Nature, 2016 (AlphaGo)'),
    ],
  }),
  r.h('2006-2016', {
    code: 'T-04',
    id: 'cobots-3d',
    year: 'Fin des années 2000',
    title: 'Robots collaboratifs et impression 3D',
    certitude: 'technologie-existante',
    visual: 'robot-arm',
    accroche: 'Le robot sort de sa cage pour travailler à côté de l’humain.',
    contexte: 'Les robots industriels classiques travaillent dans des cages, séparés des humains.',
    probleme: 'Automatiser sans exclure l’opérateur, et fabriquer une pièce unique sans moule ni usine.',
    fonctionnement:
      'Les cobots limitent leur force et détectent les contacts (capteurs de couple), ce qui leur permet de travailler à côté d’un opérateur. L’impression 3D par dépôt de filament fond un plastique couche par couche ; l’expiration de brevets clés vers 2009 et des projets libres comme RepRap l’ont popularisée.',
    impact:
      'Prototypage rapide, prothèses sur mesure (salle I), pièces de rechange produites sur place, ce qui compte en milieu isolé (salle IV).',
    limites: 'Cadence et solidité des pièces imprimées, certification de la sécurité des cobots.',
    lumen: 'Ici, le robot ne remplace pas l’humain : il travaille à côté de lui. C’est l’idée même des robots du défi de 2018.',
    sources: [src('Norme ISO/TS 15066 (2016) sur la sécurité des robots collaboratifs'), src('Projet RepRap (Université de Bath)')],
  }),

  /* ------------------------- 2016–2026 : l'accélération ------------------------- */
  r.h('2016-2026', {
    code: 'T-05',
    id: 'transformers',
    year: '2017 · 2022',
    title: 'Transformers et grands modèles de langage',
    certitude: 'technologie-existante',
    format: 'detaillee',
    visual: 'attention',
    accroche:
      'Des modèles entraînés à prédire le mot suivant sont devenus capables de résumer, de traduire, de programmer et de dialoguer.',
    contexte:
      'Les réseaux récurrents traitaient le texte mot par mot : c’était lent et ils peinaient sur les longues phrases. En 2017, l’article « Attention Is All You Need » propose l’architecture Transformer ; le 30 novembre 2022, ChatGPT est ouvert au public.',
    probleme: 'Comment tenir compte du contexte complet d’un texte, efficacement et en parallèle ?',
    principe:
      'Le mécanisme d’attention calcule, pour chaque mot, l’importance de tous les autres mots de la séquence. Le modèle est pré-entraîné de façon auto-supervisée : il prédit le fragment de texte suivant (le « jeton ») sur d’immenses corpus.',
    fonctionnement:
      'Le texte est découpé en jetons et transformé en vecteurs. Des dizaines de couches d’attention raffinent ces vecteurs. Le modèle produit une probabilité pour chaque jeton possible, puis en choisit un. Une phase d’ajustement, notamment par retours humains, oriente ensuite les réponses vers l’utilité et la sécurité.',
    technologies: 'Milliers de GPU ou d’accélérateurs spécialisés, centres de données, corpus de textes et de code.',
    acteurs: 'Vaswani et al. (Google, 2017) pour l’architecture ; de nombreux laboratoires publics et privés pour les modèles.',
    applications:
      'Assistants conversationnels, aide à la programmation, traduction, synthèse documentaire, accessibilité (description d’images, sous-titrage).',
    impact:
      'Le langage naturel devient une interface avec les machines, avec des transformations rapides dans l’éducation (salle V) et le travail.',
    avantages: 'Polyvalence ; accès facilité à l’information et à la programmation.',
    limites:
      '« Hallucinations » (réponses plausibles mais fausses), connaissances figées à une date, coût énergétique de l’entraînement, compréhension limitée du monde physique.',
    risques:
      'Désinformation, droits d’auteur sur les données d’entraînement, vie privée, biais, dépendance. Le règlement européen sur l’IA (AI Act), entré en vigueur le 1er août 2024, encadre les usages selon leur niveau de risque.',
    evolution: 'Modèles multimodaux (texte, image, son), puis agents capables d’enchaîner des actions avec des outils (T-12).',
    perspectives: 'Fiabilité vérifiable, modèles plus petits embarqués sur l’appareil, contrôle humain renforcé.',
    lecture: 'Lumen lui-même représente ce type d’assistant.',
    avantApres: {
      avant: '2016 : un assistant vocal comprend des commandes fixes (« règle une alarme »).',
      apres: '2026 : un modèle de langage rédige, explique et adapte sa réponse à la question.',
    },
    lumen: 'Je dois beaucoup à cette découverte de 2017 : l’attention. Regardez comment chaque mot d’une phrase « regarde » les autres pour en saisir le sens.',
    sources: [
      src('Vaswani et al., « Attention Is All You Need », NeurIPS 2017', 'https://arxiv.org/abs/1706.03762'),
      src('OpenAI, annonce du 30 novembre 2022'),
      src('Règlement (UE) 2024/1689 (AI Act), Journal officiel de l’UE, 2024', 'https://eur-lex.europa.eu/eli/reg/2024/1689/oj'),
    ],
  }),
  r.h('2016-2026', {
    code: 'T-06',
    id: 'vision-twins',
    year: 'Années 2010–2020',
    title: 'Vision par ordinateur et jumeaux numériques',
    certitude: 'technologie-existante',
    visual: 'twin',
    accroche: 'Un double virtuel qui vit au rythme de son modèle réel.',
    probleme: 'Comprendre une scène en temps réel et tester une décision avant de l’appliquer au monde réel.',
    fonctionnement:
      'La vision par ordinateur segmente une scène (sol, obstacle, personne) et estime les distances en combinant caméras, lidar et apprentissage profond. Un jumeau numérique est une réplique logicielle d’un objet ou d’un système (machine, bâtiment, réseau), alimentée en continu par des capteurs, qui permet de simuler avant d’agir.',
    applications: 'Robots de livraison et d’inspection, maintenance prédictive, gestion des réseaux d’énergie (salle VI).',
    impact: 'On peut anticiper une panne, tester un scénario ou guider un robot sans risque pour le système réel.',
    limites: 'Qualité et coût des capteurs, cybersécurité, fidélité limitée des modèles.',
    lecture: 'Le « tableau de bord » du camp de l’explorateur de la Nuit de l’Info 2018 est un jumeau numérique simplifié de son environnement.',
    lumen: 'Un jumeau numérique, c’est un double virtuel qui vit au rythme de son modèle réel. Le camp de l’explorateur de 2018 en avait déjà besoin.',
    sources: [
      src('NASA, rapports sur les jumeaux numériques des véhicules spatiaux (années 2010)'),
      src('ISO 23247 (2021), cadre de jumeau numérique pour la fabrication'),
    ],
  }),
  r.h('2016-2026', {
    code: 'T-07',
    id: 'ni2018-cockpit',
    year: '6–7 décembre 2018',
    title: 'Nuit de l’Info 2018 — Le cockpit numérique de l’explorateur en conditions extrêmes',
    certitude: 'fait-verifie',
    format: 'detaillee',
    ni: 2018,
    visual: 'cockpit',
    accroche: 'Comment une application peut-elle veiller sur un humain seul, épuisé, dans un désert, sans le distraire de sa survie ?',
    contexte:
      'Le sujet national 2018, « L’assistance numérique d’un explorateur en conditions extrêmes », a été porté par l’explorateur scientifique Stéphane Lévin et le bureau de la Nuit de l’Info. Stéphane Lévin dirige l’I.D.E.E. (Institut des Données de l’Exploration et de l’adaptation en conditions Extrêmes) et mène des expérimentations en conditions extrêmes, liées aux applications satellitaires et aux vols spatiaux de longue durée. Sa première expédition, « Seul dans la Nuit Polaire », a duré 121 jours en solitaire, dont 106 sans soleil et 60 dans l’obscurité totale.',
    probleme:
      'Dans le scénario du sujet, un explorateur vit 121 jours en autonomie totale dans le désert du Namib pendant l’été austral et prépare un raid de quatre jours avec un sac d’environ 70 kg. La chaleur, l’hygrométrie très faible, les serpents et la fatigue extrême peuvent tuer. Comment lui donner les bonnes informations au bon moment, avec un minimum de manipulations ?',
    principe:
      'Une fusion de données combinant capteurs physiologiques (activité, vigilance), capteurs environnementaux (température, hygrométrie, vent) et position GPS. Des seuils et des modèles de risque, comme le coup de chaleur, déclenchent des alertes hiérarchisées. Le sujet insiste sur l’automatisation maximale et l’interopérabilité entre équipements.',
    fonctionnement:
      'Les six modules demandés par le sujet. 1) Cockpit numérique portable : environnement, position, itinéraire, météo en temps réel et prévisions, alertes (orage imminent, présence de serpent). 2) Santé et vigilance : suivi automatique de l’activité, de la conscience et du dynamisme, bilans, transmission au QG « Star Command », télé-assistance vie. 3) Tâches et maintenance : protocoles médicaux et techniques, entretien des panneaux solaires, des éoliennes, des robots et des systèmes de survie. 4) Check-list et planification : paquetage (communication, sécurité, vivres, eau, matériel) et charge des batteries. 5) Robots et drones : QrX16, robot 4x4 tropicalisé qui suit l’explorateur et peut le ramener au camp ou à une hélisurface ; CH2019, petit robot à capteurs qui surveille le camp et détecte les animaux dangereux. 6) Météo et environnement. Dans le récit du sujet, c’est le cockpit qui alerte l’explorateur d’un risque de coup de chaleur et le convainc de reporter son départ.',
    technologies:
      'Application web multiplateforme utilisable sur téléphone ; GPS ; capteurs portés (objets connectés de santé) ; liaison satellite vers le QG ; robots suiveurs et de surveillance ; énergie solaire et éolienne du camp. Le sujet impose une ergonomie lisible même en fatigue extrême.',
    acteurs:
      'Stéphane Lévin et l’I.D.E.E. ; le bureau de la Nuit de l’Info 2018 ; 4 023 participants en 554 équipes, issus de 124 écoles. Des étudiantes et étudiants de l’INSAF ont participé à ces défis.',
    applications:
      'Expéditions scientifiques, travailleurs isolés (secours en montagne, missions polaires), personnes âgées vivant seules, astronautes (salle IV, fiche E-07).',
    impact:
      'Le défi a mis des milliers d’étudiants face à un vrai problème de conception : assister sans submerger. Il illustre la coopération entre un humain, des logiciels et des robots, au cœur de cette salle.',
    avantages: 'Décisions plus sûres, détection précoce des dangers, charge mentale réduite, traçabilité pour le centre de contrôle.',
    limites:
      'Fiabilité des capteurs portés, autonomie des batteries, liaisons satellite intermittentes, risque de « fatigue d’alerte » si le système alerte trop souvent.',
    risques:
      'Confidentialité des données de santé transmises au QG ; dépendance excessive à l’assistance ; qui décide en dernier ressort, l’humain ou l’algorithme ?',
    evolution:
      'Lecture du musée : depuis 2018, les montres connectées mesurent la fréquence cardiaque et parfois l’ECG ; les messageries satellitaires d’urgence sont arrivées sur des smartphones grand public ; des modèles d’IA embarqués détectent des anomalies sans connexion.',
    perspectives:
      'Projection : des assistants qui anticipent (prévision personnalisée du stress thermique), des robots suiveurs autonomes en terrain inconnu, et le même cockpit adapté aux bases lunaires (salle IV, E-07).',
    chiffres: [
      '4 023 participants · 554 équipes · 56 hubs · 124 écoles · 50 défis · 46 partenaires (page officielle de l’édition 2018).',
      'Mission de référence : 121 jours en autonomie totale.',
      'Résultat publié : le Défi de la nuit 2018 a été remporté par l’équipe « Un clavier azerty en vaut 2 » (ECAM Rennes Louis de Broglie). La page officielle ne publie ni 2e ni 3e place, ni le projet lauréat : le musée ne décrit donc pas son contenu.',
    ],
    avantApres: {
      avant: 'Explorateur des années 1990 : carte papier, thermomètre, radio, journal de bord.',
      apres: 'Cockpit de 2018 : un seul écran qui réunit position, météo, état de santé, robots et alertes.',
    },
    scene:
      'Reconstitution conceptuelle du scénario, pas d’un projet d’équipe : un hologramme du cockpit flotte au-dessus de six modules, QrX16 le suit et CH2019 veille sur le camp.',
    lumen: 'Imaginez un explorateur seul pendant 121 jours dans le désert du Namib, avec un robot 4x4 qui le suit et un petit robot qui détecte les serpents autour du camp. Le sujet de 2018 demandait de lui construire un cockpit numérique : santé, météo, position, énergie, alertes. Chaque information affichée peut éviter un danger.',
    lecture: 'Les mises en perspective (évolution depuis 2018, applications aux astronautes) sont des lectures du musée, signalées comme telles.',
    sources: [NI.sujet2018, NI.edition2018],
  }),
  r.h('2016-2026', {
    code: 'T-08',
    id: 'autonomous-robots',
    year: 'Années 2010–2020',
    title: 'Robotique autonome : de la consigne à la décision',
    certitude: 'technologie-existante',
    visual: 'rover',
    accroche: 'Suivre un humain dans le sable, revenir seul au camp : la robotique autonome cherche à le fiabiliser.',
    contexte:
      'QrX16 et CH2019, les robots du défi de 2018, étaient fictifs ; leurs fonctions (suivre, revenir à la base, surveiller) correspondent à des problèmes réels de robotique.',
    probleme: 'Un robot doit se repérer et décider seul quand le réseau, le GPS ou l’opérateur font défaut.',
    fonctionnement:
      'La localisation et cartographie simultanées (SLAM) permet à un robot de construire une carte tout en s’y repérant. La planification de trajectoire évite les obstacles ; l’apprentissage par renforcement améliore les comportements en simulation.',
    applications:
      'Robots d’inspection industrielle, rovers martiens (Perseverance navigue en partie de façon autonome, salle IV), robots agricoles.',
    impact: 'Les robots passent de la simple exécution de consignes à des décisions locales, sous supervision humaine.',
    limites: 'Terrains imprévus, énergie, sûreté de fonctionnement, responsabilité en cas d’accident.',
    lumen: 'Suivre un humain dans le sable, revenir seul au camp : ce que le défi de 2018 confiait à QrX16 est exactement ce que la robotique autonome cherche à fiabiliser.',
    sources: [
      src('Durrant-Whyte et Bailey, « Simultaneous Localization and Mapping », IEEE Robotics & Automation Magazine, 2006'),
      src('NASA JPL, navigation autonome AutoNav de Perseverance'),
    ],
  }),
  r.h('2016-2026', {
    code: 'T-09',
    id: 'edge',
    year: 'Depuis 2014',
    title: 'Informatique en périphérie (edge computing) et objets connectés',
    certitude: 'technologie-existante',
    visual: 'network',
    accroche: 'Quand le réseau disparaît, l’intelligence doit être dans l’objet lui-même.',
    probleme: 'Tout envoyer au cloud coûte en latence, en énergie et suppose une connexion permanente.',
    principe:
      'Traiter les données au plus près des capteurs plutôt que de tout envoyer au cloud, pour réduire la latence, le volume transmis et la dépendance au réseau.',
    impact: 'Des objets capables de décider localement de ce qui mérite d’être transmis.',
    limites: 'Puissance et énergie limitées sur l’appareil, mises à jour de sécurité.',
    lecture:
      'En milieu extrême, c’est vital : dans le désert ou en mer, la connexion est rare et coûteuse. Le cockpit de 2018 et les capteurs des surfeurs de 2020 doivent trier localement ce qu’ils transmettent.',
    lumen: 'Quand le réseau disparaît, l’intelligence doit être dans l’objet lui-même. En 2020, ce sont des surfeurs qui ont servi de capteurs.',
    sources: [src('ETSI, Multi-access Edge Computing (spécifications depuis 2014)')],
  }),
  r.h('2016-2026', {
    code: 'T-10',
    id: 'cybersecurity',
    year: '2017 · 2018',
    title: 'Cybersécurité et protection des données',
    certitude: 'fait-verifie',
    visual: 'lock',
    accroche: 'Une assistance qui peut être piratée devient une menace.',
    contexte:
      'En mai 2017, le rançongiciel WannaCry paralyse des hôpitaux, notamment au Royaume-Uni (NHS). Le 25 mai 2018, le RGPD entre en application dans l’Union européenne.',
    probleme: 'Plus un système assiste les humains (santé, énergie, robots), plus son piratage est dangereux.',
    fonctionnement: 'Chiffrement, authentification forte, mises à jour, segmentation des réseaux, détection d’intrusion.',
    impact: 'La protection des données devient un droit opposable et une obligation de conception.',
    limites: 'Course permanente entre attaquants et défenseurs ; maillons humains (hameçonnage).',
    lumen: 'Une assistance qui peut être piratée devient une menace. La sécurité n’est pas une option.',
    sources: [
      src('National Audit Office (Royaume-Uni), « Investigation: WannaCry cyber attack and the NHS », 2017'),
      src('Règlement (UE) 2016/679 (RGPD)', 'https://eur-lex.europa.eu/eli/reg/2016/679/oj'),
    ],
  }),
  r.h('2016-2026', {
    code: 'T-11',
    id: 'quantum',
    year: '2019 · 2024',
    title: 'Informatique quantique : progrès réels et limites',
    certitude: 'recherche-en-cours',
    visual: 'quantum',
    accroche: 'L’informatique quantique progresse, mais elle n’a pas encore changé votre quotidien.',
    principe:
      'Les qubits exploitent la superposition et l’intrication. Pour certains problèmes (simulation de molécules, factorisation), un ordinateur quantique tolérant aux erreurs pourrait dépasser les machines classiques.',
    probleme: 'Certains calculs restent hors de portée des supercalculateurs classiques.',
    contexte:
      'En 2019, Google revendique avec le processeur Sycamore un calcul hors de portée des supercalculateurs (affirmation discutée). En décembre 2024, la puce Willow montre une correction d’erreurs dont le taux diminue quand on augmente le nombre de qubits.',
    impact: 'Une étape vers des machines fiables, sans application pratique à grande échelle démontrée à ce jour.',
    limites:
      'Les qubits sont très fragiles (décohérence) et demandent un refroidissement proche du zéro absolu ; aucune application pratique à grande échelle n’est démontrée.',
    lumen: 'Prudence : l’informatique quantique progresse, mais elle n’a pas encore changé votre quotidien. Elle reste un pari de la recherche.',
    sources: [src('Arute et al., Nature 574, 2019'), src('Google Quantum AI, Nature, 2024, « Quantum error correction below the surface code threshold »')],
  }),

  /* ------------------ 2026–2036 : les perspectives (projections) ------------------ */
  r.f('2026-2036', {
    code: 'T-12',
    id: 'agents',
    title: 'Assistants numériques autonomes (agents)',
    certitude: 'projection',
    visual: 'agent',
    accroche: 'Un assistant qui ne se contente plus d’alerter, mais propose un plan.',
    contexte: 'Base actuelle : des modèles de langage capables d’utiliser des outils (recherche, calcul, logiciels) et d’enchaîner des étapes.',
    probleme: 'Les tâches complexes demandent d’enchaîner de nombreuses actions, sans perdre le fil ni commettre d’erreur irréversible.',
    applications:
      'Gestion de tâches administratives, assistance aux soignants, supervision de systèmes techniques ; un cockpit d’explorateur qui propose un itinéraire de repli.',
    impact: 'Un gain de temps important, si la fiabilité et le contrôle humain sont garantis.',
    limites:
      'Obstacles : fiabilité sur de longues séquences d’actions, sécurité (actions irréversibles), responsabilité juridique, sobriété énergétique.',
    perspectives: 'Indicateurs à surveiller : taux d’erreur sur des tâches réelles, cadres de certification, part des décisions validées par un humain.',
    lumen: 'Demain, un assistant pourrait non seulement prévenir l’explorateur du danger, mais lui proposer un itinéraire de repli. À condition qu’il sache dire quand il n’est pas sûr.',
  }),
  r.f('2026-2036', {
    code: 'T-13',
    id: 'embedded-ai',
    title: 'IA embarquée et cobots de service',
    certitude: 'projection',
    visual: 'companion',
    accroche: 'Des modèles compacts qui tournent dans l’objet, sans dépendre du réseau.',
    contexte: 'Base actuelle : des puces spécialisées à faible consommation exécutent déjà des modèles compacts sur téléphones et capteurs.',
    probleme: 'Rendre l’assistance disponible partout, y compris hors connexion, avec une énergie limitée.',
    applications: 'Prothèses intelligentes (salle I), robots d’aide à domicile, capteurs environnementaux autonomes (salle III).',
    impact: 'Moins de données envoyées, plus de confidentialité, des réactions plus rapides.',
    limites: 'Obstacles : énergie, coût, acceptabilité sociale, maintenance.',
    lumen: 'L’intelligence qui tient dans une puce de quelques milliwatts : c’est la condition pour assister là où le réseau n’arrive pas.',
  }),
  r.f('2026-2036', {
    code: 'T-14',
    id: 'natural-interfaces',
    title: 'Interfaces naturelles homme-machine',
    certitude: 'projection',
    visual: 'headset',
    accroche: 'Parler, regarder, montrer : l’interface s’efface.',
    contexte:
      'Base actuelle : commande vocale, suivi du regard, réalité augmentée ; interfaces cerveau-machine en essais cliniques chez des patients paralysés (salle I).',
    probleme: 'Les écrans et claviers sont inadaptés en mouvement, en situation de handicap ou en urgence.',
    applications: 'Accessibilité, aide aux opérateurs sur le terrain, consignes en réalité augmentée pour la maintenance.',
    impact: 'Une technologie utilisable par davantage de personnes, dans davantage de situations.',
    limites: 'Obstacles : invasivité des interfaces neuronales, sécurité des données neuronales, coût.',
    lumen: 'Une bonne interface, c’est celle qu’on oublie. Mais une interface qui lit le cerveau doit être la mieux protégée de toutes.',
  }),
  r.f('2026-2036', {
    code: 'T-18',
    id: 'frugal-ai',
    title: 'Vers une IA sobre et vérifiable',
    certitude: 'projection',
    visual: 'leaf',
    accroche: 'Mesurer l’énergie d’une réponse autant que sa justesse.',
    contexte:
      'Base actuelle : la consommation électrique des centres de données est suivie par l’Agence internationale de l’énergie ; la distillation et la quantification permettent déjà de réduire fortement la taille des modèles.',
    probleme: 'Les gains de performance de l’IA se sont souvent payés en énergie, en eau et en matériel.',
    applications: 'Modèles spécialisés plus petits, calcul déplacé vers les heures de production renouvelable, évaluations publiques de l’efficacité.',
    impact: 'Une IA dont l’empreinte devient un critère de conception, au même titre que la précision.',
    limites: 'Obstacles : effet rebond (plus d’usages compensent les gains), mesures encore peu standardisées.',
    perspectives: 'Indicateurs à surveiller : énergie par requête publiée, part des calculs alimentés par des énergies bas carbone.',
    lumen: 'Une réponse brillante qui coûte trop d’énergie n’est pas une bonne réponse. L’IA de demain devra aussi être sobre.',
    sources: [src('Agence internationale de l’énergie, « Energy and AI », 2025', 'https://www.iea.org')],
  }),

  /* ------------------ 2036–2046 : les visions (scénarios 2046) ------------------ */
  r.f('2036-2046', {
    code: 'T-15',
    id: 'human-ai',
    title: 'La coopération humain-IA',
    certitude: 'scenario-2046',
    visual: 'handshake',
    accroche: 'L’IA prépare, vérifie et explique ; l’humain fixe les objectifs et tranche.',
    probleme: 'Éviter à la fois la défiance envers les machines et la dépendance aveugle.',
    contexte:
      'Vision : des équipes mixtes où les explorateurs, soignants et ingénieurs disposent d’un « copilote » qui connaît leurs limites physiologiques.',
    impact: 'Des décisions mieux informées, avec une responsabilité humaine clairement identifiée.',
    limites: 'Ce qui doit être vrai : IA explicables, données protégées, compétences humaines entretenues pour éviter la dépendance.',
    lumen: 'En 2046, la bonne question n’est plus « que sait faire la machine ? », mais « comment décidons-nous ensemble ? »',
  }),
  r.f('2036-2046', {
    code: 'T-16',
    id: 'large-twins',
    title: 'Jumeaux numériques à grande échelle et architectures réactives',
    certitude: 'scenario-2046',
    visual: 'city',
    accroche: 'Des villes et des réseaux simulés en continu.',
    probleme: 'Piloter des systèmes complexes (énergie, transports, eau) sans attendre la crise.',
    contexte: 'Vision : des réseaux d’énergie simulés en continu (salle VI) ; des bâtiments qui adaptent lumière, ventilation et chaleur à leurs occupants.',
    impact: 'Des infrastructures qui anticipent plutôt que de réagir.',
    limites: 'Obstacles : coût des capteurs, vie privée, consommation énergétique du numérique lui-même.',
    lumen: 'Simuler une ville entière avant de la modifier : c’est le jumeau numérique de 2018 devenu urbain.',
  }),
  r.f('2036-2046', {
    code: 'T-17',
    id: 'assist-robots',
    title: 'Robots d’assistance avancés',
    certitude: 'scenario-2046',
    visual: 'robot',
    accroche: 'Les descendants imaginés de QrX16 et de CH2019.',
    probleme: 'Accompagner des humains dans des milieux dangereux, isolés ou fragiles.',
    contexte:
      'Vision : les héritiers de QrX16 accompagnent secouristes, explorateurs polaires et astronautes ; ceux de CH2019 veillent sur les camps, les fermes et les habitats lunaires.',
    impact: 'Moins d’exposition au danger pour les humains, plus d’autonomie pour les personnes fragiles.',
    limites: 'Obstacles : autonomie énergétique, robustesse, cadre juridique, maintien de la décision humaine.',
    lumen: 'Les robots imaginés en 2018 pour une nuit de code ont peut-être des descendants bien réels. C’est en tout cas l’un des futurs possibles.',
  }),
  r.f('2036-2046', {
    code: 'T-19',
    id: 'digital-commons',
    title: 'Des communs numériques ouverts',
    certitude: 'scenario-2046',
    visual: 'library',
    accroche: 'Des modèles, des données et des logiciels partagés comme une infrastructure publique.',
    probleme: 'Éviter que les capacités numériques essentielles soient concentrées entre quelques acteurs.',
    contexte: 'Vision : des modèles et jeux de données ouverts, documentés et audités, maintenus par des consortiums publics et académiques.',
    impact: 'Des étudiants, des associations et des collectivités capables d’innover comme pendant une Nuit de l’Info, mais à grande échelle.',
    limites: 'Ce qui doit être vrai : financement durable, gouvernance claire, sécurité des modèles ouverts.',
    lumen: 'Les grandes innovations de ce musée ont souvent commencé par du partage : un code ouvert, une donnée publique, une nuit de travail en équipe.',
  }),
]

export const TECHNOLOGY_BEFORE_AFTER: BeforeAfter = {
  roomId: 'technology',
  before: { year: '2006', text: 'Un ingénieur écrit des règles à la main ; l’ordinateur reste au bureau.' },
  after: { year: '2026', text: 'Des modèles apprennent à partir de données, dialoguent en langage naturel et assistent sur le terrain.' },
  vision: { year: '2046', text: 'Scénario : des copilotes sobres et explicables, qui aident l’humain à décider sans décider à sa place.' },
  source: src('Fiches T-03, T-05 et T-07 de ce musée'),
}
