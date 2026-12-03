// Dessin de Lumen, le veilleur de nuit du musée : un petit robot projecteur
// de 2046, rond comme une lanterne, avec un grand œil-objectif qui éclaire les œuvres.
// Dessin 100 % fait maison en SVG (aucune image externe).
//
// Le dessin est décoratif (aria-hidden) : c'est le TEXTE de la bulle
// qui porte l'information, jamais la couleur seule.
import './lumen.css'

// Les 4 états visuels de Lumen
export type EtatLumen = 'calme' | 'parle' | 'attention' | 'silence'

// Couleur de la lumière selon l'état (tout le dessin utilise « currentColor »)
const couleurs: Record<EtatLumen, string> = {
  calme: 'text-or', // or calme
  parle: 'text-or', // même couleur, mais lumière plus vive (voir les opacités)
  attention: 'text-ambre', // il signale un problème
  silence: 'text-ivoire-doux', // éteint
}

// Intensité du halo, du faisceau et de l'iris selon l'état
const intensites: Record<EtatLumen, { halo: number; faisceau: number; iris: number }> = {
  calme: { halo: 0.35, faisceau: 0.25, iris: 0.6 },
  parle: { halo: 0.8, faisceau: 0.45, iris: 1 },
  attention: { halo: 0.8, faisceau: 0.4, iris: 1 },
  silence: { halo: 0, faisceau: 0, iris: 0.15 },
}

type Props = {
  etat: EtatLumen
  className?: string
}

function Lumen({ etat, className = '' }: Props) {
  const intensite = intensites[etat]

  return (
    <svg
      viewBox="0 0 120 140"
      aria-hidden="true"
      focusable="false"
      className={`lumen lumen-${etat} ${couleurs[etat]} ${className}`}
    >
      <defs>
        {/* Halo : lumière ronde qui s'efface vers l'extérieur */}
        <radialGradient id="lumen-degrade-halo">
          <stop offset="0%" stopColor="currentColor" stopOpacity="0.55" />
          <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
        </radialGradient>
        {/* Faisceau : cône de lumière qui descend vers les œuvres */}
        <linearGradient id="lumen-degrade-faisceau" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="currentColor" stopOpacity="0.7" />
          <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
        {/* La paupière ne dépasse pas du rond de l'œil */}
        <clipPath id="lumen-forme-oeil">
          <circle cx="60" cy="46" r="13" />
        </clipPath>
      </defs>

      {/* Faisceau de projecteur (immobile, sous le corps) */}
      <path
        className="lumen-faisceau"
        d="M52 76 L68 76 L100 140 L20 140 Z"
        fill="url(#lumen-degrade-faisceau)"
        opacity={intensite.faisceau}
      />

      {/* Tout le corps flotte doucement */}
      <g className="lumen-flotte">
        {/* Halo derrière le corps */}
        <circle className="lumen-halo" cx="60" cy="48" r="46" fill="url(#lumen-degrade-halo)" opacity={intensite.halo} />

        {/* Antenne, avec une petite lumière « électrique » de 2046 */}
        <line x1="60" y1="22" x2="60" y2="12" stroke="currentColor" strokeWidth="1.5" />
        <circle cx="60" cy="9" r="2.5" className="fill-electrique" />

        {/* Ailerons de stabilisation, de chaque côté */}
        <path d="M35 52 Q24 56 22 68" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        <path d="M85 52 Q96 56 98 68" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />

        {/* Corps : une lanterne ronde, sombre, cerclée de lumière */}
        <rect x="34" y="22" width="52" height="52" rx="26" className="fill-surface-haute" stroke="currentColor" strokeWidth="1.5" />
        {/* Ligne d'équateur, comme sur une vieille lanterne de veilleur */}
        <path d="M37 60 Q60 68 83 60" fill="none" stroke="currentColor" strokeWidth="1" opacity="0.45" />

        {/* L'œil-objectif */}
        <circle cx="60" cy="46" r="13" className="fill-nuit" stroke="currentColor" strokeWidth="1.5" />
        <circle className="lumen-iris" cx="60" cy="46" r="9" fill="currentColor" opacity={intensite.iris} />
        <circle cx="60" cy="46" r="3.5" className="fill-ivoire" opacity={etat === 'silence' ? 0.2 : 0.95} />
        <circle cx="64.5" cy="41.5" r="1.8" className="fill-ivoire" opacity="0.8" />

        {/* Paupière : se ferme pour cligner, et reste fermée en silence */}
        <g clipPath="url(#lumen-forme-oeil)">
          <rect className="lumen-paupiere fill-surface-haute" x="46" y="33" width="28" height="26" />
        </g>
        {/* Trait de paupière fermée (visible seulement quand il dort) */}
        {etat === 'silence' && (
          <path d="M49 47 Q60 53 71 47" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        )}

        {/* Émetteur de lumière, sous le corps */}
        <path d="M52 73 H68 L65 78 H55 Z" fill="currentColor" opacity="0.8" />
      </g>
    </svg>
  )
}

export default Lumen
