// L'année d'un joueur, au serveur (`server/src/core/annee.ts`, `server/src/annee.ts`) :
// d'abord ses dérivations pures — le relevé de tous et l'année d'un joueur, de
// lignes écrites à la main —, puis par un serveur jetable : la porte (401, la
// maintenance, ses testeurs), une année cohérente après une soirée et un quiz du
// jour, l'annonce de l'accueil jusqu'à la page ouverte, aucun Divin, et le
// relevé de tous qui ne se relit pas à chaque ouverture.

import { test } from 'node:test'
import assert from 'node:assert/strict'
import Database from 'better-sqlite3'
import { Sqlite3Client } from '@libsql/client/sqlite3'
import {
  ADMIN,
  attendre,
  baseDEssai,
  connexionAnimateur,
  cookieDe,
  creerQuiz,
  demarrer,
  ecranCommun,
  ecrire,
  emitAck,
  inscrireProfil,
  invite,
  lancerQuiz,
  qcm,
  type Banc,
  type Invite,
  type Socket,
} from './banc'
import { ProfileStore } from '../src/auth/profiles'
import {
  RELEVE_DE_L_ANNEE_GARDE_MS,
  anneeDe,
  anneeMontree,
  bornesDeLAnnee,
  cleDeSoiree,
  cleDuJour,
  lignesDeSoireeALaBase,
  nichesDe,
  releveDeLAnnee,
  sousThemesDesLignes,
  type EntreeDeLAnnee,
  type LignesDeTous,
} from '../src/core/annee'
import { gainVide, releveVide, type ProfilDAccueil, type ReleveSoiree } from '../../shared/profil'
import { DIVINS } from '../../shared/divins'
import { jourDe } from '../../shared/jour'
import { SOUS_THEMES } from '../../shared/sousThemes'
import { minuitDe } from '../../shared/qg'
import { ECHELLE_DE_KAAMELOTT, NICHE_QUESTIONS_MIN, borneDeWilson, rangDeKaamelott, seuilDesNiches, type AnneeDUnJoueur } from '../../shared/annee'
import type { DuelRaconte, ReleveDesDuels } from '../../shared/duels'

ProfileStore.tirageEclat = () => false

// ── Le compteur du relevé de tous ─────────────────────────────────────────

/** Combien de fois le relevé de tous a lu la base : sa lecture des soirées, la première de son lot, le signe. */
const releves = { n: 0 }
const SIGNE_DU_RELEVE = 'FROM profile_xp WHERE soiree_id >='
const proto = Sqlite3Client.prototype as unknown as Record<'batch', (...args: unknown[]) => Promise<unknown>>
const batchDOrigine = proto.batch
proto.batch = async function (this: unknown, ...args: unknown[]) {
  const instructions = args[0] as (string | { sql: string })[]
  if (instructions.some(i => (typeof i === 'string' ? i : i.sql).replace(/\s+/g, ' ').includes(SIGNE_DU_RELEVE))) releves.n++
  return batchDOrigine.apply(this, args)
}

// ── Le pur : de lignes écrites à la main ──────────────────────────────────

const ANNEE = 2026

/** Une ligne d'expérience de soirée, au format du jour. */
const detail = (r: Partial<ReleveSoiree>, compte = true) =>
  JSON.stringify({ v: 9, gain: { ...gainVide(), reponses: compte ? 10 : 0 }, releve: { ...releveVide(), ...r } })

/** L'instant de Paris d'un jour à une heure : son minuit, et l'heure dite — l'heure d'été comprise. */
const aParis = (jour: string, heure: number, minute = 0) => {
  const [a, m, j] = jour.split('-').map(Number)
  return minuitDe(Date.UTC(a, m - 1, j, 12)) + (heure * 60 + minute) * 60_000
}

const S1 = '2026-03-07-aaaaa-xyzxyz'
const S2 = '2026-09-12-bbbbb-xyzxyz'
const S3 = '2026-11-21-ccccc-xyzxyz'

function lignesDeLEssai(): LignesDeTous {
  const lea = (r: Partial<ReleveSoiree>): Partial<ReleveSoiree> => ({
    questions: 10,
    reponses: 10,
    qcm: 8,
    justes: 6,
    tempsJustesMs: 6 * 3000,
    meilleurTempsMs: 2000,
    quizGagnes: 1,
    podiumsQuiz: 2,
    seulJuste: 1,
    categories: { Histoire: { questions: 8, justes: 6 } },
    joueurs: 4,
    ...r,
  })
  const figurants = Array.from({ length: 9 }, (_, i) => `p-f${i}`)
  return {
    annee: ANNEE,
    soirees: [
      { profil: 'p-lea', espace: 'e1', soiree: S1, creeLe: aParis('2026-03-07', 21), detail: detail(lea({ rang: 2 })) },
      { profil: 'p-lea', espace: 'e1', soiree: S2, creeLe: aParis('2026-09-12', 21), detail: detail(lea({ rang: 1, meilleurTempsMs: 1200 })) },
      { profil: 'p-lea', espace: 'e1', soiree: S3, creeLe: aParis('2026-11-21', 21), detail: detail(lea({ rang: 3 })) },
      { profil: 'p-tom', espace: 'e1', soiree: S1, creeLe: aParis('2026-03-07', 21), detail: detail({ reponses: 10, qcm: 10, justes: 5, rang: 1, joueurs: 4 }) },
      { profil: 'p-tom', espace: 'e1', soiree: S2, creeLe: aParis('2026-09-12', 21), detail: detail({ reponses: 10, qcm: 10, justes: 5, rang: 3, joueurs: 4 }) },
      { profil: 'p-tom', espace: 'e1', soiree: S3, creeLe: aParis('2026-11-21', 21), detail: detail({ reponses: 10, qcm: 10, justes: 5, rang: 0, joueurs: 4 }) },
      { profil: 'p-zoe', espace: 'e2', soiree: '2026-10-03-ddddd-uvwuvw', creeLe: aParis('2026-10-03', 21), detail: detail({ reponses: 10, rang: 1, joueurs: 3 }) },
      // Seule devant son téléphone : elle ne compte pas (invariant 19).
      { profil: 'p-lea', espace: 'e3', soiree: '2026-05-01-eeeee-rstrst', creeLe: aParis('2026-05-01', 21), detail: detail({ reponses: 4, qcm: 4, justes: 4 }, false) },
    ],
    fiches: [
      { espace: 'e1', soiree: S1, quand: aParis('2026-03-07', 20, 30), joueurs: 12 },
      { espace: 'e1', soiree: S2, quand: aParis('2026-09-12', 20, 30), joueurs: 18 },
    ],
    parties: [
      ...['2026-11-02', '2026-11-03', '2026-11-04', '2026-11-09'].map(jour => ({ profil: 'p-lea', jour, commenceeLe: aParis(jour, 23, 12) })),
      ...figurants.map(profil => ({ profil, jour: '2026-06-01', commenceeLe: aParis('2026-06-01', 12) })),
    ],
    duJour: [
      { profil: 'p-lea', categorie: 'Histoire', mois: 10, repondues: 40, justes: 30, chrono: 30, ms: 30 * 4000 },
      ...figurants.map((profil, i) => ({ profil, categorie: 'Sport', mois: 5, repondues: i + 1, justes: 0, chrono: 0, ms: 0 })),
    ],
    campagne: [
      { profil: 'p-lea', mode: 'serie', categorie: 'Sciences', niveau: 'moyen', mois: 2, repondues: 30, justes: 9, nues: 30, nuesJustes: 9 },
      { profil: 'p-lea', mode: 'serie', categorie: 'Sciences', niveau: 'moyen', mois: 10, repondues: 30, justes: 18, nues: 30, nuesJustes: 18 },
      { profil: 'p-lea', mode: 'duel', categorie: 'Sport', niveau: 'facile', mois: 10, repondues: 20, justes: 10, nues: 20, nuesJustes: 10 },
      // Une révision ne mesure rien de son savoir : ses réponses comptent, pas sa précision.
      { profil: 'p-lea', mode: 'revision', categorie: null, niveau: null, mois: 10, repondues: 10, justes: 10, nues: 0, nuesJustes: 0 },
      // Les figurants, chacun soixante QCM faciles, de 10 à 34 bonnes : de quoi classer dix savoirs.
      ...figurants.map((profil, i) => ({ profil, mode: 'serie', categorie: 'Sport', niveau: 'facile', mois: 5, repondues: 60, justes: 10 + 3 * i, nues: 60, nuesJustes: 10 + 3 * i })),
    ],
    heures: [],
    duels: [{ profil: 'p-lea', n: 4 }],
    cabinet: [{ profil: 'p-lea', n: 2 }],
    presences: [
      { jour: '2026-11-05', qui: 'p-lea', premiere: 600 },
      { jour: '2025-12-31', qui: 'p-lea', premiere: 600 },
    ],
    depenses: [],
    eclats: [],
    soldes: [],
  }
}

