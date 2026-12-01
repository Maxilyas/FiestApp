// Le puits du Sphinx au QG (`/admin#puits`), sur un serveur jetable : la page
// compte juste après quelques parties jouées par les vraies routes — une
// résolue, une ensablée, une langue au chat, une devinette, une énigme tirée,
// une corde du puits, une en route —, sans jamais une solution ; elle dit qui
// l'a descellé ; là où le puits n'existe pas, elle le dit sans rien lire ; et
// personne d'autre que l'administrateur n'y entre. Les dérivations pures,
// à part : les jours de Paris, les tranches, les plus profonds, la réussite.
//
// Le propriétaire joue aussi : aucun message d'assertion ne cite une réponse ni
// une solution — un rang, un genre, un nom de code au plus.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import Database from 'better-sqlite3'
import { connexionAnimateur, cookieDe, demarrer, ecrire, inscrireProfil, type Banc } from './banc'
import { ProfileStore } from '../src/auth/profiles'
import { normaliser } from '../src/core/sphinx'
import { FICHES_A_SECRET, MOULES_A_SECRET } from '../src/core/secretsDuPuits'
import { DEVINETTES } from '../src/core/secretsDuPuits/devinette'
import { BRANCHES } from '../../shared/branches'
import { FICHES_OUVERTES, MOULES_OUVERTS, ficheOuverte, type Corde } from '../../shared/puits/catalogue'
import { FAMILLES_DES_DEVINETTES } from '../../shared/puits/secrets/devinette'
import { chuteDe, verifier, type Geste } from '../../shared/puits/socle'
import type { EnigmeProposee, PageDuPuits, PartieDuPuits } from '../../shared/puits/vues'
import {
  AUCUN_POUCE,
  AUCUNE_PARTIE,
  JOURS_DU_PUITS_AU_QG,
  TRANCHES_DE_PROFONDEUR,
  etoilesMoyennes,
  issueLue,
  joueursParTranche,
  lesPlusProfonds,
  partiesDe,
  partiesParJour,
  profondeurDeTous,
  profondsANommer,
  reussiteAuPuits,
  type ComptesAuPuits,
  type IssueAuPuits,
  type PageDuPuitsAuQg,
  type PuitsAuQg,
} from '../../shared/qgPuits'
import { PALIERS_DES_FONDS_DU_PUITS } from '../../shared/fonds'
import { PALIERS_DES_THEMES_DU_PUITS } from '../../shared/themes'
import { HAUTS_FAITS_DE_CARRIERE } from '../../shared/hautsfaits'
import { PALIER_DE_DEDALE, PALIER_DU_MINOTAURE } from '../../shared/puits/gains'

// Le hasard ne décide de rien ici : l'Éclat tomberait une fois sur quarante, et ferait tomber un palier avec lui.
ProfileStore.tirageEclat = () => false

type Reponse = { status: number; corps: any; texte: string }
const lire = (banc: Banc, cookie: string, chemin: string): Promise<Reponse> =>
  fetch(`${banc.url}${chemin}`, { headers: { Cookie: cookie } }).then(async r => {
    const texte = await r.text()
    return { status: r.status, corps: JSON.parse(texte), texte }
  })
const poster = (banc: Banc, cookie: string, chemin: string, corps: unknown = {}): Promise<Reponse> =>
  ecrire(banc.url, chemin, corps, cookie).then(async r => {
    const texte = await r.text()
    return { status: r.status, corps: JSON.parse(texte), texte }
  })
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
const laPage = async (banc: Banc, admin: string): Promise<{ page: PageDuPuitsAuQg; texte: string }> => {
  const r = await lire(banc, admin, '/api/admin/puits')
  assert.equal(r.status, 200, r.corps.error)
  return { page: r.corps, texte: r.texte }
}
const ici = (page: PageDuPuitsAuQg): PuitsAuQg => {
  assert.equal(page.ici, true, 'le puits existe sur ce serveur')
  return page as PuitsAuQg
}
/** Les gestes qui résolvent une énigme à livre ouvert, par le programme qui la vérifie. */
const solutionDe = (corde: Corde): Geste[] => {
  const f = ficheOuverte(corde)!
  return verifier(MOULES_OUVERTS[f.moule]!, f).solution!.map(coup => ({ coup }))
}

