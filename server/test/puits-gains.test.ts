// Ce que le puits du Sphinx rapporte, dit par ses fonctions pures (`shared/puits/gains.ts`) : le barème arrêté avec le
// propriétaire le 29 novembre 2026 — une énigme écrite paie une fois, à sa meilleure note ; ce qui se sait une fois
// trouvé fige sa note ; la solution vue la fige ; l'or ne se reprend jamais. Les attendus s'écrivent avec les constantes
// du barème : un barème changé ne fait pas rougir ces épreuves (c'est `docs/reference/baremes.md` qui le dit), sauf les
// cas chiffrés à la main, qui ancrent les formules. Par les routes, sur un serveur jetable : `puits-gains-routes.test.ts`.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  AUCUN_COMPTE,
  CONFETTIS_A_PAIE_LEGERE,
  CONFETTIS_DES_ETOILES_DU_PUITS,
  MOULES_A_PAIE_LEGERE,
  XP_PAR_ETOILE_A_PAIE_LEGERE,
  CONFETTIS_D_UNE_PRIME_DU_PUITS,
  PALIERS_PAR_PRIME_DU_PUITS,
  SOCLES_A_REPONSE,
  XP_D_UNE_ENIGME_TIREE,
  XP_PAR_ETOILE_DU_PUITS,
  XP_PAR_PALIER_DU_PUITS,
  apresLaSolution,
  apresUnePartie,
  comptesRelus,
  confettisDuPuits,
  etoilesPayees,
  statsDuPuits,
  xpDuPuits,
  type ComptesDuPuits,
  type EnigmeFaite,
} from '../../shared/puits/gains'
import type { Niveau, Socle } from '../../shared/puits/socle'

const comptes = (en: Partial<ComptesDuPuits> = {}): ComptesDuPuits => ({ ...AUCUN_COMPTE, ecrites: {}, tirees: {}, ...en })
const or = (etoiles: 1 | 2 | 3, gel?: 0 | 1 | 2 | 3): EnigmeFaite => ({ e: 'or', etoiles, ...(gel !== undefined && { gel }) })

test('ce qu’une énigme écrite paie : ses étoiles, sa note figée, une étoile sans confetti si sa solution a précédé', () => {
  assert.deepEqual(etoilesPayees(undefined), { xp: 0, confettis: 0 }, 'jamais faite')
  assert.deepEqual(etoilesPayees({ e: 'sable' }), { xp: 0, confettis: 0 }, 'ensablée')
  for (const n of [1, 2, 3] as const) assert.deepEqual(etoilesPayees(or(n)), { xp: n, confettis: n }, `${n} étoiles`)
  // La solution vue avant de la résoudre : l'expérience d'une étoile, aucun confetti, quelle que soit la note d'après.
  assert.deepEqual(etoilesPayees(or(3, 0)), { xp: 1, confettis: 0 })
  // Une note figée plafonne ce qu'elle paie ; des étoiles plus basses que la note figée paient les leurs.
  assert.deepEqual(etoilesPayees(or(3, 2)), { xp: 2, confettis: 2 })
  assert.deepEqual(etoilesPayees(or(1, 2)), { xp: 1, confettis: 1 })
  assert.deepEqual(etoilesPayees(or(3, 3)), { xp: 3, confettis: 3 })
})

test('une énigme écrite jamais faite, résolue à deux étoiles puis à trois, paie la différence (un socle « chemin »)', () => {
  const premiere = apresUnePartie(undefined, 'chemin', { etoiles: 2 })
  assert.deepEqual(premiere, or(2), 'sa note n’est pas figée : un chemin plus court reste à trouver')
  const seconde = apresUnePartie(premiere, 'chemin', { etoiles: 3 })
  assert.deepEqual(seconde, or(3))
  const [avant, apres] = [etoilesPayees(premiere), etoilesPayees(seconde)]
  assert.equal(apres.xp - avant.xp, 3 - 2, 'la différence d’expérience')
  assert.equal(apres.confettis - avant.confettis, 3 - 2, 'la différence de confettis, au barème de l’étoile')
  // Une note plus basse ne reprend rien : la meilleure compte.
  assert.deepEqual(apresUnePartie(seconde, 'chemin', { etoiles: 1 }), or(3))
  assert.deepEqual(apresUnePartie(premiere, 'chemin', { etoiles: 1 }), or(2))
})

