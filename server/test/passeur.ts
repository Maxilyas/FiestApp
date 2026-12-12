// Le problème du banc : le passeur, le loup, la chèvre et le chou — celui de
// la maquette du 25 novembre 2026 (`retours/2026-11-25/le-probleme-du-sphinx/`).
// Tout le monde le connaît : les épreuves et les photos le posent sans rien
// gâcher au propriétaire, qui joue aussi. Jamais dans la réserve livrée
// (`server/content/sphinx/problemes.json`), seulement au banc
// (`enigmesDuSphinx`), en ses deux formes de réponse. Et de quoi retrouver la
// pièce qu'une visite pose (`laPieceDe`).
import type { Enigme, ProblemeDeLaReserve } from '../src/core/sphinx'

/**
 * La pièce qu'une visite pose, retrouvée dans une réserve par ce que la page en reçoit — ses vers, ou le titre et la
 * question de son problème. Son numéro ne part qu'une fois la visite close : avec le recueil, il menait à la page du
 * livre, et le livre a sa clé (le 9 décembre 2026). Les épreuves s'en servent pour y répondre.
 */
export function laPieceDe(vue: { vers: readonly string[]; probleme?: { titre: string; question: string } }, reserve: readonly Enigme[]): Enigme {
  const piece = reserve.find(e =>
    vue.probleme
      ? e.probleme?.titre === vue.probleme.titre && e.probleme.question === vue.probleme.question
      : e.vers.length > 0 && e.vers.join('\n') === vue.vers.join('\n'),
  )
  if (!piece) throw new Error('La pièce de cette visite n’est pas dans la réserve du banc.')
  return piece
}

const RECIT = [
  'Un passeur doit faire traverser la rivière à un loup, une chèvre et un chou.',
  'Sa barque est si petite qu’il n’y tient qu’avec un seul des trois.',
  'Laissés seuls sur une rive, le loup mange la chèvre, et la chèvre mange le chou. Quand le passeur est là, personne ne mange personne.',
]
const EXPLICATION: ProblemeDeLaReserve['explication'] = [
  { dit: 'D’abord la chèvre. Sur la rive, le loup et le chou se tiennent tranquilles.', etat: '🐺🥬 | 🐐' },
  { dit: 'Il revient seul.', etat: '🐺🥬 | 🐐' },
  { dit: 'Il passe le loup… mais en face, il ne peut pas le laisser avec la chèvre.', etat: '🥬 | 🐐🐺' },
  { dit: 'Alors il ramène la chèvre : ce qu’on a passé peut revenir.', etat: '🐐🥬 | 🐺' },
  { dit: 'Il passe le chou. Le loup et le chou, ensemble, ne risquent rien.', etat: '🐐 | 🐺🥬' },
  { dit: 'Il revient seul, et passe enfin la chèvre. Sept traversées.', etat: ' | 🐺🐐🥬' },
]
const SOURCE = { texte: 'Attribué à Alcuin d’York, Propositiones ad acuendos juvenes, n° XVIII, vers l’an 800' }

/** Le passeur, à nombre : combien de traversées, au moins ? Trois essais. */
export const PASSEUR: Enigme = {
  numero: 'p-passeur',
  sorte: 'probleme',
  difficulte: 'facile',
  vers: [],
  solution: 'sept traversées',
  acceptees: [],
  presque: [],
  page: '',
  facSimile: '',
  probleme: {
    titre: 'Le passeur',
    recit: RECIT,
    question: 'Combien de traversées lui faut-il, au moins, pour tout passer sain et sauf ?',
    aide: 'Un aller compte pour une traversée, un retour aussi.',
    figure: '🚣 🐺 🐐 🥬',
    reponse: { sorte: 'nombre', valeur: 7 },
    explication: EXPLICATION,
    source: SOURCE,
  },
}

/** Le passeur, à choisir : qui passe en premier ? Un seul essai ; la chèvre est la deuxième proposition. */
export const PASSEUR_A_CHOISIR: Enigme = {
  ...PASSEUR,
  numero: 'p-passeur-choix',
  solution: 'la chèvre',
  probleme: {
    ...PASSEUR.probleme!,
    question: 'Qui doit-il faire passer en premier ?',
    aide: undefined,
    reponse: {
      sorte: 'choix',
      propositions: [
        { texte: 'Le loup', emoji: '🐺' },
        { texte: 'La chèvre', emoji: '🐐' },
        { texte: 'Le chou', emoji: '🥬' },
      ],
      bonne: 1,
    },
  },
}
