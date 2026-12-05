// La mission du jour du puits du Sphinx (« Résous une corde du puits »), et la contrainte du propriétaire : « il faut que
// le puits soit ouvert pour donner ce genre de missions, et pas avant, sinon les joueurs seront dans l'impossibilité de
// réaliser la mission. » Elle ne se tire que pour qui le puits est ouvert à l'instant du tirage — la règle de la page
// (`puitsFermePour`) —, jamais scellé (la surprise : rien ne le nomme) ni en maintenance, et un testeur la reçoit. Fermé
// après le tirage, le même jour, il ne retient rien. D'abord le tirage et le jugement, en pur ; puis les routes.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import Database from 'better-sqlite3'
import { connexionAnimateur, demarrer, ecrire, inscrireProfil, type Banc } from './banc'
import {
  activiteDesJours,
  AUCUNE_ACTIVITE,
  avancement,
  DECOUVERTES,
  lireLaMission,
  lienDeLaMission,
  RANG_DES_TROIS,
  tirerLesMissions,
  titreDeLaMission,
  type ContexteDuTirage,
  type Mission,
  type MissionsDuJour,
} from '../../shared/missions'
import { MOULES_OUVERTS, ficheOuverte } from '../../shared/puits/catalogue'
import { CHUTE_DE_L_ATELIER, verifier, type Geste } from '../../shared/puits/socle'
import type { Corde } from '../../shared/puits/catalogue'
import type { EnigmeProposee, PageDuPuits, PartieDuPuits } from '../../shared/puits/vues'
import { faitesARetenir, THEMES_DES_DEFIS } from '../src/core/missions'
import type { LigneDeMission } from '../src/auth/profiles'
import { ProfileStore } from '../src/auth/profiles'

// L'Éclat est un tirage, et le premier fait tomber un palier : ici, il ne décide de rien.
ProfileStore.tirageEclat = () => false

const AUJOURDHUI = '2026-11-29'
const CONTEXTE: ContexteDuTirage = {
  decouvertesJouees: new Set(),
  defiFini: false,
  aRevoir: 0,
  hier: [],
  avantHier: [],
  cabinet: true,
  adversaires: true,
  themes: THEMES_DES_DEFIS,
}
const tirages = (c: Partial<ContexteDuTirage>, n = 800) => Array.from({ length: n }, (_, i) => tirerLesMissions(`p${i}|${AUJOURDHUI}`, { ...CONTEXTE, ...c }))

// ── Le tirage et le jugement, en pur ──────────────────────────────────────

test('une mission du puits ne se tire que devant une porte ouverte : ni sans le mot, ni fermée', () => {
  assert.ok(DECOUVERTES.includes('puits'))
  for (const c of [{}, { puits: false }]) {
    assert.ok(!tirages(c).some(m => m.some(x => x.sorte === 'puits')), `tirée porte fermée (${JSON.stringify(c)})`)
  }
  const ouverte = tirages({ puits: true }).flatMap(m => m.filter(x => x.sorte === 'puits'))
  assert.ok(ouverte.length > 20, `${ouverte.length} tirées sur 800 portes ouvertes`)
  // Une découverte, la troisième, cible une corde.
  assert.ok(tirages({ puits: true }).every(m => m.every((x, i) => x.sorte !== 'puits' || (i === 2 && x.cible === 1))))
})

test('une porte fermée laisse les tirages d’avant tels quels : le puits n’en change aucun', () => {
  const sans = tirages({})
  const faux = tirages({ puits: false })
  assert.deepEqual(faux, sans)
})

test('jamais deux jours de suite, et une mission relue se lit', () => {
  const hier: Mission[] = [{ sorte: 'puits', cible: 1 }]
  assert.ok(!tirages({ puits: true, hier }).some(m => m[2].sorte === 'puits'))
  assert.deepEqual(lireLaMission({ sorte: 'puits', cible: 1 }), { sorte: 'puits', cible: 1 })
  assert.equal(titreDeLaMission({ sorte: 'puits', cible: 1 }), 'Résous une corde du puits')
  assert.equal(lienDeLaMission({ sorte: 'puits', cible: 1 }).href, '/puits')
})

test('elle se juge des parties du puits : une corde résolue qui a fait descendre, ce jour-là seulement', () => {
  const midi = Date.UTC(2026, 10, 29, 11)
  const hier = Date.UTC(2026, 10, 28, 11)
  const jours = activiteDesJours({ jour: [], jourParCategorie: [], series: [], reponses: [], soirees: [], puits: [midi, hier] })
  const m: Mission = { sorte: 'puits', cible: 1 }
  assert.equal(avancement(m, jours.get(AUJOURDHUI)!), 1)
  assert.equal(avancement(m, jours.get('2026-11-28')!), 1)
  assert.equal(avancement(m, AUCUNE_ACTIVITE), 0)
  // Sans la lecture du puits, rien ne se compte.
  assert.equal(activiteDesJours({ jour: [], jourParCategorie: [], series: [], reponses: [], soirees: [] }).size, 0)
})

