// Les récompenses du puits recalées et complétées le 30 novembre 2026 (le choix du propriétaire : « propose-moi des
// récompenses à rajouter », puis « fait tout ce qui te semble pertinent ») : la corde la plus dure fait descendre de trois
// paliers et les énigmes s'inventent sans fin — tout ce qui tombait à la profondeur se posait avant le palier 150, puis
// plus rien. Ici : les seuils posés à l'entrée des strates, L'Énigmiste, les cinq exploits neufs, et les comptes qui
// survivent au réveil du serveur.
import { after, test } from 'node:test'
import assert from 'node:assert/strict'
import Database from 'better-sqlite3'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { ProfileStore } from '../src/auth/profiles'
import { HAUTS_FAITS_DE_CARRIERE, paliersDuPuitsAtteints } from '../../shared/hautsfaits'
import {
  CONFETTIS_A_PAIE_LEGERE,
  CORDES_SANS_FILET,
  DEFAITES_DE_L_ENTETE,
  EXPLOIT_DE_L_ENTETE,
  EXPLOIT_DES_STRATES,
  EXPLOIT_DU_CHAT,
  EXPLOIT_DU_LIVRE,
  EXPLOIT_SANS_FILET,
  LANGUES_AU_CHAT_DU_CHAT,
  NIVEAU_DU_VIRTUOSE,
  PALIER_DE_DEDALE,
  PALIER_DU_MINOTAURE,
  PREMIERE_STRATE_QUI_SE_COMPTE,
  RIEN_DU_PUITS,
  comptesRelus,
  enigmesQuiNourrissent,
  filetApres,
  livreReferme,
  statsDuPuits,
  stratesQuiSeComptent,
  AUCUN_COMPTE,
  type StatsDuPuits,
} from '../../shared/puits/gains'
import { REPLIQUE_D_UNE_STRATE_MAX, strateDe, strateDeRang } from '../../shared/puits/strates'
import { JUSTES_DES_FORMES } from '../../shared/compagnons'
import { prochainPalier } from '../../shared/puits/prochain'
import { ditLeProchain, phrasesDuProchain } from '../../shared/puits/vues'
import { FONDS } from '../../shared/fonds'
import { PALIERS_DES_THEMES_DU_PUITS, theme } from '../../shared/themes'
import { FICHES_OUVERTES, MOULES_OUVERTS, ficheOuverte } from '../../shared/puits/catalogue'
import { CHUTE_DE_L_ATELIER, verifier, type Geste, type Niveau } from '../../shared/puits/socle'
import { FICHES_A_SECRET } from '../src/core/secretsDuPuits'
import { DEVINETTES } from '../src/core/secretsDuPuits/devinette'
import { nomAuTelephone } from '../src/core/puits'
import type { PartieDuPuits } from '../../shared/puits/vues'
import { connexionAnimateur, demarrer, ecrire, inscrireProfil, type Banc } from './banc'
import { tenirLeLivrePourFini } from './puits-banc'

ProfileStore.tirageEclat = () => false

const dossiers: string[] = []
after(() => {
  for (const d of dossiers) rmSync(d, { recursive: true, force: true })
})

const stats = (plus: Partial<StatsDuPuits>): StatsDuPuits => ({ ...RIEN_DU_PUITS, ...plus })
const PISTE = (cle: string) => HAUTS_FAITS_DE_CARRIERE.find(h => h.key === cle)!

test('la profondeur se récompense à l’entrée des strates : le Spéléologue, Dédale, et plus rien ne tombe en vingt cordes', () => {
  // Le Calcaire, la Nappe, le Magma : chaque métal du Spéléologue au premier palier d'une strate.
  assert.deepEqual(PISTE('hf:speleologue').paliers.map(p => strateDe(p).debut), [...PISTE('hf:speleologue').paliers])
  assert.deepEqual(PISTE('hf:speleologue').paliers.map(p => strateDe(p).nom), ['Le Calcaire', 'La Nappe', 'Le Magma'])
  // Dédale, avec La Nuit du Sphinx, à l'entrée de l'Obsidienne.
  assert.equal(PALIER_DE_DEDALE, PALIERS_DES_THEMES_DU_PUITS.nuitdusphinx)
  assert.equal(strateDe(PALIER_DE_DEDALE).nom, 'L’Obsidienne')
  assert.equal(strateDe(PALIER_DE_DEDALE).debut, PALIER_DE_DEDALE)
  // La corde la plus dure fait descendre de trois paliers : vingt cordes n'ouvrent plus l'or, ni trente-quatre Dédale.
  assert.deepEqual(paliersDuPuitsAtteints(stats({ profondeur: 20 * 3 })), ['hf:speleologue:1'])
  assert.ok(34 * 3 < PALIER_DE_DEDALE)
  // Les pistes de genre comptent les énigmes inventées, sans fin : un or se mérite.
  for (const cle of ['hf:passeur', 'hf:geometre', 'hf:limier', 'hf:logicien', 'hf:dechiffreur']) assert.deepEqual(PISTE(cle).paliers, [10, 40, 120], cle)
  assert.deepEqual(PISTE('hf:stratege').paliers, [5, 20, 60])
})