test('le relevé de tous : les soirées qui comptent, les traits, l’acolyte, une personnalité par joueur', () => {
  const r = releveDeLAnnee(lignesDeLEssai())
  assert.equal(r.sur, 12, 'Léa, Tom, Zoé et neuf figurants')
  assert.equal([...r.personnalites.values()].reduce((a, b) => a + b, 0), r.sur, 'chacun sa personnalité, une seule')
  const lea = r.joueurs.get('p-lea')!
  const t = lea.traits
  assert.equal(t.soirees, 3, 'la soirée jouée seule ne compte pas')
  assert.equal(t.quizGagnes, 3)
  assert.equal(t.seulJuste, 3)
  assert.equal(t.acolyte, 3, 'trois soirées avec Tom')
  assert.equal(t.joursDuJour, 4)
  assert.equal(t.serieDuJour, 3)
  assert.equal(t.duels, 4)
  assert.equal(t.cabinet, 2)
  assert.equal(t.campagne, 70, 'la série et la révision ; le duel compte à part')
  // Ses QCM : 24 en soirée, 40 au quiz du jour, 80 nus en campagne — ni la révision ni une estimation.
  assert.equal(t.qcm, 24 + 40 + 80)
  assert.equal(t.qcmJustes, 18 + 30 + 37)
  assert.deepEqual(t.moities, [
    { qcm: 8 + 30, justes: 6 + 9 },
    { qcm: 16 + 40 + 30 + 20, justes: 12 + 30 + 18 + 10 },
  ])
  // Ses réflexes : 18 en soirée, à 3 s ; 30 au quiz du jour, à 4 s.
  assert.equal(t.reflexes, 48)
  assert.equal(t.reflexeMoyenMs, Math.round((18 * 3000 + 30 * 4000) / 48))
  // Ses jours : trois soirées, quatre quiz du jour, une présence — celle de l'an passé n'en est pas.
  assert.equal(t.joursActifs, 8)
  assert.equal(t.joursDuWeekEnd, 3, 'ses trois soirées, trois samedis')
  assert.equal(t.heures.reduce((a, b) => a + b, 0), 8)
  assert.equal(t.heures[23], 4, 'ses quiz du jour à 23 h 12')
  assert.equal(t.heures[20], 2, 'ses deux soirées rangées, à leur première question')
  assert.equal(t.heures[21], 1, 'celle sans fiche, à son premier crédit')
  assert.equal(t.heures[10], 1, 'sa présence au QG, à 10 h')
  assert.deepEqual(t.categories, { Histoire: { qcm: 64, justes: 48 }, Sciences: { qcm: 60, justes: 27 }, Sport: { qcm: 20, justes: 10 } })
  assert.equal(r.joueurs.get('p-tom')!.traits.acolyte, 3)
  assert.equal(r.joueurs.get('p-zoe')!.traits.acolyte, 0, 'seule profil de sa soirée')
  assert.equal(r.totaux.length, 12)
})

/** Ce que l'année de Léa lit d'elle, d'après les lignes de l'essai. */
function entreeDeLea(maj: Partial<EntreeDeLAnnee> = {}): EntreeDeLAnnee {
  const releve = releveDeLAnnee(lignesDeLEssai())
  const coup = { cle: `e1|${S1}`, partie: 'p1', q: 2, sienne: 1 as const, ms: 5000, repondues: 12, justes: 1 }
  const piege = { cle: `e1|${S2}`, partie: 'p2', q: 3, sienne: 0 as const, ms: null, repondues: 10, justes: 9 }
  // Une salle de trois : elle ne dit rien d'un coup de génie.
  const petite = { cle: `e1|${S3}`, partie: 'p3', q: 0, sienne: 1 as const, ms: 7000, repondues: 3, justes: 1 }
  const duel = (contre: string, serie: string, justes: number, sesJustes: number, le: string): DuelRaconte => ({ serie, contre, justes, sesJustes, finiLe: aParis(le, 18) })
  const racontes = [
    duel('p-tom', 'd1', 8, 5, '2026-10-01'),
    duel('p-tom', 'd2', 6, 7, '2026-10-02'),
    duel('p-tom', 'd3', 9, 2, '2026-10-03'),
    duel('', 'd4', 9, 2, '2026-10-04'),
    duel('p-zoe', 'd5', 9, 2, '2026-10-05'),
    duel('p-zoe', 'd6', 9, 2, '2026-10-06'),
    // L'an passé : ni dans le compte, ni rival.
    duel('p-zoe', 'd7', 9, 2, '2025-10-06'),
    duel('p-zoe', 'd8', 9, 2, '2025-10-07'),
  ]
  const ecarts: ReleveDesDuels['ecarts'] = new Map([
    ['d1', { avant: 1000, ecart: 13 }],
    ['d2', { avant: 1013, ecart: -5 }],
    ['d3', { avant: 1008, ecart: 13 }],
    ['d4', { avant: 1021, ecart: 4 }],
    ['d5', { avant: 1025, ecart: 12 }],
    ['d6', { avant: 1037, ecart: -40 }],
    ['d7', { avant: 900, ecart: 10 }],
    ['d8', { avant: 910, ecart: 10 }],
  ])
  return {
    aujourdhui: '2026-12-07',
    releve,
    profil: 'p-lea',
    moi: { nom: 'Léa', avatar: '🦊' },
    creeLe: '2026-02-01',
    reponsesDuJour: [
      { jour: '2026-11-02', question: 0, ms: 900, juste: true },
      { jour: '2026-11-02', question: 1, ms: 15_000, juste: true },
      { jour: '2026-11-02', question: 2, ms: 31_000, juste: true },
      { jour: '2026-11-02', question: 3, ms: 2_000, juste: false },
    ],
    justesDeCampagne: [{ heure: Math.floor(aParis('2026-11-10', 10) / 3_600_000), n: 90 }],
    questionsDeSoiree: [coup, piege, petite],
    textes: new Map([
      [cleDuJour('2026-11-02', 0), { texte: 'La capitale de l’Australie ?', reponse: 'Canberra' }],
      [cleDeSoiree(coup), { texte: 'L’année des Simpson ?', reponse: '1989' }],
      [cleDeSoiree(piege), { texte: 'Les pattes d’une araignée ?', reponse: '8' }],
    ]),
    champion: 2,
    hotes: new Map([['e1', 'Hugo']]),
    duels: { releve: { ecarts } as ReleveDesDuels, racontes },
    joueurs: new Map([
      ['p-tom', { nom: 'Tom', avatar: '🐸' }],
      ['p-zoe', { nom: 'Zoé', avatar: '🐙' }],
    ]),
    masques: new Set(),
    collection: {
      avatars: 12,
      legendaires: ['phenix', DIVINS[0].key],
      compagnon: { nom: 'Nox', espece: 'Le Loup', depuis: '2026-11-19' },
      achats: [
        { nom: 'Le Loup', prix: 1000 },
        { nom: null, prix: 50 },
        { nom: 'Un sablier', prix: 200 },
      ],
    },
    sousThemes: [],
    base: null,
    exclus: new Set(),
    ...maj,
  }
}

