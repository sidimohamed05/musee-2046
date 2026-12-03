// Composant d'affichage de la Sentinelle (jumeau numérique de l'objet connecté).
// Il ne calcule rien lui-même : les données viennent du hook useSentinelle,
// et les niveaux des fonctions de indicateurs.ts.
import { useRef, useState, useSyncExternalStore } from 'react'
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
  type Indicateur,
  type Niveau,
} from './indicateurs'
import type { Evenement, Gravite } from './journal'
import { ACTIONS, formaterHeure, type Actions, type CleAction, type EtatSentinelle } from './simulateur'
import { useSentinelle, type Point } from './useSentinelle'

// Chart.js ne charge que les morceaux qu'on lui demande : ici, une courbe simple.
ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Tooltip, Legend)

// Couleurs du thème (mêmes que Tailwind : cyan-300, fuchsia-300, red-400, slate-300)
const COULEUR_CO2 = '#67e8f9'
const COULEUR_VISITEURS = '#f0abfc'
const COULEUR_SEUIL = '#f87171'
const COULEUR_TEXTE = '#cbd5e1'
const COULEUR_GRILLE = 'rgba(148, 163, 184, 0.2)'

// Apparence de chaque niveau : une icône ET un texte, jamais la couleur seule.
// Couleurs : ambre pour « attention », rouge pour « alerte » (contraste > 4,5:1).
const stylesNiveau: Record<Niveau, { icone: string; texte: string; carte: string; etiquette: string; jauge: string }> = {
  normal: {
    icone: '✓',
    texte: 'Normal',
    carte: 'border border-cyan-300/30 bg-slate-950',
    etiquette: 'text-emerald-300',
    jauge: 'bg-cyan-300',
  },
  attention: {
    icone: '⚠',
    texte: 'Attention',
    carte: 'border-2 border-amber-300 bg-slate-950',
    etiquette: 'text-amber-300',
    jauge: 'bg-amber-300',
  },
  alerte: {
    icone: '⛔',
    texte: 'Alerte',
    carte: 'border-2 border-red-400 bg-red-950',
    etiquette: 'text-red-300',
    jauge: 'bg-red-400',
  },
}

// Apparence des événements du journal
const stylesGravite: Record<Gravite, { icone: string; couleur: string }> = {
  info: { icone: 'ℹ', couleur: 'text-slate-300' },
  attention: { icone: '⚠', couleur: 'text-amber-300' },
  alerte: { icone: '⛔', couleur: 'text-red-300' },
}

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

// --- Résumé texte de la courbe (pour les lecteurs d'écran) ------------------------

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

// Un indicateur : nom, valeur écrite en texte, niveau, seuils et mini-jauge
function CarteIndicateur({
  indicateur,
  valeur,
  niveau,
  config,
}: {
  indicateur: Indicateur
  valeur: number
  niveau: Niveau
  config: ConfigSalle
}) {
  const style = stylesNiveau[niveau]
  const seuils = texteSeuils(indicateur, config)

  // Remplissage de la jauge en pourcentage (entre 0 et 100)
  const pourcentage = Math.min(
    100,
    Math.max(0, ((valeur - indicateur.jaugeMin) / (indicateur.jaugeMax - indicateur.jaugeMin)) * 100),
  )

  return (
    <li className={`rounded-lg p-4 ${style.carte}`}>
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm text-slate-300">{indicateur.nom}</p>
        {/* Niveau écrit en toutes lettres + icône (décorative) */}
        <p className={`text-sm font-semibold ${style.etiquette}`}>
          <span aria-hidden="true">{style.icone} </span>
          {style.texte}
        </p>
      </div>
      <p className="mt-1 text-2xl font-bold tabular-nums">
        {formaterNombre(valeur, indicateur.decimales)}{' '}
        <span className="text-base font-normal text-slate-300">{indicateur.unite}</span>
      </p>

      {/* Mini-jauge décorative : la valeur exacte est déjà écrite au-dessus */}
      <div aria-hidden="true" className="mt-3 h-2 rounded-full bg-slate-800">
        <div className={`h-2 rounded-full ${style.jauge}`} style={{ width: `${pourcentage}%` }} />
      </div>

      {/* Les seuils, visibles par tout le monde (et par le jury !) */}
      <dl className="mt-3 text-xs text-slate-300">
        {seuils.cible && (
          <div className="flex gap-1">
            <dt>Cible :</dt>
            <dd>{seuils.cible}</dd>
          </div>
        )}
        <div className="flex gap-1">
          <dt>Seuil d’attention :</dt>
          <dd>{seuils.attention}</dd>
        </div>
        <div className="flex gap-1">
          <dt>Seuil d’alerte :</dt>
          <dd>{seuils.alerte}</dd>
        </div>
      </dl>
    </li>
  )
}

