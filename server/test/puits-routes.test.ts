// Le puits du Sphinx par ses routes, sur un serveur jetable : scellé tant que
// personne ne tient ses douze maîtres, descellé pour tous par le premier qui
// les tient ; une partie jugée par le rejeu de ses gestes, jamais par la parole
// du téléphone ; et ce qu'un réseau qui bégaie, un coup refusé ou une charge
// mal formée ne doivent pas casser. Ses énigmes, une à une : `puits-enigmes.test.ts`.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import Database from 'better-sqlite3'
import { connexionAnimateur, demarrer, ecrire, inscrireProfil, type Banc } from './banc'
import { tenirLeLivrePourFini } from './puits-banc'
import { BRANCHES } from '../../shared/branches'
import { MOULES_OUVERTS, REGLES_DU_PUITS, ficheOuverte, type Corde } from '../../shared/puits/catalogue'
import { CHUTE_DE_L_ATELIER, alea, chuteDe, etoilesDe, parmi, rejouer, verifier, type Geste } from '../../shared/puits/socle'
import { TROP_DE_COUPS } from '../../shared/puits/dire'
import { GESTES_MAX } from '../../shared/puits/vues'
import { CONFETTIS_DES_ETOILES_DU_PUITS, XP_PAR_ETOILE_DU_PUITS, XP_PAR_PALIER_DU_PUITS } from '../../shared/puits/gains'
import { ProfileStore } from '../src/auth/profiles'
import type { EnigmeProposee, PageDuPuits, PartieDuPuits } from '../../shared/puits/vues'

// Le hasard ne décide de rien ici : l'Éclat tomberait une fois sur quarante, et ferait tomber un palier avec lui.
ProfileStore.tirageEclat = () => false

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
/** Des maîtres donnés à la main : une ligne de `sentier_acquis` au palier de maître suffit (`sentiersLus`). */
const maitres = (banc: Banc, profileId: string, n: number) =>
  enBase(banc, db => {
    const ligne = db.prepare('INSERT OR REPLACE INTO sentier_acquis (profile_id, branche, paliers, retenu_le) VALUES (?, ?, 13, 1)')
    for (const b of BRANCHES.slice(0, n)) ligne.run(profileId, b.key)
  })
/** Le QG ouvre la page à la main : ce que fait le propriétaire, hors production, pour l'essayer. */
const ouvrir = async (banc: Banc) => {
  const admin = await connexionAnimateur(banc.url)
  const r = await ecrire(banc.url, '/api/admin/maintenance/pages/puits', { etat: 'ouverte' }, admin, 'PUT')
  assert.equal(r.status, 200, 'le QG ouvre la page du puits')
}
/** Les gestes qui résolvent une énigme à livre ouvert, par le programme qui la vérifie. */
const solutionDe = (corde: Corde): Geste[] => {
  const f = ficheOuverte(corde)!
  return verifier(MOULES_OUVERTS[f.moule]!, f).solution!.map(coup => ({ coup }))
}

test('le puits naît scellé : la page le dit avec les maîtres qu’on tient, et ses portes sont fermées', async () => {
  const banc = await demarrer()
  try {
    const tom = await inscrireProfil(banc.url, 'tom', 'Tom', '🦊')
    maitres(banc, idDe(banc, 'tom'), 3)
    const page = await lire(banc, tom)
    assert.equal(page.status, 200)
    assert.deepEqual(page.corps, { fermee: 'bientot', maitres: 3, pour: 12 })
    const porte = await poster(banc, tom, '/api/puits/parties', { enigme: 'loup-chevre-chou' })
    assert.equal(porte.status, 423)
    // Sans profil, pas de puits (invariant 8).
    assert.equal((await lire(banc, '')).status, 401)
  } finally { await banc.close() }
})

test('le premier qui tient ses douze maîtres descelle le puits pour tous, et son nom y reste', async () => {
  const banc = await demarrer()
  try {
    const lea = await inscrireProfil(banc.url, 'lea', 'Léa', '🦊')
    const tom = await inscrireProfil(banc.url, 'tom', 'Tom', '🐻')
    maitres(banc, idDe(banc, 'lea'), 11)
    assert.equal((await lire(banc, lea)).corps.fermee, 'bientot', 'onze maîtres ne suffisent pas')
    maitres(banc, idDe(banc, 'lea'), 12)
    // Son accueil suffit : ses sentiers y sont lus de toute façon.
    assert.equal((await lire(banc, lea, '/api/joueur/moi?accueil')).status, 200)
    const chezTom = await lire(banc, tom)
    assert.equal(chezTom.corps.fermee, undefined, 'le puits est ouvert pour Tom, qui n’a aucun maître')
    assert.equal(chezTom.corps.ouvertPar.nom, 'Léa')
    assert.equal(chezTom.corps.cordes.length, 3)
    // Un second aux douze maîtres n'efface pas le nom du premier.
    maitres(banc, idDe(banc, 'tom'), 12)
    await lire(banc, tom, '/api/joueur/moi?accueil')
    assert.equal((await lire(banc, tom)).corps.ouvertPar.nom, 'Léa')
  } finally { await banc.close() }
})

