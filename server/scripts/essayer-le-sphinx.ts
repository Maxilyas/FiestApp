// Le bac à sable de l'énigme déchirée (le plan du 9 décembre 2026, `retours/2026-12-09/l-enigme-dechiree/`) : un vrai
// serveur jetable, l'énigme déchirée allumée, trois habitués prêts à jouer — sans attendre quatre jours de jeu — et
// l'horloge à la main, pour jouer en dix minutes ce qui prend des semaines : l'intro, les morceaux, ce que chacun tente,
// la bonne réponse et le mot de tous, la fin dite aux autres, le morceau du lendemain, la reprise à sept jours.
//
//   npm run build -w client
//   cd server && npx tsx scripts/essayer-le-sphinx.ts            (--port=4321 d'office)
//
// Ouvre l'adresse dans deux ou trois navigateurs — ou sur des téléphones du même wifi —, un habitué par navigateur
// (« Me connecter »). Puis, dans ce terminal : `demain` avance d'un jour (un morceau de plus pour qui repasse ; une neuve
// le lendemain d'une réponse), `semaine` de sept (le Sphinx reprend une énigme que personne n'a dite), `quitter`.
//
// Ce que le propriétaire ne doit pas voir — il joue aussi : ses pièces sont inventées (aucune du livre), et une phrase
// inventée remplace chaque légende (`phraseInventeeDuSphinx`), comme sur les photos (`rendu-sphinx.ts`). Ses bases sont
// jetables : rien n'en reste à l'arrêt.
import { createRequire } from 'node:module'
import os from 'node:os'
import readline from 'node:readline'
import { baseDEssai, connexionAnimateur, demarrer, ecrire, inscrireProfil } from '../test/banc'
import { ProfileStore } from '../src/auth/profiles'
import { type Enigme } from '../src/core/sphinx'
import { morceauxDe } from '../src/core/enigmeDechiree'
import { CATEGORIES } from '../../shared/categories'

const Database = createRequire(import.meta.url)('better-sqlite3')
ProfileStore.tirageEclat = () => false

/** La phrase de la maquette du 24 novembre 2026 : elle ne dit la règle d'aucun Divin. */
const INVENTEE = 'Il descend sur qui défie le temps sans jamais perdre l’heure de son rendez-vous'

const piece = (numero: string, sorte: Enigme['sorte'], vers: string[], solution: string, presque: string[], cle?: string): Enigme => ({
  numero,
  sorte,
  difficulte: 'moyenne',
  vers,
  solution,
  ...(cle && { cle }),
  acceptees: [],
  presque,
  page: '1',
  facSimile: 'https://fr.wikisource.org/',
})

/** Trois pièces inventées, chacune déchirable : l'ombre (celle de la maquette), la bougie, et une charade. */
const PIECES_DU_BAC_A_SABLE: Enigme[] = [
  piece('9001', 'enigme', ['Je te suis pas à pas sans jamais te toucher,', 'Plus grande le matin, je rapetisse à midi,', 'Le soir je m’allonge, et la nuit je m’enfuis.', 'Éteins la lumière : tu ne me verras plus.'], 'L’ombre', ['le reflet', 'la silhouette']),
  piece('9002', 'enigme', ['Plus je vis, plus je rapetisse,', 'Je pleure sans avoir de chagrin,', 'On m’allume quand le jour finit,', 'Et un souffle suffit à ma fin.'], 'La bougie', ['la chandelle']),
  piece('9003', 'charade', ['Mon premier miaule sur les toits,', 'Mon second te couvre de la tête aux pieds,', 'Mon tout se pose sur ta tête.'], 'Chapeau', ['la casquette'], 'Chat-peau'),
]

const HABITUES = [
  ['lea', 'Léa', '🦊'],
  ['tom', 'Tom', '🐻'],
  ['ines', 'Inès', '🐼'],
] as const
const MOT_DE_PASSE = 'sphinx1234'
const UN_JOUR = 24 * 3_600_000

