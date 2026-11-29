// L'ouverture du puits, sans rien importer : l'accueil, la page servie et le
// serveur la lisent sans faire venir une seule énigme.
//
// Deux portes, l'une devant l'autre.
//
// La première est celle du déploiement, comme le Cabinet avant le 31 octobre
// 2026 (`shared/cabinet/ouverture.ts`) : tant que `PUITS_EN_PRODUCTION` est
// faux, le puits n'existe pas en production — ni rangée sur l'accueil, ni
// route. Il existe partout ailleurs : c'est là que le propriétaire l'essaie
// (« En hors prod prévoir un moyen pour moi de tester », le 28 novembre 2026).
//
// La seconde est celle du jeu, sa page de maintenance : le puits naît scellé
// (« bientôt »), et s'ouvre à tous le jour où un joueur tient ses douze maîtres
// (« la page s'ouvre à tout le monde une fois qu'une personne ait réussi les 12
// maîtres », le même jour). Un testeur de la page y entre avant, et le QG
// l'ouvre ou la referme à la main.

/** Faux tant que le puits n'est pas prêt pour la production : le passer à vrai l'y fait naître, scellé. */
export const PUITS_EN_PRODUCTION = false

/** Le puits existe-t-il sur ce serveur ? Hors ligne et hors production, toujours. */
export function puitsIci({ online, env }: { online: boolean; env: string }): boolean {
  return PUITS_EN_PRODUCTION || !online || env !== 'production'
}

/** Les maîtres qu'un joueur doit tenir pour desceller le puits, pour tous : les douze sentiers. */
export const MAITRES_POUR_LE_PUITS = 12
