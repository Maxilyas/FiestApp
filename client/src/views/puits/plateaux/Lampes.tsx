import type { CoupDeLampes, EtatDeLampes, FicheDeLampes } from '../../../../../shared/puits/moules/lampes'
import { DessinDeMoule } from './glyphes'
import type { PropsDuPlateau } from './plateau'

/**
 * Des lampes dans la pierre : en toucher une la bascule, et ses voisines avec
 * elle. Rien à tenir en main — chaque toucher est un coup. Allumée ou éteinte
 * se dit par `aria-pressed` : le nom d'une lampe, sa rangée et sa colonne, ne
 * change pas.
 */
export function PlateauDeLampes({ f, e, agir, fige }: PropsDuPlateau<FicheDeLampes, EtatDeLampes, CoupDeLampes>) {
  const n = f.cote
  return (
    <div className="pz-la" style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}>
      {Array.from({ length: n * n }, (_, i) => {
        const allumee = ((e.m >> i) & 1) === 1
        return (
          <button
            key={i}
            type="button"
            className={allumee ? 'pz-la-lampe pz-la-allumee' : 'pz-la-lampe'}
            aria-label={`Lampe, rangée ${Math.floor(i / n) + 1}, colonne ${(i % n) + 1}`}
            aria-pressed={allumee}
            disabled={fige}
            onClick={() => agir({ touche: i })}
          >
            <DessinDeMoule moule="lampes" taille={n > 3 ? 30 : 40} />
          </button>
        )
      })}
    </div>
  )
}
