// Composant d'affichage de la Sentinelle (jumeau numérique de l'objet connecté).
// Il ne calcule rien lui-même : les données viennent du hook useSentinelle
// (qui les lit dans le store global du musée, voir MuseeProvider.tsx),
// et les niveaux des fonctions de indicateurs.ts et musee.ts.
//
// Organisation :
// - une « plaque technique » compacte, toujours visible (état, 4 valeurs,
//   bandeau d'alerte, boutons) ;
// - un panneau « Voir les détails techniques », fermé par défaut, avec tout
//   le reste (identité complète, état de l'objet, seuils, actions, courbes, journal).
import { useRef, useState, useSyncExternalStore } from 'react'
import {
  Battery,
  ChevronDown,
  CircleCheck,
  Clock,
  DoorOpen,
  Droplets,
  Fan,
  Info,
  OctagonAlert,
  Pause,
  Play,
  Snowflake,
  Thermometer,
  TriangleAlert,
  Users,
  Wifi,
  WifiOff,
  Wind,
  Zap,
  type LucideIcon,
} from 'lucide-react'
import {
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  Tooltip,
  type ChartData,
  type ChartOptions,
} from 'chart.js'
import { Line } from 'react-chartjs-2'
import type { Salle } from '../data/salles'
import { configDe, type ConfigSalle } from './config'
import {
  formaterNombre,
  indicateursPour,
  messageProbleme,
  niveauxDe,
  SEUILS,
  texteSeuils,
  type CleMesure,
  type Indicateur,
  type Niveau,
} from './indicateurs'
import type { Evenement, Gravite } from './journal'
import { ACTIONS, formaterHeure, type Actions, type CleAction, type EtatSentinelle } from './simulateur'
import { niveauSalle } from './musee'
import { useSentinelle, type Point } from './useSentinelle'
import { useMascotte } from '../mascotte/MascotteContext'

// Chart.js ne charge que les morceaux qu'on lui demande : ici, des courbes simples.
ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Tooltip, Legend)

// Couleurs des courbes, vérifiées avec un outil de validation de palette
// (lisibles sur fond sombre, et distinguables par les personnes daltoniennes).
const COULEUR_CO2 = '#7d8cff' // accent électrique : donnée en direct
const COULEUR_VISITEURS = '#c0953f' // or (un peu plus foncé que l'or des titres, pour les courbes)
const COULEUR_SEUIL = '#e5534b' // rouge du seuil d'alerte
const COULEUR_TEXTE = '#b8ae9c' // ivoire doux
const COULEUR_GRILLE = 'rgba(242, 234, 216, 0.08)'
ChartJS.defaults.font.family = '"IBM Plex Mono", ui-monospace, monospace'

// Apparence de chaque niveau : une icône ET un texte, jamais la couleur seule.
const stylesNiveau: Record<Niveau, { Icone: LucideIcon; texte: string; couleur: string; carte: string }> = {
  normal: { Icone: CircleCheck, texte: 'Normal', couleur: 'text-vert', carte: 'border-or/20' },
  attention: { Icone: TriangleAlert, texte: 'Attention', couleur: 'text-ambre', carte: 'border-ambre bg-fond-ambre' },
  alerte: { Icone: OctagonAlert, texte: 'Alerte', couleur: 'text-rouge', carte: 'border-rouge bg-fond-rouge' },
}

// Icône de chaque mesure
const iconesMesures: Record<CleMesure, LucideIcon> = {
  temperature: Thermometer,
  humidite: Droplets,
  co2: Wind,
  visiteurs: Users,
}

// Icône de chaque action automatique
const iconesActions: Record<CleAction, LucideIcon> = {
  ventilation: Fan,
  entreeRegulee: DoorOpen,
  climatisation: Snowflake,
}

// Apparence des événements du journal
const stylesGravite: Record<Gravite, { Icone: LucideIcon; couleur: string }> = {
  info: { Icone: Info, couleur: 'text-ivoire-doux' },
  attention: { Icone: TriangleAlert, couleur: 'text-ambre' },
  alerte: { Icone: OctagonAlert, couleur: 'text-rouge' },
}

// Taille et finesse communes à toutes les petites icônes
const icone = { className: 'h-4 w-4 shrink-0', strokeWidth: 1.5, 'aria-hidden': true } as const

// --- Préférence « réduire les animations » --------------------------------------

const requeteMouvement = '(prefers-reduced-motion: reduce)'