test('le puits fermé après le tirage ne retient rien : sa mission compte, ses trois missions et son tampon avec', () => {
  const ligne = (rang: number, mission: Mission): LigneDeMission => ({ jour: AUJOURDHUI, rang, mission, faiteLe: null })
  const lignes: LigneDeMission[] = [
    ligne(0, { sorte: 'jour', cible: 1 }),
    ligne(1, { sorte: 'sentier-justes', cible: 10 }),
    ligne(2, { sorte: 'puits', cible: 1 }),
    { jour: AUJOURDHUI, rang: RANG_DES_TROIS, mission: null, faiteLe: null },
  ]
  const faits = { ...AUCUNE_ACTIVITE, quizDuJour: { finie: true, justes: 5, questions: 10 }, justesAuxSentiers: 10 }
  const activites = new Map([[AUJOURDHUI, faits]])
  const maintenant = Date.UTC(2026, 10, 29, 11)
  // Ouvert : la corde reste à résoudre, les trois ne sont pas faites.
  assert.deepEqual(faitesARetenir(lignes, activites, AUJOURDHUI, maintenant, false).map(f => f.rang), [0, 1])
  // Fermé : elle ne bloque rien.
  assert.deepEqual(faitesARetenir(lignes, activites, AUJOURDHUI, maintenant, true).map(f => f.rang), [0, 1, 2, RANG_DES_TROIS])
  // Une mission d'un jour passé ne se dispense pas : la porte d'alors était ouverte.
  const passees = lignes.map(l => ({ ...l, jour: '2026-11-28' }))
  assert.deepEqual(faitesARetenir(passees, new Map([['2026-11-28', faits]]), AUJOURDHUI, maintenant, true).map(f => f.rang), [0, 1])
})

// ── Par les routes ────────────────────────────────────────────────────────

type Reponse = { status: number; corps: any }
const lire = (banc: Banc, cookie: string, chemin: string): Promise<Reponse> =>
  fetch(`${banc.url}${chemin}`, { headers: { Cookie: cookie } }).then(async r => ({ status: r.status, corps: await r.json() }))
const poster = (banc: Banc, cookie: string, chemin: string, corps: unknown = {}): Promise<Reponse> =>
  ecrire(banc.url, chemin, corps, cookie).then(async r => ({ status: r.status, corps: await r.json() }))
const missionsDe = async (banc: Banc, cookie: string): Promise<MissionsDuJour> => {
  const r = await lire(banc, cookie, '/api/joueur/missions')
  assert.equal(r.status, 200, JSON.stringify(r.corps))
  return r.corps
}
const duPuits = (m: MissionsDuJour) => m.missions.find(x => x.sorte === 'puits')
const enBase = <T>(banc: Banc, faire: (db: Database.Database) => T): T => {
  const db = new Database(banc.quizDbUrl.replace(/^file:/, ''))
  try { return faire(db) } finally { db.close() }
}
const etat = async (banc: Banc, admin: string, etatDuPuits: 'ouverte' | 'bientot' | 'maintenance') =>
  assert.equal((await ecrire(banc.url, '/api/admin/maintenance/pages/puits', { etat: etatDuPuits }, admin, 'PUT')).status, 200)
const solutionDe = (corde: Corde): Geste[] => {
  const f = ficheOuverte(corde)!
  return verifier(MOULES_OUVERTS[f.moule]!, f).solution!.map(coup => ({ coup }))
}

let numero = 0
/** Des profils neufs, un par un, jusqu'à ce que `jusque` en dise assez : le tirage est un hasard, on tire jusqu'à l'avoir. */
async function profils<T>(banc: Banc, n: number, apres: (cookie: string, id: string) => Promise<T | null>, cap = 250): Promise<T[]> {
  const trouves: T[] = []
  for (let i = 0; trouves.length < n; i++) {
    assert.ok(i < cap, `${trouves.length} sur ${n} trouvés en ${cap} profils`)
    const login = `pm-${++numero}`
    const cookie = await inscrireProfil(banc.url, login, `Joueur ${numero}`)
    const db = new Database(banc.quizDbUrl.replace(/^file:/, ''))
    const id = (db.prepare('SELECT id FROM profiles WHERE login = ?').get(login) as { id: string }).id
    db.close()
    const t = await apres(cookie, id)
    if (t !== null) trouves.push(t)
  }
  return trouves
}

