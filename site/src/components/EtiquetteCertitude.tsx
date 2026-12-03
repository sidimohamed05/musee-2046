import { LIBELLE_CERTITUDE, type Fiche } from '../contenu/fiches'

// Le niveau de certitude d'une fiche, écrit en toutes lettres dans un cadre :
// « Fait historique vérifié », « Projection scientifique »…
// La couleur (or pour l'histoire, électrique pour l'avenir) ne fait que doubler le texte.
function EtiquetteCertitude({ fiche }: { fiche: Fiche }) {
  const style = fiche.isProjection ? 'border-electrique/60 text-electrique' : 'border-ivoire-doux/40 text-ivoire-doux'
  return <p className={`surtitre border px-2 py-1 ${style}`}>{LIBELLE_CERTITUDE[fiche.certitude]}</p>
}

export default EtiquetteCertitude