// ── Le secret : ce que la réponse peut porter, et rien d'autre ────────────

/**
 * Toutes les clés que la page a le droit de porter, à toute profondeur : un
 * champ de plus — recopié d'une fiche, une solution, des gestes — la fait
 * rougir, quel que soit son nom.
 */
const CLES_PERMISES = new Set([
  ...['ici', 'maintenant', 'aujourdhui', 'etat', 'ouvertPar', 'id', 'nom', 'le', 'joueurs', 'jours', 'jour'],
  ...['chat', 'ensablee', 'en-route', 'laissee', 'gagnee', 'etoiles'],
  ...['profondeur', 'descendus', 'plusProfonde', 'mediane', 'tranches', 'de', 'a', 'profonds', 'login', 'suspendu', 'rang'],
  ...['genres', 'moule', 'tire', 'tirees', 'atelier', 'familles', 'cle', 'ecrites', 'n', 'titre', 'famille', 'niveau'],
  // Les pouces de chaque énigme et de chaque genre, et les devinettes contestées — des comptes, une clé opaque, une date.
  ...['pouces', 'poucesDesInventees', 'haut', 'bas', 'contestees', 'enigme', 'contestations', 'derniere'],
])

/**
 * Les champs dont la valeur ne se cherche pas : un titre — le titre d'une
 * devinette ne trahit jamais sa réponse (`puits-devinettes.test.ts`) —, et ce
 * qui se compare ici mot pour mot à ce que le code écrit — un code, un jour,
 * le nom d'un genre ou d'une famille — : un mot ordinaire d'un nom de
 * catégorie peut être la réponse d'une devinette.
 */
const COMPARES_A_PART = new Set(['titre', 'moule', 'famille', 'cle', 'etat', 'aujourdhui', 'jour', 'id', 'nomDuGenre'])

/** Un texte, lu comme le Sphinx lit une réponse, contient-il ce mot entier ? */
const contient = (texte: string, mot: string) => ` ${normaliser(texte)} `.includes(` ${mot} `)

/** Les feuilles d'une valeur secrète : ses textes, à toute profondeur, et ce qui ne se lit qu'écrit en entier (un code, une grille). */
function feuilles(valeur: unknown): { textes: string[]; entieres: string[] } {
  const textes: string[] = []
  const entieres: string[] = []
  const parcourir = (v: unknown) => {
    if (typeof v === 'string') textes.push(v)
    else if (Array.isArray(v) || (v && typeof v === 'object')) for (const x of Object.values(v as object)) parcourir(x)
  }
  parcourir(valeur)
  if (valeur !== null && typeof valeur === 'object' && !textes.length) entieres.push(JSON.stringify(valeur))
  return { textes, entieres }
}

/**
 * Aucune clé hors de la liste, et dans ses valeurs — sans ses titres, ni ce qui
 * se compare à part —, aucune solution d'aucune devinette, aucun champ secret
 * d'aucun moule à secret, aucune explication ; ni, dans le texte entier, un
 * secret qui ne s'écrit qu'en nombres (un code caché, une répartition).
 */
function rienDeSecret(page: PageDuPuitsAuQg, texte: string, ou: string) {
  const cles = new Set<string>()
  const valeurs: string[] = []
  const parcourir = (v: unknown, cle: string) => {
    if (Array.isArray(v)) for (const x of v) parcourir(x, cle)
    else if (v && typeof v === 'object') {
      // Le nom d'un genre ou d'une famille se compare à part, mot pour mot : sous `genres` et sous `familles`.
      const estUnGenre = 'moule' in v && 'tire' in v
      const estUneFamille = 'cle' in v && !('moule' in v)
      for (const [k, x] of Object.entries(v)) {
        cles.add(k)
        parcourir(x, k === 'nom' && (estUnGenre || estUneFamille) ? 'nomDuGenre' : k)
      }
    } else if (typeof v === 'string' && !COMPARES_A_PART.has(cle)) valeurs.push(v)
  }
  parcourir(page, '')
  assert.deepEqual([...cles].filter(c => !CLES_PERMISES.has(c)), [], `${ou} : des champs que la page n’a pas à porter`)
  const lu = valeurs.join(' · ')
  for (const d of DEVINETTES) {
    for (const r of [d.solution, ...d.acceptees].map(normaliser).filter(x => x.length > 2)) assert.ok(!contient(lu, r), `${ou} : une réponse de la devinette ${d.id}`)
  }
  for (const f of FICHES_A_SECRET) {
    for (const champ of [...MOULES_A_SECRET[f.moule]!.secrets, 'explication']) {
      const { textes, entieres } = feuilles((f as unknown as Record<string, unknown>)[champ])
      for (const t of textes.map(normaliser).filter(x => x.length > 2)) assert.ok(!contient(lu, t), `${ou} : le champ « ${champ} » de ${f.id}`)
      for (const e of entieres.filter(x => x.length >= 5)) assert.ok(!texte.includes(e), `${ou} : le champ « ${champ} » de ${f.id}, en entier`)
    }
  }
  for (const f of FICHES_OUVERTES) for (const l of f.explication ?? []) assert.ok(!contient(lu, normaliser(l)), `${ou} : l’explication de ${f.id}`)
}

