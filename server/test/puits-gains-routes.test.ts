// Ce que le puits rapporte, par ses routes, sur un serveur jetable : l'expérience et les confettis de chaque fin de partie,
// qui montent d'autant que la fin le dit ; l'énigme rejouée à la même note, qui ne rapporte rien ; la quatrième corde ;
// plusieurs énigmes en route, chacune avec ses coups ; la solution vue ; l'Éclat, une fois par jour ; le réveil, qui relit
// la mémoire du puits de `puits_comptes` ; le rattrapage d'un profil d'avant le barème. Le barème lui-même, en pur :
// `puits-gains.test.ts`. Jamais un nombre écrit ici que `shared/puits/gains.ts` donne : les constantes s'importent.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import Database from 'better-sqlite3'
import { connexionAnimateur, demarrer, ecrire, inscrireProfil, type Banc } from './banc'
import { tenirLeLivrePourFini } from './puits-banc'
import { ProfileStore } from '../src/auth/profiles'
import { MOULES_OUVERTS, FICHES_OUVERTES, ficheOuverte, type Corde } from '../../shared/puits/catalogue'
import { CHANCE_ECLAT, CHANCE_ECLAT_DU_PUITS } from '../../shared/profil'
import { CONFETTIS_DES_ETOILES_DU_PUITS, ENIGMES_TIREES_PAYEES_PAR_JOUR, XP_D_UNE_ENIGME_TIREE, XP_PAR_ETOILE_DU_PUITS, XP_PAR_PALIER_DU_PUITS } from '../../shared/puits/gains'
import { CHUTE_DE_L_ATELIER, chuteDe, verifier, type Geste } from '../../shared/puits/socle'
import { ENIGMES_EN_ROUTE_MAX, type EnigmeProposee, type PageDuPuits, type PartieDuPuits } from '../../shared/puits/vues'

// Le hasard ne décide de rien ici, sauf dans l'épreuve qui espionne le tirage : l'Éclat tomberait une fois sur quarante.
ProfileStore.tirageEclat = () => false

/** Mardi 6 octobre 2026, 10 h à Paris : un jour hors saison. */
const MARDI = Date.UTC(2026, 9, 6, 8, 0)
const UN_JOUR = 24 * 3600 * 1000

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

/** Un serveur jetable, le puits ouvert par le QG, l'horloge à la main : le jour de Paris se compte à elle. */
async function avecBanc(scenario: (banc: Banc, horloge: { t: number }) => Promise<void>) {
  const horloge = { t: MARDI }
  const banc = await demarrer({ horlogeDuJour: () => horloge.t })
  try {
    const admin = await connexionAnimateur(banc.url)
    const r = await ecrire(banc.url, '/api/admin/maintenance/pages/puits', { etat: 'ouverte' }, admin, 'PUT')
    assert.equal(r.status, 200, 'le QG ouvre la page du puits')
    await scenario(banc, horloge)
  } finally {
    ProfileStore.tirageEclat = () => false
    await banc.close()
  }
}

/** Les gestes qui résolvent une énigme à livre ouvert, par le programme qui la vérifie — jamais imprimés. */
const solutionDe = (corde: Corde): Geste[] => {
  const f = ficheOuverte(corde)!
  return verifier(MOULES_OUVERTS[f.moule]!, f).solution!.map(coup => ({ coup }))
}
/** Une corde que le programme sait rejouer : à livre ouvert (les énigmes à secret restent au serveur), et qui a une solution. */
const seRejoue = (corde: Corde): boolean => {
  const f = ficheOuverte(corde)
  const m = f && MOULES_OUVERTS[f.moule]
  return !!m && !!verifier(m, f).solution
}
/** Un aller-retour inutile, sans malheur, qui coûte deux coups de trop à « loup, chèvre et chou » : sa note tombe à deux étoiles. */
const DETOUR: Geste[] = [{ coup: { traverse: ['homme', 'chevre'] } }, { coup: { traverse: ['homme', 'chevre'] } }]
const LOUP = { id: 'loup-chevre-chou' }

/** Ce que le serveur dit d'un profil : son expérience et son solde de confettis. */
const moi = async (banc: Banc, cookie: string) => {
  const p = (await lire(banc, cookie, '/api/joueur/moi')).corps.profile
  return { xp: p.xp as number, solde: p.boutique.confettis.solde as number }
}
/** Sa ligne d'expérience du puits, telle que la base la tient. */
const ligneDuPuits = (banc: Banc, id: string): number =>
  enBase(banc, db => (db.prepare(`SELECT xp FROM profile_xp WHERE profile_id = ? AND soiree_id = '#puits'`).get(id) as { xp: number } | undefined)?.xp ?? 0)
const comptesEnBase = (banc: Banc, id: string) => enBase(banc, db => JSON.parse((db.prepare('SELECT comptes FROM puits_comptes WHERE profile_id = ?').get(id) as { comptes: string } | undefined)?.comptes ?? 'null'))
const page = async (banc: Banc, cookie: string) => (await lire(banc, cookie)).corps as PageDuPuits

