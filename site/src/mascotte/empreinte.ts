// Empreinte d'un texte : un court code qui change dès que le texte change.
// Sert à savoir si le fichier audio d'une réplique est encore à jour
// (voir scripts/generer-voix.mjs et le manifeste public/voix/lumen/manifeste.json).
//
// Algorithme « cyrb53 » (domaine public) : deux petits calculs de hachage menés
// en parallèle. Ce n'est pas de la cryptographie, juste un détecteur de changement.
export function empreinte(texte: string): string {
  let h1 = 0xdeadbeef
  let h2 = 0x41c6ce57
  for (let i = 0; i < texte.length; i++) {
    const code = texte.charCodeAt(i)
    h1 = Math.imul(h1 ^ code, 2654435761)
    h2 = Math.imul(h2 ^ code, 1597334677)
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909)
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909)
  // 53 bits → écrits en base 16 (ex. « 1f3a9c0b2d4e5 »)
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16).padStart(14, '0')
}
