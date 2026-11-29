// « Les plus profonds », le classement du puits, par sa route sur un serveur jetable : l'ordre et les rangs partagés
// (invariant 15), un profil sans profondeur absent, un masqué absent pour les autres et présent pour lui, un suspendu
// absent, les homonymes marqués à l'affichage, la réponse qui ne porte que ce qu'une ligne de classement porte ailleurs, sa
// propre ligne au-delà des cinquante, et la route fermée comme la page. Les profondeurs s'écrivent à la main dans
// `puits_comptes`, que le puits relit au réveil : `puits-gains-routes.test.ts` dit qu'une partie les écrit.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import Database from 'better-sqlite3'
import { connexionAnimateur, demarrer, ecrire, inscrireProfil, type Banc } from './banc'
import { ProfileStore } from '../src/auth/profiles'
import { LIGNES_DU_CLASSEMENT_DU_PUITS, type ClassementDuPuits } from '../../shared/puits/vues'

// Le hasard ne décide de rien ici : un Éclat tombé changerait ce que la ligne porte.
ProfileStore.tirageEclat = () => false

type Reponse = { status: number; corps: any }
const lire = (banc: Banc, cookie: string, chemin = '/api/puits/classement'): Promise<Reponse> =>
  fetch(`${banc.url}${chemin}`, { headers: { Cookie: cookie } }).then(async r => ({ status: r.status, corps: await r.json() }))
const enBase = <T>(banc: Banc, faire: (db: Database.Database) => T): T => {
  const db = new Database(banc.quizDbUrl.replace(/^file:/, ''))
  try { return faire(db) } finally { db.close() }
}
const idDe = (banc: Banc, login: string): string => enBase(banc, db => (db.prepare('SELECT id FROM profiles WHERE login = ?').get(login) as { id: string }).id)
/** Donne une profondeur à un profil, comme le puits la tiendrait après des parties : la mémoire du puits la relit au réveil. */
const descendre = (banc: Banc, login: string, profondeur: number) =>
  enBase(banc, db => db.prepare(`INSERT OR REPLACE INTO puits_comptes (profile_id, profondeur, comptes) VALUES (?, ?, '{}')`).run(idDe(banc, login), profondeur))

async function avecBanc(scenario: (banc: Banc) => Promise<void>) {
  const banc = await demarrer()
  try {
    await scenario(banc)
  } finally {
    ProfileStore.tirageEclat = () => false
    await banc.close()
  }
}
/** Le QG ouvre la page du puits à tous (elle naît scellée) ; le serveur redémarre pour relire les profondeurs écrites. */
async function ouvrirPuisRedemarrer(banc: Banc) {
  const admin = await connexionAnimateur(banc.url)
  assert.equal((await ecrire(banc.url, '/api/admin/maintenance/pages/puits', { etat: 'ouverte' }, admin, 'PUT')).status, 200)
  await banc.redemarrer()
  return connexionAnimateur(banc.url)
}

const CLES_D_UNE_LIGNE = new Set(['profileId', 'nom', 'avatar', 'niveau', 'finition', 'legendaire', 'sceau', 'eclat', 'laurier', 'bordure', 'plaque', 'profondeur', 'rang'])

test('les plus profonds : l’ordre, les rangs partagés, ni sans profondeur, ni suspendu, ni masqué — sauf pour lui —, les homonymes marqués', async () => {
  await avecBanc(async banc => {
    const lea = await inscrireProfil(banc.url, 'zzlea', 'Léa', '🦊')
    await inscrireProfil(banc.url, 'zzben', 'Ben', '🐻')
    await inscrireProfil(banc.url, 'zzcam', 'Camille', '🐸')
    await inscrireProfil(banc.url, 'zzcam2', 'Camille', '🐸')
    await inscrireProfil(banc.url, 'zzzoe', 'Zoé', '🦉')
    const mas = await inscrireProfil(banc.url, 'zzmas', 'Mas', '🐙')
    await inscrireProfil(banc.url, 'zzsus', 'Sus', '🐢')
    descendre(banc, 'zzlea', 5)
    descendre(banc, 'zzben', 5)
    descendre(banc, 'zzcam', 3)
    descendre(banc, 'zzcam2', 2)
    descendre(banc, 'zzmas', 9)
    descendre(banc, 'zzsus', 8)
    // Zoé n'est jamais descendue : pas de ligne du tout.

    const admin = await connexionAnimateur(banc.url)
    assert.equal((await ecrire(banc.url, '/api/admin/jour/masquer', { profileId: idDe(banc, 'zzmas') }, admin)).status, 200)
    assert.equal((await ecrire(banc.url, `/api/admin/profils/${idDe(banc, 'zzsus')}/suspendre`, {}, admin)).status, 200)
    await ouvrirPuisRedemarrer(banc)

    // Pour Léa : Léa et Ben à égalité en tête, puis les deux Camille — rang partagé, jamais un rang sauté de travers.
    const vue = await lire(banc, lea)
    assert.equal(vue.status, 200)
    const c = vue.corps as ClassementDuPuits
    assert.equal(c.joueurs, 4, 'ni Zoé, ni le masqué, ni le suspendu')
    assert.deepEqual(c.lignes.map(l => l.profondeur), [5, 5, 3, 2])
    assert.deepEqual(c.lignes.map(l => l.rang), [1, 1, 3, 4], 'deux à la même profondeur : le même rang, puis 1 + ceux qui sont devant')
    assert.deepEqual(new Set(c.lignes.slice(0, 2).map(l => l.nom)), new Set(['Léa', 'Ben']))
    assert.equal(c.sienne, idDe(banc, 'zzlea'))
    assert.equal(c.moi, undefined, 'sa ligne est dans la liste')
    // Deux homonymes sous le même visage : le second est marqué à l'affichage, jamais en base.
    assert.deepEqual(new Set(c.lignes.slice(2).map(l => l.nom)), new Set(['Camille', 'Camille (2)']))
    assert.equal(enBase(banc, db => (db.prepare('SELECT COUNT(*) AS n FROM profiles WHERE name LIKE ?').get('Camille (%') as { n: number }).n), 0)
    for (const noms of ['Zoé', 'Mas', 'Sus']) assert.ok(!c.lignes.some(l => l.nom === noms), `${noms} n’est pas au classement`)

    // Le masqué se voit lui-même, à sa place — et le classement des autres ne l'a pas compté.
    const lui = (await lire(banc, mas)).corps as ClassementDuPuits
    assert.equal(lui.lignes[0]!.nom, 'Mas')
    assert.equal(lui.lignes[0]!.rang, 1)
    assert.equal(lui.sienne, idDe(banc, 'zzmas'))
    assert.equal(lui.joueurs, 5)
  })
})