test('l’année d’un joueur, de ses lectures : chaque écran dit ce qu’il a, rien d’un Divin', () => {
  const a = anneeDe(entreeDeLea())
  assert.equal(a.annee, ANNEE)
  assert.deepEqual(a.ouverture, { depuis: '2026-03-07', joursActifs: 8 })
  // 30 en soirée, 40 au quiz du jour, 70 en campagne, 20 en duel.
  assert.equal(a.total.questions, 160)
  assert.deepEqual(
    a.total.parMode.map(m => [m.mode, m.questions]),
    [
      ['soirees', 30],
      ['jour', 40],
      ['campagne', 70],
      ['duels', 20],
    ],
  )
  assert.equal(a.total.plusQue, 11 / 12, 'plus que les onze autres')
  // 6 + 6 en soirée, 3 au quiz du jour, puis 90 en campagne le 10 novembre : la centième y tombe.
  assert.deepEqual(a.total.jalon, { justes: 100, le: '2026-11-10' })

  assert.deepEqual(a.soirees, {
    nombre: 3,
    quizGagnes: 3,
    podiums: 6,
    parMois: [0, 0, 1, 0, 0, 0, 0, 0, 1, 0, 1, 0],
    hotes: 1,
    qg: { nom: 'Hugo', soirees: 3 },
    plusGrande: { le: '2026-09-12', invites: 18, chez: 'Hugo' },
  })

  assert.ok(a.reflexe)
  assert.equal(a.reflexe.record.ms, 900, 'le quiz du jour bat les soirées (1,2 s)')
  assert.deepEqual(a.reflexe.record.question, { texte: 'La capitale de l’Australie ?', reponse: 'Canberra', le: '2026-11-02', chez: null })
  assert.equal(a.reflexe.histogramme.length, 20)
  assert.equal(a.reflexe.histogramme[0], 1)
  assert.equal(a.reflexe.histogramme[15], 1)
  assert.equal(a.reflexe.histogramme[19], 1, '31 s, dans la dernière case')
  assert.equal(a.reflexe.histogramme[5], 1, 'le coup de génie, à 5 s')
  assert.equal(a.reflexe.histogramme[7], 1)
  assert.equal(a.reflexe.plusVifQue, null, 'trop peu de joueurs ont assez de réflexes pour comparer')

  assert.deepEqual(a.categories?.reine, { categorie: 'Histoire', qcm: 64, justes: 48 })
  assert.equal(a.categories?.beteNoire?.categorie, 'Sciences')
  assert.ok(Math.abs((a.categories?.beteNoire?.progres ?? 0) - 0.3) < 1e-9, 'de 30 % en mars à 60 % en novembre')

  assert.deepEqual(a.genie, {
    coup: { texte: 'L’année des Simpson ?', reponse: '1989', le: '2026-03-07', chez: 'Hugo', salle: 12, justes: 1 },
    piege: { texte: 'Les pattes d’une araignée ?', reponse: '8', le: '2026-09-12', chez: 'Hugo', part: 0.9 },
  })

  assert.ok(a.calendrier)
  assert.deepEqual(a.calendrier.jours, ['2026-11-02', '2026-11-03', '2026-11-04', '2026-11-09'])
  assert.equal(a.calendrier.serie, 3)
  assert.equal(a.calendrier.heure, 23 * 60 + 12)
  assert.deepEqual(a.calendrier.jourFetiche, { jour: 0, fois: 2, sur: 6 }, 'deux lundis sur les six depuis son premier')
  assert.equal(a.calendrier.champion, 2)

  assert.deepEqual(a.duels, { nombre: 6, victoires: 5, coteMax: { cote: 1037, le: '2026-10-05' } })
  assert.deepEqual(a.rival, { adversaire: { nom: 'Tom', avatar: '🐸' }, duels: 3, victoires: 2, defaites: 1 })
  assert.deepEqual(a.acolyte, { ami: { nom: 'Tom', avatar: '🐸' }, soirees: 3, podiumsEnsemble: 2, devant: 2 })

  assert.deepEqual(a.collection, {
    avatars: 12,
    legendaires: ['phenix'],
    compagnon: { nom: 'Nox', espece: 'Le Loup', depuis: '2026-11-19' },
    depenses: 1250,
    plusBelAchat: { nom: 'Le Loup', prix: 1000 },
  })
  for (const d of DIVINS) assert.ok(!JSON.stringify(a).includes(d.key), `${d.key} dans l'année`)

  assert.equal(a.personnalite.sur, 12)
  assert.equal(a.personnalite.ont, entreeDeLea().releve.personnalites.get(a.personnalite.cle))

  // Son niveau façon Kaamelott : dix savoirs classés — les neuf figurants et elle —, et elle en dépasse cinq. Ses QCM
  // faciles (10 sur 20) battent ce que tous y font (208 sur 560) ; ses moyens, à elle seule, en sont l'attendu.
  assert.deepEqual(a.kaamelott, { rang: rangDeKaamelott(0.5), plusQue: 0.5 })
  // La moitié des joueurs dépassée : la septième des treize marches du propriétaire.
  assert.equal(ECHELLE_DE_KAAMELOTT[a.kaamelott!.rang].nom, 'Guenièvre')
  // Rien à dire des autres écrans du second lot : ni sous-thème, ni base lue, ni savoir assez proche, ni record.
  assert.deepEqual([a.niches, a.base, a.jumeau, a.records], [null, null, null, null])
  assert.equal(entreeDeLea().releve.reponsesDeTous, 160 + 30 + 10 + 9 * 60 + 45, 'les réponses de tous, comptées comme le total de chacun')
})

test('un rival masqué cède sa place, un acolyte qu’on ne peut nommer aussi ; sans rien, les écrans se taisent', () => {
  const masque = anneeDe(entreeDeLea({ masques: new Set(['p-tom']) }))
  assert.equal(masque.rival?.adversaire.nom, 'Zoé', 'le suivant, deux duels contre elle')
  assert.equal(masque.acolyte?.ami.nom, 'Tom', 'une soirée ne masque personne')
  const parti = anneeDe(entreeDeLea({ joueurs: new Map() }))
  assert.equal(parti.rival, null, 'suspendus ou partis, ils ne se nomment pas')
  assert.equal(parti.acolyte, null)

  // Une joueuse qui n'a rien fait de l'année : ses écrans se taisent, sa personnalité reste.
  const rien = anneeDe({ ...entreeDeLea(), profil: 'p-personne', reponsesDuJour: [], justesDeCampagne: [], questionsDeSoiree: [], duels: null, champion: 0, collection: { avatars: 0, legendaires: [], compagnon: null, achats: [] } })
  assert.deepEqual(
    [rien.soirees, rien.reflexe, rien.categories, rien.genie, rien.calendrier, rien.rival, rien.duels, rien.acolyte, rien.collection, rien.niches, rien.base, rien.kaamelott, rien.jumeau, rien.records],
    [null, null, null, null, null, null, null, null, null, null, null, null, null, null],
  )
  assert.deepEqual(rien.ouverture, { depuis: '2026-02-01', joursActifs: 0 })
  assert.equal(rien.personnalite.cle, 'pousse')
  assert.equal(rien.personnalite.ont, 0)
  assert.equal(rien.personnalite.rarete, null)
  assert.equal(rien.total.questions, 0)
})

// ── Le second lot : niches, base, jumeau, records ─────────────────────────

/** Ses QCM du quiz du jour, catégorie par catégorie : vingt chacune, ses bonnes réponses dans l'ordre de `CINQ`. */
const CINQ = ['Histoire', 'Géographie', 'Sciences', 'Sport', 'Musique']
const savoirDe = (profil: string, justes: readonly number[]) => justes.map((j, i) => ({ profil, categorie: CINQ[i], mois: 10, repondues: 20, justes: j, chrono: 0, ms: 0 }))

function lignesDuSecondLot(): LignesDeTous {
  return {
    annee: ANNEE,
    soirees: [],
    fiches: [],
    parties: [],
    duJour: [
      ...savoirDe('p-moi', [16, 12, 8, 10, 14]),
      // Ana, à un point près ici et là ; Max et Sam, au point près — mais l'un masqué, l'autre suspendu.
      ...savoirDe('p-ana', [15, 12, 9, 10, 13]),
      ...savoirDe('p-max', [16, 12, 8, 10, 14]),
      ...savoirDe('p-sam', [16, 12, 8, 10, 14]),
      // Quatre catégories en commun seulement : rien à comparer.
      ...savoirDe('p-loin', [16, 12, 8, 10]),
      ...savoirDe('p-autre', [4, 20, 20, 0, 2]),
    ],
    campagne: [],
    heures: [],
    duels: [],
    cabinet: [],
    presences: [],
    depenses: [
      { profil: 'p-moi', n: 1200 },
      { profil: 'p-ana', n: 300 },
      { profil: 'p-max', n: 5000 },
    ],
    eclats: [
      { profil: 'p-ana', n: 3 },
      { profil: 'p-moi', n: 3 },
      { profil: 'p-sam', n: 9 },
    ],
    soldes: [
      { profil: 'p-moi', solde: 500, suspendu: false },
      { profil: 'p-ana', solde: 700, suspendu: false },
      { profil: 'p-max', solde: 9000, suspendu: false },
      { profil: 'p-sam', solde: 8000, suspendu: true },
      { profil: 'p-loin', solde: 0, suspendu: false },
    ],
  }
}

