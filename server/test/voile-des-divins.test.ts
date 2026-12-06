// Un Divin descendu se dévoile à tous (le choix du propriétaire du 6 décembre
// 2026) : « Si quelqu'un obtient un divin aléatoirement, ça affiche la phrase
// et l'image. Si via l'énigme on a juste la phrase, ça affiche la phrase. Pour
// l'avatar il faut que quelqu'un l'obtienne pour qu'il soit dévoilé » — et
// « il ne faut pas avoir une énigme sur un divin déjà dévoilé ». Son bijou
// dans la collection de chacun, chez qui ; sa légende à la demande ; sa
// première descente annoncée sur l'accueil ; le Sphinx qui ne le cherche
// plus ; la salle des Divins du classement des collections qui le montre sans
// attendre son relevé. Jamais comment, ni où, ni quand (invariant 21).
//
// Sur un serveur jetable, la légende de chaque Divin remplacée par une phrase
// inventée (`phraseInventeeDuSphinx`) : rien de vrai ne s'écrit ici. Rangé en
// dernier par son nom : un fichier de plus ne décale aucune tranche de la CI
// (règle `tests.md`).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import Database from 'better-sqlite3'
import { connexionAnimateur, demarrer, ecrire, inscrireProfil, relireJusqua, type Banc } from './banc'
import { ProfileStore } from '../src/auth/profiles'
import { ORDRE_DU_SPHINX } from '../src/core/sphinx'
import { minuitDe } from '../../shared/qg'

ProfileStore.tirageEclat = () => false

const INVENTEE = 'Il descend sur qui défie le temps sans jamais perdre l’heure de son rendez-vous.'

/** Midi à Paris, un jour de septembre 2026 (heure d'été, UTC+2). */
const midi = (jour: number) => Date.UTC(2026, 8, jour, 10, 0)

interface Horloge {
  t: number
}

async function avecBanc(debut: number, scenario: (banc: Banc, horloge: Horloge) => Promise<void>) {
  const horloge = { t: debut }
  const banc = await demarrer({ horlogeDuJour: () => horloge.t, phraseInventeeDuSphinx: INVENTEE })
  try {
    await scenario(banc, horloge)
  } finally {
    await banc.close()
  }
}

function base<T>(banc: Banc, fn: (db: Database.Database) => T): T {
  const db = new Database(banc.quizDbUrl.replace(/^file:/, ''))
  try {
    return fn(db)
  } finally {
    db.close()
  }
}

const idDe = (banc: Banc, login: string) => base(banc, db => (db.prepare('SELECT id FROM profiles WHERE login = ?').get(login) as { id: string }).id)
const lire = (banc: Banc, cookie: string, chemin: string) =>
  fetch(`${banc.url}${chemin}`, { headers: { Cookie: cookie } }).then(async r => ({ status: r.status, corps: (await r.json()) as any }))
const poster = (banc: Banc, cookie: string, chemin: string, corps: unknown = {}) =>
  ecrire(banc.url, chemin, corps, cookie).then(async r => ({ status: r.status, corps: (await r.json()) as any }))
const lesDivins = async (banc: Banc, cookie: string) => {
  const r = await lire(banc, cookie, '/api/joueur/divins')
  assert.equal(r.status, 200, r.corps.error)
  return r.corps.divins as any[]
}
const sonAccueil = async (banc: Banc, cookie: string) => {
  const r = await lire(banc, cookie, '/api/joueur/moi?accueil')
  assert.equal(r.status, 200, r.corps.error)
  return r.corps.profile
}
const descentesAnnoncees = (accueil: any) => (accueil.annonces ?? []).filter((a: any) => a.sorte === 'divin')

/** Joue toute la partie du jour : `juste(i)` dit s'il trouve la question i, chaque réponse part au bout de `delai(i)` millisecondes. */
async function jouer(banc: Banc, horloge: Horloge, cookie: string, juste: (i: number) => boolean = () => true, delai: (i: number) => number = () => 5000) {
  let etat = (await poster(banc, cookie, '/api/jour/commencer')).corps
  const questions = base(banc, db =>
    JSON.parse((db.prepare('SELECT questions FROM jour_tirages WHERE jour = ?').get(etat.jour) as { questions: string }).questions),
  ) as { bonne: number; reponses: string[] }[]
  while (etat.question) {
    const i = etat.question.index
    horloge.t += delai(i)
    const bonne = questions[i].bonne
    const r = await poster(banc, cookie, '/api/jour/repondre', { jour: etat.jour, index: i, choix: juste(i) ? bonne : (bonne + 1) % questions[i].reponses.length })
    assert.equal(r.status, 200, r.corps.error)
    etat = (await poster(banc, cookie, '/api/jour/suivante')).corps
  }
  return etat
}