// ── Par les routes ────────────────────────────────────────────────────────

/** Ce qu'une partie jouée doit compter : son genre, son issue, et ce qu'elle dit d'elle. */
interface Jouee {
  moule: string
  issue: IssueAuPuits
  etoiles: number
  tiree: boolean
  atelier: boolean
  /** L'énigme écrite, par son nom de code ; rien pour une tirée. */
  ecrite?: string
}

test('la page du puits compte juste ce que les vraies routes ont joué, et ne dit aucune solution', async () => {
  const banc = await demarrer()
  try {
    const admin = await connexionAnimateur(banc.url)
    await ouvrir(banc, admin)
    const lea = await inscrireProfil(banc.url, 'lea', 'Léa', '🦊')
    const tom = await inscrireProfil(banc.url, 'tom', 'Tom', '🐻')
    const zoe = await inscrireProfil(banc.url, 'zoe', 'Zoé', '🐼')
    const jouees: Jouee[] = []
    const commencer = async (cookie: string, corps: unknown) => {
      const r = await poster(banc, cookie, '/api/puits/parties', corps)
      assert.equal(r.status, 200, r.corps.error)
      return r.corps as PartieDuPuits
    }

    // Léa, à l'atelier : une énigme écrite résolue à trois étoiles, une autre donnée au chat.
    const une = await commencer(lea, { enigme: 'loup-chevre-chou' })
    assert.equal((await poster(banc, lea, `/api/puits/parties/${une.id}/gestes`, { depuis: 0, gestes: solutionDe(une.corde) })).corps.fin.etoiles, 3)
    jouees.push({ moule: 'traversee', issue: 'gagnee', etoiles: 3, tiree: false, atelier: true, ecrite: 'loup-chevre-chou' })
    const chat = await commencer(lea, { enigme: 'fontaine-5-3' })
    // Le joueur lit une énigme ensablée ; le journal, la langue au chat.
    assert.equal((await poster(banc, lea, `/api/puits/parties/${chat.id}/abandon`)).corps.issue, 'ensablee')
    jouees.push({ moule: 'cruches', issue: 'chat', etoiles: 0, tiree: false, atelier: true, ecrite: 'fontaine-5-3' })

    // Tom : une devinette, ses trois essais passés — elle ne s'ensable plus, elle l'attend (le 30 novembre 2026) —, puis une
    // énigme tirée de l'atelier, résolue.
    const d = DEVINETTES.find(x => x.niveau === 2)!
    const devinette = await commencer(tom, { enigme: d.id })
    const faux = ['zzz un', 'zzz deux', 'zzz trois'].map((repond): Geste => ({ coup: { repond } }))
    assert.equal((await poster(banc, tom, `/api/puits/parties/${devinette.id}/gestes`, { depuis: 0, gestes: faux })).corps.fin, undefined)
    jouees.push({ moule: 'devinette', issue: 'en-route', etoiles: 0, tiree: false, atelier: true, ecrite: d.id })
    const tiree = await commencer(tom, { moule: 'cruches', niveau: 2 })
    assert.equal((await poster(banc, tom, `/api/puits/parties/${tiree.id}/gestes`, { depuis: 0, gestes: solutionDe(tiree.corde) })).corps.fin.etoiles, 3)
    jouees.push({ moule: 'cruches', issue: 'gagnee', etoiles: 3, tiree: true, atelier: true })

    // Zoé : une corde du puits, résolue — elle descend ; puis une énigme laissée en route, un coup gardé. Les cordes se
    // tirent du profil, neuf à chaque banc : on en demande d'autres jusqu'à en avoir une à rejouer d'ici.
    const seRejoue = (c: EnigmeProposee) => !!MOULES_OUVERTS[c.moule] && !!ficheOuverte(c.corde) && !!verifier(MOULES_OUVERTS[c.moule]!, ficheOuverte(c.corde)!).solution
    let margelle = (await lire(banc, zoe, '/api/puits')).corps as PageDuPuits
    for (let essais = 0; !margelle.cordes.some(seRejoue); essais++) {
      assert.ok(essais < 50, 'aucune corde à rejouer en cinquante tirages')
      await poster(banc, zoe, '/api/puits/cordes')
      margelle = (await lire(banc, zoe, '/api/puits')).corps as PageDuPuits
    }
    const rang = margelle.cordes.findIndex(seRejoue)
    const corde = margelle.cordes[rang]!
    const descente = await commencer(zoe, { corde: rang })
    const finDeLaCorde = (await poster(banc, zoe, `/api/puits/parties/${descente.id}/gestes`, { depuis: 0, gestes: solutionDe(descente.corde) })).corps.fin
    assert.equal(finDeLaCorde.etoiles, 3)
    const chute = chuteDe(corde.niveau, 0)
    assert.equal(finDeLaCorde.profondeur, chute)
    jouees.push({ moule: corde.moule, issue: 'gagnee', etoiles: 3, tiree: !('id' in corde.corde), atelier: false, ...('id' in corde.corde && { ecrite: corde.corde.id }) })
    const enRoute = await commencer(zoe, { enigme: 'loup-chevre-chou' })
    assert.equal((await poster(banc, zoe, `/api/puits/parties/${enRoute.id}/gestes`, { depuis: 0, gestes: solutionDe(enRoute.corde).slice(0, 1) })).corps.gestes, 1)
    jouees.push({ moule: 'traversee', issue: 'en-route', etoiles: 0, tiree: false, atelier: true, ecrite: 'loup-chevre-chou' })

    // Le journal écrit la langue au chat ; des essais épuisés laissent la partie en route — seules celles d'avant le
    // 30 novembre 2026 se sont ensablées ainsi, et le QG les compte encore (`issueLue`).
    const issues = enBase(banc, db => Object.fromEntries((db.prepare('SELECT id, issue FROM puits_parties').all() as { id: string; issue: string | null }[]).map(l => [l.id, l.issue])))
    assert.deepEqual([issues[chat.id], issues[devinette.id], issues[enRoute.id]], ['chat', null, null])

    const { page: brute, texte } = await laPage(banc, admin)
    rienDeSecret(brute, texte, 'la page')
    const page = ici(brute)
    // Ouvert à la main par le QG : personne ne l'a descellé.
    assert.deepEqual([page.etat, page.ouvertPar], ['ouverte', null])
    assert.equal(page.joueurs, 3, 'Léa, Tom et Zoé')
    // Jour par jour : trente jours, aujourd'hui au bout, ses parties par leur issue.
    assert.equal(page.jours.length, JOURS_DU_PUITS_AU_QG)
    const parIssue = (liste: readonly Jouee[]) => {
      const c: ComptesAuPuits = { ...AUCUNE_PARTIE }
      for (const j of liste) {
        c[j.issue]++
        if (j.issue === 'gagnee') c.etoiles += j.etoiles
      }
      return c
    }
    const { etoiles: _etoiles, ...duJour } = parIssue(jouees)
    assert.deepEqual(page.jours.at(-1), { jour: page.aujourdhui, ...duJour })
    assert.ok(page.jours.slice(0, -1).every(j => partiesDe({ ...j, etoiles: 0 }) === 0), 'rien les jours d’avant')
    // La profondeur de tous : Zoé seule est descendue.
    assert.deepEqual(
      { descendus: page.profondeur.descendus, plusProfonde: page.profondeur.plusProfonde, mediane: page.profondeur.mediane },
      { descendus: 1, plusProfonde: chute, mediane: chute },
    )
    assert.equal(page.profondeur.tranches.reduce((n, t) => n + t.joueurs, 0), 1)
    assert.deepEqual(page.profondeur.profonds, [{ id: idDe(banc, 'zoe'), nom: 'Zoé', login: 'zoe', suspendu: false, profondeur: chute, rang: 1 }])

    // Genre par genre : chacun dans l'ordre de l'atelier, le nom de sa catégorie, ses parties.
    const moules = { ...MOULES_OUVERTS, ...MOULES_A_SECRET }
    assert.deepEqual(
      page.genres.map(g => [g.moule, g.nom, g.tire]),
      Object.values(moules).map(m => [m.cle, m.nom, !!m.tirer]),
    )
    for (const g of page.genres) {
      const siennes = jouees.filter(j => j.moule === g.moule)
      const { moule: _m, nom: _n, tire: _t, familles, pouces, poucesDesInventees, ...comptes } = g
      // Personne n'a levé ni baissé un pouce ici (`puits-avis.test.ts` les compte).
      assert.deepEqual([pouces, poucesDesInventees], [AUCUN_POUCE, AUCUN_POUCE], g.moule)
      assert.deepEqual(comptes, { ...parIssue(siennes), tirees: siennes.filter(j => j.tiree).length, atelier: siennes.filter(j => j.atelier).length }, g.moule)
      if (g.moule === 'devinette') {
        // Les devinettes se détaillent par famille, chacune son nom.
        assert.deepEqual(
          familles?.map(f => [f.cle, f.nom]),
          Object.entries(FAMILLES_DES_DEVINETTES).map(([cle, f]) => [cle, f.nom]),
        )
        for (const f of familles!) {
          const { cle: _c, nom: _f, ...sesComptes } = f
          assert.deepEqual(sesComptes, parIssue(f.cle === d.famille ? siennes : []), f.cle)
        }
      } else assert.equal(familles, undefined, g.moule)
    }
    // Énigme écrite par énigme écrite, de tout temps : tout le catalogue, dans son ordre, ses parties.
    const catalogue = [...FICHES_OUVERTES, ...FICHES_A_SECRET]
    assert.deepEqual(
      page.ecrites.map(e => [e.n, e.titre, e.moule, e.famille ?? null, e.niveau]),
      catalogue.map((f, n) => [n, f.titre, f.moule, f.famille ?? null, f.niveau]),
    )
    for (const [n, f] of catalogue.entries()) {
      const { n: _r, titre: _ti, moule: _mo, famille: _fa, niveau: _ni, pouces, ...comptes } = page.ecrites[n]!
      assert.deepEqual(comptes, parIssue(jouees.filter(j => j.ecrite === f.id)), `l’énigme écrite de rang ${n}`)
      assert.deepEqual(pouces, AUCUN_POUCE, `l’énigme écrite de rang ${n}`)
    }
    // Aucune réponse contestée : la section est vide (`puits-avis.test.ts` la remplit).
    assert.deepEqual(page.contestees, [])
    // Ses chiffres : la réussite sur ses closes, les étoiles moyennes de ses résolues.
    const lcc = page.ecrites[catalogue.findIndex(f => f.id === 'loup-chevre-chou')]!
    assert.deepEqual([reussiteAuPuits(lcc), etoilesMoyennes(lcc)], [{ resolues: lcc.gagnee, sur: lcc.gagnee }, 3])
  } finally {
    await banc.close()
  }
})

