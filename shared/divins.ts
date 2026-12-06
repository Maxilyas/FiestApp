// Les avatars divins : des bijoux peints au-dessus des légendaires. Depuis le
// 21 novembre 2026, plus aucun ne descend sur une soirée : chacun se gagne là
// où l'on joue seul. Ce catalogue ne nomme que ceux dont le bijou est peint
// (`client/src/components/divins-peints.ts`) : le serveur ne range pas un
// Divin qu'il ne nomme pas, et une règle écrite avant son bijou dort jusqu'à
// lui.
//
// Un légendaire se gagne par un haut fait, et la page profil dit lequel : on
// sait ce qu'on veut avant de l'avoir. Un Divin, non. Ce qui le fait
// descendre n'est écrit nulle part où un téléphone pourrait le lire : ce
// module part dans le paquet du navigateur, il ne porte donc que de quoi
// dessiner et nommer. La règle vit dans `server/src/core/divins.ts` — et la
// légende aussi : lue dans le code de la page, une légende en dirait presque
// autant que la règle. Le serveur ne la raconte qu'à celui sur qui le Divin
// est descendu.
//
// Comme le reste du profil, un Divin ne donne AUCUN avantage de jeu.
//
// Depuis le 6 décembre 2026, un Divin descendu sur quelqu'un se montre à
// tous, peint, avec qui l'a — et sa légende se lit à la demande (`DivinDeTous`).
// Sa règle, elle, ne quitte toujours pas le serveur.

import type { ApparenceDeLAvatar } from './profil'

export interface Divin {
  key: string
  nom: string
}

export const DIVINS: Divin[] = [
  { key: 'dv:helios', nom: 'Hélios' },
  { key: 'dv:seraphin', nom: 'Le Séraphin' },
  { key: 'dv:lotus', nom: 'Le Lotus Sacré' },
  { key: 'dv:arbre', nom: 'L’Arbre-Monde' },
  { key: 'dv:dechu', nom: 'L’Ange Déchu' },
  { key: 'dv:chronos', nom: 'Chronos' },
  // Les douze du 21 novembre 2026, leurs bijoux peints le lendemain.
  { key: 'dv:athena', nom: 'Athéna' },
  { key: 'dv:thot', nom: 'Thot' },
  { key: 'dv:demiurge', nom: 'Le Démiurge' },
  { key: 'dv:ariane', nom: 'Ariane' },
  { key: 'dv:mnemosyne', nom: 'Mnémosyne' },
  { key: 'dv:heracles', nom: 'Héraclès' },
  { key: 'dv:sisyphe', nom: 'Sisyphe' },
  { key: 'dv:nike', nom: 'Nikê' },
  { key: 'dv:osiris', nom: 'Osiris' },
  { key: 'dv:hecate', nom: 'Hécate' },
  { key: 'dv:artemis', nom: 'Artémis' },
  { key: 'dv:pantheon', nom: 'Le Panthéon' },
  // Le dix-neuvième, le 29 novembre 2026, peint le même jour : son nom est son indice.
  { key: 'dv:hades', nom: 'Hadès' },
]

const PAR_CLE = new Map(DIVINS.map(d => [d.key, d]))

export function divin(key: unknown): Divin | undefined {
  return typeof key === 'string' ? PAR_CLE.get(key) : undefined
}

/**
 * Un Divin descendu, tel que le serveur le raconte à celui qui l'a : ce
 * qu'il a fallu faire, dit à qui vient de le faire.
 */
export interface DivinDescendu {
  key: string
  legende: string
  /** Un Divin de l'ombre se gagne en tombant. */
  ton: 'eclat' | 'ombre'
}

/** Le premier porteur d'un Divin, tel que tous le voient : son prénom comme il se lit (invariant 17), et l'avatar qu'il porte. */
export type PorteurDUnDivin = { id: string; nom: string; avatar: string } & ApparenceDeLAvatar

/**
 * Un Divin descendu sur quelqu'un, tel que tout profil le voit dans sa
 * collection (le choix du propriétaire du 6 décembre 2026 : « il serait donc
 * visible par tous dans la collection ») : son bijou, le premier sur qui il
 * est descendu — rien que lui, le même jour : « uniquement le premier joueur
 * qui l'a eu » —, jamais comment ni quand, et sa légende s'il a choisi de la
 * lire.
 */
export interface DivinDeTous {
  key: string
  /**
   * Le premier sur qui il est descendu, s'il est un autre que lui et qu'il ne s'est pas masqué du classement — masqué,
   * le Divin se montre sans nom : nommer le suivant le ferait passer pour celui qui l'a débloqué. Un suspendu ou un
   * supprimé n'est plus porteur : le suivant devient le premier.
   */
  premier?: PorteurDUnDivin
  /** C'est sur lui qu'il est descendu en premier. */
  premierCestLui?: true
  /** Il le porte lui-même. */
  aLui?: true
  /** Sa légende entière : il le porte, ou il a choisi de la lire. Absente sinon : elle se lit à sa demande. */
  legende?: string
}

/** `GET /api/joueur/divins` : les Divins descendus sur quelqu'un, dans l'ordre du catalogue. */
export interface DivinsDeTous {
  divins: DivinDeTous[]
}

/** `POST /api/joueur/divins/legende` (`{ divin }`) : sa légende, lue pour de bon, sur tous ses appareils. */
export interface LegendeLue {
  accuse: true
  divin: DivinDeTous
}
