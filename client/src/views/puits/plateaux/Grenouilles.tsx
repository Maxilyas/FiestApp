import { pluriel } from '../../../../../shared/puits/socle'
import type { CoupDeGrenouilles, EtatDeGrenouilles, FicheDeGrenouilles } from '../../../../../shared/puits/moules/grenouilles'
import { DessinDeMoule } from './glyphes'
import type { PropsDuPlateau } from './plateau'

const CAMPS: Record<string, readonly [string, string]> = { '>': ['blanche', 'Grenouille blanche'], '<': ['noire', 'Grenouille noire'] }
const camp = (c: string) => CAMPS[c]?.[0] ?? 'libre'

/**
 * Des grenouilles sur une rangée de pierres (ou de verres) : on touche celle qui
 * saute, elle va à la seule pierre libre. Rien à tenir en main — chaque toucher
 * est un coup, et la règle dit si elle le peut.
 */
export function PlateauDeGrenouilles({ f, e, agir, fige }: PropsDuPlateau<FicheDeGrenouilles, EtatDeGrenouilles, CoupDeGrenouilles>) {
  const n = e.p.length
  const lieu = f.verres ? 'verre' : 'pierre'
  // Neuf pierres se partagent 326 pixels : la grenouille rétrécit avant de mordre sur sa voisine.
  const taille = Math.min(44, Math.floor(320 / n) - 4)
  const table = f.verres ? ' pz-gr-table' : ''
  return (
    <div className="pz-gr">
      <p className="pz-gr-but">
        Le but :
        <span className={`pz-gr-mini${table}`} role="img" aria-label={[...f.but].map(camp).join(', ')}>
          {[...f.but].map((c, i) => (
            <i key={i} className={`pz-gr-${camp(c)}`} />
          ))}
        </span>
      </p>
      <div className={`pz-gr-mare${table}`} style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}>
        {[...e.p].map((c, i) =>
          c === '_' ? (
            <div key={i} className="pz-gr-pierre" role="img" aria-label={`${f.verres ? 'Verre libre' : 'Pierre libre'}, ${lieu} ${i + 1} sur ${n}`}>
              <i className="pz-gr-socle" />
            </div>
          ) : (
            <button key={i} type="button" className={`pz-gr-pierre pz-gr-${camp(c)}`} aria-label={`${CAMPS[c]![1]}, ${lieu} ${i + 1} sur ${n}`} disabled={fige} onClick={() => agir({ saute: i })}>
              <span className="pz-gr-bete">
                <DessinDeMoule moule="grenouilles" taille={taille} />
              </span>
              {/* De face, une grenouille ne dit pas où elle va : chez Lucas, où nulle ne recule, sa pierre le dit pour elle. */}
              <i className="pz-gr-socle" aria-hidden="true">
                {!f.libre && (c === '>' ? '›' : '‹')}
              </i>
            </button>
          ),
        )}
      </div>
      {f.limite ? (
        <p className="pz-gr-sauts">
          {e.n} sur {pluriel(f.limite, 'saut')}
          <span className="pz-gr-points" aria-hidden="true">
            {Array.from({ length: f.limite }, (_, k) => (
              <i key={k} className={k < e.n ? 'pz-gr-plein' : ''} />
            ))}
          </span>
        </p>
      ) : null}
    </div>
  )
}
