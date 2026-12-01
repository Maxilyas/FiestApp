import { useState, type CSSProperties } from 'react'
import { jarres as regle, type CoupDeJarres, type EtatDeJarres, type FicheDeJarres } from '../../../../../shared/puits/moules/jarres'
import type { PropsDuPlateau } from './plateau'

/** Chaque sable en mots : la couleur se dit, elle ne se devine pas — un motif la double à l'œil (`puits.css`). */
const SABLES: Readonly<Record<string, string>> = { a: 'ocre', b: 'turquoise', c: 'lapis', d: 'rouge', e: 'malachite', f: 'ivoire' }

/** Une jarre en mots, du fond vers le haut : ce que l'oreille entend de ce que l'œil voit. */
function jarreEnMots(j: string, capacite: number): string {
  const libres = capacite - j.length
  const couches = j ? `du fond : ${[...j].map(c => SABLES[c] ?? c).join(', ')}` : 'vide'
  return `${couches}${j && libres ? ` ; ${libres} place${libres > 1 ? 's' : ''} libre${libres > 1 ? 's' : ''}` : j ? ' ; pleine' : ''}`
}

/**
 * Les jarres de sable : une rangée de jarres, leurs couches du fond vers le
 * haut. On touche la jarre d'où verser — elle se soulève —, puis celle où
 * verser ; un second toucher sur la jarre tenue la repose. La jarre tenue n'est
 * qu'un choix de l'écran : la règle ne voit que le versement.
 */
export function PlateauDeJarres({ f, e, agir, dire, fige }: PropsDuPlateau<FicheDeJarres, EtatDeJarres, CoupDeJarres>) {
  const [tenue, setTenue] = useState<number | null>(null)
  const toucher = (i: number) => {
    if (tenue === null) {
      if (!e.jarres[i]) return dire('Cette jarre est vide : touche d’abord celle d’où verser.')
      return setTenue(i)
    }
    if (tenue === i) return setTenue(null)
    // La règle dit pourquoi un versement ne se fait pas ; la jarre tenue reste en main.
    const r = regle.jouer(f, e, { de: tenue, vers: i })
    if (r.refus) return dire(r.refus)
    agir({ de: tenue, vers: i })
  }
  return (
    <div className="pz-ja" style={{ '--pz-ja-n': e.jarres.length, '--pz-ja-cap': f.capacite } as CSSProperties}>
      <div className="pz-ja-rangee" role="group" aria-label="Les jarres">
        {e.jarres.map((j, i) => (
          <button
            key={i}
            type="button"
            className={tenue === i ? 'pz-ja-jarre pz-ja-tenue' : 'pz-ja-jarre'}
            aria-label={`Jarre ${i + 1}, ${jarreEnMots(j, f.capacite)}`}
            aria-pressed={tenue === i}
            disabled={fige}
            onClick={() => toucher(i)}
          >
            {[...j].map((c, k) => (
              <i key={k} className={`pz-ja-couche pz-ja-${c}`} />
            ))}
          </button>
        ))}
      </div>
      <p className="pz-ja-pied" aria-live="polite">
        {tenue === null ? 'Touche la jarre d’où verser.' : `La jarre ${tenue + 1} est en main : touche celle où verser, ou repose-la.`}
      </p>
    </div>
  )
}