/** Commence une énigme, joue des gestes, rend la partie et ce que le serveur en dit. */
async function jouer(banc: Banc, cookie: string, demande: object, gestes: (p: PartieDuPuits) => Geste[]) {
  const debut = await poster(banc, cookie, '/api/puits/parties', demande)
  assert.equal(debut.status, 200, JSON.stringify(demande))
  const partie = debut.corps as PartieDuPuits
  const r = await poster(banc, cookie, `/api/puits/parties/${partie.id}/gestes`, { depuis: 0, gestes: gestes(partie) })
  assert.equal(r.status, 200)
  return { partie, fin: r.corps.fin as any, reponse: r.corps }
}
/** Une corde du palier à rejouer : on en demande d'autres jusqu'à en avoir une — jamais un nombre fixe de fois. */
async function uneCorde(banc: Banc, cookie: string, veut: (c: EnigmeProposee) => boolean = () => true): Promise<{ page: PageDuPuits; rang: number }> {
  let p = await page(banc, cookie)
  for (let essais = 0; ; essais++) {
    const rang = p.cordes.findIndex(c => seRejoue(c.corde) && veut(c))
    if (rang >= 0) return { page: p, rang }
    assert.ok(essais < 50, 'aucune corde voulue en cinquante tirages')
    await poster(banc, cookie, '/api/puits/cordes')
    p = await page(banc, cookie)
  }
}

test('une énigme écrite paie ses étoiles, puis la différence ; la rejouer à la même note ne rapporte rien', async () => {
  await avecBanc(async banc => {
    const lea = await inscrireProfil(banc.url, 'lea', 'Léa', '🦊')
    const id = idDe(banc, 'lea')
    const niveau = ficheOuverte(LOUP)!.niveau
    const avant = await moi(banc, lea)

    // Deux étoiles : l'expérience et les confettis de deux étoiles, qui montent d'autant — au profil et à sa ligne du puits.
    // Et son palier : trouvée pour la première fois, une énigme écrite fait descendre d'un (le 5 décembre 2026).
    const premiere = await jouer(banc, lea, { enigme: LOUP.id }, () => [...DETOUR, ...solutionDe(LOUP)])
    assert.equal(premiere.fin.etoiles, 2, 'un aller-retour de trop : deux étoiles')
    assert.equal(premiere.fin.chute, CHUTE_DE_L_ATELIER)
    assert.equal(premiere.fin.gains.xp, XP_PAR_ETOILE_DU_PUITS * niveau * 2 + XP_PAR_PALIER_DU_PUITS * CHUTE_DE_L_ATELIER)
    assert.equal(premiere.fin.gains.confettis, CONFETTIS_DES_ETOILES_DU_PUITS[2])
    const apres2 = await moi(banc, lea)
    assert.ok(apres2.xp - avant.xp >= premiere.fin.gains.xp, 'son expérience a monté de ce que la fin dit (et de ses trophées, qui s’y ajoutent)')
    assert.equal(ligneDuPuits(banc, id), premiere.fin.gains.xp, 'sa ligne du puits dit ce que la fin dit')
    assert.equal(apres2.solde - avant.solde, premiere.fin.gains.confettis, 'son solde a monté de ses confettis')

    // Trois étoiles : la différence, pas le total — et pas un palier de plus : le sien est pris.
    const seconde = await jouer(banc, lea, { enigme: LOUP.id }, () => solutionDe(LOUP))
    assert.equal(seconde.fin.etoiles, 3)
    assert.equal(seconde.fin.chute, 0)
    assert.equal(seconde.fin.gains.xp, XP_PAR_ETOILE_DU_PUITS * niveau, 'une étoile de plus')
    assert.equal(seconde.fin.gains.confettis, CONFETTIS_DES_ETOILES_DU_PUITS[3] - CONFETTIS_DES_ETOILES_DU_PUITS[2])
    const apres3 = await moi(banc, lea)
    assert.equal(ligneDuPuits(banc, id), premiere.fin.gains.xp + seconde.fin.gains.xp)
    assert.equal(apres3.solde - apres2.solde, seconde.fin.gains.confettis)

    // À la même note, rien : sa fin n'a pas de gains, son profil ne bouge pas.
    const encore = await jouer(banc, lea, { enigme: LOUP.id }, () => solutionDe(LOUP))
    assert.equal(encore.fin.issue, 'gagnee')
    assert.equal(encore.fin.gains, undefined, 'rejouée à la même note, elle ne rapporte rien')
    assert.deepEqual(await moi(banc, lea), apres3)
    assert.equal(ligneDuPuits(banc, id), premiere.fin.gains.xp + seconde.fin.gains.xp)
  })
})