test('un socle « à réponse » fige sa note à la première résolution : la réponse se sait, la refaire mieux ne prouve rien', () => {
  assert.deepEqual([...SOCLES_A_REPONSE].sort(), ['lettre', 'preuve', 'sonde'])
  for (const socle of SOCLES_A_REPONSE) {
    const premiere = apresUnePartie(undefined, socle, { etoiles: 2 })
    assert.deepEqual(premiere, or(2, 2), socle)
    const seconde = apresUnePartie(premiere, socle, { etoiles: 3 })
    assert.equal(seconde.e === 'or' && seconde.etoiles, 3, `${socle} : ses étoiles restent celles qu’il a`)
    assert.deepEqual(etoilesPayees(seconde), etoilesPayees(premiere), `${socle} : mais elle paie ce qu’elle payait`)
  }
  // Les autres socles paient leur progrès : un chemin, une pose, un duel mieux menés.
  for (const socle of ['chemin', 'pose', 'duel'] as Socle[]) assert.equal((apresUnePartie(undefined, socle, { etoiles: 2 }) as { gel?: number }).gel, undefined, socle)
})

test('ensablée puis résolue : l’expérience d’une étoile et aucun confetti, quelle que soit la note', () => {
  for (const socle of ['chemin', 'preuve'] as Socle[]) {
    const ensablee = apresUnePartie(undefined, socle, null)
    assert.deepEqual(ensablee, { e: 'sable' })
    assert.deepEqual(apresUnePartie(ensablee, socle, null), { e: 'sable' }, 'ensablée deux fois, elle reste ensablée')
    const resolue = apresUnePartie(ensablee, socle, { etoiles: 3 })
    assert.deepEqual(resolue, or(3, 0), socle)
    assert.deepEqual(etoilesPayees(resolue), { xp: 1, confettis: 0 }, socle)
  }
  // Dans les comptes : son niveau × une étoile, jamais un « deux » ni un « trois » — donc aucun confetti.
  const c = comptesRelus(AUCUN_COMPTE, { a: or(3, 0) }, () => ({ niveau: 4, moule: 'm' }))
  assert.deepEqual([c.resolues, c.points, c.deux, c.trois], [1, 4, 0, 0])
  assert.equal(confettisDuPuits(0, c), 0)
})

test('l’or ne se reprend jamais : une défaite après un or garde ses étoiles et fige sa note ; la solution vue de même', () => {
  for (const n of [1, 2, 3] as const) {
    const perdue = apresUnePartie(or(n), 'chemin', null)
    assert.deepEqual(perdue, or(n, n), `${n} étoiles gardées, note figée à ${n}`)
    assert.equal(etoilesPayees(perdue).xp, n)
    // Une note déjà figée ne se refige pas plus bas ni plus haut.
    assert.deepEqual(apresUnePartie(or(n, 1), 'chemin', null), or(n, 1))
  }
  // apresLaSolution : fige à la note du moment, jamais ne touche à ce qui n'est pas résolu.
  assert.deepEqual(apresLaSolution(or(2)), or(2, 2))
  assert.deepEqual(apresLaSolution(or(2, 0)), or(2, 0), 'figée avant sa résolution : elle l’est restée')
  assert.deepEqual(apresLaSolution(or(3, 1)), or(3, 1))
  assert.deepEqual(apresLaSolution({ e: 'sable' }), { e: 'sable' })
  assert.equal(apresLaSolution(undefined), undefined)
  // La rejouer à trois étoiles après la solution ne rapporte rien de plus.
  const vue = apresLaSolution(or(2))
  assert.deepEqual(etoilesPayees(apresUnePartie(vue, 'chemin', { etoiles: 3 })), etoilesPayees(or(2)))
})