const port = Number(process.argv.find(a => a.startsWith('--port='))?.slice('--port='.length) ?? 4321)
for (const p of PIECES_DU_BAC_A_SABLE) if (!morceauxDe(p)) throw new Error(`la pièce ${p.numero} ne se déchire pas`)

const horloge = { t: Date.now() }
const banc = await demarrer({
  port,
  horlogeDuJour: () => horloge.t,
  baseDeLaCampagne: baseDEssai(12 * CATEGORIES.length, { categories: [...CATEGORIES] }),
  enigmeDechiree: true,
  enigmesDuSphinx: PIECES_DU_BAC_A_SABLE,
  phraseInventeeDuSphinx: INVENTEE,
})

/** Ses jours joués : les cinq derniers, écrits en base au quiz du jour — il est habitué, quel que soit le jour où l'on est. */
function rendreHabitues() {
  const d = new Database(banc.quizDbUrl.replace(/^file:/, ''))
  try {
    const questions = JSON.stringify(Array.from({ length: 10 }, () => ({ reponses: ['a', 'b'], bonne: 0 })))
    for (const [login] of HABITUES) {
      const { id } = d.prepare('SELECT id FROM profiles WHERE login = ?').get(login) as { id: string }
      for (let i = 1; i <= 5; i++) {
        const jour = new Date(horloge.t - i * UN_JOUR).toISOString().slice(0, 10)
        d.prepare(`INSERT OR IGNORE INTO jour_tirages (jour, questions, annulees, tire_le) VALUES (?, ?, '[]', 1)`).run(jour, questions)
        d.prepare(`INSERT OR IGNORE INTO jour_parties (profile_id, jour, commencee_le, question, servie_le, points, justes, finie_le, xp) VALUES (?, ?, 1, 10, NULL, 900, 6, 2, 0)`).run(id, jour)
      }
    }
  } finally {
    d.close()
  }
}

const admin = await connexionAnimateur(banc.url)
const ouverte = await ecrire(banc.url, '/api/admin/maintenance/pages/sphinx', { etat: 'ouverte' }, admin, 'PUT')
if (!ouverte.ok) throw new Error(`la page du Sphinx ne s’ouvre pas (${ouverte.status})`)
for (const [login, nom, avatar] of HABITUES) await inscrireProfil(banc.url, login, nom, avatar, MOT_DE_PASSE)
rendreHabitues()
// Ce qui s'écrit derrière le dos du serveur ne se lit qu'après son redémarrage.
await banc.redemarrer()

const surLeWifi = Object.values(os.networkInterfaces())
  .flat()
  .filter(i => i && i.family === 'IPv4' && !i.internal)
  .map(i => `http://${i!.address}:${port}`)
const date = () => new Date(horloge.t).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Europe/Paris' })
console.log(`
Le bac à sable du Sphinx est prêt — nous sommes ${date()}.
  Sur ce PC : ${banc.url}
${surLeWifi.map(u => `  Sur un téléphone du même wifi : ${u}`).join('\n')}
Trois habitués, « Me connecter » sur l'accueil : ${HABITUES.map(([l]) => l).join(', ')} — mot de passe ${MOT_DE_PASSE}.
Pièces inventées : l'ombre (« le reflet » brûle), la bougie, et une charade, chapeau.
Commandes : demain · semaine · quitter
`)

const lignes = readline.createInterface({ input: process.stdin })
lignes.on('line', async ligne => {
  const ordre = ligne.trim().toLowerCase()
  if (ordre === 'quitter' || ordre === 'q') {
    lignes.close()
    await banc.close()
    return
  }
  const jours = ordre === 'demain' ? 1 : ordre === 'semaine' ? 7 : 0
  if (!jours) {
    console.log('Commandes : demain · semaine · quitter')
    return
  }
  horloge.t += jours * UN_JOUR
  rendreHabitues()
  await banc.redemarrer()
  console.log(`Nous sommes ${date()}. Recharge les accueils : le Sphinx y repasse.`)
})