test('une corde du puits résolue fait descendre, et paie en plus l’expérience de sa chute', async () => {
  await avecBanc(async banc => {
    const lea = await inscrireProfil(banc.url, 'lea', 'Léa', '🦊')
    const id = idDe(banc, 'lea')
    // Une corde écrite : jamais faite, elle paie ses étoiles ; la chute s'y ajoute.
    const { page: avant, rang } = await uneCorde(banc, lea, c => !ficheOuverte(c.corde)!.tiree)
    const corde = avant.cordes[rang]!
    const { fin } = await jouer(banc, lea, { corde: rang }, p => solutionDe(p.corde))
    assert.equal(fin.issue, 'gagnee')
    assert.equal(fin.chute, chuteDe(corde.niveau, 0))
    assert.equal(fin.chute, corde.chute, 'la chute que la margelle annonçait')
    assert.equal(fin.gains.xp, XP_PAR_ETOILE_DU_PUITS * corde.niveau * fin.etoiles + XP_PAR_PALIER_DU_PUITS * fin.chute)
    assert.equal(ligneDuPuits(banc, id), fin.gains.xp)
    assert.equal((await page(banc, lea)).profondeur, fin.chute)
  })
})

test('« Le Sphinx en invente une » : une énigme tirée à la mesure du palier, la même à chaque demande, qui fait descendre de deux', async () => {
  await avecBanc(async banc => {
    const lea = await inscrireProfil(banc.url, 'lea', 'Léa', '🦊')
    const id = idDe(banc, 'lea')
    let p = await page(banc, lea)
    // Parmi les genres finis seulement (le choix du propriétaire du 5 décembre 2026) : tant qu'aucun ne l'est, la
    // margelle ne la montre pas, et la page d'avant la mise en ligne, qui la tend encore, s'entend dire quoi faire.
    assert.equal(p.inventee, null, 'rien de fini : pas de quatrième corde')
    const tropTot = await poster(banc, lea, '/api/puits/parties', { invente: true })
    assert.equal(tropTot.status, 409)
    assert.equal(tropTot.corps.error, 'Finis d’abord un genre de mon Livre : j’inventerai dans celui-là')
    const FINIS = ['cruches', 'lampes', 'traversee', 'grenouilles']
    tenirLeLivrePourFini(banc, 'lea', ...FINIS)
    // Ces Livres appris valent l'expérience d'une étoile par énigme, à son niveau : la ligne du puits la porte.
    const duLivre = XP_PAR_ETOILE_DU_PUITS * FICHES_OUVERTES.filter(f => FINIS.includes(f.moule)).reduce((n, f) => n + f.niveau, 0)
    p = await page(banc, lea)
    assert.ok(p.inventee, 'un genre fini : la page annonce la quatrième corde')
    // Elle ne dit ni son moule ni son titre : c'est sa surprise.
    assert.deepEqual(Object.keys(p.inventee).sort(), ['chute', 'enigme', 'niveau'])
    assert.equal(p.inventee.chute, chuteDe(p.inventee.niveau, 0))
    assert.equal(p.inventee.chute, 2, 'à sa mesure : la corde du milieu')

    const une = (await poster(banc, lea, '/api/puits/parties', { invente: true })).corps as PartieDuPuits
    assert.equal(une.origine, 'puits')
    assert.ok('graine' in une.corde && 'moule' in une.corde, 'une énigme tirée')
    assert.ok(FINIS.includes((une.corde as { moule: string }).moule), 'elle invente dans un genre fini')
    assert.equal(une.enigme, p.inventee.enigme)
    assert.equal((une.corde as { niveau: number }).niveau, p.inventee.niveau)
    // La même demande rend la même partie : on ne perd rien à rouvrir la corde.
    const deux = (await poster(banc, lea, '/api/puits/parties', { invente: true })).corps as PartieDuPuits
    assert.equal(deux.id, une.id)
    assert.deepEqual(deux.corde, une.corde)

    // « D'autres cordes » la change, avec les trois autres. Le nouveau tirage peut retomber sur la même énigme — un genre
    // a peu d'énigmes à un niveau : `cruches-8-11-6` deux fois de suite, le 7 décembre 2026 — : on retire jusqu'à en
    // avoir une autre, jamais un nombre fixe de fois (règle `tests.md`) : une redite est rare, trente d'affilée voudraient
    // dire que « D'autres cordes » ne retire plus rien.
    let autres = (await poster(banc, lea, '/api/puits/cordes')).corps
    for (let essais = 0; autres.inventee?.enigme === p.inventee.enigme; essais++) {
      assert.ok(essais < 30, 'trente tirages de « D’autres cordes » sur la même énigme inventée')
      autres = (await poster(banc, lea, '/api/puits/cordes')).corps
    }
    assert.ok(autres.inventee)
    assert.notEqual(autres.inventee.enigme, p.inventee.enigme)
    const trois = (await poster(banc, lea, '/api/puits/parties', { invente: true })).corps as PartieDuPuits
    assert.notEqual(trois.id, une.id)

    // Résolue — si son moule a une solution à rejouer : sinon d'autres cordes, jamais un nombre fixe de fois —, elle fait descendre.
    let partie = trois
    for (let essais = 0; !seRejoue(partie.corde); essais++) {
      assert.ok(essais < 50, 'aucune corde inventée à rejouer en cinquante tirages')
      await poster(banc, lea, '/api/puits/cordes')
      partie = (await poster(banc, lea, '/api/puits/parties', { invente: true })).corps as PartieDuPuits
    }
    p = await page(banc, lea)
    assert.equal(partie.enigme, p.inventee!.enigme, 'c’est bien celle que la page annonce')
    const r = await poster(banc, lea, `/api/puits/parties/${partie.id}/gestes`, { depuis: 0, gestes: solutionDe(partie.corde) })
    const fin = r.corps.fin
    assert.equal(fin.issue, 'gagnee')
    const niveau = (partie.corde as { niveau: number }).niveau
    assert.equal(fin.chute, chuteDe(niveau as 1, 0))
    assert.equal(fin.profondeur, fin.chute)
    // Une énigme tirée ne paie pas d'étoiles : seule sa chute rapporte.
    assert.equal(fin.gains.xp, XP_PAR_PALIER_DU_PUITS * fin.chute)
    assert.equal(ligneDuPuits(banc, id), duLivre + fin.gains.xp)
    assert.equal((await page(banc, lea)).profondeur, fin.chute)
  })
})

