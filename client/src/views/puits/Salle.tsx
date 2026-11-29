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
 * Sous `solution`, plus d'issue : on regarde.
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
  onPlusTard,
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
  onPlusTard: () => void
  onRecommencer: () => void
  onRelire: () => void
  onLangueAuChat: () => void
}) {
  const Plateau = PLATEAUX[cle]
  return (
    <section className="pz-salle">
      <header className="pz-salle-tete">
        {solution ? (
          <span className="pz-retour pz-retour-vide" aria-hidden="true" />
        ) : (
          <button type="button" className="pz-retour" aria-label="Plus tard : revenir au puits" onClick={onPlusTard}>
            <Icon name="arrow-left" />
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
