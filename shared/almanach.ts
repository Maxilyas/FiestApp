// L'Almanach — le thème qui suit le calendrier (le 1er décembre 2026, le
// souhait d'un joueur : « un thème qui change […] selon le mois ou la saison,
// avec des éléments de décor selon les mois (Noël pour décembre,
// Halloween…) »). Une même cité-jardin du futur, peinte douze fois : la page
// du mois, sa fête tout le mois (le choix du propriétaire), et son habit —
// clair aux beaux jours, sombre l'hiver, comme le ciel du tableau.
//
// Pure, et sans le serveur : `themeJoueur.ts` la lit pour poser la page sur
// <html>, la chaîne des décors (`server/scripts/anime/decors.ts`) pour savoir
// quoi peindre et livrer.
import { paquesDe } from './saisons'

/** Une page de l'Almanach : sa clé (celle de son image et de `data-almanach`) et son habit. */
export interface PageDeLAlmanach {
  cle: CleDeLaPage
  /**
   * Son tableau est un jour clair : la page prend l'habit clair (`data-clair`).
   * Halloween se peint au crépuscule : il ouvre l'habit sombre dès octobre.
   */
  clair: boolean
}

export type CleDeLaPage =
  | 'nouvel-an'
  | 'saint-valentin'
  | 'printemps'
  | 'paques'
  | 'mai'
  | 'musique'
  | 'ete'
  | 'aout'
  | 'rentree'
  | 'halloween'
  | 'novembre'
  | 'noel'

/** Les douze pages, de janvier à décembre — mars et avril se partagent le printemps et Pâques. */
export const PAGES_DE_L_ALMANACH: readonly PageDeLAlmanach[] = [
  { cle: 'nouvel-an', clair: false },
  { cle: 'saint-valentin', clair: false },
  { cle: 'printemps', clair: true },
  { cle: 'paques', clair: true },
  { cle: 'mai', clair: true },
  { cle: 'musique', clair: true },
  { cle: 'ete', clair: true },
  { cle: 'aout', clair: true },
  { cle: 'rentree', clair: true },
  { cle: 'halloween', clair: false },
  { cle: 'novembre', clair: false },
  { cle: 'noel', clair: false },
]

const page = (cle: CleDeLaPage) => PAGES_DE_L_ALMANACH.find(p => p.cle === cle)!

/** La page de chaque mois, sauf mars et avril : Pâques suit la lune. */
const DU_MOIS: Record<number, CleDeLaPage> = {
  1: 'nouvel-an',
  2: 'saint-valentin',
  5: 'mai',
  6: 'musique',
  7: 'ete',
  8: 'aout',
  9: 'rentree',
  10: 'halloween',
  11: 'novembre',
  12: 'noel',
}

/**
 * La page d'un mois (1 à 12) de l'année. Pâques habille le mois de son
 * dimanche — mars un peu plus d'une année sur cinq (le 28 mars 2027, puis
 * 2032, 2035) —, et l'autre des deux prend le printemps sans fête : une page
 * d'avril toujours à Pâques l'aurait fêtée un mois après elle en 2027.
 */
export function pageDeLAlmanach(annee: number, mois: number): PageDeLAlmanach {
  if (mois === 3 || mois === 4) return page(Number(paquesDe(annee).slice(5, 7)) === mois ? 'paques' : 'printemps')
  return page(DU_MOIS[mois] ?? 'noel')
}
