import type { ReactNode } from 'react'
import { ArrowLeft, ArrowRight, ExternalLink } from 'lucide-react'
import { Link, useParams } from 'react-router'
import EtiquetteCertitude from '../components/EtiquetteCertitude'
import { adresseFiche, fichesVoisines, trouverFiche, type Fiche } from '../contenu/fiches'
import NonTrouve from './NonTrouve'

// Page /salles/:aile/:fiche : une fiche complète.
// Les six rubriques du musée 3D (Aperçu, Fonctionnement, Impact, Limites,
// Perspectives, Sources) sont ici des sections visibles les unes sous les autres,
// avec un titre h2 chacune : pas d'onglets cachés, tout se lit au clavier et
// au lecteur d'écran. Les textes de rubriques suivent ceux du panneau 3D.

// Un paragraphe de rubrique avec son petit titre (rien si le texte est vide)
function Paragraphe({ titre, texte }: { titre: string; texte?: string }) {
  if (!texte) return null
  return (
    <div>
      <h3 className="surtitre text-or">{titre}</h3>
      <p className="mt-2 leading-relaxed">{texte}</p>
    </div>
  )
}

// Phrase affichée quand une rubrique n'a aucun texte
function Absent({ children }: { children: ReactNode }) {
  return <p className="text-ivoire-doux">{children}</p>
}

// Une des six rubriques : une section avec son titre h2 (et une ancre pour le sommaire)
function Rubrique({ id, titre, children }: { id: string; titre: string; children: ReactNode }) {
  return (
    <section aria-labelledby={`titre-${id}`} id={id} className="scroll-mt-8 border-t border-or/30 pt-8">
      <h2 id={`titre-${id}`} className="text-3xl sm:text-4xl">
        {titre}
      </h2>
      <div className="mt-6 space-y-6">{children}</div>
    </section>
  )
}

// Les six rubriques, dans l'ordre du musée 3D
const SOMMAIRE = [
  { id: 'apercu', titre: 'Aperçu' },
  { id: 'fonctionnement', titre: 'Fonctionnement' },
  { id: 'impact', titre: 'Impact' },
  { id: 'limites', titre: 'Limites' },
  { id: 'perspectives', titre: 'Perspectives' },
  { id: 'sources', titre: 'Sources' },
]

// Lien vers la fiche précédente ou suivante de l'aile
function LienVoisin({ fiche, sens }: { fiche?: Fiche; sens: 'precedente' | 'suivante' }) {
  // Pas de voisine (début ou fin de l'aile) : une case vide garde la mise en page
  if (!fiche) return <div />
  const Fleche = sens === 'precedente' ? ArrowLeft : ArrowRight
  return (
    <Link
      to={adresseFiche(fiche)}
      className={`group flex flex-col gap-2 border border-or/40 p-5 transition-colors hover:border-or hover:bg-surface ${
        sens === 'suivante' ? 'items-end text-right' : ''
      }`}
    >
      <span className="surtitre inline-flex items-center gap-2 text-or">
        {sens === 'precedente' && <Fleche aria-hidden="true" className="h-4 w-4" strokeWidth={1.5} />}
        {sens === 'precedente' ? 'Fiche précédente' : 'Fiche suivante'}
        {sens === 'suivante' && <Fleche aria-hidden="true" className="h-4 w-4" strokeWidth={1.5} />}
      </span>
      <span className="leading-snug text-ivoire underline-offset-4 group-hover:underline">{fiche.title}</span>
    </Link>
  )
}