test('le puits scellé ou en maintenance ne donne jamais la mission — et ne se nomme pas — ; ouvert, il la donne, et la corde résolue la fait', async () => {
  // Le 29 novembre 2026, à 9 h à Paris. Le puits naît scellé sur un banc hors production.
  const banc = await demarrer({ horlogeDuJour: () => Date.UTC(2026, 10, 29, 8) })
  try {
    const admin = await connexionAnimateur(banc.url)
    // Scellé : trente profils, aucune mission du puits, aucun mot du puits dans leurs missions.
    for (const m of await profils(banc, 30, async c => await missionsDe(banc, c))) {
      assert.equal(m.missions.length, 3)
      assert.equal(duPuits(m), undefined, 'tirée devant un puits scellé')
      assert.ok(!/puits/i.test(JSON.stringify(m)), 'le puits est nommé à un joueur pour qui il est scellé')
    }
    // En maintenance : de même.
    await etat(banc, admin, 'maintenance')
    for (const m of await profils(banc, 30, async c => await missionsDe(banc, c))) assert.equal(duPuits(m), undefined, 'tirée en maintenance')

    // Scellé encore, mais un testeur y entre en avant-première : il la reçoit.
    await etat(banc, admin, 'bientot')
    const [testeur] = await profils(banc, 1, async (c, id) => {
      assert.equal((await ecrire(banc.url, `/api/admin/maintenance/pages/puits/testeurs/${id}`, {}, admin, 'PUT')).status, 200)
      return duPuits(await missionsDe(banc, c)) ? c : null
    })
    assert.ok(testeur, 'un testeur la reçoit')

    // Ouvert à tous : elle se tire, avec ses mots, son lien et rien de fait.
    await etat(banc, admin, 'ouverte')
    const [lea, tom] = await profils(banc, 2, async c => (duPuits(await missionsDe(banc, c)) ? c : null))
    const vue = duPuits(await missionsDe(banc, lea))!
    assert.deepEqual([vue.titre, vue.lien.href, vue.famille, vue.cible, vue.avance, vue.faite], ['Résous une corde du puits', '/puits', 'decouverte', 1, 0, false])

    // Une énigme de l'atelier, même résolue, ne la fait pas — pas même celle qui fait descendre d'un palier, trouvée
    // pour la première fois (le 5 décembre 2026) : la mission veut une vraie corde, le choix du propriétaire.
    const atelier = (await poster(banc, tom, '/api/puits/parties', { enigme: 'loup-chevre-chou' })).corps as PartieDuPuits
    const finAtelier = (await poster(banc, tom, `/api/puits/parties/${atelier.id}/gestes`, { depuis: 0, gestes: solutionDe({ id: 'loup-chevre-chou' }) })).corps.fin
    assert.equal(finAtelier.issue, 'gagnee')
    assert.equal(finAtelier.chute, CHUTE_DE_L_ATELIER, 'elle fait descendre')
    assert.equal(duPuits(await missionsDe(banc, tom))!.avance, 0, 'l’atelier a fait la mission')
    // Une corde prise à un palier qu'il a quitté se finit comme à l'atelier : elle non plus ne fait pas la mission.
    const quittee = (await poster(banc, tom, '/api/puits/parties', { enigme: 'fontaine-5-3' })).corps as PartieDuPuits
    enBase(banc, db => db.prepare("UPDATE puits_parties SET origine = 'puits', palier = 0 WHERE id = ?").run(quittee.id))
    const finQuittee = (await poster(banc, tom, `/api/puits/parties/${quittee.id}/gestes`, { depuis: 0, gestes: solutionDe({ id: 'fontaine-5-3' }) })).corps.fin
    assert.deepEqual([finQuittee.issue, finQuittee.chute], ['gagnee', CHUTE_DE_L_ATELIER])
    assert.equal(enBase(banc, db => (db.prepare('SELECT origine FROM puits_parties WHERE id = ?').get(quittee.id) as { origine: string }).origine), 'atelier', 'elle s’écrit telle')
    assert.equal(duPuits(await missionsDe(banc, tom))!.avance, 0, 'une corde d’un palier quitté a fait la mission')

    // Une corde du palier résolue la fait, et le dit une fois.
    let page = (await lire(banc, lea, '/api/puits')).corps as PageDuPuits
    const seRejoue = (c: EnigmeProposee) => !!MOULES_OUVERTS[c.moule] && !!ficheOuverte(c.corde) && !!verifier(MOULES_OUVERTS[c.moule]!, ficheOuverte(c.corde)!).solution
    for (let essais = 0; !page.cordes.some(seRejoue); essais++) {
      assert.ok(essais < 50, 'aucune corde à rejouer en cinquante tirages')
      await poster(banc, lea, '/api/puits/cordes', {})
      page = (await lire(banc, lea, '/api/puits')).corps as PageDuPuits
    }
    const rang = page.cordes.findIndex(seRejoue)
    const partie = (await poster(banc, lea, '/api/puits/parties', { corde: rang })).corps as PartieDuPuits
    const fin = (await poster(banc, lea, `/api/puits/parties/${partie.id}/gestes`, { depuis: 0, gestes: solutionDe(partie.corde) })).corps.fin
    assert.ok(fin.chute > 0, 'la corde fait descendre')
    const faite = await missionsDe(banc, lea)
    assert.deepEqual([duPuits(faite)!.faite, duPuits(faite)!.avance], [true, 1])
    assert.deepEqual(faite.nouvelles, [duPuits(faite)!.rang])
    assert.deepEqual((await missionsDe(banc, lea)).nouvelles, [], 'dite une fois')
  } finally {
    await banc.close()
  }
})