function entreeDuSecondLot(profil: string, exclus: readonly string[]): EntreeDeLAnnee {
  const releve = releveDeLAnnee(lignesDuSecondLot())
  const montre = (nom: string) => ({ nom, avatar: '🦊' })
  return {
    ...entreeDeLea(),
    releve,
    profil,
    moi: montre(profil),
    reponsesDuJour: [],
    justesDeCampagne: [],
    questionsDeSoiree: [],
    textes: new Map(),
    champion: 0,
    hotes: new Map(),
    duels: null,
    // Max est nommable — c'est le masque qui l'écarte, pas l'absence de sa fiche.
    joueurs: new Map(['p-ana', 'p-max', 'p-autre', 'p-moi'].filter(id => id !== profil).map(id => [id, montre(id)])),
    masques: new Set(),
    collection: { avatars: 0, legendaires: [], compagnon: null, achats: [] },
    sousThemes: [
      { sousTheme: 'Football', categorie: 'Sport', questions: 30, justes: 27 },
      { sousTheme: 'Guerres et batailles', categorie: 'Histoire', questions: 36, justes: 9 },
      // Sous le seuil — la médiane de ses sous-thèmes, 27 — : quinze sur quinze ne font pas une niche, ni la moitié de vingt-quatre un angle mort.
      { sousTheme: 'Rugby', categorie: 'Sport', questions: 15, justes: 15 },
      { sousTheme: 'Tennis', categorie: 'Sport', questions: 24, justes: 12 },
    ],
    base: { questions: 1000, vues: 120 },
    exclus: new Set(exclus),
  }
}

test('le second lot : ses niches, la base, son jumeau et les records — ni un masqué ni un suspendu n’y paraît', () => {
  const a = anneeDe(entreeDuSecondLot('p-moi', ['p-max', 'p-sam']))
  assert.deepEqual(a.niches, {
    forte: { sousTheme: 'Football', categorie: 'Sport', questions: 30, justes: 27 },
    faible: { sousTheme: 'Guerres et batailles', categorie: 'Histoire', questions: 36, justes: 9 },
  })
  assert.deepEqual(a.base, { questions: 1000, vues: 120, reponsesDeTous: 6 * 100 - 20, siennes: 100 })

  // Son jumeau : Ana, pas Max ni Sam qui lui ressemblent au point près.
  assert.equal(a.jumeau?.ami.nom, 'p-ana')
  assert.ok(Math.abs((a.jumeau?.ressemblance ?? 0) - (1 - 0.15 / 5)) < 1e-9)
  assert.deepEqual(
    a.jumeau?.categories.map(c => [c.categorie, c.toi, c.lui]),
    [
      ['Histoire', 0.8, 0.75],
      ['Musique', 0.7, 0.65],
      ['Géographie', 0.6, 0.6],
      ['Sport', 0.5, 0.5],
      ['Sciences', 0.4, 0.45],
    ],
    'de sa plus forte à sa plus faible',
  )

  // Les records : Max (masqué) et Sam (suspendu) ne les tiennent pas, et n'y comptent pas.
  assert.deepEqual(a.records, {
    riche: { detenteur: { nom: 'p-ana', avatar: '🦊' }, valeur: 700, toi: false, rang: 2, sur: 2 },
    depensier: { detenteur: { nom: 'p-moi', avatar: '🦊' }, valeur: 1200, toi: true, rang: 1, sur: 2 },
    // Trois Éclats chacun, Ana et lui : à égalité en tête, il se voit en tête.
    eclats: { detenteur: { nom: 'p-moi', avatar: '🦊' }, valeur: 3, toi: true, rang: 1, sur: 2 },
  })
  assert.equal(a.kaamelott, null, 'aucun savoir classé : ni campagne ni duel')

  // Le masqué se voit lui-même, comme dans tout classement : sa place, parmi les autres qu'on compte.
  const max = anneeDe(entreeDuSecondLot('p-max', ['p-sam']))
  assert.deepEqual(max.records?.riche, { detenteur: { nom: 'p-max', avatar: '🦊' }, valeur: 9000, toi: true, rang: 1, sur: 3 })
  assert.deepEqual(max.records?.depensier, { detenteur: { nom: 'p-max', avatar: '🦊' }, valeur: 5000, toi: true, rang: 1, sur: 3 })
  assert.equal(max.records?.eclats?.rang, null, 'aucun Éclat : sur aucune marche')

  // Une seule niche jugée, pas de faible ; aucune, pas d'écran.
  const seule = anneeDe({ ...entreeDuSecondLot('p-moi', []), sousThemes: [{ sousTheme: 'Football', categorie: 'Sport', questions: 20, justes: 18 }] })
  assert.deepEqual(seule.niches?.faible, null)
  assert.equal(anneeDe({ ...entreeDuSecondLot('p-moi', []), sousThemes: [{ sousTheme: 'Rugby', categorie: 'Sport', questions: 7, justes: 7 }] }).niches, null)
  // Une base qui ne se lit pas, ou vide : pas d'écran.
  assert.equal(anneeDe({ ...entreeDuSecondLot('p-moi', []), base: null }).base, null)
  assert.equal(anneeDe({ ...entreeDuSecondLot('p-moi', []), base: { questions: 0, vues: 0 } }).base, null)
})

test('ses sous-thèmes : celui que la série a gardé, sinon celui que la base dit de la question, sous son nom du catalogue', () => {
  const base = { laQuestion: (id: string) => (id.startsWith('essai') ? { categorie: 'Histoire', sousTheme: 'guerres' } : null) }
  assert.deepEqual(
    sousThemesDesLignes(
      [
        [null, 'football', 'Sport', 6, 5],
        [null, 'football', 'Sport', 2, 2],
        ['essai001', null, null, 4, 1],
        ['essai002', null, 'Histoire', 4, 3],
        // Retirée de la base, et sa série ne disait rien : elle ne se range nulle part.
        ['partie', null, null, 3, 3],
      ],
      base,
    ),
    [
      { sousTheme: 'Football', categorie: 'Sport', questions: 8, justes: 7 },
      { sousTheme: 'Guerres et batailles', categorie: 'Histoire', questions: 8, justes: 4 },
    ],
  )
  assert.deepEqual(sousThemesDesLignes([['essai001', null, null, 4, 1]], null), [], 'sans base, une série d’avant ne dit rien')
  // Le même sous-thème, d'un mode à l'autre — la série, le quiz du jour, une soirée, le Grand Prix — : une seule niche, leur somme.
  assert.deepEqual(
    sousThemesDesLignes(
      [
        [null, 'football', 'Sport', 6, 5],
        [null, 'football', 'Sport', 5, 5],
        ['essai003', null, null, 3, 2],
        ...lignesDeSoireeALaBase(
          [
            ['e1|soiree-1', 'base-essai004', 1, 2, 1],
            // Une estimation de la base, une soirée d'une autre année, une question écrite à la main : rien.
            ['e1|soiree-1', 'base-essai005', 0, 1, 0],
            ['e1|soiree-0', 'base-essai006', 1, 1, 1],
            ['e1|soiree-1', 'q-ecrite', 1, 1, 1],
          ],
          new Set(['e1|soiree-1']),
        ),
      ],
      { laQuestion: (id: string) => (id.startsWith('essai') ? { categorie: 'Sport', sousTheme: 'football' } : null) },
    ),
    [{ sousTheme: 'Football', categorie: 'Sport', questions: 16, justes: 13 }],
  )
})

// ── Les niches : un seuil qui suit son volume, un classement qui tient compte du nombre ──