function DetailFiche() {
  const { aile: slugAile, fiche: slugFiche } = useParams()
  const fiche = trouverFiche(slugAile, slugFiche)

  // Fiche inconnue : page 404
  if (!fiche) {
    return <NonTrouve />
  }

  const { aile } = fiche
  const avenir = fiche.isProjection
  const { precedente, suivante } = fichesVoisines(fiche)
  const sources = fiche.references ?? []
  // Ce que la fiche raconte : l'histoire, ou un horizon d'avenir
  const horizon = !avenir ? 'Histoire vérifiée' : fiche.period === '2026-2036' ? 'Horizon 2036' : 'Horizon 2046'

  return (
    <>
      <title>{`${fiche.title} – Aile ${aile.numero} – Musée des réussites de l’Humanité`}</title>

      {/* Une colonne étroite : des lignes courtes se lisent mieux */}
      <div className="conteneur">
        <div className="mx-auto max-w-3xl">
          {/* Fil d'Ariane : où se trouve cette fiche dans le musée */}
          <nav aria-label="Fil d’Ariane" className="mt-8 text-sm text-ivoire-doux">
            <ol className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <li>
                <Link to="/salles" className="underline-offset-4 hover:text-ivoire hover:underline">
                  Les salles
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li>
                <Link to={`/salles/${aile.slug}`} className="underline-offset-4 hover:text-ivoire hover:underline">
                  Aile {aile.numero} · {aile.nomCourt}
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li aria-current="page" className="text-ivoire">
                {fiche.code}
              </li>
            </ol>
          </nav>

          {/* En-tête de la fiche */}
          <header className="projecteur pt-12 pb-10">
            <p className={`surtitre ${avenir ? 'text-electrique' : 'text-or'}`}>
              {horizon} · Aile {aile.numero} · {fiche.code}
            </p>
            <h1 className="mt-5 text-4xl leading-tight sm:text-5xl">{fiche.title}</h1>
            <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3">
              <p className="font-serif text-2xl text-ivoire">{fiche.yearLabel}</p>
              <EtiquetteCertitude fiche={fiche} />
              {fiche.nuitInfo && (
                <p className="surtitre border border-electrique/60 px-2 py-1 text-electrique">
                  Innovation · Nuit de l’Info {fiche.nuitInfo}
                </p>
              )}
            </div>
            {avenir && (
              <p className="mt-6 border-l border-electrique/70 pl-4 leading-relaxed text-ivoire">
                Avenir possible, pas un fait établi. Cette fiche est imaginée à partir des recherches actuelles.
              </p>
            )}
            <p className="mt-8 font-serif text-2xl leading-snug text-ivoire">{fiche.summary}</p>
          </header>

          {/* Sommaire : des liens vers les six rubriques de la page */}
          <nav aria-label="Rubriques de la fiche" className="mb-12">
            <ul className="flex flex-wrap gap-x-6 gap-y-3">
              {SOMMAIRE.map((rubrique) => (
                <li key={rubrique.id}>
                  <a
                    href={`#${rubrique.id}`}
                    className="surtitre inline-block py-1 text-ivoire-doux underline-offset-4 hover:text-ivoire hover:underline"
                  >
                    {rubrique.titre}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <div className="space-y-14">
            <Rubrique id="apercu" titre="Aperçu">
              <Paragraphe titre={avenir ? 'Base scientifique actuelle' : 'Contexte'} texte={fiche.contexte} />
              <Paragraphe titre={avenir ? 'Le défi à relever' : 'Problème initial'} texte={fiche.problemAddressed} />
              {fiche.chiffresCles && fiche.chiffresCles.length > 0 && (
                <div>
                  <h3 className="surtitre text-or">Chiffres clés</h3>
                  <ul className="mt-2 list-disc space-y-1 pl-5 leading-relaxed">
                    {fiche.chiffresCles.map((chiffre) => (
                      <li key={chiffre}>{chiffre}</li>
                    ))}
                  </ul>
                </div>
              )}
            </Rubrique>

            <Rubrique id="fonctionnement" titre="Fonctionnement">
              <Paragraphe titre="Principe scientifique" texte={fiche.principe} />
              <Paragraphe titre="Fonctionnement" texte={fiche.howItWorks} />
              <Paragraphe titre="Technologies utilisées ou envisagées" texte={fiche.technologies} />
              <Paragraphe titre="Acteurs" texte={fiche.acteurs} />
              {!fiche.principe && !fiche.howItWorks && !fiche.technologies && !fiche.acteurs && (
                <Absent>Non documenté dans les sources consultées.</Absent>
              )}
            </Rubrique>

            <Rubrique id="impact" titre="Impact">
              <Paragraphe titre="Applications" texte={fiche.applications} />
              <Paragraphe titre={avenir ? 'Impact possible' : 'Impact'} texte={fiche.impact} />
              <Paragraphe titre="Avantages" texte={fiche.avantages} />
              <Paragraphe titre="Pourquoi c’est important" texte={fiche.importance} />
              {fiche.avantApres && (
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="border-l border-or/60 pl-4">
                    <h3 className="surtitre text-or">Avant</h3>
                    <p className="mt-2 leading-relaxed">{fiche.avantApres.avant}</p>
                  </div>
                  <div className="border-l border-electrique/70 pl-4">
                    <h3 className="surtitre text-electrique">Après</h3>
                    <p className="mt-2 leading-relaxed">{fiche.avantApres.apres}</p>
                  </div>
                </div>
              )}
            </Rubrique>

            <Rubrique id="limites" titre="Limites">
              <Paragraphe titre={avenir ? 'Obstacles et conditions' : 'Limites'} texte={fiche.limitations} />
              <Paragraphe titre="Risques et enjeux éthiques" texte={fiche.risques} />
              {!fiche.limitations && !fiche.risques && <Absent>Non documenté dans les sources consultées.</Absent>}
            </Rubrique>

            <Rubrique id="perspectives" titre="Perspectives">
              <Paragraphe titre="Évolution" texte={fiche.evolution} />
              <Paragraphe titre="Perspectives jusqu’en 2046" texte={fiche.perspectives} />
              {fiche.lectureDuMusee && (
                <div className="border-l border-electrique/70 pl-4">
                  <h3 className="surtitre text-electrique">Lecture du musée</h3>
                  <p className="mt-2 leading-relaxed">{fiche.lectureDuMusee}</p>
                </div>
              )}
              {!fiche.evolution && !fiche.perspectives && !fiche.lectureDuMusee && (
                <Absent>
                  {avenir
                    ? 'Cette fiche est elle-même une perspective : voir la rubrique Limites pour les conditions de sa réalisation.'
                    : 'Non documenté dans les sources consultées.'}
                </Absent>
              )}
            </Rubrique>

            <Rubrique id="sources" titre="Sources">
              {avenir && (
                <p className="leading-relaxed text-ivoire-doux">
                  Cette fiche décrit un avenir possible. Les références éventuelles décrivent les recherches actuelles dont
                  elle s’inspire ; elles ne confirment pas le scénario.
                </p>
              )}
              {sources.length === 0 ? (
                <Absent>Pas de référence externe : cette vision est un scénario du musée.</Absent>
              ) : (
                <ul className="space-y-3 leading-relaxed">
                  {sources.map((source) => (
                    <li key={source.label} className="border-l border-or/40 pl-4">
                      {source.url ? (
                        <a
                          href={source.url}
                          target="_blank"
                          rel="noreferrer"
                          className="underline decoration-or underline-offset-4 hover:text-or"
                        >
                          {source.label}
                          <ExternalLink aria-hidden="true" className="ml-1.5 inline h-3.5 w-3.5 align-baseline" strokeWidth={1.5} />
                          <span className="sr-only"> (s’ouvre dans un nouvel onglet)</span>
                        </a>
                      ) : (
                        source.label
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </Rubrique>
          </div>

          {/* Navigation dans l'aile : fiche précédente / suivante */}
          <nav aria-label={`Autres fiches de l’aile ${aile.numero}`} className="mt-20 grid gap-4 sm:grid-cols-2">
            <LienVoisin fiche={precedente} sens="precedente" />
            <LienVoisin fiche={suivante} sens="suivante" />
          </nav>
          <p className="mt-8 text-center">
            <Link
              to={`/salles/${aile.slug}`}
              className="inline-flex items-center gap-2 text-sm text-ivoire-doux underline-offset-4 hover:text-ivoire hover:underline"
            >
              <ArrowLeft aria-hidden="true" className="h-4 w-4" strokeWidth={1.5} />
              Retour à l’aile {aile.numero} · {aile.nom}
            </Link>
          </p>
        </div>
      </div>
    </>
  )
}

export default DetailFiche