/** Un Divin rangé à la main sur un profil, comme s'il était descendu ce jour-là : `banc.redemarrer()` le fait relire. */
function poserUnDivin(banc: Banc, login: string, cle: string, le: number) {
  base(banc, db =>
    db
      .prepare(`INSERT INTO profile_badges (profile_id, badge, soiree_id, space_id, emoji, title, created_at) VALUES (?, ?, '#essai', '', '✨', 'Divin', ?)`)
      .run(idDe(banc, login), cle, le),
  )
}

test('un Divin descendu se montre à tous, chez qui — sa légende à la demande seulement, et jamais un masqué nommé', () =>
  avecBanc(midi(26), async (banc, horloge) => {
    const alice = await inscrireProfil(banc.url, 'alice', 'Alice', '🦊')
    const bob = await inscrireProfil(banc.url, 'bob', 'Bob', '🐻')
    const cleo = await inscrireProfil(banc.url, 'cleo', 'Cléo', '🐙')
    // Personne n'en tient : rien ne se montre.
    assert.deepEqual(await lesDivins(banc, bob), [])

    // Alice fait descendre le Séraphin en jouant — la vraie route, rangé par `ranger`, sans relire la base.
    const fin = await jouer(banc, horloge, alice, () => true, () => 2000)
    assert.deepEqual((fin.divins ?? []).map((d: any) => d.key), ['dv:seraphin'])

    // Bob le voit : chez Alice, l'avatar qu'elle porte — rien de sa légende, ni de l'heure ou de la partie.
    const vuParBob = await lesDivins(banc, bob)
    assert.deepEqual(
      vuParBob.map(d => ({ ...d, chez: d.chez.map(({ id, nom, avatar }: any) => ({ id, nom, avatar })) })),
      [{ key: 'dv:seraphin', chez: [{ id: idDe(banc, 'alice'), nom: 'Alice', avatar: '🦊' }], autres: 0 }],
    )
    assert.deepEqual(Object.keys(vuParBob[0]).sort(), ['autres', 'chez', 'key'], 'ni où, ni quand, ni comment')
    assert.ok(!JSON.stringify(vuParBob).includes(INVENTEE.slice(0, 12)), 'la légende ne part pas avant qu’il la choisisse')
    // Alice, elle, le porte : sa légende, et personne d'autre chez qui.
    assert.deepEqual(await lesDivins(banc, alice), [{ key: 'dv:seraphin', chez: [], autres: 0, aLui: true, legende: INVENTEE }])

    // Bob choisit de lire sa légende : à lui pour de bon — pas à Cléo.
    const lue = await poster(banc, bob, '/api/joueur/divins/legende', { divin: 'dv:seraphin' })
    assert.equal(lue.status, 200, lue.corps.error)
    assert.equal(lue.corps.divin.legende, INVENTEE)
    assert.equal((await lesDivins(banc, bob))[0].legende, INVENTEE)
    assert.equal((await lesDivins(banc, cleo))[0].legende, undefined)
    // Un Divin descendu sur personne, un Divin inconnu : sa légende ne se lit pas.
    assert.equal((await poster(banc, cleo, '/api/joueur/divins/legende', { divin: 'dv:chronos' })).status, 409)
    assert.equal((await poster(banc, cleo, '/api/joueur/divins/legende', { divin: 'dv:personne' })).status, 400)
    assert.equal((await lire(banc, '', '/api/joueur/divins')).status, 401, 'un invité sans profil n’a pas de collection')

    // Alice masquée du classement : son Divin reste dévoilé, mais elle ne se nomme plus chez les autres.
    const admin = await connexionAnimateur(banc.url)
    assert.equal((await ecrire(banc.url, '/api/admin/jour/masquer', { profileId: idDe(banc, 'alice'), masque: true }, admin)).status, 200)
    assert.deepEqual((await lesDivins(banc, cleo))[0], { key: 'dv:seraphin', chez: [], autres: 1 })
  }))