test('les comptes se relisent des énigmes faites, et ce qui se compte à côté est gardé', () => {
  const niveaux: Record<string, { niveau: Niveau; moule: string }> = {
    a: { niveau: 2, moule: 'cruches' },
    b: { niveau: 5, moule: 'cruches' },
    c: { niveau: 1, moule: 'echiquier' },
    d: { niveau: 3, moule: 'echiquier' },
  }
  const avant = comptes({ resolues: 99, points: 99, trois: 9, deux: 9, ecrites: { vieux: 7 }, tirees: { cruches: 4 }, payees: 3, jour: '2026-11-29', duJour: 3, eclat: '2026-11-28', exploits: { 'hf:x': 'sous' } })
  const faites: Record<string, EnigmeFaite> = { a: or(3), b: or(2), c: or(3, 0), d: { e: 'sable' }, retiree: or(3) }
  const c = comptesRelus(avant, faites, e => niveaux[e])
  assert.equal(c.resolues, 3, 'une ensablée et une retirée du catalogue ne comptent pas')
  assert.deepEqual(c.ecrites, { cruches: 2, echiquier: 1 })
  assert.equal(c.points, 2 * 3 + 5 * 2 + 1 * 1, 'niveau × étoiles payées')
  assert.deepEqual([c.trois, c.deux], [1, 1], 'une énigme vue avant sa résolution ne paie pas trois')
  // Tout ce qui ne se dérive pas des énigmes écrites est gardé tel quel.
  assert.deepEqual([c.tirees, c.payees, c.jour, c.duJour, c.eclat, c.exploits], [avant.tirees, 3, '2026-11-29', 3, '2026-11-28', { 'hf:x': 'sous' }])
})

test('l’expérience et les confettis du puits : les constantes du barème, et un cas chiffré à la main', () => {
  const c = comptes({ points: 7, payees: 4, deux: 2, trois: 3 })
  assert.equal(xpDuPuits(12, c), XP_PAR_ETOILE_DU_PUITS * 7 + XP_PAR_PALIER_DU_PUITS * 12 + XP_D_UNE_ENIGME_TIREE * 4)
  assert.equal(xpDuPuits(0, comptes()), 0)
  const profondeur = PALIERS_PAR_PRIME_DU_PUITS * 2 + 3
  assert.equal(confettisDuPuits(profondeur, c), CONFETTIS_DES_ETOILES_DU_PUITS[2] * 2 + CONFETTIS_DES_ETOILES_DU_PUITS[3] * 3 + CONFETTIS_D_UNE_PRIME_DU_PUITS * 2)
  // La prime tombe tous les dix paliers, pas avant.
  assert.equal(confettisDuPuits(PALIERS_PAR_PRIME_DU_PUITS - 1, comptes()), 0)
  assert.equal(confettisDuPuits(PALIERS_PAR_PRIME_DU_PUITS, comptes()), CONFETTIS_D_UNE_PRIME_DU_PUITS)
  // Ancré à la main, au barème du 29 novembre 2026 (10 par étoile et par niveau, 5 par palier, 10 par énigme tirée ;
  // 10 et 25 confettis, 30 tous les 10 paliers) : une énigme de niveau 3 à 2 étoiles, une autre de niveau 2 à 3 étoiles,
  // quatre paliers, deux énigmes tirées payées → 10 × (6 + 6) + 5 × 4 + 10 × 2 ; 10 + 25 confettis, pas de prime.
  const main = comptes({ points: 3 * 2 + 2 * 3, deux: 1, trois: 1, payees: 2 })
  assert.equal(xpDuPuits(4, main), 160)
  assert.equal(confettisDuPuits(4, main), 35)
  // Au vingtième palier, deux primes.
  assert.equal(confettisDuPuits(20, main), 95)
})