test('plusieurs énigmes en route, chacune avec ses coups ; une énigme n’est « en route » qu’une fois un coup gardé', async () => {
  await avecBanc(async (banc, horloge) => {
    const lea = await inscrireProfil(banc.url, 'lea', 'Léa', '🦊')
    const tom = await inscrireProfil(banc.url, 'tom', 'Tom', '🐻')
    const premierCoup = (corde: Corde) => solutionDe(corde).slice(0, 1)

    // Commencée sans un coup : ni dans la page, ni dans la mémoire de l'accueil — mais sa ligne reste, et se rouvre.
    const neuve = (await poster(banc, lea, '/api/puits/parties', { enigme: LOUP.id })).corps as PartieDuPuits
    assert.deepEqual((await page(banc, lea)).enRoute, [])
    assert.equal((await lire(banc, lea, '/api/joueur/moi?accueil')).corps.profile.puits?.enCours, undefined)
    assert.equal(((await poster(banc, lea, '/api/puits/parties', { enigme: LOUP.id })).corps as PartieDuPuits).id, neuve.id, 'la même demande rend la même partie')
    assert.equal(((await poster(banc, lea, '/api/puits/parties', { partie: neuve.id })).corps as PartieDuPuits).id, neuve.id, 'et { partie } aussi')
    // Dès son premier coup gardé (un envoi non final), elle l'est, avec le compte de ses gestes.
    const un = await poster(banc, lea, `/api/puits/parties/${neuve.id}/gestes`, { depuis: 0, gestes: premierCoup(LOUP) })
    assert.deepEqual(un.corps, { gestes: 1 })
    const [loup] = (await page(banc, lea)).enRoute
    assert.deepEqual([loup?.partie, loup?.enigme, loup?.gestes, loup?.origine], [neuve.id, LOUP.id, 1, 'atelier'])

    // Une seconde énigme, un geste valable dedans : la page les liste toutes deux, chacune avec ses gestes.
    horloge.t += 1000
    const fontaine = (await poster(banc, lea, '/api/puits/parties', { enigme: 'fontaine-5-3' })).corps as PartieDuPuits
    assert.notEqual(fontaine.id, neuve.id, 'une autre énigme est une autre partie : la première attend')
    await poster(banc, lea, `/api/puits/parties/${fontaine.id}/gestes`, { depuis: 0, gestes: premierCoup({ id: 'fontaine-5-3' }) })
    const enRoute = (await page(banc, lea)).enRoute
    assert.deepEqual(enRoute.map(e => e.partie), [fontaine.id, neuve.id], 'la dernière commencée d’abord')
    assert.deepEqual(enRoute.map(e => e.gestes), [1, 1])
    // L'accueil dit la dernière commencée.
    assert.equal((await lire(banc, lea, '/api/joueur/moi?accueil')).corps.profile.puits?.enCours, ficheOuverte({ id: 'fontaine-5-3' })!.titre)

    // { partie } rouvre la première avec ses gestes ; une partie inconnue, ou celle d'un autre profil, répond 409.
    const rouverte = (await poster(banc, lea, '/api/puits/parties', { partie: neuve.id })).corps as PartieDuPuits
    assert.equal(rouverte.id, neuve.id)
    assert.equal(rouverte.gestes.length, 1)
    assert.equal((await poster(banc, lea, '/api/puits/parties', { partie: 'inconnue' })).status, 409)
    assert.equal((await poster(banc, tom, '/api/puits/parties', { partie: neuve.id })).status, 409)
    assert.equal((await poster(banc, lea, '/api/puits/parties', { partie: 12 })).status, 404, 'une partie qui n’est pas un nom ne se lit pas : énigme inconnue')
  })
})

