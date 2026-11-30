// L'annonce du descellement du puits, sur l'accueil (le choix du propriétaire du 29 novembre 2026 : « ça fait vraie
// surprise, et les gens ne se disent pas : c'est quoi ce bouton ? »), sur un serveur jetable. Elle suit le modèle de la
// phrase retrouvée du Sphinx : une carte de l'administrateur (sorte `puits`), une fois par profil — sa ligne `annoncee`,
// retenue par le serveur —, qui se tait là où le puits est scellé, en maintenance, ou ouvert depuis plus d'une quinzaine
// de jours ; et qui ne coûte pas un aller-retour de plus à l'accueil.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import Database from 'better-sqlite3'
import { Sqlite3Client } from '@libsql/client/sqlite3'
import { connexionAnimateur, demarrer, ecrire, inscrireProfil, type Banc } from './banc'
import { BRANCHES } from '../../shared/branches'
import { ANNONCE_DU_PUITS_MS, JOURS_DE_L_ANNONCE_DU_PUITS } from '../../shared/puits/ouverture'
import type { AnnonceDeLAdministrateur } from '../../shared/profil'
import { ProfileStore } from '../src/auth/profiles'

ProfileStore.tirageEclat = () => false

// ── Le compteur d'allers-retours vers la base permanente ──────────────────
const compte = { actif: false, appels: 0 }
const proto = Sqlite3Client.prototype as unknown as Record<'execute' | 'batch', (...args: unknown[]) => Promise<unknown>>
for (const methode of ['execute', 'batch'] as const) {
  const origine = proto[methode]
  proto[methode] = async function (this: unknown, ...args: unknown[]) {
    const res = await origine.apply(this, args)
    if (compte.actif) compte.appels++
    return res
  }
}

/** Mardi 6 octobre 2026, 10 h à Paris : un jour hors saison. */
const MARDI = Date.UTC(2026, 9, 6, 8, 0)
const UN_JOUR = 24 * 3600 * 1000

type Annonce = Extract<AnnonceDeLAdministrateur, { sorte: 'puits' }>

async function avecBanc(scenario: (banc: Banc, horloge: { t: number }) => Promise<void>) {
  const horloge = { t: MARDI }
  const banc = await demarrer({ horlogeDuJour: () => horloge.t, fraicheurDesDuelsMs: 3_600_000 })
  try {
    await scenario(banc, horloge)
  } finally {
    await banc.close()
  }
}

const enBase = <T>(banc: Banc, faire: (db: Database.Database) => T): T => {
  const db = new Database(banc.quizDbUrl.replace(/^file:/, ''))
  try { return faire(db) } finally { db.close() }
}
const idDe = (banc: Banc, login: string): string => enBase(banc, db => (db.prepare('SELECT id FROM profiles WHERE login = ?').get(login) as { id: string }).id)
const maitres = (banc: Banc, profileId: string, n: number) =>
  enBase(banc, db => {
    const ligne = db.prepare('INSERT OR REPLACE INTO sentier_acquis (profile_id, branche, paliers, retenu_le) VALUES (?, ?, 13, 1)')
    for (const b of BRANCHES.slice(0, n)) ligne.run(profileId, b.key)
  })
const accueil = async (banc: Banc, cookie: string) => {
  const r = await fetch(`${banc.url}/api/joueur/moi?accueil`, { headers: { Cookie: cookie } })
  assert.equal(r.status, 200)
  return (await r.json()) as { profile: { annonces?: AnnonceDeLAdministrateur[] } }
}
const annonceDuPuits = async (banc: Banc, cookie: string): Promise<Annonce | undefined> =>
  ((await accueil(banc, cookie)).profile.annonces ?? []).find((a): a is Annonce => a.sorte === 'puits')
const vue = (banc: Banc, cookie: string) => ecrire(banc.url, '/api/puits/annonce', {}, cookie).then(r => r.status)
const changerLEtat = async (banc: Banc, etat: 'ouverte' | 'maintenance' | 'bientot') => {
  const admin = await connexionAnimateur(banc.url)
  const r = await ecrire(banc.url, '/api/admin/maintenance/pages/puits', { etat }, admin, 'PUT')
  assert.equal(r.status, 200, `le QG met le puits en « ${etat} »`)
}