test('un testeur de la page y entre avant tout le monde, sans un seul maître', async () => {
  const banc = await demarrer()
  try {
    const admin = await connexionAnimateur(banc.url)
    const lea = await inscrireProfil(banc.url, 'lea', 'Léa', '🦊')
    const tom = await inscrireProfil(banc.url, 'tom', 'Tom', '🐻')
    const r = await ecrire(banc.url, `/api/admin/maintenance/pages/puits/testeurs/${idDe(banc, 'lea')}`, {}, admin, 'PUT')
    assert.equal(r.status, 200)
    assert.equal((await lire(banc, lea)).corps.cordes.length, 3)
    assert.equal((await lire(banc, tom)).corps.fermee, 'bientot')
  } finally { await banc.close() }
})

test('une partie de l’atelier : les gestes rejoués par le serveur la disent gagnée, trois étoiles — et un palier, la première fois qu’on la trouve', async () => {
  const banc = await demarrer()
  try {
    await ouvrir(banc)
    const lea = await inscrireProfil(banc.url, 'lea', 'Léa', '🦊')
    const debut = await poster(banc, lea, '/api/puits/parties', { enigme: 'loup-chevre-chou' })
    assert.equal(debut.status, 200)
    const partie = debut.corps as PartieDuPuits
    // Jamais faite : la partie dit qu'elle ferait descendre d'un palier (le 5 décembre 2026).
    assert.deepEqual([partie.enigme, partie.origine, partie.chute, partie.gestes], ['loup-chevre-chou', 'atelier', CHUTE_DE_L_ATELIER, []])
    const gestes = solutionDe({ id: 'loup-chevre-chou' })
    // En deux envois : le second repart de ce que le serveur tient.
    const un = await poster(banc, lea, `/api/puits/parties/${partie.id}/gestes`, { depuis: 0, gestes: gestes.slice(0, 3) })
    assert.deepEqual(un.corps, { gestes: 3 })
    // La page liste l'énigme laissée en route, le nombre de ses gestes dedans.
    const enRoute = (await lire(banc, lea)).corps as PageDuPuits
    assert.equal(enRoute.enRoute.length, 1)
    assert.equal(enRoute.enRoute[0]?.partie, partie.id)
    assert.equal(enRoute.enRoute[0]?.gestes, 3)
    // Et la rouvrir rend la partie telle qu'elle en était, ses gestes dedans.
    const rouverte = (await poster(banc, lea, '/api/puits/parties', { partie: partie.id })).corps as PartieDuPuits
    assert.equal(rouverte.id, partie.id)
    assert.equal(rouverte.gestes.length, 3)
    // Le réseau bégaie : les trois premiers reviennent avec les suivants, et rien ne se compte deux fois.
    const deux = await poster(banc, lea, `/api/puits/parties/${partie.id}/gestes`, { depuis: 0, gestes })
    assert.equal(deux.corps.gestes, gestes.length)
    // Une énigme écrite jamais faite paie ses trois étoiles, et son palier : le barème du puits, pas un chiffre écrit ici.
    const niveau = ficheOuverte({ id: 'loup-chevre-chou' })!.niveau
    assert.deepEqual(deux.corps.fin, {
      issue: 'gagnee',
      etoiles: 3,
      chute: CHUTE_DE_L_ATELIER,
      profondeur: CHUTE_DE_L_ATELIER,
      gains: { xp: XP_PAR_ETOILE_DU_PUITS * niveau * 3 + XP_PAR_PALIER_DU_PUITS * CHUTE_DE_L_ATELIER, confettis: CONFETTIS_DES_ETOILES_DU_PUITS[3] },
    })
    const apres = (await lire(banc, lea)).corps as PageDuPuits
    assert.deepEqual(apres.faites['loup-chevre-chou'], { e: 'or', etoiles: 3 })
    assert.deepEqual(apres.enRoute, [])
    assert.equal(apres.profondeur, CHUTE_DE_L_ATELIER)
    // Finie, elle ne prend plus de gestes.
    assert.equal((await poster(banc, lea, `/api/puits/parties/${partie.id}/gestes`, { depuis: 0, gestes })).status, 409)
    // Rejouée, elle ne promet plus rien et ne fait plus descendre : son palier est pris.
    const encore = (await poster(banc, lea, '/api/puits/parties', { enigme: 'loup-chevre-chou' })).corps as PartieDuPuits
    assert.equal(encore.chute, 0)
    const rejouee = (await poster(banc, lea, `/api/puits/parties/${encore.id}/gestes`, { depuis: 0, gestes })).corps.fin
    assert.deepEqual([rejouee.issue, rejouee.chute, rejouee.profondeur], ['gagnee', 0, CHUTE_DE_L_ATELIER])
  } finally { await banc.close() }
})