test('la neuvième énigme commencée fait oublier la plus ancienne, avec ou sans coups', async () => {
  await avecBanc(async (banc, horloge) => {
    const lea = await inscrireProfil(banc.url, 'lea', 'Léa', '🦊')
    // Neuf énigmes écrites du Chemin qui ont une solution à rejouer.
    const neuf: string[] = []
    for (const f of FICHES_OUVERTES) {
      if (neuf.length === ENIGMES_EN_ROUTE_MAX + 1) break
      if (MOULES_OUVERTS[f.moule]!.socle === 'chemin' && !f.tiree && seRejoue({ id: f.id })) neuf.push(f.id)
    }
    assert.equal(neuf.length, ENIGMES_EN_ROUTE_MAX + 1, 'de quoi en commencer neuf')
    const parties: PartieDuPuits[] = []
    for (const enigme of neuf) {
      horloge.t += 1000
      const p = (await poster(banc, lea, '/api/puits/parties', { enigme })).corps as PartieDuPuits
      await poster(banc, lea, `/api/puits/parties/${p.id}/gestes`, { depuis: 0, gestes: solutionDe({ id: enigme }).slice(0, 1) })
      parties.push(p)
      if (parties.length === ENIGMES_EN_ROUTE_MAX) {
        assert.equal((await page(banc, lea)).enRoute.length, ENIGMES_EN_ROUTE_MAX, 'huit énigmes en route, aucune oubliée')
      }
    }
    const enRoute = (await page(banc, lea)).enRoute
    assert.equal(enRoute.length, ENIGMES_EN_ROUTE_MAX, 'la neuvième a fait oublier la plus ancienne')
    assert.ok(!enRoute.some(e => e.partie === parties[0]!.id))
    assert.ok(enRoute.some(e => e.partie === parties[ENIGMES_EN_ROUTE_MAX]!.id))
    assert.equal((await poster(banc, lea, '/api/puits/parties', { partie: parties[0]!.id })).status, 409, 'la plus ancienne ne se rouvre plus')
    assert.equal((await poster(banc, lea, '/api/puits/parties', { partie: parties[1]!.id })).status, 200, 'la suivante, si')
    // Elle ne coûte rien : ni descente, ni gain.
    assert.equal((await page(banc, lea)).profondeur, 0)
  })
})

test('une énigme de l’atelier en route, prise comme corde du palier, se reprend d’où elle en était et fera descendre', async () => {
  await avecBanc(async banc => {
    const lea = await inscrireProfil(banc.url, 'lea', 'Léa', '🦊')
    // Une énigme qui se résout en deux gestes au moins : en un seul — « c'est impossible » en est un —, le premier la
    // finirait, et elle ne serait jamais en route. Les cordes se tirent au hasard : l'épreuve rougissait une fois sur trois.
    const { page: p, rang } = await uneCorde(banc, lea, c => !ficheOuverte(c.corde)!.tiree && solutionDe(c.corde).length > 1)
    const corde = p.cordes[rang]!
    // Commencée à l'atelier, un coup joué : une énigme de l'atelier.
    const atelier = (await poster(banc, lea, '/api/puits/parties', { enigme: corde.enigme })).corps as PartieDuPuits
    assert.equal(atelier.origine, 'atelier')
    const gestes = solutionDe(atelier.corde)
    await poster(banc, lea, `/api/puits/parties/${atelier.id}/gestes`, { depuis: 0, gestes: gestes.slice(0, 1) })
    assert.equal((await page(banc, lea)).enRoute[0]?.origine, 'atelier')
    // Prise comme corde du puits : la même partie, ses coups gardés, devenue une corde de ce palier.
    const prise = (await poster(banc, lea, '/api/puits/parties', { corde: rang })).corps as PartieDuPuits
    assert.equal(prise.id, atelier.id)
    assert.equal(prise.origine, 'puits')
    assert.equal(prise.gestes.length, 1, 'ses coups l’attendaient')
    assert.equal((await page(banc, lea)).enRoute.length, 1, 'une seule partie, pas deux')
    // Résolue, elle fait descendre.
    const fin = (await poster(banc, lea, `/api/puits/parties/${prise.id}/gestes`, { depuis: 1, gestes: gestes.slice(1) })).corps.fin
    assert.equal(fin.issue, 'gagnee')
    assert.equal(fin.chute, chuteDe(corde.niveau, 0))
    assert.equal((await page(banc, lea)).profondeur, fin.chute)
  })
})