test('Une strate de plus : les strates passé le Magma, chacune une fois', () => {
  assert.equal(strateDeRang(PREMIERE_STRATE_QUI_SE_COMPTE).debut, 500, 'la huitième, au palier 500')
  assert.equal(strateDeRang(PREMIERE_STRATE_QUI_SE_COMPTE - 1).nom, 'Le Magma')
  assert.deepEqual(stratesQuiSeComptent(0), [])
  assert.deepEqual(stratesQuiSeComptent(499), [])
  assert.deepEqual(stratesQuiSeComptent(500), [8])
  assert.deepEqual(stratesQuiSeComptent(649), [8])
  assert.deepEqual(stratesQuiSeComptent(650), [8, 9])
  assert.deepEqual(stratesQuiSeComptent(1000), [8, 9, 10, 11])
})

test('Sans filet compte les cordes prises à la plus dure, d’affilée ; Le Livre refermé veut chaque énigme écrite, devinettes à part', () => {
  assert.equal(filetApres(undefined, 3), 1)
  assert.equal(filetApres(CORDES_SANS_FILET - 1, 3), CORDES_SANS_FILET)
  assert.equal(filetApres(9, 2), 0, 'celle à sa mesure, ou celle du Sphinx, le casse')
  assert.equal(filetApres(9, 1), 0)
  assert.equal(filetApres(9, 0), 0, 'une langue au chat, ou trouvée après ses essais')

  const livre = { chemin: 2, pose: 1, devinette: 400 }
  assert.equal(livreReferme({ trouvees: { chemin: 2, pose: 1 } }, livre), true, 'les devinettes ne comptent pas')
  assert.equal(livreReferme({ trouvees: { chemin: 2 } }, livre), false)
  assert.equal(livreReferme({ trouvees: { chemin: 1, pose: 1, devinette: 400 } }, livre), false)
  assert.equal(livreReferme({}, livre), false)
  assert.equal(livreReferme({ trouvees: { devinette: 5 } }, { devinette: 5 }), false, 'un livre sans énigme écrite ne se referme pas')
})

test('L’Énigmiste compte les devinettes trouvées : une réponse vue puis retapée ne compte pas', () => {
  const fiches: Record<string, { niveau: 1; moule: string }> = { d1: { niveau: 1, moule: 'devinette' }, d2: { niveau: 1, moule: 'devinette' }, d3: { niveau: 1, moule: 'devinette' }, c1: { niveau: 1, moule: 'cruches' } }
  const c = comptesRelus(AUCUN_COMPTE, { d1: { e: 'or', etoiles: 3 }, d2: { e: 'or', etoiles: 1, gel: 0 }, d3: { e: 'sable' }, c1: { e: 'or', etoiles: 2, gel: 2 } }, e => fiches[e])
  assert.deepEqual(c.ecrites, { devinette: 2, cruches: 1 })
  assert.deepEqual(c.trouvees, { devinette: 1, cruches: 1 }, 'la solution vue après coup ne retire rien ; vue avant, si')
  const s = statsDuPuits(0, c, () => 'chemin')
  assert.equal(s.devinettes, 1)
  assert.equal(s.chemin, 1, 'les devinettes ne comptent pour aucun socle')
  assert.deepEqual(PISTE('hf:enigmiste').paliers, [25, 100, 300])
  assert.ok(paliersDuPuitsAtteints(stats({ devinettes: 25 })).includes('hf:enigmiste:1'))
  assert.ok(!paliersDuPuitsAtteints(stats({ devinettes: 24 })).includes('hf:enigmiste:1'))
})

