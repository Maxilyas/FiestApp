// Ce que le puits du Sphinx rapporte aux profils (le 29 novembre 2026, le barème arrêté avec le propriétaire) : neuf
// pistes de trophées et sept exploits dans le catalogue (L'Énigmiste et cinq exploits de plus le 30 novembre 2026, règles
// et routes dans `puits-recompenses.test.ts`), leur page « Puits » dans l'album — qui se tait tant que le puits
// est scellé ou absent et que le profil n'y a rien fait : « ça fait vraie surprise » —, la ligne d'expérience `#puits`,
// les trophées rangés une fois, le terme de confettis dans le solde et le cadran de la carte. Le magasin des profils tient
// les crochets (`puitsDuProfil`, `puitsOuvert`) que le serveur branche ; ici on les pose à la main.
import { after, test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { ProfileStore, LIGNE_PUITS, LIGNES_A_PART } from '../src/auth/profiles'
import { carteDuProfil } from '../src/core/carte'
import {
  HAUTS_FAITS_DE_CARRIERE,
  HAUTS_FAITS_DU_PUITS,
  HAUTS_FAITS_HORS_SOIREE,
  HAUTS_FAITS_REGAGNABLES,
  PART_DES_JOUEURS,
  XP_PALIER,
  clePalier,
  origineDe,
  paliersAtteints,
  paliersDuPuitsAtteints,
  xpHorsDesSoirees,
} from '../../shared/hautsfaits'
import { albumDesTrophees, compteDesTrophees, OU_JOUER } from '../../shared/trophees'
import { NOM_DE_LA_PAGE, PAGES_DES_TROPHEES, pageDuTrophee } from '../../shared/pagesDesTrophees'
import { CHANCE_ECLAT_DU_PUITS, carriereDe } from '../../shared/profil'
import {
  EXPLOIT_DE_L_ENTETE,
  EXPLOIT_DES_GENRES,
  EXPLOIT_DES_STRATES,
  EXPLOIT_DU_CHAT,
  EXPLOIT_DU_LIVRE,
  EXPLOIT_DU_PREMIER_REGARD,
  EXPLOIT_SANS_FILET,
  RIEN_DU_PUITS,
  type ResumeDuPuits,
  type StatsDuPuits,
} from '../../shared/puits/gains'

ProfileStore.tirageEclat = () => false

const dossiers: string[] = []
after(() => {
  for (const d of dossiers) rmSync(d, { recursive: true, force: true })
})

/** Un magasin de profils sur un fichier, et un profil sans rien. */
async function unProfil() {
  const d = mkdtempSync(path.join(tmpdir(), 'quizz-puits-trophees-'))
  dossiers.push(d)
  const profils = new ProfileStore(`file:${path.join(d, 'profils.db')}`)
  await profils.init()
  const { profile } = await profils.register({ login: 'lea', password: 'motdepasse1', name: 'Léa', avatar: '🦊' })
  return { profils, id: profile.id }
}

const PISTES = HAUTS_FAITS_DE_CARRIERE.filter(h => h.auPuits)
const stats = (plus: Partial<StatsDuPuits>): StatsDuPuits => ({ ...RIEN_DU_PUITS, ...plus })

test('le catalogue : dix pistes aux trois paliers croissants, sept exploits, chacun sa part et sa page « Puits »', () => {
  assert.deepEqual(
    PISTES.map(h => h.key),
    ['hf:speleologue', 'hf:orfevre', 'hf:passeur', 'hf:geometre', 'hf:stratege', 'hf:limier', 'hf:logicien', 'hf:dechiffreur', 'hf:enigmiste', 'hf:virtuose'],
  )
  const cles = new Set([...HAUTS_FAITS_REGAGNABLES.map(h => h.key), ...HAUTS_FAITS_DE_CARRIERE.map(h => h.key)])
  assert.equal(cles.size, HAUTS_FAITS_REGAGNABLES.length + HAUTS_FAITS_DE_CARRIERE.length, 'aucune clé en double')
  const titres = [...HAUTS_FAITS_REGAGNABLES, ...HAUTS_FAITS_DE_CARRIERE].map(h => h.title)
  assert.equal(new Set(titres).size, titres.length, 'aucun titre en double')
  for (const h of PISTES) {
    assert.equal(origineDe(h), 'puits', h.key)
    assert.equal(pageDuTrophee(clePalier(h.key, 1)), 'puits', h.key)
    assert.ok(h.paliers[0] < h.paliers[1] && h.paliers[1] < h.paliers[2], `${h.key} : des paliers qui montent`)
    for (const m of [1, 2, 3]) assert.equal(typeof PART_DES_JOUEURS[clePalier(h.key, m)], 'number', `${h.key} : sa part au palier ${m}`)
    assert.equal(h.valeur({ puits: RIEN_DU_PUITS } as never), 0)
  }
  // Relevés le 30 novembre 2026 : les énigmes s'inventent sans fin, les duels aussi depuis la revue de la veille.
  assert.deepEqual(PISTES.find(h => h.key === 'hf:stratege')!.paliers, [5, 20, 60])
  assert.deepEqual(PISTES.find(h => h.key === 'hf:passeur')!.paliers, [10, 40, 120])
  assert.deepEqual(PISTES.find(h => h.key === 'hf:speleologue')!.paliers, [25, 100, 350])
  assert.deepEqual(
    HAUTS_FAITS_DU_PUITS.map(h => [h.key, h.xp, h.paieUneFois, h.origine, h.ton]),
    [
      [EXPLOIT_DU_PREMIER_REGARD, 200, true, 'puits', 'eclat'],
      [EXPLOIT_DES_GENRES, 200, true, 'puits', 'eclat'],
      [EXPLOIT_SANS_FILET, 200, true, 'puits', 'eclat'],
      [EXPLOIT_DU_LIVRE, 300, true, 'puits', 'eclat'],
      [EXPLOIT_DES_STRATES, 100, undefined, 'puits', 'eclat'],
      [EXPLOIT_DE_L_ENTETE, 15, true, 'puits', 'ombre'],
      [EXPLOIT_DU_CHAT, 15, true, 'puits', 'ombre'],
    ],
  )
  for (const h of HAUTS_FAITS_DU_PUITS) {
    assert.equal(typeof PART_DES_JOUEURS[h.key], 'number', h.key)
    assert.ok(HAUTS_FAITS_REGAGNABLES.includes(h) && HAUTS_FAITS_HORS_SOIREE.includes(h), `${h.key} : regagnable, hors des soirées`)
    assert.equal(pageDuTrophee(h.key), 'puits')
  }
  assert.equal(NOM_DE_LA_PAGE.puits, 'Puits')
  assert.deepEqual(PAGES_DES_TROPHEES.slice(-3), ['cabinet', 'puits', 'partout'])
  assert.deepEqual(OU_JOUER.puits, { nom: 'Descendre au puits', href: '/puits' })
  assert.equal(CHANCE_ECLAT_DU_PUITS, 40)
})

test('un palier du puits ne tombe jamais avec une soirée : seule la fin d’une partie du puits le juge', () => {
  const carriere = carriereDe([], { eclats: 0, niveau: 1, puits: stats({ profondeur: 1000, trois: 1000, chemin: 1000, pose: 1000, duel: 1000, sonde: 1000, preuve: 1000, lettre: 1000, devinettes: 1000, virtuose: 1000 }) })
  assert.ok(!paliersAtteints(carriere).some(c => c.startsWith('hf:speleologue') || c.startsWith('hf:orfevre')), 'la clôture d’une soirée ne les range pas')
  assert.deepEqual(paliersDuPuitsAtteints(RIEN_DU_PUITS), [])
  assert.deepEqual(paliersDuPuitsAtteints(stats({ profondeur: 100, duel: 5, devinettes: 24 })), ['hf:speleologue:1', 'hf:speleologue:2', 'hf:stratege:1'])
  assert.equal(paliersDuPuitsAtteints(carriere.puits).length, 30, 'tout fait : les trente paliers')
  // Chaque palier paie l'expérience d'une étape de piste, comme toute piste ; chaque exploit ses 200, une seule fois.
  assert.equal(xpHorsDesSoirees(['hf:speleologue:1', 'hf:speleologue:2', 'hf:speleologue:3']), XP_PALIER[0] + XP_PALIER[1] + XP_PALIER[2])
  assert.equal(xpHorsDesSoirees([EXPLOIT_DU_PREMIER_REGARD, EXPLOIT_DU_PREMIER_REGARD, EXPLOIT_DES_GENRES]), 400)
  // Une strate de plus se regagne : chaque strate paie ses 100.
  assert.equal(xpHorsDesSoirees([EXPLOIT_DES_STRATES, EXPLOIT_DES_STRATES, EXPLOIT_DES_STRATES]), 300)
})

test('l’album : la page « Puits » ne paraît que si le serveur cite ses trophées, après le Cabinet', () => {
  const vu = (key: string, fois = 0, plus: object = {}) => ({ key, famille: 'carriere', emoji: '·', title: key, rule: 'r', ton: 'eclat', fois, ...plus })
  const sans = { hautsFaits: [], prix: [] }
  assert.ok(!albumDesTrophees(sans as never).some(p => p.page === 'puits'), 'rien cité : pas de page, pas de « 0/0 »')
  const cites = {
    hautsFaits: [
      ...PISTES.map(h => vu(h.key, 0, { valeur: 0, prochain: h.paliers[0] })),
      ...HAUTS_FAITS_DU_PUITS.map(h => vu(h.key, 0, { famille: 'soiree' })),
    ],
  }
  const pages = albumDesTrophees(cites as never)
  assert.deepEqual(pages.map(p => p.page), ['soiree', 'jour', 'campagne', 'duels', 'sentiers', 'puits', 'partout'])
  const puits = pages.find(p => p.page === 'puits')!
  // Chaque piste dit ce qu'elle compte sous sa jauge : sans son mot, L'Énigmiste disait « 0 » tout court.
  for (const c of puits.sections.find(s => s.cle === 'pistes')!.cases) assert.match(String((c as { compte?: string }).compte), /^\d[\d  ]* \S/, `${c.cle} : « ${(c as { compte?: string }).compte} »`)
  // Ses coups du sort à part, comme au quiz du jour.
  assert.deepEqual(puits.sections.map(s => s.cle), ['pistes', 'exploits', 'coups'])
  assert.deepEqual(puits.sections.find(s => s.cle === 'coups')!.cases.map(c => c.cle), [EXPLOIT_DE_L_ENTETE, EXPLOIT_DU_CHAT])
  assert.deepEqual([puits.acquis, puits.total], [0, 10 * 3 + 7])
  assert.equal(compteDesTrophees(cites as never).total, pages.reduce((n, p) => n + p.total, 0))
  // Un exploit tenu, rien d'autre cité : la page s'ouvre sur lui seul.
  const seulement = { hautsFaits: [vu(EXPLOIT_DES_GENRES, 1, { famille: 'soiree' })] }
  const page = albumDesTrophees(seulement as never).find(p => p.page === 'puits')!
  assert.deepEqual(page.sections.map(s => s.cle), ['exploits', 'coups'])
  assert.equal(page.acquis, 1)
})

test('le serveur tait les trophées du puits tant qu’il est scellé et qu’on n’y a rien fait ; il les cite sinon', async () => {
  const { profils, id } = await unProfil()
  try {
    const cites = async () => {
      const p = (await profils.byId(id))!
      return (await profils.toDetail(p)).hautsFaits.map(h => h.key).filter(k => PISTES.some(x => x.key === k) || HAUTS_FAITS_DU_PUITS.some(x => x.key === k))
    }
    assert.deepEqual(await cites(), [], 'aucun crochet : le puits n’existe pas ici')
    profils.puitsOuvert = () => false
    profils.puitsDuProfil = () => null
    assert.deepEqual(await cites(), [], 'scellé : une surprise')
    const detail = await profils.toDetail((await profils.byId(id))!)
    assert.ok(!albumDesTrophees(detail as never).some(p => p.page === 'puits'), 'et pas de page à l’album')
    profils.puitsOuvert = () => true
    assert.equal((await cites()).length, 17, 'ouvert : les dix pistes et les sept exploits')
    profils.puitsOuvert = () => false
    profils.puitsDuProfil = () => ({ stats: stats({ profondeur: 1 }), confettis: 0 })
    assert.equal((await cites()).length, 17, 'scellé de nouveau, mais il y a déjà fait quelque chose')
    profils.puitsDuProfil = () => null
    await profils.accorderLesTropheesDuPuits(id, 'puits:1', stats({ profondeur: 25 }), {}, Date.now())
    assert.equal((await cites()).length, 17, 'un palier rangé ne se cache pas')
  } finally {
    profils.close()
  }
})

test('accorderLesTropheesDuPuits range une fois ; un exploit redit sous son « sous » ne se compte pas deux fois', async () => {
  const { profils, id } = await unProfil()
  try {
    const xp = async () => (await profils.byId(id))!.xp
    const premiere = await profils.accorderLesTropheesDuPuits(id, 'puits:1', stats({ profondeur: 25, duel: 5 }), { [EXPLOIT_DU_PREMIER_REGARD]: 'puits:1' }, 1000)
    assert.deepEqual(
      premiere.recompenses.map(r => [r.key, r.emoji, r.title]),
      [
        ['hf:speleologue:1', '🕳️', 'Le Spéléologue · Bronze'],
        ['hf:stratege:1', '♟️', 'Le Stratège · Bronze'],
        [EXPLOIT_DU_PREMIER_REGARD, '👁️', 'Du premier regard'],
      ],
    )
    assert.deepEqual(premiere.legendaires, [], 'aucun légendaire aujourd’hui')
    assert.equal(await xp(), 2 * XP_PALIER[0] + 200)
    // Les mêmes statistiques, le même exploit : rien de neuf, rien de payé.
    const seconde = await profils.accorderLesTropheesDuPuits(id, 'puits:2', stats({ profondeur: 25, duel: 5 }), { [EXPLOIT_DU_PREMIER_REGARD]: 'puits:1' }, 2000)
    assert.deepEqual(seconde, { recompenses: [], legendaires: [] })
    // Même sous un autre « sous » : un exploit déjà tenu ne se range pas de nouveau.
    const autre = await profils.accorderLesTropheesDuPuits(id, 'puits:3', stats({ profondeur: 25, duel: 5 }), { [EXPLOIT_DU_PREMIER_REGARD]: 'puits:9' }, 3000)
    assert.deepEqual(autre.recompenses, [])
    assert.equal(await xp(), 2 * XP_PALIER[0] + 200)
    // Une clé qui n'est pas un exploit du puits est ignorée.
    const faux = await profils.accorderLesTropheesDuPuits(id, 'puits:4', stats({ profondeur: 25, duel: 5 }), { 'hf:oracle': 'puits:4' }, 4000)
    assert.deepEqual(faux.recompenses, [])
    // Un palier de plus : seul lui tombe.
    const plus = await profils.accorderLesTropheesDuPuits(id, 'puits:5', stats({ profondeur: 100, duel: 5 }), {}, 5000)
    assert.deepEqual(plus.recompenses.map(r => r.key), ['hf:speleologue:2'])
    assert.equal(await xp(), 2 * XP_PALIER[0] + 200 + XP_PALIER[1])
  } finally {
    profils.close()
  }
})

test('ecrireXpDuPuits réécrit sa ligne : le total suit, deux appels à la même somme ne doublent rien, zéro l’efface', async () => {
  const { profils, id } = await unProfil()
  try {
    assert.ok(LIGNES_A_PART.includes(LIGNE_PUITS), 'une ligne à part : l’historique des soirées l’ignore')
    const xp = async () => (await profils.byId(id))!.xp
    await profils.ecrireXpDuPuits(id, 120)
    assert.equal(await xp(), 120)
    await profils.ecrireXpDuPuits(id, 120)
    assert.equal(await xp(), 120, 'rejouée, elle redonne la même somme')
    await profils.ecrireXpDuPuits(id, 175)
    assert.equal(await xp(), 175, 'réécrite entière, pas ajoutée')
    assert.deepEqual(await profils.historiqueOf(id), [], 'ni une soirée de plus')
    await profils.ecrireXpDuPuits(id, 0)
    assert.equal(await xp(), 0)
    // La remise au barème d'un démarrage qui monte `VERSION_BAREME` la connaît, sans toucher à son expérience.
    await profils.ecrireXpDuPuits(id, 40)
    await profils.remettreAuBareme(id, LIGNE_PUITS)
    assert.equal(await xp(), 40)
  } finally {
    profils.close()
  }
})

test('le solde de confettis compte ceux du puits, relus à chaque lecture', async () => {
  const { profils, id } = await unProfil()
  try {
    const p = (await profils.byId(id))!
    const gagnes = async () => (await profils.boutiqueEtDons(p, '2026-11-29')).boutique.confettis.gagnes
    const avant = await gagnes()
    let resume: ResumeDuPuits | null = { stats: stats({ profondeur: 10 }), confettis: 55 }
    profils.puitsDuProfil = () => resume
    assert.equal(await gagnes(), avant + 55)
    resume = { stats: stats({ profondeur: 20 }), confettis: 85 }
    assert.equal(await gagnes(), avant + 85, 'une constante changée vaut pour tous à la lecture suivante')
    resume = null
    assert.equal(await gagnes(), avant)
  } finally {
    profils.close()
  }
})

test('la carte dit la profondeur, et se tait tant qu’il n’a rien descendu', async () => {
  const { profils, id } = await unProfil()
  try {
    const p = (await profils.byId(id))!
    assert.equal((await carteDuProfil(profils, undefined, p)).profil.puits, undefined, 'aucun crochet')
    profils.puitsDuProfil = () => null
    assert.equal((await carteDuProfil(profils, undefined, p)).profil.puits, undefined)
    profils.puitsDuProfil = () => ({ stats: RIEN_DU_PUITS, confettis: 0 })
    assert.ok(!('puits' in (await carteDuProfil(profils, undefined, p)).profil), 'zéro palier : l’absence, pas « 0 »')
    profils.puitsDuProfil = () => ({ stats: stats({ profondeur: 7 }), confettis: 0 })
    assert.deepEqual((await carteDuProfil(profils, undefined, p)).profil.puits, { profondeur: 7 })
    // La carrière que lisent les pistes porte ses statistiques.
    assert.equal((await profils.careerOf(id)).puits.profondeur, 7)
  } finally {
    profils.close()
  }
})