test('le puits scellé le dit ; descellé par le premier aux douze maîtres, la page le nomme et dit quand', async () => {
  const banc = await demarrer()
  try {
    const admin = await connexionAnimateur(banc.url)
    const lea = await inscrireProfil(banc.url, 'lea', 'Léa', '🦊')
    let page = ici((await laPage(banc, admin)).page)
    assert.deepEqual([page.etat, page.ouvertPar, page.joueurs], ['bientot', null, 0], 'il naît scellé, sans une partie')
    assert.equal(page.jours.length, JOURS_DU_PUITS_AU_QG)
    // Douze maîtres, donnés à la main (une ligne de `sentier_acquis` au palier de maître suffit) : son accueil le descelle.
    enBase(banc, db => {
      const ligne = db.prepare('INSERT OR REPLACE INTO sentier_acquis (profile_id, branche, paliers, retenu_le) VALUES (?, ?, 13, 1)')
      for (const b of BRANCHES.slice(0, 12)) ligne.run(idDe(banc, 'lea'), b.key)
    })
    assert.equal((await lire(banc, lea, '/api/joueur/moi?accueil')).status, 200)
    page = ici((await laPage(banc, admin)).page)
    assert.equal(page.etat, 'ouverte')
    assert.deepEqual([page.ouvertPar?.id, page.ouvertPar?.nom], [idDe(banc, 'lea'), 'Léa'])
    assert.ok(page.ouvertPar && page.ouvertPar.le <= page.maintenant, 'et quand')
    // Après un redémarrage, le nom se relit de la base, dans le même lot que la page.
    await banc.redemarrer()
    const admin2 = await connexionAnimateur(banc.url)
    assert.equal(ici((await laPage(banc, admin2)).page).ouvertPar?.nom, 'Léa')
  } finally {
    await banc.close()
  }
})