// Prévient React quand la préférence change dans le système
function ecouterMouvement(prevenir: () => void) {
  const media = window.matchMedia(requeteMouvement)
  media.addEventListener('change', prevenir)
  return () => media.removeEventListener('change', prevenir)
}

// Renvoie true si la personne a demandé moins d'animations
function usePrefereMoinsDAnimations(): boolean {
  return useSyncExternalStore(ecouterMouvement, () => window.matchMedia(requeteMouvement).matches)
}

// --- Résumé texte des courbes (pour les lecteurs d'écran) ------------------------

// Dit si une valeur monte, descend ou reste stable sur les 10 dernières minutes
function tendance(points: Point[], cle: 'co2' | 'visiteurs'): string {
  if (points.length < 2) return 'stable'
  const actuel = points[points.length - 1][cle]
  const avant = points[Math.max(0, points.length - 11)][cle]
  const ecart = actuel - avant
  const seuil = cle === 'co2' ? 20 : 3 // en dessous, on considère que c'est stable
  if (ecart > seuil) return 'en hausse'
  if (ecart < -seuil) return 'en baisse'
  return 'stable'
}

function resumerCourbe(points: Point[]): string {
  if (points.length === 0) return 'Aucune mesure pour le moment.'
  const co2 = points.map((p) => p.co2)
  const visiteurs = points.map((p) => p.visiteurs)
  const dernier = points[points.length - 1]
  return (
    `De ${formaterHeure(points[0].minute)} à ${formaterHeure(dernier.minute)} : ` +
    `le CO₂ a varié entre ${formaterNombre(Math.min(...co2), 0)} et ${formaterNombre(Math.max(...co2), 0)} ppm ` +
    `(actuellement ${formaterNombre(dernier.co2, 0)} ppm, ${tendance(points, 'co2')} ; ` +
    `seuil d’alerte : ${formaterNombre(SEUILS.co2.alerte, 0)} ppm). ` +
    `Le nombre de visiteurs a varié entre ${Math.min(...visiteurs)} et ${Math.max(...visiteurs)} ` +
    `(actuellement ${dernier.visiteurs}, ${tendance(points, 'visiteurs')}).`
  )
}

// --- Petits composants -------------------------------------------------------------

// Pastille de niveau : icône + texte (+ un préfixe facultatif, ex. « État : »)
function PastilleNiveau({ niveau, prefixe = '' }: { niveau: Niveau; prefixe?: string }) {
  const { Icone, texte, couleur } = stylesNiveau[niveau]
  return (
    <span className={`inline-flex items-center gap-1.5 text-sm font-medium ${couleur}`}>
      <Icone {...icone} />
      {prefixe}
      {texte}
    </span>
  )
}

// Une valeur en direct : nom, valeur en grand (mono) et niveau
function ValeurEnDirect({ indicateur, valeur, niveau }: { indicateur: Indicateur; valeur: number; niveau: Niveau }) {
  const IconeMesure = iconesMesures[indicateur.cle]
  return (
    <li className={`border p-4 ${stylesNiveau[niveau].carte}`}>
      <p className="flex items-center gap-2 text-sm text-ivoire-doux">
        <IconeMesure {...icone} className="h-4 w-4 text-or" />
        {indicateur.nom}
      </p>
      <p className="mt-2 font-mono text-3xl text-ivoire tabular-nums">
        {formaterNombre(valeur, indicateur.decimales)}
        <span className="ml-1.5 text-sm text-ivoire-doux">{indicateur.unite}</span>
      </p>
      <p className="mt-2">
        <PastilleNiveau niveau={niveau} />
      </p>
    </li>
  )
}

// Phrase qui résume les actions en cours, pour le bandeau
function texteActionsEnCours(actions: Actions): string {
  const actives = (Object.keys(ACTIONS) as CleAction[]).filter((cle) => actions[cle])
  if (actives.length === 0) return 'Aucune action automatique en cours.'
  return actives.map((cle) => `${ACTIONS[cle].nom} activée.`).join(' ')
}

