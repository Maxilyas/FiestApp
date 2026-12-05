// Le Divin du puits du Sphinx (le 29 novembre 2026) : Hadès. Sa règle en dérivation pure, puis sur un serveur jetable,
// par les routes du puits : il descend dans la fin de la corde qui le mérite, avec son récit, rangé sous elle — et ne
// redescend pas. Le magasin du puits n'apporte que des faits (`CordeDuDivin`) : la règle vit dans `core/divins.ts`, et
// nulle part ailleurs (invariant 21, que `divins.test.ts` garde pour tout le dépôt).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import Database from 'better-sqlite3'
import { connexionAnimateur, demarrer, ecrire, inscrireProfil, type Banc } from './banc'
import { ProfileStore } from '../src/auth/profiles'
import { divinsDuPuits, type CordeDuDivin } from '../src/core/divins'
import { DIVINS } from '../../shared/divins'
import { FICHES_OUVERTES, MOULES_OUVERTS, ficheOuverte, type Corde } from '../../shared/puits/catalogue'
import { FICHES_A_SECRET } from '../src/core/secretsDuPuits'
import type { FicheDeDevinette } from '../src/core/secretsDuPuits/devinette'
import { nomDuJour } from '../src/core/puits'
import { chuteDe, niveauxDuPalier, verifier, type Geste } from '../../shared/puits/socle'
import type { EnigmeProposee, FinDUnePartie, PageDuPuits, PartieDuPuits } from '../../shared/puits/vues'

ProfileStore.tirageEclat = () => false

// ── 1. La règle, en dérivation pure ───────────────────────────────────────

const corde = (plus: Partial<CordeDuDivin>): CordeDuDivin => ({ avant: 298, apres: 301, niveau: 5, etoiles: 3, premiereTentative: true, ...plus })

test('Hadès : une de ses portes passée par une énigme du plus haut niveau, à trois étoiles, à la première tentative', () => {
  assert.deepEqual(divinsDuPuits(corde({})), ['dv:hades'])
  assert.deepEqual(divinsDuPuits(corde({ avant: 299, apres: 300 })), ['dv:hades'], 'la porte même compte : y arriver, c’est la passer')
  // Chaque part manque à son tour.
  assert.deepEqual(divinsDuPuits(corde({ niveau: 4 })), [], 'une énigme moins dure')
  assert.deepEqual(divinsDuPuits(corde({ etoiles: 2 })), [], 'deux étoiles')
  assert.deepEqual(divinsDuPuits(corde({ premiereTentative: false })), [], 'recommencée, ou déjà faite')
  // Entre deux portes, la plus belle des cordes ne fait rien ; ni au-dessus de la première.
  assert.deepEqual(divinsDuPuits(corde({ avant: 300, apres: 303 })), [], 'la porte est déjà derrière lui')
  assert.deepEqual(divinsDuPuits(corde({ avant: 294, apres: 297 })), [], 'pas encore à la porte')
  assert.deepEqual(divinsDuPuits(corde({ avant: 198, apres: 201 })), [], 'trop haut : ce n’est pas une de ses portes')
  assert.deepEqual(divinsDuPuits(corde({ avant: 98, apres: 101 })), [], 'le palier du dernier légendaire n’est pas chez lui')
  // Une porte manquée n'est pas la dernière.
  assert.deepEqual(divinsDuPuits(corde({ avant: 398, apres: 401 })), ['dv:hades'], 'la porte suivante')
  assert.deepEqual(divinsDuPuits(corde({ avant: 1097, apres: 1100 })), ['dv:hades'], 'sans fin')
})

test('Hadès reste atteignable depuis que les niveaux des cordes se tirent : avant chaque porte, un palier tend le plus haut niveau', () => {
  // Le 1er décembre 2026, les niveaux des cordes se tirent (`niveauxDuPalier`) : la plus dure n'est plus toujours du
  // plus haut niveau, au fond. Avant chacune de ses portes, l'un des trois paliers d'où une corde la fait passer en tend
  // un — et cette corde-là le fait descendre.
  for (let porte = 300; porte <= 3000; porte += 100) {
    const depuis = [porte - 3, porte - 2, porte - 1].filter(p => niveauxDuPalier(p)[2] === 5)
    assert.ok(depuis.length > 0, `aucun palier ne tend le plus haut niveau avant la porte ${porte}`)
    for (const p of depuis) assert.deepEqual(divinsDuPuits(corde({ avant: p, apres: p + chuteDe(5, p) })), ['dv:hades'], `depuis le palier ${p}`)
  }
})