test('une corde du puits fait descendre de sa chute, et le palier d’après a d’autres cordes', async () => {
  const banc = await demarrer()
  try {
    await ouvrir(banc)
    const lea = await inscrireProfil(banc.url, 'lea', 'Léa', '🦊')
    // Une corde dont le programme sait rejouer la solution : un duel n'en a pas, il se gagne contre le Sphinx. Les cordes
    // se tirent du profil, neuf à chaque banc — on en demande d'autres jusqu'à en avoir une, jamais un nombre fixe de fois.
    let page = (await lire(banc, lea)).corps as PageDuPuits
    assert.equal(page.profondeur, 0)
    // Une corde à secret (le serveur seul la connaît) ne se rejoue pas d'ici : il en faut une à livre ouvert.
    const seRejoue = (c: EnigmeProposee) => !!MOULES_OUVERTS[c.moule] && !!ficheOuverte(c.corde) && !!verifier(MOULES_OUVERTS[c.moule]!, ficheOuverte(c.corde)!).solution
    for (let essais = 0; !page.cordes.some(seRejoue); essais++) {
      assert.ok(essais < 50, 'aucune corde à rejouer en cinquante tirages')
      await poster(banc, lea, '/api/puits/cordes', {})
      page = (await lire(banc, lea)).corps as PageDuPuits
    }
    const rang = page.cordes.findIndex(seRejoue)
    const corde = page.cordes[rang] as EnigmeProposee
    const partie = (await poster(banc, lea, '/api/puits/parties', { corde: rang })).corps as PartieDuPuits
    assert.deepEqual([partie.enigme, partie.origine], [corde.enigme, 'puits'])
    const gestes = solutionDe(partie.corde)
    const fin = (await poster(banc, lea, `/api/puits/parties/${partie.id}/gestes`, { depuis: 0, gestes })).corps.fin
    // Une corde écrite paie ses étoiles et sa chute ; une corde tirée, sa chute seule (`gains.test` : le barème en détail).
    const tiree = !!ficheOuverte(partie.corde)!.tiree
    const chute = chuteDe(corde.niveau, 0)
    const paye = { xp: (tiree ? 0 : XP_PAR_ETOILE_DU_PUITS * corde.niveau * 3) + XP_PAR_PALIER_DU_PUITS * chute, confettis: tiree ? 0 : CONFETTIS_DES_ETOILES_DU_PUITS[3] }
    assert.deepEqual(fin, { issue: 'gagnee', etoiles: 3, chute, profondeur: chute, gains: paye })
    const apres = (await lire(banc, lea)).corps as PageDuPuits
    assert.equal(apres.profondeur, chute)
    assert.notDeepEqual(apres.cordes.map(c => c.enigme), page.cordes.map(c => c.enigme))
    // L'accueil le dit de mémoire, sans relire la base.
    assert.equal((await lire(banc, lea, '/api/joueur/moi?accueil')).corps.profile.puits?.profondeur, chute)
  } finally { await banc.close() }
})

test('un coup que la règle refuse arrête la liste là, et la partie continue', async () => {
  const banc = await demarrer()
  try {
    await ouvrir(banc)
    const lea = await inscrireProfil(banc.url, 'lea', 'Léa', '🦊')
    const partie = (await poster(banc, lea, '/api/puits/parties', { enigme: 'loup-chevre-chou' })).corps as PartieDuPuits
    const r = await poster(banc, lea, `/api/puits/parties/${partie.id}/gestes`, {
      depuis: 0,
      gestes: [{ coup: { traverse: ['homme', 'chevre'] } }, { coup: { traverse: ['loup'] } }, { coup: { traverse: ['homme'] } }],
    })
    assert.equal(r.status, 200)
    // Le loup ne sait pas mener la barque : le premier geste est gardé, pas les suivants.
    assert.deepEqual(r.corps, { gestes: 1, refus: 'La barque est sur l’autre rive.' })
    // Le téléphone a pris de l'avance : le serveur lui dit où il en est, sans rien garder.
    assert.deepEqual((await poster(banc, lea, `/api/puits/parties/${partie.id}/gestes`, { depuis: 5, gestes: [{ coup: { traverse: ['homme'] } }] })).corps, { gestes: 1 })
  } finally { await banc.close() }
})

