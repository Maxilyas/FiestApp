// Les sentiers à thème (`shared/sentiersDeSujets.ts`, le choix du 10 octobre
// 2026) : un sujet de la campagne — une époque, un fil rouge — monté en six
// paliers de dix questions, sept bonnes réponses pour passer, sans vies.
// Rien d'autre ne les compte : ni les vies des sentiers, ni leurs paliers à
// portrait ; une bonne réponse paie comme en série.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import Database from 'better-sqlite3'
import { demarrer, ecrire, inscrireProfil, type Banc } from './banc'
import { BaseDeLaCampagne, lireQuestionDeLaBase, type QuestionDeLaBase } from '../src/core/baseCampagne'
import { ProfileStore } from '../src/auth/profiles'
import { HAUTS_FAITS_DE_CARRIERE, clePalier, paliersDeCampagneAtteints } from '../../shared/hautsfaits'
import { pageDuTrophee } from '../../shared/pagesDesTrophees'
import { AUCUNE_CAMPAGNE } from '../../shared/profil'
import { sujetParCle } from '../../shared/sujets'
import { ouJouer } from '../../shared/trophees'
import { SOUS_THEMES } from '../../shared/etiquettes'
import type { Categorie } from '../../shared/categories'
import { niveauDeQuestion, xpDeLaBonneReponse } from '../../shared/campagne'
import { VIES_PAR_JOUR } from '../../shared/sentiers'
import {
  PALIERS_DES_SUJETS,
  PALIERS_D_UN_SUJET,
  QUESTIONS_D_UN_PALIER_DE_SUJET,
  QUESTIONS_POUR_UN_SENTIER_DE_SUJET,
  SEUIL_D_UN_SUJET,
  epreuveDeSujetFinie,
  etoilesDuSujet,
  issueDuSujet,
  parcoursLus,
  statsDesParcours,
} from '../../shared/sentiersDeSujets'

// Un Éclat tiré au hasard ferait tomber La Pluie d'Éclats parmi les trophées comptés.
ProfileStore.tirageEclat = () => false

test('six paliers de dix questions, des faciles aux difficiles, sept pour passer — la règle d’une ligne', () => {
  assert.equal(PALIERS_DES_SUJETS.length, PALIERS_D_UN_SUJET)
  const poids = { facile: 1, moyen: 2, difficile: 3, expert: 4 }
  let avant = 0
  for (const r of PALIERS_DES_SUJETS) {
    const total = Object.values(r.melange).reduce((n, x) => n + (x ?? 0), 0)
    assert.equal(total, QUESTIONS_D_UN_PALIER_DE_SUJET, `palier ${r.n} : dix questions`)
    assert.equal(r.melange.expert, undefined, 'jamais une experte')
    assert.equal(r.seuil, SEUIL_D_UN_SUJET)
    const dur = Object.entries(r.melange).reduce((n, [niveau, x]) => n + poids[niveau as keyof typeof poids] * (x ?? 0), 0) / total
    assert.ok(dur > avant, `palier ${r.n} plus dur que le précédent`)
    avant = dur
  }
  // Sept sur dix : la troisième faute de trop l'arrête ; validée, elle va au bout pour les étoiles.
  assert.equal(issueDuSujet(7, 7), 'validee')
  assert.equal(issueDuSujet(5, 8), null, 'trois fautes : sept restent possibles')
  assert.equal(issueDuSujet(5, 9), 'ratee', 'la quatrième')
  assert.equal(epreuveDeSujetFinie(7, 7), false, 'validée, elle continue')
  assert.equal(epreuveDeSujetFinie(7, 10), true)
  assert.deepEqual([6, 7, 8, 9, 10].map(j => etoilesDuSujet(j)), [0, 1, 1, 2, 3])
  // Chaque sujet de la base en a au moins cent (`campagne-sujets.test.ts`) : tous ont leur sentier.
  assert.ok(QUESTIONS_POUR_UN_SENTIER_DE_SUJET <= 100)
})