test('Le Virtuose compte le plus haut niveau à trois étoiles : écrites et tirées, devinettes et solutions vues à part', () => {
  const fiches: Record<string, { niveau: Niveau; moule: string }> = {
    a: { niveau: 5, moule: 'cruches' }, b: { niveau: 5, moule: 'cruches' }, c: { niveau: 5, moule: 'menteurs' },
    d: { niveau: 4, moule: 'cruches' }, e: { niveau: 5, moule: 'devinette' }, f: { niveau: 5, moule: 'trait' },
  }
  const c = comptesRelus(
    { ...AUCUN_COMPTE, tireesAuCinq: 2 },
    {
      a: { e: 'or', etoiles: 3 }, // compte
      b: { e: 'or', etoiles: 2 }, // deux étoiles : non
      c: { e: 'or', etoiles: 3, gel: 3 }, // une réponse qui se sait, figée à trois : compte
      d: { e: 'or', etoiles: 3 }, // niveau 4 : non
      e: { e: 'or', etoiles: 3 }, // une devinette : L'Énigmiste, pas lui
      f: { e: 'or', etoiles: 3, gel: 0 }, // sa solution vue avant : non
    },
    x => fiches[x],
  )
  assert.equal(c.cinq, 2)
  assert.equal(c.tireesAuCinq, 2, 'les tirées ne se refont pas de ses énigmes : gardées telles quelles')
  assert.equal(statsDuPuits(0, c, () => 'chemin').virtuose, 4)
  assert.deepEqual(PISTE('hf:virtuose').paliers, [5, 25, 75])
  assert.equal(NIVEAU_DU_VIRTUOSE, 5)
  assert.ok(paliersDuPuitsAtteints(stats({ virtuose: 5 })).includes('hf:virtuose:1'))
  assert.ok(!paliersDuPuitsAtteints(stats({ virtuose: 4 })).includes('hf:virtuose:1'))
})

test('Le Virtuose, par les routes : une tirée du plus haut niveau à trois étoiles compte, au réveil aussi ; à deux, non', async () => {
  await avecBanc(async banc => {
    const lea = joueur(banc, await inscrireProfil(banc.url, 'lea', 'Léa', '🦊'))
    const id = idDe(banc, 'lea')
    const m = MOULES_OUVERTS.cruches!
    // Le Sphinx n'invente à l'atelier que dans un genre au Livre fini (le verrou du 5 décembre 2026).
    tenirLeLivrePourFini(banc, 'lea', 'cruches')
    /** Une énigme de cruches inventée à l'atelier, à ce niveau, jouée par sa solution — un pas soufflé d'abord, si demandé. */
    const uneTiree = async (niveau: Niveau, souffle = false) => {
      const p = (await lea.poster('/api/puits/parties', { moule: 'cruches', niveau })).corps as PartieDuPuits
      const f = ficheOuverte(p.corde)!
      const v = verifier(m, f)
      const gestes: Geste[] = v.solution!.map((coup, i) => (souffle && i === 0 ? { coup, indice: true } : { coup }))
      return (await lea.poster(`/api/puits/parties/${p.id}/gestes`, { depuis: 0, gestes })).corps
    }
    assert.equal((await uneTiree(5)).fin.etoiles, 3)
    assert.equal((await uneTiree(4)).fin.etoiles, 3)
    assert.equal((await uneTiree(5, true)).fin.etoiles, 2)
    assert.equal(comptesEnBase(banc, id).tireesAuCinq, 1, 'seule la première compte')
    // Au réveil, le compte se relit de la base : perdu, la piste aurait reculé.
    await banc.redemarrer()
    enBase(banc, db => db.prepare('UPDATE puits_comptes SET comptes = json_set(comptes, \'$.tireesAuCinq\', 4) WHERE profile_id = ?').run(id))
    await banc.redemarrer()
    const cinquieme = await uneTiree(5)
    assert.equal(comptesEnBase(banc, id).tireesAuCinq, 5)
    assert.ok(tombes(cinquieme.fin).includes('hf:virtuose:1'), 'le bronze tombe à la cinquième')
  })
})