test('« Annuler » et un pas soufflé passent par le serveur : le détour annulé ne coûte rien, d’un chemin comme d’une pose, le pas soufflé la troisième étoile', async () => {
  const banc = await demarrer()
  try {
    await ouvrir(banc)
    const lea = await inscrireProfil(banc.url, 'lea', 'Léa', '🦊')
    const solution = solutionDe({ id: 'loup-chevre-chou' })
    // Un détour, annulé, puis la solution : trois étoiles, comme sans détour.
    const une = (await poster(banc, lea, '/api/puits/parties', { enigme: 'loup-chevre-chou' })).corps as PartieDuPuits
    const detour = await poster(banc, lea, `/api/puits/parties/${une.id}/gestes`, { depuis: 0, gestes: [solution[0], solution[1], { annule: true }, ...solution.slice(1)] })
    assert.equal(detour.status, 200)
    assert.equal(detour.corps.fin?.issue, 'gagnee')
    assert.equal(detour.corps.fin?.etoiles, 3)
    // Une pose aussi, depuis la tablée du 30 novembre 2026 : une reine posée puis reprise, la solution, trois étoiles.
    const pose = solutionDe({ id: 'cinq-reines' })
    const reines = (await poster(banc, lea, '/api/puits/parties', { enigme: 'cinq-reines' })).corps as PartieDuPuits
    const reprise = await poster(banc, lea, `/api/puits/parties/${reines.id}/gestes`, { depuis: 0, gestes: [pose[0], { annule: true }, ...pose] })
    assert.equal(reprise.status, 200)
    assert.deepEqual([reprise.corps.fin?.issue, reprise.corps.fin?.etoiles], ['gagnee', 3])
    // Rien à annuler : un refus, et la liste s'arrête là.
    const autre = (await poster(banc, lea, '/api/puits/parties', { enigme: 'fontaine-5-3' })).corps as PartieDuPuits
    assert.deepEqual((await poster(banc, lea, `/api/puits/parties/${autre.id}/gestes`, { depuis: 0, gestes: [{ annule: true }] })).corps, { gestes: 0, refus: 'Il n’y a rien à annuler.' })
    // Un pas soufflé, le reste joué : la plus belle façon n'est plus à elle — deux étoiles, que le barème paie comme telles.
    const coups = verifier(MOULES_OUVERTS.cruches!, ficheOuverte({ id: 'fontaine-5-3' })!).solution!
    const soufflee: Geste[] = coups.map((coup, i) => (i === 0 ? { coup, indice: true } : { coup }))
    const fin = await poster(banc, lea, `/api/puits/parties/${autre.id}/gestes`, { depuis: 0, gestes: soufflee })
    assert.equal(fin.corps.fin?.issue, 'gagnee')
    assert.equal(fin.corps.fin?.etoiles, 2)
    assert.deepEqual(((await lire(banc, lea)).corps as PageDuPuits).faites['fontaine-5-3'], { e: 'or', etoiles: 2 })
    // Un champ de plus dans un geste ne passe pas au journal : le serveur recopie ce qu'il connaît.
    const ligne = enBase(banc, db => db.prepare('SELECT gestes FROM puits_parties WHERE id = ?').get(autre.id) as { gestes: string })
    assert.deepEqual(JSON.parse(ligne.gestes)[0], { coup: coups[0], indice: true })
  } finally { await banc.close() }
})

test('la langue au chat ensable l’énigme, change les cordes du puits, et ne reprend jamais son or', async () => {
  const banc = await demarrer()
  try {
    await ouvrir(banc)
    const lea = await inscrireProfil(banc.url, 'lea', 'Léa', '🦊')
    const avant = (await lire(banc, lea)).corps as PageDuPuits
    const partie = (await poster(banc, lea, '/api/puits/parties', { corde: 1 })).corps as PartieDuPuits
    const fin = await poster(banc, lea, `/api/puits/parties/${partie.id}/abandon`)
    // Une corde à secret se révèle en s'ensablant (`revele`) : on ne compare que ce que le barème dit, jamais ce qui se révèle.
    assert.deepEqual([fin.corps.issue, fin.corps.chute, fin.corps.profondeur, fin.corps.gains], ['ensablee', 0, 0, undefined])
    const apres = (await lire(banc, lea)).corps as PageDuPuits
    assert.notDeepEqual(apres.cordes.map(c => c.enigme), avant.cordes.map(c => c.enigme), 'ses cordes se retirent')
    // Une énigme écrite — sa corde porte son nom, à livre ouvert comme à secret — s'ensable ; une énigme tirée ne se retient
    // pas. `ficheOuverte` ne connaît pas les énigmes à secret : lue par elle, une corde à secret levait ici une fois sur six.
    if ('id' in partie.corde) assert.deepEqual(apres.faites[partie.enigme], { e: 'sable' })
    // Résolue puis abandonnée à l'atelier : son or reste. Jamais celle de la corde ensablée juste avant — une fois sur dix-huit,
    // la corde du milieu tombait sur elle, et résolue après le sable, sa note se figeait à zéro (`apresUnePartie`).
    const ecrite = partie.enigme === 'fontaine-5-3' ? 'loup-chevre-chou' : 'fontaine-5-3'
    const or = (await poster(banc, lea, '/api/puits/parties', { enigme: ecrite })).corps as PartieDuPuits
    await poster(banc, lea, `/api/puits/parties/${or.id}/gestes`, { depuis: 0, gestes: solutionDe({ id: ecrite }) })
    const encore = (await poster(banc, lea, '/api/puits/parties', { enigme: ecrite })).corps as PartieDuPuits
    await poster(banc, lea, `/api/puits/parties/${encore.id}/abandon`)
    assert.deepEqual(((await lire(banc, lea)).corps as PageDuPuits).faites[ecrite], { e: 'or', etoiles: 3, gel: 3 }, 'laissée après son or, elle garde ses étoiles et fige sa note')
    // « D'autres cordes » les retire aussi, sans rien coûter.
    const autres = await poster(banc, lea, '/api/puits/cordes')
    assert.equal(autres.corps.cordes.length, 3)
  } finally { await banc.close() }
})