test('Hadès est au catalogue : son nom se dit comme celui des autres, son bijou est peint', async () => {
  assert.equal(DIVINS.find(d => d.key === 'dv:hades')?.nom, 'Hadès')
  const { BADGES } = await import('../../client/src/components/divins-peints')
  assert.ok(BADGES['dv:hades'], 'son bijou livré par la chaîne de peinture')
})

// ── 2. Par les routes, sur un serveur jetable ─────────────────────────────

const MARDI = Date.UTC(2026, 9, 6, 8, 0)
type Reponse = { status: number; corps: any }
const lire = (banc: Banc, cookie: string, chemin = '/api/puits'): Promise<Reponse> =>
  fetch(`${banc.url}${chemin}`, { headers: { Cookie: cookie } }).then(async r => ({ status: r.status, corps: await r.json() }))
const poster = (banc: Banc, cookie: string, chemin: string, corps: unknown = {}): Promise<Reponse> =>
  ecrire(banc.url, chemin, corps, cookie).then(async r => ({ status: r.status, corps: await r.json() }))
const enBase = <T>(banc: Banc, faire: (db: Database.Database) => T): T => {
  const db = new Database(banc.quizDbUrl.replace(/^file:/, ''))
  try { return faire(db) } finally { db.close() }
}
const idDe = (banc: Banc, login: string): string => enBase(banc, db => (db.prepare('SELECT id FROM profiles WHERE login = ?').get(login) as { id: string }).id)

async function avecBanc(scenario: (banc: Banc) => Promise<void>) {
  const banc = await demarrer({ horlogeDuJour: () => MARDI })
  try {
    const admin = await connexionAnimateur(banc.url)
    const r = await ecrire(banc.url, '/api/admin/maintenance/pages/puits', { etat: 'ouverte' }, admin, 'PUT')
    assert.equal(r.status, 200, 'le QG ouvre la page du puits')
    await scenario(banc)
  } finally {
    await banc.close()
  }
}

/**
 * La devinette qu'une corde désigne, s'il en est une — par la clé que le téléphone lui connaît (`nomDuJour`). Depuis le
 * 5 décembre 2026, une corde de chaque palier est une devinette, et près des portes d'Hadès c'est souvent la plus dure :
 * ce fichier doit savoir en résoudre une, par la réponse que le serveur accepte — jamais imprimée.
 */
const devinetteDe = (c: Corde) => ('id' in c ? FICHES_A_SECRET.find(f => f.moule === 'devinette' && f.id === nomDuJour(c.id)) as FicheDeDevinette | undefined : undefined)
/** Les gestes qui résolvent une énigme à livre ouvert, par le programme qui la vérifie, ou une devinette, par sa réponse — jamais imprimés. */
const solutionDe = (c: Corde): Geste[] => {
  const devinette = devinetteDe(c)
  if (devinette) return [{ coup: { repond: devinette.acceptees[0] } }]
  const f = ficheOuverte(c)!
  return verifier(MOULES_OUVERTS[f.moule]!, f).solution!.map(coup => ({ coup }))
}
const seRejoue = (c: Corde): boolean => {
  if (devinetteDe(c)) return true
  const f = ficheOuverte(c)
  const m = f && MOULES_OUVERTS[f.moule]
  return !!m && !!verifier(m, f).solution
}
const page = async (banc: Banc, cookie: string) => (await lire(banc, cookie)).corps as PageDuPuits

/** Le pose à cette profondeur, derrière le dos du serveur : le puits relit son résumé de la base à chaque partie. Ses énigmes écrites restent à faire. */
function descendreA(banc: Banc, id: string, profondeur: number) {
  enBase(banc, db => {
    db.prepare(`INSERT INTO puits_profils (profile_id, profondeur, tirages, faites) VALUES (?, ?, 0, '{}') ON CONFLICT(profile_id) DO UPDATE SET profondeur = excluded.profondeur`).run(id, profondeur)
    db.prepare(`INSERT INTO puits_comptes (profile_id, profondeur, comptes) VALUES (?, ?, '{}') ON CONFLICT(profile_id) DO UPDATE SET profondeur = excluded.profondeur`).run(id, profondeur)
  })
}
/**
 * Ensable d'avance les énigmes écrites du plus haut niveau que ce fichier ne sait pas rejouer (un duel, une énigme à
 * secret, les devinettes) : une écrite à faire passe avant une tirée, et une fois faites les trois qu'il rejoue, la
 * plus dure des cordes n'était plus qu'une de celles-là — une chance sur deux cent cinquante de tomber sur une tirée,
 * et la porte suivante manquait quatre fois sur dix sa corde en deux cents tirages (la CI du 29 novembre 2026).
 */
