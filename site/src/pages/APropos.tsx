import { ArrowRight } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'

// Page « À propos » : le projet, les deux visites, Lumen, la Sentinelle et les crédits.
// Une page simple : un titre (h1), puis une section par sujet, chacune avec son h2.
const DEPOT = 'https://github.com/sidimohamed05/musee-2046'
const DOC_DEFI = `${DEPOT}/blob/main/docs/DEFI-MASCOTTE.md`

// Style commun des liens-boutons (comme sur le reste du site)
const BOUTON =
  'inline-flex items-center gap-2 border border-or px-5 py-2.5 text-ivoire transition-colors hover:bg-or hover:text-nuit'

// Une section de la page : un surtitre, un titre h2 et du texte
function Section({ id, surtitre, titre, children }: { id: string; surtitre: string; titre: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="border-t border-or/20 py-12">
      <p className="surtitre text-or">{surtitre}</p>
      <h2 id={id} className="mt-3 text-3xl sm:text-4xl">
        {titre}
      </h2>
      <div className="mt-6 space-y-4 leading-relaxed text-ivoire-doux">{children}</div>
    </section>
  )
}

function APropos() {
  return (
    <>
      <title>À propos – Musée des réussites de l’Humanité</title>

      <header className="projecteur py-16 text-center">
        <p className="surtitre text-or">Nuit de l’Info 2026</p>
        <h1 className="mt-4 text-5xl sm:text-6xl">À propos</h1>
        <p className="mx-auto mt-5 max-w-xl px-4 text-ivoire-doux">
          Un musée en ligne qui raconte quarante ans de réussites humaines, de 2006 à 2046 : 6 ailes et 104 fiches.
        </p>
      </header>

      <div className="conteneur max-w-3xl">
        <Section id="apropos-projet" surtitre="Le projet" titre="Deux visites, un seul musée">
          <p>
            Ce site répond au sujet national de la Nuit de l’Info 2026 : « Le musée des réussites de l’Humanité ».
            Chaque fiche indique son niveau de certitude, du fait historique vérifié au scénario imaginé pour
            2046, et cite ses sources.
          </p>
          <ul className="list-disc space-y-2 pl-5">
            <li>
              <strong className="text-ivoire">La visite immersive 3D</strong> : un voyage dans le temps, puis une
              Grande Rotonde et six ailes à parcourir. Idéale sur ordinateur, avec le son.
            </li>
            <li>
              <strong className="text-ivoire">La visite accessible</strong> : des pages simples, utilisables au
              clavier, au lecteur d’écran et sur mobile. Le contenu est le même.
            </li>
          </ul>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link to="/immersif" className={BOUTON}>
              Visite immersive 3D
              <ArrowRight aria-hidden="true" className="h-4 w-4" strokeWidth={1.5} />
            </Link>
            <Link to="/salles" className={BOUTON}>
              Visite accessible
              <ArrowRight aria-hidden="true" className="h-4 w-4" strokeWidth={1.5} />
            </Link>
          </div>
        </Section>

        <Section id="apropos-lumen" surtitre="La mascotte" titre="Lumen, veilleur de nuit">
          <p>
            Lumen est un petit robot-lanterne de 2046, notre réponse au défi « Faire revenir une mascotte
            d’antan ». C’est le Clippy qui aurait réussi : il connaît l’état réel du musée grâce aux
            Sentinelles, il aide vraiment, et il se tait quand on le lui demande.
          </p>
          <p>
            Il réagit à des situations réelles : une adresse mal tapée, une aile trop pleine (il propose alors
            l’aile la plus calme), un visiteur perdu ou inactif, une visite terminée. Il ne répète jamais le
            même message avant 5 minutes et attend au moins 45 secondes entre deux conseils.
          </p>
          <p>
            Vous gardez la main : le réduire, le mettre en silence, le rendre discret ou bavard, activer sa voix
            (coupée par défaut), ou essayer le Mode Clippy, volontairement pénible. Vos choix sont gardés dans
            ce navigateur et valent pour les deux visites. Ses boutons sont en bas à droite de l’écran.
          </p>
          <p>
            <a href={DOC_DEFI} className="text-or underline underline-offset-4 hover:text-ivoire">
              Lire la présentation complète du défi (sur GitHub)
            </a>
          </p>
        </Section>

        <Section id="apropos-sentinelle" surtitre="Le climat des ailes" titre="La Sentinelle">
          <p>
            Chaque aile a sa Sentinelle : un boîtier connecté simulé qui mesure la température, l’humidité, le
            CO₂ et le nombre de visiteurs. Quand un seuil est dépassé, elle agit toute seule : ventilation
            renforcée, entrée régulée ou climatisation.
          </p>
          <p>
            Vous la trouverez en bas de chaque aile, avec ses courbes, son journal et un bouton « Simuler un
            dépassement ». Le simulateur tourne en accéléré (1 seconde = 1 minute de musée). Aucun vrai capteur
            n’est branché.
          </p>
        </Section>

        <Section id="apropos-credits" surtitre="Merci" titre="Crédits">
          <ul className="list-disc space-y-2 pl-5">
            <li>
              Le musée 3D a été réalisé par un coéquipier, dans son projet « Musée du Futur 2046 », puis intégré à
              ce site.
            </li>
            <li>Lumen, le logo et les textures du musée sont dessinés ou calculés pour ce projet.</li>
            <li>
              La voix de Lumen est la voix « pierre » du modèle{' '}
              <a href="https://huggingface.co/rhasspy/piper-voices" className="text-or underline underline-offset-4 hover:text-ivoire">
                Piper fr_FR-upmc-medium
              </a>
              , entraîné sur les enregistrements UPMC du projet{' '}
              <a href="https://github.com/marytts/upmc-pierre-data" className="text-or underline underline-offset-4 hover:text-ivoire">
                MaryTTS
              </a>
              , sous licence{' '}
              <a
                href="https://creativecommons.org/licenses/by-sa/4.0/deed.fr"
                className="text-or underline underline-offset-4 hover:text-ivoire"
              >
                CC BY-SA 4.0
              </a>
              . Ses répliques, enregistrées à l’avance, sont partagées sous la même licence.
            </li>
            <li>L’ambiance sonore du musée 3D est synthétisée par le navigateur, sans fichier audio.</li>
            <li>
              Polices Fraunces, IBM Plex, Manrope, Sora (SIL Open Font License) et Syncopate (Apache 2.0).
              Bibliothèques React, Three.js, Chart.js (MIT), Lucide (ISC) et GSAP (licence standard gratuite).
            </li>
          </ul>
          <p>
            <a href={DEPOT} className="text-or underline underline-offset-4 hover:text-ivoire">
              Le code du site sur GitHub
            </a>
          </p>
        </Section>
      </div>
    </>
  )
}

export default APropos