test('descellé par une joueuse : celle qui l’a descellé lit sa phrase, un autre lit son prénom — une fois, sur tous ses appareils', async () => {
  await avecBanc(async banc => {
    const lea = await inscrireProfil(banc.url, 'lea', 'Léa', '🦊')
    const tom = await inscrireProfil(banc.url, 'tom', 'Tom', '🐻')
    // Scellé : rien, ni pour elle ni pour lui.
    assert.equal(await annonceDuPuits(banc, tom), undefined, 'scellé, le puits n’a pas d’annonce')
    maitres(banc, idDe(banc, 'lea'), 12)
    // Son accueil la descelle, et lui dit sa phrase à elle tout de suite.
    const sienne = await annonceDuPuits(banc, lea)
    assert.ok(sienne, 'Léa lit l’annonce du puits qu’elle vient de desceller')
    assert.equal(sienne.toi, true)
    assert.equal(sienne.par, null, 'celle qui l’a descellé n’est pas nommée à elle-même')
    // Tom, qui n'a aucun maître, la lit avec son nom.
    const chezTom = await annonceDuPuits(banc, tom)
    assert.ok(chezTom)
    assert.deepEqual([chezTom.toi, chezTom.par], [false, 'Léa'])
    assert.equal(chezTom.id, 'puits:puits')
    // Tant que son téléphone ne l'a pas dite vue, elle revient ; dite vue, plus jamais.
    assert.ok(await annonceDuPuits(banc, tom))
    assert.equal(await vue(banc, tom), 200)
    assert.equal(await annonceDuPuits(banc, tom), undefined, 'une fois vue, elle ne revient plus')
    assert.equal(await vue(banc, tom), 200, 'la dire vue deux fois ne casse rien')
    // Léa ne l'a pas dite vue : la sienne reste, jusqu'à ce qu'elle le fasse.
    assert.ok(await annonceDuPuits(banc, lea))
    await vue(banc, lea)
    assert.equal(await annonceDuPuits(banc, lea), undefined)
    // Sans profil, pas de route (invariant 8).
    assert.equal(await vue(banc, ''), 401)
  })
})

test('ouvert à la main par le QG : l’annonce ne nomme personne', async () => {
  await avecBanc(async banc => {
    const tom = await inscrireProfil(banc.url, 'tom', 'Tom', '🐻')
    assert.equal(await annonceDuPuits(banc, tom), undefined)
    await changerLEtat(banc, 'ouverte')
    const a = await annonceDuPuits(banc, tom)
    assert.ok(a, 'le QG ouvre le puits : Tom lit l’annonce')
    assert.deepEqual([a.toi, a.par], [false, null])
  })
})

test('scellé, ou en maintenance : rien ; rouvert, elle revient — et n’est jamais dite à qui l’a vue', async () => {
  await avecBanc(async banc => {
    const tom = await inscrireProfil(banc.url, 'tom', 'Tom', '🐻')
    await changerLEtat(banc, 'ouverte')
    await changerLEtat(banc, 'maintenance')
    assert.equal(await annonceDuPuits(banc, tom), undefined, 'en maintenance, le puits ne s’annonce pas')
    await changerLEtat(banc, 'bientot')
    assert.equal(await annonceDuPuits(banc, tom), undefined, 'scellé, il ne s’annonce pas')
    // Un testeur y entre, mais pour lui il n'est pas descellé : rien non plus.
    const admin = await connexionAnimateur(banc.url)
    assert.equal((await ecrire(banc.url, `/api/admin/maintenance/pages/puits/testeurs/${idDe(banc, 'tom')}`, {}, admin, 'PUT')).status, 200)
    assert.equal(await annonceDuPuits(banc, tom), undefined, 'un testeur d’un puits scellé ne lit aucune annonce')
    await changerLEtat(banc, 'ouverte')
    assert.ok(await annonceDuPuits(banc, tom), 'ouvert, il s’annonce')
  })
})