// Bandeau d'alerte.
// role="alert" : le lecteur d'écran lit son contenu dès qu'il CHANGE.
// On n'y met donc que des phrases stables (pas les valeurs qui bougent
// chaque seconde) : il n'est annoncé qu'au début d'une alerte ou quand
// la situation change (nouvelle alerte, action qui démarre…).
function BandeauAlerte({
  etat,
  config,
  enAlerte,
  visible,
  onAcquitter,
}: {
  etat: EtatSentinelle
  config: ConfigSalle
  enAlerte: Indicateur[]
  visible: boolean
  onAcquitter: () => void
}) {
  return (
    <div className={visible ? 'mt-5 border border-rouge bg-fond-rouge p-4' : ''}>
      {/* La zone role="alert" existe toujours (vide si pas d'alerte),
          pour que son remplissage soit bien annoncé. */}
      <div role="alert">
        {visible && (
          <>
            <p className="flex items-center gap-2 font-serif text-xl text-rouge">
              <OctagonAlert aria-hidden="true" className="h-5 w-5" strokeWidth={1.5} />
              Alerte dans la salle
            </p>
            <ul className="mt-2 list-disc space-y-1 pl-5">
              {enAlerte.map((indicateur) => (
                <li key={indicateur.cle}>{messageProbleme(indicateur.cle, etat.mesures[indicateur.cle], config)}.</li>
              ))}
            </ul>
            {etat.incident && (
              <p className="mt-2">Incident simulé en cours : afflux massif et ventilation en panne.</p>
            )}
            <p className="mt-2 font-medium">{texteActionsEnCours(etat.actions)}</p>
          </>
        )}
      </div>

      {/* Les valeurs actuelles et le bouton sont HORS de la zone role="alert" :
          ils changent ou se lisent sans déclencher d'annonce. */}
      {visible && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <p className="font-mono text-sm text-ivoire-doux">
            {enAlerte
              .map((i) => `${i.nom} ${formaterNombre(etat.mesures[i.cle], i.decimales)} ${i.unite}`)
              .join(' · ')}
          </p>
          <button
            type="button"
            onClick={onAcquitter}
            className="border border-ivoire/60 px-4 py-2 text-sm text-ivoire transition-colors hover:bg-ivoire hover:text-nuit"
          >
            Acquitter
          </button>
        </div>
      )}
    </div>
  )
}

