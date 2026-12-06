// Dédale et Œdipe, deux légendaires du puits du Sphinx (le 29 novembre 2026) : Dédale à son palier (250 depuis le
// 30 novembre 2026), Œdipe à cinquante énigmes écrites à trois étoiles — Le Minotaure, le troisième, dans
// `puits-recompenses.test.ts`. Ils se rangent (`puits:dedale`, `puits:oedipe`, sous la partie qui les fait tomber), ils
// ne se dérivent pas des statistiques à la lecture : relever un seuil ne reprend rien (invariant 22). Ils ne sont pas des
// trophées — jamais une ligne de « Nouveaux trophées », jamais à l'étagère —, ils ouvrent leur légendaire. Et le puits reste
// une surprise : tant qu'il est scellé pour un joueur qui n'y a rien fait, rien ne les nomme ni ne les compte (album, loge,
// comptes de « Ma collection », lieu « au puits »), comme ses fonds de carte (`puits-fonds.test.ts`) — sauf à qui les a.
import { after, test } from 'node:test'
import assert from 'node:assert/strict'
import Database from 'better-sqlite3'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { connexionAnimateur, demarrer, ecrire, inscrireProfil, type Banc } from './banc'
import { ProfileStore } from '../src/auth/profiles'
import { MOULES_OUVERTS, ficheOuverte } from '../../shared/puits/catalogue'
import { verifier, type Geste } from '../../shared/puits/socle'
import { PALIER_DE_DEDALE, RIEN_DU_PUITS, TROIS_ETOILES_POUR_OEDIPE, type StatsDuPuits } from '../../shared/puits/gains'
import { LEGENDAIRES, LEGENDAIRES_DU_PUITS, PREFIXES_DES_VOIES_RANGEES, cleDuPuits, estUneVoieRangee, legendaire, legendairesDebloques, legendairesVisibles, sqlHorsDesVoiesRangees, voiesDe } from '../../shared/legendaires'
import { AVATARS_DE_L_ALBUM, compteDeLAlbum, ouIlSeGagne, pagesDeLAlbum, pageDuDebut, voiesDeLAvatar } from '../../shared/album'
import { compteDeLaCollection } from '../../shared/collection'
import { lesPlusProches } from '../../shared/proches'
import { motifAccorde } from '../../shared/motifAccorde'

ProfileStore.tirageEclat = () => false

const DEDALE = 'lg:dedale'
const OEDIPE = 'lg:oedipe'
const MINOTAURE = 'lg:minotaure'
const stats = (plus: Partial<StatsDuPuits>): StatsDuPuits => ({ ...RIEN_DU_PUITS, ...plus })

const dossiers: string[] = []
after(() => {
  for (const d of dossiers) rmSync(d, { recursive: true, force: true })
})

/** Un magasin de profils sur un fichier, et un profil sans rien. */
async function unProfil() {
  const d = mkdtempSync(path.join(tmpdir(), 'quizz-puits-legendaires-'))
  dossiers.push(d)
  const profils = new ProfileStore(`file:${path.join(d, 'profils.db')}`)
  await profils.init()
  const { profile } = await profils.register({ login: 'lea', password: 'motdepasse1', name: 'Léa', avatar: '🦊' })
  return { profils, id: profile.id }
}

test('le catalogue : trois légendaires du puits, une seule voie chacun — la ligne que le puits range —, ni joker, ni gardien, ni sceau', () => {
  assert.deepEqual(LEGENDAIRES_DU_PUITS, [DEDALE, OEDIPE, MINOTAURE])
  assert.equal(cleDuPuits(DEDALE), 'puits:dedale')
  assert.equal(cleDuPuits(OEDIPE), 'puits:oedipe')
  assert.ok(PREFIXES_DES_VOIES_RANGEES.includes('puits:'), 'une voie rangée : ni trophée, ni étagère, ni piste')
  assert.ok(estUneVoieRangee('puits:dedale') && estUneVoieRangee('puits:oedipe'))
  assert.ok(sqlHorsDesVoiesRangees('badge').includes(`badge NOT LIKE 'puits:%'`))
  for (const cle of LEGENDAIRES_DU_PUITS) {
    const l = legendaire(cle)!
    assert.equal(l.puits, true)
    assert.ok(!l.secret && !l.offert && !l.saison, `${cle} : ni secret, ni offert, ni de saison`)
    assert.equal(l.ton, 'eclat')
    assert.deepEqual(voiesDe(l), [{ hautFait: cleDuPuits(cle), fois: 1 }], `${cle} : sa seule voie`)
    assert.ok(motifAccorde(cle) !== 'feuilles', `${cle} : un motif accordé à lui`)
  }
  assert.equal(motifAccorde(DEDALE), 'grecque')
  assert.equal(LEGENDAIRES.filter(l => l.puits).length, 3)
  // Un seul haut fait rangé les donne : la voie, rien d'autre — jamais les statistiques lues à la volée.
  assert.deepEqual(legendairesDebloques(new Map([['puits:dedale', 1]])), [DEDALE])
  assert.deepEqual(legendairesDebloques(new Map([['puits:oedipe', 1]])), [OEDIPE])
  assert.deepEqual(legendairesDebloques(new Map([['puits:minotaure', 1]])), [MINOTAURE])
  assert.deepEqual(legendairesDebloques(new Map()), [])
})

