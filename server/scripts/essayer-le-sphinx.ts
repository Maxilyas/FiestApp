// Le bac à sable des trois énigmes (le plan du 13 décembre 2026, `retours/2026-12-13/les-trois-enigmes/`) : un vrai
// serveur jetable, les trois énigmes allumées, six habitués prêts à jouer — sans attendre quatre jours de jeu — et
// l'horloge à la main, pour jouer en dix minutes ce qui prend des semaines : la règle, l'énigme tirée au sort pour chacun
// et son binôme, ce que chacun tente, une énigme trouvée dite à l'autre, la place du lendemain, l'énigme changée au bout de
// trois jours, le mot de tous quand les trois sont trouvées.
//
//   npm run build -w client
//   cd server && npx tsx scripts/essayer-le-sphinx.ts            (--port=4321 d'office)
//
// Ouvre l'adresse dans plusieurs navigateurs — ou sur des téléphones du même wifi —, un habitué par navigateur
// (« Me connecter »). Le tirage du soir (le choix du propriétaire du 13 décembre 2026) : les six sont inscrits à la nuit
// d'hier, que la première lecture tire au sort. Puis, dans ce terminal : `demain` les inscrit tous à la nuit qui vient et
// avance d'un jour (une place de plus par énigme ; une manche neuve le lendemain de la fin), `trois` de trois (le Sphinx
// change une énigme que personne n'a trouvée), `quitter`.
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
import { CATEGORIES } from '../../shared/categories'
import { jourDe } from '../../shared/jour'

const Database = createRequire(import.meta.url)('better-sqlite3')
ProfileStore.tirageEclat = () => false

/** La phrase de la maquette du 24 novembre 2026 : elle ne dit la règle d'aucun Divin. */
const INVENTEE = 'Il descend sur qui défie le temps sans jamais perdre l’heure de son rendez-vous'

const piece = (numero: string, sorte: Enigme['sorte'], difficulte: Enigme['difficulte'], vers: string[], solution: string, presque: string[], cle?: string): Enigme => ({
  numero,
  sorte,
  difficulte,
  vers,
  solution,
  ...(cle && { cle }),
  acceptees: [],
  presque,
  page: '1',
  facSimile: 'https://fr.wikisource.org/',
})

/**
 * Neuf pièces inventées, de quoi tenir deux manches et quelques remplaçantes — deux faciles et une moyenne chacune
 * (`MELANGE_D_UNE_MANCHE`), si la réserve le permet.
 */
const PIECES_DU_BAC_A_SABLE: Enigme[] = [
  piece('9001', 'enigme', 'moyenne', ['Je te suis pas à pas sans jamais te toucher,', 'Plus grande le matin, je rapetisse à midi,', 'Le soir je m’allonge, et la nuit je m’enfuis.', 'Éteins la lumière : tu ne me verras plus.'], 'L’ombre', ['le reflet', 'la silhouette']),
  piece('9002', 'enigme', 'facile', ['Plus je vis, plus je rapetisse,', 'Je pleure sans avoir de chagrin,', 'On m’allume quand le jour finit,', 'Et un souffle suffit à ma fin.'], 'La bougie', ['la chandelle']),
  piece('9003', 'charade', 'facile', ['Mon premier miaule sur les toits,', 'Mon second te couvre de la tête aux pieds,', 'Mon tout se pose sur ta tête.'], 'Chapeau', ['la casquette'], 'Chat-peau'),
  piece('9004', 'enigme', 'facile', ['J’ai des aiguilles et ne couds jamais,', 'Je tourne en rond sans avancer,', 'Et je sonne parfois pour te réveiller.'], 'L’horloge', ['la montre', 'le réveil']),
  piece('9005', 'enigme', 'difficile', ['Plus on m’enlève, plus je grandis ;', 'On me creuse, on me bouche,', 'Et qui tombe en moi ne tombe sur rien.'], 'Le trou', ['le puits']),
  piece('9006', 'charade', 'moyenne', ['Mon premier va sur le feu,', 'Mon second compte tes années,', 'Mon tout se mange bien chaud.'], 'Potage', ['la soupe'], 'Pot-âge'),
  piece('9007', 'enigme', 'moyenne', ['Je n’ai ni bouche ni oreilles,', 'Et pourtant je te réponds', 'Dès que tu cries dans la montagne.'], 'L’écho', ['la voix']),
  piece('9008', 'charade', 'difficile', ['Mon premier est plein de vagues,', 'Mon second est le jour d’avant,', 'Mon tout t’émerveille.'], 'Merveille', ['le miracle'], 'Mer-veille'),
  piece('9009', 'enigme', 'facile', ['Je monte et je descends', 'Sans jamais bouger de place.'], 'L’escalier', ['l’échelle']),
]

const HABITUES = [
  ['lea', 'Léa', '🦊'],
  ['tom', 'Tom', '🐻'],
  ['ines', 'Inès', '🐼'],
  ['max', 'Max', '🐸'],
  ['zoe', 'Zoé', '🐙'],
  ['paul', 'Paul', '🦉'],
] as const
const MOT_DE_PASSE = 'sphinx1234'
const UN_JOUR = 24 * 3_600_000

const port = Number(process.argv.find(a => a.startsWith('--port='))?.slice('--port='.length) ?? 4321)

const horloge = { t: Date.now() }
const banc = await demarrer({
  port,
  horlogeDuJour: () => horloge.t,
  baseDeLaCampagne: baseDEssai(12 * CATEGORIES.length, { categories: [...CATEGORIES] }),
  troisEnigmes: true,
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

/**
 * Les six inscrits au tirage d'une nuit, comme s'ils étaient tous passés sur leur accueil ce jour-là : un habitué qui n'ouvre
 * pas son accueil n'est pas tiré, et ici l'on n'en ouvre qu'un ou deux à la fois.
 */
function inscrireTous(jour: string) {
  const d = new Database(banc.quizDbUrl.replace(/^file:/, ''))
  try {
    for (const [login] of HABITUES) {
      const { id } = d.prepare('SELECT id FROM profiles WHERE login = ?').get(login) as { id: string }
      d.prepare(`INSERT OR IGNORE INTO profile_sphinx (profile_id, jour, enigme, divin, etat, proposee_le) VALUES (?, ?, '', '', 'candidat', ?)`).run(id, `candidat:${jour}`, horloge.t)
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
inscrireTous(jourDe(horloge.t - UN_JOUR))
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
Six habitués, « Me connecter » sur l'accueil : ${HABITUES.map(([l]) => l).join(', ')} — mot de passe ${MOT_DE_PASSE}.
Tous inscrits au tirage de la nuit : le premier accueil ouvert la tire au sort — deux par énigme, puis un de plus chaque jour.
Neuf pièces inventées, de l'ombre à l'escalier.
Commandes : demain · trois · quitter
`)

const lignes = readline.createInterface({ input: process.stdin })
lignes.on('line', async ligne => {
  const ordre = ligne.trim().toLowerCase()
  if (ordre === 'quitter' || ordre === 'q') {
    lignes.close()
    await banc.close()
    return
  }
  const jours = ordre === 'demain' ? 1 : ordre === 'trois' ? 3 : 0
  if (!jours) {
    console.log('Commandes : demain · trois · quitter')
    return
  }
  // Tous passés le dernier jour qu'on saute : la nuit qui vient les tire.
  inscrireTous(jourDe(horloge.t + (jours - 1) * UN_JOUR))
  horloge.t += jours * UN_JOUR
  rendreHabitues()
  await banc.redemarrer()
  console.log(`Nous sommes ${date()}. Recharge les accueils : le Sphinx y repasse.`)
})
