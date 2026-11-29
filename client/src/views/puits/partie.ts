import { hasardDuCoup, rejouer, type Fiche, type Geste, type MouleQuelconque, type Rejeu } from '../../../../shared/puits/socle'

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
      /** Une défaite : sa phrase, et le plateau tel qu'il était au moment du malheur — l'énigme est déjà repartie dessous. */
      perdue?: { phrase: string; etat: unknown }
      /** Ses essais sont épuisés : l'énigme s'ensable, au serveur de le dire. */
      ensablee: boolean
      /** Dans un duel, le plateau entre son coup et celui du Sphinx : l'écran le montre un instant, sans quoi les deux tomberaient ensemble. */
      avantLaRiposte?: { etat: unknown }
    }

/** Un coup de plus — soufflé par le Sphinx quand `indice` : il compte comme les autres, et coûte la troisième étoile. */
export function apresUnCoup(m: MouleQuelconque, f: Fiche, graine: number, gestes: readonly Geste[], coup: unknown, indice = false): ApresUnCoup {
  const avant = rejouer(m, f, graine, gestes)
  const joue = m.jouer(f, avant.etat, coup)
  if (!joue.etat) return { refus: joue.refus ?? 'Non.' }
  const suite: Geste[] = [...gestes, indice ? { coup, indice: true } : { coup }]
  const rejeu = rejouer(m, f, graine, suite)
  // La riposte du Sphinx, refaite ici au hasard même du rejeu (`hasardDuCoup`, au rang de ce geste) : le plateau qu'elle
  // laisse est celui d'une défaite à montrer — `rejouer`, lui, a déjà fait repartir l'énigme.
  let riposte: unknown
  if (m.riposte && !m.fini(f, joue.etat)) riposte = m.jouer(f, joue.etat, m.riposte(f, joue.etat, hasardDuCoup(graine, gestes.length))).etat
  const gagnee = !!rejeu.fin && 'gagne' in rejeu.fin
  const perdue = rejeu.fin && 'perdu' in rejeu.fin ? { phrase: rejeu.fin.perdu, etat: riposte ?? joue.etat } : undefined
  return {
    gestes: suite,
    rejeu,
    gagnee,
    ...(perdue && { perdue }),
    ensablee: !!perdue && f.essais != null && rejeu.defaites >= f.essais,
    ...(riposte !== undefined && { avantLaRiposte: { etat: joue.etat } }),
  }
}

/** « Annuler » : le dernier coup repris, ou le refus de la règle (rien à annuler, un moule où rien ne se reprend). */
export function apresUneAnnulation(m: MouleQuelconque, f: Fiche, graine: number, gestes: readonly Geste[]): { refus: string } | { gestes: Geste[] } {
  const suite: Geste[] = [...gestes, { annule: true }]
  const r = rejouer(m, f, graine, suite)
  return r.refus ? { refus: r.refus } : { gestes: suite }
}

// Ce que l'écran dit d'une partie — son compte, son bilan — se dit aussi au serveur, pour les énigmes à secret :
// une seule copie, dans `shared/puits/dire.ts`.
export { bilanDe, compteurDe, resteDit } from '../../../../shared/puits/dire'