test('une charge mal formée est un refus, la partie d’un autre aussi, et une énigme tirée se joue comme une écrite', async () => {
  const banc = await demarrer()
  try {
    await ouvrir(banc)
    const lea = await inscrireProfil(banc.url, 'lea', 'Léa', '🦊')
    const tom = await inscrireProfil(banc.url, 'tom', 'Tom', '🐻')
    assert.equal((await poster(banc, lea, '/api/puits/parties', { enigme: 'inconnue' })).status, 404)
    assert.equal((await poster(banc, lea, '/api/puits/parties', 'x')).status, 404)
    // Le Sphinx n'invente à l'atelier que dans un genre au Livre fini (le verrou du 5 décembre 2026, plus bas).
    tenirLeLivrePourFini(banc, 'lea', 'cruches')
    const avant = ((await lire(banc, lea)).corps as PageDuPuits).faites
    const partie = (await poster(banc, lea, '/api/puits/parties', { moule: 'cruches', niveau: 2 })).corps as PartieDuPuits
    assert.ok('graine' in partie.corde && partie.corde.niveau === 2, 'une énigme tirée garde sa graine')
    for (const corps of [{}, { depuis: 0 }, { depuis: 0, gestes: 'x' }, { depuis: -1, gestes: [] }, { depuis: 0, gestes: [3] }, { depuis: 0, gestes: [{ autre: 1 }] }]) {
      assert.equal((await poster(banc, lea, `/api/puits/parties/${partie.id}/gestes`, corps)).status, 400, JSON.stringify(corps))
    }
    // Un coup sans queue ni tête est un refus de la règle, pas une exception.
    assert.equal((await poster(banc, lea, `/api/puits/parties/${partie.id}/gestes`, { depuis: 0, gestes: [{ coup: 7 }] })).corps.gestes, 0)
    assert.equal((await poster(banc, tom, `/api/puits/parties/${partie.id}/gestes`, { depuis: 0, gestes: [] })).status, 409)
    const fin = (await poster(banc, lea, `/api/puits/parties/${partie.id}/gestes`, { depuis: 0, gestes: solutionDe(partie.corde) })).corps.fin
    assert.equal(fin.issue, 'gagnee')
    // Une énigme tirée ne se retient pas : il y en a sans fin.
    assert.deepEqual(((await lire(banc, lea)).corps as PageDuPuits).faites, avant)
  } finally { await banc.close() }
})

test('à l’atelier, le Sphinx n’invente dans un genre qu’une fois son Livre fini — appris compris —, et la fin de sa dernière énigme le dit', async () => {
  // Le souhait du propriétaire, le 5 décembre 2026 : « que d'abord les gens finissent toutes les énigmes dans l'original
  // avant de pouvoir inventer », « verrou par genre, c'est bien » — et une énigme apprise (résolue après la langue au
  // chat) finit son genre comme une trouvée (« Option A »).
  const banc = await demarrer()
  try {
    await ouvrir(banc)
    const lea = await inscrireProfil(banc.url, 'lea', 'Léa', '🦊')
    const inventer = (moule: string) => poster(banc, lea, '/api/puits/parties', { moule, niveau: 1 })
    const resoudre = async (enigme: string) => {
      const p = (await poster(banc, lea, '/api/puits/parties', { enigme })).corps as PartieDuPuits
      return (await poster(banc, lea, `/api/puits/parties/${p.id}/gestes`, { depuis: 0, gestes: solutionDe(p.corde) })).corps.fin
    }
    const ecrites = ((await lire(banc, lea)).corps as PageDuPuits).atelier.filter(e => e.moule === 'cruches').map(e => e.enigme)
    assert.ok(ecrites.length >= 2, 'le genre a plusieurs énigmes écrites')
    const [premiere, ...autres] = ecrites as [string, ...string[]]

    // Rien de résolu : fermé, en disant quoi faire — et aucune partie ne s'écrit.
    const ferme = await inventer('cruches')
    assert.equal(ferme.status, 409)
    assert.equal(ferme.corps.error, 'Finis d’abord mes énigmes écrites de ce genre : elles sont au Livre')
    // La quatrième corde non plus : aucun genre fini, elle n'existe pas — ni sur la page, ni par sa route.
    assert.equal(((await lire(banc, lea)).corps as PageDuPuits).inventee, null)
    assert.equal((await poster(banc, lea, '/api/puits/parties', { invente: true })).status, 409)
    assert.equal(enBase(banc, db => (db.prepare('SELECT COUNT(*) AS n FROM puits_parties').get() as { n: number }).n), 0)

    // La première laissée à la langue au chat, les autres trouvées : une ensablée reste à retenter, le genre n'est pas fini.
    const laissee = (await poster(banc, lea, '/api/puits/parties', { enigme: premiere })).corps as PartieDuPuits
    await poster(banc, lea, `/api/puits/parties/${laissee.id}/abandon`)
    for (const enigme of autres) assert.equal((await resoudre(enigme)).genreFini, undefined, `${enigme} ne finit pas le genre`)
    assert.equal((await inventer('cruches')).status, 409, 'une ensablée reste à retenter')

    // Rejouée après sa solution vue, elle est apprise : elle finit le genre, la fin le dit, et le Sphinx y invente.
    const fin = await resoudre(premiere)
    assert.equal(fin.issue, 'gagnee')
    assert.equal(fin.genreFini, true)
    assert.deepEqual(((await lire(banc, lea)).corps as PageDuPuits).faites[premiere], { e: 'or', etoiles: 3, gel: 0 })
    const ouverte = await inventer('cruches')
    assert.equal(ouverte.status, 200, JSON.stringify(ouverte.corps))
    assert.ok('graine' in (ouverte.corps as PartieDuPuits).corde)
    // Dit une fois : rejouer une énigme du genre fini ne le redit pas.
    assert.equal((await resoudre(premiere)).genreFini, undefined)
    // Genre par genre : un autre reste fermé.
    assert.equal((await inventer('lampes')).status, 409)
    // La quatrième corde suit le même verrou (son choix du même soir) : elle n'invente que dans un genre fini — ici le
    // seul, les cruches.
    const quatrieme = await poster(banc, lea, '/api/puits/parties', { invente: true })
    assert.equal(quatrieme.status, 200, JSON.stringify(quatrieme.corps))
    assert.equal(((quatrieme.corps as PartieDuPuits).corde as { moule: string }).moule, 'cruches')
  } finally { await banc.close() }
})