// Phrase qui résume les actions en cours, pour le bandeau
function texteActionsEnCours(actions: Actions): string {
  const actives = (Object.keys(ACTIONS) as CleAction[]).filter((cle) => actions[cle])
  if (actives.length === 0) return 'Aucune action automatique en cours.'
  return actives.map((cle) => `${ACTIONS[cle].nom} activée.`).join(' ')
}

// Bandeau d'alerte en haut de la Sentinelle.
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
    <div className={visible ? 'mt-4 rounded-lg border-2 border-red-400 bg-red-950 p-4 text-red-50' : ''}>
      {/* La zone role="alert" existe toujours (vide si pas d'alerte),
          pour que son remplissage soit bien annoncé. */}
      <div role="alert">
        {visible && (
          <>
            <p className="text-lg font-bold">
              <span aria-hidden="true">⛔ </span>Alerte dans la salle
            </p>
            <ul className="mt-1 list-disc pl-5">
              {enAlerte.map((indicateur) => (
                <li key={indicateur.cle}>
                  {messageProbleme(indicateur.cle, etat.mesures[indicateur.cle], config)}.
                </li>
              ))}
            </ul>
            {etat.incident && <p className="mt-1">Incident simulé en cours : afflux massif et ventilation en panne.</p>}
            <p className="mt-1 font-semibold">{texteActionsEnCours(etat.actions)}</p>
          </>
        )}
      </div>

      {/* Les valeurs actuelles et le bouton sont HORS de la zone role="alert" :
          ils changent ou se lisent sans déclencher d'annonce. */}
      {visible && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm">
            Valeurs actuelles :{' '}
            {enAlerte
              .map((i) => `${i.nom} ${formaterNombre(etat.mesures[i.cle], i.decimales)} ${i.unite}`)
              .join(' · ')}
          </p>
          <button
            type="button"
            onClick={onAcquitter}
            className="rounded-md border border-red-200 px-3 py-1 font-semibold hover:bg-red-200 hover:text-red-950"
          >
            Acquitter
          </button>
        </div>
      )}
    </div>
  )
}

// Liste des actions automatiques et de leur état
function ListeActions({ actions }: { actions: Actions }) {
  return (
    <ul className="mt-2 grid gap-3 md:grid-cols-3">
      {(Object.keys(ACTIONS) as CleAction[]).map((cle) => {
        const active = actions[cle]
        return (
          <li
            key={cle}
            className={`rounded-lg p-4 ${active ? 'border-2 border-amber-300 bg-slate-950' : 'border border-slate-700 bg-slate-950'}`}
          >
            <p className="font-semibold">{ACTIONS[cle].nom}</p>
            <p className={`text-sm font-semibold ${active ? 'text-amber-300' : 'text-slate-300'}`}>
              <span aria-hidden="true">{active ? '● ' : '○ '}</span>
              {active ? 'Active' : 'Inactive'}
            </p>
            <p className="mt-1 text-sm text-slate-300">{ACTIONS[cle].description}</p>
          </li>
        )
      })}
    </ul>
  )
}

// Journal des 10 derniers événements (le plus récent en haut)
function Journal({ evenements }: { evenements: Evenement[] }) {
  if (evenements.length === 0) {
    return <p className="mt-2 text-sm text-slate-300">Aucun événement pour le moment.</p>
  }
  return (
    <ol className="mt-2 space-y-1 text-sm">
      {evenements.map((evenement, i) => {
        const style = stylesGravite[evenement.gravite]
        return (
          // La clé combine l'heure, le message et la position (deux événements
          // peuvent avoir lieu à la même minute)
          <li key={`${evenement.minute}-${evenement.message}-${i}`} className="flex gap-3">
            <span className="shrink-0 font-mono text-slate-300 tabular-nums">{formaterHeure(evenement.minute)}</span>
            <span className={style.couleur}>
              <span aria-hidden="true">{style.icone} </span>
              {evenement.message}
            </span>
          </li>
        )
      })}
    </ol>
  )
}

