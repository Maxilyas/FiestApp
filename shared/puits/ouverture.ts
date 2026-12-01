// L'ouverture du puits, sans rien importer : l'accueil, la page servie et le
// serveur la lisent sans faire venir une seule énigme.
//
// Deux portes, l'une devant l'autre.
//
// La première est celle du déploiement, comme le Cabinet avant le 31 octobre
// 2026 (`shared/cabinet/ouverture.ts`) : tant que `PUITS_EN_PRODUCTION` était
// faux, le puits n'existait pas en production — ni rangée sur l'accueil, ni
// route —, et partout ailleurs le propriétaire l'essayait (« En hors prod
// prévoir un moyen pour moi de tester », le 28 novembre 2026). Il y naît
// scellé depuis le 1er décembre 2026 : un joueur de la production, Ben, tenait
// ses douze maîtres, et rien ne s'était passé — ni puits ouvert, ni annonce
// (« j'aimerais que tu regardes pour ouvrir à tout le monde », le propriétaire).
//
// La seconde est celle du jeu, sa page de maintenance : le puits naît scellé
// (« bientôt »), et s'ouvre à tous le jour où un joueur tient ses douze maîtres
// (« la page s'ouvre à tout le monde une fois qu'une personne ait réussi les 12
// maîtres », le même jour). Un testeur de la page y entre avant, et le QG
// l'ouvre ou la referme à la main.

/**
 * Vrai depuis le 1er décembre 2026 : le puits existe en production, et y naît scellé — le premier joueur qui y tient
 * ses douze maîtres le descelle pour tous, à son accueil, à la fin d'une épreuve de maître ou à sa visite de la page.
 * Le repasser à faux l'en retirerait, ses tables et ce qui s'y est gagné restant en base.
 */
export const PUITS_EN_PRODUCTION = true

/** Le puits existe-t-il sur ce serveur ? Hors ligne et hors production, toujours. */
export function puitsIci({ online, env }: { online: boolean; env: string }): boolean {
  return PUITS_EN_PRODUCTION || !online || env !== 'production'
}

/** Les maîtres qu'un joueur doit tenir pour desceller le puits, pour tous : les douze sentiers. */
export const MAITRES_POUR_LE_PUITS = 12

/**
 * Combien de temps l'accueil annonce le descellement (le choix du propriétaire du 29 novembre 2026 : « ça fait vraie
 * surprise ») : une quinzaine de jours. Passé ce délai, un joueur qui arrive ne lirait plus qu'il « vient d'être » descellé.
 */
export const JOURS_DE_L_ANNONCE_DU_PUITS = 15
export const ANNONCE_DU_PUITS_MS = JOURS_DE_L_ANNONCE_DU_PUITS * 24 * 3_600_000

/** La clé sous laquelle l'annonce se retient vue, dans les lignes `annoncee` de `profile_sphinx` : ce n'est le nom d'aucun Divin. */
export const CLE_DE_L_ANNONCE_DU_PUITS = 'puits'