test('Une strate de plus se range une fois par strate, et paie chaque fois ; une fin qui n’en ajoute pas ne coûte rien', async () => {
  const d = mkdtempSync(path.join(tmpdir(), 'quizz-puits-recompenses-'))
  dossiers.push(d)
  const profils = new ProfileStore(`file:${path.join(d, 'profils.db')}`)
  await profils.init()
  try {
    const { profile } = await profils.register({ login: 'lea', password: 'motdepasse1', name: 'Léa', avatar: '🦊' })
    const id = profile.id
    const strates = async (profondeur: number, sous: string) =>
      (await profils.accorderLesTropheesDuPuits(id, sous, stats({ profondeur }), {}, 1000)).recompenses.filter(r => r.key === EXPLOIT_DES_STRATES)
    assert.deepEqual(await strates(499, '#puits:1'), [])
    const xp0 = (await profils.byId(id))!.xp
    assert.equal((await strates(500, '#puits:2')).length, 1)
    assert.equal((await profils.byId(id))!.xp - xp0, 100)
    assert.deepEqual(await strates(600, '#puits:3'), [], 'la même strate ne se range pas deux fois')
    // Deux strates d'un coup — une profondeur relue après une panne — : chacune la sienne.
    assert.equal((await strates(800, '#puits:4')).length, 2)
    assert.equal(profils.recompensesOf(id).get(EXPLOIT_DES_STRATES), 3)
    assert.equal((await profils.byId(id))!.xp - xp0, 300)
  } finally {
    profils.close()
  }
})

test('Le Minotaure tombe au palier 500, avec Sans fond et la première Une strate de plus — pas un palier avant', async () => {
  const d = mkdtempSync(path.join(tmpdir(), 'quizz-puits-minotaure-'))
  dossiers.push(d)
  const profils = new ProfileStore(`file:${path.join(d, 'profils.db')}`)
  await profils.init()
  try {
    const { profile } = await profils.register({ login: 'lea', password: 'motdepasse1', name: 'Léa', avatar: '🦊' })
    assert.equal(PALIER_DU_MINOTAURE, strateDeRang(PREMIERE_STRATE_QUI_SE_COMPTE).debut)
    const avant = await profils.accorderLesTropheesDuPuits(profile.id, '#puits:1', stats({ profondeur: PALIER_DU_MINOTAURE - 1 }), {}, 1000)
    assert.ok(!avant.legendaires.includes('lg:minotaure'))
    assert.ok(avant.legendaires.includes('lg:dedale'), 'Dédale, lui, est déjà passé')
    const au = await profils.accorderLesTropheesDuPuits(profile.id, '#puits:2', stats({ profondeur: PALIER_DU_MINOTAURE }), {}, 2000)
    assert.deepEqual(au.legendaires, ['lg:minotaure'])
    assert.ok(au.recompenses.some(r => r.key === EXPLOIT_DES_STRATES))
    const encore = await profils.accorderLesTropheesDuPuits(profile.id, '#puits:3', stats({ profondeur: PALIER_DU_MINOTAURE + 10 }), {}, 3000)
    assert.deepEqual(encore.legendaires, [], 'une seule fois')
  } finally {
    profils.close()
  }
})

/* ------------------------------------------------------------------ */
/* Par les routes                                                      */
/* ------------------------------------------------------------------ */

const enBase = <T>(banc: Banc, faire: (db: Database.Database) => T): T => {
  const db = new Database(banc.quizDbUrl.replace(/^file:/, ''))
  try { return faire(db) } finally { db.close() }
}
const idDe = (banc: Banc, login: string): string => enBase(banc, db => (db.prepare('SELECT id FROM profiles WHERE login = ?').get(login) as { id: string }).id)
const comptesEnBase = (banc: Banc, id: string) => enBase(banc, db => JSON.parse((db.prepare('SELECT comptes FROM puits_comptes WHERE profile_id = ?').get(id) as { comptes: string } | undefined)?.comptes ?? 'null'))

async function avecBanc(scenario: (banc: Banc) => Promise<void>) {
  const banc = await demarrer()
  try {
    const admin = await connexionAnimateur(banc.url)
    assert.equal((await ecrire(banc.url, '/api/admin/maintenance/pages/puits', { etat: 'ouverte' }, admin, 'PUT')).status, 200)
    await scenario(banc)
  } finally {
    await banc.close()
  }
}
/** Ce qu'il fait au puits : commencer une devinette, y répondre, donner sa langue au chat, en faire une corde. */
function joueur(banc: Banc, cookie: string) {
  const poster = (chemin: string, corps: unknown = {}) => ecrire(banc.url, chemin, corps, cookie).then(async r => ({ status: r.status, corps: (await r.json()) as any }))
  const commencer = async (f: (typeof DEVINETTES)[number]) => {
    const r = await poster('/api/puits/parties', { enigme: nomAuTelephone(f) })
    assert.equal(r.status, 200)
    return r.corps as PartieDuPuits
  }
  return {
    poster,
    commencer,
    /** Une devinette tenue pour une corde de ce palier, en base : le puits n'en tend pas une à la demande. */
    enCorde: async (f: (typeof DEVINETTES)[number], palier: number) => {
      const p = await commencer(f)
      enBase(banc, db => db.prepare("UPDATE puits_parties SET origine = 'puits', palier = ? WHERE id = ?").run(palier, p.id))
      return p
    },
    repondre: async (p: PartieDuPuits, reponses: string[]) => (await poster(`/api/puits/parties/${p.id}/gestes`, { depuis: 0, gestes: reponses.map(repond => ({ coup: { repond } })) })).corps,
    chat: async (p: PartieDuPuits) => (await poster(`/api/puits/parties/${p.id}/abandon`)).corps,
  }
}
const tombes = (fin: any): string[] => (fin?.gains?.recompenses ?? []).map((r: { key: string }) => r.key)
const juste = (f: (typeof DEVINETTES)[number]) => f.acceptees[0]!

