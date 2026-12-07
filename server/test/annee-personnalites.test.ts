// La personnalité d'une année, sa rareté et sa barre (`shared/annee.ts`) : des
// règles pures, que le serveur tire pour chaque joueur de l'année — « 7 % des
// joueurs » ne veut rien dire si une seule personnalité était hors d'atteinte,
// ou si deux traits égaux se départageaient au hasard.

import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  ECHELLE_DE_KAAMELOTT,
  JOUEURS_POUR_COMPARER,
  JUMEAU_CATEGORIES_MIN,
  JUMEAU_QCM_PAR_CATEGORIE,
  KAAMELOTT_QCM_MIN,
  PALIERS_DE_RARETE,
  rangDeKaamelott,
  ressemblanceDeSavoir,
  scoreDeSavoir,
  PERSONNALITES,
  SEUILS_DES_PERSONNALITES,
  TRAITS_VIDES,
  personnaliteDe,
  positionSurLaBarre,
  rareteDe,
  type TraitsDeLAnnee,
} from '../../shared/annee'

/** Des traits construits à la main : tout le reste vide. */
const traits = (t: Partial<TraitsDeLAnnee> = {}): TraitsDeLAnnee => ({ ...TRAITS_VIDES, heures: [...TRAITS_VIDES.heures], categories: {}, ...t })

/** Les jours connus, heure par heure : `{ 22: 12 }`, douze premières parties à 22 h. */
const heures = (par: Record<number, number>) => Array.from({ length: 24 }, (_, h) => par[h] ?? 0)

/** Une catégorie de spécialiste, sa réussite nette au-dessus de sa moyenne — et une autre, hors du catalogue, qui tire sa moyenne. */
const specialiste = (categorie: string): Partial<TraitsDeLAnnee> => ({
  qcm: 70,
  qcmJustes: 47,
  categories: { [categorie]: { qcm: 30, justes: 27 }, Ailleurs: { qcm: 40, justes: 20 } },
})

/** Pour chaque personnalité, des traits qui la donnent — et aucune autre devant elle. */
const POUR: Record<string, Partial<TraitsDeLAnnee>> = {
  eclair: { reflexes: 40, reflexeMoyenMs: 1500 },
  tortue: { reflexes: 40, reflexeMoyenMs: 8000, qcm: 100, qcmJustes: 75 },
  fleche: { qcm: 100, qcmJustes: 85 },
  cristal: { estimations: 20, coupDOeil: 0.8 },
  licorne: { seulJuste: 4 },
  de: { qcm: 100, qcmJustes: 40, reflexes: 10, reflexeMoyenMs: 3000 },
  chouette: { heures: heures({ 22: 12 }) },
  coq: { heures: heures({ 7: 12 }) },
  tasse: { heures: heures({ 12: 12 }) },
  canape: { joursActifs: 10, joursDuWeekEnd: 8 },
  metronome: { joursDuJour: 30, serieDuJour: 30 },
  cotillon: { soirees: 8 },
  epee: { duels: 25 },
  sac: { campagne: 500 },
  amphore: { cabinet: 8 },
  // Les cinq modes joués, chacun juste assez : aucun autre trait ne passe son seuil.
  boussole: { soirees: 1, joursDuJour: 5, campagne: 50, duels: 3, cabinet: 1 },
  couronne: { quizGagnes: 5 },
  duo: { soirees: 5, acolyte: 5 },
  fusee: {
    qcm: 60,
    qcmJustes: 36,
    moities: [
      { qcm: 30, justes: 15 },
      { qcm: 30, justes: 21 },
    ],
  },
  encyclopedie: {
    qcm: 80,
    qcmJustes: 56,
    categories: Object.fromEntries(['Histoire', 'Géographie', 'Sciences', 'Nature', 'Musique', 'Sport', 'Cuisine', 'Arts & lettres'].map(c => [c, { qcm: 10, justes: 7 }])),
  },
  // Quatre traits forts ensemble : la vitesse, les coups de génie, les soirées, les victoires.
  comete: { reflexes: 40, reflexeMoyenMs: 1500, seulJuste: 8, soirees: 15, quizGagnes: 10 },
  // Beaucoup de jours joués, aucun trait : ni l'heure, ni le week-end ne disent rien.
  cameleon: { joursActifs: SEUILS_DES_PERSONNALITES.CAMELEON_JOURS + 5 },
  pousse: {},
}

