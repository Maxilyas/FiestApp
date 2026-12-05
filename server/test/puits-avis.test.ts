// Ce que le joueur dit d'une énigme du puits (les deux souhaits du propriétaire du 29 novembre 2026), par les vraies
// routes, sur un serveur jetable : « Ma réponse était juste ? » — une réponse que le Sphinx a refusée, lue dans les
// gestes de la partie, jamais sur la parole du téléphone, contestée une fois, dix par jour, relue au QG derrière un
// geste qui compte la devinette pour vue, puis acceptée pour les parties à venir ou refusée — et le pouce de la fin,
// une voix par énigme écrite, par genre pour une inventée.
//
// Le propriétaire joue aussi : aucun message d'assertion ne cite une réponse — un rang, une famille, un niveau au plus.
// Les réponses refusées des épreuves sont inventées (« zzz… ») : jamais justes, et faciles à chercher dans ce qui part.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import Database from 'better-sqlite3'
import { connexionAnimateur, demarrer, ecrire, inscrireProfil, type Banc } from './banc'
import { tenirLeLivrePourFini } from './puits-banc'
import { normaliser } from '../src/core/sphinx'
import { nomAuTelephone } from '../src/core/puits'
import { cleDUneReponse, DEVINETTES, type FicheDeDevinette } from '../src/core/secretsDuPuits/devinette'
import { ProfileStore } from '../src/auth/profiles'
import { FICHES_OUVERTES, MOULES_OUVERTS, ficheOuverte, type Corde } from '../../shared/puits/catalogue'
import { FICHES_A_SECRET } from '../src/core/secretsDuPuits'
import { verifier, type Geste } from '../../shared/puits/socle'
import { CONTESTATIONS_PAR_JOUR, type PageDuPuits, type PartieDuPuits } from '../../shared/puits/vues'
import type { PuitsAuQg, ReponsesContesteesAuQg } from '../../shared/qgPuits'
import { lesChosesATraiter, type VueDEnsemble } from '../../shared/qg'

// Le hasard ne décide de rien ici : l'Éclat tomberait une fois sur quarante.
ProfileStore.tirageEclat = () => false

type Reponse = { status: number; corps: any; texte: string }
const lu = async (r: Response): Promise<Reponse> => {
  const texte = await r.text()
  return { status: r.status, corps: texte ? JSON.parse(texte) : null, texte }
}
const lire = (banc: Banc, cookie: string, chemin: string) => fetch(`${banc.url}${chemin}`, { headers: { Cookie: cookie } }).then(lu)
const poster = (banc: Banc, cookie: string, chemin: string, corps: unknown = {}) => ecrire(banc.url, chemin, corps, cookie).then(lu)
const enBase = <T>(banc: Banc, faire: (db: Database.Database) => T): T => {
  const db = new Database(banc.quizDbUrl.replace(/^file:/, ''))
  try {
    return faire(db)
  } finally {
    db.close()
  }
}
const idDe = (banc: Banc, login: string): string => enBase(banc, db => (db.prepare('SELECT id FROM profiles WHERE login = ?').get(login) as { id: string }).id)
const ouvrir = async (banc: Banc, admin: string) => assert.equal((await ecrire(banc.url, '/api/admin/maintenance/pages/puits', { etat: 'ouverte' }, admin, 'PUT')).status, 200)

const commencer = async (banc: Banc, cookie: string, demande: unknown) => {
  const r = await poster(banc, cookie, '/api/puits/parties', demande)
  assert.equal(r.status, 200, r.corps?.error)
  return { partie: r.corps as PartieDuPuits, texte: r.texte }
}
/** Des réponses tapées, d'un envoi : chacune refusée fait repartir la devinette, la troisième l'ensable. */
const repondre = (banc: Banc, cookie: string, partie: string, depuis: number, reponses: readonly string[]) =>
  poster(banc, cookie, `/api/puits/parties/${partie}/gestes`, { depuis, gestes: reponses.map((repond): Geste => ({ coup: { repond } })) })