/** Une question d'essai des années 80 — ou sans date —, de la catégorie et de la difficulté qu'on veut ; `sousTheme`, pour un thème qui lit le sien. */
function question(i: number, categorie: Categorie, difficulte: number, annee: string | null, sousTheme?: string): QuestionDeLaBase {
  const autres = ['A', 'B', 'C', 'D', 'E', 'F'].map(l => `Autre ${l}${i}`)
  const lu = lireQuestionDeLaBase({
    id: `them${String(i).padStart(4, '0')}`,
    texte: `Question d'essai d'un sentier à thème numéro ${i} : laquelle est la bonne ?`,
    reponses: [`Bonne ${i}`, ...autres.slice(0, 3)],
    bonne: 0,
    anecdote: `L'anecdote de la question ${i}.`,
    categorie,
    sousTheme: sousTheme ?? SOUS_THEMES[categorie][0].cle,
    etiquettes: [],
    difficulte,
    ageMin: 10,
    date: annee ? { valeur: annee, precision: 'annee' } : null,
    entites: [],
    portee: 'monde',
    valeur: null,
    leurres: autres,
    dureeDeVie: 'stable',
    explication: '',
    source: null,
    confiance: 3,
    aRelire: [],
  })
  if ('refus' in lu) throw new Error(`question ${i} : ${lu.refus}`)
  return lu.question
}

const CATEGORIES_DU_BANC: Categorie[] = ['Histoire', 'Sport', 'Musique', 'Cinéma & séries']
/** Quatre-vingt-dix questions des années 80 — trente de chacune des trois marches — et vingt sans date. */
const BASE = new BaseDeLaCampagne([
  ...Array.from({ length: 90 }, (_, i) => question(i, CATEGORIES_DU_BANC[i % 4], [2, 3, 4][i % 3], '1985')),
  ...Array.from({ length: 20 }, (_, i) => question(100 + i, CATEGORIES_DU_BANC[i % 4], 2, null)),
])

const lire = (banc: Banc, cookie: string, chemin: string) =>
  fetch(`${banc.url}${chemin}`, { headers: { Cookie: cookie } }).then(async r => ({ status: r.status, corps: (await r.json()) as any }))
const poster = (banc: Banc, cookie: string, chemin: string, corps: unknown = {}) =>
  ecrire(banc.url, chemin, corps, cookie).then(async r => ({ status: r.status, corps: (await r.json()) as any }))

function questions(banc: Banc, serie: string): { id: string; bonne: number; reponses: string[]; niveau: string }[] {
  const db = new Database(banc.quizDbUrl.replace(/^file:/, ''), { readonly: true, fileMustExist: true })
  try {
    return JSON.parse((db.prepare('SELECT questions FROM campagne_series WHERE id = ?').get(serie) as { questions: string }).questions)
  } finally {
    db.close()
  }
}

/** Joue une épreuve de sujet : `justes` bonnes réponses d'abord, des fautes ensuite, jusqu'à sa fin. */
async function jouer(banc: Banc, cookie: string, id: string, justes: number) {
  const qs = questions(banc, id)
  let derniere: any = null
  for (let i = 0; i < qs.length; i++) {
    const r = await poster(banc, cookie, `/api/campagne/sujets/epreuve/${id}/reponse`, { index: i, choix: i < justes ? qs[i].bonne : (qs[i].bonne + 1) % qs[i].reponses.length })
    assert.equal(r.status, 200, r.corps.error)
    derniere = r.corps
    if (derniere.epreuve.finie) break
  }
  return derniere
}

