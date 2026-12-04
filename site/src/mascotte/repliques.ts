// Le registre des répliques parlées de Lumen : chaque réplique a un identifiant
// stable (« bienvenue », « aile-saturee », « accueil-1 »…) et le texte que Piper
// doit lire à voix haute.
//
// Ce fichier n'est PAS chargé par le site : il sert au script qui fabrique les
// fichiers audio (scripts/generer-voix.mjs) et aux tests. Le site, lui, lit
// seulement le manifeste public/voix/lumen/manifeste.json.
//
// Pour ajouter une réplique parlée : l'ajouter ici, donner son identifiant au
// message (champ « voix »), puis lancer « npm run voix ». Seules les répliques
// nouvelles ou modifiées sont régénérées.
import { repliques3D } from '../immersif/museum/lumen/script'
import { ailes } from '../contenu/ailes'
import { empreinte } from './empreinte'
import * as T from './textes'

export type Replique = { id: string; texte: string }

// La voix choisie : Piper, modèle « upmc » (qualité medium), locuteur « pierre » (numéro 1).
// Licence CC BY-SA 4.0 : il faut créditer la voix (README et page À propos).
export const VOIX_PIPER = {
  nom: 'Piper, voix fr_FR-upmc-medium, locuteur « pierre »',
  licence: 'CC BY-SA 4.0',
  locuteur: 1,
  lenteur: 1.08, // un peu plus lent que la normale : Lumen est posé
}

// L'empreinte d'une réplique dépend de son texte ET des réglages de la voix :
// changer de voix (ou de lenteur) régénère tous les fichiers
export function empreinteReplique(texte: string): string {
  return empreinte(`${VOIX_PIPER.nom}|${VOIX_PIPER.locuteur}|${VOIX_PIPER.lenteur}|${texte}`)
}

// Chiffres romains des ailes (« l’aile I ») → nombres, pour la voix
const ROMAINS: Record<string, string> = { I: 'un', II: 'deux', III: 'trois', IV: 'quatre', V: 'cinq', VI: 'six' }

// Améliore la prononciation de quelques termes (Piper lit le texte tel quel)
export function pourLaVoix(texte: string): string {
  return texte
    .replace(/QrX16/g, 'Q R X seize')
    .replace(/CH2019/g, 'C H deux-mille-dix-neuf')
    .replace(/\bN2I\b/g, 'Nuit de l’Info')
    .replace(/CO₂/g, 'C O deux')
    .replace(/\b(aile|Aile) (VI|IV|V|III|II|I)\b/g, (_, mot: string, r: string) => `${mot} ${ROMAINS[r]}`)
    .replace(/(\d)[\s  ](\d{3})\b/g, '$1$2') // « 2 000 » → « 2000 »
    .replace(/(\d) m(?!\p{L})/gu, '$1 mètres') // « 6,5 m » → « 6,5 mètres » (mais pas « 2000 mètres »)
    .replace(/(\d)–(\d)/g, '$1 à $2') // « 2006–2016 » → « 2006 à 2016 »
    .replace(/[←→]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

// Les répliques de la visite accessible (et du cerveau de Lumen, commun aux deux visites)
function repliquesDuSite(): Replique[] {
  return [
    { id: 'bienvenue', texte: T.TEXTE_BIENVENUE },
    ...T.PHRASES_CLIPPY.map((texte, i) => ({ id: `clippy-${i + 1}`, texte })),
    // 404 : une réplique par aile proposée, et l'adresse inconnue
    ...ailes.map((aile) => ({ id: `introuvable-${aile.slug}`, texte: T.texteSalleIntrouvable(aile.nomCourt) })),
    { id: 'adresse-inconnue', texte: T.TEXTE_ADRESSE_INCONNUE },
    // Aile saturée : versions génériques, sans chiffres
    { id: 'aile-saturee', texte: T.PAROLE_AILE_SATUREE },
    { id: 'aile-en-alerte', texte: T.PAROLE_AILE_EN_ALERTE },
    { id: 'co2-ventilation', texte: T.TEXTE_CO2_VENTILATION },
    { id: 'co2', texte: T.TEXTE_CO2 },
    { id: 'aile-calme', texte: T.PAROLE_AILE_CALME },
    { id: 'aile-moins-chargee', texte: T.PAROLE_AILE_MOINS_CHARGEE },
    { id: 'depassement', texte: T.TEXTE_DEPASSEMENT },
    { id: 'visite-terminee', texte: T.PAROLE_FIN_VISITE },
    { id: 'astuce-fleches', texte: T.PAROLE_ASTUCE_FLECHES },
    // Les anecdotes du mode Bavarde (mêmes identifiants que les messages)
    ...Object.entries(T.ANECDOTES).flatMap(([idSalle, liste]) =>
      liste.map((texte, i) => ({ id: `anecdote-${idSalle}-${i}`, texte })),
    ),
    // Musée 3D, situations du cerveau de Lumen
    { id: 'invite-fiche', texte: T.PAROLE_INVITE_FICHE },
    { id: 'perdu', texte: T.TEXTE_PERDU },
    { id: 'passeport-complet', texte: T.TEXTE_PASSEPORT_COMPLET },
  ]
}

// Tout le registre, avec le texte prêt à être lu par Piper
export function registre(): Replique[] {
  return [...repliquesDuSite(), ...repliques3D()].map((r) => ({ id: r.id, texte: pourLaVoix(r.texte) }))
}