test('L’Entêté : une devinette trouvée après dix essais manqués — et pas après neuf', async () => {
  await avecBanc(async banc => {
    const lea = joueur(banc, await inscrireProfil(banc.url, 'lea', 'Léa', '🦊'))
    const rates = (n: number) => Array.from({ length: n }, (_, i) => `zzz ${i}`)
    const neuf = await lea.repondre(await lea.commencer(DEVINETTES[0]!), [...rates(DEFAITES_DE_L_ENTETE - 1), juste(DEVINETTES[0]!)])
    assert.equal(neuf.fin.issue, 'gagnee')
    assert.ok(!tombes(neuf.fin).includes(EXPLOIT_DE_L_ENTETE))
    const dix = await lea.repondre(await lea.commencer(DEVINETTES[1]!), [...rates(DEFAITES_DE_L_ENTETE), juste(DEVINETTES[1]!)])
    assert.equal(dix.fin.issue, 'gagnee')
    assert.ok(tombes(dix.fin).includes(EXPLOIT_DE_L_ENTETE), 'il tombe à la fin qui le fait')
  })
})

test('Le Chat du Sphinx : la dixième langue au chat le fait tomber sur-le-champ ; ses langues au chat survivent au réveil', async () => {
  await avecBanc(async banc => {
    const lea = joueur(banc, await inscrireProfil(banc.url, 'lea', 'Léa', '🦊'))
    const id = idDe(banc, 'lea')
    for (let i = 0; i < LANGUES_AU_CHAT_DU_CHAT - 1; i++) {
      const fin = await lea.chat(await lea.commencer(DEVINETTES[i]!))
      assert.ok(!tombes(fin).includes(EXPLOIT_DU_CHAT), `pas à la ${i + 1}ᵉ`)
      // Au milieu, le serveur redémarre : ses langues au chat se relisent de la base, pas de rien.
      if (i === 4) await banc.redemarrer()
    }
    assert.equal(comptesEnBase(banc, id).chats, LANGUES_AU_CHAT_DU_CHAT - 1)
    const fin = await lea.chat(await lea.commencer(DEVINETTES[LANGUES_AU_CHAT_DU_CHAT]!))
    assert.equal(fin.issue, 'ensablee')
    assert.ok(tombes(fin).includes(EXPLOIT_DU_CHAT), 'sans victoire, il se paie quand même à sa fin')
  })
})