test('un sentier à thème se monte palier par palier, sans vies, sur les questions de son sujet', async () => {
  const banc = await demarrer({ baseDeLaCampagne: BASE })
  try {
    const lea = await inscrireProfil(banc.url, 'lea', 'Léa')
    // Seuls les sujets qui ont de quoi : les années 80, pas les records ni la France.
    const etat = (await lire(banc, lea, '/api/campagne/sujets')).corps
    assert.deepEqual(etat, { sujets: [{ sujet: 'annees-80', paliers: 0, etoiles: [0, 0, 0, 0, 0, 0] }], epreuve: null })
    // Ses refus disent les mots de sa page : un parcours de thème, ses étapes (le choix du 12 octobre 2026).
    assert.equal((await poster(banc, lea, '/api/campagne/sujets/epreuve', { sujet: 'records', palier: 1 })).corps.error, 'Ce parcours n’a pas encore assez de questions : reviens bientôt')
    assert.equal((await poster(banc, lea, '/api/campagne/sujets/epreuve', { sujet: 'annees-80', palier: 2 })).corps.error, 'Valide d’abord l’étape 1')
    assert.equal((await poster(banc, lea, '/api/campagne/sujets/epreuve', { sujet: 'astrologie', palier: 1 })).corps.error, 'Ce parcours n’existe pas')
    assert.equal((await poster(banc, lea, '/api/campagne/sujets/epreuve', { sujet: 'annees-80', palier: 7 })).corps.error, 'Cette étape n’existe pas')

    // Le premier palier : dix faciles des années 80.
    const p1 = (await poster(banc, lea, '/api/campagne/sujets/epreuve', { sujet: 'annees-80', palier: 1 })).corps
    assert.deepEqual([p1.sujet, p1.palier, p1.total, p1.seuil, p1.rejeu], ['annees-80', 1, 10, 7, false])
    assert.equal(p1.question.bonne, undefined, 'jamais la bonne réponse avant la sienne (invariant 1)')
    const tirees = questions(banc, p1.id)
    assert.ok(tirees.every(q => BASE.parId.get(q.id)!.meta.date?.valeur === '1985'), 'toutes du sujet')
    assert.ok(tirees.every(q => q.niveau === 'facile'))
    // Raté : quatre fautes de suite — et pas une vie de moins aux sentiers.
    const rate = await jouer(banc, lea, p1.id, 0)
    assert.deepEqual([rate.epreuve.issue, rate.epreuve.finie, rate.epreuve.justes + rate.epreuve.fausses], ['ratee', true, 4])
    assert.equal((await lire(banc, lea, '/api/campagne/sentiers')).corps.vies.jour, VIES_PAR_JOUR, 'les vies des sentiers ne bougent pas')

    // Rejoué tout de suite : sept bonnes, puis le bout, pour les étoiles.
    const p1b = (await poster(banc, lea, '/api/campagne/sujets/epreuve', { sujet: 'annees-80', palier: 1 })).corps
    assert.notEqual(p1b.id, p1.id)
    const premiere = await poster(banc, lea, `/api/campagne/sujets/epreuve/${p1b.id}/reponse`, { index: 0, choix: questions(banc, p1b.id)[0].bonne })
    assert.equal(premiere.corps.xp, xpDeLaBonneReponse(1), 'une bonne réponse paie comme en série')
    // Laissée, elle reprend où elle en était.
    const reprise = (await poster(banc, lea, '/api/campagne/sujets/epreuve', { sujet: 'annees-80', palier: 1 })).corps
    assert.deepEqual([reprise.id, reprise.question.index], [p1b.id, 1])
    const qs = questions(banc, p1b.id)
    let fin: any
    for (let i = 1; i < 10; i++) {
      fin = (await poster(banc, lea, `/api/campagne/sujets/epreuve/${p1b.id}/reponse`, { index: i, choix: i < 9 ? qs[i].bonne : (qs[i].bonne + 1) % 4 })).corps
    }
    assert.deepEqual([fin.epreuve.issue, fin.epreuve.finie, fin.epreuve.justes, fin.etoiles], ['validee', true, 9, 2])
    const apres = (await lire(banc, lea, '/api/campagne/sujets')).corps
    assert.deepEqual(apres.sujets[0], { sujet: 'annees-80', paliers: 1, etoiles: [2, 0, 0, 0, 0, 0] })

    // Le deuxième palier mêle les moyennes ; le premier se rejoue sans rien risquer.
    const p2 = (await poster(banc, lea, '/api/campagne/sujets/epreuve', { sujet: 'annees-80', palier: 2 })).corps
    assert.deepEqual(
      questions(banc, p2.id)
        .map(q => q.niveau)
        .sort(),
      [...Array(7).fill('facile'), ...Array(3).fill('moyen')],
    )
    // Rejouer le premier referme le deuxième laissé là, sans rien coûter.
    const rejeu = (await poster(banc, lea, '/api/campagne/sujets/epreuve', { sujet: 'annees-80', palier: 1 })).corps
    assert.equal(rejeu.rejeu, true)
    const parfait = await jouer(banc, lea, rejeu.id, 10)
    assert.deepEqual([parfait.etoiles, parfait.record], [3, true])
    // Son record des séries n'en sait rien ; ses confettis, si.
    assert.equal((await lire(banc, lea, '/api/campagne')).corps.record, 0)
    for (const q of questions(banc, rejeu.id)) assert.equal(niveauDeQuestion(BASE.parId.get(q.id)!.meta.difficulte), 'facile')
    // Ses erreurs vont au carnet, comme celles d'une série : les quatre du
    // premier essai, la dernière du deuxième — demain.
    const carnet = (await lire(banc, lea, '/api/campagne/carnet')).corps
    assert.deepEqual([carnet.aRevoir, carnet.demain], [0, 5])
  } finally {
    await banc.close()
  }
})

