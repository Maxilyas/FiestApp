import { METRES_PAR_PALIER, pluriel } from '../../../../shared/puits/socle'
import type { ClassementDuPuits, LigneDuClassementDuPuits } from '../../../../shared/puits/vues'
import { Avatar } from '../../components/Avatar'
import { useCarteDUnProfil } from '../../components/CarteDUnProfil'
import { Icon } from '../../components/Icon'
import { NomLaure } from '../../components/Laurier'
import { Ecrin } from '../../components/Plaque'
import { deNom, espacesFines } from '../../format'

// « Les plus profonds » : le classement du puits, sur son propre écran. Les pièces sont celles des classements du défi
// (l'avatar tel qu'il le porte, son écrin, son nom) ; la ligne, elle, est du puits — sa nuit, son or —, et aucune
// feuille n'est importée ici : la page les fait venir (`lesFeuillesDuPuits`).

const ecrit = (l: LigneDuClassementDuPuits) => `rang ${l.rang}, palier ${l.profondeur}, ${l.profondeur * METRES_PAR_PALIER} mètres`

/** Une ligne : sa place, son avatar, son prénom, et jusqu'où il est descendu. Un toucher ouvre sa carte. */
function Ligne({ ligne: l, moi, onOuvrir }: { ligne: LigneDuClassementDuPuits; moi: boolean; onOuvrir: (profileId: string) => void }) {
  return (
    // Le nom du bouton remplace tout son contenu : la place et la profondeur doivent y être.
    <button type="button" className={moi ? 'pz-profond pz-profond-moi' : 'pz-profond'} aria-label={`La carte ${deNom(l.nom)} — ${ecrit(l)}`} onClick={() => onOuvrir(l.profileId)}>
      <span className="pz-rang" aria-hidden="true">
        {l.rang}
      </span>
      <Ecrin plaque={l.plaque}>
        <Avatar className="pz-profond-avatar" avatar={l.avatar} finition={l.finition} legendaire={l.legendaire} sceau={l.sceau} eclat={l.eclat} bordure={l.bordure} />
      </Ecrin>
      <span className="pz-profond-nom">
        <NomLaure nom={l.nom} laurier={l.laurier} />
      </span>
      <span className="pz-profond-fond" aria-hidden="true">
        <b>palier {l.profondeur}</b>
        <span>{l.profondeur * METRES_PAR_PALIER} m</span>
      </span>
    </button>
  )
}

/** Les plus profonds : ceux qui sont descendus le plus bas, et sa propre ligne au bout s'il est plus loin que la liste. */
export function Profonds({ classement, onRetour, occupe }: { classement: ClassementDuPuits; onRetour: () => void; occupe: boolean }) {
  const { ouvrir, carte } = useCarteDUnProfil()
  const { lignes, moi, sienne, joueurs } = classement
  return (
    <div className="pz-atelier pz-profonds pz-vue">
      <div className="pz-atelier-tete">
        <button type="button" className="pz-retour" aria-label="Revenir au puits" disabled={occupe} onClick={onRetour}>
          <Icon name="arrow-left" />
        </button>
        <div>
          <h1 tabIndex={-1}>Les plus profonds</h1>
          <p className="pz-fond">{joueurs ? espacesFines(`${pluriel(joueurs, 'descendu', 'descendus')} au puits.`) : 'Le puits attend ses premiers.'}</p>
        </div>
      </div>
      {lignes.length === 0 ? (
        <p className="pz-vide">Personne n’est encore descendu.</p>
      ) : (
        <div className="pz-profonds-liste">
          {lignes.map(l => (
            <Ligne key={l.profileId} ligne={l} moi={l.profileId === sienne} onOuvrir={ouvrir} />
          ))}
          {moi && (
            <>
              <p className="pz-points-de-suite" aria-hidden="true">
                …
              </p>
              <Ligne ligne={moi} moi onOuvrir={ouvrir} />
            </>
          )}
        </div>
      )}
      {carte}
    </div>
  )
}