// Courbe des 60 dernières mesures (CO₂, visiteurs et seuil d'alerte CO₂)
function Courbe({ historique }: { historique: Point[] }) {
  const moinsDAnimations = usePrefereMoinsDAnimations()

  const donnees: ChartData<'line'> = {
    labels: historique.map((p) => formaterHeure(p.minute)),
    datasets: [
      {
        label: 'CO₂ (ppm)',
        data: historique.map((p) => Math.round(p.co2)),
        borderColor: COULEUR_CO2,
        backgroundColor: COULEUR_CO2,
        pointRadius: 0,
        yAxisID: 'co2',
      },
      {
        label: 'Visiteurs',
        data: historique.map((p) => p.visiteurs),
        borderColor: COULEUR_VISITEURS,
        backgroundColor: COULEUR_VISITEURS,
        borderDash: [6, 4], // pointillés : on distingue les courbes sans les couleurs
        pointRadius: 0,
        yAxisID: 'visiteurs',
      },
      {
        // Ligne horizontale : la même valeur à chaque minute
        label: `Seuil d’alerte CO₂ (${formaterNombre(SEUILS.co2.alerte, 0)} ppm)`,
        data: historique.map(() => SEUILS.co2.alerte),
        borderColor: COULEUR_SEUIL,
        backgroundColor: COULEUR_SEUIL,
        borderDash: [2, 3], // petits points
        borderWidth: 1.5,
        pointRadius: 0,
        yAxisID: 'co2',
      },
    ],
  }

  const options: ChartOptions<'line'> = {
    responsive: true,
    maintainAspectRatio: false,
    // Animations coupées si la personne a demandé moins de mouvement
    animation: moinsDAnimations ? false : { duration: 300 },
    interaction: { mode: 'index', intersect: false },
    plugins: { legend: { labels: { color: COULEUR_TEXTE } } },
    scales: {
      x: { ticks: { color: COULEUR_TEXTE, maxTicksLimit: 7 }, grid: { color: COULEUR_GRILLE } },
      co2: {
        position: 'left',
        suggestedMin: 400,
        suggestedMax: 1500,
        title: { display: true, text: 'CO₂ (ppm)', color: COULEUR_TEXTE },
        ticks: { color: COULEUR_TEXTE },
        grid: { color: COULEUR_GRILLE },
      },
      visiteurs: {
        position: 'right',
        min: 0,
        title: { display: true, text: 'Visiteurs', color: COULEUR_TEXTE },
        ticks: { color: COULEUR_TEXTE, precision: 0 },
        grid: { drawOnChartArea: false }, // une seule grille, sinon c'est illisible
      },
    },
  }

  return (
    <figure className="mt-3">
      {/* Le dessin est caché aux lecteurs d'écran : le résumé en dessous dit la même chose */}
      <div className="h-64" aria-hidden="true">
        <Line data={donnees} options={options} />
      </div>
      <figcaption className="mt-3 text-sm text-slate-300">{resumerCourbe(historique)}</figcaption>
    </figure>
  )
}

// --- Composant principal -------------------------------------------------------

const textesSensibilite = { faible: 'faible', moyenne: 'moyenne', forte: 'forte (œuvres très fragiles)' }

// Style commun des boutons de contrôle
const styleBouton =
  'rounded-md border px-4 py-2 font-semibold border-cyan-300 text-cyan-300 hover:bg-cyan-300 hover:text-slate-950'

