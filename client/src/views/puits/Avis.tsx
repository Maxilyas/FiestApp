import { useState } from 'react'
import { ApiError, motifDe } from '../../api'
import { espacesFines } from '../../format'
import type { Pouce } from '../../../../shared/puits/vues'

// Ce que le joueur dit d'une énigme (les deux souhaits du propriétaire du 29 novembre 2026) : si elle lui a plu — un
// pouce, discret, à côté de « Continuer » —, et que sa réponse était juste quand le Sphinx l'a refusée. Ni l'un ni
// l'autre ne parle par la boîte du Sphinx : une réplique neuve couperait le scénario de la fin, qui attend un toucher.

/**
 * Le pouce de la fin : levé, baissé, ou retiré d'un second toucher. Une voix par énigme — par genre pour une énigme
 * inventée —, que le serveur garde et redit à la fin suivante (`FinDUnePartie.pouce`). La page tient la voix : le
 * pouce disparaît le temps d'une question du Sphinx, et ne doit pas l'oublier.
 */
export function PoucesDeLaFin({ pouce, occupe, onPouce }: { pouce: Pouce | undefined; occupe: boolean; onPouce: (voulu: Pouce) => void }) {
  return (
    <div className="pz-pouces" role="group" aria-label="Cette énigme t’a plu ?">
      {(
        [
          ['haut', '👍', 'Elle m’a plu'],
          ['bas', '👎', 'Elle ne m’a pas plu'],
        ] as const
      ).map(([sens, dessin, dit]) => (
        <button key={sens} type="button" className="pz-pouce" aria-pressed={pouce === sens} aria-label={dit} title={dit} disabled={occupe} onClick={() => onPouce(sens)}>
          <span aria-hidden="true">{dessin}</span>
        </button>
      ))}
    </div>
  )
}

/** Deux réponses que le Sphinx lit comme une seule, à peu près : la page ne propose pas deux fois la même. */
const lue = (r: string) =>
  r
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '')

/**
 * « Ma réponse était juste ? » : un lien discret, après une réponse que le Sphinx a refusée, ou à la fin d'une devinette
 * ensablée. Le serveur retrouve la réponse dans les gestes de la partie — la page ne fait que la désigner. Plusieurs
 * refusées : « Laquelle ? », chacune d'un toucher. Puis un merci court.
 */
export function MaReponseEtaitJuste({ refusees, contestees, onContester }: { refusees: readonly string[]; contestees: readonly string[]; onContester: (reponse: string) => Promise<void> }) {
  const [laquelle, setLaquelle] = useState(false)
  const [envoi, setEnvoi] = useState(false)
  const [merci, setMerci] = useState(false)
  const [erreur, setErreur] = useState('')
  const dites = refusees.filter((r, i) => lue(r) && refusees.findIndex(x => lue(x) === lue(r)) === i)
  const restantes = dites.filter(r => !contestees.some(c => lue(c) === lue(r)))
  if (dites.length === 0) return null
  if (merci || restantes.length === 0) {
    return (
      <p className="pz-contester-merci" role="status">
        {espacesFines('Merci : on va la relire.')}
      </p>
    )
  }
  const contester = async (reponse: string) => {
    setEnvoi(true)
    setErreur('')
    try {
      await onContester(reponse)
      setMerci(true)
    } catch (e) {
      // Déjà signalée — un double toucher, un autre téléphone — : c'est un merci, pas une panne.
      if (e instanceof ApiError && e.statut === 409) setMerci(true)
      else setErreur(motifDe(e))
    } finally {
      setEnvoi(false)
    }
  }
  return (
    <div className="pz-contester">
      {laquelle && restantes.length > 1 ? (
        <div className="pz-contester-choix" role="group" aria-label="Laquelle de tes réponses était juste ?">
          <span>Laquelle ?</span>
          {restantes.map(r => (
            <button key={r} type="button" className="pz-lien" disabled={envoi} onClick={() => void contester(r)}>
              {espacesFines(`« ${r} »`)}
            </button>
          ))}
        </div>
      ) : (
        <button type="button" className="pz-lien" disabled={envoi} onClick={() => (restantes.length > 1 ? setLaquelle(true) : void contester(restantes[0]!))}>
          {espacesFines('Ma réponse était juste ?')}
        </button>
      )}
      {erreur && (
        <p className="pz-avis-erreur" role="alert">
          {espacesFines(erreur)}
        </p>
      )}
    </div>
  )
}
