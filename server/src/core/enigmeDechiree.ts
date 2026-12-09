// L'énigme déchirée (le plan du 9 décembre 2026,
// `retours/2026-12-09/l-enigme-dechiree/plan.md`, ses recommandations
// acceptées) : une seule énigme à la fois, la même pour tous les habitués,
// déchirée en morceaux — chacun n'en reçoit qu'un, le groupe la rassemble.
// Les joueurs se partageaient déjà les énigmes et les mots ; le Sphinx en fait
// la règle.
//
// Ce module ne porte que des dérivations pures, comme le haut de
// `core/sphinx.ts` : la classe `Sphinx` les lit, les épreuves les jouent sans
// serveur. Rien d'une réponse ne sort d'ici : il ne connaît que les places des
// lignes de chaque morceau.

import type { Enigme } from './sphinx'

/**
 * Les lignes d'une pièce, dans l'ordre où ses morceaux les découpent : les vers
 * d'une énigme ou d'une charade ; d'un problème, ses paragraphes puis sa
 * question — son titre et sa figure se montrent à tous, ils posent la scène.
 */
export function lignesDe(e: Enigme): string[] {
  if (e.probleme) return [...e.probleme.recit, e.probleme.question]
  return e.vers
}

/** Combien de morceaux pour une énigme en vers de `n` vers : trois ou quatre, jamais un vers seul plus long qu'un couplet. */
const MORCEAUX_D_UNE_ENIGME: Readonly<Record<number, number>> = { 4: 4, 5: 3, 6: 3, 7: 4, 8: 4 }

/** `n` lignes en `k` morceaux d'un seul tenant, les plus longs d'abord : [[0, 1], [2, 3], [4]]. */
export function enMorceaux(n: number, k: number): number[][] {
  const morceaux: number[][] = []
  let i = 0
  for (let m = 0; m < k; m++) {
    const taille = Math.floor(n / k) + (m < n % k ? 1 : 0)
    morceaux.push(Array.from({ length: taille }, () => i++))
  }
  return morceaux
}

/**
 * Comment une pièce se déchire — les places de ses lignes, morceau par morceau
 * (`lignesDe`) —, ou null : elle ne se pose pas en commun. Le choix du
 * propriétaire du 9 décembre 2026 : trois morceaux pour une charade et un
 * problème, trois ou quatre pour une énigme en vers selon ses vers.
 *
 * - Une pièce jugée à l'aveugle qu'un morceau seul résout ne se déchire pas
 *   (`commune: false`, `server/scripts/sphinx-morceaux.ts`) ; un découpage
 *   écrit à la main passe devant la règle (`morceaux`).
 * - Un problème à choisir ne se pose pas en commun : trois essais chacun, à
 *   plusieurs, essaieraient toutes ses propositions. Un problème à nombre se
 *   déchire en ses paragraphes et sa question — qui tient la question sait ce
 *   qu'on cherche, les autres ont les données.
 * - Une énigme de moins de quatre vers, une charade de moins de trois, ne se
 *   déchire pas : un morceau d'un vers y serait déjà presque toute l'énigme.
 */
export function morceauxDe(e: Enigme): number[][] | null {
  if (e.commune === false) return null
  if (e.morceaux) return e.morceaux
  if (e.probleme) {
    if (e.probleme.reponse.sorte !== 'nombre') return null
    const n = e.probleme.recit.length
    if (n < 2) return null
    // Les paragraphes en deux morceaux, la question à part : trois morceaux.
    return [...enMorceaux(n, 2), [n]]
  }
  const n = e.vers.length
  if (e.sorte === 'charade') return n >= 3 ? enMorceaux(n, 3) : null
  const k = MORCEAUX_D_UNE_ENIGME[Math.min(n, 8)]
  return k && n >= 4 ? enMorceaux(n, Math.min(k, n)) : null
}

/**
 * Un découpage lu de la réserve, vérifié : chaque ligne une fois et une seule,
 * dans l'ordre, deux morceaux au moins. Mal formé, il ne compte pas — la règle
 * reprend la main, plutôt qu'une pièce qui montrerait une ligne deux fois ou
 * en oublierait une.
 */
export function lireLesMorceaux(brut: unknown, lignes: number): number[][] | undefined {
  if (!Array.isArray(brut) || brut.length < 2) return undefined
  const morceaux = brut.map(m => (Array.isArray(m) ? m.filter((i): i is number => Number.isInteger(i)) : []))
  const toutes = morceaux.flat()
  if (morceaux.some(m => m.length === 0) || toutes.length !== lignes || toutes.some((i, k) => i !== k)) return undefined
  return morceaux
}