test('la solution vue : elle fige la note, et la résoudre à trois étoiles ne rapporte plus rien', async () => {
  await avecBanc(async banc => {
    const lea = await inscrireProfil(banc.url, 'lea', 'Léa', '🦊')
    const id = idDe(banc, 'lea')
    const niveau = ficheOuverte(LOUP)!.niveau
    // Pas résolue : rien à figer, et une énigme inconnue de même.
    assert.deepEqual((await poster(banc, lea, '/api/puits/solutions', LOUP)).corps, { vue: false })
    assert.deepEqual((await poster(banc, lea, '/api/puits/solutions', { enigme: 'inconnue' })).corps, { vue: false })
    assert.deepEqual((await poster(banc, lea, '/api/puits/solutions', { enigme: 12 })).corps, { vue: false })
    // Deux étoiles, puis sa solution lui est montrée.
    const deux = await jouer(banc, lea, { enigme: LOUP.id }, () => [...DETOUR, ...solutionDe(LOUP)])
    assert.equal(deux.fin.etoiles, 2)
    const payeAvant = await moi(banc, lea)
    assert.deepEqual((await poster(banc, lea, '/api/puits/solutions', { enigme: LOUP.id })).corps, { vue: true })
    assert.deepEqual((await poster(banc, lea, '/api/puits/solutions', { enigme: LOUP.id })).corps, { vue: false }, 'une seconde fois, rien de plus à figer')
    // Trois étoiles ensuite : ses étoiles montent, ses gains non.
    const trois = await jouer(banc, lea, { enigme: LOUP.id }, () => solutionDe(LOUP))
    assert.equal(trois.fin.etoiles, 3)
    assert.equal(trois.fin.gains, undefined)
    assert.deepEqual(await moi(banc, lea), payeAvant)
    assert.equal(ligneDuPuits(banc, id), XP_PAR_ETOILE_DU_PUITS * niveau * 2 + XP_PAR_PALIER_DU_PUITS * CHUTE_DE_L_ATELIER)
    assert.deepEqual((await page(banc, lea)).faites[LOUP.id], { e: 'or', etoiles: 3, gel: 2 })

    // « Langue au chat » puis résolution : l'expérience d'une étoile, aucun confetti.
    const fontaine = 'fontaine-5-3'
    const n2 = ficheOuverte({ id: fontaine })!.niveau
    const abandon = (await poster(banc, lea, '/api/puits/parties', { enigme: fontaine })).corps as PartieDuPuits
    assert.equal((await poster(banc, lea, `/api/puits/parties/${abandon.id}/abandon`)).corps.issue, 'ensablee')
    const apres = await jouer(banc, lea, { enigme: fontaine }, () => solutionDe({ id: fontaine }))
    assert.equal(apres.fin.etoiles, 3)
    assert.equal(apres.fin.gains.xp, XP_PAR_ETOILE_DU_PUITS * n2, 'une étoile payée, quelle que soit la note')
    assert.equal(apres.fin.gains.confettis, 0)
    // Apprise, pas trouvée : sa solution lui a été montrée, elle ne fait pas descendre.
    assert.equal(apres.fin.chute, 0)
  })
})

test('l’Éclat se tire une fois par jour, à la première corde du puits résolue : pas une deuxième, pas une énigme de l’atelier', async () => {
  await avecBanc(async (banc, horloge) => {
    const lea = await inscrireProfil(banc.url, 'lea', 'Léa', '🦊')
    const chances: number[] = []
    ProfileStore.tirageEclat = (chance = CHANCE_ECLAT) => { chances.push(chance); return false }
    // Une énigme de l'atelier d'abord : aucun tirage.
    await jouer(banc, lea, { enigme: LOUP.id }, () => solutionDe(LOUP))
    assert.deepEqual(chances, [], 'l’atelier ne tire pas l’Éclat')
    // Une corde du puits : un tirage, à la chance du puits.
    const un = await uneCorde(banc, lea)
    await jouer(banc, lea, { corde: un.rang }, p => solutionDe(p.corde))
    assert.deepEqual(chances, [CHANCE_ECLAT_DU_PUITS])
    // Une deuxième corde le même jour : pas de second tirage.
    const deux = await uneCorde(banc, lea)
    const fin = (await jouer(banc, lea, { corde: deux.rang }, p => solutionDe(p.corde))).fin
    assert.equal(fin.issue, 'gagnee')
    assert.deepEqual(chances, [CHANCE_ECLAT_DU_PUITS], 'une seule fois par jour')
    // Le lendemain, il se tire de nouveau.
    horloge.t += UN_JOUR
    const trois = await uneCorde(banc, lea)
    await jouer(banc, lea, { corde: trois.rang }, p => solutionDe(p.corde))
    assert.deepEqual(chances, [CHANCE_ECLAT_DU_PUITS, CHANCE_ECLAT_DU_PUITS], 'le jour d’après, un tirage de plus')
  })
})

