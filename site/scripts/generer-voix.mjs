// Fabrique les fichiers audio de Lumen : « npm run voix » (dans le dossier site/).
//
// 1. Lit le registre des répliques (src/mascotte/repliques.ts) ;
// 2. compare avec le manifeste public/voix/lumen/manifeste.json : seules les
//    répliques nouvelles ou dont le texte a changé sont (re)générées ;
// 3. appelle Piper (scripts/piper_mp3.py) pour fabriquer les MP3 ;
// 4. supprime les fichiers qui ne servent plus, et écrit le nouveau manifeste.
//
// Il faut un Python avec piper-tts, numpy et soundfile, et le modèle de voix.
// Par défaut, on les cherche dans ~/hackathon/outils-voix/ ; on peut changer
// avec les variables VOIX_PYTHON et VOIX_MODELE.
import { spawn } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, unlinkSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { runnerImport } from 'vite'

const SITE = join(dirname(fileURLToPath(import.meta.url)), '..')
const DOSSIER = join(SITE, 'public/voix/lumen')
const MANIFESTE = join(DOSSIER, 'manifeste.json')
const OUTILS = join(homedir(), 'hackathon/outils-voix')
const PYTHON = process.env.VOIX_PYTHON ?? join(OUTILS, 'venv/bin/python')
const MODELE = process.env.VOIX_MODELE ?? join(OUTILS, 'voix/fr_FR-upmc-medium.onnx')

// On charge les fichiers TypeScript du site grâce à Vite
const charger = async (chemin) => (await runnerImport(chemin, { root: SITE, configFile: false, logLevel: 'error' })).module
// Le registre, et la voix choisie (nom, licence, locuteur, lenteur)
const { registre, empreinteReplique, VOIX_PIPER: VOIX } = await charger('/src/mascotte/repliques.ts')

// Le nom du fichier contient un bout de l'empreinte : un texte modifié donne un
// nouveau fichier, que les navigateurs ne confondront pas avec l'ancien (cache)
const repliques = registre().map((r) => {
  const e = empreinteReplique(r.texte)
  return { ...r, empreinte: e, fichier: `${r.id}-${e.slice(-8)}.mp3` }
})

mkdirSync(DOSSIER, { recursive: true })
const ancien = existsSync(MANIFESTE) ? JSON.parse(readFileSync(MANIFESTE, 'utf8')) : { repliques: {} }

// Ce qui est déjà à jour : même empreinte, et le fichier existe
const aJour = (r) => ancien.repliques[r.id]?.empreinte === r.empreinte && existsSync(join(DOSSIER, r.fichier))
const aFaire = repliques.filter((r) => !aJour(r))
console.log(`${repliques.length} répliques, ${repliques.length - aFaire.length} à jour, ${aFaire.length} à générer.`)

// Appelle Piper pour les répliques à (re)générer
const durees = {}
if (aFaire.length > 0) {
  if (!existsSync(PYTHON) || !existsSync(MODELE)) {
    console.error(`Python (${PYTHON}) ou modèle de voix (${MODELE}) introuvable : voir le README.`)
    process.exit(1)
  }
  await new Promise((resolve, reject) => {
    const piper = spawn(PYTHON, ['-W', 'ignore', join(SITE, 'scripts/piper_mp3.py')], { stdio: ['pipe', 'pipe', 'inherit'] })
    let reste = ''
    piper.stdout.on('data', (morceau) => {
      const lignes = (reste + morceau).split('\n')
      reste = lignes.pop()
      for (const ligne of lignes.filter(Boolean)) {
        const { id, duree } = JSON.parse(ligne)
        durees[id] = duree
        console.log(`  ${id} (${duree} s)`)
      }
    })
    piper.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`Piper a échoué (code ${code})`))))
    piper.stdin.end(
      JSON.stringify({
        modele: MODELE,
        locuteur: VOIX.locuteur,
        lenteur: VOIX.lenteur,
        dossier: DOSSIER,
        repliques: aFaire.map(({ id, texte, fichier }) => ({ id, texte, fichier })),
      }),
    )
  })
}

// Le nouveau manifeste, trié par identifiant (des différences git lisibles)
const manifeste = {
  voix: VOIX.nom,
  licence: VOIX.licence,
  repliques: Object.fromEntries(
    repliques
      .toSorted((a, b) => a.id.localeCompare(b.id))
      .map((r) => [r.id, { fichier: r.fichier, empreinte: r.empreinte, duree: durees[r.id] ?? ancien.repliques[r.id].duree }]),
  ),
}
writeFileSync(MANIFESTE, JSON.stringify(manifeste, null, 2) + '\n')

// Supprime les anciens fichiers qui ne servent plus
const utiles = new Set(repliques.map((r) => r.fichier))
for (const nom of readdirSync(DOSSIER)) {
  if (nom.endsWith('.mp3') && !utiles.has(nom)) {
    unlinkSync(join(DOSSIER, nom))
    console.log(`  supprimé : ${nom}`)
  }
}

// Poids total
const octets = readdirSync(DOSSIER).reduce((t, nom) => t + statSync(join(DOSSIER, nom)).size, 0)
const duree = Object.values(manifeste.repliques).reduce((t, r) => t + r.duree, 0)
console.log(`Total : ${(octets / 1024 / 1024).toFixed(2)} Mo, ${Math.round(duree)} s de parole.`)