test('une épreuve à thème finie, même ratée, fait tomber les paliers de la campagne : Le Marathonien compte ses bonnes réponses', async () => {
  const banc = await demarrer({ baseDeLaCampagne: BASE })
  try {
    const lea = await inscrireProfil(banc.url, 'lea', 'Léa')
    // 249 bonnes réponses d'avant, dans une révision finie : ni record ni experte.
    // Chacune a sa ligne, comme le serveur les écrit : Le Marathonien les compte
    // au journal des réponses.
    const db = new Database(banc.quizDbUrl.replace(/^file:/, ''))
    try {
      const id = (db.prepare(`SELECT id FROM profiles WHERE login = 'lea'`).get() as { id: string }).id
      db.prepare(`INSERT INTO campagne_series (id, profile_id, questions, position, vies, justes, commencee_le, finie_le, mode) VALUES ('avant', ?, '[]', 0, 0, 249, 1, 2, 'revision')`).run(id)
      const reponse = db.prepare(`INSERT INTO campagne_reponses (serie_id, position, reserve_id, choix, juste, repondue_le) VALUES ('avant', ?, ?, 0, 1, 2)`)
      db.transaction(() => {
        for (let i = 0; i < 249; i++) reponse.run(i, `avant-${i}`)
      })()
    } finally {
      db.close()
    }
    const e = (await poster(banc, lea, '/api/campagne/sujets/epreuve', { sujet: 'annees-80', palier: 1 })).corps
    // Trois bonnes, puis quatre fautes : ratée, la 250e est dedans.
    const fin = await jouer(banc, lea, e.id, 3)
    assert.deepEqual([fin.epreuve.issue, fin.epreuve.finie], ['ratee', true])
    assert.deepEqual(
      (fin.recompenses ?? []).map((r: any) => r.key),
      ['hf:marathonien:1'],
    )
  } finally {
    await banc.close()
  }
})

// ── Les trophées des parcours (le 28 novembre 2026) ─────────────────────────
//
// Un parcours accompli ne laissait qu'une couronne sur sa ligne (« d'un point
// de vue récompense, qu'est ce qu'on y gagne ? », le propriétaire, puis : « je
// veux bien les trophées avec ce chantier »). Trois pistes, comptées de ses
// étapes validées et décernées avec celles de la campagne, à la fin d'une
// étape : L'Incollable, les parcours accomplis ; Le Firmament, leurs étoiles ;
// L'Éclectique, les familles de sujets où il en a accompli un.