const contester = (banc: Banc, cookie: string, partie: string, reponse: unknown) => poster(banc, cookie, `/api/puits/parties/${partie}/contestation`, { reponse })
const pouce = (banc: Banc, cookie: string, partie: string, corps: unknown) => poster(banc, cookie, `/api/puits/parties/${partie}/pouce`, corps)
/** Les gestes qui résolvent une énigme à livre ouvert, par le programme qui la vérifie. */
const solutionDe = (corde: Corde): Geste[] => {
  const f = ficheOuverte(corde)!
  return verifier(MOULES_OUVERTS[f.moule]!, f).solution!.map(coup => ({ coup }))
}

// ── Le secret : ce qui part ne dit aucune réponse ─────────────────────────

/** Un texte, lu comme le Sphinx lit une réponse, contient-il ce mot entier ? */
const contient = (texte: string, mot: string) => ` ${normaliser(texte)} `.includes(` ${normaliser(mot)} `)
const reponsesDe = (f: FicheDeDevinette) => [f.solution, ...f.acceptees, ...f.presque].filter(r => normaliser(r).length > 2)
/**
 * Les devinettes dont rien de ce qui part avant la fin — titre, vers, récit, source — ne contient une réponse : chercher
 * une réponse dans ce qui part n'y trouve alors que ce qui n'aurait pas dû partir.
 */
const SAGES = DEVINETTES.filter(f => !reponsesDe(f).some(r => contient([f.titre, f.source, f.regle, ...f.vers, ...f.recit].join(' '), r)))
const [D, D2, ...AUTRES] = SAGES
const RANG = (f: FicheDeDevinette) => [...FICHES_OUVERTES, ...FICHES_A_SECRET].findIndex(x => x.id === f.id)
/** Rien de la réponse de `f` — ni sa solution, ni ce que le Sphinx accepte ou ce qui brûle —, ni ce que le QG a accepté (`enPlus`). */
function sansReponse(ou: string, texte: string, f: FicheDeDevinette, enPlus: readonly string[] = []) {
  for (const r of [...reponsesDe(f), ...enPlus]) assert.ok(!contient(texte, r), `${ou} : une réponse de la devinette de rang ${RANG(f)} (${f.famille}, niveau ${f.niveau})`)
  assert.ok(!/"(acceptees|presque|solution|pourquoi)"/.test(texte), `${ou} : un champ de la réponse`)
}

test('des devinettes à essayer, dont rien de ce qui part ne dit la réponse', () => {
  assert.ok(SAGES.length >= 6, `${SAGES.length} devinettes seulement`)
})

// ── « Ma réponse était juste ? » ──────────────────────────────────────────

