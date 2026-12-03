import PortesSalles from '../components/PortesSalles'

// Page /salles : la liste de toutes les salles
function ListeSalles() {
  return (
    <>
      <title>Les salles – Musée des réussites de l’Humanité</title>

      <div className="conteneur">
        <header className="projecteur py-16 text-center">
          <p className="surtitre text-or">Plan du musée</p>
          <h1 className="mt-4 text-5xl sm:text-6xl">Les salles</h1>
          <p className="mx-auto mt-5 max-w-lg text-ivoire-doux">Choisissez une galerie et poussez la porte.</p>
        </header>
        <PortesSalles />
      </div>
    </>
  )
}

export default ListeSalles