test('sa première descente s’annonce une fois sur l’accueil de chacun — jamais à son porteur, ni l’heure ni la partie', () =>
  avecBanc(midi(26), async (banc, horloge) => {
    const alice = await inscrireProfil(banc.url, 'alice', 'Alice', '🦊')
    const bob = await inscrireProfil(banc.url, 'bob', 'Bob', '🐻')
    assert.deepEqual(descentesAnnoncees(await sonAccueil(banc, bob)), [])
    await jouer(banc, horloge, alice, () => true, () => 2000)

    // Le Sphinx fermé pour lui — sa page « bientôt » sur une base neuve —, l'annonce paraît quand même.
    const annonces = descentesAnnoncees(await sonAccueil(banc, bob))
    assert.deepEqual(
      annonces.map((a: any) => ({ ...a, chez: { nom: a.chez.nom, avatar: a.chez.avatar } })),
      [{ id: 'divin:dv:seraphin', sorte: 'divin', divin: { key: 'dv:seraphin', nom: 'Le Séraphin' }, chez: { nom: 'Alice', avatar: '🦊' }, le: minuitDe(horloge.t) }],
    )
    assert.deepEqual(Object.keys(annonces[0]).sort(), ['chez', 'divin', 'id', 'le', 'sorte'], 'ni où, ni comment ; le jour, à minuit')
    assert.deepEqual(descentesAnnoncees(await sonAccueil(banc, alice)), [], 'son porteur a eu sa carte en fin de partie')

    // Montrée, retenue : elle ne se redit plus.
    assert.equal((await poster(banc, bob, '/api/joueur/divins/annonce', { divin: 'dv:seraphin' })).status, 200)
    assert.deepEqual(descentesAnnoncees(await sonAccueil(banc, bob)), [])
    assert.equal((await poster(banc, bob, '/api/joueur/divins/annonce', { divin: 'dv:chronos' })).status, 400, 'descendu sur personne')

    // Un second porteur ne l'annonce pas de nouveau : la première descente seule (« +N » dans l'album).
    const cleo = await inscrireProfil(banc.url, 'cleo', 'Cléo', '🐙')
    await jouer(banc, horloge, cleo, () => true, () => 2000)
    assert.deepEqual(descentesAnnoncees(await sonAccueil(banc, bob)), [])
    assert.deepEqual((await lesDivins(banc, bob))[0].chez.map((p: any) => p.nom), ['Alice', 'Cléo'])
  }))

test('le Sphinx ne cherche plus un Divin descendu : le Divin du moment passe au suivant, et sa phrase se lit comme une retrouvée', () =>
  avecBanc(midi(26), async banc => {
    const admin = await connexionAnimateur(banc.url)
    assert.equal((await ecrire(banc.url, '/api/admin/maintenance/pages/sphinx', { etat: 'ouverte' }, admin, 'PUT')).status, 200)
    await inscrireProfil(banc.url, 'alice', 'Alice', '🦊')
    const bob = await inscrireProfil(banc.url, 'bob', 'Bob', '🐻')
    const [premier, second] = ORDRE_DU_SPHINX
    const avant = (await lire(banc, bob, '/api/joueur/sphinx')).corps
    assert.equal(avant.phrase.divin.key, premier)

    // Le Divin du moment descend sur Alice.
    poserUnDivin(banc, 'alice', premier, midi(26))
    await banc.redemarrer()
    const apres = (await lire(banc, bob, '/api/joueur/sphinx')).corps
    assert.equal(apres.phrase.divin.key, second, 'le suivant prend sa place')
    const devoilee = apres.reconstituees.find((p: any) => p.divin.key === premier)
    assert.deepEqual([devoilee?.descendu, devoilee?.reconstituee, devoilee?.aDevoiler, devoilee?.legende], [true, false, true, undefined])

    // Il la lit par le Sphinx : la même ligne que la légende de l'album.
    const lue = await poster(banc, bob, '/api/joueur/sphinx/phrase', { divin: premier })
    assert.equal(lue.status, 200, lue.corps.error)
    assert.equal(lue.corps.phrase.legende, INVENTEE)
    assert.equal((await lesDivins(banc, bob)).find(d => d.key === premier)?.legende, INVENTEE)

    // Hors de la porte du Sphinx : sa page en maintenance, la collection les montre encore, et leur légende se lit.
    assert.equal((await ecrire(banc.url, '/api/admin/maintenance/pages/sphinx', { etat: 'maintenance' }, admin, 'PUT')).status, 200)
    const cleo = await inscrireProfil(banc.url, 'cleo', 'Cléo', '🐙')
    assert.deepEqual((await lesDivins(banc, cleo)).map(d => d.key), [premier])
    assert.equal((await poster(banc, cleo, '/api/joueur/divins/legende', { divin: premier })).status, 200)
  }))

test('la salle des Divins du classement des collections le montre sans attendre le relevé suivant', () =>
  avecBanc(midi(26), async (banc, horloge) => {
    const alice = await inscrireProfil(banc.url, 'alice', 'Alice', '🦊')
    const bob = await inscrireProfil(banc.url, 'bob', 'Bob', '🐻')
    const page = () => lire(banc, bob, '/api/collectionneurs').then(r => r.corps)
    // Le premier relevé se fait en fond : on l'attend.
    await relireJusqua(page, c => !c.enPreparation)
    assert.deepEqual((await page()).divins, [])
    await jouer(banc, horloge, alice, () => true, () => 2000)
    // Sa fiche se refait derrière sa descente : la salle le montre à la visite suivante, chez elle.
    const apres = await relireJusqua(page, c => c.divins.length > 0)
    assert.deepEqual(apres.divins, [{ cle: 'dv:seraphin', porteurs: [idDe(banc, 'alice')] }])
  }))
