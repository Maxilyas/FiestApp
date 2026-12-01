import { ECARTS_DU_VOISINAGE, voisinageDe, type CoupDeLampes, type EtatDeLampes, type FicheDeLampes, type Voisinage } from '../../../../../shared/puits/moules/lampes'
import { DessinDeMoule } from './glyphes'
import type { PropsDuPlateau } from './plateau'

/** Ce qu'une touche bascule, dit à l'oreille : le dessin le montre à l'œil. */
const DIT: Readonly<Record<Voisinage, string>> = {
  croix: 'Une touche bascule la lampe et ses quatre voisines droites.',
  sans: 'Une touche bascule les quatre voisines droites, pas la lampe touchée.',
  biais: 'Une touche bascule la lampe et ses quatre voisines en biais.',
  carre: 'Une touche bascule la lampe et ses huit voisines.',
}

/**
 * Ce qu'une touche bascule, en petit : trois sur trois, la lampe touchée au milieu (cerclée), ce qui bascule en or.
 * Le voisinage change avec le niveau (`LAMPES_DU_NIVEAU`, le 1er décembre 2026) : la règle le dit en mots, ce dessin le
 * montre d'un coup d'œil — sans lui, on ne le découvrait qu'en se trompant.
 */
function CeQuiBascule({ v }: { v: Voisinage }) {
  const bascule = new Set(ECARTS_DU_VOISINAGE[v].map(([dy, dx]) => (dy + 1) * 3 + dx + 1))
  return (
    <p className="pz-la-voisinage">
      <span className="pz-la-motif" aria-hidden="true">
        {Array.from({ length: 9 }, (_, i) => (
          <i key={i} className={[bascule.has(i) ? 'pz-la-bascule' : '', i === 4 ? 'pz-la-touchee' : ''].filter(Boolean).join(' ') || undefined} />
        ))}
      </span>
      <span className="sr-only">{DIT[v]}</span>
      <span aria-hidden="true">Une touche bascule</span>
    </p>
  )
}

/**
 * Des lampes dans la pierre : en toucher une la bascule, et ses voisines avec
 * elle — lesquelles, le petit dessin au-dessus le montre. Rien à tenir en main —
 * chaque toucher est un coup. Allumée ou éteinte se dit par `aria-pressed` : le
 * nom d'une lampe, sa rangée et sa colonne, ne change pas.
 */
export function PlateauDeLampes({ f, e, agir, fige }: PropsDuPlateau<FicheDeLampes, EtatDeLampes, CoupDeLampes>) {
  const n = f.cote
  return (
    <div className="pz-la-salle">
      <CeQuiBascule v={voisinageDe(f)} />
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
    </div>
  )
}
