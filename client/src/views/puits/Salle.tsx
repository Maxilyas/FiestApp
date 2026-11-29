import type { Fiche } from '../../../../shared/puits/socle'
import { Icon } from '../../components/Icon'
import { espacesFines } from '../../format'
import { PLATEAUX } from './plateaux'

/**
 * La salle où une énigme se joue : son nom, ce qu'elle compte, sa règle en une
 * ligne, le plateau de son moule, et ses trois issues. Elle ne sait rien
 * d'aucune énigme, pas même si le téléphone en a la règle : elle passe au
 * plateau la fiche et l'état qu'on lui donne — ceux qu'il rejoue lui-même, ou
 * la vue que le serveur donne d'une énigme à secret —, et ses coups à la page.
 *
 * Sous `solution`, plus d'issue ni de sortie : on regarde.
 */
export function Salle({
  fiche,
  cle,
  nom,
  etat,
  compteur,
  fige,
  solution,
  rang,
  onAgir,
  onDire,
  onQuitter,
  onRecommencer,
  onRelire,
  onLangueAuChat,
}: {
  fiche: Fiche
  /** Son moule : sa clé, qui choisit le plateau, et son nom. */
  cle: string
  nom: string
  /** Ce que le plateau dessine : l'état du moment — ou celui d'un malheur, le temps de le voir. */
  etat: unknown
  /** Ce que l'en-tête compte (`compteurDe`). */
  compteur: { nombre: string; mots: string }
  fige: boolean
  solution: boolean
  /** Le nombre de gestes joués : le plateau repart de rien à chaque coup (ce qu'on tenait en main). */
  rang: number
  onAgir: (coup: unknown) => void
  onDire: (phrase: string) => void
  /** Quitter l'énigme : elle est gardée, on la reprend quand on veut. */
  onQuitter: () => void
  onRecommencer: () => void
  onRelire: () => void
  onLangueAuChat: () => void
}) {
  const Plateau = PLATEAUX[cle]
  return (
    <section className="pz-salle">
      <header className="pz-salle-tete">
        {/* Quitter, dit en toutes lettres sous sa croix (le propriétaire, le 29 novembre 2026 : « il faut un bouton quitter
            pendant les énigmes ») : une flèche seule ne disait pas qu'on pouvait partir. Rien n'y est perdu — l'énigme
            attend, « Reprendre » la rouvre —, d'où un seul toucher, sans « Quitter ? ». */}
        {solution ? (
          <span className="pz-quitter pz-quitter-vide" aria-hidden="true" />
        ) : (
          <button type="button" className="pz-quitter" aria-label="Quitter l’énigme" onClick={onQuitter}>
            <span className="pz-quitter-rond" aria-hidden="true">
              <Icon name="x" />
            </span>
            <span aria-hidden="true">Quitter</span>
          </button>
        )}
        <div>
          <p className="pz-sourcil">{solution ? 'La solution' : nom}</p>
          <h2 className="pz-titre" tabIndex={-1}>
            {espacesFines(fiche.titre)}
          </h2>
        </div>
        <p className="pz-compteur">
          <b>{compteur.nombre}</b>
          {compteur.mots}
        </p>
      </header>
      {fiche.regle && <p className="pz-regle">{espacesFines(fiche.regle)}</p>}
      <div className="pz-plateau">{Plateau && <Plateau key={rang} f={fiche} e={etat} agir={onAgir} dire={onDire} fige={fige} />}</div>
      {!solution && (
        <footer className="pz-issues">
          <button type="button" className="pz-lien" disabled={fige} onClick={onRecommencer}>
            Recommencer
          </button>
          <button type="button" className="pz-lien" disabled={fige} onClick={onRelire}>
            Relire
          </button>
          <button type="button" className="pz-lien" disabled={fige} onClick={onLangueAuChat}>
            Langue au chat
          </button>
        </footer>
      )}
    </section>
  )
}