test('chaque personnalité du catalogue s’atteint par des traits construits à la main', () => {
  const atteintes = new Map<string, string>()
  for (const p of PERSONNALITES) {
    const t = p.cle.startsWith('specialiste:') ? specialiste(p.cle.slice('specialiste:'.length)) : POUR[p.cle]
    assert.ok(t, `rien pour atteindre « ${p.cle} »`)
    const tiree = personnaliteDe(traits(t))
    assert.equal(tiree.cle, p.cle, `les traits de « ${p.cle} » donnent « ${tiree.cle} » (${tiree.nom})`)
    assert.equal(tiree.emoji, p.emoji)
    assert.ok(tiree.nom.startsWith(p.nom), `${tiree.nom} commence par ${p.nom}`)
    assert.ok(tiree.traits.length >= 1 && tiree.traits.length <= 4, `${p.cle} : ${tiree.traits.length} traits montrés`)
    atteintes.set(p.cle, tiree.nom)
  }
  assert.equal(atteintes.size, PERSONNALITES.length)
  assert.equal(PERSONNALITES.length, 35, 'trente-cinq personnalités, le choix du 7 décembre 2026')
  assert.equal(new Set(PERSONNALITES.map(p => p.cle)).size, PERSONNALITES.length, 'deux personnalités sous la même clé se compteraient ensemble')
})

test('la Comète demande quatre traits forts à la fois : trois ne suffisent pas, et elle prend l’adjectif du plus fort', () => {
  const comete = personnaliteDe(traits(POUR.comete))
  assert.equal(comete.cle, 'comete')
  assert.equal(comete.nom, 'La Comète foudroyante', 'la vitesse, le plus fort de ses traits, lui donne son adjectif')
  assert.deepEqual(
    comete.traits.map(t => t.label),
    ['Vitesse', 'Coups de génie', 'Soirées', 'Victoires'],
  )
  // Un trait fort de moins — les victoires sous leur seuil — : le plus fort donne son nom.
  const trois = personnaliteDe(traits({ ...POUR.comete, quizGagnes: 2 }))
  assert.equal(trois.cle, 'eclair')
  // Quatre traits, mais un seul trop faible pour compter comme fort : pas de Comète non plus.
  const faible = personnaliteDe(traits({ ...POUR.comete, quizGagnes: 3 }))
  assert.equal(faible.cle, 'eclair', 'trois victoires passent le seuil, à la force 1 : la Comète en veut 1,3')
})

test('sans trait, le Caméléon pour qui a beaucoup joué, la Jeune Pousse pour qui commence', () => {
  assert.equal(personnaliteDe(TRAITS_VIDES).cle, 'pousse')
  assert.equal(personnaliteDe(traits({ joursActifs: SEUILS_DES_PERSONNALITES.CAMELEON_JOURS - 1 })).cle, 'pousse')
  assert.equal(personnaliteDe(traits({ joursActifs: SEUILS_DES_PERSONNALITES.CAMELEON_JOURS })).cle, 'cameleon')
  // Leur trait montré est le leur : jamais un tableau vide.
  assert.deepEqual(personnaliteDe(TRAITS_VIDES).traits, [{ emoji: '🌱', label: 'Découverte' }])
  // Sous le nombre de parties qu'il faut pour en juger, un trait ne compte pas : douze réflexes éclairs ne font pas un Éclair.
  assert.equal(personnaliteDe(traits({ reflexes: 12, reflexeMoyenMs: 900 })).cle, 'pousse')
})

test('l’adjectif du second trait s’accorde au genre du nom de la personnalité, jamais au joueur', () => {
  // La Chouette (féminin), puis la vitesse : « foudroyante ».
  assert.equal(personnaliteDe(traits({ heures: heures({ 22: 12 }), reflexes: 40, reflexeMoyenMs: 2500 })).nom, 'La Chouette foudroyante')
  // L'Éclair (masculin), puis la précision : « précis ».
  assert.equal(personnaliteDe(traits({ reflexes: 40, reflexeMoyenMs: 1500, qcm: 100, qcmJustes: 85 })).nom, "L'Éclair précis")
  // La Flèche (féminin), puis la vitesse : « foudroyante ».
  assert.equal(personnaliteDe(traits({ qcm: 100, qcmJustes: 98, reflexes: 40, reflexeMoyenMs: 2900 })).nom, 'La Flèche foudroyante')
  // Un adjectif invariable (« nocturne ») se pose tel quel sur un nom masculin.
  assert.equal(personnaliteDe(traits({ heures: heures({ 7: 11, 22: 9 }) })).nom, 'Le Coq nocturne')
  // Un seul trait : le nom seul.
  assert.equal(personnaliteDe(traits({ seulJuste: 4 })).nom, 'La Licorne')
})