test('Sans filet : la dixième corde d’affilée prise à la plus dure ; une plus sage remet le compte à zéro', async () => {
  await avecBanc(async banc => {
    // Au palier 0, les cordes tendent les niveaux 1, 2 et 3 : une devinette de niveau 3 est la plus dure.
    const dure = DEVINETTES.filter(d => d.niveau >= 3)
    const sage = DEVINETTES.filter(d => d.niveau === 1)
    assert.ok(dure.length >= 2 && sage.length >= 1)
    const lea = joueur(banc, await inscrireProfil(banc.url, 'lea', 'Léa', '🦊'))
    const id = idDe(banc, 'lea')
    // Neuf déjà tenues — écrit en base, comme le serveur l'aurait écrit.
    enBase(banc, db => db.prepare('INSERT INTO puits_comptes (profile_id, profondeur, comptes) VALUES (?, 0, ?)').run(id, JSON.stringify({ filet: CORDES_SANS_FILET - 1 })))
    const dixieme = await lea.repondre(await lea.enCorde(dure[0]!, 0), [juste(dure[0]!)])
    assert.equal(dixieme.fin.chute, 3)
    assert.ok(tombes(dixieme.fin).includes(EXPLOIT_SANS_FILET))

    const tom = joueur(banc, await inscrireProfil(banc.url, 'tom', 'Tom', '🐻'))
    const idTom = idDe(banc, 'tom')
    enBase(banc, db => db.prepare('INSERT INTO puits_comptes (profile_id, profondeur, comptes) VALUES (?, 0, ?)').run(idTom, JSON.stringify({ filet: CORDES_SANS_FILET - 1 })))
    const plusSage = await tom.repondre(await tom.enCorde(sage[0]!, 0), [juste(sage[0]!)])
    assert.equal(plusSage.fin.chute, 1)
    assert.ok(!tombes(plusSage.fin).includes(EXPLOIT_SANS_FILET))
    assert.equal(comptesEnBase(banc, idTom).filet ?? 0, 0, 'la plus sage casse la série')
    // Une énigme de l'atelier n'y touche pas : ni elle ne compte, ni elle ne casse — même celle qui fait descendre de
    // son palier (une énigme écrite trouvée pour la première fois, depuis le 5 décembre 2026).
    const aLAtelier = await tom.repondre(await tom.commencer(dure[1]!), [juste(dure[1]!)])
    assert.equal(aLAtelier.fin.chute, CHUTE_DE_L_ATELIER)
    assert.equal(comptesEnBase(banc, idTom).filet ?? 0, 0)
    const reprise = await tom.repondre(await tom.enCorde(dure[0]!, 1 + CHUTE_DE_L_ATELIER), [juste(dure[0]!)])
    assert.equal(reprise.fin.chute, 3)
    assert.equal(comptesEnBase(banc, idTom).filet, 1)
  })
})

test('Le Livre refermé : toutes les énigmes écrites trouvées — une seule dont il a vu la solution avant le retient', async () => {
  await avecBanc(async banc => {
    const lea = joueur(banc, await inscrireProfil(banc.url, 'lea', 'Léa', '🦊'))
    const id = idDe(banc, 'lea')
    const livre = [...FICHES_OUVERTES, ...FICHES_A_SECRET].filter(f => f.moule !== 'devinette')
    assert.ok(livre.length > 50, 'le livre du puits')
    const faites = (gelee: string | null) => Object.fromEntries(livre.map(f => [f.id, f.id === gelee ? { e: 'or', etoiles: 1, gel: 0 } : { e: 'or', etoiles: 3 }]))
    // Toutes résolues, une après en avoir vu la solution (la langue au chat, puis la réponse retapée).
    enBase(banc, db => db.prepare('INSERT INTO puits_profils (profile_id, profondeur, tirages, faites) VALUES (?, 0, 0, ?)').run(id, JSON.stringify(faites(livre[0]!.id))))
    const avant = await lea.repondre(await lea.commencer(DEVINETTES[0]!), [juste(DEVINETTES[0]!)])
    assert.equal(avant.fin.issue, 'gagnee')
    assert.ok(!tombes(avant.fin).includes(EXPLOIT_DU_LIVRE), 'il en a vu une')
    // Trouvée pour de bon : le livre se referme à la fin suivante.
    enBase(banc, db => {
      const lues = JSON.parse((db.prepare('SELECT faites FROM puits_profils WHERE profile_id = ?').get(id) as { faites: string }).faites)
      db.prepare('UPDATE puits_profils SET faites = ? WHERE profile_id = ?').run(JSON.stringify({ ...lues, [livre[0]!.id]: { e: 'or', etoiles: 3 } }), id)
    })
    const apres = await lea.repondre(await lea.commencer(DEVINETTES[1]!), [juste(DEVINETTES[1]!)])
    assert.ok(tombes(apres.fin).includes(EXPLOIT_DU_LIVRE))
  })
})

test('au réveil, les confettis des devinettes restent au solde : la mémoire relit tous les comptes du puits', async () => {
  // Jusqu'au 30 novembre 2026, la relecture d'une ligne de comptes (`comptesLus`) laissait tomber ce qu'elle ne
  // connaissait pas — les points et les trois étoiles des devinettes (`legers`) : au réveil, leurs confettis sortaient
  // du solde jusqu'à la partie suivante. Les compteurs neufs (Sans filet, Le Chat du Sphinx) y seraient restés à zéro.
  await avecBanc(async banc => {
    const cookie = await inscrireProfil(banc.url, 'lea', 'Léa', '🦊')
    const lea = joueur(banc, cookie)
    const solde = async () => ((await (await fetch(`${banc.url}/api/joueur/moi`, { headers: { Cookie: cookie } })).json()) as any).profile.boutique.confettis.solde as number
    const avant = await solde()
    const fin = await lea.repondre(await lea.commencer(DEVINETTES[0]!), [juste(DEVINETTES[0]!)])
    assert.equal(fin.fin.etoiles, 3)
    assert.equal(fin.fin.gains.confettis, CONFETTIS_A_PAIE_LEGERE)
    const paye = await solde()
    assert.equal(paye - avant, CONFETTIS_A_PAIE_LEGERE)
    await banc.redemarrer()
    assert.equal(await solde(), paye, 'le réveil ne reprend rien')
  })
})