test('les statistiques : écrites et tirées comptées par socle, chaque genre une fois, rien pour un moule parti du catalogue', () => {
  const socles: Record<string, Socle> = { cruches: 'chemin', lampes: 'chemin', echiquier: 'pose', dalles: 'duel' }
  const c = comptes({ trois: 2, ecrites: { cruches: 2, echiquier: 1, lampes: 0 }, tirees: { cruches: 3, dalles: 1, fantome: 9, echiquier: -1 } })
  const s = statsDuPuits(17, c, m => socles[m])
  assert.equal(s.profondeur, 17)
  assert.equal(s.trois, 2)
  assert.deepEqual([s.chemin, s.pose, s.duel, s.preuve, s.sonde, s.lettre], [2 + 3, 1, 1, 0, 0, 0])
  // cruches (écrites et tirées), echiquier, dalles : trois genres ; lampes n'en a aucune, fantome n'existe plus.
  assert.equal(s.genres, 3)
  assert.deepEqual(statsDuPuits(0, comptes(), () => undefined).genres, 0)
})

test('les devinettes paient léger : la moitié de l’expérience, des confettis à trois étoiles seulement, et rien pour Œdipe ni leur piste', () => {
  assert.deepEqual([...MOULES_A_PAIE_LEGERE], ['devinette'])
  const niveaux: Record<string, { niveau: Niveau; moule: string }> = {
    d1: { niveau: 3, moule: 'devinette' },
    d2: { niveau: 2, moule: 'devinette' },
    d3: { niveau: 4, moule: 'devinette' },
    c1: { niveau: 3, moule: 'chiffre' },
  }
  // Trois devinettes — à trois étoiles, à deux, à trois mais vue avant sa résolution — et un chiffre à trois étoiles.
  const c = comptesRelus(AUCUN_COMPTE, { d1: or(3), d2: or(2), d3: or(3, 0), c1: or(3) }, e => niveaux[e])
  assert.equal(c.resolues, 4, 'toutes se disent résolues')
  assert.deepEqual(c.ecrites, { devinette: 3, chiffre: 1 })
  assert.deepEqual([c.points, c.trois, c.deux], [3 * 3, 1, 0], 'le chiffre seul compte au barème des autres')
  assert.deepEqual(c.legers, { points: 3 * 3 + 2 * 2 + 4 * 1, trois: 1 }, 'une devinette vue avant sa résolution ne paie pas trois')
  assert.equal(xpDuPuits(0, c), XP_PAR_ETOILE_DU_PUITS * 9 + XP_PAR_ETOILE_A_PAIE_LEGERE * 17)
  assert.equal(confettisDuPuits(0, c), CONFETTIS_DES_ETOILES_DU_PUITS[3] * 1 + CONFETTIS_A_PAIE_LEGERE * 1)
  // Ancré à la main, au barème du 29 novembre 2026 au soir (5 par étoile et par niveau, 5 confettis à trois étoiles) :
  // 10 × 9 + 5 × 17 = 175 d'expérience ; 25 + 5 = 30 confettis.
  assert.deepEqual([xpDuPuits(0, c), confettisDuPuits(0, c)], [175, 30])
  // Une ligne d'avant, sans `legers`, se lit à zéro jusqu'à sa fin de partie suivante.
  assert.equal(xpDuPuits(0, comptes({ points: 2 })), XP_PAR_ETOILE_DU_PUITS * 2)
  // Les statistiques : la devinette compte pour son genre, ni pour sa piste (Le Déchiffreur) ni pour L'Orfèvre et Œdipe.
  const s = statsDuPuits(0, c, m => (m === 'devinette' || m === 'chiffre' ? 'lettre' : undefined))
  assert.deepEqual([s.lettre, s.trois, s.genres], [1, 1, 2])
})