test('sur un serveur sans puits, la page le dit et ne lit rien', async () => {
  // La production jusqu'au 1er décembre 2026 (`PUITS_EN_PRODUCTION` faux) : la porte de déploiement, que le banc ferme.
  const banc = await demarrer({ online: true, appEnv: 'production', puits: false })
  try {
    const admin = await connexionAnimateur(banc.url)
    const { page } = await laPage(banc, admin)
    assert.deepEqual(Object.keys(page).sort(), ['ici', 'maintenant'])
    assert.equal(page.ici, false)
    // Ses tables n'y sont pas : lire, ce serait une erreur serveur.
    assert.equal(
      enBase(banc, db => db.prepare(`SELECT COUNT(*) AS n FROM sqlite_master WHERE name = 'puits_parties'`).get() as { n: number }).n,
      0,
    )
  } finally {
    await banc.close()
  }
})

test('la page ne s’ouvre qu’à l’administrateur : ni un animateur, ni un joueur', async () => {
  const banc = await demarrer()
  try {
    const admin = await connexionAnimateur(banc.url)
    const cree = await ecrire(banc.url, '/api/admin/accounts', { login: 'nadia', name: 'Nadia', slug: 'chez-nadia' }, admin)
    const { activation } = (await cree.json()) as { activation: { token: string } }
    const nadia = cookieDe(await ecrire(banc.url, '/api/auth/activate', { token: activation.token, password: 'nadia-pass-1' }))
    const lea = await inscrireProfil(banc.url, 'lea', 'Léa', '🦊')
    for (const [qui, cookie, statut] of [
      ['un animateur', nadia, 403],
      ['un joueur', lea, 401],
    ] as const) {
      const r = await lire(banc, cookie, '/api/admin/puits')
      assert.equal(r.status, statut, qui)
      assert.deepEqual(Object.keys(r.corps), ['error'], `${qui} : un refus, rien d’autre`)
    }
  } finally {
    await banc.close()
  }
})