const niche = (sousTheme: string, questions: number, justes: number, categorie = 'Sport') => ({ sousTheme, categorie, questions, justes })

test('les niches : à sept mille réponses, un sous-thème de quinze n’est pas son angle mort ; à cent, quinze suffisent', () => {
  // Quarante-neuf sous-thèmes de 143 réponses, autour de 70 %, et un de quinze à 20 % : 7 022 réponses.
  const beaucoup = Array.from({ length: 49 }, (_, i) => niche(`Sous-thème ${String(i).padStart(2, '0')}`, 143, 93 + (i % 15)))
  const tous = [...beaucoup, niche('Rugby', 15, 3)]
  assert.equal(seuilDesNiches(tous.map(n => n.questions)), 143, 'la médiane de ses sous-thèmes')
  const n = nichesDe(tous)
  assert.ok(n?.faible)
  assert.notEqual(n.faible.sousTheme, 'Rugby', 'quinze réponses ne sont pas représentatives')
  assert.equal(n.faible.justes, 93, 'l’angle mort, le moins réussi des plus joués')
  assert.equal(n.forte.justes, 107)

  // À cent réponses, le seuil est le plancher : la médiane (10) est en dessous.
  const cent = [niche('Football', 50, 40), niche('Tennis', 15, 6), niche('Rugby', 10, 10), niche('Golf', 10, 2), niche('Voile', 8, 8), niche('Judo', 7, 0)]
  assert.equal(
    cent.reduce((s, x) => s + x.questions, 0),
    100,
  )
  assert.equal(seuilDesNiches(cent.map(x => x.questions)), NICHE_QUESTIONS_MIN)
  assert.equal(NICHE_QUESTIONS_MIN, 15)
  // Dix sur dix au rugby ne font pas une niche : sous quinze, même fort.
  assert.deepEqual(nichesDe(cent), { forte: niche('Football', 50, 40), faible: niche('Tennis', 15, 6) })

  // Rien joué, le plancher ; un seul sous-thème au seuil, sa niche sans angle mort.
  assert.equal(seuilDesNiches([]), NICHE_QUESTIONS_MIN)
  assert.equal(nichesDe([]), null)
  assert.deepEqual(nichesDe([niche('Football', 15, 9)]), { forte: niche('Football', 15, 9), faible: null })
  assert.equal(nichesDe([niche('Football', 14, 14)]), null)
  // Une médiane entre deux comptes se lit au-dessus : au moins 17,5 réponses, c'est 18.
  assert.equal(seuilDesNiches([15, 20, 30, 5]), 18)
})

test('les niches : 92 % sur trois cents passent devant 100 % sur vingt, 45 % sur quatre cents est plus sûrement faible que 40 % sur vingt', () => {
  assert.ok(borneDeWilson(276, 300, 'basse') > borneDeWilson(20, 20, 'basse'))
  assert.ok(borneDeWilson(180, 400, 'haute') < borneDeWilson(8, 20, 'haute'))
  assert.deepEqual([borneDeWilson(0, 0, 'basse'), borneDeWilson(0, 0, 'haute')], [0, 1], 'sans réponse, tout est possible')
  for (const [j, q] of [
    [0, 10],
    [10, 10],
    [7, 30],
  ]) {
    const [bas, haut] = [borneDeWilson(j, q, 'basse'), borneDeWilson(j, q, 'haute')]
    assert.ok(bas >= 0 && bas <= j / q && j / q <= haut && haut <= 1, `${j} sur ${q} : ${bas} ≤ ${j / q} ≤ ${haut}`)
  }
  const n = nichesDe([niche('Histoire', 300, 276), niche('Cinéma', 20, 20), niche('Golf', 20, 8), niche('Chimie', 400, 180), niche('Voile', 15, 7)])
  assert.equal(n?.forte.sousTheme, 'Histoire', '100 % sur vingt peut être de la chance')
  assert.equal(n?.faible?.sousTheme, 'Chimie', '40 % sur vingt peut être de la malchance')
  // Un angle mort mieux réussi que la niche n'en est pas un.
  assert.deepEqual(nichesDe([niche('Histoire', 300, 276), niche('Cinéma', 20, 20), niche('Voile', 15, 15), niche('Golf', 15, 15)]), {
    forte: niche('Histoire', 300, 276),
    faible: null,
  })
})

// ── Kaamelott : chaque réponse à sa source et à sa marche ──

test('Kaamelott : un joueur du seul quiz du jour a son personnage, comparé au quiz du jour à la même marche', () => {
  const jour = (profil: string, difficulte: number, repondues: number, justes: number) => ({ profil, categorie: 'Histoire', mois: 3, difficulte, repondues, justes, chrono: 0, ms: 0 })
  const lignes: LignesDeTous = {
    ...lignesDuSecondLot(),
    duJour: [
      // Lui : le quiz du jour seul, soixante réponses « difficiles » (une 4 de la réserve), la moitié trouvées.
      jour('p-seul', 4, 60, 30),
      // Dix autres au même niveau du quiz du jour, de 24 à 51 sur 60.
      ...Array.from({ length: 10 }, (_, i) => jour(`p-j${i}`, 4, 60, 24 + 3 * i)),
      // Sans difficulté connue, rien pour le niveau.
      { profil: 'p-seul', categorie: 'Sport', mois: 3, difficulte: null, repondues: 40, justes: 40, chrono: 0, ms: 0 },
    ],
    // La campagne, à la même marche, ne se trouve qu'à 10 % : elle ne fait pas l'attendu du quiz du jour.
    campagne: Array.from({ length: 5 }, (_, i) => ({ profil: `p-c${i}`, mode: 'serie', categorie: 'Histoire', niveau: 'difficile', mois: 3, repondues: 60, justes: 6, nues: 60, nuesJustes: 6 })),
  }
  const r = releveDeLAnnee(lignes)
  // L'attendu de « jour|difficile » : 30 + (24 + … + 51) sur 660 réponses.
  const attendu = (30 + Array.from({ length: 10 }, (_, i) => 24 + 3 * i).reduce((a, b) => a + b, 0)) / 660
  assert.ok(Math.abs((r.joueurs.get('p-seul')?.savoir ?? NaN) - (0.5 - attendu)) < 1e-12, 'comparé au quiz du jour, pas à la campagne')
  assert.ok(Math.abs((r.joueurs.get('p-c0')?.savoir ?? NaN) - 0) < 1e-12, 'la campagne, à sa propre réussite')
  const a = anneeDe({ ...entreeDuSecondLot('p-seul', []), releve: r })
  assert.ok(a.kaamelott, 'le seul quiz du jour suffit')
  // Deux des dix autres font moins bien que lui (24 et 27), un autant (30), sept mieux ; les cinq de la campagne, à
  // zéro de leur attendu, au-dessus de lui.
  assert.equal(a.kaamelott.plusQue, 2 / 16)
  assert.equal(a.kaamelott.rang, rangDeKaamelott(2 / 16))
})

test('l’année montrée : celle du calendrier, celle d’avant en janvier', () => {
  assert.equal(anneeMontree('2026-12-07'), 2026)
  assert.equal(anneeMontree('2027-01-31'), 2026)
  assert.equal(anneeMontree('2027-02-01'), 2027)
  const b = bornesDeLAnnee(2026)
  assert.equal(jourDe(b.debutMs), '2026-01-01')
  assert.equal(jourDe(b.debutMs - 1), '2025-12-31')
  assert.equal(jourDe(b.finMs), '2027-01-01')
  assert.deepEqual(
    b.mois.map(m => [jourDe(m), jourDe(m - 1).slice(5, 7)]),
    Array.from({ length: 11 }, (_, i) => [`2026-${String(i + 2).padStart(2, '0')}-01`, String(i + 1).padStart(2, '0')]),
  )
})

// ── Par un serveur jetable ────────────────────────────────────────────────

const lire = <T = any>(banc: Banc, cookie: string | undefined, chemin: string) =>
  fetch(`${banc.url}${chemin}`, { headers: cookie ? { Cookie: cookie } : {} }).then(async r => ({ status: r.status, corps: (await r.json()) as T }))