test('l’atelier ne paie que cinq énigmes tirées par jour : la sixième ne rapporte rien, le lendemain recommence', async () => {
  await avecBanc(async (banc, horloge) => {
    const lea = await inscrireProfil(banc.url, 'lea', 'Léa', '🦊')
    const id = idDe(banc, 'lea')
    // Le Sphinx n'invente à l'atelier que dans un genre au Livre fini (le verrou du 5 décembre 2026).
    tenirLeLivrePourFini(banc, 'lea', 'cruches')
    // Ce Livre appris vaut l'expérience d'une étoile par énigme, à son niveau : la ligne du puits la porte, à part de ce
    // que l'atelier paie — une fin, elle, ne dit que ce qu'elle rapporte.
    const duLivre = XP_PAR_ETOILE_DU_PUITS * FICHES_OUVERTES.filter(f => f.moule === 'cruches').reduce((n, f) => n + f.niveau, 0)
    const tiree = () => jouer(banc, lea, { moule: 'cruches', niveau: 1 }, p => solutionDe(p.corde))
    for (let n = 1; n <= ENIGMES_TIREES_PAYEES_PAR_JOUR; n++) {
      const { fin } = await tiree()
      assert.equal(fin.issue, 'gagnee')
      assert.equal(fin.chute, 0, 'une énigme inventée ne fait pas descendre à l’atelier')
      assert.equal(fin.gains.xp, XP_D_UNE_ENIGME_TIREE, `la ${n}ᵉ est payée`)
      assert.equal(fin.gains.confettis, 0)
    }
    assert.equal(ligneDuPuits(banc, id), duLivre + XP_D_UNE_ENIGME_TIREE * ENIGMES_TIREES_PAYEES_PAR_JOUR)
    // La suivante se résout, ne paie rien (un trophée peut tomber : il ne compte pas dans ce que le puits paie).
    const trop = await tiree()
    assert.equal(trop.fin.issue, 'gagnee')
    assert.equal(trop.fin.gains?.xp ?? 0, 0)
    assert.equal(trop.fin.gains?.confettis ?? 0, 0)
    assert.equal(ligneDuPuits(banc, id), duLivre + XP_D_UNE_ENIGME_TIREE * ENIGMES_TIREES_PAYEES_PAR_JOUR)
    // Le lendemain, à Paris, l'atelier en paie de nouveau.
    horloge.t += UN_JOUR
    const demain = await tiree()
    assert.equal(demain.fin.gains.xp, XP_D_UNE_ENIGME_TIREE)
    assert.equal(ligneDuPuits(banc, id), duLivre + XP_D_UNE_ENIGME_TIREE * (ENIGMES_TIREES_PAYEES_PAR_JOUR + 1))
  })
})

test('au réveil, la page, le solde et l’expérience disent la même chose : la mémoire du puits se relit de puits_comptes', async () => {
  await avecBanc(async banc => {
    const lea = await inscrireProfil(banc.url, 'lea', 'Léa', '🦊')
    const id = idDe(banc, 'lea')
    await jouer(banc, lea, { enigme: LOUP.id }, () => [...DETOUR, ...solutionDe(LOUP)])
    await jouer(banc, lea, { enigme: LOUP.id }, () => solutionDe(LOUP))
    const un = await uneCorde(banc, lea, c => !ficheOuverte(c.corde)!.tiree)
    await jouer(banc, lea, { corde: un.rang }, p => solutionDe(p.corde))
    const avant = { page: await page(banc, lea), moi: await moi(banc, lea), ligne: ligneDuPuits(banc, id), comptes: comptesEnBase(banc, id) }
    assert.ok(avant.moi.solde > 0 && avant.ligne > 0, 'il y a quelque chose à relire')
    await banc.redemarrer()
    assert.deepEqual(await page(banc, lea), avant.page)
    assert.deepEqual(await moi(banc, lea), avant.moi)
    assert.equal(ligneDuPuits(banc, id), avant.ligne)
    assert.deepEqual(comptesEnBase(banc, id), avant.comptes)
  })
})

test('le rattrapage : sans sa ligne de comptes, un profil la retrouve à l’ouverture de sa page, une fois, sans rien repayer', async () => {
  await avecBanc(async banc => {
    const lea = await inscrireProfil(banc.url, 'lea', 'Léa', '🦊')
    const id = idDe(banc, 'lea')
    await jouer(banc, lea, { enigme: LOUP.id }, () => [...DETOUR, ...solutionDe(LOUP)])
    await jouer(banc, lea, { enigme: 'fontaine-5-3' }, () => solutionDe({ id: 'fontaine-5-3' }))
    const avant = { moi: await moi(banc, lea), ligne: ligneDuPuits(banc, id), comptes: comptesEnBase(banc, id) }
    assert.ok(avant.comptes && avant.ligne > 0)
    // Un profil d'avant le barème : il a ses énigmes faites, pas encore sa ligne de comptes.
    enBase(banc, db => db.prepare('DELETE FROM puits_comptes WHERE profile_id = ?').run(id))
    assert.equal(comptesEnBase(banc, id), null)
    await banc.redemarrer()
    await page(banc, lea)
    const refait = comptesEnBase(banc, id)
    assert.ok(refait, 'la ligne est revenue')
    for (const cle of ['resolues', 'trois', 'points', 'deux', 'ecrites'] as const) assert.deepEqual(refait[cle], avant.comptes[cle], cle)
    assert.equal(ligneDuPuits(banc, id), avant.ligne, 'son expérience est la même')
    assert.deepEqual(await moi(banc, lea), avant.moi, 'son solde aussi')
    // Une seconde ouverture ne change rien : rien ne se repaie.
    await page(banc, lea)
    assert.deepEqual(comptesEnBase(banc, id), refait)
    assert.equal(ligneDuPuits(banc, id), avant.ligne)
    assert.deepEqual(await moi(banc, lea), avant.moi)
  })
})

