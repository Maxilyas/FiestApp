import type { Fiche, MouleQuelconque, Rejeu, Verdict } from '../../../../shared/puits/socle'
import { Icon } from '../../components/Icon'
import { espacesFines } from '../../format'
import { compteurDe } from './partie'
import { PLATEAUX } from './plateaux'

/**
 * La salle où une énigme se joue : son nom, ce qu'elle compte, sa règle en une
 * ligne, le plateau de son moule, et ses trois issues. Elle ne sait rien
 * d'aucune énigme : elle passe l'état au plateau, et ses coups à la page.
 *
 * `montre` remplace l'état le temps d'un malheur — le loup a mangé la chèvre,
 * et on le voit avant que l'énigme reparte. Sous `solution`, plus d'issue : on
 * regarde.
 */
export function Salle({
  fiche,
  moule,
  verdict,
  rejeu,
  montre,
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
  moule: MouleQuelconque
  verdict: Verdict
  rejeu: Pick<Rejeu<unknown>, 'etat' | 'coups' | 'defaites'>
  montre: { etat: unknown } | null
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
  const Plateau = PLATEAUX[moule.cle]
  const compteur = compteurDe(moule, fiche, verdict, montre ? { ...rejeu, etat: montre.etat } : rejeu)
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
          <p className="pz-sourcil">{solution ? 'La solution' : moule.nom}</p>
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
      <div className="pz-plateau">{Plateau && <Plateau key={rang} f={fiche} e={montre ? montre.etat : rejeu.etat} agir={onAgir} dire={onDire} fige={fige} />}</div>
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