test('« Ma réponse était juste ? » : lue dans les gestes, une fois par réponse et par partie, dix par jour ; la partie d’un autre est introuvable ; une charge tordue est un refus', async () => {
  const banc = await demarrer()
  try {
    await ouvrir(banc, await connexionAnimateur(banc.url))
    const lea = await inscrireProfil(banc.url, 'lea', 'Léa', '🦊')
    const tom = await inscrireProfil(banc.url, 'tom', 'Tom', '🐻')
    const { partie } = await commencer(banc, lea, { enigme: nomAuTelephone(D!) })
    const refusee = await repondre(banc, lea, partie.id, 0, ['zzz un'])
    assert.equal(refusee.corps.gestes, 1)
    assert.match(refusee.corps.perdu, /ce n’est pas ça/)

    // Contestée : la réponse telle que la partie l'a gardée, et rien de la bonne.
    const dite = await contester(banc, lea, partie.id, 'zzz un')
    assert.equal(dite.status, 200, dite.corps?.error)
    assert.deepEqual(dite.corps, { contestee: 'zzz un' })
    sansReponse('la contestation', dite.texte, D!)
    // Une fois par réponse et par partie — d'une autre casse, c'est la même pour le Sphinx.
    assert.equal((await contester(banc, lea, partie.id, ' ZZZ Un ')).status, 409)
    // Jamais sur la parole du téléphone : une réponse qu'il n'a pas donnée — la bonne non plus — n'a pas été refusée.
    assert.equal((await contester(banc, lea, partie.id, 'zzz jamais dite')).status, 404)
    assert.equal((await contester(banc, lea, partie.id, D!.solution)).status, 404)
    // La partie d'un autre : introuvable, du même refus mot pour mot qu'une partie qui n'existe pas.
    const chezLea = await contester(banc, tom, partie.id, 'zzz un')
    const nullePart = await contester(banc, tom, 'nulle-part', 'zzz un')
    assert.deepEqual([chezLea.status, nullePart.status], [404, 404])
    assert.deepEqual(chezLea.corps, nullePart.corps)
    // Une charge tordue : un refus, jamais une exception.
    for (const corps of ['x', null, [], {}, { reponse: 4 }, { reponse: '' }, { reponse: '   ' }, { reponse: '?!' }, { reponse: 'z'.repeat(200) }, { reponse: ['zzz un'] }]) {
      const r = await poster(banc, lea, `/api/puits/parties/${partie.id}/contestation`, corps)
      assert.equal(r.status, 400, JSON.stringify(corps))
      assert.equal(typeof r.corps.error, 'string')
    }
    // Une énigme qui ne se tape pas ne se conteste pas.
    const { partie: loup } = await commencer(banc, lea, { enigme: 'loup-chevre-chou' })
    assert.equal((await contester(banc, lea, loup.id, 'zzz un')).status, 400)

    // Trois réponses refusées ne l'ensablent plus (le 30 novembre 2026) : elle attend, et l'on cherche autant qu'on veut.
    const encoreEnRoute = await repondre(banc, lea, partie.id, 1, ['zzz deux', 'zzz trois'])
    assert.equal(encoreEnRoute.corps.fin, undefined, 'des essais épuisés n’ensablent plus')
    assert.match(encoreEnRoute.corps.perdu, /ce n’est pas ça/)
    // Ensablée par la langue au chat, ses réponses refusées se contestent encore : c'est la fin d'une devinette qui le propose aussi.
    assert.equal((await poster(banc, lea, `/api/puits/parties/${partie.id}/abandon`)).corps.issue, 'ensablee')
    assert.equal((await contester(banc, lea, partie.id, 'zzz trois')).status, 200)
    // Ce que la base garde : la réponse lue dans la partie, sa devinette sous son nom, à relire.
    const gardees = enBase(banc, db => db.prepare('SELECT enigme, reponse, cle, profile_id, issue FROM puits_contestations ORDER BY proposee_le, cle').all())
    assert.deepEqual(gardees, [
      { enigme: D!.id, reponse: 'zzz un', cle: cleDUneReponse('zzz un'), profile_id: idDe(banc, 'lea'), issue: null },
      { enigme: D!.id, reponse: 'zzz trois', cle: cleDUneReponse('zzz trois'), profile_id: idDe(banc, 'lea'), issue: null },
    ])

    // Le plafond du jour, toutes parties confondues : la contestation de trop se refuse, et ne s'écrit pas.
    let contestees = 2
    const deTrop: Reponse[] = []
    for (const f of AUTRES.slice(0, 4)) {
      const { partie: p } = await commencer(banc, lea, { enigme: nomAuTelephone(f) })
      const reponses = ['zzz a', 'zzz b', 'zzz c']
      assert.equal((await repondre(banc, lea, p.id, 0, reponses)).corps.fin, undefined, 'en route : elle se conteste aussi')
      for (const r of reponses) {
        const issue = await contester(banc, lea, p.id, r)
        if (contestees < CONTESTATIONS_PAR_JOUR) {
          assert.equal(issue.status, 200, issue.corps?.error)
          contestees++
        } else deTrop.push(issue)
      }
      if (deTrop.length > 0) break
    }
    assert.equal(deTrop[0]?.status, 429)
    assert.match(deTrop[0]!.corps.error, /reviens demain/)
    assert.equal(enBase(banc, db => (db.prepare('SELECT COUNT(*) AS n FROM puits_contestations').get() as { n: number }).n), CONTESTATIONS_PAR_JOUR)
    // Tom, lui, a les siennes.
    const { partie: chezTom } = await commencer(banc, tom, { enigme: nomAuTelephone(D!) })
    await repondre(banc, tom, chezTom.id, 0, ['zzz un'])
    assert.equal((await contester(banc, tom, chezTom.id, 'zzz un')).status, 200)
  } finally {
    await banc.close()
  }
})

// ── Au QG ─────────────────────────────────────────────────────────────────