test('une quinzaine de jours après l’ouverture, plus rien : on ne dit pas « vient d’être » descellé à qui arrive trois mois plus tard', async () => {
  assert.equal(JOURS_DE_L_ANNONCE_DU_PUITS, 15)
  await avecBanc(async (banc, horloge) => {
    const tom = await inscrireProfil(banc.url, 'tom', 'Tom', '🐻')
    await changerLEtat(banc, 'ouverte')
    horloge.t = MARDI + ANNONCE_DU_PUITS_MS - 60_000
    assert.ok(await annonceDuPuits(banc, tom), 'une minute avant la fin de la fenêtre')
    horloge.t = MARDI + ANNONCE_DU_PUITS_MS
    assert.equal(await annonceDuPuits(banc, tom), undefined, 'la fenêtre est passée')
    // Un joueur né après arrive trois mois plus tard : rien.
    horloge.t = MARDI + 90 * UN_JOUR
    const lea = await inscrireProfil(banc.url, 'lea', 'Léa', '🦊')
    assert.equal(await annonceDuPuits(banc, lea), undefined)
  })
})

test('la date de l’ouverture survit à un redémarrage, et celui qui l’a descellé garde son nom', async () => {
  await avecBanc(async (banc, horloge) => {
    const lea = await inscrireProfil(banc.url, 'lea', 'Léa', '🦊')
    const tom = await inscrireProfil(banc.url, 'tom', 'Tom', '🐻')
    maitres(banc, idDe(banc, 'lea'), 12)
    await accueil(banc, lea)
    await banc.redemarrer()
    assert.deepEqual((await annonceDuPuits(banc, tom))?.par, 'Léa', 'le nom revient du réveil, sans que Léa ait rouvert sa page')
    horloge.t = MARDI + ANNONCE_DU_PUITS_MS + UN_JOUR
    assert.equal(await annonceDuPuits(banc, tom), undefined)
  })
})

test('son prénom se lit comme partout : un homonyme du lecteur est marqué, un profil supprimé n’est plus nommé', async () => {
  await avecBanc(async banc => {
    const lea = await inscrireProfil(banc.url, 'lea', 'Léa', '🦊')
    const autre = await inscrireProfil(banc.url, 'lea2', 'Léa', '🦊')
    const tom = await inscrireProfil(banc.url, 'tom', 'Tom', '🐻')
    maitres(banc, idDe(banc, 'lea'), 12)
    await accueil(banc, lea)
    assert.equal((await annonceDuPuits(banc, autre))?.par, 'Léa (2)', 'même prénom, même visage : la marque de l’affichage, jamais écrite')
    assert.equal((await annonceDuPuits(banc, tom))?.par, 'Léa')
    // Supprimée, elle n'est plus nommée ; le puits, lui, reste ouvert.
    const admin = await connexionAnimateur(banc.url)
    const r = await ecrire(banc.url, `/api/admin/profils/${idDe(banc, 'lea')}`, {}, admin, 'DELETE')
    assert.equal(r.status, 200, 'le QG supprime Léa')
    const apres = await annonceDuPuits(banc, tom)
    assert.ok(apres, 'l’annonce reste')
    assert.equal(apres.par, null, 'un profil supprimé n’est plus nommé')
  })
})

test('l’annonce ne coûte pas un aller-retour de plus à l’accueil', async () => {
  await avecBanc(async banc => {
    const lea = await inscrireProfil(banc.url, 'lea', 'Léa', '🦊')
    const tom = await inscrireProfil(banc.url, 'tom', 'Tom', '🐻')
    maitres(banc, idDe(banc, 'lea'), 12)
    await accueil(banc, lea)
    // Un premier accueil pour tout charger, puis deux mesures : avec l'annonce, et sans (dite vue).
    await accueil(banc, tom)
    const mesurer = async () => {
      Object.assign(compte, { actif: true, appels: 0 })
      try {
        const a = await annonceDuPuits(banc, tom)
        return { appels: compte.appels, annonce: a }
      } finally {
        compte.actif = false
      }
    }
    const avec = await mesurer()
    assert.ok(avec.annonce, 'l’annonce est là')
    await vue(banc, tom)
    const sans = await mesurer()
    assert.equal(sans.annonce, undefined)
    assert.equal(avec.appels, sans.appels, `${avec.appels} allers-retours avec l’annonce, ${sans.appels} sans`)
  })
})