// La prochaine récompense de la profondeur (le 30 novembre 2026 : « on ne voit pas venir les récompenses ») : la
// margelle l'annonce, le Sphinx la détaille.
test('la prochaine récompense : chaque palier qui ouvre quelque chose s’annonce, du palier d’avant, sans fin ni Divin', () => {
  // Chaque fond, chaque thème, Dédale, Le Minotaure, chaque métal du Spéléologue s'annonce depuis le palier d'avant.
  const attendus: [number, string][] = [
    ...FONDS.flatMap((f): [number, string][] => (f.puits && 'palier' in f.puits ? [[f.puits.palier, f.nom]] : [])),
    ...Object.entries(PALIERS_DES_THEMES_DU_PUITS).map(([cle, p]): [number, string] => [p, theme(cle)!.nom]),
    [PALIER_DE_DEDALE, 'Dédale'],
    [PALIER_DU_MINOTAURE, 'Le Minotaure'],
    ...HAUTS_FAITS_DE_CARRIERE.find(h => h.key === 'hf:speleologue')!.paliers.map((p): [number, string] => [p, 'Le Spéléologue']),
  ]
  for (const [palier, nom] of attendus) {
    const p = prochainPalier(palier - 1)
    assert.equal(p.palier, palier, `${nom} au palier ${palier}`)
    assert.ok(p.cadeaux.some(c => c.nom === nom), `${nom} annoncé au palier ${palier - 1}`)
    assert.notEqual(prochainPalier(palier).palier, palier, `${nom} n’est plus à venir au palier ${palier}`)
  }
  // La gerbe du Sable, à l'or du Spéléologue.
  assert.ok(prochainPalier(349).cadeaux.some(c => c.sorte === 'gerbe' && c.nom === 'Le sable'))
  // Passé le dernier fond, chaque strate apporte Une strate de plus : il y en a toujours une.
  for (const profondeur of [650, 799, 800, 5000]) {
    const p = prochainPalier(profondeur)
    assert.equal(p.palier, strateDe(profondeur).fin, `la strate suivante, depuis ${profondeur}`)
    assert.deepEqual(p.cadeaux, [{ sorte: 'trophee', nom: 'Une strate de plus' }])
  }
  // Une ligne de 360 de large sur la margelle, deux lignes de la boîte du Sphinx par cadeau — et rien d'un Divin.
  for (let profondeur = 0; profondeur < 1000; profondeur++) {
    const p = prochainPalier(profondeur)
    assert.ok(p.palier > profondeur)
    assert.ok(ditLeProchain(p).length <= 36, `« ${ditLeProchain(p)} » tient à côté de la profondeur`)
    for (const phrase of phrasesDuProchain(p)) {
      assert.ok(phrase.replace(/\*/g, '').length <= REPLIQUE_D_UNE_STRATE_MAX, phrase)
      assert.doesNotMatch(phrase, /Divin|Hadès/)
    }
  }
  assert.equal(ditLeProchain(prochainPalier(99)), '3 récompenses au palier 100')
  assert.deepEqual(phrasesDuProchain(prochainPalier(99)), [
    'Au palier *100* : *La Nappe*, un fond de carte.',
    'Et *Le Papyrus*, un thème.',
    'Et *Le Spéléologue*, un trophée d’argent.',
  ])
})