test('au QG : la page et « À traiter » comptent les réponses contestées sans en dire une ; les lire compte la devinette pour vue ; acceptée, une réponse est juste pour les parties à venir seulement ; chaque geste se note sans la réponse', async () => {
  const banc = await demarrer()
  try {
    const admin = await connexionAnimateur(banc.url)
    await ouvrir(banc, admin)
    const [lea, tom, zoe, sam] = await Promise.all(
      [
        ['lea', 'Léa'],
        ['tom', 'Tom'],
        ['zoe', 'Zoé'],
        ['sam', 'Sam'],
      ].map(([login, nom]) => inscrireProfil(banc.url, login!, nom!, '🦉')),
    )
    const cle = nomAuTelephone(D!)
    // Léa : deux réponses refusées, contestées ; sa partie reste en route, un essai devant elle. Tom : la première, d'une
    // autre casse. Léa encore, une réponse refusée à une autre devinette.
    const { partie: chezLea } = await commencer(banc, lea, { enigme: cle })
    await repondre(banc, lea, chezLea.id, 0, ['zzz un', 'zzz deux'])
    for (const r of ['zzz un', 'zzz deux']) assert.equal((await contester(banc, lea, chezLea.id, r)).status, 200)
    const { partie: chezTom } = await commencer(banc, tom, { enigme: cle })
    await repondre(banc, tom, chezTom.id, 0, ['Zzz Un'])
    assert.equal((await contester(banc, tom, chezTom.id, 'Zzz Un')).status, 200)
    const { partie: autre } = await commencer(banc, lea, { enigme: nomAuTelephone(D2!) })
    await repondre(banc, lea, autre.id, 0, ['zzz autre'])
    assert.equal((await contester(banc, lea, autre.id, 'zzz autre')).status, 200)

    // La page : chaque devinette, son titre et son compte, la plus récente d'abord — et pas une réponse.
    const page = await lire(banc, admin, '/api/admin/puits')
    assert.equal(page.status, 200)
    const contestees = (page.corps as PuitsAuQg).contestees
    assert.deepEqual(
      contestees.map(c => [c.enigme, c.n, c.titre, c.niveau, c.contestations]),
      [
        [nomAuTelephone(D2!), RANG(D2!), D2!.titre, D2!.niveau, 1],
        [cle, RANG(D!), D!.titre, D!.niveau, 3],
      ],
    )
    assert.ok(contestees.every(c => c.derniere > 0 && c.derniere <= (page.corps as PuitsAuQg).maintenant))
    assert.ok(!/zzz/i.test(page.texte), 'une réponse proposée sur la page')
    for (const [f, c] of [[D2!, contestees[0]!] as const, [D!, contestees[1]!] as const]) {
      const { titre: _titre, ...sansTitre } = c
      sansReponse('une ligne contestée', JSON.stringify(sansTitre), f)
    }
    assert.ok(!page.texte.includes(JSON.stringify(D!.id)), 'le nom de code d’une devinette')
    // « À traiter » le dit au poste de commande, en nombres seulement, et sa ligne mène à la page du puits.
    const aTraiter = async () => {
      const vue = await lire(banc, admin, '/api/admin/qg')
      assert.equal(vue.status, 200)
      assert.ok(!/zzz/i.test(vue.texte), 'une réponse proposée dans la vue d’ensemble')
      return vue.corps as VueDEnsemble
    }
    const avant = await aTraiter()
    assert.deepEqual(avant.aTraiter.puits, { devinettes: 2, contestations: 4 })
    const ligne = lesChosesATraiter(avant.aTraiter, null).find(c => c.cle === 'puits')
    assert.deepEqual(ligne && [ligne.gravite, ligne.titre, ligne.detail, ligne.ecran], ['a-faire', '2 devinettes contestées au puits', '4 réponses à relire', 'puits'])

    // Le geste : sans profil tenu, rien où la ranger — 409, et rien ne part.
    const voir = (f: FicheDeDevinette) => poster(banc, admin, `/api/admin/puits/contestations/${nomAuTelephone(f)}/reponses`)
    const sansProfil = await voir(D!)
    assert.equal(sansProfil.status, 409)
    assert.ok(!/zzz/i.test(sansProfil.texte))
    // Le compte d'administration tient le profil de Sam, qui joue cette devinette en ce moment : 409 — il la finirait en
    // la sachant. Sa langue au chat donnée, il la connaît : la lire ne lui coûte rien de plus.
    assert.equal((await poster(banc, admin, '/api/space/profil', { login: 'sam', password: 'motdepasse1' })).status, 200)
    const { partie: chezSam } = await commencer(banc, sam, { enigme: cle })
    const enJeu = await voir(D!)
    assert.equal(enJeu.status, 409)
    assert.match(enJeu.corps.error, /en ce moment/)
    assert.equal((await poster(banc, sam, `/api/puits/parties/${chezSam.id}/abandon`)).status, 200)
    const vues = await voir(D!)
    assert.equal(vues.status, 200, vues.corps?.error)
    const r = vues.corps as ReponsesContesteesAuQg
    assert.deepEqual([r.enigme, r.titre, r.vers, r.deja], [cle, D!.titre, D!.vers, true])
    assert.equal(r.solution, D!.solution, 'la réponse, derrière le geste')
    assert.deepEqual(r.acceptees, D!.acceptees)
    // Chaque réponse proposée une fois, la plus proposée d'abord, sous sa forme tapée en dernier.
    assert.deepEqual(
      r.proposees.map(p => [cleDUneReponse(p.reponse), p.fois]),
      [
        [cleDUneReponse('zzz un'), 2],
        [cleDUneReponse('zzz deux'), 1],
      ],
    )
    // Une devinette qu'il n'avait jamais vue : comptée pour vue, ensablée sur son profil — le puits ne la lui tend plus.
    const jamaisVue = await voir(D2!)
    assert.equal(jamaisVue.status, 200)
    assert.equal(jamaisVue.corps.deja, false)
    const pageDeSam = (await lire(banc, sam, '/api/puits')).corps as PageDuPuits
    assert.deepEqual(pageDeSam.faites[nomAuTelephone(D2!)], { e: 'sable' })

    // L'accepter, d'une autre casse : ses deux contestations closes, juste pour les parties à venir. La refuser : close.
    const acceptee = await poster(banc, admin, `/api/admin/puits/contestations/${cle}/accepter`, { reponse: 'ZZZ UN' })
    assert.deepEqual([acceptee.status, acceptee.corps], [200, { issue: 'acceptee', contestations: 2 }])
    const refusee = await poster(banc, admin, `/api/admin/puits/contestations/${cle}/refuser`, { reponse: 'zzz deux' })
    assert.deepEqual([refusee.status, refusee.corps], [200, { issue: 'refusee', contestations: 1 }])
    // Tranchée, elle n'attend plus : une seconde fois, 404 ; une devinette inconnue aussi ; une charge tordue, 400.
    assert.equal((await poster(banc, admin, `/api/admin/puits/contestations/${cle}/accepter`, { reponse: 'zzz un' })).status, 404)
    assert.equal((await poster(banc, admin, `/api/admin/puits/contestations/nulle-part/refuser`, { reponse: 'zzz un' })).status, 404)
    assert.equal((await poster(banc, admin, '/api/admin/puits/contestations/loup-chevre-chou/reponses')).status, 404, 'une énigme qui ne se tape pas')
    for (const corps of ['x', null, {}, { reponse: 3 }, { reponse: '' }, { reponse: 'z'.repeat(200) }]) {
      assert.equal((await poster(banc, admin, `/api/admin/puits/contestations/${cle}/refuser`, corps)).status, 400, JSON.stringify(corps))
    }
    // Ce que la base garde : l'issue de chacune, et la réponse acceptée sous le nom de la devinette.
    const issues = enBase(banc, db => db.prepare('SELECT cle, issue FROM puits_contestations WHERE enigme = ? ORDER BY profile_id, cle').all(D!.id) as { cle: string; issue: string }[])
    assert.deepEqual(issues.map(i => i.issue).sort(), ['acceptee', 'acceptee', 'refusee'])
    assert.deepEqual(enBase(banc, db => db.prepare('SELECT enigme, cle FROM puits_acceptees').all()), [{ enigme: D!.id, cle: cleDUneReponse('zzz un') }])
    // La page n'a plus que l'autre devinette, « À traiter » aussi.
    assert.deepEqual(((await lire(banc, admin, '/api/admin/puits')).corps as PuitsAuQg).contestees.map(c => c.enigme), [nomAuTelephone(D2!)])
    const apres = await aTraiter()
    assert.deepEqual(apres.aTraiter.puits, { devinettes: 1, contestations: 1 })
    assert.equal(lesChosesATraiter(apres.aTraiter, null).find(c => c.cle === 'puits')?.titre, 'Une devinette contestée au puits')

    // Chaque geste au journal, par le titre de la devinette : jamais une réponse, proposée ou juste.
    const gestes = enBase(banc, db => db.prepare(`SELECT route, sorte, resume, cible FROM qg_gestes WHERE route LIKE '%/puits/contestations/%' ORDER BY quand, rowid`).all() as { route: string; sorte: string; resume: string; cible: string | null }[])
    assert.deepEqual(
      gestes.map(g => [g.route, g.sorte]),
      [
        ['POST /api/admin/puits/contestations/:enigme/reponses', 'profil'],
        ['POST /api/admin/puits/contestations/:enigme/reponses', 'profil'],
        ['POST /api/admin/puits/contestations/:enigme/accepter', 'puits'],
        ['POST /api/admin/puits/contestations/:enigme/refuser', 'puits'],
      ],
    )
    assert.equal(gestes[0]!.cible, idDe(banc, 'sam'), 'comptée pour vue sur son profil')
    for (const g of gestes) {
      assert.ok(!/zzz/i.test(g.resume), `${g.route} : une réponse proposée au journal`)
      sansReponse(`le journal (${g.route})`, g.resume.replace(D!.titre, '').replace(D2!.titre, ''), D!)
    }
    assert.match(gestes[2]!.resume, new RegExp(`« ${D!.titre.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')} » — 2 contestations closes`))

    // Pour les parties à venir seulement : la partie de Léa, partie avant, la refuse encore — un essai de plus, rien de gagné.
    const encore = await repondre(banc, lea, chezLea.id, 2, ['zzz un'])
    assert.equal(encore.corps.fin, undefined, 'une partie en route se juge aux réponses de son départ')
    assert.match(encore.corps.perdu, /ce n’est pas ça/)
    // Tom, qui rouvre une partie, la voit juste.
    await poster(banc, tom, `/api/puits/parties/${chezTom.id}/abandon`)
    const { partie: neuve } = await commencer(banc, tom, { enigme: cle })
    assert.equal((await repondre(banc, tom, neuve.id, 0, ['zzz un'])).corps.fin?.issue, 'gagnee')
    // Zoé ne l'a jamais tapée : rien de ce qui lui part ne la dit — ni les réponses du dépôt avant sa fin.
    const { partie: chezZoe, texte: depart } = await commencer(banc, zoe, { enigme: cle })
    sansReponse('la partie de Zoé', depart, D!, ['zzz un'])
    const souffle = await poster(banc, zoe, `/api/puits/parties/${chezZoe.id}/gestes`, { depuis: 0, gestes: [{ coup: { souffle: true }, indice: true }] })
    sansReponse('un pas soufflé', souffle.texte, D!, ['zzz un'])
    const finDeZoe = await poster(banc, zoe, `/api/puits/parties/${chezZoe.id}/abandon`)
    assert.equal(finDeZoe.corps.issue, 'ensablee')
    assert.ok(!contient(finDeZoe.texte, 'zzz un') && !/"acceptees"/.test(finDeZoe.texte), 'sa fin dit la réponse du livre, jamais celles acceptées')

    // Relue au réveil : la réponse acceptée reste juste.
    await banc.redemarrer()
    const ana = await inscrireProfil(banc.url, 'ana', 'Ana', '🐼')
    const { partie: chezAna } = await commencer(banc, ana, { enigme: cle })
    assert.equal((await repondre(banc, ana, chezAna.id, 0, ['zzz un'])).corps.fin?.issue, 'gagnee', 'oubliée au réveil')
  } finally {
    await banc.close()
  }
})