test('le rattrapage de l’atelier : ses énigmes écrites trouvées avant qu’il ne fasse descendre rendent leur palier, une fois — ni une apprise, ni celle d’une corde', async () => {
  await avecBanc(async banc => {
    const lea = await inscrireProfil(banc.url, 'lea', 'Léa', '🦊')
    const id = idDe(banc, 'lea')
    // Deux énigmes écrites trouvées à l'atelier, une troisième donnée au chat puis retapée, et une corde écrite résolue.
    const FONTAINE = { id: 'fontaine-5-3' }
    await jouer(banc, lea, { enigme: LOUP.id }, () => solutionDe(LOUP))
    await jouer(banc, lea, { enigme: FONTAINE.id }, () => solutionDe(FONTAINE))
    const retapee = FICHES_OUVERTES.find(f => !f.tiree && ![LOUP.id, FONTAINE.id].includes(f.id) && seRejoue({ id: f.id }))!
    const abandon = (await poster(banc, lea, '/api/puits/parties', { enigme: retapee.id })).corps as PartieDuPuits
    assert.equal((await poster(banc, lea, `/api/puits/parties/${abandon.id}/abandon`)).corps.issue, 'ensablee')
    assert.equal((await jouer(banc, lea, { enigme: retapee.id }, () => solutionDe({ id: retapee.id }))).fin.chute, 0)
    const corde = await uneCorde(banc, lea, c => !ficheOuverte(c.corde)!.tiree)
    const chute = (await jouer(banc, lea, { corde: corde.rang }, p => solutionDe(p.corde))).fin.chute as number
    assert.ok(chute > 0)
    const aujourdhui = { profondeur: (await page(banc, lea)).profondeur, ligne: ligneDuPuits(banc, id), moi: await moi(banc, lea) }
    assert.equal(aujourdhui.profondeur, 2 * CHUTE_DE_L_ATELIER + chute)
    assert.equal(comptesEnBase(banc, id).atelierCredite, true, 'rien à rattraper pour qui commence aujourd’hui : sa première fin le note')

    // Le même joueur, tel que la production le tenait avant le 5 décembre 2026 : ses énigmes de l'atelier n'ont pas fait
    // descendre, sa ligne d'expérience n'en sait rien, et rien ne dit qu'on l'a crédité.
    const rendus = 2 * CHUTE_DE_L_ATELIER
    enBase(banc, db => {
      db.prepare(`UPDATE puits_parties SET chute = 0 WHERE profile_id = ? AND origine = 'atelier'`).run(id)
      db.prepare('UPDATE puits_profils SET profondeur = ? WHERE profile_id = ?').run(chute, id)
      db.prepare(`UPDATE puits_comptes SET profondeur = ?, comptes = json_remove(comptes, '$.atelierCredite') WHERE profile_id = ?`).run(chute, id)
      db.prepare(`UPDATE profile_xp SET xp = xp - ? WHERE profile_id = ? AND soiree_id = '#puits'`).run(XP_PAR_PALIER_DU_PUITS * rendus, id)
    })
    await banc.redemarrer()

    // À sa première visite, ses deux énigmes trouvées lui rendent leur palier, et la page le dit — une fois.
    const rattrapee = await page(banc, lea)
    assert.deepEqual([rattrapee.rattrape, rattrapee.profondeur], [rendus, aujourdhui.profondeur])
    assert.equal(comptesEnBase(banc, id).atelierCredite, true)
    assert.equal(ligneDuPuits(banc, id), aujourdhui.ligne, 'sa ligne d’expérience compte ses paliers rendus')
    assert.deepEqual(await moi(banc, lea), aujourdhui.moi)
    const encore = await page(banc, lea)
    assert.deepEqual([encore.rattrape, encore.profondeur], [undefined, aujourdhui.profondeur], 'une seconde visite ne recrédite rien')
    // Au réveil non plus : le drapeau se relit avec ses comptes.
    await banc.redemarrer()
    const auReveil = await page(banc, lea)
    assert.deepEqual([auReveil.rattrape, auReveil.profondeur], [undefined, aujourdhui.profondeur])
    assert.equal(ligneDuPuits(banc, id), aujourdhui.ligne)
  })
})