test('Dédale tombe à son palier et pas un avant, une seule fois, rangé sous la partie ; la voie n’est pas un trophée', async () => {
  const { profils, id } = await unProfil()
  try {
    const avant = await profils.accorderLesTropheesDuPuits(id, '#puits:1', stats({ profondeur: PALIER_DE_DEDALE - 1 }), {}, 1000)
    assert.ok(!avant.legendaires.includes(DEDALE), 'à 99, pas encore')
    assert.ok(!profils.legendairesOf(id).includes(DEDALE))
    assert.equal(profils.recompensesOf(id).get('puits:dedale'), undefined)

    const cent = await profils.accorderLesTropheesDuPuits(id, '#puits:2', stats({ profondeur: PALIER_DE_DEDALE }), {}, 2000)
    assert.deepEqual(cent.legendaires, [DEDALE], 'à 100, il tombe')
    assert.ok(!cent.legendaires.includes(OEDIPE))
    assert.ok(!cent.recompenses.some(r => r.key.startsWith('puits:')), 'ce n’est pas un trophée : rien dans « Nouveaux trophées »')
    assert.deepEqual(profils.legendairesOf(id), [DEDALE])
    assert.deepEqual((await profils.rangesSous(id, '#puits:2')).map(r => [r.key, r.emoji, r.title]), [['puits:dedale', '🕳️', 'Le puits : Dédale']], 'rangé sous la partie qui l’a fait tomber')

    // Une seule fois : la même profondeur sous une autre partie, ou plus bas, ne le range pas de nouveau.
    const encore = await profils.accorderLesTropheesDuPuits(id, '#puits:3', stats({ profondeur: PALIER_DE_DEDALE + 20 }), {}, 3000)
    assert.deepEqual(encore.legendaires, [])
    assert.deepEqual(await profils.rangesSous(id, '#puits:3'), [], 'rien sous la partie suivante')
    assert.equal(profils.recompensesOf(id).get('puits:dedale'), 1)
    // Le rattrapage d'un profil d'avant le barème passe par le même chemin.
    const rattrapage = await profils.accorderLesTropheesDuPuits(id, '#puits:rattrapage', stats({ profondeur: PALIER_DE_DEDALE }), {}, 4000)
    assert.deepEqual(rattrapage.legendaires, [])

    // Ni l'étagère ni les hauts faits que la page reçoit ne portent la voie.
    const detail = await profils.toDetail((await profils.byId(id))!)
    assert.ok(!detail.hautsFaits.some(h => h.key.startsWith('puits:')))
    assert.ok(detail.legendaires.includes(DEDALE))
  } finally {
    profils.close()
  }
})