// ── Les dérivations, pures ────────────────────────────────────────────────

test('les parties se rangent au jour de Paris où elles ont commencé, à l’heure près, changement d’heure compris', () => {
  const heure = (iso: string) => Math.floor(Date.parse(iso) / 3_600_000)
  const jours = partiesParJour(
    [
      // 23 h 30 à Paris le 24 octobre 2026 (heure d'été, UTC+2) : 21 h 30 en temps universel — encore le 24.
      { heure: heure('2026-10-24T21:30:00Z'), issue: 'gagnee', n: 2 },
      // 0 h 30 à Paris le 25 : 22 h 30 la veille en temps universel — déjà le 25.
      { heure: heure('2026-10-24T22:30:00Z'), issue: null, n: 1 },
      // Le 26 à 0 h 30, heure d'hiver revenue (UTC+1) : 23 h 30 la veille en temps universel.
      { heure: heure('2026-10-25T23:30:00Z'), issue: 'chat', n: 3 },
      // Une issue inconnue ne se compte nulle part ; un jour hors des trente non plus.
      { heure: heure('2026-10-25T12:00:00Z'), issue: 'oubliee', n: 7 },
      { heure: heure('2026-08-01T12:00:00Z'), issue: 'gagnee', n: 9 },
    ],
    '2026-10-26',
  )
  assert.equal(jours.length, JOURS_DU_PUITS_AU_QG)
  assert.deepEqual(jours.at(-1)?.jour, '2026-10-26')
  const du = (jour: string) => jours.find(j => j.jour === jour)!
  assert.deepEqual([du('2026-10-24').gagnee, du('2026-10-25')['en-route'], du('2026-10-26').chat], [2, 1, 3])
  assert.equal(
    jours.reduce((n, j) => n + partiesDe({ ...j, etoiles: 0 }), 0),
    6,
    'ni l’issue inconnue, ni le jour d’avant les trente',
  )
  assert.deepEqual(['gagnee', 'ensablee', 'chat', 'laissee', null, 'autre'].map(issueLue), ['gagnee', 'ensablee', 'chat', 'laissee', 'en-route', null])
})