// Tableau des seuils de la salle
function TableauSeuils({ indicateurs, config }: { indicateurs: Indicateur[]; config: ConfigSalle }) {
  return (
    <div className="mt-3 overflow-x-auto">
      <table className="w-full text-left text-sm">
        <caption className="sr-only">Seuils d’attention et d’alerte de chaque mesure</caption>
        <thead className="surtitre text-or">
          <tr className="border-b border-or/30">
            <th scope="col" className="py-2 pr-4 font-normal">Mesure</th>
            <th scope="col" className="py-2 pr-4 font-normal">Cible</th>
            <th scope="col" className="py-2 pr-4 font-normal">Attention</th>
            <th scope="col" className="py-2 font-normal">Alerte</th>
          </tr>
        </thead>
        <tbody>
          {indicateurs.map((indicateur) => {
            const seuils = texteSeuils(indicateur, config)
            return (
              <tr key={indicateur.cle} className="border-b border-or/10">
                <th scope="row" className="py-2 pr-4 font-normal">{indicateur.nom}</th>
                <td className="py-2 pr-4 font-mono text-ivoire-doux">{seuils.cible ?? '—'}</td>
                <td className="py-2 pr-4 font-mono text-ivoire-doux">{seuils.attention}</td>
                <td className="py-2 font-mono text-ivoire-doux">{seuils.alerte}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

// Liste des actions automatiques et de leur état
function ListeActions({ actions }: { actions: Actions }) {
  return (
    <ul className="mt-3 grid gap-3 md:grid-cols-3">
      {(Object.keys(ACTIONS) as CleAction[]).map((cle) => {
        const active = actions[cle]
        const IconeAction = iconesActions[cle]
        return (
          <li key={cle} className={`border p-4 ${active ? 'border-electrique' : 'border-or/20'}`}>
            <p className="flex items-center gap-2">
              <IconeAction {...icone} className="h-4 w-4 text-or" />
              {ACTIONS[cle].nom}
            </p>
            <p className={`mt-1 text-sm font-medium ${active ? 'text-electrique' : 'text-ivoire-doux'}`}>
              {active ? 'Active' : 'Inactive'}
            </p>
            <p className="mt-2 text-sm text-ivoire-doux">{ACTIONS[cle].description}</p>
          </li>
        )
      })}
    </ul>
  )
}

// Journal des 10 derniers événements (le plus récent en haut)
function Journal({ evenements }: { evenements: Evenement[] }) {
  if (evenements.length === 0) {
    return <p className="mt-3 text-sm text-ivoire-doux">Aucun événement pour le moment.</p>
  }
  return (
    <ol className="mt-3 space-y-2 text-sm">
      {evenements.map((evenement, i) => {
        const { Icone, couleur } = stylesGravite[evenement.gravite]
        return (
          // La clé combine l'heure, le message et la position (deux événements
          // peuvent avoir lieu à la même minute)
          <li key={`${evenement.minute}-${evenement.message}-${i}`} className="flex gap-3">
            <span className="w-16 shrink-0 font-mono text-ivoire-doux tabular-nums">
              {formaterHeure(evenement.minute)}
            </span>
            <span className={`flex gap-2 ${couleur}`}>
              <Icone {...icone} className="mt-0.5 h-4 w-4 shrink-0" />
              {evenement.message}
            </span>
          </li>
        )
      })}
    </ol>
  )
}

// Une petite courbe avec UN seul axe vertical (on ne mélange pas deux unités
// sur le même graphique : c'est plus facile à lire).
function MiniCourbe({
  donnees,
  min,
  suggestionMax,
  legende,
}: {
  donnees: ChartData<'line'>
  min: number
  suggestionMax?: number
  legende: boolean
}) {
  const moinsDAnimations = usePrefereMoinsDAnimations()

  const options: ChartOptions<'line'> = {
    responsive: true,
    maintainAspectRatio: false,
    // Animations coupées si la personne a demandé moins de mouvement
    animation: moinsDAnimations ? false : { duration: 300 },
    interaction: { mode: 'index', intersect: false },
    plugins: { legend: { display: legende, labels: { color: COULEUR_TEXTE, boxHeight: 2 } } },
    scales: {
      x: { ticks: { color: COULEUR_TEXTE, maxTicksLimit: 6 }, grid: { color: COULEUR_GRILLE } },
      y: {
        min,
        suggestedMax: suggestionMax,
        ticks: { color: COULEUR_TEXTE, precision: 0 },
        grid: { color: COULEUR_GRILLE },
      },
    },
  }

  return (
    <div className="h-44" aria-hidden="true">
      <Line data={donnees} options={options} />
    </div>
  )
}

// Les deux courbes des 60 dernières minutes, et leur résumé en texte
function Courbes({ historique }: { historique: Point[] }) {
  const heures = historique.map((p) => formaterHeure(p.minute))

  const donneesCo2: ChartData<'line'> = {
    labels: heures,
    datasets: [
      {
        label: 'CO₂ (ppm)',
        data: historique.map((p) => Math.round(p.co2)),
        borderColor: COULEUR_CO2,
        backgroundColor: COULEUR_CO2,
        borderWidth: 2,
        pointRadius: 0,
      },
      {
        // Ligne horizontale : la même valeur à chaque minute
        label: `Seuil d’alerte (${formaterNombre(SEUILS.co2.alerte, 0)} ppm)`,
        data: historique.map(() => SEUILS.co2.alerte),
        borderColor: COULEUR_SEUIL,
        backgroundColor: COULEUR_SEUIL,
        borderDash: [2, 3], // petits points
        borderWidth: 1.5,
        pointRadius: 0,
      },
    ],
  }

  const donneesVisiteurs: ChartData<'line'> = {
    labels: heures,
    datasets: [
      {
        label: 'Visiteurs',
        data: historique.map((p) => p.visiteurs),
        borderColor: COULEUR_VISITEURS,
        backgroundColor: COULEUR_VISITEURS,
        borderDash: [6, 4], // pointillés : on distingue les courbes sans les couleurs
        borderWidth: 2,
        pointRadius: 0,
      },
    ],
  }

  return (
    <figure className="mt-3">
      <div className="grid gap-6 lg:grid-cols-2">
        <div>
          <p className="surtitre text-ivoire-doux">CO₂ en ppm</p>
          <MiniCourbe donnees={donneesCo2} min={400} suggestionMax={1500} legende />
        </div>
        <div>
          <p className="surtitre text-ivoire-doux">Visiteurs présents</p>
          <MiniCourbe donnees={donneesVisiteurs} min={0} legende={false} />
        </div>
      </div>
      {/* Les dessins sont cachés aux lecteurs d'écran : ce résumé dit la même chose */}
      <figcaption className="mt-4 text-sm leading-relaxed text-ivoire-doux">{resumerCourbe(historique)}</figcaption>
    </figure>
  )
}

// --- Composant principal -------------------------------------------------------

const textesSensibilite = { faible: 'faible', moyenne: 'moyenne', forte: 'forte (œuvres très fragiles)' }

function Sentinelle({ salle }: { salle: Salle }) {
  const config = configDe(salle.id)
  const { etat, historique, enPause, basculerPause, simulerDepassement } = useSentinelle(salle.id)
  const indicateurs = indicateursPour(config)

  // « Simuler un dépassement » : on déclenche l'incident, et on prévient
  // Lumen, la mascotte, pour qu'il explique ce qui se passe.
  const { signaler } = useMascotte()
  function simulerEtPrevenir() {
    simulerDepassement()
    signaler({ type: 'depassement-simule', idSalle: salle.id })
  }

  // Niveau de chaque mesure, niveau global, et liste des mesures en alerte
  const niveaux = niveauxDe(etat.mesures, config)
  const niveauGlobal = niveauSalle(etat, config)
  const enAlerte = indicateurs.filter((i) => niveaux[i.cle] === 'alerte')

  // Bouton « Acquitter » : on retient combien d'alertes avaient eu lieu au
  // moment du clic. Le bandeau revient dès qu'une NOUVELLE alerte démarre.
  const [alertesAcquittees, setAlertesAcquittees] = useState(0)
  const bandeauVisible = enAlerte.length > 0 && etat.nombreAlertes > alertesAcquittees

  // Après « Acquitter », le bouton disparaît : on remet le focus sur le titre
  // de la Sentinelle pour que la personne au clavier ne soit pas perdue.
  const titreRef = useRef<HTMLHeadingElement>(null)
  function acquitter() {
    setAlertesAcquittees(etat.nombreAlertes)
    titreRef.current?.focus()
  }

  return (
    <section aria-labelledby="titre-sentinelle" className="mt-24 border border-or/30 bg-surface">
      {/* ===== Plaque technique : toujours visible ===== */}
      <div className="p-5 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="surtitre flex items-center gap-2 text-electrique">
              {/* Petit voyant « en direct » (il clignote doucement, sauf si moins d'animations) */}
              <span aria-hidden="true" className="h-2 w-2 rounded-full bg-electrique motion-safe:animate-pulse" />
              Objet connecté · Données simulées en direct
            </p>
            <h2 id="titre-sentinelle" ref={titreRef} tabIndex={-1} className="mt-3 text-3xl sm:text-4xl">
              Sentinelle · Climat de la salle
            </h2>
          </div>
          <p className={`border px-3 py-2 ${stylesNiveau[niveauGlobal].carte}`}>
            <PastilleNiveau niveau={niveauGlobal} prefixe="État : " />
          </p>
        </div>

        {/* Une phrase d'identité */}
        <p className="mt-4 max-w-3xl leading-relaxed text-ivoire-doux">
          Elle mesure la température, l’humidité, le CO₂ et la fréquentation de la salle {salle.nom} (
          {config.emplacement.toLowerCase()}) pour protéger les œuvres fragiles et le confort des visiteurs.
        </p>

        {/* Les 4 valeurs. Pas d'aria-live ici : elles changent chaque seconde,
            un lecteur d'écran parlerait sans arrêt. C'est le bandeau qui annonce les alertes. */}
        <ul className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {indicateurs.map((indicateur) => (
            <ValeurEnDirect
              key={indicateur.cle}
              indicateur={indicateur}
              valeur={etat.mesures[indicateur.cle]}
              niveau={niveaux[indicateur.cle]}
            />
          ))}
        </ul>

        <BandeauAlerte
          etat={etat}
          config={config}
          enAlerte={enAlerte}
          visible={bandeauVisible}
          onAcquitter={acquitter}
        />

        {/* Boutons de contrôle de la simulation */}
        <div className="mt-6 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={simulerEtPrevenir}
            className="inline-flex items-center gap-2 border border-rouge px-5 py-3 text-rouge transition-colors hover:bg-rouge hover:text-nuit"
          >
            <Zap {...icone} />
            Simuler un dépassement
          </button>
          <button
            type="button"
            onClick={basculerPause}
            className="inline-flex items-center gap-2 border border-or/60 px-5 py-3 text-ivoire transition-colors hover:bg-or hover:text-nuit"
          >
            {enPause ? <Play {...icone} /> : <Pause {...icone} />}
            {enPause ? 'Reprendre la simulation' : 'Mettre en pause'}
          </button>
        </div>
      </div>

      {/* ===== Détails techniques : panneau dépliable, fermé par défaut =====
          <details>/<summary> est accessible au clavier sans JavaScript :
          Entrée ou Espace sur le résumé ouvre et ferme le panneau. */}
      <details className="group border-t border-or/20">
        <summary className="flex cursor-pointer items-center justify-between gap-4 px-5 py-4 text-ivoire hover:bg-surface-haute sm:px-8">
          <span className="surtitre">Voir les détails techniques</span>
          <ChevronDown
            aria-hidden="true"
            className="h-5 w-5 text-or transition-transform duration-300 group-open:rotate-180"
            strokeWidth={1.5}
          />
        </summary>

        <div className="space-y-10 px-5 pt-4 pb-8 sm:px-8">
          <div className="grid gap-10 md:grid-cols-2">
            {/* Carte d'identité complète */}
            <div>
              <h3 className="text-2xl">Carte d’identité</h3>
              <dl className="mt-3 space-y-3 text-sm">
                <div>
                  <dt className="text-or">Ce qu’elle mesure</dt>
                  <dd className="text-ivoire-doux">Température, humidité, CO₂ et nombre de visiteurs présents.</dd>
                </div>
                <div>
                  <dt className="text-or">Où elle est installée</dt>
                  <dd className="text-ivoire-doux">
                    Salle {salle.nom} ({config.surfaceM2} m², {config.visiteursMax} visiteurs prévus au maximum) :{' '}
                    {config.emplacement.toLowerCase()}.
                  </dd>
                </div>
                <div>
                  <dt className="text-or">Pourquoi elle est utile</dt>
                  <dd className="text-ivoire-doux">
                    Elle protège les œuvres fragiles (température et humidité stables) et veille au confort et à la
                    santé des visiteurs (air renouvelé, salle pas trop pleine).
                  </dd>
                </div>
                <div>
                  <dt className="text-or">Sensibilité des œuvres</dt>
                  <dd className="text-ivoire-doux">{textesSensibilite[config.sensibilite]}</dd>
                </div>
              </dl>
            </div>

            {/* État de l'objet */}
            <div>
              <h3 className="text-2xl">État de l’objet</h3>
              <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-6 gap-y-3 text-sm">
                <dt className="flex items-center gap-2 text-or">
                  <Clock {...icone} />
                  Heure du musée
                </dt>
                <dd className="font-mono tabular-nums">{formaterHeure(etat.minute)}</dd>

                <dt className="flex items-center gap-2 text-or">
                  {etat.connectee ? <Wifi {...icone} /> : <WifiOff {...icone} />}
                  Connexion
                </dt>
                <dd className={etat.connectee ? 'text-vert' : 'text-ambre'}>
                  {etat.connectee ? 'Connectée' : 'Coupure réseau, reconnexion…'}
                </dd>

                <dt className="flex items-center gap-2 text-or">
                  <Battery {...icone} />
                  Batterie
                </dt>
                <dd className="font-mono tabular-nums">{formaterNombre(etat.batterie, 0)} %</dd>

                <dt className="flex items-center gap-2 text-or">
                  <Clock {...icone} />
                  Dernière mesure
                </dt>
                <dd className="font-mono tabular-nums">{formaterHeure(etat.minuteDerniereMesure)}</dd>

                <dt className="flex items-center gap-2 text-or">
                  <Play {...icone} />
                  Simulation
                </dt>
                <dd>{enPause ? 'En pause' : 'En cours'}</dd>

                <dt className="flex items-center gap-2 text-or">
                  <Zap {...icone} />
                  Incident
                </dt>
                <dd className={etat.incident ? 'text-rouge' : ''}>
                  {etat.incident ? `En cours (encore ${etat.incident.minutesRestantes} min)` : 'Aucun'}
                </dd>
              </dl>
            </div>
          </div>

          <div>
            <h3 className="text-2xl">Seuils de la salle</h3>
            <TableauSeuils indicateurs={indicateurs} config={config} />
          </div>

          <div>
            <h3 className="text-2xl">Actions automatiques</h3>
            <p className="mt-2 text-sm text-ivoire-doux">
              Une action démarre au seuil d’alerte et ne s’arrête qu’une fois la mesure revenue sous le seuil
              d’attention (pour éviter qu’elle clignote marche / arrêt).
            </p>
            <ListeActions actions={etat.actions} />
          </div>

          <div>
            <h3 className="text-2xl">Les 60 dernières minutes</h3>
            <Courbes historique={historique} />
          </div>

          <div>
            <h3 className="text-2xl">Journal des événements</h3>
            <Journal evenements={etat.journal} />
          </div>
        </div>
      </details>
    </section>
  )
}

export default Sentinelle