const changer = (banc: Banc, admin: string, etat: string) => ecrire(banc.url, '/api/admin/maintenance/pages/annee', { etat }, admin, 'PUT')
const idDe = async (banc: Banc, cookie: string) => (await lire(banc, cookie, '/api/joueur/moi?leger')).corps.profile.id as string
const annoncesDe = async (banc: Banc, cookie: string) => ((await lire<{ profile: ProfilDAccueil }>(banc, cookie, '/api/joueur/moi?accueil')).corps.profile.annonces ?? []).filter(a => a.sorte === 'annee')

test('sans profil, 401 ; « bientôt », fermée à qui attend, ouverte à son testeur et à l’administrateur', async () => {
  const banc = await demarrer()
  try {
    assert.equal((await lire(banc, undefined, '/api/joueur/annee')).status, 401, 'un anonyme n’a pas d’année (invariant 8)')
    const lea = await inscrireProfil(banc.url, 'lea', 'Léa', '🦊')
    // Elle naît bientôt disponible : Léa ne lit rien, ni sa porte ne s'ouvre, ni l'accueil ne l'annonce.
    assert.deepEqual((await lire(banc, lea, '/api/joueur/annee')).corps, { fermee: 'bientot' })
    assert.equal((await ecrire(banc.url, '/api/joueur/annee/vue', {}, lea)).status, 423)
    assert.deepEqual(await annoncesDe(banc, lea), [])

    // Son testeur la voit en avant-première, et l'accueil la lui annonce.
    const animateur = await connexionAnimateur(banc.url)
    assert.equal((await ecrire(banc.url, `/api/admin/maintenance/pages/annee/testeurs/${await idDe(banc, lea)}`, {}, animateur, 'PUT')).status, 200)
    const sienne = (await lire<AnneeDUnJoueur>(banc, lea, '/api/joueur/annee')).corps
    assert.equal(sienne.annee, anneeMontree(jourDe(Date.now())))
    assert.equal(sienne.joueur.nom, 'Léa')
    assert.equal(sienne.personnalite.cle, 'pousse', 'rien joué : la Jeune Pousse')
    assert.deepEqual(await annoncesDe(banc, lea), [{ id: `annee:${sienne.annee}`, sorte: 'annee', annee: sienne.annee }])

    // L'administrateur, reconnu par la session de sa console (`estLAdministrateur`), sur un profil qui n'est pas testeur ;
    // le même profil, sans elle, attend comme les autres.
    const tom = await inscrireProfil(banc.url, 'tom', 'Tom', '🐸')
    assert.deepEqual((await lire(banc, tom, '/api/joueur/annee')).corps, { fermee: 'bientot' })
    const admin = `${tom}; ${animateur}`
    assert.equal((await lire<AnneeDUnJoueur>(banc, admin, '/api/joueur/annee')).corps.annee, sienne.annee)
    assert.equal((await annoncesDe(banc, admin)).length, 1, 'il la voit en avant-première, l’accueil la lui annonce')

    // En maintenance : plus son testeur — ce qui ne marche pas ne s'essaie pas —, toujours l'administrateur.
    assert.equal((await changer(banc, animateur, 'maintenance')).status, 200)
    assert.deepEqual((await lire(banc, lea, '/api/joueur/annee')).corps, { fermee: 'maintenance' })
    assert.deepEqual(await annoncesDe(banc, lea), [], 'fermée, l’accueil ne l’annonce plus')
    assert.equal((await lire<AnneeDUnJoueur>(banc, admin, '/api/joueur/annee')).corps.annee, sienne.annee)

    // Le drapeau tient : un démarrage ne la referme pas derrière l'administrateur qui l'a ouverte.
    assert.equal((await changer(banc, animateur, 'ouverte')).status, 200)
    await banc.redemarrer()
    assert.equal((await lire<AnneeDUnJoueur>(banc, lea, '/api/joueur/annee')).corps.annee, sienne.annee)
  } finally {
    await banc.close()
  }
})

// ── Une soirée et un quiz du jour ────────────────────────────────────────

/** Joue un quiz de bout en bout depuis l'écran commun, puis le referme. */
async function jouerQuiz(host: Socket, quizId: string, questions: [Invite, number][][]) {
  const vue = (sessionId: string, pred: (v: any) => boolean, quoi: string) => attendre<any>(host, 'session:view', p => p.sessionId === sessionId && pred(p.view), quoi, 15_000)
  const sessionId = await lancerQuiz(host, quizId)
  let suivante = vue(sessionId, v => v.phase === 'question' && v.qIndex === 0, 'la première question')
  for (let q = 0; q < questions.length; q++) {
    await suivante
    const revelee = vue(sessionId, v => v.phase === 'reveal' && v.qIndex === q, `la révélation ${q + 1}`)
    for (const [qui, choice] of questions[q]) {
      const ack = await emitAck<any>(qui.socket, 'player:action', { sessionId, action: { type: 'answer', choice } })
      assert.equal(ack.ok, true, `réponse ${q + 1} refusée : ${ack.error}`)
    }
    await revelee
    suivante = q + 1 < questions.length ? vue(sessionId, v => v.phase === 'question' && v.qIndex === q + 1, `la question ${q + 2}`) : vue(sessionId, v => v.phase === 'finished', 'le podium')
    ;(host as any).emit('host:command', { sessionId, command: { type: 'next' } })
  }
  await suivante
  ;(host as any).emit('host:endSession', { sessionId })
}

async function clore(host: Socket) {
  const toast = attendre<any>(host, 'toast', () => true, 'la soirée close', 15_000)
  ;(host as any).emit('host:closeParty', {})
  assert.equal((await toast).kind, 'info')
}

/** Le tirage du jour, lu en base : la bonne réponse de chaque question. */
function tirage(banc: Banc, jour: string): { bonne: number; reponses: string[] }[] {
  const db = new Database(banc.quizDbUrl.replace(/^file:/, ''), { readonly: true, fileMustExist: true })
  try {
    const r = db.prepare('SELECT questions FROM jour_tirages WHERE jour = ?').get(jour) as { questions: string } | undefined
    return r ? JSON.parse(r.questions) : []
  } finally {
    db.close()
  }
}

