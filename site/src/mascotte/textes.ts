// Tous les textes de Lumen, au même endroit.
// Ton : poli, phrases courtes, une pointe d'humour venu de 2046.
// Pour changer ce que dit Lumen, c'est ici (et seulement ici).

// « 56 % de sa capacité » (taux 0,56 → 56 %)
export function capacite(taux: number): string {
  return `${Math.round(taux * 100)} % de sa capacité`
}

// « 1 visiteur », « 12 visiteurs »
export function nombreVisiteurs(n: number): string {
  return n <= 1 ? `${n} visiteur` : `${n} visiteurs`
}

// --- Bienvenue (1re visite) ---
export const TEXTE_BIENVENUE = 'Bonsoir, je suis Lumen, veilleur de nuit du musée. Je reste discret, promis.'
export const ACTION_BIENVENUE = 'Commencer la visite'

// --- Mode Clippy (volontairement pénible, voir MascotteProvider) ---
export const PHRASES_CLIPPY = [
  'Il semble que vous regardiez un musée. Voulez-vous de l’aide pour regarder ?',
  'Astuce : pour lire un texte, commencez par la gauche.',
  'Vous n’avez pas bougé depuis 20 secondes. Tout va bien ?',
  'Saviez-vous que je peux aussi vous interrompre pendant que vous lisez ?',
  'Conseil de 2046 : clignez des yeux de temps en temps.',
]

// --- Salle saturée ou en alerte ---
// On donne aussi le taux de remplissage : 54 visiteurs dans une petite salle,
// c'est plus chargé que 67 dans une grande.
export function texteSalleSaturee(nom: string, visiteurs: number, taux: number): string {
  return `La salle ${nom} est saturée (${nombreVisiteurs(visiteurs)}, ${capacite(taux)}).`
}
export function texteSalleEnAlerte(nom: string): string {
  return `La salle ${nom} est en alerte.`
}
export const TEXTE_CO2_VENTILATION = 'Le CO₂ est trop haut : la ventilation renforcée est en marche.'
export const TEXTE_CO2 = 'Le CO₂ est trop haut.'
export function texteSalleCalme(nom: string, visiteurs: number, taux: number): string {
  return `La salle ${nom} est bien plus calme : ${nombreVisiteurs(visiteurs)}, ${capacite(taux)}.`
}
// Quand aucune autre salle n'est vraiment calme
export function texteSalleMoinsChargee(nom: string, visiteurs: number, taux: number): string {
  return `Tout le musée est chargé ce soir. La salle ${nom} l’est un peu moins : ${nombreVisiteurs(visiteurs)}, ${capacite(taux)}.`
}
export function actionAllerEnSalle(nom: string): string {
  return `Aller en salle ${nom}`
}

// --- Erreur 404 ---
export function texteSalleIntrouvable(nomPropose: string): string {
  return `Cette salle n’existe pas… même en 2046. Vouliez-vous dire la salle ${nomPropose} ?`
}
export const TEXTE_ADRESSE_INCONNUE =
  'Cette porte ne mène nulle part. Mes capteurs ne trouvent aucune salle de ce nom.'
export const ACTION_TOUTES_LES_SALLES = 'Voir toutes les salles'

// --- Inactivité ---
export const TEXTE_ASTUCE_FLECHES = 'Astuce : les flèches ← → du clavier font avancer la visite.'

// Anecdotes (mode Bavarde, quand on reste un moment dans une salle).
// Les inventions marquées « imaginée » dans le musée ont des anecdotes imaginées, elles aussi.
export const ANECDOTES: Record<string, string[]> = {
  energie: [
    'La pérovskite doit son nom au minéralogiste russe Lev Perovski. En 2046, on dit simplement « la vitre qui produit du courant ».',
    'En 2022, la capsule de la fusion nucléaire était plus petite qu’un grain de poivre. Les grandes idées tiennent dans peu de place.',
    'Anecdote de 2037 : les premières batteries au sel de mer ont été testées dans des phares. Les gardiens trouvaient qu’elles sentaient les vacances.',
  ],
  sante: [
    'CRISPR a été découvert en observant comment des bactéries se défendent contre les virus. Merci, les bactéries.',
    'Katalin Karikó a travaillé des dizaines d’années sur l’ARN messager, souvent sans soutien. Prix Nobel en 2023 : la patience paie.',
    'Anecdote de 2041 : le patch de diagnostic a d’abord été testé sur des astronautes. Ils l’appelaient « le timbre qui sait tout ».',
  ],
  espace: [
    'Le premier étage d’une Falcon 9 s’est posé debout pour la première fois en décembre 2015. Les fusées ont appris à rentrer à la maison.',
    'Le miroir du télescope James Webb mesure 6,5 m et se compose de 18 hexagones recouverts d’or. Un peu comme moi, mais en plus grand.',
    'Anecdote de 2044 : la première tomate de la serre lunaire a été partagée en 12 morceaux. Personne n’a osé dire qu’elle manquait de sel.',
  ],
  numerique: [
    'Le premier smartphone tactile grand public, en 2007, ne savait pas faire copier-coller. Ça viendra deux ans plus tard.',
    'AlphaFold a prédit la forme de plus de 200 millions de protéines. Mon record personnel : 12 œuvres, mais très bien éclairées.',
    'Anecdote de 2033 : le premier mot traduit par les lunettes Mains Libres était « merci ». Une bonne façon de commencer.',
  ],
}

// --- Fin de la visite guidée ---
export function texteFinVisite(total: number): string {
  return `Bravo : ${total} œuvres, de 2006 à 2046 ! Quarante ans parcourus sans voyager dans le temps.`
}
export function actionFinVisiteSalle(nom: string): string {
  return `Finir en salle ${nom}, la plus calme`
}
export const ACTION_RETOUR_HALL = 'Retourner au Hall'

// --- « Simuler un dépassement » ---
export const TEXTE_DEPASSEMENT =
  'Panne simulée : afflux de visiteurs et ventilation coupée. Une fois réparée, la Sentinelle lance la ventilation renforcée. Regardez le CO₂ redescendre, et le journal dans les détails techniques.'