// ── Le pouce ──────────────────────────────────────────────────────────────

test('le pouce : une voix par énigme écrite, par genre pour une inventée, qu’on change ou retire ; la fin la redit ; le QG les compte', async () => {
  const banc = await demarrer()
  try {
    const admin = await connexionAnimateur(banc.url)
    await ouvrir(banc, admin)
    const lea = await inscrireProfil(banc.url, 'lea', 'Léa', '🦊')
    const tom = await inscrireProfil(banc.url, 'tom', 'Tom', '🐻')
    const voix = () => enBase(banc, db => db.prepare('SELECT p.login, a.moule, a.enigme, a.pouce FROM puits_avis a JOIN profiles p ON p.id = a.profile_id ORDER BY p.login, a.moule').all())
    const resoudre = async (cookie: string, demande: unknown) => {
      const { partie } = await commencer(banc, cookie, demande)
      const fin = (await poster(banc, cookie, `/api/puits/parties/${partie.id}/gestes`, { depuis: 0, gestes: solutionDe(partie.corde) })).corps.fin
      assert.equal(fin?.issue, 'gagnee')
      return { partie, fin }
    }

    // En route, une énigme ne se juge pas encore.
    const { partie: enRoute } = await commencer(banc, lea, { enigme: 'fontaine-5-3' })
    assert.equal((await pouce(banc, lea, enRoute.id, { pouce: 'haut' })).status, 409)

    // Une énigme écrite : levé, puis rejouée — sa fin le redit —, puis baissé : une seule voix.
    const premiere = await resoudre(lea, { enigme: 'loup-chevre-chou' })
    assert.equal(premiere.fin.pouce, undefined)
    assert.deepEqual((await pouce(banc, lea, premiere.partie.id, { pouce: 'haut' })).corps, { pouce: 'haut' })
    const seconde = await resoudre(lea, { enigme: 'loup-chevre-chou' })
    assert.equal(seconde.fin.pouce, 'haut', 'la fin redit sa voix')
    assert.deepEqual((await pouce(banc, lea, seconde.partie.id, { pouce: 'bas' })).corps, { pouce: 'bas' })
    assert.deepEqual(voix(), [{ login: 'lea', moule: 'traversee', enigme: 'loup-chevre-chou', pouce: -1 }])
    // Retirée, sa ligne s'efface ; redonnée, elle revient.
    assert.deepEqual((await pouce(banc, lea, premiere.partie.id, { pouce: null })).corps, { pouce: null })
    assert.deepEqual(voix(), [])
    assert.equal((await pouce(banc, lea, premiere.partie.id, { pouce: 'bas' })).status, 200)
    // Ensablée aussi, elle se juge — et Tom lève le sien.
    const { partie: auChat } = await commencer(banc, tom, { enigme: 'loup-chevre-chou' })
    assert.equal((await poster(banc, tom, `/api/puits/parties/${auChat.id}/abandon`)).corps.issue, 'ensablee')
    assert.equal((await pouce(banc, tom, auChat.id, { pouce: 'haut' })).status, 200)

    // Une énigme inventée : sous son genre seul — la suivante du même genre redit sa voix, et la remplace. (Le Sphinx
    // n'invente à l'atelier que dans un genre au Livre fini : le verrou du 5 décembre 2026.)
    tenirLeLivrePourFini(banc, 'lea', 'cruches')
    const inventee = await resoudre(lea, { moule: 'cruches', niveau: 1 })
    assert.equal((await pouce(banc, lea, inventee.partie.id, { pouce: 'bas' })).status, 200)
    const autreInventee = await resoudre(lea, { moule: 'cruches', niveau: 2 })
    assert.equal(autreInventee.fin.pouce, 'bas', 'une inventée se juge par son genre')
    assert.equal((await pouce(banc, lea, autreInventee.partie.id, { pouce: 'haut' })).status, 200)
    assert.deepEqual(voix(), [
      { login: 'lea', moule: 'cruches', enigme: '', pouce: 1 },
      { login: 'lea', moule: 'traversee', enigme: 'loup-chevre-chou', pouce: -1 },
      { login: 'tom', moule: 'traversee', enigme: 'loup-chevre-chou', pouce: 1 },
    ])

    // La partie d'un autre : introuvable, du même refus qu'une partie qui n'existe pas. Une charge tordue : un refus.
    const chezLea = await pouce(banc, tom, premiere.partie.id, { pouce: 'haut' })
    const nullePart = await pouce(banc, tom, 'nulle-part', { pouce: 'haut' })
    assert.deepEqual([chezLea.status, chezLea.corps], [404, nullePart.corps])
    for (const corps of ['x', null, [], {}, { pouce: 'oui' }, { pouce: 1 }, { pouce: true }]) {
      assert.equal((await pouce(banc, lea, premiere.partie.id, corps)).status, 400, JSON.stringify(corps))
    }

    // Le QG : énigme écrite par énigme écrite, genre par genre — les inventées à part.
    const page = (await lire(banc, admin, '/api/admin/puits')).corps as PuitsAuQg
    const rang = [...FICHES_OUVERTES, ...FICHES_A_SECRET].findIndex(f => f.id === 'loup-chevre-chou')
    assert.deepEqual(page.ecrites[rang]!.pouces, { haut: 1, bas: 1 })
    assert.deepEqual(page.ecrites.find(e => e.titre === FICHES_OUVERTES.find(f => f.id === 'fontaine-5-3')!.titre)!.pouces, { haut: 0, bas: 0 })
    const genre = (moule: string) => page.genres.find(g => g.moule === moule)!
    assert.deepEqual([genre('traversee').pouces, genre('traversee').poucesDesInventees], [{ haut: 1, bas: 1 }, { haut: 0, bas: 0 }])
    assert.deepEqual([genre('cruches').pouces, genre('cruches').poucesDesInventees], [{ haut: 1, bas: 0 }, { haut: 1, bas: 0 }])

    // Un profil supprimé emporte ses voix.
    assert.equal((await ecrire(banc.url, `/api/admin/profils/${idDe(banc, 'tom')}`, undefined, admin, 'DELETE')).status, 200)
    assert.deepEqual(
      (voix() as { login: string }[]).map(v => v.login),
      ['lea', 'lea'],
    )
  } finally {
    await banc.close()
  }
})