test('ouverte, une année cohérente après une soirée et un quiz du jour ; l’annonce jusqu’à la page vue ; le relevé gardé', async () => {
  // L'horloge du serveur au 15 décembre de l'année des soirées, à midi à Paris : la soirée se date à l'horloge de la
  // machine, et l'année montrée reste la sienne.
  const annee = Number(jourDe(Date.now()).slice(0, 4))
  const horloge = { t: Date.UTC(annee, 11, 15, 11) }
  const JOUR = jourDe(horloge.t)
  // Une base de la campagne d'essai, quarante questions d'histoire : la base que l'écran compare, et ce qu'il en a vu.
  const banc = await demarrer({ horlogeDuJour: () => horloge.t, baseDeLaCampagne: baseDEssai(40) })
  try {
    const animateur = await connexionAnimateur(banc.url)
    const leaCookie = await inscrireProfil(banc.url, 'lea', 'Léa', '🦊')
    const tomCookie = await inscrireProfil(banc.url, 'tom', 'Tom', '🐸')
    assert.equal((await changer(banc, animateur, 'ouverte')).status, 200)

    // Une soirée de quatre : Léa seule à trouver la première, seule à rater la deuxième. Ses questions viennent de la
    // base, comme d'un quiz tout prêt (`base-…`) : la base d'essai les range, et ses niches les comptent.
    const quiz = await creerQuiz(
      banc.url,
      animateur,
      [
        qcm('Le premier épisode des Simpson ?', ['1989', '1995']),
        qcm('Combien de pattes à une araignée ?', ['Huit', 'Six']),
        qcm('La capitale du Canada ?', ['Ottawa', 'Toronto']),
        qcm('Le plus long fleuve de France ?', ['La Loire', 'La Seine']),
        qcm('Le symbole chimique de l’or ?', ['Au', 'Ag']),
      ].map((q, i) => ({ ...q, id: `base-essai01${i}` })),
    )
    const host = await ecranCommun(banc.url, animateur)
    const lea = await invite(banc.url, 'Léa', '🦊', { cookie: leaCookie })
    const tom = await invite(banc.url, 'Tom', '🐸', { cookie: tomCookie })
    const bob = await invite(banc.url, 'Bob', '🐻')
    const dora = await invite(banc.url, 'Dora', '🐙')
    await jouerQuiz(host, quiz, [
      [[lea, 0], [tom, 1], [bob, 1], [dora, 1]],
      [[lea, 1], [tom, 0], [bob, 0], [dora, 0]],
      [[lea, 0], [tom, 0], [bob, 1], [dora, 1]],
      [[lea, 0], [tom, 0], [bob, 1], [dora, 1]],
      [[lea, 0], [tom, 1], [bob, 1], [dora, 1]],
    ])
    await clore(host)

    // Son quiz du jour : dix bonnes réponses.
    let etat = (await (await ecrire(banc.url, '/api/jour/commencer', {}, leaCookie)).json()) as any
    const questions = tirage(banc, etat.jour)
    while (etat.question) {
      const i = etat.question.index
      assert.equal((await ecrire(banc.url, '/api/jour/repondre', { jour: etat.jour, index: i, choix: questions[i].bonne }, leaCookie)).status, 200)
      etat = (await (await ecrire(banc.url, '/api/jour/suivante', {}, leaCookie)).json()) as any
    }

    // Et une série de campagne, écrite à la main : huit questions de football — le sous-thème que sa série garde —, sept
    // trouvées ; huit de la base d'essai, d'une série d'avant qui ne gardait pas le sous-thème, deux trouvées.
    const leaId = await idDe(banc, leaCookie)
    const quand = Date.now()
    const foot = Array.from({ length: 8 }, (_, i) => ({ id: `foot${i}`, texte: `Football ${i} ?`, reponses: ['A', 'B'], bonne: 0, categorie: 'Sport', niveau: 'facile', sousTheme: 'football' }))
    const histoire = Array.from({ length: 8 }, (_, i) => ({ id: `essai00${i}`, texte: `Histoire ${i} ?`, reponses: ['A', 'B'], bonne: 0, categorie: 'Histoire', niveau: 'moyen' }))
    const permanente = new Database(banc.quizDbUrl.replace(/^file:/, ''))
    try {
      permanente
        .prepare('INSERT INTO campagne_series (id, profile_id, questions, position, vies, justes, commencee_le, finie_le, mode) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
        .run('serie-de-l-annee', leaId, JSON.stringify([...foot, ...histoire]), 16, 3, 9, quand, quand, 'serie')
      const reponse = permanente.prepare('INSERT INTO campagne_reponses (serie_id, position, reserve_id, choix, juste, repondue_le) VALUES (?, ?, ?, ?, ?, ?)')
      ;[...foot, ...histoire].forEach((q, i) => {
        const juste = i < 7 || i === 8 || i === 9
        reponse.run('serie-de-l-annee', i, q.id, juste ? 0 : 1, juste ? 1 : 0, quand + i)
      })

      // Une partie du Cabinet : le Pari et le Mot mystère sur deux questions de football, trouvées ; le Filet sur une
      // troisième — une estimation, qui ne compte nulle part — ; et le Quiz, une pièce composée de deux questions de la
      // base, qu'elle a vues.
      const piece = (id: string, jeu: string, sousTheme?: string) => ({
        id,
        texte: `${id} ?`,
        reponses: ['A'],
        bonne: 0,
        categorie: 'Sport',
        anecdote: null,
        niveau: 'moyen',
        ...(sousTheme && { sousTheme }),
        ...(jeu !== 'pari' && { forme: jeu }),
        cabinet: { jeu, manche: 0, tirage: 0 },
      })
      const cabinet = (serie: string, qui: string, pieces: ReturnType<typeof piece>[], juste: boolean) => {
        permanente
          .prepare('INSERT INTO campagne_series (id, profile_id, questions, position, vies, justes, commencee_le, finie_le, mode) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
          .run(serie, qui, JSON.stringify(pieces), pieces.length, 3, juste ? pieces.length : 0, quand, quand, 'cabinet')
        const ligne = permanente.prepare('INSERT INTO campagne_reponses (serie_id, position, reserve_id, choix, juste, repondue_le, forme) VALUES (?, ?, ?, ?, ?, ?, ?)')
        pieces.forEach((p, i) => ligne.run(serie, i, p.id, juste ? 0 : -1, juste ? 1 : 0, quand + i, p.forme ?? null))
      }
      cabinet('cabinet-de-l-annee', leaId, [piece('foot8', 'pari', 'football'), piece('foot9', 'mot', 'football'), piece('foot10', 'filet', 'football'), piece('cab:quiz:essai030+essai031', 'quiz')], true)
      // Tom au Cabinet : vingt Paris de géographie et vingt Filets d'art, tous ratés — sa reine sera la géographie, jamais l'art.
      cabinet(
        'cabinet-de-tom',
        await idDe(banc, tomCookie),
        [
          ...Array.from({ length: 20 }, (_, i) => ({ ...piece(`geo${i}`, 'pari'), categorie: 'Géographie' })),
          ...Array.from({ length: 20 }, (_, i) => ({ ...piece(`art${i}`, 'filet'), categorie: 'Arts' })),
        ],
        false,
      )

      // Un Grand Prix : trois sauts sur des questions de la base, deux justes ; un obstacle tiré du quiz du jour, et une
      // course d'essai du QG, qui ne comptent pas.
      const vivier = permanente.prepare('INSERT INTO grand_prix_questions (grand_prix_id, rang, source, question, choix, juste, ms, mesure) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
      ;['essai020', 'essai021', 'essai022', 'essai023', 'essai024'].forEach((reserveId, rang) =>
        vivier.run('gp-de-l-annee', rang, rang === 3 ? 'jour' : 'campagne', JSON.stringify({ texte: `${reserveId} ?`, reponses: ['A', 'B'], bonne: 0, categorie: 'Histoire', theme: null, reserveId, anecdote: null, duree: 20 }), 0, 1, 3000, 'reelle'),
      )
      const course = permanente.prepare('INSERT INTO grand_prix_courses (id, grand_prix_id, profile_id, obstacles, commencee_le, essai) VALUES (?, ?, ?, ?, ?, ?)')
      const saut = permanente.prepare('INSERT INTO grand_prix_reponses (course_id, position, rang, choix, juste, ms, repondue_le) VALUES (?, ?, ?, ?, ?, ?, ?)')
      course.run('course-de-l-annee', 'gp-de-l-annee', leaId, '[0,1,2,3]', quand, 0)
      ;[1, 1, 0, 1].forEach((juste, rang) => saut.run('course-de-l-annee', rang, rang, juste ? 0 : 1, juste, 3000, quand + rang))
      course.run('course-d-essai', 'gp-de-l-annee', leaId, '[4]', quand, 1)
      saut.run('course-d-essai', 0, 4, 0, 1, 3000, quand)

      // Le quiz du jour : six de ses dix questions sont du football pour la réserve ; une septième dit un sous-thème
      // d'une autre catégorie que la sienne, une huitième est hors de la base — ni l'une ni l'autre ne compte.
      const reserve = permanente.prepare('UPDATE jour_reserve SET categorie = ?, metadonnees = ? WHERE id = ?')
      const meta = (categorie: string, sousTheme: string, horsBase = false) => JSON.stringify({ categorie, sousTheme, difficulte: 4, ...(horsBase && { horsBase: true }) })
      const tiree = questions as unknown as { reserveId: string }[]
      tiree.slice(0, 6).forEach(q => reserve.run('Sport', meta('Sport', 'football'), q.reserveId))
      reserve.run('Sport', meta('Histoire', SOUS_THEMES.Histoire[0].cle), tiree[6].reserveId)
      reserve.run('Sport', meta('Sport', 'football', true), tiree[7].reserveId)
    } finally {
      permanente.close()
    }

    // L'accueil l'annonce, à elle comme à Tom, tant que leur page n'est pas vue.
    assert.deepEqual(await annoncesDe(banc, leaCookie), [{ id: `annee:${annee}`, sorte: 'annee', annee }])

    // Trois ouvertures à la fois — la salle qui l'apprend ensemble — : une seule lecture du relevé.
    releves.n = 0
    const [a, deTom, encore] = await Promise.all([
      lire<AnneeDUnJoueur>(banc, leaCookie, '/api/joueur/annee'),
      lire<AnneeDUnJoueur>(banc, tomCookie, '/api/joueur/annee'),
      lire<AnneeDUnJoueur>(banc, leaCookie, '/api/joueur/annee'),
    ])
    assert.equal(releves.n, 1, 'une seule lecture du relevé de tous, en vol pour les trois')
    assert.deepEqual(encore.corps, a.corps)
    const sienne = a.corps
    assert.equal(sienne.annee, annee)
    assert.equal(sienne.soirees?.nombre, 1)
    assert.equal(sienne.soirees?.hotes, 1)
    assert.equal(sienne.soirees?.plusGrande?.invites, 4)
    assert.equal(sienne.soirees?.plusGrande?.chez, ADMIN.name, 'chez l’hôte, par le nom de son espace')
    assert.equal(sienne.total.questions, 35, 'cinq en soirée, dix au quiz du jour, seize en campagne, quatre au Cabinet')
    assert.deepEqual(
      sienne.total.parMode.map(m => [m.mode, m.questions]),
      [
        ['soirees', 5],
        ['jour', 10],
        ['campagne', 16],
        ['cabinet', 4],
      ],
    )
    // Ses niches, de tous les modes fondus sous la clé du catalogue : le football de la série (8, 7 justes), du quiz du
    // jour (6) et du Pari et du Mot mystère (2) — jamais le Filet — ; l'histoire de la série d'avant (8, 2 justes), de la
    // soirée (5, 4 justes) et du Grand Prix (3, 2 justes) — ni l'obstacle du quiz du jour, ni la course d'essai. Seize
    // chacun : le seuil, leur médiane, les prend tous deux.
    assert.deepEqual(sienne.niches, {
      forte: { sousTheme: 'Football', categorie: 'Sport', questions: 16, justes: 15 },
      faible: { sousTheme: 'Civilisations anciennes', categorie: 'Histoire', questions: 16, justes: 8 },
    })
    // La base : ses quarante questions, et les dix-huit qu'elle en a vues — huit en série, deux du Quiz du Cabinet, cinq en
    // soirée, trois au Grand Prix ; ses questions de football n'en sont pas. Les réponses de tous : les siennes, et les
    // cinq de soirée et quarante du Cabinet de Tom.
    assert.deepEqual(sienne.base, { questions: 40, vues: 18, reponsesDeTous: 35 + 45, siennes: 35 })
    assert.equal(sienne.kaamelott, null, 'vingt-quatre réponses de difficulté connue, deux joueurs : trop peu pour un niveau')
    assert.equal(sienne.jumeau, null)
    // Le plus riche : Léa, devant Tom ; ni dépense ni Éclat dans l'année, pas de record.
    assert.deepEqual(sienne.records?.riche && { ...sienne.records.riche, valeur: undefined }, {
      detenteur: sienne.joueur,
      valeur: undefined,
      toi: true,
      rang: 1,
      sur: 2,
    })
    assert.ok((sienne.records?.riche?.valeur ?? 0) > 0)
    assert.deepEqual([sienne.records?.depensier, sienne.records?.eclats], [null, null])
    assert.deepEqual(sienne.calendrier?.jours, [JOUR])
    assert.equal(sienne.calendrier?.serie, 1)
    assert.equal(sienne.ouverture.joursActifs, new Set([jourDe(Date.now()), JOUR]).size)
    assert.ok(sienne.reflexe, 'quatorze bonnes réponses chronométrées')
    assert.equal(typeof sienne.reflexe.record.question?.texte, 'string', 'son record dit sa question')
    assert.equal(sienne.reflexe.histogramme.reduce((x, y) => x + y, 0), 14, 'quatre en soirée, dix au quiz du jour')
    assert.equal(sienne.genie?.coup?.texte, 'Le premier épisode des Simpson ?')
    assert.deepEqual([sienne.genie?.coup?.salle, sienne.genie?.coup?.justes, sienne.genie?.coup?.reponse], [4, 1, '1989'])
    assert.equal(sienne.genie?.piege?.texte, 'Combien de pattes à une araignée ?')
    assert.equal(sienne.genie?.piege?.part, 3 / 4)
    assert.equal(sienne.genie?.piege?.chez, ADMIN.name)
    assert.equal(sienne.acolyte, null, 'une soirée ensemble ne fait pas un acolyte')
    assert.equal(sienne.rival, null)
    assert.equal(sienne.duels, null)
    assert.deepEqual([sienne.personnalite.sur, sienne.personnalite.rarete], [2, null], 'Léa et Tom : trop peu pour comparer')
    assert.equal(deTom.corps.soirees?.nombre, 1)
    assert.equal(deTom.corps.calendrier, null, 'pas de quiz du jour, pas de calendrier')
    // Ses catégories : ses vingt Paris de géographie comptent, ses vingt Filets d'art — des estimations — jamais.
    assert.deepEqual(deTom.corps.categories, { reine: { categorie: 'Géographie', qcm: 20, justes: 0 }, beteNoire: null })
    // Tom : la moitié de la salle avec lui, au mieux — un coup de génie encore ; aucune réponse fausse où la salle trouvait.
    assert.deepEqual([deTom.corps.genie?.coup?.justes, deTom.corps.genie?.coup?.salle], [2, 4])
    assert.equal(deTom.corps.genie?.piege, null)
    for (const d of DIVINS) {
      assert.ok(!JSON.stringify(sienne).includes(d.key), `${d.key} dans l'année`)
      assert.ok(!JSON.stringify(sienne).includes(d.nom), `${d.nom} dans l'année`)
    }

    // Rouverte, elle ne relit rien de tous ; passé six heures, le relevé se refait.
    await lire(banc, leaCookie, '/api/joueur/annee')
    assert.equal(releves.n, 1)
    // Tom masqué du classement entre-temps : il ne compte plus parmi ceux du record — sauf pour lui-même.
    assert.equal((await ecrire(banc.url, '/api/admin/jour/masquer', { profileId: await idDe(banc, tomCookie), masque: true }, animateur)).status, 200)
    horloge.t += RELEVE_DE_L_ANNEE_GARDE_MS + 1
    const apres = (await lire<AnneeDUnJoueur>(banc, leaCookie, '/api/joueur/annee')).corps
    assert.equal(releves.n, 2, 'six heures passées, une lecture de plus')
    assert.deepEqual([apres.records?.riche?.rang, apres.records?.riche?.sur], [1, 1])
    const deTomMasque = (await lire<AnneeDUnJoueur>(banc, tomCookie, '/api/joueur/annee')).corps
    assert.deepEqual([deTomMasque.records?.riche?.toi, deTomMasque.records?.riche?.rang, deTomMasque.records?.riche?.sur], [false, 2, 2])

    // La page vue, l'accueil ne l'annonce plus — sur aucun de ses appareils ; à Tom, si.
    assert.deepEqual((await (await ecrire(banc.url, '/api/joueur/annee/vue', {}, leaCookie)).json()) as any, { accuse: true })
    assert.deepEqual(await annoncesDe(banc, leaCookie), [])
    const ailleurs = cookieDe(await ecrire(banc.url, '/api/joueur/connexion', { login: 'lea', password: 'motdepasse1' }), 'qz_joueur')
    assert.deepEqual(await annoncesDe(banc, ailleurs), [])
    // À Tom, si — un bandeau à la fois : la première descente d'un Divin, qui ne se dit qu'une fois, passe devant elle ;
    // vue, l'année revient à l'accueil d'après.
    for (let tour = 0; tour < DIVINS.length; tour++) {
      const siennes = (await lire<{ profile: ProfilDAccueil }>(banc, tomCookie, '/api/joueur/moi?accueil')).corps.profile.annonces ?? []
      const descente = siennes.find(a => a.sorte === 'divin')
      if (!descente || descente.sorte !== 'divin') break
      assert.ok(!siennes.some(a => a.sorte === 'annee'), 'deux bandeaux l’un sur l’autre faisaient défiler l’accueil')
      assert.equal((await ecrire(banc.url, '/api/joueur/divins/annonce', { divin: descente.divin.key }, tomCookie)).status, 200)
    }
    assert.deepEqual(await annoncesDe(banc, tomCookie), [{ id: `annee:${annee}`, sorte: 'annee', annee }])
  } finally {
    await banc.close()
  }
})