test('la rareté d’une personnalité, à ses bornes', () => {
  assert.equal(rareteDe(5, JOUEURS_POUR_COMPARER - 1), null, 'trop peu de joueurs pour comparer')
  assert.equal(rareteDe(0, 100), null, 'personne ne l’a : rien à dire')
  assert.equal(rareteDe(1, JOUEURS_POUR_COMPARER), 'unique')
  assert.equal(rareteDe(1, 10_000), 'unique', 'seul à l’avoir, quelle que soit la salle')
  assert.equal(rareteDe(2, 101), 'legendaire', '1,98 %')
  assert.equal(rareteDe(2, 100), 'epique', '2 % pile : la borne n’est pas sous elle')
  assert.equal(rareteDe(4, 100), 'epique')
  assert.equal(rareteDe(5, 100), 'rare')
  assert.equal(rareteDe(9, 100), 'rare')
  assert.equal(rareteDe(10, 100), 'peucommune')
  assert.equal(rareteDe(19, 100), 'peucommune')
  assert.equal(rareteDe(20, 100), 'commune')
  assert.equal(rareteDe(100, 100), 'commune')
  // Les paliers se suivent de la plus rare à la plus commune, et le dernier prend tout le reste.
  const sous = PALIERS_DE_RARETE.map(p => p.sous)
  assert.deepEqual([...sous].sort((a, b) => a - b), sous)
  assert.equal(sous[sous.length - 1], Infinity)
})

test('le niveau façon Kaamelott : treize marches dans l’ordre du propriétaire, un treizième des joueurs chacune', () => {
  const n = ECHELLE_DE_KAAMELOTT.length
  // L'ordre du propriétaire, du 7 décembre 2026, du moins savant au plus savant.
  assert.deepEqual(ECHELLE_DE_KAAMELOTT.map(p => p.nom), [
    'Le roi des Huns', 'Kadoc', 'Roparzh et Guethenoc', 'Yvain et Gauvain', 'Perceval et Karadoc', 'Merlin', 'Guenièvre',
    'Bohort', 'Le Maître d’armes', 'Dame Séli', 'Léodagan', 'Lancelot', 'Arthur',
  ])
  assert.equal(rangDeKaamelott(0), 0)
  assert.equal(rangDeKaamelott(1 / 13 - 0.001), 0)
  assert.equal(rangDeKaamelott(1 / 13 + 0.001), 1)
  assert.equal(rangDeKaamelott(0.5), 6)
  assert.equal(rangDeKaamelott(12 / 13 + 0.001), 12)
  // Plus que tous : le dernier personnage, jamais au-delà ; hors de l'échelle, ramené dedans.
  assert.equal(rangDeKaamelott(1), n - 1)
  assert.equal(rangDeKaamelott(1.5), n - 1)
  assert.equal(rangDeKaamelott(-0.2), 0)
  assert.equal(rangDeKaamelott(Number.NaN), 0, 'une part illisible ne sort pas de l’échelle')
  // Croissant : dépasser plus de joueurs ne fait jamais descendre.
  for (let i = 1; i <= 100; i++) assert.ok(rangDeKaamelott(i / 100) >= rangDeKaamelott((i - 1) / 100))
  // Chaque personnage a son mot, et aucun ne se répète.
  assert.equal(new Set(ECHELLE_DE_KAAMELOTT.map(p => p.nom)).size, n)
})