function ensablerCeQuOnNeRejouePas(banc: Banc, id: string) {
  // Les devinettes restent à faire : ce fichier sait les résoudre, et la corde à deviner d'un palier n'a qu'elles.
  const ids = [...FICHES_OUVERTES.filter(f => f.niveau === 5 && !seRejoue({ id: f.id })), ...FICHES_A_SECRET.filter(f => f.niveau === 5 && f.moule !== 'devinette')].map(f => f.id)
  const faites = JSON.stringify(Object.fromEntries(ids.map(i => [i, { e: 'sable' }])))
  enBase(banc, db => db.prepare(`INSERT INTO puits_profils (profile_id, profondeur, tirages, faites) VALUES (?, 0, 0, ?) ON CONFLICT(profile_id) DO UPDATE SET faites = excluded.faites`).run(id, faites))
}
/** Une corde du palier qu'on sait rejouer, et qui convient : on en demande d'autres jusqu'à l'avoir — jamais un nombre fixe de fois. */
async function uneCorde(banc: Banc, cookie: string, veut: (c: EnigmeProposee) => boolean): Promise<number> {
  for (let essais = 0; ; essais++) {
    const rang = (await page(banc, cookie)).cordes.findIndex(c => seRejoue(c.corde) && veut(c))
    if (rang >= 0) return rang
    assert.ok(essais < 200, 'aucune corde voulue en deux cents tirages')
    await poster(banc, cookie, '/api/puits/cordes')
  }
}
/** Résout une corde de ce niveau, de la plus belle façon ; `avant` s'ajoute devant ses gestes. */
async function resoudre(banc: Banc, cookie: string, niveau: number, avant: Geste[] = []): Promise<{ partie: PartieDuPuits; fin: FinDUnePartie }> {
  const rang = await uneCorde(banc, cookie, c => c.niveau === niveau)
  const debut = await poster(banc, cookie, '/api/puits/parties', { corde: rang })
  assert.equal(debut.status, 200)
  const partie = debut.corps as PartieDuPuits
  const r = await poster(banc, cookie, `/api/puits/parties/${partie.id}/gestes`, { depuis: 0, gestes: [...avant, ...solutionDe(partie.corde)] })
  assert.equal(r.status, 200)
  assert.equal(r.corps.fin?.issue, 'gagnee')
  return { partie, fin: r.corps.fin as FinDUnePartie }
}
/**
 * Un palier d'où la plus dure des cordes est du plus haut niveau : les niveaux se tirent (`niveauxDuPalier`, le
 * 1er décembre 2026), et `300 - chuteDe(5, 300)` n'en tendait plus toujours un.
 */
function unPalierAuCinq(de: number, a: number): number {
  for (let p = de; p <= a; p++) if (niveauxDuPalier(p)[2] === 5) return p
  assert.fail(`aucun palier de ${de} à ${a} ne tend le plus haut niveau`)
}
/** D'où une corde du plus haut niveau passe cette porte, et où elle mène. */
function versLaPorte(porte: number): { depart: number; arrivee: number } {
  const depart = unPalierAuCinq(porte - 3, porte - 1)
  return { depart, arrivee: depart + chuteDe(5, depart) }
}
const rangesSous = (banc: Banc, id: string): string[] =>
  enBase(banc, db => (db.prepare(`SELECT soiree_id FROM profile_badges WHERE profile_id = ? AND badge = 'dv:hades'`).all(id) as { soiree_id: string }[]).map(l => l.soiree_id))