test('la réponse ne porte que ce qu’une ligne de classement porte ailleurs : ni identifiant de connexion, ni rien d’une énigme', async () => {
  await avecBanc(async banc => {
    const lea = await inscrireProfil(banc.url, 'zzlea', 'Léa', '🦊')
    await inscrireProfil(banc.url, 'zzben', 'Ben', '🐻')
    descendre(banc, 'zzlea', 4)
    descendre(banc, 'zzben', 6)
    await ouvrirPuisRedemarrer(banc)
    const r = await lire(banc, lea)
    const corps = r.corps as ClassementDuPuits
    assert.ok(Object.keys(corps).every(k => ['joueurs', 'lignes', 'moi', 'sienne'].includes(k)), Object.keys(corps).join(', '))
    for (const l of corps.lignes) {
      for (const k of Object.keys(l)) assert.ok(CLES_D_UNE_LIGNE.has(k), `un champ de trop : ${k}`)
      assert.equal(typeof l.profondeur, 'number')
    }
    const texte = JSON.stringify(corps)
    for (const interdit of ['zzlea', 'zzben', 'motdepasse', 'password', 'hash', 'solution', 'gestes', 'enigme', 'corde']) assert.ok(!texte.toLowerCase().includes(interdit), `« ${interdit} » dans la réponse`)
  })
})

test('au-delà des cinquante premiers, sa propre ligne vient à part, avec son vrai rang', async () => {
  await avecBanc(async banc => {
    const total = LIGNES_DU_CLASSEMENT_DU_PUITS + 2
    const cookies: string[] = []
    for (let i = 1; i <= total; i++) {
      cookies.push(await inscrireProfil(banc.url, `zzj${i}`, `Joueur ${i}`, '🦊'))
      descendre(banc, `zzj${i}`, i)
    }
    await ouvrirPuisRedemarrer(banc)
    // Le dernier arrivé est le moins profond : rang `total`, hors de la liste.
    const c = (await lire(banc, cookies[0]!)).corps as ClassementDuPuits
    assert.equal(c.lignes.length, LIGNES_DU_CLASSEMENT_DU_PUITS)
    assert.equal(c.joueurs, total)
    assert.equal(c.moi?.rang, total)
    assert.equal(c.moi?.profondeur, 1)
    assert.equal(c.sienne, c.moi?.profileId)
    assert.ok(!c.lignes.some(l => l.profileId === c.moi?.profileId))
    // Un joueur de la tête n'a pas de ligne à part.
    const tete = (await lire(banc, cookies[total - 1]!)).corps as ClassementDuPuits
    assert.equal(tete.moi, undefined)
    assert.equal(tete.lignes[0]!.rang, 1)
  })
})

test('le classement est fermé comme la page : scellé ou en maintenance pour lui, il ne dit rien de ceux qui sont descendus', async () => {
  await avecBanc(async banc => {
    const lea = await inscrireProfil(banc.url, 'zzlea', 'Léa', '🦊')
    descendre(banc, 'zzlea', 3)
    await banc.redemarrer()
    // Le puits naît scellé : « bientôt », sans une ligne.
    const scelle = await lire(banc, lea)
    assert.equal(scelle.status, 200)
    assert.deepEqual(scelle.corps, { fermee: 'bientot' })
    const admin = await connexionAnimateur(banc.url)
    assert.equal((await ecrire(banc.url, '/api/admin/maintenance/pages/puits', { etat: 'maintenance' }, admin, 'PUT')).status, 200)
    assert.deepEqual((await lire(banc, lea)).corps, { fermee: 'maintenance' })
    // Sans profil : la porte des profils, comme la page.
    const anonyme = await fetch(`${banc.url}/api/puits/classement`)
    assert.equal(anonyme.status, 401)
  })
})