test('les pistes des parcours comptent ses étapes validées : les parcours accomplis, la meilleure note de chaque étape, leurs familles', () => {
  const famille = (cle: string) => sujetParCle(cle)?.famille
  const validee = (sujet: string, palier: number, justes: number) => ({ sujet, palier, justes, seuil: SEUIL_D_UN_SUJET })
  assert.deepEqual(statsDesParcours(parcoursLus([]).values(), famille), { parcoursAccomplis: 0, etoilesDesParcours: 0, famillesDeParcours: 0 })
  // Les années 80 jusqu'au bout, une étoile par étape — la première rejouée sans faute : sa meilleure note compte, une fois.
  const annees80 = [1, 2, 3, 4, 5, 6].map(p => validee('annees-80', p, 7))
  const lus = parcoursLus([...annees80, validee('annees-80', 1, 10), validee('annees-80', 1, 8)])
  assert.deepEqual(lus.get('annees-80'), { sujet: 'annees-80', paliers: 6, etoiles: [3, 1, 1, 1, 1, 1] })
  assert.deepEqual(statsDesParcours(lus.values(), famille), { parcoursAccomplis: 1, etoilesDesParcours: 8, famillesDeParcours: 1 })
  // Cinq étapes ne font pas un parcours : ses étoiles comptent, pas sa famille.
  const cinq = [1, 2, 3, 4, 5].map(p => validee('animaux', p, 9))
  assert.deepEqual(statsDesParcours(parcoursLus([...annees80, ...cinq]).values(), famille), { parcoursAccomplis: 1, etoilesDesParcours: 16, famillesDeParcours: 1 })
  // Deux époques accomplies : deux parcours, une famille ; un thème de plus, deux familles.
  const annees90 = [1, 2, 3, 4, 5, 6].map(p => validee('annees-90', p, 7))
  assert.deepEqual(statsDesParcours(parcoursLus([...annees80, ...annees90]).values(), famille), { parcoursAccomplis: 2, etoilesDesParcours: 12, famillesDeParcours: 1 })
  assert.deepEqual(statsDesParcours(parcoursLus([...annees80, ...annees90, ...cinq, validee('animaux', 6, 10)]).values(), famille), {
    parcoursAccomplis: 3,
    etoilesDesParcours: 25,
    famillesDeParcours: 2,
  })
  // Une époque redécoupée, que son joueur a finie, compte encore — sa famille aussi ; une étape qui n'existe pas, non.
  assert.deepEqual(statsDesParcours(parcoursLus([1, 2, 3, 4, 5, 6].map(p => validee('avant-1800', p, 7))).values(), famille), { parcoursAccomplis: 1, etoilesDesParcours: 6, famillesDeParcours: 1 })
  assert.equal(parcoursLus([validee('annees-80', 7, 10)]).size, 0)
})

test('trois pistes de plus sur la page de la campagne, à leurs seuils — leur fiche mène au volet des parcours', () => {
  const pistes = HAUTS_FAITS_DE_CARRIERE.filter(h => pageDuTrophee(clePalier(h.key, 1)) === 'campagne')
  assert.deepEqual(
    pistes.map(h => [h.key, h.title, [...h.paliers]]),
    [
      ['hf:alpiniste', 'L’Alpiniste', [10, 15, 20]],
      ['hf:erudit', 'L’Érudit', [25, 100, 300]],
      ['hf:marathonien', 'Le Marathonien', [250, 1000, 2000]],
      ['hf:incollable', 'L’Incollable', [1, 5, 15]],
      ['hf:firmament', 'Le Firmament', [25, 100, 250]],
      ['hf:eclectique', 'L’Éclectique', [2, 3, 5]],
    ],
  )
  // Ce que ses parcours comptent les fait tomber, avec ceux de la campagne. Deux familles d'abord : à une, L'Éclectique
  // aurait doublé le bronze de L'Incollable.
  assert.deepEqual(paliersDeCampagneAtteints({ ...AUCUNE_CAMPAGNE, parcoursAccomplis: 1, etoilesDesParcours: 24, famillesDeParcours: 1 }), ['hf:incollable:1'])
  assert.deepEqual(paliersDeCampagneAtteints({ ...AUCUNE_CAMPAGNE, parcoursAccomplis: 5, etoilesDesParcours: 100, famillesDeParcours: 5 }).sort(), [
    'hf:eclectique:1',
    'hf:eclectique:2',
    'hf:eclectique:3',
    'hf:firmament:1',
    'hf:firmament:2',
    'hf:incollable:1',
    'hf:incollable:2',
  ])
  // Une série ne les avance pas : leur fiche mène aux parcours, à leur volet ; celles de la campagne, à la série.
  for (const cle of ['hf:incollable', 'hf:firmament', 'hf:eclectique']) assert.deepEqual(ouJouer(cle, 'campagne'), { nom: 'Aller aux parcours', href: '/campagne#parcours' }, cle)
  assert.deepEqual(ouJouer('hf:marathonien', 'campagne'), { nom: 'Jouer une série', href: '/campagne' })
})

