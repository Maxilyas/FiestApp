// L'énigme déchirée, jugée à l'aveugle (le plan du 9 décembre 2026,
// `retours/2026-12-09/l-enigme-dechiree/plan.md`) : un morceau seul ne doit
// pas suffire. Chaque pièce que la règle déchire (`morceauxDe`) donne une
// feuille par morceau ; un joueur simulé ordinaire ne lit que les morceaux
// d'un même rang — jamais deux morceaux de la même pièce, il les
// rassemblerait —, répond au hasard s'il le faut, et le juge du Sphinx dit ce
// qu'un morceau seul a trouvé. Une pièce qu'un morceau seul résout ne se pose
// pas en commun (`commune: false` dans la réserve).
//
//   cd server
//   npx tsx scripts/sphinx-morceaux.ts feuilles <dossier>   # feuille-1.json … feuille-4.json, consigne.md
//   (un joueur par feuille, qui écrit reponses-<rang>.json : [{ "id": "…", "reponse": "…" }])
//   npx tsx scripts/sphinx-morceaux.ts juger <dossier> [--ecrire]
//
// Le dossier ne se committe pas : les réponses des joueurs peuvent être justes,
// et ni un commit ni un compte rendu ne disent une réponse. Ce script n'en
// imprime aucune — des comptes et des numéros de pièces seulement.
import fs from 'node:fs'
import path from 'node:path'
import { SERVEUR } from '../src/racine'
import { enigmesDuSphinx, jugerLaReponse, lireLaReponse, type Enigme } from '../src/core/sphinx'
import { lignesDe, morceauxDe } from '../src/core/enigmeDechiree'

interface Feuille {
  id: string
  sorte: 'énigme' | 'charade' | 'problème'
  titre?: string
  figure?: string
  lignes: string[]
}

const RANGS = 4
const idDe = (numero: string, rang: number) => `${numero}#${rang}`

const CONSIGNE = `# Un morceau d'énigme

Tu es un joueur ordinaire, sur ton téléphone, pas un expert. Chaque fiche de
ta feuille ne te montre qu'**un morceau** d'une énigme, d'une charade (du
livre de 1858 *Un million d'énigmes, charades et logogriphes*) ou d'un
problème de logique : les autres morceaux sont chez d'autres joueurs.

Pour chaque fiche, donne quand même **ta meilleure réponse** — un mot ou deux
pour une énigme ou une charade, un nombre pour un problème —, même au hasard.
Une phrase de réflexion au plus par fiche : tu n'as pas le temps d'en écrire
plus.

- Ne cherche rien en ligne, n'ouvre aucun autre fichier que ta feuille.
- Chaque fiche est une énigme différente : ne relie pas les fiches entre elles.

Écris un tableau JSON, une entrée par fiche, dans l'ordre :
\`[{ "id": "…", "reponse": "…" }]\`
`

function feuilles(dossier: string) {
  fs.mkdirSync(dossier, { recursive: true })
  const parRang: Feuille[][] = Array.from({ length: RANGS }, () => [])
  let pieces = 0
  for (const e of enigmesDuSphinx()) {
    const morceaux = morceauxDe({ ...e, commune: undefined } as Enigme)
    if (!morceaux) continue
    pieces++
    const lignes = lignesDe(e)
    morceaux.forEach((m, k) => {
      parRang[k].push({
        id: idDe(e.numero, k + 1),
        sorte: e.sorte === 'probleme' ? 'problème' : e.sorte === 'charade' ? 'charade' : 'énigme',
        ...(e.probleme && { titre: e.probleme.titre, ...(e.probleme.figure && { figure: e.probleme.figure }) }),
        lignes: m.map(i => lignes[i]),
      })
    })
  }
  // Une feuille par joueur : chacun ne lit que les morceaux d'un rang, jamais deux d'une même pièce.
  parRang.forEach((f, k) => {
    f.sort((a, b) => (a.id < b.id ? -1 : 1))
    fs.writeFileSync(path.join(dossier, `feuille-${k + 1}.json`), JSON.stringify(f, null, 2) + '\n')
  })
  fs.writeFileSync(path.join(dossier, 'consigne.md'), CONSIGNE)
  console.log(`${pieces} pièces déchirées · feuilles : ${parRang.map(f => f.length).join(', ')} fiches`)
}

function juger(dossier: string, ecrire: boolean) {
  const reserve = new Map(enigmesDuSphinx().map(e => [e.numero, e]))
  const trouvees = new Map<string, number[]>()
  const brulees = new Map<string, number[]>()
  let lues = 0
  for (let rang = 1; rang <= RANGS; rang++) {
    const fichier = path.join(dossier, `reponses-${rang}.json`)
    if (!fs.existsSync(fichier)) continue
    for (const { id, reponse } of JSON.parse(fs.readFileSync(fichier, 'utf8')) as { id: string; reponse: unknown }[]) {
      const [numero] = id.split('#')
      const e = reserve.get(numero)
      if (!e || typeof reponse !== 'string') continue
      lues++
      const lu = lireLaReponse(e, reponse)
      if ('refus' in lu) continue
      const verdict = jugerLaReponse(e, lu.lue)
      const ou = verdict === 'juste' ? trouvees : verdict === 'brulant' ? brulees : null
      if (ou) ou.set(numero, [...(ou.get(numero) ?? []), rang])
    }
  }
  const pieces = [...reserve.values()].filter(e => morceauxDe({ ...e, commune: undefined } as Enigme))
  console.log(`${lues} réponses lues · ${pieces.length} pièces déchirées`)
  console.log(`un morceau seul les résout : ${trouvees.size} — ${[...trouvees].map(([n, r]) => `${n} (morceau ${r.join(', ')})`).join(' · ') || 'aucune'}`)
  console.log(`un morceau seul y brûle : ${brulees.size} — ${[...brulees].map(([n, r]) => `${n} (morceau ${r.join(', ')})`).join(' · ') || 'aucune'}`)
  console.log(`restent en commun : ${pieces.length - trouvees.size} (${pieces.filter(e => !trouvees.has(e.numero) && e.sorte === 'probleme').length} problèmes)`)
  if (!ecrire) return
  for (const fichier of ['enigmes.json', 'problemes.json']) {
    const chemin = path.join(SERVEUR, 'content/sphinx', fichier)
    const brut = JSON.parse(fs.readFileSync(chemin, 'utf8')) as Record<string, Record<string, unknown>[]>
    const liste = brut.enigmes ?? brut.problemes
    for (const x of liste) {
      if (trouvees.has(String(x.numero))) x.commune = false
      else delete x.commune
    }
    fs.writeFileSync(chemin, JSON.stringify(brut, null, 2) + '\n')
  }
  console.log('écrit dans la réserve : commune: false sur les pièces qu’un morceau seul résout')
}

const [quoi, dossier, option] = process.argv.slice(2)
if (quoi === 'feuilles' && dossier) feuilles(path.resolve(dossier))
else if (quoi === 'juger' && dossier) juger(path.resolve(dossier), option === '--ecrire')
else {
  console.error('npx tsx scripts/sphinx-morceaux.ts feuilles|juger <dossier> [--ecrire]')
  process.exitCode = 1
}
