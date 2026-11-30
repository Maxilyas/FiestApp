import type { ReactNode } from 'react'
import type { Fiche } from '../../../../shared/puits/socle'
import { Icon, type IconName } from '../../components/Icon'
import { espacesFines } from '../../format'
import { PLATEAUX } from './plateaux'

/**
 * La salle où une énigme se joue : son nom, ce qu'elle compte, sa règle en une
 * ligne, le plateau de son moule, et ses trois issues. Elle ne sait rien
 * d'aucune énigme, pas même si le téléphone en a la règle : elle passe au
 * plateau la fiche et l'état qu'on lui donne — ceux qu'il rejoue lui-même, ou
 * la vue que le serveur donne d'une énigme à secret —, et ses coups à la page.
 *
 * Sous `solution`, plus d'issue ni de sortie : on regarde — ou l'on passe à la fin (`onPasser`).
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
  onAnnuler,
  peutAnnuler,
  onIndice,
  onRelire,
  onLangueAuChat,
  sous,
  onPasser,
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
  /** Reprendre le dernier coup : absent là où rien ne se reprend (`peutAnnuler`, `shared/puits/socle.ts`). */
  onAnnuler?: () => void
  /** Il y a un coup à reprendre. */
  peutAnnuler?: boolean
  /** Le Sphinx souffle le pas suivant : absent là où il ne sait pas le trouver (`peutSouffler`). */
  onIndice?: () => void
  onRelire: () => void
  onLangueAuChat: () => void
  /** Ce qui se dit sous les outils, quand il y a lieu : « Ma réponse était juste ? » après une réponse refusée. */
  sous?: ReactNode
  /** Sous `solution`, tant qu'elle se rejoue coup par coup : la poser d'un coup. */
  onPasser?: () => void
}) {
  const Plateau = PLATEAUX[cle]
  return (
    <section className="pz-salle">
      <header className="pz-salle-tete">
        {/* Quitter, dit en toutes lettres sous sa croix (le propriétaire, le 29 novembre 2026 : « il faut un bouton quitter
            pendant les énigmes ») : une flèche seule ne disait pas qu'on pouvait partir. Rien n'y est perdu — l'énigme
            attend, « Reprendre » la rouvre —, d'où un seul toucher, sans « Quitter ? ». */}
        {solution ? (
          // Pendant que la solution se rejoue, « Passer » prend la place de la croix : à un niveau 5, des dizaines de coups
          // défilaient un à un sans rien pour les sauter (la tablée du 30 novembre 2026). Il pose l'état final et rend la main
          // au Sphinx, qui dit la fin comme d'habitude. Rejouée, la place reste vide : on regarde.
          onPasser ? (
            <button type="button" className="pz-quitter" aria-label="Passer : voir la fin de la solution" onClick={onPasser}>
              <span className="pz-quitter-rond" aria-hidden="true">
                <Icon name="skip" />
              </span>
              <span aria-hidden="true">Passer</span>
            </button>
          ) : (
            <span className="pz-quitter pz-quitter-vide" aria-hidden="true" />
          )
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
      {/* Une barre d'outils, chaque geste son dessin et son mot : cinq liens soulignés ne tenaient pas sur une ligne de
          360 px, et « Annuler » ou « Un indice » s'y seraient perdus. Annuler et l'indice ne paraissent que là où ils
          existent — Annuler dans un chemin et une pose (`peutAnnuler`), l'indice là où le Sphinx sait le trouver
          (`peutSouffler`). */}
      {!solution && (
        <footer className="pz-outils" aria-label="Pendant l’énigme">
          {onAnnuler && <Outil icone="annuler" mot="Annuler" desactive={fige || !peutAnnuler} onClick={onAnnuler} />}
          {/* « Recommencer » ne tient pas dans un des cinq outils d'une ligne de 360 px (74 px pour 66) : le mot dit « Du
              début », et l'oreille entend le geste entier, qui le contient. */}
          <Outil icone="rotate" mot="Du début" nom="Recommencer du début" desactive={fige} onClick={onRecommencer} />
          {onIndice && <Outil icone="sparkles" mot="Un indice" desactive={fige} onClick={onIndice} />}
          <Outil icone="book" mot="Relire" desactive={fige} onClick={onRelire} />
          <Outil icone="flag" mot="Langue au chat" desactive={fige} onClick={onLangueAuChat} />
        </footer>
      )}
      {!solution && sous}
    </section>
  )
}

/** Un outil de l'énigme : son dessin dans un rond, son mot dessous ; `nom`, ce que l'oreille entend quand le mot est court. */
function Outil({ icone, mot, nom, desactive, onClick }: { icone: IconName; mot: string; nom?: string; desactive: boolean; onClick: () => void }) {
  return (
    <button type="button" className="pz-outil" aria-label={nom} disabled={desactive} onClick={onClick}>
      <span className="pz-outil-rond" aria-hidden="true">
        <Icon name={icone} />
      </span>
      <span>{mot}</span>
    </button>
  )
}