/** Quatre-vingt-dix questions des années 80 et quatre-vingt-dix sur les animaux — trente de chaque marche : deux parcours, de deux familles. */
const DEUX_PARCOURS = new BaseDeLaCampagne([
  ...Array.from({ length: 90 }, (_, i) => question(i, CATEGORIES_DU_BANC[i % 4], [2, 3, 4][i % 3], '1985')),
  ...Array.from({ length: 90 }, (_, i) => question(200 + i, 'Nature', [2, 3, 4][i % 3], null, ['mammiferes', 'oiseaux', 'aquatique', 'petites-betes'][i % 4])),
])

const idDuProfil = async (banc: Banc, cookie: string) => (await lire(banc, cookie, '/api/joueur/moi?leger')).corps.profile.id as string

/** Des étapes déjà validées, écrites au journal : `[sujet, étape, bonnes réponses]`. */
function validerDesEtapes(banc: Banc, profileId: string, etapes: readonly [string, number, number][]) {
  const db = new Database(banc.quizDbUrl.replace(/^file:/, ''))
  try {
    const ligne = db.prepare(
      `INSERT INTO campagne_series (id, profile_id, questions, position, vies, justes, commencee_le, finie_le, mode, sujet, palier, seuil, rejeu, issue)
       VALUES (?, ?, '[]', 10, 0, ?, ?, ?, 'sujet', ?, ?, ?, 0, 'validee')`,
    )
    etapes.forEach(([sujet, palier, justes], i) => ligne.run(randomUUID(), profileId, justes, 1_000 + i, 2_000 + i, sujet, palier, SEUIL_D_UN_SUJET))
  } finally {
    db.close()
  }
}

const tombes = (fin: any): string[] => (fin.recompenses ?? []).map((r: any) => r.key).sort()

/** Ce que sa page dit d'une piste : ses métaux, où il en est, et où elle se gagne. */
async function vu(banc: Banc, cookie: string, cle: string) {
  const h = ((await lire(banc, cookie, '/api/joueur/moi')).corps.profile.hautsFaits as any[]).find(x => x.key === cle)
  return [h.fois, h.valeur, h.origine]
}

