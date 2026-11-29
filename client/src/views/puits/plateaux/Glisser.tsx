import { useId } from 'react'
import type { ClePiece, CoupDeGlisser, EtatDeGlisser, FicheDeGlisser } from '../../../../../shared/puits/moules/glisser'
import type { PropsDuPlateau } from './plateau'

const piece = (f: FicheDeGlisser, cle: ClePiece) => f.pieces?.[cle] ?? { signe: String(cle), nom: `Le ${cle}` }

/**
 * Des pièces dans une boîte, une case vide : on touche une voisine de la case
 * vide, elle y glisse. Rien à tenir en main. Une pièce à sa place se dit par
 * `aria-pressed` : son nom, lui, ne change pas, et reste celui de la pièce —
 * pas celui de la case où elle se trouve, qui bouge avec elle.
 */
export function PlateauDeGlisser({ f, e, agir, fige }: PropsDuPlateau<FicheDeGlisser, EtatDeGlisser, CoupDeGlisser>) {
  const id = useId()
  const haut = f.cases.length / f.large
  // Le cadre fait 328 sur 340 : sous la phrase du but et le lien, il reste 262 pixels de haut à la boîte.
  const cote = Math.min((328 - 5 * (f.large - 1)) / f.large, (262 - 5 * (haut - 1)) / haut)
  // Un but partiel ne se devine pas : la case qui attend une pièce la montre dans son coin.
  const partiel = f.but.includes(null)
  return (
    <div className="pz-gl">
      <p className="pz-gl-but">{f.objectif}</p>
      <div
        className="pz-gl-boite"
        style={{ gridTemplateColumns: `repeat(${f.large}, minmax(0, 1fr))`, maxWidth: Math.floor(cote * f.large + 5 * (f.large - 1)), fontSize: `${((cote * 0.42) / 16).toFixed(3)}rem` }}
      >
        {e.g.map((cle, i) => {
          const attendue = partiel && f.but[i] && f.but[i] !== cle ? piece(f, f.but[i]!) : null
          const marque = attendue && (
            <span className="pz-gl-vise" aria-hidden="true">
              {attendue.signe}
            </span>
          )
          const attend = attendue ? ` Ici doit venir ${attendue.nom.toLowerCase()}.` : ''
          if (!cle) {
            return (
              <div key="vide" className="pz-gl-case pz-gl-vide" role="img" aria-label={`Case vide, case ${i + 1}.${attend}`}>
                {marque}
              </div>
            )
          }
          const p = piece(f, cle)
          const juste = f.but[i] === cle
          return (
            <button key={cle} type="button" className={juste ? 'pz-gl-case pz-gl-piece pz-gl-juste' : 'pz-gl-case pz-gl-piece'} aria-label={p.nom} aria-pressed={juste} aria-describedby={`${id}-${i}`} disabled={fige} onClick={() => agir({ glisse: i })}>
              <span id={`${id}-${i}`} className="pz-gl-lu">
                Case {i + 1}.{attend}
              </span>
              {f.pieces ? (
                <>
                  <span className="pz-gl-signe" aria-hidden="true">
                    {p.signe}
                  </span>
                  <small aria-hidden="true">{p.nom}</small>
                </>
              ) : (
                <span aria-hidden="true">{p.signe}</span>
              )}
              {marque}
            </button>
          )
        })}
      </div>
      <button type="button" className="pz-lien" disabled={fige} onClick={() => agir({ impossible: true })}>
        C’est impossible
      </button>
    </div>
  )
}