test('Œdipe tombe à cinquante énigmes écrites à trois étoiles et pas à quarante-neuf ; les deux ensemble, les deux d’un coup', async () => {
  const { profils, id } = await unProfil()
  try {
    const moins = await profils.accorderLesTropheesDuPuits(id, '#puits:1', stats({ trois: TROIS_ETOILES_POUR_OEDIPE - 1 }), {}, 1000)
    assert.ok(!moins.legendaires.includes(OEDIPE), 'à 49, pas encore')
    const pile = await profils.accorderLesTropheesDuPuits(id, '#puits:2', stats({ trois: TROIS_ETOILES_POUR_OEDIPE }), {}, 2000)
    assert.deepEqual(pile.legendaires, [OEDIPE])
    assert.ok(!pile.recompenses.some(r => r.key.startsWith('puits:')))
    assert.deepEqual((await profils.rangesSous(id, '#puits:2')).map(r => r.key), ['puits:oedipe'])
    const encore = await profils.accorderLesTropheesDuPuits(id, '#puits:3', stats({ trois: TROIS_ETOILES_POUR_OEDIPE + 5 }), {}, 3000)
    assert.deepEqual(encore.legendaires, [])
    // Un profil qui passe les deux seuils d'un coup (le rattrapage) les reçoit ensemble.
    const autre = await profils.register({ login: 'tom', password: 'motdepasse1', name: 'Tom', avatar: '🐼' })
    const deux = await profils.accorderLesTropheesDuPuits(autre.profile.id, '#puits:rattrapage', stats({ profondeur: PALIER_DE_DEDALE, trois: TROIS_ETOILES_POUR_OEDIPE }), {}, 4000)
    assert.deepEqual([...deux.legendaires].sort(), [DEDALE, OEDIPE])
  } finally {
    profils.close()
  }
})

test('relever un seuil ne reprend rien : la ligne rangée donne le légendaire, quelles que soient les statistiques d’aujourd’hui', async () => {
  const { profils, id } = await unProfil()
  try {
    await profils.accorderLesTropheesDuPuits(id, '#puits:1', stats({ profondeur: PALIER_DE_DEDALE, trois: TROIS_ETOILES_POUR_OEDIPE }), {}, 1000)
    assert.deepEqual([...profils.legendairesOf(id)].sort(), [DEDALE, OEDIPE])
    // Le puits relit des statistiques plus basses (un seuil relevé, des énigmes retirées du catalogue) : rien n'est repris.
    await profils.accorderLesTropheesDuPuits(id, '#puits:2', RIEN_DU_PUITS, {}, 2000)
    assert.deepEqual([...profils.legendairesOf(id)].sort(), [DEDALE, OEDIPE])
    // Et au redémarrage, la mémoire se relit de la ligne rangée.
    const relu = new ProfileStore(`file:${path.join(dossiers[dossiers.length - 1], 'profils.db')}`)
    await relu.init()
    try {
      await relu.byId(id)
      assert.deepEqual([...relu.legendairesOf(id)].sort(), [DEDALE, OEDIPE])
    } finally {
      relu.close()
    }
  } finally {
    profils.close()
  }
})

