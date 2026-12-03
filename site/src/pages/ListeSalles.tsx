import PortesSalles from '../components/PortesSalles'
import { ailes, type RoomId } from '../contenu/ailes'
import { nombreDeFiches } from '../contenu/fiches'

// Nombre de fiches de chaque aile (clé = id de l'aile)
const nombres = Object.fromEntries(ailes.map((aile) => [aile.id, nombreDeFiches(aile)])) as Record<RoomId, number>

// Page /salles : les 6 ailes du musée
function ListeSalles() {
  return (
    <>
      <title>Les salles – Musée des réussites de l’Humanité</title>

      <div className="conteneur">
        <header className="projecteur py-16 text-center">
          <p className="surtitre text-or">Plan du musée</p>
          <h1 className="mt-4 text-5xl sm:text-6xl">Les six ailes</h1>
          <p className="mx-auto mt-5 max-w-xl text-ivoire-doux">
            Chaque aile raconte quarante ans, de 2006 à 2046 : d’abord l’histoire vérifiée et sourcée, puis des
            projections et des scénarios, toujours signalés comme tels.
          </p>
        </header>
        <PortesSalles nombres={nombres} />
      </div>
    </>
  )
}

export default ListeSalles
