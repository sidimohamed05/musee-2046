// Ce qu'un moteur 3D sait faire. Ce fichier ne contient que des types :
// il n'importe PAS Three.js (qui n'est chargé qu'à la demande).
export type Moteur = {
  demarrer: () => void // lance l'animation
  arreter: () => void // arrête l'animation (la dernière image reste affichée)
  dessiner: () => void // dessine une seule image, sans faire avancer le temps
  liberer: () => void // libère tout (mémoire graphique, écouteurs…)
}

// Fonction qui fabrique un moteur dans un canvas.
// « conteneur » : l'élément qui entoure le canvas (on observe sa taille).
export type CreerMoteur = (canvas: HTMLCanvasElement, conteneur: HTMLElement) => Moteur