test('la surprise : scellé et rien fait, rien ne les nomme ni ne les compte ; ouvert ou joué, ils paraissent ; possédés, toujours', async () => {
  const { profils, id } = await unProfil()
  try {
    const detail = async () => profils.toDetail((await profils.byId(id))!)
    const dansLAlbum = (d: Awaited<ReturnType<typeof detail>>) => pagesDeLAlbum(d).flatMap(p => p.avatars.map(a => a.avatar.cle))
    const lieux = (d: Awaited<ReturnType<typeof detail>>) => pagesDeLAlbum(d).flatMap(p => p.avatars.flatMap(a => a.avatar.lieux))

    // En production, ou ici sans crochet : le puits n'existe pas.
    let d = await detail()
    assert.ok(!d.puitsMontre)
    assert.ok(!dansLAlbum(d).includes(DEDALE) && !dansLAlbum(d).includes(OEDIPE))
    assert.ok(!lieux(d).includes('puits'), 'le lieu « au puits » ne paraît dans aucune liste')
    const compteScelle = compteDeLAlbum(d)
    // Ni le compagnon de l'Invasion, que ce profil n'a pas : ses formes se taisent (`compagnonMontre`).
    const transfuge = AVATARS_DE_L_ALBUM.filter(a => a.cle.startsWith('cp:transfuge-')).length
    assert.equal(compteScelle.total, AVATARS_DE_L_ALBUM.length - LEGENDAIRES_DU_PUITS.length - LEGENDAIRES.filter(l => l.secret).length - transfuge, 'ni dans le total de l’album')
    assert.equal(compteDeLaCollection(d as never).familles.find(f => f.famille === 'avatars')!.parties[0].total, compteScelle.total, 'ni dans « Ma collection »')
    assert.ok(!legendairesVisibles(d.legendaires, d.puitsMontre).some(l => l.puits))
    assert.ok(!lesPlusProches(d.hautsFaits, d.legendaires, 100).some(p => p.key === DEDALE || p.key === OEDIPE), 'ni « le plus proche »')

    // Scellé, rien fait : une surprise.
    profils.puitsOuvert = () => false
    profils.puitsDuProfil = () => null
    d = await detail()
    assert.equal(d.puitsMontre, false)
    assert.ok(!dansLAlbum(d).includes(DEDALE) && !lieux(d).includes('puits'))
    assert.deepEqual(compteDeLAlbum(d), compteScelle)

    // Ouvert : ils paraissent, à gagner, au puits.
    profils.puitsOuvert = () => true
    d = await detail()
    assert.equal(d.puitsMontre, true)
    assert.ok(dansLAlbum(d).includes(DEDALE) && dansLAlbum(d).includes(OEDIPE))
    assert.equal(lieux(d).filter(l => l === 'puits').length, 3)
    assert.equal(compteDeLAlbum(d).total, compteScelle.total + 3)
    assert.equal(ouIlSeGagne(AVATARS_DE_L_ALBUM.find(a => a.cle === DEDALE)!), 'au puits')
    assert.equal(legendairesVisibles(d.legendaires, d.puitsMontre).filter(l => l.puits).length, 3)
    assert.equal(pageDuDebut({ ...d, legendaire: null, avatar: d.avatar }) !== undefined, true)
    // Sa règle, sans jauge : l'album ne reçoit pas les statistiques du puits.
    const etapes = voiesDeLAvatar(DEDALE, d as never)
    assert.deepEqual(etapes.map(v => v.map(e => [e.lieu, e.titre, e.tenue, e.progres])), [[['puits', `Au puits : descendre jusqu’au palier ${PALIER_DE_DEDALE}`, false, null]]])
    assert.equal(voiesDeLAvatar(OEDIPE, d as never)[0][0].titre, `Au puits : trois étoiles sur ${TROIS_ETOILES_POUR_OEDIPE} énigmes écrites`)

    // Scellé de nouveau, mais il y a déjà joué : ils paraissent.
    profils.puitsOuvert = () => false
    profils.puitsDuProfil = () => ({ stats: stats({ profondeur: 1 }), confettis: 0 })
    d = await detail()
    assert.equal(d.puitsMontre, true)
    assert.ok(dansLAlbum(d).includes(OEDIPE))

    // Possédé, scellé et sans jouer (le crochet dit rien) : toujours là.
    await profils.accorderLesTropheesDuPuits(id, '#puits:1', stats({ profondeur: PALIER_DE_DEDALE }), {}, 1000)
    profils.puitsDuProfil = () => null
    d = await detail()
    assert.equal(d.puitsMontre, false)
    assert.ok(dansLAlbum(d).includes(DEDALE), 'il l’a : il se montre toujours')
    assert.ok(!dansLAlbum(d).includes(OEDIPE), 'celui qu’il n’a pas, non')
    assert.equal(compteDeLAlbum(d).total, compteScelle.total + 1)
    // Ses paliers lui ont donné de l'expérience, donc peut-être un emoji de niveau de plus : au moins Dédale.
    assert.ok(compteDeLAlbum(d).acquis >= compteScelle.acquis + 1)
    assert.ok(legendairesVisibles(d.legendaires, false).some(l => l.key === DEDALE))
    assert.ok(!legendairesVisibles(d.legendaires, false).some(l => l.key === OEDIPE))
  } finally {
    profils.close()
  }
})

// ── Par les routes : la fin d'une partie les annonce, et on les porte une fois gagnés ────────────────────────────────────────────

const MARDI = Date.UTC(2026, 9, 6, 8, 0)
const poster = (banc: Banc, cookie: string, chemin: string, corps: unknown = {}, methode = 'POST') =>
  ecrire(banc.url, chemin, corps, cookie, methode).then(async r => ({ status: r.status, corps: (await r.json()) as any }))
const enBase = <T>(banc: Banc, faire: (db: Database.Database) => T): T => {
  const db = new Database(banc.quizDbUrl.replace(/^file:/, ''))
  try {
    return faire(db)
  } finally {
    db.close()
  }
}

