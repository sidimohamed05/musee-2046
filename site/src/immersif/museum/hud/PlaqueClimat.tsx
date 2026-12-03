// Plaque « Climat de l'aile » : la Sentinelle de l'aile où se trouve le visiteur,
// en petit et discret, en haut à gauche de l'écran (seulement dans une aile).
// - le niveau, écrit en toutes lettres (jamais la couleur seule) ;
// - le nombre de visiteurs et le taux de remplissage ;
// - « Simuler un dépassement » : déclenche une panne simulée dans cette aile ;
//   Lumen propose alors l'aile la plus calme (voir CerveauLumen3D).
//
// La plaque n'est pas une zone « aria-live » : le nombre de visiteurs change
// chaque seconde, ce serait trop bavard. C'est la bulle de Lumen qui annonce l'alerte.
import { SLUGS } from '../../../contenu/ailes'
import type { Niveau } from '../../../iot/indicateurs'
import { etatDuMusee } from '../../../iot/musee'
import { useMusee } from '../../../iot/MuseeContext'
import { SALLES } from '../../../mascotte/useCerveauLumen'
import { capacite, nombreVisiteurs } from '../../../mascotte/textes'
import { evenementsLumen } from '../journey/evenementsLumen'
import type { RoomId } from '../../../contenu/donnees/types'

// Le niveau en toutes lettres, avec un petit symbole (forme différente pour chaque niveau)
const NIVEAUX: Record<Niveau, { texte: string; symbole: string; couleur: string }> = {
  normal: { texte: 'Normal', symbole: '●', couleur: 'text-[#86c99a]' },
  attention: { texte: 'Attention', symbole: '▲', couleur: 'text-[#f2a65a]' },
  alerte: { texte: 'Alerte', symbole: '■', couleur: 'text-[#f08a80]' },
}

export function PlaqueClimat({ roomId }: { roomId: RoomId }) {
  const { musee, simulerDepassement } = useMusee()
  const slug = SLUGS[roomId]
  const salle = SALLES.find((s) => s.id === slug)
  const etat = musee.salles[slug]?.etat
  if (!salle || !etat) return null

  // Le résumé de cette aile (mêmes calculs que la Sentinelle de la visite accessible)
  const [resume] = etatDuMusee([salle], { [slug]: etat })
  const niveau = NIVEAUX[resume.niveau]
  const panneEnCours = Boolean(etat.incident)

  function simuler() {
    simulerDepassement(slug)
    // Lumen est prévenu : il répondra avec l'aile la plus calme
    evenementsLumen.signaler({ type: 'depassement-simule', idSalle: slug })
  }

  return (
    <section
      aria-labelledby="plaque-climat-titre"
      className={`pointer-events-auto w-[15.5rem] border-l bg-[#070a10]/70 px-4 py-3 backdrop-blur-sm ${
        resume.niveau === 'normal' ? 'border-[#c9a35a]/60' : 'border-[#f2a65a]'
      }`}
    >
      <h2 id="plaque-climat-titre" className="font-museum-ui text-[0.56rem] tracking-[0.34em] text-[#8f9bad] uppercase">
        Climat de l’aile {salle.nom}
      </h2>
      <p className="mt-1.5 font-museum-serif text-[1.05rem] text-[#eef3f9]">
        <span aria-hidden="true" className={`mr-2 text-[0.7rem] ${niveau.couleur}`}>
          {niveau.symbole}
        </span>
        Niveau : {niveau.texte}
      </p>
      <p className="mt-0.5 font-museum-ui text-[0.62rem] leading-relaxed tracking-[0.08em] text-[#aeb9c7]">
        {nombreVisiteurs(resume.visiteurs)} · {capacite(resume.tauxRemplissage)}
      </p>
      <button
        type="button"
        onClick={simuler}
        disabled={panneEnCours}
        className="museum-link mt-2 font-museum-ui text-[0.58rem] tracking-[0.24em] uppercase disabled:cursor-not-allowed disabled:opacity-60"
      >
        {panneEnCours ? 'Dépassement en cours…' : 'Simuler un dépassement'}
      </button>
    </section>
  )
}