test('Hadès descend dans la fin de la corde qui passe sa porte — avec son récit, rangé sous elle, à part de ses trophées ; et il ne redescend pas', async () => {
  await avecBanc(async banc => {
    const lea = await inscrireProfil(banc.url, 'lea', 'Léa', '🦊')
    const id = idDe(banc, 'lea')

    // Tout près de sa porte, une corde du plus haut niveau, à trois étoiles, du premier coup.
    const premiere = versLaPorte(300)
    descendreA(banc, id, premiere.depart)
    const { partie, fin } = await resoudre(banc, lea, 5)
    assert.equal(fin.etoiles, 3)
    assert.equal(fin.profondeur, premiere.arrivee)
    assert.deepEqual(fin.divins?.map(d => d.key), ['dv:hades'])
    assert.ok(fin.divins![0]!.legende.length > 20, 'son récit, à son seul porteur')
    assert.equal(fin.divins![0]!.ton, 'eclat')
    assert.ok(!fin.gains?.recompenses?.some(r => r.key.startsWith('dv:')), 'jamais parmi ses trophées')
    assert.deepEqual(rangesSous(banc, id), [`#puits:${partie.id}`], 'rangé sous la partie qui l’a fait descendre')

    // Il se porte, comme tout Divin descendu.
    const porte = await ecrire(banc.url, '/api/joueur/moi', { legendaire: 'dv:hades' }, lea, 'PUT')
    assert.equal(porte.status, 200)

    // À la porte suivante, la même corde ne l'annonce plus : descendu, il ne redescend pas.
    const suivante = versLaPorte(400)
    descendreA(banc, id, suivante.depart)
    const encore = await resoudre(banc, lea, 5)
    assert.equal(encore.fin.profondeur, suivante.arrivee)
    assert.equal(encore.fin.divins, undefined)
    assert.equal(rangesSous(banc, id).length, 1)
  })
})

test('Hadès ne descend ni entre deux portes, ni sur une corde recommencée, ni par le palier de l’atelier — et la porte suivante attend qui a manqué la première', async () => {
  await avecBanc(async banc => {
    const tom = await inscrireProfil(banc.url, 'tom', 'Tom', '🐼')
    const id = idDe(banc, 'tom')
    // Trois cordes du plus haut niveau et une énigme de l'atelier, quand ce fichier ne sait en rejouer que trois
    // écrites : la dernière corde peut devoir être une tirée.
    ensablerCeQuOnNeRejouePas(banc, id)

    // Très profond, mais entre deux portes : rien.
    descendreA(banc, id, unPalierAuCinq(310, 390))
    assert.equal((await resoudre(banc, tom, 5)).fin.divins, undefined)

    // À sa porte, mais recommencée avant d'être résolue : ce n'est plus sa première tentative.
    const recommenceeA = versLaPorte(400)
    descendreA(banc, id, recommenceeA.depart)
    const recommencee = await resoudre(banc, tom, 5, [{ recommence: true }])
    assert.equal(recommencee.fin.profondeur, recommenceeA.arrivee, 'la porte est passée quand même')
    assert.equal(recommencee.fin.divins, undefined)
    assert.deepEqual(rangesSous(banc, id), [])

    // À l'atelier, une énigme du plus haut niveau, trouvée de la plus belle façon à sa première tentative, fait descendre
    // d'un palier (depuis le 5 décembre 2026) — et passe la porte sans lui : on y choisit son énigme, ce n'est pas une corde.
    const PORTE_DE_L_ATELIER = 500
    descendreA(banc, id, PORTE_DE_L_ATELIER - 1)
    const p = await page(banc, tom)
    const dure = p.atelier.find(e => e.niveau === 5 && seRejoue(e.corde) && p.faites[e.enigme] === undefined && !p.cordes.some(c => c.enigme === e.enigme))
    assert.ok(dure, 'une énigme écrite du plus haut niveau, jamais faite, à l’atelier')
    const debut = await poster(banc, tom, '/api/puits/parties', { enigme: dure.enigme })
    const atelier = await poster(banc, tom, `/api/puits/parties/${debut.corps.id}/gestes`, { depuis: 0, gestes: solutionDe(dure.corde) })
    assert.deepEqual([atelier.corps.fin.etoiles, atelier.corps.fin.chute, atelier.corps.fin.profondeur], [3, 1, PORTE_DE_L_ATELIER], 'la porte est passée')
    assert.equal(atelier.corps.fin.divins, undefined)
    assert.deepEqual(rangesSous(banc, id), [])

    // La porte suivante, par une corde : il descend enfin.
    const suivante = versLaPorte(PORTE_DE_L_ATELIER + 100)
    descendreA(banc, id, suivante.depart)
    const { fin } = await resoudre(banc, tom, 5)
    assert.equal(fin.profondeur, suivante.arrivee)
    assert.deepEqual(fin.divins?.map(d => d.key), ['dv:hades'])
  })
})