test('la borne des gestes ne compte que l’essai en cours : une énigme résolue passe toujours, « Du début » repart vraiment, et une partie tassée se reprend', async () => {
  // Le retour d'un joueur, le 5 décembre 2026 : sa grille du jour et de la nuit résolue, le Sphinx répondait « Trop de
  // coups pour une seule énigme : recommence-la » — et recommencée, puis résolue de nouveau, la même phrase. La borne
  // comptait toute la partie, « Du début » n'était qu'un geste de plus dans la liste : rien n'en sortait plus.
  const banc = await demarrer()
  try {
    await ouvrir(banc)
    const lea = await inscrireProfil(banc.url, 'lea', 'Léa', '🦊')
    tenirLeLivrePourFini(banc, 'lea', 'astres')
    const envoyer = (partie: string, depuis: number, gestes: Geste[]) => poster(banc, lea, `/api/puits/parties/${partie}/gestes`, { depuis, gestes })
    const gardes = (partie: string): Geste[] => enBase(banc, db => JSON.parse((db.prepare('SELECT gestes FROM puits_parties WHERE id = ?').get(partie) as { gestes: string }).gestes))
    // Un joueur qui cherche : il pose et ôte le même astre, sans jamais finir.
    const cherche = (c: number, n: number): Geste[] => Array.from({ length: n }, (_, i) => ({ coup: { case: c, met: i % 2 ? '.' : 'S' } }))
    /** Une grille tirée, et son essai mené à dix gestes de la borne : sa solution en demande davantage. */
    const presquePleine = async () => {
      const partie = (await poster(banc, lea, '/api/puits/parties', { moule: 'astres', niveau: 3 })).corps as PartieDuPuits
      const solution = solutionDe(partie.corde)
      assert.ok(solution.length > 10, 'la solution dépasse ce qu’il reste avant la borne')
      const c = (solution[0] as { coup: { case: number } }).coup.case
      assert.equal((await envoyer(partie.id, 0, cherche(c, GESTES_MAX - 10))).corps.gestes, GESTES_MAX - 10)
      return { id: partie.id, solution, c }
    }

    // Résolue au-delà de la borne, d'un seul essai : elle finit, sa liste ne grandira plus — jamais refusée pour sa longueur.
    const a = await presquePleine()
    const finA = await envoyer(a.id, GESTES_MAX - 10, a.solution)
    assert.equal(finA.status, 200, JSON.stringify(finA.corps))
    assert.equal(finA.corps.fin?.issue, 'gagnee')
    assert.equal(finA.corps.fin.etoiles, 3, 'une pose jamais recommencée garde ses trois étoiles')

    // Un essai trop long à lui seul, et pas résolu : refusé, en disant quoi faire — et rien n'en est gardé.
    const b = await presquePleine()
    const trop = await envoyer(b.id, GESTES_MAX - 10, cherche(b.c, 20))
    assert.equal(trop.status, 400)
    assert.equal(trop.corps.error, TROP_DE_COUPS)
    assert.equal(gardes(b.id).length, GESTES_MAX - 10)
    // « Du début » repart vraiment : ce qui le précède se tasse en un report, et les rangs se comptent toujours depuis
    // le départ de la partie — le téléphone, lui, garde sa liste entière.
    const apres = await envoyer(b.id, GESTES_MAX - 10, [{ recommence: true }, ...cherche(b.c, 20)])
    assert.equal(apres.status, 200, JSON.stringify(apres.corps))
    assert.equal(apres.corps.gestes, GESTES_MAX + 11)
    const tasses = gardes(b.id)
    assert.deepEqual(tasses[0], { report: { avant: GESTES_MAX - 9, tours: 1, defaites: 0, indices: 0 } })
    assert.equal(tasses.length, 21, 'le report, puis l’essai en cours')
    // Rouverte — sur un autre téléphone —, elle arrive tassée, et la page dit toujours ses coups depuis le départ.
    const reprise = (await poster(banc, lea, '/api/puits/parties', { partie: b.id })).corps as PartieDuPuits
    assert.deepEqual(reprise.gestes, tasses)
    assert.equal(((await lire(banc, lea)).corps as PageDuPuits).enRoute.find(e => e.partie === b.id)?.gestes, GESTES_MAX + 11)
    // Un réseau qui bégaie renvoie ce qui est déjà tenu : rien ne change ; un téléphone en avance apprend où en est le serveur.
    assert.equal((await envoyer(b.id, GESTES_MAX - 10, [{ recommence: true }, ...cherche(b.c, 20)])).corps.gestes, GESTES_MAX + 11)
    assert.deepEqual(gardes(b.id), tasses)
    assert.deepEqual((await envoyer(b.id, GESTES_MAX + 50, [])).corps, { gestes: GESTES_MAX + 11 })
    // Résolue : le report se souvient qu'elle a été recommencée — une pose y laisse sa troisième étoile.
    const finB = await envoyer(b.id, GESTES_MAX + 11, b.solution)
    assert.equal(finB.corps.fin?.issue, 'gagnee')
    assert.equal(finB.corps.fin.etoiles, 2)

    // Un report ne vient jamais d'un téléphone : il effacerait ses « Du début » et ses pas soufflés.
    const c = (await poster(banc, lea, '/api/puits/parties', { moule: 'astres', niveau: 1 })).corps as PartieDuPuits
    assert.equal((await poster(banc, lea, `/api/puits/parties/${c.id}/gestes`, { depuis: 0, gestes: [{ report: { avant: 5, tours: 0, defaites: 0, indices: 0 } }] })).status, 400)
  } finally { await banc.close() }
})