// Le compagnon grandit au puits (le 30 novembre 2026 : « le compagnon devrait grandir dans tous les modes de jeu,
// cabinet et puits compris », le propriétaire — le Cabinet le faisait déjà, ses pièces jugées étant des réponses du
// journal de la campagne) : ce qu'il trouve lui-même le nourrit, comme une bonne réponse qui rapporte ailleurs.
test('ce qui nourrit le compagnon au puits : une écrite trouvée, une tirée au puits, à l’atelier tant qu’elle paie', () => {
  const c = (trouvees: number, payees: number) => ({ trouvees: { chemin: trouvees }, payees })
  assert.equal(enigmesQuiNourrissent(c(0, 0), c(1, 0), null), 1, 'une écrite trouvée la première fois')
  assert.equal(enigmesQuiNourrissent(c(1, 0), c(1, 0), null), 0, 'rejouée, ou résolue après avoir vu sa solution')
  assert.equal(enigmesQuiNourrissent(c(0, 0), c(0, 0), { origine: 'puits' }), 1, 'une tirée, à la margelle')
  assert.equal(enigmesQuiNourrissent(c(0, 2), c(0, 3), { origine: 'atelier' }), 1, 'une tirée de l’atelier qui paie')
  assert.equal(enigmesQuiNourrissent(c(0, 3), c(0, 3), { origine: 'atelier' }), 0, 'au-delà de ce que l’atelier paie, il en tire sans fin')
})

test('le compagnon de sa niche grandit de ses énigmes trouvées au puits, à la fin même, et ses comptes survivent au réveil', async () => {
  await avecBanc(async banc => {
    const lea = joueur(banc, await inscrireProfil(banc.url, 'lea', 'Léa', '🦊'))
    const id = idDe(banc, 'lea')
    const trouver = async (f: (typeof DEVINETTES)[number]) => assert.equal((await lea.repondre(await lea.commencer(f), [juste(f)])).fin.issue, 'gagnee')
    const rangDuLoup = () => enBase(banc, db => (db.prepare("SELECT rang FROM profile_compagnons WHERE profile_id = ? AND compagnon = 'loup'").get(id) as { rang: number }).rang)

    // Sans compagnon, rien ne se retient.
    await trouver(DEVINETTES[0]!)
    assert.equal(comptesEnBase(banc, id).compagnons, undefined)

    // Son loup dans sa niche, comme l'achat l'y installe.
    enBase(banc, db => {
      db.prepare("INSERT INTO profile_compagnons (profile_id, compagnon, prix, rang, created_at) VALUES (?, 'loup', 1000, 0, 1)").run(id)
      db.prepare("UPDATE profiles SET niche = 'loup' WHERE id = ?").run(id)
    })
    await banc.redemarrer()
    await trouver(DEVINETTES[1]!)
    assert.deepEqual(comptesEnBase(banc, id).compagnons, { loup: 1 })
    // Rejouée, elle ne le nourrit plus ; sa solution vue puis retapée, non plus.
    await trouver(DEVINETTES[1]!)
    await lea.chat(await lea.commencer(DEVINETTES[2]!))
    await trouver(DEVINETTES[2]!)
    assert.deepEqual(comptesEnBase(banc, id).compagnons, { loup: 1 })

    // À une énigme de sa forme suivante : la suivante le fait grandir, à la fin même de la partie.
    enBase(banc, db => {
      const comptes = comptesEnBase(banc, id)
      db.prepare('UPDATE puits_comptes SET comptes = ? WHERE profile_id = ?').run(JSON.stringify({ ...comptes, compagnons: { loup: JUSTES_DES_FORMES[1] - 1 } }), id)
    })
    assert.equal(rangDuLoup(), 0)
    await trouver(DEVINETTES[3]!)
    assert.equal(comptesEnBase(banc, id).compagnons.loup, JUSTES_DES_FORMES[1])
    assert.equal(rangDuLoup(), 1, 'il a grandi')

    // Au réveil, ses énigmes par compagnon se relisent : la suivante compte à partir d'elles, et sa niche les lit.
    await banc.redemarrer()
    await trouver(DEVINETTES[4]!)
    assert.equal(comptesEnBase(banc, id).compagnons.loup, JUSTES_DES_FORMES[1] + 1)
  })
})

test('la page du puits annonce la prochaine récompense de sa profondeur', async () => {
  await avecBanc(async banc => {
    const cookie = await inscrireProfil(banc.url, 'lea', 'Léa', '🦊')
    const id = idDe(banc, 'lea')
    const lire = async () => ((await (await fetch(`${banc.url}/api/puits`, { headers: { Cookie: cookie } })).json()) as { prochain?: unknown }).prochain
    assert.deepEqual(await lire(), prochainPalier(0))
    // À quelques paliers de l'Obsidienne, écrit en base comme une descente l'aurait laissé.
    enBase(banc, db => db.prepare('INSERT INTO puits_profils (profile_id, profondeur, tirages, faites) VALUES (?, 240, 0, ?)').run(id, '{}'))
    await banc.redemarrer()
    assert.deepEqual(await lire(), { palier: 250, cadeaux: prochainPalier(249).cadeaux })
  })
})
