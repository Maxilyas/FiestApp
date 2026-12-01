import { useState } from 'react'
import { Icon } from '../../../components/Icon'
import { texteDIndice, type CadenasVu, type CadenasVue, type CoupDeCadenas } from '../../../../../shared/puits/secrets/cadenas'
import type { PropsDuPlateau } from './plateau'

// Les molettes survivent à une réponse fausse : la salle remonte le plateau à chaque coup accepté, et une combinaison
// refusée effacerait ce qu'on avait tourné.
const MOLETTES = new Map<string, number[]>()
const RANGS = ['La première', 'La deuxième', 'La troisième', 'La quatrième']

/**
 * Les cadenas : le papyrus des combinaisons essayées, chacune avec ce que le
 * cadenas en a dit, puis le cadenas et ses molettes. On tourne d'un cran d'un
 * toucher, vers le haut ou vers le bas, et « Ouvrir » rend la combinaison
 * entière : le serveur la juge, le plateau ne connaît pas la bonne.
 */
export function PlateauDeCadenas({ f, e, agir, fige }: PropsDuPlateau<CadenasVue, CadenasVu, CoupDeCadenas>) {
  const [chiffres, setChiffres] = useState<number[]>(() => MOLETTES.get(f.id) ?? Array.from({ length: f.chiffres }, () => 0))
  const clos = fige || e.propose !== null
  const tourner = (k: number, pas: 1 | -1) => {
    const suite = chiffres.map((d, j) => (j === k ? (d + pas + 10) % 10 : d))
    MOLETTES.set(f.id, suite)
    setChiffres(suite)
  }
  return (
    <div className="pz-ca">
      <ol className="pz-ca-indices" aria-label="Ce que le cadenas a répondu">
        {f.indices.map((i, k) => (
          <li key={k} className="pz-ca-indice">
            <span className="pz-ca-tente" aria-label={`Combinaison ${i.tente.join(' ')}`}>
              {i.tente.map((d, j) => (
                <b key={j} aria-hidden="true">
                  {d}
                </b>
              ))}
            </span>
            <span>{texteDIndice(i)}</span>
          </li>
        ))}
      </ol>
      <div className="pz-ca-cadenas" role="group" aria-label="Le cadenas">
        {chiffres.map((d, k) => (
          <div key={k} className="pz-ca-molette">
            <button type="button" aria-label={`${RANGS[k]} molette, un cran vers le haut`} disabled={clos} onClick={() => tourner(k, 1)}>
              <Icon name="arrow-up" />
            </button>
            <output aria-label={`${RANGS[k]} molette`} aria-live="polite">
              {d}
            </output>
            <button type="button" aria-label={`${RANGS[k]} molette, un cran vers le bas`} disabled={clos} onClick={() => tourner(k, -1)}>
              <Icon name="arrow-down" />
            </button>
          </div>
        ))}
      </div>
      {/* Collé au bas de l'écran tant que le papyrus dépasse, comme « Vérifier » de Qui fait quoi. */}
      <button type="button" className="pz-bouton pz-geste" disabled={clos} onClick={() => agir({ ouvre: chiffres })}>
        Ouvrir le coffre
      </button>
    </div>
  )
}