test('le puits fermé après le tirage, le même jour, ne bloque ni la mission, ni les trois, ni le tampon', async () => {
  const banc = await demarrer({ horlogeDuJour: () => Date.UTC(2026, 10, 29, 8) })
  try {
    const admin = await connexionAnimateur(banc.url)
    await etat(banc, admin, 'ouverte')
    const [cookie] = await profils(banc, 1, async c => (duPuits(await missionsDe(banc, c)) ? c : null))
    const avant = await missionsDe(banc, cookie)
    assert.equal(duPuits(avant)!.faite, false)
    assert.equal(avant.trois, false)
    // Maintenance : la corde n'est plus à sa portée, et la mission compte — sans se changer, ni changer les autres.
    await etat(banc, admin, 'maintenance')
    const fermee = await missionsDe(banc, cookie)
    assert.equal(fermee.missions.length, 3)
    assert.equal(duPuits(fermee)!.faite, true)
    assert.deepEqual(
      fermee.missions.filter(m => m.sorte !== 'puits').map(m => m.faite),
      [false, false],
      'les autres missions restent à faire',
    )
    // Rouvert : elle reste faite, une fois.
    await etat(banc, admin, 'ouverte')
    assert.equal(duPuits(await missionsDe(banc, cookie))!.faite, true)
  } finally {
    await banc.close()
  }
})

test('la ligne des missions ne coûte pas un aller-retour de plus, puits ouvert : ses cordes partent avec ses parties', async () => {
  // Le compteur d'allers-retours de `missions-charge.test.ts` y reste, porte fermée ; ici, porte ouverte, la même borne.
  const banc = await demarrer({ horlogeDuJour: () => Date.UTC(2026, 10, 29, 8) })
  try {
    const admin = await connexionAnimateur(banc.url)
    await etat(banc, admin, 'ouverte')
    const [cookie] = await profils(banc, 1, async c => (duPuits(await missionsDe(banc, c)) ? c : null))
    const sqls: string[] = []
    const { Sqlite3Client } = await import('@libsql/client/sqlite3')
    const proto = Sqlite3Client.prototype as unknown as Record<'execute' | 'batch', (...a: unknown[]) => Promise<unknown>>
    const origines = { execute: proto.execute, batch: proto.batch }
    let actif = false
    for (const methode of ['execute', 'batch'] as const) {
      proto[methode] = async function (this: unknown, ...args: unknown[]) {
        if (actif) {
          const premiere = (methode === 'batch' ? (args[0] as unknown[])[0] : args[0]) as string | { sql: string }
          sqls.push(typeof premiere === 'string' ? premiere : premiere.sql)
        }
        return origines[methode].apply(this, args)
      }
    }
    try {
      actif = true
      await missionsDe(banc, cookie)
      actif = false
    } finally {
      proto.execute = origines.execute
      proto.batch = origines.batch
    }
    assert.ok(sqls.length <= 3, `${sqls.length} allers-retours :\n${sqls.join('\n')}`)
    // Et ses cordes ne se lisent jamais par un scan de la table : l'index partiel les tient.
    const db = new Database(banc.quizDbUrl.replace(/^file:/, ''))
    try {
      const plan = db
        .prepare(`EXPLAIN QUERY PLAN SELECT finie_le FROM puits_parties WHERE profile_id = ? AND issue = 'gagnee' AND chute > 0 AND origine = 'puits' AND finie_le >= ?`)
        .all('x', 0)
        .map(r => String((r as { detail: string }).detail))
        .join(' ')
      // L'index des descentes, qui tient aussi l'origine (le 5 décembre 2026 : l'atelier fait descendre, sans faire la
      // mission) ; celui d'avant, qui ne la tenait pas, est parti — deux au même début, SQLite choisit à l'aveugle.
      assert.match(plan, /COVERING INDEX idx_puits_parties_descentes/, plan)
      assert.deepEqual(db.prepare(`SELECT name FROM sqlite_master WHERE type = 'index' AND name = 'idx_puits_parties_resolues'`).all(), [])
    } finally {
      db.close()
    }
  } finally {
    await banc.close()
  }
})