test('le savoir, au-delà de ce qu’on attendait : à sa borne, et sur la réussite de tous à chaque marche', () => {
  const attendu = { facile: 0.8, difficile: 0.3 }
  // Sous `KAAMELOTT_QCM_MIN` réponses de difficulté connue : rien à dire.
  assert.equal(scoreDeSavoir({ facile: { qcm: KAAMELOTT_QCM_MIN - 1, justes: KAAMELOTT_QCM_MIN - 1 } }, attendu), null)
  // Pile au seuil : il se dit.
  assert.ok(Math.abs(scoreDeSavoir({ facile: { qcm: KAAMELOTT_QCM_MIN, justes: KAAMELOTT_QCM_MIN } }, attendu)! - 0.2) < 1e-9)
  // Une marche que personne d'autre ne mesure ne compte pas : ni pour lui, ni contre lui.
  assert.equal(scoreDeSavoir({ facile: { qcm: 10, justes: 10 }, inconnue: { qcm: 90, justes: 90 } }, attendu), null)
  // Faire ce que tous font, c'est zéro ; mieux que tous aux difficiles vaut plus que mieux aux faciles.
  assert.ok(Math.abs(scoreDeSavoir({ facile: { qcm: 50, justes: 40 }, difficile: { qcm: 50, justes: 15 } }, attendu)!) < 1e-9)
  const auxDifficiles = scoreDeSavoir({ facile: { qcm: 50, justes: 40 }, difficile: { qcm: 50, justes: 25 } }, attendu)!
  const auxFaciles = scoreDeSavoir({ facile: { qcm: 50, justes: 45 }, difficile: { qcm: 50, justes: 15 } }, attendu)!
  assert.ok(auxDifficiles > auxFaciles, `${auxDifficiles} contre ${auxFaciles}`)
})

test('la ressemblance de deux savoirs : un pour les mêmes réussites, null sous cinq catégories communes', () => {
  const cinq = ['Histoire', 'Géographie', 'Sciences', 'Sport', 'Musique']
  const savoir = (parts: readonly number[], qcm = JUMEAU_QCM_PAR_CATEGORIE) => Object.fromEntries(parts.map((p, i) => [cinq[i], { qcm, justes: p * qcm }]))
  assert.equal(JUMEAU_CATEGORIES_MIN, 5)
  assert.equal(ressemblanceDeSavoir(savoir([0.5, 0.6, 0.7, 0.8, 0.9]), savoir([0.5, 0.6, 0.7, 0.8, 0.9])), 1)
  // Tout l'inverse : zéro.
  assert.equal(ressemblanceDeSavoir(savoir([1, 1, 1, 1, 1]), savoir([0, 0, 0, 0, 0])), 0)
  // Quatre catégories communes seulement : rien.
  assert.equal(ressemblanceDeSavoir(savoir([0.5, 0.5, 0.5, 0.5]), savoir([0.5, 0.5, 0.5, 0.5, 0.5])), null)
  // Une catégorie sous `JUMEAU_QCM_PAR_CATEGORIE` QCM, chez l'un ou chez l'autre, ne compte pas.
  const moins = { ...savoir([0.5, 0.5, 0.5, 0.5, 0.5]), Musique: { qcm: JUMEAU_QCM_PAR_CATEGORIE - 1, justes: 4 } }
  assert.equal(ressemblanceDeSavoir(moins, savoir([0.5, 0.5, 0.5, 0.5, 0.5])), null)
  // Symétrique, et l'écart moyen : un dixième d'écart partout, 0,9.
  const a = savoir([0.5, 0.6, 0.7, 0.8, 0.9])
  const b = savoir([0.6, 0.5, 0.8, 0.7, 1])
  assert.ok(Math.abs(ressemblanceDeSavoir(a, b)! - 0.9) < 1e-9)
  assert.equal(ressemblanceDeSavoir(a, b), ressemblanceDeSavoir(b, a))
})

test('la barre de la révélation descend avec la part, de 1 à 0, et ne remonte jamais', () => {
  assert.equal(positionSurLaBarre(1), 1)
  assert.equal(positionSurLaBarre(3), 1)
  assert.equal(positionSurLaBarre(0.005), 0)
  assert.equal(positionSurLaBarre(0), 0)
  let avant = -1
  for (let i = 0; i <= 2000; i++) {
    const p = i / 2000
    const x = positionSurLaBarre(p)
    assert.ok(x >= avant, `la barre remonte entre ${(i - 1) / 2000} et ${p}`)
    assert.ok(x >= 0 && x <= 1)
    avant = x
  }
  // Strictement, entre le plancher et le tout : deux parts différentes ne tombent jamais au même endroit.
  assert.ok(positionSurLaBarre(0.02) < positionSurLaBarre(0.05))
  assert.ok(positionSurLaBarre(0.006) > 0)
  assert.ok(positionSurLaBarre(0.999) < 1)
  // Les paliers s'allument dans l'ordre où la barre descend, bien espacés : 20, 10, 5 et 2 % ne s'entassent pas au bord.
  const positions = PALIERS_DE_RARETE.filter(p => Number.isFinite(p.sous)).map(p => positionSurLaBarre(p.sous))
  for (let i = 1; i < positions.length; i++) assert.ok(positions[i] - positions[i - 1] > 0.1, `${positions[i - 1]} puis ${positions[i]}`)
})