test('la sixième étape validée fait tomber L’Incollable ; un second parcours, d’une autre famille, L’Éclectique et Le Firmament', async () => {
  const banc = await demarrer({ baseDeLaCampagne: DEUX_PARCOURS })
  try {
    const lea = await inscrireProfil(banc.url, 'lea', 'Léa')
    const id = await idDuProfil(banc, lea)
    // Les cinq premières étapes des années 80, sans faute : quinze étoiles, et rien encore — cinq étapes ne font pas un parcours.
    validerDesEtapes(banc, id, [1, 2, 3, 4, 5].map((p): [string, number, number] => ['annees-80', p, 10]))
    assert.deepEqual(await vu(banc, lea, 'hf:incollable'), [0, 0, 'campagne'])
    assert.deepEqual(await vu(banc, lea, 'hf:firmament'), [0, 15, 'campagne'])

    // La sixième, à sept bonnes réponses : le parcours est accompli.
    const sixieme = (await poster(banc, lea, '/api/campagne/sujets/epreuve', { sujet: 'annees-80', palier: 6 })).corps
    assert.equal(sixieme.palier, 6, sixieme.error)
    const fin = await jouer(banc, lea, sixieme.id, 7)
    assert.deepEqual([fin.epreuve.issue, fin.etoiles], ['validee', 1])
    assert.deepEqual(
      (fin.recompenses as any[]).map(r => [r.key, r.emoji, r.title]),
      [['hf:incollable:1', '🧠', 'L’Incollable · Bronze']],
    )
    assert.deepEqual(await vu(banc, lea, 'hf:incollable'), [1, 1, 'campagne'])
    assert.deepEqual(await vu(banc, lea, 'hf:firmament'), [0, 16, 'campagne'])
    assert.deepEqual(await vu(banc, lea, 'hf:eclectique'), [0, 1, 'campagne'], 'une famille : pas encore')

    // Rejouée sans faute, sa meilleure note compte — dix-huit étoiles —, et rien ne retombe.
    const rejeu = (await poster(banc, lea, '/api/campagne/sujets/epreuve', { sujet: 'annees-80', palier: 6 })).corps
    assert.equal(rejeu.rejeu, true)
    assert.deepEqual(tombes(await jouer(banc, lea, rejeu.id, 10)), [])
    assert.deepEqual(await vu(banc, lea, 'hf:firmament'), [0, 18, 'campagne'])

    // Les animaux, un thème : cinq étapes déjà validées à neuf — dix étoiles de plus —, puis la sixième. Le deuxième
    // parcours, la deuxième famille, et la vingt-cinquième étoile passée.
    validerDesEtapes(banc, id, [1, 2, 3, 4, 5].map((p): [string, number, number] => ['animaux', p, 9]))
    const derniere = (await poster(banc, lea, '/api/campagne/sujets/epreuve', { sujet: 'animaux', palier: 6 })).corps
    assert.equal(derniere.palier, 6, derniere.error)
    assert.deepEqual(tombes(await jouer(banc, lea, derniere.id, 9)), ['hf:eclectique:1', 'hf:firmament:1'])
    assert.deepEqual(await vu(banc, lea, 'hf:incollable'), [1, 2, 'campagne'])
    assert.deepEqual(await vu(banc, lea, 'hf:firmament'), [1, 30, 'campagne'])
    assert.deepEqual(await vu(banc, lea, 'hf:eclectique'), [1, 2, 'campagne'])
    // La page des parcours dit les mêmes étapes, par la même règle.
    assert.deepEqual((await lire(banc, lea, '/api/campagne/sujets')).corps.sujets, [
      { sujet: 'animaux', paliers: 6, etoiles: [2, 2, 2, 2, 2, 2] },
      { sujet: 'annees-80', paliers: 6, etoiles: [3, 3, 3, 3, 3, 3] },
    ])
  } finally {
    await banc.close()
  }
})

test('au démarrage, les parcours d’avant se relisent une fois : leurs pistes à qui les tenait déjà, sans rien doubler', async () => {
  const banc = await demarrer({ baseDeLaCampagne: DEUX_PARCOURS })
  try {
    const lea = await inscrireProfil(banc.url, 'lea', 'Léa')
    const hugo = await inscrireProfil(banc.url, 'hugo', 'Hugo')
    // Léa avait accompli les années 80 avant les trophées ; Hugo n'en a validé que trois étapes.
    validerDesEtapes(banc, await idDuProfil(banc, lea), [1, 2, 3, 4, 5, 6].map((p): [string, number, number] => ['annees-80', p, 8]))
    validerDesEtapes(banc, await idDuProfil(banc, hugo), [1, 2, 3].map((p): [string, number, number] => ['annees-80', p, 10]))
    const db = new Database(banc.quizDbUrl.replace(/^file:/, ''))
    try {
      db.prepare(`DELETE FROM campagne_meta WHERE cle = 'relecture_des_parcours'`).run()
    } finally {
      db.close()
    }
    await banc.redemarrer()
    assert.deepEqual(await vu(banc, lea, 'hf:incollable'), [1, 1, 'campagne'])
    assert.deepEqual(await vu(banc, hugo, 'hf:incollable'), [0, 0, 'campagne'])
    // Relue une fois : un autre démarrage n'y revient pas, et rien ne se double.
    await banc.redemarrer()
    assert.deepEqual(await vu(banc, lea, 'hf:incollable'), [1, 1, 'campagne'])
    const range = new Database(banc.quizDbUrl.replace(/^file:/, ''), { readonly: true })
    try {
      assert.equal((range.prepare(`SELECT COUNT(*) AS n FROM profile_badges WHERE badge = 'hf:incollable:1'`).get() as { n: number }).n, 1)
      assert.equal((range.prepare(`SELECT valeur FROM campagne_meta WHERE cle = 'relecture_des_parcours'`).get() as { valeur: string }).valeur, '1')
    } finally {
      range.close()
    }
  } finally {
    await banc.close()
  }
})
