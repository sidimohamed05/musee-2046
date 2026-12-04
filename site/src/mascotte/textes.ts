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
// Le numéro-ième conseil du Mode Clippy, avec sa réplique parlée (« clippy-1 » à « clippy-5 »)
export function phraseClippy(numero: number): { texte: string; voix: string[] } {
  const i = numero % PHRASES_CLIPPY.length
  return { texte: PHRASES_CLIPPY[i], voix: [`clippy-${i + 1}`] }
}

// --- Aile saturée ou en alerte ---
// On donne aussi le taux de remplissage : 54 visiteurs dans une petite aile,
// c'est plus chargé que 67 dans une grande.
export function texteSalleSaturee(nom: string, visiteurs: number, taux: number): string {
  return `L’aile ${nom} est saturée (${nombreVisiteurs(visiteurs)}, ${capacite(taux)}).`
}
export function texteSalleEnAlerte(nom: string): string {
  return `L’aile ${nom} est en alerte.`
}
export const TEXTE_CO2_VENTILATION = 'Le CO₂ est trop haut : la ventilation renforcée est en marche.'
export const TEXTE_CO2 = 'Le CO₂ est trop haut.'
export function texteSalleCalme(nom: string, visiteurs: number, taux: number): string {
  return `L’aile ${nom} est bien plus calme : ${nombreVisiteurs(visiteurs)}, ${capacite(taux)}.`
}
// Quand aucune autre aile n'est vraiment calme
export function texteSalleMoinsChargee(nom: string, visiteurs: number, taux: number): string {
  return `Tout le musée est chargé ce soir. L’aile ${nom} l’est un peu moins : ${nombreVisiteurs(visiteurs)}, ${capacite(taux)}.`
}
export function actionAllerEnSalle(nom: string): string {
  return `Aller dans l’aile ${nom}`
}
// Dans le musée 3D : on y va en navette
export function actionNavette(nom: string): string {
  return `Prendre la navette vers l’aile ${nom}`
}

// --- Musée 3D ---
export function texteInviteFiche(titre: string): string {
  return `« ${titre} » vous intrigue ? Appuyez sur Entrée pour découvrir sa fiche.`
}
export const TEXTE_PERDU =
  'Vous cherchez votre chemin ? Appuyez sur T pour la navette : elle vous dépose devant l’aile de votre choix. En 2046, on ne se perd plus que par plaisir.'
export const TEXTE_PASSEPORT_COMPLET =
  'Les six ailes sont visitées : votre passeport est complet ! Peu de voyageurs du temps en font autant en une seule nuit.'
export const ACTION_BILAN = 'Voir le bilan de ma visite'

// --- Erreur 404 ---
export function texteSalleIntrouvable(nomPropose: string): string {
  return `Cette salle n’existe pas… même en 2046. Vouliez-vous dire l’aile ${nomPropose} ?`
}
export const TEXTE_ADRESSE_INCONNUE =
  'Cette porte ne mène nulle part. Mes capteurs ne trouvent aucune salle de ce nom.'
export const ACTION_TOUTES_LES_SALLES = 'Voir toutes les salles'

// --- Inactivité ---
export const TEXTE_ASTUCE_FLECHES = 'Astuce : les flèches ← → du clavier font avancer la visite.'