function Sentinelle({ salle }: { salle: Salle }) {
  const config = configDe(salle.id)
  const { etat, historique, enPause, basculerPause, simulerDepassement } = useSentinelle(config)
  const indicateurs = indicateursPour(config)

  // Niveau de chaque mesure, et liste des mesures en alerte
  const niveaux = niveauxDe(etat.mesures, config)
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
    <section
      aria-labelledby="titre-sentinelle"
      className="mt-8 rounded-xl border border-cyan-300/40 bg-slate-900 p-5"
    >
      <h2 id="titre-sentinelle" ref={titreRef} tabIndex={-1} className="text-2xl font-bold">
        <span aria-hidden="true">📡 </span>Sentinelle {salle.nom}
      </h2>
      <p className="mt-1 text-sm text-slate-300">
        Jumeau numérique de l’objet connecté de la salle. Les données sont simulées : 1 seconde = 1 minute au
        musée.
      </p>

      {/* Boutons de contrôle de la simulation */}
      <div className="mt-4 flex flex-wrap gap-3">
        <button type="button" onClick={basculerPause} className={styleBouton}>
          {/* Le symbole est décoratif : le texte suffit au lecteur d'écran */}
          <span aria-hidden="true">{enPause ? '▶ ' : '⏸ '}</span>
          {enPause ? 'Reprendre la simulation' : 'Mettre en pause la simulation'}
        </button>
        <button
          type="button"
          onClick={simulerDepassement}
          className="rounded-md border border-red-400 px-4 py-2 font-semibold text-red-300 hover:bg-red-400 hover:text-slate-950"
        >
          <span aria-hidden="true">⚡ </span>Simuler un dépassement
        </button>
      </div>

      <BandeauAlerte
        etat={etat}
        config={config}
        enAlerte={enAlerte}
        visible={bandeauVisible}
        onAcquitter={acquitter}
      />

      <div className="mt-5 grid gap-6 md:grid-cols-2">
        {/* Carte d'identité de l'objet */}
        <div>
          <h3 className="text-lg font-semibold text-cyan-300">Carte d’identité</h3>
          <dl className="mt-2 space-y-2 text-sm">
            <div>
              <dt className="font-semibold">Ce qu’elle mesure</dt>
              <dd className="text-slate-300">Température, humidité, CO₂ et nombre de visiteurs présents.</dd>
            </div>
            <div>
              <dt className="font-semibold">Où elle est installée</dt>
              <dd className="text-slate-300">
                Salle {salle.nom} ({config.surfaceM2} m², {config.visiteursMax} visiteurs prévus au maximum) :{' '}
                {config.emplacement.toLowerCase()}.
              </dd>
            </div>
            <div>
              <dt className="font-semibold">Pourquoi elle est utile</dt>
              <dd className="text-slate-300">
                Elle protège les œuvres fragiles (température et humidité stables) et veille au confort et à la
                santé des visiteurs (air renouvelé, salle pas trop pleine).
              </dd>
            </div>
            <div>
              <dt className="font-semibold">Sensibilité des œuvres</dt>
              <dd className="text-slate-300">{textesSensibilite[config.sensibilite]}</dd>
            </div>
          </dl>
        </div>

        {/* État de l'objet */}
        <div>
          <h3 className="text-lg font-semibold text-cyan-300">État de l’objet</h3>
          <dl className="mt-2 grid grid-cols-2 gap-2 text-sm">
            <dt className="font-semibold">Heure du musée</dt>
            <dd className="font-mono tabular-nums">{formaterHeure(etat.minute)}</dd>

            <dt className="font-semibold">Connexion</dt>
            <dd>
              {etat.connectee ? (
                <span className="text-emerald-300">
                  <span aria-hidden="true">● </span>Connectée
                </span>
              ) : (
                <span className="text-amber-300">
                  <span aria-hidden="true">○ </span>Coupure réseau, reconnexion…
                </span>
              )}
            </dd>

            <dt className="font-semibold">Batterie</dt>
            <dd className="tabular-nums">{formaterNombre(etat.batterie, 0)} %</dd>

            <dt className="font-semibold">Dernière mesure</dt>
            <dd className="font-mono tabular-nums">{formaterHeure(etat.minuteDerniereMesure)}</dd>

            <dt className="font-semibold">Simulation</dt>
            <dd>{enPause ? 'En pause' : 'En cours'}</dd>

            <dt className="font-semibold">Incident</dt>
            <dd>
              {etat.incident ? (
                <span className="text-red-300">En cours (encore {etat.incident.minutesRestantes} min)</span>
              ) : (
                'Aucun'
              )}
            </dd>
          </dl>
        </div>
      </div>

      {/* Les 4 indicateurs. Pas d'aria-live ici : les valeurs changent chaque seconde,
          un lecteur d'écran parlerait sans arrêt. C'est le bandeau qui annonce les alertes. */}
      <h3 className="mt-6 text-lg font-semibold text-cyan-300">Mesures en direct</h3>
      <ul className="mt-2 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {indicateurs.map((indicateur) => (
          <CarteIndicateur
            key={indicateur.cle}
            indicateur={indicateur}
            valeur={etat.mesures[indicateur.cle]}
            niveau={niveaux[indicateur.cle]}
            config={config}
          />
        ))}
      </ul>

      <h3 className="mt-6 text-lg font-semibold text-cyan-300">Actions automatiques</h3>
      <p className="mt-1 text-sm text-slate-300">
        Une action démarre au seuil d’alerte et ne s’arrête qu’une fois la mesure revenue sous le seuil d’attention
        (pour éviter qu’elle clignote marche / arrêt).
      </p>
      <ListeActions actions={etat.actions} />

      <h3 className="mt-6 text-lg font-semibold text-cyan-300">Journal des événements</h3>
      <Journal evenements={etat.journal} />

      <h3 className="mt-6 text-lg font-semibold text-cyan-300">Les 60 dernières minutes</h3>
      <Courbe historique={historique} />
    </section>
  )
}

export default Sentinelle