test('une partie garde les règles de son départ : sa page les dit, sa corde les porte, et le serveur rejoue un duel comme le téléphone l’a joué', async () => {
  // Le 5 décembre 2026 : le Sphinx d'un duel peut se tromper. Une règle qui change ce qu'un rejeu conclut se lit de la
  // corde de la partie — changée en place, une partie en route, ou celle d'une page ouverte avant la mise en ligne, ne
  // se rejouait plus comme le téléphone l'avait jouée.
  const banc = await demarrer()
  try {
    await ouvrir(banc)
    const lea = await inscrireProfil(banc.url, 'lea', 'Léa', '🦊')
    tenirLeLivrePourFini(banc, 'lea', 'tablette', 'cruches')
    const commencer = async (demande: object) => (await poster(banc, lea, '/api/puits/parties', demande)).corps as PartieDuPuits
    // Une page d'avant ne dit pas ses règles : sa partie garde celles d'avant — et les garde, rouverte par une page d'aujourd'hui.
    const avant = await commencer({ enigme: 'dalles-6' })
    assert.deepEqual(avant.corde, { id: 'dalles-6' })
    assert.equal(ficheOuverte(avant.corde)!.faillible, undefined)
    const rouverte = await commencer({ enigme: 'dalles-6', regles: REGLES_DU_PUITS })
    assert.equal(rouverte.id, avant.id)
    assert.deepEqual(rouverte.corde, { id: 'dalles-6' })
    // Une page d'aujourd'hui : ses règles dans la corde, écrite ou tirée, en base comme au téléphone — bornées à celles
    // que le serveur sait jouer, et ignorées si elles ne se lisent pas.
    const neuve = await commencer({ enigme: 'cailloux-7', regles: REGLES_DU_PUITS })
    assert.deepEqual(neuve.corde, { id: 'cailloux-7', regles: REGLES_DU_PUITS })
    assert.equal(enBase(banc, db => JSON.parse((db.prepare('SELECT corde FROM puits_parties WHERE id = ?').get(neuve.id) as { corde: string }).corde).regles), REGLES_DU_PUITS)
    assert.deepEqual((await commencer({ partie: neuve.id })).corde, neuve.corde, 'reprise, elle les porte encore')
    assert.equal((await commencer({ moule: 'tablette', niveau: 1, regles: 99 })).corde.regles, REGLES_DU_PUITS)
    for (const regles of ['2', 1, 2.5]) assert.equal((await commencer({ moule: 'cruches', niveau: 1, regles })).corde.regles, undefined, JSON.stringify(regles))

    // Le téléphone joue ce duel sous ses règles — un Sphinx qui peut se tromper —, au hasard, jusqu'à le battre ; le
    // serveur, qui rejoue les mêmes gestes sous les règles de la corde, conclut pareil.
    const f = ficheOuverte(neuve.corde)!
    const m = MOULES_OUVERTS[f.moule]!
    assert.equal(f.faillible, true)
    const hasard = alea(2026)
    let gestes: Geste[] = []
    for (let n = 0; n < 500; n++) {
      const r = rejouer(m, f, neuve.graine, gestes)
      if (r.fin && 'gagne' in r.fin) break
      gestes = [...gestes, { coup: parmi(hasard, m.coups!(f, r.etat)) }]
    }
    const auTelephone = rejouer(m, f, neuve.graine, gestes)
    assert.deepEqual(auTelephone.fin, { gagne: true }, 'un joueur au hasard finit par battre un Sphinx faillible')
    const fin = await poster(banc, lea, `/api/puits/parties/${neuve.id}/gestes`, { depuis: 0, gestes })
    assert.equal(fin.corps.refus, undefined)
    assert.equal(fin.corps.gestes, gestes.length)
    assert.equal(fin.corps.fin?.issue, 'gagnee')
    assert.equal(fin.corps.fin.etoiles, etoilesDe(m, f, verifier(m, f), auTelephone))
  } finally { await banc.close() }
})

