// Données du musée : les salles thématiques et leurs inventions.
// Tout le contenu du site vient de ce fichier : pour ajouter une invention,
// il suffit d'ajouter un objet dans le tableau "inventions" d'une salle.

// Description d'une invention exposée dans le musée
export type Invention = {
  nom: string
  annee: number // entre 2006 et 2046
  auteur: string // inventeur, inventrice ou collectif
  description: string // description courte
  impact: string // pourquoi elle a changé le monde
  imaginee: boolean // true = invention imaginée pour le futur (pas encore réelle)
}

// Description d'une salle du musée
export type Salle = {
  id: string // utilisé dans l'adresse : /salles/energie
  nom: string
  icone: string // petit emoji décoratif (caché aux lecteurs d'écran)
  description: string
  inventions: Invention[]
}

export const salles: Salle[] = [
  {
    id: 'energie',
    nom: 'Énergie',
    icone: '⚡',
    description:
      "Comment l'humanité a appris à produire une énergie propre et abondante.",
    inventions: [
      {
        nom: 'Cellules solaires en pérovskite',
        annee: 2009,
        auteur: 'Tsutomu Miyasaka et son équipe (Japon)',
        description:
          'Un nouveau matériau, la pérovskite, utilisé pour transformer la lumière du soleil en électricité.',
        impact:
          'Moins chères et plus légères que le silicium, elles ont ouvert la voie à des panneaux solaires partout.',
        imaginee: false,
      },
      {
        nom: 'Ignition de la fusion nucléaire',
        annee: 2022,
        auteur: 'Lawrence Livermore National Laboratory (États-Unis)',
        description:
          "Pour la première fois, une réaction de fusion a produit plus d'énergie que celle reçue par le combustible.",
        impact:
          "La preuve qu'on peut reproduire sur Terre l'énergie des étoiles, sans gaz à effet de serre.",
        imaginee: false,
      },
      {
        nom: 'Batterie au sel de mer recyclable',
        annee: 2037,
        auteur: 'Collectif international Mer & Énergie',
        description:
          "Une batterie fabriquée à partir de sel marin, sans métaux rares, recyclable à 100 %.",
        impact:
          "Stocker l'électricité solaire et éolienne est devenu possible partout, même dans les pays sans mines.",
        imaginee: true,
      },
    ],
  },
  {
    id: 'sante',
    nom: 'Santé',
    icone: '🧬',
    description: 'Les découvertes qui ont permis de mieux soigner et de vivre plus longtemps.',
    inventions: [
      {
        nom: 'Ciseaux génétiques CRISPR-Cas9',
        annee: 2012,
        auteur: 'Emmanuelle Charpentier et Jennifer Doudna',
        description:
          "Un outil qui permet de couper et modifier l'ADN de façon précise, comme un traitement de texte.",
        impact:
          'Il a ouvert la voie à des traitements de maladies génétiques. Prix Nobel de chimie 2020.',
        imaginee: false,
      },
      {
        nom: 'Vaccins à ARN messager',
        annee: 2020,
        auteur: 'Katalin Karikó, Drew Weissman et de nombreux laboratoires',
        description:
          'Des vaccins qui donnent à nos cellules la « recette » pour apprendre à se défendre.',
        impact:
          'Mis au point en moins d’un an contre la COVID-19, ils ont sauvé des millions de vies.',
        imaginee: false,
      },
      {
        nom: 'Patch de diagnostic universel',
        annee: 2041,
        auteur: 'Réseau mondial des hôpitaux ouverts',
        description:
          'Un petit patch posé sur la peau qui détecte des centaines de maladies en quelques minutes.',
        impact:
          'Un diagnostic fiable et gratuit, accessible même loin de tout hôpital.',
        imaginee: true,
      },
    ],
  },
  {
    id: 'espace',
    nom: 'Espace',
    icone: '🚀',
    description: "Les pas de géant de l'humanité vers les étoiles.",
    inventions: [
      {
        nom: 'Atterrissage d’une fusée réutilisable',
        annee: 2015,
        auteur: 'SpaceX (États-Unis)',
        description:
          'Le premier étage d’une fusée Falcon 9 revient se poser droit après avoir envoyé des satellites.',
        impact:
          'Réutiliser les fusées a fortement baissé le prix des voyages vers l’espace.',
        imaginee: false,
      },
      {
        nom: 'Télescope spatial James Webb',
        annee: 2021,
        auteur: 'NASA, ESA (Europe) et CSA (Canada)',
        description:
          'Le plus grand télescope jamais envoyé dans l’espace, capable de voir la lumière infrarouge.',
        impact:
          'Il observe les toutes premières galaxies et l’atmosphère de planètes lointaines.',
        imaginee: false,
      },
      {
        nom: 'Serre lunaire autonome',
        annee: 2044,
        auteur: 'Agences spatiales unies',
        description:
          'Une serre installée sur la Lune qui fait pousser des légumes avec de l’eau tirée de la glace lunaire.',
        impact:
          'Les techniques inventées pour la Lune aident aussi à cultiver dans les déserts sur Terre.',
        imaginee: true,
      },
    ],
  },
  {
    id: 'numerique',
    nom: 'Numérique',
    icone: '💻',
    description: 'Les outils numériques qui ont transformé notre façon de vivre et de communiquer.',
    inventions: [
      {
        nom: 'Smartphone à écran tactile grand public',
        annee: 2007,
        auteur: 'Apple, puis toute l’industrie',
        description:
          'Un téléphone avec un grand écran tactile, Internet et des applications.',
        impact:
          'Des milliards de personnes ont eu accès à Internet, souvent pour la première fois.',
        imaginee: false,
      },
      {
        nom: 'AlphaFold : prédire la forme des protéines',
        annee: 2020,
        auteur: 'DeepMind (Royaume-Uni)',
        description:
          'Une intelligence artificielle qui devine la forme 3D d’une protéine à partir de sa composition.',
        impact:
          'Un travail qui prenait des années se fait en quelques minutes : la recherche médicale accélère.',
        imaginee: false,
      },
      {
        nom: 'Traducteur universel en langue des signes',
        annee: 2033,
        auteur: 'Collectif open source Mains Libres',
        description:
          'Des lunettes qui traduisent en direct la parole en langue des signes, et inversement.',
        impact:
          'Les personnes sourdes et entendantes peuvent enfin se parler sans barrière.',
        imaginee: true,
      },
    ],
  },
]

// Cherche une salle à partir de son id (renvoie undefined si elle n'existe pas)
export function trouverSalle(id: string | undefined): Salle | undefined {
  return salles.find((salle) => salle.id === id)
}
