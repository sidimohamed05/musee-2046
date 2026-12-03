// Composant d'affichage de la Sentinelle (jumeau numérique de l'objet connecté).
// Il ne calcule rien lui-même : les données viennent du hook useSentinelle.
import { useSyncExternalStore } from 'react'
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
import { evaluerNiveau, indicateursPour, type Indicateur } from './indicateurs'
import { formaterHeure } from './simulateur'
import { useSentinelle, type Point } from './useSentinelle'

// Chart.js ne charge que les morceaux qu'on lui demande : ici, une courbe simple.
ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Tooltip, Legend)

// Couleurs du thème (mêmes que Tailwind : cyan-300, fuchsia-300, slate-300)
const COULEUR_CO2 = '#67e8f9'
const COULEUR_VISITEURS = '#f0abfc'
const COULEUR_TEXTE = '#cbd5e1'
const COULEUR_GRILLE = 'rgba(148, 163, 184, 0.2)'

// Écrit un nombre à la française : 21.34 → "21,3"
function formaterNombre(valeur: number, decimales: number): string {
  return valeur.toLocaleString('fr-FR', {
    minimumFractionDigits: decimales,
    maximumFractionDigits: decimales,
  })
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
    `(actuellement ${formaterNombre(dernier.co2, 0)} ppm, ${tendance(points, 'co2')}). ` +
    `Le nombre de visiteurs a varié entre ${Math.min(...visiteurs)} et ${Math.max(...visiteurs)} ` +
    `(actuellement ${dernier.visiteurs}, ${tendance(points, 'visiteurs')}).`
  )
}

// --- Petits composants -------------------------------------------------------------

// Un indicateur : nom, valeur écrite en texte, et mini-jauge
function CarteIndicateur({ indicateur, valeur, config }: { indicateur: Indicateur; valeur: number; config: ConfigSalle }) {
  // Remplissage de la jauge en pourcentage (entre 0 et 100)
  const pourcentage = Math.min(
    100,
    Math.max(0, ((valeur - indicateur.jaugeMin) / (indicateur.jaugeMax - indicateur.jaugeMin)) * 100),
  )

  // ÉTAPE SUIVANTE : le niveau servira à colorer la carte et afficher une alerte.
  const niveau = evaluerNiveau(indicateur.cle, valeur, config)

  return (
    <li className="rounded-lg border border-cyan-300/30 bg-slate-950 p-4">
      <p className="text-sm text-slate-300">{indicateur.nom}</p>
      <p className="mt-1 text-2xl font-bold tabular-nums">
        {formaterNombre(valeur, indicateur.decimales)}{' '}
        <span className="text-base font-normal text-slate-300">{indicateur.unite}</span>
      </p>
      {niveau !== 'normal' && <p className="mt-1 text-sm font-semibold">{niveau}</p>}

      {/* Mini-jauge décorative : la valeur exacte est déjà écrite au-dessus */}
      <div aria-hidden="true" className="mt-3 h-2 rounded-full bg-slate-800">
        <div className="h-2 rounded-full bg-cyan-300" style={{ width: `${pourcentage}%` }} />
      </div>
    </li>
  )
}

// Courbe des 60 dernières mesures (CO₂ et visiteurs)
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
        suggestedMax: 1200,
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

function Sentinelle({ salle }: { salle: Salle }) {
  const config = configDe(salle.id)
  const { etat, historique, enPause, basculerPause } = useSentinelle(config)
  const indicateurs = indicateursPour(config)

  return (
    <section
      aria-labelledby="titre-sentinelle"
      className="mt-8 rounded-xl border border-cyan-300/40 bg-slate-900 p-5"
    >
      <h2 id="titre-sentinelle" className="text-2xl font-bold">
        <span aria-hidden="true">📡 </span>Sentinelle {salle.nom}
      </h2>
      <p className="mt-1 text-sm text-slate-300">
        Jumeau numérique de l’objet connecté de la salle. Les données sont simulées : 1 seconde = 1 minute au
        musée.
      </p>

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
          </dl>

          <button
            type="button"
            onClick={basculerPause}
            className="mt-4 rounded-md border border-cyan-300 px-4 py-2 font-semibold text-cyan-300 hover:bg-cyan-300 hover:text-slate-950"
          >
            {/* Le symbole est décoratif : le texte suffit au lecteur d'écran */}
            <span aria-hidden="true">{enPause ? '▶ ' : '⏸ '}</span>
            {enPause ? 'Reprendre la simulation' : 'Mettre en pause la simulation'}
          </button>
        </div>
      </div>

      {/* Les 4 indicateurs. Pas d'aria-live ici : les valeurs changent chaque seconde,
          un lecteur d'écran parlerait sans arrêt. */}
      <h3 className="mt-6 text-lg font-semibold text-cyan-300">Mesures en direct</h3>
      <ul className="mt-2 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {indicateurs.map((indicateur) => (
          <CarteIndicateur
            key={indicateur.cle}
            indicateur={indicateur}
            valeur={etat.mesures[indicateur.cle]}
            config={config}
          />
        ))}
      </ul>

      <h3 className="mt-6 text-lg font-semibold text-cyan-300">Les 60 dernières minutes</h3>
      <Courbe historique={historique} />
    </section>
  )
}

export default Sentinelle