test('un serveur sans puits n’en a ni route, ni rangée sur l’accueil', async () => {
  // La production jusqu'au 1er décembre 2026 (`PUITS_EN_PRODUCTION` faux) : la porte de déploiement, que le banc ferme.
  const banc = await demarrer({ online: true, appEnv: 'production', puits: false })
  try {
    const lea = await inscrireProfil(banc.url, 'lea', 'Léa', '🦊')
    assert.equal((await lire(banc, lea)).status, 404)
    assert.equal((await lire(banc, lea, '/api/joueur/moi?accueil')).corps.profile.puits, undefined)
  } finally { await banc.close() }
})

test('en production, le puits naît scellé, et le premier qui y tient ses douze maîtres le descelle pour tous, à son accueil', async () => {
  // Le 1er décembre 2026 : Ben tenait ses douze maîtres en production, et rien ne s'était passé — le puits n'y existait
  // pas. Il y existe : un joueur qui les tient déjà le descelle à son accueil suivant, et tous le lisent.
  const banc = await demarrer({ online: true, appEnv: 'production' })
  try {
    const ben = await inscrireProfil(banc.url, 'ben', 'Ben', '🦉')
    const tom = await inscrireProfil(banc.url, 'tom', 'Tom', '🐻')
    assert.deepEqual((await lire(banc, tom)).corps, { fermee: 'bientot', maitres: 0, pour: 12 }, 'scellé, comme partout')
    maitres(banc, idDe(banc, 'ben'), 12)
    const accueil = (await lire(banc, ben, '/api/joueur/moi?accueil')).corps
    assert.ok((accueil.profile.annonces ?? []).some((a: { sorte: string; toi?: boolean }) => a.sorte === 'puits' && a.toi), 'Ben lit qu’il vient de le desceller')
    const page = await lire(banc, tom)
    assert.equal(page.status, 200)
    assert.equal(page.corps.fermee, undefined, 'descellé pour tous')
    const chezTom = ((await lire(banc, tom, '/api/joueur/moi?accueil')).corps.profile.annonces ?? []).find((a: { sorte: string }) => a.sorte === 'puits')
    assert.equal(chezTom?.par, 'Ben', 'Tom lit qui l’a descellé')
  } finally { await banc.close() }
})

test('un profil supprimé emporte ses parties et son résumé', async () => {
  const banc = await demarrer()
  try {
    await ouvrir(banc)
    const lea = await inscrireProfil(banc.url, 'lea', 'Léa', '🦊')
    const id = idDe(banc, 'lea')
    const partie = (await poster(banc, lea, '/api/puits/parties', { enigme: 'fontaine-5-3' })).corps as PartieDuPuits
    await poster(banc, lea, `/api/puits/parties/${partie.id}/gestes`, { depuis: 0, gestes: solutionDe({ id: 'fontaine-5-3' }) })
    const lignes = () => enBase(banc, db => ['puits_parties', 'puits_profils'].map(t => (db.prepare(`SELECT COUNT(*) AS n FROM ${t} WHERE profile_id = ?`).get(id) as { n: number }).n))
    assert.deepEqual(lignes(), [1, 1])
    const admin = await connexionAnimateur(banc.url)
    const r = await ecrire(banc.url, `/api/admin/profils/${id}`, {}, admin, 'DELETE')
    assert.ok(r.status < 300, `la suppression répond ${r.status}`)
    assert.deepEqual(lignes(), [0, 0])
  } finally { await banc.close() }
})
