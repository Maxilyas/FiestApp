import type { ComponentType } from 'react'

// Ce qu'un plateau reçoit, quel que soit son moule. Il dessine l'état que la
// règle lui donne et rend de vrais coups (`agir`) ; ce qu'on choisit avant de
// jouer — qui embarque, quelle cruche on tient — reste chez lui, en état de
// composant : la règle ne voit que la barque qui part (`shared/puits/socle.ts`).
// La salle le remonte à chaque coup joué (`key`) : ce choix repart de rien.
export interface PropsDuPlateau<F = unknown, E = unknown, C = unknown> {
  f: F
  e: E
  /** Joue un coup : la salle le passe à la règle, et le Sphinx dit le refus s'il y en a un. */
  agir: (coup: C) => void
  /** Ce que le plateau fait dire au Sphinx sans jouer : un choix qu'il refuse d'avance. */
  dire: (phrase: string) => void
  /** Rien ne se touche : la solution qu'on regarde, une défaite qu'on constate, la partie finie. */
  fige: boolean
}

// Chaque moule a sa fiche, son état et son coup : le registre les manie sans les connaître, comme `MouleQuelconque`.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Plateau = ComponentType<PropsDuPlateau<any, any, any>>