test('la fin d’une partie annonce Dédale (pas comme un trophée), et on ne peut le porter qu’une fois gagné', async () => {
  const banc = await demarrer({ horlogeDuJour: () => MARDI })
  try {
    const admin = await connexionAnimateur(banc.url)
    assert.equal((await ecrire(banc.url, '/api/admin/maintenance/pages/puits', { etat: 'ouverte' }, admin, 'PUT')).status, 200)
    const lea = await inscrireProfil(banc.url, 'lea', 'Léa', '🦊')
    const id = enBase(banc, db => (db.prepare('SELECT id FROM profiles WHERE login = ?').get('lea') as { id: string }).id)
    const jouer = async (enigme: string) => {
      const debut = await poster(banc, lea, '/api/puits/parties', { enigme })
      assert.equal(debut.status, 200)
      const f = ficheOuverte({ id: enigme })!
      const solution = verifier(MOULES_OUVERTS[f.moule]!, f).solution!.map(coup => ({ coup })) as Geste[]
      const r = await poster(banc, lea, `/api/puits/parties/${debut.corps.id}/gestes`, { depuis: 0, gestes: solution })
      assert.equal(r.status, 200)
      return r.corps.fin as { gains?: { legendaires?: string[]; recompenses?: { key: string }[] } }
    }
    // Avant : il ne le porte pas.
    const refus = await poster(banc, lea, '/api/joueur/moi', { legendaire: DEDALE }, 'PUT')
    assert.equal(refus.status, 400, 'pas encore gagné : refusé')

    // Une première partie, pour que le puits connaisse ce profil.
    const premiere = await jouer('loup-chevre-chou')
    assert.ok(!(premiere.gains?.legendaires ?? []).includes(DEDALE))

    // Un profil à un palier du seuil : la prochaine corde résolue le fait descendre au-delà.
    enBase(banc, db => {
      db.prepare('UPDATE puits_profils SET profondeur = ? WHERE profile_id = ?').run(PALIER_DE_DEDALE - 1, id)
      db.prepare('UPDATE puits_comptes SET profondeur = ? WHERE profile_id = ?').run(PALIER_DE_DEDALE - 1, id)
    })
    await banc.redemarrer()
    let page = (await (await fetch(`${banc.url}/api/puits`, { headers: { Cookie: lea } })).json()) as { profondeur: number; cordes: { corde: { id?: string; graine?: number }; niveau: number }[] }
    assert.equal(page.profondeur, PALIER_DE_DEDALE - 1)
    let rang = -1
    for (let essais = 0; rang < 0; essais++) {
      assert.ok(essais < 50, 'aucune corde à livre ouvert en cinquante tirages')
      rang = page.cordes.findIndex(c => {
        const f = ficheOuverte(c.corde as never)
        const m = f && MOULES_OUVERTS[f.moule]
        return !!m && !!verifier(m, f).solution
      })
      if (rang < 0) {
        await poster(banc, lea, '/api/puits/cordes')
        page = (await (await fetch(`${banc.url}/api/puits`, { headers: { Cookie: lea } })).json()) as typeof page
      }
    }
    const debut = await poster(banc, lea, '/api/puits/parties', { corde: rang })
    assert.equal(debut.status, 200)
    const f = ficheOuverte(debut.corps.corde)!
    const fin = (await poster(banc, lea, `/api/puits/parties/${debut.corps.id}/gestes`, { depuis: 0, gestes: verifier(MOULES_OUVERTS[f.moule]!, f).solution!.map(coup => ({ coup })) })).corps.fin
    assert.equal(fin.issue, 'gagnee')
    assert.deepEqual(fin.gains.legendaires, [DEDALE], 'la fin l’annonce')
    assert.ok(!(fin.gains.recompenses ?? []).some((r: { key: string }) => r.key.startsWith('puits:')), 'et pas comme un trophée')
    assert.equal(enBase(banc, db => (db.prepare(`SELECT soiree_id FROM profile_badges WHERE profile_id = ? AND badge = 'puits:dedale'`).get(id) as { soiree_id: string } | undefined)?.soiree_id.startsWith('#puits:')), true, 'rangé sous #puits:<partie>')

    // Gagné : il le porte.
    const porte = await poster(banc, lea, '/api/joueur/moi', { legendaire: DEDALE }, 'PUT')
    assert.equal(porte.status, 200)
    assert.equal(porte.corps.profile.legendaire, DEDALE)
    // Un redémarrage, et il est toujours à lui.
    await banc.redemarrer()
    const moi = (await (await fetch(`${banc.url}/api/joueur/moi`, { headers: { Cookie: lea } })).json()) as any
    assert.equal(moi.profile.legendaire, DEDALE)
  } finally {
    ProfileStore.tirageEclat = () => false
    await banc.close()
  }
})