// ── Les portes ────────────────────────────────────────────────────────────

test('fermée, la page ferme ses deux portes (423) ; là où le puits n’existe pas, ni ses routes ni les gestes du QG', async () => {
  const banc = await demarrer()
  try {
    const admin = await connexionAnimateur(banc.url)
    await ouvrir(banc, admin)
    const lea = await inscrireProfil(banc.url, 'lea', 'Léa', '🦊')
    const { partie } = await commencer(banc, lea, { enigme: nomAuTelephone(D!) })
    await repondre(banc, lea, partie.id, 0, ['zzz un'])
    assert.equal((await ecrire(banc.url, '/api/admin/maintenance/pages/puits', { etat: 'maintenance' }, admin, 'PUT')).status, 200)
    for (const r of [await contester(banc, lea, partie.id, 'zzz un'), await pouce(banc, lea, partie.id, { pouce: 'haut' })]) {
      assert.equal(r.status, 423)
      assert.match(r.corps.error, /maintenance/)
    }
    // L'administrateur y entre encore, pour vérifier la réparation avant de rouvrir — et Léa ne l'apprend que rouverte.
    assert.equal(enBase(banc, db => (db.prepare('SELECT COUNT(*) AS n FROM puits_contestations').get() as { n: number }).n), 0)
  } finally {
    await banc.close()
  }
  // Un serveur sans puits — la production jusqu'au 1er décembre 2026 : la porte de déploiement, que le banc ferme.
  const enLigne = await demarrer({ online: true, appEnv: 'production', puits: false })
  try {
    const admin = await connexionAnimateur(enLigne.url)
    // La page y naît scellée : sa porte répond la première (423) ; ouverte, la route dirait 404 — jamais une table lue.
    for (const chemin of ['/api/puits/parties/x/contestation', '/api/puits/parties/x/pouce']) {
      assert.ok([404, 423].includes((await poster(enLigne, '', chemin, { reponse: 'x', pouce: 'haut' })).status), chemin)
    }
    for (const geste of ['reponses', 'accepter', 'refuser']) {
      const r = await poster(enLigne, admin, `/api/admin/puits/contestations/x/${geste}`, { reponse: 'x' })
      assert.equal(r.status, 404, geste)
      assert.match(r.corps.error, /n’existe pas sur ce serveur/)
    }
    // « À traiter » n'y lit rien du puits : ses tables n'existent pas.
    const vue = await lire(enLigne, admin, '/api/admin/qg')
    assert.equal(vue.status, 200)
    assert.equal((vue.corps as VueDEnsemble).aTraiter.puits, undefined)
  } finally {
    await enLigne.close()
  }
})
