import { compteDe, hasardDuCoup, rejouer, tournantDe, type Fiche, type Geste, type MouleQuelconque, type Rejeu } from '../../../../shared/puits/socle'
import { TROP_DE_COUPS, ditAvantLaBorne, ditLeTournant, essaiPlein } from '../../../../shared/puits/dire'

// Une partie du puits, côté téléphone, sans React : ce qu'un coup fait à la
// liste des gestes, et ce que l'écran en dit. La règle est celle du serveur
// (`rejouer`, `shared/puits/socle.ts`) : le téléphone montre tout de suite ce
// que le serveur conclura en rejouant les mêmes gestes — il ne décide rien.

/** Ce qu'un coup donne : refusé par la règle, ou la liste d'après et où elle mène. */
export type ApresUnCoup =
  | { refus: string }
  | {
      gestes: Geste[]
      rejeu: Rejeu<unknown>
      /** La partie est gagnée : au serveur de le confirmer, et de dire ses étoiles. */
      gagnee: boolean
      /**
       * Une défaite : sa phrase, et le plateau tel qu'il était au moment du malheur — l'énigme est déjà repartie dessous.
       * `tournant` : d'un duel, ce que le Sphinx dit ensuite du coup où la partie a tourné (`ditLeTournant`).
       */
      perdue?: { phrase: string; etat: unknown; tournant?: string }
      /** Dans un duel, le plateau entre son coup et celui du Sphinx : l'écran le montre un instant, sans quoi les deux tomberaient ensemble. */
      avantLaRiposte?: { etat: unknown }
      /** L'essai approche de sa borne : ce que le Sphinx en dit, une fois (`ditAvantLaBorne`). */
      bientotPlein?: string
    }

/**
 * Un coup de plus — soufflé par le Sphinx quand `indice` : il compte comme les autres, et coûte la troisième étoile.
 * L'essai plein (`essaiPlein`), le coup est refusé ici, avant le serveur — sauf celui qui gagne, que le serveur prend
 * toujours : jusqu'au 5 décembre 2026, l'écran laissait résoudre une grille que le serveur refusait ensuite.
 */
export function apresUnCoup(m: MouleQuelconque, f: Fiche, graine: number, gestes: readonly Geste[], coup: unknown, indice = false): ApresUnCoup {
  const avant = rejouer(m, f, graine, gestes)
  const joue = m.jouer(f, avant.etat, coup)
  if (!joue.etat) return { refus: joue.refus ?? 'Non.' }
  const suite: Geste[] = [...gestes, indice ? { coup, indice: true } : { coup }]
  const rejeu = rejouer(m, f, graine, suite)
  const gagnee = !!rejeu.fin && 'gagne' in rejeu.fin
  if (!gagnee && essaiPlein(gestes, avant)) return { refus: TROP_DE_COUPS }
  // La riposte du Sphinx, refaite ici au hasard même du rejeu (`hasardDuCoup`, au rang de ce geste dans la partie —
  // `compteDe` : une liste tassée ne commence pas au rang 0) : le plateau qu'elle laisse est celui d'une défaite à
  // montrer — `rejouer`, lui, a déjà fait repartir l'énigme.
  let riposte: unknown
  if (m.riposte && !m.fini(f, joue.etat)) riposte = m.jouer(f, joue.etat, m.riposte(f, joue.etat, hasardDuCoup(graine, compteDe(gestes)))).etat
  // Un duel perdu dit où il a tourné : le dernier coup où le joueur pouvait encore gagner, cherché dans la partie qu'il vient de finir.
  const tournant = rejeu.fin && 'perdu' in rejeu.fin && m.riposte ? tournantDe(m, f, graine, suite) : null
  const perdue = rejeu.fin && 'perdu' in rejeu.fin ? { phrase: rejeu.fin.perdu, etat: riposte ?? joue.etat, ...(tournant && { tournant: ditLeTournant(tournant) }) } : undefined
  const bientotPlein = gagnee ? null : ditAvantLaBorne(suite, rejeu)
  return {
    gestes: suite,
    rejeu,
    gagnee,
    ...(perdue && { perdue }),
    ...(riposte !== undefined && { avantLaRiposte: { etat: joue.etat } }),
    ...(bientotPlein && { bientotPlein }),
  }
}

/** « Annuler » : le dernier coup repris, ou le refus de la règle (rien à annuler, un moule où rien ne se reprend) — un geste de plus, que la borne compte aussi. */
export function apresUneAnnulation(m: MouleQuelconque, f: Fiche, graine: number, gestes: readonly Geste[]): { refus: string } | { gestes: Geste[] } {
  if (essaiPlein(gestes, rejouer(m, f, graine, gestes))) return { refus: TROP_DE_COUPS }
  const suite: Geste[] = [...gestes, { annule: true }]
  const r = rejouer(m, f, graine, suite)
  return r.refus ? { refus: r.refus } : { gestes: suite }
}

// Ce que l'écran dit d'une partie — son compte, son bilan — se dit aussi au serveur, pour les énigmes à secret :
// une seule copie, dans `shared/puits/dire.ts`.
export { UNE_ETOILE_DE_MOINS, bilanDe, compteurDe, ditLeGenreFerme, ditLeGenreFini, resteDit } from '../../../../shared/puits/dire'