// Anecdotes (mode Bavarde, quand on reste un moment dans une aile), 3 par aile.
// Les faits réels sont exacts ; les anecdotes du futur commencent toujours par
// « Anecdote de 20xx », comme les scénarios du musée.
export const ANECDOTES: Record<string, string[]> = {
  medecine: [
    'CRISPR a été repéré en observant comment des bactéries se défendent contre les virus. Merci, les bactéries.',
    'Le prix Nobel de médecine 2023 a récompensé Katalin Karikó et Drew Weissman pour une découverte sur l’ARN messager publiée en 2005. Dix-huit ans de patience.',
    'Anecdote de 2041 : à l’hôpital intelligent, la fonction la plus demandée par les patients était… un bouton pour couper les notifications.',
  ],
  technologie: [
    'Le premier iPhone, en 2007, ne savait pas copier-coller. La fonction est arrivée deux ans plus tard.',
    'En 2012, le réseau de neurones AlexNet a gagné le concours de reconnaissance d’images ImageNet avec une large avance. On date souvent de là l’essor de l’apprentissage profond.',
    'Anecdote de 2039 : le premier assistant numérique vraiment apprécié avait appris une phrase difficile : « je ne sais pas ».',
  ],
  environnement: [
    'Un flotteur Argo descend jusqu’à 2 000 mètres de profondeur, puis remonte environ tous les dix jours pour envoyer ses mesures par satellite.',
    'La directive européenne sur les eaux de baignade date du 15 février 2006. Elle surveille l’eau pendant la saison balnéaire, alors que les surfeurs, eux, sont à l’eau toute l’année.',
    'Anecdote de 2044 : la première balise de surfeur à donner l’alerte avant tout le monde a été surnommée « Vigie ». Elle a gardé le nom.',
  ],
  espace: [
    'Le 21 décembre 2015, le premier étage d’une fusée Falcon 9 s’est posé debout après un lancement en orbite. Les fusées ont appris à rentrer à la maison.',
    'Le miroir du télescope James Webb mesure 6,5 m et se compose de 18 hexagones recouverts d’or. Un peu comme moi, mais en plus grand.',
    'Anecdote de 2043 : la première tomate de la base lunaire a été partagée en douze morceaux. Personne n’a osé dire qu’elle manquait de sel.',
  ],
  societe: [
    'Wikipédia en français a dépassé le million d’articles en septembre 2010, tous écrits par des bénévoles.',
    'La Nuit de l’Info existe depuis 2007 : des étudiants y relèvent des défis du coucher au lever du soleil. Je connais bien les horaires de nuit.',
    'Anecdote de 2038 : le premier cours « Apprendre à douter » commençait par une question : « Êtes-vous sûr d’être inscrit ? »',
  ],
  energie: [
    'En décembre 2022, une expérience du Lawrence Livermore a produit plus d’énergie de fusion que les lasers n’en avaient apporté au combustible. La capsule était plus petite qu’un grain de poivre.',
    'Le prix Nobel de chimie 2019 a récompensé John Goodenough, Stanley Whittingham et Akira Yoshino pour la batterie lithium-ion, celle de nos téléphones.',
    'Anecdote de 2042 : dans le quartier autonome, les habitants consultent la météo du soleil comme d’autres la météo du week-end.',
  ],
}

// --- Fin de la visite guidée ---
export function texteFinVisite(total: number): string {
  return `Bravo : ${total} fiches, de 2006 à 2046 ! Quarante ans parcourus sans voyager dans le temps.`
}
export function actionFinVisiteSalle(nom: string): string {
  return `Finir dans l’aile ${nom}, la plus calme`
}
export const ACTION_RETOUR_HALL = 'Retourner au Hall'

// --- « Simuler un dépassement » ---
export const TEXTE_DEPASSEMENT =
  'Panne simulée : afflux de visiteurs et ventilation coupée. Une fois réparée, la Sentinelle lance la ventilation renforcée. Regardez le CO₂ redescendre, et le journal dans les détails techniques.'

// --- Versions parlées génériques ---
// Quand un message affiché contient des chiffres ou un titre qui changent
// (nombre de visiteurs, nom d'une fiche…), Lumen dit à voix haute une phrase
// générique, enregistrée une fois pour toutes. Le texte complet reste affiché.
export const PAROLE_AILE_SATUREE = 'Cette aile est saturée.'
export const PAROLE_AILE_EN_ALERTE = 'Cette aile est en alerte.'
export const PAROLE_AILE_CALME = 'Une autre aile est bien plus calme : mon bouton vous y emmène.'
export const PAROLE_AILE_MOINS_CHARGEE = 'Tout le musée est chargé ce soir. Une aile l’est un peu moins : mon bouton vous y emmène.'
export const PAROLE_FIN_VISITE = 'Bravo, la visite guidée est terminée ! Quarante ans parcourus sans voyager dans le temps.'
export const PAROLE_INVITE_FICHE = 'Cette fiche vous intrigue ? Appuyez sur Entrée pour la découvrir.'
export const PAROLE_ASTUCE_FLECHES = 'Astuce : les flèches gauche et droite du clavier font avancer la visite.'