test('la profondeur de tous : les tranches, la médiane des descendus, et les plus profonds au rang partagé', () => {
  assert.deepEqual(
    joueursParTranche([1, 9, 10, 24, 25, 49, 50, 99, 100, 149, 150, 249, 250, 349, 350, 499, 500, 649, 650, 900]).map(t => t.joueurs),
    [2, 2, 2, 2, 2, 2, 2, 2, 2, 2],
  )
  // Chaque palier qui ouvre quelque chose ouvre sa tranche : le QG voit combien en approchent.
  const debuts = TRANCHES_DE_PROFONDEUR.map(t => t.de)
  const ouvrent = [
    ...Object.values(PALIERS_DES_FONDS_DU_PUITS),
    ...Object.values(PALIERS_DES_THEMES_DU_PUITS),
    ...HAUTS_FAITS_DE_CARRIERE.find(h => h.key === 'hf:speleologue')!.paliers,
    PALIER_DE_DEDALE,
    PALIER_DU_MINOTAURE,
  ]
  for (const p of ouvrent) assert.ok(debuts.includes(p), `le palier ${p} ouvre une tranche`)
  const tous = profondeurDeTous([0, 0, 3, 12, 40, 7])
  assert.deepEqual([tous.descendus, tous.plusProfonde, tous.mediane], [4, 40, 9.5], 'qui n’est jamais descendu ne compte pas')
  assert.deepEqual(profondeurDeTous([]).mediane, null)
  // À égalité avec le dixième, tous à nommer : c'est le nom qui départage leur ordre.
  const profondeurs = [40, 30, 30, 30, 20, 20, 10, 10, 10, 9, 9, 9, 5, 0].map((profondeur, i) => ({ profileId: `p${String(i).padStart(2, '0')}`, profondeur }))
  assert.deepEqual(profondsANommer(profondeurs), profondeurs.filter(p => p.profondeur >= 9).map(p => p.profileId))
  assert.deepEqual(profondsANommer(profondeurs.slice(0, 2)), ['p00', 'p01'])
  assert.deepEqual(profondsANommer([{ profileId: 'x', profondeur: 0 }]), [])
  const profonds = lesPlusProfonds([
    { id: 'b', nom: 'Bruno', login: 'bruno', suspendu: false, profondeur: 30 },
    { id: 'a', nom: 'Alice', login: 'alice', suspendu: false, profondeur: 30 },
    { id: 'c', nom: 'Chloé', login: 'chloe', suspendu: true, profondeur: 12 },
    { id: 'd', nom: 'Denis', login: 'denis', suspendu: false, profondeur: 0 },
  ])
  assert.deepEqual(
    profonds.map(p => [p.nom, p.rang]),
    [
      ['Alice', 1],
      ['Bruno', 1],
      ['Chloé', 3],
    ],
    'ex æquo au même rang, dans l’ordre de leur nom ; qui n’est pas descendu, nulle part',
  )
})

test('la réussite ne compte que les parties closes ; les étoiles, que les résolues', () => {
  const c: ComptesAuPuits = { ...AUCUNE_PARTIE, gagnee: 3, etoiles: 7, ensablee: 1, chat: 2, 'en-route': 5, laissee: 4 }
  assert.deepEqual(reussiteAuPuits(c), { resolues: 3, sur: 6 })
  assert.equal(etoilesMoyennes(c), 7 / 3)
  assert.equal(partiesDe(c), 15)
  assert.equal(reussiteAuPuits({ ...AUCUNE_PARTIE, 'en-route': 2, laissee: 1 }), null, 'rien de clos : rien à juger')
  assert.equal(etoilesMoyennes({ ...AUCUNE_PARTIE, chat: 1 }), null)
})
